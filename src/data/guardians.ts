export type GuardianId = "water" | "nature" | "fire" | "wind" | "earth" | "lightning" | "celestial";

export type GuardianState = "dormant" | "resonating" | "unleashed";

export type GuardianParticleStyle =
  "droplets" | "pollen" | "embers" | "wisps" | "shards" | "arcs" | "nebula";

export interface GuardianPalette {
  /** Deep obsidian/elemental backing tone */
  deep: string;
  /** Primary vibrant elemental hue */
  primary: string;
  /** Secondary luminous highlight hue */
  secondary: string;
  /** Near-white specular/core flare hue */
  bright: string;
  /** Volumetric dark ink tone matching reference crests */
  ink: string;
  /** Ambient radial aura glow rgba */
  glow: string;
  /** Intense unleashed flare rgba */
  flare: string;
  /** Horizontal anamorphic light beam color */
  beam: string;
}

export interface GuardianMotion {
  breathSec: number;
  swirlSec: number;
  pulseSec: number;
  particleSpeed: number;
}

export interface GuardianParticles {
  style: GuardianParticleStyle;
  baseCount: number;
  colors: readonly [string, string, string];
  sizeRange: readonly [number, number];
}

export interface GuardianAudioConfig {
  baseFreq: number;
  harmonicFreq: number;
  filterFreq: number;
  waveform: OscillatorType;
  lfoRate: number;
  noiseMix: number;
}

export interface GuardianConfig {
  id: GuardianId;
  numeral: string;
  name: string;
  element: string;
  aspect: string;
  title: string;
  referenceLabel?: string;
  referenceAsset?: string;
  lore: string;
  signatureDomain: string;
  palette: GuardianPalette;
  motion: GuardianMotion;
  particles: GuardianParticles;
  audio: GuardianAudioConfig;
}

export const GUARDIAN_IDS: readonly GuardianId[] = [
  "water",
  "nature",
  "fire",
  "wind",
  "earth",
  "lightning",
  "celestial",
] as const;

