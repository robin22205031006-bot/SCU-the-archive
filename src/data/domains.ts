export type DomainId =
  | "cyan_sigil"
  | "violet_lotus"
  | "dual_polarity_core"
  | "crimson_flame"
  | "arcane_aqua_seal"
  | "black_box_domain"
  | "aldercrest_eclipse_domain"
  | "binding_shrine_domain";

export type DomainState = "idle" | "charging" | "expansion";

export type DomainParticleStyle =
  "runes" | "stardust" | "polarity" | "embers" | "ripples" | "shards" | "eclipse" | "vows";

export interface DomainPalette {
  primary: string;
  secondary: string;
  glow: string;
  core: string;
  dim: string;
}

export interface DomainRotationSpeeds {
  /** Seconds per revolution (negative = counter-clockwise). */
  outerSec: number;
  middleSec: number;
  innerSec: number;
  coreSec: number;
}

export interface DomainParticleConfig {
  style: DomainParticleStyle;
  baseCount: number;
  color: string;
  secondaryColor: string;
  speed: number;
  sizeRange: [number, number];
}

export interface DomainConfig {
  id: DomainId;
  /** Matching emblem id used in EMBLEM_CATALOG and AbilityCustomEmblemKind. */
  emblemId: DomainId;
  /** Codex MOT glyph key registered by codex/bridge-cards.js. */
  codexMot: string;
  name: string;
  subtitle: string;
  caster: string;
  storyMatchType: "reference" | "scu-custom";
  referenceSlot?: "top-left" | "top-right" | "center" | "bottom-left" | "bottom-right";
  relicSpriteId?: string;
  loreNote: string;
  abilityTags: string[];
  matchPattern: RegExp;
  palette: DomainPalette;
  rotationSpeeds: DomainRotationSpeeds;
  particleConfig: DomainParticleConfig;
  defaultState: DomainState;
}

export const DOMAIN_EMBLEM_IDS: readonly DomainId[] = [
  "cyan_sigil",
  "violet_lotus",
  "dual_polarity_core",
  "crimson_flame",
  "arcane_aqua_seal",
  "black_box_domain",
  "aldercrest_eclipse_domain",
  "binding_shrine_domain",
] as const;

