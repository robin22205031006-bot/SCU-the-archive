/**
 * Staff ability assignment rules (browser-safe, pure; no Supabase, no React).
 *
 * One data path: every assignment is a `character_abilities` row (entity, ability, series,
 * season, level = in-category rank 1..5, note). This module only plans and suggests; the
 * shared dialog (src/components/ability-assign-dialog.tsx) does the checked writes.
 *
 * - Sub abilities: the Codex canon tree (branch → ability → techniques inside it) gives each
 *   technique its parent ability, so staff adding people to a technique are offered the
 *   parent's holders.
 * - Upgrade chains: FX lineages (defaults + admin overrides, lowest first). Chains whose label
 *   says "order unconfirmed" or "not an upgrade" never produce suggestions.
 * - Suggestions are suggestions only: nothing here writes, and the dialog labels every
 *   prefilled value "suggested" until staff change or save it.
 */

export interface AssignRow {
  id?: string | undefined;
  entity_id: string;
  ability_key: string;
  level: number;
  series_id: string | null;
  season_number: number | null;
  note?: string | null | undefined;
}

export interface SeasonRef {
  seriesId: string | null;
  seasonNumber: number | null;
}

export interface UpgradeChain {
  id: string;
  label: string;
  /** Lowest first, apex last. */
  steps: string[];
}

export interface CanonGroupLike {
  name: string;
  branch: string;
  tier: string;
  holders: readonly string[];
  leaves: readonly string[];
}

export type KeyOf = (name: string) => string;

/** Default ability identity: lower-case words joined by "_", apostrophes and "*" dropped. */
export const defaultKeyOf: KeyOf = (name) =>
  String(name)
    .replace(/[’'`]/g, "")
    .replace(/\*$/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const UNCONFIRMED = /order unconfirmed|not an upgrade/i;

/** Upgrade chains that may drive suggestions: unconfirmed or "related" chains are dropped. */
export function confirmedChains(lineages: readonly UpgradeChain[]): UpgradeChain[] {
  return lineages.filter((l) => !UNCONFIRMED.test(l.label) && l.steps.length >= 2);
}

/* ---------- sub abilities (Codex canon tree) ---------- */

export interface AbilityParent {
  /** The parent ability (the Codex ability the technique sits inside). */
  name: string;
  branch: string;
  tier: string;
}

/** The parent ability of a technique in the Codex tree, or null for top-level abilities. */
export function abilityParent(
  name: string,
  groups: readonly CanonGroupLike[],
  keyOf: KeyOf = defaultKeyOf,
): AbilityParent | null {
  const k = keyOf(name);
  if (!k) return null;
  // A name that is itself a Codex ability is top level, even if a technique shares it.
  if (groups.some((g) => keyOf(g.name) === k)) return null;
  for (const g of groups) {
    if (g.leaves.some((l) => keyOf(l) === k))
      return { name: g.name, branch: g.branch, tier: g.tier };
  }
  return null;
}

/** The techniques inside a Codex ability (empty for techniques and unknown names). */
export function abilityChildren(
  name: string,
  groups: readonly CanonGroupLike[],
  keyOf: KeyOf = defaultKeyOf,
): string[] {
  const k = keyOf(name);
  const g = groups.find((x) => keyOf(x.name) === k);
  return g ? g.leaves.map((l) => l.replace(/\*$/, "")) : [];
}

/** Codex tier category of an ability or technique (techniques take their parent's tier). */
export function canonTier(
  name: string,
  groups: readonly CanonGroupLike[],
  keyOf: KeyOf = defaultKeyOf,
): string | null {
  const k = keyOf(name);
  const g = groups.find((x) => keyOf(x.name) === k);
  if (g) return g.tier;
  return abilityParent(name, groups, keyOf)?.tier ?? null;
}

/** Deduplicated Codex canon holder names for an ability (falls back to its parent group for leaves). */
export function canonHoldersForAbility(
  name: string,
  groups: readonly CanonGroupLike[],
  keyOf: KeyOf = defaultKeyOf,
): string[] {
  const k = keyOf(name);
  if (!k) return [];
  const exact = groups.filter((g) => keyOf(g.name) === k);
  const source = exact.length ? exact : groups.filter((g) => g.leaves.some((l) => keyOf(l) === k));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const g of source) {
    for (const h of g.holders) {
      const clean = String(h).trim();
      const hk = clean.toLowerCase();
      if (!clean || seen.has(hk)) continue;
      seen.add(hk);
      out.push(clean);
    }
  }
  return out;
}

export interface CarryOverPerson {
  entityId: string;
  /** Where the person holds the parent (earliest), carried onto the sub ability. */
  from: SeasonRef;
  /** Their rank on the parent (latest row), carried onto the sub ability. */
  level: number | null;
}

/**
 * People holding the parent ability who do not hold the sub ability yet (any season counts as
 * holding it, so existing ties are never offered again).
 */
export function carryOverCandidates(args: {
  parentHolderIds: readonly string[];
  subHolderIds: readonly string[];
  rows: readonly AssignRow[];
  parent: string;
  sub: string;
  seriesOrder?: readonly string[] | undefined;
  keyOf?: KeyOf | undefined;
}): CarryOverPerson[] {
  const keyOf = args.keyOf ?? defaultKeyOf;
  const pk = keyOf(args.parent);
  const sk = keyOf(args.sub);
  const has = new Set(args.subHolderIds);
  for (const r of args.rows) if (keyOf(r.ability_key) === sk) has.add(r.entity_id);
  const out: CarryOverPerson[] = [];
  const seen = new Set<string>();
  for (const id of args.parentHolderIds) {
    if (!id || has.has(id) || seen.has(id)) continue;
    seen.add(id);
    const own = args.rows.filter((r) => r.entity_id === id && keyOf(r.ability_key) === pk);
    const placed = own.filter((r) => r.series_id);
    const first = placed.sort((a, b) => compareSeason(refOf(a), refOf(b), args.seriesOrder))[0];
    const last = latestRow(own, args.seriesOrder);
    out.push({
      entityId: id,
      from: first ? refOf(first) : { seriesId: null, seasonNumber: null },
      level: last ? clampLevel(last.level) : null,
    });
  }
  return out;
}

/* ---------- seasons ---------- */

export const refOf = (r: {
  series_id?: string | null | undefined;
  season_number?: number | null | undefined;
}): SeasonRef => ({
  seriesId: r.series_id ?? null,
  seasonNumber: r.series_id ? (r.season_number ?? null) : null,
});

/**
 * Story order of two placements: global (no series) first, then series in the given order
 * (unknown series after known ones, by id), then series-wide before season 1, 2, …
 */
export function compareSeason(
  a: SeasonRef,
  b: SeasonRef,
  seriesOrder: readonly string[] = [],
): number {
  const idx = (s: string | null) => {
    if (!s) return -1;
    const i = seriesOrder.indexOf(s);
    return i < 0 ? seriesOrder.length : i;
  };
  const d = idx(a.seriesId) - idx(b.seriesId);
  if (d) return d;
  if (a.seriesId !== b.seriesId) return String(a.seriesId).localeCompare(String(b.seriesId));
  return (a.seasonNumber ?? 0) - (b.seasonNumber ?? 0);
}

function latestRow(rows: readonly AssignRow[], order?: readonly string[]): AssignRow | undefined {
  return [...rows].sort((a, b) => compareSeason(refOf(b), refOf(a), order))[0];
}

const clampLevel = (n: unknown): number => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) ? Math.min(5, Math.max(1, v)) : 1;
};

