import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useIsStaff } from "@/hooks/use-admin";
import { useAbilityHolders } from "@/hooks/use-ability-registry";
import { useAbilityLineages } from "@/hooks/use-ability-lineages";
import { abilityDef, lookupAbility, normalizeAbilityKey } from "@/lib/abilities";
import {
  ABILITY_RANK_META,
  ABILITY_RANKS,
  abilityRankMeta,
  resolveAbilityAliasPure,
} from "@/lib/ability-rank";
import {
  abilityChildren,
  abilityParent,
  canonTier,
  carryOverCandidates,
  categoryRankLabel,
  compareSeason,
  defaultKeyOf,
  planAssignments,
  refOf,
  suggestLowerAbilities,
  suggestRank,
  suggestSeason,
  type AssignRow,
  type KeyOf,
  type RankSuggestion,
  type SeasonSuggestion,
  type WantedAssignment,
} from "@/lib/ability-assign";
import { openAbilityAssign, type AbilityAssignRequest } from "@/lib/ability-assign-open";
import { invalidateArchive } from "@/lib/archive-sync";
import { codexCanon } from "@/lib/codex-canon";
import { entitiesQuery, type Entity } from "@/lib/entities";
import { seriesQuery } from "@/lib/series";
import { seriesSeasonNames } from "@/lib/series-seasons";
import { useTimelineOrder } from "@/lib/series-order";
import { setArchiveSeriesMember } from "@/lib/series-writes";
import { ensureArchiveCard } from "@/lib/story-writes";
import { isCanonOnlyId } from "@/lib/story-dataset";

/**
 * The one staff ability-assignment dialog, shared by every style's ability pages and the Codex
 * (host.assignAbility). Writes are checked `character_abilities` rows (one per character +
 * ability + series + season, rank = level 1..5 within the ability's category); suggestions come
 * from src/lib/ability-assign.ts and are only prefills staff confirm by saving.
 */

const ROWS_SELECT = "id,entity_id,ability_key,level,series_id,season_number,note";

/** Every assignment row (shares the "character-abilities" prefix, so archive writes refresh it). */
const assignRowsQuery = {
  queryKey: ["character-abilities", "assign-all"] as const,
  staleTime: 30_000,
  queryFn: async (): Promise<AssignRow[]> => {
    const { data, error } = await supabase.from("character_abilities").select(ROWS_SELECT);
    if (error) return [];
    return (data ?? []) as AssignRow[];
  },
};

const groups = codexCanon.groups;

