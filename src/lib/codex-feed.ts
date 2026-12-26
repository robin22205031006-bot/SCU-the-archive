import { isFamilyRel } from "@/lib/family";
import { resolveCharacterStatusTimeline } from "@/lib/status-history";
import { codexCanon, codexCastName, isFreshArchiveRow } from "@/lib/codex-canon";
import { codexChains, type CodexFeedChain } from "@/lib/codex-chains";
import type { UpgradeChain } from "@/lib/ability-assign";
import {
  charactersNamingGroup,
  codexNameForTarget,
  createCharacterResolver,
  readStoryDossier,
  relationshipLinks,
} from "@/lib/story-dossier";
import { getAbilityOverrides, lookupAbility } from "@/lib/abilities";
import { codexMotForEmblemId } from "@/lib/emblem-catalog";
import {
  abilitySector,
  branchForAbility,
  branchSubGroup,
  canonicalCodexName,
  getBranchOverride,
  secondaryBranchesForAbility,
  type AbilitySector,
} from "@/lib/ability-branch";
import { tierDef } from "@/lib/character-tier";
import {
  ABILITY_RANK_META,
  buildAbilityRankMap,
  clampDbAbilityLevel,
  resolveAssignedAbilityRank,
  type CharacterAbilityRankRow,
} from "@/lib/ability-rank";
import {
  buildSeasonCompareOptions,
  readDossier,
  resolveNexusStats,
  type SeasonDossier,
} from "@/lib/nexus-season";

/**
 * Data the app hands to the embedded Codex (public/codex/index.html).
 * The Codex keeps its own story data as the source of truth: it only adds characters and
 * abilities it has not catalogued, and draws the season dossier from the same
 * entities.stats.dossier map the Nexus dossier reads, so every UI shows the same facts.
 */