export const DOMAINS: readonly DomainConfig[] = [
  {
    id: "cyan_sigil",
    emblemId: "cyan_sigil",
    codexMot: "domcyan",
    name: "Cyan Sigil",
    subtitle: "Pact Lattice Seal",
    caster: "Damian Brown",
    storyMatchType: "reference",
    referenceSlot: "top-left",
    relicSpriteId: "seal_teal_hex",
    loreNote:
      "Concentric runic ring with four cardinal glyph medallions, an overlapping octagram lattice, and a nested hexagram core. Paired with Damian's Aldercrest card-pact spellcraft.",
    abilityTags: ["Spellcraft", "Pact Seal", "Card Domain"],
    matchPattern: /cyan[\s_-]*sigil|pact[\s_-]*seal|card[\s_-]*domain|runic[\s_-]*hex/i,
    palette: {
      primary: "#4ce6e6",
      secondary: "#a6ffff",
      glow: "rgba(76, 230, 230, 0.36)",
      core: "#d8ffff",
      dim: "#187a8c",
    },
    rotationSpeeds: {
      outerSec: 46,
      middleSec: -32,
      innerSec: 22,
      coreSec: -18,
    },
    particleConfig: {
      style: "runes",
      baseCount: 34,
      color: "#6ff6f6",
      secondaryColor: "#2bb5c0",
      speed: 0.42,
      sizeRange: [1.1, 2.6],
    },
    defaultState: "idle",
  },
  {
    id: "violet_lotus",
    emblemId: "violet_lotus",
    codexMot: "domlotus",
    name: "Violet Lotus",
    subtitle: "Dream & Mind Mandala",
    caster: "Asetra",
    storyMatchType: "reference",
    referenceSlot: "top-right",
    relicSpriteId: "seal_violet_lotus",
    loreNote:
      "Eight-petal sacred lotus mandala enclosed inside a fine orbital ring. Assigned to Asetra's dream, illusion, and reality-bending perception domain.",
    abilityTags: ["Domain Expansion", "Dream", "Mind", "Illusion"],
    matchPattern:
      /violet[\s_-]*lotus|lotus[\s_-]*domain|asetra|oneiro|dream[\s_-]*domain|mind[\s_-]*domain/i,
    palette: {
      primary: "#c9a8ff",
      secondary: "#f1e4ff",
      glow: "rgba(182, 138, 255, 0.38)",
      core: "#ffffff",
      dim: "#6b45b8",
    },
    rotationSpeeds: {
      outerSec: 58,
      middleSec: -44,
      innerSec: 36,
      coreSec: -28,
    },
    particleConfig: {
      style: "stardust",
      baseCount: 42,
      color: "#e6d4ff",
      secondaryColor: "#9a6ef5",
      speed: 0.35,
      sizeRange: [1.0, 2.4],
    },
    defaultState: "idle",
  },
  {
    id: "dual_polarity_core",
    emblemId: "dual_polarity_core",
    codexMot: "dompolarity",
    name: "Dual-Polarity Core",
    subtitle: "Sovereign Balance Seal",
    caster: "Xinea · Asetra",
    storyMatchType: "reference",
    referenceSlot: "center",
    relicSpriteId: "seal_balance_yinyang",
    loreNote:
      "Eight-point spiked crown and scrollwork ring anchoring four orbiting yin-yang medallions around a twelve-point starburst core. Reflects the Balance lineage shared across Asetra and Xinea.",
    abilityTags: ["Balance", "Chaos & Order", "Polarity"],
    matchPattern:
      /dual[\s_-]*polarity|polarity[\s_-]*core|balance[\s_-]*domain|sovereign[\s_-]*balance|yin[\s_-]*yang[\s_-]*domain/i,
    palette: {
      primary: "#4caeff",
      secondary: "#c8f4ff",
      glow: "rgba(76, 174, 255, 0.42)",
      core: "#eefaff",
      dim: "#1750a8",
    },
    rotationSpeeds: {
      outerSec: 52,
      middleSec: -38,
      innerSec: 26,
      coreSec: 16,
    },
    particleConfig: {
      style: "polarity",
      baseCount: 46,
      color: "#7dd3fc",
      secondaryColor: "#ffffff",
      speed: 0.52,
      sizeRange: [1.1, 2.8],
    },
    defaultState: "idle",
  },
  {
    id: "crimson_flame",
    emblemId: "crimson_flame",
    codexMot: "domflame",
    name: "Crimson Flame",
    subtitle: "Demonic Ritual Seal",
    caster: "Eldrich Aldercrest",
    storyMatchType: "reference",
    referenceSlot: "bottom-left",
    relicSpriteId: "seal_fire_hex",
    loreNote:
      "Double concentric script ring locking a six-point hexagram over a twin-tongue flickering flame glyph. Echoes the cursed demonic fire and ritual mark bound into Eldrich's history.",
    abilityTags: ["Demonic Ritual", "Cursed Flame", "Hexagram"],
    matchPattern:
      /crimson[\s_-]*flame|flame[\s_-]*domain|ritual[\s_-]*domain|demonic[\s_-]*domain|hellfire[\s_-]*seal/i,
    palette: {
      primary: "#ff5544",
      secondary: "#ffb899",
      glow: "rgba(255, 85, 68, 0.4)",
      core: "#ffe8cc",
      dim: "#991515",
    },
    rotationSpeeds: {
      outerSec: 44,
      middleSec: -34,
      innerSec: 0,
      coreSec: 0,
    },
    particleConfig: {
      style: "embers",
      baseCount: 44,
      color: "#ff7a59",
      secondaryColor: "#ffd166",
      speed: 0.68,
      sizeRange: [1.1, 2.9],
    },
    defaultState: "idle",
  },
  {
    id: "arcane_aqua_seal",
    emblemId: "arcane_aqua_seal",
    codexMot: "domaqua",
    name: "Arcane Aqua Seal",
    subtitle: "Cryo-Arcane Calibration Matrix",
    caster: "Eldrich Aldercrest",
    storyMatchType: "reference",
    referenceSlot: "bottom-right",
    relicSpriteId: "seal_blue_arcane",
    loreNote:
      "Double-stroke hexagram matrix surrounding a twelve-point serrated ring and concentric calibration bullseye. Represents Eldrich's disciplined cryokinesis and Aldercrest arcane geometry.",
    abilityTags: ["Arcane", "Cryokinesis", "Calibration Seal"],
    matchPattern:
      /arcane[\s_-]*aqua|aqua[\s_-]*seal|cryo[\s_-]*domain|frost[\s_-]*domain|aldercrest[\s_-]*seal/i,
    palette: {
      primary: "#3fb8ff",
      secondary: "#b8f0ff",
      glow: "rgba(63, 184, 255, 0.4)",
      core: "#e8fbff",
      dim: "#0e5f9c",
    },
    rotationSpeeds: {
      outerSec: 48,
      middleSec: -28,
      innerSec: 20,
      coreSec: -14,
    },
    particleConfig: {
      style: "ripples",
      baseCount: 30,
      color: "#6ad1ff",
      secondaryColor: "#c2f2ff",
      speed: 0.48,
      sizeRange: [1.0, 2.2],
    },
    defaultState: "idle",
  },
  {
    id: "black_box_domain",
    emblemId: "black_box_domain",
    codexMot: "domblackbox",
    name: "Black Box",
    subtitle: "Damian's Containment Vault",
    caster: "Damian Brown",
    storyMatchType: "scu-custom",
    loreNote:
      "Custom SCU seal built for Damian Brown's 'Black Box' domain. An obsidian isometric tesseract suspended inside fractured lock-rings isolates targets under strict tactical rules.",
    abilityTags: ["Black Box", "Damian", "Containment"],
    matchPattern: /black[\s_-]*box|damian.*domain|domain.*damian|containment[\s_-]*vault/i,
    palette: {
      primary: "#5eead4",
      secondary: "#818cf8",
      glow: "rgba(94, 234, 212, 0.34)",
      core: "#e0f2fe",
      dim: "#1e293b",
    },
    rotationSpeeds: {
      outerSec: 42,
      middleSec: -26,
      innerSec: 34,
      coreSec: -18,
    },
    particleConfig: {
      style: "shards",
      baseCount: 32,
      color: "#5eead4",
      secondaryColor: "#a5b4fc",
      speed: 0.45,
      sizeRange: [1.2, 3.0],
    },
    defaultState: "idle",
  },
  {
    id: "aldercrest_eclipse_domain",
    emblemId: "aldercrest_eclipse_domain",
    codexMot: "domeldrich",
    name: "Aldercrest Eclipse",
    subtitle: "Cursed Hybrid Sovereign Seal",
    caster: "Eldrich Aldercrest",
    storyMatchType: "scu-custom",
    loreNote:
      "Custom SCU seal fusing crimson demonic curse geometry with frost-aqua Aldercrest sigils to capture Eldrich's half-demonic lineage forged in 1516.",
    abilityTags: ["Eldrich", "Half-Demonic", "Frost & Curse"],
    matchPattern: /aldercrest[\s_-]*eclipse|eldrich.*domain|domain.*eldrich|cursed[\s_-]*domain/i,
    palette: {
      primary: "#f43f5e",
      secondary: "#38bdf8",
      glow: "rgba(244, 63, 94, 0.34)",
      core: "#f1f5f9",
      dim: "#0f3f63",
    },
    rotationSpeeds: {
      outerSec: 50,
      middleSec: -30,
      innerSec: 22,
      coreSec: -16,
    },
    particleConfig: {
      style: "eclipse",
      baseCount: 40,
      color: "#fb7185",
      secondaryColor: "#7dd3fc",
      speed: 0.56,
      sizeRange: [1.1, 2.7],
    },
    defaultState: "idle",
  },
  {
    id: "binding_shrine_domain",
    emblemId: "binding_shrine_domain",
    codexMot: "domshrine",
    name: "Shrine of Binding Vows",
    subtitle: "Master Domain Expansion Seal",
    caster: "Universal · Canon Domains",
    storyMatchType: "scu-custom",
    loreNote:
      "Master golden vow-seal enclosing a stylized shrine gate inside a twelve-tick covenant ring. Default anchor emblem for general Domain Expansion techniques and binding contracts.",
    abilityTags: ["Domain Expansion", "Binding Vow", "Master Seal"],
    matchPattern:
      /shrine[\s_-]*of[\s_-]*binding|binding[\s_-]*vow|domain[\s_-]*expansion|domain[\s_-]*seal/i,
    palette: {
      primary: "#f59e0b",
      secondary: "#fde68a",
      glow: "rgba(245, 158, 11, 0.36)",
      core: "#fffbeb",
      dim: "#78350f",
    },
    rotationSpeeds: {
      outerSec: 54,
      middleSec: -40,
      innerSec: 0,
      coreSec: 24,
    },
    particleConfig: {
      style: "vows",
      baseCount: 36,
      color: "#fbbf24",
      secondaryColor: "#fef08a",
      speed: 0.4,
      sizeRange: [1.1, 2.6],
    },
    defaultState: "idle",
  },
] as const;

