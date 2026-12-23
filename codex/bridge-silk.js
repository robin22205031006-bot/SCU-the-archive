/* SCU Codex: opt-in per-character Living Ability Silk Theme.
 * When toggled ON ("scu-codex-silk-theme"), transforms the entire character folio into an
 * eye-soothing living world matching that character's real symbolic ability:
 *   - nature (Nytheris, Aariz, Saya, Rowan): swaying leaves, blooming flowers, botanical box vines
 *   - lightning (Zayn, Arashi): calm branching storm arcs, charged sparks, glowing corner forks
 *   - wind (Ethan Thorne, Freya, Grace): flowing wind streams, drifting feathers, breeze ribbons
 *   - flame (Silas, Niharo, Aeric, Nur): curling embers, warm glow wisps
 *   - shadow (Khalid, Corvani, Mephisto): ink-smoke ribbons, dark glowing cinders
 *   - blood (Issabela, Dorian): tumbling velvet petals, crimson dew motes
 *   - astral (Xinea, Eldrich, Isaac, Asetra, Damian): mini constellations, starlight sparks
 *   - water, ice, steel: tide ripples, frost crystals, faceted shards
 * Respects prefers-reduced-motion and data-motion="off". Never uses data-sty or loseContext(). */
(function () {
  "use strict";

  var SILK_KEY = "scu-codex-silk-theme";
  var HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

  function isOn() {
    try {
      return window.localStorage && window.localStorage.getItem(SILK_KEY) === "1";
    } catch (e) {
      return false;
    }
  }
  function setOn(on) {
    try {
      if (window.localStorage) window.localStorage.setItem(SILK_KEY, on ? "1" : "0");
    } catch (e) {}
  }
  function motionOff() {
    try {
      if (document.documentElement.getAttribute("data-motion") === "off") return true;
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        return true;
    } catch (e) {}
    return false;
  }
  function normHex(v, fb) {
    if (!v) return fb;
    var s = String(v).trim();
    if (!HEX_RE.test(s)) return fb;
    if (s.length === 4) return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    return s.toLowerCase();
  }
  function hexRgb(hex) {
    var s = normHex(hex, "#d8b56c").slice(1);
    return [
      parseInt(s.slice(0, 2), 16) / 255,
      parseInt(s.slice(2, 4), 16) / 255,
      parseInt(s.slice(4, 6), 16) / 255,
    ];
  }
  function hashHue(name) {
    var h = 2166136261;
    for (var i = 0; i < name.length; i++) {
      h ^= name.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h) % 360;
  }
  function hslHex(h, s, l) {
    var s1 = s / 100;
    var l1 = l / 100;
    var f = function (n) {
      var k = (n + h / 30) % 12;
      var a = s1 * Math.min(l1, 1 - l1);
      var c = l1 - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
      return Math.round(255 * c)
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + f(0) + f(8) + f(4);
  }
  function darkInk(hex) {
    var rgb = hexRgb(hex);
    var b = function (v) {
      return Math.max(4, Math.min(26, Math.round(v * 24)))
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + b(rgb[0]) + b(rgb[1]) + b(rgb[2]);
  }

  /* Signature bespoke living worlds for flagship SCU characters */
  var SIG = {
    nytheris: {
      p: "#2d9658",
      s: "#f6d7df",
      g: "#93e8a4",
      i: "#07140c",
      sp: 0.56,
      am: 0.84,
      w: "nature",
      al: "hero",
    },
    zayn: {
      p: "#2a78e8",
      s: "#d8f2ff",
      g: "#6bc3ff",
      i: "#050d1c",
      sp: 0.8,
      am: 0.9,
      w: "lightning",
      al: "hero",
    },
    "ethan thorne": {
      p: "#2f9e73",
      s: "#b7fae1",
      g: "#63e8b5",
      i: "#071310",
      sp: 0.72,
      am: 0.86,
      w: "wind",
      al: "hero",
    },
    saya: {
      p: "#369967",
      s: "#e0f7d5",
      g: "#7de0a2",
      i: "#07130d",
      sp: 0.68,
      am: 0.82,
      w: "nature",
      al: "hero",
    },
    aariz: {
      p: "#2e8250",
      s: "#e3efc0",
      g: "#66c785",
      i: "#07120a",
      sp: 0.6,
      am: 0.78,
      w: "nature",
      al: "hero",
    },
    rowan: {
      p: "#6e8244",
      s: "#e8d79b",
      g: "#a9bd6c",
      i: "#0d1007",
      sp: 0.54,
      am: 0.7,
      w: "nature",
      al: "hero",
    },
    khalid: {
      p: "#b01f2e",
      s: "#ff7a7a",
      g: "#e63946",
      i: "#120608",
      sp: 0.74,
      am: 0.92,
      w: "shadow",
      al: "villain",
    },
    mephisto: {
      p: "#8f1f2c",
      s: "#e099a6",
      g: "#d63b4b",
      i: "#120508",
      sp: 0.64,
      am: 0.86,
      w: "shadow",
      al: "villain",
    },
    silas: {
      p: "#2672d4",
      s: "#a3dbff",
      g: "#57b0ff",
      i: "#060e1a",
      sp: 0.76,
      am: 0.86,
      w: "flame",
      al: "hero",
    },
    niharo: {
      p: "#cc4e2b",
      s: "#ffbc7a",
      g: "#ff7747",
      i: "#160905",
      sp: 0.8,
      am: 0.88,
      w: "flame",
      al: "hero",
    },
    aeric: {
      p: "#d96c2c",
      s: "#ffd699",
      g: "#ff964d",
      i: "#140a05",
      sp: 0.74,
      am: 0.84,
      w: "flame",
      al: "hero",
    },
    nur: {
      p: "#b88c3b",
      s: "#f7e6b2",
      g: "#e6b85c",
      i: "#120d06",
      sp: 0.58,
      am: 0.72,
      w: "flame",
      al: "hero",
    },
    issabela: {
      p: "#a8244f",
      s: "#fac0d4",
      g: "#e65582",
      i: "#14070e",
      sp: 0.6,
      am: 0.78,
      w: "blood",
      al: "villain",
    },
    dorian: {
      p: "#c23b4b",
      s: "#ff9b8f",
      g: "#ef5b6c",
      i: "#15070a",
      sp: 0.74,
      am: 0.86,
      w: "lightning",
      al: "hero",
    },
    alistair: {
      p: "#7b4397",
      s: "#e6c782",
      g: "#b480d6",
      i: "#0e0814",
      sp: 0.56,
      am: 0.72,
      w: "blood",
      al: "hero",
    },
    agnus: {
      p: "#1e7a6d",
      s: "#94ebd4",
      g: "#3ac2ab",
      i: "#061110",
      sp: 0.68,
      am: 0.82,
      w: "shadow",
      al: "villain",
    },
    eldrich: {
      p: "#6f4ca8",
      s: "#decaff",
      g: "#a37de6",
      i: "#0d0818",
      sp: 0.54,
      am: 0.74,
      w: "astral",
      al: "hero",
    },
    xinea: {
      p: "#6e56cf",
      s: "#e8e3ff",
      g: "#ad99ff",
      i: "#0c0818",
      sp: 0.56,
      am: 0.78,
      w: "astral",
      al: "hero",
    },
    isaac: {
      p: "#238a91",
      s: "#b3f5f4",
      g: "#4dd1d9",
      i: "#061214",
      sp: 0.6,
      am: 0.72,
      w: "astral",
      al: "hero",
    },
    asetra: {
      p: "#b89b4f",
      s: "#e6eef8",
      g: "#ebd082",
      i: "#0c0d14",
      sp: 0.52,
      am: 0.68,
      w: "astral",
      al: "hero",
    },
    damian: {
      p: "#3a7ca5",
      s: "#cde9f7",
      g: "#70bce6",
      i: "#071018",
      sp: 0.64,
      am: 0.76,
      w: "astral",
      al: "hero",
    },
    tedmond: {
      p: "#9c6b3b",
      s: "#f0d29c",
      g: "#cc9658",
      i: "#120c06",
      sp: 0.5,
      am: 0.66,
      w: "steel",
      al: "hero",
    },
    valeria: {
      p: "#5b7c99",
      s: "#dbe8f5",
      g: "#92b8db",
      i: "#070e16",
      sp: 0.62,
      am: 0.74,
      w: "steel",
      al: "hero",
    },
    takamori: {
      p: "#a63d2d",
      s: "#ffd07f",
      g: "#e66a42",
      i: "#140805",
      sp: 0.72,
      am: 0.86,
      w: "steel",
      al: "villain",
    },
    freya: {
      p: "#2d7f63",
      s: "#f5d480",
      g: "#72dba9",
      i: "#07120e",
      sp: 0.66,
      am: 0.78,
      w: "wind",
      al: "hero",
    },
    grace: {
      p: "#8a78c2",
      s: "#f2e6ff",
      g: "#bdaaf5",
      i: "#0c0a16",
      sp: 0.58,
      am: 0.74,
      w: "wind",
      al: "hero",
    },
    arashi: {
      p: "#3f74b5",
      s: "#dceeff",
      g: "#75b3f7",
      i: "#070e18",
      sp: 0.84,
      am: 0.9,
      w: "lightning",
      al: "hero",
    },
    zaan: {
      p: "#25578f",
      s: "#e8c474",
      g: "#5691d4",
      i: "#070f1a",
      sp: 0.62,
      am: 0.76,
      w: "water",
      al: "hero",
    },
    corvani: {
      p: "#5e3d78",
      s: "#ceb8eb",
      g: "#8f65b3",
      i: "#0c0712",
      sp: 0.62,
      am: 0.76,
      w: "shadow",
      al: "villain",
    },
  };

  var WORLD_DEFAULTS = {
    nature: {
      p: "#2d9658",
      s: "#f5d9df",
      g: "#8ce89f",
      i: "#07140c",
      sp: 0.56,
      am: 0.82,
      lbl: "Living Nature",
    },
    lightning: {
      p: "#2a78e8",
      s: "#d8f2ff",
      g: "#6bc3ff",
      i: "#050d1c",
      sp: 0.8,
      am: 0.9,
      lbl: "Storm Lightning",
    },
    wind: {
      p: "#2e9c91",
      s: "#cbfff7",
      g: "#68e6d9",
      i: "#061312",
      sp: 0.72,
      am: 0.84,
      lbl: "Flowing Gale",
    },
    flame: {
      p: "#cc4e2b",
      s: "#ffc685",
      g: "#ff7e4d",
      i: "#160905",
      sp: 0.76,
      am: 0.86,
      lbl: "Spirit Flame",
    },
    water: {
      p: "#226fb5",
      s: "#a8e6ff",
      g: "#54b4ff",
      i: "#060f1a",
      sp: 0.58,
      am: 0.74,
      lbl: "Calm Tide",
    },
    ice: {
      p: "#4788c7",
      s: "#e8f7ff",
      g: "#8fd4ff",
      i: "#07101c",
      sp: 0.52,
      am: 0.72,
      lbl: "Glacial Frost",
    },
    shadow: {
      p: "#7a2c4a",
      s: "#d9a6ff",
      g: "#b55278",
      i: "#0f060c",
      sp: 0.64,
      am: 0.84,
      lbl: "Ink Shadow",
    },
    astral: {
      p: "#6a4cb8",
      s: "#e3d4ff",
      g: "#a68aff",
      i: "#0b0817",
      sp: 0.54,
      am: 0.74,
      lbl: "Astral Veil",
    },
    blood: {
      p: "#a8244f",
      s: "#f7c2d3",
      g: "#e65c87",
      i: "#14070e",
      sp: 0.58,
      am: 0.78,
      lbl: "Velvet Petal",
    },
    steel: {
      p: "#5c708a",
      s: "#dce6f2",
      g: "#90abd0",
      i: "#090d12",
      sp: 0.56,
      am: 0.7,
      lbl: "Forged Edge",
    },
  };

  function worldFromText(txt, sty) {
    var s = String(txt || "").toLowerCase();
    if (
      /nature|flora|plant|leaf|leaves|vine|flower|bloom|forest|healing|verdant|earth|wood|poison|venom/.test(
        s,
      )
    )
      return "nature";
    if (/lightn|thunder|volt|storm|spark|shock|electr/.test(s)) return "lightning";
    if (/fire|flame|ember|inferno|pyro|magma|sun|burn|blaze|forge/.test(s)) return "flame";
    if (/water|tide|ocean|wave|aqua|rain|sea|hydro/.test(s)) return "water";
    if (/ice|frost|snow|glac|cryo|winter|freeze/.test(s)) return "ice";
    if (/wind|gale|air|breeze|zephyr|sky|wing|feather|avian/.test(s)) return "wind";
    if (/blood|rose|crimson|vampir|charm|petal|sakura|blossom|illusion/.test(s)) return "blood";
    if (/shadow|dark|abyss|demon|curse|void|umbr|nightmare|soul/.test(s)) return "shadow";
    if (
      /astral|star|aether|time|space|cosmos|celest|judg|rune|seal|order|light|oracle|arcane/.test(s)
    )
      return "astral";
    if (/blade|sword|steel|metal|iron|weapon|armor|tech|cyber|gravity/.test(s)) return "steel";
    if (sty === "verdant") return "nature";
    if (sty === "storm") return "lightning";
    if (sty === "gale" || sty === "fae") return "wind";
    if (sty === "ember") return "flame";
    if (sty === "tide") return "water";
    if (sty === "bloom") return "blood";
    if (sty === "umbra") return "shadow";
    if (sty === "astral" || sty === "regal") return "astral";
    if (sty === "steel" || sty === "prism") return "steel";
    return "astral";
  }

  function resolveTheme(name) {
    var clean = String(name || "").trim();
    var k = clean.toLowerCase();
    var base = k.replace(/\s*\(.*?\)\s*/g, "").trim();
    var first = base.split(/\s+/)[0] || "";
    var look = null;
    try {
      if (window.__codexCards && typeof window.__codexCards.lookOfChar === "function") {
        look = window.__codexCards.lookOfChar(clean);
      }
    } catch (e) {}

    var sig = SIG[k] || SIG[base] || (first.length > 3 ? SIG[first] : null);
    if (sig) {
      return {
        primary: sig.p,
        secondary: sig.s,
        glow: sig.g,
        ink: sig.i,
        waveSpeed: sig.sp,
        waveAmp: sig.am,
        world: sig.w,
        label: WORLD_DEFAULTS[sig.w].lbl,
        alignment: sig.al,
      };
    }

    // Collect real held ability names so every character gets their actual symbolic world
    var abText = "";
    try {
      var api = window.__codexApi || {};
      var held = typeof api.getHold === "function" ? api.getHold(clean) : [];
      if (held && held.length) {
        abText = held
          .slice(0, 6)
          .map(function (h) {
            return h.k || "";
          })
          .join(" ");
      }
    } catch (e) {}
    var sty = look && look.style ? String(look.style).toLowerCase() : "";
    var el = look && look.element ? String(look.element).toLowerCase() : "";
    var main = look && look.mainAbility ? String(look.mainAbility).toLowerCase() : "";
    var world = worldFromText(main + " " + el + " " + abText + " " + k, sty);
    var wd = WORLD_DEFAULTS[world] || WORLD_DEFAULTS.astral;
    var c1 = look && look.c1 ? normHex(look.c1, "") : "";
    var c2 = look && look.c2 ? normHex(look.c2, "") : "";
    var hue = hashHue(base || clean);
    var villain = /\b(demon|abyss|syndicate|villain|reaper|cult|maverick|corrupt|assassin)\b/.test(
      k + " " + el,
    );
    return {
      primary: c1 || wd.p || hslHex(hue, villain ? 56 : 52, 46),
      secondary: c2 || wd.s || hslHex((hue + 26) % 360, 65, 82),
      glow: c2 || wd.g,
      ink: wd.i || darkInk(c1 || wd.p),
      waveSpeed: wd.sp,
      waveAmp: wd.am,
      world: world,
      label: wd.lbl,
      alignment: villain ? "villain" : "hero",
    };
  }

  /* Organic box corner ornaments placed directly on dossier frontispiece & chapter panels */
  function cornerSVG(world, p, s, g) {
    if (world === "nature") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-vine" d="M2 102 C 18 76, 30 48, 56 28 C 72 16, 88 10, 106 6" stroke="' +
        g +
        '" stroke-width="1.6" stroke-opacity="0.72" stroke-linecap="round"/>' +
        '<path class="cxsk-leaf" d="M22 76 C 6 62, 6 44, 20 34 C 30 48, 30 62, 22 76 Z" fill="' +
        p +
        '" fill-opacity="0.74"/>' +
        '<path class="cxsk-leaf b" d="M46 46 C 40 26, 52 12, 68 12 C 68 28, 58 40, 46 46 Z" fill="' +
        g +
        '" fill-opacity="0.62"/>' +
        '<path class="cxsk-leaf c" d="M72 24 C 84 30, 96 24, 102 12 C 90 10, 78 14, 72 24 Z" fill="' +
        p +
        '" fill-opacity="0.68"/>' +
        '<g class="cxsk-bloom" transform="translate(36 32)">' +
        '<circle cx="0" cy="-7" r="4.5" fill="' +
        s +
        '" fill-opacity="0.82"/>' +
        '<circle cx="6.5" cy="-2" r="4.5" fill="' +
        s +
        '" fill-opacity="0.78"/>' +
        '<circle cx="4" cy="5.5" r="4.5" fill="' +
        s +
        '" fill-opacity="0.78"/>' +
        '<circle cx="-4" cy="5.5" r="4.5" fill="' +
        s +
        '" fill-opacity="0.78"/>' +
        '<circle cx="-6.5" cy="-2" r="4.5" fill="' +
        s +
        '" fill-opacity="0.82"/>' +
        '<circle cx="0" cy="0" r="2.8" fill="#ffe694"/>' +
        "</g></svg>"
      );
    }
    if (world === "lightning") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-arc" d="M4 90 L24 58 L18 48 L48 22 L42 14 L88 4" stroke="' +
        s +
        '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="cxsk-arc b" d="M24 58 L46 52 L60 36" stroke="' +
        g +
        '" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.75"/>' +
        '<circle class="cxsk-bloom" cx="48" cy="22" r="3" fill="' +
        s +
        '" fill-opacity="0.85"/>' +
        "</svg>"
      );
    }
    if (world === "blood") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-leaf" d="M16 62 C 20 34, 46 26, 62 40 C 48 62, 28 70, 16 62 Z" fill="' +
        s +
        '" fill-opacity="0.58"/>' +
        '<path class="cxsk-leaf b" d="M36 86 C 48 62, 74 58, 86 72 C 74 90, 50 94, 36 86 Z" fill="' +
        p +
        '" fill-opacity="0.62"/>' +
        '<g class="cxsk-bloom" transform="translate(28 30)">' +
        '<circle cx="0" cy="-6" r="4" fill="' +
        s +
        '" fill-opacity="0.75"/>' +
        '<circle cx="5.5" cy="2" r="4" fill="' +
        p +
        '" fill-opacity="0.72"/>' +
        '<circle cx="-5.5" cy="2" r="4" fill="' +
        s +
        '" fill-opacity="0.72"/>' +
        '<circle cx="0" cy="0" r="2.2" fill="' +
        g +
        '"/></g></svg>'
      );
    }
    if (world === "wind") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-arc" d="M2 74 C 30 58, 42 30, 86 12" stroke="' +
        s +
        '" stroke-width="1.3" stroke-opacity="0.66" stroke-linecap="round"/>' +
        '<path class="cxsk-leaf" d="M14 96 C 28 64, 52 38, 94 18 C 78 48, 56 72, 26 88 Z" fill="' +
        p +
        '" fill-opacity="0.4" stroke="' +
        s +
        '" stroke-width="1" stroke-opacity="0.65"/>' +
        "</svg>"
      );
    }
    if (world === "flame" || world === "shadow") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-leaf" d="M14 96 C 12 66, 32 50, 28 24 C 46 42, 52 64, 38 92 Z" fill="' +
        p +
        '" fill-opacity="0.54"/>' +
        '<path class="cxsk-leaf b" d="M40 78 C 38 60, 54 46, 52 30 C 64 44, 66 60, 54 78 Z" fill="' +
        g +
        '" fill-opacity="0.48"/>' +
        '<circle class="cxsk-bloom" cx="68" cy="22" r="3" fill="' +
        s +
        '" fill-opacity="0.75"/>' +
        "</svg>"
      );
    }
    return (
      '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
      '<circle class="cxsk-bloom" cx="30" cy="30" r="20" stroke="' +
      s +
      '" stroke-width="1.2" stroke-opacity="0.58"/>' +
      '<path class="cxsk-leaf" d="M30 4 L34 26 L56 30 L34 34 L30 56 L26 34 L4 30 L26 26 Z" fill="' +
      s +
      '" fill-opacity="0.34" stroke="' +
      g +
      '" stroke-width="0.9"/>' +
      '<path class="cxsk-arc" d="M52 52 L90 90" stroke="' +
      p +
      '" stroke-width="1" stroke-opacity="0.38" stroke-dasharray="2 5"/>' +
      "</svg>"
    );
  }

  /* 2D WebGL silk/energy ribbon shader */
  var VERT =
    "attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=a_pos*0.5+0.5;gl_Position=vec4(a_pos,0.0,1.0);}";
  var FRAG =
    "precision mediump float;varying vec2 v_uv;" +
    "uniform float u_time,u_side,u_speed,u_amp,u_vil;" +
    "uniform vec3 u_p,u_s,u_g;" +
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);" +
    "return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}" +
    "float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<3;i++){v+=a*nz(p);p*=2.03;a*=0.48;}return v;}" +
    "void main(){" +
    "float u=u_side<0.5?v_uv.x:1.0-v_uv.x;float v=v_uv.y;float t=u_time*u_speed;" +
    "float pin=smoothstep(0.0,0.78,u);" +
    "float r=(sin(v*4.8-t*1.05+u*2.0)*0.14+sin(v*9.8-t*1.55+u*3.2)*0.055+(fbm(vec2(v*3.1-t*0.32,u*2.4+t*0.16))-0.5)*0.24)*pin*u_amp;" +
    "float eA=0.54+0.12*sin(v*3.14159)+r;float eB=0.34+0.10*sin(v*4.2+1.2)+r*1.15;" +
    "float sA=1.0-smoothstep(eA-0.34,eA+0.26,u);float sB=1.0-smoothstep(eB-0.24,eB+0.22,u);" +
    "float ef=smoothstep(0.0,0.08,v)*smoothstep(1.0,0.92,v);" +
    "float fold=0.5+0.5*sin(v*7.2-t*1.3+r*5.5);" +
    "float rim=smoothstep(eA-0.18,eA-0.01,u)*(1.0-smoothstep(eA-0.01,eA+0.11,u));" +
    "float rim2=smoothstep(eB-0.14,eB-0.01,u)*(1.0-smoothstep(eB-0.01,eB+0.09,u));" +
    "vec3 c=mix(u_p,u_s,clamp(fold*0.48+sB*0.24,0.0,1.0))*mix(0.88,1.06,fbm(vec2(v*5.6-t*0.18,u*3.8)));" +
    "c+=u_g*(rim*0.52+rim2*0.34)*(0.85+0.22*u_vil);" +
    "float a=clamp(max(sA*0.58,sB*0.4)*ef*(1.0-smoothstep(0.76,1.0,u)),0.0,0.72);" +
    "gl_FragColor=vec4(c*a,a);}";

  function mkRibbon(canvas, side, theme) {
    var gl = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        powerPreference: "low-power",
      });
    } catch (e) {
      gl = null;
    }
    if (!gl) return null;
    var comp = function (type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    var vs = comp(gl.VERTEX_SHADER, VERT);
    var fs = comp(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    var ap = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(ap);
    gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var u = {
      t: gl.getUniformLocation(prog, "u_time"),
      side: gl.getUniformLocation(prog, "u_side"),
      sp: gl.getUniformLocation(prog, "u_speed"),
      am: gl.getUniformLocation(prog, "u_amp"),
      vil: gl.getUniformLocation(prog, "u_vil"),
      p: gl.getUniformLocation(prog, "u_p"),
      s: gl.getUniformLocation(prog, "u_s"),
      g: gl.getUniformLocation(prog, "u_g"),
    };
    var pr = hexRgb(theme.primary);
    var sr = hexRgb(theme.secondary);
    var gr = hexRgb(theme.glow);
    var el = Math.random() * 10;
    function resize() {
      var r = canvas.getBoundingClientRect();
      var w = Math.max(2, Math.round(r.width * 0.58));
      var h = Math.max(2, Math.round(r.height * 0.58));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    }
    function draw() {
      gl.useProgram(prog);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.t, el);
      gl.uniform1f(u.side, side === "left" ? 0 : 1);
      gl.uniform1f(u.sp, theme.waveSpeed);
      gl.uniform1f(u.am, theme.waveAmp);
      gl.uniform1f(u.vil, theme.alignment === "villain" ? 1 : 0);
      gl.uniform3f(u.p, pr[0], pr[1], pr[2]);
      gl.uniform3f(u.s, sr[0], sr[1], sr[2]);
      gl.uniform3f(u.g, gr[0], gr[1], gr[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    resize();
    draw();
    return {
      resize: resize,
      step: function (dt) {
        el += dt;
        draw();
      },
      destroy: function () {
        if (buf) gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
      },
    };
  }

  /* Living symbolic world renderer (leaves, blooms, lightning arcs, embers, tides, etc.) */
  function createWorldEngine(bgCanvas, fgCanvas, theme) {
    var bCtx = bgCanvas.getContext("2d");
    var fCtx = fgCanvas ? fgCanvas.getContext("2d") : null;
    if (!bCtx) return null;

    var w = 800;
    var h = 600;
    var px = 0;
    var py = 0;
    var tx = 0;
    var ty = 0;
    var time = 0;

    function resize() {
      var rc = bgCanvas.getBoundingClientRect();
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = Math.max(2, Math.round(rc.width));
      h = Math.max(2, Math.round(rc.height));
      bgCanvas.width = Math.round(w * dpr);
      bgCanvas.height = Math.round(h * dpr);
      bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (fgCanvas && fCtx) {
        fgCanvas.width = Math.round(w * dpr);
        fgCanvas.height = Math.round(h * dpr);
        fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    resize();

    // Seed world entities
    var leaves = [];
    var blooms = [];
    var motes = [];
    var bolts = [];
    var ripples = [];
    var nextBolt = 0.9;

    var isNat = theme.world === "nature";
    var isBlood = theme.world === "blood";
    var isWind = theme.world === "wind";
    var isLight = theme.world === "lightning";
    var isWater = theme.world === "water";
    var isIce = theme.world === "ice";
    var isFlame = theme.world === "flame";
    var isShadow = theme.world === "shadow";
    var isAstral = theme.world === "astral";

    var leafCount = isNat ? 22 : isBlood ? 18 : isWind ? 12 : 0;
    for (var i = 0; i < leafCount; i++) {
      leaves.push({
        x: Math.random(),
        y: Math.random(),
        sz: isNat ? 8 + Math.random() * 11 : 6 + Math.random() * 8,
        vy: 0.018 + Math.random() * 0.026,
        vx: (isWind ? 0.036 : 0.01) + Math.random() * 0.016,
        swayA: 0.018 + Math.random() * 0.026,
        swayF: 0.7 + Math.random() * 0.85,
        rot: Math.random() * Math.PI * 2,
        rotSp: (Math.random() - 0.5) * 0.9,
        ph: Math.random() * Math.PI * 2,
        fg: i % 4 === 0, // delicate leaves gently hovering across outer box edges
        tone: i % 3 === 0 ? 1 : 0,
      });
    }

    var bloomCount = isNat ? 9 : isBlood ? 5 : 0;
    for (var b = 0; b < bloomCount; b++) {
      var leftSide = b % 2 === 0;
      blooms.push({
        x: leftSide ? 0.04 + Math.random() * 0.16 : 0.8 + Math.random() * 0.16,
        y: 0.08 + Math.random() * 0.82,
        sz: 9 + Math.random() * 11,
        ph: Math.random() * Math.PI * 2,
        sp: 0.35 + Math.random() * 0.25,
        rot: Math.random() * Math.PI * 2,
      });
    }

    var moteCount = isAstral ? 32 : isLight ? 22 : isFlame || isShadow ? 26 : 20;
    for (var m = 0; m < moteCount; m++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: isIce ? 2 + Math.random() * 3.2 : 1.1 + Math.random() * 2.4,
        vy: (isFlame || isShadow ? -1 : isNat ? -0.45 : 1) * (0.01 + Math.random() * 0.02),
        vx: (Math.random() - 0.5) * 0.012,
        ph: m * 1.37,
        alt: m % 3 === 0,
        fg: m % 5 === 0,
      });
    }

    function spawnBolt() {
      var left = Math.random() < 0.5;
      var sx = left ? 0.02 + Math.random() * 0.16 : 0.82 + Math.random() * 0.16;
      var sy = Math.random() * 0.28;
      var segs = 7 + Math.floor(Math.random() * 4);
      var pts = [{ x: sx, y: sy }];
      var cx = sx;
      var cy = sy;
      for (var k = 0; k < segs; k++) {
        cx += (Math.random() - 0.5) * 0.085 + (left ? 0.012 : -0.012);
        cy += 0.065 + Math.random() * 0.065;
        pts.push({ x: cx, y: cy });
      }
      var branchAt = 2 + Math.floor(Math.random() * Math.max(1, segs - 3));
      var bp = pts[branchAt];
      var branch = [bp];
      var bx = bp.x;
      var by = bp.y;
      for (var j = 0; j < 3; j++) {
        bx += (left ? 0.025 : -0.025) + (Math.random() - 0.5) * 0.05;
        by += 0.04 + Math.random() * 0.045;
        branch.push({ x: bx, y: by });
      }
      bolts.push({ pts: pts, branch: branch, age: 0, life: 1.4 + Math.random() * 0.9 });
    }

    function drawLeaf(ctx, x, y, sz, rot, color, alpha, petal) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      if (petal) {
        ctx.moveTo(0, -sz * 0.7);
        ctx.bezierCurveTo(sz * 0.75, -sz * 0.45, sz * 0.65, sz * 0.55, 0, sz * 0.72);
        ctx.bezierCurveTo(-sz * 0.65, sz * 0.55, -sz * 0.75, -sz * 0.45, 0, -sz * 0.7);
        ctx.fill();
      } else {
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(sz * 0.72, -sz * 0.15, 0, sz);
        ctx.quadraticCurveTo(-sz * 0.72, -sz * 0.15, 0, -sz);
        ctx.fill();
        ctx.strokeStyle = theme.secondary;
        ctx.globalAlpha = alpha * 0.48;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.8);
        ctx.lineTo(0, sz * 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawBloom(ctx, x, y, sz, openAmt, rot, alpha) {
      var r = sz * (0.45 + 0.55 * openAmt);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      for (var p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5);
        ctx.fillStyle = p % 2 === 0 ? theme.secondary : "#fff5f7";
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.58, r * 0.34, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = "#ffe58f";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawPolyline(ctx, pts, color, width, alpha) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var gx = pts[i].x * w;
        var gy = pts[i].y * h;
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.restore();
    }

    function step(dt) {
      time += dt * theme.waveSpeed;
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;
      bCtx.clearRect(0, 0, w, h);
      if (fCtx) fCtx.clearRect(0, 0, w, h);

      // Soft blooming flowers along sanctuary edges (Nytheris / Nature / Blood)
      for (var bi = 0; bi < blooms.length; bi++) {
        var bl = blooms[bi];
        var breathe = 0.5 + 0.5 * Math.sin(time * bl.sp + bl.ph);
        var bTarget = bi % 3 === 0 && fCtx ? fCtx : bCtx;
        drawBloom(
          bTarget,
          bl.x * w + Math.sin(time * 0.35 + bl.ph) * 6 + px * 0.4,
          bl.y * h + Math.cos(time * 0.28 + bl.ph) * 5 + py * 0.4,
          bl.sz,
          breathe,
          bl.rot + Math.sin(time * 0.25 + bl.ph) * 0.22,
          (bi % 3 === 0 ? 0.26 : 0.42) * (0.65 + 0.35 * breathe),
        );
      }

      // Wind flowing breeze ribbons
      if (isWind) {
        bCtx.save();
        bCtx.strokeStyle = theme.secondary;
        bCtx.lineCap = "round";
        for (var ws = 0; ws < 5; ws++) {
          var baseY = (0.14 + ws * 0.18) * h;
          bCtx.globalAlpha = 0.12 + 0.08 * Math.sin(time * 0.7 + ws);
          bCtx.lineWidth = 1.4;
          bCtx.beginPath();
          for (var sx = 0; sx <= w; sx += 28) {
            var wy = baseY + Math.sin(sx * 0.008 - time * 1.6 + ws * 1.3) * 18;
            if (sx === 0) bCtx.moveTo(sx, wy);
            else bCtx.lineTo(sx, wy);
          }
          bCtx.stroke();
        }
        bCtx.restore();
      }

      // Water calm expanding ripples
      if (isWater) {
        if (ripples.length < 5 && Math.random() < dt * 0.7) {
          ripples.push({
            x: 0.08 + Math.random() * 0.84,
            y: 0.12 + Math.random() * 0.76,
            r: 4,
            max: 55 + Math.random() * 48,
          });
        }
        bCtx.save();
        bCtx.strokeStyle = theme.secondary;
        bCtx.lineWidth = 1.2;
        for (var ri = ripples.length - 1; ri >= 0; ri--) {
          var rp = ripples[ri];
          rp.r += dt * 26;
          if (rp.r >= rp.max) {
            ripples.splice(ri, 1);
            continue;
          }
          bCtx.globalAlpha = (1 - rp.r / rp.max) * 0.28;
          bCtx.beginPath();
          bCtx.arc(rp.x * w, rp.y * h, rp.r, 0, Math.PI * 2);
          bCtx.stroke();
        }
        bCtx.restore();
      }

      // Eye-soothing branching lightning arcs (Zayn / Arashi / Dorian)
      if (isLight) {
        nextBolt -= dt;
        if (nextBolt <= 0 && bolts.length < 2) {
          spawnBolt();
          nextBolt = 2.0 + Math.random() * 2.4;
        }
        for (var li = bolts.length - 1; li >= 0; li--) {
          var bt = bolts[li];
          bt.age += dt;
          if (bt.age >= bt.life) {
            bolts.splice(li, 1);
            continue;
          }
          var p = bt.age / bt.life;
          // Smooth bell fade — zero harsh strobe!
          var fade = Math.sin(Math.min(1, p) * Math.PI);
          drawPolyline(bCtx, bt.pts, theme.glow, 5.5, fade * 0.2);
          drawPolyline(bCtx, bt.pts, theme.secondary, 1.8, fade * 0.68);
          drawPolyline(bCtx, bt.branch, theme.glow, 3.2, fade * 0.16);
          drawPolyline(bCtx, bt.branch, theme.secondary, 1.1, fade * 0.5);
        }
      }

      // Swaying & swinging leaves / petals / feathers
      for (var i2 = 0; i2 < leaves.length; i2++) {
        var lf = leaves[i2];
        lf.ph += dt * lf.swayF;
        lf.y += lf.vy * dt * (isWind ? 0.55 : 0.9);
        lf.x += (lf.vx * (isWind ? 1 : 0.3) + Math.sin(lf.ph) * lf.swayA) * dt;
        lf.rot += (lf.rotSp * 0.4 + Math.cos(lf.ph * 1.2) * 0.65) * dt;
        if (lf.y > 1.08) {
          lf.y = -0.06;
          lf.x = Math.random();
        }
        if (lf.x > 1.08) lf.x = -0.06;
        if (lf.x < -0.08) lf.x = 1.06;
        var ctxL = lf.fg && fCtx ? fCtx : bCtx;
        var col = isBlood
          ? lf.tone
            ? theme.secondary
            : theme.primary
          : lf.tone
            ? theme.glow
            : theme.primary;
        drawLeaf(
          ctxL,
          lf.x * w + px * (lf.fg ? 1.1 : 0.5),
          lf.y * h + py * (lf.fg ? 1.1 : 0.5),
          lf.sz,
          lf.rot,
          col,
          lf.fg ? 0.24 : 0.42,
          isBlood,
        );
      }

      // Drifting pollen / embers / snowflakes / starlight / charged sparks
      for (var mi = 0; mi < motes.length; mi++) {
        var mt = motes[mi];
        mt.ph += dt * (isLight ? 1.6 : 0.9);
        mt.y += mt.vy * dt;
        mt.x += (mt.vx + Math.sin(mt.ph) * 0.008) * dt;
        if (mt.y > 1.05) mt.y = -0.05;
        if (mt.y < -0.05) mt.y = 1.05;
        if (mt.x > 1.05) mt.x = -0.05;
        if (mt.x < -0.05) mt.x = 1.05;
        var ctxM = mt.fg && fCtx ? fCtx : bCtx;
        var ma = (mt.fg ? 0.28 : 0.48) * (0.45 + 0.55 * Math.sin(mt.ph * 1.3));
        ctxM.save();
        ctxM.globalAlpha = ma;
        ctxM.fillStyle = mt.alt ? theme.glow : theme.secondary;
        var mx = mt.x * w + px * (mt.fg ? 1.2 : 0.6);
        var my = mt.y * h + py * (mt.fg ? 1.2 : 0.6);
        if (isAstral || isIce) {
          ctxM.translate(mx, my);
          ctxM.rotate(mt.ph * 0.3);
          ctxM.beginPath();
          var sr = mt.r * 1.5;
          ctxM.moveTo(0, -sr);
          ctxM.lineTo(sr * 0.28, -sr * 0.28);
          ctxM.lineTo(sr, 0);
          ctxM.lineTo(sr * 0.28, sr * 0.28);
          ctxM.lineTo(0, sr);
          ctxM.lineTo(-sr * 0.28, sr * 0.28);
          ctxM.lineTo(-sr, 0);
          ctxM.lineTo(-sr * 0.28, -sr * 0.28);
          ctxM.closePath();
          ctxM.fill();
        } else {
          ctxM.beginPath();
          ctxM.arc(mx, my, mt.r, 0, Math.PI * 2);
          ctxM.fill();
        }
        ctxM.restore();
      }
    }

    return {
      resize: resize,
      step: step,
      setPointer: function (nx, ny) {
        tx = nx;
        ty = ny;
      },
    };
  }

  var activeCleanup = null;

  function clear(sh) {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    var target = sh || document.getElementById("sheet");
    if (!target) return;
    target.classList.remove("cxf-silk");
    delete target.dataset.silkAlign;
    delete target.dataset.silkWorld;
    target.querySelectorAll(":scope > .cxsk-stage, :scope > .cxsk-fg").forEach(function (el) {
      el.remove();
    });
    target.querySelectorAll(".cxsk-box-fx").forEach(function (el) {
      el.remove();
    });
    var root = target.querySelector(".cxf-root");
    if (root) {
      var bg = root.querySelector(".cxsk-badge");
      if (bg) bg.remove();
      var btn = root.querySelector("[data-cxf-silk]");
      if (btn) {
        btn.setAttribute("aria-pressed", "false");
        var st = btn.querySelector(".cxf-silk-st");
        if (st) st.textContent = "Off";
      }
    }
  }

  function decorateBoxes(root, theme) {
    var boxes = root.querySelectorAll(".cxf-front, .cxf-p");
    boxes.forEach(function (box, idx) {
      if (box.querySelector(":scope > .cxsk-box-fx")) return;
      var fx = document.createElement("span");
      fx.className = "cxsk-box-fx";
      fx.setAttribute("aria-hidden", "true");
      var art = cornerSVG(theme.world, theme.primary, theme.secondary, theme.glow);
      fx.innerHTML =
        '<i class="cxsk-c tl" style="--d:' +
        (idx * 0.6).toFixed(1) +
        's">' +
        art +
        "</i>" +
        '<i class="cxsk-c br" style="--d:' +
        (idx * 0.6 + 1.2).toFixed(1) +
        's">' +
        art +
        "</i>";
      box.appendChild(fx);
    });
  }

  function apply(sh, root, name) {
    clear(sh);
    if (!sh || !root) return;
    var on = isOn();
    var btn = root.querySelector("[data-cxf-silk]");
    if (btn) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      var st = btn.querySelector(".cxf-silk-st");
      if (st) st.textContent = on ? "On" : "Off";
    }
    if (!on) return;

    var theme = resolveTheme(name);
    var reduced = motionOff();
    sh.classList.add("cxf-silk");
    sh.dataset.silkAlign = theme.alignment;
    sh.dataset.silkWorld = theme.world;
    sh.style.setProperty("--sk-p", theme.primary);
    sh.style.setProperty("--sk-s", theme.secondary);
    sh.style.setProperty("--sk-g", theme.glow);
    sh.style.setProperty("--sk-ink", theme.ink);

    var idBox = root.querySelector(".cxf-id");
    if (idBox) {
      var badge = document.createElement("p");
      badge.className = "cxsk-badge";
      badge.textContent =
        theme.label + " · " + (theme.alignment === "villain" ? "Villain" : "Hero") + " Theme";
      var eye = idBox.querySelector(".cxf-eye");
      if (eye && eye.nextSibling) idBox.insertBefore(badge, eye.nextSibling);
      else idBox.appendChild(badge);
    }

    decorateBoxes(root, theme);

    var stage = document.createElement("div");
    stage.className = "cxsk-stage";
    stage.setAttribute("aria-hidden", "true");
    stage.innerHTML =
      '<div class="cxsk-wash"></div>' +
      '<canvas class="cxsk-rib cxsk-rib-l"></canvas>' +
      '<canvas class="cxsk-rib cxsk-rib-r"></canvas>' +
      '<canvas class="cxsk-world"></canvas>';
    sh.insertBefore(stage, sh.firstChild);

    // Ultra-soft foreground canvas so leaves/petals/pollen gently glide near text box edges
    var fg = document.createElement("canvas");
    fg.className = "cxsk-fg";
    fg.setAttribute("aria-hidden", "true");
    sh.appendChild(fg);

    var rL = mkRibbon(stage.querySelector(".cxsk-rib-l"), "left", theme);
    var rR = mkRibbon(stage.querySelector(".cxsk-rib-r"), "right", theme);
    if (!rL || !rR) stage.classList.add("cxsk-css-fb");

    var world = createWorldEngine(stage.querySelector(".cxsk-world"), fg, theme);
    if (world) world.step(0.016); // paint first serene frame even when reduced-motion is on

    var dead = false;
    var raf = 0;
    var last = 0;

    function tick(now) {
      if (dead || reduced || document.hidden) {
        raf = 0;
        return;
      }
      if (now - last >= 33) {
        var dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0.016;
        last = now;
        if (rL) rL.step(dt);
        if (rR) rR.step(dt);
        if (world) world.step(dt);
      }
      raf = requestAnimationFrame(tick);
    }
    function onResize() {
      if (rL) rL.resize();
      if (rR) rR.resize();
      if (world) world.resize();
    }
    function onPointer(e) {
      if (world) {
        world.setPointer(
          (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 14,
          (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 10,
        );
      }
    }
    function onVis() {
      if (!document.hidden && !reduced && !dead && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    }

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    if (!reduced) raf = requestAnimationFrame(tick);

    activeCleanup = function () {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVis);
      if (rL) rL.destroy();
      if (rR) rR.destroy();
    };
  }

  window.__codexSilk = {
    isOn: isOn,
    setOn: setOn,
    resolveTheme: resolveTheme,
    apply: apply,
    clear: clear,
  };
})();
