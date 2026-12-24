/**
 * Ability-specific physics theme schemas, presets, and dual-power blending.
 * Each discipline defines genuinely distinct motion physics, border geometry,
 * and shader uniforms — not just color swaps.
 */
import type {
  DossierAlignment,
  DossierMotifStyle,
  DossierTheme,
  DossierWorldStyle,
} from "./dossier-theme";

export type DossierPhysicsFamily =
  | "silk"
  | "nature"
  | "blood"
  | "lightning"
  | "red-lightning"
  | "wind"
  | "green-wind-legendary"
  | "aether"
  | "justice"
  | "aqua"
  | "aqua-guardian"
  | "martial"
  | "assassin"
  | "katana"
  | "cursed-katana"
  | "arcane"
  | "dark-magic"
  | "card-magic"
  | "order-chaos"
  | "flame"
  | "dragons-flame"
  | "draconic-flame"
  | "blue-flame"
  | "vampiric"
  | "beast-wolf"
  | "beast-divine-wolf"
  | "beast-dragon"
  | "curse"
  | "ice"
  | "shadow"
  | "steel";

export type AetherState = "chaos" | "true";
export type DomainState = "sealed" | "manifesting" | "domain";
export type WeaponClass = "unarmed" | "blade" | "polearm" | "versatile";
export type BladeState = "sheathed" | "drawn";
export type FlameTier = "elemental" | "dragons" | "draconic" | "blue-flame";
export type BeastArchetype = "wolf" | "divine-wolf" | "dragon" | "custom";
export type VampiricState = "dormant" | "awakened";
export type AquaTier = "standard" | "guardian";
export type DualityMode = "split" | "polarized" | "harmonic";

export interface DualityState {
  /** -1.0 = Chaos, 0.0 = Equilibrium, +1.0 = Order */
  balance: number;
  mode: DualityMode;
  tier: "primordial";
}

export interface CardAbilitySlot {
  id: string;
  label: string;
  color: string;
  motif: DossierMotifStyle;
  waveType: DossierPhysicsFamily;
}

export interface DomainConfig {
  title: string;
  backdropColor: string;
  sealColor: string;
}

export interface BloodManipulationTheme extends DossierTheme {
  physics: "blood";
  viscosity: number;
  pulseRate: number;
  tendrilBias: number;
}

export interface LightningThunderTheme extends DossierTheme {
  physics: "lightning" | "red-lightning";
  arcCore: string;
  cloudSpeed: number;
  arcFrequency: number;
  thunderWeight: number;
}

export interface RedLightningLegendaryTheme extends LightningThunderTheme {
  physics: "red-lightning";
  coreColor: string;
  bloomColor: string;
  inkVoid: string;
  sealAccent: string;
  branchDepth: number;
  anticipationMs: number;
  afterglowMs: number;
  shockwaveStrength: number;
  tier: "legendary";
}

export interface GreenWindTheme extends DossierTheme {
  physics: "wind" | "green-wind-legendary";
  deepPine: string;
  emerald: string;
  jadeGlow: string;
  celadonCore: string;
  bronzeAccent: string;
  slipstreamSpeed: number;
  gustStrength: number;
  windAngle: number;
  liftBias: number;
}

export interface GreenWindLegendaryTheme extends GreenWindTheme {
  physics: "green-wind-legendary";
  voidJade: string;
  tempestEmerald: string;
  shearCore: string;
  verdigrisSeal: string;
  lullMs: number;
  galeStrength: number;
  vortexSpin: number;
  tier: "legendary";
}

export interface AetherTheme extends DossierTheme {
  physics: "aether";
  chaosMix: number;
  riftIntensity: number;
  orbitSpeed: number;
  haloGlow: number;
  tier: "godly";
}

export interface DivineJusticeTheme extends DossierTheme {
  physics: "justice";
  obsidianMarble: string;
  ivoryLight: string;
  sovereignGold: string;
  decreeGlow: string;
  slateWash: string;
  sheenSpeed: number;
  tickIntervalMs: number;
  symmetryLock: true;
  tier: "godly";
}

