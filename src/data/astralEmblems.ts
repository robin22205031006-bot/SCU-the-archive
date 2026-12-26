export type AstralEmblemId =
  // Sheet 1 (12 emblems)
  | "orbital_rune_rings"
  | "six_point_radiance_star"
  | "swirling_vortex"
  | "shattered_prism_shards"
  | "runic_ribbon_stream"
  | "square_starburst_seal"
  | "core_galaxy_spiral"
  | "perspective_portal_vortex"
  | "comet_meteor_orb"
  | "crescent_rune_arc"
  | "shockwave_ring_burst"
  | "isometric_rune_cube"
  // Sheet 2 (15 emblems)
  | "twin_comet_spiral"
  | "atomic_rune_rings"
  | "elliptical_galaxy_ring"
  | "jagged_impact_burst"
  | "deep_inward_vortex"
  | "compass_starburst"
  | "octagonal_rune_seal"
  | "constellation_network"
  | "tailed_sigil_circle"
  | "crystal_cluster_arc"
  | "dark_core_singularity"
  | "floating_rune_shards"
  | "helix_tornado_vortex"
  | "star_atom_lattice"
  | "geometric_tesseract_cube";

export type AstralCategory = "vortices" | "stars" | "geometry" | "shards";

export type AstralState = "ambient" | "charge" | "release";

export type AstralPaletteId =
  | "solar-gold"
  | "blood-crimson"
  | "red-lightning"
  | "aqua-blue"
  | "aerokinesis-green"
  | "aether-purple"
  | "draconic-flame"
  | "void-shadow"
  | "custom";

export type AstralParticleStyle =
  "orbit" | "sparkle" | "spiral" | "shards" | "stream" | "comet" | "shockwave" | "constellation";

export interface AstralPalette {
  id: Exclude<AstralPaletteId, "custom">;
  label: string;
  primary: string;
  secondary: string;
  core: string;
  glow: string;
}

export interface AstralResolvedColors {
  primary: string;
  secondary: string;
  core: string;
  glow: string;
  intensity: number;
}

export interface AstralEmblemConfig {
  id: AstralEmblemId;
  name: string;
  sheet: 1 | 2;
  slot: number;
  category: AstralCategory;
  particleStyle: AstralParticleStyle;
  description: string;
  defaultSpeed: number;
  baseCount: number;
  tiltDeg: number;
}

export const ASTRAL_CATEGORIES: readonly { id: "all" | AstralCategory; label: string }[] = [
  { id: "all", label: "All (27)" },
  { id: "vortices", label: "Vortices" },
  { id: "stars", label: "Stars & Flares" },
  { id: "geometry", label: "Geometry & Cubes" },
  { id: "shards", label: "Shards & Streams" },
] as const;

export const ASTRAL_PALETTES: readonly AstralPalette[] = [
  {
    id: "solar-gold",
    label: "Solar Gold",
    primary: "#f5c55c",
    secondary: "#ffe9a8",
    core: "#fffef5",
    glow: "rgba(245, 197, 92, 0.55)",
  },
  {
    id: "blood-crimson",
    label: "Blood / Crimson",
    primary: "#ff1e42",
    secondary: "#ff6b6b",
    core: "#fff1f2",
    glow: "rgba(255, 30, 66, 0.58)",
  },
  {
    id: "red-lightning",
    label: "Red Lightning",
    primary: "#ff2a2a",
    secondary: "#ffffff",
    core: "#ffffff",
    glow: "rgba(255, 42, 42, 0.62)",
  },
  {
    id: "aqua-blue",
    label: "Aqua / Guardian Blue",
    primary: "#00d4ff",
    secondary: "#0066ff",
    core: "#ecfeff",
    glow: "rgba(0, 212, 255, 0.58)",
  },
  {
    id: "aerokinesis-green",
    label: "Aerokinesis Green",
    primary: "#00ff88",
    secondary: "#a8ffcf",
    core: "#f0fdf4",
    glow: "rgba(0, 255, 136, 0.54)",
  },
  {
    id: "aether-purple",
    label: "Godly Purple / Aether",
    primary: "#a855f7",
    secondary: "#f0abfc",
    core: "#fdf4ff",
    glow: "rgba(168, 85, 247, 0.6)",
  },
  {
    id: "draconic-flame",
    label: "Draconic / Blue Flame",
    primary: "#38bdf8",
    secondary: "#1d4ed8",
    core: "#e0f2fe",
    glow: "rgba(56, 189, 248, 0.6)",
  },
  {
    id: "void-shadow",
    label: "Void / Shadow Curse",
    primary: "#7c3aed",
    secondary: "#0f172a",
    core: "#e9d5ff",
    glow: "rgba(124, 58, 237, 0.62)",
  },
] as const;

