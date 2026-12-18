import storyFallback from "@/generated/story-dossiers.json";
import { normalize } from "./lore-merge";
import { canonCharacterFor, isCanonOnlyId, storyCharacterKey } from "./story-dataset";
import { codexCastName } from "./codex-canon";

/**
 * The narrative character dossier every UI style shows (Classic, Nexus, Manga, Minimal and the
 * Codex through its feed). Browser-safe and data-only: styles decide how it looks.
 *
 * Source: entities.stats.dossier.all.story (written by migration 0019, editable by staff). The
 * text is a summary paragraph followed by "Heading: text" paragraphs (Origin, Personality,
 * Relationships, Abilities, Key events, Key quotes). Read-only canon rows (`codex:char:` ids)
 * fall back to the same text exported from the migration (src/generated/story-dossiers.json).
 * Sections without text are left out; nothing is ever filled in.
 */

export type StorySectionKey =
  "origin" | "appearance" | "personality" | "relationships" | "abilities" | "events" | "quotes";

export interface StorySection {
  key: StorySectionKey;
  /** Heading as the dossier wrote it ("Abilities by season" stays as written). */
  label: string;
  text: string;
  /** Entries split on top-level semicolons (never inside quotes or brackets). */
  items: string[];
}

export interface StoryDossier {
  summary: string;
  sections: StorySection[];
  status: string;
}

const SECTION_RULES: Array<{ key: StorySectionKey; label: string; match: RegExp }> = [
  { key: "origin", label: "Origin", match: /^origins?$/i },
  { key: "appearance", label: "Appearance", match: /^(appearance|looks?)$/i },
  { key: "personality", label: "Personality", match: /^personality$/i },
  { key: "relationships", label: "Relationships", match: /^relationships?$/i },
  { key: "abilities", label: "Abilities", match: /^abilities(\s+by\s+season)?$/i },
  { key: "events", label: "Key events", match: /^key\s+events$/i },
  { key: "quotes", label: "Quotes", match: /^(key\s+)?quotes$/i },
];

/** Canonical order the styles render in. */
export const STORY_SECTION_ORDER: readonly StorySectionKey[] = SECTION_RULES.map((r) => r.key);

const OPEN = "(“[‘";
const CLOSE = ")”]’";

/** Splits on `sep` only outside brackets and curly quotes. */
export function splitTopLevel(text: string, sep = ";"): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of text) {
    if (OPEN.includes(ch) && ch !== "‘") depth++;
    else if (CLOSE.includes(ch) && ch !== "’" && depth > 0) depth--;
    if (ch === sep && depth === 0) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim().replace(/\.$/, "").trim()).filter(Boolean);
}

