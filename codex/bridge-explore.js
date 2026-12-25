/* SCU Codex: Cast filtering/sorting/ability previews, Timeline arc recaps & filters,
 * Atlas realm search, enhanced Versus side-by-side comparison, Folio spoiler-safe
 * progression strip, and Lineage ring filters.
 * Respects spoiler shield (S.pos / stAt), masked("char"/"series"), and reduced motion.
 * Never uses data-sty or window.alert. */
(function () {
  "use strict";

  var $ = function (id) {
    return document.getElementById(id);
  };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var api = function () {
    return window.__codexApi || {};
  };
  var feed = function () {
    return window.__codexFeed || null;
  };
  var nz = function (s) {
    return window.__codexNorm
      ? window.__codexNorm(s)
      : String(s || "")
          .toLowerCase()
          .trim();
  };
  var masked = function (k) {
    var f = feed();
    return !!(f && f.masked && f.masked[k]);
  };
  var curTab = function () {
    var a = api();
    return typeof a.getTab === "function" ? a.getTab() : typeof tab !== "undefined" ? tab : "";
  };
  var stAtSafe = function (n) {
    try {
      var a = api();
      if (typeof a.stAt === "function") return a.stAt(n);
    } catch (e) {}
    return "alive";
  };
  var holdOf = function (n) {
    try {
      var a = api();
      if (typeof a.getHold === "function") return a.getHold(n) || [];
      if (typeof HOLD !== "undefined" && HOLD[n]) return HOLD[n];
    } catch (e) {}
    return [];
  };
  var abilityNames = function (n, max) {
    var list = holdOf(n)
      .slice()
      .sort(function (a, b) {
        return (a.n || 99) - (b.n || 99);
      });
    var out = [];
    for (var i = 0; i < list.length && out.length < (max || 3); i++) {
      try {
        if (typeof info === "function") {
          var inf = info(list[i].k);
          if (inf && inf.name) out.push(inf.name);
        }
      } catch (e) {}
    }
    return out;
  };
  var eventsOf = function (n) {
    try {
      var a = api();
      var evc = (a && a.EVC) || (typeof EVC !== "undefined" ? EVC : null);
      if (!evc || !evc[n]) return [];
      var p = a && typeof a.getPos === "function" ? a.getPos() : null;
      return evc[n].filter(function (i) {
        return p == null || i <= p;
      });
    } catch (e) {}
    return [];
  };
  var dossierOf = function (n) {
    var f = feed();
    if (!f || !f.dossiers) return null;
    if (f.dossiers[n]) return f.dossiers[n];
    var map = window.__codexNameMap || {};
    for (var app in map) {
      if (map[app] === n && f.dossiers[app]) return f.dossiers[app];
    }
    var want = nz(n);
    for (var k in f.dossiers) {
      if (nz(k) === want) return f.dossiers[k];
    }
    return null;
  };

  /* ---------- shared reading tracker (mirrors src/lib/reading-tracker.ts) ---------- */
  var TRACK_KEY = "scu-reading-tracker-v1";
  function readTrackMap() {
    try {
      var raw = localStorage.getItem(TRACK_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
      return {};
    }
  }
  function saveTrackMap(map) {
    try {
      localStorage.setItem(TRACK_KEY, JSON.stringify(map));
    } catch (e) {}
  }
  function trackKey(name) {
    return String(name || "")
      .trim()
      .toLowerCase();
  }
  function getTrack(name) {
    var k = trackKey(name);
    var m = readTrackMap();
    var e = m[k];
    if (!e || typeof e !== "object") return { status: "unread", bookmarked: false, updatedAt: 0 };
    var st = e.status === "reading" || e.status === "read" ? e.status : "unread";
    return { status: st, bookmarked: e.bookmarked === true, updatedAt: Number(e.updatedAt) || 0 };
  }
  function writeTrack(name, next) {
    var k = trackKey(name);
    if (!k) return;
    var m = readTrackMap();
    if (!next.bookmarked && next.status === "unread") {
      delete m[k];
    } else {
      m[k] = { status: next.status, bookmarked: !!next.bookmarked, updatedAt: Date.now() };
    }
    saveTrackMap(m);
  }
  function nextStatus(st) {
    return st === "unread" ? "reading" : st === "reading" ? "read" : "unread";
  }
  function statusLabel(st) {
    return st === "reading" ? "Reading" : st === "read" ? "Read" : "Unread";
  }

  /* ---------- persistent filter state ---------- */
  var state = {
    castStatus: "all",
    castTrait: "all",
    castSort: "default",
    chronFilter: "all",
    chronQ: "",
    atlasQ: "",
  };
  try {
    var saved = JSON.parse(sessionStorage.getItem("cx-explore-st") || "null");
    if (saved) Object.assign(state, saved);
  } catch (e) {}
  function saveSt() {
    try {
      sessionStorage.setItem("cx-explore-st", JSON.stringify(state));
    } catch (e) {}
  }

  /* ---------- 1. CAST: filters, sorting, live ability preview ---------- */
  function decorateCastCards(grid) {
    var cards = grid.querySelectorAll("[data-xchar]");
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i];
      if (!el.dataset.cxOrigIdx) el.dataset.cxOrigIdx = String(i);
      // Only add ability preview line on classic .xgh cards (banners already render ability bars)
      if (el.classList.contains("xgh") && !el.querySelector(".cxe-abprev")) {
        var nm = el.getAttribute("data-xchar") || "";
        var abs = abilityNames(nm, 2);
        var gt = el.querySelector(".gt");
        if (gt && abs.length) {
          var prev = document.createElement("span");
          prev.className = "cxe-abprev";
          prev.textContent = abs.join(" · ");
          gt.appendChild(prev);
        }
        var st = stAtSafe(nm);
        if (gt && st && st !== "alive" && st !== "unseen") {
          var tag = document.createElement("em");
          tag.className = "cxe-sttag s-" + st;
          tag.textContent = st === "dead" ? "Deceased" : "Returned";
          gt.appendChild(tag);
        }
      }
      var cardName = el.getAttribute("data-xchar") || "";
      var tr = getTrack(cardName);
      el.classList.toggle("cxe-saved", !!tr.bookmarked);
      var oldDot = el.querySelector(".cxe-bkdot");
      if (tr.bookmarked && !oldDot) {
        var dot = document.createElement("span");
        dot.className = "cxe-bkdot";
        dot.title = "Saved to reading list";
        dot.setAttribute("aria-label", "Saved");
        dot.textContent = "★";
        el.appendChild(dot);
      } else if (!tr.bookmarked && oldDot) {
        oldDot.remove();
      }
    }
  }

  function applyCastFilter(grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-xchar]"));
    if (!cards.length) return;
    decorateCastCards(grid);

    var shown = 0;
    var total = 0;
    cards.forEach(function (el) {
      var nm = el.getAttribute("data-xchar") || "";
      var st = stAtSafe(nm);
      if (st === "unseen") {
        el.removeAttribute("data-cxfilt-hide");
        return;
      }
      total++;
      var ok = true;
      if (state.castStatus !== "all" && st !== state.castStatus) ok = false;
      if (ok && state.castTrait === "powers" && holdOf(nm).length === 0) ok = false;
      if (ok && state.castTrait === "chron" && eventsOf(nm).length === 0) ok = false;
      if (ok && state.castTrait === "bookmarked" && !getTrack(nm).bookmarked) ok = false;
      if (ok) {
        el.classList.remove("cxe-hide");
        shown++;
      } else {
        el.classList.add("cxe-hide");
      }
    });

    // Sort cards smoothly in DOM
    var sorted = cards.slice().sort(function (a, b) {
      var na = a.getAttribute("data-xchar") || "";
      var nb = b.getAttribute("data-xchar") || "";
      if (state.castSort === "az") return na.localeCompare(nb);
      if (state.castSort === "powers") {
        return holdOf(nb).length - holdOf(na).length || na.localeCompare(nb);
      }
      if (state.castSort === "events") {
        return eventsOf(nb).length - eventsOf(na).length || na.localeCompare(nb);
      }
      return (+a.dataset.cxOrigIdx || 0) - (+b.dataset.cxOrigIdx || 0);
    });
    var changed = false;
    for (var j = 0; j < sorted.length; j++) {
      if (grid.children[j] !== sorted[j]) {
        changed = true;
        break;
      }
    }
    if (changed) {
      var frag = document.createDocumentFragment();
      sorted.forEach(function (el) {
        frag.appendChild(el);
      });
      grid.appendChild(frag);
    }

    var cnt = $("cxeCastCnt");
    if (cnt) cnt.textContent = shown + " of " + total;
  }

  function enhanceCast() {
    var view = $("view");
    if (!view) return;
    if (curTab() !== "cast") return;
    var grid = view.querySelector(".cgrid2, .cxv-list");
    if (!grid) return;

    var bar = $("cxCastBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "cxCastBar";
      bar.className = "cxe-bar";
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "Filter and sort cast");
      var sChip = function (id, lbl) {
        return (
          '<button type="button" class="cxe-chip' +
          (state.castStatus === id ? " on" : "") +
          '" data-cxes="' +
          id +
          '" aria-pressed="' +
          (state.castStatus === id) +
          '">' +
          lbl +
          "</button>"
        );
      };
      var tChip = function (id, lbl) {
        return (
          '<button type="button" class="cxe-chip alt' +
          (state.castTrait === id ? " on" : "") +
          '" data-cxet="' +
          id +
          '" aria-pressed="' +
          (state.castTrait === id) +
          '">' +
          lbl +
          "</button>"
        );
      };
      bar.innerHTML =
        '<div class="cxe-chips">' +
        sChip("all", "All") +
        sChip("alive", "Alive") +
        sChip("dead", "Dead") +
        sChip("returned", "Returned") +
        '<span class="cxe-sep" aria-hidden="true"></span>' +
        tChip("powers", "With powers") +
        tChip("chron", "In Chronicle") +
        tChip("bookmarked", "★ Saved") +
        "</div>" +
        '<div class="cxe-meta">' +
        '<span class="cxe-cnt" id="cxeCastCnt"></span>' +
        '<label class="cxe-sort"><span>Sort</span><select id="cxCastSort" aria-label="Sort characters">' +
        '<option value="default"' +
        (state.castSort === "default" ? " selected" : "") +
        ">Story order</option>" +
        '<option value="az"' +
        (state.castSort === "az" ? " selected" : "") +
        ">Name A–Z</option>" +
        '<option value="powers"' +
        (state.castSort === "powers" ? " selected" : "") +
        ">Most powers</option>" +
        '<option value="events"' +
        (state.castSort === "events" ? " selected" : "") +
        ">Most events</option>" +
        "</select></label></div>";
      grid.parentNode.insertBefore(bar, grid);
    }
    applyCastFilter(grid);
  }

  /* ---------- 2. CHRONICLE / TIMELINE: era progress, recap card & filters ---------- */
  function enhanceChron() {
    var view = $("view");
    if (!view || curTab() !== "chron") return;
    var tree = $("tree");
    if (!tree) return;
    var a = api();
    var ERAS_L = a.ERAS || (typeof ERAS !== "undefined" ? ERAS : []);
    var EV_L = a.EV || (typeof EV !== "undefined" ? EV : []);
    var ce = typeof a.getCe === "function" ? a.getCe() : typeof S !== "undefined" ? S.ce : 0;
    var pos = typeof a.getPos === "function" ? a.getPos() : null;
    if (!ERAS_L.length || !EV_L.length) return;
    var era = ERAS_L[ce] || ERAS_L[0];

    var rows = Array.prototype.slice.call(tree.querySelectorAll("[data-xev]"));
    var visibleEvs = [];
    var deaths = 0;
    var whoCount = {};
    rows.forEach(function (row) {
      var idx = +row.getAttribute("data-xev");
      var ev = EV_L[idx];
      if (!ev) return;
      if (ev.d) row.classList.add("cxe-dead");
      if (pos != null && idx > pos) return;
      visibleEvs.push({ idx: idx, ev: ev, row: row });
      if (ev.d) deaths++;
      (ev.w || []).forEach(function (w) {
        whoCount[w] = (whoCount[w] || 0) + 1;
      });
    });

    var topWho = Object.keys(whoCount)
      .sort(function (x, y) {
        return whoCount[y] - whoCount[x];
      })
      .slice(0, 5);

    var oldBar = $("cxChronBar");
    if (oldBar) oldBar.remove();
    var bar = document.createElement("div");
    bar.id = "cxChronBar";
    bar.className = "cxe-chron";
    var fChip = function (id, lbl) {
      return (
        '<button type="button" class="cxe-chip' +
        (state.chronFilter === id ? " on" : "") +
        '" data-cxecf="' +
        id +
        '" aria-pressed="' +
        (state.chronFilter === id) +
        '">' +
        lbl +
        "</button>"
      );
    };
    bar.innerHTML =
      '<div class="cxe-era-nav">' +
      '<button type="button" class="cxe-step" data-cxce="-1"' +
      (ce <= 0 ? " disabled" : "") +
      ' aria-label="Previous era">‹ Prev era</button>' +
      '<div class="cxe-era-mid"><small>Era ' +
      (ce + 1) +
      " of " +
      ERAS_L.length +
      "</small><b>" +
      esc(era.name || era.id) +
      "</b></div>" +
      '<button type="button" class="cxe-step" data-cxce="1"' +
      (ce >= ERAS_L.length - 1 ? " disabled" : "") +
      ' aria-label="Next era">Next era ›</button>' +
      "</div>" +
      (visibleEvs.length
        ? '<div class="cxe-recap" role="region" aria-label="Spoiler-safe era recap">' +
          '<div class="cxe-recap-stats">' +
          "<span><b>" +
          visibleEvs.length +
          "</b> open events</span>" +
          "<span><b>" +
          deaths +
          "</b> " +
          (deaths === 1 ? "death" : "deaths") +
          "</span>" +
          (pos != null ? '<span class="cxe-shbadge">Spoiler-safe</span>' : "") +
          "</div>" +
          (topWho.length
            ? '<div class="cxe-recap-who"><small>Most active</small><div class="chips">' +
              topWho
                .map(function (w) {
                  return (
                    '<button type="button" class="chip" data-cxch="' +
                    esc(w) +
                    '">' +
                    esc(w) +
                    "<em>" +
                    whoCount[w] +
                    "</em></button>"
                  );
                })
                .join("") +
              "</div></div>"
            : "") +
          "</div>"
        : "") +
      '<div class="cxe-bar compact">' +
      '<div class="cxe-chips">' +
      fChip("all", "All") +
      fChip("deaths", "Deaths") +
      fChip("major", "Major turns") +
      "</div>" +
      '<input type="search" class="cxe-inp" id="cxChronQ" placeholder="Filter events…" value="' +
      esc(state.chronQ) +
      '" autocomplete="off" aria-label="Filter era events">' +
      "</div>";
    tree.parentNode.insertBefore(bar, tree);

    var q = state.chronQ.trim().toLowerCase();
    var shown = 0;
    visibleEvs.forEach(function (it) {
      var ev = it.ev;
      var ok = true;
      if (state.chronFilter === "deaths" && !ev.d) ok = false;
      if (state.chronFilter === "major" && (ev.w || []).length < 3 && !ev.d) ok = false;
      if (ok && q) {
        var blob = (
          ev.t +
          " " +
          (ev.y || "") +
          " " +
          (ev.w || []).join(" ") +
          " " +
          (ev.d || "")
        ).toLowerCase();
        if (blob.indexOf(q) < 0) ok = false;
      }
      var wrap = it.row.closest(".grp") || it.row;
      wrap.classList.toggle("cxe-hide", !ok);
      if (ok) shown++;
    });
    var emptyOld = tree.querySelector(".cxe-empty");
    if (emptyOld) emptyOld.remove();
    if (shown === 0 && visibleEvs.length > 0) {
      tree.insertAdjacentHTML(
        "beforeend",
        '<p class="empty cxe-empty">No events in this era match that filter.</p>',
      );
    }
  }

  /* ---------- 3. ATLAS: realm & landmark search bar ---------- */
  function enhanceAtlas() {
    var view = $("view");
    if (!view || curTab() !== "map") return;
    var places = view.querySelector(".ca-places");
    if (!places) return;
    var bar = $("cxAtlasBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "cxAtlasBar";
      bar.className = "cxe-atlas-bar";
      bar.innerHTML =
        '<input type="search" class="cxe-inp" id="cxAtlasQ" placeholder="Find a realm or place…" value="' +
        esc(state.atlasQ) +
        '" autocomplete="off" aria-label="Search realms and places">' +
        '<span class="cxe-cnt" id="cxeAtlasCnt"></span>';
      places.parentNode.insertBefore(bar, places);
    }
    var q = state.atlasQ.trim().toLowerCase();
    var btns = Array.prototype.slice.call(places.querySelectorAll(".ca-place"));
    var shown = 0;
    btns.forEach(function (b) {
      var ok = !q || (b.textContent || "").toLowerCase().indexOf(q) >= 0;
      b.classList.toggle("cxe-hide", !ok);
      if (ok) shown++;
    });
    var realmCards = view.querySelectorAll(".ca-realm");
    realmCards.forEach(function (rc) {
      var ok = !q || (rc.textContent || "").toLowerCase().indexOf(q) >= 0;
      rc.classList.toggle("cxe-hide", !ok);
    });
    var cnt = $("cxeAtlasCnt");
    if (cnt) cnt.textContent = shown + " of " + btns.length + " realms";
  }

  /* ---------- 4. VERSUS: side-by-side stat bars, ratio bar & bond callout ---------- */
  function sharedTie(A, B) {
    var out = [];
    try {
      if (typeof BL !== "undefined" && BL && BL.N && BL.E) {
        var byId = {};
        BL.N.forEach(function (x) {
          byId[x.id] = typeof castOf === "function" ? castOf(x.n) || x.n : x.n;
        });
        BL.E.forEach(function (e) {
          var a = byId[e[0]];
          var b = byId[e[1]];
          if ((a === A && b === B) || (a === B && b === A)) {
            out.push({ type: e[2] || "bond", label: e[3] || e[2] || "Connected" });
          }
        });
      }
    } catch (e) {}
    var f = feed();
    var cx = function (nm) {
      return (window.__codexNameMap && window.__codexNameMap[nm]) || nm;
    };
    if (f && f.bonds) {
      f.bonds.forEach(function (b) {
        var a = cx(b.a);
        var c = cx(b.b);
        if ((a === A && c === B) || (a === B && c === A)) {
          var lbl = b.label ? b.rel + ": " + b.label : b.rel;
          if (
            !out.some(function (x) {
              return nz(x.label) === nz(lbl);
            })
          ) {
            out.push({
              type: /enemy|rival|kill|conflict/.test(String(b.rel)) ? "conflict" : "bond",
              label: lbl,
            });
          }
        }
      });
    }
    return out.slice(0, 3);
  }

  function enhanceVersus() {
    var out = $("vsOut");
    var selA = $("vsA");
    var selB = $("vsB");
    if (!out || !selA || !selB || curTab() !== "versus") return;
    if (out.querySelector(".cxe-vs-extra")) return;

    // Add Swap button next to #vsGo
    var form = $("vsForm");
    if (form && !$("cxVsSwap")) {
      var sw = document.createElement("button");
      sw.id = "cxVsSwap";
      sw.type = "button";
      sw.className = "btn ghost cxe-swap";
      sw.textContent = "⇄ Swap";
      form.appendChild(sw);
    }

    var A = selA.value;
    var B = selB.value;
    if (!A || !B || A === B) return;

    var parts = [];
    // Bond/conflict callout
    if (!masked("char")) {
      var ties = sharedTie(A, B);
      if (ties.length) {
        parts.push(
          '<div class="cxe-vs-ties"><small>Direct ties</small><div class="chips">' +
            ties
              .map(function (t) {
                return '<span class="chip cxe-tie-' + esc(t.type) + '">' + esc(t.label) + "</span>";
              })
              .join("") +
            "</div></div>",
        );
      }
      // Shared ability branches & elemental/law contrasts + D3 cluster diagram
      var brColors = {
        aether: "#b79cff",
        judgement: "#ffc93d",
        sun: "#ff9f1c",
        moon: "#9db4ff",
        balance: "#7dd3fc",
        order: "#a5f3fc",
        chaos: "#fb7185",
        light: "#fde047",
        shadow: "#94a3b8",
        fire: "#f97316",
        water: "#38bdf8",
        earth: "#d97706",
        air: "#6ee7b7",
        lightning: "#60a5fa",
        life: "#4ade80",
        time: "#22d3ee",
        space: "#818cf8",
        blood: "#f43f5e",
        curse: "#d946ef",
        mind: "#c084fc",
        arcane: "#60a5fa",
        energy: "#38bdf8",
      };
      var brOf = function (n) {
        var map = {};
        var list = holdOf(n);
        for (var i = 0; i < list.length; i++) {
          try {
            var inf = typeof info === "function" ? info(list[i].k) : null;
            if (!inf) continue;
            var brId = inf.br && typeof inf.br === "object" ? inf.br.id : "";
            var brNm = inf.br && typeof inf.br === "object" ? inf.br.nm : String(inf.br || "");
            var txt = (brId + " " + brNm + " " + (inf.name || "")).toLowerCase();
            var addB = function (k, lbl) {
              map[k] = map[k] ? { lbl: lbl, c: map[k].c + 1 } : { lbl: lbl, c: 1 };
            };
            if (/aether|void/.test(txt)) addB("aether", "Aether");
            else if (/judgement|verdict/.test(txt)) addB("judgement", "Judgement");
            else if (/order/.test(txt)) addB("order", "Order");
            else if (/chaos/.test(txt)) addB("chaos", "Chaos");
            else if (/sun|solar/.test(txt)) addB("sun", "Sun");
            else if (/moon|lunar/.test(txt)) addB("moon", "Moon");
            else if (/light|radiant/.test(txt)) addB("light", "Light");
            else if (/shadow|dark|umbr|night/.test(txt)) addB("shadow", "Shadow");
            else if (/fire|flame|pyro|inferno/.test(txt)) addB("fire", "Fire");
            else if (/water|hydro|cryo|ice|aqua/.test(txt)) addB("water", "Water");
            else if (/earth|geo|stone|quake/.test(txt)) addB("earth", "Earth");
            else if (/air|wind|gale|storm|sky/.test(txt)) addB("air", "Air");
            else if (/lightning|electro|thunder|astrapo/.test(txt)) addB("lightning", "Lightning");
            else if (/time|chrono|tempo/.test(txt)) addB("time", "Time");
            else if (/space|spatial|rift|portal/.test(txt)) addB("space", "Space");
            else if (/blood|hemom|crimson/.test(txt)) addB("blood", "Blood");
            else if (/curse|hex|demonic/.test(txt)) addB("curse", "Curse");
            else if (/life|heal|vital/.test(txt)) addB("life", "Life");
            else if (/mind|dream|psych/.test(txt)) addB("mind", "Mind");
            else if (/energy|ergon/.test(txt)) addB("energy", "Energy");
            else if (/arcane|seal|rune/.test(txt)) addB("arcane", "Arcane");
          } catch (e) {}
        }
        return map;
      };
      var bA = brOf(A);
      var bB = brOf(B);
      var sharedBr = Object.keys(bA).filter(function (k) {
        return !!bB[k];
      });
      var relPairs = [
        ["order", "chaos", "opposition", "Order vs Chaos"],
        ["light", "shadow", "opposition", "Light vs Shadow"],
        ["sun", "moon", "opposition", "Sun vs Moon"],
        ["fire", "water", "opposition", "Fire vs Water"],
        ["earth", "air", "opposition", "Earth vs Air"],
        ["time", "space", "opposition", "Time vs Space"],
        ["aether", "blood", "opposition", "Aether vs Blood"],
        ["judgement", "curse", "opposition", "Judgement vs Curse"],
        ["fire", "lightning", "affinity", "Combustion & Storm"],
        ["air", "lightning", "affinity", "Tempest Conduit"],
        ["water", "life", "affinity", "Tidal Renewal"],
        ["sun", "light", "affinity", "Solar Radiance"],
        ["light", "judgement", "affinity", "Radiant Verdict"],
        ["moon", "shadow", "affinity", "Lunar Veil"],
        ["moon", "aether", "affinity", "Veil of Aether"],
        ["space", "aether", "affinity", "Folded Layer"],
        ["blood", "curse", "affinity", "Crimson Hex"],
        ["mind", "arcane", "affinity", "Focus & Sigil"],
      ];
      var contrasts = [];
      relPairs.forEach(function (pr) {
        if (pr[2] === "opposition" && ((bA[pr[0]] && bB[pr[1]]) || (bA[pr[1]] && bB[pr[0]]))) {
          contrasts.push(pr[3]);
        }
      });
      var vsClusterData = { A: A, B: B, bA: bA, bB: bB, sharedBr: sharedBr, relPairs: relPairs, brColors: brColors };
      if (sharedBr.length || contrasts.length || Object.keys(bA).length || Object.keys(bB).length) {
        var synChips = sharedBr
          .slice(0, 4)
          .map(function (k) {
            return '<span class="chip">Shared: ' + esc(bA[k].lbl) + "</span>";
          })
          .concat(
            contrasts.slice(0, 3).map(function (lbl) {
              return '<span class="chip cxe-tie-conflict">' + esc(lbl) + "</span>";
            }),
          );
        parts.push(
          '<div class="cxe-vs-ties"><small>Ability synergy &amp; contrasts</small>' +
            (synChips.length ? '<div class="chips">' + synChips.join("") + "</div>" : "") +
            '<div class="cxe-vs-cluster"><div class="cxe-vc-legend">' +
            '<span><i style="background:#fde047"></i>Shared</span>' +
            '<span><i style="background:#38bdf8"></i>Affinity</span>' +
            '<span><i style="background:#fb7185"></i>Opposition</span>' +
            '</div><svg class="cxe-vc-svg" viewBox="0 0 560 250" role="img" aria-label="Elemental relationship cluster diagram"></svg>' +
            '<div class="cxe-vc-info">Hover or drag nodes to inspect elemental relationships.</div></div></div>',
        );
      }
    }

    // Dual stat comparison from latest season dossier
    if (!masked("series")) {
      var dA = dossierOf(A);
      var dB = dossierOf(B);
      var sA = dA && dA.seasons && dA.seasons.length ? dA.seasons[dA.seasons.length - 1] : null;
      var sB = dB && dB.seasons && dB.seasons.length ? dB.seasons[dB.seasons.length - 1] : null;
      var mapA = {};
      var mapB = {};
      var keys = [];
      var addS = function (arr, target) {
        (arr || []).forEach(function (st) {
          var k = st.key || st.label;
          if (!k) return;
          if (target[k] == null && keys.indexOf(k) < 0) keys.push(k);
          target[k] = { v: Math.max(0, Math.min(100, Number(st.value || 0))), l: st.label || k };
        });
      };
      addS(sA && sA.stats, mapA);
      addS(sB && sB.stats, mapB);
      var validKeys = keys.filter(function (k) {
        return (mapA[k] && mapA[k].v > 0) || (mapB[k] && mapB[k].v > 0);
      });
      if (validKeys.length) {
        var rowsHtml = validKeys
          .map(function (k) {
            var aObj = mapA[k] || { v: 0, l: (mapB[k] && mapB[k].l) || k };
            var bObj = mapB[k] || { v: 0, l: aObj.l };
            var diff = aObj.v - bObj.v;
            var aWin = diff > 0;
            var bWin = diff < 0;
            return (
              '<div class="cxe-vs-row">' +
              '<div class="cxe-vs-side l' +
              (aWin ? " win" : "") +
              '"><b>' +
              aObj.v +
              '</b><span class="cxe-vs-trk"><i data-p="' +
              (aObj.v / 100).toFixed(4) +
              '" style="--p:0"></i></span></div>' +
              '<span class="cxe-vs-lbl">' +
              esc(aObj.l) +
              (diff !== 0 ? "<em>" + (diff > 0 ? "+" : "") + diff + "</em>" : "") +
              "</span>" +
              '<div class="cxe-vs-side r' +
              (bWin ? " win" : "") +
              '"><span class="cxe-vs-trk"><i data-p="' +
              (bObj.v / 100).toFixed(4) +
              '" style="--p:0"></i></span><b>' +
              bObj.v +
              "</b></div>" +
              "</div>"
            );
          })
          .join("");
        parts.push(
          '<div class="cxe-vs-stats"><div class="cxe-vs-sh"><b>' +
            esc(A) +
            "</b><small>Latest season stats</small><b>" +
            esc(B) +
            "</b></div>" +
            rowsHtml +
            "</div>",
        );
      }
    }

    // Power count ratio bar
    var pA = holdOf(A).length;
    var pB = holdOf(B).length;
    var sumP = pA + pB;
    if (sumP > 0) {
      parts.push(
        '<div class="cxe-vs-ratio"><div class="cxe-vs-sh"><span>' +
          esc(A) +
          " · <b>" +
          pA +
          "</b></span><small>Canon ability count</small><span><b>" +
          pB +
          "</b> · " +
          esc(B) +
          '</span></div><div class="cxe-rtrk"><i class="a" style="width:' +
          Math.round((pA / sumP) * 100) +
          '%"></i><i class="b" style="width:' +
          Math.round((pB / sumP) * 100) +
          '%"></i></div></div>',
      );
    }

    if (parts.length) {
      var wrap = document.createElement("div");
      wrap.className = "cxe-vs-extra";
      wrap.innerHTML = parts.join("");
      var cmp = out.querySelector(".cmp");
      if (cmp && cmp.nextSibling) out.insertBefore(wrap, cmp.nextSibling);
      else out.appendChild(wrap);
      if (typeof vsClusterData !== "undefined" && typeof d3 !== "undefined") {
        var vcSvg = wrap.querySelector(".cxe-vc-svg");
        var vcInfo = wrap.querySelector(".cxe-vc-info");
        if (vcSvg) {
          var W = 560, H = 250, PAD = 30;
          var nodes = [
            { id: "e:A", label: vsClusterData.A, side: "left", kind: "entity", color: "#38bdf8", r: 22, detail: "Combatant" },
            { id: "e:B", label: vsClusterData.B, side: "right", kind: "entity", color: "#f472b6", r: 22, detail: "Combatant" },
          ];
          var links = [];
          var byBr = {};
          var regBr = function (k, nid) {
            byBr[k] = byBr[k] || [];
            byBr[k].push(nid);
          };
          var sharedSet = {};
          vsClusterData.sharedBr.slice(0, 5).forEach(function (k) {
            sharedSet[k] = true;
            var nid = "s:" + k;
            var cnt = (vsClusterData.bA[k].c || 1) + (vsClusterData.bB[k].c || 1);
            nodes.push({ id: nid, label: vsClusterData.bA[k].lbl, side: "shared", kind: "branch", color: vsClusterData.brColors[k] || "#fde047", r: Math.min(18, 11 + cnt), detail: "Shared branch (" + cnt + " entries)" });
            regBr(k, nid);
            links.push({ source: "e:A", target: nid, kind: "shared", note: "Shared " + vsClusterData.bA[k].lbl });
            links.push({ source: "e:B", target: nid, kind: "shared", note: "Shared " + vsClusterData.bA[k].lbl });
          });
          Object.keys(vsClusterData.bA).slice(0, 6).forEach(function (k) {
            if (sharedSet[k]) return;
            var nid = "a:" + k;
            nodes.push({ id: nid, label: vsClusterData.bA[k].lbl, side: "left", kind: "branch", color: vsClusterData.brColors[k] || "#60a5fa", r: Math.min(17, 10 + (vsClusterData.bA[k].c || 1)), detail: vsClusterData.A + " · " + vsClusterData.bA[k].lbl });
            regBr(k, nid);
            links.push({ source: "e:A", target: nid, kind: "membership", note: vsClusterData.A + " holds " + vsClusterData.bA[k].lbl });
          });
          Object.keys(vsClusterData.bB).slice(0, 6).forEach(function (k) {
            if (sharedSet[k]) return;
            var nid = "b:" + k;
            nodes.push({ id: nid, label: vsClusterData.bB[k].lbl, side: "right", kind: "branch", color: vsClusterData.brColors[k] || "#f472b6", r: Math.min(17, 10 + (vsClusterData.bB[k].c || 1)), detail: vsClusterData.B + " · " + vsClusterData.bB[k].lbl });
            regBr(k, nid);
            links.push({ source: "e:B", target: nid, kind: "membership", note: vsClusterData.B + " holds " + vsClusterData.bB[k].lbl });
          });
          vsClusterData.relPairs.forEach(function (pr) {
            var aIds = byBr[pr[0]] || [];
            var bIds = byBr[pr[1]] || [];
            aIds.forEach(function (aid) {
              bIds.forEach(function (bid) {
                if (aid !== bid) links.push({ source: aid, target: bid, kind: pr[2], note: pr[3] });
              });
            });
          });
          var sel = d3.select(vcSvg);
          sel.selectAll("*").remove();
          var noMot = document.documentElement.getAttribute("data-motion") === "off" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
          var sim = d3.forceSimulation(nodes)
            .force("link", d3.forceLink(links).id(function (d) { return d.id; }).distance(function (l) { return l.kind === "membership" ? 60 : l.kind === "shared" ? 86 : 114; }).strength(function (l) { return l.kind === "opposition" ? 0.25 : l.kind === "affinity" ? 0.35 : 0.65; }))
            .force("charge", d3.forceManyBody().strength(-190))
            .force("collide", d3.forceCollide().radius(function (d) { return d.r + 16; }))
            .force("x", d3.forceX(function (d) { return d.side === "left" ? W * 0.25 : d.side === "right" ? W * 0.75 : W * 0.5; }).strength(function (d) { return d.kind === "entity" ? 0.32 : 0.12; }))
            .force("y", d3.forceY(H * 0.5).strength(0.14));
          var lEls = sel.append("g").selectAll("line").data(links).join("line")
            .attr("stroke", function (l) { return l.kind === "opposition" ? "#fb7185" : l.kind === "shared" ? "#fde047" : l.kind === "affinity" ? "#38bdf8" : "rgba(255,255,255,0.28)"; })
            .attr("stroke-width", function (l) { return l.kind === "shared" ? 2.4 : l.kind === "opposition" ? 2 : l.kind === "affinity" ? 1.7 : 1.2; })
            .attr("stroke-dasharray", function (l) { return l.kind === "opposition" ? "5 4" : l.kind === "affinity" ? "2 3" : null; });
          var nEls = sel.append("g").selectAll("g").data(nodes).join("g").style("cursor", noMot ? "pointer" : "grab");
          nEls.append("circle").attr("r", function (d) { return d.r; }).attr("fill", "rgba(10,14,24,0.88)").attr("stroke", function (d) { return d.color; }).attr("stroke-width", function (d) { return d.kind === "entity" ? 2.4 : 1.8; });
          nEls.append("text").attr("text-anchor", "middle").attr("y", function (d) { return d.kind === "entity" ? 4 : d.r + 12; }).attr("font-size", 9.5).attr("font-weight", 600).attr("fill", "var(--ink,#f8fafc)").attr("paint-order", "stroke").attr("stroke", "rgba(8,12,22,0.9)").attr("stroke-width", 3).text(function (d) { return d.label.length > 11 ? d.label.slice(0, 10) + "…" : d.label; });
          nEls.on("mouseenter", function (ev, d) { if (vcInfo) vcInfo.textContent = d.label + " — " + d.detail; }).on("mouseleave", function () { if (vcInfo) vcInfo.textContent = "Hover or drag nodes to inspect elemental relationships."; });
          var cx = function (v) { return Math.max(PAD, Math.min(W - PAD, v)); };
          var cy = function (v) { return Math.max(PAD, Math.min(H - PAD, v)); };
          var draw = function () {
            lEls.attr("x1", function (d) { return cx(d.source.x || W / 2); }).attr("y1", function (d) { return cy(d.source.y || H / 2); }).attr("x2", function (d) { return cx(d.target.x || W / 2); }).attr("y2", function (d) { return cy(d.target.y || H / 2); });
            nEls.attr("transform", function (d) { return "translate(" + cx(d.x || W / 2) + "," + cy(d.y || H / 2) + ")"; });
          };
          if (noMot) { sim.stop(); sim.tick(180); draw(); }
          else {
            nEls.call(d3.drag().on("start", function (ev, d) { if (!ev.active) sim.alphaTarget(0.28).restart(); d.fx = d.x; d.fy = d.y; }).on("drag", function (ev, d) { d.fx = cx(ev.x); d.fy = cy(ev.y); }).on("end", function (ev, d) { if (!ev.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }));
            sim.on("tick", draw);
          }
        }
      }
      var vsBars = wrap.querySelectorAll(".cxe-vs-trk i[data-p]");
      if (vsBars.length) {
        var noMotion =
          document.documentElement.getAttribute("data-motion") === "off" ||
          (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        if (noMotion) {
          vsBars.forEach(function (el) {
            el.style.setProperty("--p", el.dataset.p || "0");
          });
        } else {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              vsBars.forEach(function (el, idx) {
                el.style.transitionDelay = Math.min(Math.floor(idx / 2), 6) * 45 + "ms";
                el.style.setProperty("--p", el.dataset.p || "0");
              });
            });
          });
        }
      }
    }
  }

  /* ---------- 5. FOLIO: spoiler-safe progression strip & Lineage ring filters ---------- */
  function enhanceFolio() {
    var sh = $("sheet");
    if (!sh || !sh.classList.contains("cxf")) return;
    var root = sh.querySelector(".cxf-root");
    if (!root || root.classList.contains("cxf-unseen")) return;

    // 0) Personal Save & Read-Status row inside Folio header (zero overlap)
    var idBox = root.querySelector(".cxf-id");
    var nameEl = idBox && idBox.querySelector("h2");
    if (idBox && nameEl && !idBox.querySelector(".cxe-track-row")) {
      var charName = (nameEl.textContent || "").trim();
      if (charName) {
        var tr = getTrack(charName);
        var row = document.createElement("div");
        row.className = "cxe-track-row";
        row.setAttribute("role", "group");
        row.setAttribute("aria-label", "Personal reading tracker");
        row.dataset.cxeName = charName;
        row.innerHTML =
          '<button type="button" class="cxe-trbtn' +
          (tr.bookmarked ? " on" : "") +
          '" data-cxe-bk aria-pressed="' +
          tr.bookmarked +
          '">' +
          (tr.bookmarked ? "★ Saved" : "☆ Save") +
          "</button>" +
          '<button type="button" class="cxe-trbtn st-' +
          tr.status +
          '" data-cxe-rd aria-label="Read status: ' +
          statusLabel(tr.status) +
          '. Tap to change">' +
          statusLabel(tr.status) +
          "</button>";
        var pills = idBox.querySelector(".cxf-pills");
        if (pills && pills.nextSibling) idBox.insertBefore(row, pills.nextSibling);
        else idBox.appendChild(row);
      }
    }

    // A) Spoiler-safe Story Progression Strip in Chronicle chapter
    var chronPane = root.querySelector("#cxfp-chron");
    if (chronPane && !chronPane.querySelector(".cxe-prog")) {
      var evItems = chronPane.querySelectorAll(".cxf-thread .cxf-ev");
      var eraItems = chronPane.querySelectorAll(".cxf-thread .cxf-era");
      var shutP = chronPane.querySelector(".cxf-shut");
      var firstEv = evItems[0];
      var lastEra = eraItems[eraItems.length - 1];
      var firstYr = firstEv
        ? ((firstEv.querySelector("small") || {}).textContent || "").split("·")[0].trim()
        : "";
      var latestEraName = lastEra ? (lastEra.textContent || "").trim() : "";
      var sealEl = root.querySelector(".cxf-front .cxf-seal");
      var stText = sealEl ? (sealEl.textContent || "").trim() : "";
      var stats = [];
      if (firstYr) stats.push(["First seen", firstYr]);
      if (latestEraName) stats.push(["Latest era", latestEraName]);
      if (stText) stats.push(["Status", stText]);
      stats.push(["Open events", String(evItems.length)]);
      if (stats.length >= 2) {
        var prog = document.createElement("div");
        prog.className = "cxe-prog";
        prog.innerHTML =
          stats
            .map(function (s) {
              return "<div><small>" + esc(s[0]) + "</small><b>" + esc(s[1]) + "</b></div>";
            })
            .join("") + (shutP ? '<span class="cxe-shbadge">Spoiler-safe</span>' : "");
        var thread = chronPane.querySelector(".cxf-thread");
        if (thread) thread.parentNode.insertBefore(prog, thread);
      }
    }

    // B) Interactive Ring Filter Pills + Mix Bar in Lineage chapter
    var linPane = root.querySelector("#cxfp-lineage");
    if (linPane && !linPane.querySelector(".cxe-lin-bar")) {
      var groups = Array.prototype.slice.call(linPane.querySelectorAll(".cxf-lg"));
      var chart = linPane.querySelector(".cxf-chart");
      if (groups.length && chart) {
        var counts = { blood: 0, bond: 0, contract: 0, conflict: 0 };
        var totalTies = 0;
        groups.forEach(function (gEl) {
          var sm = (gEl.querySelector("small") || {}).textContent || "";
          var c = gEl.querySelectorAll(".chip").length;
          var key = /^Blood/i.test(sm)
            ? "blood"
            : /^Contract/i.test(sm)
              ? "contract"
              : /^Conflict/i.test(sm)
                ? "conflict"
                : "bond";
          gEl.dataset.cxlt = key;
          counts[key] += c;
          totalTies += c;
        });

        var mix = ["blood", "bond", "contract", "conflict"]
          .filter(function (k) {
            return counts[k] > 0;
          })
          .map(function (k) {
            return (
              '<i class="t-' +
              k +
              '" style="width:' +
              ((counts[k] / Math.max(1, totalTies)) * 100).toFixed(1) +
              '%"></i>'
            );
          })
          .join("");

        var lbar = document.createElement("div");
        lbar.className = "cxe-lin-bar";
        lbar.innerHTML =
          '<div class="cxe-mix" aria-hidden="true">' +
          mix +
          '</div><div class="cxe-chips" role="group" aria-label="Filter ties">' +
          '<button type="button" class="cxe-chip on" data-cxlf="all" aria-pressed="true">All <em>' +
          totalTies +
          "</em></button>" +
          ["blood", "bond", "contract", "conflict"]
            .filter(function (k) {
              return counts[k] > 0;
            })
            .map(function (k) {
              var lbl = k.charAt(0).toUpperCase() + k.slice(1) + (k === "blood" ? "" : "s");
              return (
                '<button type="button" class="cxe-chip t-' +
                k +
                '" data-cxlf="' +
                k +
                '" aria-pressed="false">' +
                lbl +
                " <em>" +
                counts[k] +
                "</em></button>"
              );
            })
            .join("") +
          "</div>";
        chart.parentNode.insertBefore(lbar, chart);

        lbar.addEventListener("click", function (e) {
          var b = e.target.closest("[data-cxlf]");
          if (!b) return;
          var pick = b.dataset.cxlf;
          lbar.querySelectorAll("[data-cxlf]").forEach(function (x) {
            var on = x === b;
            x.classList.toggle("on", on);
            x.setAttribute("aria-pressed", String(on));
          });
          linPane.querySelectorAll(".cxf-lg").forEach(function (gEl) {
            gEl.classList.toggle("cxe-hide", pick !== "all" && gEl.dataset.cxlt !== pick);
          });
          var colMap = {
            blood: "#e5544a",
            bond: "#7fa8dc",
            contract: "#b79cff",
            conflict: "#f2a15a",
          };
          var wantCol = colMap[pick] || "";
          chart.querySelectorAll(".cxf-ls").forEach(function (st) {
            var sc = (st.style.getPropertyValue("--sc") || "").trim().toLowerCase();
            var match = pick === "all" || sc === wantCol || (pick === "bond" && sc === "#7fa8dc");
            st.style.opacity = match ? "1" : "0.18";
          });
          chart.querySelectorAll(".cxf-lines line").forEach(function (ln) {
            var sc = (ln.style.stroke || "").trim().toLowerCase();
            var match =
              pick === "all" ||
              (pick === "blood" && sc.indexOf("229") >= 0) ||
              (pick === "blood" && sc === "#e5544a") ||
              (pick === "bond" && (sc.indexOf("127") >= 0 || sc === "#7fa8dc")) ||
              (pick === "contract" && (sc.indexOf("183") >= 0 || sc === "#b79cff")) ||
              (pick === "conflict" && (sc.indexOf("242") >= 0 || sc === "#f2a15a"));
            ln.style.opacity = match ? "0.9" : "0.1";
          });
        });
      }
    }
  }

  /* ---------- Event delegation ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var es = t.closest("[data-cxes]");
    if (es) {
      state.castStatus = es.dataset.cxes;
      saveSt();
      var bar = $("cxCastBar");
      if (bar) {
        bar.querySelectorAll("[data-cxes]").forEach(function (b) {
          var on = b === es;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", String(on));
        });
      }
      var grid = document.querySelector("#view .cgrid2, #view .cxv-list");
      if (grid) applyCastFilter(grid);
      return;
    }

    var et = t.closest("[data-cxet]");
    if (et) {
      var pick = et.dataset.cxet;
      state.castTrait = state.castTrait === pick ? "all" : pick;
      saveSt();
      var bar2 = $("cxCastBar");
      if (bar2) {
        bar2.querySelectorAll("[data-cxet]").forEach(function (b) {
          var on = b.dataset.cxet === state.castTrait;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", String(on));
        });
      }
      var grid2 = document.querySelector("#view .cgrid2, #view .cxv-list");
      if (grid2) applyCastFilter(grid2);
      return;
    }

    var cf = t.closest("[data-cxecf]");
    if (cf) {
      state.chronFilter = cf.dataset.cxecf;
      saveSt();
      enhanceChron();
      return;
    }

    var ceBtn = t.closest("[data-cxce]");
    if (ceBtn) {
      var a = api();
      var ERAS_L = a.ERAS || [];
      var cur = typeof a.getCe === "function" ? a.getCe() : 0;
      var next = Math.max(0, Math.min(ERAS_L.length - 1, cur + +ceBtn.dataset.cxce));
      if (typeof a.setCe === "function") a.setCe(next);
      if (typeof a.render === "function") a.render();
      return;
    }

    var sw = t.closest("#cxVsSwap");
    if (sw) {
      var sa = $("vsA");
      var sb = $("vsB");
      var go = $("vsGo");
      if (sa && sb) {
        var tmp = sa.value;
        sa.value = sb.value;
        sb.value = tmp;
        if (go) go.click();
        setTimeout(enhanceVersus, 20);
      }
      return;
    }
    var bkBtn = t.closest("[data-cxe-bk]");
    if (bkBtn) {
      var row1 = bkBtn.closest(".cxe-track-row");
      var nm1 = row1 && row1.dataset.cxeName;
      if (nm1) {
        var cur1 = getTrack(nm1);
        cur1.bookmarked = !cur1.bookmarked;
        writeTrack(nm1, cur1);
        bkBtn.classList.toggle("on", cur1.bookmarked);
        bkBtn.setAttribute("aria-pressed", String(cur1.bookmarked));
        bkBtn.textContent = cur1.bookmarked ? "★ Saved" : "☆ Save";
        var cg1 = document.querySelector("#view .cgrid2, #view .cxv-list");
        if (cg1) applyCastFilter(cg1);
      }
      return;
    }

    var rdBtn = t.closest("[data-cxe-rd]");
    if (rdBtn) {
      var row2 = rdBtn.closest(".cxe-track-row");
      var nm2 = row2 && row2.dataset.cxeName;
      if (nm2) {
        var cur2 = getTrack(nm2);
        cur2.status = nextStatus(cur2.status);
        writeTrack(nm2, cur2);
        rdBtn.className = "cxe-trbtn st-" + cur2.status;
        rdBtn.textContent = statusLabel(cur2.status);
        rdBtn.setAttribute(
          "aria-label",
          "Read status: " + statusLabel(cur2.status) + ". Tap to change",
        );
      }
      return;
    }

    if (t.closest("#vsGo")) {
      setTimeout(enhanceVersus, 20);
    }
  });

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "cxCastSort") {
      state.castSort = t.value;
      saveSt();
      var grid = document.querySelector("#view .cgrid2, #view .cxv-list");
      if (grid) applyCastFilter(grid);
    } else if (t.id === "vsA" || t.id === "vsB") {
      var sa = $("vsA");
      var sb = $("vsB");
      var go = $("vsGo");
      if (sa && sb && sa.value !== sb.value && go) {
        go.click();
        setTimeout(enhanceVersus, 20);
      }
    }
  });

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "cxChronQ") {
      state.chronQ = t.value;
      var pos = t.selectionStart;
      enhanceChron();
      var nx = $("cxChronQ");
      if (nx) {
        nx.focus();
        try {
          nx.setSelectionRange(pos, pos);
        } catch (err) {}
      }
    } else if (t.id === "cxAtlasQ") {
      state.atlasQ = t.value;
      enhanceAtlas();
    }
  });

  /* ---------- Mount hooks ---------- */
  function runAll() {
    try {
      var t = curTab();
      if (t === "cast") enhanceCast();
      else if (t === "chron") enhanceChron();
      else if (t === "map") enhanceAtlas();
      else if (t === "versus") enhanceVersus();
      enhanceFolio();
    } catch (e) {}
  }

  if (typeof render === "function") {
    var _origRender = render;

    render = function () {
      _origRender.apply(this, arguments);
      requestAnimationFrame(runAll);
    };
  }
  var shEl = $("sheet");
  if (shEl && window.MutationObserver) {
    new MutationObserver(function () {
      requestAnimationFrame(enhanceFolio);
    }).observe(shEl, { childList: true });
  }
  requestAnimationFrame(runAll);
})();
