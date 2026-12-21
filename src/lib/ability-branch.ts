import { codexCanon } from "@/lib/codex-canon";
import { resolveAbilityAliasPure } from "@/lib/ability-rank";

/**
 * Shared Codex ability branches (all Codex tree branches plus user-ruled genres
 * Reality Bend and Domain Expansion, and "From the Archive" fallback).
 * Every UI style (Classic, Minimal, Nexus, Manga, and Codex) uses this so sorting,
 * sectors, sub-groups, and group-driven colors stay unified everywhere.
 */
export interface CodexBranchMeta {
  id: string;
  label: string;
  branchTier: "Godly" | "Exceptional" | "Laws" | "Primary" | "Skills" | "Roles";
}

export const CODEX_BRANCHES: readonly CodexBranchMeta[] = [
  { id: "aether", label: "Aether", branchTier: "Godly" },
  { id: "judgement", label: "Judgement", branchTier: "Godly" },
  { id: "sun", label: "Sun", branchTier: "Exceptional" },
  { id: "moon", label: "Moon", branchTier: "Exceptional" },
  { id: "balance", label: "Balance", branchTier: "Exceptional" },
  { id: "time", label: "Time", branchTier: "Exceptional" },
  { id: "order", label: "Order", branchTier: "Laws" },
  { id: "chaos", label: "Chaos", branchTier: "Laws" },
  { id: "mind", label: "Mind and Dream", branchTier: "Laws" },
  { id: "space", label: "Space", branchTier: "Laws" },
  { id: "curse", label: "Curse", branchTier: "Laws" },
  { id: "reality", label: "Reality Bend", branchTier: "Laws" },
  { id: "domain", label: "Domain Expansion", branchTier: "Laws" },
  { id: "guardian", label: "Guardians", branchTier: "Primary" },
  { id: "fire", label: "Fire", branchTier: "Primary" },
  { id: "water", label: "Water", branchTier: "Primary" },
  { id: "earth", label: "Earth", branchTier: "Primary" },
  { id: "air", label: "Air", branchTier: "Primary" },
  { id: "lightning", label: "Lightning", branchTier: "Primary" },
  { id: "light", label: "Light", branchTier: "Primary" },
  { id: "shadow", label: "Shadow", branchTier: "Primary" },
  { id: "life", label: "Life", branchTier: "Primary" },
  { id: "beast", label: "Beast", branchTier: "Primary" },
  { id: "venom", label: "Venom", branchTier: "Primary" },
  { id: "blood", label: "Blood", branchTier: "Primary" },
  { id: "arcane", label: "Arcane", branchTier: "Primary" },
  { id: "energy", label: "Energy", branchTier: "Primary" },
  { id: "resonance", label: "Resonance", branchTier: "Primary" },
  { id: "assassin", label: "Assassin Arts", branchTier: "Skills" },
  { id: "soldier", label: "Soldier Arts", branchTier: "Skills" },
  { id: "blade", label: "Blade Arts", branchTier: "Skills" },
  { id: "seal", label: "Seal Arts", branchTier: "Skills" },
  { id: "tech", label: "Tech and Serum", branchTier: "Skills" },
  { id: "role_command", label: "Command & Team", branchTier: "Roles" },
  { id: "role_story", label: "Story Arc", branchTier: "Roles" },
  { id: "role_align", label: "Alignment", branchTier: "Roles" },
  { id: "role_combat", label: "Combat Roles", branchTier: "Roles" },
  { id: "archive", label: "From the Archive", branchTier: "Skills" },
] as const;