const DOMAIN_BY_ID = new Map<string, DomainConfig>(DOMAINS.map((d) => [d.id, d]));

export function getDomainConfig(id: string | null | undefined): DomainConfig | undefined {
  if (!id) return undefined;
  return DOMAIN_BY_ID.get(id);
}

export function isDomainEmblemId(id: string | null | undefined): id is DomainId {
  return Boolean(id && DOMAIN_BY_ID.has(id));
}

export function resolveDomainForAbility(name: string, description = ""): DomainConfig | undefined {
  const cleanName = name.replace(/[_-]/g, " ").trim();
  if (cleanName) {
    for (const domain of DOMAINS) {
      if (domain.matchPattern.test(cleanName)) return domain;
    }
  }
  const cleanDesc = description.trim();
  if (cleanDesc) {
    for (const domain of DOMAINS) {
      if (domain.matchPattern.test(cleanDesc)) return domain;
    }
  }
  return undefined;
}

export function serializeDomainConfig(domain: DomainConfig): string {
  return JSON.stringify(
    {
      id: domain.id,
      name: domain.name,
      subtitle: domain.subtitle,
      caster: domain.caster,
      storyMatchType: domain.storyMatchType,
      codexMot: domain.codexMot,
      palette: domain.palette,
      rotationSpeeds: domain.rotationSpeeds,
      particleConfig: domain.particleConfig,
    },
    null,
    2,
  );
}
