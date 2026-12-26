/**
 * Browser-safe vector archetype & geometry lookup for Relic Sigils.
 * Maps every RELIC_SPRITES id 1:1 with codex/bridge-relics.js so Nexus and Codex
 * render identical crisp, frameless SVG magic circles, domain mandalas,
 * guardian crests, and elemental vortex seals with zero raster crops.
 */

export type RelicArchetype =
  | "wind_guardian"
  | "water_guardian"
  | "aether_hex"
  | "lotus_mandala"
  | "balance_sovereign"
  | "fire_hexagram"
  | "arcane_star"
  | "hand_seal"
  | "hex_shield"
  | "lightning_core"
  | "rune_halo"
  | "earth_core"
  | "void_vortex"
  | "flame_core"
  | "light_orb"
  | "frost_sphere"
  | "nature_spiral"
  | "flora_lotus"
  | "galaxy_swirl"
  | "domain_matrix"
  | "blood_vortex"
  | "blood_eye"
  | "eldritch_eye"
  | "curse_hex"
  | "rune_bind"
  | "alchemy_law"
  | "crimson_ring"
  | "scarlet_verdict"
  | "abyss_ring"
  | "hourglass"
  | "constellation"
  | "astrolabe"
  | "chaos_wheel"
  | "knot_crest"
  | "solar_triad"
  | "verdant_moon"
  | "crimson_web"
  | "dual_law"
  | "beast_tiger"
  | "beast_phoenix"
  | "beast_dragon"
  | "beast_wave_moon"
  | "beast_eagle"
  | "orbit_astrolabe"
  | "blackhole"
  | "nova_flare"
  | "eight_star"
  | "crystal_reactor"
  | "metatron"
  | "tesseract"
  | "quantum_atom"
  | "portal_gate"
  | "comet_strike"
  | "crescent_ring";

export interface RelicVectorMeta {
  arch: RelicArchetype;
  sec: string;
}

