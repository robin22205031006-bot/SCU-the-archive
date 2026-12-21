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

  /* ---------- independent companion HUD carousels (Skills & Roles) ---------- */
  var SEC_META = {
    ability: { label: "Abilities", back: "‹ All abilities", hint: "Spin the Abilities wheel. Tap a bubble to enter its branch." },
    skill: { label: "Skills", back: "‹ All skills", hint: "Spin the Skills wheel. Tap a bubble to enter its branch." },
    role: { label: "Roles", back: "‹ All roles", hint: "Spin the Roles wheel. Tap a bubble to enter its branch." },
  };
  var secState = {};

  function sectorIndices(sec) {
    var out = [];
    if (typeof BR === "undefined" || typeof brSector !== "function") return out;
    for (var i = 0; i < BR.length; i++) {
      if (brSector(BR[i]) === sec) out.push(i);
    }
    return out;
  }

  function removeCompanions() {
    ["cxhSectorJump", "cxhHead-ability", "cxhHead-skill", "cxh-sec-skill", "cxhHead-role", "cxh-sec-role"].forEach(function (id) {
      var n = $id(id);
      if (n) n.remove();
    });
    Object.keys(secState).forEach(function (k) {
      if (secState[k] && secState[k].raf) {
        try { cancelAnimationFrame(secState[k].raf); } catch (e) {}
      }
    });
    secState = {};
  }

  function createCompanionHud(sec) {
    var id = "cxh-sec-" + sec;
    var indices = sectorIndices(sec);
    var meta = SEC_META[sec];
    var wrap = doc.createElement("div");
    wrap.className = "hud cxh-subhud";
    wrap.id = id;
    wrap.dataset.cxhSector = sec;
    wrap.innerHTML =
      '<div class="hlayer" id="' + id + '-hub"></div>' +
      '<div class="hlayer pre" id="' + id + '-sec"></div>' +
      '<button type="button" class="hui hback" id="' + id + '-back" hidden>' + esc(meta.back) + "</button>" +
      '<button type="button" class="hui harr l" id="' + id + '-l" hidden aria-label="Previous ' + sec + ' branch">‹</button>' +
      '<button type="button" class="hui harr r" id="' + id + '-r" hidden aria-label="Next ' + sec + ' branch">›</button>' +
      '<div class="hui hinfo" id="' + id + '-info"></div>';
    return { wrap: wrap, indices: indices, meta: meta, id: id };
  }

  function initCompanion(sec, spec) {
    var el = spec.wrap;
    var id = spec.id;
    var indices = spec.indices;
    var W = el.clientWidth || 360;
    var H = el.clientHeight || 480;
    var f = Math.max(0.68, Math.min(1.25, H / 520));
    el.style.setProperty("--hf", f.toFixed(3));
    var cx = W / 2, cy = H * 0.44;
    var cs = {
      sec: sec,
      el: el,
      W: W,
      H: H,
      f: f,
      cx: cx,
      cy: cy,
      mode: "hub",
      b: -1,
      g: 0,
      k: null,
      rings: [],
      hrot: 0,
      busy: false,
      raf: 0,
      wt: 0,
      leafNodes: [],
      indices: indices,
    };
    secState[sec] = cs;

    var hubL = $id(id + "-hub");
    var secL = $id(id + "-sec");
    var backBtn = $id(id + "-back");
    var arrL = $id(id + "-l");
    var arrR = $id(id + "-r");
    var infoBox = $id(id + "-info");
    if (!hubL || !secL || !infoBox) return;

    function localDeco(radii, spokes) {
      var s = '<svg class="hdeco" width="' + W + '" height="' + H + '" aria-hidden="true">';
      var R = Math.max.apply(null, radii) + 30;
      for (var k = 0; k < spokes; k++) {
        var a = (k * TAU) / spokes;
        s += '<line x1="' + (cx + 54 * Math.cos(a)) + '" y1="' + (cy + 54 * Math.sin(a)) + '" x2="' + (cx + R * Math.cos(a)) + '" y2="' + (cy + R * Math.sin(a)) + '" stroke="var(--c1)" stroke-opacity=".16" stroke-width="1"/>';
      }
      radii.forEach(function (r, idx) {
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--c1)" stroke-opacity="' + (idx % 2 ? ".32" : ".42") + '" stroke-width="' + (idx % 2 ? 1 : 1.4) + '"' + (idx % 2 ? ' stroke-dasharray="2 7"' : "") + '/>' +
          '<path d="M' + (cx - 5) + " " + (cy - r - 12) + " L" + (cx + 5) + " " + (cy - r - 12) + " L" + cx + " " + (cy - r - 5) + 'Z" fill="var(--c2)" opacity=".85"/>';
      });
      return s + "</svg>";
    }

    function localHalo(layer, R) {
      if (!layer) return;
      var old = layer.querySelector(".cxh-halo");
      if (old) old.remove();
      var d = Math.round(R * 2 + 110 * f);
      var gid = "cxhG_" + sec + "_" + d;
      layer.insertAdjacentHTML(
        "afterbegin",
        '<div class="cxh-halo" aria-hidden="true" style="left:' + cx.toFixed(1) + "px;top:" + cy.toFixed(1) + "px;width:" + d + "px;height:" + d + 'px">' +
          '<svg viewBox="0 0 200 200"><defs><radialGradient id="' + gid + '"><stop offset="0" stop-color="var(--c1)" stop-opacity=".28"/><stop offset=".55" stop-color="var(--c1)" stop-opacity=".07"/><stop offset="1" stop-color="var(--c1)" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="100" r="100" fill="url(#' + gid + ')"/></svg>' +
          '<svg class="cxh-spin" viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="none" stroke="var(--c2)" stroke-opacity=".34" stroke-width=".6" stroke-dasharray="1 5"/><path d="M100 1.5 L103 7 L97 7Z M100 198.5 L103 193 L97 193Z" fill="var(--c2)" opacity=".7"/></svg>' +
          '<svg class="cxh-spin r" viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="var(--c1)" stroke-opacity=".26" stroke-width=".5" stroke-dasharray="14 6 2 6"/></svg></div>'
      );
    }

    function localLayRing(ring) {
      var m = ring.nodes.length || 1;
      var arc = (2 * Math.PI * ring.R) / m;
      var lw = Math.round(Math.max(82, Math.min(148, arc - 10)));
      ring.nodes.forEach(function (n) {
        var a = n.base + ring.rot;
        var x = cx + ring.R * Math.cos(a);
        var y = cy + ring.R * Math.sin(a);
        var t = Math.max(0, 1 - Math.abs(nrm(a - TOP)) / 0.62);
        n.a = a;
        n.pos = { x: x, y: y };
        var on = x > -20 && x < W + 20 && y > -20 && y < H + 20;
        put(n.el, x, y, 1 + 0.26 * t, n.live === false ? 0 : 1);
        n.el.style.setProperty("--cxh-lw", lw + "px");
        n.el.classList.toggle("cxh-up", y < cy - 2);
        if (n.el.lastChild) n.el.lastChild.style.opacity = on ? (n.live === false ? 0 : 1) : 0;
      });
    }
    function localLayAll() {
      cs.rings.forEach(localLayRing);
    }
    function stopLocalAnim() {
      if (cs.raf) {
        cancelAnimationFrame(cs.raf);
        cs.raf = 0;
      }
    }
    function localUpdateInfo() {
      if (cs.mode === "hub") {
        infoBox.setAttribute("style", "");
        if (!indices.length) {
          infoBox.innerHTML = '<span class="hnote">No ' + esc(sec) + " branches recorded yet.</span>";
        } else {
          infoBox.innerHTML = '<span class="hnote"><b>' + esc(spec.meta.label) + " wheel.</b> " + esc(spec.meta.hint.replace(/^Spin the [A-Za-z]+ wheel\.\s*/, "")) + "</span>";
        }
        return;
      }
      var i = g(function () { return info(cs.k); }, null);
      if (!i) return;
      infoBox.setAttribute("style", cvi(i));
      var inside = !i.leaf && i.gr.k.length ? i.gr.k.length + " entries inside" : i.leaf ? "Technique" : "Core " + sec;
      infoBox.innerHTML =
        '<span class="tile ch">' + g(function () { return emA(cs.k, 36); }, "") + "</span>" +
        '<span class="hit"><b>' + esc(i.name) + "</b><i>" + esc(i.br.nm) + (i.leaf ? " › " + esc(clean(i.gr.n)) : "") + " · " + inside + '</i><span class="hd">' + esc(i.desc || "") + "</span></span>" +
        '<button type="button" class="btn" data-cxh-subdet="' + esc(cs.k) + '">Details</button>';
    }
    function localMarkOn() {
      el.querySelectorAll("#" + id + "-sec .hn").forEach(function (nd) {
        var isG = nd.classList.contains("g");
        nd.classList.toggle("on", isG ? nd.dataset.k === kG(cs.b, cs.g) : nd.dataset.k === cs.k);
      });
    }
    function buildLocalHub() {
      var col1 = sec === "skill" ? "#38bdf8" : "#f4b942";
      var col2 = sec === "skill" ? "#7dd3fc" : "#fde68a";
      hubL.setAttribute("style", "--c1:" + col1 + ";--c2:" + col2);
      var R = Math.min(138, Math.max(106, Math.min(W, H) * 0.30)) * f;
      hubL.innerHTML =
        localDeco([R], 16) +
        '<div class="hcore" style="left:' + cx + "px;top:" + cy + 'px"><div class="hhub"><span>SCU</span><b>' +
        esc(spec.meta.label) + "</b><i>" + indices.length + (indices.length === 1 ? " branch" : " branches") + "</i></div></div>";
      var nodes = indices.map(function (bi, j) {
        var br = BR[bi];
        var nd = mkNode(g(function () { return em(br.id, Math.round(32 * f)); }, ""), br.nm, cv(br), Math.round(50 * f), "br");
        nd.dataset.bi = bi;
        hubL.appendChild(nd);
        return { el: nd, bi: bi, base: TOP + (j * TAU) / Math.max(1, indices.length) };
      });
      cs.rings = [{ nodes: nodes, R: R, rot: cs.hrot, kind: "b" }];
      localHalo(hubL, R);
      localLayAll();
      localUpdateInfo();
    }
    function buildLocalLeaves(gi, anim) {
      var br = BR[cs.b];
      var gr = br && br.g[gi];
      (cs.leafNodes || []).forEach(function (n) {
        n.live = false;
        put(n.el, cx, cy, 0.2, 0);
        setTimeout(function () { if (n.el.parentNode) n.el.remove(); }, 360);
      });
      cs.leafNodes = [];
      cs.rings = cs.rings.slice(0, 1);
      if (!gr || !gr.k.length) return;
      var m = gr.k.length;
      var R2 = Math.min(200, Math.max(158, Math.min(W, H) * 0.39)) * f;
      var nodes = gr.k.map(function (lf, li) {
        var kk = kL(cs.b, gi, li);
        var nd = mkNode(g(function () { return emA(kk, Math.round(26 * f)); }, ""), clean(lf.n), gvars(gr), Math.round(42 * f), "l", kk);
        nd.style.transitionDelay = li * 16 + "ms";
        put(nd, cx, cy, 0.2, 0);
        secL.appendChild(nd);
        return { el: nd, li: li, key: kk, base: TOP + (li * TAU) / m };
      });
      cs.leafNodes = nodes;
      var ring = { nodes: nodes, R: R2, rot: 0, kind: "l" };
      cs.rings.push(ring);
      var go = function () {
        localLayRing(ring);
        setTimeout(function () { nodes.forEach(function (n) { n.el.style.transitionDelay = ""; }); }, 700);
      };
      if (anim) requestAnimationFrame(function () { requestAnimationFrame(go); });
      else { nodes.forEach(function (n) { n.el.style.transitionDelay = ""; }); localLayRing(ring); }
    }
    function buildLocalSec(bi, gsel) {
      var br = BR[bi];
      if (!br) return;
      var R1 = Math.min(126, Math.max(96, Math.min(W, H) * 0.26)) * f;
      var R2 = Math.min(200, Math.max(158, Math.min(W, H) * 0.39)) * f;
      secL.setAttribute("style", cv(br));
      secL.innerHTML = localDeco([R1, R2], 20) + '<div class="hcore" style="left:' + cx + "px;top:" + cy + 'px">' + coreHTML(br) + "</div>";
      var gn = br.g.map(function (gr, gi) {
        var kk = kG(bi, gi);
        var nd = mkNode(g(function () { return emA(kk, Math.round(30 * f)); }, ""), clean(gr.n), gvars(gr), Math.round(46 * f), "g", kk);
        secL.appendChild(nd);
        return { el: nd, gi: gi, key: kk, base: TOP + (gi * TAU) / Math.max(1, br.g.length) };
      });
      cs.b = bi;
      cs.g = Math.max(0, Math.min(gsel || 0, Math.max(0, br.g.length - 1)));
      cs.leafNodes = [];
      cs.rings = [{ nodes: gn, R: R1, rot: -(cs.g * TAU) / Math.max(1, br.g.length), kind: "g" }];
      localHalo(secL, R2);
      localLayAll();
      buildLocalLeaves(cs.g, false);
      cs.k = kG(bi, cs.g);
      localMarkOn();
      localUpdateInfo();
    }
    function tweenLocal(ring, delta, ms, cb) {
      var r0 = ring.rot, t0 = performance.now();
      var step = function (t) {
        var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        ring.rot = r0 + delta * e;
        localLayRing(ring);
        if (k < 1) cs.raf = requestAnimationFrame(step);
        else { cs.raf = 0; if (cb) cb(); }
      };
      cs.raf = requestAnimationFrame(step);
    }
    function focusLocalNode(ring, node) {
      if (ring.kind === "g") {
        if (cs.g !== node.gi) {
          cs.g = node.gi;
          buildLocalLeaves(node.gi, true);
        }
        cs.k = node.key;
      } else if (ring.kind === "l") {
        cs.k = node.key;
      }
      localMarkOn();
      localUpdateInfo();
    }
    function snapLocal(ring) {
      var best = null, bd = 9;
      ring.nodes.forEach(function (n) {
        if (n.live === false) return;
        var d = Math.abs(nrm(n.a - TOP));
        if (d < bd) { bd = d; best = n; }
      });
      if (!best) { el.classList.remove("spin"); return; }
      tweenLocal(ring, -nrm(best.a - TOP), 240, function () {
        el.classList.remove("spin");
        focusLocalNode(ring, best);
      });
    }
    function inertiaLocal(ring, v) {
      var step = function () {
        v *= 0.94;
        ring.rot += v * 16;
        localLayRing(ring);
        if (Math.abs(v) > 0.00025) cs.raf = requestAnimationFrame(step);
        else if (cs.mode === "sector") snapLocal(ring);
        else el.classList.remove("spin");
      };
      cs.raf = requestAnimationFrame(step);
    }
    function pickLocalRing(dist) {
      var best = null, bd = 1e9;
      cs.rings.forEach(function (r) {
        var d = Math.abs(dist - r.R);
        if (d < bd) { bd = d; best = r; }
      });
      return dist < 52 * f ? null : best;
    }
    function findLocalNode(target) {
      for (var ri = 0; ri < cs.rings.length; ri++) {
        var r = cs.rings[ri];
        for (var ni = 0; ni < r.nodes.length; ni++) {
          if (r.nodes[ni].el === target) return { ring: r, node: r.nodes[ni] };
        }
      }
      return null;
    }
    function firstLeafLocal(bi) {
      var i = BR[bi].g.findIndex(function (gr) { return gr.k.length; });
      return i < 0 ? 0 : i;
    }
    function enterLocalBranch(bi, nodeObj) {
      cs.busy = true;
      hubL.style.transformOrigin = nodeObj.pos.x + "px " + nodeObj.pos.y + "px";
      hubL.classList.add("out");
      cs.mode = "sector";
      buildLocalSec(bi, firstLeafLocal(bi));
      secL.classList.add("pre");
      void secL.offsetWidth;
      setTimeout(function () { secL.classList.remove("pre"); }, 80);
      if (backBtn) backBtn.hidden = false;
      if (arrL) arrL.hidden = indices.length < 2;
      if (arrR) arrR.hidden = indices.length < 2;
      setTimeout(function () { hubL.classList.add("hide"); cs.busy = false; }, 520);
    }
    function backLocal() {
      if (cs.busy) return;
      cs.busy = true;
      cs.mode = "hub";
      if (backBtn) backBtn.hidden = true;
      if (arrL) arrL.hidden = true;
      if (arrR) arrR.hidden = true;
      hubL.classList.remove("hide");
      void hubL.offsetWidth;
      hubL.classList.remove("out");
      secL.classList.add("pre");
      buildLocalHub();
      setTimeout(function () { secL.innerHTML = ""; cs.busy = false; }, 520);
    }
    function stepLocal(d) {
      if (cs.busy || indices.length < 2) return;
      cs.busy = true;
      var pos = Math.max(0, indices.indexOf(cs.b));
      var bi = indices[(pos + d + indices.length) % indices.length];
      secL.classList.add("pre");
      setTimeout(function () {
        buildLocalSec(bi, firstLeafLocal(bi));
        secL.classList.add("pre");
        void secL.offsetWidth;
        secL.classList.remove("pre");
        cs.busy = false;
      }, 260);
    }
    function tapLocalNode(nd) {
      var hit = findLocalNode(nd);
      if (!hit || cs.busy) return;
      if (cs.mode === "hub") {
        enterLocalBranch(hit.node.bi, hit.node);
        return;
      }
      var d = nrm(hit.node.a - TOP);
      if (Math.abs(d) < 0.14) {
        openPanel(hit.node.key, nd);
        return;
      }
      el.classList.add("spin");
      stopLocalAnim();
      tweenLocal(hit.ring, -d, 260, function () {
        el.classList.remove("spin");
        focusLocalNode(hit.ring, hit.node);
        openPanel(hit.node.key, nd);
      });
    }

    var drag = null;
    el.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".hui") || cs.busy) return;
      var r = el.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var ring = pickLocalRing(Math.hypot(x - cx, y - cy));
      if (!ring) return;
      stopLocalAnim();
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      el.classList.add("spin");
      drag = { ring: ring, a: Math.atan2(y - cy, x - cx), moved: 0, sx: e.clientX, sy: e.clientY, t: performance.now(), v: 0 };
    });
    el.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var r = el.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var a = Math.atan2(y - cy, x - cx);
      var da = nrm(a - drag.a);
      drag.a = a;
      drag.ring.rot += da;
      var now = performance.now();
      drag.v = 0.7 * drag.v + (0.3 * da) / Math.max(1, now - drag.t);
      drag.t = now;
      drag.moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
      localLayRing(drag.ring);
    });
    var endDrag = function (e) {
      if (!drag) return;
      var s = drag;
      drag = null;
      if (s.moved < 8) {
        el.classList.remove("spin");
        var tgt = doc.elementFromPoint(e.clientX, e.clientY);
        var nd = tgt && tgt.closest ? tgt.closest(".hn") : null;
        if (nd && el.contains(nd)) tapLocalNode(nd);
        return;
      }
      inertiaLocal(s.ring, s.v);
    };
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
    el.addEventListener("wheel", function (e) {
      if (cs.busy) return;
      var r = el.getBoundingClientRect();
      var ring = pickLocalRing(Math.hypot(e.clientX - r.left - cx, e.clientY - r.top - cy));
      if (!ring) return;
      e.preventDefault();
      stopLocalAnim();
      el.classList.add("spin");
      ring.rot += e.deltaY * 0.0022;
      localLayRing(ring);
      clearTimeout(cs.wt);
      cs.wt = setTimeout(function () {
        if (cs.mode === "sector") snapLocal(ring);
        else el.classList.remove("spin");
      }, 160);
    }, { passive: false });
    el.addEventListener("click", function (e) {
      var det = e.target && e.target.closest ? e.target.closest("[data-cxh-subdet]") : null;
      if (det && typeof openSheet === "function") openSheet(det.getAttribute("data-cxh-subdet"));
    });
    if (backBtn) backBtn.onclick = backLocal;
    if (arrL) arrL.onclick = function () { stepLocal(-1); };
    if (arrR) arrR.onclick = function () { stepLocal(1); };

    buildLocalHub();
  }

  function mountSectorCarousels() {
    var hud = $id("hud");
    if (!hud || !hud.parentNode) return;
    removeCompanions();
    if (st.full) return;
    var abN = sectorIndices("ability").length;
    var skN = sectorIndices("skill").length;
    var rlN = sectorIndices("role").length;

    var jump = doc.createElement("nav");
    jump.className = "cxh-secjump";
    jump.id = "cxhSectorJump";
    jump.setAttribute("aria-label", "HUD sectors");
    jump.innerHTML =
      '<button type="button" class="cxh-sjp on" data-cxh-jump="hud" aria-pressed="true">Abilities <small>' + abN + "</small></button>" +
      '<button type="button" class="cxh-sjp" data-cxh-jump="cxh-sec-skill" aria-pressed="false">Skills <small>' + skN + "</small></button>" +
      '<button type="button" class="cxh-sjp" data-cxh-jump="cxh-sec-role" aria-pressed="false">Roles <small>' + rlN + "</small></button>";
    hud.insertAdjacentElement("beforebegin", jump);

    var abHead = doc.createElement("div");
    abHead.className = "cxh-sechead";
    abHead.id = "cxhHead-ability";
    abHead.dataset.sec = "ability";
    abHead.innerHTML = '<b>Abilities HUD</b><span>' + abN + (abN === 1 ? " branch" : " branches") + "</span>";
    hud.insertAdjacentElement("beforebegin", abHead);

    var skSpec = createCompanionHud("skill");
    var skHead = doc.createElement("div");
    skHead.className = "cxh-sechead";
    skHead.id = "cxhHead-skill";
    skHead.dataset.sec = "skill";
    skHead.innerHTML = '<b>Skills HUD</b><span>' + skN + (skN === 1 ? " branch" : " branches") + "</span>";

    var rlSpec = createCompanionHud("role");
    var rlHead = doc.createElement("div");
    rlHead.className = "cxh-sechead";
    rlHead.id = "cxhHead-role";
    rlHead.dataset.sec = "role";
    rlHead.innerHTML = '<b>Roles HUD</b><span>' + rlN + (rlN === 1 ? " branch" : " branches") + "</span>";

    hud.insertAdjacentElement("afterend", rlSpec.wrap);
    hud.insertAdjacentElement("afterend", rlHead);
    hud.insertAdjacentElement("afterend", skSpec.wrap);
    hud.insertAdjacentElement("afterend", skHead);

    initCompanion("skill", skSpec);
    initCompanion("role", rlSpec);

    // Ensure main #hud never restores a stale skill/role branch
    g(function () {
      if (HD && HD.mode === "sector" && HD.b >= 0 && BR[HD.b] && brSector(BR[HD.b]) !== "ability") {
        hudBack();
      }
    });
  }

  doc.addEventListener("click", function (e) {
    var jb = e.target && e.target.closest ? e.target.closest("[data-cxh-jump]") : null;
    if (!jb) return;
    var targetId = jb.getAttribute("data-cxh-jump");
    var target = $id(targetId);
    if (!target) return;
    doc.querySelectorAll("#cxhSectorJump .cxh-sjp").forEach(function (b) {
      var on = b === jb;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  var _initHudAfter = initHud;
  initHud = function () {
    var r = _initHudAfter.apply(this, arguments);
    g(mountSectorCarousels);
    return r;
  };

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