export interface AquaTheme extends DossierTheme {
  physics: "aqua" | "aqua-guardian";
  abyssInk: string;
  sapphireWash: string;
  crestAqua: string;
  causticPearl: string;
  wardAccent: string;
  swellSpeed: number;
  causticScale: number;
  wardStrength: number;
  tier: AquaTier;
}

export interface MartialMasterTheme extends DossierTheme {
  physics: "martial";
  sumiInk: string;
  gunmetal: string;
  chalkIvory: string;
  lacquerAccent: string;
  sheenIntervalMs: number;
  stanceSnapPx: number;
  weaponClass: WeaponClass;
  tier: "mortal-peak";
}

export interface MasterAssassinTheme extends DossierTheme {
  physics: "assassin";
  shadowInk: string;
  alabasterLine: string;
  contractCrimson: string;
  animusTick: string;
  ashWash: string;
  scanDurationMs: number;
  chevronInsetPx: number;
  tier: "apex-operative";
}

export interface KatanaTheme extends DossierTheme {
  physics: "katana" | "cursed-katana";
  steelCore: string;
  sumiWash: string;
  curseTint: string;
  fissureColor: string;
  glintIntervalMs: number;
  miasmaDrift: number;
  bladeState: BladeState;
  cursed: boolean;
}

export interface ArcaneTheme extends DossierTheme {
  physics: "arcane";
  indigoInk: string;
  cobaltWash: string;
  runeCyan: string;
  brassRing: string;
  orbitSpeed: number;
  refractionStrength: number;
  tier: "arcane";
}

export interface DarkMagicTheme extends DossierTheme {
  physics: "dark-magic";
  voidInk: string;
  eclipseRim: string;
  shadowBias: number;
  ashTint: string;
  relicGold: string;
  pullStrength: number;
  creepSpeed: number;
  tier: "forbidden";
}

export interface CardMagicTheme extends DossierTheme {
  physics: "card-magic";
  deckSlots: CardAbilitySlot[];
  activeDomain: DomainConfig;
  domainState: DomainState;
  tier: "legendary-deck";
}

export interface OrderChaosTheme extends DossierTheme {
  physics: "order-chaos";
  duality: DualityState;
}

export interface FlameTheme extends DossierTheme {
  physics: "flame" | "dragons-flame" | "draconic-flame" | "blue-flame";
  flameTier: FlameTier;
  heatSpeed: number;
  turbulence: number;
  smokeDensity: number;
  draftAngle: number;
  shimmerStrength: number;
  coreTightness: number;
}

export interface VampiricTheme extends DossierTheme {
  physics: "vampiric";
  velvetInk: string;
  wineCrimson: string;
  moonlightSilver: string;
  roseAsh: string;
  mistSpeed: number;
  siphonStrength: number;
  lunarSheenMs: number;
  state: VampiricState;
  tier: "immortal-noble";
}

export interface BeastTheme extends DossierTheme {
  physics: "beast-wolf" | "beast-divine-wolf" | "beast-dragon";
  archetype: BeastArchetype;
  inkBase: string;
  primaryWash: string;
  rimAccent: string;
  sealColor: string;
  breathRate: number;
  peltFlow: number;
  scaleSeams: number;
  tier: "feral" | "alpha" | "divine" | "ancient";
}

export interface CurseTheme extends DossierTheme {
  physics: "curse";
  sumiInk: string;
  curseWash: string;
  talismanIvory: string;
  sealAccent: string;
  miasmaSpeed: number;
  vowTension: number;
  domainTitle: string;
  domainState: DomainState;
  tier: "special-grade";
}

export const BLOOD_THEME: BloodManipulationTheme = {
  primary: "#6e0f1c",
  secondary: "#c8b3b0",
  glow: "#b82034",
  ink: "#0b0507",
  waveSpeed: 0.38,
  waveAmp: 0.72,
  motifStyle: "petals",
  worldStyle: "blood",
  alignment: "villain",
  physics: "blood",
  viscosity: 0.88,
  pulseRate: 0.78,
  tendrilBias: 0.76,
};

