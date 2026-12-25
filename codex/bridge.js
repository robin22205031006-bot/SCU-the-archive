/* Codex host bridge (body): runs after every Codex script.
 * 1. Routing: host tabs open the app's own pages; Codex tabs keep the app URL in sync.
 * 2. Interface picker inside the Codex so readers can switch UI without leaving it.
 * 3. Season dossier: season rail, identity, rune gauges and compare, drawn in Codex style
 *    from the same dossier data the Nexus dossier reads (entities.stats.dossier).
 * 4. Spring motion for pills, segmented controls and the reveal dial (transform/opacity only). */
(function () {
  "use strict";
  var H = window.__codexHost || null;
  var API = window.__codexApi || null;
  var $id = function (id) {
    return document.getElementById(id);
  };
  var escH = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var feed = function () {
    return window.__codexFeed || null;
  };
  var reducedMq = null,
    reducedNow = false;
  function reduced() {
    try {
      if (document.documentElement.dataset.motion === "off") return true;
      // one MediaQueryList with a cached value: reduced() runs in pointer and frame handlers,
      // where creating or reading a media query forced style work on every call
      if (!reducedMq) {
        reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
        reducedNow = reducedMq.matches;
        if (reducedMq.addEventListener)
          reducedMq.addEventListener("change", function () {
            reducedNow = reducedMq.matches;
          });
      }
      return reducedNow;
    } catch (e) {
      return false;
    }
  }

  /* ---------- spring engine: one value, retargetable, velocity preserved ---------- */
  function Spring(value, onUpdate, opts) {
    this.x = value;
    this.v = 0;
    this.t = value;
    this.k = (opts && opts.k) || 210;
    this.c = (opts && opts.c) || 24;
    this.cb = onUpdate;
    this.raf = 0;
    this.last = 0;
    onUpdate(value);
  }
  Spring.prototype.to = function (target) {
    this.t = target;
    if (reduced()) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.x = target;
      this.v = 0;
      this.cb(target);
      return;
    }
    if (this.raf) return;
    var self = this;
    this.last = performance.now();
    var step = function (now) {
      var dt = Math.min(0.032, (now - self.last) / 1000);
      self.last = now;
      // two half steps keep stiff springs stable on slow frames
      for (var i = 0; i < 2; i++) {
        var h = dt / 2;
        var a = -self.k * (self.x - self.t) - self.c * self.v;
        self.v += a * h;
        self.x += self.v * h;
      }
      if (Math.abs(self.v) < 0.002 && Math.abs(self.x - self.t) < 0.0005) {
        self.x = self.t;
        self.v = 0;
        self.cb(self.x);
        self.raf = 0;
        return;
      }
      self.cb(self.x);
      self.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  };
  window.__codexSpring = Spring;

  /* ---------- 1. routing ---------- */
  var NATIVE = {
    home: "/",
    characters: "/characters",
    series: "/series",
    clans: "/clans",
    orgs: "/orgs",
    abilities: "/abilities",
    arsenal: "/arsenal",
    timeline: "/timeline",
    graph: "/graph",
    map: "/map",
  };
  var HOSTP = {
    map: "/map",
    story: "/story",
    fandom: "/fandom",
    ai: "/ai",
    vault: "/vault",
    fx: "/ability-fx",
    action: "/ability-action",
    atlas: "/atlas",
    season: "/season",
    reader: "/reader",
    profile: "/profile",
    appadmin: "/admin",
    ingest: "/ingest",
  };
  if (H && API) {
    document.addEventListener(
      "click",
      function (e) {
        var b = e.target && e.target.closest ? e.target.closest("[data-nt]") : null;
        if (!b) return;
        var id = b.dataset.nt;
        var n = API.NT.find(function (m) {
          return m[0] === id;
        });
        if (n && n[4] === "host" && HOSTP[id]) {
          e.preventDefault();
          e.stopImmediatePropagation();
          try {
            H.navigate(HOSTP[id]);
          } catch (err) {}
        }
      },
      true,
    );
    var report = function () {
      try {
        var id = API.ntNow()[0];
        if (NATIVE[id]) H.route(NATIVE[id]);
      } catch (e) {}
    };
    window.addEventListener("hashchange", function () {
      setTimeout(report, 0);
    });
    window.__codexGoto = function (id) {
      try {
        if (NATIVE[id] && API.ntNow()[0] !== id) location.hash = "#/" + id;
      } catch (e) {}
    };
    // Non staff readers never get the Codex's local editing switch inside the app.
    document.addEventListener(
      "click",
      function (e) {
        var f = feed();
        var b = e.target && e.target.closest ? e.target.closest("[data-adm]") : null;
        if (b && !(f && f.staff)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
    try {
      H.ready && H.ready();
    } catch (e) {}
  }

  /* ---------- 2. interface picker ---------- */
  var UI_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/></svg>';
  function openUiPicker() {
    var f = feed();
    var modes = (f && f.modes) || [];
    if (!modes.length || !H) return;
    var m = $id("modal");
    var trig = document.activeElement;
    m.innerHTML =
      '<div class="mbox wide cx-ui" role="dialog" aria-modal="true" aria-labelledby="cxuiT"><h3 id="cxuiT">Interface</h3><p class="note" style="margin:0 0 8px">Every interface reads the same archive. Nexus and Codex are the two fully animated signature styles.</p><div class="list cx-ui-list">' +
      modes
        .map(function (md, i) {
          var on = md.id === f.mode;
          return (
            '<button class="cr cx-ui-card' +
            (on ? " on" : "") +
            (md.signature ? " sig" : "") +
            '" data-cxmode="' +
            escH(md.id) +
            '" style="--i:' +
            i +
            '" aria-pressed="' +
            on +
            '"><span class="av">' +
            escH(md.label.charAt(0)) +
            '</span><span class="cx-ui-t"><b>' +
            escH(md.label) +
            (md.signature ? ' <em class="cx-sig">Signature</em>' : "") +
            "</b><i>" +
            escH(md.desc) +
            "</i></span>" +
            (on ? '<span class="ck" aria-hidden="true">✓</span>' : "") +
            "</button>"
          );
        })
        .join("") +
      '</div><div class="row"><button class="btn ghost" id="cxuiClose">Close</button></div></div>';
    m.hidden = false;
    var close = function () {
      m.hidden = true;
      m.innerHTML = "";
      m.onclick = null;
      document.removeEventListener("keydown", onKey, true);
      if (trig && trig.focus) trig.focus();
    };
    var onKey = function (e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener("keydown", onKey, true);
    m.onclick = function (e) {
      if (e.target === m) return close();
      var b = e.target.closest("[data-cxmode]");
      if (b) {
        close();
        try {
          H.setMode(b.dataset.cxmode);
        } catch (err) {}
      }
    };
    $id("cxuiClose").onclick = close;
    setTimeout(function () {
      var first = m.querySelector(".cx-ui-card.on") || m.querySelector(".cx-ui-card");
      if (first) first.focus();
    }, 0);
  }
  window.__codexOpenUi = openUiPicker;
  if (H) {
    var tb = document.querySelector(".top .tb");
    if (tb && !$id("bUi")) {
      tb.insertAdjacentHTML(
        "afterbegin",
        '<button class="ib" id="bUi" aria-label="Interface style" data-tip="Interface style">' +
          UI_ICON +
          "</button>",
      );
      $id("bUi").onclick = openUiPicker;
    }
  }

  /* settings slide: hide the local admin switch for readers, add the interface row */
  function patchSettings(root) {
    var box = root.querySelector("#stylebox");
    if (!box || box.dataset.cx === "1") return;
    box.dataset.cx = "1";
    var f = feed();
    box.querySelectorAll(".xopt").forEach(function (row) {
      var b = row.querySelector("b");
      if (b && /Admin editing/.test(b.textContent || "")) {
        if (!(f && f.staff)) row.remove();
        else {
          var i = row.querySelector("i");
          if (i)
            i.textContent =
              "Local Codex edits on this device. Archive writes stay in the app's admin.";
        }
      }
    });
    if (H) {
      box.insertAdjacentHTML(
        "afterbegin",
        '<div class="xopt"><span><b>Interface</b><i>Switch to Nexus, Classic, Manga or Minimal. Your place in the archive is kept.</i></span><button class="btn ghost" id="cxSetUi">Change interface</button></div>',
      );
      var btn = $id("cxSetUi");
      if (btn) btn.onclick = openUiPicker;
    }
  }

  /* ---------- 3. season dossier ---------- */
  var dState = {}; // codex name -> { i, cmp, vals }
  var STATUS_COL = {
    alive: "#4FCB97",
    dead: "#F05A66",
    missing: "#E9B84F",
    "presumed dead": "#E47A5C",
    sealed: "#A88BEA",
  };
  function dossierFor(codexName) {
    var f = feed();
    if (!f || !f.dossiers) return null;
    if (f.dossiers[codexName]) return f.dossiers[codexName];
    var map = window.__codexNameMap || {};
    for (var app in map) {
      if (map[app] === codexName && f.dossiers[app]) return f.dossiers[app];
    }
    var n = window.__codexNorm ? window.__codexNorm(codexName) : codexName.toLowerCase();
    for (var k in f.dossiers) {
      var kn = window.__codexNorm ? window.__codexNorm(k) : k.toLowerCase();
      if (kn === n || n.indexOf(kn + " ") === 0) return f.dossiers[k];
    }
    return null;
  }
  /** Exact Codex lookup. The Codex's own keyByName falls back to its first ability, so never use it raw. */
  function findKey(name) {
    try {
      var want = typeof clean === "function" ? clean(name) : name;
      for (var b = 0; b < BR.length; b++)
        for (var g = 0; g < BR[b].g.length; g++) {
          if (clean(BR[b].g[g].n) === want) return b + "|" + g;
          for (var l = 0; l < BR[b].g[g].k.length; l++)
            if (clean(BR[b].g[g].k[l].n) === want) return b + "|" + g + "|" + l;
        }
    } catch (e) {}
    return null;
  }
  var curChar = "";
  /** Codex is the authority on who holds what: split the app's list for this character. */
  function splitAbilities(names) {
    var held = null;
    try {
      held = (typeof HOLD !== "undefined" && HOLD[curChar]) || null;
    } catch (e) {}
    var codexKnows = !!held;
    var show = [];
    var hidden = 0;
    (names || []).forEach(function (nm) {
      var key = findKey(nm);
      if (!key) return show.push({ n: nm, key: null });
      if (!codexKnows) return show.push({ n: nm, key: key });
      var grp = key.split("|").slice(0, 2).join("|");
      var mine = held.some(function (x) {
        return x.k === grp;
      });
      if (mine) show.push({ n: nm, key: key });
      else hidden++;
    });
    return { show: show, hidden: hidden };
  }
  function abilityChip(it) {
    if (it.key) {
      var svg = "";
      try {
        svg = typeof emA === "function" ? emA(it.key, 20) : "";
      } catch (e) {
        svg = "";
      }
      return (
        '<button class="chip cxd-ab" data-go="' +
        escH(it.key) +
        '"><span style="display:inline-grid;width:20px;height:20px">' +
        svg +
        "</span>" +
        escH(it.n) +
        "</button>"
      );
    }
    return '<span class="chip cxd-ab canon">' + escH(it.n) + "</span>";
  }
  function factRow(label, value) {
    if (!value || (Array.isArray(value) && !value.length)) return "";
    var v = Array.isArray(value) ? value.join(" · ") : value;
    return '<div class="cxd-f"><span>' + escH(label) + "</span><b>" + escH(v) + "</b></div>";
  }
  var SHORT = {
    power: "Power",
    agility: "Agility",
    tactical_iq: "Tactics",
    clan_mastery: "Clan",
    weapon_proficiency: "Weapons",
    wisdom: "Wisdom",
    vitality: "Vitality",
  };
  var NS = "http://www.w3.org/2000/svg";
  /** Items the carousel can show: the character, then each ability, Codex holder rules applied. */
  function profileItems(s) {
    var items = [{ name: "Character", sub: "Whole-character profile", stats: s.stats, key: null }];
    var profs = s.profiles || [];
    var okNames = splitAbilities(
      profs.map(function (p) {
        return p.name;
      }),
    ).show.map(function (x) {
      return x.n;
    });
    var used = {};
    profs.forEach(function (p) {
      if (okNames.indexOf(p.name) < 0) return;
      used[p.name] = 1;
      items.push({ name: p.name, sub: "Ability profile", stats: p.stats, key: findKey(p.name) });
    });
    splitAbilities(s.abilities).show.forEach(function (x) {
      if (used[x.n]) return;
      used[x.n] = 1;
      items.push({
        name: x.n,
        sub: "No profile recorded for this ability",
        stats: null,
        key: x.key,
      });
    });
    return items.slice(0, 16);
  }
  function wheelHTML(s, prev, cmp) {
    var base = s.stats.length ? s.stats : s.profiles && s.profiles[0] ? s.profiles[0].stats : [];
    if (!base.length) return "";
    var n = base.length;
    var R = 100;
    var rings = [25, 50, 75, 100]
      .map(function (r) {
        return '<circle r="' + r + '" class="cxw-ring' + (r === 100 ? " out" : "") + '"/>';
      })
      .join("");
    var spokes = "";
    var ghostPetals = "";
    var petals = "";
    var labels = "";
    base.forEach(function (x, i) {
      var ang = (360 / n) * i;
      var rad = ((ang - 90) * Math.PI) / 180;
      spokes +=
        '<line class="cxw-spoke" x1="0" y1="0" x2="' +
        (R * Math.cos(rad)).toFixed(1) +
        '" y2="' +
        (R * Math.sin(rad)).toFixed(1) +
        '"/>';
      ghostPetals +=
        '<g transform="rotate(' +
        ang.toFixed(2) +
        ')" data-gk="' +
        escH(x.key) +
        '">' +
        '<path class="cxw-gh-petal" d="M0 -22 L 10.5 -52 L 0 -100 L -10.5 -52 Z"/>' +
        '<circle class="cxw-gh-tip" r="3.2" cy="-22"/></g>';
      petals +=
        '<g transform="rotate(' +
        ang.toFixed(2) +
        ')" data-k="' +
        escH(x.key) +
        '">' +
        '<path class="cxw-petal" d="M0 -22 L 10.5 -52 L 0 -100 L -10.5 -52 Z"/>' +
        '<circle class="cxw-tip" r="3.6" cy="-22"/></g>';
      var lx = 119 * Math.cos(rad);
      var ly = 119 * Math.sin(rad);
      labels +=
        '<text class="cxw-lab" x="' +
        lx.toFixed(1) +
        '" y="' +
        ly.toFixed(1) +
        '" text-anchor="middle" dominant-baseline="central">' +
        escH(SHORT[x.key] || String(x.label).split(" ")[0]) +
        "</text>";
    });
    var items = profileItems(s);
    var gems = items
      .map(function (it, i) {
        var svg = "";
        if (it.key) {
          try {
            svg = typeof emA === "function" ? emA(it.key, 34) : "";
          } catch (e) {
            svg = "";
          }
        }
        if (!svg)
          svg =
            '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7z" fill="currentColor"/></svg>';
        return (
          '<button type="button" class="cxc-i" role="option" data-cxp="' +
          i +
          '" aria-selected="' +
          (i === 0) +
          '" tabindex="' +
          (i === 0 ? 0 : -1) +
          '"><span class="cxc-g">' +
          svg +
          "</span><small>" +
          escH(it.name) +
          "</small></button>"
        );
      })
      .join("");
    return (
      '<div class="cxw' +
      (cmp && prev ? " cmp" : "") +
      '" data-n="' +
      n +
      '">' +
      '<div class="cxw-stage"><svg class="cxw-svg" viewBox="-140 -140 280 280" role="img" aria-label="Stat wheel">' +
      '<g class="cxw-spin">' +
      rings +
      spokes +
      "</g>" +
      '<g class="cxw-ghost-layer" aria-hidden="true">' +
      ghostPetals +
      "</g>" +
      petals +
      '<circle class="cxw-hub" r="21"/>' +
      labels +
      '<text class="cxw-avg" x="0" y="-3" text-anchor="middle" dominant-baseline="central">0</text>' +
      '<text class="cxw-avgl" x="0" y="12" text-anchor="middle">INDEX</text></svg></div>' +
      '<div class="cxc"><button type="button" class="cxc-a" data-cxa="-1" aria-label="Previous profile">‹</button>' +
      '<div class="cxc-t" role="listbox" aria-label="Stat profile">' +
      gems +
      "</div>" +
      '<button type="button" class="cxc-a" data-cxa="1" aria-label="Next profile">›</button></div>' +
      '<div class="cxc-cap" aria-live="polite"><b>' +
      escH(items[0].name) +
      "</b><small>" +
      escH(items[0].sub) +
      "</small></div></div>"
    );
  }
  /** Which season the ghost marks compare against: the chosen one, else the previous, else the next. */
  function cmpIndex(d, i, st) {
    if (d.seasons.length < 2) return null;
    if (st && st.cmpTo != null && st.cmpTo !== i && d.seasons[st.cmpTo]) return st.cmpTo;
    return i > 0 ? i - 1 : 1;
  }
  function avgOf(stats) {
    if (!stats || !stats.length) return null;
    var t = 0;
    stats.forEach(function (x) {
      t += x.value;
    });
    return Math.round(t / stats.length);
  }
  /** Ascension line: power index across seasons. Codex-only. */
  function trendHTML(d, i, ci) {
    var pts = d.seasons.map(function (x) {
      return avgOf(x.stats);
    });
    var have = pts.filter(function (v) {
      return v != null;
    }).length;
    if (have < 2) return "";
    var n = d.seasons.length;
    var W = 300;
    var H = 96;
    var px = function (j) {
      return n === 1 ? W / 2 : 18 + (j * (W - 36)) / (n - 1);
    };
    var py = function (v) {
      return H - 18 - (v / 100) * (H - 34);
    };
    var line = [];
    pts.forEach(function (v, j) {
      if (v != null) line.push(px(j).toFixed(1) + "," + py(v).toFixed(1));
    });
    var area =
      "M" +
      line[0] +
      " L" +
      line.join(" L") +
      " L" +
      line[line.length - 1].split(",")[0] +
      "," +
      (H - 18) +
      " L" +
      line[0].split(",")[0] +
      "," +
      (H - 18) +
      " Z";
    var cur = pts[i] == null ? null : { x: px(i), y: py(pts[i]) };
    return (
      '<div class="cxtr"><div class="cxtr-h"><h4>Ascension line</h4><span>Power index by season</span></div>' +
      '<svg class="cxtr-svg" viewBox="0 0 ' +
      W +
      " " +
      H +
      '" role="group" aria-label="Power index across seasons">' +
      '<line class="cxtr-base" x1="12" x2="' +
      (W - 12) +
      '" y1="' +
      (H - 18) +
      '" y2="' +
      (H - 18) +
      '"/>' +
      '<path class="cxtr-area" d="' +
      area +
      '"/>' +
      '<polyline class="cxtr-line" points="' +
      line.join(" ") +
      '"/>' +
      pts
        .map(function (v, j) {
          if (v == null) return "";
          var cls = "cxtr-pt" + (j === ci ? " vs" : "");
          return (
            '<g class="' +
            cls +
            '" data-cxtrend="' +
            j +
            '" role="button" tabindex="0" aria-label="' +
            escH(d.seasons[j].label) +
            ", index " +
            v +
            '"><circle class="cxtr-hit" cx="' +
            px(j).toFixed(1) +
            '" cy="' +
            py(v).toFixed(1) +
            '" r="14"/><circle class="cxtr-dot" cx="' +
            px(j).toFixed(1) +
            '" cy="' +
            py(v).toFixed(1) +
            '" r="4"/>' +
            '<text class="cxtr-v" x="' +
            px(j).toFixed(1) +
            '" y="' +
            (py(v) - 9).toFixed(1) +
            '" text-anchor="middle">' +
            v +
            "</text>" +
            '<text class="cxtr-l" x="' +
            px(j).toFixed(1) +
            '" y="' +
            (H - 5) +
            '" text-anchor="middle">' +
            escH(d.seasons[j].label.replace(/^Season\s*/i, "S")) +
            "</text></g>"
          );
        })
        .join("") +
      (cur
        ? '<g class="cxtr-cur" data-x="' +
          cur.x.toFixed(1) +
          '" data-y="' +
          cur.y.toFixed(1) +
          '"><rect x="-7" y="-7" width="14" height="14" rx="2" transform="rotate(45)"/></g>'
        : "") +
      "</svg></div>"
    );
  }
  function panelHTML(d, i, cmp) {
    var s = d.seasons[i];
    var stt = dState[curChar] || {};
    var ci = cmpIndex(d, i, stt);
    var prev = ci == null ? null : d.seasons[ci];
    var st = String(s.status || "").toLowerCase();
    var sc = STATUS_COL[st] || "var(--c1)";
    var avg = s.stats.length
      ? Math.round(
          s.stats.reduce(function (a, x) {
            return a + x.value;
          }, 0) / s.stats.length,
        )
      : 0;
    var roles = (s.roles && s.roles.length ? s.roles : s.role ? [s.role] : [])
      .map(function (r) {
        return '<span class="cxd-role">' + escH(r) + "</span>";
      })
      .join("");
    var gauges = s.stats
      .map(function (x) {
        var pv = null;
        if (prev) {
          var pm = prev.stats.find(function (y) {
            return y.key === x.key;
          });
          pv = pm ? pm.value : null;
        }
        var dl = pv == null ? "" : x.value - pv;
        var dTxt = dl === "" ? "" : dl > 0 ? "+" + dl : dl < 0 ? "−" + Math.abs(dl) : "±0";
        return (
          '<div class="cxg" data-k="' +
          escH(x.key) +
          '" data-v="' +
          x.value +
          '" data-pv="' +
          (pv == null ? "" : pv) +
          '"><span class="cxg-l">' +
          escH(x.label) +
          '</span><span class="cxg-t"><i class="cxg-f"></i><i class="cxg-tipw"><i class="cxg-tip"></i></i><i class="cxg-ghw"><i class="cxg-gh"></i></i></span><span class="cxg-v">0</span><span class="cxg-d ' +
          (dl > 0 ? "up" : dl < 0 ? "dn" : "eq") +
          '">' +
          dTxt +
          "</span></div>"
        );
      })
      .join("");
    return (
      '<div class="cxd-id">' +
      (s.codename
        ? '<div class="cxd-cn"><small>Codename</small><b>' + escH(s.codename) + "</b></div>"
        : "") +
      '<div class="cxd-meta">' +
      (s.status
        ? '<span class="cxd-st" style="--sc:' + sc + '"><i></i>' + escH(s.status) + "</span>"
        : "") +
      roles +
      "</div></div>" +
      (s.impact ? '<blockquote class="cxd-q">' + escH(s.impact) + "</blockquote>" : "") +
      (s.stats.length || (s.profiles && s.profiles.length)
        ? '<div class="cxd-sh"><h4>Rune gauges</h4><span class="cxd-pi">Power index <b data-pi="' +
          avg +
          '">' +
          avg +
          "</b></span></div>" +
          (!s.stats.some(function (x) {
            return x.value > 0;
          }) &&
          !(s.profiles || []).some(function (p) {
            return p.stats.some(function (x) {
              return x.value > 0;
            });
          })
            ? '<p class="note cxd-empty" role="status">' +
              (feed() && feed().staff
                ? "No stats are recorded for this character yet, so every gauge reads zero. Staff set them in the Nexus dossier, and they appear here at once."
                : "Power stats haven’t been recorded for this character yet.") +
              "</p>"
            : "") +
          wheelHTML(s, prev, cmp) +
          '<div class="cxd-stats' +
          (cmp && prev ? " cmp" : "") +
          '">' +
          gauges +
          "</div>" +
          (prev
            ? '<div class="cxd-vsw' +
              (cmp ? " open" : "") +
              '" aria-hidden="' +
              String(!cmp) +
              '"><div class="cxd-vsr"><span>Against</span><div class="xseg cxd-vs" role="group" aria-label="Compare against"><span class="cxd-vs-lens" aria-hidden="true"></span>' +
              d.seasons
                .map(function (x, j) {
                  if (j === i) return "";
                  return (
                    '<button type="button" data-cxvs="' +
                    j +
                    '" class="' +
                    (j === ci ? "on" : "") +
                    '" aria-pressed="' +
                    (j === ci) +
                    '" tabindex="' +
                    (cmp ? 0 : -1) +
                    '">' +
                    escH(x.label) +
                    "</button>"
                  );
                })
                .join("") +
              "</div></div></div>"
            : "") +
          (prev
            ? '<p class="note cxd-cmpn">' +
              (cmp
                ? "Ghost marks show " + escH(prev.series) + " · " + escH(prev.label) + "."
                : "Turn on compare to measure this season against any other.") +
              "</p>"
            : "") +
          trendHTML(d, i, ci)
        : '<p class="note">No stat profile recorded for this season yet.</p>') +
      (function () {
        var sp = splitAbilities(s.abilities);
        if (!sp.show.length && !sp.hidden) return "";
        var meta = window.__codexAbilityMeta || {};
        var nz =
          window.__codexNorm ||
          function (x) {
            return String(x || "").toLowerCase();
          };
        var bySec = { ability: [], skill: [], role: [] };
        sp.show.forEach(function (nm) {
          var m = meta[nz(nm)];
          var sec = m && m.sector ? m.sector : "ability";
          if (!bySec[sec]) sec = "ability";
          bySec[sec].push(nm);
        });
        var defs = [
          ["ability", "Abilities this season"],
          ["skill", "Skills this season"],
          ["role", "Roles this season"],
        ];
        var blocks = defs
          .map(function (d0) {
            var list = bySec[d0[0]];
            if (!list.length) return "";
            return (
              '<div class="sec" data-sector="' +
              d0[0] +
              '"><h4>' +
              d0[1] +
              '</h4><div class="chips">' +
              list.map(abilityChip).join("") +
              "</div></div>"
            );
          })
          .join("");
        return (
          (blocks || '<div class="sec"><h4>Abilities this season</h4><p class="note">None recorded for this season.</p></div>') +
          (sp.hidden
            ? '<p class="note">' +
              sp.hidden +
              " archive entr" +
              (sp.hidden === 1 ? "y is" : "ies are") +
              " left out: the Codex lists " +
              (sp.hidden === 1 ? "it" : "them") +
              " under other characters.</p>"
            : "")
        );
      })() +
      '<div class="cxd-facts">' +
      factRow("Bloodline", s.bloodline) +
      factRow("Organizations", s.orgs) +
      factRow("Weapons", s.weapons) +
      factRow("Gender", s.gender) +
      factRow("Philosophy", s.philosophy) +
      "</div>" +
      (s.story && !(s.key === "all" && storyFor(curChar))
        ? '<p class="desc cxd-story">' + escH(s.story) + "</p>"
        : "")
    );
  }
  function restartAnim(el, cls) {
    if (!el || reduced()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function animateGauges(root, st, cmp) {
    st.ghVals = st.ghVals || {};
    root.querySelectorAll(".cxg").forEach(function (g) {
      var k = g.dataset.k;
      var v = +g.dataset.v || 0;
      var pv = g.dataset.pv === "" ? null : +g.dataset.pv;
      var fill = g.querySelector(".cxg-f");
      var tipw = g.querySelector(".cxg-tipw");
      var ghw = g.querySelector(".cxg-ghw");
      var out = g.querySelector(".cxg-v");
      var from = st.vals[k] != null ? st.vals[k] : 0;
      var setP = function (x) {
        var p = Math.max(0, Math.min(1.08, x / 100));
        fill.style.transform = "scaleX(" + p.toFixed(4) + ")";
        tipw.style.transform = "translateX(" + (p * 100 - 100).toFixed(3) + "%)";
        out.textContent = String(Math.max(0, Math.round(x)));
      };
      var sp = new Spring(from, setP, { k: 160, c: 19 });
      g._sp = sp;
      sp.to(v);
      st.vals[k] = v;
      var ghFrom = st.ghVals[k] != null ? st.ghVals[k] : pv != null && !cmp ? pv : 0;
      var ghSp = new Spring(
        ghFrom,
        function (x) {
          var p = Math.max(0, Math.min(108, x));
          ghw.style.transform = "translateX(" + (p - 100).toFixed(3) + "%)";
        },
        { k: 165, c: 19 },
      );
      g._ghSp = ghSp;
      if (pv != null) {
        ghSp.to(pv);
        st.ghVals[k] = pv;
      }
    });
  }
  /** Rune wheel + profile carousel: one selection drives petals, ghost marks, gauges and the index with springs. */
  function wireWheel(panel, season, prev, cmp, st) {
    var root = panel.querySelector(".cxw");
    if (!root) return null;
    var items = profileItems(season);
    var box = panel.querySelector(".cxd-stats");
    var pi = panel.querySelector("[data-pi]");
    var track = root.querySelector(".cxc-t");
    var cap = root.querySelector(".cxc-cap");
    var avgT = root.querySelector(".cxw-avg");
    var petals = {};
    var ghostPetals = {};
    st.pet = st.pet || {};
    st.ghPet = st.ghPet || {};
    root.querySelectorAll("g[data-k]").forEach(function (g) {
      var k = g.dataset.k;
      var path = g.querySelector(".cxw-petal");
      var tip = g.querySelector(".cxw-tip");
      petals[k] = new Spring(
        st.pet[k] || 0,
        function (v) {
          var p = Math.max(0, Math.min(1.08, v / 100));
          path.style.transform =
            "scale(" + (0.55 + 0.45 * Math.min(1, p)).toFixed(4) + "," + p.toFixed(4) + ")";
          tip.style.transform = "translateY(" + (-78 * p).toFixed(2) + "px)";
          tip.style.opacity = p < 0.02 ? "0" : "1";
        },
        { k: 150, c: 17 },
      );
    });
    root.querySelectorAll("g[data-gk]").forEach(function (g) {
      var k = g.dataset.gk;
      var path = g.querySelector(".cxw-gh-petal");
      var tip = g.querySelector(".cxw-gh-tip");
      ghostPetals[k] = new Spring(
        st.ghPet[k] || 0,
        function (v) {
          var p = Math.max(0, Math.min(1.08, v / 100));
          path.style.transform =
            "scale(" + (0.55 + 0.45 * Math.min(1, p)).toFixed(4) + "," + p.toFixed(4) + ")";
          tip.style.transform = "translateY(" + (-78 * p).toFixed(2) + "px)";
          tip.style.opacity = p < 0.02 ? "0" : "1";
        },
        { k: 140, c: 18 },
      );
    });
    var cur = 0;
    var avgSp = new Spring(
      st.avg != null ? st.avg : 0,
      function (v) {
        var r = String(Math.round(v));
        avgT.textContent = r;
        if (pi) pi.textContent = r;
      },
      { k: 160, c: 20 },
    );
    var applyGhost = function (targetSeason, show) {
      var stats = targetSeason && targetSeason.stats ? targetSeason.stats : null;
      Object.keys(ghostPetals).forEach(function (k) {
        if (!show || !stats) {
          if (!show && st.ghPet[k] == null) ghostPetals[k].to(0);
          return;
        }
        var m = stats.find(function (x) {
          return x.key === k;
        });
        var v = m ? m.value : 0;
        ghostPetals[k].to(v);
        st.ghPet[k] = v;
      });
    };
    var apply = function (idx, focus, silent) {
      cur = idx;
      var it = items[idx];
      var vals = it.stats || null;
      var sum = 0;
      var count = 0;
      Object.keys(petals).forEach(function (k) {
        var m = vals
          ? vals.find(function (x) {
              return x.key === k;
            })
          : null;
        var v = m ? m.value : 0;
        sum += v;
        count++;
        petals[k].to(v);
        st.pet[k] = v;
      });
      var avg = Math.round(sum / Math.max(1, count));
      avgSp.to(avg);
      st.avg = avg;
      root.classList.toggle("prof", idx > 0);
      if (box) {
        box.classList.toggle("prof", idx > 0);
        box.querySelectorAll(".cxg").forEach(function (g) {
          var m = vals
            ? vals.find(function (x) {
                return x.key === g.dataset.k;
              })
            : null;
          var v = m ? m.value : 0;
          if (g._sp) g._sp.to(v);
          st.vals[g.dataset.k] = v;
        });
      }
      cap.innerHTML = "<b>" + escH(it.name) + "</b><small>" + escH(it.sub) + "</small>";
      if (!silent) restartAnim(cap, "sw");
      root.querySelectorAll(".cxc-i").forEach(function (b, j) {
        b.setAttribute("aria-selected", String(j === idx));
        b.tabIndex = j === idx ? 0 : -1;
        if (j === idx) {
          var left = b.offsetLeft - track.clientWidth / 2 + b.offsetWidth / 2;
          try {
            track.scrollTo({ left: left, behavior: reduced() ? "auto" : "smooth" });
          } catch (e) {
            track.scrollLeft = left;
          }
          if (focus) b.focus({ preventScroll: true });
        }
      });
    };
    root.addEventListener("click", function (e) {
      var a = e.target.closest("[data-cxa]");
      if (a) return apply(Math.max(0, Math.min(items.length - 1, cur + +a.dataset.cxa)), false, false);
      var b = e.target.closest("[data-cxp]");
      if (b) apply(+b.dataset.cxp, false, +b.dataset.cxp === cur);
    });
    track.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Home") return apply(0, true, false);
      if (e.key === "End") return apply(items.length - 1, true, false);
      if (d) {
        e.preventDefault();
        apply(Math.max(0, Math.min(items.length - 1, cur + d)), true, false);
      }
    });
    // Start from the character profile; keep the carousel hint when there is only one stop.
    var vals0 = items[0].stats;
    var sum0 = 0;
    Object.keys(petals).forEach(function (k) {
      var m = vals0
        ? vals0.find(function (x) {
            return x.key === k;
          })
        : null;
      var v = m ? m.value : 0;
      sum0 += v;
      petals[k].to(v);
      st.pet[k] = v;
    });
    var avg0 = Math.round(sum0 / Math.max(1, Object.keys(petals).length));
    avgSp.to(avg0);
    st.avg = avg0;
    applyGhost(prev, !!(cmp && prev));
    if (items.length < 2) root.classList.add("solo");
    return {
      setCompare: function (nextPrev, nextCmp) {
        var active = !!(nextCmp && nextPrev);
        root.classList.toggle("cmp", active);
        applyGhost(nextPrev, active);
      },
    };
  }
  function placeVsLens(vsBar, st, instant) {
    if (!vsBar) return;
    var lens = vsBar.querySelector(".cxd-vs-lens");
    var on = vsBar.querySelector(".on");
    if (!lens || !on) return;
    var x = on.offsetLeft;
    var w = on.offsetWidth;
    if (!w) return;
    if (!st.vsX || instant) {
      st.vsX = new Spring(
        x,
        function (v) {
          st._vsx = v;
          lens.style.transform =
            "translateX(" + v.toFixed(2) + "px) scaleX(" + ((st._vsw || w) / 80).toFixed(4) + ")";
        },
        { k: 260, c: 26 },
      );
      st.vsW = new Spring(
        w,
        function (v) {
          st._vsw = v;
          lens.style.transform =
            "translateX(" + (st._vsx || x).toFixed(2) + "px) scaleX(" + (v / 80).toFixed(4) + ")";
        },
        { k: 260, c: 26 },
      );
      return;
    }
    st.vsX.to(x);
    st.vsW.to(w);
    var left = x - vsBar.clientWidth / 2 + w / 2;
    try {
      vsBar.scrollTo({ left: left, behavior: reduced() ? "auto" : "smooth" });
    } catch (e) {
      vsBar.scrollLeft = left;
    }
  }
  function placeLens(rail, st, instant) {
    var lens = rail.querySelector(".cxr-lens");
    var on = rail.querySelector('[aria-selected="true"]');
    if (!lens || !on) return;
    var x = on.offsetLeft;
    var w = on.offsetWidth;
    if (!st.lx || instant) {
      st.lx = new Spring(
        x,
        function (v) {
          st._x = v;
          lens.style.transform =
            "translateX(" + v.toFixed(2) + "px) scaleX(" + ((st._w || w) / 100).toFixed(4) + ")";
        },
        { k: 260, c: 26 },
      );
      st.lw = new Spring(
        w,
        function (v) {
          st._w = v;
          lens.style.transform =
            "translateX(" + (st._x || x).toFixed(2) + "px) scaleX(" + (v / 100).toFixed(4) + ")";
        },
        { k: 260, c: 26 },
      );
      return;
    }
    st.lx.to(x);
    st.lw.to(w);
    var left = x - rail.clientWidth / 2 + w / 2;
    try {
      rail.scrollTo({ left: left, behavior: reduced() ? "auto" : "smooth" });
    } catch (e) {
      rail.scrollLeft = left;
    }
  }
  function mountDossier(name) {
    var sheet = $id("sheet");
    if (!sheet || sheet.querySelector(".sealedbox") || sheet.querySelector(".cxd")) return;
    var d = dossierFor(name);
    if (!d || !d.seasons || !d.seasons.length) return;
    curChar = name;
    var st = dState[name] || (dState[name] = { i: d.seasons.length - 1, cmp: false, vals: {} });
    if (st.i >= d.seasons.length) st.i = d.seasons.length - 1;
    st.lx = null;
    st.vsX = null;
    st.vsW = null;
    st.vals = {};
    st.ghVals = {};
    st.pet = {};
    st.ghPet = {};
    st.avg = null;
    var anchor = sheet.querySelector(".desc") || sheet.querySelector(".sh-top");
    if (!anchor) return;
    var html =
      '<section class="sec cxd" aria-label="Season dossier"><div class="cxd-head"><h4>Season dossier</h4>' +
      (d.seasons.length > 1
        ? '<button class="cxd-cmp" type="button" aria-pressed="' +
          st.cmp +
          '"><i></i>Compare</button>'
        : "") +
      '</div><div class="cxr" role="tablist" aria-label="Seasons"><span class="cxr-lens" aria-hidden="true"></span>' +
      d.seasons
        .map(function (s, i) {
          return (
            '<button class="cxr-p" role="tab" type="button" data-key="' +
            escH(s.key) +
            '" data-cxs="' +
            i +
            '" aria-selected="' +
            (i === st.i) +
            '" tabindex="' +
            (i === st.i ? 0 : -1) +
            '"><small>' +
            escH(s.series || "Season") +
            "</small><b>" +
            escH(s.label) +
            "</b></button>"
          );
        })
        .join("") +
      '</div><div class="cxd-panel" role="tabpanel"></div></section>';
    anchor.insertAdjacentHTML("afterend", html);
    var root = sheet.querySelector(".cxd");
    // Wear the character's own colours, like the sheet header does.
    var top = sheet.querySelector(".sh-top");
    if (top && top.getAttribute("style")) root.setAttribute("style", top.getAttribute("style"));
    var rail = root.querySelector(".cxr");
    var panel = root.querySelector(".cxd-panel");
    var updateCompare = function (instant) {
      var ci = cmpIndex(d, st.i, st);
      var prev = ci == null ? null : d.seasons[ci];
      var active = !!(st.cmp && prev);
      var box = panel.querySelector(".cxd-stats");
      if (box) {
        box.classList.toggle("cmp", active);
        box.querySelectorAll(".cxg").forEach(function (g) {
          var k = g.dataset.k;
          var v = +g.dataset.v || 0;
          var pv = null;
          if (prev) {
            var pm = prev.stats.find(function (y) {
              return y.key === k;
            });
            pv = pm ? pm.value : null;
          }
          g.dataset.pv = pv == null ? "" : String(pv);
          if (pv != null && g._ghSp) {
            g._ghSp.to(pv);
            st.ghVals[k] = pv;
          }
          var dlEl = g.querySelector(".cxg-d");
          if (dlEl) {
            var dl = pv == null ? "" : v - pv;
            var dTxt = dl === "" ? "" : dl > 0 ? "+" + dl : dl < 0 ? "−" + Math.abs(dl) : "±0";
            dlEl.className = "cxg-d " + (dl > 0 ? "up" : dl < 0 ? "dn" : "eq");
            dlEl.textContent = dTxt;
            if (active && dl !== "") restartAnim(dlEl, "pop");
          }
        });
      }
      var vsw = panel.querySelector(".cxd-vsw");
      var vsBar = panel.querySelector(".cxd-vs");
      if (vsw) {
        vsw.classList.toggle("open", active);
        vsw.setAttribute("aria-hidden", String(!active));
        vsw.querySelectorAll("[data-cxvs]").forEach(function (b) {
          var isOn = +b.dataset.cxvs === ci;
          b.classList.toggle("on", isOn);
          b.setAttribute("aria-pressed", String(isOn));
          b.tabIndex = active ? 0 : -1;
        });
        if (active && vsBar) placeVsLens(vsBar, st, !!instant);
      }
      var cmpn = panel.querySelector(".cxd-cmpn");
      if (cmpn && prev) {
        cmpn.textContent = active
          ? "Ghost marks show " + prev.series + " · " + prev.label + "."
          : "Turn on compare to measure this season against any other.";
        restartAnim(cmpn, "sw");
      }
      panel.querySelectorAll(".cxtr-pt").forEach(function (pt) {
        pt.classList.toggle("vs", +pt.dataset.cxtrend === ci);
      });
      if (panel._wheelCtrl) panel._wheelCtrl.setCompare(prev, active);
    };
    var paint = function (dir, quiet) {
      var y0 = window.scrollY;
      var ci = cmpIndex(d, st.i, st);
      var prev = ci == null ? null : d.seasons[ci];
      st.vsX = null;
      st.vsW = null;
      st._vsx = null;
      st._vsw = null;
      panel.innerHTML = panelHTML(d, st.i, st.cmp);
      panel.classList.remove("in-l", "in-r", "in");
      if (!quiet) {
        void panel.offsetWidth;
        panel.classList.add(dir > 0 ? "in-r" : dir < 0 ? "in-l" : "in");
      }
      var cur = panel.querySelector(".cxtr-cur");
      if (cur) {
        var tx = +cur.dataset.x;
        var ty = +cur.dataset.y;
        var fx = st.trX != null ? st.trX : tx;
        var fy = st.trY != null ? st.trY : ty;
        var ox = fx;
        var oy = fy;
        var put = function () {
          cur.style.transform = "translate(" + ox.toFixed(2) + "px," + oy.toFixed(2) + "px)";
        };
        new Spring(
          fx,
          function (v) {
            ox = v;
            put();
          },
          { k: 190, c: 20 },
        ).to(tx);
        new Spring(
          fy,
          function (v) {
            oy = v;
            put();
          },
          { k: 190, c: 20 },
        ).to(ty);
        st.trX = tx;
        st.trY = ty;
      }
      if (quiet) window.scrollTo(window.scrollX, y0);
      animateGauges(panel, st, st.cmp && !!prev);
      panel._wheelCtrl = wireWheel(panel, d.seasons[st.i], prev, st.cmp, st);
      var vsBar = panel.querySelector(".cxd-vs");
      if (vsBar) {
        placeVsLens(vsBar, st, true);
        if (st.cmp) {
          requestAnimationFrame(function () {
            placeVsLens(vsBar, st, true);
          });
        }
      }
    };
    var select = function (i, focus) {
      if (i < 0 || i >= d.seasons.length || i === st.i) return;
      var dir = i > st.i ? 1 : -1;
      st.i = i;
      rail.querySelectorAll(".cxr-p").forEach(function (b, j) {
        b.setAttribute("aria-selected", String(j === i));
        b.tabIndex = j === i ? 0 : -1;
        if (j === i && focus) b.focus();
      });
      placeLens(rail, st, false);
      paint(dir);
    };
    rail.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cxs]");
      if (b) select(+b.dataset.cxs, false);
    });
    rail.addEventListener("keydown", function (e) {
      var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Home") return select(0, true);
      if (e.key === "End") return select(d.seasons.length - 1, true);
      if (n) {
        e.preventDefault();
        select(st.i + n, true);
      }
    });
    var cmpBtn = root.querySelector(".cxd-cmp");
    if (cmpBtn)
      cmpBtn.onclick = function () {
        st.cmp = !st.cmp;
        cmpBtn.setAttribute("aria-pressed", String(st.cmp));
        updateCompare(!st.vsX);
      };
    root.addEventListener("click", function (e) {
      var vs = e.target.closest("[data-cxvs]");
      if (vs) {
        var next = +vs.dataset.cxvs;
        if (next === st.cmpTo) return;
        st.cmpTo = next;
        updateCompare(false);
        return;
      }
      var tp = e.target.closest("[data-cxtrend]");
      if (tp) select(+tp.dataset.cxtrend, false);
    });
    root.addEventListener("keydown", function (e) {
      var tp = e.target.closest && e.target.closest("[data-cxtrend]");
      if (tp && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        select(+tp.dataset.cxtrend, false);
      }
    });
    placeLens(rail, st, true);
    paint(0);
    requestAnimationFrame(function () {
      placeLens(rail, st, true);
      var on = rail.querySelector('[aria-selected="true"]');
      if (on) rail.scrollLeft = on.offsetLeft - rail.clientWidth / 2 + on.offsetWidth / 2;
    });
  }
  if (typeof renderChar === "function") {
    var _rcx = renderChar;
    // eslint-disable-next-line no-global-assign
    renderChar = function (n) {
      _rcx.apply(this, arguments);
      try {
        mountDossier(n);
      } catch (e) {
        if (window.console) console.warn("[codex] dossier skipped", e);
      }
    };
  }
  window.__codexFeedUpdate = function (next) {
    window.__codexFeed = next;
    try {
      if (typeof window.__codexIndexAbilityMeta === "function") window.__codexIndexAbilityMeta(next);
      if (typeof window.__codexCardsUpdate === "function") window.__codexCardsUpdate();
      if (typeof window.__codexTierBarRefresh === "function") window.__codexTierBarRefresh();
    } catch (e) {}
  };
  window.__codexHasActiveEdit = function () {
    try {
      if (window.__codexCharEditorOpen && window.__codexCharEditorOpen()) return true;
      if ($id("cxe") || ($id("xcfm") && !$id("xcfm").hidden)) return true;
      var sl = $id("slide");
      if (sl && !sl.hidden && sl.dataset.open === "true") return true;
      var ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return true;
    } catch (e) {}
    return false;
  };
  document.addEventListener(
    "click",
    function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-edch]") : null;
      if (!btn || !btn.dataset.edch) return;
      var h =
        (window.parent && window.parent !== window && window.parent.__SCU_CODEX_HOST__) ||
        window.__SCU_CODEX_HOST__ ||
        null;
      if (
        h &&
        h.staff &&
        h.getCharacterRecord &&
        typeof window.__codexOpenCharEditor === "function"
      ) {
        if (window.__codexOpenCharEditor(btn.dataset.edch, "identity")) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    },
    true,
  );

  /* ---------- 4. spring motion on segmented controls and the reveal dial ---------- */
  var segMem = new Map();
  function segKey(seg) {
    var b = seg.querySelector("button");
    if (!b) return "";
    var attrs = Array.prototype.map
      .call(b.attributes, function (a) {
        return a.name.indexOf("data-") === 0 ? a.name : "";
      })
      .join("");
    return attrs + "|" + seg.children.length;
  }
  function decorateSeg(seg) {
    if (seg.dataset.cxSeg === "1") return;
    var on = seg.querySelector('button.on,button[aria-pressed="true"],button[aria-checked="true"]');
    if (!on) return;
    seg.dataset.cxSeg = "1";
    seg.classList.add("cx-seg");
    var ind = document.createElement("span");
    ind.className = "cx-seg-ind";
    ind.setAttribute("aria-hidden", "true");
    seg.insertBefore(ind, seg.firstChild);
    var key = segKey(seg);
    var x = on.offsetLeft;
    var w = on.offsetWidth;
    var y = on.offsetTop;
    var h = on.offsetHeight;
    ind.style.height = h + "px";
    ind.style.top = y + "px";
    var prev = segMem.get(key);
    var cx = prev ? prev.x : x;
    var cw = prev ? prev.w : w;
    var paint = function () {
      ind.style.transform =
        "translateX(" + cx.toFixed(2) + "px) scaleX(" + (cw / 100).toFixed(4) + ")";
    };
    var sx = new Spring(
      cx,
      function (v) {
        cx = v;
        paint();
      },
      { k: 300, c: 28 },
    );
    var sw = new Spring(
      cw,
      function (v) {
        cw = v;
        paint();
      },
      { k: 300, c: 28 },
    );
    sx.to(x);
    sw.to(w);
    segMem.set(key, { x: x, w: w });
    // Clicks that do not re-render (local toggles) still glide.
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || !seg.contains(b)) return;
      sx.to(b.offsetLeft);
      sw.to(b.offsetWidth);
      segMem.set(key, { x: b.offsetLeft, w: b.offsetWidth });
    });
  }
  function decorateDial(dial) {
    if (dial.dataset.cxDial === "1") return;
    dial.dataset.cxDial = "1";
    var hnd = dial.querySelector("b");
    if (!hnd) return;
    var sp = new Spring(
      1,
      function (v) {
        hnd.style.transform = "scale(" + v.toFixed(4) + ")";
      },
      { k: 380, c: 18 },
    );
    dial.addEventListener("pointerdown", function () {
      sp.to(1.45);
    });
    var up = function () {
      sp.to(1);
    };
    dial.addEventListener("pointerup", up);
    dial.addEventListener("pointercancel", up);
    dial.addEventListener("pointerleave", up);
  }
  var deco = function (root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(".xseg,.seg").forEach(decorateSeg);
    root.querySelectorAll(".dial").forEach(decorateDial);
    var slide = $id("slide");
    if (slide && !slide.hidden) patchSettings(slide);
  };

  /* ---------- 5. portraits, family relations, spoiler-mask notice ---------- */
  var REL_GROUPS = [
    ["Parents", "parent", "in"],
    ["Children", "parent", "out"],
    ["Siblings", "sibling", "both"],
    ["Spouse", "spouse", "both"],
    ["Ancestors", "ancestor", "in"],
    ["Descendants", "ancestor", "out"],
  ];
  function codexNameOf(appName) {
    var map = window.__codexNameMap || {};
    return map[appName] || null;
  }
  function relationsFor(n) {
    var f = feed();
    if (!f || !f.relations || !f.relations.length) return [];
    var out = [];
    REL_GROUPS.forEach(function (g) {
      var seen = {};
      var names = [];
      f.relations.forEach(function (r) {
        if (r.rel !== g[1]) return;
        var a = codexNameOf(r.a);
        var b = codexNameOf(r.b);
        var other = null;
        if (g[2] === "in" && b === n) other = a;
        else if (g[2] === "out" && a === n) other = b;
        else if (g[2] === "both") other = a === n ? b : b === n ? a : null;
        if (other && other !== n && !seen[other]) {
          seen[other] = 1;
          names.push(other);
        }
      });
      if (names.length) out.push({ label: g[0], names: names });
    });
    return out;
  }
  function toneOf(st) {
    var t = String(st || "").toLowerCase();
    if (/presum/.test(t)) return "presumed";
    if (/dead|deceased|killed|died/.test(t)) return "dead";
    if (/missing|unknown/.test(t)) return "missing";
    if (/seal/.test(t)) return "sealed";
    if (/retir|inactive/.test(t)) return "retired";
    if (/alive|active|return/.test(t)) return "alive";
    return "other";
  }
  function statusFor(n) {
    var f = feed();
    if (!f || !f.status) return null;
    if (f.status[n]) return f.status[n];
    var map = window.__codexNameMap || {};
    for (var app in map) if (map[app] === n && f.status[app]) return f.status[app];
    return null;
  }
  function statusHTML(n) {
    if (typeof window.__codexShieldPreset === "function" && window.__codexShieldPreset() !== "full") {
      var stNow = window.__codexApi && typeof window.__codexApi.stAt === "function" ? window.__codexApi.stAt(n) : "alive";
      if (stNow === "unseen") return "";
      var label = stNow === "dead" ? "Dead" : stNow === "returned" ? "Returned" : "Alive";
      return (
        '<section class="sec cxst" aria-label="Status history"><div class="cxst-h"><h4>Status</h4><span class="cxst-now tone-' +
        toneOf(label) +
        '"><i></i>' +
        escH(label) +
        ' at this shield point</span></div><p class="note">Full status history is hidden while your local spoiler shield is active.</p></section>'
      );
    }
    var tl = statusFor(n);
    if (!tl || !tl.steps || !tl.steps.length) return "";
    var changes = tl.steps.filter(function (x) {
      return x.transition;
    }).length;
    return (
      '<section class="sec cxst" aria-label="Status history"><div class="cxst-h"><h4>Status history</h4><span class="cxst-now tone-' +
      toneOf(tl.current) +
      '"><i></i>Now: ' +
      escH(tl.current || "Unknown") +
      "</span></div>" +
      '<ol class="cxst-chain">' +
      tl.steps
        .map(function (x, i) {
          var tag = x.season ? "button" : "div";
          return (
            '<li class="cxst-step tone-' +
            toneOf(x.status) +
            (x.transition ? " chg" : "") +
            '" style="--i:' +
            i +
            '">' +
            (i ? '<span class="cxst-link" aria-hidden="true"></span>' : "") +
            "<" +
            tag +
            ' class="cxst-node"' +
            (x.season ? ' type="button" data-cxseason="' + escH(x.season) + '"' : "") +
            ' title="' +
            escH(x.label) +
            '"><span class="cxst-gem" aria-hidden="true"></span><small>' +
            escH(x.short) +
            "</small><b>" +
            escH(x.status) +
            "</b>" +
            (x.transition && x.from ? '<em class="cxst-from">from ' + escH(x.from) + "</em>" : "") +
            "</" +
            tag +
            "></li>"
          );
        })
        .join("") +
      "</ol>" +
      '<p class="note">' +
      (changes
        ? changes + " status change" + (changes === 1 ? "" : "s") + " recorded."
        : "No status change recorded.") +
      (tl.steps.some(function (x) {
        return x.season;
      }) && document.querySelector("#sheet .cxd")
        ? " Tap a season to open it in the dossier."
        : "") +
      "</p></section>"
    );
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-cxseason]") : null;
    if (!b) return;
    var pill = document.querySelector(
      '#sheet .cxr-p[data-key="' + CSS.escape(b.dataset.cxseason) + '"]',
    );
    if (!pill) return;
    pill.click();
    var box = document.querySelector("#sheet .cxd");
    if (box) box.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  });
  /** Narrative story dossier (shared parser src/lib/story-dossier.ts, sent in the feed). */
  function storyFor(n) {
    var f = feed();
    if (!f || !f.story) return null;
    if (f.story[n]) return f.story[n];
    var map = window.__codexNameMap || {};
    for (var app in map) if (map[app] === n && f.story[app]) return f.story[app];
    return null;
  }
  function storySegHTML(entry) {
    return entry
      .map(function (sg) {
        return sg.to && !sealed(sg.to)
          ? '<button type="button" class="nmb" data-cxch="' +
              escH(sg.to) +
              '">' +
              escH(sg.t) +
              "</button>"
          : escH(sg.t);
      })
      .join("");
  }
  function firstSentence(txt, maxLen) {
    var s = String(txt || "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    var m = s.match(/^(.+?[.!?])(\s|$)/);
    var out = m ? m[1] : s;
    if (maxLen && out.length > maxLen) out = out.slice(0, maxLen).replace(/\s+\S*$/, "") + "…";
    return out;
  }
  function normBio(txt) {
    return String(txt || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  function bioHTML(n) {
    var c = null;
    try {
      c = typeof castRow === "function" ? castRow(n) : null;
    } catch (e) {}
    var g = null;
    try {
      g = (c && typeof GRP !== "undefined" && (GRP[c[5]] || GRP.custom)) || null;
    } catch (e) {}
    var d = dossierFor(n);
    var seasons = d && d.seasons ? d.seasons : [];
    var allS =
      seasons.find(function (x) {
        return x.key === "all";
      }) ||
      seasons[seasons.length - 1] ||
      null;
    var st = storyFor(n);
    var shield =
      typeof window.__codexShieldPreset === "function" ? window.__codexShieldPreset() : "full";
    var tl = shield === "full" ? statusFor(n) : null;
    var curStatus = "";
    if (shield !== "full") {
      try {
        var stNow =
          window.__codexApi && typeof window.__codexApi.stAt === "function"
            ? window.__codexApi.stAt(n)
            : "";
        if (stNow === "dead") curStatus = "Dead";
        else if (stNow === "returned") curStatus = "Returned";
        else if (stNow === "alive") curStatus = "Alive";
      } catch (e) {}
    } else {
      curStatus = (tl && tl.current) || (allS && allS.status) || (st && st.status) || "";
    }
    var evCount = 0;
    try {
      evCount = typeof EVC !== "undefined" && EVC[n] ? EVC[n].length : 0;
    } catch (e) {}
    var abCount = 0;
    try {
      abCount = typeof HOLD !== "undefined" && HOLD[n] ? HOLD[n].length : 0;
    } catch (e) {}
    var descNorm = normBio(c && c[4]);
    var lead = "";
    var usedSummary = false;
    if (st && st.summary) {
      lead = st.summary;
      usedSummary = true;
    } else if (allS && allS.story && normBio(allS.story) !== descNorm) {
      lead = allS.story;
    } else if (st && st.sections && st.sections.length) {
      var origSec = st.sections.find(function (sec) {
        return sec.key === "origin";
      });
      if (origSec && origSec.text && normBio(origSec.text) !== descNorm) {
        lead = origSec.text;
      }
    }
    var facts = [];
    var pushFact = function (label, val) {
      var v = Array.isArray(val) ? val.filter(Boolean).join(", ") : String(val || "").trim();
      if (v) facts.push({ label: label, value: v });
    };
    pushFact("Real name", c && c[1]);
    pushFact("Title", c && c[2]);
    pushFact("Codename", allS && allS.codename);
    pushFact("Group", g && g[0]);
    pushFact("Bloodline", (c && c[3]) || (allS && allS.bloodline));
    pushFact("Affiliations", allS && allS.orgs);
    pushFact("Weapons", allS && allS.weapons);
    pushFact("Gender", allS && allS.gender);
    pushFact("Philosophy", allS && allS.philosophy);
    if (evCount > 0) pushFact("Chronicle", evCount + (evCount === 1 ? " recorded event" : " recorded events"));
    if (abCount > 0) pushFact("Powers", abCount + (abCount === 1 ? " canon entry" : " canon entries"));

    var highlights = [];
    var quote = "";
    if (st && st.sections) {
      var orig = st.sections.find(function (sec) {
        return sec.key === "origin";
      });
      if (orig && orig.text && normBio(orig.text) !== normBio(lead)) {
        var ot = firstSentence(orig.text, 200);
        if (ot) highlights.push({ label: "Origin", text: ot });
      }
      var pers = st.sections.find(function (sec) {
        return sec.key === "personality";
      });
      if (pers && pers.text) {
        var pt = firstSentence(pers.text, 200);
        if (pt) highlights.push({ label: "Temperament", text: pt });
      }
      var qs = st.sections.find(function (sec) {
        return sec.key === "quotes";
      });
      if (qs && qs.items && qs.items.length) quote = qs.items[0];
    }

    if (!lead && !facts.length && !highlights.length && !quote) return { html: "", usedSummary: false };
    var tone = curStatus ? toneOf(curStatus) : "";
    var html =
      '<section class="sec cxbio" aria-label="Biographical summary">' +
      '<div class="cxbio-h"><h4>Biographical summary</h4>' +
      (curStatus
        ? '<span class="cxst-now tone-' +
          tone +
          '"><i></i>' +
          escH(curStatus) +
          "</span>"
        : "") +
      "</div>" +
      (lead ? '<p class="cxbio-lead">' + escH(lead) + "</p>" : "") +
      (facts.length
        ? '<dl class="cxbio-grid">' +
          facts
            .map(function (it) {
              return (
                '<div class="cxbio-f"><dt>' +
                escH(it.label) +
                "</dt><dd>" +
                escH(it.value) +
                "</dd></div>"
              );
            })
            .join("") +
          "</dl>"
        : "") +
      (highlights.length
        ? '<div class="cxbio-hl">' +
          highlights
            .map(function (h) {
              return (
                '<div class="cxbio-hs"><small>' +
                escH(h.label) +
                "</small><p>" +
                escH(h.text) +
                "</p></div>"
              );
            })
            .join("") +
          "</div>"
        : "") +
      (quote ? '<blockquote class="cxbio-q">' + escH(quote) + "</blockquote>" : "") +
      '<nav class="cxbio-nav" aria-label="Jump to section"></nav>' +
      "</section>";
    return { html: html, usedSummary: usedSummary };
  }
  function storyHTML(n, skipSummary) {
    var d = storyFor(n);
    var showSum = !!(d && d.summary && !skipSummary);
    var hasSec = !!(d && d.sections && d.sections.length);
    var hasSt = !!(d && d.status);
    if (!d || (!showSum && !hasSec && !hasSt)) return "";
    var body = (d.sections || [])
      .map(function (sec) {
        var inner;
        if (sec.key === "quotes") {
          inner = sec.items
            .map(function (q) {
              return '<blockquote class="cxsd-q">' + escH(q) + "</blockquote>";
            })
            .join("");
        } else if (sec.links && sec.links.length) {
          inner =
            '<ul class="cxsd-l">' +
            sec.links
              .map(function (e) {
                return "<li>" + storySegHTML(e) + "</li>";
              })
              .join("") +
            "</ul>";
        } else if (sec.items && sec.items.length > 1) {
          inner =
            '<ul class="cxsd-l">' +
            sec.items
              .map(function (x) {
                return "<li>" + escH(x) + "</li>";
              })
              .join("") +
            "</ul>";
        } else {
          inner = '<p class="cxsd-p">' + escH(sec.text) + "</p>";
        }
        return '<div class="cxsd-s"><small>' + escH(sec.label) + "</small>" + inner + "</div>";
      })
      .join("");
    return (
      '<section class="sec cxsd" aria-label="Story dossier"><h4>Story dossier</h4>' +
      (showSum ? '<p class="cxsd-sum">' + escH(d.summary) + "</p>" : "") +
      body +
      (hasSt
        ? '<div class="cxsd-s"><small>Status</small><p class="cxsd-p">' +
          escH(d.status) +
          "</p></div>"
        : "") +
      "</section>"
    );
  }
  function paintSheetExtras(name) {
    var sheet = $id("sheet");
    if (
      !sheet ||
      sheet.querySelector(".sealedbox") ||
      sheet.querySelector(".cxrel,.cxst,.cxmask,.cxsd,.cxbio")
    )
      return;
    var f = feed();
    var bioAnchor = sheet.querySelector(".desc") || sheet.querySelector(".sh-top");
    var bio = bioHTML(name);
    if (bio.html && bioAnchor) bioAnchor.insertAdjacentHTML("afterend", bio.html);
    var anchor =
      sheet.querySelector(".cxd") ||
      sheet.querySelector(".cxbio") ||
      sheet.querySelector(".desc");
    if (!anchor) return;
    var html = storyHTML(name, bio.usedSummary) + statusHTML(name);
    var groups = relationsFor(name);
    if (groups.length) {
      html +=
        '<section class="sec cxrel" aria-label="Family"><h4>Family</h4>' +
        groups
          .map(function (g) {
            return (
              '<div class="cxrel-g"><small>' +
              escH(g.label) +
              '</small><div class="chips">' +
              g.names
                .map(function (o) {
                  return (
                    '<button type="button" class="chip" data-cxch="' +
                    escH(o) +
                    '">' +
                    escH(o) +
                    "</button>"
                  );
                })
                .join("") +
              "</div></div>"
            );
          })
          .join("") +
        "</section>";
    }
    if (
      f &&
      f.masked &&
      (f.masked.characters || f.masked.series) &&
      !sheet.querySelector(".cxmask")
    ) {
      html +=
        '<p class="note cxmask" role="status">Some archive details (status, role, abilities, seasons and family) are hidden by the spoiler mask.</p>';
    }
    if (html) anchor.insertAdjacentHTML("afterend", html);
    var bioNav = sheet.querySelector(".cxbio-nav");
    if (bioNav) {
      var jumps = [
        [".cxd", "Season dossier"],
        [".cxsd", "Story dossier"],
        [".cxst", "Status history"],
        [".cxrel", "Family"],
      ].filter(function (j) {
        return !!sheet.querySelector(j[0]);
      });
      if (jumps.length) {
        bioNav.innerHTML = jumps
          .map(function (j) {
            return (
              '<button type="button" class="chip cxbio-j" data-cxbiojump="' +
              j[0] +
              '">' +
              j[1] +
              "</button>"
            );
          })
          .join("");
      } else {
        bioNav.remove();
      }
    }
  }
  document.addEventListener("click", function (e) {
    var jb = e.target && e.target.closest ? e.target.closest("[data-cxbiojump]") : null;
    if (jb) {
      var tgt = document.querySelector("#sheet " + jb.dataset.cxbiojump);
      if (tgt) tgt.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
      return;
    }
    var b = e.target && e.target.closest ? e.target.closest("[data-cxch]") : null;
    if (!b) return;
    var n = b.dataset.cxch;
    if (typeof openCharacter === "function") openCharacter(n);
  });
  /* A tap on a character must always open their sheet: if any renderer throws (stale
   * device-local data, an unexpected archive record), log it and still show the person. */
  if (typeof openCharacter === "function") {
    var _openChar = openCharacter;
    // eslint-disable-next-line no-global-assign
    openCharacter = function (n) {
      try {
        return _openChar.apply(this, arguments);
      } catch (e) {
        if (window.console) console.warn("[codex] character sheet fallback", e);
        var sh = document.getElementById("sheet");
        if (!sh) return;
        if (!sh.querySelector(".sh-top")) {
          sh.innerHTML =
            '<div class="grip"></div><div class="sh-top"><span class="tile ch"></span><div><h3>' +
            escH(n) +
            '</h3></div></div><p class="note">Some details could not be shown.</p><div class="row"><button class="btn" id="bClose">Close</button></div>';
        }
        try {
          showSh();
        } catch (e2) {
          sh.hidden = false;
          var bk = document.getElementById("sheetBack");
          if (bk) bk.hidden = false;
          sh.scrollTop = 0;
        }
      }
    };
  }
  /** Swap the glyph for the portrait in cast tiles and the sheet header (HTML only, never inside SVG graphs). */
  function swapPortrait(tile, name) {
    var url = window.__codexPortrait && window.__codexPortrait[name];
    if (!url || !tile || tile.dataset.pt === name) return;
    var svg = tile.querySelector("svg.em");
    if (!svg) return;
    var img = document.createElement("img");
    img.className = "cx-pt";
    img.alt = "";
    img.decoding = "async";
    img.loading = "lazy";
    img.src = url;
    svg.replaceWith(img);
    tile.classList.add("has-pt");
    tile.dataset.pt = name;
  }
  function paintPortraits(root) {
    if (!window.__codexPortrait) return;
    root.querySelectorAll("[data-xchar] .tile").forEach(function (t) {
      var host = t.closest("[data-xchar]");
      if (host) swapPortrait(t, host.dataset.xchar);
    });
    var top = root.querySelector("#sheet .sh-top");
    if (top) {
      var h = top.querySelector("h3");
      var t2 = top.querySelector(".tile");
      if (h && t2) swapPortrait(t2, h.textContent.trim());
    }
  }
  if (typeof renderChar === "function") {
    var _rcx2 = renderChar;
    // eslint-disable-next-line no-global-assign
    renderChar = function (n) {
      _rcx2.apply(this, arguments);
      try {
        paintSheetExtras(n);
        paintPortraits(document);
      } catch (e) {
        if (window.console) console.warn("[codex] extras skipped", e);
      }
    };
  }
  var _deco0 = deco;
  deco = function (root) {
    _deco0(root);
    try {
      paintPortraits(root || document);
    } catch (e) {}
  };
  /* Pause full-screen background ambient orbs and WebGL gradient while a sheet covers the screen or tab is hidden. */
  (function () {
    var html = document.documentElement;
    var sheet = $id("sheet");
    var sync = function () {
      var open = !!(sheet && !sheet.hidden);
      var hid = !!document.hidden;
      html.classList.toggle("cx-sheet-open", open);
      html.classList.toggle("cx-bg-paused", hid);
      try {
        if (typeof window.__codexSetVisible === "function") {
          window.__codexSetVisible(!open && !hid);
        }
      } catch (e) {}
    };
    if (sheet && typeof MutationObserver === "function") {
      new MutationObserver(sync).observe(sheet, { attributes: true, attributeFilter: ["hidden"] });
    }
    document.addEventListener("visibilitychange", sync);
    sync();
  })();

  /* ---------- 6. Bonds orrery (Codex take on the Nexus constellation) ---------- */
  // Codex's own Bloodlines web is the source of truth: blood ties inside, bonds and
  // contracts in the middle, conflicts at the edge (its own type colours).
  var RINGS = [
    { id: 1, label: "Blood" },
    { id: 2, label: "Bonds & contracts" },
    { id: 3, label: "Conflicts" },
  ];
  var BOND_COL = { 1: "#E5544A", 2: "#7FA8DC", 3: "#F2A15A" };
  var TYPE_COL = { blood: "#E5544A", bond: "#7FA8DC", contract: "#B79CFF", conflict: "#F2A15A" };
  var SYM = {
    Brothers: 1,
    Siblings: 1,
    Twins: 1,
    Married: 1,
    "Oldest friends": 1,
    "Fell in love": 1,
    Sisters: 1,
    Cousins: 1,
  };
  var bondsCenter = null;
  var bondsHide = {};
  function ringOfType(t) {
    return t === "blood" ? 1 : t === "conflict" ? 3 : 2;
  }
  /** Archive bond types mapped onto the Codex's four edge types. */
  function typeOfRel(rel) {
    if (
      /parent|child|sibling|spouse|ancestor|descend|kin|family|brother|sister|mother|father|son|daughter|cousin/.test(
        rel,
      )
    )
      return "blood";
    if (/rival|enemy|nemesis|foe|hunt|betray|kill|conflict/.test(rel)) return "conflict";
    if (/contract|pact|vow|oath/.test(rel)) return "contract";
    return "bond";
  }
  function cxName(app) {
    return codexNameOf(app) || app;
  }
  function sealed(n) {
    try {
      return API && API.stAt && API.stAt(n) === "unseen";
    } catch (e) {
      return false;
    }
  }
  function bondIndex() {
    var adj = {};
    var pairs = {};
    var key = function (a, b) {
      return a < b ? a + "|" + b : b + "|" + a;
    };
    var add = function (edge) {
      if (!edge.a || !edge.b || edge.a === edge.b) return;
      if (sealed(edge.a) || sealed(edge.b)) return;
      (adj[edge.a] = adj[edge.a] || []).push({ n: edge.b, e: edge });
      (adj[edge.b] = adj[edge.b] || []).push({ n: edge.a, e: edge });
    };
    // 1. canon: the Codex Bloodlines web
    try {
      if (typeof BL !== "undefined" && BL && BL.N && BL.E) {
        var byId = {};
        BL.N.forEach(function (n) {
          var c = null;
          try {
            c = typeof castOf === "function" ? castOf(n.n) : null;
          } catch (e) {}
          byId[n.id] = c || n.n;
        });
        BL.E.forEach(function (e) {
          var a = byId[e[0]];
          var b = byId[e[1]];
          if (!a || !b || a === b) return;
          pairs[key(a, b)] = 1;
          add({ a: a, b: b, type: e[2], label: e[3] || "", ring: ringOfType(e[2]), src: "codex" });
        });
      }
    } catch (e) {}
    // 2. archive bonds only where the Codex says nothing about that pair
    var f = feed();
    ((f && f.bonds) || []).forEach(function (b) {
      var a = cxName(b.a);
      var c = cxName(b.b);
      if (!a || !c || a === c || (pairs[key(a, c)] && !b.fresh)) return;
      var t = typeOfRel(b.rel);
      add({
        a: a,
        b: c,
        type: t,
        label: b.label ? b.rel + ": " + b.label : b.rel,
        ring: ringOfType(t),
        src: "archive",
      });
    });
    return adj;
  }
  function groupsOf(n) {
    var f = feed();
    return ((f && f.groups) || []).filter(function (g) {
      return g.members.some(function (m) {
        return cxName(m) === n;
      });
    });
  }
  function tileHTML(n, sz) {
    var url = window.__codexPortrait && window.__codexPortrait[n];
    if (url) return '<img class="cx-pt" alt="" decoding="async" src="' + escH(url) + '">';
    try {
      return typeof emC === "function" ? emC(n, sz) : "";
    } catch (e) {
      return "";
    }
  }
  function bondsHTML() {
    var f = feed();
    var adj = bondIndex();
    var names = Object.keys(adj).sort(function (a, b) {
      return adj[b].length - adj[a].length || a.localeCompare(b);
    });
    var total = 0;
    names.forEach(function (n) {
      total += adj[n].length;
    });
    total = Math.round(total / 2);
    var hero = "";
    try {
      hero = heroX(
        {
          c1: "#E48AD0",
          c2: "#FFD3F2",
          id: "balance",
          nm: "Bonds",
          bl: "The Codex Bloodlines web as an orrery: blood ties close in, bonds and contracts in the middle, conflicts at the edge. Archive bonds fill pairs the Codex is silent on. Tap anyone to bring them to the centre.",
          tier: "PEOPLE",
        },
        [
          [total, "bonds"],
          [names.length, "characters"],
          [((f && f.groups) || []).length, "groups"],
        ],
      );
    } catch (e) {
      hero = '<h2 class="xh">Bonds</h2>';
    }
    if (!names.length) {
      return (
        '<div class="xpage">' +
        hero +
        '<div class="empty"><h4>No bonds yet</h4><p>' +
        (f && f.masked && f.masked.characters
          ? "Bonds are hidden by the spoiler mask."
          : "No bonds are open yet. Move the reveal dial forward, or add bonds in the archive.") +
        "</p></div></div>"
      );
    }
    if (!bondsCenter || !adj[bondsCenter]) bondsCenter = names[0];
    var legend = RINGS.slice()
      .sort(function (a, b) {
        return a.id - b.id;
      })
      .map(function (r) {
        var count = adj[bondsCenter].filter(function (x) {
          return x.e.ring === r.id;
        }).length;
        return (
          '<button type="button" class="fc cxo-lg" data-cxring="' +
          r.id +
          '" aria-pressed="' +
          !bondsHide[r.id] +
          '" style="--bc:' +
          BOND_COL[r.id] +
          '"><i></i>' +
          escH(r.label) +
          " <b>" +
          count +
          "</b></button>"
        );
      })
      .join("");
    return (
      '<div class="xpage cxo-page">' +
      hero +
      '<div class="cxo-bar"><label class="sfield"><span>Centre on</span><input class="inp" id="cxoQ" list="cxoL" placeholder="Search a character" autocomplete="off"></label><datalist id="cxoL">' +
      names
        .map(function (n) {
          return '<option value="' + escH(n) + '"></option>';
        })
        .join("") +
      '</datalist><div class="fchips cxo-legend" role="group" aria-label="Bond rings">' +
      legend +
      "</div></div>" +
      '<div class="cxo-wrap"><div class="cxo" id="cxo" role="group" aria-label="Bond orrery"><div class="cxo-ring r1"></div><div class="cxo-ring r2"></div><div class="cxo-ring r3"></div><div class="cxo-links"></div><div class="cxo-nodes"></div></div>' +
      '<aside class="cxo-panel" id="cxoP" aria-live="polite"></aside></div></div>'
    );
  }
  var oNodes = {};
  function layoutBonds(fromName) {
    var stage = $id("cxo");
    if (!stage) return;
    var adj = bondIndex();
    var c = bondsCenter;
    document.querySelectorAll("[data-cxring]").forEach(function (lg) {
      var r = +lg.dataset.cxring;
      var b = lg.querySelector("b");
      if (b)
        b.textContent = String(
          (adj[c] || []).filter(function (x) {
            return x.e.ring === r;
          }).length,
        );
    });
    var list = (adj[c] || []).filter(function (x) {
      return !bondsHide[x.e.ring];
    });
    // one node per neighbour, closest ring wins (blood > bonds > conflicts)
    var best = {};
    list.forEach(function (x) {
      var cur = best[x.n];
      if (!cur || x.e.ring < cur.ring)
        best[x.n] = { n: x.n, ring: x.e.ring, rel: x.e.label || x.e.type, type: x.e.type };
    });
    var W = stage.clientWidth;
    var R = { 1: W * 0.2, 2: W * 0.32, 3: W * 0.44 };
    var byRing = { 1: [], 2: [], 3: [] };
    Object.keys(best).forEach(function (n) {
      byRing[best[n].ring].push(best[n]);
    });
    var target = {};
    target[c] = { x: 0, y: 0, s: 1, center: true, ring: 0 };
    var overflow = {};
    [1, 2, 3].forEach(function (ring) {
      var arr = byRing[ring].sort(function (a, b) {
        return a.n.localeCompare(b.n);
      });
      var cap = Math.max(4, Math.floor((2 * Math.PI * R[ring]) / 64));
      if (arr.length > cap) {
        overflow[ring] = arr.length - (cap - 1);
        arr = arr.slice(0, cap - 1);
      }
      var off = ring * 0.6;
      var count = arr.length + (overflow[ring] ? 1 : 0);
      arr.forEach(function (x, i) {
        var a = off + (i / Math.max(1, count)) * Math.PI * 2;
        target[x.n] = {
          x: Math.cos(a) * R[ring],
          y: Math.sin(a) * R[ring],
          s: 0.78,
          ring: ring,
          rel: x.rel,
          type: x.type,
        };
      });
      if (overflow[ring]) {
        var a2 = off + (arr.length / count) * Math.PI * 2;
        target["__more" + ring] = {
          x: Math.cos(a2) * R[ring],
          y: Math.sin(a2) * R[ring],
          s: 0.7,
          ring: ring,
          more: overflow[ring],
        };
      }
    });
    var nodesBox = stage.querySelector(".cxo-nodes");
    var start = fromName && oNodes[fromName] ? oNodes[fromName]._pos : { x: 0, y: 0 };
    // leave
    Object.keys(oNodes).forEach(function (n) {
      if (target[n]) return;
      var el = oNodes[n];
      delete oNodes[n];
      el.classList.add("out");
      el.style.transform =
        "translate(" + el._pos.x.toFixed(1) + "px," + el._pos.y.toFixed(1) + "px) scale(.4)";
      setTimeout(
        function () {
          el.remove();
        },
        reduced() ? 0 : 420,
      );
    });
    // enter / move
    Object.keys(target).forEach(function (n, idx) {
      var t = target[n];
      var el = oNodes[n];
      if (!el) {
        el = document.createElement("button");
        el.type = "button";
        el.className = "cxo-n";
        if (t.more) {
          el.innerHTML = '<span class="cxo-t more">+' + t.more + "</span><small>more</small>";
          el.dataset.cxomore = String(t.ring);
        } else {
          el.innerHTML =
            '<span class="cxo-t ch">' + tileHTML(n, 30) + "</span><small>" + escH(n) + "</small>";
          el.dataset.cxon = n;
        }
        el._pos = { x: start.x, y: start.y };
        el.style.transform = "translate(" + start.x + "px," + start.y + "px) scale(.3)";
        el.style.opacity = "0";
        nodesBox.appendChild(el);
        oNodes[n] = el;
        void el.offsetWidth;
      }
      el.classList.toggle("ctr", !!t.center);
      el.style.setProperty(
        "--bc",
        t.center ? "var(--c1)" : TYPE_COL[t.type] || BOND_COL[t.ring] || "var(--c1)",
      );
      el.style.setProperty("--d", Math.min(idx * 18, 360) + "ms");
      el.setAttribute(
        "aria-label",
        t.center
          ? n + ", centre"
          : t.more
            ? t.more + " more in this ring"
            : n + ", " + (t.rel || "bond"),
      );
      el._pos = { x: t.x, y: t.y };
      el.style.opacity = "1";
      el.style.transform =
        "translate(" +
        t.x.toFixed(1) +
        "px," +
        t.y.toFixed(1) +
        "px) scale(" +
        (t.center ? 1.45 : t.s) +
        ")";
    });
    // spokes: transform-only lines from the centre
    var links = stage.querySelector(".cxo-links");
    links.innerHTML = Object.keys(target)
      .filter(function (n) {
        return !target[n].center;
      })
      .map(function (n, i) {
        var t = target[n];
        var len = Math.hypot(t.x, t.y);
        var ang = (Math.atan2(t.y, t.x) * 180) / Math.PI;
        return (
          '<i data-n="' +
          escH(n) +
          '" style="--bc:' +
          (TYPE_COL[t.type] || BOND_COL[t.ring] || "var(--c1)") +
          ";--len:" +
          len.toFixed(1) +
          ";--ang:" +
          ang.toFixed(2) +
          "deg;--d:" +
          Math.min(i * 18, 360) +
          'ms"></i>'
        );
      })
      .join("");
    stage.classList.remove("cxo-hv");
    paintBondPanel();
  }
  function paintBondPanel() {
    var p = $id("cxoP");
    if (!p) return;
    var n = bondsCenter;
    var adj = bondIndex();
    var row = typeof castRow === "function" ? castRow(n) : [n, "", ""];
    var groups = groupsOf(n);
    var byRing = {};
    (adj[n] || []).forEach(function (x) {
      (byRing[x.e.ring] = byRing[x.e.ring] || []).push(x);
    });
    p.innerHTML =
      '<div class="cxo-ph"><span class="tile ch">' +
      tileHTML(n, 42) +
      "</span><div><h3>" +
      escH(n) +
      "</h3>" +
      (row[2] ? "<p>" + escH(row[2]) + "</p>" : "") +
      "</div></div>" +
      (groups.length
        ? '<div class="sec"><h4>Member of</h4><div class="chips">' +
          groups
            .map(function (g) {
              return (
                '<span class="chip"><i class="dot" style="background:var(--c1)"></i>' +
                escH(g.name) +
                " <small>" +
                escH(g.kind) +
                "</small></span>"
              );
            })
            .join("") +
          "</div></div>"
        : "") +
      [1, 2, 3]
        .filter(function (r) {
          return byRing[r];
        })
        .map(function (r) {
          var label = RINGS.find(function (x) {
            return x.id === r;
          }).label;
          return (
            '<div class="sec"><h4>' +
            escH(label) +
            '</h4><ul class="cxo-bl">' +
            byRing[r]
              .map(function (x) {
                var e = x.e;
                var sym = SYM[e.label];
                var who = function (nm) {
                  return nm === n
                    ? "<b>" + escH(nm) + "</b>"
                    : '<button type="button" class="nmb" data-cxon="' +
                        escH(nm) +
                        '">' +
                        escH(nm) +
                        "</button>";
                };
                var line = sym
                  ? who(e.a) + " &amp; " + who(e.b) + ": " + escH(e.label)
                  : who(e.a) + " → " + who(e.b) + (e.label ? ": " + escH(e.label) : "");
                return (
                  '<li style="--bc:' +
                  (TYPE_COL[e.type] || BOND_COL[r]) +
                  '">' +
                  line +
                  '<small class="cxo-src">' +
                  escH(e.type) +
                  (e.src === "archive" ? " · from the archive" : "") +
                  "</small></li>"
                );
              })
              .join("") +
            "</ul></div>"
          );
        })
        .join("") +
      '<div class="row"><button type="button" class="btn" data-cxodossier="' +
      escH(n) +
      '">Open dossier</button></div>';
    if (!reduced()) {
      p.style.animation = "none";
      void p.offsetWidth;
      p.style.animation = "";
    }
  }
  function setOrreryHover(stage, name) {
    if (!stage) return;
    var spokes = stage.querySelectorAll(".cxo-links i");
    if (!name || name === bondsCenter) {
      stage.classList.remove("cxo-hv");
      spokes.forEach(function (i) {
        i.classList.remove("on");
      });
      return;
    }
    stage.classList.add("cxo-hv");
    spokes.forEach(function (i) {
      i.classList.toggle("on", i.dataset.n === name);
    });
  }
  function mountBonds() {
    var stage = $id("cxo");
    if (!stage) return;
    oNodes = {};
    layoutBonds(null);
    stage.addEventListener("pointerover", function (ev) {
      var nd = ev.target && ev.target.closest ? ev.target.closest("[data-cxon]") : null;
      if (nd) setOrreryHover(stage, nd.dataset.cxon);
    });
    stage.addEventListener("pointerout", function (ev) {
      var nd = ev.target && ev.target.closest ? ev.target.closest("[data-cxon]") : null;
      if (!nd) return;
      var to = ev.relatedTarget && ev.relatedTarget.closest ? ev.relatedTarget.closest("[data-cxon]") : null;
      if (!to) setOrreryHover(stage, null);
    });
    stage.addEventListener("focusin", function (ev) {
      var nd = ev.target && ev.target.closest ? ev.target.closest("[data-cxon]") : null;
      if (nd) setOrreryHover(stage, nd.dataset.cxon);
    });
    stage.addEventListener("focusout", function (ev) {
      var to = ev.relatedTarget && ev.relatedTarget.closest ? ev.relatedTarget.closest("[data-cxon]") : null;
      if (!to) setOrreryHover(stage, null);
    });
    var q = $id("cxoQ");
    if (q)
      q.addEventListener("change", function () {
        var adj = bondIndex();
        var v = q.value.trim();
        var hit = Object.keys(adj).find(function (n) {
          return n.toLowerCase() === v.toLowerCase();
        });
        if (hit) {
          bondsCenter = hit;
          layoutBonds(null);
          q.value = "";
        }
      });
  }
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var node = t.closest("[data-cxon]");
    if (node && $id("cxo")) {
      var n = node.dataset.cxon;
      if (n === bondsCenter) return;
      var from = n;
      bondsCenter = n;
      layoutBonds(from);
      return;
    }
    var more = t.closest("[data-cxomore]");
    if (more) {
      var p = $id("cxoP");
      if (p) p.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "nearest" });
      return;
    }
    var lg = t.closest("[data-cxring]");
    if (lg) {
      var r = +lg.dataset.cxring;
      bondsHide[r] = !bondsHide[r];
      lg.setAttribute("aria-pressed", String(!bondsHide[r]));
      layoutBonds(null);
      return;
    }
    var dz = t.closest("[data-cxodossier]");
    if (dz && typeof openCharacter === "function") openCharacter(dz.dataset.cxodossier);
  });
  /** App-only destination reached through history (back button, reload, saved link). */
  function hostPageHTML(id) {
    var n = (API &&
      API.NT.find(function (m) {
        return m[0] === id;
      })) || [id, id];
    var hero = "";
    try {
      hero = heroX(
        {
          c1: "#93B6FF",
          c2: "#DCE7FF",
          id: "balance",
          nm: n[1],
          bl: "This page lives in the app. Your place in the Codex is kept.",
          tier: "OPENS IN THE APP",
        },
        [],
      );
    } catch (e) {
      hero = "<h2>" + escH(n[1]) + "</h2>";
    }
    return (
      '<div class="xpage">' +
      hero +
      '<div class="row" style="justify-content:center"><button type="button" class="btn" data-cxopen="' +
      escH(HOSTP[id]) +
      '">Open ' +
      escH(n[1]) +
      '</button><button type="button" class="btn ghost" data-nt="home">Back to the Codex home</button></div></div>'
    );
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-cxopen]") : null;
    if (b && H) {
      try {
        H.navigate(b.dataset.cxopen);
      } catch (err) {}
    }
  });
  if (H && H.badge) document.documentElement.classList.add("cx-badge");
  if (typeof viewHTML === "function") {
    var _vhx = viewHTML;
    // eslint-disable-next-line no-global-assign
    viewHTML = function () {
      if (tab === "bonds") return bondsHTML();
      if (H && HOSTP[tab]) return hostPageHTML(tab);
      return _vhx.apply(this, arguments);
    };
  }
  if (typeof render === "function") {
    var _rbx = render;
    // eslint-disable-next-line no-global-assign
    render = function () {
      _rbx.apply(this, arguments);
      if (tab === "bonds") {
        try {
          mountBonds();
        } catch (e) {
          if (window.console) console.warn("[codex] bonds skipped", e);
        }
      }
    };
  }
  // Codex's first render ran before this bridge loaded: redraw if it opened on Bonds.
  try {
    if (tab === "bonds" || (H && HOSTP[tab])) render();
  } catch (e) {}
  window.addEventListener("resize", function () {
    if (tab !== "bonds") return;
    clearTimeout(window.__cxoRz);
    window.__cxoRz = setTimeout(function () {
      layoutBonds(null);
    }, 200);
  });

  /* ---------- 7. ability ranks (I-V) on every ability chip ---------- */
  function appNamesOf(n) {
    var map = window.__codexNameMap || {};
    var out = [n];
    for (var app in map) if (map[app] === n && out.indexOf(app) < 0) out.push(app);
    return out;
  }
  function ranksOf(n) {
    var f = feed();
    if (!f || !f.ranks) return null;
    var names = appNamesOf(n);
    for (var i = 0; i < names.length; i++) if (f.ranks[names[i]]) return f.ranks[names[i]];
    return null;
  }
  function rankIn(map, ability) {
    if (!map) return 0;
    if (map[ability]) return map[ability];
    var nz =
      window.__codexNorm ||
      function (x) {
        return String(x).toLowerCase();
      };
    var want = nz(ability);
    for (var k in map) if (nz(k) === want) return map[k];
    return 0;
  }
  function rankBadge(r) {
    var f = feed();
    var meta = (f && f.rankMeta && f.rankMeta[r - 1]) || {
      roman: String(r),
      title: "",
      color: "var(--c1)",
    };
    return (
      '<span class="cx-rk rk' +
      r +
      '" style="--rk:' +
      escH(meta.color) +
      '" title="Rank ' +
      escH(meta.roman) +
      (meta.title ? " · " + escH(meta.title) : "") +
      '" aria-label="Rank ' +
      escH(meta.roman) +
      '"><i aria-hidden="true"></i>' +
      escH(meta.roman) +
      "</span>"
    );
  }
  function paintRanks() {
    var sheet = $id("sheet");
    if (!sheet || sheet.hidden) return;
    var h = sheet.querySelector(".sh-top h3");
    if (!h) return;
    var rk = ranksOf(h.textContent.trim());
    if (!rk) return;
    var pill = sheet.querySelector('.cxr-p[aria-selected="true"]');
    var sk = pill ? pill.dataset.key : null;
    var seasonMap = sk && rk.seasons ? rk.seasons[sk] : null;
    sheet.querySelectorAll(".chip[data-go], .cxd-ab, .cxc-i").forEach(function (c) {
      if (c.dataset.rk) return;
      var inSeason = !!c.closest(".cxd");
      var label = c.classList.contains("cxc-i")
        ? (c.querySelector("small") || {}).textContent
        : c.textContent;
      label = String(label || "").trim();
      if (!label || label === "Character") {
        c.dataset.rk = "0";
        return;
      }
      var r = inSeason
        ? rankIn(seasonMap, label) || rankIn(rk.base, label)
        : rankIn(rk.base, label);
      c.dataset.rk = String(r || 0);
      if (!r) return;
      if (c.classList.contains("cxc-i")) {
        var g = c.querySelector(".cxc-g");
        if (g) g.insertAdjacentHTML("afterend", rankBadge(r));
      } else c.insertAdjacentHTML("beforeend", rankBadge(r));
    });
  }
  var _deco1 = deco;
  deco = function (root) {
    _deco1(root);
    try {
      paintRanks();
    } catch (e) {}
  };

  /* ---------- 8. full-screen detail pages: a close button that is always reachable ---------- */
  function paintClose() {
    var sheet = $id("sheet");
    if (!sheet || sheet.hidden || sheet.querySelector(".cx-close")) return;
    sheet.insertAdjacentHTML(
      "afterbegin",
      '<button type="button" class="cx-close" aria-label="Close details" data-tip="Close">×</button>',
    );
  }
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest(".cx-close")) {
      try {
        closeSheet();
      } catch (err) {}
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var sheet = $id("sheet");
    var modal = $id("modal");
    if (sheet && !sheet.hidden && (!modal || modal.hidden)) {
      try {
        closeSheet();
      } catch (err) {}
    }
  });
  var _deco2 = deco;
  deco = function (root) {
    _deco2(root);
    try {
      paintClose();
    } catch (e) {}
  };

  /* ---------- 9. Codex navigation: floating glass bar, liquid pill, raised orb, tray ---------- */
  (function navFx() {
    var dock = $id("dock");
    if (!dock) return;
    document.documentElement.classList.add("cx-nav");
    // Liquid pill behind the active wing: x/y/size springs (width lags a little, so it
    // stretches as it travels and settles round).
    var pill = document.createElement("span");
    pill.className = "cx-pill";
    pill.setAttribute("aria-hidden", "true");
    document.body.appendChild(pill);
    var px = 0,
      py = 0,
      pw = 0,
      ph = 0,
      shown = false;
    var draw = function () {
      pill.style.transform = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px)";
      pill.style.width = Math.max(0, pw).toFixed(1) + "px";
      pill.style.height = Math.max(0, ph).toFixed(1) + "px";
    };
    var sx = new Spring(
      0,
      function (v) {
        px = v;
        draw();
      },
      { k: 300, c: 26 },
    );
    var sy = new Spring(
      0,
      function (v) {
        py = v;
        draw();
      },
      { k: 300, c: 26 },
    );
    var sw = new Spring(
      0,
      function (v) {
        pw = v;
        draw();
      },
      { k: 200, c: 22 },
    );
    var sh = new Spring(
      0,
      function (v) {
        ph = v;
        draw();
      },
      { k: 200, c: 22 },
    );
    var snap = true;
    function placePill() {
      var on = dock.querySelector('.dk[aria-current="true"]:not(.sig)');
      if (!on || !dock.getClientRects().length) {
        pill.classList.remove("on");
        shown = false;
        return;
      }
      var r = on.getBoundingClientRect();
      var tx = r.left + 4,
        ty = r.top + 4,
        tw = r.width - 8,
        th = r.height - 8;
      if (snap || !shown || reduced()) {
        snap = false;
        [sx, sy, sw, sh].forEach(function (sp, i) {
          var v = [tx, ty, tw, th][i];
          sp.x = v;
          sp.v = 0;
          sp.to(v);
        });
        px = tx;
        py = ty;
        pw = tw;
        ph = th;
        draw();
      } else {
        sx.to(tx);
        sy.to(ty);
        sw.to(tw);
        sh.to(th);
      }
      shown = true;
      pill.classList.add("on");
    }
    function trayItems() {
      var rib = $id("rib");
      if (!rib || rib.hidden) return;
      var sig = rib.innerHTML.length + ":" + rib.childElementCount;
      if (rib.dataset.cxTray === sig) return;
      rib.dataset.cxTray = sig;
      rib.querySelectorAll(".rb").forEach(function (it, i) {
        it.style.setProperty("--i", String(i));
      });
      rib.classList.remove("cx-tray");
      void rib.offsetWidth;
      rib.classList.add("cx-tray");
    }
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        placePill();
        trayItems();
      });
    }).observe(dock.parentNode || document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "aria-current"],
    });
    window.addEventListener("resize", function () {
      snap = true;
      placePill();
    });
    placePill();

    // gentle page flow: fade and rise, never a jolt
    var lastTab = typeof tab !== "undefined" ? tab : "";
    if (typeof render === "function") {
      var _rflow = render;
      // eslint-disable-next-line no-global-assign
      render = function () {
        var prev = lastTab;
        _rflow.apply(this, arguments);
        if (typeof tab === "undefined" || tab === prev) return;
        lastTab = tab;
        if (reduced()) return;
        var view = $id("view");
        if (!view) return;
        view.classList.remove("cx-flow", "iris");
        void view.offsetWidth;
        view.classList.add("cx-flow");
      };
    }
  })();

  /* ---------- 10. living VFX: ambient aurora + motes, staggered entrances, card tilt ---------- */
  (function vfx() {
    var amb = document.createElement("div");
    amb.className = "cx-ambient";
    amb.setAttribute("aria-hidden", "true");
    var motes = "";
    for (var i = 0; i < 22; i++) {
      var x = (i * 37.7) % 100,
        y = (i * 61.3) % 100;
      motes +=
        '<b style="left:' +
        x.toFixed(1) +
        "%;top:" +
        y.toFixed(1) +
        "%;--d:" +
        (4 + (i % 7)).toFixed(1) +
        "s;--dl:" +
        ((i % 9) * 0.6).toFixed(1) +
        's"></b>';
    }
    amb.innerHTML = '<i class="a1"></i><i class="a2"></i><i class="a3"></i>' + motes;
    document.body.insertBefore(amb, document.body.firstChild);

    var ITEMS = ".xgh,.gh,.cc,.leaf,.mini,.stycard,.lrow,.ab,.grp,.rel,.dq,.gcard";
    function stagger(root, cap) {
      if (reduced()) return;
      var list = root.querySelectorAll(ITEMS);
      var n = Math.min(list.length, cap);
      var i;
      // remove all, restart with one reflow, then add all: a reflow per card (24 forced
      // layouts in a row) made each tab switch stall on phones
      for (i = 0; i < n; i++) {
        list[i].style.setProperty("--ci", String(i));
        list[i].classList.remove("cx-in");
      }
      if (n) void root.offsetWidth;
      for (i = 0; i < n; i++) list[i].classList.add("cx-in");
    }
    // Cards rise in only when a page is first shown, never on redraws within it (filtering,
    // assigning, toggling), so lists never blank out while you use them.
    var staggeredTab = null;
    if (typeof render === "function") {
      var _rvfx = render;
      // eslint-disable-next-line no-global-assign
      render = function () {
        _rvfx.apply(this, arguments);
        var v = $id("view");
        var cur = typeof tab !== "undefined" ? tab : "";
        if (v && !render.keep && cur !== staggeredTab) {
          staggeredTab = cur;
          stagger(v, 24);
        }
      };
    }
    // detail sections cascade in whenever a new sheet is drawn
    var sheet = $id("sheet");
    if (sheet) {
      new MutationObserver(function () {
        if (sheet.hidden || reduced()) return;
        var top = sheet.querySelector(".sh-top");
        if (!top || top.dataset.cxIn === "1") return;
        top.dataset.cxIn = "1";
        var kids = sheet.children;
        for (var k = 0, n = 0; k < kids.length; k++) {
          var c = kids[k];
          if (
            c.classList.contains("cx-close") ||
            c.classList.contains("sback") ||
            c.classList.contains("grip")
          )
            continue;
          c.style.setProperty("--si", String(n++));
          c.classList.remove("cx-sin");
          void c.offsetWidth;
          c.classList.add("cx-sin");
        }
      }).observe(sheet, { childList: true });
    }
    // cards lean toward the pointer (mouse/pen only)
    if (window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
      var tilted = null;
      document.addEventListener("pointermove", function (e) {
        if (reduced()) return;
        var c = e.target && e.target.closest ? e.target.closest(".xgh,.gh,.stycard,.cc") : null;
        if (tilted && tilted !== c) {
          tilted.style.transform = "";
          tilted = null;
        }
        if (!c) return;
        var r = c.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform =
          "perspective(900px) rotateX(" +
          (-py * 3).toFixed(2) +
          "deg) rotateY(" +
          (px * 4).toFixed(2) +
          "deg) translateY(-2px)";
        tilted = c;
      });
      document.addEventListener("pointerleave", function () {
        if (tilted) tilted.style.transform = "";
        tilted = null;
      });
    }
  })();

  /* ---------- 11. automatic sync (no extra Refresh button needed) ---------- */
  window.__codexOfferRefresh = function () {
    if (!H || (window.__codexHasActiveEdit && window.__codexHasActiveEdit())) return;
    try {
      H.reload && H.reload();
    } catch (e) {}
  };

  /* ---------- 12. staff edits made in the Codex reach the archive (and so every style) ---------- */
  function cxToast(msg, bad) {
    var old = $id("cxToast");
    if (old) old.remove();
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div class="cx-toast' +
        (bad ? " bad" : "") +
        '" id="cxToast" role="status">' +
        escH(msg) +
        "</div>",
    );
    setTimeout(function () {
      var t = $id("cxToast");
      if (t) t.remove();
    }, 5200);
  }
  (function syncOut() {
    if (!H || typeof S === "undefined") return;
    var SKEY = "scu-codex-v1";
    // Story parts of the edit layer are shared with every viewer (app_settings codex_edits);
    // ability drafts stay on this device.
    var SHARED = [
      "cast",
      "newCast",
      "ev",
      "newEv",
      "delEv",
      "evSer",
      "deaths",
      "returns",
      "series",
      "roster",
      "orgs",
      "cn",
      "q",
      "journey",
    ];
    var snap = function () {
      try {
        var ed = S.ed || {};
        var story = {};
        SHARED.forEach(function (k) {
          if (k === "journey") {
            if (S.journey && typeof S.journey === "object" && Object.keys(S.journey).length) {
              story.journey = S.journey;
            } else if (ed.journey !== undefined) {
              story.journey = ed.journey;
            }
            return;
          }
          if (ed[k] !== undefined) story[k] = ed[k];
        });
        return JSON.parse(JSON.stringify(story));
      } catch (e) {
        return {};
      }
    };
    var same = function (a, b) {
      return (
        JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b)
      );
    };
    var prev = snap();
    var t = 0;
    var orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k) {
      orig.apply(this, arguments);
      if (k !== SKEY) return;
      clearTimeout(t);
      t = setTimeout(flush, 250);
    };
    window.addEventListener("pagehide", function () {
      clearTimeout(t);
      flush();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        clearTimeout(t);
        flush();
      }
    });
    // Edits made on this device before they were shared: publish them once.
    (function adopt() {
      var f = feed();
      if (!f || !f.staff || !H.saveCodexEdits || f.edits) return;
      if (!Object.keys(prev).length) return;
      H.saveCodexEdits(prev);
    })();
    function flush() {
      var f = feed();
      var next = snap();
      var before = prev;
      prev = next;
      if (!f || !f.staff || !H.saveCharacter || !H.saveSeasonTitles) return;
      if (same(next, before)) return;
      var jobs = [];
      var cast = next.cast || {};
      var bcast = before.cast || {};
      Object.keys(cast).forEach(function (n) {
        if (same(cast[n], bcast[n])) return;
        jobs.push(
          H.saveCharacter(n, {
            title: cast[n].title,
            abil: cast[n].abil,
            real: cast[n].real,
            blood: cast[n].blood,
          }),
        );
      });
      // series renamed in the Codex rename the archive series first, then season titles follow
      var listNow = function () {
        try {
          return window.__codexSeries ? window.__codexSeries() : next.series || [];
        } catch (e) {
          return next.series || [];
        }
      };
      if (next.series && !same(next.series, before.series)) {
        var baseList = before.series || (window.__codexSer0 ? window.__codexSer0() : []);
        next.series.forEach(function (sr) {
          var ps = baseList.find(function (x) {
            return x.id === sr.id;
          });
          var renamed = ps && ps.name !== sr.name && H.renameSeries;
          if (ps && !renamed && same(ps.seasons, sr.seasons)) return;
          if (renamed)
            jobs.push(
              H.renameSeries(ps.name, sr.name).then(function (r) {
                return r && !r.ok ? r : H.saveSeasonTitles(sr.name, sr.seasons || []);
              }),
            );
          else jobs.push(H.saveSeasonTitles(sr.name, sr.seasons || []));
        });
      }
      // series & season members: sync every add, un-remove, remove and un-add straight to
      // archive series_characters + entities.stats.dossier["<seriesId>:<season>"].roster
      if (H.setSeriesMember && !same(next.roster, before.roster)) {
        var r0 = before.roster || {},
          r1 = next.roster || {};
        var keys = {};
        Object.keys(r0).concat(Object.keys(r1)).forEach(function (k) {
          keys[k] = 1;
        });
        var arr = function (v) {
          return Array.isArray(v) ? v : [];
        };
        Object.keys(keys).forEach(function (k) {
          var a = r0[k] || {},
            b = r1[k] || {};
          if (same(a, b)) return;
          var parts = k.split("|");
          var sid = parts[0],
            seasonPart = parts[1];
          var seasonNum =
            seasonPart === "all" || seasonPart === undefined || seasonPart === ""
              ? null
              : parseInt(seasonPart, 10);
          if (seasonNum !== null && !(seasonNum > 0)) seasonNum = null;
          var sr = listNow().find(function (x) {
            return x.id === sid;
          });
          if (!sr) return;
          arr(b.add).forEach(function (n) {
            if (arr(a.add).indexOf(n) < 0) jobs.push(H.setSeriesMember(sr.name, n, true, seasonNum));
          });
          arr(a.rm).forEach(function (n) {
            if (arr(b.rm).indexOf(n) < 0) jobs.push(H.setSeriesMember(sr.name, n, true, seasonNum));
          });
          arr(b.rm).forEach(function (n) {
            if (arr(a.rm).indexOf(n) < 0) jobs.push(H.setSeriesMember(sr.name, n, false, seasonNum));
          });
          arr(a.add).forEach(function (n) {
            if (arr(b.add).indexOf(n) < 0) jobs.push(H.setSeriesMember(sr.name, n, false, seasonNum));
          });
        });
      }
      // deaths and returns -> the archive card's whole-story status
      if (
        H.saveStatus &&
        (!same(next.deaths, before.deaths) || !same(next.returns, before.returns))
      ) {
        var names = {};
        [next.deaths, before.deaths, next.returns, before.returns].forEach(function (m) {
          Object.keys(m || {}).forEach(function (n) {
            names[n] = 1;
          });
        });
        Object.keys(names).forEach(function (n) {
          var d0 = (before.deaths || {})[n],
            d1 = (next.deaths || {})[n];
          var r0 = (before.returns || {})[n],
            r1 = (next.returns || {})[n];
          if (same(d0, d1) && same(r0, r1)) return;
          var st =
            typeof window.__codexCanonStatus === "function"
              ? window.__codexCanonStatus(n).status
              : null;
          if (st) jobs.push(H.saveStatus(n, st));
        });
      }
      // people added in the Codex get an archive card
      if (H.addCharacter && !same(next.newCast, before.newCast)) {
        var had = {};
        (before.newCast || []).forEach(function (r) {
          had[r[0]] = 1;
        });
        (next.newCast || []).forEach(function (r) {
          if (!r || !r[0] || had[r[0]]) return;
          jobs.push(
            H.addCharacter({ name: r[0], real: r[1], title: r[2], blood: r[3], abil: r[4] }),
          );
        });
      }
      // organizations edited or created in the Codex save directly to `entities` for every UI
      if (H.saveOrg && !same(next.orgs, before.orgs) && Array.isArray(next.orgs)) {
        var bOrgs = Array.isArray(before.orgs) ? before.orgs : [];
        next.orgs.forEach(function (o) {
          if (!o || !o.name) return;
          var prevO = bOrgs.find(function (x) {
            return x && x.id === o.id;
          });
          if (prevO && same(prevO, o)) return;
          jobs.push(
            H.saveOrg(
              { name: o.name, kind: o.kind, aka: o.aka || [], desc: o.desc || "" },
              prevO ? prevO.name : undefined,
            ),
          );
        });
      }
      // everything else (events, rosters, deaths, quotes...) is shared through codex_edits
      if (H.saveCodexEdits) jobs.push(H.saveCodexEdits(next));
      if (!jobs.length) return;
      Promise.all(jobs).then(function (res) {
        var bad = res.filter(function (r) {
          return r && !r.ok;
        });
        var done = res.filter(function (r) {
          return r && r.changed;
        });
        if (bad.length) cxToast(bad[0].message || "Could not save to the archive.", true);
        else if (done.length) cxToast("Saved for every style.");
      });
    }
  })();
  // One pass per frame at most, and never postponed by spring counters ticking.
  var decoPending = false;
  var TICKERS = ".cxg-v,.cxw-avg,[data-pi]";
  new MutationObserver(function (records) {
    if (decoPending) return;
    var real = records.some(function (r) {
      var t = r.target && r.target.nodeType === 1 ? r.target : r.target && r.target.parentElement;
      return !(t && t.closest && t.closest(TICKERS));
    });
    if (!real) return;
    decoPending = true;
    requestAnimationFrame(function () {
      decoPending = false;
      deco(document.body);
    });
  }).observe(document.body, { childList: true, subtree: true });
  // Organization detail: add the archive's members and the characters whose records name the
  // group (shared helper src/lib/story-dossier.ts, sent in feed.groups), never invented members.
  if (typeof orgDetail === "function" && !orgDetail.__cxOrg) {
    var _orgDetail = orgDetail;
    var orgKey = function (s) {
      return String(s || "")
        .toLowerCase()
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/^the\s+/, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    };
    // eslint-disable-next-line no-global-assign
    orgDetail = function (id) {
      _orgDetail(id);
      try {
        var o = (typeof ORGS === "function" ? ORGS() : []).find(function (x) {
          return x.id === id;
        });
        var f = feed();
        if (!o || !f || !f.groups) return;
        var keys = [o.name].concat(o.aka || []).map(orgKey).filter(Boolean);
        var g = f.groups.find(function (x) {
          var gks = [x.name].concat(x.aka || []).map(orgKey).filter(Boolean);
          return gks.some(function (k) {
            return keys.indexOf(k) >= 0;
          });
        });
        var box =
          document.querySelector("#slide .mbox .list") ||
          (typeof SLIDE !== "undefined" && SLIDE.querySelector(".list"));
        if (!g || !box) return;
        var shown = {};
        box.querySelectorAll("[data-xc]").forEach(function (b) {
          shown[b.dataset.xc] = 1;
        });
        var chips = function (names) {
          return names
            .map(cxName)
            .filter(function (n, i, a) {
              return n && !shown[n] && !sealed(n) && a.indexOf(n) === i;
            })
            .map(function (n) {
              shown[n] = 1;
              return '<button class="chip" data-xc="' + escH(n) + '">' + escH(n) + "</button>";
            });
        };
        var mem = chips(g.members || []);
        var named = chips(g.named || []);
        var html =
          (mem.length
            ? '<h4 class="xh">Members in the archive</h4><div class="chips">' +
              mem.join("") +
              "</div>"
            : "") +
          (named.length
            ? '<h4 class="xh">Named in character records</h4><div class="chips">' +
              named.join("") +
              '</div><p class="note">From the canon and character records, not a confirmed membership.</p>'
            : "");
        if (!html) return;
        box.insertAdjacentHTML("beforeend", html);
        if (typeof wireDesk === "function" && typeof SLIDE !== "undefined") wireDesk(SLIDE);
      } catch (e) {}
    };
    orgDetail.__cxOrg = true;
  }
  if (typeof ORGS === "function" && !ORGS.__cxMerged && typeof window.__codexMergeOrgs === "function") {
    var _origORGS = ORGS;
    // eslint-disable-next-line no-global-assign
    ORGS = function () {
      return window.__codexMergeOrgs(_origORGS());
    };
    ORGS.__cxMerged = true;
  }
  deco(document.body);
})();

