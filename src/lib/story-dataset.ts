import type { Tables } from "@/integrations/supabase/types";
import { normalize } from "./lore-merge";
import { canonicalCharacterName } from "./adminLoreSync";
import { CAST_GROUPS } from "./scu-cast";
import {
  CODEX_BASELINE,
  codexAbilitiesFor,
  codexCanon,
  codexCastName,
  type CodexCanonCharacter,
  type CodexCanonEvent,
} from "./codex-canon";
import { canonizeRetiredNames } from "./retired-names";
import { applyEventRulings, applyFieldRulings, foldArchiveEvents } from "./sync-fixes";
import {
  archiveEventEra,
  hasSavedPlacement,
  placementOf,
  placementSeriesList,
  placementSeriesName,
  type ArchiveSeriesLike,
} from "./series-placement";

/**
 * The one story dataset every UI style reads (Classic, Nexus, Manga, Minimal and the Codex).
 *
 * Merge rule (Robin, 11 Dec 2026):
 *  - archive cards (the `entities` table, staff edits) are always kept;
 *  - the Codex canon fills anything missing, and adds canon characters the archive has no card for;
 *  - where the two contradict on a story fact (title, status/death), the Codex wins, unless staff
 *    locked that field on the card (locked_fields);
 *  - archive-only facts stay, and the Codex feed adds them to the Codex.
 * Cards the Codex counts as one person (name, codename or alias) are shown once in every style.
 */

type Entity = Tables<"entities">;
type TimelineRow = Tables<"timeline_events">;

const CAST_BY_NAME = new Map<string, CodexCanonCharacter>(codexCanon.cast.map((c) => [c.name, c]));

/** Ids of canon characters that have no archive card yet (read-only in every style). */
export const CANON_CHARACTER_PREFIX = "codex:char:";
export const CANON_EVENT_PREFIX = "codex:ev:";

/** True for rows that come from the Codex canon, not the database (never written back by id). */
export function isCanonOnlyId(id: string | null | undefined): boolean {
  return typeof id === "string" && id.startsWith("codex:");
}

const slug = (s: string) =>
  normalize(s)
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function canonCharacterId(castName: string): string {
  return `${CANON_CHARACTER_PREFIX}${slug(castName)}`;
}

/** The Codex canon record for an archive card (or a cast name). */
export function canonCharacterFor(
  name: string,
  alias?: string | null,
): CodexCanonCharacter | undefined {
  const cast = codexCastName(name, alias ?? null);
  return cast ? CAST_BY_NAME.get(cast) : undefined;
}

/**
 * Titles the 11 Dec lore update retired (migration 0017 old_title values that the new title
 * no longer contains), per Codex cast name. They are dropped from a card's alias.
 */
export const SUPERSEDED_TITLES: Readonly<Record<string, readonly string[]>> = {
  "Damian Brown": ["Arcane Tactician"],
  Norman: ["The Paleborn"],
  Freya: ["Queen of Destruction"],
  "Tedmond Duskmoor": ["Dragon Slayer"],
  Asetra: ["Formerly Jessy"],
  "Isaac Ezekiel": ["Leader of The Unwritten"],
  Diablo: ["Demon King"],
  Malachar: ["Right Hand of the Devil"],
  "Alistair Quinn": ["The Joker"],
};

const titleKey = (s: string) => normalize(s).replace(/^the\s+/, "");

/** Canon title parts ("Gale Warden, Wind Guardian (never rules)" -> two parts). */
export function canonTitleParts(codename: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of codename) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/**
 * Alias every style shows: the Codex titles first, then the archive's own alias parts
 * (real names, other codenames), minus titles the canon retired. Never drops archive parts
 * that the canon does not retire.
 */
export function mergeAliasWithCanon(
  alias: string | null | undefined,
  canon: Pick<CodexCanonCharacter, "name" | "codename">,
  cardName: string,
): string | null {
  const retired = new Set((SUPERSEDED_TITLES[canon.name] ?? []).map(titleKey));
  const skip = new Set([normalize(cardName), normalize(canon.name)]);
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (p: string) => {
    const t = p.trim();
    if (!t) return;
    const k = titleKey(t);
    if (seen.has(k) || skip.has(normalize(t)) || retired.has(k)) return;
    // the canon title contains this older, shorter form (e.g. "Nyxia" in "Nyxia, Nyxia Prime")
    seen.add(k);
    out.push(t);
  };
  canonTitleParts(canon.codename).forEach(add);
  for (const p of (alias ?? "").split(/\s*[·,]\s*/)) add(p);
  return out.length ? out.join(" · ") : null;
}

