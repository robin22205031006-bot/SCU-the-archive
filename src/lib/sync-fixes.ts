import FIXES from "./sync-fixes-0021.json";
import { normalize } from "./lore-merge";
import { canonizeRetiredNames } from "./retired-names";

/**
 * Robin's rulings on the Admin Sync check of 18 Dec 2026, shared by the app and migration 0021
 * (generated from the same JSON by src/lib/migration-0021.ts). Browser-safe and pure.
 *
 *  - field rulings: staff-locked titles, statuses and bloodlines that held retired/draft names or
 *    plainly wrong values take the canon value (only while the card still holds the old value);
 *  - locked ability lists: canon abilities first, then the card's own extras, minus id-style
 *    duplicates (e.g. "tactician" next to "Tactician");
 *  - archive timeline rows that repeat a Chronicle event are folded into it, and exact repeats
 *    among archive rows are shown once;
 *  - "Robin" in event titles is replaced with the person the context names;
 *  - event labels that state a season place the event in that series and season.
 * Every style applies the same rules on read, so they agree before and after the migration.
 */

export interface FieldRuling {
  name: string;
  field: "alias" | "status" | "bloodline";
  old: string;
  value: string;
  reason: string;
}
export interface CardMerge {
  keep: string;
  drop: string[];
  reason: string;
}
export interface EventRename {
  from: string;
  to: string;
  who: string;
  reason: string;
}

export const FIELD_RULINGS = FIXES.fields as FieldRuling[];
export const KEPT_LOCKS = FIXES.kept as Array<{ name: string; field: string; reason: string }>;
export const ABILITY_RULING_CARDS: readonly string[] = FIXES.abilities;
export const ABILITY_CARD_NAMES = FIXES.abilityCardNames as Record<string, string[]>;
export const CARD_MERGES = FIXES.merges as CardMerge[];
export const NOT_MERGED = FIXES.notMerged as Array<{ name: string; reason: string }>;
export const EVENT_FOLDS = FIXES.eventFolds as Array<[string, string]>;
export const EVENT_RENAMES = FIXES.eventRenames as EventRename[];
export const ZAAN_EPISODES: readonly string[] = FIXES.zaanEpisodes;

/** `timeline_events.source` prefix migration 0021 writes on a folded archive row. */
export const FOLDED_SOURCE_PREFIX = "Folded into: ";

/** Key an archive event is matched by (retired names swapped, case and quotes folded). */
export function archiveEventKey(title: string | null | undefined): string {
  return normalize(canonizeRetiredNames(title ?? "") ?? "");
}

const FOLD_BY_KEY = new Map(EVENT_FOLDS.map(([from, to]) => [archiveEventKey(from), to]));
const RENAME_BY_KEY = new Map(EVENT_RENAMES.map((r) => [archiveEventKey(r.from), r]));
const ZAAN_KEYS = new Set(ZAAN_EPISODES.map(archiveEventKey));

/* ---------------- Cards ---------------- */

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** Same key as migration 0021's pg_temp.scu_ab_key: lower case, quotes dropped, runs of other characters as "_". */
export function abilityRulingKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’'`‘]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}
const ID_STYLE = /^[a-z0-9]+(_[a-z0-9]+)*$/;

/**
 * Canon abilities first, then the card's own abilities that are not already listed (same key),
 * with id-style entries ("dark_magic") dropped when a written-out entry has the same key.
 */
export function canonFirstAbilities(canon: readonly string[], own: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const written = new Set(
    [...canon, ...own].filter((a) => !ID_STYLE.test(a.trim())).map(abilityRulingKey),
  );
  for (const raw of [...canon, ...own]) {
    const a = raw.trim();
    const k = abilityRulingKey(a);
    if (!k || seen.has(k)) continue;
    if (ID_STYLE.test(a) && written.has(k) && !canon.includes(raw)) continue;
    seen.add(k);
    out.push(a);
  }
  return out;
}

function rulingNameKeys(canonName: string): string[] {
  return [normalize(canonName), ...(ABILITY_CARD_NAMES[canonName] ?? [])];
}

/** True when a card (by its name) is one of the cards whose locked ability list 0021 rewrites. */
export function abilityRulingFor(cardName: string): string | null {
  const k = normalize(cardName);
  return ABILITY_RULING_CARDS.find((n) => rulingNameKeys(n).includes(k)) ?? null;
}

interface RulableCard {
  name: string;
  alias?: string | null;
  status?: string | null;
  stats?: unknown;
  locked_fields?: string[] | null;
  kind?: string | null;
}

/**
 * Applies the field rulings to a card that still holds the old locked value: the canon value is
 * used and the alias/status lock is lifted (the bloodline stays under the card's stats lock).
 * Returns the same object when nothing applies.
 */
export function applyFieldRulings<T extends RulableCard>(card: T): T {
  if (card.kind && card.kind !== "character") return card;
  const name = normalize(card.name);
  const rules = FIELD_RULINGS.filter((r) => normalize(r.name) === name);
  if (!rules.length) return card;
  let next: T = card;
  const set = (patch: Partial<T>) => {
    next = { ...next, ...patch };
  };
  const locks = () => new Set(next.locked_fields ?? []);
  for (const r of rules) {
    if (r.field === "alias") {
      if (normalize(next.alias ?? "") !== normalize(r.old)) continue;
      if (r.old === "" && !locks().has("alias")) continue;
      set({
        alias: r.value,
        locked_fields: (next.locked_fields ?? []).filter((f) => f !== "alias"),
      } as Partial<T>);
    } else if (r.field === "status") {
      if (normalize(next.status ?? "") !== normalize(r.old)) continue;
      set({
        status: r.value,
        locked_fields: (next.locked_fields ?? []).filter((f) => f !== "status"),
      } as Partial<T>);
    } else {
      const stats = asRecord(next.stats);
      const cur = typeof stats["bloodline"] === "string" ? stats["bloodline"] : "";
      if (normalize(cur) !== normalize(r.old)) continue;
      set({ stats: { ...stats, bloodline: r.value } } as Partial<T>);
    }
  }
  return next;
}

