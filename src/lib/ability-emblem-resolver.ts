import type { NexusAbilityArt } from "@/lib/nexus-ability-art";

export type AbilityCustomEmblemKind =
  // Classic existing crests
  | "ofuda"
  | "dna-splice"
  | "omen-eye"
  | "blood-pact"
  | "umbra"
  | "error-glitch"
  | "velocity-helix"
  | "mimic-shift"
  | "twin-blades"
  | "energy-orb"
  | "wind-gale"
  | "time-hourglass"
  | "portal-rift"
  | "judgement-scales"
  | "authority-crown"
  | "sound-wave"
  | "shield-ward"
  | "cosmic-prism"
  | "alchemy-flask"
  | "ember-sigil"
  | "volt-coil"
  | "frost-crystal"
  | "cube-monolith"
  | "demonic-sigil"
  | "arcane-sigil"
  | "card-arcana"
  | "dragon-crest"
  | "serpent-fang"
  | "beast-claw"
  | "domain-mandala"
  | "cyber-core"
  | "tactical-reticle"
  | "vital-lotus"
  | "tidal-crest"
  | "terra-bastion"
  | "spatial-dagger"
  | "chaos-vortex"
  | "yin-yang-order"
  // Beasts · Predators
  | "bestia-crown"
  | "wolf-howl"
  | "tiger-stripe"
  | "lion-mane"
  | "hyena-jaw"
  | "panther-stalk"
  | "bear-roar"
  | "fox-kitsune"
  // Beasts · Dragons & Mythic
  | "draconic-flame"
  | "phoenix-wing"
  | "griffin-crest"
  | "hydra-crest"
  | "leviathan-fin"
  // Beasts · Snakes & Venoms
  | "cobra-hood"
  | "viper-strike"
  | "neurotoxin"
  | "cytotoxin"
  | "hemotoxin"
  | "viper-sense"
  | "acid-drop"
  | "plague-mist"
  | "venom-coil"
  | "spider-web"
  | "scorpion-tail"
  // Beasts · Canines & Extra Animals (future-ready)
  | "dog-crest"
  | "hound-track"
  | "mastiff-guard"
  | "jackal-crest"
  | "eagle-wing"
  | "owl-gaze"
  | "raven-crest"
  | "bat-wing"
  | "shark-fin"
  | "whale-tide"
  | "stag-antler"
  | "boar-tusk"
  | "ape-crest"
  | "mantis-scythe"
  | "horse-crest"
  // Vampire & Blood Curse
  | "vampire-fang"
  | "vampire-hybrid"
  | "vampiric-shift"
  | "blood-resonance"
  | "sanguine-shift"
  | "demonic-hemo"
  | "paleborne-crown"
  | "azure-revenant"
  // Story Powers, Skills & Roles
  | "mind-puppet"
  | "dream-spiral"
  | "atom-ring"
  | "curse-bind"
  | "spirit-flame"
  | "purify-halo"
  | "prism-shift"
  | "hyper-eye"
  | "reality-fracture"
  | "role-captain"
  | "role-director"
  | "role-founder"
  | "role-lead"
  | "role-antagonist"
  | "role-antivillain"
  // Story Traits & Skills
  | "athletic-sprint"
  | "valor-brave"
  | "science-genius"
  | "brutal-impact"
  | "strategist-chess"
  | "charisma-crest"
  | "cunning-mask"
  | "medic-cross"
  | "hacker-node"
  | "marksman-scope"
  | "martial-yin"
  | "survivor-pulse"
  | "calm-lotus"
  | "engineer-wrench"
  // Distinct Combat & Command Roles
  | "role-leader"
  | "role-assassin"
  | "role-spy"
  | "role-combat"
  | "role-tactician"
  | "role-support"
  // Canon Energy, Arcane, Beast & Venom Specifics
  | "omni-ergon-core"
  | "energy-absorb"
  | "energy-store"
  | "energy-convert"
  | "energy-release"
  | "energy-transfer"
  | "energy-recycle"
  | "softcore-plate"
  | "null-core"
  | "scarlet-orb"
  | "mind-enhance"
  | "conduit-pylon"
  | "red-tempest"
  | "smoke-shade"
  | "warden-mote"
  | "beast-communion"
  | "beast-conquest"
  | "spirit-kinship"
  | "corrosive-mist"
  | "blight-spore"
  | "toxin-blood"
  | "sword-master"
  // Extra Future Emblems
  | "sun-sigil"
  | "moon-sigil"
  | "gravity-well"
  | "star-forge"
  | "crystal-shard";

