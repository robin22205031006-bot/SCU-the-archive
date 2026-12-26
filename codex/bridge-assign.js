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
  var COLOR_PRESETS = [
    { id: "solar-gold", label: "Solar Gold", primary: "#f5c55c", secondary: "#ffe9a8" },
    { id: "blood-crimson", label: "Blood / Crimson", primary: "#ff1e42", secondary: "#ff6b6b" },
    { id: "red-lightning", label: "Red Lightning", primary: "#ff2a2a", secondary: "#ffffff" },
    { id: "aqua-blue", label: "Aqua / Blue", primary: "#00d4ff", secondary: "#0066ff" },
    { id: "aerokinesis-green", label: "Aero Green", primary: "#00ff88", secondary: "#a8ffcf" },
    { id: "aether-purple", label: "Aether Purple", primary: "#a855f7", secondary: "#f0abfc" },
    { id: "draconic-flame", label: "Blue Flame", primary: "#38bdf8", secondary: "#1d4ed8" },
    { id: "void-shadow", label: "Void / Shadow", primary: "#7c3aed", secondary: "#a78bfa" },
  ];
  function normColKey(s) {
    return String(s || "")
      .replace(/\*$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  function getCharColor(charNm, abNm) {
    try {
      if (window.__codexAstral && typeof window.__codexAstral.getCharAbilityColor === "function") {
        return window.__codexAstral.getCharAbilityColor(charNm, abNm);
      }
    } catch (e) {}
    return null;
  }
  function applyLocalColor(charNm, abNm, colorObj) {
    var ck = normColKey(charNm);
    var ak = normColKey(abNm);
    if (!ck || !ak) return;
    var map = {};
    try {
      var raw = localStorage.getItem("scu-char-ability-colors");
      if (raw) map = JSON.parse(raw) || {};
    } catch (e) {}
    if (!map || typeof map !== "object") map = {};
    if (colorObj && /^#[0-9a-fA-F]{6}$/.test(colorObj.primary)) {
      if (!map[ck] || typeof map[ck] !== "object") map[ck] = {};
      map[ck][ak] = {
        primary: colorObj.primary.toLowerCase(),
        secondary:
          colorObj.secondary && /^#[0-9a-fA-F]{6}$/.test(colorObj.secondary)
            ? colorObj.secondary.toLowerCase()
            : colorObj.primary.toLowerCase(),
        preset: colorObj.preset || "custom",
      };
    } else if (map[ck]) {
      delete map[ck][ak];
      if (!Object.keys(map[ck]).length) delete map[ck];
    }
    try {
      localStorage.setItem("scu-char-ability-colors", JSON.stringify(map));
    } catch (e) {}
    try {
      if (!window.__codexFeed) window.__codexFeed = {};
      window.__codexFeed.charAbilityColors = map;
    } catch (e) {}
    try {
      if (typeof window.__codexClearEmblemCache === "function") window.__codexClearEmblemCache();
    } catch (e) {}
    try {
      if (window.__codexSigil && typeof window.__codexSigil.refresh === "function") {
        window.__codexSigil.refresh();
      }
    } catch (e) {}
    try {
      if (typeof window.__codexCardsUpdate === "function") window.__codexCardsUpdate();
    } catch (e) {}
    try {
      if (window.__codexApi && typeof window.__codexApi.render === "function") {
        window.__codexApi.render();
      }
    } catch (e) {}
  }
  function closeColorPopover(sheet) {
    if (!sheet) return;
    var old = sheet.querySelector("#cxCharColPop");
    if (old) old.remove();
  }
  function openColorPopover(sheet, charNm, abNm, anchorEl) {
    var h = host();
    if (!h || !h.admin) return;
    var prev = sheet.querySelector("#cxCharColPop");
    if (prev && prev.getAttribute("data-char") === charNm && prev.getAttribute("data-ab") === abNm) {
      prev.remove();
      return;
    }
    closeColorPopover(sheet);
    var cur = getCharColor(charNm, abNm);
    var pVal = (cur && cur.p) || "#00ff88";
    var sVal = (cur && cur.s) || pVal;
    var presetId = (cur && cur.preset) || "custom";

    var pop = document.createElement("div");
    pop.id = "cxCharColPop";
    pop.className = "cx-char-col-pop";
    pop.setAttribute("data-char", charNm);
    pop.setAttribute("data-ab", abNm);
    pop.innerHTML =
      '<div class="cx-ccp-head">' +
      '<span><b>' +
      esc(charNm) +
      "</b> · " +
      esc(abNm) +
      "</span>" +
      '<button type="button" class="cx-ccp-close" aria-label="Close color picker">×</button>' +
      "</div>" +
      '<div class="cx-ccp-presets">' +
      COLOR_PRESETS.map(function (pr) {
        return (
          '<button type="button" class="cx-ccp-sw' +
          (presetId === pr.id ? " on" : "") +
          '" data-p="' +
          pr.primary +
          '" data-s="' +
          pr.secondary +
          '" data-id="' +
          pr.id +
          '" title="' +
          esc(pr.label) +
          '" style="background:linear-gradient(135deg,' +
          pr.primary +
          "," +
          pr.secondary +
          ')"></button>'
        );
      }).join("") +
      "</div>" +
      '<div class="cx-ccp-inputs">' +
      '<label><span>Primary</span><input type="color" class="cx-ccp-p" value="' +
      esc(pVal) +
      '" /><code class="cx-ccp-ph">' +
      esc(pVal) +
      "</code></label>" +
      '<label><span>Secondary</span><input type="color" class="cx-ccp-s" value="' +
      esc(sVal) +
      '" /><code class="cx-ccp-sh">' +
      esc(sVal) +
      "</code></label>" +
      "</div>" +
      '<div class="cx-ccp-actions">' +
      '<button type="button" class="cx-ccp-apply">Apply</button>' +
      '<button type="button" class="cx-ccp-reset"' +
      (cur ? "" : " disabled") +
      ">Reset</button>" +
      "</div>";

    var secEl = anchorEl && anchorEl.closest ? anchorEl.closest(".sec") : null;
    if (secEl) secEl.appendChild(pop);
    else sheet.appendChild(pop);

    var pIn = pop.querySelector(".cx-ccp-p");
    var sIn = pop.querySelector(".cx-ccp-s");
    var pHex = pop.querySelector(".cx-ccp-ph");
    var sHex = pop.querySelector(".cx-ccp-sh");

    pIn.addEventListener("input", function () {
      presetId = "custom";
      pHex.textContent = pIn.value;
      pop.querySelectorAll(".cx-ccp-sw.on").forEach(function (x) {
        x.classList.remove("on");
      });
    });
    sIn.addEventListener("input", function () {
      presetId = "custom";
      sHex.textContent = sIn.value;
      pop.querySelectorAll(".cx-ccp-sw.on").forEach(function (x) {
        x.classList.remove("on");
      });
    });
    pop.querySelector(".cx-ccp-close").addEventListener("click", function (ev) {
      ev.stopPropagation();
      pop.remove();
    });
    pop.querySelectorAll(".cx-ccp-sw").forEach(function (sw) {
      sw.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var pr = sw.getAttribute("data-p");
        var sc = sw.getAttribute("data-s");
        presetId = sw.getAttribute("data-id") || "custom";
        pIn.value = pr;
        sIn.value = sc;
        pHex.textContent = pr;
        sHex.textContent = sc;
        pop.querySelectorAll(".cx-ccp-sw.on").forEach(function (x) {
          x.classList.remove("on");
        });
        sw.classList.add("on");
      });
    });
    pop.querySelector(".cx-ccp-apply").addEventListener("click", function (ev) {
      ev.stopPropagation();
      var nextColor = {
        primary: pIn.value.toLowerCase(),
        secondary: sIn.value.toLowerCase(),
        preset: presetId,
      };
      applyLocalColor(charNm, abNm, nextColor);
      refreshChipDots(sheet, abNm);
      pop.querySelector(".cx-ccp-reset").disabled = false;
      showSyncNote(sheet, "Saving color for " + charNm + "'s " + abNm + "…", true);
      if (typeof h.saveCharAbilityColor === "function") {
        h.saveCharAbilityColor(charNm, abNm, nextColor)
          .then(function (res) {
            if (res && res.ok) showSyncNote(sheet, res.message || "Color saved live.", true);
            else showSyncNote(sheet, (res && res.message) || "Saved locally only.", false);
          })
          .catch(function () {
            showSyncNote(sheet, "Could not save color to archive.", false);
          });
      }
      pop.remove();
    });
    pop.querySelector(".cx-ccp-reset").addEventListener("click", function (ev) {
      ev.stopPropagation();
      applyLocalColor(charNm, abNm, null);
      refreshChipDots(sheet, abNm);
      showSyncNote(sheet, "Resetting color for " + charNm + "'s " + abNm + "…", true);
      if (typeof h.saveCharAbilityColor === "function") {
        h.saveCharAbilityColor(charNm, abNm, null)
          .then(function (res) {
            if (res && res.ok) showSyncNote(sheet, res.message || "Reset to default.", true);
            else showSyncNote(sheet, (res && res.message) || "Could not reset color.", false);
          })
          .catch(function () {
            showSyncNote(sheet, "Could not reset color.", false);
          });
      }
      pop.remove();
    });
  }
  function refreshChipDots(sheet, name0) {
    if (!sheet || !name0) return;
    sheet.querySelectorAll("[data-rm], [data-xchar]").forEach(function (el) {
      var charNm = el.getAttribute("data-rm") || el.getAttribute("data-xchar") || "";
      if (!charNm) return;
      var hostChip = el.closest ? el.closest(".chip") || el : el;
      var cc = getCharColor(charNm, name0);
      var oldDot = hostChip.querySelector(".cx-char-col-dot");
      if (cc) {
        hostChip.style.borderColor = cc.p;
        if (oldDot) {
          oldDot.title = "Custom color: " + cc.p;
          oldDot.style.background = "linear-gradient(135deg," + cc.p + "," + cc.s + ")";
        } else {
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
        }
      } else {
        hostChip.style.borderColor = "";
        if (oldDot) oldDot.remove();
      }
      var btn = hostChip.querySelector(".cx-char-col-btn");
      if (btn) {
        btn.style.background = cc
          ? "linear-gradient(135deg," + cc.p + "," + cc.s + ")"
          : "";
        btn.classList.toggle("has-col", !!cc);
      }
    });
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
    var h = host();
    var isAdmin = !!(h && h.admin);
    if (name0) {
      refreshChipDots(sheet, name0);
      if (isAdmin) {
        sheet.querySelectorAll("[data-rm], [data-xchar]").forEach(function (el) {
          var charNm = el.getAttribute("data-rm") || el.getAttribute("data-xchar") || "";
          if (!charNm) return;
          var hostChip = el.closest ? el.closest(".chip") || el : el;
          if (hostChip.querySelector(".cx-char-col-btn")) return;
          var cc = getCharColor(charNm, name0);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cx-char-col-btn" + (cc ? " has-col" : "");
          btn.setAttribute("data-cx-col-char", charNm);
          btn.setAttribute("aria-label", "Set color for " + charNm + "'s " + name0);
          btn.title = "Set custom emblem color for " + charNm;
          if (cc) {
            btn.style.background = "linear-gradient(135deg," + cc.p + "," + cc.s + ")";
          }
          btn.innerHTML =
            '<svg viewBox="0 0 16 16" width="10" height="10" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.4"/><circle cx="6.2" cy="6.4" r="1" fill="currentColor"/><circle cx="9.8" cy="6.4" r="1" fill="currentColor"/><circle cx="6.4" cy="9.7" r="1" fill="currentColor"/></svg>';
          hostChip.appendChild(btn);
        });
      }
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
        var t = ev.target;
        if (!t || !t.closest) return;
        var name = abilityNameOf(sheet);

        // Admin inline per-character ability color picker (never removes or navigates chip)
        var colBtn = t.closest(".cx-char-col-btn");
        if (colBtn && sheet.contains(colBtn)) {
          ev.preventDefault();
          ev.stopPropagation();
          if (h && h.admin && name) {
            var colChar = colBtn.getAttribute("data-cx-col-char") || "";
            if (colChar) openColorPopover(sheet, colChar, name, colBtn);
          }
          return;
        }
        if (t.closest(".cx-char-col-pop")) {
          ev.stopPropagation();
          return;
        }

        if (!h || !h.staff) return;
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