export const LIGHTNING_THEME: LightningThunderTheme = {
  primary: "#2b4f82",
  secondary: "#dcefff",
  glow: "#74cbff",
  ink: "#070b14",
  waveSpeed: 0.82,
  waveAmp: 0.85,
  motifStyle: "shards",
  worldStyle: "lightning",
  alignment: "hero",
  physics: "lightning",
  arcCore: "#f6fbff",
  cloudSpeed: 0.28,
  arcFrequency: 0.35,
  thunderWeight: 0.45,
};

export const RED_LIGHTNING_THEME: RedLightningLegendaryTheme = {
  primary: "#6a1019",
  secondary: "#f7d4c6",
  glow: "#ff3344",
  ink: "#080507",
  waveSpeed: 0.9,
  waveAmp: 0.95,
  motifStyle: "shards",
  worldStyle: "lightning",
  alignment: "villain",
  physics: "red-lightning",
  arcCore: "#fff0ea",
  cloudSpeed: 0.32,
  arcFrequency: 0.42,
  thunderWeight: 0.78,
  coreColor: "#fff0ea",
  bloomColor: "#e62436",
  inkVoid: "#080507",
  sealAccent: "#c8a258",
  branchDepth: 3,
  anticipationMs: 320,
  afterglowMs: 520,
  shockwaveStrength: 0.72,
  tier: "legendary",
};

export const GREEN_WIND_THEME: GreenWindTheme = {
  primary: "#1e7a56",
  secondary: "#dffae8",
  glow: "#58e09e",
  ink: "#06110d",
  waveSpeed: 0.76,
  waveAmp: 0.78,
  motifStyle: "feathers",
  worldStyle: "wind",
  alignment: "hero",
  physics: "wind",
  deepPine: "#06110d",
  emerald: "#1e7a56",
  jadeGlow: "#58e09e",
  celadonCore: "#dffae8",
  bronzeAccent: "#9e8554",
  slipstreamSpeed: 0.85,
  gustStrength: 0.65,
  windAngle: -0.22,
  liftBias: 0.68,
};

export const GREEN_WIND_LEGENDARY_THEME: GreenWindLegendaryTheme = {
  ...GREEN_WIND_THEME,
  primary: "#188f64",
  secondary: "#eefcd8",
  glow: "#6ff2ad",
  ink: "#040d0a",
  physics: "green-wind-legendary",
  voidJade: "#040d0a",
  tempestEmerald: "#188f64",
  shearCore: "#eefcd8",
  verdigrisSeal: "#b89f62",
  lullMs: 380,
  galeStrength: 0.92,
  vortexSpin: 0.85,
  tier: "legendary",
};

export const AETHER_THEME: AetherTheme = {
  primary: "#5b2a9d",
  secondary: "#f0dcff",
  glow: "#b07cff",
  ink: "#070512",
  waveSpeed: 0.64,
  waveAmp: 0.74,
  motifStyle: "sigils",
  worldStyle: "astral",
  alignment: "hero",
  physics: "aether",
  chaosMix: 0,
  riftIntensity: 0.65,
  orbitSpeed: 0.48,
  haloGlow: 0.82,
  tier: "godly",
};

export const DIVINE_JUSTICE_THEME: DivineJusticeTheme = {
  primary: "#8f7540",
  secondary: "#f5efe0",
  glow: "#e6c982",
  ink: "#0b0d12",
  waveSpeed: 0.32,
  waveAmp: 0.16,
  motifStyle: "sigils",
  worldStyle: "astral",
  alignment: "hero",
  physics: "justice",
  obsidianMarble: "#0b0d12",
  ivoryLight: "#f5efe0",
  sovereignGold: "#c9a455",
  decreeGlow: "#fff4d2",
  slateWash: "#1a2230",
  sheenSpeed: 0.45,
  tickIntervalMs: 4200,
  symmetryLock: true,
  tier: "godly",
};

