import {
  Bomb,
  BookOpen,
  Bot,
  Compass,
  CreditCard,
  Cpu,
  Crosshair,
  Crown,
  DoorOpen,
  Drama,
  Droplets,
  Expand,
  Eye,
  Flame,
  Footprints,
  Gauge,
  Ghost,
  Hash,
  HeartPulse,
  Landmark,
  Leaf,
  Locate,
  Moon,
  Mountain,
  Orbit,
  PawPrint,
  Rabbit,
  Radiation,
  Scale,
  Scroll,
  Shield,
  Shuffle,
  Skull,
  Snowflake,
  Sparkles,
  Swords,
  WandSparkles,
  Waves,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  branchColorForAbility,
  setBranchOverrides,
  type AbilitySector,
} from "@/lib/ability-branch";

export type AbilityTier =
  "Mythic" | "Legendary" | "Rare" | "Exceptional" | "Unique" | "Ancient" | "Standard" | "Role";
export type AbilityGroup = "power" | "beast" | "element" | "role" | "art";

export interface AbilityDef {
  key: string;
  label: string;
  tier: AbilityTier;
  group: AbilityGroup;
  color: string;
  icon: LucideIcon;
  description?: string;
  custom?: boolean;
}

const BEAST = "#f97316";
const GOLD = "#d4af37";
const STEEL = "#cbd5e1";