/* ---------------- Timeline ---------------- */

interface EventLike {
  id?: string | null;
  title: string;
  description?: string | null;
  era?: string | null;
  series?: string | null;
  source?: string | null;
  created_at?: string | null;
}

/** The Chronicle title an archive row is folded into, or null. */
export function foldedInto(row: Pick<EventLike, "title" | "source">): string | null {
  const src = row.source ?? "";
  if (src.startsWith(FOLDED_SOURCE_PREFIX)) {
    const rest = src.slice(FOLDED_SOURCE_PREFIX.length).split(" | ")[0]?.trim();
    return rest || null;
  }
  return FOLD_BY_KEY.get(archiveEventKey(row.title)) ?? null;
}

/** The rename ruling for an archive event title (matched before or after retired-name fixes). */
export function eventRenameFor(title: string): EventRename | null {
  return RENAME_BY_KEY.get(archiveEventKey(title)) ?? null;
}

/** "Shadow Robin" is Alt Ethan everywhere; other "Robin" mentions only where a ruling names the person. */
export function renameRobin(text: string, who: string | null): string {
  let out = text.replace(/\bShadow Robin\b/g, "Alt Ethan");
  if (who) out = out.replace(/(?<![\p{L}\p{N}])Robin(?![\p{L}\p{N}])/gu, who);
  return out;
}

/** An archive row with the 0021 title/text rulings applied (same object when nothing changes). */
export function applyEventRulings<T extends EventLike>(row: T): T {
  const r = eventRenameFor(row.title);
  const title = r ? r.to : renameRobin(row.title, null);
  const description =
    row.description == null ? row.description : renameRobin(row.description, r?.who ?? null);
  return title === row.title && description === row.description
    ? row
    : { ...row, title, description };
}

/**
 * Archive rows every style lists: rows folded into a Chronicle event are dropped, and rows that
 * repeat another archive row's title are shown once (the oldest row, as migration 0021 keeps).
 */
export function foldArchiveEvents<T extends EventLike>(
  rows: readonly T[],
  /** Normalized Chronicle titles: rows with these titles follow the Chronicle rule instead. */
  chronicleTitles: ReadonlySet<string> = new Set(),
): T[] {
  const live = rows.filter((r) => !foldedInto(r));
  const first = new Map<string, T>();
  for (const r of live) {
    const k = archiveEventKey(r.title);
    if (chronicleTitles.has(normalize(r.title))) continue;
    const cur = first.get(k);
    if (
      !cur ||
      (r.created_at ?? "") < (cur.created_at ?? "") ||
      ((r.created_at ?? "") === (cur.created_at ?? "") && String(r.id ?? "") < String(cur.id ?? ""))
    )
      first.set(k, r);
  }
  return live.filter(
    (r) => chronicleTitles.has(normalize(r.title)) || first.get(archiveEventKey(r.title)) === r,
  );
}

/* ---------------- Placement from labels ---------------- */

export interface LabelPlacement {
  /** Codex series id (series-placement). */
  s: string;
  /** Season number, or null for "in the series, season not stated". */
  n: number | null;
  /** Season looked up by its title in the series (the Zaan epic), instead of a number. */
  seasonName?: string;
}

const SENTINELS_SEASON =
  /^(?:sentinels\s+)?(?:(?:the\s+)?(?:end|start|early|late)\s+(?:of\s+)?|near the end of\s+)?(?:s|season\s*)([1-5])(?![0-9])/;

/**
 * Where an archive event goes when its label states it (migration 0021 uses the same rules):
 * "Season 2", "S5", "Sentinels S3", "End of Season 1", "Season 2 ending to early Season 3" (first
 * season named, as the Codex does) -> Sentinels; "Redline Series 2" -> Redline 2, "Redline S3" or
 * an unsure season -> Redline with no season; "Bloodlines spinoff" -> Bloodline; "Divine Beast…" ->
 * Divine Beast; Zaan's epic episodes -> Standalone Epics, season "Zaan". Anything else: null.
 */
export function placementFromLabel(
  title: string,
  label: string | null | undefined,
): LabelPlacement | null {
  const l = normalize(label ?? "");
  if (ZAAN_KEYS.has(archiveEventKey(title)) && /^episode\s+\d/.test(l))
    return { s: "standalone", n: null, seasonName: "Zaan" };
  if (!l) return null;
  if (/^redline\b/.test(l)) {
    const m = /^redline\s+(?:series|season|s)\s*([0-9]+)(?![0-9])/.exec(l);
    const n = m && !/\bor\b/.test(l) ? Number(m[1]) : null;
    return { s: "redline", n: n === 1 || n === 2 ? n : null };
  }
  if (/^bloodlines?\s+spin-?off\b/.test(l)) return { s: "bloodline", n: null };
  if (/^divine beasts?\b/.test(l)) return { s: "divine", n: null };
  if (/^first season\b/.test(l)) return { s: "sentinels", n: 1 };
  const m = SENTINELS_SEASON.exec(l);
  if (m) return { s: "sentinels", n: Number(m[1]) };
  return null;
}
