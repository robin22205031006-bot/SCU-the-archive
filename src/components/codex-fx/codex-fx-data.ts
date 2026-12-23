import { ABILITY_REGISTRY, abilityDef, type AbilityTier } from "@/lib/abilities";

export type CodexFxTier = AbilityTier;

export type CodexFxPhaseId = "invoke" | "resonance" | "release" | "aftermath";

export interface CodexFxPhase {
  id: CodexFxPhaseId;
  label: string;
  caption: string;
}

export interface CodexFxAbility {
  key: string;
  label: string;
  latinOrSubtitle: string;
  tier: CodexFxTier;
  tierRankLabel: string;
  c1: string;
  c2: string;
  wash: string;
  tempo: number;
  holders: string[];
  canonSummary: string;
  codexStoryNote: string;
  emblemConcept: string;
  motionStyle: string;
  isBespoke: boolean;
  group?: string;
  phases: [CodexFxPhase, CodexFxPhase, CodexFxPhase, CodexFxPhase];
}

export const CODEX_FX_EASE = [0.22, 1, 0.36, 1] as const;

export const CODEX_FX_BESPOKE_ABILITIES: CodexFxAbility[] = [
  // ---- Mythic (9) ----
  {
    key: "athenas_judgement",
    label: "Athena's Judgement",
    latinOrSubtitle: "Judicium Aureum · The Golden Court",
    tier: "Mythic",
    tierRankLabel: "Mythic · Sovereign Law",
    c1: "#ff4444",
    c2: "#f5c451",
    wash: "rgba(255, 68, 68, 0.14)",
    tempo: 6.4,
    isBespoke: true,
    holders: ["Grace", "Soa Aldercrest (1512–1515)"],
    canonSummary:
      "The Golden Court (Judicium Aureum): weighs absolute moral weight and delivers a verdict — guilty, dual fault, or innocent — and every verdict costs its holder empathy, sleep, and identity.",
    codexStoryNote:
      "When the Golden Eye opens in court, time partly halts and excuses strip away. Only the bare moral ledger remains between the scales.",
    emblemConcept:
      "Tilting sovereign balance scales framed by dual-fault concentric rings, sealed by a vertical crimson verdict blade.",
    motionStyle: "Weighted pendulum tilt, razor verdict strike, decaying court echo",
    phases: [
      {
        id: "invoke",
        label: "Summon",
        caption: "The Golden Court ring draws shut and halts the surrounding moment.",
      },
      {
        id: "resonance",
        label: "Weigh",
        caption: "Both pans oscillate against absolute moral weight without mercy or story.",
      },
      {
        id: "release",
        label: "Verdict",
        caption: "The crimson plumb line drops straight through the dual-fault axis.",
      },
      {
        id: "aftermath",
        label: "Cost",
        caption: "Scales settle into faint gold residue — empathy and memory spent.",
      },
    ],
  },
  {
    key: "aether_dominion",
    label: "Aether Dominion",
    latinOrSubtitle: "Stratum Void · Matter & Soul",
    tier: "Mythic",
    tierRankLabel: "Mythic · Apex",
    c1: "#b56bff",
    c2: "#e8d5ff",
    wash: "rgba(157, 78, 221, 0.18)",
    tempo: 6.8,
    isBespoke: true,
    holders: ["Xinea (Nyxia)"],
    canonSummary:
      "Control of the layer between matter and soul: phasing through anything, ignoring durability, and void blades that leave absence rather than wounds. The strongest ability in the SCU.",
    codexStoryNote:
      "Xinea's early fire and healing leaks were actually Aether bleeding through. Overuse brings numbness and detachment from physical reality.",
    emblemConcept:
      "Counter-rotating split heptagrams sheared by a pure void slit, crossed by a phasing blade and drifting absence shards.",
    motionStyle: "Counter-orbital shear, slit dilation, phase-shifted glint",
    phases: [
      {
        id: "invoke",
        label: "Unbind",
        caption: "The inner and outer heptagrams decouple across the matter–soul seam.",
      },
      {
        id: "resonance",
        label: "Phase",
        caption: "Solid lines turn translucent as attacks pass harmlessly through the slit.",
      },
      {
        id: "release",
        label: "Void Cut",
        caption: "A clean white-violet plane cleaves straight across, leaving pure absence.",
      },
      {
        id: "aftermath",
        label: "Numbness",
        caption: "Detached crystal shards drift slowly away in suspended silence.",
      },
    ],
  },
  {
    key: "omni_ergon",
    label: "Omni-Ergon",
    latinOrSubtitle: "Vas Universum · The Living Vessel",
    tier: "Mythic",
    tierRankLabel: "Mythic · Convergence",
    c1: "#7dd3fc",
    c2: "#fde68a",
    wash: "rgba(125, 211, 252, 0.15)",
    tempo: 5.8,
    isBespoke: true,
    holders: ["Niharo"],
    canonSummary:
      "Absorbs, stores, converts, and releases any energy. A container that survives the elements flowing through him, rather than a ruler of them.",
    codexStoryNote:
      "Raised by Kael Agharri, Niharo carries Pyrokinesis and Molten Flame alongside Omni-Ergon — fire feeds him, lightning charges him, and impacts are swallowed.",
    emblemConcept:
      "Six elemental intake arcs converging along curved channels into a luminous hexagonal vessel and white-gold core.",
    motionStyle: "Inward siphon currents, core compression, prism discharge",
    phases: [
      {
        id: "invoke",
        label: "Open",
        caption: "Six outer conduits unfold to accept incoming flame, shock, and force.",
      },
      {
        id: "resonance",
        label: "Absorb",
        caption: "Distinct energy streams spiral inward toward the hexagonal capacitor.",
      },
      {
        id: "release",
        label: "Convert",
        caption: "The stored charge condenses white-gold and surges outward evenly.",
      },
      {
        id: "aftermath",
        label: "Contain",
        caption: "Residual rings settle cleanly inside the unbreakable vessel rim.",
      },
    ],
  },
  {
    key: "wind_guardian",
    label: "Wind Guardian",
    latinOrSubtitle: "Custos Venti · Yasnaya Gale",
    tier: "Mythic",
    tierRankLabel: "Mythic · Element Guardian",
    c1: "#38bdf8",
    c2: "#a7f3d0",
    wash: "rgba(56, 189, 248, 0.14)",
    tempo: 5.2,
    isBespoke: true,
    holders: ["Ethan Thorne"],
    canonSummary:
      "Elemental guardianship of wind — storm-crowned authority over gales, pressure fronts, and high-altitude sky.",
    codexStoryNote:
      "Ethan claims the Wind Guardian title after defeating it at Yasnaya in Season 5, manifesting Wind Guardian Mode in the final fight against Isaac. Outranked by Sky Guardian.",
    emblemConcept:
      "Three calligraphic storm-spiral bands swirling around an offset wind-rose compass needle and hollow eye.",
    motionStyle: "Whip-fast spiral curl, compass lock, breath-like tailwind release",
    phases: [
      {
        id: "invoke",
        label: "Gather",
        caption: "Air pressure drops as three outer gale bands begin sweeping inward.",
      },
      {
        id: "resonance",
        label: "Spiral",
        caption: "The wind-rose eye steadies while concentric cyclones accelerate.",
      },
      {
        id: "release",
        label: "Gale",
        caption: "Calligraphic gusts snap outward on opposing tangential curves.",
      },
      {
        id: "aftermath",
        label: "Drift",
        caption: "Thin slipstream arcs trail softly past the cardinal tips.",
      },
    ],
  },
  {
    key: "water_guardian",
    label: "Water Guardian",
    latinOrSubtitle: "Custos Aquae · White Silence",
    tier: "Mythic",
    tierRankLabel: "Mythic · Element Guardian",
    c1: "#38bdf8",
    c2: "#d9ecfa",
    wash: "rgba(2, 132, 199, 0.16)",
    tempo: 6.6,
    isBespoke: true,
    holders: ["Nilanjona"],
    canonSummary:
      "Elemental guardianship of water — absolute tidal command that unlocks Cryokinesis, glacial armor, and permanent winter in guardian state.",
    codexStoryNote:
      "Connected to the Nezha frost school and Hibernal Sovereign State, turning fluid momentum into razor-still White Silence.",
    emblemConcept:
      "Concentric tidal ripples tightening inward into a six-pointed cryo-lotus crystalline lock.",
    motionStyle: "Liquid ripple expansion transitioning into razor crystalline lock",
    phases: [
      {
        id: "invoke",
        label: "Tide",
        caption: "Calm dark currents swell into layered concentric surface rings.",
      },
      {
        id: "resonance",
        label: "Stillness",
        caption: "Motion drains from the basin as frost veins align along six axes.",
      },
      {
        id: "release",
        label: "White Silence",
        caption: "Water snaps solid mid-ripple into a faceted cryo-lotus crystal.",
      },
      {
        id: "aftermath",
        label: "Rime",
        caption: "Glacial facets gleam faintly across the outer rim.",
      },
    ],
  },
  {
    key: "fire_guardian",
    label: "Fire Guardian",
    latinOrSubtitle: "Custos Ignis · Unclaimed Seat",
    tier: "Mythic",
    tierRankLabel: "Mythic · Element Guardian",
    c1: "#ff5b3b",
    c2: "#fbbf24",
    wash: "rgba(239, 68, 68, 0.15)",
    tempo: 5.0,
    isBespoke: true,
    holders: ["Unclaimed Seat"],
    canonSummary:
      "Elemental guardianship of fire — sovereign inferno command awaiting a bearer worthy of the crucible seat.",
    codexStoryNote:
      "Among the elemental seats, the Fire Guardian remains unnamed in the current chronicle — a dormant solar furnace waiting to crown its champion.",
    emblemConcept:
      "Six revolving flame petals encircling a white-hot solar teardrop, flanked by rising ember diamonds.",
    motionStyle: "Blazing petal orbit, breathing hearth core, ascending spark cadence",
    phases: [
      {
        id: "invoke",
        label: "Kindle",
        caption: "A pale ember catches inside the cold brass crucible ring.",
      },
      {
        id: "resonance",
        label: "Corona",
        caption: "Six sculpted flame petals revolve around the intensifying hearth.",
      },
      {
        id: "release",
        label: "Inferno",
        caption: "Petals flare wide while diamond sparks lift cleanly off the apex.",
      },
      {
        id: "aftermath",
        label: "Cinder",
        caption: "Soft amber heat haze lingers around the dormant crown.",
      },
    ],
  },
  {
    key: "nature_guardian",
    label: "Nature Guardian",
    latinOrSubtitle: "Custos Naturae · Life Branch",
    tier: "Mythic",
    tierRankLabel: "Mythic · Upper Guardian",
    c1: "#34d399",
    c2: "#bef264",
    wash: "rgba(52, 211, 153, 0.14)",
    tempo: 7.2,
    isBespoke: true,
    holders: ["Nytheris"],
    canonSummary:
      "Upper-level guardianship of living nature — Verdant Sphere techniques, living vine architecture, and restoration drawn from the Life branch.",
    codexStoryNote:
      "Nytheris stands present across eras as the Nature Guardian, ranking above standard elemental seats alongside the Sky Guardian.",
    emblemConcept:
      "Seed-of-life six-petal rosette woven with fine botanical stem lines and drifting pollen motes.",
    motionStyle: "Slow organic bloom, breathing phyllotaxis rotation, gentle spore drift",
    phases: [
      {
        id: "invoke",
        label: "Sprout",
        caption: "Central seed geometry wakes and traces its six symmetric petal arcs.",
      },
      {
        id: "resonance",
        label: "Weave",
        caption: "Living veins link the inner canopy to the surrounding astrolabe.",
      },
      {
        id: "release",
        label: "Bloom",
        caption: "The full verdant rosette opens wide, releasing luminous pollen.",
      },
      {
        id: "aftermath",
        label: "Perennial",
        caption: "Roots settle deep as fresh spores float upward in slow rhythm.",
      },
    ],
  },
  {
    key: "sky_guardian",
    label: "Sky Guardian",
    latinOrSubtitle: "Custos Caeli · Zenith Crown",
    tier: "Mythic",
    tierRankLabel: "Mythic · Upper Guardian",
    c1: "#a78bfa",
    c2: "#7dd3fc",
    wash: "rgba(167, 139, 250, 0.16)",
    tempo: 5.6,
    isBespoke: true,
    holders: ["Ethan Thorne (post-Isaac)"],
    canonSummary:
      "Upper-level guardianship above the element guardians — command of heavens, thunderheads, storms, and absolute aerial dominion.",
    codexStoryNote:
      "Not an element itself, the Sky Guardian outranks Wind Guardian. Ethan ascends to this seat after ending the conflict with Isaac.",
    emblemConcept:
      "Sweeping horizon vault arcs beneath twin lightning needles and a crowned zenith sun-eye.",
    motionStyle: "High-altitude sweep, twin bolt flash, serene zenith suspension",
    phases: [
      {
        id: "invoke",
        label: "Ascend",
        caption: "Twin cloud-vault arcs part to expose the upper atmospheric seal.",
      },
      {
        id: "resonance",
        label: "Charge",
        caption: "The zenith eye narrows between symmetric needles of stored skyfire.",
      },
      {
        id: "release",
        label: "Tempest",
        caption: "Twin lightning spears flash downward beneath the open heavens.",
      },
      {
        id: "aftermath",
        label: "Horizon",
        caption: "Clear upper air holds a quiet violet ring above the clouds.",
      },
    ],
  },
  {
    key: "earth_guardian",
    label: "Earth Guardian",
    latinOrSubtitle: "Custos Terrae · Unclaimed Seat",
    tier: "Mythic",
    tierRankLabel: "Mythic · Element Guardian",
    c1: "#f59e0b",
    c2: "#b45309",
    wash: "rgba(217, 119, 6, 0.15)",
    tempo: 7.0,
    isBespoke: true,
    holders: ["Unclaimed Seat"],
    canonSummary:
      "Elemental guardianship of earth — absolute command of bedrock, tectonic elevation, and living terrain.",
    codexStoryNote:
      "Like Fire, the Earth Guardian seat remains unnamed in the Chronicle — a sleeping fault-line throne anchored deep below the crust.",
    emblemConcept:
      "Stepped octagonal bedrock plates flanking four lifting monolith slabs over a glowing amber fault core.",
    motionStyle: "Tectonic heave, heavy stone lock, low seismic pulse",
    phases: [
      {
        id: "invoke",
        label: "Fracture",
        caption: "Amber seam light threads cleanly between the stepped octagon plates.",
      },
      {
        id: "resonance",
        label: "Anchor",
        caption: "Four cardinal monoliths draw steady pressure from the mantle core.",
      },
      {
        id: "release",
        label: "Upheaval",
        caption: "Bedrock slabs lift outward in unison around the exposed fault line.",
      },
      {
        id: "aftermath",
        label: "Bedrock",
        caption: "The outer perimeter settles heavy, level, and immovable.",
      },
    ],
  },

  // ---- Ancient (2) ----
  {
    key: "blood_art",
    label: "Blood Art",
    latinOrSubtitle: "Ars Sanguinis · Lineage Curse",
    tier: "Ancient",
    tierRankLabel: "Ancient · Lineage Art",
    c1: "#dc2626",
    c2: "#fda4af",
    wash: "rgba(153, 27, 27, 0.18)",
    tempo: 5.4,
    isBespoke: true,
    holders: ["Khalid", "Kelvan"],
    canonSummary:
      "Lineage-bound blood techniques passed down through ancient clans — fierce regeneration, iron-laced control, and crimson rite constructs.",
    codexStoryNote:
      "Disrupted by El-Mansur's overcharged Red Lightning. Khalid's blood regeneration pushed past Dorian until Valeria ended it with Kara Yazgı.",
    emblemConcept:
      "Rotating forged iron crescents enclosing an arterial diamond knot, falling lineage drop, and double heartbeat pulse.",
    motionStyle: "Systole–diastole pulse, iron crescent sweep, crimson drop draw",
    phases: [
      {
        id: "invoke",
        label: "Offer",
        caption: "The central lineage drop condenses inside the dark iron seal.",
      },
      {
        id: "resonance",
        label: "Pulse",
        caption: "A sharp double heartbeat echoes through the arterial diamond knot.",
      },
      {
        id: "release",
        label: "Rite",
        caption: "Opposing iron crescents shear outward with bright arterial threads.",
      },
      {
        id: "aftermath",
        label: "Stain",
        caption: "The crimson seal cools back to dark burgundy stillness.",
      },
    ],
  },
  {
    key: "ancient_art",
    label: "Ancient Art",
    latinOrSubtitle: "Ars Antiqua · First Discipline",
    tier: "Ancient",
    tierRankLabel: "Ancient · Foundational",
    c1: "#d6d3d1",
    c2: "#c29b61",
    wash: "rgba(194, 155, 97, 0.14)",
    tempo: 7.8,
    isBespoke: true,
    holders: ["Pre-Modern Lineage"],
    canonSummary:
      "Traditional foundational discipline predating modern power classifications — carved geometry, breath discipline, and enduring structural forms.",
    codexStoryNote:
      "Older than the recorded elemental hierarchy and bloodline feuds; the Archive preserves it as the quiet ink template beneath later arts.",
    emblemConcept:
      "Carved ink circle enclosing a sacred square that turns 45° upon release, guarded by four bronze seal brackets.",
    motionStyle: "Calligraphic stroke draw, 45° sacred rotation, stone-seal calm",
    phases: [
      {
        id: "invoke",
        label: "Trace",
        caption: "A single dry-brush ink circle closes around the center meridian.",
      },
      {
        id: "resonance",
        label: "Align",
        caption: "Four bronze seal brackets square themselves to the old compass.",
      },
      {
        id: "release",
        label: "Turn",
        caption: "The inner sacred square rotates forty-five degrees to complete the octet.",
      },
      {
        id: "aftermath",
        label: "Preserve",
        caption: "Measured lines rest cleanly like chiseled script on parchment.",
      },
    ],
  },

  // ---- Legendary (10) ----
  {
    key: "qahr_al_wujud",
    label: "Qahr al-Wujud",
    latinOrSubtitle: "Imperium Existentiae · Subjugation of Existence",
    tier: "Legendary",
    tierRankLabel: "Legendary · Order Law",
    c1: "#eab308",
    c2: "#fef3c7",
    wash: "rgba(234, 179, 8, 0.16)",
    tempo: 6.2,
    isBespoke: true,
    holders: ['Altan "Agnus" El-Mansur'],
    canonSummary:
      "Command over existence: reality treats his will as the highest priority inside his radius. Blunt, overwhelming authority with no fine control.",
    codexStoryNote:
      "In the Codex Order branch, Agnus's Command Radius bends gravity and forces instinctual submission without lifting a finger.",
    emblemConcept:
      "Three-pointed sovereign crown suspended above nested decree rings that compress downward like falling gravity.",
    motionStyle: "Gather–hold–collapse pressure decree, heavy golden corona",
    phases: [
      {
        id: "invoke",
        label: "Decree",
        caption: "The outer command perimeter snaps open around the sovereign axis.",
      },
      {
        id: "resonance",
        label: "Weight",
        caption: "Invisible pressure gathers across the crown and draws gravity taut.",
      },
      {
        id: "release",
        label: "Collapse",
        caption: "Every concentric ring slams flat under absolute existential command.",
      },
      {
        id: "aftermath",
        label: "Hush",
        caption: "Bent air hangs still around the pale gold throne line.",
      },
    ],
  },
  {
    key: "omni_argon",
    label: "Omni Argon",
    latinOrSubtitle: "Argon Omnia · Prismatic Union",
    tier: "Legendary",
    tierRankLabel: "Legendary · Convergence",
    c1: "#7dd3fc",
    c2: "#e0e7ff",
    wash: "rgba(125, 211, 252, 0.16)",
    tempo: 5.8,
    isBespoke: true,
    holders: ["Archive Convergence"],
    canonSummary:
      "All-elements combined through an iridescent cyan lens — harmonious refraction of flame, gale, frost, shock, and force into one pure beam.",
    codexStoryNote:
      "Read as the chromatic sister plate to Omni-Ergon: less a rugged vessel of survival, more a perfected prism aligning every spectrum.",
    emblemConcept:
      "Faceted octagonal crystal refracting six chromatic rays outward from a white-cyan focal iris.",
    motionStyle: "Slow prismatic rotation, spectral ray pulse, lens snap",
    phases: [
      {
        id: "invoke",
        label: "Align",
        caption: "The eight facets lock onto the incoming elemental spectrum.",
      },
      {
        id: "resonance",
        label: "Refract",
        caption: "Cyan, violet, amber, and emerald wavelengths braid inside the glass.",
      },
      {
        id: "release",
        label: "Flash",
        caption: "All six refracted beams ignite simultaneously past the bezel.",
      },
      {
        id: "aftermath",
        label: "Afterglow",
        caption: "Faint iridescent halo traces slowly fade across the rim.",
      },
    ],
  },
  {
    key: "reality_bend",
    label: "Reality Bend",
    latinOrSubtitle: "Flexio Realitatis · Causal Warp",
    tier: "Legendary",
    tierRankLabel: "Legendary · Law Warp",
    c1: "#ef4444",
    c2: "#c084fc",
    wash: "rgba(220, 38, 38, 0.16)",
    tempo: 6.0,
    isBespoke: true,
    holders: ["Reality Law"],
    canonSummary:
      "Direct rewriting, distortion, and bending of physical and causal laws — folding space, twisting probability, and inverting local physics.",
    codexStoryNote:
      "Placed in the Codex Reality Bend law branch alongside Chaos, Space, and Time — where rule sets stop agreeing with one another.",
    emblemConcept:
      "Warped hyperbolic meridian lines shearing across an inverted crimson-violet singularity eye.",
    motionStyle: "Skewed meridian drift, fault-line tremor, inversion snap",
    phases: [
      {
        id: "invoke",
        label: "Warp",
        caption: "Straight compass lines begin curving out of Euclidean alignment.",
      },
      {
        id: "resonance",
        label: "Fold",
        caption: "Twin causal planes slide past each other in red-violet tension.",
      },
      {
        id: "release",
        label: "Rewrite",
        caption: "The central seam inverts and re-pins the surrounding geometry.",
      },
      {
        id: "aftermath",
        label: "Scar",
        caption: "Faint mismatched arcs linger where law bent and stayed crooked.",
      },
    ],
  },
  {
    key: "astrapo_electrokinesis",
    label: "Astrapo-Electrokinesis",
    latinOrSubtitle: "Astrapo Fulmen · Sovereign Storm",
    tier: "Legendary",
    tierRankLabel: "Legendary · Primary Storm",
    c1: "#3b82f6",
    c2: "#fde047",
    wash: "rgba(59, 130, 246, 0.16)",
    tempo: 4.8,
    isBespoke: true,
    holders: ["Zayn Hayes"],
    canonSummary:
      "Control of the whole electrical phenomenon — charge, discharge, thunderclap shockwaves, ion acceleration, and muscle-locking Volt Bind.",
    codexStoryNote:
      "Zayn's primary discipline in the Lightning branch, serving as the precise foundation beneath both Volt Bind and his later Crimson Astrapo.",
    emblemConcept:
      "Twin braided storm arcs surrounding a sharp spearhead lightning coil and concentric capacitor ticks.",
    motionStyle: "High-frequency snap, rhythmic charge ticks, twin bolt flash",
    phases: [
      {
        id: "invoke",
        label: "Ionize",
        caption: "Static ticks wake around the outer brass capacitor track.",
      },
      {
        id: "resonance",
        label: "Coil",
        caption: "Electric charge climbs rapidly between opposing conductor rings.",
      },
      {
        id: "release",
        label: "Astrapo Bolt",
        caption: "A blinding blue-gold spear cleaves dead center with thunder.",
      },
      {
        id: "aftermath",
        label: "Arc",
        caption: "Thin residual filaments snap harmlessly across the perimeter.",
      },
    ],
  },
  {
    key: "aether",
    label: "Aether",
    latinOrSubtitle: "Aether Prima · Phase Essence",
    tier: "Legendary",
    tierRankLabel: "Legendary · Phase Energy",
    c1: "#a855f7",
    c2: "#e9d5ff",
    wash: "rgba(168, 85, 247, 0.16)",
    tempo: 6.2,
    isBespoke: true,
    holders: ["Xinea"],
    canonSummary:
      "Xinea's luminous purple aetheric energy — the raw intangible precursor to full Aether Dominion, humming between physical touch and soul.",
    codexStoryNote:
      "Before Xinea understood the void plane, Aether surfaced in quiet violet surges that defied ordinary shields and detection.",
    emblemConcept:
      "Three nested phase-shifted diamonds sliding gently out of sync around a four-point violet star.",
    motionStyle: "Silky diamond offset, breathing translucency, calm star pulse",
    phases: [
      {
        id: "invoke",
        label: "Hum",
        caption: "Inner violet facets separate cleanly from the physical outline.",
      },
      {
        id: "resonance",
        label: "Slip",
        caption: "Three translucent diamonds breathe slowly out of phase.",
      },
      {
        id: "release",
        label: "Surge",
        caption: "The central star widens into a pure lavender shock diamond.",
      },
      {
        id: "aftermath",
        label: "Mist",
        caption: "Soft lilac edges settle quietly back toward alignment.",
      },
    ],
  },
  {
    key: "blood_manipulation",
    label: "Blood Manipulation",
    latinOrSubtitle: "Dominium Sanguinis · Scarlet Arsenal",
    tier: "Legendary",
    tierRankLabel: "Legendary · Hemokinesis",
    c1: "#dc2626",
    c2: "#fca5a5",
    wash: "rgba(185, 28, 28, 0.16)",
    tempo: 5.2,
    isBespoke: true,
    holders: ["Khalid"],
    canonSummary:
      "Shapes and weaponizes blood into crimson lances, arterial shields, whips, and high-pressure volley strikes.",
    codexStoryNote:
      "Where Blood Art carries the ancient clan ritual, Blood Manipulation renders the force brutally tactical — forged spikes and razor arcs.",
    emblemConcept:
      "Crossing crimson lance needles orbiting a swirling vascular ring flanked by hovering arterial beads.",
    motionStyle: "Whip-ring orbit, razor lance convergence, crisp arterial pulse",
    phases: [
      {
        id: "invoke",
        label: "Draw",
        caption: "Loose crimson beads gather rapidly along the outer ring.",
      },
      {
        id: "resonance",
        label: "Forge",
        caption: "Fluid strands harden into four symmetric arterial lances.",
      },
      {
        id: "release",
        label: "Volley",
        caption: "Crossed needles thrust inward and flare outward in unison.",
      },
      {
        id: "aftermath",
        label: "Settle",
        caption: "Dark ruby droplets hover lightly around the quiet center.",
      },
    ],
  },
  {
    key: "red_lightning",
    label: "Red Lightning",
    latinOrSubtitle: "Fulmen Rubrum · Bloodline Storm",
    tier: "Legendary",
    tierRankLabel: "Legendary · Rare Bloodline",
    c1: "#ef4444",
    c2: "#ff9a8c",
    wash: "rgba(239, 68, 68, 0.18)",
    tempo: 4.4,
    isBespoke: true,
    holders: ["Dorian Cross", "Zayn Hayes"],
    canonSummary:
      "The El-Mansur bloodline's overcharged scarlet lightning: faster than normal lightning, unstable, harder to absorb, and lethal to Blood Art.",
    codexStoryNote:
      "Rare even within El-Mansur, Red Lightning skips most heirs. Its erratic frequency violently disrupts Khalid's blood regeneration.",
    emblemConcept:
      "Jagged scarlet lightning forks bursting off an unstable cracked bloodline crest with sharp pulse rings.",
    motionStyle: "Jittered scarlet strobe, volatile radial arcs, disruptive snap",
    phases: [
      {
        id: "invoke",
        label: "Spill",
        caption: "Erratic crimson charge leaks across the hairline seal.",
      },
      {
        id: "resonance",
        label: "Overcharge",
        caption: "Forked current thrashes violently inside the unstable crest.",
      },
      {
        id: "release",
        label: "Disrupt",
        caption: "A jagged scarlet blast fractures outward, severing blood ties.",
      },
      {
        id: "aftermath",
        label: "Scorch",
        caption: "Sharp coral sparks flicker quietly around the darkened core.",
      },
    ],
  },
  {
    key: "demonic",
    label: "Demonic",
    latinOrSubtitle: "Essentia Abyssi · Dark Covenant",
    tier: "Legendary",
    tierRankLabel: "Legendary · Abyssal",
    c1: "#9333ea",
    c2: "#ef4444",
    wash: "rgba(124, 58, 237, 0.18)",
    tempo: 6.4,
    isBespoke: true,
    holders: ["Khalid"],
    canonSummary:
      "Abyssal demonic essence amplifying lethality, cursed markings, shadow aggression, and relentless combat aura.",
    codexStoryNote:
      "Paired in the Codex with demonic red shadows rather than ordinary darkness — an invasive hunger that twists everything inside its reach.",
    emblemConcept:
      "Curved obsidian crescent horns framing a rotating hex sigil and rising violet-crimson flame tongues.",
    motionStyle: "Ominous slow horn sweep, counter-rotating curse hex, ember lick",
    phases: [
      {
        id: "invoke",
        label: "Unseal",
        caption: "Dark curved horns rise above the waking abyssal ring.",
      },
      {
        id: "resonance",
        label: "Corrupt",
        caption: "The crimson-edged hex sigil spins steadily inside shadow flame.",
      },
      {
        id: "release",
        label: "Manifest",
        caption: "Deep violet and scarlet aura surges past the outer seal.",
      },
      {
        id: "aftermath",
        label: "Linger",
        caption: "Smoldering dark violet embers curl softly around the base.",
      },
    ],
  },
  {
    key: "draconic_flame",
    label: "Draconic Flame",
    latinOrSubtitle: "Ignis Draconis · Apex Dragonfire",
    tier: "Legendary",
    tierRankLabel: "Legendary · Dragon Lineage",
    c1: "#f97316",
    c2: "#fde047",
    wash: "rgba(249, 115, 22, 0.18)",
    tempo: 5.0,
    isBespoke: true,
    holders: ["Arthur", "Freya", "Gabriel"],
    canonSummary:
      "Apex dragonfire roaring with scorching breath, molten heat compression, and relentless thermal pressure far above standard Pyrokinesis.",
    codexStoryNote:
      "Tied directly to Dragon Physiology and the Dragon Mother lineage — heat dense enough to crack stone armor on contact.",
    emblemConcept:
      "Sweeping dragon-wing thermal arcs framing a layered breath vortex and rising scale sparks.",
    motionStyle: "Winged thermal flare, roaring core expansion, ascending spark stream",
    phases: [
      {
        id: "invoke",
        label: "Inhale",
        caption: "Molten heat draws back inside the sweeping crimson wing-arcs.",
      },
      {
        id: "resonance",
        label: "Furnace",
        caption: "Compressed golden breath glows fierce between scaled flanks.",
      },
      {
        id: "release",
        label: "Roar",
        caption: "Dragonfire surges upward in broad layered flame plumes.",
      },
      {
        id: "aftermath",
        label: "Ash",
        caption: "Glowing scale embers lift slowly off the hot brass ring.",
      },
    ],
  },
  {
    key: "destructive_legendary",
    label: "Destructive (Legendary)",
    latinOrSubtitle: "Cataclysmus · Kinetic Ruin",
    tier: "Legendary",
    tierRankLabel: "Legendary · Cataclysm",
    c1: "#ef4444",
    c2: "#f59e0b",
    wash: "rgba(220, 38, 38, 0.18)",
    tempo: 4.6,
    isBespoke: true,
    holders: ["Cataclysm Tier"],
    canonSummary:
      "Cataclysmic kinetic devastation engineered to shatter fortified terrain, armor lines, and barrier structures in one clean blast.",
    codexStoryNote:
      "Represents pure unrestrained kinetic output — no elemental trickery, only overwhelming concussive rupture.",
    emblemConcept:
      "Fracturing shockwave octagon plates exploding outward from a compressed white-amber impact core.",
    motionStyle: "Compression hold, violent radial rupture, settling debris ring",
    phases: [
      {
        id: "invoke",
        label: "Compress",
        caption: "Four impact plates lock tight around a trembling amber core.",
      },
      {
        id: "resonance",
        label: "Fracture",
        caption: "Radial fault lines blaze bright white before the casing gives.",
      },
      {
        id: "release",
        label: "Shatter",
        caption: "Shards burst wide across a double concussive shockwave.",
      },
      {
        id: "aftermath",
        label: "Rubble",
        caption: "Outward fragments hang quiet amid thinning ember dust.",
      },
    ],
  },

  // ---- Unique (10 top canon) ----
  {
    key: "prismorph",
    label: "Prismorph Adaptive Shapeshifting",
    latinOrSubtitle: "Forma Mutabilis · Demon–Dragon Weave",
    tier: "Unique",
    tierRankLabel: "Unique · Adaptive Form",
    c1: "#d4af37",
    c2: "#f472b6",
    wash: "rgba(212, 175, 55, 0.16)",
    tempo: 5.4,
    isBespoke: true,
    holders: ["Pristine"],
    canonSummary:
      "Real-time adaptive shapeshifting born from demon and dragon blood — rewriting anatomy mid-stride for speed, precision cuts, and after-image evasion.",
    codexStoryNote:
      "Favors agility over brute force: Razor Waltz targets joints and spell anchors while Bloodstep Mirage slips behind the foe.",
    emblemConcept:
      "Two shifting triangular prism facets orbiting a segmented gilded chameleon diamond.",
    motionStyle: "Fluid morph rotation, counter-phase facet glide, prism glint",
    phases: [
      {
        id: "invoke",
        label: "Shift",
        caption: "Gilded anatomy plates unlock and begin sliding out of symmetry.",
      },
      {
        id: "resonance",
        label: "Adapt",
        caption: "Dual demon–dragon facets mirror every incoming angle seamlessly.",
      },
      {
        id: "release",
        label: "Razor Waltz",
        caption: "Prism blades snap sharply inward across six mirror lines.",
      },
      {
        id: "aftermath",
        label: "Mirage",
        caption: "A pale pink after-image lingers quietly behind the resting form.",
      },
    ],
  },
  {
    key: "azure_revenant_state",
    label: "Azure Revenant State",
    latinOrSubtitle: "Status Spectri · Cyan–Violet Wake",
    tier: "Unique",
    tierRankLabel: "Unique · Revenant State",
    c1: "#22d3ee",
    c2: "#a78bfa",
    wash: "rgba(8, 145, 178, 0.18)",
    tempo: 5.8,
    isBespoke: true,
    holders: ["Arzuna"],
    canonSummary:
      "A heightened cyan-violet revenant aura surging past mortal poise — spectral speed, sharpened senses, and cold tidal ferocity.",
    codexStoryNote:
      "Linked in the archive lineage directly after Blood Resonance, crowning Arzuna's emotional bond power in a serene, chilling glow.",
    emblemConcept:
      "Twin ascending spirit horns framing a pulsing cyan revenant core and pale violet halo.",
    motionStyle: "Calm spectral rise, dual-hue halo breath, cold wake ripple",
    phases: [
      {
        id: "invoke",
        label: "Wake",
        caption: "A quiet cyan mist pools beneath the twin revenant arcs.",
      },
      {
        id: "resonance",
        label: "Attune",
        caption: "Cyan and violet rings slip into harmonious counter-orbit.",
      },
      {
        id: "release",
        label: "Revenant",
        caption: "The spectral crown flares wide in icy luminescent poise.",
      },
      {
        id: "aftermath",
        label: "Haze",
        caption: "Pale sea-glass glow hangs suspended above the outer bezel.",
      },
    ],
  },
  {
    key: "paleborne_nightmare",
    label: "Paleborne Nightmare Dominion",
    latinOrSubtitle: "Regnum Noctis · The Paleborne",
    tier: "Unique",
    tierRankLabel: "Unique · Dominion",
    c1: "#eab308",
    c2: "#ef4444",
    wash: "rgba(234, 179, 8, 0.14)",
    tempo: 6.2,
    isBespoke: true,
    holders: ['Norman "The Paleborne"'],
    canonSummary:
      "Predatory red-and-gold nightmare dominion — victims do not see monsters; they witness themselves failing from the inside out.",
    codexStoryNote:
      "Canon spelling is Paleborne. Through Pale Whisper and Nightfall Choir, Norman bends quiet self-doubt into paralyzing certainty.",
    emblemConcept:
      "Jagged seven-peak Paleborne crown suspended over an unblinking crimson nightmare eye.",
    motionStyle: "Slow watchful hover, subtle iris dilation, hushed gold tremor",
    phases: [
      {
        id: "invoke",
        label: "Whisper",
        caption: "The jagged Paleborne crown takes shape out of quiet shadow.",
      },
      {
        id: "resonance",
        label: "Observe",
        caption: "The scarlet iris widens slowly, mirroring every hidden doubt.",
      },
      {
        id: "release",
        label: "Choir",
        caption: "Predatory gold rays flare beneath the locked nightmare gaze.",
      },
      {
        id: "aftermath",
        label: "Echo",
        caption: "Only the faint crimson pupil remains lit inside the dark ring.",
      },
    ],
  },
  {
    key: "omen_sight",
    label: "Omen Sight",
    latinOrSubtitle: "Visus Ominis · Crimson Fracture",
    tier: "Unique",
    tierRankLabel: "Unique · Premonition",
    c1: "#e11d48",
    c2: "#fda4af",
    wash: "rgba(225, 29, 72, 0.16)",
    tempo: 6.0,
    isBespoke: true,
    holders: ['Elizah "The Omen"'],
    canonSummary:
      "Premonitory crimson sight revealing fractures in fate, approaching catastrophe, and the hidden fault lines of bloodlines.",
    codexStoryNote:
      "Tied directly to Elizah's burden as The Omen — seeing the break before anyone else speaks a word.",
    emblemConcept:
      "Split rose-crimson foresight eye crossed by fine hairline fracture lines and three tiny fate dots.",
    motionStyle: "Deliberate eyelid draw, fracture glint, triple-dot alignment",
    phases: [
      {
        id: "invoke",
        label: "Focus",
        caption: "Three orbital fate markers snap onto the horizontal axis.",
      },
      {
        id: "resonance",
        label: "See",
        caption: "Fine crimson seams trace upcoming breaks across the lens.",
      },
      {
        id: "release",
        label: "Foretell",
        caption: "The omen eye opens wide and splits light along the fault line.",
      },
      {
        id: "aftermath",
        label: "Memory",
        caption: "The fracture cools softly into a thin pale-rose scar.",
      },
    ],
  },
  {
    key: "blood_resonance",
    label: "Blood Resonance",
    latinOrSubtitle: "Resonantia Sanguinis · Bonded Vein",
    tier: "Unique",
    tierRankLabel: "Unique · Vampiric Bond",
    c1: "#0891b2",
    c2: "#fb7185",
    wash: "rgba(8, 145, 178, 0.16)",
    tempo: 6.0,
    isBespoke: true,
    holders: ["Arzuna"],
    canonSummary:
      "Arzuna's emotion-bound vampirism: drinking the blood of someone she is bonded with leaves a resonant imprint echoing between both pulses.",
    codexStoryNote:
      "Pairs deep cerulean calm with fragile rose heartbeat threads — the emotional precursor to Azure Revenant State.",
    emblemConcept:
      "Interlocking teal and rose acoustic wave rings encircling a suspended twin drop.",
    motionStyle: "Coupled heartbeat ripple, harmonic wave crossfade, calm drift",
    phases: [
      {
        id: "invoke",
        label: "Imprint",
        caption: "Two slender rings drift close and share the first pulse.",
      },
      {
        id: "resonance",
        label: "Echo",
        caption: "Rose and cyan ripples travel smoothly outward in locked rhythm.",
      },
      {
        id: "release",
        label: "Harmonic",
        caption: "Both bonded waveforms amplify together across the full plate.",
      },
      {
        id: "aftermath",
        label: "Tether",
        caption: "A single quiet thread remains glowing between twin halves.",
      },
    ],
  },
  {
    key: "atomokinesis",
    label: "Atomokinesis",
    latinOrSubtitle: "Imperium Atomi · Matter Lattice",
    tier: "Unique",
    tierRankLabel: "Unique · Molecular",
    c1: "#e2e8f0",
    c2: "#7dd3fc",
    wash: "rgba(125, 211, 252, 0.14)",
    tempo: 5.2,
    isBespoke: true,
    holders: ["Asetra"],
    canonSummary:
      "Direct control of atoms: reshaping, disintegrating, and rebuilding physical matter cleanly from its fundamental orbital lattice.",
    codexStoryNote:
      "Listed among Asetra's canon powers (order unconfirmed) alongside Oneirokinesis and Psychological Dominion.",
    emblemConcept:
      "Three tilted elliptical electron orbits gliding around a luminous crystalline nucleus.",
    motionStyle: "Tri-axial orbital revolution, lattice expansion, clean pearl pulse",
    phases: [
      {
        id: "invoke",
        label: "Separate",
        caption: "The outer matter shell lifts apart into three pure orbital planes.",
      },
      {
        id: "resonance",
        label: "Orbit",
        caption: "Twin electrons glide smoothly around the pearl nucleus.",
      },
      {
        id: "release",
        label: "Rebuild",
        caption: "Orbits lock sharply tight as matter flashes bright ice-white.",
      },
      {
        id: "aftermath",
        label: "Lattice",
        caption: "Fine silver paths hold steady inside balanced equilibrium.",
      },
    ],
  },
  {
    key: "oneirokinesis",
    label: "Oneirokinesis",
    latinOrSubtitle: "Dominium Somnii · Lucid Spiral",
    tier: "Unique",
    tierRankLabel: "Unique · Dream Law",
    c1: "#a78bfa",
    c2: "#f5d0fe",
    wash: "rgba(167, 139, 250, 0.16)",
    tempo: 7.4,
    isBespoke: true,
    holders: ["Asetra"],
    canonSummary:
      "Entering and controlling dreams even while the target stands awake — endless lucid loops that blur waking resolve until collapse.",
    codexStoryNote:
      "From the Codex: Lucid Prison traps the mind inside an endless cycle, while Dream Collapse quietly erases the will without touching flesh.",
    emblemConcept:
      "Hypnotic nested crescent-spiral arcs cradling a drifting pearl moon and sleep star.",
    motionStyle: "Lullaby slow spiral rotation, gentle phase fade, lunar sway",
    phases: [
      {
        id: "invoke",
        label: "Hush",
        caption: "The crescent moon dips slowly into the lavender spiral ring.",
      },
      {
        id: "resonance",
        label: "Loop",
        caption: "Nested dream arcs revolve seamlessly without a visible seam.",
      },
      {
        id: "release",
        label: "Lucid Prison",
        caption: "Soft lilac echoes blossom outward until waking blurs away.",
      },
      {
        id: "aftermath",
        label: "Drift",
        caption: "A pale star hangs motionless inside the quiet crescent.",
      },
    ],
  },
  {
    key: "psychological_dominion",
    label: "Psychological Dominion",
    latinOrSubtitle: "Speculum Mentis · Amplified Mirror",
    tier: "Unique",
    tierRankLabel: "Unique · Mind Law",
    c1: "#be123c",
    c2: "#fecdd3",
    wash: "rgba(190, 18, 60, 0.16)",
    tempo: 6.4,
    isBespoke: true,
    holders: ["Asetra"],
    canonSummary:
      "Amplification, never illusion: takes the fear, jealousy, guilt, or desire already inside a mind and magnifies it until it commands every choice.",
    codexStoryNote:
      "Called Asetra's cruelest power in the Codex — it works on any species because it builds solely from what the victim already holds.",
    emblemConcept:
      "Split symmetrical mirror frame reflecting an inverted crimson teardrop and hairline crack.",
    motionStyle: "Symmetric reflection breathe, hairline fracture gleam, slow swing",
    phases: [
      {
        id: "invoke",
        label: "Reflect",
        caption: "The split crimson mirror aligns directly across the centerline.",
      },
      {
        id: "resonance",
        label: "Amplify",
        caption: "Echo diamonds widen cleanly on both sides of the fault seam.",
      },
      {
        id: "release",
        label: "Fear Bloom",
        caption: "Both mirrored halves pulse bright rose against absolute dark.",
      },
      {
        id: "aftermath",
        label: "Silence",
        caption: "Only the slender cracked meridian stays illuminated.",
      },
    ],
  },
  {
    key: "shishjutsu",
    label: "Shishōjutsu",
    latinOrSubtitle: "Ars Talismatis · Ofuda Seal",
    tier: "Unique",
    tierRankLabel: "Unique · Ritual Art",
    c1: "#dc2626",
    c2: "#f5e6c8",
    wash: "rgba(220, 38, 38, 0.15)",
    tempo: 6.6,
    isBespoke: true,
    holders: ["Yoshiko Arashi"],
    canonSummary:
      "Yoshiko's signature corpse manipulation through paper ofuda amulets — binding posture, rhythm, and combat resolve past the moment of death.",
    codexStoryNote:
      "Pairs traditional parchment seal strips with vermilion ink glyphs, framed like a calm temple stamp inside the folio.",
    emblemConcept:
      "Three vertical parchment ofuda strips suspended within a braided crimson binding ring.",
    motionStyle: "Gentle talisman sway, vermilion seal stamp glow, poised lock",
    phases: [
      {
        id: "invoke",
        label: "Bind",
        caption: "Three slender ofuda strips align neatly across the ink circle.",
      },
      {
        id: "resonance",
        label: "Inscribe",
        caption: "Vermilion calligraphy glows softly down each paper seal.",
      },
      {
        id: "release",
        label: "Command",
        caption: "Red binding threads snap taut from the central temple stamp.",
      },
      {
        id: "aftermath",
        label: "Still",
        caption: "Parchment strips sway gently to a measured ritual halt.",
      },
    ],
  },
  {
    key: "corruption_separation",
    label: "Corruption Separation",
    latinOrSubtitle: "Separatio Pura · Duskmoor Gift",
    tier: "Unique",
    tierRankLabel: "Unique · Purification",
    c1: "#93c5fd",
    c2: "#f8fafc",
    wash: "rgba(147, 197, 253, 0.16)",
    tempo: 7.0,
    isBespoke: true,
    holders: ["Mara"],
    canonSummary:
      "Mara's rare gift: separates corruption cleanly from a living soul and burns away only the taint — and only when the person consents to let it go.",
    codexStoryNote:
      "Paired in the archive lineage with Duskmoor Blue Flame as related Duskmoor gifts, never a coercive force.",
    emblemConcept:
      "Two parting crescent halves drawing pure sky-white flame away from a retreating dark core.",
    motionStyle: "Calm outward parting, luminous cleansing breath, tranquil settle",
    phases: [
      {
        id: "invoke",
        label: "Listen",
        caption: "The outer ring holds steady around the darkened central weight.",
      },
      {
        id: "resonance",
        label: "Separate",
        caption: "Twin azure crescents gently part shadow away from clean light.",
      },
      {
        id: "release",
        label: "Purify",
        caption: "A quiet white flame clears the center without scorching the rim.",
      },
      {
        id: "aftermath",
        label: "Restore",
        caption: "Clear sky-blue rings rest calm and whole.",
      },
    ],
  },
];