/** Official SCU ability registry — badge color/icon/tier per power. */
export const ABILITY_REGISTRY: AbilityDef[] = [
  // ---- Mythic (glowing red) ----
  {
    key: "athenas_judgement",
    label: "Athena's Judgement",
    tier: "Mythic",
    group: "power",
    color: "#ff2d2d",
    icon: Scale,
    description:
      "The Golden Court (Judicium Aureum): weighs absolute moral weight and delivers a verdict (guilty, dual fault or innocent); every verdict costs its holder.",
  },
  {
    key: "aether_dominion",
    label: "Aether Dominion",
    tier: "Mythic",
    group: "power",
    color: "#9d4edd",
    icon: Orbit,
    description:
      "Control of the layer between matter and soul: phasing, ignoring durability and void blades that leave absence, not wounds. The most powerful ability in the SCU.",
  },
  {
    key: "omni_ergon",
    label: "Omni-Ergon",
    tier: "Mythic",
    group: "power",
    color: "#7dd3fc",
    icon: Sparkles,
    description:
      "Absorbs, stores, converts and releases any energy. A container that survives the elements flowing through him, not a ruler of them.",
  },
  {
    key: "wind_guardian",
    label: "Wind Guardian",
    tier: "Mythic",
    group: "power",
    color: "#38bdf8",
    icon: Wind,
    description: "Elemental guardianship of wind — storm-crowned authority over gales and sky.",
  },
  {
    key: "water_guardian",
    label: "Water Guardian",
    tier: "Mythic",
    group: "power",
    color: "#0284c7",
    icon: Waves,
    description: "Elemental guardianship of water — unlocks Cryokinesis in guardian state.",
  },
  {
    key: "fire_guardian",
    label: "Fire Guardian",
    tier: "Mythic",
    group: "power",
    color: "#ef4444",
    icon: Flame,
    description: "Elemental guardianship of fire — inferno command.",
  },
  {
    key: "nature_guardian",
    label: "Nature Guardian",
    tier: "Mythic",
    group: "power",
    color: "#34d399",
    icon: Leaf,
    description: "Elemental guardianship of nature — verdant sphere techniques.",
  },
  {
    key: "sky_guardian",
    label: "Sky Guardian",
    tier: "Mythic",
    group: "power",
    color: "#a78bfa",
    icon: Orbit,
    description: "Elemental guardianship of the sky — aerial dominance.",
  },
  {
    key: "earth_guardian",
    label: "Earth Guardian",
    tier: "Mythic",
    group: "power",
    color: "#d97706",
    icon: Mountain,
    description: "Elemental guardianship of earth — terrain command.",
  },

  // ---- Legendary & cosmic arts ----
  {
    key: "qahr_al_wujud",
    label: "Qahr al-Wujud",
    tier: "Legendary",
    group: "power",
    color: GOLD,
    icon: Crown,
    description:
      "The Subjugation of Existence — Agnus imposes his will as the highest command; reality itself yields within his radius.",
  },
  {
    key: "omni_argon",
    label: "Omni Argon",
    tier: "Legendary",
    group: "power",
    color: "#7dd3fc",
    icon: Sparkles,
    description: "All-elements combined, iridescent/cyan treatment.",
  },
  {
    key: "reality_bend",
    label: "Reality Bend",
    tier: "Legendary",
    group: "power",
    color: "#dc2626",
    icon: Orbit,
    description: "Deep red/purple reality manipulation.",
  },
  {
    key: "astrapo_electrokinesis",
    label: "Astrapo-Electrokinesis",
    tier: "Legendary",
    group: "power",
    color: "#3b82f6",
    icon: Zap,
    description: "Storm-forged lightning command.",
  },
  {
    key: "aether",
    label: "Aether",
    tier: "Legendary",
    group: "power",
    color: "#a855f7",
    icon: Sparkles,
    description: "Xinea's purple aetheric power.",
  },
  {
    key: "blood_manipulation",
    label: "Blood Manipulation",
    tier: "Legendary",
    group: "power",
    color: "#b91c1c",
    icon: Droplets,
    description: "Shapes and weaponizes blood into crimson lances, shields, and arterial strikes.",
  },
  {
    key: "red_lightning",
    label: "Red Lightning",
    tier: "Legendary",
    group: "power",
    color: "#ef4444",
    icon: Zap,
    description: "Volatile scarlet storm current that discharges with devastating explosive force.",
  },
  {
    key: "demonic",
    label: "Demonic",
    tier: "Legendary",
    group: "power",
    color: "#7c3aed",
    icon: Ghost,
    description: "Abyssal demonic essence amplifying lethality, curses, and dark combat aura.",
  },
  {
    key: "draconic_flame",
    label: "Draconic Flame",
    tier: "Legendary",
    group: "power",
    color: "#f97316",
    icon: Flame,
    description: "Apex dragonfire roaring with scorching breath and relentless thermal pressure.",
  },
  {
    key: "destructive_legendary",
    label: "Destructive (Legendary)",
    tier: "Legendary",
    group: "power",
    color: "#dc2626",
    icon: Bomb,
    description: "Cataclysmic kinetic devastation capable of shattering terrain and defenses.",
  },

  // ---- Rare ----
  {
    key: "arcane_magic",
    label: "Arcane Magic",
    tier: "Rare",
    group: "art",
    color: "#a855f7",
    icon: WandSparkles,
    description: "Structured arcane spellwork channeling geometric sigils and astral bolts.",
  },
  {
    key: "manipulation",
    label: "Manipulation",
    tier: "Rare",
    group: "power",
    color: "#F07AD8",
    icon: WandSparkles,
    description:
      "Mind and dream magic bending perception, will, and cognition (Asetra). Distinct from Psychological Manipulation (human mind games, a Skill).",
  },
  {
    key: "psychological_manipulation",
    label: "Psychological Manipulation",
    tier: "Rare",
    group: "art",
    color: "#C9A66B",
    icon: Drama,
    description:
      "Trained human-psychology mind games, leverage, and behavioral coercion (Khalid). Skill counterpart to Mind and Dream magic Manipulation.",
  },
  {
    key: "regeneration",
    label: "Regeneration",
    tier: "Rare",
    group: "element",
    color: "#34d399",
    icon: HeartPulse,
    description: "Accelerated cellular restoration mending severe wounds mid-combat.",
  },
  {
    key: "super_speed",
    label: "Super Speed",
    tier: "Rare",
    group: "power",
    color: "#22d3ee",
    icon: Gauge,
    description:
      "High-velocity burst locomotion leaving blinding afterimages across the battlefield.",
  },
  {
    key: "wild_energy",
    label: "Wild Energy",
    tier: "Unique",
    group: "power",
    color: "#f97316",
    icon: Radiation,
    description: "Untamed reactive energy surges flaring unpredictably with raw kinetic shock.",
  },
  {
    key: "chaos_magic",
    label: "Chaos Magic",
    tier: "Rare",
    group: "art",
    color: "#dc2626",
    icon: Shuffle,
    description: "Entropy-driven sorcery warping spatial rules and combat rhythm.",
  },
  {
    key: "dark_magic",
    label: "Dark Magic",
    tier: "Rare",
    group: "art",
    color: "#7c3aed",
    icon: Moon,
    description: "Forbidden nocturnal incantations weaving hexes, bindings, and abyssal chill.",
  },
  {
    key: "aerokinesis",
    label: "Aerokinesis",
    tier: "Rare",
    group: "power",
    color: "#00ff87",
    icon: Wind,
    description: "Emerald wind kinesis.",
  },
  {
    key: "hydrokinesis",
    label: "Hydrokinesis",
    tier: "Rare",
    group: "power",
    color: "#14b8a6",
    icon: Waves,
    description: "Abyssal teal water command.",
  },
  {
    key: "cryokinesis",
    label: "Cryokinesis",
    tier: "Rare",
    group: "power",
    color: "#7dd3fc",
    icon: Snowflake,
    description: "Ice-blue frost command.",
  },
  {
    key: "red_flame_magic",
    label: "Red Flame Magic",
    tier: "Rare",
    group: "art",
    color: "#dc2626",
    icon: Flame,
    description: "Disciplined crimson pyromancy focused into scorching arcs and searing rings.",
  },
  {
    key: "bestiakinesis",
    label: "Bestiakinesis",
    tier: "Rare",
    group: "power",
    color: "#f59e0b",
    icon: PawPrint,
    description: "Beast-mimic kinesis, amber gold.",
  },
  {
    key: "hyperkinesis",
    label: "Hyperkinesis",
    tier: "Rare",
    group: "power",
    color: "#fbbf24",
    icon: Zap,
    description: "Surging kinetic overdrive sharpening reflexes and high-velocity impacts.",
  },
  {
    key: "hemokinesis",
    label: "Hemokinesis",
    tier: "Rare",
    group: "power",
    color: "#8b0000",
    icon: Droplets,
    description: "Deep crimson blood kinesis.",
  },
  {
    key: "sanguine_shift",
    label: "Sanguine Shift",
    tier: "Rare",
    group: "power",
    color: "#7f1d1d",
    icon: Droplets,
    description: "Fluid crimson phase-shift converting vital force into evasive dashes and blades.",
  },
  {
    key: "chaos_order",
    label: "Chaos & Order",
    tier: "Rare",
    group: "art",
    color: "#dc2626",
    icon: Drama,
    description:
      "Command over rhythm: Order (Susume) speeds allies and units, Chaos (Kuzuse) breaks a target's timing at a heavy stamina cost.",
  },
  {
    key: "tech_genius",
    label: "Tech Genius",
    tier: "Rare",
    group: "role",
    color: "#38bdf8",
    icon: Cpu,
    description:
      "Master engineering intellect designing exosuits, tactical rigs, and counter-tech.",
  },
  {
    key: "long_range_overwatch",
    label: "Long-Range Overwatch",
    tier: "Rare",
    group: "role",
    color: "#1f2937",
    icon: Crosshair,
    description: "Sniper matte black overwatch.",
  },
  {
    key: "aldercrest_arcane",
    label: "Aldercrest Arcane Discipline",
    tier: "Rare",
    group: "art",
    color: "#1d4ed8",
    icon: WandSparkles,
    description: "Sorcerer navy with sigil gold.",
  },

  // ---- Exceptional ----
  {
    key: "gladiokinesis",
    label: "Gladiokinesis",
    tier: "Exceptional",
    group: "power",
    color: STEEL,
    icon: Swords,
    description: "Steel silver weapon kinesis with a crimson edge.",
  },
  {
    key: "crimson_astrapo",
    label: "Crimson Astrapo",
    tier: "Exceptional",
    group: "power",
    color: "#ff0033",
    icon: Zap,
    description: "Hyper-dense crimson lightning branch erupting in razor storm bolts.",
  },
  {
    key: "duskmoor_blue_flame",
    label: "Duskmoor Blue Flame",
    tier: "Exceptional",
    group: "art",
    color: "#3b5bdb",
    icon: Flame,
    description:
      "Spirit-gene blue flame that burns only corrupted souls; it does nothing to a soul that is not corrupt.",
  },
  {
    key: "white_lightning_drive",
    label: "White Lightning Drive",
    tier: "Exceptional",
    group: "power",
    color: "#f8fafc",
    icon: Zap,
    description:
      "Not an element: bio-electric momentum. Every step stacks speed, and it fades the moment he stops moving.",
  },
  {
    key: "demonic_hemokinesis",
    label: "Demonic Hemokinesis",
    tier: "Exceptional",
    group: "power",
    color: "#991b1b",
    icon: Ghost,
    description: "Obsidian and scarlet demonic blood art.",
  },
  {
    key: "umbrakinesis",
    label: "Umbrakinesis",
    tier: "Exceptional",
    group: "power",
    color: "#312e81",
    icon: Moon,
    description: "Solidified shadow projection shaping tendrils, ambushes, and dark cover.",
  },
  {
    key: "psychokinetic_daggers",
    label: "Psychokinetic Spatial Daggers",
    tier: "Exceptional",
    group: "power",
    color: "#14b8a6",
    icon: Swords,
    description: "Portal teal psychokinetic blades.",
  },
  {
    key: "sentinel_frame_tech",
    label: "Sentinel Frame Tech",
    tier: "Exceptional",
    group: "role",
    color: "#60a5fa",
    icon: Bot,
    description: "Titanium gray frames with repulsor blue.",
  },
  {
    key: "vanguard_x_protocol",
    label: "Vanguard-X Protocol",
    tier: "Exceptional",
    group: "role",
    color: "#b45309",
    icon: Shield,
    description: "Frontline bronze with neural red.",
  },

  // ---- Unique ----
  {
    key: "domain_expansion",
    label: "Domain Expansion",
    tier: "Unique",
    group: "power",
    color: "#f59e0b",
    icon: Expand,
    description:
      "Encloses combatants inside an absolute metaphysical zone governed by the caster's rules.",
  },
  {
    key: "tech_suits",
    label: "Tech Suits",
    tier: "Unique",
    group: "role",
    color: "#64748b",
    icon: Shield,
    description: "Armored tactical exosuits integrating reactor shielding, flight, and telemetry.",
  },
  {
    key: "kinetic_suits",
    label: "Kinetic Suits",
    tier: "Unique",
    group: "role",
    color: "#eab308",
    icon: Zap,
    description:
      "Impact-absorbing armor suits converting incoming blows into counter-burst energy.",
  },
  {
    key: "prismorph",
    label: "Prismorph Adaptive Shapeshifting",
    tier: "Unique",
    group: "power",
    color: "#d4af37",
    icon: Shuffle,
    description:
      "Adaptive shapeshifting that rewrites anatomy in real time, blending demonic resilience with draconic muscle memory: speed over force.",
  },
  {
    key: "azure_revenant_state",
    label: "Azure Revenant State",
    tier: "Unique",
    group: "power",
    color: "#0891b2",
    icon: Ghost,
    description: "Cyan-violet revenant aura.",
  },
  {
    key: "paleborne_nightmare",
    label: "Paleborne Nightmare Dominion",
    tier: "Unique",
    group: "power",
    color: "#eab308",
    icon: Ghost,
    description: "Predatory red and yellow nightmare dominion.",
  },
  {
    key: "ghost_01_armament",
    label: "Ghost-01 Softcore Armament",
    tier: "Unique",
    group: "role",
    color: "#64748b",
    icon: Bot,
    description: "Tactical steel with hardening shimmer.",
  },
  {
    key: "architect_cube_guardian",
    label: "Architect Cube Guardian",
    tier: "Exceptional",
    group: "role",
    color: "#ff9f1c",
    icon: Crown,
    description: "Agnus-bound structural authority — architect amber / monolith gold.",
  },

  // ---- Ancient / special powers ----
  {
    key: "blood_art",
    label: "Blood Art",
    tier: "Ancient",
    group: "art",
    color: "#991b1b",
    icon: Scroll,
    description: "Lineage-bound blood techniques passed down through ancient clans.",
  },
  {
    key: "ancient_art",
    label: "Ancient Art",
    tier: "Ancient",
    group: "art",
    color: "#78716c",
    icon: BookOpen,
    description: "Traditional foundational discipline predating modern power classifications.",
  },

  // ---- Elements ----
  {
    key: "flame",
    label: "Flame",
    tier: "Standard",
    group: "element",
    color: "#f97316",
    icon: Flame,
    description: "Innate flame generation shaped into fireballs, flares, and heated strikes.",
  },
  {
    key: "fire",
    label: "Fire",
    tier: "Standard",
    group: "element",
    color: "#ea580c",
    icon: Flame,
    description: "Elemental fire affinity igniting sweeping bursts and burning barriers.",
  },
  {
    key: "earth",
    label: "Earth",
    tier: "Standard",
    group: "element",
    color: "#a16207",
    icon: Mountain,
    description: "Geomantic control raising stone bulwarks, tectonic fissures, and heavy impacts.",
  },
  {
    key: "nature",
    label: "Nature",
    tier: "Standard",
    group: "element",
    color: "#22c55e",
    icon: Leaf,
    description: "Botanical resonance summoning thorny vines, spores, and living barriers.",
  },
  {
    key: "water",
    label: "Water",
    tier: "Standard",
    group: "element",
    color: "#0ea5e9",
    icon: Droplets,
    description: "Fluid hydro-manipulation forming whips, currents, and defensive surges.",
  },
  {
    key: "wind",
    label: "Wind",
    tier: "Standard",
    group: "element",
    color: "#4ade80",
    icon: Wind,
    description: "Slicing air currents used for agile repositioning and compressed wind blades.",
  },
  {
    key: "lightning",
    label: "Lightning",
    tier: "Standard",
    group: "element",
    color: "#eab308",
    icon: Zap,
    description: "High-voltage electrical discharge striking with rapid arc velocity.",
  },
  {
    key: "purple_lightning",
    label: "Purple Lightning",
    tier: "Standard",
    group: "element",
    color: "#c084fc",
    icon: Zap,
    description: "Ascended violet storm current bridging standard lightning and crimson branches.",
  },
  {
    key: "healing",
    label: "Healing",
    tier: "Standard",
    group: "element",
    color: "#34d399",
    icon: HeartPulse,
    description: "Restorative resonance knitting injuries and stabilizing allies under fire.",
  },
  {
    key: "speed",
    label: "Speed",
    tier: "Standard",
    group: "power",
    color: "#4ade80",
    icon: Rabbit,
    description: "Heightened sprint reflexes and rapid close-quarters dash momentum.",
  },

  // ---- Signature powers / techniques ----
  {
    key: "portal",
    label: "Portal",
    tier: "Standard",
    group: "power",
    color: "#38bdf8",
    icon: DoorOpen,
    description: "Spatial gateways tearing open short- and long-range warp passages.",
  },
  {
    key: "authority",
    label: "Authority",
    tier: "Standard",
    group: "power",
    color: "#eab308",
    icon: Crown,
    description: "Commanding aura projecting weight, resolve, and hierarchy over combat zones.",
  },
  {
    key: "destructive",
    label: "Destructive",
    tier: "Standard",
    group: "power",
    color: "#dc2626",
    icon: Bomb,
    description: "Explosive force amplification focused on breaking guard and cover.",
  },
  {
    key: "shadow_steps",
    label: "Shadow Steps",
    tier: "Standard",
    group: "art",
    color: "#64748b",
    icon: Footprints,
    description: "Stealth footwork slipping across blind spots through shadow-veiled blinks.",
  },
  {
    key: "long_range",
    label: "Long Range",
    tier: "Standard",
    group: "art",
    color: "#94a3b8",
    icon: Locate,
    description: "Precision ballistic and projected-energy marksmanship across wide sightlines.",
  },
  {
    key: "rune_magic",
    label: "Rune Magic",
    tier: "Standard",
    group: "art",
    color: "#a78bfa",
    icon: Hash,
    description: "Inscribed rune seals storing delayed wards, traps, and amplified strikes.",
  },
  {
    key: "card_magic",
    label: "Card Magic",
    tier: "Standard",
    group: "art",
    color: "#f472b6",
    icon: CreditCard,
    description: "Sleight-of-hand arcane cards concealing blades, illusions, and shifting seals.",
  },
  {
    key: "jester",
    label: "Jester",
    tier: "Role",
    group: "role",
    color: "#f472b6",
    icon: Drama,
    description: "Unpredictable trickster fighting role pairing misdirection with lethal timing.",
  },
  {
    key: "super_soldier",
    label: "Super Soldier",
    tier: "Standard",
    group: "role",
    color: "#60a5fa",
    icon: Shield,
    description:
      "Enhanced strength, endurance, and military conditioning built for prolonged engagements.",
  },

  // ---- Combat roles ----
  {
    key: "assassin",
    label: "Assassin",
    tier: "Role",
    group: "role",
    color: "#dc2626",
    icon: Crosshair,
    description: "Precision elimination specialist targeting vital openings from stealth.",
  },
  {
    key: "spy",
    label: "Spy",
    tier: "Role",
    group: "role",
    color: "#64748b",
    icon: Eye,
    description: "Clandestine reconnaissance, infiltration, and counter-intelligence operative.",
  },
  {
    key: "combat_specialist",
    label: "Combat Specialist",
    tier: "Role",
    group: "role",
    color: "#f97316",
    icon: Swords,
    description: "Versatile hand-to-hand and weapon tactician excelling in direct exchanges.",
  },
  {
    key: "tactician",
    label: "Tactician",
    tier: "Role",
    group: "role",
    color: "#0ea5e9",
    icon: Landmark,
    description: "Battlefield strategist orchestrating positioning, counters, and squad synergy.",
  },
  {
    key: "swordsman",
    label: "Swordsman",
    tier: "Role",
    group: "role",
    color: "#94a3b8",
    icon: Swords,
    description: "Trained blade duelist relying on clean footwork and disciplined parries.",
  },
  {
    key: "sword_master",
    label: "Sword Master",
    tier: "Role",
    group: "role",
    color: "#d4af37",
    icon: Swords,
    description: "Peak blade virtuoso executing multi-angle slashes faster than the eye can track.",
  },
  {
    key: "beast_transformation",
    label: "Beast Transformation",
    tier: "Role",
    group: "role",
    color: BEAST,
    icon: PawPrint,
    description: "Full or partial shift unleashing primal anatomy, claws, and predatory instincts.",
  },
  {
    key: "captain",
    label: "Captain",
    tier: "Role",
    group: "role",
    color: "#38bdf8",
    icon: Compass,
    description: "Field squad captain leading tactical strikes and frontline team formations.",
  },
  {
    key: "leader",
    label: "Leader",
    tier: "Role",
    group: "role",
    color: "#f59e0b",
    icon: Crown,
    description:
      "Primary sovereign commander setting doctrine, alliances, and strategic direction.",
  },
  {
    key: "director",
    label: "Director",
    tier: "Role",
    group: "role",
    color: "#818cf8",
    icon: Eye,
    description:
      "Executive overseer directing intelligence networks, missions, and covert operations.",
  },
  {
    key: "founder",
    label: "Founder",
    tier: "Role",
    group: "role",
    color: "#d4af37",
    icon: Landmark,
    description:
      "Original architect and progenitor who forged the organization, bloodline, or order.",
  },
  {
    key: "support",
    label: "Support",
    tier: "Role",
    group: "role",
    color: "#10b981",
    icon: Shield,
    description:
      "Vital backline, barrier, medical, or logistical specialist sustaining allies in battle.",
  },
  {
    key: "main_lead",
    label: "Main Lead",
    tier: "Role",
    group: "role",
    color: "#22d3ee",
    icon: Sparkles,
    description: "Central protagonist anchoring the series narrative and primary conflict.",
  },
  {
    key: "main_antagonist",
    label: "Main Antagonist",
    tier: "Role",
    group: "role",
    color: "#ef4444",
    icon: Skull,
    description: "Supreme opposing force driving the existential threat of the arc or series.",
  },
  {
    key: "antagonist",
    label: "Antagonist",
    tier: "Role",
    group: "role",
    color: "#e11d48",
    icon: Swords,
    description: "Active adversary opposing the protagonists across engagements and schemes.",
  },
  {
    key: "anti_villain",
    label: "Anti-Villain",
    tier: "Role",
    group: "role",
    color: "#a855f7",
    icon: Moon,
    description: "Villainous figure driven by tragic conviction, honor, or sympathetic ideals.",
  },
  {
    key: "anti_hero",
    label: "Anti-Hero",
    tier: "Role",
    group: "role",
    color: "#f97316",
    icon: Flame,
    description:
      "Unconventional hero operating beyond conventional codes to secure ruthless justice.",
  },

  // ---- Beast classifications ----
  {
    key: "wolf",
    label: "Wolf",
    tier: "Standard",
    group: "beast",
    color: BEAST,
    icon: PawPrint,
    description: "Lupine beast trait granting heightened scent, pack agility, and tearing fangs.",
  },
  {
    key: "tiger",
    label: "Tiger",
    tier: "Standard",
    group: "beast",
    color: "#f59e0b",
    icon: PawPrint,
    description: "Explosive feline ambush power paired with heavy claw strikes.",
  },
  {
    key: "lion",
    label: "Lion",
    tier: "Standard",
    group: "beast",
    color: "#eab308",
    icon: PawPrint,
    description: "Regal apex predator strength and concussive roar shockwaves.",
  },
  {
    key: "dragon",
    label: "Dragon",
    tier: "Standard",
    group: "beast",
    color: "#dc2626",
    icon: PawPrint,
    description: "Scaled draconic heritage conferring flight, breath pressure, and armored hide.",
  },
  {
    key: "hyena",
    label: "Hyena",
    tier: "Standard",
    group: "beast",
    color: "#92400e",
    icon: PawPrint,
    description: "Relentless endurance and bone-crushing pack ferocity.",
  },
  {
    key: "snakes",
    label: "Snakes",
    tier: "Standard",
    group: "beast",
    color: "#16a34a",
    icon: PawPrint,
    description: "Serpentine flexibility, venom precision, and coiling strikes.",
  },
  {
    key: "vampire",
    label: "Vampire",
    tier: "Standard",
    group: "beast",
    color: "#7f1d1d",
    icon: Moon,
    description: "Nocturnal bloodline granting superhuman speed, fangs, and crimson vitality.",
  },
  {
    key: "vampire_hybrid",
    label: "Vampire Hybrid",
    tier: "Standard",
    group: "beast",
    color: "#9f1239",
    icon: Moon,
    description: "Merged vampiric and human lineage balancing blood traits with weapon mastery.",
  },

  // ---- Missing combat & PDF lore abilities ----
  {
    key: "blades",
    label: "Twin Blades",
    tier: "Exceptional",
    group: "art",
    color: STEEL,
    icon: Swords,
    description: "Twin-blade evasion and close-quarters cutting art.",
  },
  {
    key: "energy",
    label: "Energy Manipulation",
    tier: "Rare",
    group: "power",
    color: "#38bdf8",
    icon: Sparkles,
    description: "Compressed energy orbs and defensive barrier counters.",
  },
  {
    key: "shishjutsu",
    label: "Shishōjutsu",
    tier: "Unique",
    group: "art",
    color: "#dc2626",
    icon: Scroll,
    description:
      "Yoshiko's signature corpse manipulation through ofuda amulets, extending combat past death.",
  },
  {
    key: "ethereal_splicing",
    label: "Ethereal Splicing",
    tier: "Unique",
    group: "art",
    color: "#a855f7",
    icon: Orbit,
    description:
      "The Covenant's ritual-science fusing organic and synthetic life to overwrite memory and consciousness.",
  },
  {
    key: "omen_sight",
    label: "Omen Sight",
    tier: "Unique",
    group: "power",
    color: "#e11d48",
    icon: Eye,
    description: "Premonitory crimson sight revealing fractures in fate and bloodlines.",
  },
  {
    key: "wind_surge",
    label: "Wind Surge",
    tier: "Standard",
    group: "element",
    color: "#4ade80",
    icon: Wind,
    description: "Directed gale burst for agile traversal and close-range disruption.",
  },
  {
    key: "bloodbinding",
    label: "Bloodbinding",
    tier: "Rare",
    group: "art",
    color: "#991b1b",
    icon: Droplets,
    description: "Oath-forged blood pact binding targets and vitality across combat.",
  },
  {
    key: "umbra_control",
    label: "Umbra Control",
    tier: "Rare",
    group: "power",
    color: "#7f1d1d",
    icon: Moon,
    description:
      "Light-eating demonic shadow. Corruption, not the dark core that belongs to Xinea.",
  },
  {
    key: "errorcore",
    label: "Errorcore",
    tier: "Unique",
    group: "power",
    color: "#ef4444",
    icon: Radiation,
    description: "DEW prototype anomaly destabilizing cellular and bio-electric output.",
  },
  {
    key: "velocity_genome",
    label: "Velocity Genome",
    tier: "Rare",
    group: "power",
    color: "#22d3ee",
    icon: Gauge,
    description: "Engineered hyper-acceleration genome developed under D.E.W.",
  },
  {
    key: "mimic_form",
    label: "Mimic Form",
    tier: "Exceptional",
    group: "power",
    color: "#d97706",
    icon: Shuffle,
    description: "Aariz Maddox's adaptive beast-trait mimicry shifting form and strike weight.",
  },
  // ---- From the SCU Ability Guide (tier "Unique" until staff set canon tiers) ----
  {
    key: "blood_resonance",
    label: "Blood Resonance",
    tier: "Unique",
    group: "power",
    color: "#0891b2",
    icon: Droplets,
    description:
      "Arzuna's emotion-bound vampirism: drinking the blood of someone she is bonded with leaves a permanent echo of their gifts. It preserves memory instead of eroding it.",
  },
  {
    key: "atomokinesis",
    label: "Atomokinesis",
    tier: "Unique",
    group: "power",
    color: "#e2e8f0",
    icon: Radiation,
    description:
      "Direct control of atoms: reshaping, disintegrating and rebuilding matter, and converting it into energy and back (Atomic Sever, Matter Rewrite, Null Core).",
  },
  {
    key: "oneirokinesis",
    label: "Oneirokinesis",
    tier: "Unique",
    group: "power",
    color: "#a78bfa",
    icon: Moon,
    description:
      "Entering and controlling dreams, even while the target is awake: endless loops and a blurred line between dream and reality (Lucid Prison, Dream Collapse, Waking Mirage).",
  },
  {
    key: "psychological_dominion",
    label: "Psychological Dominion",
    tier: "Unique",
    group: "power",
    color: "#be123c",
    icon: Eye,
    description:
      "Amplification, not illusion: the fear, jealousy, guilt or desire already inside someone is made fatal (Fear Bloom, Jealous Crown, Possession Thread, Ego Fracture).",
  },
  {
    key: "ichor",
    label: "Ichor",
    tier: "Unique",
    group: "power",
    color: "#f59e0b",
    icon: Gauge,
    description:
      "A-IV serum enhanced with Alt David's technology: removes the pain limit so a human body runs at full output. Ground-denting acceleration, brute force and a body that learns.",
  },
  {
    key: "curse_binding",
    label: "Kara Curse-Binding",
    tier: "Unique",
    group: "art",
    color: "#7c2d12",
    icon: Scroll,
    description:
      "The Kara bloodline's art of sealing curses into weapons, buildings and everyday objects, as in the cursed blade Kara Yazgı.",
  },
  {
    key: "acidic_poison",
    label: "Acidic Poison",
    tier: "Unique",
    group: "power",
    color: "#84cc16",
    icon: Droplets,
    description: "Creates and shapes corrosive mist, streams and vapor with deliberate control.",
  },
  {
    key: "corruption_separation",
    label: "Corruption Separation",
    tier: "Unique",
    group: "art",
    color: "#93c5fd",
    icon: Flame,
    description:
      "Mara's gift: separates corruption from a person and burns only that, and only when the person truly wants to be free.",
  },
];

