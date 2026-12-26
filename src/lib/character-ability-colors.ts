import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { broadcastSync } from "./realtime-sync";

/**
 * Per-character ability color overrides.
 * Stored in `app_settings` under `char_ability_colors` (zero schema change) and mirrored to
 * `localStorage` so the same ability can render in different colors for different characters
 * across both the shared app and the embedded Codex (e.g., Khalid's Lightning = Red,
 * another character's Lightning = Blue).
 */
export const CHARACTER_ABILITY_COLORS_KEY = "char_ability_colors";
export const CHARACTER_ABILITY_COLORS_LOCAL_KEY = "scu-char-ability-colors";

export interface CharacterAbilityColor {
  primary: string;
  secondary?: string;
  preset?: string;
}

/** Map of `[normCharName][normAbilityKey] -> color override`. */
export type CharacterAbilityColorsMap = Record<string, Record<string, CharacterAbilityColor>>;

export const EMPTY_CHARACTER_ABILITY_COLORS: CharacterAbilityColorsMap = {};

export interface AbilityColorPreset {
  id: string;
  label: string;
  primary: string;
  secondary: string;
}

export const ABILITY_COLOR_PRESETS: readonly AbilityColorPreset[] = [
  { id: "solar-gold", label: "Solar Gold", primary: "#f5c55c", secondary: "#ffe9a8" },
  { id: "blood-crimson", label: "Blood / Crimson", primary: "#ff1e42", secondary: "#ff6b6b" },
  { id: "red-lightning", label: "Red Lightning", primary: "#ff2a2a", secondary: "#ffffff" },
  { id: "aqua-blue", label: "Aqua / Blue", primary: "#00d4ff", secondary: "#0066ff" },
  { id: "aerokinesis-green", label: "Aero Green", primary: "#00ff88", secondary: "#a8ffcf" },
  { id: "aether-purple", label: "Aether Purple", primary: "#a855f7", secondary: "#f0abfc" },
  { id: "draconic-flame", label: "Blue Flame", primary: "#38bdf8", secondary: "#1d4ed8" },
  { id: "void-shadow", label: "Void / Shadow", primary: "#7c3aed", secondary: "#a78bfa" },
] as const;

const HEX = /^#[0-9a-f]{6}$/i;
const MAX_CHARS = 500;
const MAX_ABILITIES_PER_CHAR = 120;

export function normalizeColorKey(raw: string | null | undefined): string {
  return String(raw ?? "")
    .replace(/\*$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function cleanColor(raw: unknown): CharacterAbilityColor | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const primary = typeof o["primary"] === "string" ? o["primary"].trim() : "";
  if (!HEX.test(primary)) return null;
  const out: CharacterAbilityColor = { primary: primary.toLowerCase() };
  if (typeof o["secondary"] === "string" && HEX.test(o["secondary"].trim())) {
    out.secondary = o["secondary"].trim().toLowerCase();
  }
  if (typeof o["preset"] === "string" && o["preset"].trim()) {
    out.preset = o["preset"].trim().slice(0, 40);
  }
  return out;
}

export function sanitizeCharacterAbilityColors(value: unknown): CharacterAbilityColorsMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: CharacterAbilityColorsMap = {};
  let charCount = 0;
  for (const [charKeyRaw, abilitiesRaw] of Object.entries(value as Record<string, unknown>)) {
    const ck = normalizeColorKey(charKeyRaw);
    if (!ck || ck === "__proto__" || ck === "constructor" || ck === "prototype") continue;
    if (!abilitiesRaw || typeof abilitiesRaw !== "object" || Array.isArray(abilitiesRaw)) continue;
    const inner: Record<string, CharacterAbilityColor> = {};
    let abCount = 0;
    for (const [abKeyRaw, colRaw] of Object.entries(abilitiesRaw as Record<string, unknown>)) {
      const ak = normalizeColorKey(abKeyRaw);
      if (!ak || ak === "__proto__" || ak === "constructor" || ak === "prototype") continue;
      const cleaned = cleanColor(colRaw);
      if (!cleaned) continue;
      inner[ak] = cleaned;
      if (++abCount >= MAX_ABILITIES_PER_CHAR) break;
    }
    if (Object.keys(inner).length > 0) {
      out[ck] = inner;
      if (++charCount >= MAX_CHARS) break;
    }
  }
  return out;
}