interface SemanticRule {
  pattern: RegExp;
  custom: AbilityCustomEmblemKind;
  nexusArt: NexusAbilityArt;
}

/**
 * Exact/specific rules run on the ability NAME first, then fallback to description.
 * This prevents broad description words (like "ice" in "service", "corrupt" in "corruption separation",
 * or "barrier" in "fire") from overriding an ability's true emblem.
 */
const SEMANTIC_RULES: readonly SemanticRule[] = [
  // ---- Specific Story Powers & Named Abilities ----
  {
    pattern: /shishjutsu|shishojutsu|ofuda|corpse manipulation|talisman|necromanc/i,
    custom: "ofuda",
    nexusArt: "spirit",
  },
  {
    pattern: /ethereal[\s_-]*splicing/i,
    custom: "dna-splice",
    nexusArt: "alchemy",
  },
  {
    pattern: /omen[\s_-]*sight|premonit|fractures in fate|foresight|prophec/i,
    custom: "omen-eye",
    nexusArt: "psychic",
  },
  {
    pattern: /architect[\s_-]*cube|cube guardian/i,
    custom: "cube-monolith",
    nexusArt: "cube-guardian",
  },
  {
    pattern: /chaos[\s_-]*(?:&|and)[\s_-]*order/i,
    custom: "yin-yang-order",
    nexusArt: "chaos-order",
  },
  {
    pattern:
      /psychokinetic[\s_-]*(?:spatial[\s_-]*)?daggers?|spatial[\s_-]*daggers?|dagger[\s_-]*portals?/i,
    custom: "spatial-dagger",
    nexusArt: "dagger-portals",
  },
  {
    pattern: /corruption[\s_-]*separation/i,
    custom: "purify-halo",
    nexusArt: "light",
  },
  {
    pattern: /duskmoor[\s_-]*blue[\s_-]*flame|blue[\s_-]*silence|blue[\s_-]*flame/i,
    custom: "spirit-flame",
    nexusArt: "fire",
  },
  {
    pattern: /curse[\s_-]*binding|kara[\s_-]*curse/i,
    custom: "curse-bind",
    nexusArt: "art",
  },
  {
    pattern: /atomokinesis/i,
    custom: "atom-ring",
    nexusArt: "alchemy",
  },
  {
    pattern: /oneirokinesis|dream[\s_-]*magic|lucid[\s_-]*dream/i,
    custom: "dream-spiral",
    nexusArt: "psychic",
  },
  {
    pattern: /psychological[\s_-]*manipulation|psychological[\s_-]*dominion|^manipulation$/i,
    custom: "mind-puppet",
    nexusArt: "psychic",
  },
  {
    pattern: /prismorph/i,
    custom: "prism-shift",
    nexusArt: "shapeshift",
  },
  {
    pattern: /hyperkinesis|predator[\s_-]*sense/i,
    custom: "hyper-eye",
    nexusArt: "psychic",
  },
  {
    pattern: /reality[\s_-]*bend/i,
    custom: "reality-fracture",
    nexusArt: "reality-bend",
  },
  {
    pattern: /domain[\s_-]*expansion/i,
    custom: "domain-mandala",
    nexusArt: "domain-expansion",
  },

  // ---- Roles (before generic keywords) ----
  {
    pattern: /\bcaptain\b/i,
    custom: "role-captain",
    nexusArt: "tactics",
  },
  {
    pattern: /\bdirector\b/i,
    custom: "role-director",
    nexusArt: "tactics",
  },
  {
    pattern: /\bfounder\b/i,
    custom: "role-founder",
    nexusArt: "authority",
  },
  {
    pattern: /\bmain[\s_-]*lead\b/i,
    custom: "role-lead",
    nexusArt: "light",
  },
  {
    pattern: /\b(?:main[\s_-]*)?antagonist\b/i,
    custom: "role-antagonist",
    nexusArt: "destruction",
  },
  {
    pattern: /\banti[\s_-]*(?:villain|hero)\b/i,
    custom: "role-antivillain",
    nexusArt: "shadow",
  },

  // ---- Vampire & Blood Curse (distinct Vampire vs Hybrid vs Shapeshifting vs Demonic!) ----
  {
    pattern: /vampire[\s_-]*hybrid/i,
    custom: "vampire-hybrid",
    nexusArt: "vampire",
  },
  {
    pattern: /vampiric[\s_-]*shapeshift/i,
    custom: "vampiric-shift",
    nexusArt: "vampire",
  },
  {
    pattern: /\bvampir(?:e|ism)\b/i,
    custom: "vampire-fang",
    nexusArt: "vampire",
  },
  {
    pattern: /azure[\s_-]*revenant/i,
    custom: "azure-revenant",
    nexusArt: "spirit",
  },
  {
    pattern: /paleborne/i,
    custom: "paleborne-crown",
    nexusArt: "vampire",
  },
  {
    pattern: /demonic[\s_-]*hemokinesis/i,
    custom: "demonic-hemo",
    nexusArt: "demonic-hemokinesis",
  },
  {
    pattern: /blood[\s_-]*resonance/i,
    custom: "blood-resonance",
    nexusArt: "blood",
  },
  {
    pattern: /sanguine[\s_-]*shift/i,
    custom: "sanguine-shift",
    nexusArt: "sanguine-shift",
  },
  {
    pattern:
      /bloodbinding|blood[\s_-]*manipulation|hemokinesis|blood[\s_-]*art|sanguine|blood[\s_-]*pact/i,
    custom: "blood-pact",
    nexusArt: "hemokinesis",
  },
  {
    pattern: /\bdemonic\b/i,
    custom: "demonic-sigil",
    nexusArt: "spirit",
  },

  // ---- Beasts · Dragons & Mythic (specific before generic!) ----
  {
    pattern: /draconic[\s_-]*flame|dragon[\s_-]*fire|wyrm[\s_-]*flame/i,
    custom: "draconic-flame",
    nexusArt: "dragon",
  },
  {
    pattern: /\bdragon\b|draconic|wyrm/i,
    custom: "dragon-crest",
    nexusArt: "dragon",
  },
  {
    pattern: /\bphoenix\b/i,
    custom: "phoenix-wing",
    nexusArt: "fire",
  },
  {
    pattern: /\bgriffin\b|\bgryphon\b|\bchimera\b/i,
    custom: "griffin-crest",
    nexusArt: "beast",
  },
  {
    pattern: /\bhydra\b/i,
    custom: "hydra-crest",
    nexusArt: "snakes",
  },
  {
    pattern: /\bleviathan\b|sea[\s_-]*serpent/i,
    custom: "leviathan-fin",
    nexusArt: "water",
  },

  // ---- Beasts · Snakes & Venoms (every venom type distinct!) ----
  {
    pattern: /neurotox/i,
    custom: "neurotoxin",
    nexusArt: "snakes",
  },
  {
    pattern: /cytotox/i,
    custom: "cytotoxin",
    nexusArt: "snakes",
  },
  {
    pattern: /hemotox/i,
    custom: "hemotoxin",
    nexusArt: "blood",
  },
  {
    pattern: /viper[\s_-]*sense/i,
    custom: "viper-sense",
    nexusArt: "snakes",
  },
  {
    pattern: /\bcobra\b/i,
    custom: "cobra-hood",
    nexusArt: "snakes",
  },
  {
    pattern: /\bviper\b/i,
    custom: "viper-strike",
    nexusArt: "snakes",
  },
  {
    pattern: /venom[\s_-]*coil/i,
    custom: "venom-coil",
    nexusArt: "snakes",
  },
  {
    pattern:
      /plague[\s_-]*(?:haze|mist|bloom)|toxic[\s_-]*vapor|dead[\s_-]*fog|corrosive[\s_-]*mist/i,
    custom: "plague-mist",
    nexusArt: "alchemy",
  },
  {
    pattern: /acidic[\s_-]*poison|acid[\s_-]*bane|\bacid\b|\bpoison\b|\btoxin\b/i,
    custom: "acid-drop",
    nexusArt: "alchemy",
  },
  {
    pattern: /\bsnakes?\b|\bserpent\b|\bvenom\b|\bmamba\b|\bpython\b/i,
    custom: "serpent-fang",
    nexusArt: "snakes",
  },
  {
    pattern: /\bspider\b|\barachnid\b/i,
    custom: "spider-web",
    nexusArt: "snakes",
  },
  {
    pattern: /\bscorpion\b/i,
    custom: "scorpion-tail",
    nexusArt: "snakes",
  },

  // ---- Beasts · Individual Predators & Future Animals ----
  {
    pattern: /\bwolf\b|\blupine\b|\bwerewolf\b/i,
    custom: "wolf-howl",
    nexusArt: "beast",
  },
  {
    pattern: /\btiger\b/i,
    custom: "tiger-stripe",
    nexusArt: "tiger",
  },
  {
    pattern: /\blion\b/i,
    custom: "lion-mane",
    nexusArt: "lion",
  },
  {
    pattern: /\bhyena\b/i,
    custom: "hyena-jaw",
    nexusArt: "hyena",
  },
  {
    pattern: /\bpanther\b|\bleopard\b|\bjaguar\b|\bcheetah\b|\bcougar\b/i,
    custom: "panther-stalk",
    nexusArt: "beast",
  },
  {
    pattern: /\bbear\b|\bgrizzly\b|\bkodiak\b/i,
    custom: "bear-roar",
    nexusArt: "beast",
  },
  {
    pattern: /\bfox\b|\bkitsune\b/i,
    custom: "fox-kitsune",
    nexusArt: "beast",
  },
  {
    pattern: /\bmastiff\b|guard[\s_-]*dog|rottweiler|doberman/i,
    custom: "mastiff-guard",
    nexusArt: "beast",
  },
  {
    pattern: /\bhound\b|bloodhound|tracker[\s_-]*dog|greyhound/i,
    custom: "hound-track",
    nexusArt: "beast",
  },
  {
    pattern: /\bjackal\b|wild[\s_-]*dog|coyote/i,
    custom: "jackal-crest",
    nexusArt: "beast",
  },
  {
    pattern: /\bdog\b|\bcanine\b|\bhusky\b|\bshepherd\b|\bterrier\b|\bbulldog\b/i,
    custom: "dog-crest",
    nexusArt: "beast",
  },
  {
    pattern: /\beagle\b|\bfalcon\b|\bhawk\b|\bkestrel\b/i,
    custom: "eagle-wing",
    nexusArt: "wind",
  },
  {
    pattern: /\bowl\b/i,
    custom: "owl-gaze",
    nexusArt: "psychic",
  },
  {
    pattern: /\braven\b|\bcrow\b/i,
    custom: "raven-crest",
    nexusArt: "shadow",
  },
  {
    pattern: /\bbat\b/i,
    custom: "bat-wing",
    nexusArt: "shadow",
  },
  {
    pattern: /\bshark\b/i,
    custom: "shark-fin",
    nexusArt: "water",
  },
  {
    pattern: /\bwhale\b|\borca\b|\bdolphin\b/i,
    custom: "whale-tide",
    nexusArt: "water",
  },
  {
    pattern: /\bstag\b|\bdeer\b|\belk\b/i,
    custom: "stag-antler",
    nexusArt: "nature",
  },
  {
    pattern: /\bboar\b|\bwarthog\b/i,
    custom: "boar-tusk",
    nexusArt: "beast",
  },
  {
    pattern: /\bape\b|\bgorilla\b|\bprimate\b/i,
    custom: "ape-crest",
    nexusArt: "beast",
  },
  {
    pattern: /\bmantis\b|\binsect\b|\bbeetle\b|\bwasp\b|\bhornet\b/i,
    custom: "mantis-scythe",
    nexusArt: "beast",
  },
  {
    pattern: /\bhorse\b|\bsteed\b|\bstallion\b|\bpegasus\b/i,
    custom: "horse-crest",
    nexusArt: "beast",
  },
  {
    pattern: /bestiakinesis/i,
    custom: "bestia-crown",
    nexusArt: "beast",
  },
  {
    pattern: /mimic[\s_-]*form|beast-trait mimicry/i,
    custom: "mimic-shift",
    nexusArt: "shapeshift",
  },
  {
    pattern: /beast[\s_-]*transformation|\bbeast\b|\bferal\b/i,
    custom: "beast-claw",
    nexusArt: "beast-transformation",
  },

  // ---- Distinct Traits & Skills (incl. Archive Core Skills) ----
  {
    pattern: /brilliant[\s_-]*scientist|\bscientist\b|researcher|biologist|physicist|chemist/i,
    custom: "science-genius",
    nexusArt: "alchemy",
  },
  {
    pattern: /tech[\s_-]*genius|\bhacker\b|cyber[\s_-]*warfare|programmer|cryptograph/i,
    custom: "hacker-node",
    nexusArt: "tech",
  },
  {
    pattern: /\bengineer\b|mechanic|inventor|craftsman|armorer/i,
    custom: "engineer-wrench",
    nexusArt: "tech",
  },
  {
    pattern: /\bmedic\b|surgeon|first[\s_-]*aid|paramedic|field[\s_-]*doctor/i,
    custom: "medic-cross",
    nexusArt: "healing",
  },
  {
    pattern: /\bathletic\b|acrobat|parkour|stamina|agility|gymnast/i,
    custom: "athletic-sprint",
    nexusArt: "speed",
  },
  {
    pattern: /\bbrave\b|fearless|courage|valiant|unyielding/i,
    custom: "valor-brave",
    nexusArt: "shield",
  },
  {
    pattern: /\bbrutal\b|brawler|relentless|savage|heavy[\s_-]*hitter/i,
    custom: "brutal-impact",
    nexusArt: "beast",
  },
  {
    pattern: /\bstrategist\b|mastermind|planner|chessmaster|grand[\s_-]*strategy/i,
    custom: "strategist-chess",
    nexusArt: "tactics",
  },
  {
    pattern: /\bcharisma|charismatic|persuasi|diplomat|eloquent|orator/i,
    custom: "charisma-crest",
    nexusArt: "authority",
  },
  {
    pattern: /\bcunning\b|decept|trickster|schemer|guile|sly/i,
    custom: "cunning-mask",
    nexusArt: "assassin",
  },
  {
    pattern: /\bmarksman\b|sharpshooter|archer|deadshot/i,
    custom: "marksman-scope",
    nexusArt: "bow",
  },
  {
    pattern:
      /\bmartial\b|hand[\s_-]*to[\s_-]*hand|kung[\s_-]*fu|jiu[\s_-]*jitsu|karate|boxer|brawling/i,
    custom: "martial-yin",
    nexusArt: "sword",
  },
  {
    pattern: /\bsurvivor\b|survivalist|endurance|grit|resilient/i,
    custom: "survivor-pulse",
    nexusArt: "healing",
  },
  {
    pattern: /\bcalm\b|stoic|composed|disciplined|serenity|meditat/i,
    custom: "calm-lotus",
    nexusArt: "spirit",
  },
  // ---- Distinct Roles ----
  {
    pattern: /^leader$|squad[\s_-]*leader|team[\s_-]*leader/i,
    custom: "role-leader",
    nexusArt: "authority",
  },
  {
    pattern: /\bassassin\b/i,
    custom: "role-assassin",
    nexusArt: "assassin",
  },
  {
    pattern: /\bspy\b|infiltrator|espionage|double[\s_-]*agent/i,
    custom: "role-spy",
    nexusArt: "assassin",
  },
  {
    pattern: /combat[\s_-]*specialist|frontline[\s_-]*fighter/i,
    custom: "role-combat",
    nexusArt: "sword",
  },
  {
    pattern: /\btactician\b|field[\s_-]*tactician/i,
    custom: "role-tactician",
    nexusArt: "tactics",
  },
  {
    pattern: /^support$|support[\s_-]*role|logistics/i,
    custom: "role-support",
    nexusArt: "healing",
  },
  // ---- Canon Energy / Element / Beast / Venom Specifics ----
  {
    pattern: /energy[\s_-]*recycl/i,
    custom: "energy-recycle",
    nexusArt: "tech",
  },
  {
    pattern: /energy[\s_-]*transfer/i,
    custom: "energy-transfer",
    nexusArt: "aether",
  },
  {
    pattern: /static[\s_-]*absorption|^absorb$/i,
    custom: "energy-absorb",
    nexusArt: "lightning",
  },
  {
    pattern: /^store$/i,
    custom: "energy-store",
    nexusArt: "aether",
  },
  {
    pattern: /^convert$/i,
    custom: "energy-convert",
    nexusArt: "aether",
  },
  {
    pattern: /^release$/i,
    custom: "energy-release",
    nexusArt: "aether",
  },
  {
    pattern: /softcore[\s_-]*armament/i,
    custom: "softcore-plate",
    nexusArt: "shield",
  },
  {
    pattern: /null[\s_-]*core/i,
    custom: "null-core",
    nexusArt: "earth",
  },
  {
    pattern: /scarlet[\s_-]*orb/i,
    custom: "scarlet-orb",
    nexusArt: "blood",
  },
  {
    pattern: /mental[\s_-]*enhancement/i,
    custom: "mind-enhance",
    nexusArt: "psychic",
  },
  {
    pattern: /living[\s_-]*conduit/i,
    custom: "conduit-pylon",
    nexusArt: "lightning",
  },
  {
    pattern: /red[\s_-]*tempest|vorrathi/i,
    custom: "red-tempest",
    nexusArt: "lightning",
  },
  {
    pattern: /smoke[\s_-]*shade/i,
    custom: "smoke-shade",
    nexusArt: "shadow",
  },
  {
    pattern: /warden[\s_-]*motes/i,
    custom: "warden-mote",
    nexusArt: "healing",
  },
  {
    pattern: /beast[\s_-]*communion/i,
    custom: "beast-communion",
    nexusArt: "beast",
  },
  {
    pattern: /conquest[\s_-]*form/i,
    custom: "beast-conquest",
    nexusArt: "beast",
  },
  {
    pattern: /spirit[\s_-]*kinship/i,
    custom: "spirit-kinship",
    nexusArt: "spirit",
  },
  {
    pattern: /corrosive[\s_-]*mist|controlled[\s_-]*acidity/i,
    custom: "corrosive-mist",
    nexusArt: "alchemy",
  },
  {
    pattern: /creeping[\s_-]*blight|venenum|venom[\s_-]*hollow/i,
    custom: "blight-spore",
    nexusArt: "alchemy",
  },
  {
    pattern: /toxin[\s_-]*blood/i,
    custom: "toxin-blood",
    nexusArt: "alchemy",
  },
  {
    pattern: /sword[\s_-]*master|swordsman|kenjutsu/i,
    custom: "sword-master",
    nexusArt: "sword",
  },
  // ---- Shadow / Tech / Speed / Elements / Laws ----
  {
    pattern: /umbra[\s_-]*control|umbrakinesis|shadow[\s_-]*steps|\bumbra\b|\bshadow\b/i,
    custom: "umbra",
    nexusArt: "shadow",
  },
  {
    pattern: /errorcore|error[\s_-]*core/i,
    custom: "error-glitch",
    nexusArt: "tech",
  },
  {
    pattern:
      /sentinel[\s_-]*frame|ghost[\s_-]*01|tech[\s_-]*suits|kinetic[\s_-]*suits|vanguard[\s_-]*x/i,
    custom: "cyber-core",
    nexusArt: "tech",
  },
  {
    pattern: /velocity[\s_-]*genome|super[\s_-]*speed|\bspeed\b/i,
    custom: "velocity-helix",
    nexusArt: "speed",
  },
  {
    pattern: /omni[\s_-]*(?:ergon|argon)/i,
    custom: "omni-ergon-core",
    nexusArt: "omni-ergon",
  },
  {
    pattern: /aether[\s_-]*dominion|sky[\s_-]*guardian/i,
    custom: "cosmic-prism",
    nexusArt: "omni-ergon",
  },
  {
    pattern: /^aether$|^energy$|energy[\s_-]*manipulation/i,
    custom: "energy-orb",
    nexusArt: "aether",
  },
  {
    pattern: /chaos[\s_-]*magic|wild[\s_-]*energy|\bchaos\b|entropy|destructive/i,
    custom: "chaos-vortex",
    nexusArt: "chaos-magic",
  },
  {
    pattern: /gladiokinesis|twin[\s_-]*blades?|\bblades?\b/i,
    custom: "twin-blades",
    nexusArt: "sword",
  },
  {
    pattern: /card[\s_-]*magic|jester|tarot|playing card/i,
    custom: "card-arcana",
    nexusArt: "cards",
  },
  {
    pattern: /aldercrest|arcane|rune[\s_-]*magic|dark[\s_-]*magic|ancient[\s_-]*art/i,
    custom: "arcane-sigil",
    nexusArt: "arcane-magic",
  },
  {
    pattern: /portal|dimensional rift|spatial gate|teleport/i,
    custom: "portal-rift",
    nexusArt: "portal",
  },
  {
    pattern: /judg(e)?ment|balance scales|verdict/i,
    custom: "judgement-scales",
    nexusArt: "judgement",
  },
  {
    pattern: /qahr|authority|sovereign/i,
    custom: "authority-crown",
    nexusArt: "authority",
  },
  {
    pattern: /overwatch|long[\s_-]*range|sniper|stealth/i,
    custom: "tactical-reticle",
    nexusArt: "bow",
  },
  {
    pattern: /chrono|hourglass|temporal|\btime\b/i,
    custom: "time-hourglass",
    nexusArt: "time",
  },
  {
    pattern: /resonance|ultrasonic|soundwave|acoustic|\bsound\b/i,
    custom: "sound-wave",
    nexusArt: "sound",
  },
  {
    pattern: /super[\s_-]*soldier|shield|bulwark/i,
    custom: "shield-ward",
    nexusArt: "shield",
  },
  {
    pattern: /wind[\s_-]*guardian|wind[\s_-]*surge|aerokinesis|\bwind\b|\bgale\b/i,
    custom: "wind-gale",
    nexusArt: "wind",
  },
  {
    pattern: /fire[\s_-]*guardian|red[\s_-]*flame|flame|pyro|fire|ember/i,
    custom: "ember-sigil",
    nexusArt: "fire",
  },
  {
    pattern:
      /astrapo|red[\s_-]*lightning|purple[\s_-]*lightning|white[\s_-]*lightning|lightning|electro|volt|thunder/i,
    custom: "volt-coil",
    nexusArt: "lightning",
  },
  {
    pattern: /cryokinesis|frost|glacial|\bice\b|snow/i,
    custom: "frost-crystal",
    nexusArt: "ice",
  },
  {
    pattern: /water[\s_-]*guardian|hydrokinesis|\bwater\b|tidal|ocean|aqua/i,
    custom: "tidal-crest",
    nexusArt: "water",
  },
  {
    pattern: /earth[\s_-]*guardian|\bearth\b|tectonic|seismic|stone|terra/i,
    custom: "terra-bastion",
    nexusArt: "earth",
  },
  {
    pattern: /nature[\s_-]*guardian|healing|regenerat|\bnature\b|flora|verdant/i,
    custom: "vital-lotus",
    nexusArt: "healing",
  },
  {
    pattern: /gravity|singularity|black[\s_-]*hole/i,
    custom: "gravity-well",
    nexusArt: "portal",
  },
  {
    pattern: /\bsolar\b|\bsun\b/i,
    custom: "sun-sigil",
    nexusArt: "light",
  },
  {
    pattern: /\blunar\b|\bmoon\b/i,
    custom: "moon-sigil",
    nexusArt: "shadow",
  },
  {
    pattern: /starlight|astral|cosmic|constellation/i,
    custom: "star-forge",
    nexusArt: "aether",
  },
  {
    pattern: /crystal|mineral|diamond|shard/i,
    custom: "crystal-shard",
    nexusArt: "ice",
  },
  {
    pattern: /alchem|serum|chemical|elixir/i,
    custom: "alchemy-flask",
    nexusArt: "alchemy",
  },
];

