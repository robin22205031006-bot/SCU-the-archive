/**
 * Device-local personal character bookmarks and read-status tracker.
 * Stored under `localStorage["scu-reading-tracker-v1"]` keyed by normalized lowercase
 * character name so Codex (`codex/bridge-explore.js`) and React UI styles (Nexus, Classic, etc.)
 * stay synchronized on the same device without schema changes.
 */
export type ReadStatus = "unread" | "reading" | "read";

export interface ReadingEntry {
  status: ReadStatus;
  bookmarked: boolean;
  updatedAt: number;
}

export type ReadingTrackerMap = Record<string, ReadingEntry>;

export const READING_TRACKER_KEY = "scu-reading-tracker-v1";

const DEFAULT_ENTRY: ReadingEntry = {
  status: "unread",
  bookmarked: false,
  updatedAt: 0,
};

const listeners = new Set<() => void>();

export function normalizeTrackerKey(name: string): string {
  return String(name || "")
    .trim()
    .toLowerCase();
}

export function nextReadStatus(current: ReadStatus): ReadStatus {
  if (current === "unread") return "reading";
  if (current === "reading") return "read";
  return "unread";
}

export function readStatusLabel(status: ReadStatus): string {
  if (status === "reading") return "Reading";
  if (status === "read") return "Read";
  return "Unread";
}

function isValidStatus(value: unknown): value is ReadStatus {
  return value === "unread" || value === "reading" || value === "read";
}

export function readAllTrackerEntries(): ReadingTrackerMap {
  try {
    const raw = localStorage.getItem(READING_TRACKER_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: ReadingTrackerMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const key = normalizeTrackerKey(k);
      if (!key || !v || typeof v !== "object") continue;
      const obj = v as Record<string, unknown>;
      const status: ReadStatus = isValidStatus(obj.status) ? obj.status : "unread";
      const bookmarked = obj.bookmarked === true;
      const updatedAt =
        typeof obj.updatedAt === "number" && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0;
      if (bookmarked || status !== "unread") {
        out[key] = { status, bookmarked, updatedAt };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function notify() {
  listeners.forEach((fn) => fn());
}

function saveAll(map: ReadingTrackerMap) {
  try {
    localStorage.setItem(READING_TRACKER_KEY, JSON.stringify(map));
  } catch {
    /* ignore storage quota / privacy errors */
  }
  notify();
}

export function getReadingEntry(name: string): ReadingEntry {
  const key = normalizeTrackerKey(name);
  if (!key) return DEFAULT_ENTRY;
  return readAllTrackerEntries()[key] ?? DEFAULT_ENTRY;
}

export function setReadStatus(name: string, status: ReadStatus): ReadingEntry {
  const key = normalizeTrackerKey(name);
  if (!key) return DEFAULT_ENTRY;
  const map = readAllTrackerEntries();
  const prev = map[key] ?? DEFAULT_ENTRY;
  const next: ReadingEntry = {
    status,
    bookmarked: prev.bookmarked,
    updatedAt: Date.now(),
  };
  if (!next.bookmarked && next.status === "unread") {
    delete map[key];
  } else {
    map[key] = next;
  }
  saveAll(map);
  return next;
}

export function cycleReadStatus(name: string): ReadingEntry {
  const current = getReadingEntry(name);
  return setReadStatus(name, nextReadStatus(current.status));
}

export function toggleBookmark(name: string): ReadingEntry {
  const key = normalizeTrackerKey(name);
  if (!key) return DEFAULT_ENTRY;
  const map = readAllTrackerEntries();
  const prev = map[key] ?? DEFAULT_ENTRY;
  const next: ReadingEntry = {
    status: prev.status,
    bookmarked: !prev.bookmarked,
    updatedAt: Date.now(),
  };
  if (!next.bookmarked && next.status === "unread") {
    delete map[key];
  } else {
    map[key] = next;
  }
  saveAll(map);
  return next;
}

export function listBookmarkedNames(): string[] {
  const map = readAllTrackerEntries();
  return Object.entries(map)
    .filter(([, entry]) => entry.bookmarked)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    .map(([key]) => key);
}

export function onReadingTrackerChange(fn: () => void): () => void {
  listeners.add(fn);
  const handleStorage = (ev: StorageEvent) => {
    if (ev.key === READING_TRACKER_KEY || ev.key === null) fn();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(fn);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}
