/* SCU Codex: Power page HUD polish, full screen and ability panel.
 * The Codex's own carousel HUD (script 1: initHud/hubBuild/secBuild/tapNode) stays the engine;
 * this layer wraps those globals by name, so the Codex's own calls go through it.
 *  - Look: gradient halo rings behind the wheel, per-ring label widths (labels wrap to two lines
 *    instead of being cut), glass info strip. Motion is transform/opacity only (CSS) and stops
 *    for motion-off and reduced motion.
 *  - "Rotate / full screen": the HUD fills the viewport (header and dock hidden, safe-area aware)
 *    and the wheel is refitted to min(width, height). requestFullscreen + orientation lock are
 *    tried on the tap and fail silently (CSS overlay fallback). A phone turned to landscape while
 *    the HUD is open enters it automatically. Exit button, Escape and Back restore the page.
 *  - Tapping an ability node slides a panel in from the right with that ability's data and the
 *    characters holding it (season, series and rank from the feed when present). Character names
 *    open the Codex sheet through openCharacter. Only Codex globals and the host feed are read.
 *  - Upgrade chains come from feed.chains (the app's FX lineages incl. admin overrides; "not an
 *    upgrade" chains are never sent). Confirmed chains are an ordered list with arrows, "order
 *    unconfirmed" ones a plain set under their label. The current ability is highlighted and
 *    every step on the wheel is a button that turns the wheel to it (__codexAbilityChain gives
 *    the best chain's names, matched by defaultKeyOf identity).
 * Re-inits replace the #hud element first, because the Codex's bindHud adds listeners to the
 * element on every initHud (a resize used to stack duplicate tap handlers). */