export const ASTRAL_REFERENCE_SHEETS = {
  1: {
    label: "Sheet 1 · 12 Blueprints",
    src: "/assets/aistudio/e4878922fdb1e216067663329cbf7f1d_d4acd8f5.jpg",
  },
  2: {
    label: "Sheet 2 · 15 Blueprints",
    src: "/assets/aistudio/afe2ea9e221434794863a2dd23e59aff_702ff12b.jpg",
  },
} as const;

export const ASTRAL_EMBLEMS: readonly AstralEmblemConfig[] = [
  // ---- Sheet 1 (12 emblems) ----
  {
    id: "orbital_rune_rings",
    name: "Orbital Rune Rings",
    sheet: 1,
    slot: 1,
    category: "geometry",
    particleStyle: "orbit",
    description: "Tilted multi-axis gyroscopic ellipses lined with orbiting glyph arcs.",
    defaultSpeed: 1,
    baseCount: 28,
    tiltDeg: -18,
  },
  {
    id: "six_point_radiance_star",
    name: "6-Point Radiance Star",
    sheet: 1,
    slot: 2,
    category: "stars",
    particleStyle: "sparkle",
    description:
      "Razor-sharp flaring six-point star spikes radiating around a white-hot lens flare.",
    defaultSpeed: 0.9,
    baseCount: 30,
    tiltDeg: 0,
  },
  {
    id: "swirling_vortex",
    name: "Swirling Vortex",
    sheet: 1,
    slot: 3,
    category: "vortices",
    particleStyle: "spiral",
    description: "Curved incandescent spiral arms ringed by drifting outer runic script.",
    defaultSpeed: 1.15,
    baseCount: 36,
    tiltDeg: 0,
  },
  {
    id: "shattered_prism_shards",
    name: "Shattered Prism Shards",
    sheet: 1,
    slot: 4,
    category: "shards",
    particleStyle: "shards",
    description: "Exploding triangular glass fragments suspended alongside luminous energy orbs.",
    defaultSpeed: 0.85,
    baseCount: 26,
    tiltDeg: 0,
  },
  {
    id: "runic_ribbon_stream",
    name: "Runic Ribbon Stream",
    sheet: 1,
    slot: 5,
    category: "shards",
    particleStyle: "stream",
    description: "Flowing S-curve ribbon pathway carrying luminous script motes and stardust.",
    defaultSpeed: 1,
    baseCount: 32,
    tiltDeg: 0,
  },
  {
    id: "square_starburst_seal",
    name: "Square Starburst Seal",
    sheet: 1,
    slot: 6,
    category: "stars",
    particleStyle: "sparkle",
    description: "Central radial flare locked inside intersecting square and diamond lattices.",
    defaultSpeed: 0.9,
    baseCount: 34,
    tiltDeg: 0,
  },
  {
    id: "core_galaxy_spiral",
    name: "Core Galaxy Spiral",
    sheet: 1,
    slot: 7,
    category: "vortices",
    particleStyle: "spiral",
    description: "Sweeping spiral arms orbiting a floating wireframe geometric core sphere.",
    defaultSpeed: 1.05,
    baseCount: 34,
    tiltDeg: 0,
  },
  {
    id: "perspective_portal_vortex",
    name: "Perspective Portal Vortex",
    sheet: 1,
    slot: 8,
    category: "vortices",
    particleStyle: "orbit",
    description: "3D-tilted concentric tunnel rings banded by glowing circular glyph collars.",
    defaultSpeed: 1.1,
    baseCount: 32,
    tiltDeg: -34,
  },
  {
    id: "comet_meteor_orb",
    name: "Comet / Meteor Orb",
    sheet: 1,
    slot: 9,
    category: "shards",
    particleStyle: "comet",
    description:
      "Blazing celestial orb streaking diagonally with wispy luminous flame-tail particles.",
    defaultSpeed: 1.2,
    baseCount: 38,
    tiltDeg: -26,
  },
  {
    id: "crescent_rune_arc",
    name: "Crescent Rune Arc",
    sheet: 1,
    slot: 10,
    category: "stars",
    particleStyle: "sparkle",
    description: "Sweeping luminous sickle moon arc wrapped in fine runes and trailing stardust.",
    defaultSpeed: 0.85,
    baseCount: 28,
    tiltDeg: -20,
  },
  {
    id: "shockwave_ring_burst",
    name: "Shockwave Ring Burst",
    sheet: 1,
    slot: 11,
    category: "stars",
    particleStyle: "shockwave",
    description: "Expanding plasma billow ring encircling a core flash and orbiting debris nodes.",
    defaultSpeed: 1.1,
    baseCount: 36,
    tiltDeg: 0,
  },
  {
    id: "isometric_rune_cube",
    name: "Isometric Rune Cube",
    sheet: 1,
    slot: 12,
    category: "geometry",
    particleStyle: "orbit",
    description: "3D wireframe cube with luminous edge seams and sacred triangular face sigils.",
    defaultSpeed: 0.8,
    baseCount: 28,
    tiltDeg: 0,
  },

  // ---- Sheet 2 (15 emblems) ----
  {
    id: "twin_comet_spiral",
    name: "Twin-Comet Spiral",
    sheet: 2,
    slot: 1,
    category: "vortices",
    particleStyle: "spiral",
    description: "Two incandescent meteors chasing each other around a bright swirling vortex.",
    defaultSpeed: 1.2,
    baseCount: 38,
    tiltDeg: 0,
  },
  {
    id: "atomic_rune_rings",
    name: "Atomic Rune Rings",
    sheet: 2,
    slot: 2,
    category: "geometry",
    particleStyle: "orbit",
    description: "Three-axis intersecting elliptical rune bands wrapping a glowing nested core.",
    defaultSpeed: 1,
    baseCount: 32,
    tiltDeg: 0,
  },
  {
    id: "elliptical_galaxy_ring",
    name: "Elliptical Galaxy Ring",
    sheet: 2,
    slot: 3,
    category: "vortices",
    particleStyle: "orbit",
    description:
      "Flattened perspective disk vortex with curved spiral arms around a central eye ring.",
    defaultSpeed: 1.05,
    baseCount: 34,
    tiltDeg: 0,
  },
  {
    id: "jagged_impact_burst",
    name: "Jagged Impact Burst",
    sheet: 2,
    slot: 4,
    category: "stars",
    particleStyle: "shockwave",
    description: "Explosive radial spike burst slicing through a tilted elliptical shock ring.",
    defaultSpeed: 1.25,
    baseCount: 38,
    tiltDeg: -14,
  },
  {
    id: "deep_inward_vortex",
    name: "Deep Inward Vortex",
    sheet: 2,
    slot: 5,
    category: "vortices",
    particleStyle: "spiral",
    description: "Tightly wound incandescent spiral pulling light threads and script inward.",
    defaultSpeed: 1.15,
    baseCount: 36,
    tiltDeg: 0,
  },
  {
    id: "compass_starburst",
    name: "Compass Starburst",
    sheet: 2,
    slot: 6,
    category: "stars",
    particleStyle: "sparkle",
    description:
      "Eight-ray star flare layered over fine circular calibration rings and hexagram lines.",
    defaultSpeed: 0.9,
    baseCount: 30,
    tiltDeg: 0,
  },
  {
    id: "octagonal_rune_seal",
    name: "Octagonal Rune Seal",
    sheet: 2,
    slot: 7,
    category: "geometry",
    particleStyle: "orbit",
    description: "Thick glowing octagonal frame enclosing circular double-layered script bands.",
    defaultSpeed: 0.85,
    baseCount: 30,
    tiltDeg: 0,
  },
  {
    id: "constellation_network",
    name: "Constellation Network",
    sheet: 2,
    slot: 8,
    category: "shards",
    particleStyle: "constellation",
    description: "Connected luminous star nodes linked by pulsing astral vector lines.",
    defaultSpeed: 0.8,
    baseCount: 28,
    tiltDeg: 0,
  },
  {
    id: "tailed_sigil_circle",
    name: "Tailed Sigil Circle",
    sheet: 2,
    slot: 9,
    category: "shards",
    particleStyle: "stream",
    description: "Sacred hexagram seal trailing a sweeping multi-strand wind and energy ribbon.",
    defaultSpeed: 1.05,
    baseCount: 32,
    tiltDeg: 0,
  },
  {
    id: "crystal_cluster_arc",
    name: "Crystal Cluster Arc",
    sheet: 2,
    slot: 10,
    category: "shards",
    particleStyle: "shards",
    description: "Emerging faceted prism crystals cradled inside orbiting elliptical energy arcs.",
    defaultSpeed: 0.9,
    baseCount: 30,
    tiltDeg: 0,
  },
  {
    id: "dark_core_singularity",
    name: "Dark-Core Singularity",
    sheet: 2,
    slot: 11,
    category: "vortices",
    particleStyle: "spiral",
    description:
      "Hollow pitch-black void center hugged tightly by a blazing spiral accretion ring.",
    defaultSpeed: 1.15,
    baseCount: 36,
    tiltDeg: 0,
  },
  {
    id: "floating_rune_shards",
    name: "Floating Rune Shards",
    sheet: 2,
    slot: 12,
    category: "shards",
    particleStyle: "shards",
    description: "Levitating engraved vertical diamond and crystal tablets suspended in formation.",
    defaultSpeed: 0.78,
    baseCount: 28,
    tiltDeg: 0,
  },
  {
    id: "helix_tornado_vortex",
    name: "Helix Tornado Vortex",
    sheet: 2,
    slot: 13,
    category: "vortices",
    particleStyle: "spiral",
    description: "Ascending conical spiral funnel laced with orbiting runic ribbon rings.",
    defaultSpeed: 1.2,
    baseCount: 36,
    tiltDeg: 0,
  },
  {
    id: "star_atom_lattice",
    name: "Star-Atom Lattice",
    sheet: 2,
    slot: 14,
    category: "geometry",
    particleStyle: "orbit",
    description: "Radiant eight-point sacred star framed by twin tilted elliptical atomic orbits.",
    defaultSpeed: 1,
    baseCount: 32,
    tiltDeg: 0,
  },
  {
    id: "geometric_tesseract_cube",
    name: "Geometric Tesseract Cube",
    sheet: 2,
    slot: 15,
    category: "geometry",
    particleStyle: "sparkle",
    description:
      "Multi-layered isometric wireframe tesseract packed with nested star flares and glyphs.",
    defaultSpeed: 0.82,
    baseCount: 34,
    tiltDeg: 0,
  },
] as const;

