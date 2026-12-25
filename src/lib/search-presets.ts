/**
 * Device-local saved filter presets for the global Universal Search palette.
 * Stores up to 8 quick-apply filter + query combinations in localStorage.
 */

export const SEARCH_PRESETS_KEY = "scu-search-presets-v1";
export const MAX_SEARCH_PRESETS = 8;

export type SearchPresetFilter =
  "all" | "characters" | "orgs" | "events" | "lore" | "saved" | "reading" | "read" | "pages";

const VALID_FILTERS = new Set<string>([
  "all",
  "characters",
  "orgs",
  "events",
  "lore",
  "saved",
  "reading",
  "read",
  "pages",
]);

export interface SearchPreset {
  id: string;
  label: string;
  filter: SearchPresetFilter;
  query: string;
  createdAt: number;
}

function safeRead(): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(SEARCH_PRESETS_KEY);
  } catch {
    return null;
  }
}

function safeWrite(value: string): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SEARCH_PRESETS_KEY, value);
    }
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

export function sanitizeSearchPresets(raw: unknown): SearchPreset[] {
  if (!Array.isArray(raw)) return [];
  const out: SearchPreset[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<SearchPreset>;
    const id = typeof obj.id === "string" ? obj.id.trim().slice(0, 80) : "";
    const label = typeof obj.label === "string" ? obj.label.trim().slice(0, 42) : "";
    const filter =
      typeof obj.filter === "string" && VALID_FILTERS.has(obj.filter)
        ? (obj.filter as SearchPresetFilter)
        : "all";
    const query = typeof obj.query === "string" ? obj.query.trim().slice(0, 80) : "";
    if (!id || !label || seen.has(id)) continue;
    if (filter === "all" && !query) continue;
    seen.add(id);
    out.push({
      id,
      label,
      filter,
      query,
      createdAt:
        typeof obj.createdAt === "number" && Number.isFinite(obj.createdAt) ? obj.createdAt : 0,
    });
    if (out.length >= MAX_SEARCH_PRESETS) break;
  }
  return out;
}

export function readSearchPresets(): SearchPreset[] {
  const raw = safeRead();
  if (!raw) return [];
  try {
    return sanitizeSearchPresets(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function buildPresetLabel(filter: SearchPresetFilter, query: string): string {
  const cleanQ = query.trim();
  const filterLabel = filter === "all" ? "" : `${filter.charAt(0).toUpperCase()}${filter.slice(1)}`;
  if (filterLabel && cleanQ) return `${filterLabel}: ${cleanQ}`.slice(0, 42);
  if (cleanQ) return cleanQ.slice(0, 42);
  return filterLabel || "Preset";
}

export function saveSearchPreset(
  input: { filter: SearchPresetFilter; query: string; label?: string },
  existing?: readonly SearchPreset[],
): SearchPreset[] {
  const query = input.query.trim().slice(0, 80);
  const filter = VALID_FILTERS.has(input.filter) ? input.filter : "all";
  const current = existing ? [...existing] : readSearchPresets();
  if (filter === "all" && !query) return current;

  const dedupeKey = `${filter}::${query.toLowerCase()}`;
  const label = (input.label?.trim() || buildPresetLabel(filter, query)).slice(0, 42);
  const next: SearchPreset = {
    id: dedupeKey,
    label,
    filter,
    query,
    createdAt: Date.now(),
  };

  const merged = [next, ...current.filter((p) => p.id !== dedupeKey)].slice(0, MAX_SEARCH_PRESETS);
  safeWrite(JSON.stringify(merged));
  return merged;
}

export function deleteSearchPreset(id: string, existing?: readonly SearchPreset[]): SearchPreset[] {
  const current = existing ? [...existing] : readSearchPresets();
  const next = current.filter((p) => p.id !== id);
  safeWrite(JSON.stringify(next));
  return next;
}