export const RELIC_VECTOR_MAP: Readonly<Record<string, RelicVectorMeta>> = {
  // Guardian Hero Crests
  wind_guardian_crest: { arch: "wind_guardian", sec: "#d1fae5" },
  water_guardian_crest: { arch: "water_guardian", sec: "#e0f2fe" },

  // Balance & Sovereign Magic Circles
  seal_teal_hex: { arch: "aether_hex", sec: "#ccfbf1" },
  seal_violet_lotus: { arch: "lotus_mandala", sec: "#f5d0fe" },
  seal_balance_yinyang: { arch: "balance_sovereign", sec: "#e0f2fe" },
  seal_fire_hex: { arch: "fire_hexagram", sec: "#fde68a" },
  seal_blue_arcane: { arch: "arcane_star", sec: "#dbeafe" },

  // Hand Seals
  hand_wind: { arch: "hand_seal", sec: "#ccfbf1" },
  hand_nature: { arch: "hand_seal", sec: "#dcfce7" },
  hand_water: { arch: "hand_seal", sec: "#e0f2fe" },
  hand_blood: { arch: "hand_seal", sec: "#ffe4e6" },
  hand_barrier: { arch: "hex_shield", sec: "#cffafe" },
  hand_lightning: { arch: "lightning_core", sec: "#fef08a" },
  hand_light: { arch: "rune_halo", sec: "#fef9c3" },
  hand_thunder: { arch: "lightning_core", sec: "#e0f2fe" },
  hand_lotus: { arch: "lotus_mandala", sec: "#fae8ff" },
  hand_earth: { arch: "earth_core", sec: "#fef3c7" },
  hand_void: { arch: "void_vortex", sec: "#f3e8ff" },
  hand_fire: { arch: "flame_core", sec: "#ffedd5" },

  // Elemental & Cosmic Orbs
  orb_light: { arch: "light_orb", sec: "#ffffff" },
  orb_dark: { arch: "void_vortex", sec: "#f8fafc" },
  orb_ice: { arch: "frost_sphere", sec: "#f0f9ff" },
  orb_nature: { arch: "nature_spiral", sec: "#dcfce7" },
  orb_earth: { arch: "earth_core", sec: "#fef3c7" },
  orb_fire: { arch: "flame_core", sec: "#fef08a" },
  orb_lightning: { arch: "lightning_core", sec: "#fef08a" },
  orb_flora: { arch: "flora_lotus", sec: "#ffe4e6" },
  orb_cosmos: { arch: "galaxy_swirl", sec: "#f5d0fe" },
  orb_mind: { arch: "domain_matrix", sec: "#ffffff" },
  orb_blood: { arch: "blood_vortex", sec: "#fecdd3" },
  orb_psychic: { arch: "blood_eye", sec: "#fce7f3" },

  // Occult / Curse / Blood Magic Circles
  magic_blood_eye: { arch: "blood_eye", sec: "#fecaca" },
  magic_eldritch_white: { arch: "eldritch_eye", sec: "#ffffff" },
  magic_curse_violet: { arch: "curse_hex", sec: "#fae8ff" },
  magic_rune_purple: { arch: "rune_bind", sec: "#ede9fe" },
  magic_alchemy_white: { arch: "alchemy_law", sec: "#fde68a" },
  magic_crimson_blade: { arch: "crimson_ring", sec: "#fecaca" },
  magic_scarlet_hex: { arch: "scarlet_verdict", sec: "#fee2e2" },
  magic_hell_ring: { arch: "abyss_ring", sec: "#fca5a5" },

  // Classic Element Symbols
  elem_fire: { arch: "flame_core", sec: "#fef08a" },
  elem_water: { arch: "water_guardian", sec: "#e0f2fe" },
  elem_earth: { arch: "earth_core", sec: "#fef3c7" },
  elem_wind: { arch: "wind_guardian", sec: "#ecfdf5" },
  elem_ice: { arch: "frost_sphere", sec: "#f0f9ff" },
  elem_darkness: { arch: "void_vortex", sec: "#ede9fe" },
  elem_light: { arch: "light_orb", sec: "#ffffff" },
  elem_thunder: { arch: "lightning_core", sec: "#fef08a" },
  elem_nature: { arch: "nature_spiral", sec: "#dcfce7" },
  elem_metal: { arch: "hex_shield", sec: "#f8fafc" },
  elem_time: { arch: "hourglass", sec: "#ecfeff" },
  elem_sound: { arch: "domain_matrix", sec: "#ffedd5" },
  elem_psychic: { arch: "eldritch_eye", sec: "#fce7f3" },
  elem_fairy: { arch: "lotus_mandala", sec: "#fdf2f8" },
  elem_spirit: { arch: "constellation", sec: "#ffffff" },

  // Geometric Magic Circles
  geo_astrolabe: { arch: "astrolabe", sec: "#ecfeff" },
  geo_chaos: { arch: "chaos_wheel", sec: "#dcfce7" },
  geo_gold_knot: { arch: "knot_crest", sec: "#fffbeb" },
  geo_amber_tri: { arch: "solar_triad", sec: "#fef08a" },
  geo_magenta_grid: { arch: "domain_matrix", sec: "#fae8ff" },
  geo_green_moon: { arch: "verdant_moon", sec: "#d1fae5" },
  geo_crimson_web: { arch: "crimson_web", sec: "#fee2e2" },
  geo_cyan_hex: { arch: "hex_shield", sec: "#ecfeff" },
  geo_blue_yinyang: { arch: "dual_law", sec: "#dbeafe" },

  // Divine Beast Totems
  beast_tiger: { arch: "beast_tiger", sec: "#fef3c7" },
  beast_phoenix: { arch: "beast_phoenix", sec: "#fde68a" },
  beast_flame_sun: { arch: "fire_hexagram", sec: "#fef08a" },
  beast_dragon: { arch: "beast_dragon", sec: "#f3e8ff" },
  beast_wave_moon: { arch: "beast_wave_moon", sec: "#e0f2fe" },
  beast_eagle: { arch: "beast_eagle", sec: "#d1fae5" },

  // Golden Cosmic & Domain Glyphs
  gold_galaxy: { arch: "galaxy_swirl", sec: "#fffbeb" },
  gold_orbit_rings: { arch: "orbit_astrolabe", sec: "#ffffff" },
  gold_accretion: { arch: "blackhole", sec: "#fef3c7" },
  gold_nova: { arch: "nova_flare", sec: "#ffffff" },
  gold_runic_vortex: { arch: "galaxy_swirl", sec: "#fef9c3" },
  gold_star_flare: { arch: "eight_star", sec: "#ffffff" },
  gold_hex_halo: { arch: "rune_halo", sec: "#fffbeb" },
  gold_constellation: { arch: "constellation", sec: "#ffffff" },
  gold_ribbon_seal: { arch: "knot_crest", sec: "#fffbeb" },
  gold_crystal: { arch: "crystal_reactor", sec: "#ffffff" },
  gold_blackhole: { arch: "blackhole", sec: "#fef08a" },
  gold_rune_shards: { arch: "crystal_reactor", sec: "#fffbeb" },
  gold_coil: { arch: "orbit_astrolabe", sec: "#fef9c3" },
  gold_eight_star: { arch: "eight_star", sec: "#ffffff" },
  gold_metatron: { arch: "metatron", sec: "#fffbeb" },

  // Space-Time & Reality Cores
  st_reality_star: { arch: "scarlet_verdict", sec: "#ffe4e6" },
  st_tesseract: { arch: "tesseract", sec: "#f5d0fe" },
  st_hourglass: { arch: "hourglass", sec: "#fde68a" },
  st_quantum: { arch: "quantum_atom", sec: "#e0f2fe" },

  // Golden Astral / Judgement / Portal VFX
  ast_rings: { arch: "orbit_astrolabe", sec: "#ffffff" },
  ast_six_star: { arch: "arcane_star", sec: "#ffffff" },
  ast_spiral: { arch: "galaxy_swirl", sec: "#fffbeb" },
  ast_shatter: { arch: "nova_flare", sec: "#fffbeb" },
  ast_path: { arch: "constellation", sec: "#ffffff" },
  ast_diamond: { arch: "eight_star", sec: "#ffffff" },
  ast_vortex: { arch: "blackhole", sec: "#fef3c7" },
  ast_portal: { arch: "portal_gate", sec: "#fffbeb" },
  ast_comet: { arch: "comet_strike", sec: "#fffbeb" },
  ast_crescent: { arch: "crescent_ring", sec: "#ffffff" },
  ast_supernova: { arch: "nova_flare", sec: "#ffffff" },
  ast_cube: { arch: "metatron", sec: "#fffbeb" },
};

