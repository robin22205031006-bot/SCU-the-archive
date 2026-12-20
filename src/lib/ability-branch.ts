import { codexCanon } from "@/lib/codex-canon";
import { resolveAbilityAliasPure } from "@/lib/ability-rank";

/**
 * Shared Codex ability branches (all 31 branches from the Codex tree plus "From the Archive").
 * Every UI style (Classic, Minimal, Nexus, Manga, and Codex) uses this so the 8 rarity tiers,
 * 5 broad groups, and Codex motif branches exist everywhere side by side.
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
  ["aether", /aether|soul layer|void eras/],
  ["time", /\btime\b|chrono|temporal/],
  ["space", /portal|teleport|dimension|\brift|\bwarp|spatial/],
  ["mind", /mind|telepath|dream|nightmare|fear|illusion|memory|psych|hypno|empath/],
  ["curse", /curse|\bhex\b|malediction/],
  ["chaos", /chaos|entropy/],
  ["order", /command|authority|\border\b|decree/],
  ["judgement", /judg|verdict/],
  ["sun", /\bsun\b|solaris|dawn/],
  ["moon", /\bmoon\b|lunar|eclipse/],
  ["balance", /balance|equilibr/],
  ["guardian", /guardian/],
  ["blood", /blood|hemo|sanguin/],
  ["lightning", /lightning|electr|thunder|astrapo|volt|storm/],
  ["fire", /fire|flame|pyro|burn|blaze|inferno|ember|lava|magma|heat/],
  ["water", /water|hydro|ice\b|cryo|frost|snow|mist|tide|ocean|wave/],
  ["air", /wind|air\b|aero|gale|gust|breeze|tornado|cyclone|sky/],
  ["earth", /earth|stone|rock|geo|terra|metal|sand|crystal|quake/],
  ["light", /\blight\b|radian|holy|solar|lumin|photon/],
  ["shadow", /shadow|dark|umbra|night|gloom/],
  ["life", /heal|regenerat|nature|plant|flora|life|restor|vital|cure/],
  ["beast", /beast|dragon|wolf|animal|shape.?shift|feral|claw|serpent|bird|tiger/],
  ["venom", /venom|poison|toxic|acid/],
  ["resonance", /sound|sonic|resonan|voice|song|echo/],
  ["energy", /energy|\bki\b|chakra|aura|power surge|blast/],
  ["arcane", /magic|arcane|spell|rune|sorcer|witch|mana|pact|enchant|summon/],
  ["seal", /seal|talisman|binding|\bward\b|barrier|shield|force field/],
  ["tech", /tech|suit|cyber|serum|gadget|chip|robot|armou?r|drone|gun/],
  ["blade", /sword|blade|katana|spear|bow|arrow|weapon|dagger|axe|scythe|whip/],
  ["assassin", /stealth|assassin|silent|infiltrat|poison dart|shadow step/],
  [
    "soldier",
    /soldier|combat|martial|strength|speed|agility|tactic|strateg|fight|marksman|leader|endurance|reflex|hand.to.hand|peak human/,
  ],
];

export function branchMeta(id: string): CodexBranchMeta {
  return BY_ID.get(id) ?? BY_ID.get("archive")!;
}

/** Resolve any ability (registry, custom, or Codex canon) to its Codex branch. */
export function branchForAbility(
  name: string,
  desc?: string | null,
  group?: string | null,
): CodexBranchMeta {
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
 * Three top-level sectors shown separately in the ability section of every UI
 * (Classic, Minimal, Nexus, Manga, and Codex):
 * - ability: Supernatural powers, elements, cores, guardians, beast traits, and magical arts.
 * - skill: Trained, martial, stealth, weapon, tech, suit, serum, and seal disciplines.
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
  skill: "Trained combat, stealth, blade, seal, serum, and tactical technology disciplines.",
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
]);

const FORCE_ABILITY_KEYS = new Set<string>(["architect_cube_guardian"]);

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

function normSectorKey(s: string | null | undefined): string {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Classify any registry, custom, or ad-hoc entry into Ability, Skill, or Role. */
export function abilitySector(def: {
  key?: string | null | undefined;
  label: string;
  tier?: string | null | undefined;
  group?: string | null | undefined;
  description?: string | null | undefined;
}): AbilitySector {
  if (def.tier === "Role") return "role";

  const key = normSectorKey(def.key || def.label);
  const labelKey = normSectorKey(def.label);
  if (FORCE_ABILITY_KEYS.has(key) || FORCE_ABILITY_KEYS.has(labelKey)) return "ability";
  if (SKILL_KEYS.has(key) || SKILL_KEYS.has(labelKey)) return "skill";
  if (def.group === "role") return "role";

  const br = branchForAbility(def.label, def.description, def.group);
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