// ----- "Open in the Chronicle": leave the full-screen sheet and land on the event
// (the Codex reopened the same sheet on top of the Chronicle, so nothing seemed to happen)
try {
  goEvent = function (i) {
    var api = window.__codexApi || {};
    var era = evEra(i);
    var chron =
      api.NT &&
      api.NT.find(function (n) {
        return n[5] === "chron";
      });
    S.ce = era;
    var modal = document.getElementById("modal");
    if (modal) modal.hidden = true;
    if (chron && api.showTab) api.showTab(chron[0]);
    else {
      closeSheet();
      tab = "chron";
      render.keep = false;
      render();
    }
    S.ce = era;
    if (tab === "chron") {
      render.keep = false;
      render();
    }
    var tries = 0;
    (function land() {
      var row = document.querySelector('[data-xev="' + i + '"]');
      if (!row) {
        if (++tries < 20) setTimeout(land, 60);
        return;
      }
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      row.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      row.classList.remove("cx-landed");
      void row.offsetWidth;
      row.classList.add("cx-landed");
      setTimeout(function () {
        row.classList.remove("cx-landed");
      }, 2400);
    })();
  };
} catch (e) {}

/* ---------- chrome polish: crafted dock icons, header and folio chapter bar tuck away while reading ---------- */
try {
  (function chromePolish() {
    var doc = document;
    var ICON = {
      people:
        '<circle class="fl" cx="9" cy="8" r="3.3"/><circle cx="9" cy="8" r="3.3"/><path d="M3.2 19.6c.7-3.6 3-5.5 5.8-5.5s5.1 1.9 5.8 5.5"/><path d="M15 4.9a3.1 3.1 0 1 1 .6 6"/><path d="M17.1 14.3c2.1.6 3.4 2.3 3.8 5.3"/>',
      power:
        '<path class="fl" d="M13.4 2.6 5.4 13.3h5.8l-1.3 8.1 8.2-11h-5.9z"/><path d="M13.4 2.6 5.4 13.3h5.8l-1.3 8.1 8.2-11h-5.9z"/><path d="M19.6 4.2l.9-1.4M20.9 7.4l1.5-.4M3.1 17.6l-1.4.6"/>',
      time:
        '<path d="M6 2.8h12M6 21.2h12"/><path d="M7.4 2.8c0 4.8 4.6 5.6 4.6 9.2s-4.6 4.4-4.6 9.2M16.6 2.8c0 4.8-4.6 5.6-4.6 9.2s4.6 4.4 4.6 9.2"/><path class="fl" d="M8.9 19.8c.6-1.9 1.9-2.9 3.1-3.5 1.2.6 2.5 1.6 3.1 3.5z"/><path class="dt" d="M10.2 7.6h3.6L12 10.2z"/>',
      commons:
        '<circle class="fl" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4" stroke-dasharray="1.6 2.6"/><path d="M12 5.2 6.2 15.6h11.6zM12 5.2V12M6.2 15.6 12 12l5.8 3.6"/><circle class="dt" cx="12" cy="5.2" r="1.7"/><circle class="dt" cx="6.2" cy="15.6" r="1.7"/><circle class="dt" cx="17.8" cy="15.6" r="1.7"/><circle class="dt" cx="12" cy="12" r="1.3"/>',
      orb:
        '<circle class="fl" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="5.4" stroke-dasharray="1.2 1.9"/><path d="M12 1.6v2.6M12 19.8v2.6M1.6 12h2.6M19.8 12h2.6"/><path class="dt" d="M12 6.6l1.4 4 4 1.4-4 1.4-1.4 4-1.4-4-4-1.4 4-1.4z"/>',
    };
    function svg(k) {
      return '<svg class="em cx-ic" viewBox="0 0 24 24" aria-hidden="true" data-cxic="' + k + '">' + ICON[k] + "</svg>";
    }
    function iconize() {
      var dock = doc.getElementById("dock");
      if (!dock) return;
      dock.querySelectorAll(".dk").forEach(function (b) {
        var k = b.classList.contains("sig") ? "orb" : b.dataset.wing;
        if (!ICON[k]) return;
        var cur = b.querySelector("svg");
        if (cur && cur.getAttribute("data-cxic") === k) return;
        if (cur) cur.outerHTML = svg(k);
        else b.insertAdjacentHTML("afterbegin", svg(k));
      });
    }
    var dock = doc.getElementById("dock");
    if (dock) {
      iconize();
      new MutationObserver(function () {
        iconize();
      }).observe(dock, { childList: true });
    }

    // header: tuck away while reading down, back on any scroll up, near the top, or on focus
    var root = doc.documentElement;
    var lastY = window.scrollY || 0,
      qY = false;
    function onWin() {
      qY = false;
      var y = window.scrollY || 0,
        dy = y - lastY;
      if (Math.abs(dy) < 6) return;
      lastY = y;
      var tuck = y > 96 && dy > 0;
      var hd = doc.querySelector("header.top");
      try {
        if (tuck && hd && hd.querySelector(":focus-visible")) tuck = false;
      } catch (e) {}
      root.classList.toggle("cx-hd-tuck", tuck);
    }
    window.addEventListener(
      "scroll",
      function () {
        if (qY) return;
        qY = true;
        requestAnimationFrame(onWin);
      },
      { passive: true },
    );
    doc.addEventListener("focusin", function (e) {
      if (e.target && e.target.closest && e.target.closest("header.top")) root.classList.remove("cx-hd-tuck");
    });

    // folio chapter bar: once pinned, tuck it while reading down and bring it back on scroll up
    var sheet = doc.getElementById("sheet");
    if (!sheet) return;
    var lastS = 0,
      qS = false;
    function onSheet() {
      qS = false;
      var y = sheet.scrollTop,
        dy = y - lastS;
      var tabs = sheet.classList.contains("cxf") ? sheet.querySelector(".cxf-tabs") : null;
      if (!tabs) {
        sheet.classList.remove("cx-tuck");
        lastS = y;
        return;
      }
      var prev = tabs.previousElementSibling;
      var pinned = prev && prev.getBoundingClientRect().bottom < sheet.getBoundingClientRect().top + 2;
      if (!pinned) {
        sheet.classList.remove("cx-tuck");
        lastS = y;
        return;
      }
      if (Math.abs(dy) < 8) return;
      lastS = y;
      var kbd = false;
      try {
        kbd = !!tabs.querySelector(":focus-visible");
      } catch (e) {}
      // a tapped chapter keeps focus; only keyboard focus keeps the bar out
      sheet.classList.toggle("cx-tuck", dy > 0 && !kbd);
    }
    sheet.addEventListener(
      "scroll",
      function () {
        if (qS) return;
        qS = true;
        requestAnimationFrame(onSheet);
      },
      { passive: true },
    );
    sheet.addEventListener("focusin", function (e) {
      if (e.target && e.target.closest && e.target.closest(".cxf-tabs")) sheet.classList.remove("cx-tuck");
    });
    sheet.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("[data-cxft]")) sheet.classList.remove("cx-tuck");
    });
    new MutationObserver(function () {
      if (sheet.hidden) {
        sheet.classList.remove("cx-tuck");
        lastS = 0;
      }
    }).observe(sheet, { attributes: true, attributeFilter: ["hidden"] });
  })();
} catch (e) {}

