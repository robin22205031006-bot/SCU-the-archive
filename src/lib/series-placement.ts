import codexCanon from "@/generated/codex-canon.json";
import type { CodexStoryEdits } from "./story-dataset";

/**
 * Event placement in series and seasons, shared by every style and the Codex.
 *
 * The Codex keeps the series list (`series`) and each event's placement (`evSer`, keyed by the
 * event title, which is the Codex event key) in its edit layer, shared for everyone through
 * app_settings `codex_edits`. This module mirrors the Codex's own SER0, mergeSeries, defSer and
 * serOf (codex/codex.base.html, codex/bridge-head.js) so the shared Series page, the timeline and
 * the Codex agree on where every event sits, and staff edits made in any of them land in the
 * same store. Browser-safe and pure: callers save the returned edits with saveCodexEdits.
 */

export interface PlacementSeason {
  n: number;
  name: string;
}
export interface PlacementSeries {
  id: string;
  name: string;
  blurb: string;
  seasons: PlacementSeason[];
}
export interface Placement {
  /** Series id, "" when the event is not placed in a series. */
  s: string;
  /** Season number, null when the event sits in the series but in no season. */
  n: number | null;
}
/** Archive series row as the shared queries return it. */
export interface ArchiveSeriesLike {
  title: string;
  description?: string | null;
  season_names?: string[] | null;
  season_count?: number | null;
}

/** The Codex's base series list (SER0), before the archive fills blanks. */
const BASE: ReadonlyArray<[string, string, number]> = [
  ["sentinels", "Sentinels", 5],
  ["bloodline", "Bloodline", 1],
  ["redline", "Redline", 2],
  ["nur", "To the Darkness", 0],
  ["between", "Between Worlds", 2],
  ["divine", "Divine Beast", 1],
  ["standalone", "Standalone Epics", 0],
];

export function baseCodexSeries(): PlacementSeries[] {
  return BASE.map(([id, name, count]) => ({
    id,
    name,
    blurb:
      id === "sentinels"
        ? "One continuous series, told in arcs."
        : "A separate series connected to the Sentinels.",
    seasons: Array.from({ length: count }, (_, i) => ({ n: i + 1, name: "" })),
  }));
}

/** Same normalisation the Codex bridge uses to match series titles. */
export function seriesKey(title: string | null | undefined): string {
  return String(title ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "");
}

