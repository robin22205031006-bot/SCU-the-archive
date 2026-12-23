/* SCU Codex: the full character folio. A tap on any character opens a full-screen illuminated
 * folio in the Codex's own astrolabe/manuscript look: a frontispiece astrolabe (season ring,
 * the person's Chronicle stars), and five chapters: Folio (identity and lore), Astrolabe (the
 * season dossier: stats per season and per ability), Powers (ability glyph orbit with ranks,
 * tiers, branches and season membership), Chronicle (their life thread, story pages and status
 * history) and Lineage (a star chart of blood, bonds and conflicts, houses and orders).
 * Everything is read from data the Codex already holds or the app feed sends; nothing is
 * invented. Existing sheet parts (season dossier, story, family, admin controls) are moved in
 * whole, so their behaviour stays. Motion is transform/opacity only and stops when motion is
 * off or reduced (CSS). */
(function () {
  "use strict";
  var $id = function (id) {
    return document.getElementById(id);
  };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var feed = function () {
    return window.__codexFeed || null;
  };
  var API = function () {
    return window.__codexApi || {};
  };
  var isStaffHost = function () {
    var h =
      (window.parent && window.parent !== window && window.parent.__SCU_CODEX_HOST__) ||
      window.__SCU_CODEX_HOST__ ||
      null;
    return !!(h && h.staff && h.getCharacterRecord);
  };
  var isAdminHost = function () {
    var h =
      (window.parent && window.parent !== window && window.parent.__SCU_CODEX_HOST__) ||
      window.__SCU_CODEX_HOST__ ||
      null;
    return !!(h && h.admin);
  };
  var nz = function (x) {
    return window.__codexNorm
      ? window.__codexNorm(x)
      : String(x || "")
          .toLowerCase()
          .trim();
  };
  var alnum = function (x) {
    return String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  };
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  var TABS = [
    { id: "folio", n: "I", label: "Folio" },
    { id: "astro", n: "II", label: "Astrolabe" },
    { id: "powers", n: "III", label: "Powers" },
    { id: "chron", n: "IV", label: "Chronicle" },
    { id: "lineage", n: "V", label: "Lineage" },
  ];
  var tabNow = "folio";
  var keepTab = false;
  var cur = null; // { n, abilities, sel }
  var PDF_KEY = "scu-codex-folio-pdf";
  var PDF_LABELS = {
    aariz: "Forest Parchment",
    zaan: "Ottoman Navy",
    issabela: "Crimson Shadow",
    alistair: "Victorian Trellis",
    khalid: "Abyssal Crimson",
    silas: "Blue Flame",
    dorian: "Red Heartbeat",
    agnus: "Dread Jade",
    eldrich: "Astral Plum",
    aeric: "Forge Ember",
    tedmond: "Umber Parchment",
    asetra: "Sealed Balance",
    freya: "Pine & Dragon Gold",
    niharo: "Ember Flame",
    isaac: "Chronicle Teal",
    story: "SCU Story File",
  };
  var PDF_LIGHT = {
    aariz: 1,
    zaan: 1,
    issabela: 1,
    alistair: 1,
    tedmond: 1,
    asetra: 1,
    freya: 1,
  };
  function pdfOn() {
    try {
      return window.localStorage && window.localStorage.getItem(PDF_KEY) === "1";
    } catch (e) {
      return false;
    }
  }
  function setPdfOn(on) {
    try {
      if (window.localStorage) window.localStorage.setItem(PDF_KEY, on ? "1" : "0");
    } catch (e) {}
  }
  function pdfThemeFor(n) {
    var k = nz(n);
    if (/\baariz\b/.test(k)) return "aariz";
    if (/\bzaan\b/.test(k)) return "zaan";
    if (/\bissabela\b|\bisabella\b|\bzaynab\b/.test(k)) return "issabela";
    if (/\balistair\b/.test(k)) return "alistair";
    if (/\bkhalid\b|\bkelvan\b/.test(k)) return "khalid";
    if (/\bsilas\b/.test(k)) return "silas";
    if (/\bdorian\b/.test(k)) return "dorian";
    if (/\bagnus\b|\baltan\b/.test(k)) return "agnus";
    if (/\beldrich\b/.test(k)) return "eldrich";
    if (/\baeric\b|\bvalenheart\b/.test(k)) return "aeric";
    if (/\btedmond\b/.test(k)) return "tedmond";
    if (/\basetra\b|\bjessy\b/.test(k)) return "asetra";
    if (/\bfreya\b/.test(k)) return "freya";
    if (/\bniharo\b/.test(k)) return "niharo";
    if (/\bisaac\b/.test(k)) return "isaac";
    return "story";
  }
  function applyPdfMode(sh, root, n) {
    if (!sh) return;
    var on = pdfOn();
    var theme = pdfThemeFor(n);
    var label = PDF_LABELS[theme] || PDF_LABELS.story;
    sh.classList.toggle("cxf-pdf", on);
    if (on) {
      sh.dataset.pdfTheme = theme;
      sh.dataset.pdfTone = PDF_LIGHT[theme] ? "light" : "dark";
    } else {
      delete sh.dataset.pdfTheme;
      delete sh.dataset.pdfTone;
    }
    var btn = root && root.querySelector("[data-cxf-pdf]");
    if (btn) {
      btn.setAttribute("aria-pressed", String(on));
      btn.title = on
        ? "PDF Edition: " + label + " (tap for default Astrolabe view)"
        : "Switch to PDF Edition (" + label + ")";
      var st = btn.querySelector(".cxf-pdf-st");
      if (st) st.textContent = on ? "On" : "Off";
    }
    var crumb = root && root.querySelector(".cxf-crumb");
    if (crumb) {
      if (on) crumb.dataset.pdf = label;
      else delete crumb.dataset.pdf;
    }
  }

  /* ---------- data helpers (Codex globals + the app feed) ---------- */
  function g(fn, fb) {
    try {
      var v = fn();
      return v === undefined ? fb : v;
    } catch (e) {
      return fb;
    }
  }
  function appNames(n) {
    var map = window.__codexNameMap || {};
    var out = [n];
    for (var app in map) if (map[app] === n && out.indexOf(app) < 0) out.push(app);
    return out;
  }
  function fromFeed(obj, n) {
    if (!obj) return null;
    var names = appNames(n);
    for (var i = 0; i < names.length; i++) if (obj[names[i]]) return obj[names[i]];
    var want = nz(n);
    for (var k in obj) if (nz(k) === want) return obj[k];
    return null;
  }
  function feedChar(n) {
    var f = feed();
    if (!f || !f.characters) return null;
    var names = appNames(n);
    for (var i = 0; i < f.characters.length; i++) {
      var c = f.characters[i];
      if (names.indexOf(c.name) >= 0 || c.codex === n) return c;
    }
    return null;
  }
  function stAt(n) {
    return g(function () {
      return API().stAt(n);
    }, "alive");
  }
  function sealedPerson(n) {
    return g(function () {
      return S.pos != null && API().stAt(n) === "unseen";
    }, false);
  }
  function masked(kind) {
    var f = feed();
    return !!(f && f.masked && f.masked[kind]);
  }
  function openIdx() {
    return g(function () {
      return S.pos == null ? Infinity : S.pos;
    }, Infinity);
  }
  function eraOf(i) {
    var e = EV[i];
    for (var k = 0; k < ERAS.length; k++) if (ERAS[k].id === e.e) return ERAS[k];
    return { id: e.e, name: e.e };
  }
  function eraCol(id) {
    return g(function () {
      return ERAC[id][0];
    }, "#8FB0D8");
  }
  function portrait(n) {
    var url = window.__codexPortrait && window.__codexPortrait[n];
    if (url) return '<img class="cxf-pt" alt="" decoding="async" src="' + esc(url) + '">';
    return g(function () {
      return emC(n, 96);
    }, "");
  }
  function keyName(k) {
    return g(function () {
      return info(k).name;
    }, k);
  }

  /** Abilities for the Powers orbit: Codex canon first, then device assignments, then archive. */
  function abilitiesOf(n, d) {
    var out = [];
    var seen = {};
    var add = function (it) {
      var id = nz(it.name);
      if (!id || seen[id]) return;
      seen[id] = 1;
      out.push(it);
    };
    var canon = g(function () {
      return (HOLD[n] || []).slice().sort(function (a, b) {
        return a.n - b.n;
      });
    }, []);
    canon.forEach(function (h) {
      var i = g(function () {
        return info(h.k);
      }, null);
      if (i) add({ name: i.name, key: h.k, holders: h.n, info: i, src: "canon" });
    });
    g(function () {
      return mineKeys(n);
    }, []).forEach(function (k) {
      var i = g(function () {
        return info(k);
      }, null);
      if (i) add({ name: i.name, key: k, holders: (i.h || []).length, info: i, src: "you" });
    });
    // archive abilities the Codex lists under nobody else (season dossiers)
    if (d && d.seasons && !canon.length)
      d.seasons.forEach(function (s) {
        (s.abilities || []).forEach(function (a) {
          add({ name: a, key: null, holders: 0, info: null, src: "archive" });
        });
      });
    return out.slice(0, 18);
  }
  function seasonsWith(d, name) {
    if (!d || !d.seasons) return [];
    var want = nz(name);
    return d.seasons.filter(function (s) {
      return (s.abilities || []).some(function (a) {
        return nz(a) === want;
      });
    });
  }
  function rankOf(map, name) {
    if (!map) return 0;
    if (map[name]) return map[name];
    var want = nz(name);
    for (var k in map) if (nz(k) === want) return map[k];
    return 0;
  }
  function rankMeta(r) {
    var f = feed();
    return (
      (f && f.rankMeta && f.rankMeta[r - 1]) || { roman: ROMAN[r - 1] || String(r), title: "" }
    );
  }

  /** Lineage: Codex Bloodlines web first, family relations and archive bonds where it is silent. */
  function lineageOf(n) {
    var out = [];
    var seen = {};
    var push = function (o, type, label, src) {
      if (!o || o === n) return;
      var k = o + "|" + type + "|" + label;
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ n: o, type: type, label: label || "", src: src, sealed: sealedPerson(o) });
    };
    var pairs = {};
    g(function () {
      var byId = {};
      BL.N.forEach(function (x) {
        byId[x.id] =
          g(function () {
            return castOf(x.n);
          }, null) || x.n;
      });
      BL.E.forEach(function (e) {
        var a = byId[e[0]];
        var b = byId[e[1]];
        if (a !== n && b !== n) return;
        var o = a === n ? b : a;
        pairs[o] = 1;
        // a Codex label describes the edge's first person ("Pristine: father"); when that is
        // this person, say so as the Bloodlines sheet does; symmetric ones read both ways
        var lb = e[3] || "";
        if (lb && a === n && !SYM[lb])
          lb = String(a).split(" ")[0] + ": " + lb.charAt(0).toLowerCase() + lb.slice(1);
        push(o, e[2] || "bond", lb, "codex");
      });
    });
    var f = feed() || {};
    var cx = function (app) {
      var map = window.__codexNameMap || {};
      return map[app] || app;
    };
    var me = appNames(n);
    var rel2 = {};
    (f.relations || []).forEach(function (r) {
      var a = cx(r.a);
      var b = cx(r.b);
      if (me.indexOf(r.a) < 0 && me.indexOf(r.b) < 0 && a !== n && b !== n) return;
      var mine = a === n || me.indexOf(r.a) >= 0;
      var o = mine ? b : a;
      var lbl =
        r.rel === "parent"
          ? mine
            ? "Child"
            : "Parent"
          : r.rel === "ancestor"
            ? mine
              ? "Descendant"
              : "Ancestor"
            : r.rel === "spouse"
              ? "Spouse"
              : "Sibling";
      if (pairs[o]) return;
      push(o, "blood", lbl, "archive");
      rel2[o] = 1;
    });
    (f.bonds || []).forEach(function (b) {
      var a = cx(b.a);
      var c = cx(b.b);
      if (a !== n && c !== n && me.indexOf(b.a) < 0 && me.indexOf(b.b) < 0) return;
      var o = a === n || me.indexOf(b.a) >= 0 ? c : a;
      if ((pairs[o] || rel2[o]) && !b.fresh) return;
      var rel = String(b.rel || "");
      var t =
        /parent|child|sibling|brother|sister|spouse|father|mother|son|daughter|ancestor|cousin|blood/.test(
          rel,
        )
          ? "blood"
          : /enemy|rival|kill|conflict|foe|war|oppos/.test(rel)
            ? "conflict"
            : /contract|pact|vow|oath/.test(rel)
              ? "contract"
              : "bond";
      push(o, t, b.label ? rel + ": " + b.label : rel, "archive");
    });
    return out;
  }
  var SYM = {
    Brothers: 1,
    Siblings: 1,
    Twins: 1,
    Married: 1,
    "Oldest friends": 1,
    "Fell in love": 1,
  };
  var RING = { blood: 1, bond: 2, contract: 2, conflict: 3 };
  var TYPE_COL = { blood: "#E5544A", bond: "#7FA8DC", contract: "#B79CFF", conflict: "#F2A15A" };
  var TYPE_NAME = { blood: "Blood", bond: "Bonds", contract: "Contracts", conflict: "Conflicts" };

  function groupsOf(n) {
    var f = feed();
    var names = appNames(n);
    var out = { member: [], named: [] };
    ((f && f.groups) || []).forEach(function (gr) {
      if (
        gr.members.some(function (m) {
          return names.indexOf(m) >= 0;
        })
      )
        out.member.push(gr);
      else if (
        (gr.named || []).some(function (m) {
          return names.indexOf(m) >= 0;
        })
      )
        out.named.push(gr);
    });
    return out;
  }

  /* ---------- frontispiece: the astrolabe ---------- */
  function astrolabeHTML(n, d, evs) {
    var C = 120;
    var ticks = "";
    for (var t = 0; t < 72; t++) {
      var a = (t / 72) * Math.PI * 2;
      var r1 = t % 6 === 0 ? 104 : 108;
      ticks +=
        '<line x1="' +
        (C + Math.cos(a) * r1).toFixed(1) +
        '" y1="' +
        (C + Math.sin(a) * r1).toFixed(1) +
        '" x2="' +
        (C + Math.cos(a) * 113).toFixed(1) +
        '" y2="' +
        (C + Math.sin(a) * 113).toFixed(1) +
        '"/>';
    }
    // their Chronicle as stars on the outer band, placed by where each event falls in the story
    var N = EV.length || 1;
    var stars = evs
      .map(function (i) {
        var a = (i / N) * Math.PI * 2 - Math.PI / 2;
        var dead = g(function () {
          return API().deathAt[n] === i;
        }, false);
        return (
          '<circle class="cxf-st' +
          (dead ? " d" : "") +
          '" cx="' +
          (C + Math.cos(a) * 96).toFixed(1) +
          '" cy="' +
          (C + Math.sin(a) * 96).toFixed(1) +
          '" r="' +
          (dead ? 3.6 : 2.4) +
          '" style="fill:' +
          eraCol(EV[i].e) +
          '"/>'
        );
      })
      .join("");
    // era arcs (where each age sits in the Chronicle)
    var arcs = "";
    var start = 0;
    ERAS.forEach(function (era) {
      var cnt = EV.filter(function (e) {
        return e.e === era.id;
      }).length;
      if (!cnt) return;
      var a0 = (start / N) * Math.PI * 2 - Math.PI / 2 + 0.02;
      var a1 = ((start + cnt) / N) * Math.PI * 2 - Math.PI / 2 - 0.02;
      start += cnt;
      var R = 88;
      arcs +=
        '<path d="M' +
        (C + Math.cos(a0) * R).toFixed(1) +
        " " +
        (C + Math.sin(a0) * R).toFixed(1) +
        " A" +
        R +
        " " +
        R +
        " 0 " +
        (a1 - a0 > Math.PI ? 1 : 0) +
        " 1 " +
        (C + Math.cos(a1) * R).toFixed(1) +
        " " +
        (C + Math.sin(a1) * R).toFixed(1) +
        '" style="stroke:' +
        eraCol(era.id) +
        '"/>';
    });
    var seasons = d && d.seasons ? d.seasons : [];
    var sr = "";
    seasons.forEach(function (s, i) {
      var a = (i / seasons.length) * Math.PI * 2 - Math.PI / 2;
      var x = C + Math.cos(a) * 74;
      var y = C + Math.sin(a) * 74;
      sr +=
        '<g class="cxf-sk" data-cxfs="' +
        i +
        '" role="button" tabindex="0" aria-label="Season: ' +
        esc((s.series ? s.series + " · " : "") + s.label) +
        '" transform="translate(' +
        x.toFixed(1) +
        " " +
        y.toFixed(1) +
        ')"><circle r="9"/><text dy="3.2" transform="rotate(0)">' +
        esc(s.key === "all" ? "∗" : String(i + (seasons[0] && seasons[0].key === "all" ? 0 : 1))) +
        "</text></g>";
    });
    return (
      '<div class="cxf-astro">' +
      '<div class="cxf-ly cxf-spin1" aria-hidden="true"><svg viewBox="0 0 240 240"><circle class="cxf-rim" cx="120" cy="120" r="116"/><g class="cxf-tk">' +
      ticks +
      '</g><circle class="cxf-rim2" cx="120" cy="120" r="100"/></svg></div>' +
      '<div class="cxf-ly cxf-spin2" aria-hidden="true"><svg viewBox="0 0 240 240"><g class="cxf-arc">' +
      arcs +
      "</g>" +
      stars +
      "</svg></div>" +
      '<div class="cxf-ly cxf-srl"><svg viewBox="0 0 240 240" class="cxf-sring"><circle class="cxf-rim3" cx="120" cy="120" r="74"/>' +
      sr +
      "</svg></div>" +
      '<div class="cxf-core">' +
      portrait(n) +
      "</div>" +
      '<span class="cxf-ptr" aria-hidden="true"></span></div>'
    );
  }

  /* ---------- chapter: Powers (ability glyph orbit) ---------- */
  function powersHTML(n, d, abs) {
    if (!abs.length) return '<p class="note">No abilities are recorded for this person.</p>';
    var nodes = abs
      .map(function (a, i) {
        var ang = (i / abs.length) * 360 - 90;
        var em = a.key
          ? g(function () {
              return emA(a.key, 30);
            }, "")
          : '<span class="cxf-glx">' + esc(a.name.charAt(0)) + "</span>";
        var col = a.info ? a.info.br.c1 : "var(--c1)";
        return (
          '<button type="button" class="cxf-gl" data-cxgl="' +
          i +
          '" aria-pressed="false" aria-label="' +
          esc(a.name) +
          '" style="--a:' +
          ang.toFixed(1) +
          "deg;--i:" +
          i +
          ";--gc:" +
          esc(col) +
          '"><span class="cxf-gli">' +
          em +
          "</span></button>"
        );
      })
      .join("");
    var bySec = { ability: [], skill: [], role: [] };
    abs.forEach(function (a, i) {
      var tier = a.info && a.info.br ? a.info.br.tier : "";
      var meta = (window.__codexAbilityMeta || {})[nz(a.name)];
      var sec =
        tier === "Roles"
          ? "role"
          : tier === "Skills"
            ? "skill"
            : meta && meta.sector
              ? meta.sector
              : "ability";
      if (!bySec[sec]) sec = "ability";
      bySec[sec].push({ a: a, i: i });
    });
    var secDefs = [
      ["ability", "Abilities"],
      ["skill", "Skills"],
      ["role", "Roles"],
    ];
    var groupedHTML = secDefs
      .map(function (sd) {
        var list = bySec[sd[0]];
        if (!list.length) return "";
        return (
          '<div class="sec" data-sector="' +
          sd[0] +
          '"><h4>' +
          sd[1] +
          '</h4><div class="chips">' +
          list
            .map(function (item) {
              var col = item.a.info ? item.a.info.br.c1 : "var(--c1)";
              return (
                '<button type="button" class="chip" data-cxgl="' +
                item.i +
                '" style="--c1:' +
                esc(col) +
                ';--c2:' +
                esc(col) +
                '">' +
                esc(item.a.name) +
                "</button>"
              );
            })
            .join("") +
          "</div></div>"
        );
      })
      .join("");
    return (
      '<div class="cxf-orbit" style="--k:' +
      abs.length +
      '"><div class="cxf-orb-r cxf-spin3" aria-hidden="true"></div><div class="cxf-orb-r2" aria-hidden="true"></div>' +
      '<div class="cxf-orb-c">' +
      portrait(n) +
      "</div>" +
      nodes +
      '</div><div class="cxf-abd" aria-live="polite"></div>' +
      groupedHTML
    );
  }
  function abilityDetail(n, d, a) {
    var f = feed() || {};
    var rk = fromFeed(f.ranks, n);
    var base = rk ? rankOf(rk.base, a.name) : 0;
    var evo = [];
    if (base) evo.push(["Base", base]);
    (d && d.seasons ? d.seasons : []).forEach(function (s) {
      var r = rk && rk.seasons ? rankOf(rk.seasons[s.key], a.name) : 0;
      if (r) evo.push([s.label, r]);
    });
    var ins = seasonsWith(d, a.name);
    var i = a.info;
    var holders = i ? (i.h || []).length : a.holders;
    var rows = [];
    if (i) {
      rows.push(["Branch", i.br.nm]);
      rows.push(["Tier", i.br.tier]);
      if (i.leaf)
        rows.push([
          "Technique of",
          g(function () {
            return info(a.key.split("|").slice(0, 2).join("|")).name;
          }, ""),
        ]);
    }
    rows.push([
      "Held by",
      a.src === "you"
        ? "Assigned on this device"
        : holders <= 1
          ? "Only " + n.split(" ")[0]
          : holders + " people in the Codex",
    ]);
    var top = evo.length ? evo[evo.length - 1][1] : 0;
    return (
      '<article class="cxf-abc" style="--gc:' +
      esc(i ? i.br.c1 : "var(--c1)") +
      '"><header><span class="cxf-abg">' +
      (a.key
        ? g(function () {
            return emA(a.key, 44);
          }, "")
        : "") +
      "</span><div><small>" +
      esc(a.src === "canon" ? "Codex canon" : a.src === "you" ? "Your assignment" : "Archive") +
      "</small><h5>" +
      esc(a.name) +
      "</h5></div>" +
      (top
        ? '<span class="cxf-rk" title="' +
          esc(rankMeta(top).title) +
          '">' +
          esc(rankMeta(top).roman) +
          "</span>"
        : "") +
      "</header>" +
      '<dl class="cxf-dl">' +
      rows
        .filter(function (r) {
          return r[1];
        })
        .map(function (r) {
          return (
            "<div><dt>" +
            esc(r[0]) +
            "</dt><dd" +
            (r[0] === "Held by" ? ' data-cxmask="ab"' : "") +
            ">" +
            esc(r[1]) +
            "</dd></div>"
          );
        })
        .join("") +
      "</dl>" +
      (i && i.desc ? '<p class="cxf-abx">' + esc(i.desc) + "</p>" : "") +
      (evo.length
        ? '<div class="cxf-evo"><small>Rank through the seasons</small><ol>' +
          evo
            .map(function (e) {
              return (
                "<li><b>" + esc(rankMeta(e[1]).roman) + "</b><span>" + esc(e[0]) + "</span></li>"
              );
            })
            .join("") +
          "</ol></div>"
        : "") +
      (d && d.seasons && d.seasons.length > 1
        ? '<div class="cxf-ins"><small>Listed in</small><div class="chips">' +
          d.seasons
            .map(function (s) {
              var on = ins.indexOf(s) >= 0;
              return '<span class="chip' + (on ? " you" : " off") + '">' + esc(s.label) + "</span>";
            })
            .join("") +
          "</div></div>"
        : "") +
      (a.key || isStaffHost()
        ? '<div class="row">' +
          (a.key
            ? '<button type="button" class="btn ghost" data-go="' +
              esc(a.key) +
              '">Open in the ability tree</button>'
            : "") +
          (a.key && isAdminHost() && window.__codexCards && window.__codexCards.open
            ? '<button type="button" class="btn ghost" data-cxf-abed="' +
              esc(a.key) +
              '">Edit ability</button>'
            : "") +
          (isStaffHost()
            ? '<button type="button" class="btn ghost" data-cxf-edit="powers">Edit rank</button>'
            : "") +
          "</div>"
        : "") +
      "</article>"
    );
  }

  /* ---------- chapter: Chronicle (life thread) ---------- */
  function threadHTML(n, evs) {
    var p = openIdx();
    var open = evs.filter(function (i) {
      return i <= p;
    });
    var shut = evs.length - open.length;
    if (!open.length)
      return shut
        ? '<p class="note">All ' + shut + " of their Chronicle events are sealed.</p>"
        : '<p class="note">The Chronicle does not name this person yet.</p>';
    var dAt = g(function () {
      return API().deathAt[n];
    }, undefined);
    var rAt = g(function () {
      return API().returnAt[n];
    }, undefined);
    var lastEra = "";
    var html = '<ol class="cxf-thread">';
    open.forEach(function (i, k) {
      var era = eraOf(i);
      if (era.id !== lastEra) {
        lastEra = era.id;
        html +=
          '<li class="cxf-era" style="--ec:' +
          eraCol(era.id) +
          '"><span>' +
          esc(era.name) +
          "</span></li>";
      }
      var mark = i === dAt ? "d" : i === rAt ? "r" : "";
      html +=
        '<li class="cxf-ev' +
        (mark ? " " + mark : "") +
        '" style="--ec:' +
        eraCol(era.id) +
        ";--i:" +
        Math.min(k, 20) +
        '"><button type="button" data-xev="' +
        i +
        '"><i class="cxf-knot" aria-hidden="true"></i><small>' +
        esc(EV[i].y || "") +
        (mark === "d" ? " · Death" : mark === "r" ? " · Return" : "") +
        "</small><b>" +
        esc(EV[i].t) +
        "</b></button></li>";
    });
    html += "</ol>";
    if (shut)
      html +=
        '<p class="note cxf-shut"><span aria-hidden="true">✶</span> ' +
        shut +
        " later event" +
        (shut === 1 ? " is" : "s are") +
        " sealed.</p>";
    return html;
  }
  /** Story dossier as pages: a chapter strip, one section at a time. */
  function pageStory(sec) {
    if (!sec || sec.dataset.cxfp) return;
    sec.dataset.cxfp = "1";
    var pages = Array.prototype.slice.call(sec.querySelectorAll(":scope > .cxsd-s"));
    if (pages.length < 2) return;
    var strip = document.createElement("div");
    strip.className = "cxf-pgs";
    strip.setAttribute("role", "tablist");
    strip.setAttribute("aria-label", "Story chapters");
    strip.innerHTML = pages
      .map(function (p, i) {
        var lb = (p.querySelector("small") || {}).textContent || "Page " + (i + 1);
        return (
          '<button type="button" role="tab" data-cxpg="' +
          i +
          '" aria-selected="' +
          (i === 0) +
          '" tabindex="' +
          (i === 0 ? 0 : -1) +
          '"><i>' +
          (ROMAN[i] || i + 1) +
          "</i>" +
          esc(lb) +
          "</button>"
        );
      })
      .join("");
    pages[0].parentNode.insertBefore(strip, pages[0]);
    var nav = document.createElement("div");
    nav.className = "cxf-pgn";
    nav.innerHTML =
      '<button type="button" class="btn ghost" data-cxpgs="-1">‹ Previous</button><span></span><button type="button" class="btn ghost" data-cxpgs="1">Next ›</button>';
    pages[pages.length - 1].after(nav);
    var at = 0;
    var show = function (i, focus) {
      at = Math.max(0, Math.min(pages.length - 1, i));
      pages.forEach(function (p, j) {
        p.hidden = j !== at;
        if (j === at) {
          p.classList.remove("cxf-in");
          void p.offsetWidth;
          p.classList.add("cxf-in");
        }
      });
      strip.querySelectorAll("[data-cxpg]").forEach(function (b, j) {
        b.setAttribute("aria-selected", String(j === at));
        b.tabIndex = j === at ? 0 : -1;
        if (j === at && focus) b.focus();
      });
      var on = strip.querySelector('[aria-selected="true"]');
      if (on && strip.scrollTo) strip.scrollTo({ left: on.offsetLeft - 16, behavior: "auto" });
      nav.querySelector("span").textContent = "Page " + (at + 1) + " of " + pages.length;
      nav.querySelector('[data-cxpgs="-1"]').disabled = at === 0;
      nav.querySelector('[data-cxpgs="1"]').disabled = at === pages.length - 1;
    };
    strip.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cxpg]");
      if (b) show(+b.dataset.cxpg);
    });
    strip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show(at + (e.key === "ArrowRight" ? 1 : -1), true);
      }
    });
    nav.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cxpgs]");
      if (b) show(at + +b.dataset.cxpgs);
    });
    show(0);
  }

  /* ---------- chapter: Lineage (star chart) ---------- */
  function lineageHTML(n, links) {
    var shown = links.filter(function (l) {
      return !l.sealed;
    });
    var sealedN = links.length - shown.length;
    var byRing = { 1: [], 2: [], 3: [] };
    var seenP = {};
    shown.forEach(function (l) {
      if (seenP[l.n]) return;
      seenP[l.n] = 1;
      byRing[RING[l.type] || 2].push(l);
    });
    var C = 160;
    var R = { 1: 62, 2: 104, 3: 142 };
    var lines = "";
    var stars = "";
    [1, 2, 3].forEach(function (ring) {
      var arr = byRing[ring].slice(0, ring === 1 ? 10 : 14);
      arr.forEach(function (l, i) {
        var a = (i / arr.length) * Math.PI * 2 - Math.PI / 2 + ring * 0.37;
        var x = C + Math.cos(a) * R[ring];
        var y = C + Math.sin(a) * R[ring];
        var col = TYPE_COL[l.type] || "#7FA8DC";
        lines +=
          '<line x1="160" y1="160" x2="' +
          x.toFixed(1) +
          '" y2="' +
          y.toFixed(1) +
          '" style="stroke:' +
          col +
          ";--i:" +
          i +
          '"/>';
        var short = l.n.split(" ")[0];
        stars +=
          '<g class="cxf-ls" role="button" tabindex="0" data-cxch="' +
          esc(l.n) +
          '" aria-label="' +
          esc(l.n + (l.label ? ", " + l.label : "")) +
          '" transform="translate(' +
          x.toFixed(1) +
          " " +
          y.toFixed(1) +
          ')" style="--sc:' +
          col +
          '"><circle class="cxf-lh" r="16"/><path class="cxf-lst" d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z"/><text y="16">' +
          esc(short.length > 11 ? short.slice(0, 10) + "…" : short) +
          "</text></g>";
      });
    });
    var chart =
      '<div class="cxf-chart"><svg viewBox="0 0 320 320" role="group" aria-label="Lineage star chart">' +
      '<g class="cxf-orbs" aria-hidden="true"><circle cx="160" cy="160" r="62"/><circle cx="160" cy="160" r="104"/><circle cx="160" cy="160" r="142"/></g>' +
      '<g class="cxf-lines" aria-hidden="true">' +
      lines +
      "</g>" +
      stars +
      '<g class="cxf-me" aria-hidden="true"><circle r="22" cx="160" cy="160"/><path transform="translate(160 160) scale(1.9)" d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z"/></g>' +
      "</svg>" +
      '<ul class="cxf-key" aria-hidden="true"><li style="--sc:#E5544A">Blood · inner</li><li style="--sc:#7FA8DC">Bonds &amp; contracts</li><li style="--sc:#F2A15A">Conflicts · outer</li></ul></div>';
    var groups = {};
    shown.forEach(function (l) {
      (groups[l.type] = groups[l.type] || []).push(l);
    });
    var lists = ["blood", "bond", "contract", "conflict"]
      .filter(function (t) {
        return groups[t];
      })
      .map(function (t) {
        return (
          '<div class="cxf-lg" style="--sc:' +
          TYPE_COL[t] +
          '"><small>' +
          TYPE_NAME[t] +
          '<span class="cxf-lg-cnt">' +
          groups[t].length +
          '</span></small><div class="chips">' +
          groups[t]
            .map(function (l) {
              return (
                '<button type="button" class="chip" data-cxch="' +
                esc(l.n) +
                '"><i class="cxf-sd" aria-hidden="true"></i>' +
                esc(l.n) +
                (l.label ? "<em>" + esc(l.label) + "</em>" : "") +
                "</button>"
              );
            })
            .join("") +
          "</div></div>"
        );
      })
      .join("");
    return (
      (shown.length
        ? chart + lists
        : '<p class="note">No bonds are recorded for this person yet.</p>') +
      (sealedN
        ? '<p class="note cxf-shut"><span aria-hidden="true">✶</span> ' +
          sealedN +
          " tie" +
          (sealedN === 1 ? " is" : "s are") +
          " sealed for now.</p>"
        : "")
    );
  }
  function ordersHTML(n, c, d) {
    var gr = groupsOf(n);
    var grp = g(function () {
      return GRP[c[5]] || null;
    }, null);
    var orgs = {};
    (d && d.seasons ? d.seasons : []).forEach(function (s) {
      (s.orgs || []).forEach(function (o) {
        orgs[o] = 1;
      });
    });
    var chips = [];
    if (grp)
      chips.push(
        '<span class="chip" style="--sc:' +
          grp[1] +
          '"><i class="cxf-sd"></i>' +
          esc(grp[0]) +
          "<em>Codex group</em></span>",
      );
    gr.member.forEach(function (x) {
      if (grp && nz(grp[0]) === nz(x.name)) return;
      chips.push(
        '<span class="chip"><i class="cxf-sd"></i>' + esc(x.name) + "<em>Member</em></span>",
      );
    });
    Object.keys(orgs).forEach(function (o) {
      if (
        gr.member.some(function (x) {
          return nz(x.name) === nz(o);
        })
      )
        return;
      chips.push(
        '<span class="chip"><i class="cxf-sd"></i>' + esc(o) + "<em>Season dossier</em></span>",
      );
    });
    gr.named.forEach(function (x) {
      chips.push(
        '<span class="chip off"><i class="cxf-sd"></i>' +
          esc(x.name) +
          "<em>Named alongside it</em></span>",
      );
    });
    if (!chips.length) return "";
    return (
      '<div class="sec cxf-orders"><h4>Houses, teams and orders</h4><div class="chips">' +
      chips.join("") +
      "</div></div>"
    );
  }

  /* ---------- building the folio ---------- */
  function statusSeal(n) {
    var st = stAt(n);
    var f = feedChar(n);
    var words = { alive: "Alive", dead: "Dead", returned: "Returned", unseen: "Sealed" };
    return (
      '<span class="cxf-seal s-' +
      esc(st) +
      '" data-cxmask="char"><i aria-hidden="true"></i>' +
      esc(words[st] || st) +
      "</span>" +
      (f && f.tier
        ? '<span class="cxf-tier" data-cxmask="char" style="--tc:' +
          esc(f.tier.color) +
          '">' +
          esc(f.tier.label) +
          "</span>"
        : "")
    );
  }
  function powerIndex(d) {
    if (!d || !d.seasons || !d.seasons.length) return null;
    var s = d.seasons[d.seasons.length - 1];
    if (
      !s.stats ||
      !s.stats.length ||
      !s.stats.some(function (x) {
        return x.value > 0;
      })
    )
      return null;
    return Math.round(
      s.stats.reduce(function (a, x) {
        return a + x.value;
      }, 0) / s.stats.length,
    );
  }

  function build(n) {
    var sh = $id("sheet");
    if (!sh || sh.querySelector(".cxf-root")) return;
    var c = g(
      function () {
        return castRow(n);
      },
      [n, "", "", "", "", "custom"],
    );
    var vars =
      g(function () {
        return charVars(n);
      }, "") || "";
    var dossier = fromFeed(feed() && feed().dossiers, n);
    var evsAll = g(function () {
      return EVC[n] || [];
    }, []);
    var p = openIdx();
    var evs = evsAll.filter(function (i) {
      return i <= p;
    });
    var root = document.createElement("div");
    root.className = "cxf-root";
    root.setAttribute("style", vars);
    var num = g(function () {
      return CASTN.indexOf(n) + 1;
    }, 0);
    var unseen = !!sh.querySelector(".sealedbox");
    var close = sh.querySelector(":scope > .cx-close");
    var back = sh.querySelector(".sback");

    var staffEd = isStaffHost() && !unseen;
    var bar =
      '<div class="cxf-bar"><span class="cxf-bk"></span><span class="cxf-crumb">Codex folio' +
      (num > 0 ? " · Nº " + num : "") +
      '</span><span class="cxf-bar-r">' +
      '<button type="button" class="cxf-silk-tog" data-cxf-silk aria-pressed="false" aria-label="Toggle character Silk Theme">' +
      '<i class="cxf-silk-dot" aria-hidden="true"></i>' +
      '<span class="cxf-silk-lbl">Silk</span>' +
      '<span class="cxf-silk-st">Off</span>' +
      "</button>" +
      '<button type="button" class="cxf-pdf-tog" data-cxf-pdf aria-pressed="false" aria-label="Toggle PDF Edition dossier style">' +
      '<i class="cxf-pdf-dot" aria-hidden="true"></i>' +
      '<span class="cxf-pdf-lbl">PDF Edition</span>' +
      '<span class="cxf-pdf-lbl-s" aria-hidden="true">PDF</span>' +
      '<span class="cxf-pdf-st">Off</span>' +
      "</button></span></div>";
    var abs = unseen ? [] : abilitiesOf(n, dossier);
    var links = unseen ? [] : lineageOf(n);
    var pi = unseen ? null : powerIndex(dossier);
    var tally = unseen
      ? ""
      : '<dl class="cxf-tally" data-cxmask="char">' +
        [
          [dossier && dossier.seasons ? dossier.seasons.length : 0, "Seasons"],
          [abs.length, "Abilities"],
          [evs.length, "Chronicle"],
          [
            links.filter(function (l) {
              return !l.sealed;
            }).length,
            "Ties",
          ],
        ]
          .concat(pi != null ? [[pi, "Power index"]] : [])
          .map(function (x) {
            return "<div><dd>" + esc(x[0]) + "</dd><dt>" + esc(x[1]) + "</dt></div>";
          })
          .join("") +
        "</dl>";
    var codename = "";
    if (dossier && dossier.seasons && dossier.seasons.length) {
      var last = dossier.seasons[dossier.seasons.length - 1];
      codename = last.codename || "";
    }
    var front =
      '<header class="cxf-front">' +
      astrolabeHTML(n, unseen ? null : dossier, unseen ? [] : evs) +
      '<div class="cxf-id"><small class="cxf-eye">' +
      esc(
        unseen
          ? "Sealed folio"
          : (g(function () {
              return GRP[c[5]][0];
            }, "") || "Codex") + (c[1] ? " · " + c[1] : ""),
      ) +
      "</small><h2>" +
      esc(n) +
      "</h2>" +
      '<p class="cxf-cn" data-cxmask="series"' +
      (codename && !unseen ? "" : " hidden") +
      "><small>Codename</small><b>" +
      esc(codename) +
      "</b></p>" +
      (c[2] && !unseen && alnum(c[2]) !== alnum(codename) ? '<p class="cxf-ti">' + esc(c[2]) + "</p>" : "") +
      '<div class="cxf-pills">' +
      (unseen
        ? '<span class="cxf-seal s-unseen"><i aria-hidden="true"></i>Sealed</span>'
        : statusSeal(n)) +
      "</div>" +
      tally +
      (staffEd
        ? '<div class="cxf-ed-rail" role="group" aria-label="Edit character folio">' +
          '<button type="button" class="cxf-ed-btn" data-cxf-edit="identity">Edit folio</button>' +
          '<button type="button" class="cxf-ed-btn" data-cxf-edit="stats">Stats</button>' +
          '<button type="button" class="cxf-ed-btn" data-cxf-edit="dossier">Dossier</button>' +
          '<button type="button" class="cxf-ed-btn" data-cxf-edit="powers">Powers</button>' +
          '<button type="button" class="cxf-ed-btn" data-cxf-edit="bonds">Add bond</button>' +
          "</div>"
        : "") +
      "</div></header>";
    root.innerHTML = bar + front;
    if (unseen) {
      root.classList.add("cxf-unseen");
      var box = sh.querySelector(".sealedbox");
      if (box) {
        // name only, like every other style: nothing from later in the story
        var msg = box.querySelector("p");
        if (msg)
          msg.textContent =
            "This person has not appeared in the part of the story that is open yet. The archive staff set the seal for every interface.";
        root.appendChild(box);
      }
    } else {
      var tabs =
        '<nav class="cxf-tabs" role="tablist" aria-label="Folio chapters">' +
        TABS.map(function (t) {
          return (
            '<button type="button" role="tab" id="cxft-' +
            t.id +
            '" aria-controls="cxfp-' +
            t.id +
            '" data-cxft="' +
            t.id +
            '"><i>' +
            t.n +
            "</i><span>" +
            t.label +
            "</span></button>"
          );
        }).join("") +
        '<span class="cxf-tline" aria-hidden="true"></span></nav>';
      root.insertAdjacentHTML("beforeend", tabs);
      var panes = {};
      TABS.forEach(function (t) {
        var s = document.createElement("section");
        s.className = "cxf-p";
        s.id = "cxfp-" + t.id;
        s.setAttribute("role", "tabpanel");
        s.setAttribute("aria-labelledby", "cxft-" + t.id);
        s.dataset.p = t.id;
        root.appendChild(s);
        panes[t.id] = s;
      });
      var take = function (sel, pane) {
        var el = typeof sel === "string" ? sh.querySelector(":scope > " + sel) : sel;
        if (el && el.parentNode === sh) pane.appendChild(el);
        return el;
      };
      // Folio: the banner, identity, lore, journey
      ["div.sh-top", "div.cxs-head", "button.cxs-main", "p.stline", "p.note", "p.desc"].forEach(
        function (s) {
          take(s, panes.folio);
        },
      );
      var secs = Array.prototype.slice.call(sh.querySelectorAll(":scope > .sec, :scope > div.sec"));
      var head = function (el) {
        return ((el.querySelector("h4") || {}).textContent || "").trim();
      };
      // Astrolabe: quick stat bar overview + season dossier
      var statBars = "";
      if (dossier && dossier.seasons && dossier.seasons.length && !masked("series")) {
        var latestSeason = dossier.seasons[dossier.seasons.length - 1];
        var stRows = (latestSeason.stats || []).filter(function (s) {
          return Number(s.value || 0) > 0;
        });
        if (stRows.length) {
          statBars =
            '<div class="cxf-statbars" data-cxmask="series"><div class="cxf-statbars-hd"><small>' +
            esc(latestSeason.label || "Base") +
            ' stats</small><button type="button" class="cxf-ed-btn" data-cxvs="1">Compare</button></div>' +
            '<div class="cxf-sb-grid">' +
            stRows
              .map(function (s) {
                var v = Math.max(0, Math.min(100, Number(s.value || 0)));
                return (
                  '<div class="cxf-sb"><span>' +
                  esc(s.label || s.key) +
                  "</span><b>" +
                  v +
                  '</b><div class="cxf-sb-trk"><i style="width:' +
                  v +
                  '%"></i></div></div>'
                );
              })
              .join("") +
            "</div></div>";
        }
      }
      var cxd = sh.querySelector(":scope > .cxd");
      if (staffEd) {
        panes.astro.insertAdjacentHTML(
          "beforeend",
          '<div class="cxf-ch-act"><span></span><button type="button" class="cxf-ed-btn" data-cxf-edit="dossier">Edit season</button></div>',
        );
      }
      if (statBars) panes.astro.insertAdjacentHTML("beforeend", statBars);
      if (cxd) {
        panes.astro.insertAdjacentHTML(
          "beforeend",
          '<p class="cxf-lead">Turn the season ring above or the rail below; tap an ability glyph on the wheel to read its own profile.</p>',
        );
        panes.astro.appendChild(cxd);
        cxd.setAttribute("data-cxmask", "series");
      } else
        panes.astro.insertAdjacentHTML(
          "beforeend",
          '<p class="note">' +
            (masked("series")
              ? "Season dossiers are hidden by the spoiler mask."
              : "No season dossier is recorded for this person yet.") +
            "</p>",
        );
      // Powers
      if (staffEd) {
        panes.powers.insertAdjacentHTML(
          "beforeend",
          '<div class="cxf-ch-act"><span></span><button type="button" class="cxf-ed-btn" data-cxf-edit="powers">Edit powers</button></div>',
        );
      }
      panes.powers.insertAdjacentHTML(
        "beforeend",
        '<div data-cxmask="char">' + powersHTML(n, dossier, abs) + "</div>",
      );
      // Chronicle
      panes.chron.insertAdjacentHTML(
        "beforeend",
        (staffEd
          ? '<div class="cxf-ch-act"><h4 class="cxf-h">Life thread</h4><button type="button" class="cxf-ed-btn" data-cxf-edit="dossier">Edit story</button></div>'
          : '<h4 class="cxf-h">Life thread</h4>') + threadHTML(n, evsAll),
      );
      var story = sh.querySelector(":scope > .cxsd");
      var st = sh.querySelector(":scope > .cxst");
      if (story) {
        panes.chron.appendChild(story);
        pageStory(story);
      }
      if (st) panes.chron.appendChild(st);
      // Lineage
      if (staffEd) {
        panes.lineage.insertAdjacentHTML(
          "beforeend",
          '<div class="cxf-ch-act"><span></span><button type="button" class="cxf-ed-btn" data-cxf-edit="bonds">Edit bonds &amp; houses</button></div>',
        );
      }
      panes.lineage.insertAdjacentHTML(
        "beforeend",
        lineageHTML(n, links) + ordersHTML(n, c, dossier),
      );
      var rel = sh.querySelector(":scope > .cxrel");
      if (rel) panes.lineage.appendChild(rel);
      secs.forEach(function (el) {
        if (el.parentNode !== sh) return;
        var h = head(el);
        if (/^In the Chronicle/.test(h)) el.remove();
        else if (/^Bloodlines/.test(h)) panes.lineage.appendChild(el);
        else if (/^(Abilities|Skills|Roles)$|^Abilities in the Codex|^Assigned by you/.test(h)) {
          // Already rendered grouped cleanly by powersHTML; avoid duplicating raw sheet chips.
          el.remove();
        } else panes.folio.appendChild(el);
      });
      // anything else another bridge added (notices, editors) stays on the first page
      Array.prototype.slice.call(sh.children).forEach(function (el) {
        if (
          el === close ||
          el === back ||
          el.classList.contains("grip") ||
          el.classList.contains("row")
        )
          return;
        panes.folio.appendChild(el);
      });
    }
    // footer actions: the sheet's own row (close, staff edit) plus compare
    var row = sh.querySelector(":scope > .row");
    var foot = document.createElement("div");
    foot.className = "cxf-foot";
    if (!unseen)
      foot.innerHTML =
        '<button type="button" class="btn ghost" data-cxvs="' +
        esc(n) +
        '">Compare in Versus</button>';
    if (row) foot.appendChild(row);
    root.appendChild(foot);
    if (back) root.querySelector(".cxf-bk").appendChild(back);
    var grip = sh.querySelector(":scope > .grip");
    if (grip) grip.remove();
    sh.appendChild(root);
    sh.classList.add("cxf");
    applyPdfMode(sh, root, n);
    if (window.__codexSilk && typeof window.__codexSilk.apply === "function") {
      window.__codexSilk.apply(sh, root, n);
    }
    sh.scrollTop = 0;
    cur = { n: n, abs: abs, d: dossier, sel: -1 };
    wire(root, n);
    var t = keepTab ? tabNow : "folio";
    keepTab = false;
    selectTab(root, unseen ? null : t, false);
    syncSeason(root);
  }

  function selectTab(root, id, focus) {
    if (!id) return;
    tabNow = id;
    root.querySelectorAll("[data-cxft]").forEach(function (b) {
      var on = b.dataset.cxft === id;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    root.querySelectorAll(".cxf-p").forEach(function (p) {
      var on = p.dataset.p === id;
      p.classList.toggle("on", on);
      if (on) {
        p.removeAttribute("inert");
        p.removeAttribute("aria-hidden");
        p.classList.remove("cxf-in");
        void p.offsetWidth;
        p.classList.add("cxf-in");
      } else {
        p.setAttribute("inert", "");
        p.setAttribute("aria-hidden", "true");
      }
    });
    var tb = root.querySelector('[data-cxft="' + id + '"]');
    var line = root.querySelector(".cxf-tline");
    if (tb && line) {
      line.style.transform =
        "translateX(" + tb.offsetLeft + "px) scaleX(" + tb.offsetWidth / 100 + ")";
    }
    var crumb = root.querySelector(".cxf-crumb");
    var t = TABS.find(function (x) {
      return x.id === id;
    });
    if (crumb && t) crumb.dataset.ch = t.n + " · " + t.label;
    if (id === "powers" && cur && cur.sel < 0 && cur.abs.length) pickAbility(root, 0, false);
  }

  /** After a chapter change, start reading at its top when the tabs are already pinned. */
  function toChapter(root) {
    var sh = $id("sheet");
    var tabs = root.querySelector(".cxf-tabs");
    var p = root.querySelector(".cxf-p.on");
    if (!sh || !tabs || !p) return;
    var delta = p.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom;
    if (delta < 0) sh.scrollTop += delta;
  }
  function pickAbility(root, i, focus) {
    if (!cur || !cur.abs[i]) return;
    cur.sel = i;
    root.querySelectorAll(".cxf-gl").forEach(function (b, j) {
      b.setAttribute("aria-pressed", String(j === i));
      if (j === i && focus) b.focus();
    });
    var box = root.querySelector(".cxf-abd");
    if (box) {
      box.innerHTML = abilityDetail(cur.n, cur.d, cur.abs[i]);
      var a = box.firstElementChild;
      if (a) a.classList.add("cxf-in");
    }
  }

  /** Mirror the dossier's season selection on the astrolabe ring and the codename line. */
  function syncSeason(root) {
    var pills = root.querySelectorAll(".cxd .cxr-p");
    if (!pills.length || !cur || !cur.d) return;
    var idx = 0;
    pills.forEach(function (b, j) {
      if (b.getAttribute("aria-selected") === "true") idx = j;
    });
    var s = cur.d.seasons[idx];
    var ring = root.querySelector(".cxf-srl");
    var k = cur.d.seasons.length;
    if (ring) ring.style.transform = "rotate(" + (-(idx / k) * 360).toFixed(2) + "deg)";
    root.querySelectorAll(".cxf-sk").forEach(function (gk, j) {
      gk.classList.toggle("on", j === idx);
      gk.setAttribute("aria-pressed", String(j === idx));
      var tx = gk.querySelector("text");
      if (tx) tx.setAttribute("transform", "rotate(" + ((idx / k) * 360).toFixed(2) + ")");
    });
    var cn = root.querySelector(".cxf-cn");
    if (cn && s) {
      cn.hidden = !s.codename;
      cn.querySelector("b").textContent = s.codename || "";
      cn.querySelector("small").textContent = "Codename · " + s.label;
    }
  }

  function wire(root, n) {
    root.addEventListener("click", function (e) {
      var t = e.target;
      var eb = t.closest("[data-cxf-edit]");
      if (eb) {
        if (typeof window.__codexOpenCharEditor === "function") {
          window.__codexOpenCharEditor(n, eb.dataset.cxfEdit || "identity");
        }
        return;
      }
      var abed = t.closest("[data-cxf-abed]");
      if (abed) {
        if (window.__codexCards && typeof window.__codexCards.open === "function") {
          window.__codexCards.open("ab", abed.dataset.cxfAbed);
        }
        return;
      }
      var skt = t.closest("[data-cxf-silk]");
      if (skt && window.__codexSilk) {
        window.__codexSilk.setOn(!window.__codexSilk.isOn());
        window.__codexSilk.apply($id("sheet"), root, n);
        return;
      }
      var pf = t.closest("[data-cxf-pdf]");
      if (pf) {
        setPdfOn(!pdfOn());
        applyPdfMode($id("sheet"), root, n);
        return;
      }
      var tb = t.closest("[data-cxft]");
      if (tb) {
        selectTab(root, tb.dataset.cxft, false);
        toChapter(root);
        return;
      }
      var gl = t.closest("[data-cxgl]");
      if (gl) {
        pickAbility(root, +gl.dataset.cxgl, false);
        return;
      }
      var sk = t.closest("[data-cxfs]");
      if (sk) {
        var pill = root.querySelectorAll(".cxd .cxr-p")[+sk.dataset.cxfs];
        if (pill) {
          pill.click();
          if (tabNow !== "astro") selectTab(root, "astro", false);
        }
        requestAnimationFrame(function () {
          syncSeason(root);
        });
        return;
      }
      if (t.closest(".cxd .cxr-p, .cxd .cxr")) {
        requestAnimationFrame(function () {
          syncSeason(root);
        });
      }
      if (t.closest("[data-cxseason]")) selectTab(root, "astro", false);
      if (t.closest("[data-cxch]")) keepTab = !!t.closest(".cxf-p");
      var vs = t.closest("[data-cxvs]");
      if (vs) {
        var other =
          (cur &&
            lineageOf(n).filter(function (l) {
              return (
                !l.sealed &&
                g(function () {
                  return CASTN.indexOf(l.n) >= 0;
                }, false)
              );
            })[0]) ||
          null;
        var b = other
          ? other.n
          : g(function () {
              return CASTN.find(function (x) {
                return x !== n && !sealedPerson(x);
              });
            }, null);
        try {
          if (API().setVs) API().setVs(n, b || n);
          API().showTab("versus");
        } catch (err) {}
      }
    });
    root.addEventListener("keydown", function (e) {
      var t = e.target;
      if (
        t.closest &&
        t.closest("[data-cxft]") &&
        (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Home" || e.key === "End")
      ) {
        e.preventDefault();
        var i = TABS.findIndex(function (x) {
          return x.id === tabNow;
        });
        i =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? TABS.length - 1
              : (i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
        selectTab(root, TABS[i].id, true);
        toChapter(root);
        return;
      }
      if (t.closest && t.closest("[data-cxgl]") && /Arrow/.test(e.key) && cur) {
        e.preventDefault();
        var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
        pickAbility(root, (cur.sel + d + cur.abs.length) % cur.abs.length, true);
        return;
      }
      if (
        (e.key === "Enter" || e.key === " ") &&
        t.getAttribute &&
        t.getAttribute("role") === "button" &&
        t.tagName !== "BUTTON"
      ) {
        e.preventDefault();
        t.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
    });
  }

  /* the sheet goes back to a plain sheet for abilities, events and bloodlines */
  var sheet = $id("sheet");
  if (sheet && window.MutationObserver)
    new MutationObserver(function () {
      var has = !!sheet.querySelector(":scope > .cxf-root");
      sheet.classList.toggle("cxf", has);
      if (!has) {
        sheet.classList.remove("cxf-pdf");
        delete sheet.dataset.pdfTheme;
        delete sheet.dataset.pdfTone;
        if (window.__codexSilk && typeof window.__codexSilk.clear === "function") {
          window.__codexSilk.clear(sheet);
        }
      }
    }).observe(sheet, { childList: true });

  if (typeof renderChar === "function") {
    var _rcf = renderChar;
    // eslint-disable-next-line no-global-assign
    renderChar = function (n) {
      _rcf.apply(this, arguments);
      try {
        build(n);
      } catch (e) {
        if (window.console) console.warn("[codex] folio skipped", e);
        var sh = $id("sheet");
        if (sh) {
          sh.classList.remove("cxf");
          sh.classList.remove("cxf-pdf");
          delete sh.dataset.pdfTheme;
          delete sh.dataset.pdfTone;
          if (window.__codexSilk && typeof window.__codexSilk.clear === "function") {
            window.__codexSilk.clear(sh);
          }
        }
      }
    };
  }
})();