export function relicVectorMeta(spriteId: string): RelicVectorMeta {
  return RELIC_VECTOR_MAP[spriteId] ?? { arch: "rune_halo", sec: "#ffffff" };
}

export function ptXY(angleDeg: number, r: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [+(120 + r * Math.cos(rad)).toFixed(1), +(120 + r * Math.sin(rad)).toFixed(1)];
}

export function polyPoints(n: number, r: number, off = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = ptXY(off + (i * 360) / n, r);
    pts.push(`${x},${y}`);
  }
  return pts.join(" ");
}

export function starPoints(n: number, ro: number, ri: number, off = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const [x, y] = ptXY(off + (i * 180) / n, i % 2 === 0 ? ro : ri);
    pts.push(`${x},${y}`);
  }
  return pts.join(" ");
}

export function ticksPath(n: number, r1: number, r2: number): string {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i * 360) / n;
    const [x1, y1] = ptXY(a, r1);
    const [x2, y2] = ptXY(a, r2);
    d += `M${x1} ${y1}L${x2} ${y2}`;
  }
  return d;
}

export function chordWebPath(n: number, r: number, step: number): string {
  let d = "";
  for (let i = 0; i < n; i++) {
    const [x1, y1] = ptXY(-90 + (i * 360) / n, r);
    const [x2, y2] = ptXY(-90 + (((i + step) % n) * 360) / n, r);
    d += `M${x1} ${y1}L${x2} ${y2}`;
  }
  return d;
}
