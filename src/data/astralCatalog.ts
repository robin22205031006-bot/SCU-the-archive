import codexCanon from "@/generated/codex-canon.json";
import {
  ASTRAL_EMBLEMS,
  type AstralCategory,
  type AstralEmblemConfig,
  type AstralEmblemId,
  type AstralPaletteId,
} from "@/data/astralEmblems";

export interface AstralAbilityEntry {
  id: string;
  name: string;
  kind: "group" | "leaf" | "blueprint";
  branch: string;
  parentName?: string;
  tier: string;
  desc: string;
  holders: readonly string[];
  baseShapeId: AstralEmblemId;
  category: AstralCategory;
  defaultPalette: Exclude<AstralPaletteId, "custom">;
  defaultPrimary: string;
  defaultSecondary: string;
  blueprintConfig: AstralEmblemConfig;
}

const BY_ID = new Map<AstralEmblemId, AstralEmblemConfig>(ASTRAL_EMBLEMS.map((e) => [e.id, e]));

const SHAPE_IDS: readonly AstralEmblemId[] = ASTRAL_EMBLEMS.map((e) => e.id);

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Word-boundary shape matcher matching codex/bridge-astral.js. */
export function pickAstralShapeForAbility(
  name: string,
  desc: string,
  branch: string,
): AstralEmblemId {
  const primary = `${name} ${branch}`.toLowerCase();
  const full = `${primary} ${desc}`.toLowerCase();
  if (/\bsky\s+guardian\b/.test(primary)) return "star_atom_lattice";
  if (/\bwind\s+guardian\b|\bgale\s+warden\b/.test(primary)) return "runic_ribbon_stream";
  if (/\b(judicium|judgement|judgment|verdict|aureum|court|truth)\b/.test(primary))
    return "square_starburst_seal";
  if (/\b(tesseract|metatron|hypercube)\b/.test(full)) return "geometric_tesseract_cube";
  if (/\b(cube|architect|box)\b/.test(primary)) return "isometric_rune_cube";
  if (/\b(black hole|singularity|event horizon|shadow step|void core)\b/.test(primary))
    return "dark_core_singularity";
  if (/\b(portal|gate|dimension|rift|warp|teleport)\b/.test(primary))
    return "perspective_portal_vortex";
  if (/\b(tornado|cyclone|whirlwind|helix|tempest|funnel)\b/.test(primary))
    return "helix_tornado_vortex";
  if (/\b(twin|dual|binary|mirror)\b/.test(primary)) return "twin_comet_spiral";
  if (/\b(galaxy|cosmos|cosmic|nebula|universe)\b/.test(primary)) return "core_galaxy_spiral";
  if (/\b(elliptic\w*|disk|accretion|orbit\w*)\b/.test(primary)) return "elliptical_galaxy_ring";
  if (/\b(spiral|vortex|swirl|maelstrom|drain|siphon)\b/.test(primary)) return "swirling_vortex";
  if (/\b(comet|meteor|fireball|redflare)\b/.test(primary)) return "comet_meteor_orb";
  if (/\b(bloodmoon|crescent|moon|lunar|scythe|eclipse)\b/.test(primary))
    return "crescent_rune_arc";
  if (/\b(shatter|prism|glass|fracture|sever)\b/.test(primary)) return "shattered_prism_shards";
  if (/\b(crystal|ice|frost|cryo\w*|diamond|glacier|gem)\b/.test(primary))
    return "crystal_cluster_arc";
  if (/\b(shard|tablet|stone|monolith|blade|sword|dagger)\b/.test(primary))
    return "floating_rune_shards";
  if (/\b(ribbon|stream|path|river|flow|wind|gale|breeze|zephyr)\b/.test(primary))
    return "runic_ribbon_stream";
  if (/\b(tail|trail|whip|lash|chain)\b/.test(primary)) return "tailed_sigil_circle";
  if (/\b(constellation|mind|psychic|telepath\w*|dream|web|network)\b/.test(primary))
    return "constellation_network";
  if (/\b(shockwave|boom|blast|burst|pulse|wave|quake|thunder)\b/.test(primary))
    return "shockwave_ring_burst";
  if (/\b(impact|crash|slash|jagged|lightning|bolt|spark)\b/.test(primary))
    return "jagged_impact_burst";
  if (/\b(aether|atom|quantum|particle|energy|nuclear|matrix)\b/.test(primary))
    return "atomic_rune_rings";
  if (/\b(lattice|celestial)\b/.test(primary)) return "star_atom_lattice";
  if (/\b(octagon|shield|barrier|aegis|ward|seal|law|domain)\b/.test(primary))
    return "octagonal_rune_seal";
  if (/\b(compass|north|guide|starburst)\b/.test(primary)) return "compass_starburst";
  if (/\b(star|light|holy|radiant|ray|nova|sun|solar)\b/.test(primary))
    return "six_point_radiance_star";
  if (/\b(shadow|dark|void|pull|gravity)\b/.test(primary)) return "deep_inward_vortex";
  if (/\b(ring|chrono|time|clock|halo|aura)\b/.test(primary)) return "orbital_rune_rings";
  return SHAPE_IDS[hashStr(`${name}|${branch}`) % SHAPE_IDS.length]!;
}

