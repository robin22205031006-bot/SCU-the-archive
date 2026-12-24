/**
 * Character Dossier Theme token schema and automatic palette resolver.
 * Each character resolves to a bespoke mystical ink-wash & silk-ribbon palette
 * derived from curated signature presets, their Codex card look, element, and alignment.
 */

import { inferPhysicsFamily, type DossierPhysicsFamily } from "./dossier-presets";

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
  /** Optional secondary world blended for dual-power / hybrid characters. */
  secondaryWorld?: DossierWorldStyle;
  /** Ability-specific motion & shader physics family (not just color swaps). */
  physics?: DossierPhysicsFamily;
  /** Optional secondary physics family blended for dual-power / hybrid characters. */
  secondaryPhysics?: DossierPhysicsFamily;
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
    secondaryWorld: theme.secondaryWorld,
    physics: theme.physics,
    secondaryPhysics: theme.secondaryPhysics,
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
    worldStyle: "wind",
    secondaryWorld: "astral",
    alignment: "hero",
  },
  elizah: {
    primary: "#9c2238",
    secondary: "#f2e8eb",
    glow: "#e0586d",
    ink: "#14060a",
    waveSpeed: 0.66,
    waveAmp: 0.84,
    motifStyle: "petals",
    worldStyle: "blood",
    secondaryWorld: "wind",
    alignment: "hero",
  },
  nilanjona: {
    primary: "#1e7fb8",
    secondary: "#dcf7ff",
    glow: "#6ed2ff",
    ink: "#05101a",
    waveSpeed: 0.56,
    waveAmp: 0.76,
    motifStyle: "petals",
    worldStyle: "water",
    secondaryWorld: "ice",
    alignment: "hero",
  },
  "weston hale": {
    primary: "#cbd9f0",
    secondary: "#ffffff",
    glow: "#8ec5ff",
    ink: "#080d17",
    waveSpeed: 1.05,
    waveAmp: 0.86,
    motifStyle: "shards",
    worldStyle: "lightning",
    secondaryWorld: "wind",
    alignment: "hero",
  },
  "yoshiko arashi": {
    primary: "#6e4bb3",
    secondary: "#f5d79b",
    glow: "#b291f0",
    ink: "#0c0717",
    waveSpeed: 0.64,
    waveAmp: 0.8,
    motifStyle: "sigils",
    worldStyle: "astral",
    secondaryWorld: "shadow",
    alignment: "hero",
  },
  amaya: {
    primary: "#4a9c4e",
    secondary: "#e2f5b3",
    glow: "#8cd977",
    ink: "#091408",
    waveSpeed: 0.62,
    waveAmp: 0.8,
    motifStyle: "vines",
    worldStyle: "nature",
    secondaryWorld: "wind",
    alignment: "hero",
  },
  arzuna: {
    primary: "#2a69b5",
    secondary: "#f2a7be",
    glow: "#68aef0",
    ink: "#080e1a",
    waveSpeed: 0.66,
    waveAmp: 0.86,
    motifStyle: "petals",
    worldStyle: "blood",
    secondaryWorld: "water",
    alignment: "hero",
  },
  pristine: {
    primary: "#6b7be0",
    secondary: "#e8f2ff",
    glow: "#9eb2ff",
    ink: "#080b18",
    waveSpeed: 0.78,
    waveAmp: 0.82,
    motifStyle: "shards",
    worldStyle: "astral",
    secondaryWorld: "steel",
    alignment: "villain",
  },
  "alt david": {
    primary: "#50648f",
    secondary: "#d9c2ff",
    glow: "#8c9eff",
    ink: "#090b14",
    waveSpeed: 0.7,
    waveAmp: 0.84,
    motifStyle: "sigils",
    worldStyle: "astral",
    secondaryWorld: "shadow",
    alignment: "villain",
  },
  "soa aldercrest": {
    primary: "#c9973e",
    secondary: "#fff1bd",
    glow: "#f2c66d",
    ink: "#140e05",
    waveSpeed: 0.56,
    waveAmp: 0.76,
    motifStyle: "sigils",
    worldStyle: "astral",
    secondaryWorld: "flame",
    alignment: "hero",
  },
  "mara duskmoor": {
    primary: "#2f85d4",
    secondary: "#cdefff",
    glow: "#6ec4ff",
    ink: "#06101c",
    waveSpeed: 0.64,
    waveAmp: 0.78,
    motifStyle: "embers",
    worldStyle: "flame",
    secondaryWorld: "astral",
    alignment: "hero",
  },
  "seren kara": {
    primary: "#5d4382",
    secondary: "#d9c9f5",
    glow: "#9c7dd1",
    ink: "#0d0814",
    waveSpeed: 0.52,
    waveAmp: 0.72,
    motifStyle: "sigils",
    worldStyle: "shadow",
    secondaryWorld: "astral",
    alignment: "hero",
  },
  "ayaan siddique": {
    primary: "#2e8b9c",
    secondary: "#bcf5ff",
    glow: "#63d2e6",
    ink: "#061217",
    waveSpeed: 0.7,
    waveAmp: 0.72,
    motifStyle: "shards",
    worldStyle: "steel",
    secondaryWorld: "lightning",
    alignment: "hero",
  },
  "samuel sterling": {
    primary: "#4a586b",
    secondary: "#d4dce8",
    glow: "#8298b8",
    ink: "#080b10",
    waveSpeed: 0.58,
    waveAmp: 0.68,
    motifStyle: "shards",
    worldStyle: "steel",
    secondaryWorld: "shadow",
    alignment: "hero",
  },
  "lucan vale": {
    primary: "#3f53bd",
    secondary: "#ffd4e0",
    glow: "#788dff",
    ink: "#070917",
    waveSpeed: 0.98,
    waveAmp: 0.9,
    motifStyle: "shards",
    worldStyle: "lightning",
    secondaryWorld: "shadow",
    alignment: "villain",
  },
  "mateo cruz": {
    primary: "#9c3248",
    secondary: "#ffbe99",
    glow: "#e66778",
    ink: "#14080a",
    waveSpeed: 0.68,
    waveAmp: 0.82,
    motifStyle: "petals",
    worldStyle: "blood",
    secondaryWorld: "flame",
    alignment: "hero",
  },
  arthur: {
    primary: "#b8442a",
    secondary: "#ffd89e",
    glow: "#f0754a",
    ink: "#170905",
    waveSpeed: 0.72,
    waveAmp: 0.88,
    motifStyle: "embers",
    worldStyle: "flame",
    secondaryWorld: "steel",
    alignment: "villain",
  },
  gabriel: {
    primary: "#9e482b",
    secondary: "#e8d2ab",
    glow: "#d97a50",
    ink: "#140905",
    waveSpeed: 0.64,
    waveAmp: 0.82,
    motifStyle: "feathers",
    worldStyle: "flame",
    secondaryWorld: "wind",
    alignment: "villain",
  },
  diablo: {
    primary: "#9e1c27",
    secondary: "#ff9e75",
    glow: "#e04040",
    ink: "#170506",
    waveSpeed: 0.78,
    waveAmp: 0.94,
    motifStyle: "embers",
    worldStyle: "flame",
    secondaryWorld: "shadow",
    alignment: "villain",
  },
  iqaris: {
    primary: "#5b2a6e",
    secondary: "#d9a8f5",
    glow: "#9e57bd",
    ink: "#0f0614",
    waveSpeed: 0.6,
    waveAmp: 0.82,
    motifStyle: "sigils",
    worldStyle: "shadow",
    secondaryWorld: "astral",
    alignment: "hero",
  },
  "shina nasrin": {
    primary: "#367ca3",
    secondary: "#f0f7ff",
    glow: "#82c5eb",
    ink: "#071117",
    waveSpeed: 0.48,
    waveAmp: 0.66,
    motifStyle: "petals",
    worldStyle: "water",
    secondaryWorld: "astral",
    alignment: "hero",
  },
  balam: {
    primary: "#c9a042",
    secondary: "#fff4cc",
    glow: "#f2ca68",
    ink: "#140f06",
    waveSpeed: 0.56,
    waveAmp: 0.74,
    motifStyle: "sigils",
    worldStyle: "astral",
    secondaryWorld: "flame",
    alignment: "hero",
  },
  azwain: {
    primary: "#3a8c57",
    secondary: "#f2db9e",
    glow: "#78cf90",
    ink: "#08120c",
    waveSpeed: 0.66,
    waveAmp: 0.78,
    motifStyle: "vines",
    worldStyle: "nature",
    secondaryWorld: "steel",
    alignment: "hero",
  },
  azwar: {
    primary: "#2f8a70",
    secondary: "#c8f2dc",
    glow: "#6ed6b4",
    ink: "#07120e",
    waveSpeed: 0.68,
    waveAmp: 0.8,
    motifStyle: "feathers",
    worldStyle: "nature",
    secondaryWorld: "wind",
    alignment: "hero",
  },
  "kensho arashi": {
    primary: "#5b7087",
    secondary: "#e3eef7",
    glow: "#92b0cf",
    ink: "#090d12",
    waveSpeed: 0.64,
    waveAmp: 0.74,
    motifStyle: "feathers",
    worldStyle: "steel",
    secondaryWorld: "wind",
    alignment: "hero",
  },
  kazumi: {
    primary: "#693e7a",
    secondary: "#dec7ed",
    glow: "#a870c2",
    ink: "#0d0812",
    waveSpeed: 0.68,
    waveAmp: 0.78,
    motifStyle: "shards",
    worldStyle: "shadow",
    secondaryWorld: "steel",
    alignment: "hero",
  },
  "mashiho kurohana": {
    primary: "#5c2e54",
    secondary: "#e6b8cf",
    glow: "#a35b91",
    ink: "#10060f",
    waveSpeed: 0.66,
    waveAmp: 0.8,
    motifStyle: "shards",
    worldStyle: "shadow",
    secondaryWorld: "steel",
    alignment: "hero",
  },
  "derek miles": {
    primary: "#7a5340",
    secondary: "#f0cbb0",
    glow: "#c78663",
    ink: "#120b07",
    waveSpeed: 0.7,
    waveAmp: 0.76,
    motifStyle: "shards",
    worldStyle: "steel",
    secondaryWorld: "flame",
    alignment: "hero",
  },
  maliha: {
    primary: "#3f9476",
    secondary: "#f5d4db",
    glow: "#7ad9b4",
    ink: "#07120e",
    waveSpeed: 0.56,
    waveAmp: 0.7,
    motifStyle: "petals",
    worldStyle: "nature",
    secondaryWorld: "blood",
    alignment: "hero",
  },
  david: {
    primary: "#476ea8",
    secondary: "#cfe5ff",
    glow: "#82b4f2",
    ink: "#070e1a",
    waveSpeed: 0.76,
    waveAmp: 0.82,
    motifStyle: "shards",
    worldStyle: "steel",
    secondaryWorld: "astral",
    alignment: "hero",
  },
  "alt ethan": {
    primary: "#2f5750",
    secondary: "#a7c4be",
    glow: "#588c82",
    ink: "#060e0d",
    waveSpeed: 0.62,
    waveAmp: 0.8,
    motifStyle: "feathers",
    worldStyle: "wind",
    secondaryWorld: "shadow",
    alignment: "villain",
  },
  "alt zayn": {
    primary: "#433d8f",
    secondary: "#c8bfff",
    glow: "#7d73e6",
    ink: "#090717",
    waveSpeed: 0.82,
    waveAmp: 0.9,
    motifStyle: "shards",
    worldStyle: "lightning",
    secondaryWorld: "shadow",
    alignment: "villain",
  },
  "alt xinea": {
    primary: "#7a3b7d",
    secondary: "#f2d6f5",
    glow: "#c474c9",
    ink: "#120714",
    waveSpeed: 0.6,
    waveAmp: 0.84,
    motifStyle: "sigils",
    worldStyle: "astral",
    secondaryWorld: "blood",
    alignment: "villain",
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
    const phys = inferPhysicsFamily(input.name, sig.worldStyle);
    return clampDossierTheme({
      ...sig,
      physics: sig.physics ?? phys.physics,
      secondaryPhysics: sig.secondaryPhysics ?? phys.secondaryPhysics,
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
  const inferredWorld: DossierWorldStyle | undefined = (() => {
    const el = (input.element || "").toLowerCase();
    if (/blood|crimson|hemat/.test(el)) return "blood";
    if (/lightning|thunder|storm|volt|electro/.test(el)) return "lightning";
    if (/wind|gale|tempest|air/.test(el)) return "wind";
    if (/water|aqua|tide|ocean|hydro/.test(el)) return "water";
    if (/ice|frost|snow|glacier/.test(el)) return "ice";
    if (/fire|flame|ember|pyro|inferno|magma/.test(el)) return "flame";
    if (/nature|plant|flora|leaf|vine|forest/.test(el)) return "nature";
    if (/shadow|dark|abyss|curse|void|umbral/.test(el)) return "shadow";
    if (/steel|blade|sword|katana|martial|iron|metal/.test(el)) return "steel";
    if (/astral|aether|cosmic|star|arcane|rune|justice/.test(el)) return "astral";
    return undefined;
  })();
  const phys = inferPhysicsFamily(input.name, inferredWorld);

  return clampDossierTheme({
    primary,
    secondary,
    glow,
    ink,
    waveSpeed,
    waveAmp,
    motifStyle,
    worldStyle: inferredWorld,
    physics: phys.physics,
    secondaryPhysics: phys.secondaryPhysics,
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
