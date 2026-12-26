export type CastingCollection = "gothic-occult" | "elemental-arcane";

export type CastingState = "idle" | "channeling" | "cast";

export type CastingParticleType =
  | "embers"
  | "runes"
  | "eldritch"
  | "stardust"
  | "clockwork"
  | "sparks"
  | "arc"
  | "petals"
  | "circuit"
  | "mist"
  | "shards"
  | "polarity";

export type CastingEmblemId =
  // Collection 1 — Gothic & Occult (Sheet 1, 8 emblems)
  | "crimson_eye_ritual"
  | "monochrome_eldritch_star"
  | "magenta_hexagram_seal"
  | "violet_pentagram_matrix"
  | "white_alchemical_clockwork"
  | "scarlet_dragon_crest"
  | "crimson_dual_ring_hexagram"
  | "blood_pentagram_seal"
  // Collection 2 — Elemental & Arcane (Sheet 2, 9 emblems)
  | "cyan_sun_crescent"
  | "green_chaos_arrows"
  | "gold_celtic_knot"
  | "solar_orange_triangle"
  | "amethyst_circuit_mandala"
  | "emerald_crescent_hexagram"
  | "rose_web_matrix"
  | "aqua_honeycomb_seal"
  | "indigo_yinyang_lattice";

export interface CastingEmblemTheme {
  accent: string;
  secondary: string;
  core: string;
  dim: string;
  auraGradient: string;
  particleType: CastingParticleType;
}

export interface CastingEmblemConfig {
  id: CastingEmblemId;
  name: string;
  subtitle: string;
  collection: CastingCollection;
  sheetSlot: string;
  codexMot: string;
  replacedAbilities: string[];
  description: string;
  theme: CastingEmblemTheme;
  rotationSpeeds: {
    outerSec: number;
    middleSec: number;
    innerSec: number;
  };
  particleCount: number;
}

export const CASTING_EMBLEM_IDS: readonly CastingEmblemId[] = [
  "crimson_eye_ritual",
  "monochrome_eldritch_star",
  "magenta_hexagram_seal",
  "violet_pentagram_matrix",
  "white_alchemical_clockwork",
  "scarlet_dragon_crest",
  "crimson_dual_ring_hexagram",
  "blood_pentagram_seal",
  "cyan_sun_crescent",
  "green_chaos_arrows",
  "gold_celtic_knot",
  "solar_orange_triangle",
  "amethyst_circuit_mandala",
  "emerald_crescent_hexagram",
  "rose_web_matrix",
  "aqua_honeycomb_seal",
  "indigo_yinyang_lattice",
] as const;