/** Exact Codex branch primary accent colors (inherited by abilities inside each branch). */
export const BRANCH_COLORS: Readonly<Record<string, string>> = {
  aether: "#B79CFF",
  judgement: "#FFC93D",
  sun: "#FF9F1C",
  moon: "#9DB4FF",
  balance: "#5FD6C8",
  time: "#55E6A8",
  order: "#C8D4E8",
  chaos: "#FF5C7A",
  mind: "#F07AD8",
  space: "#6C8CFF",
  curse: "#B03CFF",
  reality: "#DC2626",
  domain: "#F59E0B",
  guardian: "#E6C57A",
  fire: "#FF7A1A",
  water: "#3FB6E8",
  earth: "#B98A55",
  air: "#8EF0DC",
  lightning: "#FFE14A",
  light: "#FFF1A8",
  shadow: "#7A5CD8",
  life: "#6BD96B",
  beast: "#E0A040",
  venom: "#A8E040",
  blood: "#E0263A",
  arcane: "#4FA8FF",
  energy: "#F2F6FF",
  resonance: "#FF8FB8",
  assassin: "#9AA7C7",
  soldier: "#C9A66B",
  blade: "#CBD5E3",
  seal: "#E0B060",
  tech: "#3DD6D0",
  role_command: "#38BDF8",
  role_story: "#22D3EE",
  role_align: "#A855F7",
  role_combat: "#F59E0B",
  archive: "#93B6FF",
};

/** Sub-group accent colors matching Codex's Fire/Flame/Blue flame, Blood Curse, and Demonic tiers. */
const SUB_GROUP_COLORS: Readonly<Record<string, string>> = {
  Fire: "#FF7A1A",
  Flame: "#FF3B1F",
  "Blue flame": "#4FA8FF",
  "Blood Curse": "#E0263A",
  Demonic: "#B03CFF",
  "Cube guardian": "#E6C57A",
};

export interface BranchOverrideEntry {
  branch?: string | undefined;
  sector?: AbilitySector | undefined;
  sub?: string | undefined;
}

let liveBranchOverrides: Record<string, BranchOverrideEntry> = {};

/** Push admin overrides from abilities.ts (avoids circular imports and works in SSR/tests). */
export function setBranchOverrides(map: Record<string, BranchOverrideEntry>) {
  liveBranchOverrides = map ?? {};
}

export function getBranchOverride(
  name: string,
  key?: string | null,
): BranchOverrideEntry | undefined {
  const k1 = key ? normSectorKey(key) : "";
  if (k1 && liveBranchOverrides[k1]) {
    const o = liveBranchOverrides[k1];
    if (o.branch || o.sector || o.sub !== undefined) return o;
  }
  const k2 = normSectorKey(name.replace(/\*$/, ""));
  if (k2 && liveBranchOverrides[k2]) {
    const o = liveBranchOverrides[k2];
    if (o.branch || o.sector || o.sub !== undefined) return o;
  }
  return undefined;
}

export interface CodexBranchOption {
  id: string;
  name: string;
  tier: CodexBranchMeta["branchTier"];
  sector: AbilitySector;
  color: string;
}

/** Branch dropdown options shared across Codex and the Archive ability editors. */
export const CODEX_BRANCH_OPTIONS: readonly CodexBranchOption[] = CODEX_BRANCHES.filter(
  (b) => b.id !== "archive",
).map((b) => ({
  id: b.id,
  name: b.label,
  tier: b.branchTier,
  sector: b.branchTier === "Roles" ? "role" : b.branchTier === "Skills" ? "skill" : "ability",
  color: BRANCH_COLORS[b.id] ?? "#93B6FF",
}));

export interface CanonSortEntry {
  branch: string;
  sector?: AbilitySector;
  sub?: string;
  /** Additional branches this ability/skill belongs to simultaneously. */
  secondaryBranches?: readonly string[];
  /** Canonical Codex group/leaf name when folding an alias (e.g. Omni Argon -> Omni-Ergon). */
  canonicalName?: string;
}

/**
 * Exact canon sort rulings agreed across all 5 UIs.
 * Speed, Super Speed, and Velocity Genome are intentionally omitted so they remain untouched.
 */
