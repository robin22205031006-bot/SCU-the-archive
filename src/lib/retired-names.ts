import RETIRED from "./retired-names.json";

/**
 * Retired draft and real-world names that must never appear as in-story names (Chronicle v1.12,
 * Robin's ruling of 18 Dec 2026), each with the canon first name the story uses instead. The
 * old names stay merge/search aliases in ALIAS_MAP; only story text is rewritten. "Robin" is
 * left alone on purpose: it maps to both Ethan and Elizah, so the right name needs a person.
 * Migration 0020 applies the same list to the database (timeline, unlocked card text, notes).
 */
export const RETIRED_STORY_NAMES: ReadonlyArray<readonly [string, string]> = RETIRED as Array<
  [string, string]
>;

const RULES = RETIRED_STORY_NAMES.map(
  ([from, to]) => [new RegExp(`(?<![\\p{L}\\p{N}])${from}(?![\\p{L}\\p{N}])`, "gu"), to] as const,
);

/** Story text with retired names swapped for canon names (whole words, case-sensitive). */
export function canonizeRetiredNames(text: string): string;
export function canonizeRetiredNames(text: string | null): string | null;
export function canonizeRetiredNames(text: string | null): string | null {
  if (!text) return text;
  let out = text;
  for (const [re, to] of RULES) out = out.replace(re, to);
  return out;
}

/** Retired names still present in a text (for tests and reports). */
export function retiredNamesIn(text: string): string[] {
  return RETIRED_STORY_NAMES.filter(([from]) =>
    new RegExp(`(?<![\\p{L}\\p{N}])${from}(?![\\p{L}\\p{N}])`, "u").test(text),
  ).map(([from]) => from);
}