/** Parses dossier story text into a summary and the known sections (empty ones dropped). */
export function parseStoryDossier(story: unknown, status: unknown = ""): StoryDossier {
  const text = typeof story === "string" ? story.replace(/\r\n?/g, "\n").trim() : "";
  const summary: string[] = [];
  const byKey = new Map<StorySectionKey, { label: string; parts: string[] }>();
  let current: StorySectionKey | null = null;
  for (const para of text ? text.split(/\n\s*\n/) : []) {
    const p = para.trim();
    if (!p) continue;
    const head = /^([A-Z][A-Za-z ]{2,40}):\s*([\s\S]*)$/.exec(p);
    const rule = head ? SECTION_RULES.find((r) => r.match.test(head[1]!.trim())) : undefined;
    if (head && rule) {
      current = rule.key;
      const prev = byKey.get(rule.key);
      const body = head[2]!.trim();
      if (prev) {
        if (body) prev.parts.push(body);
      } else byKey.set(rule.key, { label: head[1]!.trim(), parts: body ? [body] : [] });
    } else if (current) {
      byKey.get(current)!.parts.push(p);
    } else summary.push(p);
  }
  const sections: StorySection[] = [];
  for (const rule of SECTION_RULES) {
    const got = byKey.get(rule.key);
    const body = got?.parts.join("\n\n").trim() ?? "";
    if (!body) continue;
    const label = rule.key === "abilities" && got ? capitalise(got.label) : rule.label;
    sections.push({ key: rule.key, label, text: body, items: splitTopLevel(body) });
  }
  return {
    summary: summary.join("\n\n"),
    sections,
    status: typeof status === "string" ? status.trim() : "",
  };
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

type FallbackEntry = { story?: string; status?: string; codename?: string };
const FALLBACK = storyFallback as Record<string, FallbackEntry>;

/** The whole-story dossier text for a card (canon-only rows use the exported migration text). */
export function storyDossierSource(entity: {
  id?: string | null;
  name: string;
  alias?: string | null;
  status?: string | null;
  stats?: unknown;
}): { story: string; status: string } {
  const all = asRecord(asRecord(asRecord(entity.stats)["dossier"])["all"]);
  const own = typeof all["story"] === "string" ? all["story"].trim() : "";
  const ownStatus = typeof all["status"] === "string" ? all["status"].trim() : "";
  if (own) return { story: own, status: ownStatus || (entity.status ?? "").trim() };
  if (isCanonOnlyId(entity.id)) {
    const canon = canonCharacterFor(entity.name, entity.alias);
    const hit = FALLBACK[canon?.name ?? entity.name];
    if (hit?.story?.trim()) {
      return {
        story: hit.story.trim(),
        status: (entity.status ?? "").trim() || (hit.status ?? "").trim(),
      };
    }
  }
  return { story: "", status: ownStatus };
}

/** The parsed dossier, or null when the card has no narrative text to show. */
export function readStoryDossier(entity: {
  id?: string | null;
  name: string;
  alias?: string | null;
  status?: string | null;
  stats?: unknown;
  kind?: string | null;
}): StoryDossier | null {
  if (entity.kind && entity.kind !== "character") return null;
  const src = storyDossierSource(entity);
  if (!src.story) return null;
  const parsed = parseStoryDossier(src.story, src.status);
  return parsed.summary || parsed.sections.length ? parsed : null;
}

/* ------------------------------------------------------------------------------------------ */
/* Character links inside dossier text                                                         */
/* ------------------------------------------------------------------------------------------ */

export interface StoryLinkTarget {
  id: string;
  name: string;
  alias?: string | null;
}
export interface StorySegment {
  text: string;
  target?: StoryLinkTarget;
}

type CharacterLike = { id: string; name: string; alias?: string | null; kind?: string | null };

/**
 * Resolves a name written in dossier text to a character card with the same matching every
 * style uses (story key: name, real name, codename, merged alias via ALIAS_MAP / Codex cast),
 * then the card's own aliases, then a first or last name that only one card has.
 */
export function createCharacterResolver(
  characters: readonly CharacterLike[],
): (name: string) => StoryLinkTarget | null {
  const byKey = new Map<string, CharacterLike>();
  const byName = new Map<string, CharacterLike>();
  const byPart = new Map<string, CharacterLike | null>();
  const better = (a: CharacterLike | undefined, b: CharacterLike) =>
    !a || (isCanonOnlyId(a.id) && !isCanonOnlyId(b.id));
  for (const c of characters) {
    if (c.kind && c.kind !== "character") continue;
    const k = storyCharacterKey(c);
    if (k && better(byKey.get(k), c)) byKey.set(k, c);
    for (const n of [c.name, ...(c.alias ?? "").split(/\s*[·,/]\s*/)]) {
      const nn = normalize(n);
      if (nn && better(byName.get(nn), c)) byName.set(nn, c);
    }
    // only proper-name words ("Elara", "Corvani"), never "mother" in "Isaac's mother"
    const words = c.name.trim().split(/\s+/).filter(Boolean);
    if (words.length > 1 && !/['’]/.test(c.name)) {
      for (const raw of new Set([words[0]!, words[words.length - 1]!])) {
        const w = normalize(raw);
        if (w.length < 3 || !/^\p{Lu}/u.test(raw)) continue;
        const prev = byPart.get(w);
        if (prev === undefined) byPart.set(w, c);
        else if (prev && storyCharacterKey(prev) !== k) byPart.set(w, null);
      }
    }
  }
  const pick = (c: CharacterLike): StoryLinkTarget => ({
    id: c.id,
    name: c.name,
    alias: c.alias ?? null,
  });
  return (raw: string) => {
    const name = raw.trim();
    if (!name) return null;
    const nn = normalize(name);
    const exact = byName.get(nn);
    if (exact) return pick(exact);
    const viaKey = byKey.get(storyCharacterKey({ name }));
    if (viaKey) return pick(viaKey);
    if (!nn.includes(" ")) {
      const part = byPart.get(nn);
      if (part) return pick(part);
    }
    return null;
  };
}

// Capitalised name runs: "Ethan", "Lucan Vale", "Zaan al-Murad", "Colonel Biscuit".
const NAME_RUN =
  /\p{Lu}[\p{L}-]*(?:\s+(?:(?:al|el|ibn|bin|de|del|van|von)[\s-])?\p{Lu}[\p{L}-]*)*/gu;

/**
 * Splits one dossier entry into text and character-link segments. Names inside quotation marks
 * are never linked (they are nicknames or lines), the card itself is never linked, and names that
 * resolve to no card stay plain text.
 */
export function linkStoryText(
  text: string,
  resolve: (name: string) => StoryLinkTarget | null,
  selfId?: string | null,
): StorySegment[] {
  const out: StorySegment[] = [];
  const push = (t: string, target?: StoryLinkTarget) => {
    if (!t) return;
    const last = out[out.length - 1];
    if (!target && last && !last.target) last.text += t;
    else out.push(target ? { text: t, target } : { text: t });
  };
  let pos = 0;
  for (const m of text.matchAll(NAME_RUN)) {
    const start = m.index ?? 0;
    if (insideQuotes(text, start)) continue;
    const words = m[0].split(/(\s+)/);
    // try the longest run first, then shorter windows left to right
    const tokens = words.filter((w, i) => i % 2 === 0);
    let consumed = 0;
    let cursor = start;
    push(text.slice(pos, start));
    pos = start;
    while (consumed < tokens.length) {
      let hit: { n: number; target: StoryLinkTarget } | null = null;
      for (let n = tokens.length - consumed; n >= 1; n--) {
        const cand = joinWords(words, consumed, n);
        const target = resolve(cand);
        if (target && target.id !== selfId) {
          hit = { n, target };
          break;
        }
      }
      const n = hit ? hit.n : 1;
      const piece = joinWords(words, consumed, n);
      const gapAfter = consumed + n < tokens.length ? (words[(consumed + n) * 2 - 1] ?? "") : "";
      push(piece, hit?.target);
      push(gapAfter);
      cursor += piece.length + gapAfter.length;
      consumed += n;
    }
    pos = cursor;
  }
  push(text.slice(pos));
  // "Grandma Ayesha Khatoon": neighbouring runs that reach the same card read as one link
  for (let i = out.length - 3; i >= 0; i--) {
    const a = out[i]!;
    const gap = out[i + 1]!;
    const b = out[i + 2]!;
    if (a.target && b.target && !gap.target && a.target.id === b.target.id && !gap.text.trim()) {
      out.splice(i, 3, { text: a.text + gap.text + b.text, target: a.target });
    }
  }
  return out;
}

function joinWords(words: string[], from: number, n: number): string {
  return words.slice(from * 2, (from + n) * 2 - 1).join("");
}

function insideQuotes(text: string, at: number): boolean {
  let depth = 0;
  for (let i = 0; i < at; i++) {
    const ch = text[i];
    if (ch === "“") depth++;
    else if (ch === "”" && depth > 0) depth--;
  }
  return depth > 0;
}

/** Character links of a relationship section, entry by entry. */
export function relationshipLinks(
  section: StorySection,
  resolve: (name: string) => StoryLinkTarget | null,
  selfId?: string | null,
): StorySegment[][] {
  return section.items.map((item) => linkStoryText(item, resolve, selfId));
}

/* ------------------------------------------------------------------------------------------ */
/* Characters named alongside a group or arc                                                   */
/* ------------------------------------------------------------------------------------------ */

/** Phrases that name a group or arc in text: its name and aliases ("The X" also as "X" when X has 2+ words). */
export function groupNamePhrases(name: string, alias?: string | null): string[] {
  const out = new Set<string>();
  for (const raw of [name, ...(alias ?? "").split(/\s*[·,/]\s*/)]) {
    const n = normalize(raw);
    if (n.length < 4) continue;
    out.add(n);
    const bare = n.replace(/^the\s+/, "");
    if (bare !== n && bare.split(" ").length >= 2) out.add(bare);
  }
  return [...out];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Characters whose canon text, card text or story dossier names this group or arc (or whose
 * dossier lists it as an organization). This is what the records say, not a membership: styles
 * label it "Named alongside it", next to the real memberships.
 */
export function charactersNamingGroup<
  T extends {
    id: string;
    name: string;
    alias?: string | null;
    stats?: unknown;
    description?: string | null;
    kind?: string | null;
  },
>(group: { name: string; alias?: string | null }, characters: readonly T[]): T[] {
  const phrases = groupNamePhrases(group.name, group.alias);
  if (!phrases.length) return [];
  const re = new RegExp(`(^|[^\\p{L}])(${phrases.map(escapeRe).join("|")})(?=$|[^\\p{L}])`, "u");
  const seen = new Set<string>();
  const out: T[] = [];
  for (const c of characters) {
    if (c.kind && c.kind !== "character") continue;
    const key = storyCharacterKey(c);
    if (seen.has(key)) continue;
    const dossier = asRecord(asRecord(c.stats)["dossier"]);
    const orgs: string[] = [];
    for (const v of Object.values(dossier)) {
      const list = asRecord(v)["organizations"];
      if (Array.isArray(list)) for (const o of list) if (typeof o === "string") orgs.push(o);
    }
    if (orgs.some((o) => phrases.includes(normalize(o)))) {
      seen.add(key);
      out.push(c);
      continue;
    }
    const canon = canonCharacterFor(c.name, c.alias);
    const corpus = normalize(
      [canon?.desc ?? "", c.description ?? "", storyDossierSource(c).story].join("\n"),
    );
    if (re.test(corpus)) {
      seen.add(key);
      out.push(c);
    }
  }
  return out;
}

/** Codex cast name for a link target (the Codex opens characters by its own names). */
export function codexNameForTarget(t: StoryLinkTarget): string {
  return codexCastName(t.name, t.alias ?? null) ?? t.name;
}
