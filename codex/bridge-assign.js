/* Codex bridge: instant direct live sync for staff ability/skill/role assignments.
 * There is NO separate "Assign in archive" push button: every staff tap (+ canon holder,
 * × remove chip, Add canon holders) writes straight to the shared archive and broadcasts
 * live across all 5 UIs. Non-staff readers remain read-only. */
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
  function showSyncNote(sheet, text, ok) {
    if (!sheet) return;
    var el = sheet.querySelector("#cxSyncStatus");
    if (!el) {
      el = document.createElement("p");
      el.id = "cxSyncStatus";
      el.className = "note";
      el.setAttribute("role", "status");
      var top = sheet.querySelector(".sh-top");
      if (top) top.insertAdjacentElement("afterend", el);
      else sheet.appendChild(el);
    }
    el.textContent = text;
    el.style.color = ok === false ? "#f87171" : "";
  }
  function decorate(sheet) {
    var add = sheet.querySelector("#bAdd");
    if (!add) return;
    var name0 = abilityNameOf(sheet);
    var sec = add.closest ? add.closest(".sec") : null;
    if (name0 && sec && !sheet.querySelector("#cxTies")) {
      var html = tiesHTML(name0);
      if (html) sec.insertAdjacentHTML("beforebegin", html);
    }
    if (name0 && window.__codexAstral && typeof window.__codexAstral.getCharAbilityColor === "function") {
      sheet.querySelectorAll("[data-rm], [data-xchar]").forEach(function (el) {
        if (el.querySelector(".cx-char-col-dot")) return;
        var charNm = el.getAttribute("data-rm") || el.getAttribute("data-xchar") || "";
        if (!charNm) return;
        var cc = window.__codexAstral.getCharAbilityColor(charNm, name0);
        if (!cc) return;
        var hostChip = el.closest ? el.closest(".chip") || el : el;
        hostChip.style.borderColor = cc.p;
        var dot = document.createElement("span");
        dot.className = "cx-char-col-dot";
        dot.title = "Custom color: " + cc.p;
        dot.style.cssText =
          "display:inline-block;width:8px;height:8px;border-radius:999px;margin-right:4px;flex-shrink:0;border:1px solid rgba(255,255,255,.45);background:linear-gradient(135deg," +
          cc.p +
          "," +
          cc.s +
          ")";
        hostChip.insertBefore(dot, hostChip.firstChild);
      });
    }
    // Remove any legacy push button if present
    var oldPush = sheet.querySelector("#cxAssign");
    if (oldPush) oldPush.remove();
  }
  function interceptStaffClicks(sheet) {
    sheet.addEventListener(
      "click",
      function (ev) {
        var h = host();
        if (!h || !h.staff) return;
        var t = ev.target;
        if (!t || !t.closest) return;
        var name = abilityNameOf(sheet);
        if (!name) return;

        // Instant direct add of a canon holder (no popup, no push step)
        var addCanon = t.closest("[data-add]");
        if (addCanon && sheet.contains(addCanon)) {
          var holder = addCanon.getAttribute("data-add");
          if (holder && typeof h.toggleCharacterAbility === "function") {
            showSyncNote(sheet, "Syncing " + holder + " across every UI…", true);
            h.toggleCharacterAbility(name, holder, true)
              .then(function (res) {
                if (res && res.ok) showSyncNote(sheet, res.message || "Synced live.", true);
                else showSyncNote(sheet, (res && res.message) || "Could not sync.", false);
              })
              .catch(function () {
                showSyncNote(sheet, "Could not sync change.", false);
              });
          }
          return;
        }

        // Instant direct remove of an assigned character chip (no popup, no push step)
        var rmBtn = t.closest("[data-rm]");
        if (rmBtn && sheet.contains(rmBtn)) {
          var rmHolder = rmBtn.getAttribute("data-rm");
          if (rmHolder && typeof h.toggleCharacterAbility === "function") {
            showSyncNote(sheet, "Removing " + rmHolder + " across every UI…", true);
            h.toggleCharacterAbility(name, rmHolder, false)
              .then(function (res) {
                if (res && res.ok) showSyncNote(sheet, res.message || "Removed live.", true);
                else showSyncNote(sheet, (res && res.message) || "Could not remove.", false);
              })
              .catch(function () {
                showSyncNote(sheet, "Could not remove change.", false);
              });
          }
          return;
        }

        // Instant direct fill of all canon holders (no push step)
        var bCanon = t.closest("#bCanon");
        if (bCanon && sheet.contains(bCanon) && typeof h.syncCanonHolders === "function") {
          var names = [];
          sheet.querySelectorAll("[data-add]").forEach(function (el) {
            var n = el.getAttribute("data-add");
            if (n && names.indexOf(n) < 0) names.push(n);
          });
          if (names.length) {
            showSyncNote(sheet, "Syncing canon holders across every UI…", true);
            h.syncCanonHolders(name, names)
              .then(function (res) {
                if (res && res.ok) showSyncNote(sheet, res.message || "Synced live.", true);
                else showSyncNote(sheet, (res && res.message) || "Could not sync.", false);
              })
              .catch(function () {
                showSyncNote(sheet, "Could not sync canon holders.", false);
              });
          }
          return;
        }

        // "+ Assign characters" opens the shared picker (optional series/season/rank) whose save writes live directly
        var bAdd = t.closest("#bAdd");
        if (bAdd && sheet.contains(bAdd) && typeof h.assignAbility === "function") {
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
          "Every staff edit syncs straight to all 5 UIs immediately — no push button needed.";
      var bold = mCanon.querySelector("b");
      if (bold) bold.textContent = "Fill canon holders (live sync)";
    }
    var mClear = modal.querySelector("#mClear");
    if (mClear && !mClear.getAttribute("data-cx-bound")) {
      mClear.setAttribute("data-cx-bound", "1");
      var cb = mClear.querySelector("b");
      var ci = mClear.querySelector("i");
      if (cb) cb.textContent = "Clear device-local draft";
      if (ci)
        ci.textContent =
          "Clears local browser cache only — does not delete shared archive assignments.";
    }
    var mExp = modal.querySelector("#mExp");
    if (mExp && !mExp.getAttribute("data-cx-bound")) {
      mExp.setAttribute("data-cx-bound", "1");
      var eb = mExp.querySelector("b");
      var ei = mExp.querySelector("i");
      if (eb) eb.textContent = "Export or import device-local backup";
      if (ei)
        ei.textContent = "Backup or restore local browser cache only (not the shared archive).";
    }
  }
  function interceptMenuClicks(modal, sheet) {
    modal.addEventListener(
      "click",
      function (ev) {
        var h = host();
        if (!h || !h.staff) return;
        var t = ev.target;
        if (!t || !t.closest) return;
        var mCanon = t.closest("#mCanon");
        if (!mCanon || !modal.contains(mCanon)) return;
        var currentName = sheet ? abilityNameOf(sheet) : "";
        ev.preventDefault();
        ev.stopPropagation();
        modal.hidden = true;
        if (currentName && typeof h.syncCanonHolders === "function") {
          var names = [];
          sheet.querySelectorAll("[data-add]").forEach(function (el) {
            var n = el.getAttribute("data-add");
            if (n && names.indexOf(n) < 0) names.push(n);
          });
          if (names.length) {
            void h.syncCanonHolders(currentName, names);
          }
        } else if (typeof window.__cdxConfirm === "function") {
          window.__cdxConfirm({
            verb: "OK",
            noun: "live sync",
            body: "Every staff change on any ability, skill, or role now saves directly and updates all 5 UIs immediately.",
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
