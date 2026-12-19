import storyDossiers from "@/generated/story-dossiers.json";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { codexAbilitiesFor, codexCanon } from "./codex-canon";
import { CODEX_EDITS_KEY, readCodexEdits, saveCodexEdits } from "./codex-edits";
import { normalize } from "./lore-merge";
import { canonizeRetiredNames } from "./retired-names";
import type { CodexStoryEdits } from "./story-dataset";
import type { DbEvent } from "./sync-check";
import {
  ABILITY_CARD_NAMES,
  ABILITY_RULING_CARDS,
  CARD_MERGES,
  EVENT_FOLDS,
  EVENT_RENAMES,
  FIELD_RULINGS,
  FOLDED_SOURCE_PREFIX,
  archiveEventKey,
  canonFirstAbilities,
  eventRenameFor,
  placementFromLabel,
  renameRobin,
  type FieldRuling,
} from "./sync-fixes";

/**
 * Browser-side, RLS-authenticated runner for the pending fixes in migrations
 * 0019 (Forgotten Ones + story dossiers) and 0022 (duplicate merges, ruled
 * locked fields, locked ability ordering, Robin event renames, archive event
 * folds, and season-label placements).
 *
 * Uses the signed-in staff member's Supabase session only — zero service keys
 * or direct SQL required. Every operation is idempotent and safe to re-run.
 */

export interface SyncFixEntity {
  id: string;
  kind: string;
  name: string;
  alias?: string | null;
  role?: string | null;
  status?: string | null;
  description?: string | null;
  abilities?: string[] | null;
  stats?: unknown;
  locked_fields?: string[] | null;
}

export interface SyncFixSeries {
  id: string;
  title: string;
  season_names?: string[] | null;
}

export interface SyncFixAliasRow {
  alias_norm: string;
  canonical_name: string;
}

export interface SyncFixPlan {
  deleteForgottenAlias: boolean;
  insertForgottenOrg: boolean;
  merges: Array<{
    keepName: string;
    dropName: string;
    action: "merge" | "rename" | "skip-locked";
    dropId: string;
    keepId?: string;
  }>;
  fieldUpdates: Array<{
    id: string;
    name: string;
    ruling: FieldRuling;
  }>;
  abilityUpdates: Array<{
    id: string;
    name: string;
    next: string[];
  }>;
  dossiers: Array<{
    id: string;
    name: string;
    story: string;
  }>;
  eventRenames: Array<{
    id: string;
    oldTitle: string;
    newTitle: string;
    newDescription: string | null;
    oldDescription: string | null;
  }>;
  chronicleFolds: Array<{
    id: string;
    title: string;
    target: string;
    nextSource: string;
  }>;
  archiveRepeatFolds: Array<{
    keepId: string;
    keepTitle: string;
    dropId: string;
    dropTitle: string;
    dropSource: string;
    appendDescription: string | null;
  }>;
  placements: Array<{
    title: string;
    s: string;
    n: number | null;
  }>;
  evSerKeyRenames: Array<{
    oldKey: string;
    newKey: string;
  }>;
  totalActions: number;
}

export interface SyncFixStepResult {
  key: string;
  label: string;
  applied: number;
  skipped: number;
  errors: string[];
}

export interface SyncFixResult {
  steps: SyncFixStepResult[];
  totalApplied: number;
  totalErrors: number;
}

const DOSSIERS = storyDossiers as Record<string, { story?: string }>;
const FORGOTTEN_DESC =
  "A community that included Dirham and Abbas, destroyed by the Ottomans. Not the Hidden Ones.";
const SHADOW_ROBIN_RE = /\bShadow Robin\b/;
const FORGOTTEN_ALIASES = new Set(["forgotten ones", "the forgotten ones"]);
const HIDDEN_CANONS = new Set(["hidden ones", "the hidden ones"]);

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

const storyOf = (stats: unknown): string =>
  str(asRecord(asRecord(asRecord(stats)["dossier"])["all"])["story"]);

const sameArr = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

const chronicleNormTitles = () =>
  new Set((codexCanon.events ?? []).map((e) => normalize(e.title)));

const foldMap = () => new Map(EVENT_FOLDS.map(([from, to]) => [archiveEventKey(from), to]));