/* ---------- smart suggestions ---------- */

export interface SeasonSuggestion extends SeasonRef {
  /** The higher ability the character already holds there. */
  higher: string;
  chain: string;
}

/**
 * If the character holds a higher step of the ability's (confirmed) upgrade chain in a
 * placed season, the ability is held at least by then: returns the earliest such season.
 */
export function suggestSeason(args: {
  entityId: string;
  ability: string;
  rows: readonly AssignRow[];
  chains: readonly UpgradeChain[];
  seriesOrder?: readonly string[] | undefined;
  keyOf?: KeyOf | undefined;
}): SeasonSuggestion | null {
  const keyOf = args.keyOf ?? defaultKeyOf;
  const k = keyOf(args.ability);
  let best: SeasonSuggestion | null = null;
  for (const chain of confirmedChains(args.chains)) {
    const steps = chain.steps.map(keyOf);
    const i = steps.indexOf(k);
    if (i < 0) continue;
    const higher = new Set(steps.slice(i + 1));
    for (const r of args.rows) {
      if (r.entity_id !== args.entityId || !r.series_id) continue;
      if (!higher.has(keyOf(r.ability_key))) continue;
      const ref = refOf(r);
      if (!best || compareSeason(ref, best, args.seriesOrder) < 0)
        best = { ...ref, higher: r.ability_key, chain: chain.label };
    }
  }
  return best;
}

export interface LowerSuggestion {
  /** The lower chain step (as written in the chain). */
  ability: string;
  chain: string;
}