export interface CodexFeedCharacter {
  name: string;
  aliases: string[];
  realName?: string | undefined;
  bloodline?: string | undefined;
  desc?: string | undefined;
  /** Portrait (resized data URL or https URL) from entities.image_url. */
  image?: string | undefined;
  /**
   * The Codex cast name this card is, decided by the same matcher every other style uses
   * (src/lib/codex-canon.ts). null = not in the Codex, so the Codex adds it as new.
   */
  codex?: string | null | undefined;
  /**
   * Story fields staff locked on the archive card (their edits win over the canon in every
   * style, the Codex included): the card's title, text and status are sent for those only.
   */
  locked?: Array<"title" | "text" | "status" | "realName" | "bloodline"> | undefined;
  title?: string | undefined;
  text?: string | undefined;
  status?: "alive" | "dead" | undefined;
  /** Character tier the other styles show (Mythic, Guardian, Legendary, ...). */
  tier?: { label: string; color: string } | undefined;
  /** True when staff locked the character's ability list in the archive (syncs holders into Codex branches). */
  lockedAbilities?: boolean | undefined;
  abilities?: string[] | undefined;
}
/** An archive timeline event the Codex Chronicle does not have yet. */
export interface CodexFeedEvent {
  title: string;
  era?: string | undefined;
  series?: string | undefined;
  desc?: string | undefined;
}
export interface CodexFeedRelation {
  /** "source is <rel> of target"; names are the archive's. */
  a: string;
  b: string;
  rel: "parent" | "sibling" | "spouse" | "ancestor";
}
export interface CodexFeedStatusStep {
  label: string;
  short: string;
  status: string;
  from?: string | undefined;
  transition: boolean;
  /** Dossier key ("seriesId:n") when the step is a season, so the Codex can jump to it. */
  season?: string | undefined;
}
export interface CodexFeedBond {
  a: string;
  b: string;
  /** Raw archive bond type: rival, mentor, ally, commands, kin, parent, sibling, spouse, ancestor... */
  rel: string;
  label?: string | undefined;
  /** Made after the canon baseline: a staff edit, shown even where the Codex has its own tie. */
  fresh?: boolean | undefined;
}
export interface CodexFeedGroup {
  name: string;
  kind: string;
  aka?: string[] | undefined;
  desc?: string | undefined;
  status?: string | undefined;
  locked?: Array<"name" | "desc" | "aka" | "status"> | undefined;
  members: string[];
  /** Characters whose records name this group (src/lib/story-dossier.ts), not memberships. */
  named?: string[] | undefined;
}
/** One section of the narrative story dossier (src/lib/story-dossier.ts). */
export interface CodexFeedStorySection {
  key: string;
  label: string;
  text: string;
  items: string[];
  /** Relationship entries as text runs; `to` is the Codex name of a linked character. */
  links?: Array<Array<{ t: string; to?: string | undefined }>> | undefined;
}
export interface CodexFeedStory {
  summary?: string | undefined;
  status?: string | undefined;
  sections: CodexFeedStorySection[];
}
export interface CodexFeedRanks {
  /** ability name -> rank 1..5 across the whole story */
  base: Record<string, number>;
  /** dossier season key -> ability name -> rank as of that season */
  seasons: Record<string, Record<string, number>>;
}
export interface CodexFeedSeries {
  title: string;
  desc?: string | undefined;
  /** Positional season titles ("" where unnamed), same as the shared Series page. */
  seasons: string[];
  /** Archive members (series_characters) by card name; the Codex adds them to the series roster. */
  members?: string[] | undefined;
  /** Season-specific roster additions (dossier["seriesId:n"].roster === true) by season number. */
  seasonMembers?: Record<string, string[]> | undefined;
  /** Season-specific roster exclusions (dossier["seriesId:n"].roster === false) by season number. */
  seasonExcluded?: Record<string, string[]> | undefined;
}
export interface CodexFeedPin {
  id: string;
  name: string;
  era?: string | undefined;
  faction?: string | undefined;
  report?: string | undefined;
  battles?: string | undefined;
  sentinels?: string[] | undefined;
  posX?: number | undefined;
  posY?: number | undefined;
}
export interface CodexFeedAtlas {
  world: { image: string; top: string; width: number; height: number };
  routes: { from: string; to: string; label: string }[];
  locations: unknown[];
  pins?: CodexFeedPin[] | undefined;
}
export interface CodexFeedMask {
  characters: boolean;
  abilities: boolean;
  archive: boolean;
  series: boolean;
}
/** Shared story seal (Admin panel): readers' Codex reads only up to this Chronicle event. */
export interface CodexFeedSeal {
  at: string | null;
  /** False for staff, who always see the whole story. */
  applies: boolean;
}
export interface CodexFeedAbility {
  key?: string | undefined;
  name: string;
  tier?: string | undefined;
  color?: string | undefined;
  desc?: string | undefined;
  holders: string[];
  /** App registry category (power, element, beast, art, role) to help place it in a Codex branch. */
  group?: string | undefined;
  /** Top-level sector: ability (supernatural power), skill (trained/tech/seal), or role. */
  sector?: AbilitySector | undefined;
  /** Shared Codex branch id (single source of truth across all 5 UIs). */
  branch?: string | undefined;
  /** Optional sub-group label inside the branch (e.g. Flame, Blue flame, Blood Curse, Demonic). */
  sub?: string | undefined;
  /** Additional branches where this ability/skill is cross-listed simultaneously. */
  secondaryBranches?: readonly string[] | undefined;
  /** Canonical Codex name when folding an alias (e.g. Omni Argon -> Omni-Ergon). */
  canonicalName?: string | undefined;
  /** True when an admin explicitly sorted/moved this entry into a specific branch or sector. */
  sorted?: boolean | undefined;
  /** Admin-selected shared emblem id from src/lib/emblem-catalog.ts. */
  emblem?: string | undefined;
  /** Matching native Codex MOT key for the selected emblem. */
  emblemMot?: string | undefined;
}
export interface CodexFeedSeason {
  key: string;
  label: string;
  series: string;
  codename?: string | undefined;
  role?: string | undefined;
  roles?: string[];
  status?: string | undefined;
  impact?: string | undefined;
  story?: string | undefined;
  gender?: string | undefined;
  philosophy?: string | undefined;
  bloodline?: string | undefined;
  orgs?: string[];
  weapons?: string[];
  abilities?: string[];
  stats: { key: string; label: string; value: number }[];
  /** Per-ability stat profiles (same data the Nexus stat wheel's ability selector reads). */
  profiles?: { name: string; stats: { key: string; label: string; value: number }[] }[];
  /** True when no stats are recorded at all (the wheel shows zeros). */
  empty?: boolean | undefined;
}
export interface CodexFeedMode {
  id: string;
  label: string;
  desc: string;
  signature?: boolean;
}
export interface CodexFeed {
  version: 1;
  staff: boolean;
  mode: string;
  modes: CodexFeedMode[];
  characters: CodexFeedCharacter[];
  abilities: CodexFeedAbility[];
  dossiers: Record<string, { seasons: CodexFeedSeason[] }>;
  /** Narrative story dossier per character (Origin, Relationships, Key events...). */
  story?: Record<string, CodexFeedStory>;
  relations: CodexFeedRelation[];
  /** Every character-to-character bond (the Nexus constellation's conduits). */
  bonds: CodexFeedBond[];
  /** Organizations, clans, bloodlines and factions with their character members. */
  groups: CodexFeedGroup[];
  /** Status history per character, from the same resolver the Nexus timeline uses. */
  status: Record<string, { current: string; steps: CodexFeedStatusStep[] }>;
  /** Series catalogue from the archive (Codex fills blanks and adds missing series only). */
  series: CodexFeedSeries[];
  /** Ability ranks per character, resolved like the Nexus rank map. */
  ranks: Record<string, CodexFeedRanks>;
  /**
   * Season-placed ability ties (character_abilities rows with a series): ability label, card
   * name, series title, season (null = series-wide) and rank. The Codex ability sheet lists them.
   */
  ties?: CodexFeedTie[];
  /**
   * Upgrade chains (FX lineages incl. admin overrides; "not an upgrade" dropped, "order
   * unconfirmed" sent with confirmed: false). The Codex HUD panel reads them live.
   */
  chains?: CodexFeedChain[];
  /** Rank names and colours shared with Nexus (index 0 = rank I). */
  rankMeta: { roman: string; title: string; color: string }[];
  /** Nexus atlas places, eras, landmarks and routes, redrawn by the Codex map. */
  atlas?: CodexFeedAtlas | undefined;
  /** Shared spoiler mask. Masked scopes are removed from the feed itself, not just hidden. */
  masked: CodexFeedMask;
  seal?: CodexFeedSeal;
  /** Archive-only timeline events, added to the Codex Chronicle. */
  events?: CodexFeedEvent[];
  /** Staff story edits shared through app_settings `codex_edits` (null = none saved yet). */
  edits?: unknown;
  /** Normalized keys/labels of built-in/canon abilities deleted by an admin across all 5 UIs. */
  hiddenAbilities?: string[] | undefined;
  /** Per-character ability color overrides (`[normChar][normAbility] -> { primary, secondary, preset }`). */
  charAbilityColors?:
    | Record<string, Record<string, { primary: string; secondary?: string; preset?: string }>>
    | undefined;
}