/** Archive status for a canon status: the Codex has dead, alive, or returned (alive again). */
export function canonStatusLabel(c: Pick<CodexCanonCharacter, "status">): "Alive" | "Dead" | null {
  if (c.status === "dead") return "Dead";
  if (c.status === "alive" || c.status === "returned") return "Alive";
  return null;
}

function canonGroupLabel(group: string): string | null {
  return CAST_GROUPS.find((g) => g.id === group)?.label ?? null;
}

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/**
 * One archive card as every style shows it, after the canon merge rule. `full` is true when the
 * row holds the real description (summary rows leave it blank, so it is not filled there).
 */
export function hydrateStoryCharacter<T extends Entity>(input: T, full = false): T {
  if (input.kind !== "character" || isCanonOnlyId(input.id)) return input;
  // Robin's 0021 rulings: locked fields that held retired/wrong values read as canon.
  const entity = applyFieldRulings(input);
  const canon = canonCharacterFor(entity.name, entity.alias);
  if (!canon) return entity;
  const locked = new Set(entity.locked_fields ?? []);
  const next: T = { ...entity };
  let changed = false;

  if (!locked.has("alias")) {
    const alias = mergeAliasWithCanon(entity.alias, canon, entity.name);
    if (alias !== entity.alias) {
      next.alias = alias;
      changed = true;
    }
  }
  const status = canonStatusLabel(canon);
  const stats = asRecord(entity.stats);
  const dossier = asRecord(stats["dossier"]);
  const all = asRecord(dossier["all"]);
  let nextStats: Record<string, unknown> | null = null;
  if (status && !locked.has("status")) {
    if (entity.status !== status) {
      next.status = status;
      changed = true;
    }
    // the whole-story dossier status is the same fact
    if (typeof all["status"] === "string" && all["status"] !== status && !locked.has("stats")) {
      nextStats = {
        ...stats,
        dossier: { ...dossier, all: { ...all, status } },
      };
    }
  }
  if (!locked.has("stats")) {
    const base = nextStats ?? { ...stats };
    let filled = false;
    if (canon.realName && base["real_name"] !== canon.realName) {
      base["real_name"] = canon.realName;
      filled = true;
    }
    if (canon.bloodline && base["bloodline"] !== canon.bloodline) {
      base["bloodline"] = canon.bloodline;
      filled = true;
    }
    if (filled || nextStats) nextStats = base;
  }
  if (nextStats) {
    next.stats = nextStats as Entity["stats"];
    changed = true;
  }
  if (!entity.role?.trim() && !locked.has("role")) {
    const role = canonGroupLabel(canon.group);
    if (role) {
      next.role = role;
      changed = true;
    }
  }
  if (full && canon.desc && !locked.has("description")) {
    const own = (entity.description ?? "").trim();
    if (!own) {
      next.description = canon.desc;
      changed = true;
    } else if (!normalize(own).includes(normalize(canon.desc))) {
      // canon text first; the archive's own text is kept below it
      next.description = `${canon.desc}\n\n${own}`;
      changed = true;
    }
  }
  return changed || entity !== input ? next : input;
}

/** A read-only card for a canon character the archive has no card for yet. */
export function canonOnlyCharacter(c: CodexCanonCharacter): Entity {
  return {
    id: canonCharacterId(c.name),
    kind: "character",
    name: c.name,
    alias: canonTitleParts(c.codename).join(" · ") || null,
    role: canonGroupLabel(c.group),
    status: canonStatusLabel(c) ?? "Alive",
    category: null,
    description: c.desc,
    image_url: null,
    abilities: codexAbilitiesFor(c.name),
    beast_traits: [],
    character_tier: null,
    animation_style: null,
    theme_color: null,
    accent_glow: null,
    card_theme: null,
    stats: {
      ...(c.realName ? { real_name: c.realName } : {}),
      ...(c.bloodline ? { bloodline: c.bloodline } : {}),
    },
    parent_id: null,
    locked_fields: [],
    model_3d_url: null,
    sketches: [],
    theme_song_url: null,
    created_at: CODEX_BASELINE,
    updated_at: CODEX_BASELINE,
  };
}

