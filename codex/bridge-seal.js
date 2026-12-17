/* SCU Codex: shared spoiler seal and masks (app_settings `spoiler_mask`, set in the app's Admin
 * panel and sent in the feed). The Codex no longer keeps its own per-device reveal dial or PIN
 * reader mode: readers read up to the shared seal, staff read the whole story, and the masks
 * blur the same kinds of detail as every other style. Read-only here, by design. */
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
  var host = function () {
    return window.__codexHost || null;
  };

  function eventIndex(at) {
    if (!at || typeof EV === "undefined") return null;
    for (var i = 0; i < EV.length; i++) if (EV[i]._k === at) return i;
    for (var j = 0; j < EV.length; j++) if (EV[j].t === at) return j;
    return null;
  }
  /** What the shared seal says for this viewer: the open index, and the label staff see. */
  function sealState() {
    var f = feed();
    var s = (f && f.seal) || null;
    var at = s && s.at ? s.at : null;
    var idx = eventIndex(at);
    return {
      host: !!f,
      at: at,
      idx: idx,
      applies: !!(s && s.applies && idx != null),
      label: idx != null ? EV[idx].t : "",
      total: typeof EV !== "undefined" ? EV.length : 0,
    };
  }
  window.__codexSeal = sealState;

  function applyMasks() {
    var f = feed();
    var m = (f && f.masked) || {};
    var r = document.documentElement;
    ["characters", "abilities", "archive", "series"].forEach(function (k) {
      if (m[k]) r.setAttribute("data-spoil-" + k, "");
      else r.removeAttribute("data-spoil-" + k);
    });
  }

  function paintRevealButton(st) {
    var b = $id("bReveal");
    if (!b) return;
    b.onclick = openSealInfo;
    b.setAttribute("aria-label", "Story seal");
    b.setAttribute("data-tip", "Story seal");
    b.style.color = st.applies ? "#E6C57A" : "";
  }

  function applySeal(rerender) {
    var st = sealState();
    if (!st.host || typeof S === "undefined") return;
    applyMasks();
    var want = st.applies ? st.idx : null;
    var changed = false;
    if (S.lock) {
      // the old device-local reader mode (PIN lock) is replaced by the shared seal
      S.lock = null;
      document.body.classList.remove("reader");
      changed = true;
    }
    if (S.pos !== want) {
      S.pos = want;
      changed = true;
    }
    if (st.applies) document.documentElement.setAttribute("data-cx-sealed", "");
    else document.documentElement.removeAttribute("data-cx-sealed");
    if (changed) {
      try {
        save();
      } catch (e) {}
      if (rerender && typeof render === "function") {
        try {
          render();
        } catch (e) {}
      }
    }
    paintRevealButton(st);
  }

  /* ---- read-only seal indicator (the reveal dial button opens it) ---- */
  var lastFocus = null;
  function closeSealInfo() {
    var el = $id("cxSealPop");
    if (!el) return;
    el.remove();
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }
  function sealText(st) {
    var f = feed();
    var staff = !!(f && f.staff);
    if (st.idx != null && st.applies)
      return (
        "The story is sealed after <b>“" +
        esc(st.label) +
        "”</b> (event " +
        (st.idx + 1) +
        " of " +
        st.total +
        "). Later events, people who appear later and later deaths stay sealed."
      );
    if (st.idx != null && staff)
      return (
        "Readers see the story up to <b>“" +
        esc(st.label) +
        "”</b> (event " +
        (st.idx + 1) +
        " of " +
        st.total +
        "). You see the whole story because you are staff."
      );
    return "The whole story is open. Nothing is sealed.";
  }
  function openSealInfo() {
    closeSealInfo();
    var st = sealState();
    var f = feed();
    var staff = !!(f && f.staff);
    lastFocus = document.activeElement;
    var el = document.createElement("div");
    el.id = "cxSealPop";
    el.className = "cxseal-pop";
    el.innerHTML =
      '<div class="cxseal-box" role="dialog" aria-modal="true" aria-labelledby="cxSealT">' +
      '<div class="cxseal-wax" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26"/><path d="M32 14l4 12h12l-10 8 4 12-10-8-10 8 4-12-10-8h12z"/></svg></div>' +
      '<h3 id="cxSealT">Story seal</h3><p>' +
      sealText(st) +
      '</p><p class="note">Spoiler masks and the seal are set by staff in the Admin panel and apply to every interface.</p>' +
      '<div class="row">' +
      (staff && host() && host().navigate
        ? '<button class="btn ghost" id="cxSealAdm">Open Admin panel</button>'
        : "") +
      '<button class="btn" id="cxSealOk" data-autofocus>Close</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) {
      if (e.target === el) closeSealInfo();
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeSealInfo();
      }
    });
    $id("cxSealOk").onclick = closeSealInfo;
    var adm = $id("cxSealAdm");
    if (adm)
      adm.onclick = function () {
        closeSealInfo();
        host().navigate("/admin");
      };
    $id("cxSealOk").focus();
  }

  /* ---- settings: drop the local reveal dial and PIN reader mode, show the shared seal ---- */
  function patchSettings() {
    var box = $id("stylebox");
    if (!box || box.dataset.cxseal === "1" || !sealState().host) return;
    box.dataset.cxseal = "1";
    var rev = box.querySelector("#sRev");
    if (rev) rev.remove();
    box.querySelectorAll("h4.xh").forEach(function (h) {
      if (!/Reader mode/i.test(h.textContent || "")) return;
      var n = h.nextElementSibling;
      while (n && !(n.tagName === "H4")) {
        var next = n.nextElementSibling;
        n.remove();
        n = next;
      }
      h.remove();
    });
    var st = sealState();
    var h4 = box.querySelector(":scope > h4");
    (h4 || box).insertAdjacentHTML(
      h4 ? "beforebegin" : "beforeend",
      '<div class="xopt cxseal-row"><span><b>Story seal and spoilers</b><i>' +
        (st.applies
          ? "Sealed after “" + esc(st.label) + "”."
          : st.idx != null
            ? "Readers are sealed after “" + esc(st.label) + "”. Staff see everything."
            : "The whole story is open.") +
        ' Set by staff in the Admin panel for every interface.</i></span><button class="btn ghost" id="cxSealMore">Details</button></div>',
    );
    var more = $id("cxSealMore");
    if (more) more.onclick = openSealInfo;
  }
  var slide = $id("slide");
  if (slide && window.MutationObserver) {
    new MutationObserver(function () {
      if (slide.dataset.open === "true" || !slide.hidden) patchSettings();
    }).observe(slide, { childList: true });
  }

  /* ---- sheets: no local "move the reveal" buttons; tag the sheet kind for the masks ---- */
  function tag(kind) {
    var sh = $id("sheet");
    if (sh) sh.setAttribute("data-cxkind", kind);
  }
  function stripReveal() {
    if (!sealState().host) return;
    ["bHere", "bReveal1"].forEach(function (id) {
      var b = $id(id);
      if (b) b.remove();
    });
  }
  if (typeof renderEvent === "function") {
    var _re = renderEvent;
    // eslint-disable-next-line no-global-assign
    renderEvent = function () {
      _re.apply(this, arguments);
      tag("ev");
      stripReveal();
    };
  }
  if (typeof renderChar === "function") {
    var _rc = renderChar;
    // eslint-disable-next-line no-global-assign
    renderChar = function () {
      _rc.apply(this, arguments);
      tag("ch");
      stripReveal();
    };
  }
  if (typeof openSheet === "function") {
    var _os = openSheet;
    // eslint-disable-next-line no-global-assign
    openSheet = function () {
      _os.apply(this, arguments);
      tag("ab");
    };
  }

  var prevUpdate = window.__codexFeedUpdate;
  window.__codexFeedUpdate = function (next) {
    if (typeof prevUpdate === "function") prevUpdate(next);
    else window.__codexFeed = next;
    applySeal(true);
  };
  applySeal(true);
})();