export interface CodexEntityInput {
  id?: string;
  name: string;
  image_url?: string | null;
  status?: string | null;
  kind?: string | undefined;
  alias?: string | null;
  role?: string | null;
  category?: string | null;
  abilities?: string[] | null;
  stats?: unknown;
  locked_fields?: string[] | null;
  character_tier?: string | null;
  /** Full description, when known (summary rows leave it out). */
  description?: string | null;
}
export interface CodexSeriesInput {
  id: string;
  title: string;
  description?: string | null;
  season_count?: number | null;
  season_names?: string[] | null;
}
export interface CodexRelationInput {
  id?: string;
  created_at?: string | null;
  source_id: string;
  target_id: string;
  rel: string;
  label?: string | null;
}
export interface CodexFeedTie {
  a: string;
  c: string;
  s: string;
  n: number | null;
  l: number;
}
export interface CodexAbilityRowInput extends CharacterAbilityRankRow {
  entity_id: string;
}
export interface CodexMembershipInput {
  character_id: string;
  group_id: string;
}
export interface CodexAbilityInput {
  key?: string | undefined;
  label: string;
  tier?: string | undefined;
  color?: string | undefined;
  description?: string | undefined;
  group?: string | undefined;
}

const clip = (s: unknown, n: number) => {
  const t = typeof s === "string" ? s.trim() : "";
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};
/** Only real images may reach the Codex frame: resized data URLs or https links. */
export function safePortrait(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(t) && t.length < 400_000)
    return t;
  if (/^https:\/\/[^\s"'<>]+$/.test(t) && t.length < 2000) return t;
  return undefined;
}
/** Display name for an archive ability key: the registry label Nexus shows, else "aldercrest_arcane" -> "Aldercrest Arcane". */
export function abilityLabel(raw: string): string {
  const t = raw.trim();
  if (!t) return t;
  const def = lookupAbility(t);
  if (def?.label) return def.label;
  if (t.includes("_") || t === t.toLowerCase())
    return t
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  return t;
}
const labels = (v: string[]) => {
  const out: string[] = [];
  for (const x of v) {
    const l = abilityLabel(x);
    if (l && !out.some((o) => o.toLowerCase() === l.toLowerCase())) out.push(l);
  }
  return out;
};
const list = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()) : [];