export const AQUA_THEME: AquaTheme = {
  primary: "#1c6e8c",
  secondary: "#d8f5f8",
  glow: "#58d2e0",
  ink: "#061018",
  waveSpeed: 0.56,
  waveAmp: 0.76,
  motifStyle: "petals",
  worldStyle: "water",
  alignment: "hero",
  physics: "aqua",
  abyssInk: "#061018",
  sapphireWash: "#134766",
  crestAqua: "#58d2e0",
  causticPearl: "#e8fafc",
  wardAccent: "#9ec2cf",
  swellSpeed: 0.52,
  causticScale: 0.7,
  wardStrength: 0.35,
  tier: "standard",
};

export const AQUA_GUARDIAN_THEME: AquaTheme = {
  ...AQUA_THEME,
  primary: "#1f8ea8",
  secondary: "#ecfdff",
  glow: "#78e6f0",
  ink: "#040d16",
  physics: "aqua-guardian",
  wardAccent: "#d4c392",
  wardStrength: 0.88,
  tier: "guardian",
};

export const MARTIAL_MASTER_THEME: MartialMasterTheme = {
  primary: "#3f464e",
  secondary: "#e8e3d8",
  glow: "#b84534",
  ink: "#0c0e11",
  waveSpeed: 0.25,
  waveAmp: 0.14,
  motifStyle: "shards",
  worldStyle: "steel",
  alignment: "hero",
  physics: "martial",
  sumiInk: "#0c0e11",
  gunmetal: "#3f464e",
  chalkIvory: "#e8e3d8",
  lacquerAccent: "#b84534",
  sheenIntervalMs: 4200,
  stanceSnapPx: 5,
  weaponClass: "versatile",
  tier: "mortal-peak",
};

export const MASTER_ASSASSIN_THEME: MasterAssassinTheme = {
  primary: "#2d3540",
  secondary: "#ebe7de",
  glow: "#b93338",
  ink: "#090b0f",
  waveSpeed: 0.25,
  waveAmp: 0.12,
  motifStyle: "sigils",
  worldStyle: "shadow",
  alignment: "hero",
  physics: "assassin",
  shadowInk: "#090b0f",
  alabasterLine: "#ebe7de",
  contractCrimson: "#b93338",
  animusTick: "#6fb3c2",
  ashWash: "#232a33",
  scanDurationMs: 1100,
  chevronInsetPx: 6,
  tier: "apex-operative",
};

export const KATANA_THEME: KatanaTheme = {
  primary: "#4a535e",
  secondary: "#eef2f6",
  glow: "#c8d5e3",
  ink: "#0b0d10",
  waveSpeed: 0.26,
  waveAmp: 0.12,
  motifStyle: "shards",
  worldStyle: "steel",
  alignment: "hero",
  physics: "katana",
  steelCore: "#eef2f6",
  sumiWash: "#15191f",
  curseTint: "#703363",
  fissureColor: "#cc2d5e",
  glintIntervalMs: 3800,
  miasmaDrift: 0.15,
  bladeState: "sheathed",
  cursed: false,
};

export const CURSED_KATANA_THEME: KatanaTheme = {
  ...KATANA_THEME,
  primary: "#4e1d4a",
  secondary: "#e2cbe0",
  glow: "#d6325f",
  ink: "#08060b",
  alignment: "villain",
  physics: "cursed-katana",
  miasmaDrift: 0.72,
  bladeState: "drawn",
  cursed: true,
};

export const ARCANE_THEME: ArcaneTheme = {
  primary: "#2a4fa0",
  secondary: "#dcecff",
  glow: "#6ed2ff",
  ink: "#070b18",
  waveSpeed: 0.44,
  waveAmp: 0.34,
  motifStyle: "sigils",
  worldStyle: "astral",
  alignment: "hero",
  physics: "arcane",
  indigoInk: "#070b18",
  cobaltWash: "#1b336b",
  runeCyan: "#7fe0ff",
  brassRing: "#c9a861",
  orbitSpeed: 0.4,
  refractionStrength: 0.65,
  tier: "arcane",
};

