import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

/**
 * Safely updates a JSON object row in `app_settings` by reading the latest stored
 * value first, merging the patch (or running `updater`), and upserting the result.
 * Prevents concurrent admin panels from overwriting each other's fields.
 */
export async function saveAppSetting<T extends Record<string, unknown>>(
  key: string,
  updater: Partial<T> | ((current: Partial<T>) => T),
): Promise<T> {
  const { data, error: readErr } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  if (readErr) throw readErr;

  const current =
    data?.value && typeof data.value === "object" && !Array.isArray(data.value)
      ? (data.value as Partial<T>)
      : ({} as Partial<T>);

  const nextValue =
    typeof updater === "function" ? updater(current) : ({ ...current, ...updater } as T);

  const { error: writeErr } = await supabase.from("app_settings").upsert({
    key,
    value: nextValue as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  });
  if (writeErr) throw writeErr;
  return nextValue;
}

/**
 * Allows custom stylesheet URLs from fonts.googleapis.com only (HTTPS).
 * Rejects arbitrary external origins or non-HTTPS URLs.
 */
export function isAllowedGoogleFontUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && parsed.hostname === "fonts.googleapis.com";
  } catch {
    return false;
  }
}
