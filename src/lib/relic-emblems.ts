/**
 * Unaltered Relic Emblem Atlas Registry & Context-Aware Matcher.
 *
 * Strictly preserves the user's exact uploaded artwork files inside
 * /public/assets/aistudio/ — zero redrawing, zero altering, zero frames.
 * Rendered via aspect-ratio-preserving CSS crops with mix-blend-mode: screen
 * so black backgrounds melt cleanly away.
 */

export type RelicAnim = "spin" | "spin-slow" | "pulse" | "float" | "breathe";
export type RelicCategory =
  "domain" | "magic" | "seal" | "beast" | "orb" | "element" | "astral" | "guardian" | "spacetime";

export interface RelicSheetDef {
  src: string;
  w: number;
  h: number;
}

export const RELIC_SHEETS = {
  windHero: {
    src: "/assets/aistudio/41bf9a94e14a7c7b4970dbb116eaae1e_365cf1c2.jpg",
    w: 735,
    h: 1057,
  },
  waterHero: {
    src: "/assets/aistudio/998a24f7ada33358a56eae4dc60d35fe_4c88d694.jpg",
    w: 735,
    h: 1057,
  },
  balanceSet: {
    src: "/assets/aistudio/b6434437ffd742ffc45110f5e51f5d7d_5403cefd.jpg",
    w: 736,
    h: 1104,
  },
  handSeals: {
    src: "/assets/aistudio/65809cd873958b1c3fb53b681b95ffe4_a236319c.jpg",
    w: 735,
    h: 570,
  },
  orbs: { src: "/assets/aistudio/a8fdb0110ea1da052d9764110afa0d49_baded8f1.jpg", w: 736, h: 952 },
  occult: {
    src: "/assets/aistudio/3a426abd8a0465f5b9507d5d193f7486_84a809a4.jpg",
    w: 736,
    h: 1308,
  },
  elements: {
    src: "/assets/aistudio/ebdea245ee4678c5d67d8a8997685006__2__fc6def6a.jpg",
    w: 735,
    h: 453,
  },
  circles: {
    src: "/assets/aistudio/87d59f357fda464668f0ca2fe6eb8d1e_60de4c54.jpg",
    w: 736,
    h: 736,
  },
  beasts: { src: "/assets/aistudio/b676837189a69e1a1e4bebc21b7502f7_3f9dbad0.jpg", w: 736, h: 718 },
  goldCosmic: {
    src: "/assets/aistudio/afe2ea9e221434794863a2dd23e59aff_702ff12b.jpg",
    w: 736,
    h: 984,
  },
  spacetime: {
    src: "/assets/aistudio/9a533d4b0a031077450f26d09a94ea63_45bd6bef.jpg",
    w: 736,
    h: 874,
  },
  goldAstral: {
    src: "/assets/aistudio/e4878922fdb1e216067663329cbf7f1d_d4acd8f5.jpg",
    w: 736,
    h: 984,
  },
} as const satisfies Record<string, RelicSheetDef>;

export type RelicSheetKey = keyof typeof RELIC_SHEETS;

export interface RelicSprite {
  id: string;
  label: string;
  sheet: RelicSheetKey;
  cx: number;
  cy: number;
  d: number;
  glow: string;
  anim: RelicAnim;
  category: RelicCategory;
}

const mk = (
  id: string,
  label: string,
  sheet: RelicSheetKey,
  cx: number,
  cy: number,
  d: number,
  glow: string,
  anim: RelicAnim,
  category: RelicCategory,
): RelicSprite => ({ id, label, sheet, cx, cy, d, glow, anim, category });