export const DARK_MAGIC_THEME: DarkMagicTheme = {
  primary: "#3a223f",
  secondary: "#cbc2d4",
  glow: "#8a5c9e",
  ink: "#060409",
  waveSpeed: 0.3,
  waveAmp: 0.42,
  motifStyle: "sigils",
  worldStyle: "shadow",
  alignment: "villain",
  physics: "dark-magic",
  voidInk: "#060409",
  eclipseRim: "#cbc2d4",
  shadowBias: 0.9,
  ashTint: "#7b6d85",
  relicGold: "#9e854d",
  pullStrength: 0.78,
  creepSpeed: 0.28,
  tier: "forbidden",
};

export const CARD_MAGIC_THEME: CardMagicTheme = {
  primary: "#8a6d3b",
  secondary: "#f5edda",
  glow: "#e6c473",
  ink: "#0b0a0e",
  waveSpeed: 0.48,
  waveAmp: 0.46,
  motifStyle: "sigils",
  worldStyle: "astral",
  alignment: "hero",
  physics: "card-magic",
  deckSlots: [
    { id: "arcana", label: "Arcana", color: "#6ed2ff", motif: "sigils", waveType: "arcane" },
    { id: "ember", label: "Flame", color: "#f07c43", motif: "embers", waveType: "flame" },
    { id: "gale", label: "Gale", color: "#58e09e", motif: "feathers", waveType: "wind" },
  ],
  activeDomain: {
    title: "Grand Arcana Sanctuary",
    backdropColor: "#141020",
    sealColor: "#e6c473",
  },
  domainState: "sealed",
  tier: "legendary-deck",
};

export const ORDER_CHAOS_THEME: OrderChaosTheme = {
  primary: "#b8964e",
  secondary: "#f3ece0",
  glow: "#d64550",
  ink: "#0a090d",
  waveSpeed: 0.56,
  waveAmp: 0.58,
  motifStyle: "sigils",
  worldStyle: "astral",
  secondaryWorld: "shadow",
  alignment: "hero",
  physics: "order-chaos",
  duality: { balance: 0, mode: "split", tier: "primordial" },
};

export const FLAME_THEMES: Record<FlameTier, FlameTheme> = {
  elemental: {
    primary: "#c94c24",
    secondary: "#ffdf9e",
    glow: "#ff853d",
    ink: "#120806",
    waveSpeed: 0.72,
    waveAmp: 0.84,
    motifStyle: "embers",
    worldStyle: "flame",
    alignment: "hero",
    physics: "flame",
    flameTier: "elemental",
    heatSpeed: 0.72,
    turbulence: 0.58,
    smokeDensity: 0.35,
    draftAngle: 0,
    shimmerStrength: 0.3,
    coreTightness: 0.52,
  },
  dragons: {
    primary: "#b85020",
    secondary: "#ffd17a",
    glow: "#f08c2e",
    ink: "#100805",
    waveSpeed: 0.62,
    waveAmp: 0.96,
    motifStyle: "embers",
    worldStyle: "flame",
    alignment: "hero",
    physics: "dragons-flame",
    flameTier: "dragons",
    heatSpeed: 0.6,
    turbulence: 0.74,
    smokeDensity: 0.58,
    draftAngle: 0.42,
    shimmerStrength: 0.44,
    coreTightness: 0.46,
  },
  draconic: {
    primary: "#7e1d16",
    secondary: "#f0c975",
    glow: "#e6522e",
    ink: "#0c0605",
    waveSpeed: 0.44,
    waveAmp: 0.68,
    motifStyle: "embers",
    worldStyle: "flame",
    alignment: "villain",
    physics: "draconic-flame",
    flameTier: "draconic",
    heatSpeed: 0.45,
    turbulence: 0.42,
    smokeDensity: 0.42,
    draftAngle: 0.14,
    shimmerStrength: 0.58,
    coreTightness: 0.66,
  },
  "blue-flame": {
    primary: "#1e6bd6",
    secondary: "#eaf8ff",
    glow: "#4db8ff",
    ink: "#050914",
    waveSpeed: 0.92,
    waveAmp: 0.76,
    motifStyle: "embers",
    worldStyle: "flame",
    alignment: "hero",
    physics: "blue-flame",
    flameTier: "blue-flame",
    heatSpeed: 0.95,
    turbulence: 0.34,
    smokeDensity: 0.04,
    draftAngle: 0,
    shimmerStrength: 0.72,
    coreTightness: 0.9,
  },
};