function putStoryInStats(rawStats: unknown, story: string): Record<string, unknown> {
  const s = asRecord(rawStats);
  const d = asRecord(s["dossier"]);
  const a = asRecord(d["all"]);
  return {
    ...s,
    dossier: {
      ...d,
      all: {
        ...a,
        story,
      },
    },
  };
}

function resolveSeasonNumber(
  seriesId: string,
  n: number | null,
  seasonName: string | undefined,
  edits: CodexStoryEdits | null,
  seriesCatalogue: readonly SyncFixSeries[],
): { ok: boolean; n: number | null } {
  const saved = Array.isArray(edits?.["series"])
    ? (edits?.["series"] as Array<Record<string, unknown>>)
    : null;
  if (saved) {
    const ser = saved.find((x) => x["id"] === seriesId);
    if (!ser) return { ok: false, n: null };
    const seasons = Array.isArray(ser["seasons"])
      ? (ser["seasons"] as Array<Record<string, unknown>>)
      : [];
    if (seasonName) {
      const hit = seasons.find(
        (z) => typeof z["name"] === "string" && normalize(z["name"]) === normalize(seasonName),
      );
      return { ok: true, n: typeof hit?.["n"] === "number" ? (hit["n"] as number) : null };
    }
    if (n !== null && !seasons.some((z) => z["n"] === n)) return { ok: true, n: null };
    return { ok: true, n };
  }
  if (seasonName) {
    const ep = seriesCatalogue.find(
      (s) => normalize(s.title).replace(/^the\s+/, "") === "standalone epics",
    );
    const names = ep?.season_names ?? [];
    const idx = names.findIndex((x) => normalize(x) === normalize(seasonName));
    return { ok: true, n: idx >= 0 ? idx + 1 : null };
  }
  return { ok: true, n };
}

function computeNextEvSerRenames(edits: CodexStoryEdits | null) {
  const evSer = asRecord(edits?.["evSer"]);
  const out: Array<{ oldKey: string; newKey: string }> = [];
  for (const key of Object.keys(evSer)) {
    const r = eventRenameFor(key);
    if (r && r.to !== key) out.push({ oldKey: key, newKey: r.to });
  }
  return out;
}

