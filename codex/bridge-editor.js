/* SCU Codex: full character folio editor (staff & admin only).
 * Brings 100% of character editing from Classic/Minimal/Nexus/Manga directly into
 * the Codex's own illuminated UI, backed by the checked archive host bridge
 * (window.__SCU_CODEX_HOST__). Never uses window.alert/confirm/open and never
 * touches data-sty. Strictly hidden when host.staff is false (including reader view). */
(function () {
  "use strict";

  var $id = function (id) {
    return document.getElementById(id);
  };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var safeMediaUrl = function (u) {
    var s = String(u == null ? "" : u).trim();
    if (!s) return "";
    if (/^data:image\/(png|jpe?g|webp|gif);/i.test(s)) return s;
    if (/^\//.test(s) && !/^\/\//.test(s)) return s;
    try {
      var parsed = new URL(s);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
    } catch (_e) {
      return "";
    }
  };
  var host = function () {
    return (
      (window.parent && window.parent !== window && window.parent.__SCU_CODEX_HOST__) ||
      window.__SCU_CODEX_HOST__ ||
      null
    );
  };
  var isStaff = function () {
    var h = host();
    return !!(h && h.staff && h.getCharacterRecord);
  };
  var isAdmin = function () {
    var h = host();
    return !!(h && h.admin);
  };
  var feed = function () {
    return window.__codexFeed || null;
  };
  var nz = function (s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  };

  var TABS = [
    { id: "identity", n: "I", label: "Identity" },
    { id: "look", n: "II", label: "Appearance" },
    { id: "stats", n: "III", label: "Stats" },
    { id: "dossier", n: "IV", label: "Dossier" },
    { id: "powers", n: "V", label: "Powers" },
    { id: "bonds", n: "VI", label: "Bonds" },
  ];

  var activeOv = null;
  var state = null;

  function resizeImageFile(file, max) {
    max = max || 640;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("Could not read file."));
      };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () {
          reject(new Error("Could not decode image."));
        };
        img.onload = function () {
          var scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
          var c = document.createElement("canvas");
          c.width = Math.max(1, Math.round((img.width || 1) * scale));
          c.height = Math.max(1, Math.round((img.height || 1) * scale));
          var ctx = c.getContext("2d");
          if (!ctx) return reject(new Error("Canvas unavailable."));
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  function readAudioFile(file) {
    return new Promise(function (resolve, reject) {
      if (file.size > 4 * 1024 * 1024) {
        return reject(new Error("Choose an audio file under 4 MB or paste a URL."));
      }
      var r = new FileReader();
      r.onerror = function () {
        reject(new Error("Could not read audio file."));
      };
      r.onload = function () {
        resolve(String(r.result || ""));
      };
      r.readAsDataURL(file);
    });
  }

  function setStatus(msg, kind) {
    if (!activeOv) return;
    var el = activeOv.querySelector("[data-cxed-status]");
    if (!el) return;
    el.textContent = msg || "";
    el.className = "cxed-status" + (kind === "ok" ? " ok" : kind === "err" ? " err" : "");
  }

  function closeEditor() {
    if (!activeOv) return;
    var ov = activeOv;
    activeOv = null;
    var changed = !!(state && state.dirtyAny);
    var lastName = state ? state.currentName || state.codexName : "";
    state = null;
    ov.classList.remove("on");
    window.setTimeout(function () {
      if (ov.parentNode) ov.parentNode.removeChild(ov);
    }, 180);
    if (changed) {
      var h = host();
      if (h && h.reload) {
        // Defer slightly so the host cache finishes invalidating cleanly.
        window.setTimeout(function () {
          try {
            h.reload();
          } catch (e) {}
        }, 120);
      } else if (typeof renderChar === "function" && lastName) {
        try {
          renderChar(lastName);
        } catch (e) {}
      }
    }
  }

  function cat() {
    var h = host();
    return (
      (h && h.editorCatalog) || {
        tiers: ["Mythic", "Guardian", "Legendary", "Rare", "Exceptional", "Standard"],
        animationStyles: [{ value: "", label: "None" }],
        cardThemes: [],
        statuses: ["Alive", "Dead", "Presumed Dead", "Missing", "Unknown", "Sealed"],
        relationOptions: [],
        dossierRoles: [
          "Main Lead",
          "Main Antagonist",
          "Support",
          "Anti-Hero",
          "Anti-Villain",
          "Cameo",
        ],
        dossierStatuses: ["Alive", "Dead", "Missing", "Presumed Dead", "Sealed"],
        dossierGenders: ["Male", "Female"],
        combatStats: [
          { key: "power", label: "Power" },
          { key: "agility", label: "Agility" },
          { key: "tactical_iq", label: "Tactical IQ" },
          { key: "clan_mastery", label: "Clan Mastery" },
          { key: "weapon_proficiency", label: "Weapon Proficiency" },
        ],
        nexusStats: [
          { key: "power", label: "Power" },
          { key: "agility", label: "Agility" },
          { key: "tactical_iq", label: "Tactical IQ" },
          { key: "clan_mastery", label: "Clan Mastery" },
          { key: "weapon_proficiency", label: "Weapon Proficiency" },
          { key: "wisdom", label: "Wisdom" },
          { key: "vitality", label: "Vitality" },
        ],
        ranks: [
          { rank: 1, roman: "I", title: "Awakened" },
          { rank: 2, roman: "II", title: "Practiced" },
          { rank: 3, roman: "III", title: "Adept" },
          { rank: 4, roman: "IV", title: "Master" },
          { rank: 5, roman: "V", title: "Apex" },
        ],
        lockableFields: [],
      }
    );
  }

  function customStatsToText(obj) {
    return Object.keys(obj || {})
      .map(function (k) {
        return k + ": " + obj[k];
      })
      .join("\n");
  }

  function parseCustomStats(text) {
    var out = {};
    String(text || "")
      .split("\n")
      .forEach(function (line) {
        var idx = line.indexOf(":");
        if (idx <= 0) return;
        var k = line.slice(0, idx).trim();
        var v = line.slice(idx + 1).trim();
        if (k && v) out[k] = v;
      });
    return out;
  }

  function seasonOptions() {
    var out = [{ key: "all", label: "All seasons (overview)" }];
    ((state.rec && state.rec.series) || []).forEach(function (sr) {
      var count = Math.max(sr.season_count || 1, (sr.season_names || []).length || 1);
      for (var i = 1; i <= count; i++) {
        var sn = (sr.season_names && sr.season_names[i - 1]) || "Season " + i;
        out.push({
          key: sr.id + ":" + i,
          seriesId: sr.id,
          season: i,
          label: sr.title + " · " + sn,
        });
      }
    });
    // Include any orphan dossier keys already stored on this card.
    Object.keys((state.rec && state.rec.dossier) || {}).forEach(function (k) {
      if (k === "all") return;
      if (
        !out.some(function (o) {
          return o.key === k;
        })
      ) {
        out.push({ key: k, label: "Saved · " + k });
      }
    });
    return out;
  }

  function abilityCatalogNames() {
    var seen = {};
    var out = [];
    var add = function (name) {
      var t = String(name || "").trim();
      var k = nz(t);
      if (!t || !k || seen[k]) return;
      seen[k] = 1;
      out.push(t);
    };
    ((feed() && feed().abilities) || []).forEach(function (a) {
      add(a.name);
    });
    ((state.rec && state.rec.entity && state.rec.entity.abilities) || []).forEach(add);
    out.sort(function (a, b) {
      return a.localeCompare(b);
    });
    return out;
  }

  function renderIdentity() {
    var c = cat();
    var e = state.form;
    var adm = isAdmin();
    return (
      '<div class="cxed-sec">' +
      '<div class="cxed-sec-hd"><h4>Core identity</h4>' +
      (typeof window.__codexApi === "object" && window.__codexApi && window.__codexApi.editChar
        ? '<button type="button" class="cxed-btn ghost sm" data-cxed-status-ev>Death / Return events</button>'
        : "") +
      "</div>" +
      '<div class="cxed-grid2">' +
      '<label class="cxed-fld"><span>Story name</span><input class="cxed-inp" data-cxed-f="name" value="' +
      esc(e.name) +
      '"></label>' +
      '<label class="cxed-fld"><span>Real name</span><input class="cxed-inp" data-cxed-f="real_name" value="' +
      esc(e.real_name) +
      '"></label>' +
      '<label class="cxed-fld"><span>Title / Known as / Codename</span><input class="cxed-inp" data-cxed-f="alias" value="' +
      esc(e.alias) +
      '"></label>' +
      '<label class="cxed-fld"><span>Bloodline</span><input class="cxed-inp" data-cxed-f="bloodline" value="' +
      esc(e.bloodline) +
      '"></label>' +
      '<label class="cxed-fld"><span>Faction / Role</span><input class="cxed-inp" data-cxed-f="role" value="' +
      esc(e.role) +
      '"></label>' +
      '<label class="cxed-fld"><span>Narrative role / Sector</span><input class="cxed-inp" data-cxed-f="category" value="' +
      esc(e.category) +
      '"></label>' +
      "</div>" +
      '<div class="cxed-fld"><span class="cxed-lbl">Status</span><div class="cxed-chips">' +
      c.statuses
        .map(function (st) {
          var on = nz(e.status) === nz(st);
          return (
            '<button type="button" class="cxed-chip' +
            (on ? " on" : "") +
            '" data-cxed-setstatus="' +
            esc(st) +
            '">' +
            esc(st) +
            "</button>"
          );
        })
        .join("") +
      '</div><input class="cxed-inp" data-cxed-f="status" placeholder="Or type a custom status" value="' +
      esc(e.status) +
      '"></div>' +
      (adm
        ? '<label class="cxed-fld"><span>Character tier (Admin)</span><select class="cxed-sel" data-cxed-f="character_tier"><option value="">— None —</option>' +
          c.tiers
            .map(function (t) {
              return (
                '<option value="' +
                esc(t) +
                '"' +
                (e.character_tier === t ? " selected" : "") +
                ">" +
                esc(t) +
                "</option>"
              );
            })
            .join("") +
          "</select></label>"
        : "") +
      '<label class="cxed-fld"><span>Who they are / Bio</span><textarea class="cxed-ta" rows="5" data-cxed-f="description">' +
      esc(e.description) +
      "</textarea></label>" +
      '<div class="cxed-row"><button type="button" class="cxed-btn" data-cxed-save="identity">Save identity</button></div>' +
      "</div>"
    );
  }

  function renderLook() {
    var c = cat();
    var e = state.form;
    var adm = isAdmin();
    return (
      '<div class="cxed-sec">' +
      '<div class="cxed-sec-hd"><h4>Portrait</h4>' +
      (adm
        ? '<button type="button" class="cxed-btn ghost sm" data-cxed-cardlook>Codex card look</button>'
        : "") +
      "</div>" +
      '<div class="cxed-pt-wrap">' +
      (safeMediaUrl(e.image_url)
        ? '<img class="cxed-pt-prev" alt="" src="' + esc(safeMediaUrl(e.image_url)) + '">'
        : '<div class="cxed-pt-prev">No portrait</div>') +
      '<div class="cxed-fld" style="flex:1 1 220px">' +
      "<span>Upload or paste image URL</span>" +
      '<input class="cxed-inp" data-cxed-f="image_url" placeholder="https://… or upload below" value="' +
      esc(e.image_url && e.image_url.indexOf("data:") === 0 ? "" : e.image_url) +
      '">' +
      '<div class="cxed-row">' +
      '<label class="cxed-file">Upload image<input type="file" accept="image/*" data-cxed-file="portrait"></label>' +
      (e.image_url
        ? '<button type="button" class="cxed-btn ghost sm" data-cxed-clear="image_url">Clear</button>'
        : "") +
      "</div></div></div>" +
      '<p class="cxed-note">Uploaded portraits are resized to a lightweight JPEG data URL inside the archive, matching every other UI.</p>' +
      "</div>" +
      '<div class="cxed-sec">' +
      "<h4>Sketches &amp; gallery</h4>" +
      (state.sketches.length
        ? '<div class="cxed-sketches">' +
          state.sketches
            .map(function (u, i) {
              return (
                '<div class="cxed-sketch"><img alt="" src="' +
                esc(safeMediaUrl(u)) +
                '"><button type="button" data-cxed-rmsketch="' +
                i +
                '" aria-label="Remove sketch">&times;</button></div>'
              );
            })
            .join("") +
          "</div>"
        : '<p class="cxed-note">No sketches added yet.</p>') +
      '<div class="cxed-row">' +
      '<input class="cxed-inp" style="flex:1 1 200px" data-cxed-tmp="sketchUrl" placeholder="Paste sketch image URL">' +
      '<button type="button" class="cxed-btn ghost sm" data-cxed-addsketch>Add URL</button>' +
      '<label class="cxed-file">Upload sketch<input type="file" accept="image/*" data-cxed-file="sketch"></label>' +
      "</div></div>" +
      '<div class="cxed-sec">' +
      "<h4>3D avatars (.glb / .gltf)</h4>" +
      (state.avatars3d.length
        ? '<div class="cxed-list">' +
          state.avatars3d
            .map(function (a, i) {
              var primary = i === 0 || (e.model_3d_url && e.model_3d_url === a.url);
              return (
                '<div class="cxed-item"><div class="cxed-item-main"><b>' +
                esc(a.label || "Avatar " + (i + 1)) +
                "</b><small>" +
                esc(a.url.slice(0, 72)) +
                (a.url.length > 72 ? "…" : "") +
                "</small></div>" +
                '<div class="cxed-row">' +
                (primary
                  ? '<span class="cxed-badge">Primary</span>'
                  : '<button type="button" class="cxed-btn ghost sm" data-cxed-pri3d="' +
                    i +
                    '">Set primary</button>') +
                '<button type="button" class="cxed-btn danger sm" data-cxed-rm3d="' +
                i +
                '">Remove</button></div></div>'
              );
            })
            .join("") +
          "</div>"
        : '<p class="cxed-note">No 3D avatars attached.</p>') +
      '<div class="cxed-grid2">' +
      '<input class="cxed-inp" data-cxed-tmp="avLabel" placeholder="Label (e.g. Base Form)">' +
      '<input class="cxed-inp" data-cxed-tmp="avUrl" placeholder="https://…/model.glb">' +
      "</div>" +
      '<div class="cxed-row">' +
      '<button type="button" class="cxed-btn ghost sm" data-cxed-add3d>Add 3D URL</button>' +
      '<label class="cxed-file">Upload .glb / .gltf<input type="file" accept=".glb,.gltf" data-cxed-file="model3d"></label>' +
      "</div></div>" +
      (adm
        ? '<div class="cxed-sec">' +
          "<h4>Colors, card theme &amp; theme song (Admin)</h4>" +
          '<div class="cxed-grid2">' +
          '<div class="cxed-fld"><span class="cxed-lbl">Theme color</span><div class="cxed-color-row">' +
          '<input type="color" data-cxed-color="theme_color" value="' +
          esc(e.theme_color || "#d8b56c") +
          '">' +
          '<input class="cxed-inp" data-cxed-f="theme_color" placeholder="#d8b56c" value="' +
          esc(e.theme_color) +
          '"></div></div>' +
          '<div class="cxed-fld"><span class="cxed-lbl">Accent glow</span><div class="cxed-color-row">' +
          '<input type="color" data-cxed-color="accent_glow" value="' +
          esc(e.accent_glow || "#7fa8dc") +
          '">' +
          '<input class="cxed-inp" data-cxed-f="accent_glow" placeholder="#7fa8dc" value="' +
          esc(e.accent_glow) +
          '"></div></div>' +
          '<label class="cxed-fld"><span>Card animation style</span><select class="cxed-sel" data-cxed-f="animation_style">' +
          c.animationStyles
            .map(function (s) {
              return (
                '<option value="' +
                esc(s.value) +
                '"' +
                (e.animation_style === s.value ? " selected" : "") +
                ">" +
                esc(s.label) +
                "</option>"
              );
            })
            .join("") +
          "</select></label>" +
          '<label class="cxed-fld"><span>Card live theme</span><select class="cxed-sel" data-cxed-f="card_theme"><option value="">Auto (from abilities)</option>' +
          c.cardThemes
            .map(function (t) {
              return (
                '<option value="' +
                esc(t.key) +
                '"' +
                (e.card_theme === t.key ? " selected" : "") +
                ">" +
                esc(t.label) +
                "</option>"
              );
            })
            .join("") +
          "</select></label></div>" +
          '<div class="cxed-fld"><span class="cxed-lbl">Theme song URL or audio upload</span>' +
          '<input class="cxed-inp" data-cxed-f="theme_song_url" placeholder="https://…/theme.mp3" value="' +
          esc(e.theme_song_url && e.theme_song_url.indexOf("data:") === 0 ? "" : e.theme_song_url) +
          '">' +
          '<div class="cxed-row">' +
          '<label class="cxed-file">Upload audio<input type="file" accept="audio/*" data-cxed-file="audio"></label>' +
          (e.theme_song_url
            ? '<button type="button" class="cxed-btn ghost sm" data-cxed-clear="theme_song_url">Clear audio</button>'
            : "") +
          "</div></div></div>"
        : "") +
      '<div class="cxed-row"><button type="button" class="cxed-btn" data-cxed-save="look">Save appearance</button></div>'
    );
  }

  function renderStats() {
    var c = cat();
    var adm = isAdmin();
    var locks = state.locks || [];
    return (
      '<div class="cxed-sec">' +
      "<h4>Base combat stats</h4>" +
      '<p class="cxed-note">Used across Classic, Minimal, Manga, Nexus, and Codex when no season profile overrides them.</p>' +
      c.combatStats
        .map(function (s) {
          var v = Number(state.combat[s.key] || 0);
          return (
            '<div class="cxed-slider-row"><label>' +
            esc(s.label) +
            '</label><input type="range" min="0" max="100" value="' +
            v +
            '" data-cxed-combat="' +
            esc(s.key) +
            '"><b>' +
            v +
            "</b></div>"
          );
        })
        .join("") +
      '<label class="cxed-fld"><span>Custom stats (one per line, e.g. Rank: Warden)</span><textarea class="cxed-ta" rows="4" data-cxed-f="customStatsText">' +
      esc(state.customStatsText) +
      "</textarea></label>" +
      '<div class="cxed-row"><button type="button" class="cxed-btn" data-cxed-save="stats">Save stats</button></div>' +
      "</div>" +
      (adm
        ? '<div class="cxed-sec">' +
          "<h4>Protected fields (Admin)</h4>" +
          '<p class="cxed-note">Locked fields are protected from future PDF/lore imports. Tap to toggle any lock.</p>' +
          '<div class="cxed-chips">' +
          c.lockableFields
            .map(function (f) {
              var on = locks.indexOf(f.key) >= 0;
              return (
                '<button type="button" class="cxed-chip sm' +
                (on ? " on" : "") +
                '" data-cxed-lock="' +
                esc(f.key) +
                '">' +
                (on ? "&#x1F512; " : "") +
                esc(f.label) +
                "</button>"
              );
            })
            .join("") +
          "</div>" +
          '<div class="cxed-row"><button type="button" class="cxed-btn ghost sm" data-cxed-save="locks">Save lock list</button></div>' +
          "</div>" +
          (!state.rec.isCanonOnly && state.rec.entity
            ? '<div class="cxed-sec cxed-danger">' +
              "<h4>Danger zone</h4>" +
              '<p class="cxed-note">Deleting removes this archive card across every style. Codex canon entries reappear as read-only canon cards if they are part of the built-in cast.</p>' +
              (state.confirmDelete
                ? '<div class="cxed-confirm"><b>Delete “' +
                  esc(state.form.name || state.codexName) +
                  '” from the archive?</b><div class="cxed-row">' +
                  '<button type="button" class="cxed-btn danger sm" data-cxed-del-yes>Yes, delete card</button>' +
                  '<button type="button" class="cxed-btn ghost sm" data-cxed-del-no>Cancel</button></div></div>'
                : '<div class="cxed-row"><button type="button" class="cxed-btn danger sm" data-cxed-del-ask>Delete character card</button></div>') +
              "</div>"
            : "")
        : "")
    );
  }

  function loadSeasonDraft(key) {
    var d = ((state.rec && state.rec.dossier) || {})[key] || {};
    var st = d.stats || {};
    var statsCopy = {};
    cat().nexusStats.forEach(function (ns) {
      statsCopy[ns.key] = Number(st[ns.key] || 0);
    });
    var abStats = {};
    Object.keys(d.abilityStats || {}).forEach(function (k) {
      abStats[k] = Object.assign({}, d.abilityStats[k]);
    });
    state.seasonKey = key;
    state.seasonDraft = {
      codename: d.codename || "",
      status: d.status || "",
      gender: d.gender || "",
      bloodline: d.bloodline || "",
      impact: d.impact || "",
      philosophy: d.philosophy || "",
      story: key === "all" ? "" : d.story || "",
      roster: d.roster !== false && d.roster !== undefined ? true : d.roster === true,
      hasRoster: typeof d.roster === "boolean",
      roles: Array.isArray(d.roles) ? d.roles.slice() : d.role ? [d.role] : [],
      weaponsText: Array.isArray(d.weapons) ? d.weapons.join(", ") : "",
      orgsText: Array.isArray(d.organizations) ? d.organizations.join(", ") : "",
      abilityKeysText: Array.isArray(d.abilityKeys) ? d.abilityKeys.join(", ") : "",
      stats: statsCopy,
      abilityStats: abStats,
    };
    state.abStatPick = "";
  }

  function renderDossier() {
    var c = cat();
    var opts = seasonOptions();
    var sd = state.seasonDraft;
    var abNames = abilityCatalogNames();
    var abPick = state.abStatPick || "";
    var abVals = abPick ? sd.abilityStats[abPick] || {} : {};
    var storyHints = [
      "Origin:",
      "Personality:",
      "Relationships:",
      "Abilities:",
      "Key events:",
      "Quotes:",
      "Open questions:",
    ];
    return (
      '<div class="cxed-sec">' +
      "<h4>Whole-story narrative dossier</h4>" +
      '<p class="cxed-note">Rendered inside the Chronicle chapter, Nexus story tab, Classic/Minimal, and Manga. Separate sections with a blank line.</p>' +
      '<div class="cxed-chips">' +
      storyHints
        .map(function (h) {
          return (
            '<button type="button" class="cxed-chip sm" data-cxed-ins-story="' +
            esc(h) +
            '">+ ' +
            esc(h) +
            "</button>"
          );
        })
        .join("") +
      "</div>" +
      '<textarea class="cxed-ta story" data-cxed-f="story" placeholder="Summary paragraph…\n\nOrigin: …\n\nRelationships: …">' +
      esc(state.form.story) +
      "</textarea>" +
      '<div class="cxed-row"><button type="button" class="cxed-btn" data-cxed-save="story">Save story dossier</button></div>' +
      "</div>" +
      '<div class="cxed-sec">' +
      '<div class="cxed-sec-hd"><h4>Season dossier (Astrolabe)</h4>' +
      (state.seasonKey !== "all"
        ? '<button type="button" class="cxed-btn danger sm" data-cxed-clear-season>Clear season</button>'
        : "") +
      "</div>" +
      '<label class="cxed-fld"><span>Select season</span><select class="cxed-sel" data-cxed-seasonpick>' +
      opts
        .map(function (o) {
          return (
            '<option value="' +
            esc(o.key) +
            '"' +
            (state.seasonKey === o.key ? " selected" : "") +
            ">" +
            esc(o.label) +
            "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      '<div class="cxed-grid2">' +
      '<label class="cxed-fld"><span>Season codename</span><input class="cxed-inp" data-cxed-sd="codename" value="' +
      esc(sd.codename) +
      '"></label>' +
      '<label class="cxed-fld"><span>Season status</span><select class="cxed-sel" data-cxed-sd="status"><option value="">— Inherit —</option>' +
      c.dossierStatuses
        .map(function (s) {
          return (
            '<option value="' +
            esc(s) +
            '"' +
            (sd.status === s ? " selected" : "") +
            ">" +
            esc(s) +
            "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      '<label class="cxed-fld"><span>Gender</span><select class="cxed-sel" data-cxed-sd="gender"><option value="">— Unset —</option>' +
      c.dossierGenders
        .map(function (g) {
          return (
            '<option value="' +
            esc(g) +
            '"' +
            (sd.gender === g ? " selected" : "") +
            ">" +
            esc(g) +
            "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      '<label class="cxed-fld"><span>Bloodline override</span><input class="cxed-inp" data-cxed-sd="bloodline" value="' +
      esc(sd.bloodline) +
      '"></label>' +
      "</div>" +
      (state.seasonKey !== "all"
        ? '<div class="cxed-chips"><button type="button" class="cxed-chip' +
          (sd.hasRoster && sd.roster ? " on" : "") +
          '" data-cxed-sd-roster="on">On season roster</button>' +
          '<button type="button" class="cxed-chip' +
          (sd.hasRoster && !sd.roster ? " on" : "") +
          '" data-cxed-sd-roster="off">Excluded from season</button></div>'
        : "") +
      '<div class="cxed-fld"><span class="cxed-lbl">Roles</span><div class="cxed-chips">' +
      c.dossierRoles
        .map(function (r) {
          var on = sd.roles.indexOf(r) >= 0;
          return (
            '<button type="button" class="cxed-chip sm' +
            (on ? " on" : "") +
            '" data-cxed-sd-role="' +
            esc(r) +
            '">' +
            esc(r) +
            "</button>"
          );
        })
        .join("") +
      "</div></div>" +
      '<div class="cxed-grid2">' +
      '<label class="cxed-fld"><span>Weapons (comma-separated)</span><input class="cxed-inp" data-cxed-sd="weaponsText" value="' +
      esc(sd.weaponsText) +
      '"></label>' +
      '<label class="cxed-fld"><span>Organizations (comma-separated)</span><input class="cxed-inp" data-cxed-sd="orgsText" value="' +
      esc(sd.orgsText) +
      '"></label>' +
      "</div>" +
      '<label class="cxed-fld"><span>Abilities listed in this season (comma-separated)</span><input class="cxed-inp" data-cxed-sd="abilityKeysText" value="' +
      esc(sd.abilityKeysText) +
      '"></label>' +
      '<div class="cxed-grid2">' +
      '<label class="cxed-fld"><span>Impact quote</span><input class="cxed-inp" data-cxed-sd="impact" value="' +
      esc(sd.impact) +
      '"></label>' +
      '<label class="cxed-fld"><span>Philosophy</span><input class="cxed-inp" data-cxed-sd="philosophy" value="' +
      esc(sd.philosophy) +
      '"></label>' +
      "</div>" +
      (state.seasonKey !== "all"
        ? '<label class="cxed-fld"><span>Season story / summary</span><textarea class="cxed-ta" rows="4" data-cxed-sd="story">' +
          esc(sd.story) +
          "</textarea></label>"
        : "") +
      '<span class="cxed-lbl">Rune gauges (character stats for this season)</span>' +
      c.nexusStats
        .map(function (ns) {
          var v = Number(sd.stats[ns.key] || 0);
          return (
            '<div class="cxed-slider-row"><label>' +
            esc(ns.label) +
            '</label><input type="range" min="0" max="100" value="' +
            v +
            '" data-cxed-sstat="' +
            esc(ns.key) +
            '"><b>' +
            v +
            "</b></div>"
          );
        })
        .join("") +
      '<span class="cxed-lbl" style="margin-top:6px">Per-ability rune gauges (optional)</span>' +
      '<select class="cxed-sel" data-cxed-abstatpick><option value="">— Select an ability to edit its stats —</option>' +
      abNames
        .map(function (nm) {
          return (
            '<option value="' +
            esc(nm) +
            '"' +
            (abPick === nm ? " selected" : "") +
            ">" +
            esc(nm) +
            (sd.abilityStats[nm] ? " ●" : "") +
            "</option>"
          );
        })
        .join("") +
      "</select>" +
      (abPick
        ? c.nexusStats
            .map(function (ns) {
              var v = Number(abVals[ns.key] || 0);
              return (
                '<div class="cxed-slider-row"><label>' +
                esc(ns.label) +
                '</label><input type="range" min="0" max="100" value="' +
                v +
                '" data-cxed-abstat="' +
                esc(ns.key) +
                '"><b>' +
                v +
                "</b></div>"
              );
            })
            .join("")
        : "") +
      '<div class="cxed-row"><button type="button" class="cxed-btn" data-cxed-save="season">Save season dossier</button></div>' +
      "</div>"
    );
  }

  function rankForAbility(abName, seriesId, seasonNumber) {
    var want = nz(abName);
    var rows = (state.rec && state.rec.abilityRows) || [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if ((r.series_id || null) !== (seriesId || null)) continue;
      if ((r.season_number || null) !== (seasonNumber || null)) continue;
      if (nz(r.ability_key) === want || nz(r.label) === want) return r.level || 1;
    }
    return 0;
  }

  function renderPowers() {
    var c = cat();
    var abs = (state.rec && state.rec.entity && state.rec.entity.abilities) || [];
    var allNames = abilityCatalogNames();
    var q = nz(state.abSearch || "");
    var suggestions = q
      ? allNames
          .filter(function (nm) {
            return nz(nm).indexOf(q) >= 0;
          })
          .slice(0, 14)
      : allNames.slice(0, 14);
    var rankScope = state.abRankScope || "base";
    var scopeOpts = [{ value: "base", label: "Base rank (all seasons)" }];
    ((state.rec && state.rec.series) || []).forEach(function (sr) {
      var count = Math.max(sr.season_count || 1, (sr.season_names || []).length || 1);
      for (var i = 1; i <= count; i++) {
        var sn = (sr.season_names && sr.season_names[i - 1]) || "Season " + i;
        scopeOpts.push({ value: sr.id + ":" + i, label: sr.title + " · " + sn });
      }
    });
    var sid = null;
    var snNum = null;
    if (rankScope !== "base") {
      var parts = rankScope.split(":");
      sid = parts[0];
      snNum = parseInt(parts[1], 10) || null;
    }
    return (
      '<div class="cxed-sec">' +
      '<div class="cxed-sec-hd"><h4>Assigned abilities, skills &amp; roles</h4>' +
      '<button type="button" class="cxed-btn ghost sm" data-cxed-open-assign>Open bulk assign</button></div>' +
      '<label class="cxed-fld"><span>Rank scope</span><select class="cxed-sel" data-cxed-rankscope>' +
      scopeOpts
        .map(function (o) {
          return (
            '<option value="' +
            esc(o.value) +
            '"' +
            (rankScope === o.value ? " selected" : "") +
            ">" +
            esc(o.label) +
            "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      (abs.length
        ? '<div class="cxed-list">' +
          abs
            .map(function (ab, i) {
              var curRank = rankForAbility(ab, sid, snNum);
              return (
                '<div class="cxed-item"><div class="cxed-item-main"><b>' +
                esc(ab) +
                (i === 0 ? ' <span class="cxed-badge">Primary</span>' : "") +
                "</b><small>" +
                (curRank ? "Rank " + c.ranks[curRank - 1].roman : "Unranked in this scope") +
                "</small></div>" +
                '<div class="cxed-row">' +
                '<div class="cxed-pips">' +
                c.ranks
                  .map(function (rk) {
                    return (
                      '<button type="button" class="cxed-pip' +
                      (curRank === rk.rank ? " on" : "") +
                      '" title="' +
                      esc(rk.title) +
                      '" data-cxed-setrank="' +
                      esc(ab) +
                      '" data-r="' +
                      rk.rank +
                      '">' +
                      esc(rk.roman) +
                      "</button>"
                    );
                  })
                  .join("") +
                "</div>" +
                (i > 0
                  ? '<button type="button" class="cxed-btn ghost sm" title="Move up" data-cxed-moveab="' +
                    i +
                    '" data-d="-1">&uarr;</button>'
                  : "") +
                (i < abs.length - 1
                  ? '<button type="button" class="cxed-btn ghost sm" title="Move down" data-cxed-moveab="' +
                    i +
                    '" data-d="1">&darr;</button>'
                  : "") +
                '<button type="button" class="cxed-btn danger sm" data-cxed-rmab="' +
                esc(ab) +
                '">&times;</button></div></div>'
              );
            })
            .join("") +
          "</div>"
        : '<p class="cxed-note">No archive abilities assigned yet. Add any below.</p>') +
      "</div>" +
      '<div class="cxed-sec">' +
      "<h4>Add ability, skill or role</h4>" +
      '<div class="cxed-row">' +
      '<input class="cxed-inp" style="flex:1 1 200px" data-cxed-tmp="abSearch" placeholder="Search or type a new name…" value="' +
      esc(state.abSearch || "") +
      '">' +
      '<button type="button" class="cxed-btn sm" data-cxed-addab-input>Add</button></div>' +
      '<div class="cxed-chips">' +
      suggestions
        .map(function (nm) {
          var already = abs.some(function (x) {
            return nz(x) === nz(nm);
          });
          return (
            '<button type="button" class="cxed-chip sm' +
            (already ? " on" : "") +
            '" data-cxed-addab="' +
            esc(nm) +
            '">' +
            (already ? "&#10003; " : "+ ") +
            esc(nm) +
            "</button>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }

  function renderBonds() {
    var c = cat();
    var adm = isAdmin();
    var rels = (state.rec && state.rec.relations) || [];
    var chars = (state.rec && state.rec.characters) || [];
    var orgs = (state.rec && state.rec.orgs) || [];
    var memSet = {};
    ((state.rec && state.rec.memberships) || []).forEach(function (id) {
      memSet[id] = 1;
    });
    var serSet = {};
    ((state.rec && state.rec.seriesIds) || []).forEach(function (id) {
      serSet[id] = 1;
    });
    var oq = nz(state.orgSearch || "");
    var filteredOrgs = orgs.filter(function (o) {
      return !oq || nz(o.name + " " + o.kind + " " + o.alias).indexOf(oq) >= 0;
    });
    return (
      '<div class="cxed-sec">' +
      "<h4>Add bond or family link</h4>" +
      '<div class="cxed-grid2">' +
      '<label class="cxed-fld"><span>Relation</span><select class="cxed-sel" data-cxed-tmp="bondChoice">' +
      c.relationOptions
        .map(function (o) {
          return '<option value="' + esc(o.value) + '">' + esc(o.label) + "</option>";
        })
        .join("") +
      "</select></label>" +
      '<label class="cxed-fld"><span>Target character</span><select class="cxed-sel" data-cxed-tmp="bondTarget"><option value="">— Choose character —</option>' +
      chars
        .filter(function (ch) {
          return ch.name !== state.form.name;
        })
        .map(function (ch) {
          return '<option value="' + esc(ch.id) + '">' + esc(ch.name) + "</option>";
        })
        .join("") +
      "</select></label></div>" +
      '<div class="cxed-row">' +
      '<input class="cxed-inp" style="flex:1 1 200px" data-cxed-tmp="bondLabel" placeholder="Optional note (e.g. Childhood vow, Adoptive)">' +
      '<button type="button" class="cxed-btn sm" data-cxed-addbond>Add bond</button></div>' +
      (rels.length
        ? '<div class="cxed-list">' +
          rels
            .map(function (r) {
              return (
                '<div class="cxed-item"><div class="cxed-item-main"><b>' +
                esc(r.directionLabel + " " + r.otherName) +
                (r.canon ? ' <span class="cxed-badge">Canon</span>' : "") +
                "</b><small>" +
                esc(r.groupLabel + (r.detailLabel ? " · " + r.detailLabel : "")) +
                "</small></div>" +
                (!r.canon
                  ? '<div class="cxed-row">' +
                    '<input class="cxed-inp" style="width:150px;min-height:36px;padding:5px 8px;font-size:12px" data-cxed-blbl="' +
                    esc(r.id) +
                    '" value="' +
                    esc(r.detailLabel || "") +
                    '" placeholder="Label">' +
                    '<button type="button" class="cxed-btn ghost sm" data-cxed-saveblbl="' +
                    esc(r.id) +
                    '">Save</button>' +
                    (adm
                      ? '<button type="button" class="cxed-btn danger sm" data-cxed-rmbond="' +
                        esc(r.id) +
                        '">&times;</button>'
                      : "") +
                    "</div>"
                  : "") +
                "</div>"
              );
            })
            .join("") +
          "</div>"
        : '<p class="cxed-note">No archive bonds linked yet.</p>') +
      "</div>" +
      '<div class="cxed-sec">' +
      "<h4>Organizations, clans, bloodlines &amp; factions</h4>" +
      '<input class="cxed-inp" data-cxed-tmp="orgSearch" placeholder="Filter organizations…" value="' +
      esc(state.orgSearch || "") +
      '">' +
      '<div class="cxed-chips">' +
      filteredOrgs
        .map(function (o) {
          var on = !!memSet[o.id];
          return (
            '<button type="button" class="cxed-chip sm' +
            (on ? " on" : "") +
            '" data-cxed-org="' +
            esc(o.id) +
            '" data-on="' +
            (on ? "0" : "1") +
            '">' +
            (on ? "&#10003; " : "+ ") +
            esc(o.name) +
            "</button>"
          );
        })
        .join("") +
      "</div></div>" +
      '<div class="cxed-sec">' +
      "<h4>Series appearances</h4>" +
      '<div class="cxed-chips">' +
      ((state.rec && state.rec.series) || [])
        .map(function (sr) {
          var on = !!serSet[sr.id];
          return (
            '<button type="button" class="cxed-chip sm' +
            (on ? " on" : "") +
            '" data-cxed-series="' +
            esc(sr.title) +
            '" data-on="' +
            (on ? "0" : "1") +
            '">' +
            (on ? "&#10003; " : "+ ") +
            esc(sr.title) +
            "</button>"
          );
        })
        .join("") +
      "</div></div>"
    );
  }

  function renderBody() {
    if (!activeOv || !state) return;
    var body = activeOv.querySelector(".cxed-body");
    if (!body) return;
    if (state.loading) {
      body.innerHTML = '<p class="cxed-note">Loading full archive record…</p>';
      return;
    }
    var html = "";
    if (state.tab === "identity") html = renderIdentity();
    else if (state.tab === "look") html = renderLook();
    else if (state.tab === "stats") html = renderStats();
    else if (state.tab === "dossier") html = renderDossier();
    else if (state.tab === "powers") html = renderPowers();
    else if (state.tab === "bonds") html = renderBonds();
    body.innerHTML = html;
    activeOv.querySelectorAll(".cxed-tab").forEach(function (b) {
      b.setAttribute("aria-selected", String(b.dataset.cxedTab === state.tab));
    });
    var titleEl = activeOv.querySelector(".cxed-title");
    if (titleEl) titleEl.textContent = state.form.name || state.codexName;
  }

  function hydrateFromRecord(rec) {
    state.rec = rec;
    var e = rec.entity || {};
    state.form = {
      name: e.name || state.codexName,
      real_name: e.real_name || "",
      alias: e.alias || "",
      bloodline: e.bloodline || "",
      role: e.role || "",
      category: e.category || "",
      status: e.status || "Alive",
      description: e.description || "",
      image_url: e.image_url || "",
      model_3d_url: e.model_3d_url || "",
      character_tier: e.character_tier || "",
      animation_style: e.animation_style || "",
      theme_color: e.theme_color || "",
      accent_glow: e.accent_glow || "",
      card_theme: e.card_theme || "",
      theme_song_url: e.theme_song_url || "",
      story: rec.story || "",
    };
    state.sketches = Array.isArray(e.sketches) ? e.sketches.slice() : [];
    state.avatars3d = Array.isArray(rec.avatars3d) ? rec.avatars3d.slice() : [];
    state.combat = Object.assign(
      { power: 0, agility: 0, tactical_iq: 0, clan_mastery: 0, weapon_proficiency: 0 },
      rec.combatStats || {},
    );
    state.customStatsText = customStatsToText(rec.customStats || {});
    state.locks = Array.isArray(e.locked_fields) ? e.locked_fields.slice() : [];
    loadSeasonDraft(state.seasonKey || "all");
  }

  function refreshRecord(keepMsg) {
    var h = host();
    if (!h || !h.getCharacterRecord) return Promise.resolve();
    return h.getCharacterRecord(state.currentName || state.codexName).then(function (rec) {
      if (!state) return;
      hydrateFromRecord(rec);
      renderBody();
      if (keepMsg) setStatus(keepMsg, "ok");
    });
  }

  function savePatch(patch, label) {
    var h = host();
    if (!h || !h.saveCharacterFull) return;
    setStatus("Saving…", "");
    h.saveCharacterFull(state.currentName || state.codexName, patch).then(function (res) {
      if (!res || !res.ok) {
        setStatus((res && res.message) || "Could not save.", "err");
        return;
      }
      if (res.changed) state.dirtyAny = true;
      if (patch.name && patch.name.trim()) state.currentName = patch.name.trim();
      setStatus(res.message || label + " saved.", "ok");
      refreshRecord(res.message || label + " saved.");
    });
  }

  function wireEditor(ov) {
    ov.addEventListener("input", function (e) {
      var t = e.target;
      if (!state) return;
      if (t.dataset.cxedF) {
        var key = t.dataset.cxedF;
        if (key === "customStatsText") state.customStatsText = t.value;
        else state.form[key] = t.value;
      } else if (t.dataset.cxedColor) {
        var ck = t.dataset.cxedColor;
        state.form[ck] = t.value;
        var twin = ov.querySelector('[data-cxed-f="' + ck + '"]');
        if (twin) twin.value = t.value;
      } else if (t.dataset.cxedCombat) {
        state.combat[t.dataset.cxedCombat] = Number(t.value || 0);
        var b1 = t.parentNode && t.parentNode.querySelector("b");
        if (b1) b1.textContent = String(state.combat[t.dataset.cxedCombat]);
      } else if (t.dataset.cxedSd) {
        state.seasonDraft[t.dataset.cxedSd] = t.value;
      } else if (t.dataset.cxedSstat) {
        state.seasonDraft.stats[t.dataset.cxedSstat] = Number(t.value || 0);
        var b2 = t.parentNode && t.parentNode.querySelector("b");
        if (b2) b2.textContent = String(state.seasonDraft.stats[t.dataset.cxedSstat]);
      } else if (t.dataset.cxedAbstat && state.abStatPick) {
        var k = state.abStatPick;
        state.seasonDraft.abilityStats[k] = state.seasonDraft.abilityStats[k] || {};
        state.seasonDraft.abilityStats[k][t.dataset.cxedAbstat] = Number(t.value || 0);
        var b3 = t.parentNode && t.parentNode.querySelector("b");
        if (b3) b3.textContent = String(state.seasonDraft.abilityStats[k][t.dataset.cxedAbstat]);
      } else if (t.dataset.cxedTmp === "abSearch") {
        state.abSearch = t.value;
        renderBody();
        var ref = ov.querySelector('[data-cxed-tmp="abSearch"]');
        if (ref) {
          ref.focus();
          ref.setSelectionRange(ref.value.length, ref.value.length);
        }
      } else if (t.dataset.cxedTmp === "orgSearch") {
        state.orgSearch = t.value;
        renderBody();
        var ref2 = ov.querySelector('[data-cxed-tmp="orgSearch"]');
        if (ref2) {
          ref2.focus();
          ref2.setSelectionRange(ref2.value.length, ref2.value.length);
        }
      }
    });

    ov.addEventListener("change", function (e) {
      var t = e.target;
      if (!state) return;
      if (t.dataset.cxedSeasonpick !== undefined) {
        loadSeasonDraft(t.value);
        renderBody();
        return;
      }
      if (t.dataset.cxedAbstatpick !== undefined) {
        state.abStatPick = t.value;
        renderBody();
        return;
      }
      if (t.dataset.cxedRankscope !== undefined) {
        state.abRankScope = t.value;
        renderBody();
        return;
      }
      if (t.dataset.cxedFile && t.files && t.files[0]) {
        var file = t.files[0];
        var kind = t.dataset.cxedFile;
        t.value = "";
        if (kind === "portrait") {
          setStatus("Processing portrait…", "");
          resizeImageFile(file, 640).then(
            function (url) {
              state.form.image_url = url;
              renderBody();
              setStatus("Portrait ready — click Save appearance.", "ok");
            },
            function (err) {
              setStatus(err.message || "Could not read image.", "err");
            },
          );
        } else if (kind === "sketch") {
          setStatus("Processing sketch…", "");
          resizeImageFile(file, 640).then(
            function (url) {
              state.sketches.push(url);
              renderBody();
              setStatus("Sketch added — click Save appearance.", "ok");
            },
            function (err) {
              setStatus(err.message || "Could not read sketch.", "err");
            },
          );
        } else if (kind === "audio") {
          setStatus("Reading audio…", "");
          readAudioFile(file).then(
            function (url) {
              state.form.theme_song_url = url;
              renderBody();
              setStatus("Theme song ready — click Save appearance.", "ok");
            },
            function (err) {
              setStatus(err.message || "Could not read audio.", "err");
            },
          );
        } else if (kind === "model3d") {
          var h = host();
          if (!h || !h.uploadCharacterModel3d) {
            setStatus("3D upload unavailable.", "err");
            return;
          }
          setStatus("Uploading 3D model…", "");
          h.uploadCharacterModel3d(file, state.form.name || state.codexName).then(function (r) {
            if (!r || !r.ok || !r.url) {
              setStatus((r && r.message) || "Upload failed.", "err");
              return;
            }
            var lbl =
              file.name
                .replace(/\.(glb|gltf)$/i, "")
                .replace(/[-_]+/g, " ")
                .trim() || "Avatar";
            state.avatars3d.push({ id: "av-" + Date.now(), label: lbl, url: r.url });
            if (!state.form.model_3d_url) state.form.model_3d_url = r.url;
            renderBody();
            setStatus("3D model uploaded — click Save appearance.", "ok");
          });
        }
      }
    });

    ov.addEventListener("click", function (e) {
      if (e.target === ov) return closeEditor();
      var b = e.target.closest("button");
      if (!b || !state) return;
      if (b.dataset.cxedClose !== undefined) return closeEditor();
      if (b.dataset.cxedTab) {
        state.tab = b.dataset.cxedTab;
        renderBody();
        return;
      }
      if (b.dataset.cxedSetstatus) {
        state.form.status = b.dataset.cxedSetstatus;
        renderBody();
        return;
      }
      if (b.dataset.cxedClear) {
        state.form[b.dataset.cxedClear] = "";
        renderBody();
        return;
      }
      if (b.dataset.cxedStatusEv !== undefined) {
        var api = window.__codexApi;
        var evTarget = state.currentName || state.codexName || b.dataset.n;
        closeEditor();
        if (api && typeof api.editStatus === "function") api.editStatus(evTarget);
        else if (api && api.showTab) api.showTab("admin");
        return;
      }
      if (b.dataset.cxedCardlook !== undefined) {
        var targetName = state.currentName || state.codexName;
        closeEditor();
        if (window.__codexCards && typeof window.__codexCards.open === "function") {
          window.__codexCards.open("char", targetName);
        } else {
          var pencil = document.querySelector(
            '[data-cxe="char"][data-cxek="' + targetName.replace(/"/g, '\\"') + '"]',
          );
          if (pencil) pencil.click();
          else {
            var api2 = window.__codexApi;
            if (api2 && api2.showTab) api2.showTab("cast");
          }
        }
        return;
      }
      if (b.dataset.cxedAddsketch !== undefined) {
        var si = ov.querySelector('[data-cxed-tmp="sketchUrl"]');
        var sv = safeMediaUrl(si ? si.value.trim() : "");
        if (!sv) return;
        state.sketches.push(sv);
        renderBody();
        return;
      }
      if (b.dataset.cxedRmsketch !== undefined) {
        state.sketches.splice(+b.dataset.cxedRmsketch, 1);
        renderBody();
        return;
      }
      if (b.dataset.cxedAdd3d !== undefined) {
        var ai = ov.querySelector('[data-cxed-tmp="avUrl"]');
        var al = ov.querySelector('[data-cxed-tmp="avLabel"]');
        var au = safeMediaUrl(ai ? ai.value.trim() : "");
        if (!au) return;
        state.avatars3d.push({
          id: "av-" + Date.now(),
          label: (al && al.value.trim()) || "Avatar " + (state.avatars3d.length + 1),
          url: au,
        });
        if (!state.form.model_3d_url) state.form.model_3d_url = au;
        renderBody();
        return;
      }
      if (b.dataset.cxedPri3d !== undefined) {
        var pi = +b.dataset.cxedPri3d;
        var item = state.avatars3d.splice(pi, 1)[0];
        if (item) {
          state.avatars3d.unshift(item);
          state.form.model_3d_url = item.url;
        }
        renderBody();
        return;
      }
      if (b.dataset.cxedRm3d !== undefined) {
        var ri = +b.dataset.cxedRm3d;
        var removed = state.avatars3d.splice(ri, 1)[0];
        if (removed && state.form.model_3d_url === removed.url) {
          state.form.model_3d_url = state.avatars3d[0] ? state.avatars3d[0].url : "";
        }
        renderBody();
        return;
      }
      if (b.dataset.cxedLock) {
        var lk = b.dataset.cxedLock;
        var idx = state.locks.indexOf(lk);
        if (idx >= 0) state.locks.splice(idx, 1);
        else state.locks.push(lk);
        renderBody();
        return;
      }
      if (b.dataset.cxedDelAsk !== undefined) {
        state.confirmDelete = true;
        renderBody();
        return;
      }
      if (b.dataset.cxedDelNo !== undefined) {
        state.confirmDelete = false;
        renderBody();
        return;
      }
      if (b.dataset.cxedDelYes !== undefined) {
        var hDel = host();
        if (!hDel || !hDel.deleteCharacter) return;
        setStatus("Deleting…", "");
        hDel.deleteCharacter(state.currentName || state.codexName).then(function (r) {
          if (!r || !r.ok) {
            setStatus((r && r.message) || "Delete failed.", "err");
            return;
          }
          state.dirtyAny = true;
          closeEditor();
          var sh = $id("sheet");
          var cl = sh && sh.querySelector(".cx-close");
          if (cl) cl.click();
        });
        return;
      }
      if (b.dataset.cxedInsStory) {
        var ta = ov.querySelector('[data-cxed-f="story"]');
        var snippet = "\n\n" + b.dataset.cxedInsStory + " ";
        if (ta) {
          state.form.story = (state.form.story || "").trimEnd() + snippet;
          ta.value = state.form.story;
          ta.focus();
          ta.setSelectionRange(ta.value.length, ta.value.length);
        }
        return;
      }
      if (b.dataset.cxedSdRoster) {
        state.seasonDraft.hasRoster = true;
        state.seasonDraft.roster = b.dataset.cxedSdRoster === "on";
        renderBody();
        return;
      }
      if (b.dataset.cxedSdRole) {
        var rl = b.dataset.cxedSdRole;
        var rIdx = state.seasonDraft.roles.indexOf(rl);
        if (rIdx >= 0) state.seasonDraft.roles.splice(rIdx, 1);
        else state.seasonDraft.roles.push(rl);
        renderBody();
        return;
      }
      if (b.dataset.cxedClearSeason !== undefined) {
        var hCs = host();
        if (!hCs || !hCs.saveCharacterSeasonDossier) return;
        setStatus("Clearing season…", "");
        hCs
          .saveCharacterSeasonDossier(state.currentName || state.codexName, state.seasonKey, null)
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not clear.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedOpenAssign !== undefined) {
        var hAs = host();
        if (hAs && hAs.assignAbility) {
          var ab0 = (state.rec && state.rec.entity && state.rec.entity.abilities[0]) || "";
          hAs.assignAbility(ab0 || "Aerokinesis", {
            characterNames: [state.form.name || state.codexName],
          });
        }
        return;
      }
      if (b.dataset.cxedAddab || b.dataset.cxedAddabInput !== undefined) {
        var nm = b.dataset.cxedAddab || (state.abSearch || "").trim();
        if (!nm) return;
        var hAa = host();
        if (!hAa || !hAa.saveCharacterAbility) return;
        setStatus("Adding ability…", "");
        hAa
          .saveCharacterAbility(state.currentName || state.codexName, {
            action: "add",
            abilityName: nm,
          })
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not add.", "err");
            state.dirtyAny = true;
            state.abSearch = "";
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedRmab) {
        var hRa = host();
        if (!hRa || !hRa.saveCharacterAbility) return;
        setStatus("Removing ability…", "");
        hRa
          .saveCharacterAbility(state.currentName || state.codexName, {
            action: "remove",
            abilityName: b.dataset.cxedRmab,
          })
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not remove.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedSetrank) {
        var hRk = host();
        if (!hRk || !hRk.saveCharacterAbility) return;
        var sc = state.abRankScope || "base";
        var sParts = sc === "base" ? [null, null] : sc.split(":");
        setStatus("Saving rank…", "");
        hRk
          .saveCharacterAbility(state.currentName || state.codexName, {
            action: "rank",
            abilityName: b.dataset.cxedSetrank,
            rank: +b.dataset.r,
            seriesId: sParts[0] || null,
            seasonNumber: sParts[1] ? parseInt(sParts[1], 10) : null,
          })
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not save rank.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedMoveab !== undefined) {
        var hMv = host();
        if (!hMv || !hMv.saveCharacterAbility) return;
        var arr = ((state.rec && state.rec.entity && state.rec.entity.abilities) || []).slice();
        var from = +b.dataset.cxedMoveab;
        var to = from + +b.dataset.d;
        if (to < 0 || to >= arr.length) return;
        var mv = arr.splice(from, 1)[0];
        arr.splice(to, 0, mv);
        hMv
          .saveCharacterAbility(state.currentName || state.codexName, {
            action: "reorder",
            orderedAbilities: arr,
          })
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not reorder.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedAddbond !== undefined) {
        var hBd = host();
        if (!hBd || !hBd.saveCharacterBond) return;
        var bt = ov.querySelector('[data-cxed-tmp="bondTarget"]');
        var bc = ov.querySelector('[data-cxed-tmp="bondChoice"]');
        var bl = ov.querySelector('[data-cxed-tmp="bondLabel"]');
        setStatus("Saving bond…", "");
        hBd
          .saveCharacterBond(state.currentName || state.codexName, {
            action: "add",
            targetId: bt ? bt.value : "",
            choice: bc ? bc.value : "",
            label: bl ? bl.value : "",
          })
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not save bond.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedSaveblbl) {
        var hBl = host();
        if (!hBl || !hBl.saveCharacterBond) return;
        var bi = ov.querySelector('[data-cxed-blbl="' + b.dataset.cxedSaveblbl + '"]');
        hBl
          .saveCharacterBond(state.currentName || state.codexName, {
            action: "label",
            relationId: b.dataset.cxedSaveblbl,
            label: bi ? bi.value : "",
          })
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not save label.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedRmbond) {
        var hBr = host();
        if (!hBr || !hBr.saveCharacterBond) return;
        hBr
          .saveCharacterBond(state.currentName || state.codexName, {
            action: "remove",
            relationId: b.dataset.cxedRmbond,
          })
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not remove bond.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedOrg) {
        var hOg = host();
        if (!hOg || !hOg.setCharacterOrg) return;
        hOg
          .setCharacterOrg(
            state.currentName || state.codexName,
            b.dataset.cxedOrg,
            b.dataset.on === "1",
          )
          .then(function (r) {
            if (!r || !r.ok) return setStatus((r && r.message) || "Could not update org.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedSeries) {
        var hSr = host();
        if (!hSr || !hSr.setSeriesMember) return;
        hSr
          .setSeriesMember(
            b.dataset.cxedSeries,
            state.currentName || state.codexName,
            b.dataset.on === "1",
          )
          .then(function (r) {
            if (!r || !r.ok)
              return setStatus((r && r.message) || "Could not update series.", "err");
            state.dirtyAny = true;
            refreshRecord(r.message);
          });
        return;
      }
      if (b.dataset.cxedSave) {
        var which = b.dataset.cxedSave;
        if (which === "identity") {
          savePatch(
            {
              name: state.form.name,
              real_name: state.form.real_name,
              alias: state.form.alias,
              bloodline: state.form.bloodline,
              role: state.form.role,
              category: state.form.category,
              status: state.form.status,
              description: state.form.description,
              character_tier: isAdmin() ? state.form.character_tier : undefined,
            },
            "Identity",
          );
        } else if (which === "look") {
          savePatch(
            {
              image_url: state.form.image_url,
              sketches: state.sketches,
              model_3d_url: state.form.model_3d_url,
              avatars3d: state.avatars3d,
              theme_color: isAdmin() ? state.form.theme_color : undefined,
              accent_glow: isAdmin() ? state.form.accent_glow : undefined,
              animation_style: isAdmin() ? state.form.animation_style : undefined,
              card_theme: isAdmin() ? state.form.card_theme : undefined,
              theme_song_url: isAdmin() ? state.form.theme_song_url : undefined,
            },
            "Appearance",
          );
        } else if (which === "stats") {
          savePatch(
            {
              combatStats: state.combat,
              customStats: parseCustomStats(state.customStatsText),
            },
            "Stats",
          );
        } else if (which === "locks") {
          savePatch({ locked_fields: state.locks }, "Field locks");
        } else if (which === "story") {
          savePatch({ story: state.form.story }, "Story dossier");
        } else if (which === "season") {
          var hSs = host();
          if (!hSs || !hSs.saveCharacterSeasonDossier) return;
          var sd = state.seasonDraft;
          var payload = {
            codename: sd.codename,
            status: sd.status,
            gender: sd.gender,
            bloodline: sd.bloodline,
            impact: sd.impact,
            philosophy: sd.philosophy,
            story: state.seasonKey === "all" ? undefined : sd.story,
            roles: sd.roles,
            weapons: sd.weaponsText
              .split(",")
              .map(function (x) {
                return x.trim();
              })
              .filter(Boolean),
            organizations: sd.orgsText
              .split(",")
              .map(function (x) {
                return x.trim();
              })
              .filter(Boolean),
            abilityKeys: sd.abilityKeysText
              .split(",")
              .map(function (x) {
                return x.trim();
              })
              .filter(Boolean),
            stats: sd.stats,
            abilityStats: sd.abilityStats,
          };
          if (state.seasonKey !== "all" && sd.hasRoster) payload.roster = sd.roster;
          setStatus("Saving season…", "");
          hSs
            .saveCharacterSeasonDossier(
              state.currentName || state.codexName,
              state.seasonKey,
              payload,
            )
            .then(function (r) {
              if (!r || !r.ok)
                return setStatus((r && r.message) || "Could not save season.", "err");
              state.dirtyAny = true;
              refreshRecord(r.message);
            });
        }
      }
    });
  }

  function openCharEditor(name, tab) {
    if (!isStaff() || !name) return false;
    if (activeOv) closeEditor();
    var sh = $id("sheet");
    var pdfTone = sh && sh.dataset.pdfTone ? sh.dataset.pdfTone : "";
    state = {
      codexName: name,
      currentName: name,
      tab: tab || "identity",
      loading: true,
      dirtyAny: false,
      rec: null,
      form: { name: name },
      sketches: [],
      avatars3d: [],
      combat: {},
      customStatsText: "",
      locks: [],
      seasonKey: "all",
      seasonDraft: {},
      abStatPick: "",
      abRankScope: "base",
      abSearch: "",
      orgSearch: "",
      confirmDelete: false,
    };
    var ov = document.createElement("div");
    ov.className = "cxed-ov";
    ov.id = "cxed-ov";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Edit " + name);
    ov.innerHTML =
      '<div class="cxed-dlg"' +
      (pdfTone ? ' data-pdf-tone="' + esc(pdfTone) + '"' : "") +
      ">" +
      '<header class="cxed-hd"><div class="cxed-hd-id"><small class="cxed-eyebrow">Codex Folio Editor</small><h3 class="cxed-title">' +
      esc(name) +
      '</h3></div><button type="button" class="cxed-x" data-cxed-close aria-label="Close editor">&times;</button></header>' +
      '<nav class="cxed-tabs" role="tablist" aria-label="Editor sections">' +
      TABS.map(function (t) {
        return (
          '<button type="button" class="cxed-tab" role="tab" data-cxed-tab="' +
          t.id +
          '" aria-selected="' +
          (state.tab === t.id) +
          '"><i>' +
          t.n +
          "</i><span>" +
          t.label +
          "</span></button>"
        );
      }).join("") +
      "</nav>" +
      '<div class="cxed-body"><p class="cxed-note">Loading full archive record…</p></div>' +
      '<footer class="cxed-ft"><span class="cxed-status" data-cxed-status role="status"></span>' +
      '<div class="cxed-row">' +
      '<button type="button" class="cxed-btn ghost sm" data-cxed-health>Health</button>' +
      '<button type="button" class="cxed-btn ghost sm" data-cxed-close>Done</button></div></footer>' +
      "</div>";
    document.body.appendChild(ov);
    activeOv = ov;
    wireEditor(ov);
    requestAnimationFrame(function () {
      ov.classList.add("on");
    });

    host()
      .getCharacterRecord(name)
      .then(function (rec) {
        if (!state || activeOv !== ov) return;
        state.loading = false;
        hydrateFromRecord(rec);
        renderBody();
        if (rec.isCanonOnly) {
          setStatus("Canon entry — your first save creates its archive card for every style.", "");
        }
      })
      .catch(function (err) {
        if (!activeOv || activeOv !== ov) return;
        setStatus((err && err.message) || "Could not load archive record.", "err");
      });
    return true;
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && activeOv) {
      e.stopPropagation();
      closeEditor();
    }
  });

  function computeArchiveHealth() {
    var f = feed() || {};
    var api = window.__codexApi || {};
    var castNames = typeof api.getCastNames === "function" ? api.getCastNames() : [];
    if (!castNames.length && f.dossiers) castNames = Object.keys(f.dossiers);
    var dossiers = f.dossiers || {};
    var stories = f.story || {};
    var nameMap = window.__codexNameMap || {};
    var rels = Array.isArray(f.relations) ? f.relations : [];
    var relSet = {};
    rels.forEach(function (r) {
      if (r.a) {
        relSet[nz(r.a)] = 1;
        if (nameMap[r.a]) relSet[nz(nameMap[r.a])] = 1;
      }
      if (r.b) {
        relSet[nz(r.b)] = 1;
        if (nameMap[r.b]) relSet[nz(nameMap[r.b])] = 1;
      }
    });
    var portraits = window.__codexPortrait || {};
    var buckets = {
      portrait: [],
      story: [],
      stats: [],
      abilities: [],
      bonds: [],
    };
    castNames.forEach(function (nm) {
      var k = nz(nm);
      var ds = dossiers[nm] && dossiers[nm].seasons ? dossiers[nm].seasons : [];
      var hasPortrait = !!portraits[nm];
      var st = stories[nm];
      if (!st) {
        for (var appNm in nameMap) {
          if (nameMap[appNm] === nm && stories[appNm]) {
            st = stories[appNm];
            break;
          }
        }
      }
      var hasStory = !!(st && (st.summary || (st.sections && st.sections.length)));
      var hasStats = ds.some(function (s) {
        return (s.stats || []).some(function (x) {
          return Number(x.value || 0) > 0;
        });
      });
      var hasAb = typeof api.getHold === "function" && api.getHold(nm).length > 0;
      if (!hasAb) {
        hasAb = ds.some(function (s) {
          return s.abilities && s.abilities.length > 0;
        });
      }
      var hasBond = !!relSet[k];
      if (!hasPortrait) buckets.portrait.push(nm);
      if (!hasStory) buckets.story.push(nm);
      if (!hasStats) buckets.stats.push(nm);
      if (!hasAb) buckets.abilities.push(nm);
      if (!hasBond) buckets.bonds.push(nm);
    });
    return { total: castNames.length, buckets: buckets };
  }

  function openHealthModal(initialBucket) {
    if (!isStaff()) return false;
    if (activeOv) closeEditor();
    var health = computeArchiveHealth();
    var picked = initialBucket || "stats";
    var META = [
      { id: "portrait", label: "Missing portrait", tab: "look" },
      { id: "story", label: "Missing story", tab: "dossier" },
      { id: "stats", label: "No stats", tab: "stats" },
      { id: "abilities", label: "No abilities", tab: "powers" },
      { id: "bonds", label: "No bonds", tab: "bonds" },
    ];
    var ov = document.createElement("div");
    ov.className = "cxed-ov";
    ov.id = "cxed-ov";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Archive Health and Quick Create");
    function draw() {
      var curMeta =
        META.find(function (m) {
          return m.id === picked;
        }) || META[0];
      var list = health.buckets[curMeta.id] || [];
      ov.innerHTML =
        '<div class="cxed-dlg">' +
        '<header class="cxed-hd"><div class="cxed-hd-id"><small class="cxed-eyebrow">Staff Tools</small><h3 class="cxed-title">Archive Health</h3></div>' +
        '<button type="button" class="cxed-x" data-cxed-close aria-label="Close">&times;</button></header>' +
        '<div class="cxed-body">' +
        '<div class="cxed-sec"><h4>Quick create</h4>' +
        '<div class="cxed-row">' +
        '<button type="button" class="cxed-btn sm" data-cxed-new="char">+ Character</button>' +
        '<button type="button" class="cxed-btn sm ghost" data-cxed-new="org">+ Organization</button>' +
        '<button type="button" class="cxed-btn sm ghost" data-cxed-new="event">+ Event</button>' +
        (isAdmin() && window.__codexCards && window.__codexCards.create
          ? '<button type="button" class="cxed-btn sm ghost" data-cxed-new="ab">+ Ability</button>'
          : "") +
        "</div></div>" +
        '<div class="cxed-sec"><h4>Completeness (' +
        health.total +
        " characters)</h4>" +
        '<div class="cxed-hq-grid">' +
        META.map(function (m) {
          return (
            '<button type="button" class="cxed-hq-card' +
            (picked === m.id ? " on" : "") +
            '" data-cxed-hb="' +
            m.id +
            '"><b>' +
            health.buckets[m.id].length +
            "</b><span>" +
            esc(m.label) +
            "</span></button>"
          );
        }).join("") +
        "</div></div>" +
        '<div class="cxed-sec"><h4>' +
        esc(curMeta.label) +
        " (" +
        list.length +
        ")</h4>" +
        (list.length
          ? '<div class="cxed-hq-list">' +
            list
              .slice(0, 60)
              .map(function (nm) {
                return (
                  '<button type="button" class="cxed-chip sm" data-cxed-jump="' +
                  esc(nm) +
                  '" data-cxed-jtab="' +
                  curMeta.tab +
                  '">' +
                  esc(nm) +
                  "</button>"
                );
              })
              .join("") +
            "</div>" +
            (list.length > 60
              ? '<p class="cxed-note">Showing first 60 of ' + list.length + ".</p>"
              : "")
          : '<p class="cxed-note">All characters look complete in this category.</p>') +
        "</div></div>" +
        '<footer class="cxed-ft"><span class="cxed-status">Tap any character to jump straight to that tab.</span>' +
        '<div class="cxed-row"><button type="button" class="cxed-btn ghost sm" data-cxed-close>Done</button></div></footer>' +
        "</div>";
    }
    draw();
    document.body.appendChild(ov);
    activeOv = ov;
    requestAnimationFrame(function () {
      ov.classList.add("on");
    });
    ov.addEventListener("click", function (e) {
      if (e.target === ov) return closeEditor();
      var b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.cxedClose !== undefined) return closeEditor();
      if (b.dataset.cxedHb) {
        picked = b.dataset.cxedHb;
        draw();
        return;
      }
      if (b.dataset.cxedJump) {
        var jn = b.dataset.cxedJump;
        var jt = b.dataset.cxedJtab || "identity";
        closeEditor();
        openCharEditor(jn, jt);
        return;
      }
      if (b.dataset.cxedNew) {
        var kind = b.dataset.cxedNew;
        var api = window.__codexApi || {};
        closeEditor();
        if (kind === "char" && typeof api.editChar === "function") api.editChar(null);
        else if (kind === "org" && typeof api.editOrg === "function") api.editOrg(null);
        else if (kind === "event" && typeof api.editEvent === "function") api.editEvent(null);
        else if (kind === "ab" && window.__codexCards && window.__codexCards.create) {
          window.__codexCards.create();
        }
      }
    });
    return true;
  }

  document.addEventListener("click", function (e) {
    var hb = e.target && e.target.closest ? e.target.closest("[data-cxed-health]") : null;
    if (hb) {
      e.preventDefault();
      e.stopPropagation();
      openHealthModal();
    }
  });

  function injectAdminHealthBar() {
    if (!isStaff()) return;
    var dp = $id("dpage");
    if (!dp || dp.querySelector(".cxed-hq-bar")) return;
    var h = computeArchiveHealth();
    var bar = document.createElement("div");
    bar.className = "cxed-hq-bar";
    bar.innerHTML =
      '<div class="cxed-hq-bar-meta"><b>Archive Health</b><small>' +
      h.buckets.portrait.length +
      " no portrait · " +
      h.buckets.stats.length +
      " no stats · " +
      h.buckets.bonds.length +
      " no bonds</small></div>" +
      '<button type="button" class="cxf-ed-btn" data-cxed-health>Open checklist</button>';
    dp.insertBefore(bar, dp.firstChild);
  }
  if (window.MutationObserver && document.body) {
    var _hqTimer = null;
    new MutationObserver(function () {
      if (_hqTimer) return;
      _hqTimer = setTimeout(function () {
        _hqTimer = null;
        injectAdminHealthBar();
      }, 120);
    }).observe(document.body, { childList: true, subtree: true });
  }

  // Expose globally for bridge-folio.js and __codexHasActiveEdit.
  window.__codexOpenCharEditor = openCharEditor;
  window.__codexOpenHealth = openHealthModal;
  window.__codexCharEditorOpen = function () {
    return !!activeOv;
  };
})();