/** Element-authentic default color palette matching codex/bridge-astral.js. */
export function pickAstralPaletteForAbility(
  name: string,
  desc: string,
  branch: string,
): { palette: Exclude<AstralPaletteId, "custom">; primary: string; secondary: string } {
  const primaryText = `${name} ${branch}`.toLowerCase();
  const full = `${primaryText} ${desc}`.toLowerCase();

  if (/\bsky\s+guardian\b/.test(primaryText))
    return { palette: "draconic-flame", primary: "#38bdf8", secondary: "#bae6fd" };
  if (/\bwind\s+guardian\b|\bgale\s+warden\b/.test(primaryText))
    return { palette: "aerokinesis-green", primary: "#00ff88", secondary: "#a8ffcf" };
  if (
    /\b(judicium|judgement|judgment|verdict|aureum|athena|golden court|solar|sun|light|holy|mercy|lex ultima)\b/.test(
      primaryText,
    )
  )
    return { palette: "solar-gold", primary: "#f5c55c", secondary: "#ffe9a8" };
  if (
    /\b(red lightning|demonic lightning|crimson bolt)\b/.test(full) ||
    /\bkhalid\b/.test(primaryText)
  )
    return { palette: "red-lightning", primary: "#ff2a2a", secondary: "#ffffff" };
  if (
    /\b(blood|bloodmoon|crimson|scarlet|hemato\w*|hemok\w*|redflare|bleed|vampir\w*)\b/.test(
      primaryText,
    )
  )
    return { palette: "blood-crimson", primary: "#ff1e42", secondary: "#ff6b6b" };
  if (/\b(blue flame|duskmoor|draconic|azure flame|spirit flame)\b/.test(full))
    return { palette: "draconic-flame", primary: "#38bdf8", secondary: "#1d4ed8" };
  if (
    /\b(frost|ice|cryo\w*|water|hydro\w*|aqua|tide|ocean|glacier|blizzard|snow)\b/.test(primaryText)
  )
    return { palette: "aqua-blue", primary: "#00d4ff", secondary: "#0066ff" };
  if (
    /\b(wind|aero\w*|gale|zephyr|tornado|cyclone|air|breeze|nature|flora|forest|vine|leaf|life|heal\w*|emerald)\b/.test(
      primaryText,
    )
  )
    return { palette: "aerokinesis-green", primary: "#00ff88", secondary: "#a8ffcf" };
  if (
    /\b(aether|xinea|nyxia|psychic|telekin\w*|cosmic|magic|rune|hex|mind|dream|illusion|lotus)\b/.test(
      primaryText,
    )
  )
    return { palette: "aether-purple", primary: "#a855f7", secondary: "#f0abfc" };
  if (
    /\b(void|shadow|dark|darkness|abyss\w*|curse\w*|eclipse|umbral|death|necrom\w*|demon\w*|night|stealth)\b/.test(
      primaryText,
    )
  )
    return { palette: "void-shadow", primary: "#7c3aed", secondary: "#a78bfa" };
  if (/\b(fire|flame|pyro\w*|inferno|magma|lava|ember|scorch|heat|flare)\b/.test(primaryText))
    return { palette: "blood-crimson", primary: "#ff6b1a", secondary: "#ffd166" };
  if (/\b(lightning|thunder|storm|volt\w*|electro\w*|shock|tempest|spark)\b/.test(primaryText))
    return { palette: "draconic-flame", primary: "#38bdf8", secondary: "#e0f2fe" };
  if (/\b(blood|crimson|scarlet)\b/.test(full))
    return { palette: "blood-crimson", primary: "#ff1e42", secondary: "#ff6b6b" };
  if (/\b(water|frost|ice|cryo\w*)\b/.test(full))
    return { palette: "aqua-blue", primary: "#00d4ff", secondary: "#0066ff" };
  if (/\b(wind|gale|nature|flora)\b/.test(full))
    return { palette: "aerokinesis-green", primary: "#00ff88", secondary: "#a8ffcf" };
  if (/\b(void|shadow|dark|abyss\w*)\b/.test(full))
    return { palette: "void-shadow", primary: "#7c3aed", secondary: "#a78bfa" };
  return { palette: "solar-gold", primary: "#f5c55c", secondary: "#ffe9a8" };
}