export const ABILITY_GROUP_LABELS: Record<AbilityGroup, string> = {
  power: "Powers",
  beast: "Beast traits",
  element: "Elements",
  role: "Roles",
  art: "Arts & techniques",
};

export const TIER_ORDER: AbilityTier[] = [
  "Mythic",
  "Legendary",
  "Rare",
  "Exceptional",
  "Unique",
  "Ancient",
  "Standard",
  "Role",
];

export const TIER_LABELS: Record<AbilityTier, string> = {
  Mythic: "Mythic",
  Legendary: "Legendary",
  Rare: "Rare",
  Exceptional: "Exceptional",
  Unique: "Unique",
  Ancient: "Ancient",
  Standard: "Standard",
  Role: "Role",
};

/** "Omni Argon" / "omni-argon" / "omni_argon" all normalize the same way. */
export function normalizeAbilityKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

// Stored names that differ from the canonical registry label still resolve.
const ALIASES: Record<string, string> = {
  athenas_judgment: "athenas_judgement",
  athenas_judgement: "athenas_judgement",
  blue_flame: "duskmoor_blue_flame",
  blade: "gladiokinesis",
  combat_training: "combat_specialist",
  qahr: "qahr_al_wujud",
  twin_blades: "blades",
  energy_manipulation: "energy",
  role_captain: "captain",
  squad_captain: "captain",
  team_captain: "captain",
  role_leader: "leader",
  team_leader: "leader",
  role_director: "director",
  role_founder: "founder",
  co_founder: "founder",
  role_support: "support",
  supporting: "support",
  mainlead: "main_lead",
  main_protagonist: "main_lead",
  lead_protagonist: "main_lead",
  mainantagonist: "main_antagonist",
  main_villain: "main_antagonist",
  antivillain: "anti_villain",
  antihero: "anti_hero",
};

