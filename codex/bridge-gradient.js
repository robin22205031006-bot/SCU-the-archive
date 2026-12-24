/* Codex live gradient + cinematic card mode.
 * 1. A WebGL aurora behind the Codex, tinted by the current branch colours (--c1/--c2).
 *    One small fragment shader, capped to 30 fps and half resolution, paused when the
 *    page is hidden; motion-off and reduced-motion get one still frame.
 * 2. Cinematic cards: a reader toggle on the Cast tab switches character cards between
 *    the banner list and full-width cinematic cards. Device-local (localStorage). */
(function () {
  "use strict";
  var doc = document;
  // One MediaQueryList, not a new one per frame: still() runs in every rAF, and creating
  // or reading a media query there showed up as main-thread time on phones.
  // Reading .matches can force a style update, so the value is cached and kept current by the
  // change event.
  var reducedMq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reducedNow = !!(reducedMq && reducedMq.matches);
  if (reducedMq && reducedMq.addEventListener)
    reducedMq.addEventListener("change", function () {
      reducedNow = reducedMq.matches;
    });
  function isLight() {
    return doc.documentElement.dataset.lightweight === "on";
  }
  var hostVisible = true;
  function still() {
    return !hostVisible || reducedNow || doc.documentElement.dataset.motion === "off" || isLight();
  }
  function hex(c, fb) {
    c = String(c || "").trim();
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
    if (!m) return fb;
    var h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
    ];
  }

  /* ---------- 1. aurora shader ---------- */
  var cv = doc.createElement("canvas");
  cv.id = "cxGrad";
  cv.setAttribute("aria-hidden", "true");
  doc.body.insertBefore(cv, doc.body.firstChild);
  var gl = null;
  try {
    gl = cv.getContext("webgl", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });
  } catch (e) {}
  if (gl) {
    var vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    var fs =
      "precision mediump float;uniform vec2 r;uniform float t;uniform vec3 a;uniform vec3 b;uniform float dk;" +
      "float n(vec2 p){return sin(p.x)*sin(p.y);}" +
      "float f(vec2 p){float v=0.,w=.5;for(int i=0;i<4;i++){v+=w*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+t*.07;w*=.5;}return v;}" +
      "void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*2.4;" +
      "float q=f(p+vec2(t*.05,-t*.03));float s=f(p*1.3+q*1.7+vec2(-t*.04,t*.06));" +
      "float band=smoothstep(.15,.85,.5+.5*sin(uv.y*3.1+s*2.6+t*.12));" +
      "vec3 c=mix(a,b,band);float glow=smoothstep(.2,1.,.55+.45*s)*(.55+.45*uv.y);" +
      "float al=(.10+.22*glow)*mix(1.,1.35,dk);gl_FragColor=vec4(c*al,al);}";
    var sh = function (type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) gl = null;
    else {
      gl.useProgram(pr);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      var U = {
        r: gl.getUniformLocation(pr, "r"),
        t: gl.getUniformLocation(pr, "t"),
        a: gl.getUniformLocation(pr, "a"),
        b: gl.getUniformLocation(pr, "b"),
        dk: gl.getUniformLocation(pr, "dk"),
      };
      var ca = [0.72, 0.61, 1],
        cb = [0.92, 0.87, 1],
        ta = ca.slice(),
        tb = cb.slice();
      var size = function () {
        var vw = Math.max(1, innerWidth),
          vh = Math.max(1, innerHeight);
        var s = Math.min(0.5, 640 / vw);
        var w = Math.max(1, Math.round(vw * s)),
          h = Math.max(1, Math.round(vh * s));
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
          gl.viewport(0, 0, w, h);
        }
      };
      var read = function () {
        var st = getComputedStyle(doc.documentElement);
        ta = hex(st.getPropertyValue("--c1"), ta);
        tb = hex(st.getPropertyValue("--c2"), tb);
      };
      var last = 0,
        t0 = performance.now(),
        raf = 0;
      var draw = function (now) {
        for (var i = 0; i < 3; i++) {
          ca[i] += (ta[i] - ca[i]) * 0.04;
          cb[i] += (tb[i] - cb[i]) * 0.04;
        }
        gl.uniform2f(U.r, cv.width, cv.height);
        gl.uniform1f(U.t, still() ? 12 : (now - t0) / 1000);
        gl.uniform3fv(U.a, ca);
        gl.uniform3fv(U.b, cb);
        gl.uniform1f(
          U.dk,
          doc.documentElement.style.colorScheme === "dark" || doc.body.classList.contains("dark")
            ? 1
            : 0,
        );
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      var loop = function (now) {
        raf = 0;
        if (doc.hidden || !hostVisible || isLight()) {
          cv.style.display = isLight() ? "none" : "";
          return;
        }
        cv.style.display = "";
        if (now - last > 40) {
          last = now;
          draw(now);
        }
        if (!still()) raf = requestAnimationFrame(loop);
      };
      var kick = function () {
        if (isLight() || !hostVisible) {
          if (isLight()) cv.style.display = "none";
          if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
          return;
        }
        cv.style.display = "";
        if (!raf) raf = requestAnimationFrame(loop);
      };
      window.__codexSetVisible = function (v) {
        hostVisible = !!v;
        if (typeof window.__codexAtlasSetVisible === "function")
          window.__codexAtlasSetVisible(hostVisible);
        if (hostVisible) {
          read();
          draw(performance.now());
          kick();
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      };
      size();
      read();
      ca = ta.slice();
      cb = tb.slice();
      draw(performance.now());
      kick();
      var resizeTimer = 0;
      addEventListener(
        "resize",
        function () {
          if (resizeTimer) clearTimeout(resizeTimer);
          resizeTimer = setTimeout(function () {
            resizeTimer = 0;
            size();
            kick();
          }, 120);
        },
        { passive: true },
      );
      doc.addEventListener("visibilitychange", kick);
      // Theme colours are re-read at most once per frame: the html style attribute changes
      // often (scroll and layout variables), and each read forces a style recalculation.
      var readQueued = 0;
      new MutationObserver(function () {
        if (readQueued) return;
        readQueued = requestAnimationFrame(function () {
          readQueued = 0;
          read();
          kick();
        });
      }).observe(doc.documentElement, {
        attributes: true,
        attributeFilter: ["style", "data-motion", "data-lightweight", "class"],
      });
    }
  }
  if (!gl) cv.classList.add("cx-grad-css");

  /* ---------- 2. cinematic card toggle on the Cast tab ---------- */
  var KEY = "scu-codex-card-view";
  var view = "banner";
  try {
    view = localStorage.getItem(KEY) === "cine" ? "cine" : "banner";
  } catch (e) {}
  function apply() {
    doc.body.classList.toggle("cx-cine", view === "cine");
  }
  apply();
  function toggleHTML() {
    return (
      '<div class="cxv" role="radiogroup" aria-label="Card style">' +
      '<button type="button" class="cxv-b" data-cxv="banner" role="radio" aria-checked="' +
      (view === "banner") +
      '">Banners</button>' +
      '<button type="button" class="cxv-b" data-cxv="cine" role="radio" aria-checked="' +
      (view === "cine") +
      '">Cinematic</button>' +
      '<i class="cxv-k" aria-hidden="true"></i></div>'
    );
  }
  function place() {
    var row = doc.querySelector(".xgh.ch[data-xchar]");
    if (!row || (typeof tab !== "undefined" && tab !== "cast")) return;
    var list = row.parentElement;
    if (
      !list ||
      (list.previousElementSibling && list.previousElementSibling.classList.contains("cxv"))
    )
      return;
    if (doc.querySelector(".cxv")) doc.querySelector(".cxv").remove();
    list.insertAdjacentHTML("beforebegin", toggleHTML());
    list.classList.add("cxv-list");
  }
  var pend = false;
  new MutationObserver(function () {
    if (pend || (typeof tab !== "undefined" && tab !== "cast")) return;
    pend = true;
    requestAnimationFrame(function () {
      pend = false;
      place();
    });
  }).observe(doc.body, { childList: true, subtree: true });
  doc.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-cxv]") : null;
    if (!b) return;
    view = b.dataset.cxv === "cine" ? "cine" : "banner";
    try {
      localStorage.setItem(KEY, view);
    } catch (err) {}
    doc.querySelectorAll(".cxv-b").forEach(function (x) {
      x.setAttribute("aria-checked", String(x.dataset.cxv === view));
    });
    apply();
  });
  place();
})();
