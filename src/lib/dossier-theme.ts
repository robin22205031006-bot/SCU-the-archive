/**
 * Character Dossier Theme token schema and automatic palette resolver.
 * Each character resolves to a bespoke mystical ink-wash & silk-ribbon palette
 * derived from curated signature presets, their Codex card look, element, and alignment.
 */

export type DossierMotifStyle = "vines" | "feathers" | "sigils" | "shards" | "embers" | "petals";

export type DossierAlignment = "hero" | "villain";

export type DossierWorldStyle =
  | "nature"
  | "lightning"
  | "flame"
  | "water"
  | "ice"
  | "wind"
  | "shadow"
  | "astral"
  | "blood"
  | "steel";

export interface DossierTheme {
  /** Dominant silk ribbon and emblem tint (hex). */
  primary: string;
  /** Secondary flow/rim color blended across wave crests (hex). */
  secondary: string;
  /** Soft aura and ambient mote glow (hex). */
  glow: string;
  /** Deep ink-wash backing behind the calm reading surface (hex). */
  ink: string;
  /** Wave animation speed multiplier (0.25–1.6, lower = calmer silk). */
  waveSpeed: number;
  /** Wave ripple amplitude multiplier (0.25–1.4). */
  waveAmp: number;
  /** Organic corner/edge motif family. */
  motifStyle: DossierMotifStyle;
  /** Living symbolic ability world (leaves/blooms, lightning arcs, embers, tide, etc.). */
  worldStyle?: DossierWorldStyle;
  /** Subtle mood & framing orientation cue. */
  alignment: DossierAlignment;
}

export interface DossierThemeInput {
  name: string;
  group?: string | null;
  role?: string | null;
  title?: string | null;
  status?: string | null;
  element?: string | null;
  style?: string | null;
  primary?: string | null;
  secondary?: string | null;
  themeColor?: string | null;
  accentGlow?: string | null;
}

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeHex(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!HEX_RE.test(trimmed)) return fallback;
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return trimmed.toLowerCase();
}

export function hexToRgb01(hex: string): [number, number, number] {
  const safe = normalizeHex(hex, "#d8b56c").slice(1);
  const r = parseInt(safe.slice(0, 2), 16) / 255;
  const g = parseInt(safe.slice(2, 4), 16) / 255;
  const b = parseInt(safe.slice(4, 6), 16) / 255;
  return [r, g, b];
}

export function clampDossierTheme(theme: DossierTheme): DossierTheme {
  return {
    primary: normalizeHex(theme.primary, "#5cc49a"),
    secondary: normalizeHex(theme.secondary, "#a6f0d2"),
    glow: normalizeHex(theme.glow, "#7ee8bc"),
    ink: normalizeHex(theme.ink, "#091311"),
    waveSpeed: Math.max(0.25, Math.min(1.6, Number(theme.waveSpeed) || 0.72)),
    waveAmp: Math.max(0.25, Math.min(1.4, Number(theme.waveAmp) || 0.8)),
    motifStyle: theme.motifStyle,
    worldStyle: theme.worldStyle,
    alignment: theme.alignment === "villain" ? "villain" : "hero",
  };
}