/** Canon ability assignments per canonical character name (lowercased). */
export const CANON_CHARACTER_ABILITIES: Record<string, string[]> = {
  ethan: ["aerokinesis", "wind_guardian", "energy", "wind_surge", "blood_manipulation"],
  "zayn hayes": ["astrapo_electrokinesis", "red_lightning", "crimson_astrapo", "lightning"],
  xinea: ["aether_dominion", "aether", "chaos_magic"],
  elizah: ["demonic_hemokinesis", "hemokinesis", "blood_manipulation", "omen_sight", "blood_art"],
  nilanjona: ["water_guardian", "hydrokinesis", "cryokinesis", "water"],
  grace: ["hydrokinesis", "athenas_judgement", "healing", "energy"],
  "ayaan siddique": ["super_speed", "tech_genius"],
  "samuel sterling": ["ghost_01_armament", "kinetic_suits", "combat_specialist"],
  david: ["destructive_legendary", "psychokinetic_daggers", "portal"],
  "alter david": ["ethereal_splicing", "reality_bend", "portal"],
  maliha: ["tech_genius", "healing", "psychokinetic_daggers"],
  "aariz maddox": ["bestiakinesis", "beast_transformation", "mimic_form", "nature_guardian"],
  saya: ["nature_guardian", "super_speed", "assassin"],
  "yoshiko arashi": ["draconic_flame", "shishjutsu", "chaos_order", "earth"],
  "kazumi kurahana": ["blades", "swordsman", "shadow_steps"],
  "mashiho kurohana": ["sword_master", "flame", "combat_specialist"],
  "kensho arashi": ["ancient_art", "tactician", "sword_master"],
  "altan el-mansur": ["qahr_al_wujud", "architect_cube_guardian", "gladiokinesis"],
  "silas duskmoor": ["demonic", "earth_guardian", "duskmoor_blue_flame"],
  "tedmond duskmoor": ["sword_master", "duskmoor_blue_flame", "authority"],
  "rowan colloway": ["duskmoor_blue_flame", "red_flame_magic", "flame"],
  "derek miles": ["vanguard_x_protocol", "super_soldier", "water_guardian"],
  "eldrich aldercrest": ["aldercrest_arcane", "cryokinesis", "ancient_art", "arcane_magic"],
  "damian brown": ["aldercrest_arcane", "rune_magic", "arcane_magic"],
  "steven aldercrest": ["architect_cube_guardian", "aldercrest_arcane", "authority"],
  khalid: ["gladiokinesis", "demonic_hemokinesis", "bloodbinding", "umbra_control", "errorcore"],
  "dorian cross": ["red_lightning", "astrapo_electrokinesis", "sword_master", "shadow_steps"],
  "weston hale": ["white_lightning_drive", "super_speed", "lightning"],
  lucas: ["super_speed", "velocity_genome", "wild_energy"],
  "lucan vale": ["velocity_genome", "super_speed", "lightning"],
  valeria: ["shadow_steps", "assassin", "gladiokinesis", "swordsman"],
  "elizabeth pristine": ["gladiokinesis", "prismorph", "vampire_hybrid"],
  arzuna: ["gladiokinesis", "blood_art", "destructive"],
  niharo: ["omni_ergon", "omni_argon", "draconic_flame"],
  arthur: ["dragon", "draconic_flame", "destructive_legendary"],
  "marcello corvani": ["combat_specialist", "tactician"],
  zaan: ["blood_art", "healing", "dark_magic", "assassin"],
  "alistair quinn": ["card_magic", "jester", "rune_magic"],
  "riven creed": ["errorcore", "tech_genius"],
  "ramiz al-ahd": ["architect_cube_guardian", "authority", "ancient_art"],
  "anna al-ahd": ["tactician", "combat_specialist"],
  "issabela al-ahd": ["rune_magic", "tactician"],
  norman: ["combat_specialist", "demonic"],
  nur: ["demonic", "shadow_steps"],
  asetra: ["domain_expansion", "reality_bend", "manipulation"],
  nytheris: ["nature_guardian", "nature", "healing"],
  "prince of demons (sparda)": ["demonic", "sword_master", "dark_magic"],
  diablo: ["demonic", "draconic_flame", "destructive_legendary"],
  orion: ["tech_suits", "kinetic_suits", "sentinel_frame_tech"],
  "aeric valenheart": ["portal", "psychokinetic_daggers"],
  stitch: ["tech_genius", "tactician", "sentinel_frame_tech"],
  mephisto: ["manipulation", "dark_magic", "card_magic"],
  pride: ["flame", "sword_master"],
  sloth: ["regeneration", "dark_magic"],
};

