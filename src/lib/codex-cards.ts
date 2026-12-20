import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { codexCastName } from "./codex-canon";
import { abilityDef } from "./abilities";
import { broadcastSync, CODEX_CARDS_LOCAL_KEY } from "./realtime-sync";

function mirrorCodexCardsLocal(value: CodexCards): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CODEX_CARDS_LOCAL_KEY, JSON.stringify(value));
    }
  } catch {
    /* storage optional */
  }
}

/**
 * Codex card looks, edited by admins straight on the Codex cards (pencil) and stored in
 * app_settings under `codex_cards`. Writes are admin-only (migration 0015: any key not on
 * the moderator list). Codex-only presentation: no lore lives here.
 *
 *  - chars[name]      character banner style, colours, element motif and category frame
 *  - abilities[name]  ability bar colours, element motif and frame (list views)
 *  - tiers[tier]      frame level used for a whole category (Godly, Mythic, Guardian...)
 */
export const CODEX_CARDS_KEY = "codex_cards";

/** Banner styles. The first eight follow the reference sheet; the last four extend it. */
export const CODEX_CARD_STYLES = [
  "verdant",
  "prism",
  "ember",
  "tide",
  "bloom",
  "fae",
  "astral",
  "regal",
  "gale",
  "storm",
  "umbra",
  "steel",
] as const;
export type CodexCardStyle = (typeof CODEX_CARD_STYLES)[number];

/** Element motifs drawn at the head of ability bars. */
export const CODEX_ELEMENTS = [
  "wind",
  "fire",
  "water",
  "ice",
  "earth",
  "lightning",
  "light",
  "shadow",
  "nature",
  "beast",
  "venom",
  "blood",
  "arcane",
  "energy",
  "sound",
  "aether",
  "judgement",
  "sun",
  "moon",
  "time",
  "space",
  "mind",
  "curse",
  "chaos",
  "order",
  "blade",
  "seal",
  "tech",
  "guardian",
] as const;
export type CodexElement = (typeof CODEX_ELEMENTS)[number];

/** 0 hairline … 7 sapphire-gold, 8 guardian crest. */
export const CODEX_FRAME_MAX = 8;

export interface CodexCardLook {
  style?: CodexCardStyle;
  c1?: string;
  c2?: string;
  element?: CodexElement;
  frame?: number;
  mainAbility?: string;
}
export interface CodexCards {
  chars: Record<string, CodexCardLook>;
  abilities: Record<string, CodexCardLook>;
  tiers: Record<string, number>;
}

export const EMPTY_CODEX_CARDS: CodexCards = { chars: {}, abilities: {}, tiers: {} };

const HEX = /^#[0-9a-f]{6}$/i;
const MAX_ENTRIES = 600;

function cleanLook(v: unknown, withStyle: boolean): CodexCardLook | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const out: CodexCardLook = {};
  if (withStyle && CODEX_CARD_STYLES.includes(o["style"] as CodexCardStyle))
    out.style = o["style"] as CodexCardStyle;
  if (typeof o["c1"] === "string" && HEX.test(o["c1"])) out.c1 = o["c1"].toLowerCase();
  if (typeof o["c2"] === "string" && HEX.test(o["c2"])) out.c2 = o["c2"].toLowerCase();
  if (CODEX_ELEMENTS.includes(o["element"] as CodexElement))
    out.element = o["element"] as CodexElement;
  const f = o["frame"];
  if (typeof f === "number" && Number.isInteger(f) && f >= 0 && f <= CODEX_FRAME_MAX) out.frame = f;
  if (withStyle && typeof o["mainAbility"] === "string") {
    const ma = o["mainAbility"].trim().slice(0, 120);
    if (ma) out.mainAbility = ma;
  }
  return Object.keys(out).length ? out : null;
}

