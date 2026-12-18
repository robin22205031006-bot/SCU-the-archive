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
  function decorate(sheet) {
    var add = sheet.querySelector("#bAdd");
    if (!add || sheet.querySelector("#cxAssign")) return;
    var title0 = sheet.querySelector(".sh-top h3");
    var name0 = title0 ? String(title0.textContent || "").trim() : "";
    var sec = add.closest ? add.closest(".sec") : null;
    if (name0 && sec && !sheet.querySelector("#cxTies")) {
      var html = tiesHTML(name0);
      if (html) sec.insertAdjacentHTML("beforebegin", html);
    }
    var h = host();
    if (!h || !h.staff || typeof h.assignAbility !== "function") return;
    var title = sheet.querySelector(".sh-top h3");
    var name = title ? String(title.textContent || "").trim() : "";
    if (!name) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn ghost";
    b.id = "cxAssign";
    b.textContent = "Assign in archive";
    b.title = "Series, season and rank for every style";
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
  function boot() {
    var sheet = document.getElementById("sheet");
    if (!sheet || !window.MutationObserver) return;
    decorate(sheet);
    new MutationObserver(function () {
      decorate(sheet);
    }).observe(sheet, { childList: true });
  }
  try {
    boot();
  } catch (e) {}
})();
