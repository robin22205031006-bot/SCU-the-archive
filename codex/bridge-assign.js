/* Codex bridge: staff archive assignment from the Power page's ability sheet.
 * The Codex's own "+ Assign characters" stays device-local (S.A). Next to it, staff (real
 * roles, hidden in reader view: host.staff) get "Assign in archive", which opens the app's
 * shared ability-assignment dialog through host.assignAbility (series, season, rank, sub-ability
 * carry-over, upgrade suggestions). The dialog writes checked archive rows; the Codex then
 * refreshes from the feed like every other archive change. */
(function () {
  "use strict";
  function host() {
    try {
      return window.parent !== window ? window.parent.__SCU_CODEX_HOST__ || null : null;
    } catch (e) {
      return null;
    }
  }
  function esc(x) {
    return String(x).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  /* Season-placed archive ties for this ability (feed.ties, live with every feed update). */
  function tiesHTML(name) {
    var f = window.__codexFeed;
    var ties = (f && f.ties) || [];
    if (!ties.length) return "";
    var nz =
      window.__codexNorm ||
      function (x) {
        return String(x).toLowerCase();
      };
    var want = nz(name);
    var map = window.__codexNameMap || {};
    var roman = ["I", "II", "III", "IV", "V"];
    var rows = ties.filter(function (t) {
      return nz(t.a) === want;
    });
    if (!rows.length) return "";
    rows.sort(function (a, b) {
      return (
        String(a.c).localeCompare(String(b.c)) ||
        String(a.s).localeCompare(String(b.s)) ||
        (a.n || 0) - (b.n || 0)
      );
    });
    return (
      '<div class="sec" id="cxTies"><h4>In the archive by season</h4><div class="chips">' +
      rows
        .slice(0, 60)
        .map(function (t) {
          return (
            '<span class="chip canon">' +
            esc(map[t.c] || t.c) +
            " · " +
            esc(String(t.s).replace(/^The\s+/i, "")) +
            (t.n != null ? " S" + esc(t.n) : "") +
            " · " +
            (roman[(t.l || 1) - 1] || "I") +
            "</span>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }
  function abilityNameOf(sheet) {
    var title = sheet.querySelector(".sh-top h3");
    return title ? String(title.textContent || "").trim() : "";
  }
  function decorate(sheet) {
    var add = sheet.querySelector("#bAdd");
    if (!add || sheet.querySelector("#cxAssign")) return;
    var name0 = abilityNameOf(sheet);
    var sec = add.closest ? add.closest(".sec") : null;
    if (name0 && sec && !sheet.querySelector("#cxTies")) {
      var html = tiesHTML(name0);
      if (html) sec.insertAdjacentHTML("beforebegin", html);
    }
    var h = host();
    if (!h || !h.staff || typeof h.assignAbility !== "function") return;
    var name = abilityNameOf(sheet);
    if (!name) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn ghost";
    b.id = "cxAssign";
    b.textContent = "Assign in archive";
    b.title = "Series, season, tier and level for every style";
    b.setAttribute("data-ability", name);
    b.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var hh = host();
      try {
        if (hh && hh.assignAbility) hh.assignAbility(b.getAttribute("data-ability") || name);
      } catch (e) {}
    });
    add.insertAdjacentElement("afterend", b);
  }
  function interceptStaffClicks(sheet) {
    sheet.addEventListener(
      "click",
      function (ev) {
        var h = host();
        if (!h || !h.staff || typeof h.assignAbility !== "function") return;
        var t = ev.target;
        if (!t || !t.closest) return;
        var name = abilityNameOf(sheet);
        if (!name) return;
        // Canon holder "+" button -> open shared popup preselecting that canon holder
        var addCanon = t.closest("[data-add]");
        if (addCanon && sheet.contains(addCanon)) {
          var holder = addCanon.getAttribute("data-add");
          if (holder) {
            ev.preventDefault();
            ev.stopPropagation();
            try {
              h.assignAbility(name, { characterNames: [holder] });
            } catch (e) {}
            return;
          }
        }
        // "Add canon holders" -> open shared popup preselecting all missing Codex canon holders
        var bCanon = t.closest("#bCanon");
        if (bCanon && sheet.contains(bCanon)) {
          ev.preventDefault();
          ev.stopPropagation();
          try {
            h.assignAbility(name, { selectCanon: true });
          } catch (e) {}
          return;
        }
        // "+ Assign characters" -> open shared popup for staff so every style shares the edit
        var bAdd = t.closest("#bAdd");
        if (bAdd && sheet.contains(bAdd)) {
          ev.preventDefault();
          ev.stopPropagation();
          try {
            h.assignAbility(name);
          } catch (e) {}
        }
      },
      true,
    );
  }
  function decorateMenu(modal) {
    var h = host();
    if (!h || !h.staff) return;
    var mCanon = modal.querySelector("#mCanon");
    if (mCanon && !mCanon.getAttribute("data-cx-bound")) {
      mCanon.setAttribute("data-cx-bound", "1");
      var sub = mCanon.querySelector("i");
      if (sub)
        sub.textContent =
          "Staff: open any ability sheet and press Add canon holders to pick series, season, tier and level for every UI.";
      var bold = mCanon.querySelector("b");
      if (bold) bold.textContent = "Fill canon holders (shared archive)";
    }
    var mClear = modal.querySelector("#mClear");
    if (mClear && !mClear.getAttribute("data-cx-bound")) {
      mClear.setAttribute("data-cx-bound", "1");
      var cb = mClear.querySelector("b");
      var ci = mClear.querySelector("i");
      if (cb) cb.textContent = "Clear device-local draft";
      if (ci)
        ci.textContent =
          "Clears local browser draft only — does not delete shared archive assignments.";
    }
    var mExp = modal.querySelector("#mExp");
    if (mExp && !mExp.getAttribute("data-cx-bound")) {
      mExp.setAttribute("data-cx-bound", "1");
      var eb = mExp.querySelector("b");
      var ei = mExp.querySelector("i");
      if (eb) eb.textContent = "Export or import device-local draft";
      if (ei)
        ei.textContent = "Backup or restore local browser draft only (not the shared archive).";
    }
  }
  function interceptMenuClicks(modal, sheet) {
    modal.addEventListener(
      "click",
      function (ev) {
        var h = host();
        if (!h || !h.staff || typeof h.assignAbility !== "function") return;
        var t = ev.target;
        if (!t || !t.closest) return;
        var mCanon = t.closest("#mCanon");
        if (!mCanon || !modal.contains(mCanon)) return;
        var currentName = sheet ? abilityNameOf(sheet) : "";
        ev.preventDefault();
        ev.stopPropagation();
        modal.hidden = true;
        if (currentName) {
          try {
            h.assignAbility(currentName, { selectCanon: true });
          } catch (e) {}
        } else if (typeof window.__cdxConfirm === "function") {
          window.__cdxConfirm({
            verb: "OK",
            noun: "shared canon assignment",
            body: "Open any ability in the tree and tap Add canon holders to assign its canon holders with series, season, tier and level across every UI.",
            onYes: function () {},
          });
        }
      },
      true,
    );
  }
  function boot() {
    var sheet = document.getElementById("sheet");
    if (!sheet || !window.MutationObserver) return;
    interceptStaffClicks(sheet);
    decorate(sheet);
    new MutationObserver(function () {
      decorate(sheet);
    }).observe(sheet, { childList: true });
    var modal = document.getElementById("modal");
    if (modal) {
      interceptMenuClicks(modal, sheet);
      decorateMenu(modal);
      new MutationObserver(function () {
        decorateMenu(modal);
      }).observe(modal, { childList: true });
    }
  }
  try {
    boot();
  } catch (e) {}
})();
