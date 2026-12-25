/* Codex host bridge (head): runs before the Codex scripts.
 * When the Codex is embedded by the SCU app (same origin iframe), the app publishes
 * window.__SCU_CODEX_FEED__ (archive data) and window.__SCU_CODEX_HOST__ (navigation)
 * on the parent window. The Codex keeps its own story data as the source of truth and
 * only ADDS characters and abilities it has not catalogued yet. Opened on its own, the
 * Codex behaves exactly as the standalone page. */
(function () {
  "use strict";
  var host = null;
  var feed = null;
  try {
    if (window.parent && window.parent !== window) {
      host = window.parent.__SCU_CODEX_HOST__ || null;
      feed = window.parent.__SCU_CODEX_FEED__ || null;
    }
  } catch (e) {
    host = null;
    feed = null;
  }
  window.__codexHost = host;
  window.__codexFeed = feed;
  if (host) document.documentElement.classList.add("cx-hosted");
  try {
    if (host && host.motion === false) document.documentElement.dataset.motion = "off";
  } catch (e) {}

  /* Device-local mobile lightweight (battery-saver) mode: shared with React/Nexus. */
  var LW_KEY = "scu-lightweight-v1";
  function syncLightweight() {
    try {
      var on = localStorage.getItem(LW_KEY) === "1";
      document.documentElement.dataset.lightweight = on ? "on" : "off";
    } catch (e) {}
  }
  syncLightweight();
  window.__codexSyncLightweight = syncLightweight;
  window.addEventListener("storage", function (e) {
    if (e.key === LW_KEY) syncLightweight();
  });

  /* Real-time cross-tab / cross-UI sync listener for story edits, entities, and abilities. */
  try {
    if (typeof BroadcastChannel !== "undefined") {
      var _scuBc = new BroadcastChannel("scu-realtime-sync-v1");
      _scuBc.addEventListener("message", function (ev) {
        var d = ev && ev.data;
        if (!d || typeof d !== "object") return;
        if (d.topic === "edits" || d.topic === "entities" || d.topic === "abilities" || d.topic === "all") {
          try {
            var activeEdit = typeof window.__codexHasActiveEdit === "function" && window.__codexHasActiveEdit();
            if (host && typeof host.cards === "object" && typeof window.__codexFeedUpdate === "function" && window.parent && window.parent.__SCU_CODEX_FEED__) {
              window.__codexFeedUpdate(window.parent.__SCU_CODEX_FEED__);
            }
            if (!activeEdit && typeof window.__codexCardsUpdate === "function" && d.topic === "abilities") {
              window.__codexCardsUpdate();
            }
          } catch (err) {}
        }
      });
    }
  } catch (e) {}

  /* Device-local reader spoiler shield cutoff helper (never mutates S.pos or staff masks). */
  var SH_KEY = "scu-reader-shield-v1";
  var SH_VALID = { full: 1, "pre-sentinels": 1, s1: 1, s2: 1, s3: 1, s4: 1, s5: 1, redline: 1 };
  function readShieldPreset() {
    try {
      var raw = localStorage.getItem(SH_KEY);
      return raw && SH_VALID[raw] ? raw : "full";
    } catch (e) {
      return "full";
    }
  }
  window.__codexShieldPreset = readShieldPreset;
  window.__codexShieldCut = function (evList) {
    var preset = readShieldPreset();
    if (preset === "full" || !Array.isArray(evList) || !evList.length) return Infinity;
    function lastInEra(eraId) {
      for (var i = evList.length - 1; i >= 0; i--) {
        if (evList[i] && evList[i].e === eraId) return i;
      }
      return -1;
    }
    if (preset === "pre-sentinels") {
      var p = lastInEra("modern");
      return p >= 0 ? p : lastInEra("c20");
    }
    if (preset === "redline") {
      var r = lastInEra("redline");
      return r >= 0 ? r : lastInEra("sentinels");
    }
    var num = Number(preset.slice(1));
    var re = new RegExp("\\b(?:S" + num + "|Season\\s*" + num + ")\\b", "i");
    for (var j = evList.length - 1; j >= 0; j--) {
      var ev = evList[j];
      if (!ev || ev.e !== "sentinels") continue;
      if (re.test((ev.y || "") + " " + (ev.t || ""))) return j;
    }
    return preset === "s5" ? lastInEra("sentinels") : lastInEra("modern");
  };

  /* Layout mode (the app's src/lib/layout-mode.ts): auto | pc | phone, device-local.
   * Inside the app the frame already has the app's width (a phone column in Phone mode, the
   * desktop width in PC mode); here the Codex mirrors it as html[data-layout] and offers the
   * same switch in its settings. Opened on its own, PC also widens the viewport. */
  var LKEY = "scu-layout-mode";
  function validLayout(m) {
    return m === "pc" || m === "phone" ? m : "auto";
  }
  var layout = "auto";
  try {
    layout = validLayout((host && host.layout) || localStorage.getItem(LKEY));
  } catch (e) {
    layout = validLayout(host && host.layout);
  }
  function applyLayout() {
    var h = document.documentElement;
    if (layout === "auto") h.removeAttribute("data-layout");
    else h.setAttribute("data-layout", layout);
    if (host) return;
    var v = document.querySelector('meta[name="viewport"]');
    if (v)
      v.setAttribute(
        "content",
        layout === "pc" ? "width=1280, viewport-fit=cover" : "width=device-width, initial-scale=1, viewport-fit=cover",
      );
  }
  applyLayout();
  function paintLayoutSeg() {
    document.querySelectorAll("[data-cxlay]").forEach(function (b) {
      var on = b.getAttribute("data-cxlay") === layout;
      b.classList.toggle("on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
  }
  window.__codexLayoutUpdate = function (m) {
    layout = validLayout(m);
    applyLayout();
    paintLayoutSeg();
  };
  window.__codexLayoutSeg = function () {
    var opts = [
      ["auto", "Auto"],
      ["pc", "PC"],
      ["phone", "Phone"],
    ];
    return (
      '<div class="xopt"><span><b>Layout</b><i>PC or phone layout on any device. Auto follows this screen.</i></span>' +
      '<div class="xseg" role="radiogroup" aria-label="Layout">' +
      opts
        .map(function (o) {
          var on = o[0] === layout;
          return (
            '<button type="button" role="radio" aria-checked="' + on + '" class="' + (on ? "on" : "") + '" data-cxlay="' + o[0] + '">' + o[1] + "</button>"
          );
        })
        .join("") +
      "</div></div>"
    );
  };
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-cxlay]") : null;
    if (!b) return;
    e.preventDefault();
    var m = validLayout(b.getAttribute("data-cxlay"));
    if (host && host.setLayout) {
      try {
        host.setLayout(m);
      } catch (err) {}
    } else {
      try {
        localStorage.setItem(LKEY, m);
      } catch (err) {}
    }
    window.__codexLayoutUpdate(m);
  });
  if (!host)
    window.addEventListener("storage", function (e) {
      if (e.key === LKEY) window.__codexLayoutUpdate(e.newValue);
    });

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[’'`]/g, "")
      .replace(/\([^)]*\)/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  window.__codexNorm = norm;
  /** app name -> Codex cast name, filled while merging. */
  var nameMap = {};
  window.__codexNameMap = nameMap;
  window.__codexAdded = { cast: [], abilities: [] };
  /** Codex cast name -> portrait URL (already validated by the app). */
  window.__codexPortrait = {};
  /** Shared ability metadata (normalized name -> { key, name, tier, color, group, desc, emblem, emblemMot }). */
  window.__codexAbilityMeta = {};
  window.__codexEmblemOv = {};
  window.__codexIndexAbilityMeta = function (f) {
    var map = {};
    var eov = {};
    var list = (f && f.abilities) || [];
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (!a || !a.name) continue;
      var k = norm(a.name);
      if (k) {
        map[k] = a;
        if (a.emblemMot) eov[k] = a.emblemMot;
      }
      if (a.key) {
        var k2 = norm(a.key);
        if (k2 && !map[k2]) map[k2] = a;
        if (k2 && a.emblemMot) eov[k2] = a.emblemMot;
      }
    }
    window.__codexAbilityMeta = map;
    window.__codexEmblemOv = eov;
    try {
      if (typeof window.__codexClearEmblemCache === "function") window.__codexClearEmblemCache();
    } catch (e) {}
    return map;
  };
  window.__codexIndexAbilityMeta(feed);

  /** Extra dock destinations that open the app's own pages. */
  var extra = [
    ["bonds", "Bonds", "people", "ring3", "local", "bonds"],
    ["fx", "Ability FX", "power", "bolt", "host", "fx"],
    ["action", "Ability in Action", "power", "blade", "host", "action"],
    ["season", "Seasons", "time", "spiral", "host", "season"],
    ["reader", "Reader", "commons", "feather", "host", "reader"],
    ["profile", "Profile", "commons", "figure", "host", "profile"],
  ];
  if (feed && feed.staff) {
    extra.push(["appadmin", "Archive Admin", "commons", "crown", "host", "appadmin"]);
    extra.push(["ingest", "Ingest", "commons", "talisman", "host", "ingest"]);
  }
  window.__codexExtraTabs = host ? extra : [];
  // The app supplies atlas data: Map becomes the Codex's own map instead of the Classic page.
  window.__codexLocalMap = !!(host && feed && feed.atlas && feed.atlas.locations && feed.atlas.locations.length);

  function castIndex(CAST) {
    var keys = new Map();
    CAST.forEach(function (r) {
      var names = [r[0]].concat(String(r[2] || "").split(/,|\/|\bor\b/));
      names.forEach(function (x) {
        var k = norm(x);
        if (k && !keys.has(k)) keys.set(k, r[0]);
      });
    });
    return keys;
  }
  function findCast(CAST, keys, cands) {
    for (var i = 0; i < cands.length; i++) {
      var k = norm(cands[i]);
      if (!k) continue;
      if (keys.has(k)) return keys.get(k);
      // "Zayn" matches "Zayn Hayes", like the Codex's own castOf prefix rule.
      for (var j = 0; j < CAST.length; j++) {
        var c = norm(CAST[j][0]);
        if (c.indexOf(k + " ") === 0 || k.indexOf(c + " ") === 0) return CAST[j][0];
      }
    }
    return null;
  }

  function mergeCast(CAST) {
    var list = (feed && feed.characters) || [];
    var keys = castIndex(CAST);
    var inCast = function (n) {
      return CAST.some(function (r) {
        return r[0] === n;
      });
    };
    // people staff added in the Codex come back from the archive too; the edit layer adds them
    var added = {};
    ((feed && feed.edits && feed.edits.newCast) || []).forEach(function (r) {
      if (r && r[0]) added[norm(r[0])] = r[0];
    });
    list.forEach(function (ch) {
      if (!ch || !ch.name) return;
      if (added[norm(ch.name)]) {
        nameMap[ch.name] = added[norm(ch.name)];
        if (ch.image) window.__codexPortrait[added[norm(ch.name)]] = ch.image;
        return;
      }
      var hit = null;
      if (Object.prototype.hasOwnProperty.call(ch, "codex")) {
        // The app's shared matcher already decided: a Codex name, or null = a new person.
        hit = ch.codex && inCast(ch.codex) ? ch.codex : null;
        if (!hit && ch.codex == null && keys.has(norm(ch.name))) hit = keys.get(norm(ch.name));
      } else {
        hit = findCast(CAST, keys, [ch.name].concat(ch.aliases || []));
      }
      if (hit) {
        nameMap[ch.name] = hit;
        if (ch.image && !window.__codexPortrait[hit]) window.__codexPortrait[hit] = ch.image;
        // Fill blanks only: the Codex text always wins when it has its own, except fields staff
        // locked on the archive card (edited in another style), which win everywhere.
        var row = CAST.find(function (r) {
          return r[0] === hit;
        });
        var lk = ch.locked || [];
        if (row && (lk.indexOf("realName") >= 0 || !row[1]) && ch.realName) row[1] = ch.realName;
        if (row && lk.indexOf("title") >= 0 && ch.title) row[2] = ch.title;
        if (row && (lk.indexOf("bloodline") >= 0 || !row[3]) && ch.bloodline) row[3] = ch.bloodline;
        if (row && lk.indexOf("text") >= 0 && ch.text) row[4] = ch.text;
        else if (row && !row[4] && ch.desc) row[4] = ch.desc;
        if (lk.indexOf("status") >= 0 && ch.status) window.__codexStatusOv[hit] = ch.status;
        return;
      }
      if (inCast(ch.name)) {
        nameMap[ch.name] = ch.name;
        return;
      }
      CAST.push([ch.name, ch.realName || "", ch.title || (ch.aliases || []).join(", "), ch.bloodline || "", ch.text || ch.desc || "", "others"]);
      if (ch.status) window.__codexStatusOv[ch.name] = ch.status;
      keys.set(norm(ch.name), ch.name);
      nameMap[ch.name] = ch.name;
      if (ch.image) window.__codexPortrait[ch.name] = ch.image;
      window.__codexAdded.cast.push(ch.name);
    });
  }

  /* Archive abilities are filed the Codex way: into the branch (and so the tier) they belong
     to; as a technique under the holder's ability family when the holders already own a family
     in that branch, otherwise as a new ability in the branch. */
  var BRANCH_RULES = [
    ["reality", /reality bend|reality warp/],
    ["domain", /domain expansion/],
    ["aether", /aether|soul layer|void eras/],
    ["time", /\btime\b|chrono|temporal|omen sight/],
    ["space", /portal|teleport|dimension|\brift|\bwarp|spatial|gladiokinesis/],
    ["mind", /mind|telepath|dream|nightmare|fear|illusion|memory|psych|hypno|empath/],
    ["curse", /curse|\bhex\b|malediction|\bdemonic\b/],
    ["chaos", /chaos|entropy|destructive/],
    ["order", /command|authority|\border\b|decree/],
    ["judgement", /judg|verdict/],
    ["blood", /blood|hemo|sanguin|vampir/],
    ["lightning", /lightning|electr|thunder|astrapo|volt|storm/],
    ["fire", /fire|flame|pyro|burn|blaze|inferno|ember|lava|magma|heat/],
    ["water", /water|hydro|ice\b|cryo|frost|snow|mist|tide|ocean|wave/],
    ["air", /wind|air\b|aero|gale|gust|breeze|tornado|cyclone|sky/],
    ["earth", /earth|stone|rock|geo|terra|metal|sand|crystal|quake/],
    ["light", /\blight\b|radian|holy|solar|lumin|photon/],
    ["shadow", /shadow|dark|umbra|night|gloom/],
    ["life", /heal|regenerat|nature|plant|flora|life|restor|vital|cure/],
    ["beast", /beast|dragon|wolf|animal|shape.?shift|feral|claw|serpent|bird|tiger|lion|hyena|snake/],
    ["venom", /venom|poison|toxic|acid/],
    ["resonance", /sound|sonic|resonan|voice|song|echo/],
    ["energy", /energy|\bki\b|chakra|aura|power surge|blast|omni.?ergon|omni.?argon/],
    ["arcane", /magic|arcane|spell|rune|sorcer|witch|mana|pact|enchant|summon|card magic|ancient art/],
    ["seal", /seal|talisman|binding|\bward\b|barrier|shield|force field/],
    ["tech", /tech|suit|cyber|serum|gadget|chip|robot|armou?r|drone|gun|errorcore|super soldier|vanguard.?x|sentinel frame/],
    ["blade", /sword|blade|katana|spear|bow|arrow|weapon|dagger|axe|scythe|whip/],
    ["assassin", /stealth|assassin|silent|infiltrat|poison dart|shadow step|overwatch|long.?range/],
    ["soldier", /soldier|combat|martial|strength|speed|agility|tactic|strateg|fight|marksman|leader|endurance|reflex|hand.to.hand|peak human/],
  ];
  var SUB_COLORS = {
    Fire: ["#FF7A1A", "#FFD45C"],
    Flame: ["#FF3B1F", "#FFB347"],
    "Blue flame": ["#4FA8FF", "#D6EDFF"],
    "Blood Curse": ["#E0263A", "#FF9AA6"],
    Demonic: ["#B03CFF", "#EBC4FF"],
  };
  function branchFor(BR, ab) {
    var text = (ab.name + " " + (ab.desc || "")).toLowerCase();
    var nameOnly = ab.name.toLowerCase();
    var idOf = function (id) {
      for (var i = 0; i < BR.length; i++) if (BR[i].id === id) return i;
      return -1;
    };
    // Exact universal branch decided by the shared ability-branch map first
    if (ab.branch) {
      var exact = idOf(ab.branch);
      if (exact >= 0) return exact;
    }
    if (ab.sector === "role" || (!ab.sector && (ab.tier === "Role" || ab.group === "role"))) {
      if (/\b(captain|leader|director|founder|support)\b/.test(text)) {
        var rc = idOf("role_command");
        if (rc >= 0) return rc;
      }
      if (/\b(main lead|main antagonist|antagonist)\b/.test(text)) {
        var rs = idOf("role_story");
        if (rs >= 0) return rs;
      }
      if (/\b(anti[- ]?villain|anti[- ]?hero)\b/.test(text)) {
        var ra = idOf("role_align");
        if (ra >= 0) return ra;
      }
      var rcb = idOf("role_combat");
      return rcb >= 0 ? rcb : idOf("soldier");
    }
    // the name decides first, then the description
    var pass = [nameOnly, text];
    for (var p = 0; p < pass.length; p++)
      for (var r = 0; r < BRANCH_RULES.length; r++)
        if (BRANCH_RULES[r][1].test(pass[p])) {
          var i = idOf(BRANCH_RULES[r][0]);
          if (i >= 0) return i;
        }
    if (ab.group === "beast") return idOf("beast");
    if (ab.group === "art") return idOf("blade");
    return -1;
  }
  window.__codexBranchOf = function (name) {
    var BR = window.__codexBRRef;
    if (!BR || !name) return null;
    var want = norm(String(name).replace(/\*$/, ""));
    if (!want) return null;
    for (var i = 0; i < BR.length; i++) {
      var br = BR[i];
      if (!br || !Array.isArray(br.g)) continue;
      for (var j = 0; j < br.g.length; j++) {
        var gr = br.g[j];
        if (!gr) continue;
        if (norm(String(gr.n).replace(/\*$/, "")) === want) {
          return { id: br.id, nm: br.nm, tier: br.tier, sub: gr.sub || "" };
        }
      }
    }
    return null;
  };
  function mergeAbilities(ctx) {
    var list = (feed && feed.abilities) || [];
    var hiddenList = (feed && feed.hiddenAbilities) || [];
    var BR = ctx.BR;
    window.__codexBRRef = BR;
    if (ctx.MOT) window.__codexMOT = ctx.MOT;
    if (!list.length && !hiddenList.length) return;
    list.forEach(function (ab) {
      if (!ab || !ab.emblemMot) return;
      var k = norm(ab.name);
      if (k) window.__codexEmblemOv[k] = ab.emblemMot;
      if (ab.key) {
        var k2 = norm(ab.key);
        if (k2) window.__codexEmblemOv[k2] = ab.emblemMot;
      }
    });
    var idOf = function (id) {
      for (var i = 0; i < BR.length; i++) if (BR[i].id === id) return i;
      return -1;
    };
    // 1. Remove admin-deleted abilities across all branches (keep empty branches so BR indices never shift).
    if (hiddenList.length) {
      var hiddenSet = new Set();
      hiddenList.forEach(function (hk) {
        var nh = norm(String(hk || "").replace(/\*$/, ""));
        if (nh) hiddenSet.add(nh);
      });
      if (hiddenSet.size) {
        BR.forEach(function (br) {
          if (!Array.isArray(br.g)) return;
          for (var gi = br.g.length - 1; gi >= 0; gi--) {
            var gr = br.g[gi];
            var gn = norm(String(gr && gr.n).replace(/\*$/, ""));
            if (hiddenSet.has(gn)) {
              br.g.splice(gi, 1);
              continue;
            }
            if (gr && Array.isArray(gr.k)) {
              gr.k = gr.k.filter(function (lf) {
                return !hiddenSet.has(norm(String(lf && lf.n).replace(/\*$/, "")));
              });
            }
          }
        });
      }
    }
    if (!list.length) return;
    // 2. Apply explicit admin branch/sub sorting to existing Codex entries before indexing.
    list.forEach(function (ab) {
      if (!ab || !ab.sorted || !ab.branch) return;
      var k = norm(ab.name);
      if (!k) return;
      var tb = idOf(ab.branch);
      if (tb < 0) return;
      var moved = null;
      for (var bi = 0; bi < BR.length; bi++) {
        var br = BR[bi];
        if (!Array.isArray(br.g)) continue;
        for (var gi = br.g.length - 1; gi >= 0; gi--) {
          var gr = br.g[gi];
          if (norm(String(gr && gr.n).replace(/\*$/, "")) === k) {
            if (!moved) {
              moved = gr;
              if (bi !== tb) br.g.splice(gi, 1);
            } else if (bi !== tb) {
              // Merge holders from duplicate copies and drop the stale copy
              moved.h = moved.h || [];
              (gr.h || []).forEach(function (h) {
                if (moved.h.indexOf(h) < 0) moved.h.push(h);
              });
              br.g.splice(gi, 1);
            }
          }
        }
      }
      if (moved) {
        if (ab.sub !== undefined) {
          if (ab.sub) {
            moved.sub = ab.sub;
            if (SUB_COLORS[ab.sub]) moved.gc = SUB_COLORS[ab.sub];
          } else {
            delete moved.sub;
            delete moved.gc;
          }
        }
        if (ab.desc) moved.d = ab.desc;
        var existsInTarget = BR[tb].g.some(function (g) {
          return norm(String(g && g.n).replace(/\*$/, "")) === k;
        });
        if (!existsInTarget) BR[tb].g.push(moved);
      }
    });
    var byGroupName = {};
    var have = new Set();
    BR.forEach(function (br) {
      br.g.forEach(function (gr) {
        var gn = norm(String(gr.n).replace(/\*$/, ""));
        have.add(gn);
        if (gn && !byGroupName[gn]) byGroupName[gn] = gr;
        (gr.k || []).forEach(function (lf) {
          have.add(norm(String(lf.n).replace(/\*$/, "")));
        });
      });
    });
    var leftover = [];
    var sorted = list.slice().sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name));
    });
    // Sync locked archive ability holders into existing Codex branch entries too.
    var lockedChars = ((feed && feed.characters) || []).filter(function (c) {
      return c && c.lockedAbilities && Array.isArray(c.abilities);
    });
    if (lockedChars.length) {
      var lockedSets = {};
      lockedChars.forEach(function (c) {
        var cx = nameMap[c.name] || c.name;
        var set = {};
        c.abilities.forEach(function (nm) {
          var ak = norm(nm);
          if (ak) set[ak] = 1;
        });
        lockedSets[cx] = set;
      });
      var lockedNames = Object.keys(lockedSets);
      BR.forEach(function (br) {
        br.g.forEach(function (gr) {
          var gn = norm(String(gr.n).replace(/\*$/, ""));
          gr.h = gr.h || [];
          lockedNames.forEach(function (cx) {
            var want = !!lockedSets[cx][gn];
            var idx = gr.h.indexOf(cx);
            if (want && idx < 0) gr.h.push(cx);
            else if (!want && idx >= 0) gr.h.splice(idx, 1);
          });
        });
      });
    }
    // Hydrate holders into Codex role entries (they ship with empty h:[] so canon ability lists stay pure).
    var byNormRole = {};
    BR.forEach(function (br) {
      if (br.tier !== "Roles") return;
      br.g.forEach(function (gr) {
        var rk = norm(String(gr.n).replace(/\*$/, ""));
        if (rk) byNormRole[rk] = gr;
      });
    });
    sorted.forEach(function (ab) {
      var k = norm(ab.name);
      if (!k) return;
      var holders = (ab.holders || [])
        .map(function (h) {
          return nameMap[h] || null;
        })
        .filter(Boolean);
      holders = holders.filter(function (h, i) {
        return holders.indexOf(h) === i;
      });
      // Fold aliases directly into their canonical Codex group (e.g. Omni Argon -> Omni-Ergon)
      if (ab.canonicalName && !ab.sorted) {
        var target = byGroupName[norm(ab.canonicalName)];
        if (target) {
          target.h = target.h || [];
          holders.forEach(function (h) {
            if (target.h.indexOf(h) < 0) target.h.push(h);
          });
          return;
        }
      }
      if (byNormRole[k] && holders.length) {
        var rh = byNormRole[k];
        rh.h = rh.h || [];
        holders.forEach(function (cx) {
          if (rh.h.indexOf(cx) < 0) rh.h.push(cx);
        });
      }
      if (have.has(k)) return;
      have.add(k);
      var desc = ab.desc || "Recorded in the archive.";
      var b = branchFor(BR, ab);
      var extraOpts = { src: "archive" };
      if (ab.sub) {
        extraOpts.sub = ab.sub;
        if (SUB_COLORS[ab.sub]) extraOpts.gc = SUB_COLORS[ab.sub];
      }
      window.__codexAdded.abilities.push(ab.name);
      if (b < 0) {
        leftover.push(ctx.G(ab.name, desc, holders, null, extraOpts));
        return;
      }
      BR[b].g.push(ctx.G(ab.name, desc, holders, null, extraOpts));
      window.__codexAdded.placed = (window.__codexAdded.placed || 0) + 1;
      // Cross-list multi-branch entries (e.g. Ethereal Splicing -> Aether & Space, Long-Range Overwatch -> Soldier Arts)
      if (!ab.sorted && Array.isArray(ab.secondaryBranches) && ab.secondaryBranches.length) {
        ab.secondaryBranches.forEach(function (secId) {
          var sb = idOf(secId);
          if (sb < 0 || sb === b) return;
          var dup = BR[sb].g.some(function (gr) {
            return norm(String(gr.n).replace(/\*$/, "")) === k;
          });
          if (dup) return;
          var note =
            ab.name === "Manipulation" && secId === "soldier"
              ? "Skill variant: trained human psychology and mind games (cross-listed with Mind and Dream magic)."
              : secId === "soldier" && /overwatch|long.?range/i.test(ab.name)
                ? "Soldier Arts counterpart: long-range tactical overwatch techniques (cross-listed with Assassin Arts)."
                : desc + " (Also classified under " + BR[b].nm + ".)";
          BR[sb].g.push(
            ctx.G(ab.name, note, holders, null, {
              src: "archive",
              sub: "Cross-listed · " + BR[b].nm,
            }),
          );
        });
      }
    });
    if (!leftover.length) return;
    try {
      ctx.GLY.archive = ctx.GLY.seal || ctx.GLY.arcane;
      if (ctx.DEF) ctx.DEF.archive = ["star4", "orb", "talisman"];
    } catch (e) {}
    BR.push({
      id: "archive",
      nm: "From the Archive",
      tier: "Skills",
      c1: "#93B6FF",
      c2: "#DCE7FF",
      bl: "Archive abilities that fit no Codex branch yet. Codex entries always take priority.",
      x: [],
      g: leftover,
    });
  }

  function seriesKey(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/^the\s+/, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  function findFeedSeries(list, seriesName) {
    var want = seriesKey(seriesName);
    if (!want) return null;
    return (
      list.find(function (x) {
        if (!x || !x.title) return false;
        if (seriesKey(x.title) === want) return true;
        if (Array.isArray(x.aka)) {
          return x.aka.some(function (a) {
            return seriesKey(a) === want;
          });
        }
        return false;
      }) || null
    );
  }
  function mergeSeries(SER0) {
    var list = (feed && feed.series) || [];
    list.forEach(function (sr) {
      if (!sr || !sr.title) return;
      var want = seriesKey(sr.title);
      var hit = SER0.find(function (x) {
        var keys = [x.name, x.id].concat(Array.isArray(x.aka) ? x.aka : []);
        return keys.some(function (k) {
          return seriesKey(k) === want;
        });
      });
      var names = sr.seasons || [];
      if (hit) {
        // Sync archive season titles and blurb into the Codex series when non-empty.
        if (sr.desc && !hit.blurb) hit.blurb = sr.desc;
        names.forEach(function (nm, i) {
          var s = hit.seasons[i];
          if (s) {
            if (nm) s.name = nm;
          } else hit.seasons.push({ n: i + 1, name: nm || "" });
        });
        return;
      }
      SER0.push({
        id: "app-" + want.replace(/ /g, "-"),
        name: sr.title,
        blurb: sr.desc || "A series recorded in the archive.",
        seasons: names.map(function (nm, i) {
          return { n: i + 1, name: nm || "" };
        }),
      });
      window.__codexAdded.series = (window.__codexAdded.series || []).concat(sr.title);
    });
  }
  /* Archive members of a series or season (series_characters + dossier roster), as Codex cast names. */
  window.__codexSeriesMembers = function (seriesName, seasonNum) {
    var list = (feed && feed.series) || [];
    var sr = findFeedSeries(list, seriesName);
    if (!sr) return [];
    var raw =
      seasonNum === undefined || seasonNum === null
        ? sr.members || []
        : (sr.seasonMembers && sr.seasonMembers[String(seasonNum)]) || [];
    return raw.map(function (n) {
      return nameMap[n] || n;
    });
  };
  window.__codexSeasonExcluded = function (seriesName, seasonNum) {
    if (seasonNum === undefined || seasonNum === null) return [];
    var list = (feed && feed.series) || [];
    var sr = findFeedSeries(list, seriesName);
    var raw = (sr && sr.seasonExcluded && sr.seasonExcluded[String(seasonNum)]) || [];
    return raw.map(function (n) {
      return nameMap[n] || n;
    });
  };
  /* Shared story edits (app_settings codex_edits) replace this device's copy before the Codex
     reads its saved state, so every viewer sees the same Chronicle, deaths, rosters and people.
     Ability drafts and reader preferences stay on the device. */
  var SHARED_EDIT_KEYS = ["cast", "newCast", "ev", "newEv", "delEv", "evSer", "deaths", "returns", "series", "roster", "orgs", "cn", "q", "journey"];
  (function adoptSharedEdits() {
    if (!feed || !feed.edits || typeof feed.edits !== "object") return;
    try {
      var raw = window.localStorage.getItem("scu-codex-v1");
      var st = raw ? JSON.parse(raw) : {};
      if (!st || typeof st !== "object") st = {};
      var ed = st.ed && typeof st.ed === "object" ? st.ed : {};
      SHARED_EDIT_KEYS.forEach(function (k) {
        if (Object.prototype.hasOwnProperty.call(feed.edits, k)) ed[k] = feed.edits[k];
        else delete ed[k];
      });
      if (feed.edits.journey && typeof feed.edits.journey === "object") {
        st.journey = feed.edits.journey;
      } else {
        delete st.journey;
      }
      st.ed = ed;
      window.localStorage.setItem("scu-codex-v1", JSON.stringify(st));
    } catch (e) {}
  })();
  /* Whole-story status staff locked on an archive card (edited in another style) wins here too. */
  window.__codexStatusOv = {};

  /* Archive timeline events the Chronicle lacks: placed in the era their era/series names, or in
     a "From the archive" era when neither matches (nothing is guessed). */
  function mergeEvents(ctx) {
    var list = (feed && feed.events) || [];
    if (!list.length) return;
    var EV = ctx.EV, ERAS = ctx.ERAS;
    var have = new Set(EV.map(function (e) {
      return norm(e.t);
    }));
    var eraFor = function (ev) {
      var a = norm(ev.era), s = norm(ev.series);
      for (var i = 0; i < ERAS.length; i++) {
        var id = norm(ERAS[i].id), nm = norm(ERAS[i].name);
        if (a && (a === id || a === nm)) return ERAS[i].id;
      }
      if (/\bredline\b/.test(s) || /\bredline\b/.test(a)) return "redline";
      if (/between worlds/.test(s) || /between worlds/.test(a)) return "between";
      if (/^sentinels\b/.test(s) || /^sentinels\b/.test(a)) return "sentinels";
      return "archive";
    };
    list.forEach(function (ev) {
      if (!ev || !ev.title || have.has(norm(ev.title))) return;
      have.add(norm(ev.title));
      var era = eraFor(ev);
      if (era === "archive" && !ERAS.some(function (e) { return e.id === "archive"; }))
        ERAS.push({ id: "archive", name: "From the archive", span: "Recorded in the archive", color: "--e-modern", intro: "Events recorded in the archive that the Chronicle does not place yet." });
      var row = { e: era, y: ev.era || ev.series || "", t: ev.title, x: ev.desc || "Recorded in the archive.", w: [], s: "u", src: "archive" };
      var last = -1;
      for (var i = 0; i < EV.length; i++) if (EV[i].e === era) last = i;
      if (last < 0) EV.push(row);
      else EV.splice(last + 1, 0, row);
      window.__codexAdded.events = (window.__codexAdded.events || 0) + 1;
    });
  }

  /* Merge archive organizations/clans/bloodlines/factions into Codex ORGS(). */
  window.__codexMergeOrgs = function (baseList) {
    var f = window.__codexFeed || feed;
    var groups = (f && f.groups) || [];
    var out = (baseList || []).map(function (o) {
      return Object.assign({}, o, { aka: Array.isArray(o.aka) ? o.aka.slice() : [] });
    });
    if (!groups.length) return out;
    var orgKey = function (s) {
      return String(s || "")
        .toLowerCase()
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/^the\s+/, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    };
    var mergeAka = function (base, extra, currentName) {
      var seen = {};
      var curK = orgKey(currentName);
      var res = [];
      (base || []).concat(extra || []).forEach(function (item) {
        var t = String(item || "").trim();
        var k = orgKey(t);
        if (!t || !k || k === curK || seen[k]) return;
        seen[k] = 1;
        res.push(t);
      });
      return res;
    };
    var toCodexKind = function (k) {
      k = String(k || "").toLowerCase();
      if (k === "bloodline") return "bloodline";
      if (k === "clan") return "clan";
      if (k === "faction") return "faction";
      if (k === "cult") return "cult";
      return "org";
    };
    groups.forEach(function (g) {
      if (!g || !g.name) return;
      var keys = [g.name].concat(g.aka || []).map(orgKey).filter(Boolean);
      var hit = out.find(function (o) {
        var oks = [o.name, o.id].concat(o.aka || []).map(orgKey).filter(Boolean);
        return keys.some(function (k) {
          return oks.indexOf(k) >= 0;
        });
      });
      var lk = g.locked || [];
      if (hit) {
        if (lk.indexOf("name") >= 0 && orgKey(g.name) !== orgKey(hit.name)) {
          var prevName = hit.name;
          hit.name = g.name;
          hit.aka = mergeAka(hit.aka, [prevName].concat(g.aka || []), hit.name);
        } else if (Array.isArray(g.aka) && g.aka.length) {
          hit.aka =
            lk.indexOf("aka") >= 0
              ? mergeAka(g.aka, [], hit.name)
              : mergeAka(hit.aka, g.aka, hit.name);
        }
        if (g.desc && (lk.indexOf("desc") >= 0 || !hit.desc)) hit.desc = g.desc;
        if (g.status && (lk.indexOf("status") >= 0 || !hit.status)) hit.status = g.status;
        return;
      }
      out.push({
        id: "arch-" + orgKey(g.name).replace(/ /g, "-"),
        name: g.name,
        kind: toCodexKind(g.kind),
        aka: mergeAka(g.aka || [], [], g.name),
        house: "",
        desc: g.desc || "",
        status: g.status || "",
      });
    });
    return out;
  };

  window.__codexHook = function (stage, ctx) {
    if (!feed) return;
    try {
      if (stage === "cast") mergeCast(ctx.CAST);
      else if (stage === "abilities") mergeAbilities(ctx);
      else if (stage === "series") mergeSeries(ctx.SER0);
      else if (stage === "events") mergeEvents(ctx);
    } catch (e) {
      if (window.console) console.warn("[codex] merge skipped", e);
    }
  };
})();