/** Signature bespoke themes for flagship SCU characters. */
export const SIGNATURE_DOSSIER_THEMES: Record<string, DossierTheme> = {
  nytheris: {
    primary: "#2d9658",
    secondary: "#f6d7df",
    glow: "#8ce89f",
    ink: "#07140c",
    waveSpeed: 0.56,
    waveAmp: 0.82,
    motifStyle: "vines",
    worldStyle: "nature",
    alignment: "hero",
  },
  zayn: {
    primary: "#2a78e8",
    secondary: "#d8f2ff",
    glow: "#6bc3ff",
    ink: "#050d1c",
    waveSpeed: 0.82,
    waveAmp: 0.9,
    motifStyle: "shards",
    worldStyle: "lightning",
    alignment: "hero",
  },
  "ethan thorne": {
    primary: "#2f9e73",
    secondary: "#a3f7d8",
    glow: "#5ae4b0",
    ink: "#071310",
    waveSpeed: 0.74,
    waveAmp: 0.86,
    motifStyle: "feathers",
    worldStyle: "wind",
    alignment: "hero",
  },
  xinea: {
    primary: "#6e56cf",
    secondary: "#e2dcff",
    glow: "#a894ff",
    ink: "#0c0818",
    waveSpeed: 0.58,
    waveAmp: 0.78,
    motifStyle: "sigils",
    worldStyle: "astral",
    alignment: "hero",
  },
  valeria: {
    primary: "#5b7c99",
    secondary: "#dbe8f5",
    glow: "#92b8db",
    ink: "#070e16",
    waveSpeed: 0.62,
    waveAmp: 0.72,
    motifStyle: "shards",
    worldStyle: "steel",
    alignment: "hero",
  },
  saya: {
    primary: "#369967",
    secondary: "#d8f5d0",
    glow: "#78e09e",
    ink: "#07130d",
    waveSpeed: 0.72,
    waveAmp: 0.8,
    motifStyle: "vines",
    worldStyle: "nature",
    alignment: "hero",
  },
  nur: {
    primary: "#b88c3b",
    secondary: "#f7e6b2",
    glow: "#e6b85c",
    ink: "#120d06",
    waveSpeed: 0.58,
    waveAmp: 0.72,
    motifStyle: "embers",
    worldStyle: "flame",
    alignment: "hero",
  },
  mephisto: {
    primary: "#8f1f2c",
    secondary: "#e099a6",
    glow: "#d63b4b",
    ink: "#120508",
    waveSpeed: 0.66,
    waveAmp: 0.84,
    motifStyle: "embers",
    worldStyle: "shadow",
    alignment: "villain",
  },
  damian: {
    primary: "#3a7ca5",
    secondary: "#c8e7f5",
    glow: "#6db7e0",
    ink: "#071018",
    waveSpeed: 0.68,
    waveAmp: 0.76,
    motifStyle: "sigils",
    worldStyle: "astral",
    alignment: "hero",
  },
  khalid: {
    primary: "#b82332",
    secondary: "#ff6b6b",
    glow: "#e63946",
    ink: "#120608",
    waveSpeed: 0.88,
    waveAmp: 0.95,
    motifStyle: "embers",
    alignment: "villain",
  },
  silas: {
    primary: "#2672d4",
    secondary: "#94d4ff",
    glow: "#52a8ff",
    ink: "#060e1a",
    waveSpeed: 0.82,
    waveAmp: 0.88,
    motifStyle: "embers",
    alignment: "hero",
  },
  issabela: {
    primary: "#a8244f",
    secondary: "#f7a6c2",
    glow: "#e04f7c",
    ink: "#14070e",
    waveSpeed: 0.64,
    waveAmp: 0.78,
    motifStyle: "petals",
    alignment: "villain",
  },
  alistair: {
    primary: "#7b4397",
    secondary: "#e2be78",
    glow: "#b07bd1",
    ink: "#0e0814",
    waveSpeed: 0.58,
    waveAmp: 0.68,
    motifStyle: "vines",
    alignment: "hero",
  },
  dorian: {
    primary: "#c23b4b",
    secondary: "#ff9b8f",
    glow: "#ef5b6c",
    ink: "#15070a",
    waveSpeed: 0.72,
    waveAmp: 0.84,
    motifStyle: "petals",
    alignment: "hero",
  },
  agnus: {
    primary: "#1e7a6d",
    secondary: "#8ee6ce",
    glow: "#36b8a2",
    ink: "#061110",
    waveSpeed: 0.7,
    waveAmp: 0.82,
    motifStyle: "shards",
    alignment: "villain",
  },
  eldrich: {
    primary: "#6f4ca8",
    secondary: "#d7bfff",
    glow: "#9e77e0",
    ink: "#0d0818",
    waveSpeed: 0.54,
    waveAmp: 0.72,
    motifStyle: "sigils",
    alignment: "hero",
  },
  aeric: {
    primary: "#d96c2c",
    secondary: "#ffd18c",
    glow: "#ff9247",
    ink: "#140a05",
    waveSpeed: 0.8,
    waveAmp: 0.86,
    motifStyle: "embers",
    alignment: "hero",
  },
  tedmond: {
    primary: "#9c6b3b",
    secondary: "#f0d29c",
    glow: "#cc9658",
    ink: "#120c06",
    waveSpeed: 0.5,
    waveAmp: 0.62,
    motifStyle: "sigils",
    alignment: "hero",
  },
  asetra: {
    primary: "#b89b4f",
    secondary: "#dce8f5",
    glow: "#e6ca7a",
    ink: "#0c0d14",
    waveSpeed: 0.52,
    waveAmp: 0.66,
    motifStyle: "sigils",
    alignment: "hero",
  },
  freya: {
    primary: "#2d7f63",
    secondary: "#f2cc72",
    glow: "#6ed6a8",
    ink: "#07120e",
    waveSpeed: 0.68,
    waveAmp: 0.78,
    motifStyle: "feathers",
    alignment: "hero",
  },
  aariz: {
    primary: "#2e7c4e",
    secondary: "#d9e8a8",
    glow: "#5bb87a",
    ink: "#07120a",
    waveSpeed: 0.6,
    waveAmp: 0.72,
    motifStyle: "vines",
    alignment: "hero",
  },
  zaan: {
    primary: "#25578f",
    secondary: "#e8c474",
    glow: "#5691d4",
    ink: "#070f1a",
    waveSpeed: 0.66,
    waveAmp: 0.76,
    motifStyle: "sigils",
    alignment: "hero",
  },
  niharo: {
    primary: "#cc4e2b",
    secondary: "#ffb470",
    glow: "#ff7242",
    ink: "#160905",
    waveSpeed: 0.86,
    waveAmp: 0.9,
    motifStyle: "embers",
    alignment: "hero",
  },
  isaac: {
    primary: "#238a91",
    secondary: "#a8f0ef",
    glow: "#48ccd4",
    ink: "#061214",
    waveSpeed: 0.62,
    waveAmp: 0.7,
    motifStyle: "sigils",
    alignment: "hero",
  },
  corvani: {
    primary: "#5e3d78",
    secondary: "#c9b3e6",
    glow: "#8b62ad",
    ink: "#0c0712",
    waveSpeed: 0.64,
    waveAmp: 0.74,
    motifStyle: "feathers",
    alignment: "villain",
  },
  takamori: {
    primary: "#a63d2d",
    secondary: "#ffd07f",
    glow: "#e66a42",
    ink: "#140805",
    waveSpeed: 0.76,
    waveAmp: 0.88,
    motifStyle: "shards",
    alignment: "villain",
  },
  arashi: {
    primary: "#3f74b5",
    secondary: "#d9eeff",
    glow: "#70b0f7",
    ink: "#070e18",
    waveSpeed: 0.9,
    waveAmp: 0.92,
    motifStyle: "shards",
    alignment: "hero",
  },
  rowan: {
    primary: "#6e7c44",
    secondary: "#e2cf8e",
    glow: "#a5b568",
    ink: "#0d1007",
    waveSpeed: 0.52,
    waveAmp: 0.64,
    motifStyle: "vines",
    alignment: "hero",
  },
  grace: {
    primary: "#8a78c2",
    secondary: "#f0e3ff",
    glow: "#b9a6f0",
    ink: "#0c0a16",
    waveSpeed: 0.6,
    waveAmp: 0.74,
    motifStyle: "feathers",
    alignment: "hero",
  },
};