export const GUARDIANS: readonly GuardianConfig[] = [
  {
    id: "water",
    numeral: "I",
    name: "Guardian of Water",
    element: "Hydro",
    aspect: "Tidal Whorl & Abyssal Surge",
    title: "Sovereign of the Living Tide",
    referenceLabel: "Hydro Splash Reference",
    referenceAsset: "/assets/aistudio/998a24f7ada33358a56eae4dc60d35fe_4c88d694.jpg",
    lore: "A spiraling ocean whorl flanked by three crescent droplet nodes, suspended inside sweeping asymmetrical splashes of cobalt, cyan, and obsidian ink.",
    signatureDomain: "Abyssal Mirror Basin",
    palette: {
      deep: "#020a18",
      primary: "#1e6bff",
      secondary: "#38bdf8",
      bright: "#e0f7ff",
      ink: "#030712",
      glow: "rgba(30, 144, 255, 0.42)",
      flare: "rgba(125, 211, 252, 0.72)",
      beam: "#38bdf8",
    },
    motion: {
      breathSec: 4.2,
      swirlSec: 28,
      pulseSec: 3.1,
      particleSpeed: 0.56,
    },
    particles: {
      style: "droplets",
      baseCount: 44,
      colors: ["#38bdf8", "#1e6bff", "#bae6fd"],
      sizeRange: [1.4, 4.2],
    },
    audio: {
      baseFreq: 110,
      harmonicFreq: 164.81,
      filterFreq: 480,
      waveform: "sine",
      lfoRate: 0.28,
      noiseMix: 0.32,
    },
  },
  {
    id: "nature",
    numeral: "II",
    name: "Guardian of Nature",
    element: "Flora · Dendro",
    aspect: "Seed-Heart & Living Vine Wings",
    title: "Keeper of the Verdant Crown",
    referenceLabel: "Flora Crest Reference",
    referenceAsset: "/assets/aistudio/41bf9a94e14a7c7b4970dbb116eaae1e_365cf1c2.jpg",
    lore: "A royal leaf-crowned heart sigil cradling twin sprouting buds, embraced by symmetrical flourishing vine wings and ink-shaded jade filigree.",
    signatureDomain: "Sanctuary of Eternal Canopy",
    palette: {
      deep: "#031006",
      primary: "#16a34a",
      secondary: "#4ade80",
      bright: "#dcfce7",
      ink: "#030a05",
      glow: "rgba(34, 197, 94, 0.40)",
      flare: "rgba(134, 239, 172, 0.72)",
      beam: "#4ade80",
    },
    motion: {
      breathSec: 4.8,
      swirlSec: 42,
      pulseSec: 3.8,
      particleSpeed: 0.38,
    },
    particles: {
      style: "pollen",
      baseCount: 46,
      colors: ["#4ade80", "#bbf7d0", "#16a34a"],
      sizeRange: [1.1, 3.1],
    },
    audio: {
      baseFreq: 146.83,
      harmonicFreq: 220,
      filterFreq: 620,
      waveform: "triangle",
      lfoRate: 0.18,
      noiseMix: 0.14,
    },
  },
  {
    id: "fire",
    numeral: "III",
    name: "Guardian of Fire",
    element: "Pyre · Ignis",
    aspect: "Flame-Lotus & Phoenix Wings",
    title: "Herald of the Solar Ember",
    lore: "A blazing flame-lotus heart rising from molten ink, framed by symmetrical phoenix-wing tendrils, licking solar flares, and drifting crimson embers.",
    signatureDomain: "Crucible of the Ash Crown",
    palette: {
      deep: "#140402",
      primary: "#ea580c",
      secondary: "#fb923c",
      bright: "#fef08a",
      ink: "#120302",
      glow: "rgba(239, 68, 68, 0.45)",
      flare: "rgba(253, 224, 71, 0.76)",
      beam: "#fb923c",
    },
    motion: {
      breathSec: 2.8,
      swirlSec: 22,
      pulseSec: 1.9,
      particleSpeed: 0.85,
    },
    particles: {
      style: "embers",
      baseCount: 54,
      colors: ["#f97316", "#ef4444", "#fde047"],
      sizeRange: [1.1, 3.4],
    },
    audio: {
      baseFreq: 98,
      harmonicFreq: 146.83,
      filterFreq: 540,
      waveform: "sawtooth",
      lfoRate: 0.65,
      noiseMix: 0.42,
    },
  },
  {
    id: "wind",
    numeral: "IV",
    name: "Guardian of Wind",
    element: "Anemo · Air",
    aspect: "Tempest Spiral & Cyclone Wings",
    title: "Sovereign of the High Gale",
    lore: "A rapid tempest vortex laced with feathered wind-vanes, flanked by sweeping aerodynamic cyclone wings, crescent gales, and turquoise ribbon whorls.",
    signatureDomain: "Eye of the Skyward Tempest",
    palette: {
      deep: "#020e12",
      primary: "#2dd4bf",
      secondary: "#99f6e4",
      bright: "#f0fdfa",
      ink: "#041216",
      glow: "rgba(45, 212, 191, 0.40)",
      flare: "rgba(204, 251, 241, 0.74)",
      beam: "#5eead4",
    },
    motion: {
      breathSec: 3.1,
      swirlSec: 14,
      pulseSec: 2.4,
      particleSpeed: 0.96,
    },
    particles: {
      style: "wisps",
      baseCount: 46,
      colors: ["#5eead4", "#e0f2fe", "#2dd4bf"],
      sizeRange: [1.0, 2.8],
    },
    audio: {
      baseFreq: 196,
      harmonicFreq: 293.66,
      filterFreq: 1120,
      waveform: "sine",
      lfoRate: 0.48,
      noiseMix: 0.56,
    },
  },
  {
    id: "earth",
    numeral: "V",
    name: "Guardian of Earth",
    element: "Geo · Stone",
    aspect: "Sacred Geode & Monolith Wings",
    title: "Warden of the Amber Pillar",
    lore: "An angular sacred geode core etched with glowing amber fissures, braced by heavy symmetrical crystalline wings and hovering runic monolith shards.",
    signatureDomain: "Bastion of Tectonic Law",
    palette: {
      deep: "#120a03",
      primary: "#d97706",
      secondary: "#fbbf24",
      bright: "#fef3c7",
      ink: "#0c0703",
      glow: "rgba(217, 119, 6, 0.42)",
      flare: "rgba(251, 191, 36, 0.72)",
      beam: "#fbbf24",
    },
    motion: {
      breathSec: 5.2,
      swirlSec: 52,
      pulseSec: 4.1,
      particleSpeed: 0.34,
    },
    particles: {
      style: "shards",
      baseCount: 40,
      colors: ["#f59e0b", "#d97706", "#fde68a"],
      sizeRange: [1.8, 4.4],
    },
    audio: {
      baseFreq: 65.41,
      harmonicFreq: 98,
      filterFreq: 240,
      waveform: "triangle",
      lfoRate: 0.14,
      noiseMix: 0.22,
    },
  },
  {
    id: "lightning",
    numeral: "VI",
    name: "Guardian of Lightning",
    element: "Electro · Thunder",
    aspect: "Storm-Eye & Thunderbolt Wings",
    title: "Archon of the Fractured Sky",
    lore: "A razor-edged storm-eye sigil framed by crackling asymmetric thunderbolt wings, ionic arc tendrils, and plasma discharge spikes.",
    signatureDomain: "Vault of Eternal Surge",
    palette: {
      deep: "#0a0418",
      primary: "#a855f7",
      secondary: "#38bdf8",
      bright: "#f5f3ff",
      ink: "#090312",
      glow: "rgba(168, 85, 247, 0.46)",
      flare: "rgba(56, 189, 248, 0.78)",
      beam: "#c084fc",
    },
    motion: {
      breathSec: 2.2,
      swirlSec: 18,
      pulseSec: 1.2,
      particleSpeed: 1.15,
    },
    particles: {
      style: "arcs",
      baseCount: 42,
      colors: ["#c084fc", "#38bdf8", "#f5f3ff"],
      sizeRange: [1.0, 2.8],
    },
    audio: {
      baseFreq: 130.81,
      harmonicFreq: 196,
      filterFreq: 1450,
      waveform: "sawtooth",
      lfoRate: 3.4,
      noiseMix: 0.36,
    },
  },
  {
    id: "celestial",
    numeral: "VII",
    name: "Guardian of Celestial Void",
    element: "Aether · Cosmos",
    aspect: "Eclipse Eye & Astral Wings",
    title: "Sovereign of the Silent Abyss",
    lore: "An eclipse singularity eye crowned by tilted astral rings, constellation nodes, deep indigo cosmic wings, and drifting nebula magenta ribbons.",
    signatureDomain: "Event Horizon Sanctum",
    palette: {
      deep: "#070314",
      primary: "#6366f1",
      secondary: "#e879f9",
      bright: "#fdf4ff",
      ink: "#05020e",
      glow: "rgba(139, 92, 246, 0.46)",
      flare: "rgba(232, 121, 249, 0.76)",
      beam: "#a78bfa",
    },
    motion: {
      breathSec: 5.0,
      swirlSec: 36,
      pulseSec: 3.6,
      particleSpeed: 0.44,
    },
    particles: {
      style: "nebula",
      baseCount: 56,
      colors: ["#a78bfa", "#e879f9", "#f8fafc"],
      sizeRange: [0.9, 3.0],
    },
    audio: {
      baseFreq: 82.41,
      harmonicFreq: 123.47,
      filterFreq: 420,
      waveform: "sine",
      lfoRate: 0.22,
      noiseMix: 0.2,
    },
  },
] as const;

const GUARDIAN_BY_ID = new Map<string, GuardianConfig>(GUARDIANS.map((g) => [g.id, g]));

export function getGuardianConfig(id: string | null | undefined): GuardianConfig | undefined {
  if (!id) return undefined;
  return GUARDIAN_BY_ID.get(id);
}

export function isGuardianId(id: string | null | undefined): id is GuardianId {
  return Boolean(id && GUARDIAN_BY_ID.has(id));
}

export function serializeGuardianConfig(guardian: GuardianConfig): string {
  return JSON.stringify(
    {
      id: guardian.id,
      name: guardian.name,
      element: guardian.element,
      aspect: guardian.aspect,
      title: guardian.title,
      signatureDomain: guardian.signatureDomain,
      palette: guardian.palette,
      motion: guardian.motion,
      particles: guardian.particles,
      audio: guardian.audio,
    },
    null,
    2,
  );
}