const CUSTOM_STORAGE_KEY = "scu_custom_abilities";
const OVERRIDE_STORAGE_KEY = "scu_ability_overrides";

let registryVersion = 0;
const registryListeners = new Set<() => void>();

export function notifyAbilityRegistryChange() {
  registryVersion += 1;
  for (const fn of registryListeners) fn();
}

export function subscribeAbilityRegistry(fn: () => void) {
  registryListeners.add(fn);
  return () => {
    registryListeners.delete(fn);
  };
}

export function getAbilityRegistryVersion() {
  return registryVersion;
}

/** Admin-defined abilities persisted locally + mirrored to app_settings by the hub. */
export type CustomAbilityDef = AbilityDef;

function resolveAbilityIcon(icon: unknown): LucideIcon {
  if (typeof icon === "function") return icon as LucideIcon;
  if (icon && typeof icon === "object" && "$$typeof" in icon) return icon as LucideIcon;
  return Sparkles;
}

export function getCustomAbilities(): CustomAbilityDef[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed
          .filter((a) => a && typeof a.label === "string")
          .map((a) => ({ ...a, icon: resolveAbilityIcon(a.icon) }))
      : [];
  } catch {
    return [];
  }
}

export function setCustomAbilitiesCache(list: CustomAbilityDef[]) {
  try {
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* storage optional */
  }
  notifyAbilityRegistryChange();
}