type CanonGroup = {
  name: string;
  branch?: string;
  tier?: string;
  desc?: string;
  holders?: string[];
  leaves?: string[];
};

const canonGroups = (codexCanon.groups ?? []) as CanonGroup[];

/** All 106 canon ability groups transformed into live Astral & VFX emblems. */
export const ASTRAL_GROUP_ABILITIES: readonly AstralAbilityEntry[] = canonGroups.map((g, gi) => {
  const branch = g.branch ?? "Arcane";
  const desc = g.desc ?? "";
  const baseShapeId = pickAstralShapeForAbility(g.name, desc, branch);
  const blueprintConfig = BY_ID.get(baseShapeId) ?? ASTRAL_EMBLEMS[0]!;
  const col = pickAstralPaletteForAbility(g.name, desc, branch);
  return {
    id: `grp-${gi}-${slug(g.name)}`,
    name: g.name,
    kind: "group" as const,
    branch,
    tier: g.tier ?? "Canon",
    desc: desc || `${branch} ability rendered in the luminous Astral & VFX style.`,
    holders: g.holders ?? [],
    baseShapeId,
    category: blueprintConfig.category,
    defaultPalette: col.palette,
    defaultPrimary: col.primary,
    defaultSecondary: col.secondary,
    blueprintConfig,
  };
});

/** All 106 canon groups + all 281 sub-ability leaves (387 total Astral & VFX emblems). */
export const ASTRAL_ALL_ABILITIES: readonly AstralAbilityEntry[] = canonGroups.flatMap((g, gi) => {
  const branch = g.branch ?? "Arcane";
  const desc = g.desc ?? "";
  const parentEntry = ASTRAL_GROUP_ABILITIES[gi]!;
  const leaves: AstralAbilityEntry[] = (g.leaves ?? []).map((leafName, li) => {
    const baseShapeId = pickAstralShapeForAbility(leafName, desc, branch);
    const blueprintConfig = BY_ID.get(baseShapeId) ?? ASTRAL_EMBLEMS[0]!;
    const col = pickAstralPaletteForAbility(leafName, desc, branch);
    return {
      id: `leaf-${gi}-${li}-${slug(leafName)}`,
      name: leafName,
      kind: "leaf" as const,
      branch,
      parentName: g.name,
      tier: g.tier ?? "Canon",
      desc: desc ? `${g.name} technique — ${desc}` : `Technique within ${g.name} (${branch}).`,
      holders: g.holders ?? [],
      baseShapeId,
      category: blueprintConfig.category,
      defaultPalette: col.palette,
      defaultPrimary: col.primary,
      defaultSecondary: col.secondary,
      blueprintConfig,
    };
  });
  return [parentEntry, ...leaves];
});

/** Original 27 golden reference blueprints wrapped as AstralAbilityEntry items. */
export const ASTRAL_BLUEPRINT_ENTRIES: readonly AstralAbilityEntry[] = ASTRAL_EMBLEMS.map((e) => ({
  id: e.id,
  name: e.name,
  kind: "blueprint" as const,
  branch: `Sheet ${e.sheet}`,
  tier: `Slot #${String(e.slot).padStart(2, "0")}`,
  desc: e.description,
  holders: [],
  baseShapeId: e.id,
  category: e.category,
  defaultPalette: "solar-gold" as const,
  defaultPrimary: "#f5c55c",
  defaultSecondary: "#ffe9a8",
  blueprintConfig: e,
}));

export const ASTRAL_BRANCH_OPTIONS: readonly string[] = [
  ...new Set(ASTRAL_GROUP_ABILITIES.map((a) => a.branch)),
].sort((a, b) => a.localeCompare(b));