/** The canon-only card for a `codex:char:` id (entity pages open these without a database read). */
export function canonOnlyCharacterById(id: string): Entity | null {
  if (!id.startsWith(CANON_CHARACTER_PREFIX)) return null;
  const c = codexCanon.cast.find((x) => canonCharacterId(x.name) === id);
  return c ? canonOnlyCharacter(c) : null;
}

/** Grouping key that folds archive cards the Codex counts as one person. */
export function storyCharacterKey(card: { name: string; alias?: string | null }): string {
  const cast = codexCastName(card.name, card.alias ?? null);
  return normalize(canonicalCharacterName(cast ?? card.name));
}

/**
 * Every style's character list: the (already folded) archive cards with the canon merge rule
 * applied, plus canon characters with no card. Canon characters are only added when the reader
 * can read archive characters at all, so access rules stay exactly as the database sets them.
 */
export function unifyStoryCharacters<T extends Entity>(cards: readonly T[], full = false): T[] {
  const out = cards.map((e) => hydrateStoryCharacter(e, full));
  const characters = out.filter((e) => e.kind === "character");
  if (!characters.length) return out;
  const covered = new Set<string>();
  for (const e of characters) {
    const cast = codexCastName(e.name, e.alias ?? null);
    if (cast) covered.add(cast);
  }
  const extra = codexCanon.cast
    .filter((c) => !covered.has(c.name))
    .map((c) => canonOnlyCharacter(c) as T);
  return [...out, ...extra];
}

/** id/name stubs for canon characters none of these cards cover (for relation graphs). */
export function canonOnlyStubs(
  cards: ReadonlyArray<{ name: string; alias?: string | null; kind?: string | null }>,
): Array<{ id: string; name: string; alias: string | null; kind: "character" }> {
  const chars = cards.filter((c) => !c.kind || c.kind === "character");
  if (!chars.length) return [];
  const covered = new Set<string>();
  for (const c of chars) {
    const cast = codexCastName(c.name, c.alias ?? null);
    if (cast) covered.add(cast);
  }
  return codexCanon.cast
    .filter((c) => !covered.has(c.name))
    .map((c) => ({ id: canonCharacterId(c.name), name: c.name, alias: null, kind: "character" }));
}

/* ---------------- Chronicle (timeline) ---------------- */

/** Codex edits shared through app_settings `codex_edits` (same shape as the Codex's own S.ed). */
export interface CodexStoryEdits {
  ev?: Record<string, Partial<{ t: string; y: string; x: string; e: string; w: string[] }>>;
  newEv?: {
    k: string;
    after?: string;
    ev: Partial<{ t: string; y: string; x: string; e: string; w: string[] }>;
  }[];
  delEv?: string[];
  /** Series list and event placements (see src/lib/series-placement.ts). */
  series?: unknown;
  evSer?: unknown;
  roster?: unknown;
  /** Admin-edited character journey eras (character name -> era ids). */
  journey?: Record<string, string[]>;
  [key: string]: unknown;
}

export interface StoryEvent {
  key: string;
  era: string;
  when: string;
  title: string;
  text: string;
  who: string[];
}