function hasEntry(d: SeasonDossier | undefined): boolean {
  if (!d) return false;
  return Object.values(d).some((v) =>
    Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.keys(v).length > 0 : !!v,
  );
}

/** Season rail for one character: only seasons that actually hold dossier data or stats. */
export function codexSeasonsFor(
  stats: unknown,
  seriesList: ReadonlyArray<CodexSeriesInput>,
): CodexFeedSeason[] {
  const dossier = readDossier(stats);
  const options = buildSeasonCompareOptions({ stats, seriesList });
  const out: CodexFeedSeason[] = [];
  for (const o of options) {
    const entry = dossier[o.key];
    if (!o.hasStats && !hasEntry(entry)) continue;
    const d: SeasonDossier = entry ?? {};
    const resolved = resolveNexusStats(stats, o.key === "all" ? null : o.key, null);
    const values = resolved.some((s) => s.value > 0) ? resolved : [];
    const seriesTitle = o.seriesId
      ? (seriesList.find((s) => s.id === o.seriesId)?.title ?? "Series")
      : "All seasons";
    const label = o.key === "all" ? "Base" : o.label.split(" · ").slice(1).join(" · ") || o.label;
    out.push({
      key: o.key,
      label: clip(label, 40),
      series: clip(seriesTitle, 40),
      codename: clip(d.codename, 80) || undefined,
      role: clip(d.role, 60) || undefined,
      roles: list(d.roles).slice(0, 6),
      status: clip(d.status, 40) || undefined,
      impact: clip(d.impact, 400) || undefined,
      story: clip(d.story, 1600) || undefined,
      gender: clip(d.gender, 20) || undefined,
      philosophy: clip(d.philosophy, 300) || undefined,
      bloodline: clip(d.bloodline, 120) || undefined,
      orgs: list(d.organizations).slice(0, 12),
      weapons: list(d.weapons).slice(0, 12),
      abilities: labels(list(d.abilityKeys)).slice(0, 24),
      stats: values,
      profiles: Object.keys(d.abilityStats ?? {})
        .slice(0, 12)
        .map((name) => ({
          name: clip(abilityLabel(name), 60),
          stats: resolveNexusStats(stats, o.key === "all" ? null : o.key, name),
        }))
        .filter((p) => p.name && p.stats.some((x) => x.value > 0)),
    });
  }
  return out;
}

/** Staff-locked story fields of an archive card, for the Codex to show instead of its own. */
function lockedStory(e: CodexEntityInput): Partial<CodexFeedCharacter> {
  const locked = new Set(e.locked_fields ?? []);
  const out: Partial<CodexFeedCharacter> = {};
  const marks: Array<"title" | "text" | "status" | "realName" | "bloodline"> = [];
  if (locked.has("alias") && e.alias?.trim()) {
    out.title = clip(e.alias.split(/\s*·\s*/).join(", "), 200);
    marks.push("title");
  }
  if (locked.has("description") && e.description?.trim()) {
    out.text = clip(e.description, 2400);
    marks.push("text");
  }
  if (locked.has("status") && e.status?.trim()) {
    out.status = /dead/i.test(e.status) ? "dead" : "alive";
    marks.push("status");
  }
  if (locked.has("stats") && e.stats && typeof e.stats === "object" && !Array.isArray(e.stats)) {
    const st = e.stats as Record<string, unknown>;
    if (typeof st["real_name"] === "string" && st["real_name"].trim()) {
      out.realName = clip(st["real_name"], 120);
      marks.push("realName");
    }
    if (typeof st["bloodline"] === "string" && st["bloodline"].trim()) {
      out.bloodline = clip(st["bloodline"], 120);
      marks.push("bloodline");
    }
  }
  if (marks.length) out.locked = marks;
  return out;
}

function feedTies(
  rows: ReadonlyArray<CodexAbilityRowInput>,
  cardName: ReadonlyMap<string | undefined, string>,
  series: ReadonlyArray<CodexSeriesInput>,
): CodexFeedTie[] {
  const title = new Map(series.map((s) => [s.id, s.title]));
  const out: CodexFeedTie[] = [];
  for (const r of rows) {
    const c = cardName.get(r.entity_id);
    const s = r.series_id ? title.get(r.series_id) : undefined;
    if (!c || !s) continue;
    out.push({
      a: clip(abilityLabel(r.ability_key), 80),
      c: clip(c, 80),
      s: clip(s, 80),
      n: r.season_number ?? null,
      l: clampDbAbilityLevel(r.level),
    });
    if (out.length >= 3000) break;
  }
  return out;
}

