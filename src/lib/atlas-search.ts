import type { AtlasLocation } from "@/lib/nexus-atlas";

export type AtlasTransitionFilter = "all" | AtlasLocation["transition"];

export interface AtlasCharacterRef {
  id: string;
  name: string;
  aliases?: string[] | null;
}

export interface AtlasEventRef {
  id: string;
  title: string;
  era?: string | null;
  series?: string | null;
  description?: string | null;
}

const GENERIC_PLACE_WORDS = new Set([
  "the",
  "realm",
  "city",
  "hall",
  "gate",
  "lake",
  "river",
  "bridge",
  "tower",
  "palace",
  "temple",
  "shrine",
  "market",
  "square",
  "forest",
  "garden",
  "harbor",
  "harbour",
  "district",
  "quarter",
  "wall",
  "walls",
  "courtyard",
  "sanctuary",
  "archive",
  "library",
  "academy",
  "fort",
  "castle",
  "peak",
  "cliff",
  "cliffs",
  "valley",
  "road",
  "path",
  "old",
  "new",
  "great",
  "grand",
  "lower",
  "upper",
  "north",
  "south",
  "east",
  "west",
  "outer",
  "inner",
  "ruin",
  "pocket",
  "dimension",
  "century",
  "15th",
  "14th",
  "1417",
]);