/** The Codex Chronicle after shared staff edits, mirroring the Codex's own applyEdits. */
export function codexChronicle(edits?: CodexStoryEdits | null): StoryEvent[] {
  const base: StoryEvent[] = (codexCanon.events ?? []).map((e: CodexCanonEvent) => ({
    key: e.title,
    era: e.era,
    when: e.when,
    title: e.title,
    text: e.text,
    who: [...e.who],
  }));
  if (!edits) return base;
  const del = new Set(Array.isArray(edits.delEv) ? edits.delEv : []);
  const list = base
    .filter((e) => !del.has(e.key))
    .map((e) => {
      const o = edits.ev?.[e.key];
      if (!o) return e;
      return {
        ...e,
        era: typeof o.e === "string" ? o.e : e.era,
        when: typeof o.y === "string" ? o.y : e.when,
        title: typeof o.t === "string" && o.t.trim() ? o.t : e.title,
        text: typeof o.x === "string" ? o.x : e.text,
        who: Array.isArray(o.w) ? o.w.filter((w) => typeof w === "string") : e.who,
      };
    });
  for (const n of Array.isArray(edits.newEv) ? edits.newEv : []) {
    if (!n || typeof n.k !== "string" || del.has(n.k) || !n.ev) continue;
    const ev: StoryEvent = {
      key: n.k,
      era: typeof n.ev.e === "string" ? n.ev.e : "sentinels",
      when: typeof n.ev.y === "string" ? n.ev.y : "",
      title: typeof n.ev.t === "string" ? n.ev.t : "",
      text: typeof n.ev.x === "string" ? n.ev.x : "",
      who: Array.isArray(n.ev.w) ? n.ev.w.filter((w) => typeof w === "string") : [],
    };
    if (!ev.title.trim()) continue;
    const at = n.after ? list.findIndex((e) => e.key === n.after) : -1;
    list.splice(at + 1, 0, ev);
  }
  return list;
}

const ERA_NAME = new Map((codexCanon.eras ?? []).map((e) => [e.id, e.name]));

/**
 * Timeline every style shows: the Codex Chronicle (read-only rows, Codex order) followed by the
 * archive's own events. An archive event with the same title as a Chronicle event is the older
 * copy and is hidden, unless staff made it after the canon baseline.
 */
export function mergeTimelineWithCodex<T extends TimelineRow>(
  rawRows: readonly T[],
  edits?: CodexStoryEdits | null,
  seriesCatalogue: ReadonlyArray<ArchiveSeriesLike> = [],
): Array<T | TimelineRow> {
  const chronicle = codexChronicle(edits);
  const titles = new Set(chronicle.map((e) => normalize(e.title)));
  const rows = canonArchiveRows(rawRows, titles);
  // Series follow the shared placement (Codex evSer), so a rename or a staff placement in any
  // style shows in every timeline.
  const list = placementSeriesList(edits, seriesCatalogue);
  const codexRows: TimelineRow[] = chronicle.map((e, i) => ({
    id: `${CANON_EVENT_PREFIX}${slug(e.key) || i}`,
    title: e.title,
    era: ERA_NAME.get(e.era) ?? e.era,
    series:
      placementSeriesName(
        placementOf({ key: e.key, era: e.era, when: e.when }, edits, list),
        list,
      ) || null,
    description: e.text,
    impact: 5,
    sort_order: i - chronicle.length,
    source: e.when ? `SCU Codex · ${e.when}` : "SCU Codex",
    created_at: CODEX_BASELINE,
  }));
  const kept = rows
    .filter(
      (r) => !titles.has(normalize(r.title)) || (!!r.created_at && r.created_at > CODEX_BASELINE),
    )
    .map((r) => {
      if (!hasSavedPlacement(edits, r.title)) return r;
      const p = placementOf(
        { key: r.title, era: archiveEventEra(r), when: r.era || r.series || "" },
        edits,
        list,
      );
      return { ...r, series: placementSeriesName(p, list) || null };
    });
  return [...codexRows, ...kept];
}

/**
 * Archive rows with retired draft/real names swapped for canon names and the 0021 rulings applied
 * (Robin resolved by context, repeats of a Chronicle event or of another archive row folded).
 */
function canonArchiveRows<T extends TimelineRow>(
  rows: readonly T[],
  chronicleTitles: ReadonlySet<string>,
): T[] {
  return foldArchiveEvents(
    rows.map((r) => {
      const title = canonizeRetiredNames(r.title);
      const description = canonizeRetiredNames(r.description);
      return applyEventRulings(
        title === r.title && description === r.description ? r : { ...r, title, description },
      );
    }),
    chronicleTitles,
  );
}

/** Archive timeline rows the Codex does not have, for the Codex feed. */
export function archiveOnlyEvents<T extends TimelineRow>(
  rows: readonly T[],
  edits?: CodexStoryEdits | null,
): T[] {
  const titles = new Set(codexChronicle(edits).map((e) => normalize(e.title)));
  return canonArchiveRows(rows, titles).filter(
    (r) => !isCanonOnlyId(r.id) && !titles.has(normalize(r.title)),
  );
}