/** Ability identity shared with the archive: registry key (aliases resolved), else the words. */
const assignKeyOf: KeyOf = (name) => {
  const raw = String(name ?? "").replace(/\*$/, "");
  const hit = lookupAbility(raw) ?? lookupAbility(raw.replace(/[’`]/g, "'"));
  return resolveAbilityAliasPure(hit ? hit.key : defaultKeyOf(raw));
};
/** What a new row stores: the registry key when known, else the readable name (Codex names). */
const storeKey = (name: string) => lookupAbility(name)?.key ?? name.replace(/\*$/, "").trim();
const labelOf = (name: string) => lookupAbility(name)?.label ?? name.replace(/\*$/, "");
const tierOf = (name: string) => canonTier(name, groups, assignKeyOf) ?? abilityDef(name).tier;
const hubKey = (name: string) => normalizeAbilityKey(abilityDef(name).key);

interface Entry {
  uid: number;
  entityId: string;
  seriesId: string | null;
  season: number | null;
  level: number;
  note: string;
  seasonHint: SeasonSuggestion | null;
  seasonSuggested: boolean;
  rankHint: RankSuggestion;
  rankSuggested: boolean;
  lowers: Array<{ ability: string; chain: string; on: boolean }>;
}

type SeriesRow = { id: string; title: string; season_count: number | null; season_names: string[] };

interface WriteResult {
  saved: number;
  skipped: number;
  failed: string[];
}

/** Checked writes for a set of wanted assignments; never throws, reports partial failures. */
async function writeAssignments(
  qc: QueryClient,
  wanted: WantedAssignment[],
  options: { updateExisting: boolean; addToRoster: boolean },
): Promise<WriteResult> {
  const failed: string[] = [];
  // codex:char: rows get their archive card on the first staff write (never write codex: ids)
  const idMap = new Map<string, string>();
  for (const id of new Set(wanted.map((w) => w.entityId))) {
    try {
      idMap.set(id, isCanonOnlyId(id) ? await ensureArchiveCard(id) : id);
    } catch (e) {
      failed.push(e instanceof Error ? e.message : "A character card could not be created.");
    }
  }
  const ready = wanted
    .filter((w) => idMap.has(w.entityId))
    .map((w) => ({ ...w, entityId: idMap.get(w.entityId)! }));
  if (!ready.length) return { saved: 0, skipped: 0, failed };
  const { data: stored, error: readError } = await supabase
    .from("character_abilities")
    .select(ROWS_SELECT)
    .in("entity_id", [...new Set(ready.map((w) => w.entityId))]);
  if (readError) return { saved: 0, skipped: 0, failed: [...failed, readError.message] };
  const plan = planAssignments((stored ?? []) as AssignRow[], ready, {
    updateExisting: options.updateExisting,
    keyOf: assignKeyOf,
  });
  let saved = 0;
  const touched: WantedAssignment[] = [];
  if (plan.inserts.length) {
    const { data, error } = await supabase
      .from("character_abilities")
      .insert(
        plan.inserts.map((w) => ({
          entity_id: w.entityId,
          ability_key: w.abilityKey,
          series_id: w.seriesId,
          season_number: w.seriesId ? w.seasonNumber : null,
          level: w.level,
          note: w.note?.trim() ? w.note.trim().slice(0, 500) : null,
        })),
      )
      .select("id");
    if (error) failed.push(error.message);
    else if ((data?.length ?? 0) !== plan.inserts.length)
      failed.push("Only staff can assign abilities.");
    else {
      saved += plan.inserts.length;
      touched.push(...plan.inserts);
    }
  }
  for (const u of plan.updates) {
    const { data, error } = await supabase
      .from("character_abilities")
      .update({ level: u.level, note: u.note })
      .eq("id", u.id)
      .select("id");
    if (error) failed.push(error.message);
    else if (!data?.length) failed.push("Only staff can change ability ranks.");
    else {
      saved++;
      touched.push(u.want);
    }
  }
  if (options.addToRoster) {
    const pairs = new Map<string, { s: string; c: string }>();
    for (const w of touched)
      if (w.seriesId) pairs.set(`${w.seriesId}|${w.entityId}`, { s: w.seriesId, c: w.entityId });
    for (const { s, c } of pairs.values()) {
      try {
        await setArchiveSeriesMember(s, c, true);
      } catch (e) {
        failed.push(e instanceof Error ? e.message : "A series roster could not be updated.");
      }
    }
  }
  // even on partial failure: whatever was written must show everywhere (Codex feed included)
  await invalidateArchive(qc);
  return { saved, skipped: plan.skipped.length, failed };
}

function reportWrite(r: WriteResult, what: string) {
  if (r.failed.length) {
    toast.error(
      `${r.saved ? `${r.saved} saved, but ` : ""}${r.failed.length} write${r.failed.length === 1 ? "" : "s"} failed: ${r.failed[0]}`,
    );
  } else if (r.saved) {
    toast.success(
      `${what}: ${r.saved} saved for every style${r.skipped ? ` (${r.skipped} already there)` : ""}.`,
    );
  } else toast.message("Nothing new to save: those ties are already in the archive.");
}

function seasonText(
  ref: { seriesId: string | null; seasonNumber: number | null },
  series: SeriesRow[],
) {
  if (!ref.seriesId) return "Global";
  const s = series.find((x) => x.id === ref.seriesId);
  const title = s?.title ?? "Series";
  if (ref.seasonNumber == null) return `${title} (series-wide)`;
  const name = s ? seriesSeasonNames(s)[ref.seasonNumber - 1] : undefined;
  return `${title} S${ref.seasonNumber}${name && name !== `Season ${ref.seasonNumber}` ? ` · ${name}` : ""}`;
}

export function AbilityAssignDialog({
  request,
  open,
  onOpenChange,
}: {
  request: AbilityAssignRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const staff = useIsStaff();
  const qc = useQueryClient();
  const ability = request.ability;
  const label = labelOf(ability);
  const tier = tierOf(ability);
  const { data: characters = [] } = useQuery(entitiesQuery(["character"]));
  const { data: seriesData = [] } = useQuery(seriesQuery);
  const series = seriesData as SeriesRow[];
  const seriesOrder = useTimelineOrder();
  const { data: rows = [] } = useQuery(assignRowsQuery);
  const chains = useAbilityLineages();
  const { holdersMap } = useAbilityHolders();

  const byId = useMemo(() => new Map(characters.map((c) => [c.id, c])), [characters]);
  const orderedSeries = useMemo(
    () =>
      [...series].sort((a, b) =>
        compareSeason(
          { seriesId: a.id, seasonNumber: null },
          { seriesId: b.id, seasonNumber: null },
          seriesOrder,
        ),
      ),
    [series, seriesOrder],
  );
  const parent = useMemo(() => abilityParent(ability, groups, assignKeyOf), [ability]);
  const children = useMemo(() => abilityChildren(ability, groups, assignKeyOf), [ability]);
  const myKey = assignKeyOf(ability);
  const holderIds = useMemo(() => {
    const ids = new Set((holdersMap.get(hubKey(ability)) ?? []).map((e) => e.id));
    for (const r of rows) if (assignKeyOf(r.ability_key) === myKey) ids.add(r.entity_id);
    return [...ids];
  }, [holdersMap, rows, ability, myKey]);

  // current ties, per character, so staff see what is stored before adding more
  const current = useMemo(() => {
    const map = new Map<string, AssignRow[]>();
    for (const r of rows) {
      if (assignKeyOf(r.ability_key) !== myKey) continue;
      map.set(r.entity_id, [...(map.get(r.entity_id) ?? []), r]);
    }
    return map;
  }, [rows, myKey]);

  /* ---- carry-over from the parent ability ---- */
  const carry = useMemo(() => {
    if (!parent) return [];
    const pk = assignKeyOf(parent.name);
    const ids = new Set((holdersMap.get(hubKey(parent.name)) ?? []).map((e) => e.id));
    for (const r of rows) if (assignKeyOf(r.ability_key) === pk) ids.add(r.entity_id);
    return carryOverCandidates({
      parentHolderIds: [...ids].filter((id) => byId.has(id)),
      subHolderIds: holderIds,
      rows,
      parent: parent.name,
      sub: ability,
      seriesOrder,
      keyOf: assignKeyOf,
    });
  }, [parent, holdersMap, rows, holderIds, ability, seriesOrder, byId]);
  const [carryOff, setCarryOff] = useState<Set<string>>(new Set());
  const [carryDone, setCarryDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [addToRoster, setAddToRoster] = useState(true);

  /* ---- entries ---- */
  const [uid, setUid] = useState(1);
  const makeEntry = useCallback(
    (entityId: string, n: number): Entry => {
      const seasonHint = suggestSeason({
        entityId,
        ability,
        rows,
        chains,
        seriesOrder,
        keyOf: assignKeyOf,
      });
      const rankHint = suggestRank({
        entityId,
        ability,
        rows,
        chains,
        tierOf,
        seriesOrder,
        keyOf: assignKeyOf,
      });
      const lowers = suggestLowerAbilities({
        entityId,
        ability,
        rows,
        heldNames: byId.get(entityId)?.abilities ?? [],
        chains,
        keyOf: assignKeyOf,
      }).map((l) => ({ ...l, on: false }));
      return {
        uid: n,
        entityId,
        seriesId: seasonHint?.seriesId ?? null,
        season: seasonHint?.seasonNumber ?? null,
        level: rankHint.rank,
        note: "",
        seasonHint,
        seasonSuggested: !!seasonHint,
        rankHint,
        rankSuggested: true,
        lowers,
      };
    },
    [ability, rows, chains, seriesOrder, byId],
  );
  const [entries, setEntries] = useState<Entry[] | null>(null);
  // preselected characters are added once the data they need has loaded
  const list = useMemo(
    () =>
      entries ??
      (characters.length
        ? (request.characterIds ?? [])
            .filter((id) => byId.has(id))
            .map((id, i) => makeEntry(id, 1000 + i))
        : []),
    [entries, characters.length, request.characterIds, byId, makeEntry],
  );
  const setList = (fn: (l: Entry[]) => Entry[]) => setEntries(fn(list));
  const addEntry = (entityId: string) => {
    setList((l) => [...l, makeEntry(entityId, uid)]);
    setUid((n) => n + 1);
  };
  const patch = (u: number, p: Partial<Entry>) =>
    setList((l) => l.map((e) => (e.uid === u ? { ...e, ...p } : e)));

  const [q, setQ] = useState("");
  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    const picked = new Set(list.map((e) => e.entityId));
    return characters
      .filter((c) => !picked.has(c.id))
      .filter((c) => !t || `${c.name} ${c.alias ?? ""}`.toLowerCase().includes(t))
      .sort(
        (a, b) =>
          Number(holderIds.includes(a.id)) - Number(holderIds.includes(b.id)) ||
          a.name.localeCompare(b.name),
      )
      .slice(0, t ? 30 : 12);
  }, [q, characters, list, holderIds]);

  if (!staff) return null;

  const runCarry = async () => {
    const chosen = carry.filter((p) => !carryOff.has(p.entityId));
    if (!chosen.length || busy) return;
    setBusy(true);
    try {
      const r = await writeAssignments(
        qc,
        chosen.map((p) => ({
          entityId: p.entityId,
          abilityKey: storeKey(ability),
          seriesId: p.from.seriesId,
          seasonNumber: p.from.seasonNumber,
          level:
            p.level ??
            suggestRank({
              entityId: p.entityId,
              ability,
              rows,
              chains,
              tierOf,
              seriesOrder,
              keyOf: assignKeyOf,
            }).rank,
        })),
        { updateExisting: false, addToRoster: false },
      );
      reportWrite(r, `Added from ${parent?.name ?? "the parent ability"}`);
      if (!r.failed.length) setCarryDone(true);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!list.length || busy) return;
    setBusy(true);
    try {
      const wanted: WantedAssignment[] = [];
      for (const e of list) {
        wanted.push({
          entityId: e.entityId,
          abilityKey: storeKey(ability),
          seriesId: e.seriesId,
          seasonNumber: e.seriesId ? e.season : null,
          level: e.level,
          note: e.note,
        });
        for (const l of e.lowers) {
          if (!l.on) continue;
          wanted.push({
            entityId: e.entityId,
            abilityKey: storeKey(l.ability),
            seriesId: e.seriesId,
            seasonNumber: e.seriesId ? e.season : null,
            level: suggestRank({
              entityId: e.entityId,
              ability: l.ability,
              rows,
              chains,
              tierOf,
              seriesOrder,
              keyOf: assignKeyOf,
            }).rank,
          });
        }
      }
      const r = await writeAssignments(qc, wanted, { updateExisting: true, addToRoster });
      reportWrite(r, label);
      if (!r.failed.length) {
        setEntries([]);
        onOpenChange(false);
      }
    } finally {
      setBusy(false);
    }
  };

  const sel = "h-9 w-full rounded-md border border-input bg-background px-2 text-xs";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="z-[90] max-h-[92dvh] w-[calc(100vw-1rem)] max-w-xl overflow-y-auto p-4 sm:p-6"
        overlayClassName="z-[89]"
        data-testid="ability-assign-dialog"
      >
        <DialogHeader>
          <DialogTitle>Assign {label}</DialogTitle>
          <DialogDescription>
            {categoryRankLabel(tier, 1).replace(" · Rank I", "")} ability
            {parent ? ` · inside ${parent.name} (${parent.branch})` : ""}. Saved to the archive, so
            profiles, series rosters, ability pages and the Codex update together.
          </DialogDescription>
        </DialogHeader>

        {parent && carry.length > 0 && !carryDone && (
          <section
            className="rounded-lg border border-accent/50 bg-accent/10 p-3 text-xs"
            data-testid="assign-carry"
          >
            <p className="mb-2 font-medium">
              {carry.length === 1 ? "Add this one" : `Add these ${carry.length}`} from {parent.name}{" "}
              to {label}?
            </p>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {carry.map((p) => {
                const on = !carryOff.has(p.entityId);
                return (
                  <label
                    key={p.entityId}
                    className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 ${on ? "border-accent bg-background" : "border-border opacity-60"}`}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() =>
                        setCarryOff((s) => {
                          const n = new Set(s);
                          if (n.has(p.entityId)) n.delete(p.entityId);
                          else n.add(p.entityId);
                          return n;
                        })
                      }
                    />
                    <span>{byId.get(p.entityId)?.name ?? "Character"}</span>
                    {p.from.seriesId && (
                      <span className="text-muted-foreground">· {seasonText(p.from, series)}</span>
                    )}
                  </label>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={busy || carry.every((p) => carryOff.has(p.entityId))}
                onClick={() => void runCarry()}
              >
                Yes, add them
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setCarryDone(true)}>
                Not now
              </Button>
            </div>
          </section>
        )}

        {children.length > 0 && (
          <section className="text-xs">
            <p className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              Techniques inside (assign each)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {children.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => openAbilityAssign({ ability: c })}
                  className="min-h-8 rounded-full border border-border bg-secondary/40 px-2.5 py-1 hover:border-accent"
                >
                  {c}
                </button>
              ))}
            </div>
          </section>
        )}

        {current.size > 0 && (
          <section className="text-xs">
            <p className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              In the archive now
            </p>
            <ul className="grid gap-1">
              {[...current.entries()].slice(0, 12).map(([id, rs]) => (
                <li key={id} className="flex flex-wrap gap-1">
                  <span className="font-medium">{byId.get(id)?.name ?? "Character"}:</span>
                  {rs
                    .slice()
                    .sort((a, b) => compareSeason(refOf(a), refOf(b), seriesOrder))
                    .map((r) => (
                      <span key={r.id} className="text-muted-foreground">
                        {seasonText(refOf(r), series)} · {abilityRankMeta(r.level).roman}
                      </span>
                    ))}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="grid gap-2">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find a character to add"
            aria-label="Find a character to add"
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          />
          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
            {matches.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => addEntry(c.id)}
                className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs hover:border-accent"
              >
                <Plus className="h-3 w-3" /> {c.name}
                {holderIds.includes(c.id) && (
                  <span className="text-muted-foreground">(holds it)</span>
                )}
              </button>
            ))}
          </div>
        </section>

        {list.map((e) => (
          <EntryCard
            key={e.uid}
            entry={e}
            who={byId.get(e.entityId)}
            tier={tier}
            series={orderedSeries}
            allSeries={series}
            onPatch={(p) => patch(e.uid, p)}
            onRemove={() => setList((l) => l.filter((x) => x.uid !== e.uid))}
            onAnotherSeason={() => {
              setList((l) => [
                ...l,
                {
                  ...e,
                  uid,
                  season: null,
                  seasonSuggested: false,
                  note: "",
                  lowers: e.lowers.map((x) => ({ ...x, on: false })),
                },
              ]);
              setUid((n) => n + 1);
            }}
            sel={sel}
          />
        ))}

        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={addToRoster}
            onChange={(e) => setAddToRoster(e.target.checked)}
          />
          Also add them to the series roster when they are not on it yet
        </label>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            disabled={!list.length || busy}
            onClick={() => void save()}
            data-testid="assign-save"
          >
            {busy
              ? "Saving…"
              : `Save ${list.length || ""} assignment${list.length === 1 ? "" : "s"}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EntryCard({
  entry: e,
  who,
  tier,
  series,
  allSeries,
  onPatch,
  onRemove,
  onAnotherSeason,
  sel,
}: {
  entry: Entry;
  who: Entity | undefined;
  tier: string;
  series: SeriesRow[];
  allSeries: SeriesRow[];
  onPatch: (p: Partial<Entry>) => void;
  onRemove: () => void;
  onAnotherSeason: () => void;
  sel: string;
}) {
  const s = series.find((x) => x.id === e.seriesId);
  const seasons = s ? seriesSeasonNames(s) : [];
  const hint = e.seasonHint;
  const rankWhy =
    e.rankHint.source === "same"
      ? "their rank on this ability"
      : e.rankHint.source === "chain"
        ? `their rank on ${labelOf(e.rankHint.from ?? "")}`
        : e.rankHint.source === "category"
          ? `their best ${tier} rank (${labelOf(e.rankHint.from ?? "")})`
          : "the archive default";
  return (
    <section
      className="grid gap-2 rounded-lg border border-border bg-card/60 p-3 text-xs"
      data-testid="assign-entry"
    >
      <div className="flex items-center justify-between gap-2">
        <b className="text-sm">{who?.name ?? "Character"}</b>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${who?.name ?? "character"}`}
          className="grid h-8 w-8 place-items-center text-muted-foreground hover:text-destructive"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {hint && (
        <p className="flex items-start gap-1.5 text-muted-foreground">
          <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <span>
            {who?.name ?? "They"} had {labelOf(hint.higher)} by {seasonText(hint, allSeries)}, so
            this is held at least by then.
          </span>
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <label className="grid gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Series
          </span>
          <select
            className={sel}
            value={e.seriesId ?? ""}
            onChange={(ev) =>
              onPatch({ seriesId: ev.target.value || null, season: null, seasonSuggested: false })
            }
          >
            <option value="">Global (no series)</option>
            {series.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Season {e.seasonSuggested && <em className="not-italic text-accent">suggested</em>}
          </span>
          <select
            className={sel}
            disabled={!e.seriesId}
            value={e.season ?? ""}
            onChange={(ev) =>
              onPatch({
                season: ev.target.value ? Number(ev.target.value) : null,
                seasonSuggested: false,
              })
            }
          >
            <option value="">Series-wide</option>
            {seasons.map((n, i) => (
              <option key={i} value={i + 1}>
                S{i + 1}
                {n !== `Season ${i + 1}` ? ` · ${n}` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="col-span-2 grid gap-1 sm:col-span-1">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Rank {e.rankSuggested && <em className="not-italic text-accent">suggested</em>}
          </span>
          <select
            className={sel}
            value={e.level}
            onChange={(ev) => onPatch({ level: Number(ev.target.value), rankSuggested: false })}
          >
            {ABILITY_RANKS.map((n) => (
              <option key={n} value={n}>
                {categoryRankLabel(tier, n)} · {ABILITY_RANK_META[n].shortTitle}
              </option>
            ))}
          </select>
        </label>
      </div>
      {e.rankSuggested && <p className="text-muted-foreground">Rank suggested from {rankWhy}.</p>}
      <input
        value={e.note}
        onChange={(ev) => onPatch({ note: ev.target.value })}
        placeholder="Note (optional)"
        aria-label="Note"
        className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
      />
      {e.lowers.length > 0 && (
        <div className="grid gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Suggested: lower steps they do not hold yet
          </span>
          <div className="flex flex-wrap gap-1.5">
            {e.lowers.map((l, i) => (
              <label
                key={l.ability}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border px-2.5 py-1"
              >
                <input
                  type="checkbox"
                  checked={l.on}
                  onChange={() =>
                    onPatch({ lowers: e.lowers.map((x, j) => (j === i ? { ...x, on: !x.on } : x)) })
                  }
                />
                {labelOf(l.ability)}
                <span className="text-muted-foreground">({l.chain})</span>
              </label>
            ))}
          </div>
        </div>
      )}
      <div>
        <button
          type="button"
          onClick={onAnotherSeason}
          className="inline-flex min-h-8 items-center gap-1 text-accent hover:underline"
        >
          <Plus className="h-3 w-3" /> Another season for {who?.name ?? "them"}
        </button>
      </div>
    </section>
  );
}