/** Pure dry-run planner: computes every change 0019/0022 would apply without writing. */
export function planSyncFixes(input: {
  entities: readonly SyncFixEntity[];
  events: readonly DbEvent[];
  aliases: readonly SyncFixAliasRow[];
  series: readonly SyncFixSeries[];
  edits: CodexStoryEdits | null;
}): SyncFixPlan {
  const { entities, events, aliases, series, edits } = input;
  const chars = entities.filter((e) => e.kind === "character");

  // 1. Forgotten Ones
  const deleteForgottenAlias = aliases.some(
    (a) =>
      FORGOTTEN_ALIASES.has(normalize(a.alias_norm)) &&
      HIDDEN_CANONS.has(normalize(a.canonical_name)),
  );
  const insertForgottenOrg = !entities.some((e) => FORGOTTEN_ALIASES.has(normalize(e.name)));

  // 2. Duplicate cards
  const merges: SyncFixPlan["merges"] = [];
  const droppedIds = new Set<string>();
  const renamedNameMap = new Map<string, string>(); // id -> new canonical name
  for (const m of CARD_MERGES) {
    for (const dropName of m.drop) {
      const s = chars.find(
        (e) => !droppedIds.has(e.id) && normalize(e.name) === normalize(dropName),
      );
      if (!s) continue;
      const p = chars.find(
        (e) => e.id !== s.id && !droppedIds.has(e.id) && normalize(e.name) === normalize(m.keep),
      );
      if (!p) {
        const locked = new Set(s.locked_fields ?? []);
        merges.push({
          keepName: m.keep,
          dropName,
          action: locked.has("name") ? "skip-locked" : "rename",
          dropId: s.id,
        });
        if (!locked.has("name")) renamedNameMap.set(s.id, m.keep);
      } else {
        merges.push({
          keepName: p.name,
          dropName: s.name,
          action: "merge",
          dropId: s.id,
          keepId: p.id,
        });
        droppedIds.add(s.id);
      }
    }
  }

  // Simulate post-merge character names for accurate dry-run counts in steps 3-5
  const effectiveName = (e: SyncFixEntity) => renamedNameMap.get(e.id) ?? e.name;
  const activeChars = chars.filter((e) => !droppedIds.has(e.id));

  // 3. Field rulings
  const fieldUpdates: SyncFixPlan["fieldUpdates"] = [];
  for (const r of FIELD_RULINGS) {
    const targetNorm = normalize(r.name);
    for (const e of activeChars) {
      if (normalize(effectiveName(e)) !== targetNorm) continue;
      const locks = new Set(e.locked_fields ?? []);
      if (r.field === "alias") {
        if (normalize(e.alias ?? "") !== normalize(r.old)) continue;
        if (r.old === "" && !locks.has("alias")) continue;
        fieldUpdates.push({ id: e.id, name: effectiveName(e), ruling: r });
      } else if (r.field === "status") {
        if (normalize(e.status ?? "") !== normalize(r.old)) continue;
        fieldUpdates.push({ id: e.id, name: effectiveName(e), ruling: r });
      } else {
        const cur = str(asRecord(e.stats)["bloodline"]);
        if (normalize(cur) !== normalize(r.old)) continue;
        fieldUpdates.push({ id: e.id, name: effectiveName(e), ruling: r });
      }
    }
  }

  // 4. Locked ability lists
  const abilityUpdates: SyncFixPlan["abilityUpdates"] = [];
  for (const canonName of ABILITY_RULING_CARDS) {
    const keys = new Set([normalize(canonName), ...(ABILITY_CARD_NAMES[canonName] ?? [])]);
    const canonAb = codexAbilitiesFor(canonName);
    for (const e of activeChars) {
      if (!keys.has(normalize(effectiveName(e)))) continue;
      if (!(e.locked_fields ?? []).includes("abilities")) continue;
      const cur = e.abilities ?? [];
      const next = canonFirstAbilities(canonAb, cur);
      if (!sameArr(cur, next)) {
        abilityUpdates.push({ id: e.id, name: effectiveName(e), next });
      }
    }
  }

  // 5. Missing story dossiers (0019 / 0022 #5)
  const dossiers: SyncFixPlan["dossiers"] = [];
  for (const [name, d] of Object.entries(DOSSIERS)) {
    const story = typeof d?.story === "string" ? d.story.trim() : "";
    if (!story) continue;
    const nm = normalize(name);
    for (const e of activeChars) {
      if (normalize(effectiveName(e)) !== nm) continue;
      if (storyOf(e.stats)) continue;
      dossiers.push({ id: e.id, name: effectiveName(e), story });
    }
  }

  // 6. Event "Robin" / "Shadow Robin" renames
  const eventRenames: SyncFixPlan["eventRenames"] = [];
  const renameByKey = new Map(EVENT_RENAMES.map((r) => [archiveEventKey(r.from), r]));
  const simulatedTitles = new Map<string, string>();
  for (const ev of events) {
    const key = archiveEventKey(ev.title);
    const r = renameByKey.get(key);
    let nextTitle = ev.title;
    let nextDesc = ev.description ?? null;
    if (r) {
      nextTitle = r.to;
      const retiredDesc = canonizeRetiredNames(ev.description ?? "") ?? "";
      nextDesc = renameRobin(retiredDesc, r.who);
    } else if (
      SHADOW_ROBIN_RE.test(ev.title) ||
      (ev.description && SHADOW_ROBIN_RE.test(ev.description))
    ) {
      nextTitle = ev.title.replace(/\bShadow Robin\b/g, "Alt Ethan");
      nextDesc = ev.description ? ev.description.replace(/\bShadow Robin\b/g, "Alt Ethan") : null;
    }
    if (nextTitle !== ev.title || nextDesc !== (ev.description ?? null)) {
      eventRenames.push({
        id: ev.id,
        oldTitle: ev.title,
        newTitle: nextTitle,
        oldDescription: ev.description ?? null,
        newDescription: nextDesc,
      });
      simulatedTitles.set(ev.id, nextTitle);
    }
  }
  const evSerKeyRenames = computeNextEvSerRenames(edits);

  // 7a. Archive rows repeating a Chronicle event
  const folds = foldMap();
  const chronicleFolds: SyncFixPlan["chronicleFolds"] = [];
  const foldedIds = new Set<string>();
  for (const ev of events) {
    const src = ev.source ?? "";
    if (src.startsWith(FOLDED_SOURCE_PREFIX)) {
      foldedIds.add(ev.id);
      continue;
    }
    const title = simulatedTitles.get(ev.id) ?? ev.title;
    const target = folds.get(archiveEventKey(title));
    if (!target) continue;
    const nextSource = `${FOLDED_SOURCE_PREFIX}${target}${str(src) ? ` | ${src}` : ""}`;
    chronicleFolds.push({ id: ev.id, title, target, nextSource });
    foldedIds.add(ev.id);
  }

  // 7b. Exact repeats among non-folded, non-Chronicle archive rows
  const chronicle = chronicleNormTitles();
  const groups = new Map<string, DbEvent[]>();
  for (const ev of events) {
    if (foldedIds.has(ev.id)) continue;
    const title = simulatedTitles.get(ev.id) ?? ev.title;
    if (chronicle.has(normalize(title))) continue;
    const k = archiveEventKey(title);
    const list = groups.get(k) ?? [];
    list.push({ ...ev, title });
    groups.set(k, list);
  }
  const archiveRepeatFolds: SyncFixPlan["archiveRepeatFolds"] = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    list.sort(
      (a, b) =>
        (a.created_at ?? "").localeCompare(b.created_at ?? "") ||
        String(a.id).localeCompare(String(b.id)),
    );
    const keep = list[0];
    if (!keep) continue;
    let keepDesc = keep.description ?? "";
    for (const o of list.slice(1)) {
      const oDesc = str(o.description);
      const appendDescription =
        oDesc && !keepDesc.includes(oDesc) ? (o.description ?? null) : null;
      if (appendDescription) {
        keepDesc = keepDesc.trim() ? `${keepDesc}\n\n${appendDescription}` : appendDescription;
      }
      archiveRepeatFolds.push({
        keepId: keep.id,
        keepTitle: keep.title,
        dropId: o.id,
        dropTitle: o.title,
        dropSource: o.source ?? "",
        appendDescription,
      });
      foldedIds.add(o.id);
    }
  }

  // 8. Season-label placements into codex_edits.evSer
  const existingEvSer = asRecord(edits?.["evSer"]);
  const renamedEvSerTargets = new Set(evSerKeyRenames.map((x) => x.newKey));
  const seenPlacementTitle = new Set<string>();
  const placements: SyncFixPlan["placements"] = [];
  const sortedEvents = [...events].sort(
    (a, b) =>
      (a.title ?? "").localeCompare(b.title ?? "") ||
      (a.created_at ?? "").localeCompare(b.created_at ?? ""),
  );
  for (const ev of sortedEvents) {
    if (foldedIds.has(ev.id)) continue;
    if (str(ev.series)) continue;
    const title = simulatedTitles.get(ev.id) ?? ev.title;
    if (seenPlacementTitle.has(title)) continue;
    seenPlacementTitle.add(title);
    if (title in existingEvSer || renamedEvSerTargets.has(title)) continue;
    if (chronicle.has(normalize(title))) continue;
    const pl = placementFromLabel(title, ev.era);
    if (!pl) continue;
    const resolved = resolveSeasonNumber(pl.s, pl.n, pl.seasonName, edits, series);
    if (!resolved.ok) continue;
    placements.push({ title, s: pl.s, n: resolved.n });
  }

  const actionableMerges = merges.filter((m) => m.action !== "skip-locked").length;
  const totalActions =
    (deleteForgottenAlias ? 1 : 0) +
    (insertForgottenOrg ? 1 : 0) +
    actionableMerges +
    fieldUpdates.length +
    abilityUpdates.length +
    dossiers.length +
    eventRenames.length +
    evSerKeyRenames.length +
    chronicleFolds.length +
    archiveRepeatFolds.length +
    placements.length;

  return {
    deleteForgottenAlias,
    insertForgottenOrg,
    merges,
    fieldUpdates,
    abilityUpdates,
    dossiers,
    eventRenames,
    chronicleFolds,
    archiveRepeatFolds,
    placements,
    evSerKeyRenames,
    totalActions,
  };
}