export const VAMPIRIC_THEME: VampiricTheme = {
  primary: "#63192b",
  secondary: "#d8dce6",
  glow: "#c47082",
  ink: "#09060c",
  waveSpeed: 0.34,
  waveAmp: 0.42,
  motifStyle: "petals",
  worldStyle: "blood",
  alignment: "villain",
  physics: "vampiric",
  velvetInk: "#09060c",
  wineCrimson: "#63192b",
  moonlightSilver: "#d8dce6",
  roseAsh: "#c47082",
  mistSpeed: 0.32,
  siphonStrength: 0.52,
  lunarSheenMs: 4600,
  state: "dormant",
  tier: "immortal-noble",
};

export const BEAST_THEMES: Record<Exclude<BeastArchetype, "custom">, BeastTheme> = {
  wolf: {
    primary: "#47505c",
    secondary: "#e2e7ee",
    glow: "#9eb2c7",
    ink: "#0b0e12",
    waveSpeed: 0.52,
    waveAmp: 0.44,
    motifStyle: "shards",
    worldStyle: "ice",
    alignment: "hero",
    physics: "beast-wolf",
    archetype: "wolf",
    inkBase: "#0b0e12",
    primaryWash: "#47505c",
    rimAccent: "#e2e7ee",
    sealColor: "#9eb2c7",
    breathRate: 0.78,
    peltFlow: 0.45,
    scaleSeams: 0,
    tier: "alpha",
  },
  "divine-wolf": {
    primary: "#344c7a",
    secondary: "#f0f7ff",
    glow: "#8fe0ff",
    ink: "#060914",
    waveSpeed: 0.44,
    waveAmp: 0.58,
    motifStyle: "feathers",
    worldStyle: "ice",
    secondaryWorld: "astral",
    alignment: "hero",
    physics: "beast-divine-wolf",
    archetype: "divine-wolf",
    inkBase: "#060914",
    primaryWash: "#344c7a",
    rimAccent: "#f0f7ff",
    sealColor: "#d6b974",
    breathRate: 0.52,
    peltFlow: 0.76,
    scaleSeams: 0,
    tier: "divine",
  },
  dragon: {
    primary: "#7a3b20",
    secondary: "#f0d494",
    glow: "#d95b38",
    ink: "#0a0808",
    waveSpeed: 0.36,
    waveAmp: 0.6,
    motifStyle: "embers",
    worldStyle: "flame",
    alignment: "hero",
    physics: "beast-dragon",
    archetype: "dragon",
    inkBase: "#0a0808",
    primaryWash: "#7a3b20",
    rimAccent: "#f0d494",
    sealColor: "#c99748",
    breathRate: 0.38,
    peltFlow: 0.25,
    scaleSeams: 0.9,
    tier: "ancient",
  },
};

export const CURSE_THEME: CurseTheme = {
  primary: "#3d234d",
  secondary: "#e8dfc8",
  glow: "#c74264",
  ink: "#07060a",
  waveSpeed: 0.32,
  waveAmp: 0.48,
  motifStyle: "sigils",
  worldStyle: "shadow",
  alignment: "villain",
  physics: "curse",
  sumiInk: "#07060a",
  curseWash: "#3d234d",
  talismanIvory: "#e8dfc8",
  sealAccent: "#c29c4c",
  miasmaSpeed: 0.34,
  vowTension: 0.78,
  domainTitle: "Shrine of Binding Vows",
  domainState: "sealed",
  tier: "special-grade",
};

export interface DossierPresetMeta {
  id: DossierPhysicsFamily;
  label: string;
  tierLabel?: string;
  theme: DossierTheme;
}