const BESPOKE_BY_KEY = new Map(CODEX_FX_BESPOKE_ABILITIES.map((a) => [a.key, a]));

function hashKey(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(183, 156, 255, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function lightenHex(hex: string, amount = 0.55): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#e8e4ff";
  const r = Math.min(
    255,
    Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * amount),
  );
  const g = Math.min(
    255,
    Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * amount),
  );
  const b = Math.min(
    255,
    Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * amount),
  );
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

const GROUP_SUBTITLE: Record<string, string> = {
  power: "Ars Potentiae · Sovereign Plate",
  art: "Ars Disciplinae · Form Plate",
  element: "Elementum · Primal Plate",
  beast: "Bestia · Wildform Plate",
  weapon: "Armamentum · Edge Plate",
  magic: "Arcana · Sigil Plate",
};

/**
 * Generates a cohesive Codex-style astrolabe plate for any ability in the archive
 * that does not yet have a hand-crafted bespoke plate.
 */
export function synthesizeCodexFxAbility(keyOrName: string): CodexFxAbility {
  const def = abilityDef(keyOrName);
  const existing = BESPOKE_BY_KEY.get(def.key);
  if (existing) return existing;

  const h = hashKey(def.key);
  const c1 = def.color || "#b79cff";
  const c2 = lightenHex(c1, 0.52);
  const sides = 5 + (h % 4); // 5, 6, 7, 8
  const groupLabel = GROUP_SUBTITLE[def.group] ?? "Codex · Archive Plate";

  return {
    key: def.key,
    label: def.label,
    latinOrSubtitle: `${groupLabel}`,
    tier: def.tier,
    tierRankLabel: `${def.tier} · Archive Plate`,
    c1,
    c2,
    wash: hexToRgba(c1, 0.14),
    tempo: 5.2 + (h % 20) * 0.12,
    holders: [],
    isBespoke: false,
    group: def.group,
    canonSummary:
      def.description ||
      `${def.label} — catalogued ${def.tier.toLowerCase()} ability within the Sentinels Cinematic Universe.`,
    codexStoryNote:
      "Rendered using the procedural Codex astrolabe template matched to this ability's tier, element hue, and registry class. Live wielders and story ties load straight from the archive below.",
    emblemConcept: `${sides}-point symmetric astrolabe seal tuned to ${def.group} geometry with dual orbital arcs.`,
    motionStyle: "Balanced orbital draw, phase shimmer, radial release pulse",
    phases: [
      {
        id: "invoke",
        label: "Trace",
        caption: `The ${sides}-fold seal draws cleanly around the ${def.label} axis.`,
      },
      {
        id: "resonance",
        label: "Attune",
        caption: "Dual harmonic rings lock into steady counter-rotation.",
      },
      {
        id: "release",
        label: "Trigger",
        caption: `${def.label} flares outward across the astrolabe crest.`,
      },
      {
        id: "aftermath",
        label: "Settle",
        caption: "Residual energy cools gently along the hairline perimeter.",
      },
    ],
  };
}

/**
 * Full catalogue of all 122 archive abilities as Codex plates:
 * 21 hand-crafted bespoke plates first, followed by synthesized plates for the rest.
 */
export const ALL_CODEX_FX_ABILITIES: CodexFxAbility[] = (() => {
  const seen = new Set<string>();
  const out: CodexFxAbility[] = [];
  for (const b of CODEX_FX_BESPOKE_ABILITIES) {
    seen.add(b.key);
    out.push(b);
  }
  for (const def of ABILITY_REGISTRY) {
    if (seen.has(def.key)) continue;
    seen.add(def.key);
    out.push(synthesizeCodexFxAbility(def.key));
  }
  return out;
})();

export function resolveCodexFxAbility(keyOrName?: string): CodexFxAbility {
  if (!keyOrName) return CODEX_FX_BESPOKE_ABILITIES[0]!;
  const def = abilityDef(keyOrName);
  return BESPOKE_BY_KEY.get(def.key) ?? synthesizeCodexFxAbility(def.key);
}

// Backwards-compatible alias
export const CODEX_FX_ABILITIES = CODEX_FX_BESPOKE_ABILITIES;
export const getCodexFxAbility = (key?: string) => (key ? resolveCodexFxAbility(key) : undefined);
