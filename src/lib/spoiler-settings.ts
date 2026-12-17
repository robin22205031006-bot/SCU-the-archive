import { codexCanon, codexCastName } from "./codex-canon";
import { CANON_EVENT_PREFIX, codexChronicle, type CodexStoryEdits } from "./story-dataset";

/**
 * Shared spoiler controls for every UI style (Classic, Minimal, Nexus, Manga and the Codex).
 * One app_settings row (`spoiler_mask`) holds the four blur masks and the story seal; staff set
 * them in the Admin panel and readers can only see the result. Browser-safe and pure.
 *
 * The seal is a point in the Codex Chronicle: events after it are sealed, people who first appear
 * after it are hidden, and deaths after it are not shown yet, so every style reads the story only
 * up to that point. It is display-only (staff always see the whole story).
 */
export type SpoilerScope = "characters" | "abilities" | "archive" | "series";
export const SPOILER_SCOPES: readonly SpoilerScope[] = [
  "characters",
  "abilities",
  "archive",
  "series",
] as const;

export interface SpoilerSettings {
  characters: boolean;
  abilities: boolean;
  archive: boolean;
  series: boolean;
  /** Chronicle event key (its original title) the story is sealed after, or null for none. */
  seal: string | null;
}

export const SPOILER_DEFAULTS: SpoilerSettings = {
  characters: false,
  abilities: false,
  archive: false,
  series: false,
  seal: null,
};

/** Accepts whatever is stored (older rows hold only the four flags) and returns a clean value. */
export function sanitizeSpoilerSettings(raw: unknown): SpoilerSettings {
  const o =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out: SpoilerSettings = { ...SPOILER_DEFAULTS };
  for (const s of SPOILER_SCOPES) out[s] = o[s] === true;
  let seal: unknown = o["seal"];
  if (seal && typeof seal === "object" && !Array.isArray(seal))
    seal = (seal as { at?: unknown }).at;
  if (typeof seal === "string") {
    // eslint-disable-next-line no-control-regex
    const t = seal.replace(/[\u0000-\u001f\u007f]/g, "").trim();
    if (t) out.seal = t.slice(0, 200);
  }
  return out;
}

export interface SealView {
  /** Key of the last open Chronicle event. */
  at: string;
  /** Index of that event in the Chronicle (0-based) and the Chronicle length. */
  index: number;
  total: number;
  /** Title of the last open event, for indicators. */
  label: string;
  /** Normalized titles of sealed Chronicle events. */
  sealedTitles: Set<string>;
  /** Codex cast names whose first Chronicle appearance is after the seal. */
  unseen: Set<string>;
  /** Codex cast names whose death is sealed (they read as alive at the seal). */
  aliveAtSeal: Set<string>;
}

const norm = (s: string) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");

/**
 * What a seal hides, from the Codex Chronicle (with shared staff edits). Unknown keys (an event
 * that was deleted) fail open: no seal, rather than hiding the whole story by mistake.
 */
export function computeSeal(
  at: string | null | undefined,
  edits?: CodexStoryEdits | null,
): SealView | null {
  if (!at) return null;
  const chronicle = codexChronicle(edits);
  let index = chronicle.findIndex((e) => e.key === at);
  if (index < 0) index = chronicle.findIndex((e) => norm(e.title) === norm(at));
  if (index < 0) return null;
  const firstSeen = new Map<string, number>();
  chronicle.forEach((e, i) => {
    for (const w of e.who) {
      const c = codexCastName(w) ?? w;
      if (!firstSeen.has(c)) firstSeen.set(c, i);
    }
  });
  const unseen = new Set<string>();
  for (const [name, i] of firstSeen) if (i > index) unseen.add(name);
  const indexOfTitle = (t: string | undefined) => {
    if (!t) return -1;
    const k = norm(t);
    return chronicle.findIndex((e) => norm(e.key) === k || norm(e.title) === k);
  };
  const aliveAtSeal = new Set<string>();
  for (const c of codexCanon.cast) {
    const d = indexOfTitle(c.death?.event);
    if (d < 0) continue;
    const r = indexOfTitle(c.returned?.event);
    if (d > index || (r >= 0 && r <= index)) aliveAtSeal.add(c.name);
  }
  return {
    at: chronicle[index]!.key,
    index,
    total: chronicle.length,
    label: chronicle[index]!.title,
    sealedTitles: new Set(chronicle.slice(index + 1).map((e) => norm(e.title))),
    unseen,
    aliveAtSeal,
  };
}

/** Timeline every style shows, with sealed Chronicle rows left out (archive-only rows stay). */
export function applySealToTimeline<T extends { id: string; title: string }>(
  rows: readonly T[],
  seal: SealView | null,
): T[] {
  if (!seal) return [...rows];
  return rows.filter(
    (r) => !(String(r.id).startsWith(CANON_EVENT_PREFIX) && seal.sealedTitles.has(norm(r.title))),
  );
}

interface SealableCharacter {
  name: string;
  alias?: string | null;
  kind?: string | null;
  status?: string | null;
}

/** Codex cast name for a card, when the Codex knows the person. */
function castNameOf(e: SealableCharacter): string | null {
  return codexCastName(e.name, e.alias ?? null);
}

export function isCharacterSealed(e: SealableCharacter, seal: SealView | null): boolean {
  if (!seal || (e.kind && e.kind !== "character")) return false;
  return seal.unseen.has(castNameOf(e) ?? e.name.trim());
}

/**
 * Character lists for readers: people who first appear after the seal are left out, and a death
 * after the seal reads as alive. Other kinds pass through untouched.
 */
export function applySealToCharacters<T extends SealableCharacter>(
  rows: readonly T[],
  seal: SealView | null,
): T[] {
  if (!seal) return [...rows];
  const out: T[] = [];
  for (const e of rows) {
    if (isCharacterSealed(e, seal)) continue;
    out.push(sealStatus(e, seal));
  }
  return out;
}

/** A single card at the seal: the status is rewound when the death is still sealed. */
export function sealStatus<T extends SealableCharacter>(e: T, seal: SealView | null): T {
  if (!seal || (e.kind && e.kind !== "character")) return e;
  const c = castNameOf(e);
  if (c && seal.aliveAtSeal.has(c) && /dead|deceased|killed/i.test(e.status ?? ""))
    return { ...e, status: "Alive" };
  return e;
}

export const SEALED_CHARACTER_TEXT =
  "Sealed: this person has not appeared in the part of the story that is open to readers yet.";

/** What a sealed character's own page shows: the name only, nothing from later in the story. */
export function sealedCharacterStub<T extends SealableCharacter>(e: T): T {
  return {
    ...e,
    alias: null,
    status: null,
    role: null,
    category: null,
    description: SEALED_CHARACTER_TEXT,
    abilities: [],
    stats: {},
    image_url: null,
  } as T;
}

/** Options for the admin seal picker: the Chronicle in order, grouped by era. */
export function sealOptions(edits?: CodexStoryEdits | null): {
  era: string;
  events: { key: string; title: string; when: string; index: number }[];
}[] {
  const eraName = new Map((codexCanon.eras ?? []).map((e) => [e.id, e.name]));
  const groups: {
    era: string;
    events: { key: string; title: string; when: string; index: number }[];
  }[] = [];
  codexChronicle(edits).forEach((e, index) => {
    const era = eraName.get(e.era) ?? e.era;
    let g = groups[groups.length - 1];
    if (!g || g.era !== era) {
      g = { era, events: [] };
      groups.push(g);
    }
    g.events.push({ key: e.key, title: e.title, when: e.when, index });
  });
  return groups;
}
