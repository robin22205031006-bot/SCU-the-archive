/**
 * Pure Timeline matching & filtering helpers shared by Timeline page and unit tests.
 */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface TimelineMatchCharacter {
  id: string;
  name: string;
}

/** Finds up to `limit` character names mentioned inside an event's text (longest match first, word boundaries). */
export function matchCharactersInText<T extends TimelineMatchCharacter>(
  text: string,
  characters: readonly T[],
  limit = 6,
): T[] {
  if (!text || characters.length === 0 || limit <= 0) return [];
  const sorted = [...characters]
    .filter((c) => c.name.trim().length >= 3)
    .sort((a, b) => b.name.length - a.name.length);
  const hits: T[] = [];
  const seen = new Set<string>();
  for (const ch of sorted) {
    if (seen.has(ch.id)) continue;
    const pattern = new RegExp(`\\b${escapeRegExp(ch.name.trim())}\\b`, "i");
    if (pattern.test(text)) {
      hits.push(ch);
      seen.add(ch.id);
      if (hits.length >= limit) break;
    }
  }
  return hits;
}

export interface TimelineFilterableEvent {
  title: string;
  description?: string | null;
  series?: string | null;
  era?: string | null;
  source?: string | null;
  impact?: number | null;
}

export interface TimelineFilterOptions {
  series?: string;
  era?: string;
  clanNeedles?: readonly string[];
  charNeedle?: string;
  minImpact?: number;
  query?: string;
}

/** Filters timeline events by series, era, clan aliases, character name, minimum impact, and free-text query. */
export function filterTimelineEvents<T extends TimelineFilterableEvent>(
  events: readonly T[],
  opts: TimelineFilterOptions,
): T[] {
  const series = opts.series ?? "all";
  const era = opts.era ?? "all";
  const minImpact = opts.minImpact ?? 0;
  const clanNeedles = (opts.clanNeedles ?? []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const charNeedle = (opts.charNeedle ?? "").trim().toLowerCase();
  const queryNeedle = (opts.query ?? "").trim().toLowerCase();

  return events.filter((e) => {
    if (series !== "all" && e.series !== series) return false;
    if (era !== "all" && e.era !== era) return false;
    const impact = typeof e.impact === "number" && Number.isFinite(e.impact) ? e.impact : 0;
    if (minImpact > 0 && impact < minImpact) return false;
    const hay = [e.title, e.description, e.series, e.era, e.source]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (clanNeedles.length && !clanNeedles.some((n) => hay.includes(n))) return false;
    if (charNeedle && !hay.includes(charNeedle)) return false;
    if (queryNeedle && !hay.includes(queryNeedle)) return false;
    return true;
  });
}