/** Ordered catalog for live Silk Studio preview switcher. */
export const DOSSIER_PRESET_CATALOG: DossierPresetMeta[] = [
  { id: "blood", label: "Blood Manipulation", theme: BLOOD_THEME },
  { id: "lightning", label: "Lightning & Thunder", theme: LIGHTNING_THEME },
  {
    id: "red-lightning",
    label: "Red Lightning",
    tierLabel: "Legendary",
    theme: RED_LIGHTNING_THEME,
  },
  { id: "wind", label: "Green Wind", theme: GREEN_WIND_THEME },
  {
    id: "green-wind-legendary",
    label: "Sovereign Gale",
    tierLabel: "Legendary",
    theme: GREEN_WIND_LEGENDARY_THEME,
  },
  { id: "aether", label: "Aether", tierLabel: "Godly", theme: AETHER_THEME },
  { id: "justice", label: "Divine Justice", tierLabel: "Godly", theme: DIVINE_JUSTICE_THEME },
  { id: "aqua", label: "Water / Aqua", theme: AQUA_THEME },
  {
    id: "aqua-guardian",
    label: "Aqua Guardian",
    tierLabel: "Guardian",
    theme: AQUA_GUARDIAN_THEME,
  },
  { id: "martial", label: "Martial Master", tierLabel: "Mortal Peak", theme: MARTIAL_MASTER_THEME },
  {
    id: "assassin",
    label: "Master Assassin",
    tierLabel: "Operative",
    theme: MASTER_ASSASSIN_THEME,
  },
  { id: "katana", label: "Katana (Steel)", theme: KATANA_THEME },
  { id: "cursed-katana", label: "Cursed Katana", tierLabel: "Cursed", theme: CURSED_KATANA_THEME },
  { id: "arcane", label: "Arcane Magic", theme: ARCANE_THEME },
  { id: "dark-magic", label: "Dark Magic", tierLabel: "Forbidden", theme: DARK_MAGIC_THEME },
  { id: "card-magic", label: "Card Magic", tierLabel: "Legendary", theme: CARD_MAGIC_THEME },
  { id: "order-chaos", label: "Order & Chaos", tierLabel: "Primordial", theme: ORDER_CHAOS_THEME },
  { id: "flame", label: "Elemental Flame", theme: FLAME_THEMES.elemental },
  { id: "dragons-flame", label: "Dragon's Flame", theme: FLAME_THEMES.dragons },
  { id: "draconic-flame", label: "Draconic Flame", theme: FLAME_THEMES.draconic },
  {
    id: "blue-flame",
    label: "Blue Flame",
    tierLabel: "Legendary",
    theme: FLAME_THEMES["blue-flame"],
  },
  { id: "vampiric", label: "Vampiric", tierLabel: "Noble", theme: VAMPIRIC_THEME },
  { id: "beast-wolf", label: "Beast: Wolf", theme: BEAST_THEMES.wolf },
  {
    id: "beast-divine-wolf",
    label: "Divine Wolf",
    tierLabel: "Mythic",
    theme: BEAST_THEMES["divine-wolf"],
  },
  { id: "beast-dragon", label: "Ancient Dragon", tierLabel: "Ancient", theme: BEAST_THEMES.dragon },
  { id: "curse", label: "Curse & Domain", tierLabel: "Special", theme: CURSE_THEME },
  {
    id: "ice",
    label: "Glacier & Frost",
    tierLabel: "Elemental",
    theme: {
      primary: "#2a6f97",
      secondary: "#d8f3ff",
      glow: "#7dd3fc",
      ink: "#06131c",
      waveSpeed: 0.42,
      waveAmp: 0.52,
      motifStyle: "shards",
      worldStyle: "ice",
      physics: "ice",
      alignment: "hero",
    },
  },
  {
    id: "shadow",
    label: "Eclipse & Void",
    tierLabel: "Forbidden",
    theme: {
      primary: "#311b47",
      secondary: "#e2d4f0",
      glow: "#9333ea",
      ink: "#08040d",
      waveSpeed: 0.5,
      waveAmp: 0.68,
      motifStyle: "sigils",
      worldStyle: "shadow",
      physics: "shadow",
      alignment: "villain",
    },
  },
  {
    id: "steel",
    label: "Forged Steel",
    tierLabel: "Tactical",
    theme: {
      primary: "#4a5868",
      secondary: "#e6edf5",
      glow: "#94a3b8",
      ink: "#0b0f14",
      waveSpeed: 0.46,
      waveAmp: 0.34,
      motifStyle: "shards",
      worldStyle: "steel",
      physics: "steel",
      alignment: "hero",
    },
  },
];