/**
 * Adding a higher ability: lower steps of its confirmed chains the character holds nowhere
 * (no row, not on their card) are offered, nearest first. Never written without staff.
 */
export function suggestLowerAbilities(args: {
  entityId: string;
  ability: string;
  rows: readonly AssignRow[];
  heldNames?: readonly string[] | undefined;
  chains: readonly UpgradeChain[];
  keyOf?: KeyOf | undefined;
}): LowerSuggestion[] {
  const keyOf = args.keyOf ?? defaultKeyOf;
  const k = keyOf(args.ability);
  const held = new Set<string>((args.heldNames ?? []).map(keyOf));
  for (const r of args.rows) if (r.entity_id === args.entityId) held.add(keyOf(r.ability_key));
  const out: LowerSuggestion[] = [];
  const seen = new Set<string>();
  for (const chain of confirmedChains(args.chains)) {
    const keys = chain.steps.map(keyOf);
    const i = keys.indexOf(k);
    for (let j = i - 1; j >= 0; j--) {
      const lk = keys[j]!;
      if (held.has(lk) || seen.has(lk) || lk === k) continue;
      seen.add(lk);
      out.push({ ability: chain.steps[j]!, chain: chain.label });
    }
  }
  return out;
}

export type RankSource = "same" | "chain" | "category" | "default";
export interface RankSuggestion {
  rank: number;
  source: RankSource;
  /** The ability the rank was taken from (absent for the default). */
  from?: string | undefined;
}

/**
 * Rank (1..5 within the ability's category) to prefill: the character's latest rank on the
 * same ability, else on the nearest step of a confirmed chain, else their best rank on an
 * ability of the same category, else Rank I (the archive default).
 */
export function suggestRank(args: {
  entityId: string;
  ability: string;
  rows: readonly AssignRow[];
  chains: readonly UpgradeChain[];
  tierOf: (name: string) => string;
  seriesOrder?: readonly string[] | undefined;
  keyOf?: KeyOf | undefined;
}): RankSuggestion {
  const keyOf = args.keyOf ?? defaultKeyOf;
  const k = keyOf(args.ability);
  const mine = args.rows.filter((r) => r.entity_id === args.entityId);
  const same = latestRow(
    mine.filter((r) => keyOf(r.ability_key) === k),
    args.seriesOrder,
  );
  if (same) return { rank: clampLevel(same.level), source: "same", from: same.ability_key };

  let near: { dist: number; row: AssignRow } | null = null;
  for (const chain of confirmedChains(args.chains)) {
    const keys = chain.steps.map(keyOf);
    const i = keys.indexOf(k);
    if (i < 0) continue;
    for (const r of mine) {
      const j = keys.indexOf(keyOf(r.ability_key));
      if (j < 0 || j === i) continue;
      const dist = Math.abs(j - i);
      if (
        !near ||
        dist < near.dist ||
        (dist === near.dist && compareSeason(refOf(r), refOf(near.row), args.seriesOrder) > 0)
      )
        near = { dist, row: r };
    }
  }
  if (near)
    return { rank: clampLevel(near.row.level), source: "chain", from: near.row.ability_key };

  const tier = args.tierOf(args.ability);
  let best: AssignRow | null = null;
  for (const r of mine) {
    if (args.tierOf(r.ability_key) !== tier) continue;
    if (!best || clampLevel(r.level) > clampLevel(best.level)) best = r;
  }
  if (best) return { rank: clampLevel(best.level), source: "category", from: best.ability_key };
  return { rank: 1, source: "default" };
}

/** "Mythic · Rank II": the ability's tier category and its in-category rank. */
export function categoryRankLabel(tier: string, level: number): string {
  const roman = ["I", "II", "III", "IV", "V"][clampLevel(level) - 1];
  return `${tier} · Rank ${roman}`;
}

/* ---------- downgrade detection ---------- */

export interface LevelDowngrade {
  entityId: string;
  target: SeasonRef;
  nextLevel: number;
  prevRow: AssignRow;
  prevRef: SeasonRef;
  prevLevel: number;
  /** True when the higher row sits in an earlier series/season; false when on the same tie or unplaced. */
  fromEarlierSeason: boolean;
}

/**
 * Flags any wanted assignment whose level is lower than an existing stored row for the same
 * character + ability — prioritizing earlier placed seasons/series (so staff explicitly confirm
 * downgrading a rank from a previous season), and also catching downgrades on the exact same tie
 * or from a higher global/series-wide row.
 */