/** Loads fresh live rows from Supabase with the signed-in staff session. */
export async function fetchSyncFixSnapshot() {
  const [ents, tl, al, se, edits] = await Promise.all([
    supabase
      .from("entities")
      .select("id, kind, name, alias, role, status, description, abilities, stats, locked_fields")
      .order("name")
      .range(0, 4999),
    supabase
      .from("timeline_events")
      .select("id, title, description, era, series, source, created_at")
      .order("sort_order")
      .range(0, 4999),
    supabase.from("entity_name_aliases").select("alias_norm, canonical_name").range(0, 4999),
    supabase.from("series").select("id, title, season_names"),
    readCodexEdits(),
  ]);
  if (ents.error) throw ents.error;
  if (tl.error) throw tl.error;
  return {
    entities: (ents.data ?? []) as SyncFixEntity[],
    events: (tl.data ?? []) as DbEvent[],
    aliases: (al.error ? [] : (al.data ?? [])) as SyncFixAliasRow[],
    series: (se.error ? [] : (se.data ?? [])) as SyncFixSeries[],
    edits,
  };
}

async function remapBeforeMerge(primaryId: string, secondaryId: string) {
  // Preserve character_abilities rows (0000's merge_entities doesn't remap them).
  const [pAb, sAb] = await Promise.all([
    supabase
      .from("character_abilities")
      .select("id, ability_key, series_id, season_number")
      .eq("entity_id", primaryId),
    supabase
      .from("character_abilities")
      .select("id, ability_key, series_id, season_number")
      .eq("entity_id", secondaryId),
  ]);
  if (!pAb.error && !sAb.error && (sAb.data?.length ?? 0) > 0) {
    const keyOf = (r: {
      ability_key: string;
      series_id: string | null;
      season_number: number | null;
    }) => `${r.ability_key}|${r.series_id ?? ""}|${r.season_number ?? ""}`;
    const existing = new Set((pAb.data ?? []).map(keyOf));
    const dupIds: string[] = [];
    const moveIds: string[] = [];
    for (const r of sAb.data ?? []) {
      const k = keyOf(r);
      if (existing.has(k)) dupIds.push(r.id);
      else {
        existing.add(k);
        moveIds.push(r.id);
      }
    }
    if (dupIds.length) {
      await supabase.from("character_abilities").delete().in("id", dupIds);
    }
    if (moveIds.length) {
      await supabase.from("character_abilities").update({ entity_id: primaryId }).in("id", moveIds);
    }
  }

  // Remap series_characters via existing RPC when available.
  const { error: remapError } = await supabase.rpc("remap_series_characters", {
    p_primary: primaryId,
    p_secondary: secondaryId,
  });
  if (
    remapError &&
    !/remap_series_characters|does not exist|schema cache/i.test(remapError.message)
  ) {
    throw remapError;
  }

  // Preserve entity_relations rows without self-links or duplicate edges.
  const [pRel, sRel] = await Promise.all([
    supabase
      .from("entity_relations")
      .select("id, source_id, target_id, rel")
      .or(`source_id.eq.${primaryId},target_id.eq.${primaryId}`),
    supabase
      .from("entity_relations")
      .select("id, source_id, target_id, rel")
      .or(`source_id.eq.${secondaryId},target_id.eq.${secondaryId}`),
  ]);
  if (!pRel.error && !sRel.error && (sRel.data?.length ?? 0) > 0) {
    const edgeKey = (s: string, t: string, rel: string) => `${s}|${t}|${rel}`;
    const existing = new Set((pRel.data ?? []).map((r) => edgeKey(r.source_id, r.target_id, r.rel)));
    for (const r of sRel.data ?? []) {
      const nextSource = r.source_id === secondaryId ? primaryId : r.source_id;
      const nextTarget = r.target_id === secondaryId ? primaryId : r.target_id;
      const k = edgeKey(nextSource, nextTarget, r.rel);
      if (nextSource === nextTarget || existing.has(k)) {
        await supabase.from("entity_relations").delete().eq("id", r.id);
      } else {
        existing.add(k);
        await supabase
          .from("entity_relations")
          .update({ source_id: nextSource, target_id: nextTarget })
          .eq("id", r.id);
      }
    }
  }
}