export function loadCharacterAbilityColorsLocal(): CharacterAbilityColorsMap {
  try {
    if (typeof window === "undefined") return {};
    const raw = window.localStorage.getItem(CHARACTER_ABILITY_COLORS_LOCAL_KEY);
    if (!raw) return {};
    return sanitizeCharacterAbilityColors(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveCharacterAbilityColorsLocal(map: CharacterAbilityColorsMap): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CHARACTER_ABILITY_COLORS_LOCAL_KEY, JSON.stringify(map));
    }
  } catch {
    /* storage optional */
  }
}

export function getCharacterAbilityColor(
  map: CharacterAbilityColorsMap | null | undefined,
  charName: string | null | undefined,
  abilityKeyOrName: string | null | undefined,
  extraCharNames?: ReadonlyArray<string | null | undefined>,
  extraAbilityNames?: ReadonlyArray<string | null | undefined>,
): CharacterAbilityColor | null {
  if (!map) return null;
  const charKeys = [charName, ...(extraCharNames ?? [])]
    .map(normalizeColorKey)
    .filter((x, i, arr) => Boolean(x) && arr.indexOf(x) === i);
  const abKeys = [abilityKeyOrName, ...(extraAbilityNames ?? [])]
    .map(normalizeColorKey)
    .filter((x, i, arr) => Boolean(x) && arr.indexOf(x) === i);
  for (const ck of charKeys) {
    const bucket = map[ck];
    if (!bucket) continue;
    for (const ak of abKeys) {
      if (bucket[ak]) return bucket[ak];
    }
  }
  return null;
}

export function applyCharacterAbilityColorPatch(
  base: CharacterAbilityColorsMap | null | undefined,
  patches: ReadonlyArray<{
    charName: string;
    abilityKey: string;
    color: CharacterAbilityColor | null;
  }>,
): CharacterAbilityColorsMap {
  const next: CharacterAbilityColorsMap = {};
  for (const [ck, inner] of Object.entries(base ?? {})) {
    next[ck] = { ...inner };
  }
  for (const p of patches) {
    const ck = normalizeColorKey(p.charName);
    const ak = normalizeColorKey(p.abilityKey);
    if (!ck || !ak) continue;
    const cleaned = p.color ? cleanColor(p.color) : null;
    if (cleaned) {
      const bucket = (next[ck] ??= {});
      bucket[ak] = cleaned;
    } else if (next[ck]) {
      delete next[ck][ak];
      if (Object.keys(next[ck]).length === 0) delete next[ck];
    }
  }
  return sanitizeCharacterAbilityColors(next);
}

export const characterAbilityColorsQuery = queryOptions({
  queryKey: ["app-settings", CHARACTER_ABILITY_COLORS_KEY],
  staleTime: 60_000,
  refetchOnWindowFocus: false,
  queryFn: async (): Promise<CharacterAbilityColorsMap> => {
    const local = loadCharacterAbilityColorsLocal();
    const { data, error } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", CHARACTER_ABILITY_COLORS_KEY)
      .maybeSingle();
    if (error || !data?.value) return local;
    const clean = sanitizeCharacterAbilityColors(data.value);
    saveCharacterAbilityColorsLocal(clean);
    return clean;
  },
});

export async function saveCharacterAbilityColors(
  next: unknown,
): Promise<{ ok: boolean; value: CharacterAbilityColorsMap; error?: string }> {
  const value = sanitizeCharacterAbilityColors(next);
  // Mirror locally right away so preview/Codex reflects the color even before network round-trip.
  saveCharacterAbilityColorsLocal(value);
  const { error } = await supabase.from("app_settings").upsert({
    key: CHARACTER_ABILITY_COLORS_KEY,
    value: value as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  });
  broadcastSync("settings", { key: CHARACTER_ABILITY_COLORS_KEY, value });
  if (error) {
    return { ok: false, value, error: error.message };
  }
  return { ok: true, value };
}

export function useCharacterAbilityColors(): CharacterAbilityColorsMap {
  const { data } = useQuery(characterAbilityColorsQuery);
  return data ?? EMPTY_CHARACTER_ABILITY_COLORS;
}