/** Plain normalisation (no leading "the" dropped), as the bridge's norm() for era matching. */
function eraKey(s: string | null | undefined): string {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function cleanSeries(raw: unknown): PlacementSeries[] | null {
  if (!Array.isArray(raw)) return null;
  const out: PlacementSeries[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") continue;
    const r = x as { id?: unknown; name?: unknown; blurb?: unknown; seasons?: unknown };
    if (typeof r.id !== "string" || !r.id || typeof r.name !== "string") continue;
    const seasons = Array.isArray(r.seasons)
      ? (r.seasons as unknown[])
          .map((z) => z as { n?: unknown; name?: unknown })
          .filter((z) => z && typeof z.n === "number" && Number.isFinite(z.n))
          .map((z) => ({ n: z.n as number, name: typeof z.name === "string" ? z.name : "" }))
      : [];
    out.push({
      id: r.id,
      name: r.name,
      blurb: typeof r.blurb === "string" ? r.blurb : "",
      seasons,
    });
  }
  return out;
}

/**
 * The series list the Codex shows: staff's saved list when there is one, otherwise the base list
 * with archive season titles filling blanks and archive-only series added as `app-<slug>`.
 */
export function placementSeriesList(
  edits: CodexStoryEdits | null | undefined,
  archive: ReadonlyArray<ArchiveSeriesLike> = [],
): PlacementSeries[] {
  const saved = cleanSeries(edits?.series);
  if (saved) return saved;
  const list = baseCodexSeries();
  for (const sr of archive) {
    if (!sr?.title) continue;
    const want = seriesKey(sr.title);
    const names = seasonNamesOf(sr);
    const hit = list.find((x) => seriesKey(x.name) === want);
    if (hit) {
      names.forEach((nm, i) => {
        const s = hit.seasons[i];
        if (s) {
          if (!s.name && nm) s.name = nm;
        } else hit.seasons.push({ n: i + 1, name: nm || "" });
      });
      continue;
    }
    list.push({
      id: `app-${want.replace(/ /g, "-")}`,
      name: sr.title,
      blurb: sr.description || "A series recorded in the archive.",
      seasons: names.map((nm, i) => ({ n: i + 1, name: nm || "" })),
    });
  }
  return list;
}

function seasonNamesOf(sr: ArchiveSeriesLike): string[] {
  const names = Array.isArray(sr.season_names) ? sr.season_names : [];
  const count = Math.min(60, Math.max(sr.season_count ?? 0, names.length));
  return Array.from({ length: count }, (_, i) => names[i] ?? "");
}

const ERAS = (codexCanon.eras ?? []) as Array<{ id: string; name: string }>;

/**
 * The Codex era an archive timeline row lands in (mirror of bridge-head mergeEvents eraFor):
 * its era or series names a Codex era, else "archive".
 */
export function archiveEventEra(row: { era?: string | null; series?: string | null }): string {
  const a = eraKey(row.era);
  const s = eraKey(row.series);
  for (const e of ERAS) {
    if (a && (a === eraKey(e.id) || a === eraKey(e.name))) return e.id;
  }
  if (/\bredline\b/.test(s) || /\bredline\b/.test(a)) return "redline";
  if (/between worlds/.test(s) || /between worlds/.test(a)) return "between";
  if (/^sentinels\b/.test(s) || /^sentinels\b/.test(a)) return "sentinels";
  return "archive";
}

/** Where the Codex places an event nobody has placed by hand (defSer). */
export function defaultPlacement(era: string, when: string): Placement {
  if (era === "sentinels") {
    const m = /Season (\d)/.exec(when);
    return { s: "sentinels", n: m ? Number(m[1]) : 1 };
  }
  if (era === "redline") return { s: "redline", n: null };
  return { s: "", n: null };
}

/** An event as placement needs it: its Codex key (title), era id and "when" label. */
export interface PlaceableEvent {
  key: string;
  era: string;
  when: string;
}

function savedPlacement(edits: CodexStoryEdits | null | undefined, key: string): Placement | null {
  const map = edits?.evSer;
  if (!map || typeof map !== "object") return null;
  const o = (map as Record<string, unknown>)[key];
  if (!o || typeof o !== "object") return null;
  const r = o as { s?: unknown; n?: unknown };
  return {
    s: typeof r.s === "string" ? r.s : "",
    n: typeof r.n === "number" && Number.isFinite(r.n) ? r.n : null,
  };
}

/** Where an event sits (serOf): a staff placement wins, an unknown series means not placed. */
export function placementOf(
  ev: PlaceableEvent,
  edits: CodexStoryEdits | null | undefined,
  list: ReadonlyArray<PlacementSeries>,
): Placement {
  const r = savedPlacement(edits, ev.key) ?? defaultPlacement(ev.era, ev.when);
  if (!list.some((x) => x.id === r.s)) return { s: "", n: null };
  return r;
}

/** True when staff placed this event by hand (so its archive series label follows it). */
export function hasSavedPlacement(edits: CodexStoryEdits | null | undefined, key: string): boolean {
  return savedPlacement(edits, key) !== null;
}

/** "Sentinels · Season 2 · Title" style label, or "" for not placed. */
export function placementLabel(p: Placement, list: ReadonlyArray<PlacementSeries>): string {
  const s = list.find((x) => x.id === p.s);
  if (!s) return "";
  if (p.n == null) return s.name;
  const z = s.seasons.find((q) => q.n === p.n);
  return `${s.name} · Season ${p.n}${z?.name ? ` · ${z.name}` : ""}`;
}

/** Series name for an event's timeline row ("" = not placed). */
export function placementSeriesName(p: Placement, list: ReadonlyArray<PlacementSeries>): string {
  return list.find((x) => x.id === p.s)?.name ?? "";
}

function withList(
  edits: CodexStoryEdits | null | undefined,
  list: ReadonlyArray<PlacementSeries>,
): CodexStoryEdits {
  return {
    ...(edits ?? {}),
    series: list.map((s) => ({ ...s, seasons: s.seasons.map((z) => ({ ...z })) })),
  };
}

/**
 * Places events (by key) in a series and season; `{ s: "", n: null }` takes them out of every
 * series. The series list is saved with it, so archive-only series keep their ids and names.
 */
export function placeEvents(
  edits: CodexStoryEdits | null | undefined,
  list: ReadonlyArray<PlacementSeries>,
  keys: readonly string[],
  target: Placement,
): CodexStoryEdits {
  if (target.s && !list.some((x) => x.id === target.s)) throw new Error("Unknown series.");
  if (target.s && target.n != null) {
    const s = list.find((x) => x.id === target.s);
    if (!s?.seasons.some((z) => z.n === target.n)) throw new Error("Unknown season.");
  }
  const next = withList(edits, list);
  const map: Record<string, Placement> = {
    ...((edits?.evSer as Record<string, Placement> | undefined) ?? {}),
  };
  for (const k of keys) {
    if (!k) continue;
    map[k] = target.s ? { s: target.s, n: target.n } : { s: "", n: null };
  }
  next.evSer = map;
  return next;
}

/** Renames a series (and keeps every placement, since they point at its id). */
export function renameSeries(
  edits: CodexStoryEdits | null | undefined,
  list: ReadonlyArray<PlacementSeries>,
  seriesId: string,
  name: string,
): CodexStoryEdits {
  const title = name.trim();
  if (!title) throw new Error("Enter a series name.");
  if (!list.some((x) => x.id === seriesId)) throw new Error("Unknown series.");
  const next = withList(edits, list);
  for (const s of next.series as PlacementSeries[]) if (s.id === seriesId) s.name = title;
  return next;
}

/** Sets a season's title ("" clears it); the season must exist. */
export function renameSeason(
  edits: CodexStoryEdits | null | undefined,
  list: ReadonlyArray<PlacementSeries>,
  seriesId: string,
  n: number,
  name: string,
): CodexStoryEdits {
  const next = withList(edits, list);
  const s = (next.series as PlacementSeries[]).find((x) => x.id === seriesId);
  const z = s?.seasons.find((q) => q.n === n);
  if (!z) throw new Error("Unknown season.");
  z.name = name.trim();
  return next;
}

/**
 * Follows an archive series rename or season-title change into the Codex list (matched by the
 * old title), so the two stores never disagree. Returns null when nothing changes.
 */
export function followArchiveSeries(
  edits: CodexStoryEdits | null | undefined,
  oldTitle: string,
  next: { title?: string; seasonNames?: readonly string[] },
): CodexStoryEdits | null {
  const saved = cleanSeries(edits?.series);
  if (!saved) return null;
  const hit = saved.find((x) => seriesKey(x.name) === seriesKey(oldTitle));
  if (!hit) return null;
  let changed = false;
  if (next.title && next.title.trim() && next.title.trim() !== hit.name) {
    hit.name = next.title.trim();
    changed = true;
  }
  if (next.seasonNames) {
    next.seasonNames.forEach((nm, i) => {
      const z = hit.seasons.find((q) => q.n === i + 1);
      const v = (nm ?? "").trim();
      if (z) {
        if (z.name !== v) {
          z.name = v;
          changed = true;
        }
      } else if (v) {
        hit.seasons.push({ n: i + 1, name: v });
        changed = true;
      }
    });
    hit.seasons.sort((a, b) => a.n - b.n);
  }
  return changed ? { ...(edits ?? {}), series: saved } : null;
}

/** Roster additions/removals the Codex keeps per "seriesId|season" ("all" = whole series). */
export function rosterEdit(
  edits: CodexStoryEdits | null | undefined,
  key: string,
): { add: string[]; rm: string[] } {
  const ro = (edits?.roster as Record<string, { add?: unknown; rm?: unknown }> | undefined)?.[key];
  const arr = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  return { add: arr(ro?.add), rm: arr(ro?.rm) };
}

/** Saved placements of some events (undefined = none saved), for undo. */
export function savedPlacements(
  edits: CodexStoryEdits | null | undefined,
  keys: readonly string[],
): Record<string, Placement | undefined> {
  const out: Record<string, Placement | undefined> = {};
  for (const k of keys) out[k] = savedPlacement(edits, k) ?? undefined;
  return out;
}

/** Puts back placements captured with savedPlacements (keys with none saved go back to default). */
export function restorePlacements(
  edits: CodexStoryEdits | null | undefined,
  previous: Record<string, Placement | undefined>,
): CodexStoryEdits {
  const map: Record<string, Placement> = {
    ...((edits?.evSer as Record<string, Placement> | undefined) ?? {}),
  };
  for (const [k, p] of Object.entries(previous)) {
    if (p) map[k] = p;
    else delete map[k];
  }
  return { ...(edits ?? {}), evSer: map };
}

/** Events every style can place: the Chronicle (with staff edits) and archive-only rows. */
export interface PlacementRow extends PlaceableEvent {
  title: string;
  source: "chronicle" | "archive";
}