function normalize(s: string): string {
  return s.toLowerCase().replace(/['’]s\b/g, "").replace(/\s+/g, " ").trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWordMatch(haystack: string, needle: string): boolean {
  const n = needle.trim();
  if (n.length < 3) return false;
  const rx = new RegExp(`\\b${escapeRegExp(n)}\\b`, "i");
  return rx.test(haystack);
}

/** Collect all unique landmark names, explicit characters, and factions for a realm. */
export function collectLocationIndex(loc: AtlasLocation) {
  const landmarks = new Set<string>();
  const characters = new Set<string>();
  const factions = new Set<string>();
  const eraTexts: string[] = [];

  for (const era of loc.eras) {
    eraTexts.push(era.label, era.summary);
    for (const lm of era.landmarks) {
      landmarks.add(lm.name);
      if (lm.faction?.trim()) factions.add(lm.faction.trim());
      for (const ch of lm.characters ?? []) {
        if (ch.trim()) characters.add(ch.trim());
      }
    }
  }
  for (const lm of loc.top.landmarks) {
    landmarks.add(lm.name);
    if (lm.faction?.trim()) factions.add(lm.faction.trim());
    for (const ch of lm.characters ?? []) {
      if (ch.trim()) characters.add(ch.trim());
    }
  }

  return {
    landmarks: [...landmarks],
    characters: [...characters],
    factions: [...factions],
    eraTexts,
  };
}

/** Collect deduplicated factions tied to a realm's landmarks. */
export function getLocationFactions(loc: AtlasLocation): string[] {
  return collectLocationIndex(loc).factions;
}

/** Build strong match phrases for a location so event/character linking avoids noisy hits. */
export function buildLocationMatchTerms(loc: AtlasLocation): string[] {
  const terms = new Set<string>();
  const add = (raw: string) => {
    const cleaned = raw
      .replace(/['’]s\s+realm$/i, "")
      .replace(/\b\d{1,2}(?:st|nd|rd|th)[- ]century\b/gi, "")
      .replace(/\(\d{3,4}\)/g, "")
      .replace(/\b1417\b/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned.length >= 4 && !GENERIC_PLACE_WORDS.has(cleaned.toLowerCase())) {
      terms.add(cleaned);
    }
  };

  add(loc.name);
  // Also allow matching the short realm ID stem when distinctive (e.g., "nilanjona", "aethmos", "yasnaya").
  const idStem = loc.id.replace(/-\d+(?:th|st|nd|rd)?$/i, "").replace(/-/g, " ").trim();
  if (idStem.length >= 4 && idStem.toLowerCase() !== "pocket dimension" && idStem.toLowerCase() !== "ruin city") {
    add(idStem);
  }
  if (loc.id === "ruincity") {
    terms.add("Ruin City");
  }
  if (loc.id === "pocket-dimension") {
    terms.add("Pocket Dimension");
  }

  const { landmarks } = collectLocationIndex(loc);
  for (const lm of landmarks) {
    if (lm.length >= 5) add(lm);
  }
  return [...terms];
}

/** Filter Atlas locations by search query and transition type. */
export function searchAtlasLocations(
  locations: readonly AtlasLocation[],
  query: string,
  transition: AtlasTransitionFilter = "all",
): AtlasLocation[] {
  const needle = normalize(query);
  return locations.filter((loc) => {
    if (transition !== "all" && loc.transition !== transition) return false;
    if (!needle) return true;

    const idx = collectLocationIndex(loc);
    const haystack = [
      loc.name,
      loc.epithet,
      loc.transition,
      loc.id,
      ...idx.eraTexts,
      ...idx.landmarks,
      ...idx.characters,
      ...idx.factions,
    ]
      .concat(
        loc.eras.flatMap((e) => e.landmarks.map((l) => l.note)),
        loc.top.landmarks.map((l) => l.note),
      )
      .join(" ");

    return normalize(haystack).includes(needle);
  });
}

/**
 * Find archive characters linked to an Atlas location.
 * Caller should pass spoiler-sealed characters so hidden entries never leak.
 */
export function findLinkedCharactersForLocation<T extends AtlasCharacterRef>(
  loc: AtlasLocation,
  characters: readonly T[],
  limit = 10,
): { matched: T[]; explicitNames: string[] } {
  const idx = collectLocationIndex(loc);
  const explicitSet = new Set(idx.characters.map((c) => normalize(c)));
  const landmarkNotes = [
    ...loc.eras.flatMap((e) => [e.summary, ...e.landmarks.map((l) => `${l.name} ${l.note}`)]),
    ...loc.top.landmarks.map((l) => `${l.name} ${l.note}`),
  ].join(" ");

  const explicitMatches: T[] = [];
  const textMatches: T[] = [];
  const seen = new Set<string>();

  for (const ch of characters) {
    if (!ch.name || ch.name.startsWith("codex:")) continue;
    const normName = normalize(ch.name);
    const aliases = (ch.aliases ?? []).map((a) => normalize(a)).filter(Boolean);

    const isExplicit =
      explicitSet.has(normName) ||
      aliases.some((a) => explicitSet.has(a)) ||
      idx.characters.some((ec) => {
        const nec = normalize(ec);
        return nec.length >= 4 && (normName === nec || normName.startsWith(`${nec} `));
      });

    if (isExplicit && !seen.has(ch.id)) {
      seen.add(ch.id);
      explicitMatches.push(ch);
      continue;
    }

    if (hasWordMatch(landmarkNotes, ch.name) && !seen.has(ch.id)) {
      seen.add(ch.id);
      textMatches.push(ch);
    }
  }

  const matched = [...explicitMatches, ...textMatches].slice(0, limit);
  return {
    matched,
    explicitNames: idx.characters,
  };
}

/**
 * Find timeline events mentioning an Atlas location or its named landmarks.
 * Caller should pass spoiler-sealed timeline events so hidden entries never leak.
 */
export function findLinkedEventsForLocation<T extends AtlasEventRef>(
  loc: AtlasLocation,
  events: readonly T[],
  limit = 6,
): T[] {
  const terms = buildLocationMatchTerms(loc);
  if (terms.length === 0) return [];

  const matches: Array<{ event: T; score: number }> = [];
  const primaryNorm = normalize(loc.name.replace(/['’]s\s+realm$/i, ""));

  for (const ev of events) {
    const title = ev.title ?? "";
    const desc = ev.description ?? "";
    const era = ev.era ?? "";
    const full = `${title} ${era} ${desc}`;
    let score = 0;

    for (const term of terms) {
      if (hasWordMatch(title, term)) {
        score += normalize(term) === primaryNorm ? 6 : 4;
      } else if (hasWordMatch(era, term)) {
        score += 3;
      } else if (hasWordMatch(desc, term)) {
        score += normalize(term) === primaryNorm ? 3 : 1;
      }
    }

    if (score > 0) {
      matches.push({ event: ev, score });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit).map((m) => m.event);
}
