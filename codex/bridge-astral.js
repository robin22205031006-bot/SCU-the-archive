/* SCU Codex: Astral & VFX Emblems — selectable emblem style inside "Look and feel".
 * Covers EVERY ability, branch, skill, role, and bloodline in the Codex using the
 * luminous white-hot Astral & VFX design language:
 *   - 27 iconic Astral & VFX outer blueprint structures (12 Sheet 1 + 15 Sheet 2)
 *   - Each ability's own unique Codex glyph (MOT / GLY) re-skinned in white-hot light
 *   - Dynamic element/ability recoloring (Auto + 8 presets + Custom hex pickers)
 * Never uses data-sty attributes on injected elements and never uses window.alert. */
(function () {
  "use strict";

  var PAL_KEY = "scu-codex-astral-pal";
  var CUSTOM_KEY = "scu-codex-astral-custom";

  var PALETTES = [
    { id: "auto", label: "Auto (Element)", p: "#f5c55c", s: "#00d4ff", c: "#fffef8" },
    { id: "solar-gold", label: "Solar Gold", p: "#f5c55c", s: "#ffe9a8", c: "#fffef5" },
    { id: "blood-crimson", label: "Blood / Crimson", p: "#ff1e42", s: "#ff6b6b", c: "#fff1f2" },
    { id: "red-lightning", label: "Red Lightning", p: "#ff2a2a", s: "#ffffff", c: "#ffffff" },
    { id: "aqua-blue", label: "Aqua / Blue", p: "#00d4ff", s: "#0066ff", c: "#ecfeff" },
    { id: "aerokinesis-green", label: "Aero Green", p: "#00ff88", s: "#a8ffcf", c: "#f0fdf4" },
    { id: "aether-purple", label: "Aether Purple", p: "#a855f7", s: "#f0abfc", c: "#fdf4ff" },
    { id: "draconic-flame", label: "Blue Flame", p: "#38bdf8", s: "#1d4ed8", c: "#e0f2fe" },
    { id: "void-shadow", label: "Void / Shadow", p: "#7c3aed", s: "#a78bfa", c: "#e9d5ff" },
  ];

  var PAL_BY_ID = {};
  PALETTES.forEach(function (pl) {
    PAL_BY_ID[pl.id] = pl;
  });

  function loadPal() {
    try {
      var v = localStorage.getItem(PAL_KEY);
      if (v === "custom" || (v && PAL_BY_ID[v])) return v;
    } catch (e) {}
    return "auto";
  }

  function savePal(id) {
    try {
      localStorage.setItem(PAL_KEY, id);
    } catch (e) {}
  }

  function loadCustom() {
    try {
      var raw = localStorage.getItem(CUSTOM_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && /^#[0-9a-fA-F]{6}$/.test(o.p) && /^#[0-9a-fA-F]{6}$/.test(o.s)) {
          return { p: o.p, s: o.s, c: "#fffef8" };
        }
      }
    } catch (e) {}
    return { p: "#a855f7", s: "#f0abfc", c: "#fffef8" };
  }

  function saveCustom(p, s) {
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify({ p: p, s: s }));
    } catch (e) {}
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || "").replace("#", "").trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return "rgba(245,197,92," + alpha + ")";
    return (
      "rgba(" +
      parseInt(clean.slice(0, 2), 16) +
      "," +
      parseInt(clean.slice(2, 4), 16) +
      "," +
      parseInt(clean.slice(4, 6), 16) +
      "," +
      alpha +
      ")"
    );
  }

  function hashStr(s) {
    var h = 2166136261;
    s = String(s || "");
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function normColorKey(raw) {
    return String(raw || "")
      .replace(/\*$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function getCharAbilityColor(charName, abilityName) {
    if (!charName || !abilityName) return null;
    var ck = normColorKey(charName);
    var ak = normColorKey(abilityName);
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
          c: "#fffef8",
          glow: hexToRgba(entry.primary, 0.58),
          preset: entry.preset || "custom",
        };
      }
    }
    return null;
  }

  /* Word-boundary element/ability color resolution so Auto mode NEVER locks to gold
   * and substrings like "jud[gem]ent" NEVER collide with unrelated elements. */
  function resolveColors(name, desc, brId, c1, c2, charName) {
    /* 0. Per-character ability color override ALWAYS wins on that character's sheet */
    if (charName) {
      var charPick = getCharAbilityColor(charName, name);
      if (charPick) return charPick;
    }

    var mode = loadPal();
    if (mode === "custom") {
      var cu = loadCustom();
      return { p: cu.p, s: cu.s, c: cu.c, glow: hexToRgba(cu.p, 0.56) };
    }
    if (mode !== "auto" && PAL_BY_ID[mode]) {
      var pr = PAL_BY_ID[mode];
      return { p: pr.p, s: pr.s, c: pr.c, glow: hexToRgba(pr.p, 0.56) };
    }

    var primary = ((name || "") + " " + (brId || "")).toLowerCase();
    var full = (primary + " " + (desc || "")).toLowerCase();
    var pick = null;

    /* 1. High-priority exact name / branch matches first */
    if (/\bsky\s+guardian\b/.test(primary)) {
      pick = { p: "#38bdf8", s: "#bae6fd", c: "#f0f9ff" };
    } else if (/\bwind\s+guardian\b|\bgale\s+warden\b/.test(primary)) {
      pick = { p: "#00ff88", s: "#a8ffcf", c: "#f0fdf4" };
    } else if (/\b(judicium|judgement|judgment|verdict|aureum|athena|golden court|solar|sun|light|holy|mercy|lex ultima)\b/.test(primary)) {
      pick = { p: "#f5c55c", s: "#ffe9a8", c: "#fffef5" };
    } else if (/\b(red lightning|demonic lightning|crimson bolt)\b/.test(full) || /\bkhalid\b/.test(primary)) {
      pick = { p: "#ff2a2a", s: "#ffffff", c: "#ffffff" };
    } else if (/\b(blood|bloodmoon|crimson|scarlet|hemato\w*|hemok\w*|redflare|bleed|vampir\w*)\b/.test(primary)) {
      pick = { p: "#ff1e42", s: "#ff6b6b", c: "#fff1f2" };
    } else if (/\b(blue flame|duskmoor|draconic|azure flame|spirit flame)\b/.test(full)) {
      pick = { p: "#38bdf8", s: "#1d4ed8", c: "#e0f2fe" };
    } else if (/\b(frost|ice|cryo\w*|water|hydro\w*|aqua|tide|ocean|glacier|blizzard|snow)\b/.test(primary)) {
      pick = { p: "#00d4ff", s: "#0066ff", c: "#ecfeff" };
    } else if (/\b(wind|aero\w*|gale|zephyr|tornado|cyclone|air|breeze|nature|flora|forest|vine|leaf|life|heal\w*|emerald)\b/.test(primary)) {
      pick = { p: "#00ff88", s: "#a8ffcf", c: "#f0fdf4" };
    } else if (/\b(aether|xinea|nyxia|psychic|telekin\w*|cosmic|magic|rune|hex|mind|dream|illusion|lotus)\b/.test(primary)) {
      pick = { p: "#a855f7", s: "#f0abfc", c: "#fdf4ff" };
    } else if (/\b(void|shadow|dark|darkness|abyss\w*|curse\w*|eclipse|umbral|death|necrom\w*|demon\w*|night|stealth)\b/.test(primary)) {
      pick = { p: "#7c3aed", s: "#a78bfa", c: "#e9d5ff" };
    } else if (/\b(fire|flame|pyro\w*|inferno|magma|lava|ember|scorch|heat|flare)\b/.test(primary)) {
      pick = { p: "#ff6b1a", s: "#ffd166", c: "#fff7ed" };
    } else if (/\b(lightning|thunder|storm|volt\w*|electro\w*|shock|tempest|spark)\b/.test(primary)) {
      pick = { p: "#38bdf8", s: "#e0f2fe", c: "#ffffff" };
    } else if (c1 && /^#[0-9a-fA-F]{3,6}$/.test(c1)) {
      /* 2. Inherit the Codex branch's authentic color for every other ability */
      pick = {
        p: c1,
        s: c2 && /^#[0-9a-fA-F]{3,6}$/.test(c2) ? c2 : c1,
        c: "#fffef8",
      };
    } else if (/\b(blood|crimson|scarlet)\b/.test(full)) {
      pick = { p: "#ff1e42", s: "#ff6b6b", c: "#fff1f2" };
    } else if (/\b(water|frost|ice|cryo\w*)\b/.test(full)) {
      pick = { p: "#00d4ff", s: "#0066ff", c: "#ecfeff" };
    } else if (/\b(wind|gale|nature|flora)\b/.test(full)) {
      pick = { p: "#00ff88", s: "#a8ffcf", c: "#f0fdf4" };
    } else if (/\b(void|shadow|dark|abyss\w*)\b/.test(full)) {
      pick = { p: "#7c3aed", s: "#a78bfa", c: "#e9d5ff" };
    } else {
      pick = { p: "#f5c55c", s: "#ffe9a8", c: "#fffef5" };
    }
    return { p: pick.p, s: pick.s, c: pick.c, glow: hexToRgba(pick.p, 0.56) };
  }

  /* ---- Geometry helpers ---- */
  function flareStar(cx, cy, outer, inner, pts) {
    var out = [];
    for (var i = 0; i < pts * 2; i++) {
      var r = i % 2 === 0 ? outer : inner;
      var a = (i * Math.PI) / pts - Math.PI / 2;
      out.push((cx + Math.cos(a) * r).toFixed(1) + "," + (cy + Math.sin(a) * r).toFixed(1));
    }
    return "M" + out.join("L") + "Z";
  }

  function poly(cx, cy, r, sides, rotDeg) {
    var out = [];
    var off = ((rotDeg || 0) * Math.PI) / 180 - Math.PI / 2;
    for (var i = 0; i < sides; i++) {
      var a = off + (i * Math.PI * 2) / sides;
      out.push((cx + Math.cos(a) * r).toFixed(1) + "," + (cy + Math.sin(a) * r).toFixed(1));
    }
    return "M" + out.join("L") + "Z";
  }

  function spiral(cx, cy, rStart, rEnd, turns, startDeg, steps) {
    var out = [];
    var n = steps || 24;
    var a0 = (startDeg * Math.PI) / 180;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var r = rStart + (rEnd - rStart) * Math.pow(t, 1.15);
      var a = a0 + t * turns * Math.PI * 2;
      out.push((cx + Math.cos(a) * r).toFixed(1) + "," + (cy + Math.sin(a) * r).toFixed(1));
    }
    return "M" + out.join("L");
  }

  function coreFlare(cx, cy, r, st, p, s, c, gid) {
    return (
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#' + gid + 'c)"/>' +
      '<path d="' + flareStar(cx, cy, st, st * 0.2, 4) + '" fill="' + c + '" opacity=".95"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.max(2.5, st * 0.24).toFixed(1) + '" fill="' + c + '"/>'
    );
  }

  /* ---- All 27 Astral & VFX Shapes (12 Sheet 1 + 15 Sheet 2) ---- */
  var SHAPES = [
    "orbital_rune_rings",
    "six_point_radiance_star",
    "swirling_vortex",
    "shattered_prism_shards",
    "runic_ribbon_stream",
    "square_starburst_seal",
    "core_galaxy_spiral",
    "perspective_portal_vortex",
    "comet_meteor_orb",
    "crescent_rune_arc",
    "shockwave_ring_burst",
    "isometric_rune_cube",
    "twin_comet_spiral",
    "atomic_rune_rings",
    "elliptical_galaxy_ring",
    "jagged_impact_burst",
    "deep_inward_vortex",
    "compass_starburst",
    "octagonal_rune_seal",
    "constellation_network",
    "tailed_sigil_circle",
    "crystal_cluster_arc",
    "dark_core_singularity",
    "floating_rune_shards",
    "helix_tornado_vortex",
    "star_atom_lattice",
    "geometric_tesseract_cube",
  ];

  function drawShape(shape, col, gid, hollowCore) {
    var p = col.p,
      s = col.s,
      c = col.c;
    var cf = hollowCore
      ? '<circle cx="120" cy="120" r="64" fill="url(#' + gid + 'c)" opacity=".72"/>'
      : coreFlare(120, 120, 38, 22, p, s, c, gid);
    switch (shape) {
      case "orbital_rune_rings":
        return (
          '<ellipse cx="120" cy="120" rx="92" ry="50" fill="none" stroke="' + s + '" stroke-width="2.4" stroke-dasharray="14 6 3 6" transform="rotate(-22 120 120)" class="cxa-dash"/>' +
          '<ellipse cx="120" cy="120" rx="84" ry="40" fill="none" stroke="' + c + '" stroke-width="2" transform="rotate(28 120 120)" class="cxa-spin-slow"/>' +
          '<ellipse cx="120" cy="120" rx="68" ry="56" fill="none" stroke="' + p + '" stroke-width="1.6" stroke-dasharray="4 7" transform="rotate(-64 120 120)"/>' +
          cf
        );
      case "six_point_radiance_star":
        return (
          '<circle cx="120" cy="120" r="78" fill="url(#' + gid + 'c)" opacity=".65"/>' +
          '<path d="' + flareStar(120, 120, 98, 22, 6) + '" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2.4" class="cxa-pulse"/>' +
          '<path d="' + flareStar(120, 120, 68, 16, 6) + '" fill="' + s + '" fill-opacity=".35" stroke="' + c + '" stroke-width="1.4" transform="rotate(30 120 120)"/>' +
          cf
        );
      case "swirling_vortex":
        return (
          '<g class="cxa-spin-med">' +
          '<path d="' + spiral(120, 120, hollowCore ? 42 : 12, 92, 1.25, 0, 26) + '" fill="none" stroke="url(#' + gid + 'b)" stroke-width="6.5" stroke-linecap="round"/>' +
          '<path d="' + spiral(120, 120, hollowCore ? 42 : 12, 92, 1.25, 120, 26) + '" fill="none" stroke="url(#' + gid + 'b)" stroke-width="5.5" stroke-linecap="round"/>' +
          '<path d="' + spiral(120, 120, hollowCore ? 42 : 12, 92, 1.25, 240, 26) + '" fill="none" stroke="' + s + '" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="94" fill="none" stroke="' + p + '" stroke-width="1.6" stroke-dasharray="5 9 2 8"/>' +
          "</g>" +
          cf
        );
      case "shattered_prism_shards":
        return (
          '<polygon points="120,24 146,66 94,68" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2"/>' +
          '<polygon points="44,76 82,92 60,126" fill="url(#' + gid + 'f)" stroke="' + s + '" stroke-width="1.8" class="cxa-float"/>' +
          '<polygon points="184,66 206,108 166,118" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="1.8" class="cxa-float"/>' +
          '<polygon points="56,162 98,158 74,198" fill="url(#' + gid + 'f)" stroke="' + p + '" stroke-width="1.8"/>' +
          '<polygon points="156,154 196,168 168,200" fill="url(#' + gid + 'f)" stroke="' + s + '" stroke-width="1.8"/>' +
          '<circle cx="168" cy="44" r="9" fill="url(#' + gid + 'c)" stroke="' + c + '" stroke-width="1.4"/>' +
          '<circle cx="62" cy="48" r="6.5" fill="' + s + '" opacity=".85"/>' +
          cf
        );
      case "runic_ribbon_stream":
        return (
          '<path d="M40 198 C44 144, 194 142, 160 88 C134 52, 174 36, 202 30" fill="none" stroke="' + p + '" stroke-width="18" stroke-linecap="round" opacity=".28"/>' +
          '<path d="M40 198 C44 144, 194 142, 160 88 C134 52, 174 36, 202 30" fill="none" stroke="url(#' + gid + 'b)" stroke-width="6" stroke-linecap="round" class="cxa-dash"/>' +
          '<path d="M68 206 C66 154, 204 150, 172 96 C148 60, 184 44, 210 38" fill="none" stroke="' + c + '" stroke-width="2" stroke-dasharray="10 6 3 6" stroke-linecap="round"/>' +
          cf
        );
      case "square_starburst_seal":
        return (
          '<rect x="52" y="52" width="136" height="136" fill="none" stroke="' + c + '" stroke-width="2.2" opacity=".9" class="cxa-spin-slow"/>' +
          '<rect x="52" y="52" width="136" height="136" fill="none" stroke="' + s + '" stroke-width="2.2" transform="rotate(45 120 120)" opacity=".92"/>' +
          '<circle cx="120" cy="120" r="94" fill="none" stroke="' + p + '" stroke-width="1.6" stroke-dasharray="3 6"/>' +
          '<path d="' + flareStar(120, 120, 96, 36, 8) + '" fill="none" stroke="' + c + '" stroke-width="1.4" opacity=".68" class="cxa-pulse"/>' +
          cf
        );
      case "core_galaxy_spiral":
        return (
          '<g class="cxa-spin-slow">' +
          '<path d="' + spiral(120, 120, hollowCore ? 44 : 26, 94, 1.15, 0, 24) + '" fill="none" stroke="url(#' + gid + 'b)" stroke-width="5.2" stroke-linecap="round"/>' +
          '<path d="' + spiral(120, 120, hollowCore ? 44 : 26, 94, 1.15, 180, 24) + '" fill="none" stroke="url(#' + gid + 'b)" stroke-width="5.2" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="96" fill="none" stroke="' + p + '" stroke-width="1.4" stroke-dasharray="4 9"/>' +
          "</g>" +
          (hollowCore ? "" : '<circle cx="120" cy="120" r="26" fill="#05070d" stroke="' + c + '" stroke-width="2"/><ellipse cx="120" cy="120" rx="26" ry="11" fill="none" stroke="' + s + '" stroke-width="1.4"/><ellipse cx="120" cy="120" rx="11" ry="26" fill="none" stroke="' + s + '" stroke-width="1.4"/>') +
          cf
        );
      case "perspective_portal_vortex":
        return (
          '<g transform="rotate(-32 120 120)">' +
          '<ellipse cx="120" cy="120" rx="96" ry="58" fill="none" stroke="' + p + '" stroke-width="2.4" stroke-dasharray="8 6" class="cxa-dash"/>' +
          '<ellipse cx="120" cy="120" rx="78" ry="46" fill="none" stroke="' + s + '" stroke-width="2.4"/>' +
          '<ellipse cx="120" cy="120" rx="58" ry="34" fill="none" stroke="' + c + '" stroke-width="2.6" stroke-dasharray="14 6"/>' +
          "</g>" +
          cf
        );
      case "comet_meteor_orb":
        return (
          '<g transform="rotate(-24 120 120)">' +
          '<path d="M18 126 C62 94, 108 106, 166 112 C130 134, 82 146, 18 126Z" fill="url(#' + gid + 'b)" opacity=".65"/>' +
          '<path d="M32 132 C76 114, 118 116, 162 120" fill="none" stroke="' + c + '" stroke-width="2.8" stroke-linecap="round" class="cxa-dash" stroke-dasharray="16 8"/>' +
          '<circle cx="120" cy="120" r="68" fill="none" stroke="' + s + '" stroke-width="2.2" stroke-dasharray="10 6"/>' +
          "</g>" +
          cf
        );
      case "crescent_rune_arc":
        return (
          '<path d="M120 26 A94 94 0 1 0 206 160 A74 74 0 1 1 120 26Z" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2.4" class="cxa-float"/>' +
          '<path d="M114 20 A100 100 0 0 0 198 178" fill="none" stroke="' + p + '" stroke-width="1.6" stroke-dasharray="4 7" class="cxa-dash"/>' +
          '<circle cx="152" cy="64" r="3.5" fill="' + c + '"/>' +
          '<circle cx="172" cy="104" r="2.8" fill="' + s + '"/>' +
          cf
        );
      case "shockwave_ring_burst":
        return (
          '<circle cx="120" cy="120" r="84" fill="none" stroke="' + p + '" stroke-width="14" opacity=".28" class="cxa-pulse"/>' +
          '<circle cx="120" cy="120" r="84" fill="none" stroke="' + s + '" stroke-width="2.6" stroke-dasharray="22 8 6 8" class="cxa-spin-slow"/>' +
          '<circle cx="120" cy="120" r="62" fill="none" stroke="' + c + '" stroke-width="1.8" opacity=".82"/>' +
          '<polygon points="36,108 46,102 50,116" fill="' + s + '"/>' +
          '<polygon points="190,126 202,120 198,136" fill="' + c + '"/>' +
          cf
        );
      case "isometric_rune_cube":
        return (
          '<path d="' + poly(120, 120, 92, 6, 0) + '" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2.8"/>' +
          '<path d="M120 28 V68 M199 166 L164 146 M41 166 L76 146" fill="none" stroke="' + c + '" stroke-width="2.2"/>' +
          '<path d="M120 212 V172 M199 74 L164 94 M41 74 L76 94" fill="none" stroke="' + s + '" stroke-width="1.5" stroke-dasharray="4 5" opacity=".78"/>' +
          '<path d="' + poly(120, 120, 62, 6, 30) + '" fill="none" stroke="' + s + '" stroke-width="1.6"/>' +
          cf
        );
      case "twin_comet_spiral":
        return (
          '<g class="cxa-spin-med">' +
          '<path d="' + spiral(120, 120, hollowCore ? 48 : 18, 94, 0.9, -20, 22) + '" fill="none" stroke="url(#' + gid + 'b)" stroke-width="6" stroke-linecap="round"/>' +
          '<path d="' + spiral(120, 120, hollowCore ? 48 : 18, 94, 0.9, 160, 22) + '" fill="none" stroke="url(#' + gid + 'b)" stroke-width="6" stroke-linecap="round"/>' +
          '<circle cx="194" cy="66" r="9.5" fill="' + c + '"/>' +
          '<circle cx="46" cy="174" r="9.5" fill="' + c + '"/>' +
          "</g>" +
          cf
        );
      case "atomic_rune_rings":
        return (
          '<g class="cxa-spin-slow">' +
          '<ellipse cx="120" cy="120" rx="94" ry="38" fill="none" stroke="' + c + '" stroke-width="2.2" transform="rotate(0 120 120)"/>' +
          '<ellipse cx="120" cy="120" rx="94" ry="38" fill="none" stroke="' + s + '" stroke-width="2" stroke-dasharray="10 6" transform="rotate(60 120 120)"/>' +
          '<ellipse cx="120" cy="120" rx="94" ry="38" fill="none" stroke="' + p + '" stroke-width="2" transform="rotate(-60 120 120)"/>' +
          "</g>" +
          cf
        );
      case "elliptical_galaxy_ring":
        return (
          '<ellipse cx="120" cy="120" rx="98" ry="48" fill="none" stroke="' + p + '" stroke-width="3" opacity=".55"/>' +
          '<ellipse cx="120" cy="120" rx="84" ry="38" fill="none" stroke="' + s + '" stroke-width="2.6" stroke-dasharray="20 8 4 6" class="cxa-dash"/>' +
          '<ellipse cx="120" cy="120" rx="64" ry="28" fill="none" stroke="' + c + '" stroke-width="2.2"/>' +
          cf
        );
      case "jagged_impact_burst":
        return (
          '<ellipse cx="120" cy="120" rx="96" ry="34" fill="none" stroke="' + s + '" stroke-width="2" stroke-dasharray="12 6" transform="rotate(-14 120 120)"/>' +
          '<path d="' + flareStar(120, 120, 94, 42, 12) + '" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2" class="cxa-pulse"/>' +
          cf
        );
      case "deep_inward_vortex":
        return (
          '<g class="cxa-spin-med">' +
          '<path d="' + spiral(120, 120, hollowCore ? 44 : 6, 92, 1.6, 0, 30) + '" fill="none" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="' + spiral(120, 120, hollowCore ? 44 : 10, 90, 1.45, 180, 28) + '" fill="none" stroke="' + s + '" stroke-width="3.2" stroke-linecap="round" opacity=".86"/>' +
          '<circle cx="120" cy="120" r="94" fill="none" stroke="' + p + '" stroke-width="1.5" stroke-dasharray="3 8"/>' +
          "</g>" +
          cf
        );
      case "compass_starburst":
        return (
          '<circle cx="120" cy="120" r="82" fill="none" stroke="' + s + '" stroke-width="1.8" stroke-dasharray="4 6"/>' +
          '<circle cx="120" cy="120" r="64" fill="none" stroke="' + p + '" stroke-width="1.8"/>' +
          '<path d="' + flareStar(120, 120, 100, 42, 8) + '" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="1.8" class="cxa-pulse"/>' +
          cf
        );
      case "octagonal_rune_seal":
        return (
          '<path d="' + poly(120, 120, 94, 8, 22.5) + '" fill="none" stroke="' + c + '" stroke-width="3.4"/>' +
          '<path d="' + poly(120, 120, 82, 8, 22.5) + '" fill="none" stroke="' + p + '" stroke-width="2" stroke-dasharray="6 4"/>' +
          '<circle cx="120" cy="120" r="70" fill="none" stroke="' + s + '" stroke-width="2" class="cxa-spin-slow" stroke-dasharray="10 6 3 6"/>' +
          cf
        );
      case "constellation_network": {
        var nodes = [
          [40, 112],
          [74, 166],
          [86, 56],
          [158, 52],
          [198, 110],
          [168, 174],
          [120, 200],
        ];
        var edges = [
          [0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1],
        ];
        var svg = "";
        edges.forEach(function (e) {
          svg += '<line x1="' + nodes[e[0]][0] + '" y1="' + nodes[e[0]][1] + '" x2="' + nodes[e[1]][0] + '" y2="' + nodes[e[1]][1] + '" stroke="' + s + '" stroke-width="1.8" opacity=".82"/>';
        });
        nodes.forEach(function (nd) {
          svg += '<circle cx="' + nd[0] + '" cy="' + nd[1] + '" r="11" fill="url(#' + gid + 'c)"/><circle cx="' + nd[0] + '" cy="' + nd[1] + '" r="3.8" fill="' + c + '"/>';
        });
        return svg + cf;
      }
      case "tailed_sigil_circle":
        return (
          '<path d="M168 120 C192 92, 208 134, 226 106" fill="none" stroke="' + p + '" stroke-width="8" stroke-linecap="round" opacity=".32"/>' +
          '<path d="M168 120 C192 92, 208 134, 226 106" fill="none" stroke="url(#' + gid + 'b)" stroke-width="3" stroke-linecap="round" class="cxa-dash" stroke-dasharray="14 6"/>' +
          '<circle cx="120" cy="120" r="76" fill="none" stroke="' + c + '" stroke-width="2.4"/>' +
          '<path d="' + poly(120, 120, 64, 3, 0) + '" fill="none" stroke="' + s + '" stroke-width="1.6"/>' +
          '<path d="' + poly(120, 120, 64, 3, 180) + '" fill="none" stroke="' + s + '" stroke-width="1.6"/>' +
          cf
        );
      case "crystal_cluster_arc":
        return (
          '<ellipse cx="120" cy="126" rx="92" ry="40" fill="none" stroke="' + s + '" stroke-width="2.2" transform="rotate(-16 120 126)"/>' +
          '<ellipse cx="120" cy="126" rx="92" ry="40" fill="none" stroke="' + p + '" stroke-width="1.6" stroke-dasharray="8 6" transform="rotate(24 120 126)"/>' +
          (hollowCore
            ? '<polygon points="120,24 134,54 106,54" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2"/><polygon points="48,96 64,124 44,148" fill="url(#' + gid + 'f)" stroke="' + s + '" stroke-width="1.8"/><polygon points="192,92 176,122 196,146" fill="url(#' + gid + 'f)" stroke="' + s + '" stroke-width="1.8"/>'
            : '<polygon points="120,42 142,102 134,158 106,158 98,102" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2.4"/><polygon points="88,78 106,118 98,158 76,154 72,110" fill="url(#' + gid + 'f)" stroke="' + s + '" stroke-width="1.8"/><polygon points="152,74 168,112 162,154 140,158 134,116" fill="url(#' + gid + 'f)" stroke="' + s + '" stroke-width="1.8"/>') +
          cf
        );
      case "dark_core_singularity":
        return (
          '<g class="cxa-spin-med">' +
          '<path d="' + spiral(120, 120, hollowCore ? 48 : 36, 94, 1.25, 0, 26) + '" fill="none" stroke="url(#' + gid + 'b)" stroke-width="5.5" stroke-linecap="round"/>' +
          '<path d="' + spiral(120, 120, hollowCore ? 48 : 36, 94, 1.25, 180, 26) + '" fill="none" stroke="' + s + '" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="120" cy="120" r="94" fill="none" stroke="' + p + '" stroke-width="1.6" stroke-dasharray="4 8"/>' +
          "</g>" +
          '<circle cx="120" cy="120" r="' + (hollowCore ? 50 : 34) + '" fill="#03040a" stroke="' + c + '" stroke-width="2.6"/>' +
          (hollowCore ? "" : '<circle cx="120" cy="120" r="24" fill="#020308"/>')
        );
      case "floating_rune_shards": {
        var shards = [
          [42, 118, 12, 28],
          [78, 56, 13, 24],
          [162, 56, 13, 24],
          [198, 118, 12, 28],
          [120, 198, 14, 18],
        ];
        var out = "";
        shards.forEach(function (sh) {
          var cx = sh[0], cy = sh[1], w = sh[2], h = sh[3];
          out +=
            '<g class="cxa-float">' +
            '<polygon points="' + cx + "," + (cy - h) + " " + (cx + w) + "," + (cy - h * 0.3) + " " + (cx + w * 0.78) + "," + (cy + h * 0.55) + " " + cx + "," + (cy + h) + " " + (cx - w * 0.78) + "," + (cy + h * 0.55) + " " + (cx - w) + "," + (cy - h * 0.3) + '" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="1.8"/>' +
            "</g>";
        });
        return out + cf;
      }
      case "helix_tornado_vortex":
        return (
          '<ellipse cx="120" cy="52" rx="72" ry="20" fill="none" stroke="' + c + '" stroke-width="2.4"/>' +
          '<ellipse cx="120" cy="86" rx="64" ry="18" fill="none" stroke="' + s + '" stroke-width="2" stroke-dasharray="6 6" class="cxa-dash"/>' +
          '<ellipse cx="120" cy="154" rx="52" ry="16" fill="none" stroke="' + s + '" stroke-width="2" stroke-dasharray="4 5" class="cxa-dash"/>' +
          '<ellipse cx="120" cy="190" rx="28" ry="10" fill="none" stroke="' + c + '" stroke-width="1.8"/>' +
          '<path d="M48 52 C88 106, 152 134, 120 202 C88 134, 152 106, 192 52" fill="none" stroke="' + p + '" stroke-width="1.6" opacity=".78"/>' +
          cf
        );
      case "star_atom_lattice":
        return (
          '<ellipse cx="120" cy="120" rx="96" ry="36" fill="none" stroke="' + s + '" stroke-width="2" transform="rotate(-28 120 120)"/>' +
          '<ellipse cx="120" cy="120" rx="96" ry="36" fill="none" stroke="' + s + '" stroke-width="2" transform="rotate(28 120 120)"/>' +
          '<path d="' + flareStar(120, 120, 82, 42, 8) + '" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2" class="cxa-pulse"/>' +
          cf
        );
      case "geometric_tesseract_cube":
      default:
        return (
          '<circle cx="120" cy="120" r="88" fill="url(#' + gid + 'c)" opacity=".45"/>' +
          '<path d="' + poly(120, 120, 94, 6, 0) + '" fill="url(#' + gid + 'f)" stroke="' + c + '" stroke-width="2.8"/>' +
          '<path d="' + poly(120, 120, 68, 6, 30) + '" fill="none" stroke="' + s + '" stroke-width="1.8"/>' +
          '<path d="' + poly(120, 120, 94, 3, 0) + '" fill="none" stroke="' + c + '" stroke-width="1.5"/>' +
          '<path d="' + poly(120, 120, 94, 3, 180) + '" fill="none" stroke="' + c + '" stroke-width="1.5"/>' +
          '<path d="M120 26 V214 M38 73 L202 167 M202 73 L38 167" stroke="' + s + '" stroke-width="1.2" opacity=".68"/>' +
          cf
        );
    }
  }

  /* Word-boundary shape matcher mapping EVERY SCU ability to the best of the 27 Astral frames */
  function pickShape(name, desc, brId) {
    var primary = ((name || "") + " " + (brId || "")).toLowerCase();
    var full = (primary + " " + (desc || "")).toLowerCase();
    if (/\bsky\s+guardian\b/.test(primary)) return "star_atom_lattice";
    if (/\bwind\s+guardian\b|\bgale\s+warden\b/.test(primary)) return "runic_ribbon_stream";
    if (/\b(judicium|judgement|judgment|verdict|aureum|court|truth)\b/.test(primary)) return "square_starburst_seal";
    if (/\b(tesseract|metatron|hypercube)\b/.test(full)) return "geometric_tesseract_cube";
    if (/\b(cube|architect|box)\b/.test(primary)) return "isometric_rune_cube";
    if (/\b(black hole|singularity|event horizon|shadow step|void core)\b/.test(primary)) return "dark_core_singularity";
    if (/\b(portal|gate|dimension|rift|warp|teleport)\b/.test(primary)) return "perspective_portal_vortex";
    if (/\b(tornado|cyclone|whirlwind|helix|tempest|funnel)\b/.test(primary)) return "helix_tornado_vortex";
    if (/\b(twin|dual|binary|mirror)\b/.test(primary)) return "twin_comet_spiral";
    if (/\b(galaxy|cosmos|cosmic|nebula|universe)\b/.test(primary)) return "core_galaxy_spiral";
    if (/\b(elliptic\w*|disk|accretion|orbit\w*)\b/.test(primary)) return "elliptical_galaxy_ring";
    if (/\b(spiral|vortex|swirl|maelstrom|drain|siphon)\b/.test(primary)) return "swirling_vortex";
    if (/\b(comet|meteor|fireball|redflare)\b/.test(primary)) return "comet_meteor_orb";
    if (/\b(bloodmoon|crescent|moon|lunar|scythe|eclipse)\b/.test(primary)) return "crescent_rune_arc";
    if (/\b(shatter|prism|glass|fracture|sever)\b/.test(primary)) return "shattered_prism_shards";
    if (/\b(crystal|ice|frost|cryo\w*|diamond|glacier|gem)\b/.test(primary)) return "crystal_cluster_arc";
    if (/\b(shard|tablet|stone|monolith|blade|sword|dagger)\b/.test(primary)) return "floating_rune_shards";
    if (/\b(ribbon|stream|path|river|flow|wind|gale|breeze|zephyr)\b/.test(primary)) return "runic_ribbon_stream";
    if (/\b(tail|trail|whip|lash|chain)\b/.test(primary)) return "tailed_sigil_circle";
    if (/\b(constellation|mind|psychic|telepath\w*|dream|web|network)\b/.test(primary)) return "constellation_network";
    if (/\b(shockwave|boom|blast|burst|pulse|wave|quake|thunder)\b/.test(primary)) return "shockwave_ring_burst";
    if (/\b(impact|crash|slash|jagged|lightning|bolt|spark)\b/.test(primary)) return "jagged_impact_burst";
    if (/\b(aether|atom|quantum|particle|energy|nuclear|matrix)\b/.test(primary)) return "atomic_rune_rings";
    if (/\b(lattice|celestial)\b/.test(primary)) return "star_atom_lattice";
    if (/\b(octagon|shield|barrier|aegis|ward|seal|law|domain)\b/.test(primary)) return "octagonal_rune_seal";
    if (/\b(compass|north|guide|starburst)\b/.test(primary)) return "compass_starburst";
    if (/\b(star|light|holy|radiant|ray|nova|sun|solar)\b/.test(primary)) return "six_point_radiance_star";
    if (/\b(shadow|dark|void|pull|gravity)\b/.test(primary)) return "deep_inward_vortex";
    if (/\b(ring|chrono|time|clock|halo|aura)\b/.test(primary)) return "orbital_rune_rings";
    return SHAPES[hashStr(name + "|" + (brId || "")) % SHAPES.length];
  }

  /* Overlay ANY Codex ability motif (MOT[m] or GLY[id]) right inside the luminous white-hot Astral core */
  function wrapCoreMotif(motifSvg, col) {
    if (!motifSvg) return "";
    /* Translate a 100x100 Codex glyph cleanly into center (120, 120) scaled to 96px */
    return (
      '<g class="cxa-core-motif" transform="translate(72 72) scale(0.96)" style="--c1:' + col.c + ";--c2:" + col.s + '">' +
      motifSvg +
      "</g>"
    );
  }

  function renderHtml(shape, col, sz, lvl, keyStr, motifSvg) {
    var size = sz || 42;
    var gid = "cxa" + (hashStr(shape + "|" + col.p + "|" + (keyStr || "")) % 999999).toString(36);
    var pw = lvl >= 4 ? " pw" + lvl : lvl === 1 ? " pw1" : "";
    var hasMotif = Boolean(motifSvg);
    return (
      '<span class="cx-astral' + pw + '" style="width:' + size + "px;height:" + size + "px;--ca-p:" + col.p + ";--ca-s:" + col.s + ";--ca-c:" + col.c + ";--ca-g:" + col.glow + '" data-ca-shape="' + shape + '">' +
      '<span class="cx-astral-halo" aria-hidden="true"></span>' +
      '<svg class="cx-astral-svg" viewBox="0 0 240 240" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      "<defs>" +
      '<radialGradient id="' + gid + 'c" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="' + col.c + '" stop-opacity="1"/>' +
      '<stop offset="28%" stop-color="' + col.s + '" stop-opacity=".86"/>' +
      '<stop offset="60%" stop-color="' + col.p + '" stop-opacity=".34"/>' +
      '<stop offset="100%" stop-color="' + col.p + '" stop-opacity="0"/>' +
      "</radialGradient>" +
      '<linearGradient id="' + gid + 'b" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="' + col.c + '"/>' +
      '<stop offset="42%" stop-color="' + col.s + '"/>' +
      '<stop offset="82%" stop-color="' + col.p + '"/>' +
      '<stop offset="100%" stop-color="' + col.p + '" stop-opacity=".25"/>' +
      "</linearGradient>" +
      '<linearGradient id="' + gid + 'f" x1="20%" y1="0%" x2="80%" y2="100%">' +
      '<stop offset="0%" stop-color="' + col.c + '" stop-opacity=".68"/>' +
      '<stop offset="52%" stop-color="' + col.s + '" stop-opacity=".34"/>' +
      '<stop offset="100%" stop-color="' + col.p + '" stop-opacity=".14"/>' +
      "</linearGradient>" +
      "</defs>" +
      drawShape(shape, col, gid, hasMotif) +
      (hasMotif ? '<circle cx="120" cy="120" r="50" fill="#05070d" fill-opacity=".44"/>' + wrapCoreMotif(motifSvg, col) : "") +
      "</svg></span>"
    );
  }

  function renderSvg(shape, col, sz, keyStr, motifSvg) {
    var size = sz || 42;
    var gid = "cxas" + (hashStr(shape + "|" + col.p + "|" + (keyStr || "")) % 999999).toString(36);
    var hasMotif = Boolean(motifSvg);
    return (
      '<svg class="cx-astral-svg" viewBox="0 0 240 240" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      "<defs>" +
      '<radialGradient id="' + gid + 'c" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="' + col.c + '" stop-opacity="1"/>' +
      '<stop offset="30%" stop-color="' + col.s + '" stop-opacity=".85"/>' +
      '<stop offset="65%" stop-color="' + col.p + '" stop-opacity=".3"/>' +
      '<stop offset="100%" stop-color="' + col.p + '" stop-opacity="0"/>' +
      "</radialGradient>" +
      '<linearGradient id="' + gid + 'b" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '<stop offset="0%" stop-color="' + col.c + '"/>' +
      '<stop offset="45%" stop-color="' + col.s + '"/>' +
      '<stop offset="100%" stop-color="' + col.p + '"/>' +
      "</linearGradient>" +
      '<linearGradient id="' + gid + 'f" x1="20%" y1="0%" x2="80%" y2="100%">' +
      '<stop offset="0%" stop-color="' + col.c + '" stop-opacity=".65"/>' +
      '<stop offset="100%" stop-color="' + col.p + '" stop-opacity=".18"/>' +
      "</linearGradient>" +
      "</defs>" +
      drawShape(shape, col, gid, hasMotif) +
      (hasMotif ? '<circle cx="120" cy="120" r="50" fill="#05070d" fill-opacity=".44"/>' + wrapCoreMotif(motifSvg, col) : "") +
      "</svg>"
    );
  }

  function refreshAll() {
    try {
      if (typeof window.__codexClearEmblemCache === "function") window.__codexClearEmblemCache();
    } catch (e) {}
    try {
      if (window.__codexApi && typeof window.__codexApi.render === "function") {
        window.__codexApi.render();
      }
    } catch (e) {}
    try {
      injectPaletteBars();
    } catch (e) {}
  }

  /* Inject compact Element/Ability Palette bar right under the Astral & VFX card in Look and feel */
  function injectPaletteBars() {
    var grids = document.querySelectorAll(".sty-grid");
    var activeStyle = window.__codexApi && typeof window.__codexApi.getStyle === "function" ? window.__codexApi.getStyle() : "";
    for (var i = 0; i < grids.length; i++) {
      var grid = grids[i];
      var existing = grid.querySelector("[data-astral-palbar]");
      if (activeStyle !== "astral") {
        if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
        continue;
      }
      var curPal = loadPal();
      var cu = loadCustom();
      var bar = existing || document.createElement("div");
      bar.setAttribute("data-astral-palbar", "1");
      bar.className = "cx-astral-palbar";
      if (!existing) {
        var chips = PALETTES.map(function (pl) {
          var on = curPal === pl.id;
          return (
            '<button type="button" class="cx-apal-btn' + (on ? " on" : "") + '" data-apal="' + pl.id + '" aria-pressed="' + (on ? "true" : "false") + '">' +
            '<span class="cx-apal-dot" style="background:linear-gradient(135deg,' + pl.c + " 0%," + pl.p + " 55%," + pl.s + ' 100%)"></span>' +
            pl.label +
            "</button>"
          );
        }).join("");
        bar.innerHTML =
          '<div class="cx-apal-head"><b>Astral Color Palette</b><span>Recolors every Codex ability emblem in Astral &amp; VFX style</span></div>' +
          '<div class="cx-apal-list">' + chips +
          '<label class="cx-apal-pick"><span>Custom</span>' +
          '<input type="color" data-apal-c="p" value="' + cu.p + '" aria-label="Primary custom color">' +
          '<input type="color" data-apal-c="s" value="' + cu.s + '" aria-label="Secondary custom color">' +
          "</label></div>";
        var astralCard = grid.querySelector(".stycard.on");
        if (astralCard && astralCard.nextSibling) {
          grid.insertBefore(bar, astralCard.nextSibling);
        } else {
          grid.appendChild(bar);
        }
      } else {
        var btns = bar.querySelectorAll("[data-apal]");
        for (var j = 0; j < btns.length; j++) {
          var onBtn = btns[j].getAttribute("data-apal") === curPal;
          btns[j].classList.toggle("on", onBtn);
          btns[j].setAttribute("aria-pressed", onBtn ? "true" : "false");
        }
        var cp = bar.querySelector('[data-apal-c="p"]');
        var cs = bar.querySelector('[data-apal-c="s"]');
        if (cp && document.activeElement !== cp) cp.value = cu.p;
        if (cs && document.activeElement !== cs) cs.value = cu.s;
      }
    }
  }

  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-apal]") : null;
    if (!btn) return;
    e.stopPropagation();
    savePal(btn.getAttribute("data-apal"));
    refreshAll();
  });

  document.addEventListener("input", function (e) {
    var inp = e.target;
    if (!inp || !inp.getAttribute) return;
    var kind = inp.getAttribute("data-apal-c");
    if (!kind) return;
    var cu = loadCustom();
    cu[kind] = inp.value;
    saveCustom(cu.p, cu.s);
    savePal("custom");
    refreshAll();
  });

  /* Immediately update the IN USE badge and active ring inside Look and feel (#slide) */
  document.addEventListener("click", function (e) {
    var card = e.target && e.target.closest ? e.target.closest(".stycard") : null;
    if (!card) return;
    var grid = card.closest ? card.closest(".sty-grid") : null;
    if (!grid) return;
    grid.querySelectorAll(".stycard").forEach(function (c) {
      var isSelf = c === card;
      c.classList.toggle("on", isSelf);
      var tick = c.querySelector(".tick");
      if (isSelf && !tick) {
        var b = c.querySelector("b");
        if (b) b.insertAdjacentHTML("beforeend", '<span class="tick">IN USE</span>');
      } else if (!isSelf && tick && tick.parentNode) {
        tick.parentNode.removeChild(tick);
      }
    });
    setTimeout(injectPaletteBars, 20);
  });

  /* Watch Look and feel drawer & main view so palette bar stays in sync immediately */
  if (typeof MutationObserver !== "undefined") {
    var moTimer = null;
    var mo = new MutationObserver(function () {
      if (moTimer) return;
      moTimer = setTimeout(function () {
        moTimer = null;
        try {
          injectPaletteBars();
        } catch (e) {}
      }, 50);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  window.__codexAstral = {
    SHAPES: SHAPES,
    PALETTES: PALETTES,
    pickShape: pickShape,
    resolveColors: resolveColors,
    getCharAbilityColor: getCharAbilityColor,
    renderHtml: renderHtml,
    renderSvg: renderSvg,
    getPalette: loadPal,
    setPalette: function (id) {
      savePal(id);
      refreshAll();
    },
    em: function (id, sz, c1, c2, glyphSvg) {
      var shape = pickShape(id, "", id);
      var col = resolveColors(id, "", id, c1, c2);
      var g = glyphSvg || (window.__codexGLY && window.__codexGLY[id]) || "";
      return renderHtml(shape, col, sz, 0, "b:" + id, g);
    },
    emA: function (name, desc, brId, sz, lvl, c1, c2, motifSvg, charName) {
      var shape = pickShape(name, desc, brId);
      var col = resolveColors(name, desc, brId, c1, c2, charName);
      var key = (charName ? charName + "|" : "") + brId + "|" + name;
      return renderHtml(shape, col, sz, lvl, key, motifSvg || "");
    },
    emP: function (motif, lvl, sz, c1, c2, motifSvg) {
      var shape = pickShape(motif, "", motif);
      var col = resolveColors(motif, "", motif, c1, c2);
      var g = motifSvg || (window.__codexMOT && window.__codexMOT[motif]) || "";
      return renderHtml(shape, col, sz, lvl, "p:" + motif + lvl, g);
    },
  };

  /* Refresh once on boot if Astral & VFX is already the selected style */
  try {
    if (window.__codexClearEmblemCache) window.__codexClearEmblemCache();
    setTimeout(function () {
      if (window.__codexApi && typeof window.__codexApi.getStyle === "function" && window.__codexApi.getStyle() === "astral") {
        window.__codexApi.render();
      }
      injectPaletteBars();
    }, 0);
  } catch (e) {}
})();
