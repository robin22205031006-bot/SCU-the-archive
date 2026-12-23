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
  await invalidateArchive(qc);
  return stored;
}

/**
 * Syncs `entities.stats.dossier["seriesId:seasonNumber"].roster` with `series_characters`.
 * Never deletes existing dossier entries or fields; sets `roster: true/false` and locks `"stats"`.
 */
async function syncDossierRoster(
  seriesId: string,
  characterId: string,
  on: boolean,
  seasonNumber?: number | null,
): Promise<boolean> {
  const { data: fresh, error: readErr } = await supabase
    .from("entities")
    .select("stats, locked_fields")
    .eq("id", characterId)
    .maybeSingle();
  if (readErr) {
    throw new Error(`Could not read dossier roster for sync: ${readErr.message}`);
  }
  if (!fresh) {
    throw new Error("Could not find the character card to sync its season dossier roster.");
  }
  const statsObj =
    fresh.stats && typeof fresh.stats === "object" && !Array.isArray(fresh.stats)
      ? ({ ...(fresh.stats as Record<string, unknown>) } as Record<string, unknown>)
      : {};
  const dossierObj =
    statsObj["dossier"] &&
    typeof statsObj["dossier"] === "object" &&
    !Array.isArray(statsObj["dossier"])
      ? ({ ...(statsObj["dossier"] as Record<string, unknown>) } as Record<string, unknown>)
      : {};

  let dirty = false;
  if (seasonNumber != null && Number.isInteger(seasonNumber) && seasonNumber > 0) {
    const key = `${seriesId}:${seasonNumber}`;
    const prev =
      dossierObj[key] && typeof dossierObj[key] === "object" && !Array.isArray(dossierObj[key])
        ? ({ ...(dossierObj[key] as Record<string, unknown>) } as Record<string, unknown>)
        : {};
    if (prev["roster"] !== on) {
      dossierObj[key] = { ...prev, roster: on };
      dirty = true;
    }
  } else if (!on) {
    const prefix = `${seriesId}:`;
    for (const [key, val] of Object.entries(dossierObj)) {
      if (!key.startsWith(prefix)) continue;
      if (!/^\d+$/.test(key.slice(prefix.length))) continue;
      const prev =
        val && typeof val === "object" && !Array.isArray(val)
          ? ({ ...(val as Record<string, unknown>) } as Record<string, unknown>)
          : {};
      if (prev["roster"] !== false) {
        dossierObj[key] = { ...prev, roster: false };
        dirty = true;
      }
    }
  }

  if (!dirty) return false;
  statsObj["dossier"] = dossierObj;
  const locked = [...new Set([...(fresh.locked_fields ?? []), "stats"])];
  const { data: updated, error: upErr } = await supabase
    .from("entities")
    .update({ stats: statsObj as never, locked_fields: locked })
    .eq("id", characterId)
    .select("id");
  if (upErr) {
    throw new Error(`Could not sync season dossier roster: ${upErr.message}`);
  }
  if (!updated?.length) {
    throw new Error("Only staff can update season dossier rosters.");
  }
  return true;
}

/** Renames an archive series; fails unless exactly that row changed (RLS: staff). */
export async function renameArchiveSeries(
  seriesId: string,
  title: string,
  qc?: QueryClient,
): Promise<void> {
  const t = title.trim();
  if (!t) throw new Error("Enter a series name.");
  const { data, error } = await supabase
    .from("series")
    .update({ title: t })
    .eq("id", seriesId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("Only staff can rename a series in the archive.");
  if (qc) await invalidateArchive(qc);
}

/**
 * Adds (on) or removes (off) a card from an archive series roster and keeps
 * `entities.stats.dossier["seriesId:seasonNumber"].roster` in sync without deleting records.
 */
export async function setArchiveSeriesMember(
  seriesId: string,
  characterId: string,
  on: boolean,
  seasonNumber?: number | null,
  qc?: QueryClient,
): Promise<boolean> {
  const hasSeason =
    seasonNumber != null && Number.isInteger(seasonNumber) && seasonNumber > 0;
  let changed = false;

  if (hasSeason && !on) {
    // Season-only removal: mark roster: false for that season without removing series_characters
    // rows that may still apply to other seasons.
    changed = await syncDossierRoster(seriesId, characterId, false, seasonNumber);
    if (qc) await invalidateArchive(qc);
    return changed;
  }

  const { data: rows, error } = await supabase
    .from("series_characters")
    .select("id")
    .eq("series_id", seriesId)
    .eq("character_id", characterId);
  if (error) throw error;

  if (on) {
    if (!rows?.length) {
      const { data, error: insError } = await supabase
        .from("series_characters")
        .insert({ series_id: seriesId, character_id: characterId, status: "Alive" })
        .select("id");
      if (insError) throw insError;
      if (!data?.length) throw new Error("Only staff can change series members.");
      changed = true;
    }
    if (hasSeason) {
      try {
        const dossierChanged = await syncDossierRoster(
          seriesId,
          characterId,
          true,
          seasonNumber,
        );
        if (dossierChanged) changed = true;
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        throw new Error(
          `Series membership saved, but season dossier roster sync failed: ${detail}`,
        );
      }
    }
    if (qc) await invalidateArchive(qc);
    return changed;
  }

  if (rows?.length) {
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
    changed = true;
  }
  try {
    const dossierChanged = await syncDossierRoster(seriesId, characterId, false);
    if (dossierChanged) changed = true;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Removed from series roster, but season dossier roster sync failed: ${detail}`,
    );
  }
  if (qc) await invalidateArchive(qc);
  return changed;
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