export function saveCustomAbility(def: CustomAbilityDef) {
  const list = getCustomAbilities().filter(
    (a) => normalizeAbilityKey(a.key) !== normalizeAbilityKey(def.key),
  );
  list.push(def);
  setCustomAbilitiesCache(list);
}

export function removeCustomAbility(key: string) {
  const list = getCustomAbilities().filter(
    (a) => normalizeAbilityKey(a.key) !== normalizeAbilityKey(key),
  );
  setCustomAbilitiesCache(list);
}

// ---- Admin overrides: edit name/tier/color/description of ANY ability ----

/** Partial def applied on top of the resolved registry/custom ability. */
export type AbilityOverride = Partial<Omit<AbilityDef, "key">> & {
  /** Override which Codex branch/tab this ability/skill/role belongs to across all 5 UIs. */
  branch?: string | undefined;
  /** Override top-level sector (Ability / Skill / Role) across all 5 UIs. */
  sector?: AbilitySector | undefined;
  /** Optional sub-group label inside the branch (e.g. Flame, Blood Curse, Demonic). */
  sub?: string | undefined;
  /** Optional admin-selected emblem id from src/lib/emblem-catalog.ts across all 5 UIs. */
  emblem?: string | undefined;
  /** True when an admin deleted a built-in/canon/archive entry across all 5 UIs. */
  hidden?: boolean | undefined;
};