const CANON_SORT_OVERRIDES: Readonly<Record<string, CanonSortEntry>> = {
  // Energy / Omni-Ergon
  omni_argon: { branch: "energy", sector: "ability", canonicalName: "Omni-Ergon" },
  omni_ergon: { branch: "energy", sector: "ability" },
  energy_manipulation: { branch: "energy", sector: "ability" },
  wild_energy: { branch: "energy", sector: "ability" },

  // Dedicated genres
  reality_bend: { branch: "reality", sector: "ability", sub: "Reality Bend genre" },
  domain_expansion: { branch: "domain", sector: "ability", sub: "Domain Expansion genre" },

  // Fire & Flame sub-groups
  flame: { branch: "fire", sector: "ability", sub: "Fire" },
  fire: { branch: "fire", sector: "ability", sub: "Fire" },
  red_flame_magic: { branch: "fire", sector: "ability", sub: "Flame" },
  draconic_flame: { branch: "fire", sector: "ability", sub: "Flame" },
  duskmoor_blue_flame: { branch: "fire", sector: "ability", sub: "Blue flame" },

  // Curse (Demonic) & Blood (Blood Curse)
  demonic: { branch: "curse", sector: "ability", sub: "Demonic" },
  demonic_hemokinesis: { branch: "blood", sector: "ability", sub: "Blood Curse" },
  vampire: { branch: "blood", sector: "ability", sub: "Blood Curse" },
  vampire_hybrid: { branch: "blood", sector: "ability", sub: "Blood Curse" },
  vampiric_shapeshifting: { branch: "blood", sector: "ability", sub: "Blood Curse" },
  vampirism: { branch: "blood", sector: "ability", sub: "Blood Curse" },
  blood_art: { branch: "blood", sector: "ability" },
  blood_manipulation: { branch: "blood", sector: "ability" },
  bloodbinding: { branch: "blood", sector: "ability" },
  blood_resonance: { branch: "blood", sector: "ability" },

  // Chaos
  destructive: { branch: "chaos", sector: "ability" },
  destructive_legendary: { branch: "chaos", sector: "ability" },
  chaos_magic: { branch: "chaos", sector: "ability" },
  chaos_order: { branch: "chaos", sector: "ability" },
  chaos_and_order: { branch: "chaos", sector: "ability" },

  // Mind & Dream vs Psychological Skill
  manipulation: {
    branch: "mind",
    sector: "ability",
    sub: "Mind & Dream magic",
    secondaryBranches: ["soldier"],
  },
  psychological_manipulation: {
    branch: "soldier",
    sector: "skill",
    sub: "Brain games & psychology",
    secondaryBranches: ["mind"],
  },
  paleborne_nightmare_dominion: { branch: "mind", sector: "ability" },
  paleborne_nightmare: { branch: "mind", sector: "ability" },

  // Time
  omen_sight: { branch: "time", sector: "ability" },

  // Space
  gladiokinesis: { branch: "space", sector: "ability" },
  psychokinetic_spatial_daggers: { branch: "space", sector: "ability" },
  portal: { branch: "space", sector: "ability" },

  // Arcane (incl. tri-type Ethereal Splicing)
  arcane_magic: { branch: "arcane", sector: "ability" },
  aldercrest_arcane_discipline: { branch: "arcane", sector: "ability" },
  aldercrest_arcane: { branch: "arcane", sector: "ability" },
  dark_magic: { branch: "arcane", sector: "ability" },
  rune_magic: { branch: "arcane", sector: "ability" },
  card_magic: { branch: "arcane", sector: "ability" },
  ancient_art: { branch: "arcane", sector: "ability" },
  ethereal_splicing: {
    branch: "arcane",
    sector: "ability",
    secondaryBranches: ["aether", "space"],
  },

  // Aether / Order / Shadow / Elements / Life / Venom / Guardians / Beast
  aether: { branch: "aether", sector: "ability" },
  authority: { branch: "order", sector: "ability" },
  umbra_control: { branch: "shadow", sector: "ability" },
  earth: { branch: "earth", sector: "ability" },
  water: { branch: "water", sector: "ability" },
  wind: { branch: "air", sector: "ability" },
  wind_surge: { branch: "air", sector: "ability" },
  lightning: { branch: "lightning", sector: "ability" },
  purple_lightning: { branch: "lightning", sector: "ability" },
  nature: { branch: "life", sector: "ability" },
  healing: { branch: "life", sector: "ability" },
  regeneration: { branch: "life", sector: "ability" },
  acidic_poison: { branch: "venom", sector: "ability" },
  architect_cube_guardian: { branch: "guardian", sector: "ability", sub: "Cube guardian" },
  prismorph_adaptive_shapeshifting: { branch: "beast", sector: "ability" },
  prismorph_shapeshifting: { branch: "beast", sector: "ability" },
  beast_transformation: { branch: "beast", sector: "ability" },
  wolf: { branch: "beast", sector: "ability" },
  tiger: { branch: "beast", sector: "ability" },
  lion: { branch: "beast", sector: "ability" },
  dragon: { branch: "beast", sector: "ability" },
  hyena: { branch: "beast", sector: "ability" },
  snakes: { branch: "beast", sector: "ability" },

  // Skills: Tech and Serum
  tech_genius: { branch: "tech", sector: "skill" },
  tech_suits: { branch: "tech", sector: "skill" },
  kinetic_suits: { branch: "tech", sector: "skill" },
  sentinel_frame_tech: { branch: "tech", sector: "skill" },
  vanguard_x_protocol: { branch: "tech", sector: "skill" },
  super_soldier: { branch: "tech", sector: "skill" },
  errorcore: { branch: "tech", sector: "skill" },

  // Skills: Assassin / Soldier / Blade
  long_range_overwatch: {
    branch: "assassin",
    sector: "skill",
    sub: "Long Shadow / Overwatch",
    secondaryBranches: ["soldier"],
  },
  long_range: {
    branch: "assassin",
    sector: "skill",
    sub: "Long Shadow / Overwatch",
    secondaryBranches: ["soldier"],
  },
  shadow_steps: { branch: "assassin", sector: "skill" },
  ghost_01_softcore_armament: { branch: "soldier", sector: "skill" },
  ghost_01_armament: { branch: "soldier", sector: "skill" },
  twin_blades: { branch: "blade", sector: "skill" },
  blades: { branch: "blade", sector: "skill" },
};