export const RELIC_SPRITES: readonly RelicSprite[] = [
  // Guardian Hero Crests
  mk(
    "wind_guardian_crest",
    "Wind Guardian Crest",
    "windHero",
    368,
    580,
    660,
    "#4ade80",
    "float",
    "guardian",
  ),
  mk(
    "water_guardian_crest",
    "Water Guardian Crest",
    "waterHero",
    368,
    560,
    660,
    "#38bdf8",
    "pulse",
    "guardian",
  ),

  // Balance & Sovereign Magic Circles
  mk(
    "seal_teal_hex",
    "Aether Hex Circle",
    "balanceSet",
    185,
    270,
    290,
    "#2dd4bf",
    "spin-slow",
    "magic",
  ),
  mk(
    "seal_violet_lotus",
    "Lotus Domain Mandala",
    "balanceSet",
    553,
    270,
    290,
    "#c084fc",
    "spin-slow",
    "domain",
  ),
  mk(
    "seal_balance_yinyang",
    "Balance Sovereign Circle",
    "balanceSet",
    368,
    560,
    410,
    "#60a5fa",
    "spin-slow",
    "domain",
  ),
  mk(
    "seal_fire_hex",
    "Crimson Fire Hexagram",
    "balanceSet",
    185,
    862,
    290,
    "#ef4444",
    "spin-slow",
    "magic",
  ),
  mk(
    "seal_blue_arcane",
    "Arcane Star Circle",
    "balanceSet",
    553,
    862,
    290,
    "#3b82f6",
    "spin-slow",
    "magic",
  ),

  // Hand Seals (Casts & Domain Expansions)
  mk("hand_wind", "Gale Hand Seal", "handSeals", 104, 100, 156, "#2dd4bf", "pulse", "seal"),
  mk("hand_nature", "Vitality Hand Seal", "handSeals", 280, 100, 156, "#4ade80", "pulse", "seal"),
  mk("hand_water", "Tide Clash Seal", "handSeals", 456, 100, 156, "#38bdf8", "pulse", "seal"),
  mk("hand_blood", "Blood Bind Seal", "handSeals", 632, 100, 156, "#ec4899", "pulse", "seal"),
  mk("hand_barrier", "Aegis Barrier Seal", "handSeals", 104, 268, 156, "#22d3ee", "pulse", "seal"),
  mk("hand_lightning", "Flash Aim Seal", "handSeals", 280, 268, 156, "#818cf8", "pulse", "seal"),
  mk("hand_light", "Verdict Palm Seal", "handSeals", 456, 268, 156, "#fbbf24", "pulse", "seal"),
  mk("hand_thunder", "Thunder Brace Seal", "handSeals", 632, 268, 156, "#60a5fa", "pulse", "seal"),
  mk("hand_lotus", "Mind Lotus Seal", "handSeals", 104, 436, 156, "#d946ef", "pulse", "seal"),
  mk("hand_earth", "Iron Clasp Seal", "handSeals", 280, 436, 156, "#22c55e", "pulse", "seal"),
  mk("hand_void", "Void Twist Seal", "handSeals", 456, 436, 156, "#a855f7", "pulse", "seal"),
  mk("hand_fire", "Flame Spire Seal", "handSeals", 632, 436, 156, "#f97316", "pulse", "seal"),

  // Elemental & Cosmic Orbs
  mk("orb_light", "Celestial Light Orb", "orbs", 132, 120, 215, "#f8fafc", "spin-slow", "orb"),
  mk("orb_dark", "Void Shadow Vortex", "orbs", 368, 120, 215, "#94a3b8", "spin-slow", "orb"),
  mk("orb_ice", "Frost Tide Sphere", "orbs", 608, 120, 215, "#7dd3fc", "spin-slow", "orb"),
  mk("orb_nature", "Verdant Spiral Orb", "orbs", 132, 355, 215, "#4ade80", "spin-slow", "orb"),
  mk("orb_earth", "Terra Boulder Core", "orbs", 368, 355, 215, "#d97706", "breathe", "orb"),
  mk("orb_fire", "Solar Flame Core", "orbs", 608, 355, 215, "#fb923c", "spin", "orb"),
  mk("orb_lightning", "Storm Surge Core", "orbs", 132, 595, 215, "#38bdf8", "pulse", "orb"),
  mk("orb_flora", "Crimson Thorn Lotus", "orbs", 368, 595, 215, "#f43f5e", "spin-slow", "orb"),
  mk("orb_cosmos", "Cosmic Nebula Core", "orbs", 608, 595, 215, "#c084fc", "spin-slow", "orb"),
  mk("orb_mind", "Silver Mind Mandala", "orbs", 132, 830, 215, "#cbd5e1", "breathe", "orb"),
  mk("orb_blood", "Crimson Blood Vortex", "orbs", 368, 830, 215, "#e11d48", "spin-slow", "orb"),
  mk("orb_psychic", "All-Seeing Psychic Eye", "orbs", 608, 830, 215, "#ec4899", "pulse", "orb"),

  // Occult / Curse / Blood Magic Circles
  mk(
    "magic_blood_eye",
    "Blood Eye Ritual Seal",
    "occult",
    184,
    170,
    300,
    "#ef4444",
    "spin-slow",
    "magic",
  ),
  mk(
    "magic_eldritch_white",
    "Sovereign Eldritch Eye",
    "occult",
    552,
    170,
    300,
    "#e2e8f0",
    "spin-slow",
    "domain",
  ),
  mk(
    "magic_curse_violet",
    "Violet Curse Hexagram",
    "occult",
    184,
    490,
    300,
    "#d946ef",
    "spin-slow",
    "magic",
  ),
  mk(
    "magic_rune_purple",
    "Runic Binding Circle",
    "occult",
    552,
    490,
    300,
    "#a855f7",
    "spin-slow",
    "magic",
  ),
  mk(
    "magic_alchemy_white",
    "Alchemical Law Circle",
    "occult",
    184,
    810,
    300,
    "#f8fafc",
    "spin-slow",
    "domain",
  ),
  mk(
    "magic_crimson_blade",
    "Crimson Demon Ring",
    "occult",
    552,
    810,
    300,
    "#dc2626",
    "spin-slow",
    "magic",
  ),
  mk(
    "magic_scarlet_hex",
    "Scarlet Verdict Star",
    "occult",
    184,
    1130,
    300,
    "#f87171",
    "spin-slow",
    "domain",
  ),
  mk(
    "magic_hell_ring",
    "Abyssal Seal Ring",
    "occult",
    552,
    1130,
    300,
    "#dc2626",
    "spin-slow",
    "magic",
  ),

  // Classic Element Symbols
  mk("elem_fire", "Fire Symbol", "elements", 80, 136, 100, "#f97316", "float", "element"),
  mk("elem_water", "Water Symbol", "elements", 224, 136, 100, "#3b82f6", "float", "element"),
  mk("elem_earth", "Earth Symbol", "elements", 368, 136, 100, "#b45309", "breathe", "element"),
  mk("elem_wind", "Wind Symbol", "elements", 514, 136, 100, "#6ee7b7", "float", "element"),
  mk("elem_ice", "Ice Symbol", "elements", 658, 136, 100, "#bae6fd", "spin-slow", "element"),
  mk("elem_darkness", "Darkness Symbol", "elements", 80, 250, 100, "#7c3aed", "breathe", "element"),
  mk("elem_light", "Light Symbol", "elements", 224, 250, 100, "#fde047", "pulse", "element"),
  mk("elem_thunder", "Thunder Symbol", "elements", 368, 250, 100, "#818cf8", "pulse", "element"),
  mk("elem_nature", "Nature Symbol", "elements", 514, 250, 100, "#4ade80", "float", "element"),
  mk("elem_metal", "Metal Symbol", "elements", 658, 250, 100, "#94a3b8", "breathe", "element"),
  mk("elem_time", "Time Symbol", "elements", 80, 368, 100, "#22d3ee", "pulse", "element"),
  mk("elem_sound", "Sound Symbol", "elements", 224, 368, 100, "#fb923c", "pulse", "element"),
  mk("elem_psychic", "Psychic Symbol", "elements", 368, 368, 100, "#ec4899", "pulse", "element"),
  mk("elem_fairy", "Fairy Symbol", "elements", 514, 368, 100, "#f9a8d4", "float", "element"),
  mk("elem_spirit", "Spirit Symbol", "elements", 658, 368, 100, "#cbd5e1", "float", "element"),

  // Geometric Magic Circles
  mk(
    "geo_astrolabe",
    "Celestial Astrolabe",
    "circles",
    124,
    122,
    230,
    "#67e8f9",
    "spin-slow",
    "domain",
  ),
  mk("geo_chaos", "Chaos Sigil Wheel", "circles", 368, 122, 230, "#4ade80", "spin-slow", "magic"),
  mk(
    "geo_gold_knot",
    "Golden Knot Crest",
    "circles",
    612,
    122,
    230,
    "#fde68a",
    "spin-slow",
    "domain",
  ),
  mk(
    "geo_amber_tri",
    "Solar Triad Seal",
    "circles",
    124,
    368,
    230,
    "#fb923c",
    "spin-slow",
    "magic",
  ),
  mk(
    "geo_magenta_grid",
    "Domain Matrix Circle",
    "circles",
    368,
    368,
    230,
    "#e879f9",
    "spin-slow",
    "domain",
  ),
  mk(
    "geo_green_moon",
    "Verdant Moon Circle",
    "circles",
    612,
    368,
    230,
    "#34d399",
    "spin-slow",
    "magic",
  ),
  mk(
    "geo_crimson_web",
    "Crimson Web Domain",
    "circles",
    124,
    614,
    230,
    "#f87171",
    "spin-slow",
    "domain",
  ),
  mk(
    "geo_cyan_hex",
    "Hex Shield Matrix",
    "circles",
    368,
    614,
    230,
    "#22d3ee",
    "spin-slow",
    "magic",
  ),
  mk(
    "geo_blue_yinyang",
    "Dual Law Balance",
    "circles",
    612,
    614,
    230,
    "#60a5fa",
    "spin-slow",
    "domain",
  ),

  // Divine Beast Totems
  mk("beast_tiger", "Golden Tiger Totem", "beasts", 168, 180, 215, "#fbbf24", "float", "beast"),
  mk("beast_phoenix", "Silver Phoenix Totem", "beasts", 368, 224, 205, "#e2e8f0", "float", "beast"),
  mk(
    "beast_flame_sun",
    "Crimson Flame Crest",
    "beasts",
    616,
    155,
    205,
    "#ef4444",
    "pulse",
    "beast",
  ),
  mk("beast_dragon", "Violet Dragon Totem", "beasts", 162, 540, 265, "#a855f7", "float", "beast"),
  mk("beast_wave_moon", "Wave Moon Crest", "beasts", 406, 558, 200, "#60a5fa", "float", "beast"),
  mk("beast_eagle", "Emerald Eagle Totem", "beasts", 622, 412, 215, "#4ade80", "float", "beast"),

  // Golden Cosmic & Domain Glyphs
  mk(
    "gold_galaxy",
    "Golden Galaxy Swirl",
    "goldCosmic",
    132,
    100,
    185,
    "#fcd34d",
    "spin",
    "astral",
  ),
  mk(
    "gold_orbit_rings",
    "Orbital Astrolabe",
    "goldCosmic",
    368,
    100,
    185,
    "#fde68a",
    "spin-slow",
    "astral",
  ),
  mk(
    "gold_accretion",
    "Runic Accretion Disk",
    "goldCosmic",
    608,
    100,
    185,
    "#fbbf24",
    "spin-slow",
    "astral",
  ),
  mk("gold_nova", "Starburst Nova", "goldCosmic", 132, 290, 185, "#fde047", "pulse", "astral"),
  mk(
    "gold_runic_vortex",
    "Golden Rune Vortex",
    "goldCosmic",
    368,
    290,
    185,
    "#fbbf24",
    "spin",
    "astral",
  ),
  mk(
    "gold_star_flare",
    "Radiant Star Sigil",
    "goldCosmic",
    608,
    290,
    185,
    "#fef08a",
    "pulse",
    "astral",
  ),
  mk(
    "gold_hex_halo",
    "Judgement Rune Halo",
    "goldCosmic",
    132,
    485,
    185,
    "#fbbf24",
    "spin-slow",
    "domain",
  ),
  mk(
    "gold_constellation",
    "Constellation Sigil",
    "goldCosmic",
    368,
    485,
    185,
    "#fde68a",
    "breathe",
    "astral",
  ),
  mk(
    "gold_ribbon_seal",
    "Solar Ribbon Seal",
    "goldCosmic",
    608,
    485,
    185,
    "#fcd34d",
    "float",
    "astral",
  ),
  mk("gold_crystal", "Crystal Reactor", "goldCosmic", 132, 680, 185, "#fde047", "pulse", "astral"),
  mk(
    "gold_blackhole",
    "Event Horizon Spiral",
    "goldCosmic",
    368,
    680,
    185,
    "#f59e0b",
    "spin",
    "astral",
  ),
  mk(
    "gold_rune_shards",
    "Runic Shard Array",
    "goldCosmic",
    608,
    680,
    185,
    "#fde68a",
    "float",
    "astral",
  ),
  mk(
    "gold_coil",
    "Orbital Coil Sigil",
    "goldCosmic",
    132,
    880,
    185,
    "#fcd34d",
    "spin-slow",
    "astral",
  ),
  mk(
    "gold_eight_star",
    "Celestial Eight Star",
    "goldCosmic",
    368,
    880,
    185,
    "#fef08a",
    "spin-slow",
    "astral",
  ),
  mk(
    "gold_metatron",
    "Sacred Metatron Cube",
    "goldCosmic",
    608,
    880,
    185,
    "#fde047",
    "spin-slow",
    "domain",
  ),

  // Space-Time & Reality Cores
  mk(
    "st_reality_star",
    "Reality Fracture Star",
    "spacetime",
    562,
    162,
    280,
    "#fb7185",
    "spin-slow",
    "spacetime",
  ),
  mk(
    "st_tesseract",
    "Spatial Tesseract",
    "spacetime",
    218,
    355,
    230,
    "#c084fc",
    "float",
    "spacetime",
  ),
  mk(
    "st_hourglass",
    "Chrono Hourglass",
    "spacetime",
    508,
    515,
    295,
    "#e2e8f0",
    "pulse",
    "spacetime",
  ),
  mk(
    "st_quantum",
    "Quantum Atom Core",
    "spacetime",
    240,
    725,
    295,
    "#38bdf8",
    "spin-slow",
    "spacetime",
  ),

  // Golden Astral / Judgement / Portal VFX
  mk(
    "ast_rings",
    "Triple Sovereign Rings",
    "goldAstral",
    132,
    128,
    215,
    "#fde68a",
    "spin-slow",
    "astral",
  ),
  mk(
    "ast_six_star",
    "Judgement Star Flare",
    "goldAstral",
    368,
    128,
    215,
    "#fef08a",
    "pulse",
    "astral",
  ),
  mk("ast_spiral", "Astral Rune Spiral", "goldAstral", 608, 128, 215, "#fcd34d", "spin", "astral"),
  mk(
    "ast_shatter",
    "Prism Reality Shatter",
    "goldAstral",
    132,
    370,
    215,
    "#fbbf24",
    "pulse",
    "spacetime",
  ),
  mk("ast_path", "Golden Astral Path", "goldAstral", 368, 370, 215, "#fde68a", "breathe", "astral"),
  mk(
    "ast_diamond",
    "Sacred Diamond Flare",
    "goldAstral",
    608,
    370,
    215,
    "#fef08a",
    "pulse",
    "astral",
  ),
  mk("ast_vortex", "Core Singularity", "goldAstral", 132, 616, 215, "#f59e0b", "spin", "astral"),
  mk(
    "ast_portal",
    "Dimensional Gate",
    "goldAstral",
    368,
    616,
    215,
    "#fcd34d",
    "spin-slow",
    "domain",
  ),
  mk("ast_comet", "Solar Comet Strike", "goldAstral", 608, 616, 215, "#fbbf24", "float", "astral"),
  mk(
    "ast_crescent",
    "Celestial Crescent Ring",
    "goldAstral",
    132,
    862,
    215,
    "#fde68a",
    "spin-slow",
    "astral",
  ),
  mk("ast_supernova", "Supernova Bloom", "goldAstral", 368, 862, 215, "#fef08a", "pulse", "astral"),
  mk(
    "ast_cube",
    "Golden Tesseract Cube",
    "goldAstral",
    608,
    862,
    215,
    "#fbbf24",
    "spin-slow",
    "domain",
  ),
];

