import type { Entity } from "@/lib/entities";
import { CAST_GROUPS, castMemberFor, type CastGroup } from "@/lib/scu-cast";
import {
  normalizeTrackerKey,
  readAllTrackerEntries,
  type ReadingEntry,
  type ReadingTrackerMap,
} from "@/lib/reading-tracker";
import codexCanon from "@/generated/codex-canon.json";

export const MATCHUP_NOTES_KEY = "scu-compare-matchup-notes-v1";

const noteListeners = new Set<() => void>();

function notifyNotes() {
  noteListeners.forEach((fn) => fn());
}

export function readMatchupNotesMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MATCHUP_NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === "string" && v.length > 0) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function writeMatchupNote(pairKey: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    const map = readMatchupNotesMap();
    if (value.length > 0) map[pairKey] = value;
    else delete map[pairKey];
    window.localStorage.setItem(MATCHUP_NOTES_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota/private-mode errors */
  }
  notifyNotes();
}

export function onMatchupNotesChange(fn: () => void): () => void {
  noteListeners.add(fn);
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === MATCHUP_NOTES_KEY || ev.key === null) fn();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    noteListeners.delete(fn);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export interface MatchupNoteSummary {
  pairKey: string;
  leftId: string;
  rightId: string;
  leftName: string;
  rightName: string;
  text: string;
  charCount: number;
}

export function listMatchupNoteSummaries(chars: readonly Entity[]): MatchupNoteSummary[] {
  const byId = new Map<string, Entity>();
  for (const c of chars) byId.set(c.id, c);

  const map = readMatchupNotesMap();
  return Object.entries(map)
    .filter(([, text]) => text.trim().length > 0)
    .map(([pairKey, text]) => {
      const [rawA = "", rawB = ""] = pairKey.split("::");
      const leftName = byId.get(rawA)?.name ?? rawA.replace(/^codex:char:/, "");
      const rightName = byId.get(rawB)?.name ?? rawB.replace(/^codex:char:/, "");
      return {
        pairKey,
        leftId: rawA,
        rightId: rawB,
        leftName: leftName || "Character A",
        rightName: rightName || "Character B",
        text,
        charCount: text.length,
      };
    })
    .sort((a, b) => b.charCount - a.charCount);
}

export interface GroupCompletionRow {
  id: CastGroup;
  label: string;
  dark: string;
  light: string;
  total: number;
  read: number;
  reading: number;
  bookmarked: number;
  pct: number;
}

export function computeGroupBreakdown(
  chars: readonly Entity[],
  trackerMap: ReadingTrackerMap,
): GroupCompletionRow[] {
  const buckets = new Map<
    CastGroup,
    { total: number; read: number; reading: number; bookmarked: number }
  >();
  for (const g of CAST_GROUPS) {
    buckets.set(g.id, { total: 0, read: 0, reading: 0, bookmarked: 0 });
  }

  for (const c of chars) {
    const groupId: CastGroup = castMemberFor(c.name)?.group ?? "others";
    const bucket = buckets.get(groupId);
    if (!bucket) continue;
    bucket.total += 1;
    const entry = trackerMap[normalizeTrackerKey(c.name)];
    if (!entry) continue;
    if (entry.status === "read") bucket.read += 1;
    if (entry.status === "reading") bucket.reading += 1;
    if (entry.bookmarked) bucket.bookmarked += 1;
  }

  return CAST_GROUPS.map((g) => {
    const b = buckets.get(g.id) ?? { total: 0, read: 0, reading: 0, bookmarked: 0 };
    return {
      id: g.id,
      label: g.label,
      dark: g.dark,
      light: g.light,
      ...b,
      pct: b.total > 0 ? Math.round((b.read / b.total) * 100) : 0,
    };
  }).filter((row) => row.total > 0);
}

export interface EraMeta {
  id: string;
  name: string;
  span: string;
}

export interface EraEventLike {
  era: string;
  who?: readonly string[];
}

export interface EraCompletionRow {
  id: string;
  name: string;
  span: string;
  eventCount: number;
  total: number;
  read: number;
  reading: number;
  bookmarked: number;
  pct: number;
}

