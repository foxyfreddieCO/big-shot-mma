/*
 * BIG SHOT MMA — EXTRA GAME MODES HUB & ARCADE MODES
 * Hub for:
 *   1. PRIDE Grand Prix (4-Fight Wheel Tournament -> launches grandprix-mode.js)
 *   2. Endless Survival (Infinite Gauntlet + Roguelite Intermission Perks + Persistent Damage)
 *   3. One-Shot KO (Sudden Death — Any Clean Power Strike Drops Anyone!)
 *   4. Kicks Only (Pure Kickboxing — 40% Faster Kicks, Boosted Impact, No Punch Damage)
 *   5. Boss Rush: 5 Legends (5 Iconic Bosses Across 5 Arenas!)
 */
(function () {
  "use strict";

  var RECORDS_KEY = "bsmma_extra_modes_v1";

  var P2_TO_P1_ID = {
    3: 3, 4: 4, 5: 5, 6: 6, 9: 7, 11: 2, 13: 8, 14: 9, 15: 10, 16: 11,
    17: 12, 18: 13, 19: 1, 20: 15, 23: 14, 24: 17, 27: 18, 28: 20, 29: 19, 30: 21
  };

  var BOSS_LADDER = [
    { num: 1, oppId: 3,  fallbackName: "CLUBBER PAYNE",  title: "BACKYARD BRAWLER",  venue: "streetbeefs", diff: 2, oppHp: 90  },
    { num: 2, oppId: 27, fallbackName: "AKIRA HARADA",   title: "SAITAMA STRIKER",   venue: "pride",       diff: 2, oppHp: 98  },
    { num: 3, oppId: 17, fallbackName: "GERARD STEELE",  title: "IRON KNOCKOUT",     venue: "vegas",       diff: 3, oppHp: 106 },
    { num: 4, oppId: 29, fallbackName: "JERMAIN CARLO",  title: "COLOSSEUM TITAN",   venue: "colosseum",   diff: 3, oppHp: 114 },
    { num: 5, oppId: 30, fallbackName: "EARNIE YOUNG",   title: "THE MMA GOAT",      venue: "whitehouse",  diff: 3, oppHp: 125 }
  ];

  var SURVIVAL_PERKS = [
    {
      id: "cutman",
      name: "CUTMAN STITCH",
      tag: "RECOVERY",
      color: "#3ee87a",
      desc: "HEAL +20 HP & CLEAN FACIAL DAMAGE"
    },
    {
      id: "adrenaline",
      name: "ADRENALINE SHOT",
      tag: "OFFENSE",
      color: "#ff4b64",
      desc: "+22% PUNCH & KICK POWER NEXT FIGHT"
    },
    {
      id: "ironchin",
      name: "IRON CHIN",
      tag: "DEFENSE",
      color: "#ffc92b",
      desc: "+4 CHIN & STUN RESIST NEXT FIGHT"
    },
    {
      id: "lightning",
      name: "LIGHTNING LEGS",
      tag: "SPEED",
      color: "#38bdf8",
      desc: "30% FASTER KICKS + 15% KICK PWR"
    },
    {
      id: "secondwind",
      name: "SECOND WIND",
      tag: "RARE HEAL",
      color: "#a78bfa",
      desc: "RESTORE HP TO 92% FULL!"
    }
  ];

  var st = {
    screen: "hub",       // "hub" | "setup" | "intermission" | "bossladder" | "result"
    mode: null,          // "survival" | "oneshot" | "kicksonly" | "bossrush"
    p1Idx: 0,
    sparOppIdx: 0,
    venueIdx: 1,         // UFC Octagon default
    diff: 2,
    active: false,
    p1Fighter: null,
    baseMaxHp: 75,
    currentHp: 75,
    p1PunchAccum: 0,
    wave: 1,             // 1-indexed wave/streak counter
    bossIdx: 0,          // 0..4 for Boss Rush
    wins: 0,
    kos: 0,
    defeatedIds: [],
    currentOpp: null,
    nextPerk: null,      // active perk for the upcoming survival wave
    perkChoices: [],
    lastResult: null,
    startTimeMs: 0
  };

  function loadRecords() {
    var def = { survivalBest: 0, oneshotBest: 0, kicksonlyBest: 0, boxingBest: 0, ironmanBest: 0, turboBest: 0, bossClears: 0 };
    try {
      var raw = localStorage.getItem(RECORDS_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") {
          return Object.assign(def, d);
        }
      }
    } catch (e) {}
    return def;
  }

  function saveRecords(patch) {
    var cur = loadRecords();
    Object.keys(patch || {}).forEach(function (k) {
      if (patch[k] > (cur[k] || 0)) cur[k] = patch[k];
    });
    try { localStorage.setItem(RECORDS_KEY, JSON.stringify(cur)); } catch (e) {}
    return cur;
  }

  function getGpWinsCount() {
    try {
      var raw = localStorage.getItem("bsmma_gp_wins_v1");
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p.titles === "number") return p.titles;
      }
    } catch (e) {}
    return 0;
  }

  function playUiClick() {
    try {
      var HX = window.__SB_HX__;
      var Script = HX && HX["com.stencyl.behavior.Script"];
      if (Script) Script.playSound(Script.getSound(214));
    } catch (e) {}
  }

  function getP1Roster() { return (typeof window.getP1Roster === "function") ? window.getP1Roster() : []; }
  function getP2Roster() { return (typeof window.getP2Roster === "function") ? window.getP2Roster() : []; }
  function getVenues()   { return (typeof window.getVenuesList === "function") ? window.getVenuesList() : []; }
  function getPortrait(f, prefix) {
    if (typeof window.getFighterPortraitUrl === "function") return window.getFighterPortraitUrl(f, prefix);
    return "./assets/portraits/" + prefix + "_" + (f ? f.id : 1) + ".png";
  }
  function getArrowSrc() {
    var rel = "./assets/ui_arrow_left.png";
    if (window.__OFFLINE_DATA_URIS__ && window.__OFFLINE_DATA_URIS__[rel]) return window.__OFFLINE_DATA_URIS__[rel];
    return rel + "?v=" + (window.__ASSET_VER__ || "24");
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  function pxSpan(text, fontId, scale, color, maxWidth, align) {
    var colAttr = color ? (' data-color="' + color + '"') : "";
    var maxAttr = maxWidth ? (' data-maxw="' + maxWidth + '"') : "";
    var alignAttr = align ? (' data-align="' + align + '"') : "";
    var safe = String(text || "").replace(/"/g, "&quot;");
    return '<span class="px-txt" data-font="' + (fontId || "80") + '" data-scale="' + (scale || 0.62) + '" data-text="' + safe + '"' + colAttr + maxAttr + alignAttr + '></span>';
  }

  function scaleExtraModesStage(root) {
    var modal = root || getModalEl();
    if (!modal) return;
    var scr = modal.querySelector(".em-screen");
    if (!scr) return;
    var vw = window.innerWidth || 1024;
    var vh = window.innerHeight || 576;
    var s = Math.min(vw / 1024, vh / 576);
    scr.style.transform = "scale(" + s.toFixed(4) + ")";
  }
  window.addEventListener("resize", function () {
    if (window.__MODES_HUB_OPEN__) scaleExtraModesStage();
  });

  function hydrateFonts(root) {
    if (!root || typeof window.renderBitmapText !== "function") return;
    root.querySelectorAll(".px-txt[data-text]").forEach(function (el) {
      var col = el.getAttribute("data-color");
      var mw = parseFloat(el.getAttribute("data-maxw") || "0");
      var al = el.getAttribute("data-align") || "left";
      var opts = {};
      if (col) opts.color = col;
      if (mw > 0) opts.maxWidth = mw;
      if (al) opts.align = al;
      window.renderBitmapText(
        el,
        el.getAttribute("data-text") || "",
        el.getAttribute("data-font") || "80",
        parseFloat(el.getAttribute("data-scale") || "0.62"),
        opts
      );
    });
    scaleExtraModesStage(root);
  }

  function getBaseFighterHp(fighter) {
    var base = 75;
    try {
      var cf = window.__CUSTOM_FIGHTERS__;
      if (cf && fighter) {
        if (fighter.id >= 100 && Array.isArray(cf.custom)) {
          for (var i = 0; i < cf.custom.length; i++) {
            if (Number(cf.custom[i].id) === Number(fighter.id) && cf.custom[i].maxHp >= 30) {
              return Math.round(cf.custom[i].maxHp);
            }
          }
        } else if (cf.overrides && cf.overrides.p1 && cf.overrides.p1[String(fighter.id)]) {
          var ov = cf.overrides.p1[String(fighter.id)];
          if (typeof ov.maxHp === "number" && ov.maxHp >= 30) return Math.round(ov.maxHp);
        }
      }
    } catch (e) {}
    return base;
  }

  function isSameIdentity(p1, p2) {
    if (!p1 || !p2) return false;
    if (p1.id >= 100 || p2.id >= 100) return Number(p1.id) === Number(p2.id);
    if (P2_TO_P1_ID[p2.id] && Number(P2_TO_P1_ID[p2.id]) === Number(p1.id)) return true;
    return String(p1.name || "").toUpperCase() === String(p2.name || "").toUpperCase();
  }

  function pickNextOpponent() {
    var p2List = getP2Roster();
    var pool = p2List.filter(function (c) {
      return c && !isSameIdentity(st.p1Fighter, c) && st.defeatedIds.indexOf(c.id) === -1;
    });
    if (!pool.length) {
      st.defeatedIds = [];
      pool = p2List.filter(function (c) { return c && !isSameIdentity(st.p1Fighter, c); });
    }
    if (!pool.length) pool = p2List.slice();
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function findP2ById(id, fallbackName) {
    var p2List = getP2Roster();
    for (var i = 0; i < p2List.length; i++) {
      if (Number(p2List[i].id) === Number(id)) return p2List[i];
    }
    return { id: id, name: fallbackName || ("FIGHTER " + id) };
  }

  function getModalEl() {
    return document.getElementById("mma-modes-menu");
  }

  // ==================== SCREEN 1: GAME MODES HUB ====================
  function renderModesHub() {
    st.screen = "hub";
    st.active = false;
    var modal = getModalEl();
    if (!modal) return;

    var rec = loadRecords();
    var gpTitles = getGpWinsCount();

    var modes = [
      {
        id: "grandprix",
        name: "PRIDE GRAND PRIX",
        badge: "4-FIGHT TOURNAMENT",
        accent: "#ffc92b",
        desc: "SPIN THE OPPONENT WHEEL! HP, STATS & FACE DAMAGE CARRY OVER VS FRESH FOES!",
        stat: "TITLES WON: " + gpTitles
      },
      {
        id: "survival",
        name: "ENDLESS SURVIVAL",
        badge: "ROGUELITE GAUNTLET",
        accent: "#3ee87a",
        desc: "INFINITE WAVES WITH CARRIED HP & PERKS EVERY WIN! BOSS WAVE EVERY 3 FIGHTS!",
        stat: "BEST STREAK: " + rec.survivalBest
      },
      {
        id: "oneshot",
        name: "ONE-SHOT KO",
        badge: "SUDDEN DEATH",
        accent: "#ff2947",
        desc: "GLASS CANNON CHAOS! ANY CLEAN CROSS, UPPERCUT OR HEAD KICK DROPS ANYONE!",
        stat: "BEST STREAK: " + rec.oneshotBest
      },
      {
        id: "kicksonly",
        name: "KICKS ONLY",
        badge: "KICKBOXING",
        accent: "#38bdf8",
        desc: "NO PUNCH DAMAGE! 40% FASTER KICKS, BOOSTED IMPACT & AGGRESSIVE KICK AI!",
        stat: "BEST STREAK: " + rec.kicksonlyBest
      },
      {
        id: "boxing",
        name: "CLASSIC BOXING",
        badge: "PUNCHES ONLY",
        accent: "#ef4444",
        desc: "SWEET SCIENCE! ORIGINAL BOXING GLOVES, BOXING RING ON ANY ARENA, PUNCHES ONLY!",
        stat: "BEST STREAK: " + (rec.boxingBest || 0)
      },
      {
        id: "ironman",
        name: "IRONMAN WAR",
        badge: "150 HP SLUGFEST",
        accent: "#cbd5e1",
        desc: "DOUBLE HEALTH (150 HP) & +3 IRON CHIN FOR BOTH FIGHTERS! EPIC CHAMPIONSHIP WARS!",
        stat: "BEST STREAK: " + (rec.ironmanBest || 0)
      },
      {
        id: "turbo",
        name: "TURBO HYPER",
        badge: "HIGH OCTANE",
        accent: "#c084fc",
        desc: "45% FASTER KICKS, +35% STRIKE POWER FOR BOTH FIGHTERS & NON-STOP ARCADE CHAOS!",
        stat: "BEST STREAK: " + (rec.turboBest || 0)
      },
      {
        id: "sparring",
        name: "SPARRING LAB",
        badge: "PRACTICE MODE",
        accent: "#14b8a6",
        desc: "INFINITE HP & TIMER! PICK ANY PARTNER TO PRACTICE COUNTERS, HEAD KICKS & COMBOS!",
        stat: "LIVE TELEMETRY HUD"
      },
      {
        id: "bossrush",
        name: "BOSS RUSH: 5 LEGENDS",
        badge: "CHAMPIONSHIP LADDER",
        accent: "#f97316",
        desc: "DEFEAT 5 ICONIC BOSS LEGENDS BACK-TO-BACK ACROSS 5 FAMOUS ARENAS!",
        stat: "CLEARS: " + rec.bossClears
      }
    ];

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' +
            pxSpan("EXTRA GAME MODES", "140", 0.34, "#ffc92b") +
          '</div>' +
          '<div style="display:flex;gap:10px;align-items:center;">' +
            '<button id="em-hub-trophies" class="bsb-btn gold-btn" type="button">' +
              pxSpan("TROPHIES", "80", 0.66) +
            '</button>' +
            '<button id="em-hub-back" class="bsb-btn blue-btn" type="button">' +
              pxSpan("BACK", "80", 0.72) +
            '</button>' +
          '</div>' +
        '</div>' +

        '<div class="em-hub-grid">' +
          modes.map(function (m, idx) {
            return (
              '<button type="button" class="em-mode-card" data-mode="' + m.id + '" style="border-color:' + m.accent + ';">' +
                '<div class="em-card-head">' +
                  pxSpan(m.name, "80", idx === 0 ? 0.74 : 0.66, m.accent) +
                  '<span class="em-card-badge" style="border-color:' + m.accent + ';">' + pxSpan(m.badge, "80", 0.44, "#ffffff") + '</span>' +
                '</div>' +
                '<div class="em-card-desc">' + pxSpan(m.desc, "80", 0.46, "#e6f1ff", idx === 0 ? 920 : 445) + '</div>' +
                '<div class="em-card-foot">' +
                  '<span class="em-card-stat">' + pxSpan(m.stat, "80", 0.48, m.accent) + '</span>' +
                  '<span class="em-card-play">' + pxSpan("PLAY >", "80", 0.54, "#ffffff") + '</span>' +
                '</div>' +
              '</button>'
            );
          }).join("") +
        '</div>' +

        '<div class="bsb-footer">' +
          pxSpan("ALL MODES SUPPORT CUSTOM FIGHTERS & TRACK YOUR BEST RECORDS!", "80", 0.54, "#93c5fd") +
        '</div>' +
      '</div>';

    hydrateFonts(modal);

    document.getElementById("em-hub-back").onclick = function () {
      playUiClick();
      window.closeModesHub();
    };
    var trophyBtn = document.getElementById("em-hub-trophies");
    if (trophyBtn) {
      trophyBtn.onclick = function () {
        playUiClick();
        renderTrophiesScreen();
      };
    }

    modal.querySelectorAll(".em-mode-card").forEach(function (card) {
      card.onclick = function () {
        var mid = card.getAttribute("data-mode");
        playUiClick();
        if (mid === "grandprix") {
          modal.style.display = "none";
          window.__MODES_HUB_OPEN__ = false;
          if (typeof window.openGrandPrixMode === "function") {
            window.openGrandPrixMode();
          }
          return;
        }
        st.mode = mid;
        renderModeSetupScreen();
      };
    });
  }

  // ==================== SCREEN 2: FIGHTER SETUP FOR SELECTED MODE ====================
  function getModeMeta(modeId) {
    if (modeId === "survival") return {
      title: "ENDLESS SURVIVAL",
      accent: "#3ee87a",
      cta: "START SURVIVAL!",
      showVenue: true,
      showDiff: true,
      rules: [
        "HP & FACIAL DAMAGE CARRY OVER BETWEEN WAVES",
        "CHOOSE 1 OF 3 PERKS AFTER EVERY VICTORY",
        "BOSS FIGHT EVERY 3RD WAVE — HOW FAR CAN YOU GO?"
      ]
    };
    if (modeId === "oneshot") return {
      title: "ONE-SHOT KO",
      accent: "#ff2947",
      cta: "ENTER SUDDEN DEATH!",
      showVenue: true,
      showDiff: true,
      rules: [
        "ANY CLEAN CROSS, UPPERCUT OR HEAD KICK = INSTANT DROP!",
        "BOTH YOU AND THE CPU CAN BE ONE-SHOTTED!",
        "BLOCK SMART & TIME YOUR COUNTERS TO BUILD A STREAK!"
      ]
    };
    if (modeId === "kicksonly") return {
      title: "KICKS ONLY",
      accent: "#38bdf8",
      cta: "START KICKBOXING!",
      showVenue: true,
      showDiff: true,
      rules: [
        "PUNCHES DEAL ZERO DAMAGE — KICKS ONLY!",
        "40% FASTER KICK COOLDOWNS & +35% KICK POWER!",
        "CPU THROWS NON-STOP LOW & HEAD KICKS!"
      ]
    };
    if (modeId === "boxing") return {
      title: "CLASSIC BOXING",
      accent: "#ef4444",
      cta: "STEP INTO THE RING!",
      showVenue: true,
      showDiff: true,
      rules: [
        "PURE BOXING — KICKS DISABLED FOR BOTH FIGHTERS!",
        "SWAPS ANY ARENA TO A CLASSIC RED/WHITE/BLUE BOXING RING!",
        "BOTH FIGHTERS LACE UP ORIGINAL BIG SHOT BOXING GLOVES!"
      ]
    };
    if (modeId === "ironman") return {
      title: "IRONMAN WAR",
      accent: "#cbd5e1",
      cta: "START THE WAR!",
      showVenue: true,
      showDiff: true,
      rules: [
        "BOTH FIGHTERS START WITH 150 HP (DOUBLE DURABILITY!)",
        "+3 IRON CHIN FOR BOTH FIGHTERS — NO EASY KNOCKOUTS!",
        "TEST YOUR CARDIO, COMBOS & COUNTERS IN A REAL SLUGFEST!"
      ]
    };
    if (modeId === "turbo") return {
      title: "TURBO HYPER",
      accent: "#c084fc",
      cta: "UNLEASH TURBO!",
      showVenue: true,
      showDiff: true,
      rules: [
        "45% FASTER KICK COOLDOWNS & +35% POWER FOR BOTH FIGHTERS!",
        "NON-STOP HIGH-OCTANE EXCHANGES & MASSIVE COMBOS!",
        "FASTEST ARCADE CHAOS IN BIG SHOT MMA — BUILD A STREAK!"
      ]
    };
    if (modeId === "sparring") return {
      title: "SPARRING LAB",
      accent: "#14b8a6",
      cta: "ENTER THE LAB!",
      showVenue: true,
      showDiff: true,
      rules: [
        "INFINITE HP (AUTO-REGENS) & INFINITE CLOCK — ZERO KNOCKOUTS!",
        "LIVE TELEMETRY BAR: LAST HIT DMG, MAX COMBO, COUNTERS & KICKS!",
        "BLOCK THEN STRIKE WITHIN 650MS TO PRACTICE COUNTER-STRIKES!"
      ]
    };
    return {
      title: "BOSS RUSH: 5 LEGENDS",
      accent: "#f97316",
      cta: "CHALLENGE BOSS 1!",
      showVenue: false,
      showDiff: false,
      rules: [
        "FIGHT 5 ICONIC LEGENDS ACROSS 5 FAMOUS VENUES",
        "EACH BOSS HAS BOOSTED HP & ESCALATING AI",
        "FULL HEAL BETWEEN BOSSES — WIN ALL 5 TO CONQUER!"
      ]
    };
  }

  function renderModeSetupScreen() {
    st.screen = "setup";
    var modal = getModalEl();
    if (!modal) return;
    var p1Roster = getP1Roster();
    if (!p1Roster.length) return;
    if (st.p1Idx < 0 || st.p1Idx >= p1Roster.length) st.p1Idx = 0;
    var f = p1Roster[st.p1Idx];
    var venues = getVenues();
    if (st.venueIdx < 0 || st.venueIdx >= venues.length) st.venueIdx = 0;
    var v = venues[st.venueIdx];
    var meta = getModeMeta(st.mode);
    var arrowSrc = getArrowSrc();

    var rightContent = "";
    var showVenuePicker = meta.showVenue !== false && st.mode !== "bossrush";
    if (st.mode === "bossrush") {
      rightContent =
        '<div class="em-boss-preview-list">' +
          BOSS_LADDER.map(function (b) {
            var opp = findP2ById(b.oppId, b.fallbackName);
            return (
              '<div class="em-boss-mini-row">' +
                '<img class="px-img" src="' + getPortrait(opp, "p2") + '" alt="' + opp.name + '" />' +
                '<div class="em-boss-mini-info">' +
                  pxSpan("BOSS " + b.num + ": " + opp.name, "80", 0.44, "#ffc92b") +
                  pxSpan(b.title + " · " + b.venue.toUpperCase() + " · " + b.oppHp + " HP", "80", 0.36, "#cbd5e1") +
                '</div>' +
              '</div>'
            );
          }).join("") +
        '</div>';
    } else if (showVenuePicker) {
      rightContent =
        '<div class="gp-top-controls">' +
          '<div class="gp-venue-box">' +
            '<div class="bsb-venue-picker-row">' +
              '<button id="em-venue-prev" class="bsb-arrow-btn sm-arrow left" type="button"><img class="px-img" src="' + arrowSrc + '" alt="Prev" /></button>' +
              '<div id="em-venue-stage" class="bsb-venue-stage">' +
                '<img id="em-venue-img" class="px-img" src="' + v.img + '" alt="' + v.name + '" />' +
                '<div class="bsb-venue-bar"><span id="em-venue-name">' + pxSpan(v.name, "80", 0.48) + '</span></div>' +
              '</div>' +
              '<button id="em-venue-next" class="bsb-arrow-btn sm-arrow right" type="button"><img class="px-img" src="' + arrowSrc + '" alt="Next" /></button>' +
            '</div>' +
          '</div>' +
          '<div class="gp-diff-box">' +
            pxSpan("CPU LEVEL", "80", 0.50) +
            '<div class="bsb-diff-row">' +
              '<button class="bsb-btn blue-btn bsb-diff-btn em-diff-btn' + (st.diff === 1 ? ' active' : '') + '" data-diff="1" type="button">' + pxSpan("EASY", "80", 0.48) + '</button>' +
              '<button class="bsb-btn blue-btn bsb-diff-btn em-diff-btn' + (st.diff === 2 ? ' active' : '') + '" data-diff="2" type="button">' + pxSpan("PRO", "80", 0.48) + '</button>' +
              '<button class="bsb-btn blue-btn bsb-diff-btn em-diff-btn' + (st.diff === 3 ? ' active' : '') + '" data-diff="3" type="button">' + pxSpan("CHAMP", "80", 0.48) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="em-rules-box" style="border-color:' + meta.accent + ';">' +
          meta.rules.map(function (r) {
            return '<div class="em-rule-line">' + pxSpan("* " + r, "80", 0.50, "#ffffff", 415) + '</div>';
          }).join("") +
        '</div>';
    } else {
      rightContent =
        '<div class="gp-top-controls">' +
          '<div class="gp-diff-box">' +
            pxSpan("CPU LEVEL", "80", 0.50) +
            '<div class="bsb-diff-row">' +
              '<button class="bsb-btn blue-btn bsb-diff-btn em-diff-btn' + (st.diff === 1 ? ' active' : '') + '" data-diff="1" type="button">' + pxSpan("EASY", "80", 0.48) + '</button>' +
              '<button class="bsb-btn blue-btn bsb-diff-btn em-diff-btn' + (st.diff === 2 ? ' active' : '') + '" data-diff="2" type="button">' + pxSpan("PRO", "80", 0.48) + '</button>' +
              '<button class="bsb-btn blue-btn bsb-diff-btn em-diff-btn' + (st.diff === 3 ? ' active' : '') + '" data-diff="3" type="button">' + pxSpan("CHAMP", "80", 0.48) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="em-rules-box" style="border-color:' + meta.accent + ';">' +
          meta.rules.map(function (r) {
            return '<div class="em-rule-line">' + pxSpan("* " + r, "80", 0.50, "#ffffff", 415) + '</div>';
          }).join("") +
        '</div>';
    }

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' +
            pxSpan(meta.title, "140", 0.26, meta.accent) +
          '</div>' +
          '<button id="em-setup-back" class="bsb-btn blue-btn" type="button">' +
            pxSpan("ALL MODES", "80", 0.58) +
          '</button>' +
        '</div>' +

        '<div class="gp-select-grid">' +
          '<div class="bsb-panel">' +
            '<div class="bsb-panel-top">' +
              pxSpan("YOUR FIGHTER", "140", 0.17) +
              '<span id="em-p1-counter">' + pxSpan(pad2(st.p1Idx + 1) + "/" + pad2(p1Roster.length), "80", 0.60) + '</span>' +
            '</div>' +
            '<div class="bsb-hero-row">' +
              '<button id="em-p1-prev" class="bsb-arrow-btn left" type="button"><img class="px-img" src="' + arrowSrc + '" alt="Prev" /></button>' +
              '<div class="bsb-portrait-box"><img id="em-p1-portrait" class="px-img" src="' + getPortrait(f, "p1") + '" alt="' + f.name + '" /></div>' +
              '<button id="em-p1-next" class="bsb-arrow-btn right" type="button"><img class="px-img" src="' + arrowSrc + '" alt="Next" /></button>' +
            '</div>' +
            '<div class="bsb-nameplate"><span id="em-p1-name">' + pxSpan(f.name, "80", f.name.length > 14 ? 0.64 : 0.78) + '</span></div>' +
            (typeof window.getFighterArchetype === "function" ? (function () {
              var a = window.getFighterArchetype(true, f.id);
              return '<div id="em-p1-arch" style="text-align:center;margin-top:2px;">' + pxSpan("STYLE: " + a.name + " (" + a.perk + ")", "80", 0.44, a.color, 420, "center") + '</div>';
            })() : '') +
            '<div id="em-p1-strip" class="bsb-strip"></div>' +
          '</div>' +

          '<div class="bsb-panel gp-info-panel">' +
            '<div class="bsb-panel-top">' +
              pxSpan("MODE RULES", "140", 0.16, meta.accent) +
              pxSpan(st.mode === "bossrush" ? "5 BOSSES" : "ARCADE", "80", 0.48, "#9bc2f5") +
            '</div>' +
            rightContent +
          '</div>' +
        '</div>' +

        '<div class="bsb-footer">' +
          '<button id="em-random-btn" class="bsb-btn blue-btn" type="button">' + pxSpan("RANDOM", "80", 0.70) + '</button>' +
          '<button id="em-start-btn" class="bsb-btn big-fight" type="button">' + pxSpan(meta.cta, "80", 0.82) + '</button>' +
        '</div>' +
      '</div>';

    var strip = document.getElementById("em-p1-strip");
    if (strip) {
      p1Roster.forEach(function (fighter, idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bsb-thumb" + (idx === st.p1Idx ? " active" : "");
        btn.title = fighter.name;
        var img = document.createElement("img");
        img.className = "px-img";
        img.src = getPortrait(fighter, "p1");
        img.alt = fighter.name;
        btn.appendChild(img);
        btn.onclick = function () {
          st.p1Idx = idx;
          playUiClick();
          updateSetupCard();
        };
        strip.appendChild(btn);
      });
    }

    document.getElementById("em-setup-back").onclick = function () { playUiClick(); renderModesHub(); };
    document.getElementById("em-p1-prev").onclick = function () {
      st.p1Idx = (st.p1Idx - 1 + p1Roster.length) % p1Roster.length;
      playUiClick();
      updateSetupCard();
    };
    document.getElementById("em-p1-next").onclick = function () {
      st.p1Idx = (st.p1Idx + 1) % p1Roster.length;
      playUiClick();
      updateSetupCard();
    };
    document.getElementById("em-random-btn").onclick = function () {
      st.p1Idx = Math.floor(Math.random() * p1Roster.length);
      playUiClick();
      updateSetupCard();
    };

    var showVenuePicker = meta.showVenue !== false && st.mode !== "bossrush";
    if (showVenuePicker) {
      var cycleV = function (dir) {
        st.venueIdx = (st.venueIdx + dir + venues.length) % venues.length;
        playUiClick();
        var vv = venues[st.venueIdx];
        document.getElementById("em-venue-img").src = vv.img;
        var vn = document.getElementById("em-venue-name");
        vn.innerHTML = pxSpan(vv.name, "80", 0.48);
        hydrateFonts(vn);
      };
      document.getElementById("em-venue-prev").onclick = function () { cycleV(-1); };
      document.getElementById("em-venue-next").onclick = function () { cycleV(1); };
      document.getElementById("em-venue-stage").onclick = function () { cycleV(1); };
      modal.querySelectorAll(".em-diff-btn").forEach(function (btn) {
        btn.onclick = function () {
          st.diff = parseInt(btn.getAttribute("data-diff"), 10) || 2;
          playUiClick();
          modal.querySelectorAll(".em-diff-btn").forEach(function (b) {
            b.classList.toggle("active", parseInt(b.getAttribute("data-diff"), 10) === st.diff);
          });
        };
      });
    }

    document.getElementById("em-start-btn").onclick = function () {
      playUiClick();
      startExtraModeRun();
    };

    hydrateFonts(modal);
  }

  function updateSetupCard() {
    var p1Roster = getP1Roster();
    var f = p1Roster[st.p1Idx];
    if (!f) return;
    var port = document.getElementById("em-p1-portrait");
    if (port) port.src = getPortrait(f, "p1");
    var nm = document.getElementById("em-p1-name");
    if (nm) { nm.innerHTML = pxSpan(f.name, "80", f.name.length > 14 ? 0.64 : 0.78); hydrateFonts(nm); }
    var archEl = document.getElementById("em-p1-arch");
    if (archEl && typeof window.getFighterArchetype === "function") {
      var a = window.getFighterArchetype(true, f.id);
      archEl.innerHTML = pxSpan("STYLE: " + a.name + " (" + a.perk + ")", "80", 0.36, a.color);
      hydrateFonts(archEl);
    }
    var cnt = document.getElementById("em-p1-counter");
    if (cnt) { cnt.innerHTML = pxSpan(pad2(st.p1Idx + 1) + "/" + pad2(p1Roster.length), "80", 0.60); hydrateFonts(cnt); }
    document.querySelectorAll("#em-p1-strip .bsb-thumb").forEach(function (t, i) {
      t.classList.toggle("active", i === st.p1Idx);
    });
  }

  // ==================== START & LAUNCH MODE FIGHTS ====================
  function startExtraModeRun() {
    var p1Roster = getP1Roster();
    st.p1Fighter = p1Roster[st.p1Idx] || p1Roster[0];
    st.baseMaxHp = getBaseFighterHp(st.p1Fighter);
    st.currentHp = st.baseMaxHp;
    st.p1PunchAccum = 0;
    st.active = true;
    st.wave = 1;
    st.bossIdx = 0;
    st.wins = 0;
    st.kos = 0;
    st.defeatedIds = [];
    st.nextPerk = null;
    st.startTimeMs = Date.now();

    launchCurrentExtraFight();
  }

  function launchCurrentExtraFight() {
    var venues = getVenues();
    var venueId = (venues[st.venueIdx] && venues[st.venueIdx].id) ? venues[st.venueIdx].id : "ufc";
    var diff = st.diff;
    var opp = null;
    var p1StartHp = st.baseMaxHp;
    var p2MaxHp = null;
    var payload = {
      mode: st.mode,
      wave: st.wave,
      baseMaxHp: st.baseMaxHp,
      p1MaxHp: st.baseMaxHp,
      p1PunchAccum: 0,
      liveP1PunchAccum: 0,
      powerScale: 1.0,
      chinDelta: 0,
      kickCdMult: 1.0,
      oneShot: false,
      kicksOnly: false,
      hudTag: "",
      chyronText: "",
      oppName: ""
    };

    if (st.mode === "survival") {
      opp = pickNextOpponent();
      var isBossWave = (st.wave % 3 === 0);
      if (isBossWave) {
        diff = 3;
        p2MaxHp = Math.min(130, 88 + Math.floor(st.wave / 3) * 8);
      } else {
        p2MaxHp = Math.min(115, 72 + st.wave * 3);
      }
      p1StartHp = Math.max(24, Math.min(st.baseMaxHp, Math.round(st.currentHp)));
      payload.p1MaxHp = st.baseMaxHp;
      payload.p1StartHp = p1StartHp;
      payload.p1PunchAccum = st.p1PunchAccum;
      payload.liveP1PunchAccum = st.p1PunchAccum;
      payload.isBossWave = isBossWave;
      payload.hudTag = "W" + st.wave;
      payload.chyronText = isBossWave ? ("SURVIVAL BOSS WAVE " + st.wave) : ("ENDLESS SURVIVAL - WAVE " + st.wave);

      // Apply selected roguelite intermission perk!
      if (st.nextPerk === "adrenaline") {
        payload.powerScale = 1.22;
      } else if (st.nextPerk === "ironchin") {
        payload.chinDelta = 4;
      } else if (st.nextPerk === "lightning") {
        payload.kickCdMult = 0.70;
        payload.kickPowerBonus = 1.15;
      }
      st.nextPerk = null;
    } else if (st.mode === "oneshot") {
      opp = pickNextOpponent();
      payload.oneShot = true;
      payload.hudTag = "1-KO";
      payload.chyronText = "ONE-SHOT KO  -  STREAK " + st.wins;
    } else if (st.mode === "kicksonly") {
      opp = pickNextOpponent();
      payload.kicksOnly = true;
      payload.kickCdMult = 0.60;
      payload.kickPowerBonus = 1.35;
      payload.hudTag = "KICK";
      payload.chyronText = "KICKS ONLY  -  STREAK " + st.wins;
    } else if (st.mode === "boxing") {
      opp = pickNextOpponent();
      payload.boxingMode = true;
      payload.hudTag = "BOX";
      payload.chyronText = "CLASSIC BOXING  -  STREAK " + st.wins;
    } else if (st.mode === "ironman") {
      opp = pickNextOpponent();
      p1StartHp = 150;
      p2MaxHp = 150;
      payload.p1MaxHp = 150;
      payload.ironman = true;
      payload.chinDelta = 3;
      payload.p2ChinDelta = 3;
      payload.hudTag = "IRON";
      payload.chyronText = "IRONMAN WAR 150HP  -  STREAK " + st.wins;
    } else if (st.mode === "turbo") {
      opp = pickNextOpponent();
      payload.turbo = true;
      payload.powerScale = 1.35;
      payload.p2PowerScale = 1.35;
      payload.kickCdMult = 0.55;
      payload.kickPowerBonus = 1.25;
      payload.hudTag = "TURBO";
      payload.chyronText = "TURBO HYPER  -  STREAK " + st.wins;
    } else if (st.mode === "sparring") {
      opp = pickNextOpponent();
      payload.sparring = true;
      payload.hudTag = "LAB";
      payload.chyronText = "SPARRING LAB";
    } else if (st.mode === "bossrush") {
      var boss = BOSS_LADDER[Math.min(BOSS_LADDER.length - 1, st.bossIdx)];
      opp = findP2ById(boss.oppId, boss.fallbackName);
      venueId = boss.venue;
      diff = boss.diff;
      p2MaxHp = boss.oppHp;
      payload.bossNum = boss.num;
      payload.hudTag = "B" + boss.num + "/5";
      payload.chyronText = "BOSS RUSH " + boss.num + "/5 - " + boss.title;
    }

    st.currentOpp = opp;
    payload.oppName = opp ? opp.name : "OPPONENT";

    var modal = getModalEl();
    if (modal) modal.style.display = "none";
    window.__MODES_HUB_OPEN__ = false;

    if (typeof window.startCustomFight === "function") {
      window.startCustomFight(st.p1Fighter.id, opp.id, diff, venueId, false, {
        p1MaxHp: payload.p1MaxHp || p1StartHp,
        p2MaxHp: p2MaxHp,
        extraMode: payload,
        _skipTape: st.mode === "sparring"
      });
    }
  }

  // ==================== POST-FIGHT HANDLER ====================
  window.onExtraModeFightComplete = function (result) {
    if (!st.active) return;
    result = result || {};
    st.lastResult = result;

    var modal = getModalEl();
    if (modal) {
      modal.style.display = "flex";
      void modal.offsetWidth;
      modal.classList.add("modal-open");
    }
    window.__MODES_HUB_OPEN__ = true;

    if (result.won) {
      st.wins += 1;
      if (result.method === "KO") st.kos += 1;
      if (st.currentOpp) st.defeatedIds.push(st.currentOpp.id);

      if (st.mode === "survival") {
        saveRecords({ survivalBest: st.wins });
        // Carry over remaining HP + small +22% recovery + carried facial damage!
        var remHp = Math.max(15, Number(result.p1RemainingHp || 25));
        st.currentHp = Math.min(st.baseMaxHp, Math.round(remHp + st.baseMaxHp * 0.22));
        st.p1PunchAccum = Math.max(st.p1PunchAccum, Number(result.p1PunchAccum || 0));
        st.wave += 1;
        renderSurvivalIntermission();
      } else if (st.mode === "oneshot") {
        saveRecords({ oneshotBest: st.wins });
        st.wave += 1;
        renderStreakContinueScreen("ONE-SHOT KO VICTORY!", "#ff2947");
      } else if (st.mode === "kicksonly") {
        saveRecords({ kicksonlyBest: st.wins });
        st.wave += 1;
        renderStreakContinueScreen("KICKS ONLY VICTORY!", "#38bdf8");
      } else if (st.mode === "boxing") {
        saveRecords({ boxingBest: st.wins });
        st.wave += 1;
        renderStreakContinueScreen("BOXING VICTORY!", "#ef4444");
      } else if (st.mode === "ironman") {
        saveRecords({ ironmanBest: st.wins });
        st.wave += 1;
        renderStreakContinueScreen("IRONMAN WAR VICTORY!", "#cbd5e1");
      } else if (st.mode === "turbo") {
        saveRecords({ turboBest: st.wins });
        st.wave += 1;
        renderStreakContinueScreen("TURBO HYPER VICTORY!", "#c084fc");
      } else if (st.mode === "bossrush") {
        if (st.bossIdx >= BOSS_LADDER.length - 1) {
          var rec = loadRecords();
          saveRecords({ bossClears: (rec.bossClears || 0) + 1 });
          st.active = false;
          renderBossRushVictory();
        } else {
          st.bossIdx += 1;
          renderBossLadderScreen();
        }
      }
    } else if (result.draw) {
      // Draw -> retry same wave/boss!
      launchCurrentExtraFight();
    } else {
      st.active = false;
      renderModeGameOver();
    }
  };

  // ==================== SURVIVAL INTERMISSION PERK PICKER ====================
  function renderSurvivalIntermission() {
    st.screen = "intermission";
    var modal = getModalEl();
    if (!modal) return;

    // Pick 3 random perks for roguelite choice
    var shuffled = SURVIVAL_PERKS.slice().sort(function () { return Math.random() - 0.5; });
    st.perkChoices = shuffled.slice(0, 3);
    var nextIsBoss = (st.wave % 3 === 0);

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' +
            pxSpan("WAVE " + (st.wave - 1) + " CLEARED! PICK A PERK", "140", 0.22, "#3ee87a") +
          '</div>' +
          '<button id="em-int-quit" class="bsb-btn blue-btn" type="button">' + pxSpan("END RUN", "80", 0.56) + '</button>' +
        '</div>' +

        '<div class="em-intermission-status">' +
          '<div class="em-int-pill">' + pxSpan("STREAK: " + st.wins, "80", 0.52, "#ffc92b") + '</div>' +
          '<div class="em-int-pill">' + pxSpan("HP: " + st.currentHp + "/" + st.baseMaxHp, "80", 0.52, "#3ee87a") + '</div>' +
          '<div class="em-int-pill">' + pxSpan(nextIsBoss ? ("NEXT: BOSS WAVE " + st.wave + "!") : ("NEXT: WAVE " + st.wave), "80", 0.52, nextIsBoss ? "#ff2947" : "#93c5fd") + '</div>' +
        '</div>' +

        '<div class="em-perk-grid">' +
          st.perkChoices.map(function (pk) {
            return (
              '<button type="button" class="em-perk-card" data-perk="' + pk.id + '" style="border-color:' + pk.color + ';">' +
                '<span class="em-card-badge" style="border-color:' + pk.color + ';">' + pxSpan(pk.tag, "80", 0.38, pk.color) + '</span>' +
                pxSpan(pk.name, "80", 0.56, "#ffffff") +
                '<div class="em-perk-desc">' + pxSpan(pk.desc, "80", 0.40, "#cbd5e1") + '</div>' +
                '<span class="bsb-btn gold-btn" style="padding:4px 12px;margin-top:auto;">' + pxSpan("SELECT", "80", 0.48) + '</span>' +
              '</button>'
            );
          }).join("") +
        '</div>' +

        '<div class="bsb-footer">' +
          pxSpan("SELECT 1 PERK TO IMMEDIATELY ENTER WAVE " + st.wave + "!", "80", 0.48, "#ffc92b") +
        '</div>' +
      '</div>';

    hydrateFonts(modal);

    document.getElementById("em-int-quit").onclick = function () {
      playUiClick();
      st.active = false;
      renderModesHub();
    };

    modal.querySelectorAll(".em-perk-card").forEach(function (card) {
      card.onclick = function () {
        var pid = card.getAttribute("data-perk");
        playUiClick();
        if (pid === "cutman") {
          st.currentHp = Math.min(st.baseMaxHp, st.currentHp + 20);
          st.p1PunchAccum = Math.max(0, st.p1PunchAccum - 120);
          st.nextPerk = null;
        } else if (pid === "secondwind") {
          st.currentHp = Math.max(st.currentHp, Math.round(st.baseMaxHp * 0.92));
          st.nextPerk = null;
        } else {
          st.nextPerk = pid;
        }
        launchCurrentExtraFight();
      };
    });
  }

  // ==================== ONE-SHOT / KICKS ONLY STREAK SCREEN ====================
  function renderStreakContinueScreen(title, accent) {
    st.screen = "intermission";
    var modal = getModalEl();
    if (!modal) return;
    var rec = loadRecords();
    var best = st.mode === "oneshot" ? rec.oneshotBest
             : st.mode === "boxing"  ? (rec.boxingBest || 0)
             : st.mode === "ironman" ? (rec.ironmanBest || 0)
             : st.mode === "turbo"   ? (rec.turboBest || 0)
             : rec.kicksonlyBest;

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' + pxSpan(title, "140", 0.24, accent) + '</div>' +
          '<button id="em-str-quit" class="bsb-btn blue-btn" type="button">' + pxSpan("ALL MODES", "80", 0.56) + '</button>' +
        '</div>' +
        '<div class="gp-elim-body">' +
          '<div class="bsb-panel gp-elim-card" style="align-items:center;text-align:center;">' +
            '<div class="bsb-portrait-box" style="width:94px;height:92px;">' +
              '<img class="px-img" src="' + getPortrait(st.p1Fighter, "p1") + '" alt="' + st.p1Fighter.name + '" />' +
            '</div>' +
            pxSpan("DEFEATED " + (st.currentOpp ? st.currentOpp.name : "OPPONENT") + "!", "80", 0.62, "#3ee87a") +
            pxSpan("CURRENT WIN STREAK: " + st.wins + "   |   BEST: " + best, "80", 0.54, "#ffc92b") +
          '</div>' +
        '</div>' +
        '<div class="bsb-footer">' +
          '<button id="em-str-next" class="bsb-btn big-fight" type="button">' + pxSpan("NEXT CHALLENGER!", "80", 0.84) + '</button>' +
        '</div>' +
      '</div>';

    hydrateFonts(modal);
    document.getElementById("em-str-quit").onclick = function () { playUiClick(); st.active = false; renderModesHub(); };
    document.getElementById("em-str-next").onclick = function () { playUiClick(); launchCurrentExtraFight(); };
  }

  // ==================== BOSS RUSH LADDER & VICTORY ====================
  function renderBossLadderScreen() {
    st.screen = "bossladder";
    var modal = getModalEl();
    if (!modal) return;
    var nextBoss = BOSS_LADDER[st.bossIdx];

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' + pxSpan("BOSS DEFEATED! NEXT: BOSS " + nextBoss.num + "/5", "140", 0.21, "#f97316") + '</div>' +
          '<button id="em-br-quit" class="bsb-btn blue-btn" type="button">' + pxSpan("QUIT", "80", 0.56) + '</button>' +
        '</div>' +
        '<div class="em-boss-ladder-grid">' +
          BOSS_LADDER.map(function (b, i) {
            var opp = findP2ById(b.oppId, b.fallbackName);
            var cls = i < st.bossIdx ? "done" : (i === st.bossIdx ? "current" : "locked");
            return (
              '<div class="em-boss-tile ' + cls + '">' +
                '<img class="px-img" src="' + getPortrait(opp, "p2") + '" alt="' + opp.name + '" />' +
                pxSpan("BOSS " + b.num, "80", 0.42, cls === "done" ? "#3ee87a" : (cls === "current" ? "#ffc92b" : "#94a3b8")) +
                pxSpan(opp.name, "80", 0.36, "#ffffff") +
                pxSpan(cls === "done" ? "BEATEN" : (cls === "current" ? "UP NEXT!" : b.venue.toUpperCase()), "80", 0.34, cls === "done" ? "#3ee87a" : "#fb923c") +
              '</div>'
            );
          }).join("") +
        '</div>' +
        '<div class="bsb-footer">' +
          '<button id="em-br-fight" class="bsb-btn big-fight" type="button">' + pxSpan("FIGHT BOSS " + nextBoss.num + "/5!", "80", 0.84) + '</button>' +
        '</div>' +
      '</div>';

    hydrateFonts(modal);
    document.getElementById("em-br-quit").onclick = function () { playUiClick(); st.active = false; renderModesHub(); };
    document.getElementById("em-br-fight").onclick = function () { playUiClick(); launchCurrentExtraFight(); };
  }

  function renderBossRushVictory() {
    st.screen = "result";
    var modal = getModalEl();
    if (!modal) return;
    var elapsedSec = Math.max(1, Math.round((Date.now() - st.startTimeMs) / 1000));
    var mins = Math.floor(elapsedSec / 60);
    var secs = elapsedSec % 60;
    var timeStr = mins + ":" + (secs < 10 ? "0" + secs : String(secs));
    var rec = loadRecords();

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' + pxSpan("BOSS RUSH CONQUERED!", "140", 0.28, "#ffc92b") + '</div>' +
          '<button id="em-bv-home" class="bsb-btn blue-btn" type="button">' + pxSpan("ALL MODES", "80", 0.58) + '</button>' +
        '</div>' +
        '<div class="gp-elim-body">' +
          '<div class="bsb-panel gp-elim-card" style="align-items:center;text-align:center;border-color:#ffc92b;">' +
            '<div class="bsb-portrait-box" style="width:96px;height:94px;">' +
              '<img class="px-img" src="' + getPortrait(st.p1Fighter, "p1") + '" alt="' + st.p1Fighter.name + '" />' +
            '</div>' +
            pxSpan(st.p1Fighter.name + " DEFEATED ALL 5 LEGENDS!", "80", 0.60, "#ffc92b") +
            pxSpan("KNOCKOUTS: " + st.kos + "/5   |   TIME: " + timeStr + "   |   CLEARS: " + rec.bossClears, "80", 0.48, "#3ee87a") +
          '</div>' +
        '</div>' +
        '<div class="bsb-footer">' +
          '<button id="em-bv-again" class="bsb-btn gold-btn" type="button">' + pxSpan("PLAY AGAIN", "80", 0.72) + '</button>' +
          '<button id="em-bv-menu" class="bsb-btn blue-btn" type="button">' + pxSpan("MAIN MENU", "80", 0.72) + '</button>' +
        '</div>' +
      '</div>';

    hydrateFonts(modal);
    document.getElementById("em-bv-home").onclick = function () { playUiClick(); renderModesHub(); };
    document.getElementById("em-bv-again").onclick = function () { playUiClick(); renderModeSetupScreen(); };
    document.getElementById("em-bv-menu").onclick = function () { playUiClick(); window.closeModesHub(); };
  }

  // ==================== GAME OVER SCREEN ====================
  function renderModeGameOver() {
    st.screen = "result";
    var modal = getModalEl();
    if (!modal) return;
    var meta = getModeMeta(st.mode);
    var rec = loadRecords();
    var bestLine = st.mode === "survival"  ? ("BEST STREAK: " + rec.survivalBest)
                 : st.mode === "oneshot"   ? ("BEST STREAK: " + rec.oneshotBest)
                 : st.mode === "kicksonly" ? ("BEST STREAK: " + rec.kicksonlyBest)
                 : st.mode === "boxing"    ? ("BEST STREAK: " + (rec.boxingBest || 0))
                 : st.mode === "ironman"   ? ("BEST STREAK: " + (rec.ironmanBest || 0))
                 : st.mode === "turbo"     ? ("BEST STREAK: " + (rec.turboBest || 0))
                 : ("REACHED BOSS " + (st.bossIdx + 1) + "/5");

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' + pxSpan(meta.title + " - RUN OVER", "140", 0.22, "#ff2947") + '</div>' +
          '<button id="em-go-modes" class="bsb-btn blue-btn" type="button">' + pxSpan("ALL MODES", "80", 0.58) + '</button>' +
        '</div>' +
        '<div class="gp-elim-body">' +
          '<div class="bsb-panel gp-elim-card" style="align-items:center;text-align:center;">' +
            '<div class="bsb-portrait-box" style="width:92px;height:90px;">' +
              '<img class="px-img" src="' + getPortrait(st.p1Fighter, "p1") + '" alt="' + st.p1Fighter.name + '" />' +
            '</div>' +
            pxSpan("STOPPED BY " + (st.currentOpp ? st.currentOpp.name : "OPPONENT"), "80", 0.56, "#ff6b7f") +
            pxSpan("WINS THIS RUN: " + st.wins + " (" + st.kos + " KO)   |   " + bestLine, "80", 0.48, "#ffc92b") +
          '</div>' +
        '</div>' +
        '<div class="bsb-footer">' +
          '<button id="em-go-change" class="bsb-btn blue-btn" type="button">' + pxSpan("CHANGE FIGHTER", "80", 0.64) + '</button>' +
          '<button id="em-go-retry" class="bsb-btn big-fight" type="button">' + pxSpan("TRY AGAIN!", "80", 0.84) + '</button>' +
        '</div>' +
      '</div>';

    hydrateFonts(modal);
    document.getElementById("em-go-modes").onclick = function () { playUiClick(); renderModesHub(); };
    document.getElementById("em-go-change").onclick = function () { playUiClick(); renderModeSetupScreen(); };
    document.getElementById("em-go-retry").onclick = function () { playUiClick(); startExtraModeRun(); };
  }

  // ==================== TROPHY CASE & LIFETIME STATS ====================
  function renderTrophiesScreen() {
    st.screen = "trophies";
    var modal = getModalEl();
    if (!modal) return;
    var rec = loadRecords();
    var gpTitles = getGpWinsCount();
    var life = (typeof window.getLifetimeStats === "function")
      ? window.getLifetimeStats()
      : { fights: 0, wins: 0, kos: 0, headKickKos: 0, counters: 0, bestCombo: 0 };

    var trophies = [
      { name: "FIRST BLOOD",       desc: "WIN YOUR FIRST FIGHT",               done: life.wins >= 1,               prog: Math.min(1, life.wins) + "/1" },
      { name: "KNOCKOUT ARTIST",   desc: "SCORE 5 KNOCKOUT VICTORIES",         done: life.kos >= 5,                prog: Math.min(5, life.kos) + "/5" },
      { name: "HEAD KICK SNIPER",  desc: "FINISH A FOE WITH A HEAD KICK KO",   done: life.headKickKos >= 1,        prog: Math.min(1, life.headKickKos) + "/1" },
      { name: "COUNTER KING",      desc: "LAND 10 BLOCK COUNTER-STRIKES",      done: life.counters >= 10,          prog: Math.min(10, life.counters) + "/10" },
      { name: "COMBO MACHINE",     desc: "LAND A 5-HIT COMBO IN COMBAT",       done: life.bestCombo >= 5,          prog: Math.min(5, life.bestCombo) + "/5" },
      { name: "SWEET SCIENCE",     desc: "WIN 3 STREAK IN CLASSIC BOXING",     done: (rec.boxingBest || 0) >= 3,   prog: Math.min(3, rec.boxingBest || 0) + "/3" },
      { name: "PRIDE CHAMPION",    desc: "WIN THE PRIDE GRAND PRIX TROPHY",    done: gpTitles >= 1,                prog: Math.min(1, gpTitles) + "/1" },
      { name: "LEGEND SLAYER",     desc: "CONQUER BOSS RUSH: 5 LEGENDS",       done: (rec.bossClears || 0) >= 1,   prog: Math.min(1, rec.bossClears || 0) + "/1" }
    ];
    var unlockedCount = trophies.filter(function (t) { return t.done; }).length;

    modal.innerHTML =
      '<div class="bsb-screen em-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' +
            pxSpan("TROPHIES & LIFETIME STATS (" + unlockedCount + "/8)", "140", 0.22, "#ffc92b") +
          '</div>' +
          '<button id="em-tr-back" class="bsb-btn blue-btn" type="button">' + pxSpan("ALL MODES", "80", 0.58) + '</button>' +
        '</div>' +

        '<div class="em-intermission-status">' +
          '<div class="em-int-pill">' + pxSpan("WINS: " + life.wins + "/" + life.fights, "80", 0.46, "#3ee87a") + '</div>' +
          '<div class="em-int-pill">' + pxSpan("KOS: " + life.kos, "80", 0.46, "#ff4b64") + '</div>' +
          '<div class="em-int-pill">' + pxSpan("COUNTERS: " + life.counters, "80", 0.46, "#38bdf8") + '</div>' +
          '<div class="em-int-pill">' + pxSpan("BEST COMBO: " + life.bestCombo, "80", 0.46, "#ffc92b") + '</div>' +
        '</div>' +

        '<div class="em-hub-grid">' +
          trophies.map(function (t) {
            var borderCol = t.done ? "#ffc92b" : "#334155";
            var bgStyle = t.done ? "background:rgba(46,34,10,0.88);" : "opacity:0.78;";
            return (
              '<div class="em-mode-card" style="cursor:default;border-color:' + borderCol + ';' + bgStyle + '">' +
                '<div class="em-card-head">' +
                  pxSpan((t.done ? "★ " : "○ ") + t.name, "80", 0.50, t.done ? "#ffc92b" : "#cbd5e1") +
                  '<span class="em-card-badge" style="border-color:' + borderCol + ';">' + pxSpan(t.done ? "UNLOCKED" : t.prog, "80", 0.36, t.done ? "#3ee87a" : "#94a3b8") + '</span>' +
                '</div>' +
                '<div class="em-card-desc">' + pxSpan(t.desc, "80", 0.38, t.done ? "#fef08a" : "#94a3b8") + '</div>' +
              '</div>'
            );
          }).join("") +
        '</div>' +

        '<div class="bsb-footer">' +
          pxSpan("STATS & TROPHIES TRACK AUTOMATICALLY ACROSS ALL MODES!", "80", 0.48, "#93c5fd") +
        '</div>' +
      '</div>';

    hydrateFonts(modal);
    document.getElementById("em-tr-back").onclick = function () {
      playUiClick();
      renderModesHub();
    };
  }

  // ==================== PUBLIC API & ANTI-CHEAT ABORT ====================
  window.openModesHub = function () {
    var modal = getModalEl();
    if (!modal) return;
    window.__MODES_HUB_OPEN__ = true;
    modal.style.display = "flex";
    void modal.offsetWidth;
    modal.classList.add("modal-open");
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    renderModesHub();
  };

  window.abortExtraModeRun = function () {
    st.active = false;
    st.wave = 1;
    st.bossIdx = 0;
    st.wins = 0;
    st.kos = 0;
    st.p1PunchAccum = 0;
    st.defeatedIds = [];
    st.nextPerk = null;
    window.__EXTRA_MODE_FIGHT__ = null;
  };

  window.closeModesHub = function () {
    window.abortExtraModeRun();
    window.__MODES_HUB_OPEN__ = false;
    var modal = getModalEl();
    if (modal) {
      modal.classList.remove("modal-open");
      setTimeout(function () {
        if (!window.__MODES_HUB_OPEN__) modal.style.display = "none";
      }, 160);
    }
    if (typeof window.resetGrandPrixButton === "function") {
      window.resetGrandPrixButton();
    }
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    if (typeof window.focusGameCanvas === "function") {
      window.focusGameCanvas();
    }
  };

  window.addEventListener("keydown", function (e) {
    if (!window.__MODES_HUB_OPEN__) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (st.screen === "setup" || st.screen === "trophies") {
        renderModesHub();
      } else {
        window.closeModesHub();
      }
    }
  }, true);
})();