const BY_ID = new Map<string, RelicSprite>(RELIC_SPRITES.map((s) => [s.id, s]));

export function relicSpriteById(id: string): RelicSprite | undefined {
  return BY_ID.get(id);
}

/** Exact aspect-ratio-preserving CSS placement inside a square frameless viewport. */
export function relicCropStyle(sprite: RelicSprite): {
  src: string;
  width: string;
  height: string;
  left: string;
  top: string;
} {
  const sheet = RELIC_SHEETS[sprite.sheet];
  return {
    src: sheet.src,
    width: `${((sheet.w / sprite.d) * 100).toFixed(3)}%`,
    height: `${((sheet.h / sprite.d) * 100).toFixed(3)}%`,
    left: `${((0.5 - sprite.cx / sprite.d) * 100).toFixed(3)}%`,
    top: `${((0.5 - sprite.cy / sprite.d) * 100).toFixed(3)}%`,
  };
}

/** Context-aware matching rules reading BOTH ability name and explanation. */
const CONTEXT_RULES: ReadonlyArray<[RegExp, string]> = [
  // Signature Mythics & Guardians
  [/\bsky\s+guardian\b/i, "geo_astrolabe"],
  [/\bwind\s+guardian\b|\bgale\s+warden\b/i, "wind_guardian_crest"],
  [/\bwater\s+guardian\b|\baqua\s+guardian\b|\bvelonda\b/i, "water_guardian_crest"],
  [/\baether\s+dominion\b|\baether\s+sovereignty\b|\bbalance\s+requiem\b/i, "gold_metatron"],
  [/\bathena'?s\s+judgement\b|\bjudicium\s+aureum\b|\bgolden\s+court\b/i, "gold_hex_halo"],
  [/\blex\s+ultima\b|\bverdict\b|\babsolution\s+light\b|\bscales\s+of\s+ruin\b/i, "ast_six_star"],
  [/\bomni[- ]?ergon\b|\benergy\s+(absorb|convert|store)\b/i, "st_quantum"],
  [/\bqahr\s+al[- ]?wujud\b|\bcommand\b|\bauthority\b/i, "magic_scarlet_hex"],

  // Domain Expansions, Portals & Reality Bending
  [/\bdomain\s+expansion\b|\bdomain\b|\bterritory\b|\breality\s+marble\b/i, "geo_magenta_grid"],
  [
    /\breality\s+bend|\breality\s+fracture|\bprism\s+reality|\bshatter\s+reality/i,
    "st_reality_star",
  ],
  [/\bportal\b|\bgate\b|\brift\b|\bdimension|\bwarp\b/i, "ast_portal"],
  [/\bspatial\b|\bspace\b|\btesseract\b|\bcube\b/i, "st_tesseract"],
  [/\btime\b|\bchrono\b|\btempo\b|\bhourglass\b|\bstop\s+time\b/i, "st_hourglass"],
  [/\bconstellation\b|\bstar\s*forge\b|\bcelestial\b|\bastrolog/i, "gold_constellation"],
  [/\bgalaxy\b|\bnebula\b|\bcosmos\b|\bcosmic\b/i, "gold_galaxy"],
  [/\bblack\s*hole\b|\bsingularity\b|\bevent\s+horizon\b|\bgravity\b/i, "gold_blackhole"],
  [/\bsupernova\b|\bnova\b/i, "ast_supernova"],
  [/\bcomet\b|\bmeteor\b/i, "ast_comet"],
  [/\balchem|\btransmut|\blaw\s+circle\b/i, "magic_alchemy_white"],
  [/\bbalance\b|\byin[- ]?yang\b|\bharmony\b/i, "seal_balance_yinyang"],

  // Hand Seals & Barrier / Binding Casts
  [/\bhand\s*seal\b|\bmudra\b|\bcast\s+seal\b/i, "hand_wind"],
  [
    /\bforce\s*field\b|\baegis\b|\bbarrier\b|\bshield\b|\bsafehouse\s+dome\b|\bprism\s+wall\b/i,
    "geo_cyan_hex",
  ],
  [/\bvoid[- ]?lace\b|\bbind\b|\brestraint\b|\bchain\b/i, "magic_rune_purple"],
  [/\bseal\b|\bsigil\b|\bward\b|\bhex\b/i, "magic_curse_violet"],

  // Divine Beasts & Totems (prioritized above generic color adjectives like crimson)
  [/\bdragon\b|\bdraconic\b|\bwyrm\b/i, "beast_dragon"],
  [/\bphoenix\b|\bcrane\b|\bimmortal\s+bird\b/i, "beast_phoenix"],
  [/\beagle\b|\bgaruda\b|\bhawk\b|\bfalcon\b|\bgriffin\b|\bwing/i, "beast_eagle"],
  [/\btiger\b|\blion\b|\bleopard\b|\bpanther\b|\bfang\b|\bbeast\b/i, "beast_tiger"],
  [/\bwhale\b|\bleviathan\b|\bshark\b|\bwave\b/i, "beast_wave_moon"],

  // Occult, Curse, Demonic & Blood Arts
  [
    /\bblood\s+curse\b|\bblood\s+art\b|\bhemom|\bblood\s+magic\b|\bblood\s+eye\b/i,
    "magic_blood_eye",
  ],
  [/\bblood\b|\bcrimson\b|\bvampir/i, "orb_blood"],
  [/\bcurse\b|\bhex\b|\bforbidden\b/i, "magic_curse_violet"],
  [/\bdemon|\bdiablo\b|\bhell|\babyss|\beldritch\b/i, "magic_crimson_blade"],
  [/\bchaos\b|\bentropy\b|\bdisorder\b/i, "geo_chaos"],
  [/\bvoid\b|\berasure\b|\bphase\b|\babsence\b/i, "orb_dark"],

  // Mind, Dream, Spirit, Psychic & Sound
  [/\bpsychic\b|\btelepath|\bhypno|\bvision\b|\ball[- ]?seeing\b/i, "orb_psychic"],
  [/\bmind\b|\bdream\b|\bmemory\b|\billusion\b|\blotus\b/i, "seal_violet_lotus"],
  [/\bspirit\b|\bsoul\b|\bghost\b|\bphantom\b|\bastral\b/i, "elem_spirit"],
  [/\bsound\b|\becho\b|\bresonance\b|\bsonic\b|\brhythm\b/i, "elem_sound"],

  // Core Elements
  [/\bblue\s+flame\b|\barcane\s+fire\b/i, "seal_blue_arcane"],
  [/\bfire\b|\bflame\b|\bpyro\b|\binferno\b|\bember\b|\bscorched\b|\bsolar\b/i, "orb_fire"],
  [/\bice\b|\bcryo\b|\bfrost\b|\bsnow\b|\bglacial\b/i, "orb_ice"],
  [/\bwater\b|\bhydro\b|\baqua\b|\btide\b|\brain\b/i, "water_guardian_crest"],
  [/\bwind\b|\bgale\b|\bair\b|\baero\b|\bbreeze\b|\btempest\b/i, "wind_guardian_crest"],
  [/\blightning\b|\belectro\b|\bthunder\b|\bastrapo\b|\bvolt\b|\bstorm\b/i, "orb_lightning"],
  [/\bearth\b|\bgeo\b|\bstone\b|\bquake\b|\bterrain\b|\bground\b/i, "orb_earth"],
  [/\bnature\b|\bflora\b|\bplant\b|\bwood\b|\bvine\b|\bpoison\b|\bvenom\b|\bspore\b/i, "orb_flora"],
  [/\bmetal\b|\bsteel\b|\biron\b|\bblade\b|\bsword\b/i, "elem_metal"],
  [/\bshadow\b|\bdark|\bumbr|\bnight\b|\beclipse\b/i, "orb_dark"],
  [/\bmoon\b|\blunar\b|\bcrescent\b/i, "ast_crescent"],
  [/\bsun\b|\bsolar\b|\bradiant\b|\blight\b|\bglow\b/i, "orb_light"],
  [/\bfairy\b|\bhealing\b|\brecover|\bregen|\bmend\b/i, "elem_fairy"],
  [/\baether\b/i, "seal_teal_hex"],
];

/** Deterministic fallback across rich magic/element glyphs so every ability gets a distinct look. */
const BRANCH_DEFAULTS: Record<string, string> = {
  aether: "gold_metatron",
  judgement: "gold_hex_halo",
  sun: "orb_fire",
  moon: "ast_crescent",
  balance: "seal_balance_yinyang",
  time: "st_hourglass",
  order: "geo_astrolabe",
  chaos: "geo_chaos",
  mind: "seal_violet_lotus",
  space: "st_tesseract",
  curse: "magic_curse_violet",
  reality: "st_reality_star",
  domain: "geo_magenta_grid",
  guardian: "wind_guardian_crest",
  fire: "seal_fire_hex",
  water: "water_guardian_crest",
  earth: "orb_earth",
  air: "wind_guardian_crest",
  lightning: "orb_lightning",
  light: "ast_diamond",
  shadow: "orb_dark",
  life: "orb_nature",
  beast: "beast_tiger",
  venom: "orb_flora",
  blood: "magic_blood_eye",
  arcane: "seal_blue_arcane",
  energy: "st_quantum",
  resonance: "elem_sound",
  assassin: "hand_void",
  soldier: "hand_thunder",
  blade: "magic_crimson_blade",
  seal: "hand_barrier",
  tech: "geo_cyan_hex",
};

/** Resolves the best unaltered Relic sprite matching an ability's name, explanation, and branch. */
export function resolveRelicEmblem(
  name: string,
  description?: string | null,
  branchId?: string | null,
): RelicSprite | null {
  const cleanName = (name || "").trim();
  const full = `${cleanName} ${description ?? ""}`;
  for (const [re, id] of CONTEXT_RULES) {
    if (re.test(cleanName)) {
      return BY_ID.get(id) ?? null;
    }
  }
  for (const [re, id] of CONTEXT_RULES) {
    if (re.test(full)) {
      return BY_ID.get(id) ?? null;
    }
  }
  if (branchId && BRANCH_DEFAULTS[branchId]) {
    return BY_ID.get(BRANCH_DEFAULTS[branchId]) ?? null;
  }
  return null;
}

/** Category check for high-priority magical / domain / guardian emblems shown automatically in Nexus. */
export function isMajorRelicMatch(
  sprite: RelicSprite | null,
  name: string,
  description?: string | null,
): boolean {
  if (!sprite) return false;
  if (
    sprite.category === "domain" ||
    sprite.category === "magic" ||
    sprite.category === "seal" ||
    sprite.category === "spacetime" ||
    sprite.category === "astral" ||
    sprite.category === "guardian"
  ) {
    return true;
  }
  return /\b(domain|magic|circle|seal|ritual|guardian|aether|judgement|cosmic|void|portal|hand seal)\b/i.test(
    `${name} ${description ?? ""}`,
  );
}