export const CASTING_EMBLEMS: readonly CastingEmblemConfig[] = [
  // ---- Collection 1: Gothic & Occult Casting Seals (Sheet 1) ----
  {
    id: "crimson_eye_ritual",
    name: "Crimson Eye Ritual",
    subtitle: "Foresight Occult Band",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #1",
    codexMot: "csteye",
    replacedAbilities: ["Omen Sight"],
    description:
      "Red runic outer band crowned by an all-seeing eye crest, framing three inner triad circles, sigil glyphs, and an altar mark.",
    theme: {
      accent: "#e11d48",
      secondary: "#fb7185",
      core: "#ffe4e6",
      dim: "#6b0f1f",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(225,29,72,0.34) 0%, rgba(5,7,13,0.92) 52%, #05070d 78%)",
      particleType: "runes",
    },
    rotationSpeeds: { outerSec: 34, middleSec: -26, innerSec: 0 },
    particleCount: 28,
  },
  {
    id: "monochrome_eldritch_star",
    name: "Monochrome Eldritch Star",
    subtitle: "Nightmare Sovereign Seal",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #2",
    codexMot: "csteldritch",
    replacedAbilities: ["Paleborne Nightmare Dominion"],
    description:
      "Spiked eight-point white crown encircling eight orbiting rune medallions around an eight-point star and dark tentacle-eye core.",
    theme: {
      accent: "#f1f5f9",
      secondary: "#cbd5e1",
      core: "#ffffff",
      dim: "#334155",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(226,232,240,0.22) 0%, rgba(5,7,13,0.95) 50%, #05070d 78%)",
      particleType: "eldritch",
    },
    rotationSpeeds: { outerSec: 38, middleSec: -22, innerSec: 18 },
    particleCount: 30,
  },
  {
    id: "magenta_hexagram_seal",
    name: "Magenta Hexagram Seal",
    subtitle: "Runic Geometry Circle",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #3",
    codexMot: "cstmagenta",
    replacedAbilities: ["Rune Magic"],
    description:
      "Sharp magenta dodecagonal runic band framing a crisp six-point hexagram with inner glyph medallions and vertex star nodes.",
    theme: {
      accent: "#d946ef",
      secondary: "#f0abfc",
      core: "#fdf4ff",
      dim: "#701a75",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(217,70,239,0.3) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "runes",
    },
    rotationSpeeds: { outerSec: 32, middleSec: -20, innerSec: 14 },
    particleCount: 28,
  },
  {
    id: "violet_pentagram_matrix",
    name: "Violet Pentagram Matrix",
    subtitle: "Dark Invocation Web",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #4",
    codexMot: "cstviolet",
    replacedAbilities: ["Dark Magic"],
    description:
      "Interlocking violet pentagram web anchored by five perimeter rune circles around a layered inner star.",
    theme: {
      accent: "#a855f7",
      secondary: "#d8b4fe",
      core: "#f3e8ff",
      dim: "#4c1d95",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(168,85,247,0.34) 0%, rgba(5,7,13,0.93) 52%, #05070d 78%)",
      particleType: "stardust",
    },
    rotationSpeeds: { outerSec: 30, middleSec: -24, innerSec: 16 },
    particleCount: 32,
  },
  {
    id: "white_alchemical_clockwork",
    name: "White Alchemical Clockwork",
    subtitle: "Ancient Astral Dial",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #5",
    codexMot: "cstclock",
    replacedAbilities: ["Ancient Art"],
    description:
      "Fine monochrome concentric script rings intersected by planetary orbits and crisp alchemical nodes.",
    theme: {
      accent: "#e2e8f0",
      secondary: "#94a3b8",
      core: "#ffffff",
      dim: "#475569",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(203,213,225,0.22) 0%, rgba(5,7,13,0.95) 52%, #05070d 78%)",
      particleType: "clockwork",
    },
    rotationSpeeds: { outerSec: 42, middleSec: -28, innerSec: 18 },
    particleCount: 24,
  },
  {
    id: "scarlet_dragon_crest",
    name: "Scarlet Dragon Crest",
    subtitle: "Jagged Flame Blade Seal",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #6",
    codexMot: "cstdragon",
    replacedAbilities: ["Draconic Flame"],
    description:
      "Jagged scarlet outer blades locking a notched script ring around a swirling draconic flame crest.",
    theme: {
      accent: "#ef4444",
      secondary: "#fca5a5",
      core: "#fef2f2",
      dim: "#7f1d1d",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(239,68,68,0.34) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "embers",
    },
    rotationSpeeds: { outerSec: 28, middleSec: -22, innerSec: 12 },
    particleCount: 34,
  },
  {
    id: "crimson_dual_ring_hexagram",
    name: "Crimson Dual-Ring Hexagram",
    subtitle: "Demonic Triad Seal",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #7",
    codexMot: "cstdualhex",
    replacedAbilities: ["Demonic Hemokinesis"],
    description:
      "Glowing crimson double hexagram with corner triad rings and angled script bands framing a concentric core.",
    theme: {
      accent: "#f43f5e",
      secondary: "#fecdd3",
      core: "#fff1f2",
      dim: "#881337",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(244,63,94,0.34) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "sparks",
    },
    rotationSpeeds: { outerSec: 36, middleSec: -24, innerSec: 16 },
    particleCount: 30,
  },
  {
    id: "blood_pentagram_seal",
    name: "Blood Pentagram Seal",
    subtitle: "Covenant Blood Gate",
    collection: "gothic-occult",
    sheetSlot: "Sheet 1 · #8",
    codexMot: "cstblood",
    replacedAbilities: ["Blood Art", "Bloodbinding"],
    description:
      "Deep crimson flame-script outer rim surrounding a sharp inverted pentagram, cardinal sigil runes, and a lower pillar bar.",
    theme: {
      accent: "#dc2626",
      secondary: "#f87171",
      core: "#fee2e2",
      dim: "#450a0a",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(220,38,38,0.36) 0%, rgba(5,7,13,0.94) 50%, #05070d 78%)",
      particleType: "embers",
    },
    rotationSpeeds: { outerSec: 40, middleSec: -30, innerSec: 0 },
    particleCount: 32,
  },

  // ---- Collection 2: Elemental & Arcane Casting Seals (Sheet 2) ----
  {
    id: "cyan_sun_crescent",
    name: "Cyan Sun & Crescent",
    subtitle: "Celestial Dream Dial",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #1",
    codexMot: "cstcelestial",
    replacedAbilities: ["Oneirokinesis"],
    description:
      "Fine cyan celestial dial uniting a radiant spiked sun flare, a crescent moon, and a bold five-point central star.",
    theme: {
      accent: "#67e8f9",
      secondary: "#cffafe",
      core: "#ffffff",
      dim: "#155e75",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(103,232,249,0.28) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "stardust",
    },
    rotationSpeeds: { outerSec: 44, middleSec: -28, innerSec: 18 },
    particleCount: 28,
  },
  {
    id: "green_chaos_arrows",
    name: "Green Chaos Arrows",
    subtitle: "Tri-Spiral Entropy Sigil",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #2",
    codexMot: "cstchaos",
    replacedAbilities: ["Chaos Magic"],
    description:
      "Three-way spiraling chaos arrow sigil anchored inside looping circular arcs with pulsing outer ticks.",
    theme: {
      accent: "#4ade80",
      secondary: "#bbf7d0",
      core: "#f0fdf4",
      dim: "#14532d",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(74,222,128,0.3) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "sparks",
    },
    rotationSpeeds: { outerSec: 26, middleSec: -18, innerSec: 14 },
    particleCount: 30,
  },
  {
    id: "gold_celtic_knot",
    name: "Gold Celtic Knot",
    subtitle: "Sovereign Arc Mandate",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #3",
    codexMot: "cstceltic",
    replacedAbilities: ["Authority"],
    description:
      "Interwoven luminous gold arc blades swirling across a fine outer halo in symmetrical tri-point tension.",
    theme: {
      accent: "#fbbf24",
      secondary: "#fef08a",
      core: "#fffbeb",
      dim: "#78350f",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(251,191,36,0.3) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "arc",
    },
    rotationSpeeds: { outerSec: 36, middleSec: -24, innerSec: 16 },
    particleCount: 28,
  },
  {
    id: "solar_orange_triangle",
    name: "Solar Orange Triangle",
    subtitle: "Pyric Focus Triad",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #4",
    codexMot: "cstsolar",
    replacedAbilities: ["Red Flame Magic"],
    description:
      "Fiery orange runic outer ring bracing an equilateral triangle with three vertex glyph medallions and a core aperture.",
    theme: {
      accent: "#fb923c",
      secondary: "#fed7aa",
      core: "#fff7ed",
      dim: "#9a3412",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(251,146,60,0.34) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "embers",
    },
    rotationSpeeds: { outerSec: 32, middleSec: -26, innerSec: 14 },
    particleCount: 32,
  },
  {
    id: "amethyst_circuit_mandala",
    name: "Amethyst Circuit Mandala",
    subtitle: "Hex-Node Arcane Lattice",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #5",
    codexMot: "cstcircuit",
    replacedAbilities: ["Arcane Magic"],
    description:
      "Symmetrical violet hex-node web linking six perimeter conduits via radial spokes and nested circuit rings.",
    theme: {
      accent: "#c084fc",
      secondary: "#f0abfc",
      core: "#faf5ff",
      dim: "#581c87",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(192,132,252,0.32) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "circuit",
    },
    rotationSpeeds: { outerSec: 36, middleSec: -20, innerSec: 14 },
    particleCount: 30,
  },
  {
    id: "emerald_crescent_hexagram",
    name: "Emerald Crescent Hexagram",
    subtitle: "Verdant Renewal Seal",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #6",
    codexMot: "cstemerald",
    replacedAbilities: ["Healing"],
    description:
      "Glowing emerald runic band enclosing an interlocking hexagram around a luminous crescent moon core.",
    theme: {
      accent: "#34d399",
      secondary: "#a7f3d0",
      core: "#ecfdf5",
      dim: "#065f46",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(52,211,153,0.32) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "mist",
    },
    rotationSpeeds: { outerSec: 38, middleSec: -26, innerSec: 0 },
    particleCount: 28,
  },
  {
    id: "rose_web_matrix",
    name: "Rose Web Matrix",
    subtitle: "Harmonic Mind Chord Mesh",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #7",
    codexMot: "cstrose",
    replacedAbilities: ["Psychological Manipulation", "Psychological Dominion"],
    description:
      "Dense geometric chord mesh strung across twelve perimeter anchors inside a fine rose-gold glyph ring.",
    theme: {
      accent: "#fb7185",
      secondary: "#fecdd3",
      core: "#fff1f2",
      dim: "#881337",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(251,113,133,0.28) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "petals",
    },
    rotationSpeeds: { outerSec: 40, middleSec: -24, innerSec: 18 },
    particleCount: 28,
  },
  {
    id: "aqua_honeycomb_seal",
    name: "Aqua Honeycomb Seal",
    subtitle: "Aldercrest Lattice Matrix",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #8",
    codexMot: "csthoneycomb",
    replacedAbilities: ["Aldercrest Arcane Discipline"],
    description:
      "Cyan hexagonal honeycomb lattice core locked inside crisp octagonal and twelve-point star framing rings.",
    theme: {
      accent: "#22d3ee",
      secondary: "#a5f3fc",
      core: "#ecfeff",
      dim: "#155e75",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(34,211,238,0.32) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "shards",
    },
    rotationSpeeds: { outerSec: 34, middleSec: -22, innerSec: 16 },
    particleCount: 30,
  },
  {
    id: "indigo_yinyang_lattice",
    name: "Indigo Yin-Yang Lattice",
    subtitle: "Dual Equilibrium Seal",
    collection: "elemental-arcane",
    sheetSlot: "Sheet 2 · #9",
    codexMot: "cstyinyang",
    replacedAbilities: ["Chaos & Order"],
    description:
      "Bold indigo and luminous white yin-yang core wrapped tightly inside a woven diamond chord ring.",
    theme: {
      accent: "#60a5fa",
      secondary: "#e0f2fe",
      core: "#ffffff",
      dim: "#1e3a8a",
      auraGradient:
        "radial-gradient(circle at 50% 50%, rgba(96,165,250,0.32) 0%, rgba(5,7,13,0.93) 50%, #05070d 78%)",
      particleType: "polarity",
    },
    rotationSpeeds: { outerSec: 38, middleSec: -24, innerSec: 16 },
    particleCount: 28,
  },
] as const;

const CASTING_BY_ID = new Map<string, CastingEmblemConfig>(CASTING_EMBLEMS.map((c) => [c.id, c]));

export function getCastingEmblem(id: string | null | undefined): CastingEmblemConfig | undefined {
  if (!id) return undefined;
  return CASTING_BY_ID.get(id);
}

export function isCastingEmblemId(id: string | null | undefined): id is CastingEmblemId {
  return Boolean(id && CASTING_BY_ID.has(id));
}

export function serializeCastingConfig(cfg: CastingEmblemConfig): string {
  return JSON.stringify(
    {
      id: cfg.id,
      name: cfg.name,
      collection: cfg.collection,
      codexMot: cfg.codexMot,
      replacedAbilities: cfg.replacedAbilities,
      theme: cfg.theme,
      rotationSpeeds: cfg.rotationSpeeds,
      particleCount: cfg.particleCount,
    },
    null,
    2,
  );
}