export const CANON_ERAS: readonly EraMeta[] = ((codexCanon as { eras?: EraMeta[] }).eras ??
  []) as EraMeta[];

export const CANON_EVENTS: readonly EraEventLike[] = ((codexCanon as { events?: EraEventLike[] })
  .events ?? []) as EraEventLike[];

export function computeEraBreakdown(
  chars: readonly Entity[],
  trackerMap: ReadingTrackerMap,
  eras: readonly EraMeta[] = CANON_ERAS,
  events: readonly EraEventLike[] = CANON_EVENTS,
): EraCompletionRow[] {
  const charByNorm = new Map<string, Entity>();
  for (const c of chars) charByNorm.set(normalizeTrackerKey(c.name), c);

  const eraChars = new Map<string, Set<string>>();
  const eraEventCounts = new Map<string, number>();

  for (const era of eras) {
    eraChars.set(era.id, new Set<string>());
    eraEventCounts.set(era.id, 0);
  }

  for (const ev of events) {
    if (!eraEventCounts.has(ev.era)) continue;
    eraEventCounts.set(ev.era, (eraEventCounts.get(ev.era) ?? 0) + 1);
    const set = eraChars.get(ev.era);
    if (!set || !Array.isArray(ev.who)) continue;
    for (const rawName of ev.who) {
      const norm = normalizeTrackerKey(rawName);
      if (charByNorm.has(norm)) set.add(norm);
    }
  }

  return eras.map((era) => {
    const names = eraChars.get(era.id) ?? new Set<string>();
    let read = 0;
    let reading = 0;
    let bookmarked = 0;
    for (const norm of names) {
      const entry = trackerMap[norm];
      if (!entry) continue;
      if (entry.status === "read") read += 1;
      if (entry.status === "reading") reading += 1;
      if (entry.bookmarked) bookmarked += 1;
    }
    const total = names.size;
    return {
      id: era.id,
      name: era.name,
      span: era.span,
      eventCount: eraEventCounts.get(era.id) ?? 0,
      total,
      read,
      reading,
      bookmarked,
      pct: total > 0 ? Math.round((read / total) * 100) : 0,
    };
  });
}

export interface ActivityDayCell {
  dateKey: string;
  label: string;
  count: number;
}

export interface ReadingActivityStats {
  totalTracked: number;
  readCount: number;
  readingCount: number;
  bookmarkedCount: number;
  streakDays: number;
  lastUpdatedAt: number | null;
  last14Days: ActivityDayCell[];
}

function localDayKey(timestamp: number): string {
  const d = new Date(timestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function computeReadingActivity(
  trackerMap: ReadingTrackerMap = readAllTrackerEntries(),
  nowMs: number = Date.now(),
): ReadingActivityStats {
  const countsByDay = new Map<string, number>();
  let readCount = 0;
  let readingCount = 0;
  let bookmarkedCount = 0;
  let lastUpdatedAt: number | null = null;

  for (const entry of Object.values(trackerMap) as ReadingEntry[]) {
    if (entry.status === "read") readCount += 1;
    if (entry.status === "reading") readingCount += 1;
    if (entry.bookmarked) bookmarkedCount += 1;
    if (entry.updatedAt > 0) {
      const k = localDayKey(entry.updatedAt);
      countsByDay.set(k, (countsByDay.get(k) ?? 0) + 1);
      if (lastUpdatedAt === null || entry.updatedAt > lastUpdatedAt) {
        lastUpdatedAt = entry.updatedAt;
      }
    }
  }

  // Consecutive local calendar days ending today (or yesterday if nothing yet today).
  let streakDays = 0;
  const cursor = new Date(nowMs);
  cursor.setHours(12, 0, 0, 0);
  if (!countsByDay.has(localDayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i += 1) {
    if (countsByDay.has(localDayKey(cursor.getTime()))) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  const last14Days: ActivityDayCell[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = new Date(nowMs);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const key = localDayKey(d.getTime());
    last14Days.push({
      dateKey: key,
      label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      count: countsByDay.get(key) ?? 0,
    });
  }

  return {
    totalTracked: Object.keys(trackerMap).length,
    readCount,
    readingCount,
    bookmarkedCount,
    streakDays,
    lastUpdatedAt,
    last14Days,
  };
}