const STYLE_PALETTES: Record<
  string,
  Pick<DossierTheme, "primary" | "secondary" | "glow" | "ink" | "motifStyle" | "waveSpeed">
> = {
  verdant: {
    primary: "#2d8f68",
    secondary: "#9ef0cc",
    glow: "#53d69f",
    ink: "#07120e",
    motifStyle: "vines",
    waveSpeed: 0.68,
  },
  gale: {
    primary: "#2e9c91",
    secondary: "#c4fff6",
    glow: "#62e0d4",
    ink: "#061312",
    motifStyle: "feathers",
    waveSpeed: 0.86,
  },
  ember: {
    primary: "#c9442d",
    secondary: "#ffbc75",
    glow: "#ff6d45",
    ink: "#160906",
    motifStyle: "embers",
    waveSpeed: 0.84,
  },
  tide: {
    primary: "#226fb5",
    secondary: "#9ae3ff",
    glow: "#4baeff",
    ink: "#060f1a",
    motifStyle: "petals",
    waveSpeed: 0.64,
  },
  bloom: {
    primary: "#c25a7c",
    secondary: "#ffd6e3",
    glow: "#f285aa",
    ink: "#14080e",
    motifStyle: "petals",
    waveSpeed: 0.58,
  },
  prism: {
    primary: "#5b6bd4",
    secondary: "#d6f2ff",
    glow: "#8aa0ff",
    ink: "#090b18",
    motifStyle: "shards",
    waveSpeed: 0.76,
  },
  storm: {
    primary: "#3d69bd",
    secondary: "#dbeaff",
    glow: "#6da1ff",
    ink: "#070d1a",
    motifStyle: "shards",
    waveSpeed: 0.94,
  },
  astral: {
    primary: "#6a4cb8",
    secondary: "#d6c2ff",
    glow: "#9c7eff",
    ink: "#0c0819",
    motifStyle: "sigils",
    waveSpeed: 0.56,
  },
  regal: {
    primary: "#b8903d",
    secondary: "#fff0b3",
    glow: "#e8bd5a",
    ink: "#130f07",
    motifStyle: "sigils",
    waveSpeed: 0.54,
  },
  fae: {
    primary: "#8a62bf",
    secondary: "#f0d4ff",
    glow: "#be94f5",
    ink: "#0e0917",
    motifStyle: "feathers",
    waveSpeed: 0.62,
  },
  umbra: {
    primary: "#7a2c4a",
    secondary: "#c799ff",
    glow: "#a84c6f",
    ink: "#0f060c",
    motifStyle: "shards",
    waveSpeed: 0.72,
  },
  steel: {
    primary: "#5c708a",
    secondary: "#d9e3f0",
    glow: "#8aa5c7",
    ink: "#090d12",
    motifStyle: "shards",
    waveSpeed: 0.6,
  },
};