(function () {
  "use strict";
  if (
    typeof initHud !== "function" ||
    typeof hubBuild !== "function" ||
    typeof secBuild !== "function"
  )
    return;
  var doc = document;
  var root = doc.documentElement;
  var $id = function (id) {
    return doc.getElementById(id);
  };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var feed = function () {
    return window.__codexFeed || null;
  };
  function g(fn, fb) {
    try {
      var v = fn();
      return v === undefined ? fb : v;
    } catch (e) {
      return fb;
    }
  }
  var nz = function (x) {
    return window.__codexNorm
      ? window.__codexNorm(x)
      : String(x || "")
          .toLowerCase()
          .trim();
  };
  var ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

  var reduceMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function motionOff() {
    return (reduceMq && reduceMq.matches) || root.dataset.motion === "off";
  }
  /* A phone held sideways: short side small, coarse pointer. */
  var landMq = window.matchMedia
    ? window.matchMedia("(orientation: landscape) and (max-height: 540px) and (pointer: coarse)")
    : null;

  var st = {
    full: false,
    auto: false,
    native: false,
    hist: false,
    dismissed: false,
    panelK: null,
    opener: null,
  };
  var hudShown = function () {
    return g(function () {
      return tab === "trees" && S.hud && !!$id("hud");
    }, false);
  };

  /* ---------- geometry: fit the wheel to the screen in full mode ---------- */
  function insets(el) {
    var cs = getComputedStyle(el);
    return {
      t: parseFloat(cs.paddingTop) || 0,
      r: parseFloat(cs.paddingRight) || 0,
      b: parseFloat(cs.paddingBottom) || 0,
      l: parseFloat(cs.paddingLeft) || 0,
    };
  }
  function measure(el) {
    var W = el.clientWidth,
      H = el.clientHeight;
    var p = insets(el);
    var land = W > H * 1.15;
    var infoW = land ? Math.min(300, Math.max(200, W * 0.32)) : 0;
    var x0 = p.l + (land ? infoW + 18 : 6),
      x1 = W - p.r - 6;
    // landscape: the toolbar sits in the corners, so the wheel may use the full height
    var y0 = p.t + (land ? 6 : 58),
      y1 = H - p.b - (land ? 6 : 104);
    var cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2;
    var rx = (x1 - x0) / 2,
      ry = (y1 - y0) / 2;
    var clamp = function (f) {
      return Math.max(0.42, Math.min(1.6, f));
    };
    /* largest scale whose outer ring (spread so labels clear the next ring) plus node and its
     * outward label fits both half-extents */
    var fit = function (outer, nodeR) {
      var lo = 0.42,
        hi = 1.6;
      for (var it = 0; it < 24; it++) {
        var f = (lo + hi) / 2;
        // the focused node grows to 1.28x
        var R = outer(f) + nodeR * f * 1.3;
        if (R + labelY(f) <= ry && R + 40 <= rx) lo = f;
        else hi = f;
      }
      return clamp(lo);
    };
    var fh = fit(function (f) {
      var r = hubRadii(f);
      return r[r.length - 1];
    }, 23);
    var fs = fit(function (f) {
      return leafR(130 * f, f);
    }, 22);
    return { W: W, H: H, cx: cx, cy: cy, fh: fh, fs: fs, land: land, infoW: infoW, p: p, x0: x0 };
  }
  /* Full screen spreads the rings so a two-line label (outward, labelY tall) clears the next
   * ring's nodes; the Codex's own spacing is kept in the page view. */
  /* margin + two lines of the label font (.66rem, scaled by --hf above 1) */
  function labelY(f) {
    return 14 + 25 * Math.max(1, f);
  }
  function hubRadii(f) {
    var base = [100, 176, 258];
    var out = [base[0] * f];
    for (var i = 1; i < base.length; i++)
      out.push(Math.max(base[i] * f, out[i - 1] + 46 * f + labelY(f) + 4));
    return out;
  }
  function leafR(r1, f) {
    return Math.max(218 * f, r1 + 47 * f + labelY(f) + 6);
  }
  function redrawDeco(L, radii, spokes) {
    var old = L && L.querySelector("svg.hdeco");
    if (!old) return;
    var t = doc.createElement("div");
    t.innerHTML = deco(radii, spokes);
    var nu = t.firstElementChild;
    if (old.style.translate) nu.style.translate = old.style.translate;
    old.replaceWith(nu);
  }
  function spreadHub() {
    if (!st.full || !HD || !HD.hub) return;
    var radii = hubRadii(HD.f);
    HD.hub.forEach(function (ring, i) {
      ring.R = radii[i];
    });
    redrawDeco($id("hubL"), radii, 24);
    HD.hub.forEach(function (ring) {
      layRing(ring);
    });
  }
  function spreadLeaves() {
    if (!st.full || !HD || HD.mode !== "sector" || !HD.rings || HD.rings.length < 2) return;
    var r1 = HD.rings[0].R;
    var R2 = leafR(r1, HD.f);
    var ring = HD.rings[1];
    if (Math.abs(ring.R - R2) < 0.5) return;
    ring.R = R2;
    layRing(ring);
  }
  function applyGeom(kind) {
    if (!st.full || !HD) return;
    var el = $id("hud");
    if (!el) return;
    var m = HD.__cxg || (HD.__cxg = measure(el));
    HD.W = m.W;
    HD.H = m.H;
    HD.cx = m.cx;
    HD.cy = m.cy;
    HD.f = kind === "hub" ? m.fh : m.fs;
    el.style.setProperty("--hf", HD.f.toFixed(3));
  }

  /* ---------- look: halo rings and label widths ---------- */
  function haloHTML(R) {
    var cx = HD.cx,
      cy = HD.cy,
      d = Math.round(R * 2 + 120 * HD.f);
    return (
      '<div class="cxh-halo" aria-hidden="true" style="left:' +
      cx.toFixed(1) +
      "px;top:" +
      cy.toFixed(1) +
      "px;width:" +
      d +
      "px;height:" +
      d +
      'px"><svg viewBox="0 0 200 200"><defs><radialGradient id="cxhG' +
      d +
      '"><stop offset="0" stop-color="var(--c1)" stop-opacity=".30"/><stop offset=".55" stop-color="var(--c1)" stop-opacity=".08"/><stop offset="1" stop-color="var(--c1)" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="100" cy="100" r="100" fill="url(#cxhG' +
      d +
      ')"/></svg>' +
      '<svg class="cxh-spin" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="none" stroke="var(--c2)" stroke-opacity=".35" stroke-width=".6" stroke-dasharray="1 5"/><path d="M100 1.5 L103 7 L97 7Z M100 198.5 L103 193 L97 193Z" fill="var(--c2)" opacity=".7"/></svg>' +
      '<svg class="cxh-spin r" viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="var(--c1)" stroke-opacity=".28" stroke-width=".5" stroke-dasharray="14 6 2 6"/></svg></div>'
    );
  }
  function addHalo(layerId, R) {
    var L = $id(layerId);
    if (!L || !HD) return;
    var old = L.querySelector(".cxh-halo");
    if (old) old.remove();
    L.insertAdjacentHTML("afterbegin", haloHTML(R));
  }
  function labelWidths() {
    if (!HD || !HD.rings) return;
    HD.rings.forEach(function (ring) {
      var m = ring.nodes.length || 1;
      var arc = (2 * Math.PI * ring.R) / m;
      var w = Math.round(Math.max(84, Math.min(150, arc - 10)));
      ring.nodes.forEach(function (n) {
        if (n.el) n.el.style.setProperty("--cxh-lw", w + "px");
      });
    });
  }

  var _hubBuild = hubBuild;
  hubBuild = function () {
    if (HD && HD.__cx0 != null) HD.cx = HD.__cx0;
    applyGeom("hub");
    var r = _hubBuild.apply(this, arguments);
    g(function () {
      spreadHub();
      addHalo("hubL", st.full ? hubRadii(HD.f)[2] : 258 * HD.f);
      labelWidths();
      if (st.panelK) shiftFor(true);
    });
    return r;
  };
  var _secBuild = secBuild;
  secBuild = function () {
    if (HD && HD.__cx0 != null) HD.cx = HD.__cx0;
    applyGeom("sec");
    var r = _secBuild.apply(this, arguments);
    g(function () {
      if (st.full) {
        var R2 = leafR(130 * HD.f, HD.f);
        redrawDeco($id("secL"), [130 * HD.f, R2], 20);
        spreadLeaves();
        addHalo("secL", R2);
      } else addHalo("secL", 218 * HD.f);
      labelWidths();
      if (st.panelK) shiftFor(true);
    });
    return r;
  };
  /* back to the hub: the hub was built at its own scale, so the centre badge follows it */
  if (typeof hudBack === "function") {
    var _back = hudBack;
    hudBack = function () {
      var r = _back.apply(this, arguments);
      if (st.full && HD && HD.__cxg && HD.mode === "hub") {
        HD.f = HD.__cxg.fh;
        var el = $id("hud");
        if (el) el.style.setProperty("--hf", HD.f.toFixed(3));
      }
      return r;
    };
  }
  /* labels hang outward: above nodes in the upper half, below in the lower half, so they never
   * sit on the inner ring or the core */
  if (typeof layRing === "function") {
    var _lay = layRing;
    layRing = function (ring) {
      var r = _lay.apply(this, arguments);
      if (HD && ring && ring.nodes)
        for (var j = 0; j < ring.nodes.length; j++) {
          var n = ring.nodes[j];
          if (n.el && n.pos) n.el.classList.toggle("cxh-up", n.pos.y < HD.cy - 2);
        }
      return r;
    };
  }
  /* With the panel open, slide the wheel into the space left of it (nodes move with their own
   * transform transition; the static rings and core follow by translate). */
  function shiftFor(open) {
    var el = $id("hud");
    var p = $id("cxhPanel");
    if (!el || !HD || !p) return;
    if (HD.__cx0 == null) HD.__cx0 = HD.cx;
    var W = el.clientWidth;
    var pw = p.offsetWidth || 0;
    var avail = W - pw;
    var target = HD.__cx0;
    var shifted = false;
    if (open && avail >= 300) {
      var left = 0;
      target = left + avail / 2;
      shifted = true;
    }
    el.classList.toggle("cxh-shift", shifted);
    if (Math.abs(target - HD.cx) < 0.5) return;
    HD.cx = target;
    var dx = target - HD.__cx0;
    el.querySelectorAll(".hdeco,.cxh-halo,.hcore").forEach(function (d) {
      d.style.translate = dx.toFixed(1) + "px 0";
    });
    g(function () {
      layAll();
    });
  }
  if (typeof leavesBuild === "function") {
    var _leaves = leavesBuild;
    leavesBuild = function () {
      var r = _leaves.apply(this, arguments);
      g(spreadLeaves);
      g(labelWidths);
      return r;
    };
  }

  /* ---------- HUD chrome: full-screen toggle, side arrows, panel ---------- */
  var ICON_FULL =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path d="M9.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0" opacity=".7"/></svg>';
  var ICON_EXIT =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  function chrome(el) {
    var bar = doc.createElement("div");
    bar.className = "hui cxh-bar";
    bar.innerHTML =
      '<button type="button" class="cxh-fs" data-cxh-fs aria-pressed="' +
      st.full +
      '">' +
      (st.full
        ? ICON_EXIT + "<span>Exit full screen</span>"
        : ICON_FULL + "<span>Rotate / full screen</span>") +
      "</button>";
    el.appendChild(bar);
    var p = doc.createElement("aside");
    p.className = "hui cxh-panel";
    p.id = "cxhPanel";
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-modal", "false");
    p.setAttribute("aria-labelledby", "cxhPanelT");
    p.setAttribute("aria-hidden", "true");
    p.inert = true;
    el.appendChild(p);
    p.addEventListener(
      "wheel",
      function (e) {
        e.stopPropagation();
      },
      { passive: true },
    );
    if (st.full && HD && HD.__cxg) {
      var m = HD.__cxg;
      el.style.setProperty("--cxh-infow", Math.round(m.infoW) + "px");
      el.style.setProperty("--cxh-cy", Math.round(m.cy) + "px");
      var rr = leafR(130 * m.fs, m.fs) + 22 * m.fs;
      var la = $id("harL"),
        ra = $id("harR");
      if (la) la.style.left = Math.round(Math.max(m.x0, m.cx - rr - 52)) + "px";
      if (ra) ra.style.left = Math.round(Math.min(m.W - m.p.r - 46, m.cx + rr + 12)) + "px";
    }
    el.classList.toggle("cxh-land", !!(st.full && HD && HD.__cxg && HD.__cxg.land));
  }

  var _initHud = initHud;
  initHud = function () {
    var el = $id("hud");
    if (!el) return _initHud.apply(this, arguments);
    if (el.__cxhBound) {
      g(function () {
        stopAnim();
      });
      var tmp = doc.createElement("div");
      tmp.innerHTML = hudHTML();
      var fresh = tmp.firstElementChild;
      el.replaceWith(fresh);
      el = fresh;
    }
    if (!st.full && landMq && landMq.matches && !st.dismissed) enterFull(false, true);
    el.classList.toggle("cxh-on", st.full);
    var r;
    try {
      r = _initHud.apply(this, arguments);
    } finally {
      el.__cxhBound = true;
    }
    g(function () {
      chrome(el);
    });
    if (st.panelK)
      g(function () {
        renderPanel(st.panelK, false);
      });
    return r;
  };

  /* ---------- full screen ---------- */
  function reinit() {
    if (!$id("hud")) return;
    g(function () {
      initHud();
    });
  }
  function enterFull(gesture, quiet) {
    if (st.full) return;
    st.full = true;
    st.auto = !gesture;
    root.classList.add("cxh-full");
    if (gesture) {
      try {
        var de = doc.documentElement;
        var req = de.requestFullscreen || de.webkitRequestFullscreen;
        var pr = req ? req.call(de, { navigationUI: "hide" }) : null;
        var lock = function () {
          st.native = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
          try {
            var o = screen.orientation;
            if (o && o.lock) o.lock("landscape").catch(function () {});
          } catch (e) {}
        };
        if (pr && pr.then) pr.then(lock, function () {});
        else lock();
      } catch (e) {}
    }
    try {
      history.pushState({ cxhud: 1 }, "");
      st.hist = true;
    } catch (e) {
      st.hist = false;
    }
    if (!quiet) reinit();
  }
  function exitFull(fromPop) {
    if (!st.full) return;
    st.full = false;
    st.auto = false;
    root.classList.remove("cxh-full");
    try {
      var o = screen.orientation;
      if (o && o.unlock) o.unlock();
    } catch (e) {}
    try {
      if (doc.fullscreenElement && doc.exitFullscreen) doc.exitFullscreen().catch(function () {});
      else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) doc.webkitExitFullscreen();
    } catch (e) {}
    st.native = false;
    if (st.hist && !fromPop) {
      st.hist = false;
      try {
        if (history.state && history.state.cxhud) history.back();
      } catch (e) {}
    }
    st.hist = false;
    reinit();
  }
  window.addEventListener("popstate", function () {
    if (st.panelK) closePanel();
    if (st.full) {
      st.hist = false;
      st.dismissed = true;
      exitFull(true);
    }
  });
  var onFsChange = function () {
    var on = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    if (on) st.native = true;
    else if (st.native && st.full) {
      st.native = false;
      st.dismissed = true;
      exitFull(false);
    }
  };
  doc.addEventListener("fullscreenchange", onFsChange);
  doc.addEventListener("webkitfullscreenchange", onFsChange);
  if (landMq) {
    var onLand = function () {
      st.dismissed = false;
      if (landMq.matches) {
        if (!st.full && hudShown()) enterFull(false, false);
      } else if (st.full && st.auto) exitFull(false);
    };
    if (landMq.addEventListener) landMq.addEventListener("change", onLand);
    else if (landMq.addListener) landMq.addListener(onLand);
  }
  /* The HUD left the page (List, another tab): never leave the header and dock hidden. */
  var view = $id("view");
  if (view && window.MutationObserver) {
    new MutationObserver(function () {
      if (!$id("hud")) {
        st.panelK = null;
        if (st.full) {
          st.full = false;
          st.auto = false;
          root.classList.remove("cxh-full");
          try {
            if (doc.fullscreenElement && doc.exitFullscreen)
              doc.exitFullscreen().catch(function () {});
          } catch (e) {}
          if (st.hist) {
            st.hist = false;
            try {
              if (history.state && history.state.cxhud) history.back();
            } catch (e) {}
          }
        }
      }
    }).observe(view, { childList: true });
  }

  /* ---------- ability panel ---------- */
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
  function codexName(app) {
    var map = window.__codexNameMap || {};
    return map[app] || app;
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
      (f && f.rankMeta && f.rankMeta[r - 1]) || {
        roman: ROMAN[r - 1] || String(r),
        title: "",
        color: "",
      }
    );
  }
  function sealed(n) {
    return g(function () {
      return S.pos != null && window.__codexApi.stAt(n) === "unseen";
    }, false);
  }
  /** Everyone tied to this ability: Codex canon, this device's assignments, archive season rosters. */
  function holdersOf(i) {
    var out = [];
    var seen = {};
    var add = function (n, src) {
      var id = nz(n);
      if (!n || seen[id]) {
        if (seen[id] && out[seen[id] - 1].src.indexOf(src) < 0) out[seen[id] - 1].src.push(src);
        return;
      }
      out.push({ n: n, src: [src] });
      seen[id] = out.length;
    };
    (i.h || []).forEach(function (n) {
      add(n, "canon");
    });
    g(function () {
      return A(i.k);
    }, []).forEach(function (n) {
      add(n, "device");
    });
    var f = feed();
    var want = nz(i.name);
    if (f && f.dossiers)
      Object.keys(f.dossiers).forEach(function (app) {
        var d = f.dossiers[app];
        var has =
          d &&
          d.seasons &&
          d.seasons.some(function (s) {
            return (s.abilities || []).some(function (a) {
              return nz(a) === want;
            });
          });
        if (has) add(codexName(app), "season");
      });
    return out;
  }
  function holderDetail(n, name) {
    var f = feed() || {};
    var d = fromFeed(f.dossiers, n);
    var want = nz(name);
    var seasons =
      d && d.seasons
        ? d.seasons.filter(function (s) {
            return (s.abilities || []).some(function (a) {
              return nz(a) === want;
            });
          })
        : [];
    var rk = fromFeed(f.ranks, n);
    var base = rk ? rankOf(rk.base, name) : 0;
    var top = base;
    var per = seasons.map(function (s) {
      var r = rk && rk.seasons ? rankOf(rk.seasons[s.key], name) : 0;
      if (r > top) top = r;
      return { label: s.label, series: s.series, rank: r };
    });
    return { seasons: per, base: base, top: top };
  }
  /* ---------- upgrade chains (feed.chains, from the app's FX lineages) ---------- */
  /* Same identity as defaultKeyOf in src/lib/ability-assign.ts. */
  function akey(name) {
    return String(name == null ? "" : name)
      .replace(/[\u2019'`]/g, "")
      .replace(/\*$/, "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  }
  function feedChains() {
    var f = feed();
    return f && Array.isArray(f.chains) ? f.chains : [];
  }
  function stepHas(step, id) {
    return !!(step && Array.isArray(step.m) && id && step.m.indexOf(id) >= 0);
  }
  /* Chains holding this ability: confirmed first, then those where it is the apex. */
  function chainsFor(name) {
    var id = akey(name);
    if (!id) return [];
    var out = feedChains().filter(function (c) {
      return (
        c &&
        Array.isArray(c.steps) &&
        c.steps.some(function (s) {
          return stepHas(s, id);
        })
      );
    });
    var rank = function (c) {
      return (c.confirmed ? 0 : 2) + (stepHas(c.steps[c.steps.length - 1], id) ? 0 : 1);
    };
    return out
      .map(function (c, n) {
        return { c: c, r: rank(c), n: n };
      })
      .sort(function (a, b) {
        return a.r - b.r || a.n - b.n;
      })
      .map(function (x) {
        return x.c;
      });
  }
  window.__codexAbilityChainInfo = function (name) {
    return chainsFor(name).map(function (c) {
      return {
        label: c.label,
        confirmed: !!c.confirmed,
        steps: c.steps.map(function (s) {
          return s.n;
        }),
      };
    });
  };
  /* Ordered names of the best matching chain (lowest first), or [] when none. */
  window.__codexAbilityChain = function (name) {
    var c = chainsFor(name)[0];
    return c
      ? c.steps.map(function (s) {
          return s.n;
        })
      : [];
  };
  /* Wheel position ("b|g" or "b|g|l") of each ability and technique, by identity. */
  function wheelKeys() {
    var m = {};
    g(function () {
      BR.forEach(function (br, bi) {
        (br.g || []).forEach(function (gr, gi) {
          var a = akey(gr.n);
          if (a && !m[a]) m[a] = kG(bi, gi);
          (gr.k || []).forEach(function (lf, li) {
            var b = akey(lf.n);
            if (b && !m[b]) m[b] = kL(bi, gi, li);
          });
        });
      });
    }, null);
    return m;
  }
  function wheelKeyOf(step, map) {
    for (var j = 0; j < (step.m || []).length; j++) if (map[step.m[j]]) return map[step.m[j]];
    return null;
  }
  /* Turn the wheel to an ability: enter its branch sector, its group and (for techniques)
   * bring the technique to the top of the outer ring. */
  function wheelFocus(k) {
    return g(function () {
      if (!HD || HD.busy || !hudShown()) return false;
      var p = String(k).split("|").map(Number);
      var br = BR[p[0]];
      if (!br || !br.g[p[1]]) return false;
      stopAnim();
      if (HD.mode !== "sector") {
        $id("hubL").classList.add("out", "hide");
        $id("secL").classList.remove("pre");
        HD.mode = "sector";
        $id("hback").hidden = false;
        $id("harL").hidden = false;
        $id("harR").hidden = false;
      }
      S.hudb = p[0];
      S.hudg = p[1];
      S.last = p[0];
      if (HD.b !== p[0]) setTheme();
      secBuild(p[0], p[1]);
      if (p.length > 2) {
        var ring = HD.rings[1];
        var node = ring && ring.nodes[p[2]];
        if (node) {
          ring.rot = -nrm(node.base - TOP);
          layRing(ring);
          HD.k = node.key;
          markOn();
          updateInfo();
        }
      }
      save();
      return true;
    }, false);
  }
  function chainHTML(i) {
    var list = chainsFor(i.name).slice(0, 3);
    if (!list.length) return "";
    var here = akey(i.name);
    var map = wheelKeys();
    return (
      '<section class="cxh-sec"><h4>Upgrade chain' +
      (list.length > 1 ? "s" : "") +
      "</h4>" +
      list
        .map(function (c) {
          var tag = c.confirmed ? "ol" : "ul";
          var label = String(c.label || "");
          return (
            '<div class="cxh-chainb' +
            (c.confirmed ? "" : " u") +
            '"><p class="cxh-chainl">' +
            esc(label) +
            (c.confirmed || /order unconfirmed/i.test(label)
              ? ""
              : ' <span class="cxh-chainq">(order unconfirmed)</span>') +
            "</p><" +
            tag +
            ' class="cxh-chain' +
            (c.confirmed ? "" : " u") +
            '"' +
            (c.confirmed ? ' aria-label="Lowest first"' : "") +
            ">" +
            c.steps
              .map(function (s) {
                var cur = stepHas(s, here);
                var wk = cur ? null : wheelKeyOf(s, map);
                var a = cur ? ' aria-current="true"' : "";
                return (
                  "<li" +
                  a +
                  ">" +
                  (wk
                    ? '<button type="button" class="cxh-step" data-cxh-focus="' +
                      esc(wk) +
                      '">' +
                      esc(s.n) +
                      "</button>"
                    : '<span class="cxh-step' +
                      (cur ? "" : " off") +
                      '"' +
                      (cur ? "" : ' title="Not on the wheel"') +
                      ">" +
                      esc(s.n) +
                      "</span>") +
                  "</li>"
                );
              })
              .join("") +
            "</" +
            tag +
            "></div>"
          );
        })
        .join("") +
      "</section>"
    );
  }

  function panelHTML(k) {
    var i = info(k);
    var look = g(function () {
      return window.__codexCards.lookOfAbility(k);
    }, null);
    var cat = look && look.tier ? look.tier : i.br.tier;
    var el = look && look.element ? look.element : "";
    var cnm = g(function () {
      return clean(i.gr.n);
    }, "");
    var kind = i.leaf
      ? "Technique"
      : i.gr.k.length
        ? "Core ability · " + i.gr.k.length + " inside"
        : "Core ability";
    var showProp = g(function () {
      return !!(i.p && S.showProp);
    }, false);
    var pills =
      '<span class="cxh-pill">' +
      esc(cat) +
      "</span>" +
      (el
        ? '<span class="cxh-pill">' + esc(el.charAt(0).toUpperCase() + el.slice(1)) + "</span>"
        : "") +
      (i.gr.sub ? '<span class="cxh-pill">' + esc(i.gr.sub) + "</span>" : "") +
      '<span class="cxh-pill ' +
      (showProp ? "new" : "cn") +
      '">' +
      (showProp ? "Proposed" : "Canon") +
      "</span>";
    var facts = [
      ["Branch", i.br.nm],
      ["Category", cat],
      ["Element", el ? el.charAt(0).toUpperCase() + el.slice(1) : ""],
      ["Kind", kind],
    ];
    var p = k.split("|").map(Number);
    var subs = "";
    if (!i.leaf && i.gr.k.length) {
      subs =
        '<section class="cxh-sec"><h4>Sub abilities</h4><div class="cxh-chips">' +
        i.gr.k
          .map(function (lf, li) {
            var kk = kL(p[0], p[1], li);
            return (
              '<button type="button" class="cxh-chip" data-cxh-k="' +
              kk +
              '"><span class="cxh-ce">' +
              g(function () {
                return emA(kk, 20);
              }, "") +
              "</span>" +
              esc(clean(lf.n)) +
              "</button>"
            );
          })
          .join("") +
        "</div></section>";
    } else if (i.leaf) {
      var gk = kG(p[0], p[1]);
      var sib = i.gr.k
        .map(function (lf, li) {
          return li === p[2]
            ? ""
            : '<button type="button" class="cxh-chip" data-cxh-k="' +
                kL(p[0], p[1], li) +
                '">' +
                esc(clean(lf.n)) +
                "</button>";
        })
        .join("");
      subs =
        '<section class="cxh-sec"><h4>Part of</h4><div class="cxh-chips"><button type="button" class="cxh-chip" data-cxh-k="' +
        gk +
        '"><span class="cxh-ce">' +
        g(function () {
          return emA(gk, 20);
        }, "") +
        "</span>" +
        esc(cnm) +
        "</button></div>" +
        (sib ? '<h4>Alongside</h4><div class="cxh-chips">' + sib + "</div>" : "") +
        "</section>";
    }
    var chainH = g(function () {
      return chainHTML(i);
    }, "");
    var links = (i.x && i.x.length ? i.x : [])
      .map(function (id) {
        return BR.findIndex(function (b) {
          return b.id === id;
        });
      })
      .filter(function (n) {
        return n >= 0;
      });
    var linksH = links.length
      ? '<section class="cxh-sec"><h4>Connects to</h4><div class="cxh-chips">' +
        links
          .map(function (n) {
            return (
              '<span class="cxh-chip st" style="--c1:' +
              esc(BR[n].c1) +
              '">' +
              esc(BR[n].nm) +
              "</span>"
            );
          })
          .join("") +
        "</div></section>"
      : "";
    var hs = holdersOf(i);
    var hidden = 0;
    var rows = hs
      .filter(function (h) {
        if (sealed(h.n)) {
          hidden++;
          return false;
        }
        return true;
      })
      .map(function (h) {
        var dt = holderDetail(h.n, i.name);
        var rm = dt.top ? rankMeta(dt.top) : null;
        var bySer = {};
        var order = [];
        dt.seasons.forEach(function (s) {
          var key = s.series || "";
          if (!bySer[key]) {
            bySer[key] = [];
            order.push(key);
          }
          bySer[key].push(s.label + (s.rank ? " · " + rankMeta(s.rank).roman : ""));
        });
        var ser = order
          .map(function (key) {
            return (
              '<span class="cxh-ser">' +
              (key ? "<b>" + esc(key) + "</b> " : "") +
              esc(bySer[key].join(", ")) +
              "</span>"
            );
          })
          .join("");
        var src =
          h.src.indexOf("canon") >= 0
            ? "Canon"
            : h.src.indexOf("device") >= 0
              ? "Assigned on this device"
              : "Season record";
        return (
          '<li><button type="button" class="cxh-who" data-cxh-char="' +
          esc(h.n) +
          '"><span class="cxh-av">' +
          esc(h.n.charAt(0)) +
          '</span><span class="cxh-wt"><b>' +
          esc(h.n) +
          "</b><i>" +
          esc(src) +
          "</i>" +
          (ser ? '<span class="cxh-sers" data-cxmask="series">' + ser + "</span>" : "") +
          "</span>" +
          (rm
            ? '<span class="cxh-rank" data-cxmask="ab" style="--rk:' +
              esc(rm.color || "var(--c2)") +
              '" title="' +
              esc(rm.title || "") +
              '">' +
              esc(rm.roman) +
              (rm.title ? "<small>" + esc(rm.title) + "</small>" : "") +
              "</span>"
            : "") +
          "</button></li>"
        );
      })
      .join("");
    var holdersH =
      '<section class="cxh-sec" data-cxmask="ab"><h4>Assigned characters</h4>' +
      (rows
        ? '<ul class="cxh-who-l">' + rows + "</ul>"
        : '<p class="cxh-note">Nobody holds this ability yet.</p>') +
      (hidden ? '<p class="cxh-note">' + hidden + " more appear later in the story.</p>" : "") +
      "</section>";
    var factsH =
      '<dl class="cxh-facts">' +
      facts
        .filter(function (f) {
          return f[1];
        })
        .map(function (f) {
          return "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>";
        })
        .join("") +
      "</dl>";
    return (
      '<div class="cxh-ph" style="' +
      cvi(i) +
      '"><span class="cxh-pe">' +
      g(function () {
        return emA(k, 56);
      }, "") +
      '</span><div class="cxh-pt"><h3 id="cxhPanelT" tabindex="-1">' +
      esc(i.name) +
      "</h3><p>" +
      esc(i.br.nm) +
      (i.leaf ? " › " + esc(cnm) : "") +
      '</p><div class="cxh-pills">' +
      pills +
      '</div></div><button type="button" class="cxh-x" data-cxh-close aria-label="Close ability panel">×</button></div>' +
      '<div class="cxh-pb">' +
      '<p class="cxh-desc">' +
      esc(i.desc || "No description recorded yet.") +
      "</p>" +
      (i.sg ? '<p class="cxh-note"><b>Suggested fit:</b> ' + esc(i.sg) + "</p>" : "") +
      factsH +
      subs +
      chainH +
      linksH +
      holdersH +
      '<button type="button" class="btn cxh-sheet" data-cxh-sheet="' +
      k +
      '">Open full sheet</button></div>'
    );
  }
  function renderPanel(k, focus) {
    var p = $id("cxhPanel");
    if (!p) return;
    var html;
    try {
      html = panelHTML(k);
    } catch (e) {
      if (window.console) console.warn("[codex] hud panel", e);
      return;
    }
    st.panelK = k;
    p.innerHTML = html;
    p.inert = false;
    p.setAttribute("aria-hidden", "false");
    p.scrollTop = 0;
    var hud = $id("hud");
    if (hud) hud.classList.add("cxh-pon");
    // force the closed state to paint first so the slide runs (one reflow, transform only)
    if (!p.classList.contains("on")) {
      void p.offsetWidth;
      p.classList.add("on");
    }
    shiftFor(true);
    if (focus) {
      // after the tap's compatibility mouse events, which would focus the node again
      setTimeout(function () {
        var t = $id("cxhPanelT");
        if (t && st.panelK)
          try {
            t.focus({ preventScroll: true });
          } catch (e) {}
      }, 60);
    }
  }
  function openPanel(k, opener) {
    st.opener = opener || doc.activeElement;
    renderPanel(k, true);
  }
  function closePanel() {
    var p = $id("cxhPanel");
    st.panelK = null;
    var hud = $id("hud");
    if (hud) hud.classList.remove("cxh-pon");
    if (!p) return;
    shiftFor(false);
    p.classList.remove("on");
    p.setAttribute("aria-hidden", "true");
    p.inert = true;
    var o = st.opener;
    st.opener = null;
    if (o && o.isConnected && o.focus)
      try {
        o.focus({ preventScroll: true });
      } catch (e) {}
    else {
      var b = doc.querySelector("[data-cxh-fs]");
      if (b) b.focus({ preventScroll: true });
    }
  }
  window.__codexHud = {
    open: openPanel,
    close: closePanel,
    enterFull: enterFull,
    exitFull: exitFull,
    state: st,
  };

  /* Node taps: focus the node as before, and open the panel for it. */
  if (typeof tapNode === "function") {
    var _tap = tapNode;
    tapNode = function (el) {
      var hit = g(function () {
        return findNode(el);
      }, null);
      if (!hit || !HD || HD.busy || HD.mode !== "sector") return _tap.apply(this, arguments);
      var d = Math.abs(nrm(hit.node.a - TOP));
      var key = hit.node.key;
      if (d >= 0.14) _tap.apply(this, arguments);
      openPanel(key, el);
    };
  }

  doc.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest("[data-cxh-fs]")) {
      if (st.full) {
        st.dismissed = true;
        exitFull(false);
      } else enterFull(true, false);
      return;
    }
    if (!t.closest("#cxhPanel")) return;
    if (t.closest("[data-cxh-close]")) return closePanel();
    var fk = t.closest("[data-cxh-focus]");
    if (fk) {
      var wk = fk.dataset.cxhFocus;
      wheelFocus(wk);
      return renderPanel(wk, true);
    }
    var kk = t.closest("[data-cxh-k]");
    if (kk) return renderPanel(kk.dataset.cxhK, true);
    var ch = t.closest("[data-cxh-char]");
    if (ch) {
      try {
        openCharacter(ch.dataset.cxhChar);
      } catch (err) {
        if (window.console) console.warn("[codex] hud character", err);
      }
      return;
    }
    var sh = t.closest("[data-cxh-sheet]");
    if (sh)
      try {
        openSheet(sh.dataset.cxhSheet);
      } catch (err) {}
  });
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    var sheet = $id("sheet"),
      modal = $id("modal");
    if ((sheet && !sheet.hidden) || (modal && !modal.hidden)) return;
    if (st.panelK) {
      e.preventDefault();
      closePanel();
    } else if (st.full) {
      e.preventDefault();
      st.dismissed = true;
      exitFull(false);
    }
  });
  /* keep Tab inside the panel while it is open in full screen (the page behind is hidden) */
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" || !st.panelK || !st.full) return;
    var p = $id("cxhPanel");
    if (!p || !p.contains(doc.activeElement)) return;
    var f = p.querySelectorAll("button,[href],[tabindex]:not([tabindex='-1'])");
    if (!f.length) return;
    var first = f[0],
      last = f[f.length - 1];
    if (e.shiftKey && doc.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && doc.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  root.classList.toggle("cxh-still", motionOff());
  if (reduceMq && reduceMq.addEventListener)
    reduceMq.addEventListener("change", function () {
      root.classList.toggle("cxh-still", motionOff());
    });

  /* feed updates (new admin chains, holders, ties) redraw an open panel in place */
  var prevFeedUpdate = window.__codexFeedUpdate;
  window.__codexFeedUpdate = function (next) {
    if (typeof prevFeedUpdate === "function") prevFeedUpdate(next);
    else window.__codexFeed = next;
    if (st.panelK)
      try {
        var p = $id("cxhPanel");
        var top = p ? p.scrollTop : 0;
        renderPanel(st.panelK, false);
        if (p) p.scrollTop = top;
      } catch (e) {}
  };

  /* the HUD may already be on screen (boot ran render before this script) */
  if (hudShown()) reinit();
})();