/**
 * Inspects ability NAME first, then falls back to DESCRIPTION, so specific beast/venom/vampire
 * names never get hijacked by generic words inside another entry's description.
 */
export function resolveCustomAbilityEmblem(
  name: string,
  description = "",
  overrideEmblem?: string | null,
): AbilityCustomEmblemKind | null {
  if (overrideEmblem && overrideEmblem.trim()) {
    return overrideEmblem.trim() as AbilityCustomEmblemKind;
  }
  const cleanName = name.replace(/[_-]/g, " ").trim().toLowerCase();
  if (cleanName) {
    for (const rule of SEMANTIC_RULES) {
      if (rule.pattern.test(cleanName)) return rule.custom;
    }
  }
  const cleanDesc = description.trim().toLowerCase();
  if (cleanDesc) {
    for (const rule of SEMANTIC_RULES) {
      if (rule.pattern.test(cleanDesc)) return rule.custom;
    }
  }
  return null;
}

/**
 * Inspects name first, then description, to resolve a valid `NexusAbilityArt` key.
 */
export function resolveNexusArtFromDescription(
  name: string,
  description = "",
): NexusAbilityArt | null {
  const cleanName = name.replace(/[_-]/g, " ").trim().toLowerCase();
  if (cleanName) {
    for (const rule of SEMANTIC_RULES) {
      if (rule.pattern.test(cleanName)) return rule.nexusArt;
    }
  }
  const combined = `${cleanName} ${description}`.trim().toLowerCase();
  if (!combined) return null;
  for (const rule of SEMANTIC_RULES) {
    if (rule.pattern.test(combined)) return rule.nexusArt;
  }
  if (/heal|mend|vital|restor|sanctuary/.test(combined)) return "healing";
  if (/earth|tectonic|seismic|boulder|stone/.test(combined)) return "earth";
  if (/water|tide|ocean|wave|flood|aquatic/.test(combined)) return "water";
  if (/vine|thorn|botan|bloom|forest|spore/.test(combined)) return "nature";
  if (/wolf|claw|fang|feral|predator|beast|hunt/.test(combined)) return "beast";
  if (/strategy|tactic|command|formation|intel/.test(combined)) return "tactics";
  if (/stealth|infiltrat|conceal|cloak|ambush/.test(combined)) return "assassin";
  return null;
}