export const ASTRAL_EMBLEM_IDS: readonly AstralEmblemId[] = ASTRAL_EMBLEMS.map((e) => e.id);

const ASTRAL_BY_ID = new Map<string, AstralEmblemConfig>(ASTRAL_EMBLEMS.map((e) => [e.id, e]));
const PALETTE_BY_ID = new Map<string, AstralPalette>(ASTRAL_PALETTES.map((p) => [p.id, p]));

export function getAstralEmblem(id: string | null | undefined): AstralEmblemConfig | undefined {
  if (!id) return undefined;
  return ASTRAL_BY_ID.get(id);
}

export function isAstralEmblemId(id: string | null | undefined): id is AstralEmblemId {
  return Boolean(id && ASTRAL_BY_ID.has(id));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return `rgba(245, 197, 92, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveAstralColors(
  paletteId: AstralPaletteId = "solar-gold",
  primaryOverride?: string,
  secondaryOverride?: string,
  intensity = 1,
): AstralResolvedColors {
  const clamped = Math.max(0.4, Math.min(1.6, intensity));
  const preset = PALETTE_BY_ID.get(paletteId) ?? ASTRAL_PALETTES[0];
  const primary =
    paletteId === "custom" && primaryOverride ? primaryOverride : primaryOverride || preset.primary;
  const secondary =
    paletteId === "custom" && secondaryOverride
      ? secondaryOverride
      : secondaryOverride || preset.secondary;
  const core = paletteId === "custom" ? "#fffef8" : preset.core;
  const glow = hexToRgba(primary, Math.min(0.88, 0.52 * clamped));
  return { primary, secondary, core, glow, intensity: clamped };
}

export function serializeAstralConfig(
  emblem: AstralEmblemConfig,
  paletteId: AstralPaletteId,
  colors: AstralResolvedColors,
): string {
  return JSON.stringify(
    {
      id: emblem.id,
      name: emblem.name,
      sheet: emblem.sheet,
      category: emblem.category,
      palette: paletteId,
      colors,
      particleStyle: emblem.particleStyle,
      defaultSpeed: emblem.defaultSpeed,
      baseCount: emblem.baseCount,
    },
    null,
    2,
  );
}