/** Abilities whose existing color MUST stay untouched per explicit user rule. */
const KEEP_OWN_COLOR_KEYS = new Set<string>(["speed", "super_speed", "velocity_genome"]);

const BY_ID = new Map<string, CodexBranchMeta>(CODEX_BRANCHES.map((b) => [b.id, b]));
const BY_LABEL = new Map<string, CodexBranchMeta>(
  CODEX_BRANCHES.map((b) => [b.label.toLowerCase(), b]),
);

const CANON_BRANCH_BY_KEY = new Map<string, CodexBranchMeta>();
for (const g of codexCanon.groups) {
  const bId = g.branch.toLowerCase();
  const meta =
    BY_ID.get(bId) ??
    BY_LABEL.get(bId) ??
    CODEX_BRANCHES.find((b) => bId.includes(b.id) || b.label.toLowerCase() === bId);
  if (!meta) continue;
  for (const n of [g.name, ...(g.leaves ?? [])]) {
    const k = resolveAbilityAliasPure(n.replace(/\*$/, ""));
    if (k && !CANON_BRANCH_BY_KEY.has(k)) CANON_BRANCH_BY_KEY.set(k, meta);
  }
}

const BRANCH_RULES: ReadonlyArray<readonly [string, RegExp]> = [
  ["reality", /reality bend|reality warp/],
  ["domain", /domain expansion/],
  ["aether", /aether|soul layer|void eras/],
  ["time", /\btime\b|chrono|temporal|omen sight/],
  ["space", /portal|teleport|dimension|\brift|\bwarp|spatial|gladiokinesis/],
  ["mind", /mind|telepath|dream|nightmare|fear|illusion|memory|psych|hypno|empath/],
  ["curse", /curse|\bhex\b|malediction|\bdemonic\b/],
  ["chaos", /chaos|entropy|destructive/],
  ["order", /command|authority|\border\b|decree/],
  ["judgement", /judg|verdict/],
  ["sun", /\bsun\b|solaris|dawn/],
  ["moon", /\bmoon\b|lunar|eclipse/],
  ["balance", /balance|equilibr/],
  ["guardian", /guardian/],
  ["blood", /blood|hemo|sanguin|vampir/],
  ["lightning", /lightning|electr|thunder|astrapo|volt|storm/],
  ["fire", /fire|flame|pyro|burn|blaze|inferno|ember|lava|magma|heat/],
  ["water", /water|hydro|ice\b|cryo|frost|snow|mist|tide|ocean|wave/],
  ["air", /wind|air\b|aero|gale|gust|breeze|tornado|cyclone|sky/],
  ["earth", /earth|stone|rock|geo|terra|metal|sand|crystal|quake/],
  ["light", /\blight\b|radian|holy|solar|lumin|photon/],
  ["shadow", /shadow|dark|umbra|night|gloom/],
  ["life", /heal|regenerat|nature|plant|flora|life|restor|vital|cure/],
  ["beast", /beast|dragon|wolf|animal|shape.?shift|feral|claw|serpent|bird|tiger|lion|hyena|snake/],
  ["venom", /venom|poison|toxic|acid/],
  ["resonance", /sound|sonic|resonan|voice|song|echo/],
  ["energy", /energy|\bki\b|chakra|aura|power surge|blast|omni.?ergon|omni.?argon/],
  [
    "arcane",
    /magic|arcane|spell|rune|sorcer|witch|mana|pact|enchant|summon|card magic|ancient art/,
  ],
  ["seal", /seal|talisman|binding|\bward\b|barrier|shield|force field/],
  [
    "tech",
    /tech|suit|cyber|serum|gadget|chip|robot|armou?r|drone|gun|errorcore|super soldier|vanguard.?x|sentinel frame/,
  ],
  ["blade", /sword|blade|katana|spear|bow|arrow|weapon|dagger|axe|scythe|whip/],
  ["assassin", /stealth|assassin|silent|infiltrat|poison dart|shadow step|overwatch|long.?range/],
  [
    "soldier",
    /soldier|combat|martial|strength|speed|agility|tactic|strateg|fight|marksman|leader|endurance|reflex|hand.to.hand|peak human/,
  ],
];