function cleanMap(v: unknown, withStyle: boolean): Record<string, CodexCardLook> {
  const out: Record<string, CodexCardLook> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  let n = 0;
  for (const [k, raw] of Object.entries(v as Record<string, unknown>)) {
    const key = k.trim().slice(0, 80);
    if (!key || key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const look = cleanLook(raw, withStyle);
    if (!look) continue;
    out[key] = look;
    if (++n >= MAX_ENTRIES) break;
  }
  return out;
}

/** Validates stored JSON: known styles/elements only, #rrggbb colours, frame 0..8. */
export function sanitizeCodexCards(value: unknown): CodexCards {
  const v = (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<
    string,
    unknown
  >;
  const tiers: Record<string, number> = {};
  const t = v["tiers"];
  if (t && typeof t === "object" && !Array.isArray(t)) {
    for (const [k, f] of Object.entries(t as Record<string, unknown>)) {
      const key = k.trim().slice(0, 40);
      if (!key || key === "__proto__" || key === "constructor" || key === "prototype") continue;
      if (typeof f === "number" && Number.isInteger(f) && f >= 0 && f <= CODEX_FRAME_MAX)
        tiers[key] = f;
    }
  }
  return {
    chars: cleanMap(v["chars"], true),
    abilities: cleanMap(v["abilities"], false),
    tiers,
  };
}

export const codexCardsQuery = queryOptions({
  queryKey: ["app-settings", CODEX_CARDS_KEY],
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  queryFn: async (): Promise<CodexCards> => {
    const { data, error } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", CODEX_CARDS_KEY)
      .maybeSingle();
    if (error) return EMPTY_CODEX_CARDS;
    const clean = sanitizeCodexCards(data?.value);
    mirrorCodexCardsLocal(clean);
    return clean;
  },
});

/** Admin write (RLS refuses anyone else). Returns the sanitized value that was stored. */
export async function saveCodexCards(next: unknown): Promise<CodexCards> {
  const value = sanitizeCodexCards(next);
  const { error } = await supabase.from("app_settings").upsert({
    key: CODEX_CARDS_KEY,
    value: value as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  mirrorCodexCardsLocal(value);
  broadcastSync("cards", value);
  return value;
}

function normAbilityName(value: string): string {
  return value
    .replace(/\*$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Candidate keys in `codex_cards.chars` for a character entity (Codex cast name first, then archive name). */
export function codexCardKeysForCharacter(name: string, alias?: string | null): string[] {
  const out: string[] = [];
  const codex = codexCastName(name, alias ?? null);
  if (codex) out.push(codex);
  const trimmed = name.trim();
  if (trimmed && !out.includes(trimmed)) out.push(trimmed);
  return out;
}

/** Read the admin-chosen main ability for a character from `codex_cards`, matching Codex or archive names. */
export function getMainAbilityForCharacter(
  cards: CodexCards | null | undefined,
  entity: { name: string; alias?: string | null } | null | undefined,
): string | null {
  if (!cards?.chars || !entity?.name) return null;
  const keys = codexCardKeysForCharacter(entity.name, entity.alias ?? null);
  for (const k of keys) {
    const hit = cards.chars[k]?.mainAbility?.trim();
    if (hit) return hit;
  }
  const lowerKeys = new Set(keys.map((k) => k.toLowerCase()));
  for (const [k, look] of Object.entries(cards.chars)) {
    if (lowerKeys.has(k.toLowerCase()) && look?.mainAbility?.trim()) {
      return look.mainAbility.trim();
    }
  }
  return null;
}

/** Resolve whether an ability string matches the admin-selected main ability (by raw key or display label). */
export function matchesMainAbility(ability: string, mainAbility: string | null | undefined): boolean {
  if (!mainAbility) return false;
  const want = normAbilityName(mainAbility);
  if (!want) return false;
  if (normAbilityName(ability) === want) return true;
  return normAbilityName(abilityDef(ability).label) === want;
}

/**
 * Place the admin-selected main ability first in a character's ability list while keeping
 * the relative order of all other abilities intact. Never invents abilities.
 */
export function orderWithMainAbility(
  abilities: readonly string[],
  mainAbility: string | null | undefined,
): string[] {
  if (!mainAbility || abilities.length <= 1) return [...abilities];
  const idx = abilities.findIndex((a) => matchesMainAbility(a, mainAbility));
  if (idx <= 0) return [...abilities];
  return [abilities[idx]!, ...abilities.slice(0, idx), ...abilities.slice(idx + 1)];
}

/** Resolve the single main ability key/name to drive a character card's symbol/icon across all UIs. */
export function resolveMainAbilityKey(
  cards: CodexCards | null | undefined,
  entity: { name: string; alias?: string | null; abilities?: readonly string[] } | null | undefined,
  fallbackAbilities?: readonly string[],
): string | null {
  if (!entity) return null;
  const chosen = getMainAbilityForCharacter(cards, entity);
  if (chosen) {
    const pool = fallbackAbilities ?? entity.abilities ?? [];
    const matched = pool.find((a) => matchesMainAbility(a, chosen));
    return matched ?? chosen;
  }
  const list = fallbackAbilities ?? entity.abilities ?? [];
  return list[0] ?? null;
}

/** Return a copy of `cards` with a character's `mainAbility` set or cleared (preserving all other look fields). */
export function setCharMainAbilityInCards(
  cards: CodexCards | null | undefined,
  entity: { name: string; alias?: string | null },
  mainAbility: string | null,
): CodexCards {
  const base = sanitizeCodexCards(cards ?? EMPTY_CODEX_CARDS);
  const nextChars: Record<string, CodexCardLook> = { ...base.chars };
  const primaryKey = codexCardKeysForCharacter(entity.name, entity.alias ?? null)[0] ?? entity.name.trim();
  const clean = mainAbility?.trim().slice(0, 120) || "";
  const existing = { ...(nextChars[primaryKey] ?? {}) };
  if (clean) {
    existing.mainAbility = clean;
    nextChars[primaryKey] = existing;
  } else {
    delete existing.mainAbility;
    if (Object.keys(existing).length > 0) nextChars[primaryKey] = existing;
    else delete nextChars[primaryKey];
    // Clear any secondary alias-keyed copy so reset behaves consistently across every UI.
    for (const altKey of codexCardKeysForCharacter(entity.name, entity.alias ?? null)) {
      if (altKey === primaryKey || !nextChars[altKey]?.mainAbility) continue;
      const alt = { ...nextChars[altKey] };
      delete alt.mainAbility;
      if (Object.keys(alt).length > 0) nextChars[altKey] = alt;
      else delete nextChars[altKey];
    }
  }
  return {
    chars: nextChars,
    abilities: { ...base.abilities },
    tiers: { ...base.tiers },
  };
}

/** Read the full customized card look for a character (if any), matching Codex or archive names. */
export function getCardLookForCharacter(
  cards: CodexCards | null | undefined,
  entity: { name: string; alias?: string | null } | null | undefined,
): CodexCardLook | null {
  if (!cards?.chars || !entity?.name) return null;
  const keys = codexCardKeysForCharacter(entity.name, entity.alias ?? null);
  for (const k of keys) {
    const hit = cards.chars[k];
    if (hit && Object.keys(hit).length > 0) return hit;
  }
  const lowerKeys = new Set(keys.map((k) => k.toLowerCase()));
  for (const [k, look] of Object.entries(cards.chars)) {
    if (lowerKeys.has(k.toLowerCase()) && look && Object.keys(look).length > 0) {
      return look;
    }
  }
  return null;
}

/**
 * Return a copy of `cards` with a character's full card look (`mainAbility`, `element`,
 * `style`, `c1`, `c2`, `frame`) replaced or cleared (`null`), synchronizing alias keys cleanly.
 */
export function setCharCardLookInCards(
  cards: CodexCards | null | undefined,
  entity: { name: string; alias?: string | null },
  look: CodexCardLook | null,
): CodexCards {
  const base = sanitizeCodexCards(cards ?? EMPTY_CODEX_CARDS);
  const nextChars: Record<string, CodexCardLook> = { ...base.chars };
  const keys = codexCardKeysForCharacter(entity.name, entity.alias ?? null);
  const primaryKey = keys[0] ?? entity.name.trim();
  const cleaned = look ? cleanLook(look, true) : null;

  for (const altKey of keys) {
    if (altKey !== primaryKey) delete nextChars[altKey];
  }
  if (cleaned) nextChars[primaryKey] = cleaned;
  else delete nextChars[primaryKey];

  return {
    chars: nextChars,
    abilities: { ...base.abilities },
    tiers: { ...base.tiers },
  };
}

/** Shared hook reading `app_settings.codex_cards` (refreshed live via ArchiveRealtime & invalidateArchive). */
export function useCodexCards(): CodexCards {
  const { data } = useQuery(codexCardsQuery);
  return data ?? EMPTY_CODEX_CARDS;
}

