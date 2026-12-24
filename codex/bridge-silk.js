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
      w2: "flame",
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
      w2: "blood",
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
      w2: "blood",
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
      w2: "flame",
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
      w2: "astral",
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
      w2: "steel",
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
    elizah: {
      p: "#9c2238",
      s: "#f2e8eb",
      g: "#e0586d",
      i: "#14060a",
      sp: 0.66,
      am: 0.84,
      w: "blood",
      w2: "wind",
      al: "hero",
    },
    nilanjona: {
      p: "#1e7fb8",
      s: "#dcf7ff",
      g: "#6ed2ff",
      i: "#05101a",
      sp: 0.56,
      am: 0.76,
      w: "water",
      w2: "ice",
      al: "hero",
    },
    "weston hale": {
      p: "#cbd9f0",
      s: "#ffffff",
      g: "#8ec5ff",
      i: "#080d17",
      sp: 1.0,
      am: 0.86,
      w: "lightning",
      w2: "wind",
      al: "hero",
    },
    "yoshiko arashi": {
      p: "#6e4bb3",
      s: "#f5d79b",
      g: "#b291f0",
      i: "#0c0717",
      sp: 0.64,
      am: 0.8,
      w: "astral",
      w2: "shadow",
      al: "hero",
    },
    amaya: {
      p: "#4a9c4e",
      s: "#e2f5b3",
      g: "#8cd977",
      i: "#091408",
      sp: 0.62,
      am: 0.8,
      w: "nature",
      w2: "wind",
      al: "hero",
    },
    arzuna: {
      p: "#2a69b5",
      s: "#f2a7be",
      g: "#68aef0",
      i: "#080e1a",
      sp: 0.66,
      am: 0.86,
      w: "blood",
      w2: "water",
      al: "hero",
    },
    pristine: {
      p: "#6b7be0",
      s: "#e8f2ff",
      g: "#9eb2ff",
      i: "#080b18",
      sp: 0.76,
      am: 0.82,
      w: "astral",
      w2: "steel",
      al: "villain",
    },
    "alt david": {
      p: "#50648f",
      s: "#d9c2ff",
      g: "#8c9eff",
      i: "#090b14",
      sp: 0.7,
      am: 0.84,
      w: "astral",
      w2: "shadow",
      al: "villain",
    },
    "soa aldercrest": {
      p: "#c9973e",
      s: "#fff1bd",
      g: "#f2c66d",
      i: "#140e05",
      sp: 0.56,
      am: 0.76,
      w: "astral",
      w2: "flame",
      al: "hero",
    },
    "mara duskmoor": {
      p: "#2f85d4",
      s: "#cdefff",
      g: "#6ec4ff",
      i: "#06101c",
      sp: 0.64,
      am: 0.78,
      w: "flame",
      w2: "astral",
      al: "hero",
    },
    "seren kara": {
      p: "#5d4382",
      s: "#d9c9f5",
      g: "#9c7dd1",
      i: "#0d0814",
      sp: 0.52,
      am: 0.72,
      w: "shadow",
      w2: "astral",
      al: "hero",
    },
    "ayaan siddique": {
      p: "#2e8b9c",
      s: "#bcf5ff",
      g: "#63d2e6",
      i: "#061217",
      sp: 0.7,
      am: 0.72,
      w: "steel",
      w2: "lightning",
      al: "hero",
    },
    "samuel sterling": {
      p: "#4a586b",
      s: "#d4dce8",
      g: "#8298b8",
      i: "#080b10",
      sp: 0.58,
      am: 0.68,
      w: "steel",
      w2: "shadow",
      al: "hero",
    },
    david: {
      p: "#476ea8",
      s: "#cfe5ff",
      g: "#82b4f2",
      i: "#070e1a",
      sp: 0.76,
      am: 0.82,
      w: "steel",
      w2: "astral",
      al: "hero",
    },
    "david (dawood)": {
      p: "#476ea8",
      s: "#cfe5ff",
      g: "#82b4f2",
      i: "#070e1a",
      sp: 0.76,
      am: 0.82,
      w: "steel",
      w2: "astral",
      al: "hero",
    },
    maliha: {
      p: "#3f9476",
      s: "#f5d4db",
      g: "#7ad9b4",
      i: "#07120e",
      sp: 0.56,
      am: 0.7,
      w: "nature",
      w2: "blood",
      al: "hero",
    },
    "derek miles": {
      p: "#7a5340",
      s: "#f0cbb0",
      g: "#c78663",
      i: "#120b07",
      sp: 0.7,
      am: 0.76,
      w: "steel",
      w2: "flame",
      al: "hero",
    },
    "kensho arashi": {
      p: "#5b7087",
      s: "#e3eef7",
      g: "#92b0cf",
      i: "#090d12",
      sp: 0.64,
      am: 0.74,
      w: "steel",
      w2: "wind",
      al: "hero",
    },
    kazumi: {
      p: "#693e7a",
      s: "#dec7ed",
      g: "#a870c2",
      i: "#0d0812",
      sp: 0.68,
      am: 0.78,
      w: "shadow",
      w2: "steel",
      al: "hero",
    },
    "mashiho kurohana": {
      p: "#5c2e54",
      s: "#e6b8cf",
      g: "#a35b91",
      i: "#10060f",
      sp: 0.66,
      am: 0.8,
      w: "shadow",
      w2: "steel",
      al: "hero",
    },
    anna: {
      p: "#70607a",
      s: "#f0e3d1",
      g: "#bfa0c9",
      i: "#0f0b12",
      sp: 0.62,
      am: 0.72,
      w: "steel",
      w2: "flame",
      al: "hero",
    },
    "ramiz al-ahd": {
      p: "#8f7d47",
      s: "#f2e6b8",
      g: "#cfb46a",
      i: "#120f07",
      sp: 0.56,
      am: 0.72,
      w: "astral",
      w2: "steel",
      al: "hero",
    },
    "steven aldercrest": {
      p: "#637294",
      s: "#e6d8ad",
      g: "#9cb0db",
      i: "#090c14",
      sp: 0.54,
      am: 0.7,
      w: "astral",
      w2: "steel",
      al: "hero",
    },
    "lucan vale": {
      p: "#3f53bd",
      s: "#ffd4e0",
      g: "#788dff",
      i: "#070917",
      sp: 0.96,
      am: 0.9,
      w: "lightning",
      w2: "shadow",
      al: "villain",
    },
    "riven creed": {
      p: "#4e5c6b",
      s: "#c4d6e8",
      g: "#819db8",
      i: "#080b10",
      sp: 0.62,
      am: 0.74,
      w: "steel",
      w2: "shadow",
      al: "villain",
    },
    "mateo cruz": {
      p: "#9c3248",
      s: "#ffbe99",
      g: "#e66778",
      i: "#14080a",
      sp: 0.68,
      am: 0.82,
      w: "blood",
      w2: "flame",
      al: "hero",
    },
    arthur: {
      p: "#b8442a",
      s: "#ffd89e",
      g: "#f0754a",
      i: "#170905",
      sp: 0.72,
      am: 0.88,
      w: "flame",
      w2: "steel",
      al: "villain",
    },
    gabriel: {
      p: "#9e482b",
      s: "#e8d2ab",
      g: "#d97a50",
      i: "#140905",
      sp: 0.64,
      am: 0.82,
      w: "flame",
      w2: "wind",
      al: "villain",
    },
    diablo: {
      p: "#9e1c27",
      s: "#ff9e75",
      g: "#e04040",
      i: "#170506",
      sp: 0.78,
      am: 0.94,
      w: "flame",
      w2: "shadow",
      al: "villain",
    },
    iqaris: {
      p: "#5b2a6e",
      s: "#d9a8f5",
      g: "#9e57bd",
      i: "#0f0614",
      sp: 0.6,
      am: 0.82,
      w: "shadow",
      w2: "astral",
      al: "hero",
    },
    "shina nasrin": {
      p: "#367ca3",
      s: "#f0f7ff",
      g: "#82c5eb",
      i: "#071117",
      sp: 0.48,
      am: 0.66,
      w: "water",
      w2: "astral",
      al: "hero",
    },
    balam: {
      p: "#c9a042",
      s: "#fff4cc",
      g: "#f2ca68",
      i: "#140f06",
      sp: 0.56,
      am: 0.74,
      w: "astral",
      w2: "flame",
      al: "hero",
    },
    azwain: {
      p: "#3a8c57",
      s: "#f2db9e",
      g: "#78cf90",
      i: "#08120c",
      sp: 0.66,
      am: 0.78,
      w: "nature",
      w2: "steel",
      al: "hero",
    },
    azwar: {
      p: "#2f8a70",
      s: "#c8f2dc",
      g: "#6ed6b4",
      i: "#07120e",
      sp: 0.68,
      am: 0.8,
      w: "nature",
      w2: "wind",
      al: "hero",
    },
    orion: {
      p: "#3d7a5e",
      s: "#d4eb98",
      g: "#76bd94",
      i: "#07120d",
      sp: 0.7,
      am: 0.82,
      w: "nature",
      w2: "lightning",
      al: "hero",
    },
    "elara maddox": {
      p: "#468f63",
      s: "#e3f5df",
      g: "#82d4a2",
      i: "#08140d",
      sp: 0.52,
      am: 0.72,
      w: "nature",
      w2: "astral",
      al: "hero",
    },
    aleya: {
      p: "#1d739e",
      s: "#c7f2ff",
      g: "#57b8e8",
      i: "#050f17",
      sp: 0.54,
      am: 0.72,
      w: "water",
      w2: "nature",
      al: "hero",
    },
    saery: {
      p: "#326e94",
      s: "#e6f5ff",
      g: "#7cbfe8",
      i: "#061017",
      sp: 0.48,
      am: 0.66,
      w: "water",
      w2: "ice",
      al: "hero",
    },
    stitch: {
      p: "#545d66",
      s: "#d1b38a",
      g: "#8a9aa8",
      i: "#0a0d10",
      sp: 0.58,
      am: 0.72,
      w: "steel",
      w2: "shadow",
      al: "villain",
    },
    "evan grant": {
      p: "#4d6785",
      s: "#d8e6f5",
      g: "#89aed6",
      i: "#080d14",
      sp: 0.5,
      am: 0.66,
      w: "steel",
      w2: "astral",
      al: "hero",
    },
    arvin: {
      p: "#3b6e66",
      s: "#cfeae3",
      g: "#6eb3a6",
      i: "#071210",
      sp: 0.64,
      am: 0.72,
      w: "steel",
      w2: "wind",
      al: "hero",
    },
    "sean stone": {
      p: "#9e5c30",
      s: "#f0d3a8",
      g: "#d98f59",
      i: "#140b05",
      sp: 0.7,
      am: 0.8,
      w: "flame",
      w2: "steel",
      al: "hero",
    },
    "adrian kessler": {
      p: "#4d5975",
      s: "#c9d4eb",
      g: "#8093bf",
      i: "#080b12",
      sp: 0.66,
      am: 0.76,
      w: "wind",
      w2: "shadow",
      al: "hero",
    },
    idris: {
      p: "#506480",
      s: "#dce8f5",
      g: "#8aa8d1",
      i: "#080d14",
      sp: 0.6,
      am: 0.7,
      w: "steel",
      w2: "astral",
      al: "hero",
    },
    windy: {
      p: "#4cb89f",
      s: "#e0fff8",
      g: "#82ebd2",
      i: "#061411",
      sp: 0.72,
      am: 0.82,
      w: "wind",
      w2: "nature",
      al: "hero",
    },
    "the stalker": {
      p: "#523247",
      s: "#b8d69c",
      g: "#8f5478",
      i: "#0d060b",
      sp: 0.7,
      am: 0.86,
      w: "shadow",
      w2: "nature",
      al: "villain",
    },
    kanemori: {
      p: "#a3742e",
      s: "#ffe09e",
      g: "#d9a24c",
      i: "#140e05",
      sp: 0.66,
      am: 0.8,
      w: "flame",
      w2: "steel",
      al: "villain",
    },
    shigure: {
      p: "#8f2c5b",
      s: "#f5bed8",
      g: "#d1548e",
      i: "#14060d",
      sp: 0.62,
      am: 0.8,
      w: "blood",
      w2: "shadow",
      al: "villain",
    },
    zenji: {
      p: "#416382",
      s: "#cde0f5",
      g: "#78a4cf",
      i: "#070d14",
      sp: 0.44,
      am: 0.64,
      w: "ice",
      w2: "shadow",
      al: "villain",
    },
    kuzuha: {
      p: "#417a4d",
      s: "#d4edbc",
      g: "#73bf82",
      i: "#08120a",
      sp: 0.6,
      am: 0.76,
      w: "nature",
      w2: "shadow",
      al: "villain",
    },
    ine: {
      p: "#9c3e2c",
      s: "#f7c19e",
      g: "#d96c52",
      i: "#140806",
      sp: 0.68,
      am: 0.82,
      w: "flame",
      w2: "blood",
      al: "villain",
    },
    kaizen: {
      p: "#82453b",
      s: "#f2cbb1",
      g: "#c77463",
      i: "#120907",
      sp: 0.7,
      am: 0.78,
      w: "steel",
      w2: "flame",
      al: "hero",
    },
    isagi: {
      p: "#3c7c8c",
      s: "#d1f0f7",
      g: "#6ebdd1",
      i: "#071114",
      sp: 0.72,
      am: 0.78,
      w: "wind",
      w2: "steel",
      al: "hero",
    },
    "alt ethan": {
      p: "#2f5750",
      s: "#a7c4be",
      g: "#588c82",
      i: "#060e0d",
      sp: 0.62,
      am: 0.8,
      w: "wind",
      w2: "shadow",
      al: "villain",
    },
    "alt zayn": {
      p: "#433d8f",
      s: "#c8bfff",
      g: "#7d73e6",
      i: "#090717",
      sp: 0.82,
      am: 0.9,
      w: "lightning",
      w2: "shadow",
      al: "villain",
    },
    "alt xinea": {
      p: "#7a3b7d",
      s: "#f2d6f5",
      g: "#c474c9",
      i: "#120714",
      sp: 0.6,
      am: 0.84,
      w: "astral",
      w2: "blood",
      al: "villain",
    },
    "alt rowan": {
      p: "#85382e",
      s: "#e0b3a6",
      g: "#bd5a48",
      i: "#140706",
      sp: 0.66,
      am: 0.82,
      w: "flame",
      w2: "shadow",
      al: "villain",
    },
    "alt weston": {
      p: "#536e96",
      s: "#dceaff",
      g: "#89aedb",
      i: "#080d14",
      sp: 0.76,
      am: 0.76,
      w: "lightning",
      w2: "ice",
      al: "hero",
    },
    "kaelor ashvane": {
      p: "#3d7a47",
      s: "#d4edbc",
      g: "#70bf7b",
      i: "#081209",
      sp: 0.6,
      am: 0.78,
      w: "nature",
      w2: "shadow",
      al: "hero",
    },
    "velmora ishtaan": {
      p: "#7a2c54",
      s: "#eab8d4",
      g: "#bd578b",
      i: "#12060d",
      sp: 0.58,
      am: 0.78,
      w: "blood",
      w2: "shadow",
      al: "villain",
    },
    "ravek stillfang": {
      p: "#8f323b",
      s: "#ebd1d4",
      g: "#cc5c67",
      i: "#120608",
      sp: 0.56,
      am: 0.76,
      w: "blood",
      w2: "steel",
      al: "villain",
    },
    "sulhan nightveil": {
      p: "#3d5575",
      s: "#cddcf0",
      g: "#779bc9",
      i: "#070b12",
      sp: 0.5,
      am: 0.7,
      w: "ice",
      w2: "shadow",
      al: "villain",
    },
    francisco: {
      p: "#4f3a47",
      s: "#d9c1ce",
      g: "#8a687c",
      i: "#0d080b",
      sp: 0.56,
      am: 0.72,
      w: "shadow",
      w2: "steel",
      al: "hero",
    },
    mira: {
      p: "#5c6e8f",
      s: "#f0d4dc",
      g: "#99aacc",
      i: "#090c14",
      sp: 0.5,
      am: 0.68,
      w: "water",
      w2: "blood",
      al: "hero",
    },
    "elina quins": {
      p: "#5c8c68",
      s: "#f0f5df",
      g: "#96d1a4",
      i: "#09120b",
      sp: 0.48,
      am: 0.66,
      w: "nature",
      w2: "astral",
      al: "hero",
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

  var WORLD_RULES = [
    [
      "nature",
      /nature|flora|plant|leaf|leaves|vine|flower|bloom|forest|healing|verdant|earth|wood|poison|venom|beast/,
    ],
    ["lightning", /lightn|thunder|volt|storm|spark|shock|electr|speed/],
    ["flame", /fire|flame|ember|inferno|pyro|magma|sun|burn|blaze|forge|dragon/],
    ["water", /water|tide|ocean|wave|aqua|rain|sea|hydro/],
    ["ice", /ice|frost|snow|glac|cryo|winter|freeze/],
    ["wind", /wind|gale|air|breeze|zephyr|sky|wing|feather|avian/],
    ["blood", /blood|rose|crimson|vampir|charm|petal|sakura|blossom|illusion|ichor/],
    ["shadow", /shadow|dark|abyss|demon|curse|void|umbr|nightmare|soul|corrupt/],
    [
      "astral",
      /astral|star|aether|time|space|cosmos|celest|judg|rune|seal|order|light|oracle|arcane|balance/,
    ],
    ["steel", /blade|sword|steel|metal|iron|weapon|armor|tech|cyber|gravity|dagger|assassin/],
  ];

  function worldPairFromText(txt, sty) {
    var s = String(txt || "").toLowerCase();
    var hits = [];
    for (var i = 0; i < WORLD_RULES.length; i++) {
      if (WORLD_RULES[i][1].test(s)) hits.push(WORLD_RULES[i][0]);
    }
    var fb =
      sty === "verdant"
        ? "nature"
        : sty === "storm"
          ? "lightning"
          : sty === "gale" || sty === "fae"
            ? "wind"
            : sty === "ember"
              ? "flame"
              : sty === "tide"
                ? "water"
                : sty === "bloom"
                  ? "blood"
                  : sty === "umbra"
                    ? "shadow"
                    : sty === "steel" || sty === "prism"
                      ? "steel"
                      : "astral";
    return {
      primary: hits[0] || fb,
      secondary: hits.length > 1 && hits[1] !== hits[0] ? hits[1] : null,
    };
  }

  /* ---------- Ability-Specific Physics Catalog & Dual-Power Map ---------- */
  var CHAR_PHYS = {
    elizah: { ph: "blood", al: "villain" },
    zayn: { ph: "lightning", al: "hero" },
    "alt zayn": { ph: "red-lightning", al: "villain" },
    "ethan thorne": { ph: "wind", al: "hero" },
    ethan: { ph: "wind", al: "hero" },
    "alt ethan": { ph: "green-wind-legendary", al: "hero" },
    xinea: { ph: "aether", al: "hero" },
    "alt xinea": { ph: "aether", al: "villain" },
    nyxia: { ph: "aether", al: "hero" },
    grace: { ph: "justice", al: "hero" },
    nilanjona: { ph: "aqua", al: "hero" },
    "samuel sterling": { ph: "martial", al: "hero" },
    samuel: { ph: "martial", al: "hero" },
    valeria: { ph: "assassin", ph2: "katana", al: "hero" },
    damian: { ph: "arcane", ph2: "dark-magic", al: "hero" },
    kazumi: { ph: "katana", al: "hero" },
    "kensho arashi": { ph: "cursed-katana", al: "villain" },
    "mashiho kurohana": { ph: "cursed-katana", al: "villain" },
    "mara duskmoor": { ph: "vampiric", al: "villain" },
    "yoshiko arashi": { ph: "flame", al: "hero" },
    "weston hale": { ph: "dragons-flame", al: "hero" },
    azwar: { ph: "blue-flame", al: "hero" },
    diablo: { ph: "draconic-flame", al: "villain" },
    nytheris: { ph: "nature", al: "hero" },
    nytheries: { ph: "nature", al: "hero" },
  };

  var PHYS_CATALOG = [
    {
      id: "nature",
      lbl: "Living Nature",
      w: "nature",
      mode: 0,
      p: "#2d9658",
      s: "#f6d7df",
      g: "#93e8a4",
      i: "#07140c",
      sp: 0.56,
      am: 0.84,
      al: "hero",
    },
    {
      id: "blood",
      lbl: "Blood Manipulation",
      w: "blood",
      mode: 1,
      p: "#6e1121",
      s: "#e8b4bc",
      g: "#d92b45",
      i: "#0c0407",
      sp: 0.38,
      am: 0.72,
      al: "villain",
      visc: 0.88,
      pulse: 0.92,
      men: 0.9,
    },
    {
      id: "lightning",
      lbl: "Lightning & Thunder",
      w: "lightning",
      mode: 3,
      p: "#1e4fa3",
      s: "#e2f5ff",
      g: "#66c2ff",
      i: "#040a16",
      sp: 0.72,
      am: 0.78,
      al: "hero",
    },
    {
      id: "red-lightning",
      lbl: "Red Lightning (Legendary)",
      w: "lightning",
      mode: 3,
      p: "#8f1224",
      s: "#ffd6dc",
      g: "#ff334b",
      i: "#0a0305",
      sp: 0.84,
      am: 0.9,
      al: "villain",
      chaos: 0.45,
    },
    {
      id: "wind",
      lbl: "Green Wind",
      w: "wind",
      mode: 2,
      p: "#1e6e54",
      s: "#d8fff0",
      g: "#57e6b3",
      i: "#04100d",
      sp: 0.78,
      am: 0.82,
      al: "hero",
      turb: 0.42,
    },
    {
      id: "green-wind-legendary",
      lbl: "Sovereign Gale (Legendary)",
      w: "wind",
      mode: 2,
      p: "#145946",
      s: "#e8fff6",
      g: "#42ffc2",
      i: "#030c0a",
      sp: 0.95,
      am: 0.96,
      al: "hero",
      turb: 0.78,
    },
    {
      id: "aether",
      lbl: "Aether (Chaos ↔ True)",
      w: "astral",
      mode: 8,
      p: "#6e4ec7",
      s: "#f0e8ff",
      g: "#a88cff",
      i: "#070512",
      sp: 0.56,
      am: 0.76,
      al: "hero",
      chaos: 0.32,
    },
    {
      id: "justice",
      lbl: "Divine Justice",
      w: "astral",
      mode: 7,
      p: "#8f6f2a",
      s: "#fff3c9",
      g: "#f0c85c",
      i: "#0a0906",
      sp: 0.42,
      am: 0.4,
      al: "hero",
    },
    {
      id: "aqua",
      lbl: "Water / Aqua",
      w: "water",
      mode: 4,
      p: "#14568a",
      s: "#dff6ff",
      g: "#59c8ff",
      i: "#030b14",
      sp: 0.54,
      am: 0.78,
      al: "hero",
    },
    {
      id: "aqua-guardian",
      lbl: "Aqua Guardian",
      w: "water",
      mode: 4,
      p: "#0f6e8c",
      s: "#ebfdff",
      g: "#70f0ff",
      i: "#030e14",
      sp: 0.62,
      am: 0.84,
      al: "hero",
    },
    {
      id: "martial",
      lbl: "Martial Master",
      w: "steel",
      mode: 7,
      p: "#3c4552",
      s: "#e2e7ee",
      g: "#9fb0c7",
      i: "#080a0d",
      sp: 0.34,
      am: 0.22,
      al: "hero",
    },
    {
      id: "assassin",
      lbl: "Master Assassin",
      w: "steel",
      mode: 7,
      p: "#2b323d",
      s: "#dce3ec",
      g: "#c93847",
      i: "#06080b",
      sp: 0.38,
      am: 0.24,
      al: "villain",
    },
    {
      id: "katana",
      lbl: "Katana (Steel)",
      w: "steel",
      mode: 7,
      p: "#475569",
      s: "#f1f5f9",
      g: "#bae6fd",
      i: "#070a0f",
      sp: 0.36,
      am: 0.26,
      al: "hero",
    },
    {
      id: "cursed-katana",
      lbl: "Cursed Katana",
      w: "shadow",
      mode: 6,
      p: "#4f1a2d",
      s: "#e8cfd8",
      g: "#e03a58",
      i: "#090407",
      sp: 0.48,
      am: 0.64,
      al: "villain",
    },
    {
      id: "arcane",
      lbl: "Arcane Magic",
      w: "astral",
      mode: 8,
      p: "#284b8f",
      s: "#dfeaff",
      g: "#66b2ff",
      i: "#050914",
      sp: 0.5,
      am: 0.62,
      al: "hero",
    },
    {
      id: "dark-magic",
      lbl: "Dark Magic",
      w: "shadow",
      mode: 6,
      p: "#3a1f5c",
      s: "#e0cef5",
      g: "#9a5ce6",
      i: "#06040a",
      sp: 0.42,
      am: 0.68,
      al: "villain",
    },
    {
      id: "card-magic",
      lbl: "Card Magic (Legendary)",
      w: "astral",
      mode: 7,
      p: "#73462c",
      s: "#f5e3be",
      g: "#e0a94c",
      i: "#0c0806",
      sp: 0.46,
      am: 0.45,
      al: "hero",
    },
    {
      id: "order-chaos",
      lbl: "Order & Chaos",
      w: "astral",
      mode: 8,
      p: "#6a4c93",
      s: "#fff0cc",
      g: "#d94f70",
      i: "#08060d",
      sp: 0.58,
      am: 0.72,
      al: "hero",
      chaos: 0.5,
    },
    {
      id: "flame",
      lbl: "Elemental Flame",
      w: "flame",
      mode: 5,
      p: "#a8381c",
      s: "#ffd6a0",
      g: "#ff7838",
      i: "#120704",
      sp: 0.78,
      am: 0.88,
      al: "hero",
      smoke: 0.42,
    },
    {
      id: "dragons-flame",
      lbl: "Dragon's Flame",
      w: "flame",
      mode: 5,
      p: "#9c2614",
      s: "#ffcf8c",
      g: "#ff5c24",
      i: "#120604",
      sp: 0.9,
      am: 0.96,
      al: "hero",
      smoke: 0.65,
    },
    {
      id: "draconic-flame",
      lbl: "Draconic Flame",
      w: "flame",
      mode: 5,
      p: "#7a2c14",
      s: "#f5d796",
      g: "#e88a32",
      i: "#0d0604",
      sp: 0.62,
      am: 0.82,
      al: "villain",
      smoke: 0.5,
    },
    {
      id: "blue-flame",
      lbl: "Blue Flame (Plasma)",
      w: "flame",
      mode: 5,
      p: "#185fb8",
      s: "#e6f7ff",
      g: "#52d1ff",
      i: "#040a14",
      sp: 0.88,
      am: 0.72,
      al: "hero",
      smoke: 0.08,
    },
    {
      id: "vampiric",
      lbl: "Vampiric (Velvet)",
      w: "blood",
      mode: 6,
      p: "#4d1226",
      s: "#e8dfe4",
      g: "#c7385c",
      i: "#080406",
      sp: 0.34,
      am: 0.58,
      al: "villain",
    },
    {
      id: "beast-wolf",
      lbl: "Beast: Wolf",
      w: "ice",
      mode: 7,
      p: "#3f4a59",
      s: "#e2e7ee",
      g: "#9eb2c7",
      i: "#090c10",
      sp: 0.48,
      am: 0.44,
      al: "hero",
    },
    {
      id: "beast-divine-wolf",
      lbl: "Divine Wolf",
      w: "ice",
      mode: 8,
      p: "#2e4675",
      s: "#f0f7ff",
      g: "#8fe0ff",
      i: "#050914",
      sp: 0.46,
      am: 0.6,
      al: "hero",
    },
    {
      id: "beast-dragon",
      lbl: "Ancient Dragon",
      w: "flame",
      mode: 5,
      p: "#703219",
      s: "#f2d699",
      g: "#d95b38",
      i: "#0a0705",
      sp: 0.36,
      am: 0.62,
      al: "hero",
      smoke: 0.48,
    },
    {
      id: "curse",
      lbl: "Curse & Domain",
      w: "shadow",
      mode: 6,
      p: "#382048",
      s: "#e8dfc8",
      g: "#c74264",
      i: "#07050a",
      sp: 0.32,
      am: 0.52,
      al: "villain",
    },
  ];

  var PHYS_BY_ID = {};
  PHYS_CATALOG.forEach(function (it) {
    PHYS_BY_ID[it.id] = it;
  });

  function physFromWorld(w) {
    var map = {
      nature: "nature",
      blood: "blood",
      lightning: "lightning",
      wind: "wind",
      astral: "arcane",
      water: "aqua",
      ice: "beast-divine-wolf",
      flame: "flame",
      shadow: "dark-magic",
      steel: "martial",
    };
    return map[w] || "nature";
  }

  function shaderModeForPhys(ph) {
    var item = PHYS_BY_ID[ph];
    return item ? item.mode : 0;
  }

  function isRigidPhys(ph) {
    return (
      ph === "martial" ||
      ph === "assassin" ||
      ph === "katana" ||
      ph === "justice" ||
      ph === "card-magic"
    );
  }

  function resolveTheme(name, prefs) {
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
    var chPh = CHAR_PHYS[k] || CHAR_PHYS[base] || (first.length > 3 ? CHAR_PHYS[first] : null);
    var theme;

    if (sig) {
      var w2 = sig.w2 && sig.w2 !== sig.w && WORLD_DEFAULTS[sig.w2] ? sig.w2 : null;
      var autoPh = chPh ? chPh.ph : physFromWorld(sig.w);
      var autoPh2 = chPh && chPh.ph2 ? chPh.ph2 : w2 ? physFromWorld(w2) : null;
      var phDef = PHYS_BY_ID[autoPh] || PHYS_BY_ID.nature;
      theme = {
        primary: chPh ? phDef.p : sig.p,
        secondary: chPh ? phDef.s : sig.s,
        glow: chPh ? phDef.g : sig.g,
        ink: chPh ? phDef.i : sig.i,
        waveSpeed: chPh ? phDef.sp : sig.sp,
        waveAmp: chPh ? phDef.am : sig.am,
        world: sig.w,
        secondaryWorld: w2,
        physics: autoPh,
        secondaryPhysics: autoPh2,
        label: phDef.lbl + (autoPh2 && PHYS_BY_ID[autoPh2] ? " × " + PHYS_BY_ID[autoPh2].lbl : ""),
        alignment: chPh && chPh.al ? chPh.al : sig.al,
        mode: phDef.mode,
      };
    } else {
      var abText = "";
      try {
        var api = window.__codexApi || {};
        var held = typeof api.getHold === "function" ? api.getHold(clean) : [];
        if (held && held.length) {
          abText = held
            .slice(0, 8)
            .map(function (h) {
              try {
                if (typeof info === "function") {
                  var inf = info(h.k);
                  if (inf) return (inf.name || "") + " " + (inf.br && inf.br.nm ? inf.br.nm : "");
                }
              } catch (err) {}
              return h.k || "";
            })
            .join(" ");
        }
      } catch (e) {}
      var sty = look && look.style ? String(look.style).toLowerCase() : "";
      var el = look && look.element ? String(look.element).toLowerCase() : "";
      var main =
        look && look.main
          ? String(look.main).toLowerCase()
          : look && look.mainAbility
            ? String(look.mainAbility).toLowerCase()
            : "";
      var pair = worldPairFromText(main + " " + el + " " + abText + " " + k, sty);
      var world = pair.primary;
      var w2a = pair.secondary;
      var autoPhB = chPh ? chPh.ph : physFromWorld(world);
      var autoPhB2 = chPh && chPh.ph2 ? chPh.ph2 : w2a ? physFromWorld(w2a) : null;
      var wd = WORLD_DEFAULTS[world] || WORLD_DEFAULTS.astral;
      var phDefB = PHYS_BY_ID[autoPhB] || PHYS_BY_ID.nature;
      var c1 = look && look.c1 ? normHex(look.c1, "") : "";
      var c2 = look && look.c2 ? normHex(look.c2, "") : "";
      var hue = hashHue(base || clean);
      var villain =
        /\b(demon|abyss|syndicate|villain|reaper|cult|maverick|corrupt|assassin)\b/.test(
          k + " " + el,
        );
      theme = {
        primary: chPh ? phDefB.p : c1 || wd.p || hslHex(hue, villain ? 56 : 52, 46),
        secondary: chPh ? phDefB.s : c2 || wd.s || hslHex((hue + 26) % 360, 65, 82),
        glow: chPh ? phDefB.g : c2 || wd.g,
        ink: phDefB.i || wd.i || darkInk(c1 || wd.p),
        waveSpeed: phDefB.sp || wd.sp,
        waveAmp: phDefB.am || wd.am,
        world: world,
        secondaryWorld: w2a,
        physics: autoPhB,
        secondaryPhysics: autoPhB2,
        label:
          phDefB.lbl + (autoPhB2 && PHYS_BY_ID[autoPhB2] ? " × " + PHYS_BY_ID[autoPhB2].lbl : ""),
        alignment: chPh && chPh.al ? chPh.al : villain ? "villain" : "hero",
        mode: phDefB.mode,
      };
    }

    // Apply live Silk Studio preview / discipline state / custom color overrides
    if (prefs) {
      if (prefs.previewPhysics && PHYS_BY_ID[prefs.previewPhysics]) {
        var pv = PHYS_BY_ID[prefs.previewPhysics];
        theme.physics = pv.id;
        theme.secondaryPhysics = null;
        theme.world = pv.w;
        theme.secondaryWorld = null;
        theme.primary = pv.p;
        theme.secondary = pv.s;
        theme.glow = pv.g;
        theme.ink = pv.i;
        theme.waveSpeed = pv.sp;
        theme.waveAmp = pv.am;
        theme.alignment = pv.al;
        theme.mode = pv.mode;
        theme.label = pv.lbl;
      }
      if (prefs.altState) {
        if (theme.physics === "lightning") {
          var rl = PHYS_BY_ID["red-lightning"];
          theme.physics = rl.id;
          theme.primary = rl.p;
          theme.secondary = rl.s;
          theme.glow = rl.g;
          theme.ink = rl.i;
          theme.label = rl.lbl;
        } else if (theme.physics === "wind") {
          var gl = PHYS_BY_ID["green-wind-legendary"];
          theme.physics = gl.id;
          theme.primary = gl.p;
          theme.secondary = gl.s;
          theme.glow = gl.g;
          theme.ink = gl.i;
          theme.waveSpeed = gl.sp;
          theme.waveAmp = gl.am;
          theme.label = gl.lbl;
        } else if (theme.physics === "aqua") {
          var ag = PHYS_BY_ID["aqua-guardian"];
          theme.physics = ag.id;
          theme.primary = ag.p;
          theme.secondary = ag.s;
          theme.glow = ag.g;
          theme.label = ag.lbl;
        } else if (theme.physics === "katana") {
          var ck = PHYS_BY_ID["cursed-katana"];
          theme.physics = ck.id;
          theme.primary = ck.p;
          theme.secondary = ck.s;
          theme.glow = ck.g;
          theme.ink = ck.i;
          theme.mode = ck.mode;
          theme.label = ck.lbl;
        } else if (theme.physics === "aether") {
          theme.primary = "#8c1e34";
          theme.secondary = "#ffd6de";
          theme.glow = "#ff4d6d";
          theme.label = "Aether · Chaos Rift";
        } else if (theme.physics === "vampiric") {
          theme.glow = "#ff2e63";
          theme.primary = "#7a122e";
          theme.label = "Vampiric · Awakened";
        } else if (theme.physics === "curse" || theme.physics === "card-magic") {
          theme.label = theme.label + " · Domain";
        }
      }
      if (prefs.customColors) {
        if (prefs.customColors.primary)
          theme.primary = normHex(prefs.customColors.primary, theme.primary);
        if (prefs.customColors.secondary)
          theme.secondary = normHex(prefs.customColors.secondary, theme.secondary);
        if (prefs.customColors.glow) theme.glow = normHex(prefs.customColors.glow, theme.glow);
      }
      theme.balance =
        typeof prefs.balance === "number" ? Math.max(-1, Math.min(1, prefs.balance)) : 0;
      theme.altState = !!prefs.altState;
    } else {
      theme.balance = 0;
      theme.altState = false;
    }
    return theme;
  }

  /* Ability-specific corner SVG geometry — genuinely distinct per discipline */
  function cornerSVG(phys, world, p, s, g) {
    if (phys === "martial" || phys === "katana" || phys === "cursed-katana") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-bracket" d="M8 58 L8 10 L58 10" stroke="' +
        s +
        '" stroke-width="2" stroke-linecap="square"/>' +
        '<path d="M16 42 L16 18 L42 18" stroke="' +
        g +
        '" stroke-width="1" stroke-opacity="0.65"/>' +
        (phys === "cursed-katana"
          ? '<path class="cxsk-arc" d="M12 12 L48 48 M28 12 L12 28" stroke="' +
            g +
            '" stroke-width="1.2" stroke-opacity="0.72"/>'
          : '<line x1="8" y1="10" x2="26" y2="28" stroke="' +
            s +
            '" stroke-width="1" stroke-opacity="0.45"/>') +
        "</svg>"
      );
    }
    if (phys === "assassin") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-bracket" d="M10 50 L10 10 L50 10" stroke="' +
        s +
        '" stroke-width="1.6"/>' +
        '<path d="M10 24 L24 10" stroke="' +
        g +
        '" stroke-width="1.4" stroke-opacity="0.88"/>' +
        '<path class="cxsk-arc" d="M18 32 L32 18 L42 28 L28 42 Z" stroke="' +
        s +
        '" stroke-width="0.9" stroke-opacity="0.45"/>' +
        "</svg>"
      );
    }
    if (phys === "justice") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path d="M8 70 L8 8 L70 8" stroke="' +
        s +
        '" stroke-width="1.8"/>' +
        '<path d="M15 62 L15 15 L62 15" stroke="' +
        g +
        '" stroke-width="1.2" stroke-opacity="0.82"/>' +
        '<circle class="cxsk-spin" cx="28" cy="28" r="10" stroke="' +
        g +
        '" stroke-width="1" stroke-dasharray="3 3"/>' +
        '<rect x="25" y="25" width="6" height="6" transform="rotate(45 28 28)" fill="' +
        s +
        '" fill-opacity="0.75"/>' +
        "</svg>"
      );
    }
    if (phys === "curse") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<g class="cxsk-talisman">' +
        '<rect x="14" y="6" width="18" height="44" rx="2" fill="' +
        s +
        '" fill-opacity="0.86" stroke="' +
        p +
        '" stroke-width="1.4"/>' +
        '<path d="M23 14 V42 M18 22 H28 M19 32 H27" stroke="' +
        p +
        '" stroke-width="1.3"/>' +
        '<circle cx="23" cy="27" r="3" stroke="' +
        g +
        '" stroke-width="1"/>' +
        "</g>" +
        '<path d="M4 12 C 26 24, 52 10, 84 6" stroke="' +
        p +
        '" stroke-width="1.6" stroke-dasharray="5 3"/>' +
        "</svg>"
      );
    }
    if (phys === "card-magic") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<rect x="8" y="8" width="44" height="58" rx="4" stroke="' +
        g +
        '" stroke-width="1.4" stroke-opacity="0.72"/>' +
        '<path d="M30 22 L38 36 L30 50 L22 36 Z" fill="' +
        p +
        '" fill-opacity="0.58" stroke="' +
        s +
        '" stroke-width="1"/>' +
        "</svg>"
      );
    }
    if (phys === "aqua" || phys === "aqua-guardian" || world === "water") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<circle class="cxsk-bloom" cx="28" cy="28" r="18" stroke="' +
        s +
        '" stroke-width="1.2" stroke-opacity="0.62"/>' +
        '<circle class="cxsk-bloom" cx="28" cy="28" r="30" stroke="' +
        g +
        '" stroke-width="0.9" stroke-opacity="0.4" stroke-dasharray="6 5"/>' +
        '<path class="cxsk-leaf" d="M6 68 Q 24 52, 46 66 T 88 60" stroke="' +
        s +
        '" stroke-width="1.2" stroke-opacity="0.55"/>' +
        "</svg>"
      );
    }
    if (phys === "green-wind-legendary") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<g class="cxsk-spin">' +
        '<circle cx="30" cy="30" r="20" stroke="' +
        g +
        '" stroke-width="1.3" stroke-dasharray="14 8" stroke-opacity="0.75"/>' +
        '<circle cx="30" cy="30" r="11" stroke="' +
        s +
        '" stroke-width="1" stroke-dasharray="6 5" stroke-opacity="0.8"/>' +
        "</g>" +
        '<path class="cxsk-arc" d="M4 72 C 26 52, 54 34, 98 10" stroke="' +
        s +
        '" stroke-width="1.5" stroke-linecap="round"/>' +
        "</svg>"
      );
    }
    if (phys === "blood") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path class="cxsk-leaf" d="M22 10 C 38 30, 38 48, 22 60 C 6 48, 6 30, 22 10 Z" fill="' +
        p +
        '" fill-opacity="0.76" stroke="' +
        s +
        '" stroke-width="1" stroke-opacity="0.65"/>' +
        '<path class="cxsk-arc" d="M10 10 C 28 18, 48 18, 70 8" stroke="' +
        g +
        '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle class="cxsk-bloom" cx="46" cy="24" r="3.4" fill="' +
        g +
        '" fill-opacity="0.85"/>' +
        "</svg>"
      );
    }
    if (phys === "vampiric") {
      return (
        '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
        '<path d="M6 86 C 18 52, 42 26, 86 10" stroke="' +
        s +
        '" stroke-width="1.2" stroke-opacity="0.65"/>' +
        '<path class="cxsk-leaf" d="M28 50 L18 42 L34 40 Z M50 28 L42 18 L58 22 Z" fill="' +
        g +
        '" fill-opacity="0.75"/>' +
        '<circle class="cxsk-bloom" cx="26" cy="26" r="6" fill="' +
        p +
        '" stroke="' +
        s +
        '" stroke-width="1"/>' +
        "</svg>"
      );
    }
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
        '<circle cx="0" cy="0" r="2.8" fill="#ffe694"/></g></svg>'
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
        '" fill-opacity="0.85"/></svg>'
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
        '" stroke-width="1" stroke-opacity="0.65"/></svg>'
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
        '" fill-opacity="0.75"/></svg>'
      );
    }
    return (
      '<svg viewBox="0 0 110 110" fill="none" aria-hidden="true">' +
      '<circle class="cxsk-spin" cx="30" cy="30" r="20" stroke="' +
      s +
      '" stroke-width="1.2" stroke-opacity="0.58" stroke-dasharray="10 5"/>' +
      '<path class="cxsk-leaf" d="M30 4 L34 26 L56 30 L34 34 L30 56 L26 34 L4 30 L26 26 Z" fill="' +
      s +
      '" fill-opacity="0.34" stroke="' +
      g +
      '" stroke-width="0.9"/>' +
      '<path class="cxsk-arc" d="M52 52 L90 90" stroke="' +
      p +
      '" stroke-width="1" stroke-opacity="0.38" stroke-dasharray="2 5"/></svg>'
    );
  }

  /* 2D WebGL ability-physics ribbon shader (9 distinct modes: silk, blood, wind, storm, aqua, flame, mist, architectural, aether) */
  var VERT =
    "attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=a_pos*0.5+0.5;gl_Position=vec4(a_pos,0.0,1.0);}";
  var FRAG =
    "precision mediump float;varying vec2 v_uv;" +
    "uniform float u_time,u_side,u_speed,u_amp,u_vil,u_mode,u_chaos;" +
    "uniform vec3 u_p,u_s,u_g;" +
    "float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);" +
    "return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}" +
    "float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<3;i++){v+=a*nz(p);p*=2.03;a*=0.48;}return v;}" +
    "void main(){" +
    "float u=u_side<0.5?v_uv.x:1.0-v_uv.x;float v=v_uv.y;float t=u_time*u_speed;" +
    "float ef=smoothstep(0.0,0.08,v)*smoothstep(1.0,0.92,v);" +
    "vec3 c=u_p;float a=0.0;" +
    "if(u_mode>0.5 && u_mode<1.5){" + // 1: Blood — viscous curl, lub-dub heartbeat, meniscus rim
    "float b1=exp(-pow(fract(u_time*0.72)*3.4-0.38,2.0)*6.0);" +
    "float b2=exp(-pow(fract(u_time*0.72)*3.4-1.02,2.0)*8.0)*0.62;" +
    "float pulse=b1+b2;" +
    "vec2 w=vec2(u*2.6+t*0.18,v*2.8-t*0.24);" +
    "float curl=fbm(w+vec2(fbm(w*1.3),fbm(w*1.3+3.2))*0.85);" +
    "float eA=0.44+(curl-0.5)*0.42*u_amp+pulse*0.08;" +
    "float body=1.0-smoothstep(eA-0.22,eA+0.12,u);" +
    "float men=smoothstep(eA-0.08,eA-0.01,u)*(1.0-smoothstep(eA-0.01,eA+0.06,u));" +
    "c=mix(u_p*0.65,u_p*1.15,curl)+u_s*(men*0.62)+u_g*(men*0.42+pulse*body*0.18);" +
    "a=clamp(body*0.66*ef*(1.0-smoothstep(0.78,1.0,u)),0.0,0.78);" +
    "}else if(u_mode>1.5 && u_mode<2.5){" + // 2: Wind — advected slipstream ribbons
    "float gust=0.55+0.45*sin(t*0.65);" +
    "float s1=fbm(vec2(v*6.2-t*2.1,u*2.2));" +
    "float wave=sin(v*7.5-t*2.6+u*3.0)*0.1*gust*u_amp;" +
    "float edge=0.5+wave+(s1-0.5)*0.22;" +
    "float band=1.0-smoothstep(edge-0.36,edge+0.18,u);" +
    "float crest=smoothstep(edge-0.12,edge-0.01,u)*(1.0-smoothstep(edge-0.01,edge+0.09,u));" +
    "float streaks=pow(max(0.0,sin(v*18.0-t*3.8+s1*4.0)),4.0)*(1.0-u);" +
    "c=mix(u_p,u_s,0.35*s1+0.35*crest)+u_g*(crest*0.5+streaks*0.32);" +
    "a=clamp((band*0.42+streaks*0.26)*ef*(1.0-smoothstep(0.74,1.0,u)),0.0,0.68);" +
    "}else if(u_mode>2.5 && u_mode<3.5){" + // 3: Storm / Lightning cloud mass
    "float cl=fbm(vec2(v*3.4-t*0.28,u*3.2+t*0.12));" +
    "float cl2=fbm(vec2(v*6.8-t*0.5,u*5.4));" +
    "float m=smoothstep(0.28,0.85,cl*0.72+cl2*0.28);" +
    "c=mix(u_p*0.45,u_g*0.9,m*0.48)+u_s*pow(cl2,3.0)*0.24;" +
    "a=clamp(m*(1.0-smoothstep(0.18,0.92,u))*ef*0.56,0.0,0.6);" +
    "}else if(u_mode>3.5 && u_mode<4.5){" + // 4: Aqua — standing tide & caustic webbing
    "float tide=sin(v*4.2-t*0.95)*0.11+sin(v*8.0+t*0.7)*0.04;" +
    "float e=0.52+tide*u_amp;" +
    "float body=1.0-smoothstep(e-0.32,e+0.2,u);" +
    "float caus=abs(fbm(vec2(v*7.0-t*0.45,u*5.5+t*0.32))-0.5);" +
    "float web=1.0-smoothstep(0.0,0.09,caus);" +
    "float foam=smoothstep(e-0.09,e,u)*(1.0-smoothstep(e,e+0.07,u));" +
    "c=mix(u_p,u_g,0.35*web)+u_s*(foam*0.65+web*0.2);" +
    "a=clamp((body*0.48+web*0.18*body)*ef*(1.0-smoothstep(0.78,1.0,u)),0.0,0.66);" +
    "}else if(u_mode>4.5 && u_mode<5.5){" + // 5: Flame — buoyant curling billows
    "float w1=fbm(vec2(u*4.2,v*5.2-t*1.65));" +
    "float w2=fbm(vec2(u*7.6+w1*1.4,v*9.5-t*2.4));" +
    "float tongue=(1.0-smoothstep(0.15,0.64+w1*0.28*u_amp,u));" +
    "float core=pow(clamp(w1*0.6+w2*0.4,0.0,1.0),1.4)*tongue;" +
    "c=mix(u_p,u_g,core)+u_s*pow(core,2.2)*0.7;" +
    "a=clamp(tongue*(0.42+0.36*w2)*ef*(1.0-smoothstep(0.76,1.0,u)),0.0,0.72);" +
    "}else if(u_mode>5.5 && u_mode<6.5){" + // 6: Dark Magic / Vampiric / Curse — slow mist/miasma creep
    "float m1=fbm(vec2(u*2.8+t*0.16,v*3.6-t*0.22));" +
    "float m2=fbm(vec2(u*5.0-m1*0.9,v*5.2+t*0.12));" +
    "float creep=(1.0-smoothstep(0.08,0.68,u))*smoothstep(0.18,0.88,m1*0.6+m2*0.4);" +
    "float rim=smoothstep(0.32,0.55,m2)*creep;" +
    "c=mix(u_p*0.7,u_g,rim*0.58)+u_s*pow(rim,2.4)*0.3;" +
    "a=clamp(creep*0.68*ef,0.0,0.7);" +
    "}else if(u_mode>6.5 && u_mode<7.5){" + // 7: Architectural / Martial / Justice / Katana / Assassin (zero flag wave!)
    "float sweep=exp(-pow(fract(v-u_time*0.14)*2.8-1.4,2.0)*28.0);" +
    "float rail=smoothstep(0.04,0.015,abs(u-0.06))+smoothstep(0.03,0.008,abs(u-0.14))*0.5;" +
    "float brush=fbm(vec2(v*12.0,u*3.5));" +
    "c=mix(u_p*0.72,u_s,0.28+sweep*0.5)+u_g*sweep*0.45;" +
    "a=clamp((rail*0.52+(1.0-smoothstep(0.0,0.34,u))*(0.18+0.12*brush+sweep*0.18))*ef,0.0,0.62);" +
    "}else if(u_mode>7.5){" + // 8: Aether / Order-Chaos — 1200ms morph between laminar amethyst silk and volatile crimson rift
    "float rf=mix(4.2,8.8,u_chaos);" +
    "float rn=fbm(vec2(v*mix(3.0,5.8,u_chaos)-t*mix(0.32,0.78,u_chaos),u*2.8+t*0.22));" +
    "float asy=sin(v*rf-t*mix(0.9,1.95,u_chaos)+u*2.4+rn*u_chaos*3.8);" +
    "float hm=sin(v*3.14159-t*0.65)*(1.0-u_chaos)*0.08;" +
    "float ed=0.54+hm+asy*mix(0.08,0.19,u_chaos)*smoothstep(0.0,0.78,u)*u_amp;" +
    "float sb=1.0-smoothstep(ed-0.34,ed+mix(0.24,0.12,u_chaos),u);" +
    "float ih=1.0-smoothstep(0.12+hm*0.8,0.44+u_chaos*0.1,u);" +
    "float rg=smoothstep(ed-mix(0.16,0.09,u_chaos),ed-0.01,u)*(1.0-smoothstep(ed-0.01,ed+mix(0.1,0.06,u_chaos),u));" +
    "float fr=pow(max(0.0,1.0-abs(rn-0.5)*2.0),3.0)*u_chaos*sb;" +
    "c=mix(u_p,u_s,clamp(ih*0.36+(0.5+0.5*asy)*0.28,0.0,1.0))+u_g*(rg*mix(0.58,0.92,u_chaos)+fr*0.75);" +
    "a=clamp(max(sb*0.64,ih*0.42)*ef*(1.0-smoothstep(0.78,1.0,u)),0.0,0.74);" +
    "}else{" + // 0: Silk / Nature
    "float pin=smoothstep(0.0,0.78,u);" +
    "float r=(sin(v*4.8-t*1.05+u*2.0)*0.14+sin(v*9.8-t*1.55+u*3.2)*0.055+(fbm(vec2(v*3.1-t*0.32,u*2.4+t*0.16))-0.5)*0.24)*pin*u_amp;" +
    "float eA=0.54+0.12*sin(v*3.14159)+r;float eB=0.34+0.10*sin(v*4.2+1.2)+r*1.15;" +
    "float sA=1.0-smoothstep(eA-0.34,eA+0.26,u);float sB=1.0-smoothstep(eB-0.24,eB+0.22,u);" +
    "float fold=0.5+0.5*sin(v*7.2-t*1.3+r*5.5);" +
    "float rim=smoothstep(eA-0.18,eA-0.01,u)*(1.0-smoothstep(eA-0.01,eA+0.11,u));" +
    "float rim2=smoothstep(eB-0.14,eB-0.01,u)*(1.0-smoothstep(eB-0.01,eB+0.09,u));" +
    "c=mix(u_p,u_s,clamp(fold*0.48+sB*0.24,0.0,1.0))*mix(0.88,1.06,fbm(vec2(v*5.6-t*0.18,u*3.8)));" +
    "c+=u_g*(rim*0.52+rim2*0.34)*(0.85+0.22*u_vil);" +
    "a=clamp(max(sA*0.58,sB*0.4)*ef*(1.0-smoothstep(0.76,1.0,u)),0.0,0.72);" +
    "}" +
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
      mode: gl.getUniformLocation(prog, "u_mode"),
      chaos: gl.getUniformLocation(prog, "u_chaos"),
      p: gl.getUniformLocation(prog, "u_p"),
      s: gl.getUniformLocation(prog, "u_s"),
      g: gl.getUniformLocation(prog, "u_g"),
    };
    function easeIOC(x) {
      var c = Math.max(0, Math.min(1, x));
      return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
    }
    function lerp3(a, b, k) {
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
    function snapOf(th) {
      var ch =
        th.physics === "aether"
          ? th.altState
            ? 1.0
            : 0.0
          : th.physics === "order-chaos"
            ? (1 - th.balance) * 0.5
            : 0.35;
      return {
        p: hexRgb(th.primary),
        s: hexRgb(th.secondary),
        g: hexRgb(th.glow),
        sp: th.waveSpeed,
        am: th.waveAmp,
        vil: th.alignment === "villain" ? 1 : 0,
        chaos: ch,
        mode: typeof th.mode === "number" ? th.mode : shaderModeForPhys(th.physics),
      };
    }
    var cur = snapOf(theme);
    var mFrom = cur;
    var mTo = cur;
    var mStart = 0;
    var mDur = 0;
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
    function advMorph(nowMs) {
      if (mDur <= 0) return false;
      var k = (nowMs - mStart) / mDur;
      if (k >= 1) {
        cur = mTo;
        mDur = 0;
        return false;
      }
      var e = easeIOC(k);
      cur = {
        p: lerp3(mFrom.p, mTo.p, e),
        s: lerp3(mFrom.s, mTo.s, e),
        g: lerp3(mFrom.g, mTo.g, e),
        sp: mFrom.sp + (mTo.sp - mFrom.sp) * e,
        am: mFrom.am + (mTo.am - mFrom.am) * e,
        vil: mFrom.vil + (mTo.vil - mFrom.vil) * e,
        chaos: mFrom.chaos + (mTo.chaos - mFrom.chaos) * e,
        mode: mTo.mode,
      };
      return true;
    }
    function draw() {
      gl.useProgram(prog);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.t, el);
      gl.uniform1f(u.side, side === "left" ? 0 : 1);
      gl.uniform1f(u.sp, cur.sp);
      gl.uniform1f(u.am, cur.am);
      gl.uniform1f(u.vil, cur.vil);
      gl.uniform1f(u.mode, cur.mode);
      gl.uniform1f(u.chaos, cur.chaos);
      gl.uniform3f(u.p, cur.p[0], cur.p[1], cur.p[2]);
      gl.uniform3f(u.s, cur.s[0], cur.s[1], cur.s[2]);
      gl.uniform3f(u.g, cur.g[0], cur.g[1], cur.g[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    resize();
    draw();
    return {
      resize: resize,
      isMorphing: function () {
        return mDur > 0;
      },
      setTarget: function (nextTheme, durMs) {
        var tgt = snapOf(nextTheme);
        if (!durMs || durMs <= 0 || motionOff() || typeof performance === "undefined") {
          cur = tgt;
          mFrom = tgt;
          mTo = tgt;
          mDur = 0;
          draw();
          return;
        }
        var nowMs = performance.now();
        if (mDur > 0) advMorph(nowMs);
        mFrom = {
          p: [cur.p[0], cur.p[1], cur.p[2]],
          s: [cur.s[0], cur.s[1], cur.s[2]],
          g: [cur.g[0], cur.g[1], cur.g[2]],
          sp: cur.sp,
          am: cur.am,
          vil: cur.vil,
          chaos: cur.chaos,
          mode: cur.mode,
        };
        mTo = tgt;
        mStart = nowMs;
        mDur = durMs;
      },
      step: function (dt, nowMs) {
        el += dt;
        if (mDur > 0) {
          advMorph(nowMs || (typeof performance !== "undefined" ? performance.now() : 0));
        }
        draw();
      },
      destroy: function () {
        if (buf) gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
      },
    };
  }

  /* WebGL point-sprite particle burst engine for Elizah's Blood Manipulation */
  var BB_VERT =
    "attribute vec2 a_o,a_v;attribute float a_b,a_l,a_sz,a_sd;" +
    "uniform float u_t,u_dpr;uniform vec2 u_res;" +
    "varying float v_a,v_sd;varying vec2 v_vd;" +
    "void main(){float e=u_t-a_b;float ag=e/max(0.001,a_l);" +
    "if(e<0.0||ag>=1.0){gl_Position=vec4(-2.0,-2.0,0.0,1.0);gl_PointSize=0.0;v_a=1.0;v_sd=a_sd;v_vd=vec2(0.0,1.0);return;}" +
    "float dr=mix(2.3,3.8,a_sd);float tr=(1.0-exp(-dr*e))/dr;" +
    "float asp=u_res.y>0.0?u_res.x/u_res.y:1.0;" +
    "float lub=exp(-pow((fract(u_t*0.42)-0.14)*14.0,2.0));" +
    "vec2 p=vec2(a_o.x+(a_v.x*tr)/max(0.6,asp),a_o.y+a_v.y*tr+0.14*e*e);" +
    "gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);" +
    "float sw=smoothstep(0.0,0.12,ag)*(1.0-smoothstep(0.45,1.0,ag));" +
    "gl_PointSize=clamp(a_sz*u_dpr*(0.45+0.72*sw)*(1.0+lub*0.14),0.0,64.0);" +
    "v_a=ag;v_sd=a_sd;float vl=length(a_v);v_vd=vl>0.0001?a_v/vl:vec2(0.0,1.0);}";
  var BB_FRAG =
    "precision mediump float;uniform vec3 u_p,u_s,u_g;varying float v_a,v_sd;varying vec2 v_vd;" +
    "void main(){if(v_a>=1.0)discard;vec2 p=gl_PointCoord*2.0-1.0;float r=length(p);" +
    "float d=r+sin(atan(p.y,p.x)*3.0+v_sd*12.0)*0.06+dot(p,-v_vd)*0.14*(1.0-v_a);" +
    "if(d>1.0)discard;" +
    "float core=1.0-smoothstep(0.1,0.72,d);" +
    "float rim=smoothstep(0.42,0.72,d)*(1.0-smoothstep(0.72,0.94,d));" +
    "float sp=pow(max(0.0,dot(normalize(vec2(-p.x,p.y)+0.001),normalize(vec2(-0.55,0.65)))),8.0)*smoothstep(0.28,0.62,d)*(1.0-smoothstep(0.68,0.9,d));" +
    "vec3 col=mix(u_p*0.55,u_g,core*0.35+v_sd*0.2)+u_g*rim*0.42+u_s*sp*0.85;" +
    "float al=(1.0-smoothstep(0.76,1.0,d))*smoothstep(0.0,0.08,v_a)*(1.0-smoothstep(0.48,1.0,v_a))*mix(0.68,0.88,v_sd);" +
    "gl_FragColor=vec4(col*al,al);}";

  function mkBloodBurst(canvas, theme) {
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
    function comp(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }
    var vs = comp(gl.VERTEX_SHADER, BB_VERT);
    var fs = comp(gl.FRAGMENT_SHADER, BB_FRAG);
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
    var MAX = 180;
    var STRIDE = 8;
    var pool = new Float32Array(MAX * STRIDE);
    for (var i = 0; i < MAX; i++) {
      pool[i * STRIDE + 4] = -999;
      pool[i * STRIDE + 5] = 0.001;
    }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, pool, gl.DYNAMIC_DRAW);
    function bind(nm, sz, off) {
      var loc = gl.getAttribLocation(prog, nm);
      if (loc < 0) return;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, sz, gl.FLOAT, false, STRIDE * 4, off * 4);
    }
    bind("a_o", 2, 0);
    bind("a_v", 2, 2);
    bind("a_b", 1, 4);
    bind("a_l", 1, 5);
    bind("a_sz", 1, 6);
    bind("a_sd", 1, 7);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var u = {
      t: gl.getUniformLocation(prog, "u_t"),
      dpr: gl.getUniformLocation(prog, "u_dpr"),
      res: gl.getUniformLocation(prog, "u_res"),
      p: gl.getUniformLocation(prog, "u_p"),
      s: gl.getUniformLocation(prog, "u_s"),
      g: gl.getUniformLocation(prog, "u_g"),
    };
    var pr = hexRgb(theme.primary);
    var sr = hexRgb(theme.secondary);
    var gr = hexRgb(theme.glow);
    var el = 0;
    var dpr = 1;
    var w = 2;
    var h = 2;
    var curIdx = 0;
    var dirty = true;
    var nextAmb = 1.6;
    function resize() {
      var r = canvas.getBoundingClientRect();
      var light =
        window.innerWidth < 768 ||
        (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      dpr = Math.min(light ? 1.15 : 1.5, window.devicePixelRatio || 1);
      w = Math.max(2, Math.round(r.width * dpr));
      h = Math.max(2, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    }
    function burst(nx, ny, cnt, pwr) {
      var ox = Math.max(0.02, Math.min(0.98, nx));
      var oy = Math.max(0.02, Math.min(0.98, ny));
      var lobe = Math.random() * Math.PI * 2;
      var k = Math.min(MAX, cnt || 42);
      var pw = pwr || 1;
      for (var j = 0; j < k; j++) {
        var b = curIdx * STRIDE;
        var spray = Math.random() < 0.35;
        var ang = spray ? lobe + (Math.random() - 0.5) * 1.4 : Math.random() * Math.PI * 2;
        var spd = (spray ? 0.24 + Math.random() * 0.32 : 0.08 + Math.random() * 0.2) * pw;
        pool[b] = ox;
        pool[b + 1] = oy;
        pool[b + 2] = Math.cos(ang) * spd;
        pool[b + 3] = Math.sin(ang) * spd;
        pool[b + 4] = el;
        pool[b + 5] = spray ? 0.65 + Math.random() * 0.55 : 0.95 + Math.random() * 0.85;
        pool[b + 6] = spray ? 4.5 + Math.random() * 7.5 : 10 + Math.random() * 14;
        pool[b + 7] = Math.random();
        curIdx = (curIdx + 1) % MAX;
      }
      dirty = true;
    }
    function draw() {
      gl.useProgram(prog);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (dirty) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, pool);
        dirty = false;
      }
      gl.uniform1f(u.t, el);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform2f(u.res, w, h);
      gl.uniform3f(u.p, pr[0], pr[1], pr[2]);
      gl.uniform3f(u.s, sr[0], sr[1], sr[2]);
      gl.uniform3f(u.g, gr[0], gr[1], gr[2]);
      gl.drawArrays(gl.POINTS, 0, MAX);
    }
    resize();
    if (!motionOff()) burst(0.09, 0.34, 34, 0.8);
    draw();
    return {
      resize: resize,
      trigger: function (nx, ny) {
        if (motionOff()) return;
        burst(nx, ny, 44, 1.0);
      },
      step: function (dt) {
        el += dt;
        if (el >= nextAmb) {
          var left = Math.random() < 0.5;
          burst(
            left ? 0.06 + Math.random() * 0.08 : 0.86 + Math.random() * 0.08,
            0.14 + Math.random() * 0.68,
            30,
            0.72,
          );
          nextAmb = el + 2.8 + Math.random() * 2.2;
        }
        draw();
      },
      destroy: function () {
        if (buf) gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
      },
    };
  }

  /* Ability-specific 2D world engine (distinct particles, midpoint-displacement arcs, anticipation, shockwaves, droplets, plumb-line motes, inward siphon, scan sweeps) */
  function createWorldEngine(bgCanvas, fgCanvas, theme, onBorderSettle) {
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
      var light =
        window.innerWidth < 768 ||
        (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
      var dpr = Math.min(light ? 1.15 : 1.5, window.devicePixelRatio || 1);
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

    var ph = theme.physics || "nature";
    var ph2 = theme.secondaryPhysics || null;
    var isPhys = function (id) {
      return ph === id || ph2 === id;
    };

    var isNat = ph === "nature";
    var isBlood = ph === "blood";
    var isVamp = ph === "vampiric";
    var isDark = isPhys("dark-magic") || ph === "curse";
    var isLight = ph === "lightning" || ph === "red-lightning";
    var isRedLight = ph === "red-lightning";
    var isWind = ph === "wind" || ph === "green-wind-legendary";
    var isSovWind = ph === "green-wind-legendary";
    var isWater = ph === "aqua" || ph === "aqua-guardian";
    var isAquaGuard = ph === "aqua-guardian";
    var isJustice = ph === "justice";
    var isBlade =
      isPhys("martial") || isPhys("assassin") || isPhys("katana") || isPhys("cursed-katana");
    var isAssassin = isPhys("assassin");
    var isCursedBlade = isPhys("cursed-katana");
    var isFlame =
      ph === "flame" || ph === "dragons-flame" || ph === "draconic-flame" || ph === "blue-flame";
    var isBlueFlame = ph === "blue-flame";
    var isAstral =
      ph === "aether" || ph === "arcane" || ph === "order-chaos" || ph === "beast-divine-wolf";

    var leaves = [];
    var blooms = [];
    var motes = [];
    var bolts = [];
    var ripples = [];
    var droplets = [];
    var shears = [];
    var nextBolt = isRedLight ? 2.4 : 2.0;
    var anticipation = 0; // inward ember pull-in for red lightning
    var shockR = -1;
    var shockA = 0;
    var verdictR = -1;
    var verdictTimer = 6.5;
    var scanY = -1;
    var scanTimer = 4.5;

    var leafCount = isNat ? 20 : isSovWind ? 16 : isWind ? 11 : 0;
    for (var i = 0; i < leafCount; i++) {
      leaves.push({
        x: Math.random(),
        y: Math.random(),
        sz: isNat ? 8 + Math.random() * 11 : 6 + Math.random() * 7,
        vy: isWind ? 0.012 + Math.random() * 0.014 : 0.018 + Math.random() * 0.024,
        vx: (isWind ? (isSovWind ? 0.09 : 0.055) : 0.01) + Math.random() * 0.02,
        swayA: 0.016 + Math.random() * 0.024,
        swayF: 0.7 + Math.random() * 0.85,
        rot: Math.random() * Math.PI * 2,
        rotSp: (Math.random() - 0.5) * 1.1,
        ph: Math.random() * Math.PI * 2,
        fg: i % 4 === 0,
        tone: i % 3 === 0 ? 1 : 0,
      });
    }

    var bloomCount = isNat ? 8 : 0;
    for (var b = 0; b < bloomCount; b++) {
      var leftSide = b % 2 === 0;
      blooms.push({
        x: leftSide ? 0.04 + Math.random() * 0.14 : 0.82 + Math.random() * 0.14,
        y: 0.08 + Math.random() * 0.82,
        sz: 9 + Math.random() * 10,
        ph: Math.random() * Math.PI * 2,
        sp: 0.35 + Math.random() * 0.25,
        rot: Math.random() * Math.PI * 2,
      });
    }

    if (isBlood) {
      for (var d = 0; d < 16; d++) {
        var sideL = d % 2 === 0;
        droplets.push({
          x: sideL ? 0.03 + Math.random() * 0.11 : 0.86 + Math.random() * 0.11,
          y: Math.random(),
          r: 2.5 + Math.random() * 4.5,
          vy: (Math.random() < 0.7 ? 1 : -0.35) * (0.014 + Math.random() * 0.02),
          ph: d * 1.2,
          sideL: sideL,
        });
      }
    }

    if (isSovWind) {
      for (var sh = 0; sh < 4; sh++) {
        shears.push({
          y: 0.15 + sh * 0.22,
          x: Math.random(),
          sp: 0.36 + Math.random() * 0.22,
          len: 80 + Math.random() * 65,
        });
      }
    }

    var moteCount = isBlade
      ? 10
      : isJustice
        ? 18
        : isAstral
          ? 28
          : isLight
            ? 22
            : isFlame
              ? 26
              : 18;
    for (var m = 0; m < moteCount; m++) {
      motes.push({
        x: Math.random(),
        y: Math.random(),
        r: isBlueFlame
          ? 1.0 + Math.random() * 1.6
          : isJustice
            ? 1.6 + Math.random() * 2.0
            : 1.1 + Math.random() * 2.3,
        vy: isJustice
          ? 0.016 + Math.random() * 0.018
          : isFlame
            ? -(0.032 + Math.random() * 0.045)
            : isNat
              ? -(0.008 + Math.random() * 0.014)
              : (Math.random() - 0.5) * 0.018,
        vx: isJustice ? 0 : isBlueFlame ? 0 : (Math.random() - 0.5) * 0.015,
        ph: m * 1.37,
        alt: m % 3 === 0,
        fg: m % 5 === 0,
      });
    }

    function midpointArc(a, b, depth, disp) {
      if (depth <= 0) return [a, b];
      var mx = (a.x + b.x) * 0.5 + (Math.random() - 0.5) * disp;
      var my = (a.y + b.y) * 0.5 + (Math.random() - 0.5) * disp * 0.55;
      var mid = { x: mx, y: my };
      var l = midpointArc(a, mid, depth - 1, disp * 0.56);
      var r = midpointArc(mid, b, depth - 1, disp * 0.56);
      return l.slice(0, -1).concat(r);
    }

    function spawnBolt() {
      var left = Math.random() < 0.5;
      var start = { x: left ? 0.01 : 0.99, y: 0.06 + Math.random() * 0.25 };
      var end = {
        x: left ? 0.14 + Math.random() * 0.08 : 0.78 + Math.random() * 0.08,
        y: 0.55 + Math.random() * 0.35,
      };
      var pts = midpointArc(start, end, isRedLight ? 4 : 3, isRedLight ? 0.095 : 0.075);
      var branches = [];
      var bCount = isRedLight ? 2 : 1;
      for (var k = 0; k < bCount; k++) {
        var bp = pts[2 + Math.floor(Math.random() * Math.max(1, pts.length - 4))];
        var bend = {
          x: bp.x + (left ? 0.05 : -0.05) + (Math.random() - 0.5) * 0.05,
          y: bp.y + 0.09 + Math.random() * 0.1,
        };
        branches.push(midpointArc(bp, bend, 2, 0.04));
      }
      bolts.push({
        pts: pts,
        branches: branches,
        age: 0,
        life: isRedLight ? 0.58 : 0.42, // 1-frame snap-in + exponential afterglow fade
      });
      if (isRedLight) {
        shockR = 14;
        shockA = 0.52;
        if (typeof onBorderSettle === "function") onBorderSettle();
      }
    }

    function drawLeaf(ctx, x, y, sz, rot, color, alpha) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.quadraticCurveTo(sz * 0.72, -sz * 0.15, 0, sz);
      ctx.quadraticCurveTo(-sz * 0.72, -sz * 0.15, 0, -sz);
      ctx.fill();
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
      time += dt * Math.max(0.25, theme.waveSpeed);
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;
      bCtx.clearRect(0, 0, w, h);
      if (fCtx) fCtx.clearRect(0, 0, w, h);

      // 1. Living blooms (Nature)
      for (var bi = 0; bi < blooms.length; bi++) {
        var bl = blooms[bi];
        var breathe = 0.5 + 0.5 * Math.sin(time * bl.sp + bl.ph);
        drawBloom(
          bi % 3 === 0 && fCtx ? fCtx : bCtx,
          bl.x * w + Math.sin(time * 0.35 + bl.ph) * 6 + px * 0.4,
          bl.y * h + Math.cos(time * 0.28 + bl.ph) * 5 + py * 0.4,
          bl.sz,
          breathe,
          bl.rot + Math.sin(time * 0.25 + bl.ph) * 0.2,
          (bi % 3 === 0 ? 0.24 : 0.42) * (0.65 + 0.35 * breathe),
        );
      }

      // 2. Blood coalescing viscous droplets + meniscus rim sheen
      if (isBlood) {
        var hb = Math.pow(Math.max(0, Math.sin(time * 2.1)), 6);
        for (var di = 0; di < droplets.length; di++) {
          var dr = droplets[di];
          dr.y += dr.vy * dt * (1 - 0.35 * hb);
          if (dr.y > 1.06) dr.y = -0.05;
          if (dr.y < -0.06) dr.y = 1.04;
          var dx = dr.x * w + Math.sin(time * 0.5 + dr.ph) * 4 + px * 0.4;
          var dy = dr.y * h;
          bCtx.save();
          bCtx.fillStyle = theme.primary;
          bCtx.globalAlpha = 0.52 + hb * 0.2;
          bCtx.beginPath();
          bCtx.arc(dx, dy, dr.r * (1 + hb * 0.14), 0, Math.PI * 2);
          bCtx.fill();
          bCtx.strokeStyle = theme.secondary;
          bCtx.globalAlpha = 0.45;
          bCtx.lineWidth = 0.9;
          bCtx.beginPath();
          bCtx.arc(dx - dr.r * 0.2, dy - dr.r * 0.2, dr.r * 0.6, Math.PI * 1.1, Math.PI * 1.85);
          bCtx.stroke();
          bCtx.restore();
        }
      }

      // 3. Wind slipstream lines & Sovereign Gale crescent wind-shears
      if (isWind) {
        bCtx.save();
        bCtx.strokeStyle = theme.secondary;
        bCtx.lineCap = "round";
        for (var ws = 0; ws < 5; ws++) {
          var baseY = (0.14 + ws * 0.18) * h;
          bCtx.globalAlpha = (isSovWind ? 0.16 : 0.12) + 0.06 * Math.sin(time * 0.8 + ws);
          bCtx.lineWidth = isSovWind ? 1.8 : 1.3;
          bCtx.beginPath();
          for (var sx = 0; sx <= w; sx += 28) {
            var wy = baseY + Math.sin(sx * 0.008 - time * 1.9 + ws * 1.3) * 16;
            if (sx === 0) bCtx.moveTo(sx, wy);
            else bCtx.lineTo(sx, wy);
          }
          bCtx.stroke();
        }
        bCtx.restore();
        if (isSovWind) {
          for (var shi = 0; shi < shears.length; shi++) {
            var sr = shears[shi];
            sr.x += sr.sp * dt;
            if (sr.x > 1.2) sr.x = -0.2;
            var shx = sr.x * w;
            var shy = sr.y * h;
            bCtx.save();
            bCtx.strokeStyle = theme.glow;
            bCtx.globalAlpha = 0.36;
            bCtx.lineWidth = 2.2;
            bCtx.beginPath();
            bCtx.moveTo(shx - sr.len, shy + 10);
            bCtx.quadraticCurveTo(shx - sr.len * 0.3, shy - 12, shx, shy + 4);
            bCtx.stroke();
            bCtx.restore();
          }
        }
      }

      // 4. Water / Aqua Guardian concentric ward rings
      if (isWater) {
        if (
          ripples.length < (isAquaGuard ? 6 : 4) &&
          Math.random() < dt * (isAquaGuard ? 0.9 : 0.6)
        ) {
          ripples.push({
            x:
              isAquaGuard && Math.random() < 0.5
                ? Math.random() < 0.5
                  ? 0.08
                  : 0.92
                : 0.08 + Math.random() * 0.84,
            y: 0.14 + Math.random() * 0.72,
            r: 4,
            max: isAquaGuard ? 110 : 68,
          });
        }
        bCtx.save();
        for (var ri = ripples.length - 1; ri >= 0; ri--) {
          var rp = ripples[ri];
          rp.r += dt * (isAquaGuard ? 36 : 24);
          if (rp.r >= rp.max) {
            ripples.splice(ri, 1);
            continue;
          }
          bCtx.strokeStyle = isAquaGuard ? theme.glow : theme.secondary;
          bCtx.lineWidth = isAquaGuard ? 1.5 : 1.1;
          bCtx.globalAlpha = (1 - rp.r / rp.max) * 0.32;
          bCtx.beginPath();
          bCtx.arc(rp.x * w, rp.y * h, rp.r, 0, Math.PI * 2);
          bCtx.stroke();
        }
        bCtx.restore();
      }

      // 5. Divine Justice verdict seal pulse (rare calm gold ring)
      if (isJustice) {
        verdictTimer -= dt;
        if (verdictTimer <= 0) {
          verdictR = 16;
          verdictTimer = 7.5 + Math.random() * 3.0;
        }
        if (verdictR >= 0) {
          verdictR += dt * 110;
          if (verdictR > Math.max(w, h) * 0.45) verdictR = -1;
          else {
            bCtx.save();
            bCtx.strokeStyle = theme.glow;
            bCtx.lineWidth = 1.6;
            bCtx.globalAlpha = (1 - verdictR / (Math.max(w, h) * 0.45)) * 0.36;
            bCtx.beginPath();
            bCtx.arc(w * 0.5, h * 0.22, verdictR, 0, Math.PI * 2);
            bCtx.stroke();
            bCtx.restore();
          }
        }
      }

      // 6. Assassin Eagle Vision one-shot hairline scan sweep
      if (isAssassin) {
        scanTimer -= dt;
        if (scanTimer <= 0) {
          scanY = 0;
          scanTimer = 6.5 + Math.random() * 3.5;
        }
        if (scanY >= 0) {
          scanY += dt * h * 0.45;
          if (scanY > h) scanY = -1;
          else {
            bCtx.save();
            var grad = bCtx.createLinearGradient(0, scanY - 26, 0, scanY + 2);
            grad.addColorStop(0, "transparent");
            grad.addColorStop(1, theme.glow);
            bCtx.globalAlpha = 0.26;
            bCtx.fillStyle = grad;
            bCtx.fillRect(0, scanY - 26, w, 28);
            bCtx.strokeStyle = theme.secondary;
            bCtx.globalAlpha = 0.45;
            bCtx.lineWidth = 1;
            bCtx.beginPath();
            bCtx.moveTo(0, scanY);
            bCtx.lineTo(w, scanY);
            bCtx.stroke();
            bCtx.restore();
          }
        }
      }

      // 7. Lightning & Red Lightning: quiet calm, anticipation pull-in, 1-frame snap + exponential fade + shockwave
      if (isLight) {
        nextBolt -= dt;
        if (isRedLight && nextBolt > 0 && nextBolt < 0.38) {
          anticipation = 1 - nextBolt / 0.38;
        } else {
          anticipation *= 0.85;
        }
        if (nextBolt <= 0 && bolts.length < 2) {
          spawnBolt();
          nextBolt = isRedLight ? 3.2 + Math.random() * 2.8 : 2.6 + Math.random() * 3.2;
        }
        for (var li = bolts.length - 1; li >= 0; li--) {
          var bt = bolts[li];
          bt.age += dt;
          if (bt.age >= bt.life) {
            bolts.splice(li, 1);
            continue;
          }
          var fade = Math.exp(-(bt.age / bt.life) * 3.6);
          drawPolyline(bCtx, bt.pts, theme.glow, isRedLight ? 7.5 : 5.5, fade * 0.36);
          drawPolyline(bCtx, bt.pts, theme.secondary, isRedLight ? 2.2 : 1.8, fade * 0.92);
          for (var bri = 0; bri < bt.branches.length; bri++) {
            drawPolyline(bCtx, bt.branches[bri], theme.glow, 3.8, fade * 0.28);
            drawPolyline(bCtx, bt.branches[bri], theme.secondary, 1.2, fade * 0.72);
          }
        }
        if (shockR >= 0) {
          shockR += dt * 320;
          shockA *= 0.9;
          if (shockA < 0.02 || shockR > w * 0.6) shockR = -1;
          else {
            bCtx.save();
            bCtx.strokeStyle = theme.glow;
            bCtx.lineWidth = 2;
            bCtx.globalAlpha = shockA;
            bCtx.beginPath();
            bCtx.arc(w * 0.14, h * 0.22, shockR, 0, Math.PI * 2);
            bCtx.stroke();
            bCtx.restore();
          }
        }
      }

      // 8. Swaying leaves (Nature / Wind)
      for (var i2 = 0; i2 < leaves.length; i2++) {
        var lf = leaves[i2];
        lf.ph += dt * lf.swayF;
        lf.y += lf.vy * dt * (isWind ? 0.5 : 0.9);
        lf.x += (lf.vx * (isWind ? 1 : 0.3) + Math.sin(lf.ph) * lf.swayA) * dt;
        lf.rot += (lf.rotSp * 0.4 + Math.cos(lf.ph * 1.2) * 0.65) * dt;
        if (lf.y > 1.08) {
          lf.y = -0.06;
          lf.x = Math.random();
        }
        if (lf.x > 1.08) lf.x = -0.06;
        if (lf.x < -0.08) lf.x = 1.06;
        drawLeaf(
          lf.fg && fCtx ? fCtx : bCtx,
          lf.x * w + px * (lf.fg ? 1.0 : 0.5),
          lf.y * h + py * (lf.fg ? 1.0 : 0.5),
          lf.sz,
          lf.rot,
          lf.tone ? theme.glow : theme.primary,
          lf.fg ? 0.22 : 0.42,
        );
      }

      // 9. Physics-aware motes (inward siphon for dark/vamp/curse, pull-in for red-lightning, vertical plumb-line for justice)
      for (var mi = 0; mi < motes.length; mi++) {
        var mt = motes[mi];
        mt.ph += dt * (isLight ? 1.5 : 0.9);
        if (isDark || isVamp || (isRedLight && anticipation > 0.1)) {
          var gx = mt.x < 0.5 ? 0.04 : 0.96;
          var gy = mt.y < 0.5 ? 0.08 : 0.92;
          var pull = isRedLight ? anticipation * 0.45 : 0.08;
          mt.x += (gx - mt.x) * dt * pull;
          mt.y += (gy - mt.y) * dt * pull;
          if (Math.abs(mt.x - gx) < 0.04 && Math.abs(mt.y - gy) < 0.06) {
            mt.x = 0.2 + Math.random() * 0.6;
            mt.y = 0.1 + Math.random() * 0.8;
          }
        } else {
          mt.y += mt.vy * dt;
          mt.x += (mt.vx + (isJustice || isBlueFlame ? 0 : Math.sin(mt.ph) * 0.008)) * dt;
        }
        if (mt.y > 1.05) mt.y = -0.05;
        if (mt.y < -0.05) mt.y = 1.05;
        if (mt.x > 1.05) mt.x = -0.05;
        if (mt.x < -0.05) mt.x = 1.05;
        var ctxM = mt.fg && fCtx ? fCtx : bCtx;
        var ma = (mt.fg ? 0.26 : 0.46) * (0.45 + 0.55 * Math.sin(mt.ph * 1.3));
        var mx = mt.x * w + px * (mt.fg ? 1.1 : 0.55);
        var my = mt.y * h + py * (mt.fg ? 1.1 : 0.55);
        ctxM.save();
        ctxM.globalAlpha = ma;
        ctxM.fillStyle = mt.alt ? theme.glow : theme.secondary;
        if (isAstral) {
          ctxM.translate(mx, my);
          ctxM.rotate(mt.ph * 0.25);
          ctxM.beginPath();
          var sr2 = mt.r * 1.6;
          ctxM.moveTo(0, -sr2);
          ctxM.lineTo(sr2 * 0.28, -sr2 * 0.28);
          ctxM.lineTo(sr2, 0);
          ctxM.lineTo(sr2 * 0.28, sr2 * 0.28);
          ctxM.lineTo(0, sr2);
          ctxM.lineTo(-sr2 * 0.28, sr2 * 0.28);
          ctxM.lineTo(-sr2, 0);
          ctxM.lineTo(-sr2 * 0.28, -sr2 * 0.28);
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

  /* ---------- Collapsible Silk Studio Prefs & Richer Web Audio Soundscapes ---------- */
  var PREFS_KEY = "scu-codex-silk-prefs";
  var INTENSITY = {
    calm: { bg: 0.56, fg: 0.42 },
    balanced: { bg: 0.86, fg: 0.78 },
    vivid: { bg: 1.0, fg: 1.0 },
  };
  function getPrefs() {
    var base = {
      intensity: "balanced",
      fg: true,
      corners: true,
      sound: false,
      volume: 0.55,
      studioOpen: false,
      previewPhysics: "",
      altState: false,
      balance: 0,
      customColors: null,
    };
    try {
      var raw = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (raw && typeof raw === "object") {
        if (raw.intensity === "calm" || raw.intensity === "balanced" || raw.intensity === "vivid")
          base.intensity = raw.intensity;
        if (typeof raw.fg === "boolean") base.fg = raw.fg;
        if (typeof raw.corners === "boolean") base.corners = raw.corners;
        if (typeof raw.sound === "boolean") base.sound = raw.sound;
        if (typeof raw.volume === "number" && !isNaN(raw.volume))
          base.volume = Math.max(0, Math.min(1, raw.volume));
        if (typeof raw.studioOpen === "boolean") base.studioOpen = raw.studioOpen;
        if (typeof raw.previewPhysics === "string") base.previewPhysics = raw.previewPhysics;
        if (typeof raw.altState === "boolean") base.altState = raw.altState;
        if (typeof raw.balance === "number" && !isNaN(raw.balance))
          base.balance = Math.max(-1, Math.min(1, raw.balance));
        if (raw.customColors && typeof raw.customColors === "object") {
          base.customColors = {
            primary: normHex(raw.customColors.primary, ""),
            secondary: normHex(raw.customColors.secondary, ""),
            glow: normHex(raw.customColors.glow, ""),
          };
        }
      }
    } catch (e) {}
    return base;
  }
  function savePrefs(p) {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(p));
    } catch (e) {}
  }

  var audioState = null;
  function setAudioVolume(vol) {
    if (!audioState) return;
    try {
      var target = Math.max(0.0001, Math.min(1, vol) * 0.095);
      audioState.master.gain.cancelScheduledValues(audioState.ctx.currentTime);
      audioState.master.gain.linearRampToValueAtTime(target, audioState.ctx.currentTime + 0.12);
    } catch (e) {}
  }
  function stopAudio() {
    if (!audioState) return;
    var s = audioState;
    audioState = null;
    try {
      if (s.chimeTimer) clearInterval(s.chimeTimer);
      if (s.fxTimer) clearInterval(s.fxTimer);
      var now = s.ctx.currentTime;
      s.master.gain.cancelScheduledValues(now);
      s.master.gain.setValueAtTime(s.master.gain.value, now);
      s.master.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      setTimeout(function () {
        try {
          s.ctx.close();
        } catch (e) {}
      }, 420);
    } catch (e) {}
  }
  function startAudio(world, physics, volume) {
    stopAudio();
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      var ctx = new AudioCtx();
      var master = ctx.createGain();
      var targetGain = Math.max(0.0001, Math.min(1, volume == null ? 0.55 : volume) * 0.095);
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.9);
      master.connect(ctx.destination);

      var len = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var lastOut = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = data[i];
        data[i] *= 2.4;
      }
      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      var cutoffMap = {
        nature: 520,
        wind: 740,
        water: 390,
        ice: 820,
        flame: 320,
        lightning: 420,
        shadow: 240,
        astral: 600,
        blood: 240,
        steel: 460,
      };
      filter.frequency.value = cutoffMap[world] || 480;
      var nGain = ctx.createGain();
      nGain.gain.value = world === "water" || world === "wind" || world === "nature" ? 0.55 : 0.3;
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(master);
      noise.start();

      // Gentle breeze/tide swell LFO
      if (world === "wind" || world === "water") {
        var lfo = ctx.createOscillator();
        var lfoG = ctx.createGain();
        lfo.frequency.value = world === "wind" ? 0.14 : 0.18;
        lfoG.gain.value = world === "wind" ? 280 : 140;
        lfo.connect(lfoG);
        lfoG.connect(filter.frequency);
        lfo.start();
      }

      var chords = {
        nature: [174.61, 220.0, 261.63],
        lightning: [146.83, 220.0, 293.66],
        flame: [130.81, 196.0, 246.94],
        water: [164.81, 246.94, 329.63],
        ice: [261.63, 392.0, 493.88],
        wind: [196.0, 293.66, 392.0],
        shadow: [110.0, 164.81, 196.0],
        astral: [220.0, 329.63, 440.0],
        blood: [110.0, 164.81, 207.65],
        steel: [138.59, 207.65, 277.18],
      };
      var freqs = chords[world] || chords.nature;
      freqs.forEach(function (f, idx) {
        var osc = ctx.createOscillator();
        osc.type = world === "ice" || world === "astral" ? "sine" : "triangle";
        osc.frequency.value = f;
        var g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.2 : 0.1;
        osc.connect(g);
        g.connect(master);
        osc.start();
      });

      // Procedural texture bursts: soft distant thunder & crackles for lightning, ember crackles for flame, clockwork/chimes for justice/serene worlds
      var chimeTimer = 0;
      var fxTimer = 0;
      if (world === "lightning") {
        fxTimer = window.setInterval(function () {
          if (document.hidden || !audioState) return;
          try {
            var t = ctx.currentTime;
            // Distant soft thunder swell
            var tBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.4), ctx.sampleRate);
            var td = tBuf.getChannelData(0);
            for (var k = 0; k < td.length; k++) {
              td[k] = (Math.random() * 2 - 1) * Math.exp(-k / (ctx.sampleRate * 0.45));
            }
            var tSrc = ctx.createBufferSource();
            tSrc.buffer = tBuf;
            var lp = ctx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = physics === "red-lightning" ? 190 : 250;
            var tg = ctx.createGain();
            tg.gain.setValueAtTime(0.001, t);
            tg.gain.linearRampToValueAtTime(0.32, t + 0.08);
            tg.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
            tSrc.connect(lp);
            lp.connect(tg);
            tg.connect(master);
            tSrc.start(t);
            // Tiny crisp electric crackle
            var cr = ctx.createOscillator();
            cr.type = "sawtooth";
            cr.frequency.setValueAtTime(1600, t);
            cr.frequency.exponentialRampToValueAtTime(320, t + 0.05);
            var cg = ctx.createGain();
            cg.gain.setValueAtTime(0.05, t);
            cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
            cr.connect(cg);
            cg.connect(master);
            cr.start(t);
            cr.stop(t + 0.06);
          } catch (e) {}
        }, 5200);
      } else if (world === "flame") {
        fxTimer = window.setInterval(function () {
          if (document.hidden || !audioState) return;
          try {
            var t = ctx.currentTime;
            var pop = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.045), ctx.sampleRate);
            var pd = pop.getChannelData(0);
            for (var k = 0; k < pd.length; k++) {
              pd[k] = (Math.random() * 2 - 1) * Math.exp(-k / (ctx.sampleRate * 0.008));
            }
            var pSrc = ctx.createBufferSource();
            pSrc.buffer = pop;
            var bp = ctx.createBiquadFilter();
            bp.type = "bandpass";
            bp.frequency.value = 1800 + Math.random() * 1400;
            var pg = ctx.createGain();
            pg.gain.value = 0.22;
            pSrc.connect(bp);
            bp.connect(pg);
            pg.connect(master);
            pSrc.start(t);
          } catch (e) {}
        }, 720);
      } else if (physics === "justice") {
        fxTimer = window.setInterval(function () {
          if (document.hidden || !audioState) return;
          try {
            var t = ctx.currentTime;
            var tick = ctx.createOscillator();
            tick.type = "triangle";
            tick.frequency.setValueAtTime(980, t);
            tick.frequency.exponentialRampToValueAtTime(420, t + 0.03);
            var tg = ctx.createGain();
            tg.gain.setValueAtTime(0.08, t);
            tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
            tick.connect(tg);
            tg.connect(master);
            tick.start(t);
            tick.stop(t + 0.07);
          } catch (e) {}
        }, 2800);
      }

      if (world === "nature" || world === "ice" || world === "astral" || world === "water") {
        var notes =
          world === "ice"
            ? [523.25, 659.25, 783.99, 987.77]
            : world === "astral"
              ? [440.0, 523.25, 659.25, 880.0]
              : [392.0, 440.0, 523.25, 659.25];
        chimeTimer = window.setInterval(function () {
          if (document.hidden || !audioState) return;
          try {
            var osc = ctx.createOscillator();
            osc.type = "sine";
            osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
            var cg = ctx.createGain();
            var t = ctx.currentTime;
            cg.gain.setValueAtTime(0.0001, t);
            cg.gain.linearRampToValueAtTime(0.14, t + 0.08);
            cg.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
            osc.connect(cg);
            cg.connect(master);
            osc.start(t);
            osc.stop(t + 2.8);
          } catch (e) {}
        }, 4200);
      }

      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        ctx.resume().catch(function () {});
      }
      audioState = { ctx: ctx, master: master, chimeTimer: chimeTimer, fxTimer: fxTimer };
    } catch (e) {
      audioState = null;
    }
  }

  function buildStudioWrap(theme, prefs, onUpdate) {
    var wrap = document.createElement("div");
    wrap.className = "cxsk-studio-wrap";
    var seg = function (id, lbl) {
      return (
        '<button type="button" class="cxsk-seg' +
        (prefs.intensity === id ? " on" : "") +
        '" data-sk-int="' +
        id +
        '" aria-pressed="' +
        (prefs.intensity === id) +
        '">' +
        lbl +
        "</button>"
      );
    };
    var pill = function (k, lbl, on) {
      return (
        '<button type="button" class="cxsk-pill' +
        (on ? " on" : "") +
        '" data-sk-tog="' +
        k +
        '" aria-pressed="' +
        on +
        '">' +
        lbl +
        "</button>"
      );
    };
    var opts =
      '<option value="">Auto (Character)</option>' +
      PHYS_CATALOG.map(function (it) {
        return (
          '<option value="' +
          it.id +
          '"' +
          (prefs.previewPhysics === it.id ? " selected" : "") +
          ">" +
          it.lbl +
          "</option>"
        );
      }).join("");
    var altLbl =
      theme.physics === "aether"
        ? "Chaos ↔ True"
        : theme.physics === "vampiric"
          ? "Awaken"
          : theme.physics === "curse" || theme.physics === "card-magic"
            ? "Domain"
            : theme.physics === "katana" || theme.physics === "cursed-katana"
              ? "Cursed"
              : "Ascend";

    wrap.innerHTML =
      '<button type="button" class="cxsk-tune-btn" data-sk-tune aria-expanded="' +
      (prefs.studioOpen ? "true" : "false") +
      '">' +
      (prefs.studioOpen ? "Hide Tune" : "Tune Silk") +
      "</button>" +
      '<div class="cxsk-studio' +
      (prefs.studioOpen ? " open" : "") +
      '" role="group" aria-label="Silk theme studio controls">' +
      '<div class="cxsk-row">' +
      '<span class="cxsk-sgrp">' +
      seg("calm", "Calm") +
      seg("balanced", "Balanced") +
      seg("vivid", "Vivid") +
      "</span>" +
      pill("fg", "Drift", prefs.fg) +
      pill("corners", "Vines", prefs.corners) +
      pill("sound", prefs.sound ? "Sound On" : "Sound", prefs.sound) +
      pill("altState", altLbl, prefs.altState) +
      "</div>" +
      '<div class="cxsk-row cxsk-row-adv">' +
      '<label class="cxsk-vol" title="Soundscape volume">Vol ' +
      '<input type="range" min="0" max="100" step="5" value="' +
      Math.round((prefs.volume == null ? 0.55 : prefs.volume) * 100) +
      '" data-sk-vol aria-label="Soundscape volume"/></label>' +
      '<label class="cxsk-sel-lbl">Preview ' +
      '<select class="cxsk-select" data-sk-prev aria-label="Preview Silk physics preset">' +
      opts +
      "</select></label>" +
      (theme.physics === "order-chaos"
        ? '<label class="cxsk-vol" title="Chaos ↔ Order balance">Balance ' +
          '<input type="range" min="-100" max="100" step="10" value="' +
          Math.round((prefs.balance || 0) * 100) +
          '" data-sk-bal aria-label="Order and Chaos balance"/></label>'
        : "") +
      '<span class="cxsk-swatches" aria-label="Custom palette overrides">' +
      '<input type="color" data-sk-col="primary" value="' +
      normHex(theme.primary, "#2d9658") +
      '" title="Primary silk color" aria-label="Primary silk color"/>' +
      '<input type="color" data-sk-col="secondary" value="' +
      normHex(theme.secondary, "#f6d7df") +
      '" title="Secondary rim color" aria-label="Secondary rim color"/>' +
      '<input type="color" data-sk-col="glow" value="' +
      normHex(theme.glow, "#93e8a4") +
      '" title="Glow aura color" aria-label="Glow aura color"/>' +
      '<button type="button" class="cxsk-reset" data-sk-reset title="Reset custom preview overrides">Reset</button>' +
      "</span>" +
      "</div>" +
      "</div>";

    wrap.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-sk-tune]")) {
        prefs.studioOpen = !prefs.studioOpen;
        savePrefs(prefs);
        var panel = wrap.querySelector(".cxsk-studio");
        var btn = wrap.querySelector("[data-sk-tune]");
        if (panel) panel.classList.toggle("open", prefs.studioOpen);
        if (btn) {
          btn.setAttribute("aria-expanded", String(prefs.studioOpen));
          btn.textContent = prefs.studioOpen ? "Hide Tune" : "Tune Silk";
        }
        return;
      }
      var intBtn = ev.target.closest("[data-sk-int]");
      if (intBtn) {
        prefs.intensity = intBtn.getAttribute("data-sk-int");
        savePrefs(prefs);
        onUpdate(prefs, false);
        return;
      }
      var togBtn = ev.target.closest("[data-sk-tog]");
      if (togBtn) {
        var key = togBtn.getAttribute("data-sk-tog");
        prefs[key] = !prefs[key];
        savePrefs(prefs);
        onUpdate(
          prefs,
          key === "fg" || key === "corners" || (key === "altState" && theme.physics !== "aether"),
          key,
        );
        return;
      }
      if (ev.target.closest("[data-sk-reset]")) {
        prefs.previewPhysics = "";
        prefs.altState = false;
        prefs.balance = 0;
        prefs.customColors = null;
        savePrefs(prefs);
        onUpdate(prefs, true);
      }
    });

    wrap.addEventListener("input", function (ev) {
      var t = ev.target;
      if (t.matches("[data-sk-vol]")) {
        prefs.volume = Number(t.value) / 100;
        savePrefs(prefs);
        setAudioVolume(prefs.volume);
      } else if (t.matches("[data-sk-bal]")) {
        prefs.balance = Number(t.value) / 100;
        savePrefs(prefs);
        onUpdate(prefs, false);
      }
    });

    wrap.addEventListener("change", function (ev) {
      var t = ev.target;
      if (t.matches("[data-sk-prev]")) {
        prefs.previewPhysics = t.value;
        savePrefs(prefs);
        onUpdate(prefs, true);
      } else if (t.matches("[data-sk-col]")) {
        var ck = t.getAttribute("data-sk-col");
        prefs.customColors = prefs.customColors || {};
        prefs.customColors[ck] = t.value;
        savePrefs(prefs);
        onUpdate(prefs, true);
      }
    });

    return wrap;
  }

  var activeCleanup = null;

  function clear(sh) {
    stopAudio();
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    var target = sh || document.getElementById("sheet");
    if (!target) return;
    target.classList.remove("cxf-silk", "cxsk-settle");
    delete target.dataset.silkAlign;
    delete target.dataset.silkWorld;
    delete target.dataset.silkPhys;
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
      var stWrap = root.querySelector(".cxsk-studio-wrap");
      if (stWrap) stWrap.remove();
      var stBar = root.querySelector(".cxsk-studio");
      if (stBar) stBar.remove();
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
      var artA = cornerSVG(theme.physics, theme.world, theme.primary, theme.secondary, theme.glow);
      var artB = theme.secondaryPhysics
        ? cornerSVG(
            theme.secondaryPhysics,
            theme.secondaryWorld || theme.world,
            theme.secondary,
            theme.glow,
            theme.primary,
          )
        : artA;
      fx.innerHTML =
        '<i class="cxsk-c tl" style="--d:' +
        (idx * 0.6).toFixed(1) +
        's">' +
        artA +
        "</i>" +
        '<i class="cxsk-c br" style="--d:' +
        (idx * 0.6 + 1.2).toFixed(1) +
        's">' +
        artB +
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

    var prefs = getPrefs();
    var theme = resolveTheme(name, prefs);
    var inten = INTENSITY[prefs.intensity] || INTENSITY.balanced;
    var reduced = motionOff();
    sh.classList.add("cxf-silk");
    sh.dataset.silkAlign = theme.alignment;
    sh.dataset.silkWorld = theme.world;
    sh.dataset.silkPhys = theme.physics;
    sh.style.setProperty("--sk-p", theme.primary);
    sh.style.setProperty("--sk-s", theme.secondary);
    sh.style.setProperty("--sk-g", theme.glow);
    sh.style.setProperty("--sk-ink", theme.ink);
    sh.style.setProperty("--sk-bg-a", String(inten.bg));
    sh.style.setProperty("--sk-fg-a", String(inten.fg));

    var idBox = root.querySelector(".cxf-id");
    if (idBox) {
      var badge = document.createElement("p");
      badge.className = "cxsk-badge";
      badge.textContent =
        theme.label +
        (prefs.previewPhysics ? " (Preview)" : "") +
        " · " +
        (theme.alignment === "villain" ? "Villain" : "Hero") +
        " Theme";
      var eye = idBox.querySelector(".cxf-eye");
      var studio = buildStudioWrap(theme, prefs, function (nextPrefs, needsRebuild, changedKey) {
        if (needsRebuild) {
          apply(sh, root, name);
          return;
        }
        var nxInt = INTENSITY[nextPrefs.intensity] || INTENSITY.balanced;
        sh.style.setProperty("--sk-bg-a", String(nxInt.bg));
        sh.style.setProperty("--sk-fg-a", String(nxInt.fg));
        if (changedKey === "altState" && theme.physics === "aether") {
          var nextTheme = resolveTheme(name, nextPrefs);
          theme = nextTheme;
          sh.dataset.silkAlign = nextTheme.alignment;
          sh.style.setProperty("--sk-p", nextTheme.primary);
          sh.style.setProperty("--sk-s", nextTheme.secondary);
          sh.style.setProperty("--sk-g", nextTheme.glow);
          sh.style.setProperty("--sk-ink", nextTheme.ink);
          if (rL) rL.setTarget(nextTheme, 1200);
          if (rR) rR.setTarget(nextTheme, 1200);
          var curBadge = idBox.querySelector(".cxsk-badge");
          if (curBadge) {
            curBadge.textContent =
              nextTheme.label +
              (nextPrefs.previewPhysics ? " (Preview)" : "") +
              " · " +
              (nextTheme.alignment === "villain" ? "Villain" : "Hero") +
              " Theme";
          }
          var aBtn = idBox.querySelector('[data-sk-tog="altState"]');
          if (aBtn) {
            aBtn.classList.toggle("on", !!nextPrefs.altState);
            aBtn.setAttribute("aria-pressed", String(!!nextPrefs.altState));
          }
        }
        var curBar = idBox.querySelector(".cxsk-studio");
        if (curBar) {
          curBar.querySelectorAll("[data-sk-int]").forEach(function (b) {
            var act = b.getAttribute("data-sk-int") === nextPrefs.intensity;
            b.classList.toggle("on", act);
            b.setAttribute("aria-pressed", String(act));
          });
          var sBtn = curBar.querySelector('[data-sk-tog="sound"]');
          if (sBtn) {
            sBtn.classList.toggle("on", !!nextPrefs.sound);
            sBtn.setAttribute("aria-pressed", String(!!nextPrefs.sound));
            sBtn.textContent = nextPrefs.sound ? "Sound On" : "Sound";
          }
        }
        if (nextPrefs.sound) startAudio(theme.world, theme.physics, nextPrefs.volume);
        else stopAudio();
      });
      if (eye && eye.nextSibling) {
        idBox.insertBefore(badge, eye.nextSibling);
        idBox.insertBefore(studio, badge.nextSibling);
      } else {
        idBox.appendChild(badge);
        idBox.appendChild(studio);
      }
    }

    if (prefs.corners) decorateBoxes(root, theme);

    var stage = document.createElement("div");
    stage.className = "cxsk-stage";
    stage.setAttribute("aria-hidden", "true");
    stage.innerHTML =
      '<div class="cxsk-wash"></div>' +
      '<canvas class="cxsk-rib cxsk-rib-l"></canvas>' +
      '<canvas class="cxsk-rib cxsk-rib-r"></canvas>' +
      (theme.physics === "blood" ? '<canvas class="cxsk-burst"></canvas>' : "") +
      '<canvas class="cxsk-world"></canvas>';
    sh.insertBefore(stage, sh.firstChild);

    var fg = null;
    if (prefs.fg) {
      fg = document.createElement("canvas");
      fg.className = "cxsk-fg";
      fg.setAttribute("aria-hidden", "true");
      sh.appendChild(fg);
    }

    var rL = mkRibbon(stage.querySelector(".cxsk-rib-l"), "left", theme);
    var rR = mkRibbon(stage.querySelector(".cxsk-rib-r"), "right", theme);
    if (!rL || !rR) stage.classList.add("cxsk-css-fb");

    var burstCanvas = stage.querySelector(".cxsk-burst");
    var bloodBurst = burstCanvas ? mkBloodBurst(burstCanvas, theme) : null;

    var settleTimer = 0;
    function triggerBorderSettle() {
      if (reduced) return;
      sh.classList.remove("cxsk-settle");
      void sh.offsetWidth;
      sh.classList.add("cxsk-settle");
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = window.setTimeout(function () {
        sh.classList.remove("cxsk-settle");
      }, 260);
    }

    var world = createWorldEngine(
      stage.querySelector(".cxsk-world"),
      fg,
      theme,
      triggerBorderSettle,
    );
    if (world) world.step(0.016);

    if (prefs.sound && !document.hidden) startAudio(theme.world, theme.physics, prefs.volume);

    var dead = false;
    var raf = 0;
    var last = 0;

    function tick(now) {
      if (dead || reduced || document.hidden) {
        raf = 0;
        return;
      }
      var morphing = (rL && rL.isMorphing()) || (rR && rR.isMorphing());
      var stepMs = morphing ? 16 : 33;
      if (now - last >= stepMs) {
        var dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0.016;
        last = now;
        if (rL) rL.step(dt, now);
        if (rR) rR.step(dt, now);
        if (bloodBurst) bloodBurst.step(dt);
        if (world) world.step(dt);
      }
      raf = requestAnimationFrame(tick);
    }
    function onResize() {
      if (rL) rL.resize();
      if (rR) rR.resize();
      if (bloodBurst) bloodBurst.resize();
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
    function onBurstDown(e) {
      if (!bloodBurst || e.target.closest("button,a,input,select")) return;
      bloodBurst.trigger(
        e.clientX / Math.max(1, window.innerWidth),
        e.clientY / Math.max(1, window.innerHeight),
      );
    }
    function onVis() {
      if (document.hidden) {
        stopAudio();
      } else {
        var cur = getPrefs();
        if (cur.sound && isOn() && !dead) startAudio(theme.world, theme.physics, cur.volume);
        if (!reduced && !dead && !raf) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      }
    }

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    if (bloodBurst) sh.addEventListener("pointerdown", onBurstDown, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    if (!reduced) raf = requestAnimationFrame(tick);

    activeCleanup = function () {
      dead = true;
      if (settleTimer) clearTimeout(settleTimer);
      stopAudio();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      if (bloodBurst) sh.removeEventListener("pointerdown", onBurstDown);
      document.removeEventListener("visibilitychange", onVis);
      if (rL) rL.destroy();
      if (rR) rR.destroy();
      if (bloodBurst) bloodBurst.destroy();
    };
  }

  window.__codexSilk = {
    isOn: isOn,
    setOn: setOn,
    getPrefs: getPrefs,
    resolveTheme: resolveTheme,
    catalog: PHYS_CATALOG,
    isRigidPhys: isRigidPhys,
    apply: apply,
    clear: clear,
  };
})();
