import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { codexEditsQuery, readCodexEdits, saveCodexEdits } from "./codex-edits";
import { invalidateArchive } from "./archive-sync";
import { followArchiveSeries } from "./series-placement";
import type { CodexStoryEdits } from "./story-dataset";

/**
 * Checked staff writes behind series editing in every style and the Codex. Archive rows (series
 * titles, series_characters) go through the RLS client and must report the row they changed;
 * placements and the Codex series list go to app_settings `codex_edits` (staff, sanitized).
 * Every write refreshes the shared queries so all styles and the Codex feed update together.
 */

/** Every archive series membership (series id, card id), for the Codex feed rosters. */
export const allSeriesMembershipsQuery = queryOptions({
  queryKey: ["series-characters", "all"],
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  queryFn: async (): Promise<Array<{ series_id: string; character_id: string }>> => {
    const { data, error } = await supabase
      .from("series_characters")
      .select("series_id, character_id")
      .limit(5000);
    if (error) return [];
    return data ?? [];
  },
});

/** Saves the shared Codex edit layer (placements, series list) and refreshes every view. */
export async function saveSharedSeriesEdits(
  qc: QueryClient,
  next: CodexStoryEdits,
): Promise<CodexStoryEdits> {
  const stored = await saveCodexEdits(next);
  qc.setQueryData(codexEditsQuery.queryKey, stored);
  await qc.invalidateQueries({ queryKey: ["timeline"] });
  return stored;
}

/** Renames an archive series; fails unless exactly that row changed (RLS: staff). */
export async function renameArchiveSeries(seriesId: string, title: string): Promise<void> {
  const t = title.trim();
  if (!t) throw new Error("Enter a series name.");
  const { data, error } = await supabase
    .from("series")
    .update({ title: t })
    .eq("id", seriesId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Only staff can rename a series in the archive.");
}

/** Adds (on) or removes (off) a card from an archive series roster; checked both ways. */
export async function setArchiveSeriesMember(
  seriesId: string,
  characterId: string,
  on: boolean,
): Promise<boolean> {
  const { data: rows, error } = await supabase
    .from("series_characters")
    .select("id")
    .eq("series_id", seriesId)
    .eq("character_id", characterId);
  if (error) throw error;
  if (on) {
    if (rows?.length) return false;
    const { data, error: insError } = await supabase
      .from("series_characters")
      .insert({ series_id: seriesId, character_id: characterId, status: "Alive" })
      .select("id");
    if (insError) throw insError;
    if (!data?.length) throw new Error("Only staff can change series members.");
    return true;
  }
  if (!rows?.length) return false;
  const { data, error: delError } = await supabase
    .from("series_characters")
    .delete()
    .in(
      "id",
      rows.map((r) => r.id),
    )
    .select("id");
  if (delError) throw delError;
  if (!data?.length) throw new Error("Only staff can change series members.");
  return true;
}

/**
 * After an archive series rename or season-title change, the Codex's saved series list (when
 * staff have one) follows it, so the Codex and every style show the same names.
 */
export async function followArchiveSeriesInCodex(
  qc: QueryClient,
  oldTitle: string,
  next: { title?: string; seasonNames?: readonly string[] },
): Promise<void> {
  const current = await readCodexEdits();
  const updated = followArchiveSeries(current, oldTitle, next);
  if (!updated) return;
  await saveSharedSeriesEdits(qc, updated);
}

export async function refreshSeriesViews(qc: QueryClient): Promise<void> {
  await invalidateArchive(qc);
}