/* ---------- shared rarity tier browser inside the Codex Abilities tab ---------- */
try {
  (function sharedAbilityTiers() {
    var TIERS = ["All", "Mythic", "Legendary", "Rare", "Exceptional", "Unique", "Ancient", "Standard", "Role"];
    var TCOL = {
      Mythic: "#ff2d2d",
      Legendary: "#f59e0b",
      Rare: "#38bdf8",
      Exceptional: "#a855f7",
      Unique: "#ec4899",
      Ancient: "#c084fc",
      Standard: "#94a3b8",
      Role: "#d4af37",
    };
    var activeTier = "All";
    var esc = function (s) {
      return String(s || "").replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    };
    function findCodexKey(name) {
      if (typeof BR === "undefined" || !Array.isArray(BR)) return null;
      var want = window.__codexNorm ? window.__codexNorm(name) : String(name || "").toLowerCase().trim();
      for (var bi = 0; bi < BR.length; bi++) {
        var gs = BR[bi].g || [];
        for (var gi = 0; gi < gs.length; gi++) {
          var gn = window.__codexNorm ? window.__codexNorm(String(gs[gi].n).replace(/\*$/, "")) : String(gs[gi].n).toLowerCase().trim();
          if (gn === want) return bi + "|" + gi;
          var ks = gs[gi].k || [];
          for (var li = 0; li < ks.length; li++) {
            var ln = window.__codexNorm ? window.__codexNorm(String(ks[li].n).replace(/\*$/, "")) : String(ks[li].n).toLowerCase().trim();
            if (ln === want) return bi + "|" + gi + "|" + li;
          }
        }
      }
      return null;
    }
    function listAbilities() {
      var f = window.__codexFeed || null;
      return (f && Array.isArray(f.abilities)) ? f.abilities : [];
    }
    var lastCountsSig = "";
    var lastGridHTML = "";
    var isMounting = false;
    var tierQuery = "";
    var barOpen = false;
    function syncBarOpen() {
      var wrap = document.getElementById("cxTierBar");
      var btn = document.getElementById("cxTierToggle");
      var drw = document.getElementById("cxTierDrawer");
      if (wrap) wrap.classList.toggle("open", barOpen);
      if (btn) btn.setAttribute("aria-expanded", barOpen ? "true" : "false");
      if (drw) drw.setAttribute("aria-hidden", barOpen ? "false" : "true");
      if (barOpen) requestAnimationFrame(syncHints);
    }
    function syncActiveBadge() {
      var badge = document.getElementById("cxTierBadge");
      if (!badge) return;
      var parts = [];
      if (activeTier && activeTier !== "All") parts.push(activeTier);
      if (tierQuery && tierQuery.trim()) parts.push('"' + tierQuery.trim() + '"');
      if (parts.length) {
        badge.textContent = parts.join(" · ");
        badge.hidden = false;
      } else {
        badge.textContent = "";
        badge.hidden = true;
      }
    }
    function setBarOpen(next, focusSearch) {
      barOpen = !!next;
      syncBarOpen();
      if (barOpen && focusSearch) {
        var inp = document.getElementById("cxTierSearch");
        if (inp && (!window.matchMedia || !window.matchMedia("(pointer: coarse)").matches)) {
          try { inp.focus({ preventScroll: true }); } catch (e) {}
        }
      }
    }
    function isOwnNode(node) {
      return !!(node && node.nodeType === 1 && (node.id === "cxTierBar" || node.id === "cxTierGrid"));
    }
    function syncHints() {
      var listEl = document.getElementById("cxTierList");
      var rowEl = document.getElementById("cxTierRow");
      if (!listEl || !rowEl) return;
      var max = listEl.scrollWidth - listEl.clientWidth;
      var hasLeft = listEl.scrollLeft > 4;
      var hasRight = max > 4 && listEl.scrollLeft < max - 4;
      rowEl.classList.toggle("has-left", hasLeft);
      rowEl.classList.toggle("has-right", hasRight);
      var lBtn = rowEl.querySelector(".cx-tbar-hint.l");
      var rBtn = rowEl.querySelector(".cx-tbar-hint.r");
      if (lBtn) lBtn.disabled = !hasLeft;
      if (rBtn) rBtn.disabled = !hasRight;
    }
    function applyTierFilterInPlace() {
      var listEl = document.getElementById("cxTierList");
      if (!listEl) return;
      var q = tierQuery.trim().toLowerCase();
      var shown = 0;
      var chips = listEl.querySelectorAll(".cx-tchip");
      for (var i = 0; i < chips.length; i++) {
        var chip = chips[i];
        var t = chip.getAttribute("data-cxtier") || "";
        var label = t === "All" ? "codex view all" : t.toLowerCase();
        var match = !q || label.indexOf(q) !== -1;
        chip.hidden = !match;
        if (match) shown++;
        chip.setAttribute("aria-selected", activeTier === t ? "true" : "false");
      }
      var emptyEl = document.getElementById("cxTierEmpty");
      if (emptyEl) emptyEl.hidden = shown > 0;
      var sel = document.getElementById("cxTierSelect");
      if (sel && sel.value !== activeTier) sel.value = activeTier;
      var clr = document.getElementById("cxTierClear");
      if (clr) clr.hidden = !tierQuery;
      syncActiveBadge();
      requestAnimationFrame(syncHints);
    }
    function mount() {
      if (isMounting) return;
      isMounting = true;
      try {
        var view = document.getElementById("view");
        if (!view) return;
        var onTrees = typeof tab !== "undefined" && tab === "trees";
        var oldBar = document.getElementById("cxTierBar");
        var oldGrid = document.getElementById("cxTierGrid");
        if (!onTrees) {
          if (oldBar) oldBar.remove();
          if (oldGrid) oldGrid.remove();
          lastCountsSig = "";
          lastGridHTML = "";
          view.classList.remove("cx-tier-filtering");
          return;
        }
        var list = listAbilities();
        if (!list.length) return;
        var counts = { All: list.length };
        list.forEach(function (a) {
          if (a && a.tier) counts[a.tier] = (counts[a.tier] || 0) + 1;
        });
        var availTiers = TIERS.filter(function (t) {
          return t === "All" || (counts[t] || 0) > 0;
        });
        var barHost = null;
        try {
          barHost = (window.parent !== window && window.parent.__SCU_CODEX_HOST__) || window.__codexHost || null;
        } catch (e) {
          barHost = window.__codexHost || null;
        }
        var canCreateAb = !!(barHost && barHost.admin && barHost.createAbility);
        var undoStack = (barHost && Array.isArray(barHost.abUndoStack) ? barHost.abUndoStack : window.__codexAbUndoStack) || [];
        var lastUndo = canCreateAb && undoStack.length ? undoStack[undoStack.length - 1] : null;
        var undoSig = lastUndo ? lastUndo.kind + ":" + lastUndo.key + ":" + undoStack.length : "";
        var countsSig = availTiers.map(function (t) { return t + ":" + (counts[t] || 0); }).join("|") + "|c:" + (canCreateAb ? 1 : 0) + "|u:" + undoSig;
        if (!oldBar || countsSig !== lastCountsSig) {
          var prevList = document.getElementById("cxTierList");
          var prevScroll = prevList ? prevList.scrollLeft : 0;
          var chipsHTML = availTiers
            .map(function (t) {
              var c = counts[t] || 0;
              var col = TCOL[t] || "var(--c1)";
              var on = activeTier === t;
              return (
                '<button type="button" role="tab" class="cx-tchip" data-cxtier="' +
                t +
                '" aria-selected="' +
                on +
                '" style="--tc:' +
                col +
                '">' +
                (t === "All" ? "Codex View (All)" : esc(t)) +
                " <small>" +
                c +
                "</small></button>"
              );
            })
            .join("");
          var optsHTML = availTiers
            .map(function (t) {
              var c = counts[t] || 0;
              return (
                '<option value="' +
                t +
                '"' +
                (activeTier === t ? " selected" : "") +
                ">" +
                (t === "All" ? "All tiers" : esc(t)) +
                " (" +
                c +
                ")</option>"
              );
            })
            .join("");
          var activeBadgeText = [];
          if (activeTier && activeTier !== "All") activeBadgeText.push(activeTier);
          if (tierQuery && tierQuery.trim()) activeBadgeText.push('"' + tierQuery.trim() + '"');
          var barHTML =
            '<div class="cx-tbar-wrap' + (barOpen ? " open" : "") + '" id="cxTierBar">' +
            '<button type="button" id="cxTierToggle" class="cx-tbar-handle" aria-expanded="' + (barOpen ? "true" : "false") + '" aria-controls="cxTierDrawer">' +
            '<span class="cx-tbar-grab" aria-hidden="true"></span>' +
            '<span class="cx-tbar-htxt">Filters &amp; tiers' + (lastUndo ? ' · Undo ready' : '') + '</span>' +
            '<span class="cx-tbar-badge" id="cxTierBadge"' + (activeBadgeText.length ? "" : " hidden") + ">" + esc(activeBadgeText.join(" · ")) + "</span>" +
            '<svg class="cx-tbar-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
            "</button>" +
            '<div class="cx-tbar-drawer" id="cxTierDrawer" aria-hidden="' + (barOpen ? "false" : "true") + '">' +
            '<div class="cx-tbar-inner">' +
            '<div class="cx-tbar-tools">' +
            '<div class="cx-tbar-search">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
            '<input type="search" id="cxTierSearch" value="' +
            esc(tierQuery) +
            '" placeholder="Find tier (Mythic, Rare…)" aria-label="Filter ability tiers" autocomplete="off">' +
            '<button type="button" id="cxTierClear" class="cx-tbar-clr" aria-label="Clear tier filter"' +
            (tierQuery ? "" : " hidden") +
            ">&times;</button>" +
            "</div>" +
            '<label class="cx-tbar-selwrap">' +
            '<select id="cxTierSelect" class="cx-tbar-sel" aria-label="Jump to ability tier">' +
            optsHTML +
            "</select>" +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
            "</label>" +
            (canCreateAb
              ? '<button type="button" id="cxCreateAb" class="cx-ab-create">+ Create</button>'
              : "") +
            (lastUndo
              ? '<button type="button" id="cxUndoAb" class="cx-ab-undo" title="Undo ' +
                esc(lastUndo.kind === "delete" ? "delete " : "create ") +
                esc(lastUndo.label) +
                '">Undo</button>'
              : "") +
            "</div>" +
            '<div class="cx-tbar-row" id="cxTierRow">' +
            '<button type="button" class="cx-tbar-hint l" data-cxtscroll="-1" aria-label="Scroll tiers left" disabled>' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>' +
            "</button>" +
            '<div class="cx-tbar" id="cxTierList" role="tablist" aria-label="Ability rarity tiers">' +
            chipsHTML +
            '<span class="cx-tbar-empty" id="cxTierEmpty" hidden>No matching tier</span>' +
            "</div>" +
            '<button type="button" class="cx-tbar-hint r" data-cxtscroll="1" aria-label="Scroll tiers right">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>' +
            "</button>" +
            "</div>" +
            "</div>" +
            "</div>" +
            "</div>";
          if (!oldBar) view.insertAdjacentHTML("afterbegin", barHTML);
          else oldBar.outerHTML = barHTML;
          lastCountsSig = countsSig;
          var nextList = document.getElementById("cxTierList");
          if (nextList) {
            if (prevScroll) nextList.scrollLeft = prevScroll;
            nextList.addEventListener("scroll", syncHints, { passive: true });
          }
          applyTierFilterInPlace();
          syncBarOpen();
        } else {
          applyTierFilterInPlace();
          syncBarOpen();
        }
        var host = window.__codexHost || null;
        var canAdmin = !!(host && host.admin && host.saveAbilityMeta);
        if (activeTier === "All") {
          view.classList.remove("cx-tier-filtering");
          if (oldGrid) oldGrid.remove();
          lastGridHTML = "";
          return;
        }
        view.classList.add("cx-tier-filtering");
        var filtered = list
          .filter(function (a) {
            return a && a.tier === activeTier;
          })
          .sort(function (a, b) {
            return String(a.name).localeCompare(String(b.name));
          });
        var gridHTML =
          '<div class="cx-tgrid" id="cxTierGrid" data-tier="' +
          esc(activeTier) +
          '">' +
          filtered
            .map(function (a) {
              var col = a.color || TCOL[a.tier] || "#94a3b8";
              var ck = findCodexKey(a.name);
              var h = Array.isArray(a.holders) && a.holders.length ? a.holders.slice(0, 4).join(", ") : "";
              return (
                '<article class="cx-tcard" style="--tc:' +
                esc(col) +
                '"' +
                (ck ? ' data-cxtk="' + esc(ck) + '" role="button" tabindex="0"' : "") +
                ">" +
                '<div class="cx-tcard-h"><b>' +
                esc(a.name) +
                '</b><span class="cx-atier" style="--tc:' +
                esc(col) +
                '">' +
                esc(a.tier) +
                "</span>" +
                (a.group ? '<span class="cx-agroup">' + esc(a.group) + "</span>" : "") +
                (canAdmin && ck
                  ? '<button type="button" class="cx-tedit" data-cxte="' +
                    esc(ck) +
                    '" aria-label="Edit ' +
                    esc(a.name) +
                    '">Edit</button>'
                  : "") +
                "</div>" +
                (a.desc ? '<p class="cx-tcard-d">' + esc(a.desc) + "</p>" : "") +
                (h ? '<small class="cx-tcard-w">' + esc(h) + "</small>" : "") +
                "</article>"
              );
            })
            .join("") +
          "</div>";
        var barNow = document.getElementById("cxTierBar");
        if (!oldGrid) {
          if (barNow) barNow.insertAdjacentHTML("afterend", gridHTML);
          lastGridHTML = gridHTML;
        } else if (gridHTML !== lastGridHTML) {
          oldGrid.outerHTML = gridHTML;
          lastGridHTML = gridHTML;
        }
      } finally {
        isMounting = false;
      }
    }
    function selectTier(nextTier) {
      activeTier = nextTier || "All";
      mount();
      var activeChip = document.querySelector('#cxTierList [data-cxtier="' + activeTier + '"]');
      if (activeChip && !activeChip.hidden && activeChip.scrollIntoView) {
        activeChip.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
      requestAnimationFrame(syncHints);
    }
    window.__codexTierBarRefresh = mount;
    window.addEventListener("resize", syncHints, { passive: true });
    document.addEventListener("input", function (e) {
      if (e.target && e.target.id === "cxTierSearch") {
        tierQuery = e.target.value || "";
        applyTierFilterInPlace();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.target && e.target.id === "cxTierSearch" && e.key === "Enter") {
        var first = document.querySelector("#cxTierList .cx-tchip:not([hidden])");
        if (first) {
          e.preventDefault();
          selectTier(first.getAttribute("data-cxtier") || "All");
        }
      }
    });
    document.addEventListener("change", function (e) {
      if (e.target && e.target.id === "cxTierSelect") {
        selectTier(e.target.value || "All");
      }
    });
    document.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("#cxTierToggle")) {
        setBarOpen(!barOpen, true);
        return;
      }
      var sc = e.target && e.target.closest ? e.target.closest("[data-cxtscroll]") : null;
      if (sc) {
        var listEl = document.getElementById("cxTierList");
        if (listEl) {
          var dir = Number(sc.getAttribute("data-cxtscroll")) || 1;
          var step = Math.max(160, Math.round(listEl.clientWidth * 0.65));
          listEl.scrollBy({ left: dir * step, behavior: "smooth" });
        }
        return;
      }
      if (e.target && e.target.closest && e.target.closest("#cxTierClear")) {
        tierQuery = "";
        var inp = document.getElementById("cxTierSearch");
        if (inp) {
          inp.value = "";
          inp.focus();
        }
        applyTierFilterInPlace();
        return;
      }
      var tb = e.target && e.target.closest ? e.target.closest("[data-cxtier]") : null;
      if (tb) {
        selectTier(tb.getAttribute("data-cxtier") || "All");
        return;
      }
      if (e.target && e.target.closest && e.target.closest("#cxCreateAb")) {
        if (window.__codexCreateAbility) window.__codexCreateAbility();
        return;
      }
      if (e.target && e.target.closest && e.target.closest("#cxUndoAb")) {
        if (window.__codexRunLastAbUndo) window.__codexRunLastAbUndo();
        return;
      }
      var ed = e.target && e.target.closest ? e.target.closest("[data-cxte]") : null;
      if (ed) {
        e.stopPropagation();
        var ek = ed.getAttribute("data-cxte");
        if (ek && window.__codexCards && window.__codexCards.open) window.__codexCards.open("ab", ek);
        return;
      }
      var card = e.target && e.target.closest ? e.target.closest("[data-cxtk]") : null;
      if (card && typeof openSheet === "function") {
        var k = card.getAttribute("data-cxtk");
        if (k) openSheet(k);
      }
    });
    // Touch pull-down to open / pull-up to close the filter drawer
    var pullStartY = null;
    var pullOnHandle = false;
    var pullStartedAtTop = false;
    document.addEventListener("touchstart", function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      var tgt = e.target;
      if (!tgt || !document.getElementById("cxTierBar")) { pullStartY = null; return; }
      pullOnHandle = !!(tgt.closest && tgt.closest("#cxTierToggle"));
      var insideHud = !!(tgt.closest && tgt.closest(".hud"));
      var inView = !!(tgt.closest && tgt.closest("#view"));
      var scY = window.scrollY || document.documentElement.scrollTop || 0;
      pullStartedAtTop = inView && !insideHud && scY <= 2;
      pullStartY = (pullOnHandle || pullStartedAtTop) ? e.touches[0].clientY : null;
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (pullStartY === null || !e.touches || e.touches.length !== 1) return;
      var dy = e.touches[0].clientY - pullStartY;
      if (!barOpen && dy > 28 && (pullOnHandle || pullStartedAtTop)) {
        setBarOpen(true, false);
        pullStartY = null;
      } else if (barOpen && dy < -28 && pullOnHandle) {
        setBarOpen(false, false);
        pullStartY = null;
      }
    }, { passive: true });
    document.addEventListener("touchend", function () { pullStartY = null; }, { passive: true });
    window.__codexOnAbUndoChange = function () {
      try {
        mount();
      } catch (e) {}
    };
    var viewEl = document.getElementById("view");
    if (viewEl) {
      var queued = false;
      new MutationObserver(function (recs) {
        if (isMounting || queued) return;
        var own = recs.every(function (r) {
          for (var i = 0; i < r.addedNodes.length; i++) {
            if (!isOwnNode(r.addedNodes[i])) return false;
          }
          for (var j = 0; j < r.removedNodes.length; j++) {
            if (!isOwnNode(r.removedNodes[j])) return false;
          }
          return true;
        });
        if (own) return;
        queued = true;
        requestAnimationFrame(function () {
          queued = false;
          mount();
        });
      }).observe(viewEl, { childList: true });
      mount();
    }
  })();
} catch (e) {}

