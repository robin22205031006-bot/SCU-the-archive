import { supabase } from "@/integrations/supabase/client";
import { readCodexEdits } from "@/lib/codex-edits";
import { READER_VIEW_KEY } from "@/lib/role-view";
import {
  computeSeal,
  sanitizeSpoilerSettings,
  type SealView,
  type SpoilerSettings,
} from "@/lib/spoiler-settings";

/**
 * Runtime side of the shared spoiler seal: the shared archive queries (entities, entity, timeline)
 * await `activeSealView()` so every style gets sealed data for readers. Staff (unless they view as
 * a reader) always get the whole story. Fails open on any read error: a spoiler seal must never
 * break the archive. SealSync (root) calls resetSealRuntime and refreshes the queries on change.
 */
export const SPOILER_SETTINGS_KEY = "spoiler_mask";

export async function readSpoilerSettings(): Promise<SpoilerSettings> {
  const { data } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", SPOILER_SETTINGS_KEY)
    .maybeSingle();
  return sanitizeSpoilerSettings(data?.value ?? null);
}

function readerViewOn(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(READER_VIEW_KEY) === "1";
  } catch {
    return false;
  }
}

async function viewerSeesWholeStory(): Promise<boolean> {
  if (readerViewOn()) return false;
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user?.id;
  if (!uid) return false;
  const { data: rows, error } = await supabase.from("user_roles").select("role").eq("user_id", uid);
  if (error) return false;
  return (rows ?? []).some((r) => ["admin", "superadmin", "moderator"].includes(String(r.role)));
}

let cached: { t: number; p: Promise<SealView | null> } | null = null;
const TTL_MS = 30_000;

export function resetSealRuntime(): void {
  cached = null;
}

export function activeSealView(): Promise<SealView | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const now = Date.now();
  if (cached && now - cached.t < TTL_MS) return cached.p;
  const p = (async () => {
    try {
      const s = await readSpoilerSettings();
      if (!s.seal) return null;
      if (await viewerSeesWholeStory()) return null;
      return computeSeal(s.seal, await readCodexEdits());
    } catch {
      return null;
    }
  })();
  cached = { t: now, p };
  return p;
}
