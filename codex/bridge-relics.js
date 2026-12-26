/* SCU Codex: Hand-Crafted Frameless Vector Relic Sigils & Context-Aware Ability Cast FX.
 * Pure crisp SVG vector art (zero raster photo crops, zero borders/boxes/frames)
 * faithful to the SCU magic-circle, domain mandala, guardian crest, and astral sigil sheets.
 * Every inner rotating layer uses exact SVG center transform-origin: 120px 120px.
 * Never uses data-sty or window.alert. */
(function () {
  "use strict";

  function mk(id, label, arch, glow, sec, anim, category) {
    return {
      id: id,
      label: label,
      arch: arch,
      glow: glow,
      sec: sec,
      anim: anim,
      category: category,
    };
  }

  var SPRITES = [
    /* Guardian Hero Crests */
    mk("wind_guardian_crest", "Wind Guardian Crest", "wind_guardian", "#4ade80", "#d1fae5", "float", "guardian"),
    mk("water_guardian_crest", "Water Guardian Crest", "water_guardian", "#38bdf8", "#e0f2fe", "pulse", "guardian"),

    /* Balance & Sovereign Magic Circles */
    mk("seal_teal_hex", "Aether Hex Circle", "aether_hex", "#2dd4bf", "#ccfbf1", "spin-slow", "magic"),
    mk("seal_violet_lotus", "Lotus Domain Mandala", "lotus_mandala", "#c084fc", "#f5d0fe", "spin-slow", "domain"),
    mk("seal_balance_yinyang", "Balance Sovereign Circle", "balance_sovereign", "#38bdf8", "#e0f2fe", "spin-slow", "domain"),
    mk("seal_fire_hex", "Crimson Fire Hexagram", "fire_hexagram", "#f87171", "#fde68a", "spin-slow", "magic"),
    mk("seal_blue_arcane", "Arcane Star Circle", "arcane_star", "#60a5fa", "#dbeafe", "spin-slow", "magic"),

    /* Hand Seals (Casts & Domain Expansions) */
    mk("hand_wind", "Gale Hand Seal", "hand_seal", "#2dd4bf", "#ccfbf1", "pulse", "seal"),
    mk("hand_nature", "Vitality Hand Seal", "hand_seal", "#4ade80", "#dcfce7", "pulse", "seal"),
    mk("hand_water", "Tide Clash Seal", "hand_seal", "#38bdf8", "#e0f2fe", "pulse", "seal"),
    mk("hand_blood", "Blood Bind Seal", "hand_seal", "#fb7185", "#ffe4e6", "pulse", "seal"),
    mk("hand_barrier", "Aegis Barrier Seal", "hex_shield", "#22d3ee", "#cffafe", "pulse", "seal"),
    mk("hand_lightning", "Flash Aim Seal", "lightning_core", "#93c5fd", "#fef08a", "pulse", "seal"),
    mk("hand_light", "Verdict Palm Seal", "rune_halo", "#fbbf24", "#fef9c3", "pulse", "seal"),
    mk("hand_thunder", "Thunder Brace Seal", "lightning_core", "#60a5fa", "#e0f2fe", "pulse", "seal"),
    mk("hand_lotus", "Mind Lotus Seal", "lotus_mandala", "#e879f9", "#fae8ff", "pulse", "seal"),
    mk("hand_earth", "Iron Clasp Seal", "earth_core", "#4ade80", "#fef3c7", "pulse", "seal"),
    mk("hand_void", "Void Twist Seal", "void_vortex", "#c084fc", "#f3e8ff", "pulse", "seal"),
    mk("hand_fire", "Flame Spire Seal", "flame_core", "#fb923c", "#ffedd5", "pulse", "seal"),

    /* Elemental & Cosmic Vortex Orbs */
    mk("orb_light", "Celestial Light Orb", "light_orb", "#fde68a", "#ffffff", "spin-slow", "orb"),
    mk("orb_dark", "Void Shadow Vortex", "void_vortex", "#cbd5e1", "#f8fafc", "spin-slow", "orb"),
    mk("orb_ice", "Frost Tide Sphere", "frost_sphere", "#7dd3fc", "#f0f9ff", "spin-slow", "orb"),
    mk("orb_nature", "Verdant Spiral Orb", "nature_spiral", "#4ade80", "#dcfce7", "spin-slow", "orb"),
    mk("orb_earth", "Terra Boulder Core", "earth_core", "#f59e0b", "#fef3c7", "breathe", "orb"),
    mk("orb_fire", "Solar Flame Core", "flame_core", "#fb923c", "#fef08a", "spin", "orb"),
    mk("orb_lightning", "Storm Surge Core", "lightning_core", "#38bdf8", "#fef08a", "pulse", "orb"),
    mk("orb_flora", "Crimson Thorn Lotus", "flora_lotus", "#fb7185", "#ffe4e6", "spin-slow", "orb"),
    mk("orb_cosmos", "Cosmic Nebula Core", "galaxy_swirl", "#c084fc", "#f5d0fe", "spin-slow", "orb"),
    mk("orb_mind", "Silver Mind Mandala", "domain_matrix", "#e2e8f0", "#ffffff", "breathe", "orb"),
    mk("orb_blood", "Crimson Blood Vortex", "blood_vortex", "#f43f5e", "#fecdd3", "spin-slow", "orb"),
    mk("orb_psychic", "All-Seeing Psychic Eye", "blood_eye", "#f472b6", "#fce7f3", "pulse", "orb"),

    /* Occult / Curse / Blood Magic Circles */
    mk("magic_blood_eye", "Blood Eye Ritual Seal", "blood_eye", "#ef4444", "#fecaca", "spin-slow", "magic"),
    mk("magic_eldritch_white", "Sovereign Eldritch Eye", "eldritch_eye", "#e2e8f0", "#ffffff", "spin-slow", "domain"),
    mk("magic_curse_violet", "Violet Curse Hexagram", "curse_hex", "#e879f9", "#fae8ff", "spin-slow", "magic"),
    mk("magic_rune_purple", "Runic Binding Circle", "rune_bind", "#a855f7", "#ede9fe", "spin-slow", "magic"),
    mk("magic_alchemy_white", "Alchemical Law Circle", "alchemy_law", "#f8fafc", "#fde68a", "spin-slow", "domain"),
    mk("magic_crimson_blade", "Crimson Demon Ring", "crimson_ring", "#f87171", "#fecaca", "spin-slow", "magic"),
    mk("magic_scarlet_hex", "Scarlet Verdict Star", "scarlet_verdict", "#f87171", "#fee2e2", "spin-slow", "domain"),
    mk("magic_hell_ring", "Abyssal Seal Ring", "abyss_ring", "#ef4444", "#fca5a5", "spin-slow", "magic"),

    /* Classic Element Symbols */
    mk("elem_fire", "Fire Symbol", "flame_core", "#fb923c", "#fef08a", "float", "element"),
    mk("elem_water", "Water Symbol", "water_guardian", "#38bdf8", "#e0f2fe", "float", "element"),
    mk("elem_earth", "Earth Symbol", "earth_core", "#f59e0b", "#fef3c7", "breathe", "element"),
    mk("elem_wind", "Wind Symbol", "wind_guardian", "#6ee7b7", "#ecfdf5", "float", "element"),
    mk("elem_ice", "Ice Symbol", "frost_sphere", "#bae6fd", "#f0f9ff", "spin-slow", "element"),
    mk("elem_darkness", "Darkness Symbol", "void_vortex", "#a78bfa", "#ede9fe", "breathe", "element"),
    mk("elem_light", "Light Symbol", "light_orb", "#fde047", "#ffffff", "pulse", "element"),
    mk("elem_thunder", "Thunder Symbol", "lightning_core", "#818cf8", "#fef08a", "pulse", "element"),
    mk("elem_nature", "Nature Symbol", "nature_spiral", "#4ade80", "#dcfce7", "float", "element"),
    mk("elem_metal", "Metal Symbol", "hex_shield", "#cbd5e1", "#f8fafc", "breathe", "element"),
    mk("elem_time", "Time Symbol", "hourglass", "#22d3ee", "#ecfeff", "pulse", "element"),
    mk("elem_sound", "Sound Symbol", "domain_matrix", "#fb923c", "#ffedd5", "pulse", "element"),
    mk("elem_psychic", "Psychic Symbol", "eldritch_eye", "#f472b6", "#fce7f3", "pulse", "element"),
    mk("elem_fairy", "Fairy Symbol", "lotus_mandala", "#f9a8d4", "#fdf2f8", "float", "element"),
    mk("elem_spirit", "Spirit Symbol", "constellation", "#e2e8f0", "#ffffff", "float", "element"),

    /* Geometric Magic Circles */
    mk("geo_astrolabe", "Celestial Astrolabe", "astrolabe", "#67e8f9", "#ecfeff", "spin-slow", "domain"),
    mk("geo_chaos", "Chaos Sigil Wheel", "chaos_wheel", "#4ade80", "#dcfce7", "spin-slow", "magic"),
    mk("geo_gold_knot", "Golden Knot Crest", "knot_crest", "#fde68a", "#fffbeb", "spin-slow", "domain"),
    mk("geo_amber_tri", "Solar Triad Seal", "solar_triad", "#fb923c", "#fef08a", "spin-slow", "magic"),
    mk("geo_magenta_grid", "Domain Matrix Circle", "domain_matrix", "#e879f9", "#fae8ff", "spin-slow", "domain"),
    mk("geo_green_moon", "Verdant Moon Circle", "verdant_moon", "#34d399", "#d1fae5", "spin-slow", "magic"),
    mk("geo_crimson_web", "Crimson Web Domain", "crimson_web", "#f87171", "#fee2e2", "spin-slow", "domain"),
    mk("geo_cyan_hex", "Hex Shield Matrix", "hex_shield", "#22d3ee", "#ecfeff", "spin-slow", "magic"),
    mk("geo_blue_yinyang", "Dual Law Balance", "dual_law", "#60a5fa", "#dbeafe", "spin-slow", "domain"),

    /* Divine Beast Totems */
    mk("beast_tiger", "Golden Tiger Totem", "beast_tiger", "#fbbf24", "#fef3c7", "float", "beast"),
    mk("beast_phoenix", "Silver Phoenix Totem", "beast_phoenix", "#e2e8f0", "#fde68a", "float", "beast"),
    mk("beast_flame_sun", "Crimson Flame Crest", "fire_hexagram", "#f87171", "#fef08a", "pulse", "beast"),
    mk("beast_dragon", "Violet Dragon Totem", "beast_dragon", "#c084fc", "#f3e8ff", "float", "beast"),
    mk("beast_wave_moon", "Wave Moon Crest", "beast_wave_moon", "#60a5fa", "#e0f2fe", "float", "beast"),
    mk("beast_eagle", "Emerald Eagle Totem", "beast_eagle", "#4ade80", "#d1fae5", "float", "beast"),

    /* Golden Cosmic & Domain Glyphs */
    mk("gold_galaxy", "Golden Galaxy Swirl", "galaxy_swirl", "#fcd34d", "#fffbeb", "spin", "astral"),
    mk("gold_orbit_rings", "Orbital Astrolabe", "orbit_astrolabe", "#fde68a", "#ffffff", "spin-slow", "astral"),
    mk("gold_accretion", "Runic Accretion Disk", "blackhole", "#fbbf24", "#fef3c7", "spin-slow", "astral"),
    mk("gold_nova", "Starburst Nova", "nova_flare", "#fde047", "#ffffff", "pulse", "astral"),
    mk("gold_runic_vortex", "Golden Rune Vortex", "galaxy_swirl", "#fbbf24", "#fef9c3", "spin", "astral"),
    mk("gold_star_flare", "Radiant Star Sigil", "eight_star", "#fef08a", "#ffffff", "pulse", "astral"),
    mk("gold_hex_halo", "Judgement Rune Halo", "rune_halo", "#fbbf24", "#fffbeb", "spin-slow", "domain"),
    mk("gold_constellation", "Constellation Sigil", "constellation", "#fde68a", "#ffffff", "breathe", "astral"),
    mk("gold_ribbon_seal", "Solar Ribbon Seal", "knot_crest", "#fcd34d", "#fffbeb", "float", "astral"),
    mk("gold_crystal", "Crystal Reactor", "crystal_reactor", "#fde047", "#ffffff", "pulse", "astral"),
    mk("gold_blackhole", "Event Horizon Spiral", "blackhole", "#f59e0b", "#fef08a", "spin", "astral"),
    mk("gold_rune_shards", "Runic Shard Array", "crystal_reactor", "#fde68a", "#fffbeb", "float", "astral"),
    mk("gold_coil", "Orbital Coil Sigil", "orbit_astrolabe", "#fcd34d", "#fef9c3", "spin-slow", "astral"),
    mk("gold_eight_star", "Celestial Eight Star", "eight_star", "#fef08a", "#ffffff", "spin-slow", "astral"),
    mk("gold_metatron", "Sacred Metatron Cube", "metatron", "#fde047", "#fffbeb", "spin-slow", "domain"),

    /* Space-Time & Reality Cores */
    mk("st_reality_star", "Reality Fracture Star", "scarlet_verdict", "#fb7185", "#ffe4e6", "spin-slow", "spacetime"),
    mk("st_tesseract", "Spatial Tesseract", "tesseract", "#c084fc", "#f5d0fe", "float", "spacetime"),
    mk("st_hourglass", "Chrono Hourglass", "hourglass", "#e2e8f0", "#fde68a", "pulse", "spacetime"),
    mk("st_quantum", "Quantum Atom Core", "quantum_atom", "#38bdf8", "#e0f2fe", "spin-slow", "spacetime"),

    /* Golden Astral / Judgement / Portal VFX */
    mk("ast_rings", "Triple Sovereign Rings", "orbit_astrolabe", "#fde68a", "#ffffff", "spin-slow", "astral"),
    mk("ast_six_star", "Judgement Star Flare", "arcane_star", "#fef08a", "#ffffff", "pulse", "astral"),
    mk("ast_spiral", "Astral Rune Spiral", "galaxy_swirl", "#fcd34d", "#fffbeb", "spin", "astral"),
    mk("ast_shatter", "Prism Reality Shatter", "nova_flare", "#fbbf24", "#fffbeb", "pulse", "spacetime"),
    mk("ast_path", "Golden Astral Path", "constellation", "#fde68a", "#ffffff", "breathe", "astral"),
    mk("ast_diamond", "Sacred Diamond Flare", "eight_star", "#fef08a", "#ffffff", "pulse", "astral"),
    mk("ast_vortex", "Core Singularity", "blackhole", "#f59e0b", "#fef3c7", "spin", "astral"),
    mk("ast_portal", "Dimensional Gate", "portal_gate", "#fcd34d", "#fffbeb", "spin-slow", "domain"),
    mk("ast_comet", "Solar Comet Strike", "comet_strike", "#fbbf24", "#fffbeb", "float", "astral"),
    mk("ast_crescent", "Celestial Crescent Ring", "crescent_ring", "#fde68a", "#ffffff", "spin-slow", "astral"),
    mk("ast_supernova", "Supernova Bloom", "nova_flare", "#fef08a", "#ffffff", "pulse", "astral"),
    mk("ast_cube", "Golden Tesseract Cube", "metatron", "#fbbf24", "#fffbeb", "spin-slow", "domain"),
  ];

  var BY_ID = {};
  for (var i = 0; i < SPRITES.length; i++) BY_ID[SPRITES[i].id] = SPRITES[i];

  var RULES = [
    [/\bsky\s+guardian\b/i, "geo_astrolabe"],
    [/\bwind\s+guardian\b|\bgale\s+warden\b/i, "wind_guardian_crest"],
    [/\bwater\s+guardian\b|\baqua\s+guardian\b|\bvelonda\b/i, "water_guardian_crest"],
    [/\baether\s+dominion\b|\baether\s+sovereignty\b|\bbalance\s+requiem\b/i, "gold_metatron"],
    [/\bathena['’]?s\s+judgement\b|\bjudicium\s+aureum\b|\bgolden\s+court\b/i, "gold_hex_halo"],
    [/\blex\s+ultima\b|\bverdict\b|\babsolution\s+light\b|\bscales\s+of\s+ruin\b/i, "ast_six_star"],
    [/\bomni[- ]?ergon\b|\benergy\s+(absorb|convert|store)\b/i, "st_quantum"],
    [/\bqahr\s+al[- ]?wujud\b|\bcommand\b|\bauthority\b/i, "magic_scarlet_hex"],

    [/\bblack[\s_-]*box\b|\bdamian.*domain\b/i, "st_tesseract"],
    [/\baldercrest[\s_-]*eclipse\b|\beldrich.*domain\b/i, "seal_blue_arcane"],
    [/\basetra.*domain\b|\bviolet[\s_-]*lotus\b|\blotus[\s_-]*domain\b/i, "seal_violet_lotus"],
    [/\bdual[\s_-]*polarity\b|\bpolarity[\s_-]*core\b|\bbalance\b|\byin[- ]?yang\b|\bharmony\b/i, "seal_balance_yinyang"],
    [/\bcrimson[\s_-]*flame[\s_-]*(?:domain|seal)\b|\britual[\s_-]*domain\b/i, "seal_fire_hex"],
    [/\bcyan[\s_-]*sigil\b|\bpact[\s_-]*seal\b/i, "seal_teal_hex"],
    [/\bdomain\s+expansion\b|\bdomain\b|\bterritory\b|\breality\s+marble\b/i, "geo_magenta_grid"],
    [/\breality\s+bend|\breality\s+fracture|\bprism\s+reality|\bshatter\s+reality/i, "st_reality_star"],
    [/\bportal\b|\bgate\b|\brift\b|\bdimension|\bwarp\b/i, "ast_portal"],
    [/\bspatial\b|\bspace\b|\btesseract\b|\bcube\b/i, "st_tesseract"],
    [/\btime\b|\bchrono\b|\btempo\b|\bhourglass\b|\bstop\s+time\b/i, "st_hourglass"],
    [/\bconstellation\b|\bstar\s*forge\b|\bcelestial\b|\bastrolog/i, "gold_constellation"],
    [/\bgalaxy\b|\bnebula\b|\bcosmos\b|\bcosmic\b/i, "gold_galaxy"],
    [/\bblack\s*hole\b|\bsingularity\b|\bevent\s+horizon\b|\bgravity\b/i, "gold_blackhole"],
    [/\bsupernova\b|\bnova\b/i, "ast_supernova"],
    [/\bcomet\b|\bmeteor\b/i, "ast_comet"],
    [/\balchem|\btransmut|\blaw\s+circle\b/i, "magic_alchemy_white"],

    [/\bhand\s*seal\b|\bmudra\b|\bcast\s+seal\b/i, "hand_wind"],
    [/\bforce\s*field\b|\baegis\b|\bbarrier\b|\bshield\b|\bsafehouse\s+dome\b|\bprism\s+wall\b/i, "geo_cyan_hex"],
    [/\bvoid[- ]?lace\b|\bbind\b|\brestraint\b|\bchain\b/i, "magic_rune_purple"],
    [/\bseal\b|\bsigil\b|\bward\b|\bhex\b/i, "magic_curse_violet"],

    [/\bdragon\b|\bdraconic\b|\bwyrm\b/i, "beast_dragon"],
    [/\bphoenix\b|\bcrane\b|\bimmortal\s+bird\b/i, "beast_phoenix"],
    [/\beagle\b|\bgaruda\b|\bhawk\b|\bfalcon\b|\bgriffin\b|\bwing/i, "beast_eagle"],
    [/\btiger\b|\blion\b|\bleopard\b|\bpanther\b|\bfang\b|\bbeast\b/i, "beast_tiger"],
    [/\bwhale\b|\bleviathan\b|\bshark\b|\bwave\b/i, "beast_wave_moon"],

    [/\bblood\s+curse\b|\bblood\s+art\b|\bhemom|\bblood\s+magic\b|\bblood\s+eye\b|\bbloodmoon\b/i, "magic_blood_eye"],
    [/\bblood\b|\bcrimson\b|\bvampir/i, "orb_blood"],
    [/\bcurse\b|\bhex\b|\bforbidden\b/i, "magic_curse_violet"],
    [/\bdemon|\bdiablo\b|\bhell|\babyss|\beldritch\b/i, "magic_crimson_blade"],
    [/\bchaos\b|\bentropy\b|\bdisorder\b/i, "geo_chaos"],
    [/\bvoid\b|\berasure\b|\bphase\b|\babsence\b/i, "orb_dark"],

    [/\bpsychic\b|\btelepath|\bhypno|\bvision\b|\ball[- ]?seeing\b/i, "orb_psychic"],
    [/\bmind\b|\bdream\b|\bmemory\b|\billusion\b|\blotus\b/i, "seal_violet_lotus"],
    [/\bspirit\b|\bsoul\b|\bghost\b|\bphantom\b|\bastral\b/i, "elem_spirit"],
    [/\bsound\b|\becho\b|\bresonance\b|\bsonic\b|\brhythm\b/i, "elem_sound"],

    [/\bblue\s+flame\b|\barcane\s+fire\b/i, "seal_blue_arcane"],
    [/\bfire\b|\bflame\b|\bpyro\b|\binferno\b|\bember\b|\bscorched\b|\bsolar\b/i, "orb_fire"],
    [/\bfrost\b|\bice\b|\bcryo\b|\bsnow\b|\bglacial\b/i, "orb_ice"],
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

  var BRANCH_DEFAULTS = {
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

  var MOTIF_DEFAULTS = {
    blade: "magic_crimson_blade",
    star4: "gold_star_flare",
    figure: "gold_constellation",
    hourglass: "st_hourglass",
    drop: "water_guardian_crest",
    pulse: "elem_sound",
    flame: "orb_fire",
    wind: "wind_guardian_crest",
    frost: "orb_ice",
    bolt: "orb_lightning",
    shield: "geo_cyan_hex",
    moon: "ast_crescent",
    sun: "orb_light",
    eye: "orb_psychic",
    skull: "magic_blood_eye",
    lotus: "seal_violet_lotus",
    crown: "gold_hex_halo",
  };

  /* ---------- pure vector SVG geometry helpers (viewBox 0 0 240 240) ---------- */
  function pt(a, r) {
    var rad = (a * Math.PI) / 180;
    return (120 + r * Math.cos(rad)).toFixed(1) + "," + (120 + r * Math.sin(rad)).toFixed(1);
  }
  function poly(n, r, off) {
    var s = [];
    for (var i = 0; i < n; i++) s.push(pt((off || -90) + (i * 360) / n, r));
    return s.join(" ");
  }
  function ticks(n, r1, r2, sw, op, col) {
    var d = "";
    for (var i = 0; i < n; i++) {
      var a = (i * 360) / n;
      var p1 = pt(a, r1).replace(",", " ");
      var p2 = pt(a, r2).replace(",", " ");
      d += "M" + p1 + "L" + p2;
    }
    return '<path d="' + d + '" stroke="' + col + '" stroke-width="' + sw + '" stroke-opacity="' + op + '" stroke-linecap="round"/>';
  }
  function miniYY(cx, cy, r, p, s) {
    var h = r / 2;
    return (
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#070a14" stroke="' + s + '" stroke-width="1.8"/>' +
      '<path d="M' + cx + " " + (cy - r) + "A" + r + " " + r + " 0 0 1 " + cx + " " + (cy + r) +
      "A" + h + " " + h + " 0 0 1 " + cx + " " + cy +
      "A" + h + " " + h + " 0 0 0 " + cx + " " + (cy - r) + 'Z" fill="' + s + '"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - h) + '" r="' + (r * 0.16).toFixed(1) + '" fill="#070a14"/>' +
      '<circle cx="' + cx + '" cy="' + (cy + h) + '" r="' + (r * 0.16).toFixed(1) + '" fill="' + p + '"/>'
    );
  }
  function starPath(n, ro, ri, off) {
    var s = [];
    for (var i = 0; i < n * 2; i++) {
      s.push(pt((off || -90) + (i * 180) / n, i % 2 === 0 ? ro : ri));
    }
    return s.join(" ");
  }
  function chordWeb(n, r, step, col, op, sw) {
    var d = "";
    for (var i = 0; i < n; i++) {
      var a1 = -90 + (i * 360) / n;
      var a2 = -90 + (((i + step) % n) * 360) / n;
      d += "M" + pt(a1, r).replace(",", " ") + "L" + pt(a2, r).replace(",", " ");
    }
    return '<path d="' + d + '" stroke="' + col + '" stroke-opacity="' + op + '" stroke-width="' + sw + '" fill="none"/>';
  }
  function hexRing(p, s) {
    return (
      '<polygon points="' + poly(6, 76, -90) + '" fill="none" stroke="' + p + '" stroke-width="2.2" stroke-opacity=".85"/>' +
      '<polygon points="' + poly(6, 62, -60) + '" fill="none" stroke="' + s + '" stroke-width="1.4" stroke-opacity=".55"/>'
    );
  }

  function svgArch(arch, p, s) {
    switch (arch) {
      case "balance_sovereign": {
        var spikes =
          '<path d="M120 12 L129 30 L120 26 L111 30 Z M228 120 L210 129 L214 120 L210 111 Z M120 228 L111 210 L120 214 L129 210 Z M12 120 L30 111 L26 120 L30 129 Z" fill="' + s + '"/>';
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          '<circle cx="120" cy="120" r="91" fill="none" stroke="' + s + '" stroke-width="1.2" stroke-opacity=".65"/>' +
          ticks(24, 83, 90, 1.3, 0.55, s) +
          spikes +
          miniYY(120, 32, 13, p, s) +
          miniYY(208, 120, 13, p, s) +
          miniYY(120, 208, 13, p, s) +
          miniYY(32, 120, 13, p, s) +
          "</g>" +
          '<g class="cxr-spin-rev">' +
          '<polygon points="' + starPath(12, 68, 44, -90) + '" fill="' + p + '" fill-opacity=".2" stroke="' + s + '" stroke-width="2" stroke-linejoin="round"/>' +
          '<circle cx="120" cy="120" r="42" fill="none" stroke="' + p + '" stroke-width="2.4"/>' +
          "</g>" +
          '<g class="cxr-pulse-core">' +
          miniYY(120, 120, 26, p, "#ffffff") +
          "</g>"
        );
      }
      case "aether_hex":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<circle cx="120" cy="120" r="88" fill="none" stroke="' + s + '" stroke-width="1.2" stroke-dasharray="4 5" stroke-opacity=".75"/>' +
          '<circle cx="120" cy="24" r="9" fill="#070a14" stroke="' + s + '" stroke-width="2"/>' +
          '<circle cx="216" cy="120" r="9" fill="#070a14" stroke="' + s + '" stroke-width="2"/>' +
          '<circle cx="120" cy="216" r="9" fill="#070a14" stroke="' + s + '" stroke-width="2"/>' +
          '<circle cx="24" cy="120" r="9" fill="#070a14" stroke="' + s + '" stroke-width="2"/>' +
          "</g>" +
          '<g class="cxr-spin-rev">' +
          '<polygon points="' + poly(4, 72, -90) + '" fill="none" stroke="' + p + '" stroke-width="2.2"/>' +
          '<polygon points="' + poly(4, 72, -45) + '" fill="none" stroke="' + s + '" stroke-width="1.8" stroke-opacity=".8"/>' +
          "</g>" +
          '<polygon points="' + poly(3, 46, -90) + '" fill="' + p + '" fill-opacity=".18" stroke="' + s + '" stroke-width="2.4"/>' +
          '<polygon points="' + poly(3, 46, 90) + '" fill="' + p + '" fill-opacity=".12" stroke="' + p + '" stroke-width="2.4"/>' +
          '<circle cx="120" cy="120" r="7" fill="#fff"/>'
        );
      case "lotus_mandala": {
        var petals = "";
        for (var lp = 0; lp < 8; lp++) {
          petals +=
            '<g transform="rotate(' + lp * 45 + ' 120 120)">' +
            '<path d="M120 120 C96 86 98 44 120 22 C142 44 144 86 120 120Z" fill="' + p + '" fill-opacity="' + (lp % 2 === 0 ? ".22" : ".13") + '" stroke="' + s + '" stroke-width="2"/>' +
            '<path d="M120 112 C106 86 108 56 120 38 C132 56 134 86 120 112Z" fill="none" stroke="' + p + '" stroke-width="1.3" stroke-opacity=".75"/>' +
            "</g>";
        }
        return (
          '<circle cx="120" cy="120" r="100" fill="none" stroke="' + p + '" stroke-width="2.4" stroke-opacity=".75"/>' +
          '<circle cx="120" cy="120" r="93" fill="none" stroke="' + s + '" stroke-width="1.1" stroke-dasharray="2 7" stroke-opacity=".7"/>' +
          '<g class="cxr-spin-slow">' + petals + "</g>" +
          '<g class="cxr-pulse-core">' +
          '<circle cx="120" cy="120" r="16" fill="' + p + '" fill-opacity=".55" stroke="#fff" stroke-width="2"/>' +
          '<circle cx="120" cy="120" r="6" fill="#fff"/>' +
          "</g>"
        );
      }
      case "fire_hexagram":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          '<circle cx="120" cy="120" r="88" fill="none" stroke="' + s + '" stroke-width="1.4" stroke-dasharray="8 6" stroke-opacity=".75"/>' +
          ticks(18, 82, 87, 1.8, 0.55, p) +
          "</g>" +
          '<g class="cxr-spin-rev">' +
          '<polygon points="' + poly(3, 78, -90) + '" fill="' + p + '" fill-opacity=".12" stroke="' + s + '" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<polygon points="' + poly(3, 78, 90) + '" fill="none" stroke="' + p + '" stroke-width="2.8" stroke-linejoin="round"/>' +
          "</g>" +
          '<g class="cxr-pulse-core">' +
          '<path d="M120 76 C136 100 148 114 148 132 A28 28 0 1 1 92 132 C92 114 102 104 109 92 C110 104 115 106 120 100 C119 90 120 82 120 76Z" fill="' + p + '" fill-opacity=".85" stroke="' + s + '" stroke-width="2"/>' +
          '<path d="M120 106 C128 118 132 124 132 132 A12 12 0 1 1 108 132 C108 124 112 116 120 106Z" fill="#fff"/>' +
          "</g>"
        );
      case "arcane_star":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="99" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<circle cx="120" cy="120" r="90" fill="none" stroke="' + s + '" stroke-width="1.4" stroke-opacity=".8"/>' +
          ticks(12, 84, 96, 2, 0.75, s) +
          "</g>" +
          '<polygon points="' + poly(3, 82, -90) + '" fill="' + p + '" fill-opacity=".14" stroke="' + s + '" stroke-width="2.8"/>' +
          '<polygon points="' + poly(3, 82, 90) + '" fill="' + p + '" fill-opacity=".1" stroke="' + p + '" stroke-width="2.8"/>' +
          '<g class="cxr-spin-rev">' +
          '<polygon points="' + starPath(8, 42, 24, -90) + '" fill="' + s + '" fill-opacity=".28" stroke="' + s + '" stroke-width="1.8"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="14" fill="none" stroke="#fff" stroke-width="2.2"/>' +
          '<circle cx="120" cy="120" r="6" fill="#fff"/>'
        );
      case "wind_guardian":
        return (
          '<g class="cxr-pulse-core">' +
          '<path d="M120 156 C86 130 62 106 68 82 C72 64 96 60 120 82 C144 60 168 64 172 82 C178 106 154 130 120 156Z" fill="' + p + '" fill-opacity=".28" stroke="' + s + '" stroke-width="3.6" stroke-linejoin="round"/>' +
          '<path d="M108 134 C96 122 92 104 102 94 C98 108 106 116 116 118 Z M132 134 C144 122 148 104 138 94 C142 108 134 116 124 118 Z" fill="' + s + '"/>' +
          '<path d="M120 50 L127 66 L120 74 L113 66 Z" fill="' + s + '"/>' +
          '<path d="M74 68 L62 60 M166 68 L178 60 M62 96 L48 92 M178 96 L192 92" stroke="' + s + '" stroke-width="3" stroke-linecap="round"/>' +
          "</g>" +
          '<path d="M62 118 C36 106 24 80 34 52 C42 74 58 88 78 94 M178 118 C204 106 216 80 206 52 C198 74 182 88 162 94" fill="none" stroke="' + p + '" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M74 146 C44 146 28 168 32 192 C48 172 68 166 86 168 M166 146 C196 146 212 168 208 192 C192 172 172 166 154 168" fill="none" stroke="' + s + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path d="M98 170 C80 184 78 202 90 214 M142 170 C160 184 162 202 150 214" fill="none" stroke="' + p + '" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="120" cy="112" r="5" fill="#fff"/>'
        );
      case "water_guardian":
        return (
          '<g class="cxr-spin-slow">' +
          '<path d="M120 34 C156 34 186 58 194 90 C176 74 160 72 148 80 C156 58 138 46 120 46 Z" fill="' + p + '" fill-opacity=".85"/>' +
          '<path d="M206 120 C206 156 182 186 150 194 C166 176 168 160 160 148 C182 156 194 138 194 120 Z" fill="' + s + '" fill-opacity=".8"/>' +
          '<path d="M120 206 C84 206 54 182 46 150 C64 166 80 168 92 160 C84 182 102 194 120 194 Z" fill="' + p + '" fill-opacity=".85"/>' +
          '<path d="M34 120 C34 84 58 54 90 46 C74 64 72 80 80 92 C58 84 46 102 46 120 Z" fill="' + s + '" fill-opacity=".8"/>' +
          '<circle cx="56" cy="48" r="5" fill="' + s + '"/><circle cx="192" cy="58" r="4" fill="' + p + '"/>' +
          '<circle cx="188" cy="190" r="6" fill="' + s + '"/><circle cx="48" cy="182" r="4" fill="' + p + '"/>' +
          "</g>" +
          '<g class="cxr-pulse-core">' +
          '<circle cx="120" cy="120" r="44" fill="none" stroke="' + p + '" stroke-width="5" stroke-dasharray="90 52" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="30" fill="none" stroke="' + s + '" stroke-width="4.5" stroke-dasharray="56 36" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="14" fill="' + s + '"/>' +
          '<circle cx="115" cy="115" r="5" fill="#fff"/>' +
          "</g>"
        );
      case "frost_sphere": {
        var arms = "";
        for (var fa = 0; fa < 6; fa++) {
          arms +=
            '<g transform="rotate(' + fa * 60 + ' 120 120)">' +
            '<path d="M120 120 V42 M120 66 L104 52 M120 66 L136 52 M120 88 L108 78 M120 88 L132 78" stroke="' + s + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<circle cx="120" cy="40" r="3.6" fill="#fff"/>' +
            "</g>";
        }
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="2.6" stroke-dasharray="28 10 8 10" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="84" fill="none" stroke="' + s + '" stroke-width="1.4" stroke-opacity=".65"/>' +
          "</g>" +
          '<g class="cxr-spin-rev">' + arms + "</g>" +
          '<polygon points="' + poly(6, 24, -90) + '" fill="' + p + '" fill-opacity=".45" stroke="#fff" stroke-width="2.4"/>' +
          '<circle cx="120" cy="120" r="7" fill="#fff"/>'
        );
      }
      case "void_vortex": {
        var arcs = "";
        for (var va = 0; va < 6; va++) {
          arcs +=
            '<path d="M120 26 C176 32 204 82 184 128 C170 156 144 166 130 154 C156 150 170 124 164 96 C158 68 140 50 120 46 Z" fill="' +
            (va % 2 === 0 ? p : s) +
            '" fill-opacity="' +
            (va % 2 === 0 ? ".38" : ".2") +
            '" transform="rotate(' +
            va * 60 +
            ' 120 120)"/>';
        }
        return (
          '<g class="cxr-spin-med">' + arcs + "</g>" +
          '<circle cx="120" cy="120" r="46" fill="#05070e" stroke="' + s + '" stroke-width="3.2"/>' +
          '<circle cx="120" cy="120" r="36" fill="none" stroke="' + p + '" stroke-width="2" stroke-dasharray="6 6"/>' +
          '<path d="M104 102 L126 120 L104 138 M120 102 L142 120 L120 138" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'
        );
      }
      case "blood_eye":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          '<circle cx="120" cy="120" r="88" fill="none" stroke="' + s + '" stroke-width="1.3" stroke-dasharray="5 5"/>' +
          ticks(16, 80, 96, 2, 0.7, p) +
          "</g>" +
          '<polygon points="' + poly(3, 80, -90) + '" fill="' + p + '" fill-opacity=".12" stroke="' + p + '" stroke-width="2.2"/>' +
          '<polygon points="' + poly(3, 80, 90) + '" fill="none" stroke="' + s + '" stroke-width="2"/>' +
          '<g class="cxr-pulse-core">' +
          '<path d="M62 120 Q120 72 178 120 Q120 168 62 120 Z" fill="#0a050b" stroke="' + s + '" stroke-width="3.4"/>' +
          '<circle cx="120" cy="120" r="21" fill="' + p + '" stroke="#fff" stroke-width="2"/>' +
          '<ellipse cx="120" cy="120" rx="5.5" ry="15" fill="#09040a"/>' +
          '<circle cx="114" cy="113" r="4" fill="#fff"/>' +
          "</g>"
        );
      case "blood_vortex":
        return (
          '<g class="cxr-spin-med">' +
          '<path d="M120 26 C174 26 210 68 206 122 C188 76 156 54 120 56 Z" fill="' + p + '" fill-opacity=".8"/>' +
          '<path d="M214 120 C214 174 172 210 118 206 C164 188 186 156 184 120 Z" fill="' + s + '" fill-opacity=".6"/>' +
          '<path d="M120 214 C66 214 30 172 34 118 C52 164 84 186 120 184 Z" fill="' + p + '" fill-opacity=".8"/>' +
          '<path d="M26 120 C26 66 68 30 122 34 C76 52 54 84 56 120 Z" fill="' + s + '" fill-opacity=".6"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="56" fill="none" stroke="' + s + '" stroke-width="2" stroke-dasharray="6 6"/>' +
          '<g class="cxr-pulse-core">' +
          '<path d="M120 76 C140 104 150 118 150 134 A30 30 0 1 1 90 134 C90 118 100 104 120 76Z" fill="' + p + '" stroke="' + s + '" stroke-width="2.6"/>' +
          '<circle cx="111" cy="134" r="6" fill="#fff" fill-opacity=".85"/>' +
          "</g>"
        );
      case "rune_halo":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          ticks(32, 86, 95, 2, 0.72, s) +
          '<polygon points="' + poly(8, 84, -90) + '" fill="none" stroke="' + s + '" stroke-width="2.4"/>' +
          '<polygon points="' + poly(8, 84, -67.5) + '" fill="none" stroke="' + p + '" stroke-width="2"/>' +
          "</g>" +
          '<g class="cxr-spin-rev">' +
          '<polygon points="' + poly(4, 56, -90) + '" fill="' + p + '" fill-opacity=".14" stroke="' + s + '" stroke-width="2.6"/>' +
          '<polygon points="' + poly(4, 56, -45) + '" fill="none" stroke="' + p + '" stroke-width="2.2"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="18" fill="none" stroke="#fff" stroke-width="2.4"/>' +
          '<path d="M120 96 L126 114 L144 120 L126 126 L120 144 L114 126 L96 120 L114 114 Z" fill="#fff"/>'
        );
      case "metatron":
        return (
          '<g class="cxr-spin-slow">' +
          '<polygon points="' + poly(6, 96, -90) + '" fill="none" stroke="' + p + '" stroke-width="2.8"/>' +
          chordWeb(6, 96, 2, s, 0.72, 1.8) +
          chordWeb(6, 96, 3, p, 0.65, 1.6) +
          "</g>" +
          '<circle cx="120" cy="120" r="52" fill="none" stroke="' + s + '" stroke-width="1.8" stroke-opacity=".8"/>' +
          '<polygon points="' + poly(6, 48, -60) + '" fill="' + p + '" fill-opacity=".2" stroke="#fff" stroke-width="2.4"/>' +
          '<circle cx="120" cy="24" r="5" fill="#fff"/><circle cx="203" cy="72" r="5" fill="#fff"/>' +
          '<circle cx="203" cy="168" r="5" fill="#fff"/><circle cx="120" cy="216" r="5" fill="#fff"/>' +
          '<circle cx="37" cy="168" r="5" fill="#fff"/><circle cx="37" cy="72" r="5" fill="#fff"/>' +
          '<circle cx="120" cy="120" r="8" fill="#fff"/>'
        );
      case "astrolabe":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="2.6"/>' +
          '<circle cx="120" cy="120" r="86" fill="none" stroke="' + s + '" stroke-width="1.4"/>' +
          ticks(24, 86, 96, 1.4, 0.75, s) +
          "</g>" +
          '<polygon points="' + starPath(5, 62, 26, -90) + '" fill="' + p + '" fill-opacity=".16" stroke="' + s + '" stroke-width="2.4"/>' +
          '<path d="M90 144 A30 30 0 1 0 120 184 A22 22 0 1 1 90 144Z" fill="' + s + '" stroke="' + p + '" stroke-width="1.4"/>' +
          '<g class="cxr-pulse-core">' +
          '<circle cx="164" cy="68" r="10" fill="#fff" stroke="' + p + '" stroke-width="2"/>' +
          '<circle cx="120" cy="120" r="6" fill="#fff"/>' +
          "</g>"
        );
      case "chaos_wheel":
        return (
          '<g class="cxr-spin-slow">' +
          '<path d="M120 120 L120 26 M106 42 L120 24 L134 42" stroke="' + s + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M120 120 L201 167 M180 172 L203 168 L195 147" stroke="' + s + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M120 120 L39 167 M45 147 L37 168 L60 172" stroke="' + s + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<circle cx="120" cy="60" r="22" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          '<circle cx="172" cy="150" r="22" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          '<circle cx="68" cy="150" r="22" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="18" fill="#070a14" stroke="#fff" stroke-width="3.2"/>' +
          '<circle cx="120" cy="120" r="6" fill="#fff"/>'
        );
      case "knot_crest":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<path d="M120 34 C172 60 186 122 146 164 C112 198 62 178 60 132 C76 154 114 156 134 128 C154 100 144 62 120 34Z" fill="' + s + '" fill-opacity=".22" stroke="' + s + '" stroke-width="2.6"/>' +
          '<path d="M120 34 C172 60 186 122 146 164 C112 198 62 178 60 132 C76 154 114 156 134 128 C154 100 144 62 120 34Z" transform="rotate(120 120 120)" fill="' + p + '" fill-opacity=".2" stroke="' + p + '" stroke-width="2.6"/>' +
          '<path d="M120 34 C172 60 186 122 146 164 C112 198 62 178 60 132 C76 154 114 156 134 128 C154 100 144 62 120 34Z" transform="rotate(240 120 120)" fill="' + s + '" fill-opacity=".16" stroke="' + s + '" stroke-width="2.6"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="10" fill="#fff"/>'
        );
      case "solar_triad":
        return (
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="3.4"/>' +
          '<circle cx="120" cy="120" r="84" fill="none" stroke="' + s + '" stroke-width="1.3" stroke-dasharray="10 6"/>' +
          '<g class="cxr-spin-slow">' +
          '<polygon points="' + poly(3, 80, -90) + '" fill="' + p + '" fill-opacity=".14" stroke="' + s + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<circle cx="120" cy="68" r="10" fill="#070a14" stroke="' + s + '" stroke-width="2.6"/>' +
          '<circle cx="165" cy="146" r="10" fill="#070a14" stroke="' + s + '" stroke-width="2.6"/>' +
          '<circle cx="75" cy="146" r="10" fill="#070a14" stroke="' + s + '" stroke-width="2.6"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="24" fill="none" stroke="#fff" stroke-width="3"/>' +
          '<circle cx="120" cy="120" r="7" fill="#fff"/>'
        );
      case "domain_matrix": {
        var nodes = "";
        for (var dn = 0; dn < 8; dn++) {
          var pos = pt(-90 + dn * 45, 76).split(",");
          nodes +=
            '<line x1="120" y1="120" x2="' + pos[0] + '" y2="' + pos[1] + '" stroke="' + p + '" stroke-width="1.8" stroke-opacity=".75"/>' +
            '<circle cx="' + pos[0] + '" cy="' + pos[1] + '" r="8" fill="#070a14" stroke="' + s + '" stroke-width="2.4"/>';
        }
        return (
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="76" fill="none" stroke="' + s + '" stroke-width="1.6"/>' +
          '<polygon points="' + poly(8, 56, -67.5) + '" fill="none" stroke="' + p + '" stroke-width="2"/>' +
          nodes +
          "</g>" +
          '<circle cx="120" cy="120" r="22" fill="#070a14" stroke="' + s + '" stroke-width="3"/>' +
          '<circle cx="120" cy="120" r="7" fill="#fff"/>'
        );
      }
      case "verdant_moon":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3.6"/>' +
          ticks(28, 86, 94, 1.8, 0.75, s) +
          "</g>" +
          '<polygon points="' + poly(3, 80, -90) + '" fill="none" stroke="' + p + '" stroke-width="2.8"/>' +
          '<polygon points="' + poly(3, 80, 90) + '" fill="none" stroke="' + s + '" stroke-width="2.8"/>' +
          '<path d="M138 82 A38 38 0 1 0 138 158 A28 28 0 1 1 138 82Z" fill="' + s + '"/>'
        );
      case "crimson_web":
        return (
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<g class="cxr-spin-slow">' +
          chordWeb(12, 92, 5, s, 0.7, 1.4) +
          chordWeb(12, 92, 3, p, 0.55, 1.2) +
          "</g>" +
          '<circle cx="120" cy="120" r="14" fill="#070a14" stroke="#fff" stroke-width="2.4"/>' +
          '<circle cx="120" cy="120" r="5" fill="#fff"/>'
        );
      case "hex_shield":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          '<circle cx="120" cy="120" r="88" fill="none" stroke="' + s + '" stroke-width="1.3" stroke-dasharray="6 4"/>' +
          "</g>" +
          hexRing(p, s) +
          '<polygon points="' + poly(6, 44, -90) + '" fill="' + p + '" fill-opacity=".22" stroke="' + s + '" stroke-width="2.8"/>' +
          '<polygon points="' + poly(6, 22, -60) + '" fill="#fff" fill-opacity=".9"/>'
        );
      case "dual_law":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          chordWeb(16, 94, 5, s, 0.55, 1.2) +
          "</g>" +
          miniYY(120, 120, 56, p, s)
        );
      case "eldritch_eye":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="2.6"/>' +
          ticks(24, 86, 97, 1.5, 0.8, s) +
          '<polygon points="' + poly(3, 86, -90) + '" fill="none" stroke="' + s + '" stroke-width="2"/>' +
          "</g>" +
          '<g class="cxr-pulse-core">' +
          '<path d="M56 120 Q120 68 184 120 Q120 172 56 120 Z" fill="#070a14" stroke="#fff" stroke-width="3.4"/>' +
          '<circle cx="120" cy="120" r="22" fill="none" stroke="' + s + '" stroke-width="2.4"/>' +
          '<circle cx="120" cy="120" r="10" fill="#fff"/>' +
          "</g>"
        );
      case "curse_hex":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<circle cx="120" cy="120" r="88" fill="none" stroke="' + s + '" stroke-width="1.3" stroke-dasharray="3 6"/>' +
          "</g>" +
          '<polygon points="' + starPath(5, 80, 32, 90) + '" fill="' + p + '" fill-opacity=".18" stroke="' + s + '" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<circle cx="120" cy="120" r="22" fill="#070a14" stroke="' + p + '" stroke-width="2.4"/>' +
          '<path d="M128 106 A16 16 0 1 0 128 134 A11 11 0 1 1 128 106Z" fill="#fff"/>'
        );
      case "rune_bind":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          ticks(12, 74, 96, 3.2, 0.85, s) +
          "</g>" +
          '<g class="cxr-spin-rev">' +
          '<polygon points="' + poly(4, 68, -90) + '" fill="none" stroke="' + s + '" stroke-width="3"/>' +
          '<polygon points="' + poly(4, 68, -45) + '" fill="' + p + '" fill-opacity=".18" stroke="' + p + '" stroke-width="2.4"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="14" fill="#fff"/>'
        );
      case "alchemy_law":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + s + '" stroke-width="2.6"/>' +
          '<circle cx="120" cy="120" r="88" fill="none" stroke="' + p + '" stroke-width="1.4"/>' +
          ticks(12, 88, 98, 2, 0.8, p) +
          "</g>" +
          '<polygon points="' + poly(4, 84, -45) + '" fill="none" stroke="' + s + '" stroke-width="2.4"/>' +
          '<polygon points="' + poly(3, 62, -90) + '" fill="none" stroke="' + p + '" stroke-width="2.8"/>' +
          '<circle cx="120" cy="128" r="24" fill="none" stroke="#fff" stroke-width="2.4"/>' +
          '<circle cx="120" cy="128" r="6" fill="#fff"/>'
        );
      case "crimson_ring":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="3.2"/>' +
          '<polygon points="' + starPath(12, 102, 84, -90) + '" fill="none" stroke="' + p + '" stroke-width="1.8" stroke-opacity=".75"/>' +
          "</g>" +
          '<path d="M62 62 L178 178 M178 62 L62 178" stroke="' + s + '" stroke-width="5.5" stroke-linecap="round"/>' +
          '<path d="M54 80 L80 54 M160 54 L186 80 M54 160 L80 186 M160 186 L186 160" stroke="' + p + '" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="14" fill="#070a14" stroke="#fff" stroke-width="3"/>' +
          '<circle cx="120" cy="120" r="5" fill="' + p + '"/>'
        );
      case "scarlet_verdict":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="3" stroke-dasharray="58 18"/>' +
          '<circle cx="120" cy="120" r="82" fill="none" stroke="' + s + '" stroke-width="1.6" stroke-dasharray="40 16"/>' +
          "</g>" +
          '<g class="cxr-spin-rev">' +
          '<polygon points="' + starPath(8, 84, 24, -90) + '" fill="' + p + '" fill-opacity=".28" stroke="' + s + '" stroke-width="2.4" stroke-linejoin="round"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="10" fill="#fff"/>'
        );
      case "abyss_ring":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="4" stroke-dasharray="22 8"/>' +
          '<polygon points="' + starPath(10, 84, 62, -90) + '" fill="none" stroke="' + s + '" stroke-width="2"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="46" fill="#050308" stroke="' + p + '" stroke-width="4"/>' +
          '<circle cx="120" cy="120" r="24" fill="none" stroke="' + s + '" stroke-width="2" stroke-dasharray="4 6"/>'
        );
      case "galaxy_swirl":
        return (
          '<g class="cxr-spin-med">' +
          '<path d="M120 120 C120 76 172 52 204 82 C178 72 146 84 136 120 Z" fill="' + s + '" fill-opacity=".85"/>' +
          '<path d="M120 120 C120 164 68 188 36 158 C62 168 94 156 104 120 Z" fill="' + p + '" fill-opacity=".85"/>' +
          '<ellipse cx="120" cy="120" rx="86" ry="38" transform="rotate(-24 120 120)" fill="none" stroke="' + p + '" stroke-width="2.4" stroke-dasharray="32 14"/>' +
          '<circle cx="198" cy="84" r="5" fill="#fff"/><circle cx="42" cy="156" r="5" fill="#fff"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="18" fill="' + p + '" fill-opacity=".6"/>' +
          '<circle cx="120" cy="120" r="9" fill="#fff"/>'
        );
      case "orbit_astrolabe":
        return (
          '<g class="cxr-spin-slow">' +
          '<ellipse cx="120" cy="120" rx="94" ry="42" fill="none" stroke="' + p + '" stroke-width="2.6"/>' +
          '<ellipse cx="120" cy="120" rx="94" ry="42" transform="rotate(60 120 120)" fill="none" stroke="' + s + '" stroke-width="2.4"/>' +
          '<ellipse cx="120" cy="120" rx="94" ry="42" transform="rotate(120 120 120)" fill="none" stroke="' + p + '" stroke-width="2.2" stroke-dasharray="10 6"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="24" fill="none" stroke="#fff" stroke-width="2"/>' +
          '<circle cx="120" cy="120" r="10" fill="#fff"/>'
        );
      case "blackhole":
        return (
          '<g class="cxr-spin-med">' +
          '<circle cx="120" cy="120" r="92" fill="none" stroke="' + p + '" stroke-width="3.2" stroke-dasharray="62 22"/>' +
          '<circle cx="120" cy="120" r="72" fill="none" stroke="' + s + '" stroke-width="2.8" stroke-dasharray="48 18"/>' +
          '<circle cx="120" cy="120" r="54" fill="none" stroke="' + p + '" stroke-width="2.4" stroke-dasharray="30 14"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="34" fill="#04050a" stroke="#fff" stroke-width="3.4"/>'
        );
      case "nova_flare":
        return (
          '<g class="cxr-pulse-core">' +
          '<polygon points="' + starPath(8, 102, 26, -90) + '" fill="' + p + '" fill-opacity=".35" stroke="' + s + '" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<polygon points="' + starPath(4, 96, 16, -45) + '" fill="#fff" fill-opacity=".85"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="14" fill="#fff"/>'
        );
      case "constellation":
        return (
          '<path d="M50 150 L92 92 L134 118 L184 68 M92 92 L144 62 M134 118 L178 158 L96 174 Z" fill="none" stroke="' + p + '" stroke-width="2.2" stroke-opacity=".85"/>' +
          '<circle cx="50" cy="150" r="7" fill="#fff"/><circle cx="92" cy="92" r="9" fill="#fff"/>' +
          '<circle cx="134" cy="118" r="8" fill="' + s + '"/><circle cx="184" cy="68" r="10" fill="#fff"/>' +
          '<circle cx="144" cy="62" r="6" fill="' + s + '"/><circle cx="178" cy="158" r="7" fill="' + p + '"/>' +
          '<circle cx="96" cy="174" r="6" fill="' + s + '"/>'
        );
      case "crystal_reactor":
        return (
          '<g class="cxr-spin-slow">' +
          '<ellipse cx="120" cy="120" rx="92" ry="38" transform="rotate(-18 120 120)" fill="none" stroke="' + s + '" stroke-width="2" stroke-dasharray="14 8"/>' +
          '<ellipse cx="120" cy="120" rx="92" ry="38" transform="rotate(24 120 120)" fill="none" stroke="' + p + '" stroke-width="2"/>' +
          "</g>" +
          '<polygon points="120,42 150,104 134,192 106,192 90,104" fill="' + p + '" fill-opacity=".42" stroke="#fff" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<polygon points="84,88 100,126 88,176 68,136" fill="' + s + '" fill-opacity=".45" stroke="' + s + '" stroke-width="2"/>' +
          '<polygon points="156,88 140,126 152,176 172,136" fill="' + s + '" fill-opacity=".45" stroke="' + s + '" stroke-width="2"/>' +
          '<path d="M120 42 V192" stroke="#fff" stroke-width="1.8" stroke-opacity=".85"/>'
        );
      case "eight_star":
        return (
          '<g class="cxr-spin-slow">' +
          '<ellipse cx="120" cy="120" rx="96" ry="34" transform="rotate(28 120 120)" fill="none" stroke="' + s + '" stroke-width="1.8"/>' +
          '<ellipse cx="120" cy="120" rx="96" ry="34" transform="rotate(-28 120 120)" fill="none" stroke="' + p + '" stroke-width="1.8"/>' +
          "</g>" +
          '<polygon points="' + starPath(8, 86, 36, -90) + '" fill="' + p + '" fill-opacity=".24" stroke="' + s + '" stroke-width="2.6" stroke-linejoin="round"/>' +
          '<polygon points="' + starPath(4, 62, 16, -90) + '" fill="#fff"/>'
        );
      case "tesseract":
        return (
          '<g class="cxr-pulse-core">' +
          '<polygon points="' + poly(6, 86, -90) + '" fill="none" stroke="' + p + '" stroke-width="2.8"/>' +
          '<polygon points="' + poly(6, 48, -90) + '" fill="' + p + '" fill-opacity=".24" stroke="' + s + '" stroke-width="2.6"/>' +
          '<path d="M120 34 V72 M194 77 L162 96 M194 163 L162 144 M120 206 V168 M46 163 L78 144 M46 77 L78 96" stroke="' + s + '" stroke-width="2.2"/>' +
          '<path d="M120 120 V72 M120 120 L162 144 M120 120 L78 144" stroke="#fff" stroke-width="2.4"/>' +
          '<circle cx="120" cy="120" r="6" fill="#fff"/>' +
          "</g>"
        );
      case "hourglass":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="2.4" stroke-dasharray="6 6"/>' +
          ticks(12, 86, 95, 2.2, 0.85, s) +
          "</g>" +
          '<path d="M78 58 H162 M78 182 H162" stroke="' + s + '" stroke-width="6" stroke-linecap="round"/>' +
          '<path d="M88 62 H152 L124 120 L152 178 H88 L116 120 Z" fill="' + p + '" fill-opacity=".18" stroke="' + s + '" stroke-width="3" stroke-linejoin="round"/>' +
          '<polygon points="98,74 142,74 120,112" fill="' + s + '" fill-opacity=".75"/>' +
          '<polygon points="100,174 140,174 120,144" fill="' + p + '" fill-opacity=".85"/>' +
          '<line x1="120" y1="112" x2="120" y2="146" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'
        );
      case "quantum_atom":
        return (
          '<g class="cxr-spin-slow">' +
          '<ellipse cx="120" cy="120" rx="92" ry="34" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<ellipse cx="120" cy="120" rx="92" ry="34" transform="rotate(60 120 120)" fill="none" stroke="' + s + '" stroke-width="3"/>' +
          '<ellipse cx="120" cy="120" rx="92" ry="34" transform="rotate(120 120 120)" fill="none" stroke="' + p + '" stroke-width="3"/>' +
          '<circle cx="212" cy="120" r="7" fill="#fff"/>' +
          '<circle cx="74" cy="40" r="7" fill="' + s + '"/>' +
          '<circle cx="74" cy="200" r="7" fill="' + p + '"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="16" fill="' + p + '" stroke="#fff" stroke-width="3"/>' +
          '<circle cx="120" cy="120" r="6" fill="#fff"/>'
        );
      case "flame_core":
        return (
          '<g class="cxr-spin-med">' +
          '<circle cx="120" cy="120" r="92" fill="none" stroke="' + p + '" stroke-width="3" stroke-dasharray="44 18" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="76" fill="none" stroke="' + s + '" stroke-width="1.8" stroke-dasharray="28 22" stroke-linecap="round"/>' +
          "</g>" +
          '<g class="cxr-pulse-core">' +
          '<path d="M120 44 C144 82 168 106 168 138 A48 48 0 1 1 72 138 C72 110 88 94 98 76 C100 94 110 98 116 90 C115 72 118 58 120 44Z" fill="' + p + '" fill-opacity=".85" stroke="' + s + '" stroke-width="3"/>' +
          '<path d="M120 96 C134 116 142 126 142 140 A22 22 0 1 1 98 140 C98 126 106 112 120 96Z" fill="#fff"/>' +
          "</g>"
        );
      case "lightning_core":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="3" stroke-dasharray="22 10 8 10"/>' +
          '<circle cx="120" cy="120" r="82" fill="none" stroke="' + s + '" stroke-width="1.6" stroke-opacity=".75"/>' +
          "</g>" +
          '<g class="cxr-pulse-core">' +
          '<polygon points="134,38 72,128 114,128 96,204 170,104 126,104" fill="' + p + '" fill-opacity=".85" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"/>' +
          '<polygon points="130,60 90,120 118,120 108,176 154,112 122,112" fill="#fff" fill-opacity=".9"/>' +
          "</g>"
        );
      case "light_orb":
        return (
          '<g class="cxr-spin-slow">' +
          '<polygon points="' + starPath(12, 98, 54, -90) + '" fill="' + p + '" fill-opacity=".22" stroke="' + s + '" stroke-width="1.8"/>' +
          '<circle cx="120" cy="120" r="68" fill="none" stroke="' + p + '" stroke-width="2.4" stroke-dasharray="6 6"/>' +
          "</g>" +
          '<polygon points="' + starPath(4, 72, 18, -90) + '" fill="#fff"/>' +
          '<circle cx="120" cy="120" r="18" fill="#fff"/>'
        );
      case "earth_core":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="4" stroke-dasharray="36 14"/>' +
          '<polygon points="' + poly(6, 78, -90) + '" fill="none" stroke="' + s + '" stroke-width="2.2"/>' +
          "</g>" +
          '<polygon points="' + poly(6, 58, -90) + '" fill="' + p + '" fill-opacity=".35" stroke="' + s + '" stroke-width="3.4"/>' +
          '<path d="M120 62 L170 91 L120 120 L70 91 Z" fill="' + s + '" fill-opacity=".55"/>' +
          '<path d="M120 120 V178" stroke="#fff" stroke-width="2.8"/>'
        );
      case "flora_lotus":
      case "nature_spiral": {
        var leaves = "";
        for (var nl = 0; nl < 6; nl++) {
          leaves +=
            '<path d="M120 120 C102 84 106 46 120 26 C134 46 138 84 120 120Z" fill="' + p + '" fill-opacity="' +
            (nl % 2 === 0 ? ".38" : ".2") + '" stroke="' + s + '" stroke-width="2.4" transform="rotate(' + nl * 60 + ' 120 120)"/>';
        }
        return (
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="2.6" stroke-dasharray="18 8"/>' +
          '<g class="cxr-spin-slow">' + leaves + "</g>" +
          '<circle cx="120" cy="120" r="14" fill="' + s + '"/>' +
          '<circle cx="120" cy="120" r="6" fill="#fff"/>'
        );
      }
      case "portal_gate":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="3.6" stroke-dasharray="32 10"/>' +
          '<circle cx="120" cy="120" r="78" fill="none" stroke="' + s + '" stroke-width="2.6" stroke-dasharray="22 14"/>' +
          "</g>" +
          '<g class="cxr-spin-rev">' +
          '<ellipse cx="120" cy="120" rx="58" ry="86" fill="none" stroke="' + s + '" stroke-width="2.4"/>' +
          '<ellipse cx="120" cy="120" rx="86" ry="58" fill="none" stroke="' + p + '" stroke-width="2.4"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="18" fill="#fff"/>'
        );
      case "comet_strike":
        return (
          '<circle cx="120" cy="120" r="94" fill="none" stroke="' + p + '" stroke-width="2.4" stroke-dasharray="14 8"/>' +
          '<path d="M40 198 L168 70 M62 204 L176 90 M36 176 L148 64" stroke="' + s + '" stroke-width="4" stroke-linecap="round" stroke-opacity=".85"/>' +
          '<circle cx="168" cy="70" r="18" fill="' + p + '" stroke="#fff" stroke-width="3"/>' +
          '<circle cx="168" cy="70" r="8" fill="#fff"/>'
        );
      case "crescent_ring":
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="98" fill="none" stroke="' + p + '" stroke-width="2.4"/>' +
          ticks(24, 88, 96, 1.5, 0.7, s) +
          "</g>" +
          '<path d="M148 56 A66 66 0 1 0 148 184 A48 48 0 1 1 148 56Z" fill="' + s + '"/>' +
          '<polygon points="' + starPath(4, 18, 6, -90) + '" transform="translate(52 -24)" fill="#fff"/>'
        );
      case "beast_dragon":
      case "beast_phoenix":
      case "beast_tiger":
      case "beast_eagle":
      case "beast_wave_moon": {
        var totem;
        if (arch === "beast_eagle") {
          totem =
            '<path d="M120 82 L152 60 L196 58 L168 92 L188 106 L146 118 L120 158 L94 118 L52 106 L72 92 L44 58 L88 60 Z" fill="' + p + '" fill-opacity=".35" stroke="' + s + '" stroke-width="3" stroke-linejoin="round"/>';
        } else if (arch === "beast_phoenix") {
          totem =
            '<path d="M120 50 C142 74 166 74 196 60 C178 96 158 110 138 118 C156 142 152 174 120 198 C88 174 84 142 102 118 C82 110 62 96 44 60 C74 74 98 74 120 50Z" fill="' + p + '" fill-opacity=".3" stroke="' + s + '" stroke-width="3" stroke-linejoin="round"/>';
        } else if (arch === "beast_dragon") {
          totem =
            '<path d="M150 56 C188 76 196 130 162 162 C128 194 76 184 62 144 C50 108 76 74 112 72 C136 72 150 92 140 116 C132 134 108 134 104 116" fill="none" stroke="' + s + '" stroke-width="6" stroke-linecap="round"/>' +
            '<polygon points="150,48 164,68 140,66" fill="#fff"/>';
        } else if (arch === "beast_wave_moon") {
          totem =
            '<path d="M54 142 C82 108 116 108 142 132 C160 148 182 142 192 126" fill="none" stroke="' + p + '" stroke-width="7" stroke-linecap="round"/>' +
            '<path d="M148 64 A34 34 0 1 0 148 118 A24 24 0 1 1 148 64Z" fill="' + s + '"/>';
        } else {
          totem =
            '<path d="M74 68 L96 86 L120 72 L144 86 L166 68 L168 128 L120 176 L72 128 Z" fill="' + p + '" fill-opacity=".28" stroke="' + s + '" stroke-width="3.2" stroke-linejoin="round"/>' +
            '<path d="M92 114 L106 122 M148 114 L134 122 M108 148 L120 136 L132 148" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>';
        }
        return (
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="2.6" stroke-dasharray="28 8"/>' +
          '<g class="cxr-pulse-core">' + totem + "</g>"
        );
      }
      case "hand_seal":
      default:
        return (
          '<g class="cxr-spin-slow">' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="2.8" stroke-dasharray="16 8"/>' +
          ticks(12, 82, 92, 2, 0.75, s) +
          "</g>" +
          '<g class="cxr-pulse-core">' +
          '<path d="M120 48 C144 68 158 94 158 122 A38 38 0 1 1 82 122 C82 94 96 68 120 48Z" fill="' + p + '" fill-opacity=".26" stroke="' + s + '" stroke-width="3"/>' +
          '<polygon points="' + poly(4, 24, -90) + '" fill="#fff" fill-opacity=".92"/>' +
          "</g>"
        );
    }
  }

  function hashStr(s) {
    var h = 0;
    s = String(s || "");
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    return h;
  }

  function resolve(name, desc, branchId) {
    var n = String(name || "").trim();
    var full = n + " " + String(desc || "");
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i][0].test(n)) return BY_ID[RULES[i][1]] || null;
    }
    for (var j = 0; j < RULES.length; j++) {
      if (RULES[j][0].test(full)) return BY_ID[RULES[j][1]] || null;
    }
    if (branchId && BRANCH_DEFAULTS[branchId]) return BY_ID[BRANCH_DEFAULTS[branchId]] || null;
    if (branchId && MOTIF_DEFAULTS[branchId]) return BY_ID[MOTIF_DEFAULTS[branchId]] || null;
    return SPRITES[hashStr(full) % SPRITES.length] || BY_ID.gold_hex_halo;
  }

  function companionSeal(sprite, text) {
    var t = String(text || "").toLowerCase();
    if (/blood|crimson|vampir|curse/.test(t)) return BY_ID.hand_blood;
    if (/fire|flame|pyro|inferno|solar/.test(t)) return BY_ID.hand_fire;
    if (/water|tide|ice|frost|cryo/.test(t)) return BY_ID.hand_water;
    if (/wind|gale|air|sky/.test(t)) return BY_ID.hand_wind;
    if (/lightning|thunder|bolt|storm/.test(t)) return BY_ID.hand_lightning;
    if (/earth|geo|stone|iron/.test(t)) return BY_ID.hand_earth;
    if (/nature|flora|heal|vital|venom/.test(t)) return BY_ID.hand_nature;
    if (/mind|lotus|dream|psychic/.test(t)) return BY_ID.hand_lotus;
    if (/light|judg|verdict|sun|athena/.test(t)) return BY_ID.hand_light;
    if (/barrier|shield|aegis|guard/.test(t)) return BY_ID.hand_barrier;
    if (sprite && (sprite.category === "domain" || sprite.category === "magic" || sprite.category === "spacetime")) {
      return BY_ID.hand_void;
    }
    return null;
  }

  function escAttr(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function normCharKey(s) {
    return String(s || "")
      .replace(/\*$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function getCharAbilityColor(charName, abilityName) {
    if (!charName || !abilityName) return null;
    try {
      if (window.__codexAstral && typeof window.__codexAstral.getCharAbilityColor === "function") {
        return window.__codexAstral.getCharAbilityColor(charName, abilityName);
      }
    } catch (e) {}
    var ck = normCharKey(charName);
    var ak = normCharKey(abilityName);
    if (!ck || !ak) return null;
    var sources = [];
    try {
      if (window.__codexFeed && window.__codexFeed.charAbilityColors) {
        sources.push(window.__codexFeed.charAbilityColors);
      }
    } catch (e) {}
    try {
      var raw = localStorage.getItem("scu-char-ability-colors");
      if (raw) sources.push(JSON.parse(raw));
    } catch (e) {}
    for (var i = 0; i < sources.length; i++) {
      var m = sources[i];
      if (!m || typeof m !== "object") continue;
      var bucket = m[ck];
      if (bucket && bucket[ak] && /^#[0-9a-fA-F]{6}$/.test(bucket[ak].primary)) {
        var entry = bucket[ak];
        return {
          p: entry.primary,
          s: entry.secondary && /^#[0-9a-fA-F]{6}$/.test(entry.secondary) ? entry.secondary : entry.primary,
        };
      }
    }
    return null;
  }

  function renderHtml(sprite, sz, lvl, seedKey, extraClass, colorOv) {
    if (!sprite) return "";
    var p = (colorOv && colorOv.p) || sprite.glow;
    var s = (colorOv && colorOv.s) || sprite.sec;
    var delay = "-" + ((hashStr(seedKey || sprite.id) % 70) / 10).toFixed(1) + "s";
    var sizeStyle = sz ? "width:" + sz + "px;height:" + sz + "px;" : "";
    var cls = "cx-relic pw" + (lvl || 0) + (extraClass ? " " + extraClass : "");
    var svgSize = sz ? ' width="' + sz + '" height="' + sz + '"' : "";
    return (
      '<span class="' +
      cls +
      '" data-relic-id="' +
      escAttr(sprite.id) +
      '" data-ra="' +
      escAttr(sprite.anim) +
      '" style="' +
      sizeStyle +
      "--re-glow:" +
      escAttr(p) +
      ";--re-sec:" +
      escAttr(s) +
      ";--re-delay:" +
      delay +
      '" aria-hidden="true">' +
      '<span class="cx-relic-halo"></span>' +
      '<svg class="cx-relic-svg" viewBox="0 0 240 240"' +
      svgSize +
      ' fill="none" aria-hidden="true">' +
      svgArch(sprite.arch, p, s) +
      "</svg></span>"
    );
  }

  function renderSvg(sprite, sz, colorOv) {
    if (!sprite) return "";
    var p = (colorOv && colorOv.p) || sprite.glow;
    var s = (colorOv && colorOv.s) || sprite.sec;
    return (
      '<svg class="em sty-relic cx-relic-svg" viewBox="0 0 240 240" width="' +
      sz +
      '" height="' +
      sz +
      '" fill="none" style="--re-glow:' +
      escAttr(p) +
      ";--re-sec:" +
      escAttr(s) +
      '" aria-hidden="true">' +
      svgArch(sprite.arch, p, s) +
      "</svg>"
    );
  }

  function motionOff() {
    var html = document.documentElement;
    if (html.getAttribute("data-motion") === "off" || html.getAttribute("data-lightweight") === "on") return true;
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  var activeFx = null;
  var activeFxTimer = null;

  function clearFx() {
    if (activeFxTimer) {
      clearTimeout(activeFxTimer);
      activeFxTimer = null;
    }
    if (activeFx && activeFx.parentNode) activeFx.parentNode.removeChild(activeFx);
    activeFx = null;
  }

  function playCastFx(name, desc, branchId) {
    var sprite = resolve(name, desc, branchId);
    if (!sprite) return;
    clearFx();
    var overlay = document.createElement("div");
    overlay.className = "cx-relic-fx";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", name + " cast visual");
    overlay.style.setProperty("--re-glow", sprite.glow);

    var seal = companionSeal(sprite, (name || "") + " " + (desc || ""));
    var catLabel =
      sprite.category === "domain"
        ? "DOMAIN EXPANSION"
        : sprite.category === "magic"
          ? "ARCANE CAST"
          : sprite.category === "spacetime"
            ? "SPACE-TIME LAW"
            : sprite.category === "guardian"
              ? "GUARDIAN CREST"
              : sprite.category === "astral"
                ? "ASTRAL VERDICT"
                : sprite.category === "beast"
                  ? "BEAST TOTEM"
                  : sprite.label.toUpperCase();

    overlay.innerHTML =
      '<div class="cx-relic-fx-wrap">' +
      '<div class="cx-relic-fx-bloom"></div>' +
      '<div class="cx-relic-fx-shock"></div>' +
      '<div class="cx-relic-fx-shock2"></div>' +
      '<div class="cx-relic-fx-main">' +
      renderHtml(sprite, 0, 5, name) +
      "</div>" +
      (seal ? '<div class="cx-relic-fx-seal">' + renderHtml(seal, 0, 3, name + ":seal") + "</div>" : "") +
      '<div class="cx-relic-fx-title">' +
      escAttr(name || sprite.label) +
      "</div>" +
      '<div class="cx-relic-fx-sub">' +
      escAttr(catLabel) +
      "</div>" +
      "</div>";

    overlay.addEventListener("click", clearFx);
    document.body.appendChild(overlay);
    activeFx = overlay;
    activeFxTimer = setTimeout(clearFx, motionOff() ? 700 : 1580);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && activeFx) clearFx();
  });

  window.__codexRelic = {
    sprites: SPRITES,
    resolve: resolve,
    renderHtml: renderHtml,
    renderSvg: renderSvg,
    playCastFx: playCastFx,
    em: function (id, sz) {
      var sp = resolve(id, "", id);
      return renderHtml(sp, sz, 0, "b:" + id);
    },
    emA: function (name, desc, brId, sz, lvl, charName) {
      var sp = resolve(name, desc, brId);
      var cc = charName ? getCharAbilityColor(charName, name) : null;
      return renderHtml(sp, sz, lvl, (charName || "") + "|" + brId + "|" + name, "", cc);
    },
    emP: function (motif, lvl, sz) {
      var sp = resolve(motif, "", motif);
      return renderHtml(sp, sz, lvl, "p:" + motif + lvl);
    },
  };

  /* Inject frameless "Cast FX" button whenever an ability sheet is opened */
  function decorateSheet() {
    var sheet = document.getElementById("sheet");
    if (!sheet || sheet.hidden) return;
    if (sheet.querySelector(".cx-cast-btn")) return;
    var row = sheet.querySelector(".row");
    var titleEl = sheet.querySelector(".sh-top h3");
    if (!row || !titleEl) return;
    var descEl = sheet.querySelector(".desc");
    var isAbility = !!sheet.querySelector("#bAdd") || !!sheet.querySelector("#bCanon");
    if (!isAbility) return;
    var abName = titleEl.textContent.trim();
    var abDesc = descEl ? descEl.textContent.trim() : "";
    var sprite = resolve(abName, abDesc, "");
    if (!sprite) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cx-cast-btn";
    btn.style.setProperty("--re-glow", sprite.glow);
    btn.innerHTML = '<span class="cx-cast-dot" aria-hidden="true"></span>Cast FX';
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      playCastFx(abName, abDesc, "");
    });
    row.insertBefore(btn, row.firstChild);
  }

  var sheetEl = document.getElementById("sheet");
  if (sheetEl && typeof MutationObserver !== "undefined") {
    var obs = new MutationObserver(function () {
      try {
        decorateSheet();
      } catch (e) {}
    });
    obs.observe(sheetEl, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  }

  /* Clear emblem cache & refresh once on boot if the user already selected Relic Sigils */
  try {
    if (window.__codexClearEmblemCache) window.__codexClearEmblemCache();
    var api = window.__codexApi;
    if (api && typeof api.getStyle === "function" && api.getStyle() === "relic") {
      api.render();
    }
  } catch (e) {}
})();