/* ---------- Start Here guide, local reader spoiler shield, Core Chronicle toggle, lightweight mode & mobile Search ---------- */
try {
  (function () {
    var SHIELD_KEY = "scu-reader-shield-v1";
    var OPEN_KEY = "scu-start-here-open-v1";
    var EXTRAS_KEY = "scu-chron-archive-extras-v1";
    var LIGHT_KEY = "scu-lightweight-v1";
    var SHIELD_OPTS = [
      ["full", "Full story (no shield)", "Full story"],
      ["pre-sentinels", "Before Sentinels (prequel eras)", "Before S1"],
      ["s1", "Through Sentinels Season 1", "Up to S1"],
      ["s2", "Through Sentinels Season 2", "Up to S2"],
      ["s3", "Through Sentinels Season 3", "Up to S3"],
      ["s4", "Through Sentinels Season 4", "Up to S4"],
      ["s5", "Through Sentinels Season 5", "Up to S5"],
      ["redline", "Through Redline (before Between Worlds)", "Up to Redline"],
    ];

    function api() {
      return window.__codexApi || null;
    }
    function lsGet(k) {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    }
    function lsSet(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (e) {}
    }
    function getPreset() {
      var raw = lsGet(SHIELD_KEY);
      for (var i = 0; i < SHIELD_OPTS.length; i++) {
        if (SHIELD_OPTS[i][0] === raw) return raw;
      }
      return "full";
    }
    function optFor(preset) {
      for (var i = 0; i < SHIELD_OPTS.length; i++) {
        if (SHIELD_OPTS[i][0] === preset) return SHIELD_OPTS[i];
      }
      return SHIELD_OPTS[0];
    }
    function isGuideOpen() {
      return lsGet(OPEN_KEY) !== "0";
    }
    function showExtras() {
      return lsGet(EXTRAS_KEY) === "1";
    }
    function isLight() {
      return lsGet(LIGHT_KEY) === "1";
    }
    function applyLight(on) {
      document.documentElement.dataset.lightweight = on ? "on" : "off";
      if (typeof window.__codexSyncLightweight === "function") {
        window.__codexSyncLightweight();
      }
    }
    applyLight(isLight());

    function enhanceSearchButton() {
      var b = document.getElementById("bSearch");
      if (!b || b.classList.contains("cx-search-btn")) return;
      b.classList.add("cx-search-btn");
      b.setAttribute("aria-label", "Search Codex");
      b.setAttribute("title", "Search");
      var lbl = document.createElement("span");
      lbl.className = "cx-search-lbl";
      lbl.textContent = "Search";
      b.appendChild(lbl);
    }
    enhanceSearchButton();

    function esc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
        return c === "&"
          ? "&amp;"
          : c === "<"
            ? "&lt;"
            : c === ">"
              ? "&gt;"
              : c === '"'
                ? "&quot;"
                : "&#39;";
      });
    }
    function cutoffIndex(preset, evList) {
      if (typeof window.__codexShieldCut === "function") {
        return window.__codexShieldCut(evList);
      }
      if (preset === "full" || !Array.isArray(evList)) return Infinity;
      return Infinity;
    }
    function isOwn(n) {
      if (!n || n.nodeType !== 1) return false;
      return (
        n.id === "cxStartHere" ||
        n.id === "cxChronToggle" ||
        n.id === "cxShieldNote" ||
        n.id === "cxCastShieldNote" ||
        (n.closest && n.closest("#cxStartHere,#cxChronToggle,#cxShieldNote,#cxCastShieldNote"))
      );
    }
    function curTab() {
      var a = api();
      if (a && typeof a.getTab === "function") return a.getTab();
      return typeof tab !== "undefined" ? tab : "";
    }
    function switchTab(t) {
      var btn = document.querySelector('#navbar button[data-tab="' + t + '"]');
      if (btn) btn.click();
    }
    function rerenderCodex() {
      var a = api();
      if (a && typeof a.render === "function") {
        a.render();
      } else if (typeof render === "function") {
        render();
      }
    }

    var isPainting = false;
    function applyCastShield() {
      var view = document.getElementById("view");
      if (!view) return;
      var oldCastNote = document.getElementById("cxCastShieldNote");
      if (curTab() !== "cast") {
        if (oldCastNote) oldCastNote.remove();
        return;
      }
      var preset = getPreset();
      var activeOpt = optFor(preset);
      var a = api();
      var stFn = a && typeof a.stAt === "function" ? a.stAt : null;
      var cards = view.querySelectorAll(".cgrid2 [data-xchar], .cxv-list [data-xchar]");
      var hidden = 0;
      for (var i = 0; i < cards.length; i++) {
        var el = cards[i];
        var nm = el.getAttribute("data-xchar") || "";
        var unseen =
          preset !== "full" &&
          (el.classList.contains("sealed") || (stFn && nm && stFn(nm) === "unseen"));
        el.style.display = unseen ? "none" : "";
        if (unseen) hidden++;
      }
      if (preset !== "full" && hidden > 0) {
        var html =
          '<div id="cxCastShieldNote" class="cx-shnote" role="status">Hiding <b>' +
          hidden +
          "</b> unintroduced character" +
          (hidden === 1 ? "" : "s") +
          " and rewinding later deaths for your <b>" +
          esc(activeOpt[2]) +
          '</b> shield. <button type="button" data-cxshclear="1">Show all</button></div>';
        var grid = view.querySelector(".cgrid2, .cxv-list");
        if (grid) {
          if (oldCastNote) {
            var tmp = document.createElement("div");
            tmp.innerHTML = html;
            if (oldCastNote.innerHTML !== tmp.firstChild.innerHTML) oldCastNote.outerHTML = html;
          } else {
            grid.insertAdjacentHTML("beforebegin", html);
          }
        }
      } else if (oldCastNote) {
        oldCastNote.remove();
      }
    }

    function applyChronState() {
      var a = api();
      var ERAS_L = a && Array.isArray(a.ERAS) ? a.ERAS : typeof ERAS !== "undefined" ? ERAS : null;
      var EV_L = a && Array.isArray(a.EV) ? a.EV : typeof EV !== "undefined" ? EV : null;
      if (curTab() !== "chron" || !ERAS_L || !EV_L) {
        var staleBar = document.getElementById("cxChronToggle");
        var staleNote = document.getElementById("cxShieldNote");
        if (staleBar) staleBar.remove();
        if (staleNote) staleNote.remove();
        return;
      }
      var view = document.getElementById("view");
      if (!view) return;
      var extras = showExtras();
      var preset = getPreset();
      var activeOpt = optFor(preset);
      var archIdx = -1;
      var archCount = 0;
      for (var i = 0; i < ERAS_L.length; i++) {
        if (ERAS_L[i] && ERAS_L[i].id === "archive") archIdx = i;
      }
      for (var j = 0; j < EV_L.length; j++) {
        if (EV_L[j] && EV_L[j].e === "archive") archCount++;
      }

      // Redirect away from the "From the archive" era when Core Chronicle is active.
      if (!extras && archIdx >= 0 && a && typeof a.getCe === "function" && a.getCe() === archIdx) {
        var sentIdx = -1;
        for (var k = 0; k < ERAS_L.length; k++) {
          if (ERAS_L[k] && ERAS_L[k].id === "sentinels") sentIdx = k;
        }
        a.setCe(sentIdx >= 0 ? sentIdx : 0);
        rerenderCodex();
        return;
      }

      // Hide/show the "From the archive" orb in the Chronicle era strip.
      if (archIdx >= 0) {
        var eraBtns = view.querySelectorAll(".orbs > button");
        if (eraBtns.length === ERAS_L.length) {
          eraBtns[archIdx].style.display = extras ? "" : "none";
        }
      }

      // Render Core Chronicle vs + Archive extras toggle.
      var coreCount = EV_L.length - archCount;
      var oldBar = document.getElementById("cxChronToggle");
      if (archCount > 0) {
        var barHtml =
          '<div id="cxChronToggle" class="cx-ctog" role="group" aria-label="Chronicle scope">' +
          '<button type="button" data-cxchron="core" aria-pressed="' +
          (!extras) +
          '" class="' +
          (!extras ? "on" : "") +
          '">Core Chronicle (' +
          coreCount +
          ")</button>" +
          '<button type="button" data-cxchron="extras" aria-pressed="' +
          extras +
          '" class="' +
          (extras ? "on" : "") +
          '">+ Archive extras (' +
          archCount +
          ")</button></div>";
        if (!oldBar) {
          var anchor = document.getElementById("cxStartHere");
          if (anchor && anchor.parentNode === view) anchor.insertAdjacentHTML("afterend", barHtml);
          else view.insertAdjacentHTML("afterbegin", barHtml);
        } else {
          var tmp = document.createElement("div");
          tmp.innerHTML = barHtml;
          if (oldBar.innerHTML !== tmp.firstChild.innerHTML) oldBar.outerHTML = barHtml;
        }
      } else if (oldBar) {
        oldBar.remove();
      }

      // Apply local reader spoiler shield to Chronicle event rows.
      var cutoff = cutoffIndex(preset, EV_L);
      var hidden = 0;
      var rows = view.querySelectorAll("#tree [data-xev]");
      for (var r = 0; r < rows.length; r++) {
        var idx = Number(rows[r].getAttribute("data-xev"));
        var evObj = EV_L[idx];
        var sealed =
          preset !== "full" &&
          evObj &&
          evObj.e !== "archive" &&
          cutoff >= 0 &&
          cutoff !== Infinity &&
          idx > cutoff;
        rows[r].style.display = sealed ? "none" : "";
        if (sealed) hidden++;
      }
      var oldNote = document.getElementById("cxShieldNote");
      if (preset !== "full" && hidden > 0) {
        var noteHtml =
          '<div id="cxShieldNote" class="cx-shnote" role="status">Hiding <b>' +
          hidden +
          "</b> later event" +
          (hidden === 1 ? "" : "s") +
          " with your <b>" +
          esc(activeOpt[2]) +
          '</b> shield. <button type="button" data-cxshclear="1">Show all</button></div>';
        var tree = document.getElementById("tree");
        if (tree) {
          if (oldNote) {
            var tmp2 = document.createElement("div");
            tmp2.innerHTML = noteHtml;
            if (oldNote.innerHTML !== tmp2.firstChild.innerHTML) oldNote.outerHTML = noteHtml;
          } else {
            tree.insertAdjacentHTML("beforebegin", noteHtml);
          }
        }
      } else if (oldNote) {
        oldNote.remove();
      }
    }

    function paint() {
      if (isPainting) return;
      var view = document.getElementById("view");
      if (!view) return;
      isPainting = true;
      try {
        enhanceSearchButton();
        var open = isGuideOpen();
        var preset = getPreset();
        var activeOpt = optFor(preset);
        var light = isLight();
        var html = "";
        if (!open) {
          html =
            '<div id="cxStartHere" class="cx-sh-min">' +
            '<button type="button" class="cx-sh-pill" data-cxshopen="1">Start here</button>' +
            (preset !== "full"
              ? '<button type="button" class="cx-sh-pill shield" data-cxshopen="1">Shield: ' +
                esc(activeOpt[2]) +
                "</button>"
              : "") +
            '<button type="button" class="cx-sh-pill' +
            (light ? " lite" : "") +
            '" data-cxlight="1" aria-pressed="' +
            light +
            '">' +
            (light ? "Battery saver: On" : "Battery saver") +
            "</button>" +
            "</div>";
        } else {
          var opts = SHIELD_OPTS.map(function (o) {
            return (
              '<option value="' +
              esc(o[0]) +
              '"' +
              (o[0] === preset ? " selected" : "") +
              ">" +
              esc(o[1]) +
              "</option>"
            );
          }).join("");
          html =
            '<section id="cxStartHere" class="cx-sh" aria-label="Start here guide">' +
            '<div class="cx-sh-top"><div><b>New to the SCU? Start here</b>' +
            "<p>Order: <strong>Sentinels S1–S5</strong> → <strong>Redline</strong> → <strong>Between Worlds</strong> → Standalone Epics.</p></div>" +
            '<button type="button" class="cx-sh-x" data-cxshclose="1" aria-label="Hide Start here guide">×</button></div>' +
            '<label class="cx-sh-row"><span>My spoiler shield</span>' +
            '<select id="cxShieldSel" aria-label="My local spoiler shield">' +
            opts +
            "</select></label>" +
            '<small class="cx-sh-note">Hides unintroduced cast &amp; rewinds future deaths on this device only · never changes staff masks</small>' +
            '<div class="cx-sh-links">' +
            '<button type="button" data-cxgo="chron">Core Chronicle</button>' +
            '<button type="button" data-cxgo="cast">Core Cast</button>' +
            '<button type="button" class="cx-sh-lite' +
            (light ? " on" : "") +
            '" data-cxlight="1" aria-pressed="' +
            light +
            '">' +
            (light ? "Battery saver: On" : "Battery saver: Off") +
            "</button>" +
            "</div></section>";
        }
        var existing = document.getElementById("cxStartHere");
        if (!existing) {
          view.insertAdjacentHTML("afterbegin", html);
        } else {
          var tmp = document.createElement("div");
          tmp.innerHTML = html;
          var nextEl = tmp.firstChild;
          if (existing.className !== nextEl.className || existing.innerHTML !== nextEl.innerHTML) {
            existing.outerHTML = html;
          }
        }
        applyChronState();
        applyCastShield();
      } finally {
        isPainting = false;
      }
    }

    document.addEventListener("change", function (e) {
      if (e.target && e.target.id === "cxShieldSel") {
        lsSet(SHIELD_KEY, e.target.value || "full");
        rerenderCodex();
        paint();
      }
    });
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-cxshopen]")) {
        lsSet(OPEN_KEY, "1");
        paint();
        return;
      }
      if (t.closest("[data-cxshclose]")) {
        lsSet(OPEN_KEY, "0");
        paint();
        return;
      }
      if (t.closest("[data-cxshclear]")) {
        lsSet(SHIELD_KEY, "full");
        rerenderCodex();
        paint();
        return;
      }
      if (t.closest("[data-cxlight]")) {
        var next = !isLight();
        lsSet(LIGHT_KEY, next ? "1" : "0");
        applyLight(next);
        paint();
        return;
      }
      var go = t.closest("[data-cxgo]");
      if (go) {
        switchTab(go.getAttribute("data-cxgo"));
        return;
      }
      var ch = t.closest("[data-cxchron]");
      if (ch) {
        lsSet(EXTRAS_KEY, ch.getAttribute("data-cxchron") === "extras" ? "1" : "0");
        paint();
      }
    });
    window.addEventListener("storage", function (e) {
      if (e.key === LIGHT_KEY) {
        applyLight(isLight());
        paint();
        return;
      }
      if (e.key === SHIELD_KEY) {
        rerenderCodex();
        paint();
        return;
      }
      if (e.key === OPEN_KEY || e.key === EXTRAS_KEY) paint();
    });

    var viewEl = document.getElementById("view");
    if (viewEl) {
      var q2 = false;
      new MutationObserver(function (recs) {
        if (isPainting || q2) return;
        var allOwn = recs.every(function (r) {
          for (var i = 0; i < r.addedNodes.length; i++) if (!isOwn(r.addedNodes[i])) return false;
          for (var j = 0; j < r.removedNodes.length; j++)
            if (!isOwn(r.removedNodes[j])) return false;
          return true;
        });
        if (allOwn) return;
        q2 = true;
        requestAnimationFrame(function () {
          q2 = false;
          paint();
        });
      }).observe(viewEl, { childList: true });
      paint();
    }
  })();
} catch (e) {}