let canonNamesCache: string[] | null = null;
/** Codex ability and technique names, so chain steps show under their canon names. */
function canonAbilityNames(): string[] {
  if (!canonNamesCache)
    canonNamesCache = codexCanon.groups.flatMap((g) => [g.name, ...(g.leaves ?? [])]);
  return canonNamesCache;
}

export function buildCodexFeed({
  entities,
  series,
  abilities,
  staff,
  mode,
  modes,
  relations = [],
  groups = [],
  memberships = [],
  abilityRows = [],
  masked = { characters: false, abilities: false, archive: false, series: false },
  events = [],
  edits = null,
  seal = { at: null, applies: false },
  seriesMembers = [],
  chains = [],
  charAbilityColors = {},
}: {
  /** Per-character ability color overrides. */
  charAbilityColors?: Record<
    string,
    Record<string, { primary: string; secondary?: string; preset?: string }>
  >;
  /** Upgrade lineages (useAbilityLineages: admin overrides, else the defaults). */
  chains?: ReadonlyArray<UpgradeChain>;
  seriesMembers?: ReadonlyArray<{ series_id: string; character_id: string }>;
  seal?: CodexFeedSeal;
  events?: ReadonlyArray<{
    title: string;
    era?: string | null;
    series?: string | null;
    description?: string | null;
  }>;
  edits?: unknown;
  entities: ReadonlyArray<CodexEntityInput>;
  series: ReadonlyArray<CodexSeriesInput>;
  abilities: ReadonlyArray<CodexAbilityInput>;
  relations?: ReadonlyArray<CodexRelationInput>;
  groups?: ReadonlyArray<CodexEntityInput>;
  memberships?: ReadonlyArray<CodexMembershipInput>;
  abilityRows?: ReadonlyArray<CodexAbilityRowInput>;
  masked?: CodexFeedMask;
  staff: boolean;
  mode: string;
  modes: CodexFeedMode[];
}): CodexFeed {
  const characters: CodexFeedCharacter[] = [];
  const dossiers: CodexFeed["dossiers"] = {};
  const cardName = new Map(entities.map((e) => [e.id, e.name]));
  const holders = new Map<string, string[]>();
  const nameById = new Map<string, string>();
  const statusOut: CodexFeed["status"] = {};
  const ranksOut: CodexFeed["ranks"] = {};
  const rowsById = new Map<string, CodexAbilityRowInput[]>();
  for (const r of abilityRows) {
    const l = rowsById.get(r.entity_id) ?? [];
    l.push(r);
    rowsById.set(r.entity_id, l);
  }
  for (const e of entities) {
    if (e.kind && e.kind !== "character") continue;
    const name = e.name?.trim();
    if (!name) continue;
    if (e.id) nameById.set(e.id, name);
    const statsObj =
      e.stats && typeof e.stats === "object" && !Array.isArray(e.stats)
        ? (e.stats as Record<string, unknown>)
        : null;
    const realName =
      !masked.characters && typeof statsObj?.["real_name"] === "string"
        ? clip(statsObj["real_name"], 120) || undefined
        : undefined;
    const bloodline =
      !masked.characters && typeof statsObj?.["bloodline"] === "string"
        ? clip(statsObj["bloodline"], 120) || undefined
        : undefined;
    // The shared "characters" mask hides status, role, abilities and skills: none of it is sent.
    characters.push({
      name,
      ...(realName ? { realName } : {}),
      ...(bloodline ? { bloodline } : {}),
      aliases: (e.alias ?? "")
        .split(/[,/]/)
        .map((a) => a.trim())
        .filter(Boolean),
      desc: masked.characters ? undefined : clip(e.role || e.category, 280) || undefined,
      image: safePortrait(e.image_url),
      codex: codexCastName(name, e.alias ?? null),
      ...(masked.characters ? {} : lockedStory(e)),
      ...(() => {
        const t = masked.characters ? null : tierDef(e.character_tier);
        return t ? { tier: { label: t.label, color: t.color } } : {};
      })(),
      ...(!masked.characters && !masked.abilities && (e.locked_fields ?? []).includes("abilities")
        ? { lockedAbilities: true, abilities: labels(list(e.abilities)) }
        : {}),
    });
    if (masked.characters) continue;
    for (const ab of list(e.abilities)) {
      const k = abilityLabel(ab);
      const h = holders.get(k.toLowerCase()) ?? [];
      h.push(name);
      holders.set(k.toLowerCase(), h);
    }
    const seasons = masked.series ? [] : codexSeasonsFor(e.stats, series);
    if (seasons.length) dossiers[name] = { seasons };
    else if (!masked.series) {
      // Like Nexus, every character gets a dossier: a Base profile from the card's own
      // stats, at zero when nothing is recorded (flagged so the Codex can say so).
      const base = resolveNexusStats(e.stats, null, null);
      dossiers[name] = {
        seasons: [
          {
            key: "all",
            label: "Base",
            series: "All seasons",
            roles: [],
            orgs: [],
            weapons: [],
            abilities: labels(list(e.abilities)).slice(0, 24),
            stats: base,
            empty: !base.some((x) => x.value > 0),
          },
        ],
      };
    }
    const rows = e.id ? rowsById.get(e.id) : undefined;
    if (rows?.length) {
      const names = new Set<string>([...list(e.abilities), ...rows.map((r) => r.ability_key)]);
      for (const sn of seasons) for (const a of sn.abilities ?? []) names.add(a);
      const pick = (map: Record<string, number | undefined>) => {
        const o: Record<string, number> = {};
        for (const n of names) {
          const r = resolveAssignedAbilityRank(n, map);
          if (r) o[abilityLabel(n)] = r;
        }
        return o;
      };
      const seasonRanks: Record<string, Record<string, number>> = {};
      for (const sn of seasons) {
        const colon = sn.key.indexOf(":");
        if (colon <= 0) continue;
        const num = Number(sn.key.slice(colon + 1));
        if (!Number.isInteger(num) || num <= 0) continue;
        const m = pick(
          buildAbilityRankMap(rows, {
            seriesId: sn.key.slice(0, colon),
            seasonNumber: num,
            includePriorSeasons: true,
          }),
        );
        if (Object.keys(m).length) seasonRanks[sn.key] = m;
      }
      const base = pick(buildAbilityRankMap(rows));
      if (Object.keys(base).length || Object.keys(seasonRanks).length)
        ranksOut[name] = { base, seasons: seasonRanks };
    }
    if (!masked.series) {
      const tl = resolveCharacterStatusTimeline({
        entity: { id: e.id ?? name, name, status: e.status ?? null, stats: e.stats },
        seriesList: series,
      });
      if (tl.steps.length > 1 || tl.transitions.length) {
        statusOut[name] = {
          current: clip(tl.currentStatus, 40),
          steps: tl.steps.slice(0, 40).map((st) => ({
            label: clip(st.label, 80),
            short: clip(st.shortLabel, 40),
            status: clip(st.status, 40),
            from: clip(st.fromStatus, 40) || undefined,
            transition: st.isTransition,
            season:
              st.seriesId && st.seasonNumber ? `${st.seriesId}:${st.seasonNumber}` : undefined,
          })),
        };
      }
    }
  }
  const seen = new Set<string>();
  const abilityOut: CodexFeedAbility[] = [];
  const allOverrides = getAbilityOverrides();
  const push = (
    name: string,
    desc?: string,
    group?: string,
    key?: string,
    tier?: string,
    color?: string,
  ) => {
    name = abilityLabel(name);
    const k = name.trim().toLowerCase();
    if (!k || seen.has(k)) return;
    seen.add(k);
    // The "abilities" mask hides who holds what.
    const h = masked.abilities ? [] : (holders.get(k) ?? []);
    if (!h.length && !desc && !tier) return;
    const brMeta = branchForAbility(name.trim(), desc, group, key);
    const subGrp = branchSubGroup(name.trim(), desc, group, key);
    const secBranches = secondaryBranchesForAbility(name.trim(), key);
    const canonNm = canonicalCodexName(name.trim(), key);
    const adminSort = getBranchOverride(name.trim(), key);
    const adminOvEntry =
      (key
        ? allOverrides[
            key
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_|_$/g, "")
          ]
        : undefined) ??
      allOverrides[
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_|_$/g, "")
      ];
    const pickedEmblem = adminOvEntry?.emblem?.trim() || undefined;
    const pickedMot = pickedEmblem ? codexMotForEmblemId(pickedEmblem) : undefined;
    abilityOut.push({
      ...(key ? { key } : {}),
      name: name.trim(),
      ...(tier ? { tier } : {}),
      ...(color ? { color } : {}),
      desc: clip(desc, 400) || undefined,
      holders: h,
      group: group || undefined,
      sector: abilitySector({ key, label: name.trim(), tier, group, description: desc }),
      ...(brMeta.id !== "archive" ? { branch: brMeta.id } : {}),
      ...(subGrp ? { sub: subGrp } : {}),
      ...(secBranches.length ? { secondaryBranches: secBranches } : {}),
      ...(canonNm ? { canonicalName: canonNm } : {}),
      ...(adminSort?.branch ? { sorted: true } : {}),
      ...(pickedEmblem ? { emblem: pickedEmblem } : {}),
      ...(pickedMot ? { emblemMot: pickedMot } : {}),
    });
  };
  const hiddenKeys: string[] = [];
  for (const [ok, ov] of Object.entries(allOverrides)) {
    if (!ov?.hidden) continue;
    hiddenKeys.push(ok);
    const lb = abilityLabel(ok);
    if (lb && lb.toLowerCase() !== ok.toLowerCase()) hiddenKeys.push(lb);
  }
  const hiddenSet = new Set(
    hiddenKeys.map((x) =>
      x
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim(),
    ),
  );
  for (const a of abilities) {
    const k1 = (a.key ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    const k2 = a.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    if ((k1 && hiddenSet.has(k1)) || (k2 && hiddenSet.has(k2))) continue;
    push(a.label, a.description, a.group, a.key, a.tier, a.color);
  }
  if (!masked.characters) {
    for (const e of entities) {
      for (const ab of list(e.abilities)) {
        const k = ab
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim();
        if (k && hiddenSet.has(k)) continue;
        push(ab);
      }
    }
  }
  const rels: CodexFeedRelation[] = [];
  const bonds: CodexFeedBond[] = [];
  const groupOut: CodexFeedGroup[] = [];
  const storyOut: Record<string, CodexFeedStory> = {};
  if (!masked.characters) {
    const people = entities
      .filter((e) => (!e.kind || e.kind === "character") && e.name?.trim())
      .map((e) => ({ ...e, id: e.id ?? e.name, kind: "character" }));
    const resolve = createCharacterResolver(people);
    for (const e of people) {
      const d = readStoryDossier(e);
      if (!d) continue;
      storyOut[e.name.trim()] = {
        summary: clip(d.summary, 1600) || undefined,
        status: clip(d.status, 40) || undefined,
        sections: d.sections.map((sec) => ({
          key: sec.key,
          label: clip(sec.label, 40),
          text: clip(sec.text, 2400),
          items: sec.items.slice(0, 40).map((x) => clip(x, 600)),
          links:
            sec.key === "relationships"
              ? relationshipLinks(sec, resolve, e.id)
                  .slice(0, 40)
                  .map((entry) =>
                    entry.map((seg) => ({
                      t: seg.text,
                      to: seg.target ? codexNameForTarget(seg.target) : undefined,
                    })),
                  )
              : undefined,
        })),
      };
    }
    const bondSeen = new Set<string>();
    for (const r of relations) {
      const a = nameById.get(r.source_id);
      const b = nameById.get(r.target_id);
      const rel = typeof r.rel === "string" ? r.rel.trim().toLowerCase() : "";
      if (!a || !b || a === b || !rel) continue;
      if (isFamilyRel(rel)) rels.push({ a, b, rel });
      const k = `${a}|${rel}|${b}`;
      if (bondSeen.has(k) || bonds.length >= 1500) continue;
      bondSeen.add(k);
      bonds.push({
        a,
        b,
        rel: clip(rel, 30),
        label: clip(r.label, 120) || undefined,
        fresh: isFreshArchiveRow(r) || undefined,
      });
    }
    const members = new Map<string, string[]>();
    for (const m of memberships) {
      const who = nameById.get(m.character_id);
      if (!who) continue;
      const list2 = members.get(m.group_id) ?? [];
      if (!list2.includes(who)) list2.push(who);
      members.set(m.group_id, list2);
    }
    for (const g of groups) {
      const name = g.name?.trim();
      if (!g.id || !name || !g.kind || g.kind === "character") continue;
      if (g.id.startsWith("codex:")) continue;
      const m = members.get(g.id) ?? [];
      const named = charactersNamingGroup(g, people)
        .map((c) => c.name)
        .filter((x) => !m.includes(x))
        .slice(0, 60);
      const aka = (g.alias ?? "")
        .split(/\s*[·,/]\s*/)
        .map((a) => a.trim())
        .filter((a) => a && a.toLowerCase() !== name.toLowerCase());
      const desc = clip(g.description, 2400) || undefined;
      const glk: Array<"name" | "desc" | "aka" | "status"> = [];
      if ((g.locked_fields ?? []).includes("name")) glk.push("name");
      if ((g.locked_fields ?? []).includes("description") && desc) glk.push("desc");
      if ((g.locked_fields ?? []).includes("alias") && aka.length) glk.push("aka");
      if ((g.locked_fields ?? []).includes("status") && g.status) glk.push("status");
      groupOut.push({
        name: clip(name, 80),
        kind: g.kind,
        ...(aka.length ? { aka } : {}),
        ...(desc ? { desc } : {}),
        ...(g.status ? { status: clip(g.status, 40) } : {}),
        ...(glk.length ? { locked: glk } : {}),
        members: m.slice(0, 200),
        ...(named.length ? { named } : {}),
      });
    }
  }
  const eventOut: CodexFeedEvent[] = masked.archive
    ? []
    : events.slice(0, 500).flatMap((ev) => {
        const title = clip(ev.title, 160);
        if (!title) return [];
        return [
          {
            title,
            era: clip(ev.era, 80) || undefined,
            series: clip(ev.series, 80) || undefined,
            desc: clip(ev.description, 1200) || undefined,
          },
        ];
      });
  return {
    version: 1,
    staff,
    events: eventOut,
    edits: edits ?? null,
    mode,
    modes,
    characters,
    abilities: abilityOut,
    dossiers,
    story: storyOut,
    relations: rels,
    bonds,
    groups: groupOut,
    status: statusOut,
    series: masked.series
      ? []
      : series.slice(0, 60).map((sr) => {
          const names = sr.season_names ?? [];
          const count = Math.min(60, Math.max(sr.season_count ?? 0, names.length));
          const members = [
            ...new Set(
              seriesMembers
                .filter((m) => m.series_id === sr.id)
                .map((m) => clip(cardName.get(m.character_id), 80))
                .filter(Boolean),
            ),
          ].slice(0, 300);
          const seasonMembers: Record<string, string[]> = {};
          const seasonExcluded: Record<string, string[]> = {};
          if (!masked.characters) {
            const prefix = `${sr.id}:`;
            for (const ent of entities) {
              if (ent.kind && ent.kind !== "character") continue;
              const nm = clip(ent.name, 80);
              if (!nm) continue;
              const dMap = readDossier(ent.stats);
              for (const [dk, dv] of Object.entries(dMap)) {
                if (!dk.startsWith(prefix) || !dv) continue;
                const sn = dk.slice(prefix.length);
                if (!/^\d+$/.test(sn)) continue;
                if (dv.roster === true) {
                  const arr = (seasonMembers[sn] ??= []);
                  if (!arr.includes(nm) && arr.length < 300) arr.push(nm);
                } else if (dv.roster === false) {
                  const arr = (seasonExcluded[sn] ??= []);
                  if (!arr.includes(nm) && arr.length < 300) arr.push(nm);
                }
              }
            }
          }
          return {
            title: clip(sr.title, 80),
            desc: clip(sr.description, 400) || undefined,
            seasons: Array.from({ length: count }, (_, i) => clip(names[i], 80)),
            ...(members.length && !masked.characters ? { members } : {}),
            ...(Object.keys(seasonMembers).length ? { seasonMembers } : {}),
            ...(Object.keys(seasonExcluded).length ? { seasonExcluded } : {}),
          };
        }),
    ranks: ranksOut,
    ties: masked.abilities || masked.characters ? [] : feedTies(abilityRows, cardName, series),
    chains: masked.abilities ? [] : codexChains(chains, canonAbilityNames()),
    rankMeta: ([1, 2, 3, 4, 5] as const).map((r) => ({
      roman: ABILITY_RANK_META[r].roman,
      title: ABILITY_RANK_META[r].shortTitle,
      color: ABILITY_RANK_META[r].ringColor,
    })),
    masked,
    seal: { at: seal.at ? clip(seal.at, 200) : null, applies: !!seal.at && seal.applies },
    ...(hiddenKeys.length ? { hiddenAbilities: [...new Set(hiddenKeys)] } : {}),
    ...(Object.keys(charAbilityColors).length ? { charAbilityColors } : {}),
  };
}

// Path helpers live in a tiny module so the root shell does not pull the feed builder
// (and its story/canon data) into the entry bundle.
export { CODEX_NATIVE_PATHS, codexTabForPath, safeCodexPath } from "@/lib/codex-paths";