function normSectorKey(s: string | null | undefined): string {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function canonSortFor(name: string, key?: string | null): CanonSortEntry | undefined {
  const k1 = normSectorKey(key);
  if (k1 && CANON_SORT_OVERRIDES[k1]) return CANON_SORT_OVERRIDES[k1];
  const k2 = normSectorKey(name.replace(/\*$/, ""));
  if (k2 && CANON_SORT_OVERRIDES[k2]) return CANON_SORT_OVERRIDES[k2];
  return undefined;
}

export function branchMeta(id: string): CodexBranchMeta {
  return BY_ID.get(id) ?? BY_ID.get("archive")!;
}

/** Resolve the primary accent color for a Codex branch id. */
export function branchPrimaryColor(branchId: string): string {
  return BRANCH_COLORS[branchId] ?? "#93B6FF";
}

/** Optional sub-group label (Fire / Flame / Blue flame / Blood Curse / Demonic / etc.). */
export function branchSubGroup(
  name: string,
  _desc?: string | null,
  _group?: string | null,
  key?: string | null,
): string | undefined {
  const adminOv = getBranchOverride(name, key);
  if (adminOv && adminOv.sub !== undefined) return adminOv.sub.trim() || undefined;
  return canonSortFor(name, key)?.sub;
}

/** Secondary Codex branches an ability/skill belongs to simultaneously (e.g. Ethereal Splicing -> aether, space). */
export function secondaryBranchesForAbility(name: string, key?: string | null): readonly string[] {
  const adminOv = getBranchOverride(name, key);
  if (adminOv?.branch) return [];
  return canonSortFor(name, key)?.secondaryBranches ?? [];
}

/** Canonical Codex display name when folding an alias (e.g. Omni Argon -> Omni-Ergon). */
export function canonicalCodexName(name: string, key?: string | null): string | undefined {
  const adminOv = getBranchOverride(name, key);
  if (adminOv?.branch) return undefined;
  return canonSortFor(name, key)?.canonicalName;
}

/** Group-driven color for any ability across all 5 UIs (keeps Speed / Super Speed / Velocity Genome untouched). */
export function branchColorForAbility(
  name: string,
  desc?: string | null,
  group?: string | null,
  key?: string | null,
): string | null {
  const adminOv = getBranchOverride(name, key);
  if (adminOv?.branch && BY_ID.has(adminOv.branch)) {
    if (adminOv.sub && SUB_GROUP_COLORS[adminOv.sub]) return SUB_GROUP_COLORS[adminOv.sub];
    return branchPrimaryColor(adminOv.branch);
  }
  const nk = normSectorKey(key || name);
  const nl = normSectorKey(name);
  if (KEEP_OWN_COLOR_KEYS.has(nk) || KEEP_OWN_COLOR_KEYS.has(nl)) return null;
  const ov = canonSortFor(name, key);
  if (ov?.sub && SUB_GROUP_COLORS[ov.sub]) return SUB_GROUP_COLORS[ov.sub];
  const br = branchForAbility(name, desc, group, key);
  if (br.id === "archive") return null;
  return branchPrimaryColor(br.id);
}

/** Resolve any ability (registry, custom, or Codex canon) to its Codex branch. */
export function branchForAbility(
  name: string,
  desc?: string | null,
  group?: string | null,
  key?: string | null,
): CodexBranchMeta {
  const adminOv = getBranchOverride(name, key);
  if (adminOv?.branch) {
    const hit = BY_ID.get(adminOv.branch);
    if (hit) return hit;
  }

  const ov = canonSortFor(name, key);
  if (ov) {
    const hit = BY_ID.get(ov.branch);
    if (hit) return hit;
  }

  const k = resolveAbilityAliasPure(name.replace(/\*$/, ""));
  const direct = k ? CANON_BRANCH_BY_KEY.get(k) : undefined;
  if (direct) return direct;

  const nameOnly = name.toLowerCase();
  const full = `${name} ${desc ?? ""}`.toLowerCase();
  for (const text of [nameOnly, full]) {
    for (const [id, re] of BRANCH_RULES) {
      if (re.test(text)) {
        const hit = BY_ID.get(id);
        if (hit) return hit;
      }
    }
  }
  if (group === "role") {
    if (/\b(captain|leader|director|founder|support)\b/.test(full))
      return BY_ID.get("role_command")!;
    if (/\b(main lead|main antagonist|antagonist)\b/.test(full)) return BY_ID.get("role_story")!;
    if (/\b(anti[- ]?villain|anti[- ]?hero)\b/.test(full)) return BY_ID.get("role_align")!;
    return BY_ID.get("role_combat")!;
  }
  if (group === "beast") return BY_ID.get("beast")!;
  if (group === "art") return BY_ID.get("blade")!;
  return BY_ID.get("archive")!;
}

/**
 * Three top-level sectors shown separately in the ability section and character profiles of every UI
 * (Classic, Minimal, Nexus, Manga, and Codex):
 * - ability: Supernatural powers, elements, cores, guardians, beast traits, genres, and magical arts.
 * - skill: Trained combat, stealth, blade, seal, serum, tech, and psychological disciplines.
 * - role: Narrative, command, alignment, and combat role classifications.
 */
export type AbilitySector = "ability" | "skill" | "role";

export const ABILITY_SECTOR_ORDER: readonly AbilitySector[] = ["ability", "skill", "role"];

export const ABILITY_SECTOR_LABELS: Record<AbilitySector, string> = {
  ability: "Abilities",
  skill: "Skills",
  role: "Roles",
};

export const ABILITY_SECTOR_SINGULAR: Record<AbilitySector, string> = {
  ability: "Ability",
  skill: "Skill",
  role: "Role",
};

export const ABILITY_SECTOR_DESCRIPTIONS: Record<AbilitySector, string> = {
  ability: "Supernatural powers, cores, elements, guardians, beast traits, and magical arts.",
  skill: "Trained combat, stealth, blade, seal, serum, psychological, and technology disciplines.",
  role: "Command, squad, story-arc, alignment, and combat role classifications.",
};

export const ABILITY_SECTOR_JP: Record<AbilitySector, string> = {
  ability: "異能",
  skill: "技術",
  role: "役割",
};

const SKILL_KEYS = new Set<string>([
  "tech_genius",
  "long_range_overwatch",
  "sentinel_frame_tech",
  "vanguard_x_protocol",
  "tech_suits",
  "kinetic_suits",
  "ghost_01_armament",
  "super_soldier",
  "shadow_steps",
  "long_range",
  "blades",
  "ichor",
  "shishjutsu",
  "curse_binding",
  "errorcore",
  "psychological_manipulation",
]);

const FORCE_ABILITY_KEYS = new Set<string>([
  "architect_cube_guardian",
  "beast_transformation",
  "gladiokinesis",
  "psychokinetic_spatial_daggers",
  "omen_sight",
  "vampire",
  "vampire_hybrid",
  "vampiric_shapeshifting",
  "manipulation",
]);

const SKILL_BRANCH_IDS = new Set<string>(["assassin", "soldier", "blade", "seal", "tech"]);

const ROLE_BRANCH_IDS = new Set<string>([
  "role_command",
  "role_story",
  "role_align",
  "role_combat",
]);

export function sectorForBranchId(branchId: string): AbilitySector {
  if (ROLE_BRANCH_IDS.has(branchId)) return "role";
  if (SKILL_BRANCH_IDS.has(branchId) || branchId === "archive") return "skill";
  return "ability";
}

/** Classify any registry, custom, or ad-hoc entry into Ability, Skill, or Role. */
export function abilitySector(def: {
  key?: string | null | undefined;
  label: string;
  tier?: string | null | undefined;
  group?: string | null | undefined;
  description?: string | null | undefined;
}): AbilitySector {
  const adminOv = getBranchOverride(def.label, def.key);
  if (adminOv?.sector) return adminOv.sector;
  if (adminOv?.branch && BY_ID.has(adminOv.branch)) return sectorForBranchId(adminOv.branch);

  const ov = canonSortFor(def.label, def.key);
  if (ov?.sector) return ov.sector;

  const key = normSectorKey(def.key || def.label);
  const labelKey = normSectorKey(def.label);
  if (FORCE_ABILITY_KEYS.has(key) || FORCE_ABILITY_KEYS.has(labelKey)) return "ability";
  if (SKILL_KEYS.has(key) || SKILL_KEYS.has(labelKey)) return "skill";

  if (def.tier === "Role") return "role";
  if (def.group === "role") return "role";

  const br = branchForAbility(def.label, def.description, def.group, def.key);
  if (br.branchTier === "Skills" && br.id !== "archive") return "skill";
  return "ability";
}

/** Partition any list into Abilities, Skills, and Roles while preserving item order. */
export function partitionByAbilitySector<T>(
  items: readonly T[],
  getDef: (item: T) => {
    key?: string | null | undefined;
    label: string;
    tier?: string | null | undefined;
    group?: string | null | undefined;
    description?: string | null | undefined;
  },
): Record<AbilitySector, T[]> {
  const out: Record<AbilitySector, T[]> = { ability: [], skill: [], role: [] };
  for (const item of items) {
    out[abilitySector(getDef(item))].push(item);
  }
  return out;
}