async function moveCodexCardLook(oldName: string, newName: string) {
  try {
    const { data, error } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "codex_cards")
      .maybeSingle();
    if (error || !data) return;
    const val = asRecord(data.value);
    const chars = asRecord(val["chars"]);
    if (!(oldName in chars) || newName in chars) return;
    const nextChars = { ...chars };
    nextChars[newName] = nextChars[oldName];
    delete nextChars[oldName];
    await supabase
      .from("app_settings")
      .upsert({
        key: "codex_cards",
        value: { ...val, chars: nextChars } as unknown as NonNullable<Json>,
        updated_at: new Date().toISOString(),
      });
  } catch {
    // Non-fatal cosmetic setting move
  }
}

/**
 * Executes every pending 0019/0022 fix via authenticated staff RLS writes.
 * Each item is guarded so one failure never stops the rest of the batch.
 */
export async function applySyncFixes(
  onProgress?: (msg: string) => void,
): Promise<SyncFixResult> {
  const steps: SyncFixStepResult[] = [];
  const record = (r: SyncFixStepResult) => steps.push(r);

  onProgress?.("Loading live archive snapshot…");
  const initial = await fetchSyncFixSnapshot();
  const plan0 = planSyncFixes(initial);

  // Step 1: Forgotten Ones
  {
    const st: SyncFixStepResult = {
      key: "forgotten-ones",
      label: 'Organization "Forgotten Ones"',
      applied: 0,
      skipped: 0,
      errors: [],
    };
    if (plan0.deleteForgottenAlias) {
      onProgress?.('Removing blocking "forgotten ones" alias…');
      const { error } = await supabase
        .from("entity_name_aliases")
        .delete()
        .in("alias_norm", ["forgotten ones", "the forgotten ones"])
        .in("canonical_name", ["hidden ones", "the hidden ones", "Hidden Ones", "The Hidden Ones"]);
      if (error) st.errors.push(`Remove alias: ${error.message}`);
      else st.applied++;
    }
    if (plan0.insertForgottenOrg) {
      onProgress?.('Creating organization "Forgotten Ones"…');
      const { error } = await supabase.from("entities").insert({
        kind: "organization",
        name: "Forgotten Ones",
        role: "Community",
        status: "Active",
        description: FORGOTTEN_DESC,
      });
      if (error) st.errors.push(`Insert Forgotten Ones: ${error.message}`);
      else st.applied++;
    }
    record(st);
  }

  // Step 2: Duplicate character merges / renames
  {
    const st: SyncFixStepResult = {
      key: "merges",
      label: "Duplicate character cards merged/renamed",
      applied: 0,
      skipped: 0,
      errors: [],
    };
    for (const m of plan0.merges) {
      if (m.action === "skip-locked") {
        st.skipped++;
        continue;
      }
      try {
        if (m.action === "rename") {
          onProgress?.(`Renaming "${m.dropName}" → "${m.keepName}"…`);
          const keepNorm = normalize(m.keepName);
          const dropNorm = normalize(m.dropName);
          // Delete conflicting alias for keepName pointing to a different canonical entity.
          const { data: conflict } = await supabase
            .from("entity_name_aliases")
            .select("alias_norm, canonical_name")
            .eq("alias_norm", keepNorm)
            .maybeSingle();
          if (
            conflict &&
            ![keepNorm, dropNorm].includes(normalize(conflict.canonical_name))
          ) {
            await supabase.from("entity_name_aliases").delete().eq("alias_norm", keepNorm);
          }
          const { error: renErr } = await supabase
            .from("entities")
            .update({ name: m.keepName })
            .eq("id", m.dropId);
          if (renErr) throw renErr;
          await supabase
            .from("entity_name_aliases")
            .upsert({ alias_norm: dropNorm, canonical_name: m.keepName });
          await moveCodexCardLook(m.dropName, m.keepName);
          st.applied++;
        } else if (m.keepId) {
          onProgress?.(`Merging "${m.dropName}" into "${m.keepName}"…`);
          await remapBeforeMerge(m.keepId, m.dropId);
          const { error: mergeErr } = await supabase.rpc("merge_entities", {
            primary_id: m.keepId,
            secondary_id: m.dropId,
          });
          if (mergeErr) throw mergeErr;
          const keepNorm = normalize(m.keepName);
          const dropNorm = normalize(m.dropName);
          await supabase
            .from("entity_name_aliases")
            .update({ canonical_name: m.keepName })
            .ilike("canonical_name", m.dropName);
          await supabase.from("entity_name_aliases").delete().eq("alias_norm", keepNorm);
          await supabase
            .from("entity_name_aliases")
            .upsert({ alias_norm: dropNorm, canonical_name: m.keepName });
          await moveCodexCardLook(m.dropName, m.keepName);
          st.applied++;
        }
      } catch (err) {
        st.errors.push(
          `${m.dropName} → ${m.keepName}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    record(st);
  }

  // Re-fetch fresh entities after merges/renames so steps 3–5 see updated rows & IDs.
  onProgress?.("Refreshing character rows…");
  const { data: freshEntitiesData, error: freshEntErr } = await supabase
    .from("entities")
    .select("id, kind, name, alias, role, status, description, abilities, stats, locked_fields")
    .order("name")
    .range(0, 4999);
  if (freshEntErr) throw freshEntErr;
  const freshEntities = (freshEntitiesData ?? []) as SyncFixEntity[];
  const postMergePlan = planSyncFixes({
    entities: freshEntities,
    events: initial.events,
    aliases: [],
    series: initial.series,
    edits: initial.edits,
  });

  // Track latest stats/locks in memory per entity in case multiple rulings hit one card.
  const entityMap = new Map(freshEntities.map((e) => [e.id, { ...e }]));

  // Step 3: Ruled locked fields
  {
    const st: SyncFixStepResult = {
      key: "field-rulings",
      label: "Locked fields ruled to canon",
      applied: 0,
      skipped: 0,
      errors: [],
    };
    for (const u of postMergePlan.fieldUpdates) {
      const cur = entityMap.get(u.id);
      if (!cur) continue;
      onProgress?.(`Updating ${u.name} (${u.ruling.field})…`);
      const r = u.ruling;
      const patch: {
        alias?: string;
        status?: string;
        locked_fields?: string[];
        stats?: NonNullable<Json>;
      } = {};
      if (r.field === "alias") {
        const nextLocks = (cur.locked_fields ?? []).filter((f) => f !== "alias");
        patch.alias = r.value;
        patch.locked_fields = nextLocks;
        cur.alias = r.value;
        cur.locked_fields = nextLocks;
      } else if (r.field === "status") {
        const nextLocks = (cur.locked_fields ?? []).filter((f) => f !== "status");
        patch.status = r.value;
        patch.locked_fields = nextLocks;
        cur.status = r.value;
        cur.locked_fields = nextLocks;
      } else {
        const nextStats = { ...asRecord(cur.stats), bloodline: r.value };
        patch.stats = nextStats as unknown as NonNullable<Json>;
        cur.stats = nextStats;
      }
      const { error } = await supabase.from("entities").update(patch).eq("id", u.id);
      if (error) st.errors.push(`${u.name} (${r.field}): ${error.message}`);
      else st.applied++;
    }
    record(st);
  }

  // Step 4: Locked ability lists
  {
    const st: SyncFixStepResult = {
      key: "abilities",
      label: "Locked ability lists reordered to canon",
      applied: 0,
      skipped: 0,
      errors: [],
    };
    for (const u of postMergePlan.abilityUpdates) {
      onProgress?.(`Ordering abilities for ${u.name}…`);
      const { error } = await supabase
        .from("entities")
        .update({ abilities: u.next })
        .eq("id", u.id);
      if (error) st.errors.push(`${u.name}: ${error.message}`);
      else st.applied++;
    }
    record(st);
  }

  // Step 5: Missing story dossiers
  {
    const st: SyncFixStepResult = {
      key: "dossiers",
      label: "Story dossiers filled (stats.dossier.all.story)",
      applied: 0,
      skipped: 0,
      errors: [],
    };
    for (const d of postMergePlan.dossiers) {
      const cur = entityMap.get(d.id);
      if (!cur || storyOf(cur.stats)) {
        st.skipped++;
        continue;
      }
      onProgress?.(`Adding story dossier for ${d.name}…`);
      const nextStats = putStoryInStats(cur.stats, d.story);
      const { error } = await supabase
        .from("entities")
        .update({ stats: nextStats as unknown as NonNullable<Json> })
        .eq("id", d.id);
      if (error) st.errors.push(`${d.name}: ${error.message}`);
      else {
        cur.stats = nextStats;
        st.applied++;
      }
    }
    record(st);
  }

  // Step 6: Event "Robin" / "Shadow Robin" renames
  {
    const st: SyncFixStepResult = {
      key: "event-renames",
      label: 'Event "Robin" / "Shadow Robin" renames',
      applied: 0,
      skipped: 0,
      errors: [],
    };
    for (const r of postMergePlan.eventRenames) {
      onProgress?.(`Renaming event "${r.oldTitle}"…`);
      const patch: { title: string; description?: string } = { title: r.newTitle };
      if (r.newDescription !== r.oldDescription) {
        patch.description = r.newDescription ?? "";
      }
      const { error } = await supabase.from("timeline_events").update(patch).eq("id", r.id);
      if (error) st.errors.push(`${r.oldTitle}: ${error.message}`);
      else st.applied++;
    }
    record(st);
  }

  // Step 7: Archive event folds (Chronicle duplicates + exact repeats)
  {
    const st: SyncFixStepResult = {
      key: "event-folds",
      label: "Duplicate archive events folded",
      applied: 0,
      skipped: 0,
      errors: [],
    };
    for (const f of postMergePlan.chronicleFolds) {
      onProgress?.(`Folding "${f.title}" into "${f.target}"…`);
      const { error } = await supabase
        .from("timeline_events")
        .update({ source: f.nextSource })
        .eq("id", f.id);
      if (error) st.errors.push(`${f.title}: ${error.message}`);
      else st.applied++;
    }

    const keepDescMap = new Map<string, string>();
    for (const ev of initial.events) keepDescMap.set(ev.id, ev.description ?? "");

    for (const f of postMergePlan.archiveRepeatFolds) {
      onProgress?.(`Folding repeat "${f.dropTitle}"…`);
      if (f.appendDescription) {
        const prev = keepDescMap.get(f.keepId) ?? "";
        const nextDesc = prev.trim() ? `${prev}\n\n${f.appendDescription}` : f.appendDescription;
        const { error: dErr } = await supabase
          .from("timeline_events")
          .update({ description: nextDesc })
          .eq("id", f.keepId);
        if (dErr) st.errors.push(`Append text to ${f.keepTitle}: ${dErr.message}`);
        else keepDescMap.set(f.keepId, nextDesc);
      }
      const nextSource = `${FOLDED_SOURCE_PREFIX}${f.keepTitle}${str(f.dropSource) ? ` | ${f.dropSource}` : ""}`;
      const { error } = await supabase
        .from("timeline_events")
        .update({ source: nextSource })
        .eq("id", f.dropId);
      if (error) st.errors.push(`${f.dropTitle}: ${error.message}`);
      else st.applied++;
    }
    record(st);
  }

  // Step 8: Update app_settings.codex_edits (renamed evSer keys + season-label placements)
  {
    const st: SyncFixStepResult = {
      key: "placements",
      label: "Events placed from season labels (codex_edits.evSer)",
      applied: 0,
      skipped: 0,
      errors: [],
    };
    if (postMergePlan.evSerKeyRenames.length || postMergePlan.placements.length) {
      onProgress?.("Saving season-label placements…");
      try {
        // Read raw existing row so we keep every non-evSer key intact
        const { data: existingRow } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", CODEX_EDITS_KEY)
          .maybeSingle();
        const current = asRecord(existingRow?.value ?? initial.edits ?? {});
        const evSer = { ...asRecord(current["evSer"]) };
        for (const r of postMergePlan.evSerKeyRenames) {
          if (r.oldKey in evSer) {
            if (!(r.newKey in evSer)) evSer[r.newKey] = evSer[r.oldKey];
            delete evSer[r.oldKey];
            st.applied++;
          }
        }
        for (const p of postMergePlan.placements) {
          if (!(p.title in evSer)) {
            evSer[p.title] = { s: p.s, n: p.n };
            st.applied++;
          }
        }
        await saveCodexEdits({ ...current, evSer });
      } catch (err) {
        st.errors.push(err instanceof Error ? err.message : String(err));
      }
    }
    record(st);
  }

  const totalApplied = steps.reduce((acc, s) => acc + s.applied, 0);
  const totalErrors = steps.reduce((acc, s) => acc + s.errors.length, 0);
  return { steps, totalApplied, totalErrors };
}
