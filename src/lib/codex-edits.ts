import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { CodexStoryEdits } from "./story-dataset";
import { broadcastSync } from "./realtime-sync";

/**
 * Story edits staff make inside the Codex (its "S.ed" layer: events, deaths and returns, new
 * people, organizations, season rosters, series, cast text) are stored for everyone in
 * app_settings `codex_edits`, instead of only in one browser. Every Codex viewer starts from
 * them, and the shared timeline (src/lib/story-dataset.ts) applies the event edits, so a
 * Chronicle edit shows in every style. Fields the archive has columns for (title, text, status,
 * new characters, season titles) are also written to the archive by the Codex host.
 * Writes: admin only (RLS, migration 0028). Values are sanitized here.
 */
export const CODEX_EDITS_KEY = "codex_edits";

/** Story parts of the Codex edit layer. Device-only parts (ability drafts) are never shared. */
export const SHARED_EDIT_KEYS = [
  "cast",
  "newCast",
  "ev",
  "newEv",
  "delEv",
  "evSer",
  "deaths",
  "returns",
  "series",
  "roster",
  "orgs",
  "cn",
  "q",
  "journey",
] as const;

const MAX_BYTES = 600_000;
const MAX_STRING = 8_000;
const MAX_DEPTH = 6;
const MAX_ITEMS = 2_000;
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function clean(v: unknown, depth: number): unknown {
  if (v === null) return null;
  if (typeof v === "string") return v.slice(0, MAX_STRING);
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "boolean") return v;
  if (depth >= MAX_DEPTH) return undefined;
  if (Array.isArray(v))
    return v
      .slice(0, MAX_ITEMS)
      .map((x) => clean(x, depth + 1))
      .filter((x) => x !== undefined);
  if (typeof v === "object") {
    const out: Record<string, unknown> = {};
    let n = 0;
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      const key = k.slice(0, 200);
      if (!key || BAD_KEYS.has(key)) continue;
      const c = clean(x, depth + 1);
      if (c === undefined) continue;
      out[key] = c;
      if (++n >= MAX_ITEMS) break;
    }
    return out;
  }
  return undefined;
}

/** Keeps only the shared story keys, plain JSON values, bounded sizes. */
export function sanitizeCodexEdits(value: unknown): CodexStoryEdits {
  const v =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const out: Record<string, unknown> = {};
  for (const k of SHARED_EDIT_KEYS) {
    if (v[k] === undefined) continue;
    const c = clean(v[k], 0);
    if (c !== undefined && c !== null) out[k] = c;
  }
  if (JSON.stringify(out).length > MAX_BYTES)
    throw new Error("The Codex edits are too large to save.");
  return out as CodexStoryEdits;
}

export async function readCodexEdits(): Promise<CodexStoryEdits | null> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", CODEX_EDITS_KEY)
    .maybeSingle();
  if (error || !data) return null;
  try {
    return sanitizeCodexEdits(data.value);
  } catch {
    return null;
  }
}

export const codexEditsQuery = queryOptions({
  queryKey: ["app-settings", CODEX_EDITS_KEY],
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  queryFn: readCodexEdits,
});

/** Admin write (RLS refuses anyone else). Returns the sanitized value that was stored. */
export async function saveCodexEdits(next: unknown): Promise<CodexStoryEdits> {
  const value = sanitizeCodexEdits(next);
  const { error } = await supabase.from("app_settings").upsert({
    key: CODEX_EDITS_KEY,
    value: value as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  broadcastSync("edits");
  return value;
}
