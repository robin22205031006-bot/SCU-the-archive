/**
 * Cross-links a character card to matching Chronicle / timeline events that are
 * already filtered by the active spoiler seal. Matches exact word boundaries on
 * canon name (and optional alias tokens only when unmasked).
 */
import type { TimelineEvent } from "@/lib/entities";

export interface CharacterEventGroup {
  era: string;
  events: TimelineEvent[];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildNameMatchers(name: string, alias?: string | null, allowAlias = true): RegExp[] {
  const tokens = new Set<string>();
  const cleanName = name.trim();
  if (cleanName.length >= 3) {
    tokens.add(cleanName);
    const first = cleanName.split(/\s+/)[0] ?? "";
    // Include first name only if distinctive (>= 4 chars) to avoid noisy hits.
    if (first.length >= 4) tokens.add(first);
  }
  if (allowAlias && alias) {
    for (const part of alias.split(/[,;/|]+/)) {
      const t = part.replace(/["'“”‘’]/g, "").trim();
      if (t.length >= 4 && !/^(the|alt|former|prime|unknown)$/i.test(t)) {
        tokens.add(t);
      }
    }
  }
  return [...tokens].map((t) => new RegExp(`\\b${escapeRegExp(t)}\\b`, "i"));
}

/** Filters visible timeline events mentioning a given character. */
export function matchCharacterTimelineEvents(
  entity: { name: string; alias?: string | null },
  events: readonly TimelineEvent[],
  options?: { allowAlias?: boolean; limit?: number },
): TimelineEvent[] {
  const matchers = buildNameMatchers(entity.name, entity.alias, options?.allowAlias ?? true);
  if (!matchers.length || !events.length) return [];

  const hits: TimelineEvent[] = [];
  for (const ev of events) {
    const hay = `${ev.title ?? ""} ${ev.description ?? ""} ${ev.series ?? ""}`;
    if (matchers.some((re) => re.test(hay))) {
      hits.push(ev);
    }
  }
  const ordered = [...hits].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  return options?.limit ? ordered.slice(0, options.limit) : ordered;
}

/** Groups matched events by era preserving timeline order. */
export function groupEventsByEra(events: readonly TimelineEvent[]): CharacterEventGroup[] {
  const map = new Map<string, TimelineEvent[]>();
  for (const ev of events) {
    const era = (ev.era || ev.series || "Chronicle").trim();
    const list = map.get(era);
    if (list) list.push(ev);
    else map.set(era, [ev]);
  }
  return [...map.entries()].map(([era, list]) => ({ era, events: list }));
}