const PHYSICS_BY_WORLD: Record<DossierWorldStyle, DossierPhysicsFamily> = {
  nature: "nature",
  blood: "blood",
  lightning: "lightning",
  wind: "wind",
  astral: "arcane",
  water: "aqua",
  ice: "beast-divine-wolf",
  flame: "flame",
  shadow: "dark-magic",
  steel: "martial",
};

/** Character-name overrides for bespoke ability physics & dual-power blends. */
const CHARACTER_PHYSICS_MAP: Record<
  string,
  {
    physics: DossierPhysicsFamily;
    secondaryPhysics?: DossierPhysicsFamily;
    alignment?: DossierAlignment;
  }
> = {
  elizah: { physics: "blood", alignment: "villain" },
  zayn: { physics: "lightning", alignment: "hero" },
  "alt zayn": { physics: "red-lightning", alignment: "villain" },
  "ethan thorne": { physics: "wind", alignment: "hero" },
  ethan: { physics: "wind", alignment: "hero" },
  "alt ethan": { physics: "green-wind-legendary", alignment: "hero" },
  xinea: { physics: "aether", alignment: "hero" },
  "alt xinea": { physics: "aether", alignment: "villain" },
  nyxia: { physics: "aether", alignment: "hero" },
  grace: { physics: "justice", alignment: "hero" },
  nilanjona: { physics: "aqua", alignment: "hero" },
  "samuel sterling": { physics: "martial", alignment: "hero" },
  samuel: { physics: "martial", alignment: "hero" },
  valeria: { physics: "assassin", secondaryPhysics: "katana", alignment: "hero" },
  damian: { physics: "arcane", secondaryPhysics: "dark-magic", alignment: "hero" },
  kazumi: { physics: "katana", alignment: "hero" },
  "kensho arashi": { physics: "cursed-katana", alignment: "villain" },
  "mashiho kurohana": { physics: "cursed-katana", alignment: "villain" },
  "mara duskmoor": { physics: "vampiric", alignment: "villain" },
  "yoshiko arashi": { physics: "flame", alignment: "hero" },
  "weston hale": { physics: "dragons-flame", alignment: "hero" },
  azwar: { physics: "blue-flame", alignment: "hero" },
  diablo: { physics: "draconic-flame", alignment: "villain" },
  nytheris: { physics: "nature", alignment: "hero" },
  nytheries: { physics: "nature", alignment: "hero" },
};

export function inferPhysicsFamily(
  name: string,
  world?: DossierWorldStyle,
): { physics: DossierPhysicsFamily; secondaryPhysics?: DossierPhysicsFamily } {
  const key = name.trim().toLowerCase();
  const baseKey = key.replace(/\s*\(.*?\)\s*/g, "").trim();
  const firstWord = baseKey.split(/\s+/)[0] || "";
  const exact =
    CHARACTER_PHYSICS_MAP[key] ||
    CHARACTER_PHYSICS_MAP[baseKey] ||
    (firstWord.length > 3 ? CHARACTER_PHYSICS_MAP[firstWord] : undefined);
  if (exact) {
    return {
      physics: exact.physics,
      ...(exact.secondaryPhysics ? { secondaryPhysics: exact.secondaryPhysics } : {}),
    };
  }
  return { physics: world ? PHYSICS_BY_WORLD[world] || "silk" : "silk" };
}