export function getAbilityOverrides(): Record<string, AbilityOverride> {
  try {
    const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function setAbilityOverridesCache(map: Record<string, AbilityOverride>) {
  setBranchOverrides(map);
  try {
    localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* storage optional */
  }
  notifyAbilityRegistryChange();
}

// Seed branch overrides immediately on module load in browser environments.
try {
  if (typeof localStorage !== "undefined") setBranchOverrides(getAbilityOverrides());
} catch {
  /* storage optional */
}

export function saveAbilityOverride(key: string, override: AbilityOverride) {
  const map = getAbilityOverrides();
  map[normalizeAbilityKey(key)] = override;
  setAbilityOverridesCache(map);
}

export function removeAbilityOverride(key: string) {
  const map = getAbilityOverrides();
  delete map[normalizeAbilityKey(key)];
  setAbilityOverridesCache(map);
}

function applyOverride(def: AbilityDef): AbilityDef {
  const o = getAbilityOverrides()[normalizeAbilityKey(def.key)];
  const groupColor =
    o?.color ?? branchColorForAbility(def.label, def.description, def.group, def.key) ?? def.color;
  if (!o) return { ...def, color: groupColor, icon: resolveAbilityIcon(def.icon) };
  return {
    ...def,
    ...o,
    color: groupColor,
    icon: resolveAbilityIcon(o.icon ?? def.icon),
  };
}

/** Registry + admin-defined customs with active overrides applied, for pickers and the Abilities Hub. */
export function allAbilityDefs(): AbilityDef[] {
  return [...ABILITY_REGISTRY, ...getCustomAbilities()].map(applyOverride);
}

const BY_KEY = new Map(ABILITY_REGISTRY.map((a) => [a.key, a]));
const BY_LABEL = new Map(ABILITY_REGISTRY.map((a) => [a.label.toLowerCase(), a]));
const CUSTOM_KEY = new Map<string, AbilityDef>();
const CUSTOM_LABEL = new Map<string, AbilityDef>();

function refreshCustomMaps() {
  CUSTOM_KEY.clear();
  CUSTOM_LABEL.clear();
  for (const a of getCustomAbilities()) {
    CUSTOM_KEY.set(a.key, a);
    CUSTOM_LABEL.set(a.label.toLowerCase(), a);
  }
}

function lookupBaseAbility(name: string): AbilityDef | null {
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();
  const key = normalizeAbilityKey(trimmed);
  refreshCustomMaps();
  const direct =
    BY_LABEL.get(lower) ?? BY_KEY.get(key) ?? CUSTOM_LABEL.get(lower) ?? CUSTOM_KEY.get(key);
  const alias = ALIASES[key];
  return direct ?? (alias ? (BY_KEY.get(alias) ?? null) : null);
}

/** Raw definition without overrides, used when computing override diffs on edit. */
export function baseAbilityDef(name: string): AbilityDef {
  return lookupBaseAbility(name) ?? genericAbility(name);
}

/** Resolve a stored ability string to its registry definition (or null if generic). */
export function lookupAbility(name: string): AbilityDef | null {
  const base = lookupBaseAbility(name);
  return base ? applyOverride(base) : null;
}

/** Fallback definition for custom abilities not in the registry. */
export function genericAbility(name: string): AbilityDef {
  return {
    key: normalizeAbilityKey(name),
    label: name,
    tier: "Standard",
    group: "power",
    color: "#8b93a7",
    icon: WandSparkles,
  };
}

export function abilityDef(name: string): AbilityDef {
  return lookupAbility(name) ?? applyOverride(genericAbility(name));
}

/** Sort abilities: highest tier first, then alpha. */
export function sortAbilities(names: string[]): string[] {
  const rank = (n: string) => {
    const t = abilityDef(n).tier;
    const i = TIER_ORDER.indexOf(t);
    return i < 0 ? TIER_ORDER.length : i;
  };
  return [...names].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Find every entity field (abilities + beast_traits) containing a name. */
export function entityHasAbility(
  e: { abilities?: string[] | null; beast_traits?: string[] | null },
  name: string,
): boolean {
  const key = normalizeAbilityKey(name);
  const has = (arr?: string[] | null) =>
    (arr ?? []).some((v) => {
      const d = abilityDef(v);
      return (
        normalizeAbilityKey(v) === key ||
        normalizeAbilityKey(d.label) === key ||
        normalizeAbilityKey(d.key) === key
      );
    });
  return has(e.abilities) || has(e.beast_traits);
}