function inferMotifFromElement(element: string, style: string): DossierMotifStyle {
  const el = element.toLowerCase();
  if (/fire|flame|ember|sun|pyro|magma|forge|inferno/.test(el)) return "embers";
  if (/wind|gale|air|sky|feather|bird|wing|angel|avian/.test(el)) return "feathers";
  if (/nature|plant|earth|leaf|vine|forest|wood|flora|poison|venom/.test(el)) return "vines";
  if (/ice|frost|lightning|thunder|storm|blade|sword|metal|steel|tech|crystal/.test(el))
    return "shards";
  if (/water|blood|rose|sakura|flower|moon|illusion|dream|charm|petal/.test(el)) return "petals";
  if (/astral|time|space|seal|rune|order|judgement|arcane|mind|curse|guardian|light/.test(el))
    return "sigils";
  if (style && STYLE_PALETTES[style]) return STYLE_PALETTES[style].motifStyle;
  return "sigils";
}

function inferAlignment(input: DossierThemeInput): DossierAlignment {
  const blob =
    `${input.group || ""} ${input.role || ""} ${input.title || ""} ${input.name || ""}`.toLowerCase();
  if (
    /\b(villain|antagonist|syndicate|demon|demonic|abyss|cult|corrupt|traitor|assassin|dark\s+lord|overlord|warlord|nemesis|reaper|crimson\s+order|shadow\s+council|maverick)\b/.test(
      blob,
    )
  ) {
    return "villain";
  }
  return "hero";
}

function hashTint(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 360;
}

function hslToHex(h: number, s: number, l: number): string {
  const s1 = s / 100;
  const l1 = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s1 * Math.min(l1, 1 - l1);
  const f = (n: number) =>
    Math.round(255 * (l1 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return `#${[f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

function darkInkFromHex(hex: string): string {
  const [r, g, b] = hexToRgb01(hex);
  const toByte = (v: number) => Math.max(4, Math.min(28, Math.round(v * 26)));
  return `#${[toByte(r), toByte(g), toByte(b)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")}`;
}

export function resolveDossierTheme(input: DossierThemeInput): DossierTheme {
  const key = input.name.trim().toLowerCase();
  const baseKey = key.replace(/\s*\(.*?\)\s*/g, "").trim();
  const firstWord = baseKey.split(/\s+/)[0] || "";

  const sig =
    SIGNATURE_DOSSIER_THEMES[key] ||
    SIGNATURE_DOSSIER_THEMES[baseKey] ||
    (firstWord.length > 3 ? SIGNATURE_DOSSIER_THEMES[firstWord] : undefined);

  if (sig) {
    return clampDossierTheme({
      ...sig,
      primary: normalizeHex(input.themeColor || input.primary, sig.primary),
      secondary: normalizeHex(input.secondary, sig.secondary),
      glow: normalizeHex(input.accentGlow, sig.glow),
    });
  }

  const styleKey = (input.style || "").toLowerCase();
  const stylePreset = STYLE_PALETTES[styleKey];
  const alignment = inferAlignment(input);
  const fallbackHue = hashTint(baseKey || input.name);

  const primary = normalizeHex(
    input.themeColor || input.primary,
    stylePreset?.primary || hslToHex(fallbackHue, alignment === "villain" ? 56 : 52, 46),
  );
  const secondary = normalizeHex(
    input.secondary,
    stylePreset?.secondary ||
      hslToHex((fallbackHue + 28) % 360, alignment === "villain" ? 68 : 62, 78),
  );
  const glow = normalizeHex(
    input.accentGlow,
    stylePreset?.glow || hslToHex((fallbackHue + 10) % 360, 74, 62),
  );
  const ink = stylePreset?.ink || darkInkFromHex(primary);
  const motifStyle = inferMotifFromElement(input.element || "", styleKey);
  const waveSpeed = stylePreset?.waveSpeed || (alignment === "villain" ? 0.78 : 0.66);
  const waveAmp = alignment === "villain" ? 0.86 : 0.74;

  return clampDossierTheme({
    primary,
    secondary,
    glow,
    ink,
    waveSpeed,
    waveAmp,
    motifStyle,
    alignment,
  });
}

export const DOSSIER_MOTIF_LABELS: Record<DossierMotifStyle, string> = {
  vines: "Vines & Leaves",
  feathers: "Wind Feathers",
  sigils: "Arcane Sigils",
  shards: "Energy Shards",
  embers: "Rising Embers",
  petals: "Drifting Petals",
};
