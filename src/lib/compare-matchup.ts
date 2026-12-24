/**
 * Pure matchup analytics & featured rivalry helpers shared by /compare and unit tests.
 */
import type { Entity } from "@/lib/entities";

export interface FeaturedRivalryDef {
  id: string;
  label: string;
  a: string;
  b: string;
}

export const FEATURED_RIVALRIES: readonly FeaturedRivalryDef[] = [
  { id: "ethan-elizah", label: "Ethan vs Elizah", a: "ethan", b: "elizah" },
  { id: "zayn-alt", label: "Zayn vs Alt Zayn", a: "zayn", b: "alt zayn" },
  { id: "xinea-nytheris", label: "Xinea vs Nytheris", a: "xinea", b: "nytheris" },
  { id: "grace-azwar", label: "Grace vs Azwar", a: "grace", b: "azwar" },
  { id: "khalid-isaac", label: "Khalid vs Isaac", a: "khalid", b: "isaac" },
  { id: "lucan-arashi", label: "Lucan vs Arashi", a: "lucan", b: "arashi" },
  { id: "norman-corvani", label: "Norman vs Corvani", a: "norman", b: "corvani" },
  { id: "diablo-ethan", label: "Diablo vs Ethan", a: "diablo", b: "ethan" },
];

export interface ResolvedRivalry {
  id: string;
  label: string;
  left: Entity;
  right: Entity;
}

function findCharByHint(chars: readonly Entity[], hint: string): Entity | undefined {
  const key = hint.trim().toLowerCase();
  return (
    chars.find((c) => c.name.trim().toLowerCase() === key) ??
    chars.find((c) => c.name.trim().toLowerCase().includes(key))
  );
}

/** Resolves featured rivalries against the currently visible (spoiler-safe) roster. */
export function resolveFeaturedRivalries(chars: readonly Entity[]): ResolvedRivalry[] {
  const out: ResolvedRivalry[] = [];
  for (const r of FEATURED_RIVALRIES) {
    const left = findCharByHint(chars, r.a);
    const right = findCharByHint(chars, r.b);
    if (left && right && left.id !== right.id) {
      out.push({ id: r.id, label: r.label, left, right });
    }
  }
  return out;
}

export interface MatchupStatRow {
  l?: number | undefined;
  r?: number | undefined;
}

export interface MatchupSummary {
  totalLeft: number;
  totalRight: number;
  delta: number;
  leadSide: "left" | "right" | "even";
  winsLeft: number;
  winsRight: number;
  ties: number;
  sharedCount: number;
  uniqueLeft: number;
  uniqueRight: number;
  overlapPct: number;
}

/** Computes aggregate stat leads and ability overlap percentages for a pair of fighters. */
export function computeMatchupSummary(
  leftAbilities: readonly string[],
  rightAbilities: readonly string[],
  statRows: readonly MatchupStatRow[],
): MatchupSummary {
  let totalLeft = 0;
  let totalRight = 0;
  let winsLeft = 0;
  let winsRight = 0;
  let ties = 0;

  for (const row of statRows) {
    const l = typeof row.l === "number" && Number.isFinite(row.l) ? row.l : 0;
    const r = typeof row.r === "number" && Number.isFinite(row.r) ? row.r : 0;
    if (l === 0 && r === 0) continue;
    totalLeft += l;
    totalRight += r;
    if (l > r) winsLeft += 1;
    else if (r > l) winsRight += 1;
    else ties += 1;
  }

  const leftSet = new Set(leftAbilities);
  const rightSet = new Set(rightAbilities);
  let sharedCount = 0;
  for (const ab of leftSet) {
    if (rightSet.has(ab)) sharedCount += 1;
  }
  const unionCount = leftSet.size + rightSet.size - sharedCount;
  const overlapPct = unionCount > 0 ? Math.round((sharedCount / unionCount) * 100) : 0;
  const delta = totalLeft - totalRight;

  return {
    totalLeft,
    totalRight,
    delta,
    leadSide: delta > 0 ? "left" : delta < 0 ? "right" : "even",
    winsLeft,
    winsRight,
    ties,
    sharedCount,
    uniqueLeft: Math.max(0, leftSet.size - sharedCount),
    uniqueRight: Math.max(0, rightSet.size - sharedCount),
    overlapPct,
  };
}

export interface CompareRadarStatsInput {
  power?: number | undefined;
  agility?: number | undefined;
  speed?: number | undefined;
  tactical_iq?: number | undefined;
  clan_mastery?: number | undefined;
  weapon_proficiency?: number | undefined;
}

export interface CompareRadarPoint {
  key: "overlap" | "lethality" | "speed" | "versatility";
  metric: string;
  left: number;
  right: number;
}

function clamp100(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function val(n: number | undefined): number {
  return typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

/**
 * Derives the four comparison radar axes (0–100) from resolved character stats & abilities:
 * - Ability Overlap: share of each character's own kit held by the opponent
 * - Lethality: weighted blend of Power (55%), Weapon Proficiency (30%), and Clan Mastery (15%)
 * - Speed: Agility (or top-level Speed if provided)
 * - Versatility: Tactical IQ (40%), Clan Mastery (25%), and kit breadth (35%)
 */
export function computeCompareRadarMetrics(
  leftAbilities: readonly string[],
  rightAbilities: readonly string[],
  leftStats: CompareRadarStatsInput,
  rightStats: CompareRadarStatsInput,
): CompareRadarPoint[] {
  const leftSet = new Set(leftAbilities.map((a) => a.trim().toLowerCase()).filter(Boolean));
  const rightSet = new Set(rightAbilities.map((a) => a.trim().toLowerCase()).filter(Boolean));
  let shared = 0;
  for (const ab of leftSet) {
    if (rightSet.has(ab)) shared += 1;
  }

  const overlapLeft = leftSet.size > 0 ? clamp100((shared / leftSet.size) * 100) : 0;
  const overlapRight = rightSet.size > 0 ? clamp100((shared / rightSet.size) * 100) : 0;

  const lethalityOf = (s: CompareRadarStatsInput) =>
    clamp100(val(s.power) * 0.55 + val(s.weapon_proficiency) * 0.3 + val(s.clan_mastery) * 0.15);

  const speedOf = (s: CompareRadarStatsInput) => clamp100(Math.max(val(s.agility), val(s.speed)));

  const versatilityOf = (s: CompareRadarStatsInput, kitSize: number) =>
    clamp100(
      val(s.tactical_iq) * 0.4 + val(s.clan_mastery) * 0.25 + Math.min(100, kitSize * 16) * 0.35,
    );

  return [
    { key: "overlap", metric: "Ability Overlap", left: overlapLeft, right: overlapRight },
    {
      key: "lethality",
      metric: "Lethality",
      left: lethalityOf(leftStats),
      right: lethalityOf(rightStats),
    },
    { key: "speed", metric: "Speed", left: speedOf(leftStats), right: speedOf(rightStats) },
    {
      key: "versatility",
      metric: "Versatility",
      left: versatilityOf(leftStats, leftSet.size),
      right: versatilityOf(rightStats, rightSet.size),
    },
  ];
}