export function findLevelDowngrades(args: {
  ability: string;
  wanted: ReadonlyArray<{
    entityId: string;
    seriesId: string | null;
    seasonNumber: number | null;
    level: number;
  }>;
  rows: readonly AssignRow[];
  seriesOrder?: readonly string[] | undefined;
  keyOf?: KeyOf | undefined;
}): LevelDowngrade[] {
  const keyOf = args.keyOf ?? defaultKeyOf;
  const k = keyOf(args.ability);
  const byEntity = new Map<string, AssignRow[]>();
  for (const r of args.rows) {
    if (keyOf(r.ability_key) !== k) continue;
    const list = byEntity.get(r.entity_id) ?? [];
    list.push(r);
    byEntity.set(r.entity_id, list);
  }
  const out: LevelDowngrade[] = [];
  for (const w of args.wanted) {
    const existing = byEntity.get(w.entityId);
    if (!existing?.length) continue;
    const target: SeasonRef = {
      seriesId: w.seriesId,
      seasonNumber: w.seriesId ? w.seasonNumber : null,
    };
    const nextLevel = clampLevel(w.level);
    let bestEarlier: AssignRow | null = null;
    let bestOther: AssignRow | null = null;
    for (const r of existing) {
      const rLevel = clampLevel(r.level);
      if (rLevel <= nextLevel) continue;
      const rRef = refOf(r);
      const cmp = compareSeason(rRef, target, args.seriesOrder);
      if (cmp < 0) {
        if (
          !bestEarlier ||
          rLevel > clampLevel(bestEarlier.level) ||
          (rLevel === clampLevel(bestEarlier.level) &&
            compareSeason(rRef, refOf(bestEarlier), args.seriesOrder) > 0)
        ) {
          bestEarlier = r;
        }
      } else if (cmp === 0 || !r.series_id || !target.seriesId) {
        if (!bestOther || rLevel > clampLevel(bestOther.level)) {
          bestOther = r;
        }
      }
    }
    const chosen = bestEarlier ?? bestOther;
    if (chosen) {
      out.push({
        entityId: w.entityId,
        target,
        nextLevel,
        prevRow: chosen,
        prevRef: refOf(chosen),
        prevLevel: clampLevel(chosen.level),
        fromEarlierSeason: Boolean(bestEarlier),
      });
    }
  }
  return out;
}

/* ---------- write plan ---------- */

export interface WantedAssignment {
  entityId: string;
  abilityKey: string;
  seriesId: string | null;
  seasonNumber: number | null;
  level: number;
  note?: string | null | undefined;
}

export interface AssignPlan {
  inserts: WantedAssignment[];
  updates: Array<{ id: string; level: number; note: string | null; want: WantedAssignment }>;
  /** Already stored exactly (or an existing tie the caller asked to keep). */
  skipped: WantedAssignment[];
}

const tieKey = (
  entity: string,
  ability: string,
  series: string | null,
  season: number | null,
  keyOf: KeyOf,
) => `${entity}|${keyOf(ability)}|${series ?? ""}|${series ? (season ?? "") : ""}`;

/**
 * Turns wanted assignments into inserts/updates against the stored rows. A tie is one
 * character + ability + series + season; a stored tie is updated only when `updateExisting`
 * (the main add) and its rank or note changed, and skipped otherwise (carry-overs).
 * Duplicates inside `wanted` collapse to the last one.
 */
export function planAssignments(
  existing: readonly AssignRow[],
  wanted: readonly WantedAssignment[],
  options: { updateExisting?: boolean; keyOf?: KeyOf } = {},
): AssignPlan {
  const keyOf = options.keyOf ?? defaultKeyOf;
  const stored = new Map<string, AssignRow>();
  for (const r of existing)
    stored.set(tieKey(r.entity_id, r.ability_key, r.series_id, r.season_number, keyOf), r);
  const byTie = new Map<string, WantedAssignment>();
  for (const w of wanted) {
    const seasonNumber = w.seriesId ? w.seasonNumber : null;
    byTie.set(tieKey(w.entityId, w.abilityKey, w.seriesId, seasonNumber, keyOf), {
      ...w,
      seasonNumber,
      level: clampLevel(w.level),
    });
  }
  const plan: AssignPlan = { inserts: [], updates: [], skipped: [] };
  for (const [tie, w] of byTie) {
    const row = stored.get(tie);
    if (!row) {
      plan.inserts.push(w);
      continue;
    }
    const note = w.note?.trim() ? w.note.trim() : (row.note ?? null);
    const changed = clampLevel(row.level) !== w.level || (row.note ?? null) !== note;
    if (options.updateExisting && changed && row.id)
      plan.updates.push({ id: row.id, level: w.level, note, want: w });
    else plan.skipped.push(w);
  }
  return plan;
}
