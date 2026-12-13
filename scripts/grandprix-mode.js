/*
 * BIG SHOT MMA — PRIDE GRAND PRIX TOURNAMENT MODE
 * 4-Fight Elimination Gauntlet with Smooth Spinning Matchmaker Wheel,
 * Progressive Player Fatigue (Lower HP & Lower Stats Each Fight),
 * Persistent 4-Stage Facial Damage Carry-Over (Player Only — Fresh Opponents!),
 * and Pixel-Art PRIDE Grand Prix Championship Trophy Screen.
 */
(function () {
  "use strict";

  var WINS_STORAGE_KEY = "bsmma_gp_wins_v1";

  var P2_TO_P1_ID = {
    3: 3, 4: 4, 5: 5, 6: 6, 9: 7, 11: 2, 13: 8, 14: 9, 15: 10, 16: 11,
    17: 12, 18: 13, 19: 1, 20: 15, 23: 14, 24: 17, 27: 18, 28: 20, 29: 19, 30: 21
  };

  // Escalating wear & tear across the 4 Grand Prix bouts (Player ONLY — opponents stay 100% fresh!)
  var BOUT_PROFILES = [
    {
      num: 1,
      stageName: "QUARTERFINAL",
      shortTag: "QF",
      hpPct: 1.00,
      powerScale: 1.00,
      chinDelta: 0,
      flashDelta: 0,
      speedScale: 1.00,
      kickCdMult: 1.00,
      getUpPenalty: 0,
      condition: "FRESH",
      condColor: "#3ee87a"
    },
    {
      num: 2,
      stageName: "SEMIFINAL",
      shortTag: "SF",
      hpPct: 0.82,
      powerScale: 0.84,
      chinDelta: -4,
      flashDelta: -5,
      speedScale: 0.92,
      kickCdMult: 1.15,
      getUpPenalty: -1,
      condition: "FATIGUED",
      condColor: "#ffc92b"
    },
    {
      num: 3,
      stageName: "FINALIST CLASH",
      shortTag: "RD 3",
      hpPct: 0.66,
      powerScale: 0.70,
      chinDelta: -7,
      flashDelta: -9,
      speedScale: 0.85,
      kickCdMult: 1.30,
      getUpPenalty: -2,
      condition: "BATTERED",
      condColor: "#ff7e29"
    },
    {
      num: 4,
      stageName: "CHAMPIONSHIP FINAL",
      shortTag: "FINAL",
      hpPct: 0.52,
      powerScale: 0.58,
      chinDelta: -10,
      flashDelta: -12,
      speedScale: 0.78,
      kickCdMult: 1.45,
      getUpPenalty: -3,
      condition: "CRITICAL WEAR",
      condColor: "#ff2947"
    }
  ];

  // Runtime state for the current Grand Prix session
  var gp = {
    screen: "select",      // "select" | "wheel" | "eliminated" | "trophy"
    p1Idx: 0,
    venueIdx: 5,           // Defaults to PRIDE FC RING (index 5)
    diff: 2,               // 1=Easy, 2=Pro, 3=Champ
    active: false,
    boutIdx: 0,            // 0..3
    p1Fighter: null,
    baseMaxHp: 75,
    p1PunchAccum: 0,       // Carries over exact facial damage across fights! (0..400+)
    totalKdsTaken: 0,
    defeatedIds: [],       // P2 fighter IDs already defeated in this Grand Prix
    history: [],           // { boutNum, opp, won, method, round }
    currentOpp: null,
    lastResult: null,
    // Wheel animation state
    wheelSlices: [],
    wheelImgs: [],
    wheelAngle: 0,
    wheelStartAngle: 0,
    wheelTargetAngle: 0,
    wheelTargetIdx: 0,
    wheelStartTime: 0,
    wheelDuration: 4200,
    wheelSpinning: false,
    wheelLocked: false,
    wheelRafId: 0,
    wheelLastSliceIdx: -1,
    wheelPointerKick: 0
  };

  var audioCtx = null;

  function playUiClick() {
    try {
      var HX = window.__SB_HX__;
      var Script = HX && HX["com.stencyl.behavior.Script"];
      if (Script) {
        Script.playSound(Script.getSound(214));
        return;
      }
    } catch (e) {}
  }

  function playTickSound(pitchMult) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 * (pitchMult || 1), now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.032);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch (e) {}
  }

  function playLockChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
      var now = audioCtx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(freq, now + i * 0.065);
        gain.gain.setValueAtTime(0.06, now + i * 0.065);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.24);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.26);
      });
    } catch (e) {}
  }

  function loadGpWins() {
    try {
      var raw = localStorage.getItem(WINS_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.titles === "number") return parsed;
      }
    } catch (e) {}
    return { titles: 0, bestFighter: "" };
  }

  function saveGpWin(fighterName) {
    try {
      var data = loadGpWins();
      data.titles = (data.titles || 0) + 1;
      data.bestFighter = String(fighterName || "");
      localStorage.setItem(WINS_STORAGE_KEY, JSON.stringify(data));
      return data;
    } catch (e) {
      return { titles: 1, bestFighter: fighterName || "" };
    }
  }

  function getP1Roster() {
    return (typeof window.getP1Roster === "function") ? window.getP1Roster() : [];
  }

  function getP2Roster() {
    return (typeof window.getP2Roster === "function") ? window.getP2Roster() : [];
  }

  function getVenues() {
    return (typeof window.getVenuesList === "function") ? window.getVenuesList() : [
      { id: "pride", name: "PRIDE FC RING", img: "./assets/venues/pride/preview.png" }
    ];
  }

  function getPortrait(f, prefix) {
    if (typeof window.getFighterPortraitUrl === "function") {
      return window.getFighterPortraitUrl(f, prefix);
    }
    if (f && f.portrait) return "./" + f.portrait;
    var regF = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.fighters) || [];
    var fid = f ? Number(f.id) : 1;
    for (var ri = 0; ri < regF.length; ri++) { if (prefix === "p1" ? regF[ri].p1EngineId === fid : regF[ri].p2EngineId === fid) return "./" + regF[ri].portrait; }
    return regF[0] ? ("./" + regF[0].portrait) : "";
  }

  function getAssetVer() {
    return window.__ASSET_VER__ || "23";
  }

  function getTrophyImgSrc() {
    var rel = "./assets/UI/gp_trophy.png";
    if (window.__OFFLINE_DATA_URIS__ && window.__OFFLINE_DATA_URIS__[rel]) {
      return window.__OFFLINE_DATA_URIS__[rel];
    }
    return rel + "?v=" + getAssetVer();
  }

  function getArrowSrc() {
    var rel = "./assets/UI/ui_arrow_left.png";
    if (window.__OFFLINE_DATA_URIS__ && window.__OFFLINE_DATA_URIS__[rel]) {
      return window.__OFFLINE_DATA_URIS__[rel];
    }
    return rel + "?v=" + getAssetVer();
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function pxSpan(text, fontId, scale, color) {
    var colAttr = color ? (' data-color="' + color + '"') : "";
    var safe = String(text || "").replace(/"/g, "&quot;");
    return '<span class="px-txt" data-font="' + (fontId || "80") + '" data-scale="' + (scale || 0.62) + '" data-text="' + safe + '"' + colAttr + '></span>';
  }

  function hydrateFonts(root) {
    if (!root || typeof window.renderBitmapText !== "function") return;
    var nodes = root.querySelectorAll(".px-txt[data-text]");
    nodes.forEach(function (el) {
      var col = el.getAttribute("data-color");
      window.renderBitmapText(
        el,
        el.getAttribute("data-text") || "",
        el.getAttribute("data-font") || "80",
        parseFloat(el.getAttribute("data-scale") || "0.62"),
        col ? { color: col } : null
      );
    });
  }

  function getBaseFighterHp(fighter) {
    var base = 75;
    try {
      var cf = window.__CUSTOM_FIGHTERS__;
      if (cf && fighter) {
        if (fighter.id >= 100 && Array.isArray(cf.custom)) {
          for (var i = 0; i < cf.custom.length; i++) {
            if (Number(cf.custom[i].id) === Number(fighter.id)) {
              if (typeof cf.custom[i].maxHp === "number" && cf.custom[i].maxHp >= 30) {
                base = Math.round(cf.custom[i].maxHp);
              }
              break;
            }
          }
        } else if (cf.overrides && cf.overrides.p1 && cf.overrides.p1[String(fighter.id)]) {
          var ov = cf.overrides.p1[String(fighter.id)];
          if (typeof ov.maxHp === "number" && ov.maxHp >= 30) {
            base = Math.round(ov.maxHp);
          }
        }
      }
    } catch (e) {}
    return base;
  }

  function getFacialDamageInfo(accum) {
    var a = Number(accum) || 0;
    if (a >= 300) return { stage: 4, frame: 3, label: "BUSTED UP!",    color: "#ff2947" };
    if (a >= 200) return { stage: 3, frame: 2, label: "CUT & SWOLLEN", color: "#ff7e29" };
    if (a >= 60)  return { stage: 2, frame: 1, label: "BRUISED",       color: "#ffc92b" };
    return               { stage: 1, frame: 0, label: "CLEAN",         color: "#3ee87a" };
  }

  function getCurrentBoutStats() {
    var prof = BOUT_PROFILES[Math.min(3, Math.max(0, gp.boutIdx))];
    var rawHp = Math.round(gp.baseMaxHp * prof.hpPct);
    // Extra wear from previous knockdowns (-2 HP per KD taken, capped so bout stays winnable)
    var kdPenalty = gp.boutIdx > 0 ? Math.min(8, gp.totalKdsTaken * 2) : 0;
    var minHp = Math.max(30, Math.round(gp.baseMaxHp * 0.40));
    var p1MaxHp = Math.max(minHp, rawHp - kdPenalty);
    return {
      profile: prof,
      p1MaxHp: p1MaxHp,
      baseMaxHp: gp.baseMaxHp,
      hpPctDisplay: Math.round((p1MaxHp / gp.baseMaxHp) * 100),
      powerPct: Math.round(prof.powerScale * 100),
      chinPct: Math.round(prof.hpPct * 100),
      speedPct: Math.round(prof.speedScale * 100),
      kickPct: Math.round(prof.powerScale * 100),
      facial: getFacialDamageInfo(gp.p1PunchAccum)
    };
  }

  function isSameFighterIdentity(p1Fighter, p2Fighter) {
    if (!p1Fighter || !p2Fighter) return false;
    if (p1Fighter.id >= 100 || p2Fighter.id >= 100) {
      return Number(p1Fighter.id) === Number(p2Fighter.id);
    }
    if (P2_TO_P1_ID[p2Fighter.id] && Number(P2_TO_P1_ID[p2Fighter.id]) === Number(p1Fighter.id)) {
      return true;
    }
    return String(p1Fighter.name || "").toUpperCase() === String(p2Fighter.name || "").toUpperCase();
  }

  function getEligibleOpponents() {
    var p2List = getP2Roster();
    var out = [];
    for (var i = 0; i < p2List.length; i++) {
      var cand = p2List[i];
      if (!cand) continue;
      if (isSameFighterIdentity(gp.p1Fighter, cand)) continue;
      if (gp.defeatedIds.indexOf(cand.id) !== -1) continue;
      out.push(cand);
    }
    if (out.length === 0) {
      // Fallback if custom roster is tiny
      return p2List.slice();
    }
    return out;
  }

  function shuffleArray(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function getModalEl() {
    return document.getElementById("mma-gp-menu");
  }

  function stopWheelAnimation() {
    if (gp.wheelRafId) {
      cancelAnimationFrame(gp.wheelRafId);
      gp.wheelRafId = 0;
    }
    gp.wheelSpinning = false;
  }

  // ==================== SCREEN 1: FIGHTER & TOURNAMENT SELECT ====================
  function renderSelectScreen() {
    stopWheelAnimation();
    gp.screen = "select";
    var modal = getModalEl();
    if (!modal) return;

    var p1Roster = getP1Roster();
    if (!p1Roster.length) return;
    if (gp.p1Idx < 0 || gp.p1Idx >= p1Roster.length) gp.p1Idx = 0;
    var f = p1Roster[gp.p1Idx];

    var venues = getVenues();
    if (gp.venueIdx < 0 || gp.venueIdx >= venues.length) {
      // Default to PRIDE FC RING if available
      gp.venueIdx = 0;
      for (var vi = 0; vi < venues.length; vi++) {
        if (venues[vi].id === "pride") { gp.venueIdx = vi; break; }
      }
    }
    var v = venues[gp.venueIdx];
    var winsData = loadGpWins();
    var arrowSrc = getArrowSrc();

    modal.innerHTML =
      '<div class="bsb-screen gp-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap" style="display:flex;align-items:center;gap:12px;">' +
            pxSpan("GRAND PRIX", "140", 0.30, "#ffc92b") +
            (winsData.titles > 0
              ? '<span class="gp-titles-pill">' + pxSpan("TITLES: " + winsData.titles, "80", 0.50, "#ffc92b") + '</span>'
              : '') +
          '</div>' +
          '<button id="gp-close-btn" class="bsb-btn blue-btn" type="button">' +
            pxSpan("BACK", "80", 0.70) +
          '</button>' +
        '</div>' +

        '<div class="gp-select-grid">' +
          // LEFT PANEL: Fight Now-style Fighter Picker
          '<div class="bsb-panel">' +
            '<div class="bsb-panel-top">' +
              pxSpan("YOUR FIGHTER", "140", 0.17) +
              '<span id="gp-p1-counter">' + pxSpan(pad2(gp.p1Idx + 1) + "/" + pad2(p1Roster.length), "80", 0.60) + '</span>' +
            '</div>' +

            '<div class="bsb-hero-row">' +
              '<button id="gp-p1-prev" class="bsb-arrow-btn left" type="button" title="Previous Fighter">' +
                '<img class="px-img" src="' + arrowSrc + '" alt="Prev" />' +
              '</button>' +
              '<div class="bsb-portrait-box">' +
                '<img id="gp-p1-portrait" class="px-img" src="' + getPortrait(f, "p1") + '" alt="' + f.name + '" />' +
              '</div>' +
              '<button id="gp-p1-next" class="bsb-arrow-btn right" type="button" title="Next Fighter">' +
                '<img class="px-img" src="' + arrowSrc + '" alt="Next" />' +
              '</button>' +
            '</div>' +

            '<div class="bsb-nameplate">' +
              '<span id="gp-p1-name">' + pxSpan(f.name, "80", f.name.length > 14 ? 0.64 : 0.78) + '</span>' +
            '</div>' +

            '<div id="gp-p1-strip" class="bsb-strip"></div>' +
          '</div>' +

          // RIGHT PANEL: 4-Fight Tournament Ladder + Venue + CPU Difficulty
          '<div class="bsb-panel gp-info-panel">' +
            '<div class="bsb-panel-top">' +
              pxSpan("4-FIGHT GAUNTLET", "140", 0.16, "#ffc92b") +
              pxSpan("PRIDE RULES", "80", 0.50, "#9bc2f5") +
            '</div>' +

            '<div class="gp-top-controls">' +
              // Venue carousel (defaults to PRIDE FC RING!)
              '<div class="gp-venue-box">' +
                '<div class="bsb-venue-picker-row">' +
                  '<button id="gp-venue-prev" class="bsb-arrow-btn sm-arrow left" type="button">' +
                    '<img class="px-img" src="' + arrowSrc + '" alt="Prev" />' +
                  '</button>' +
                  '<div id="gp-venue-stage" class="bsb-venue-stage" title="Click to change arena">' +
                    '<img id="gp-venue-img" class="px-img" src="' + v.img + '" alt="' + v.name + '" />' +
                    '<div class="bsb-venue-bar">' +
                      '<span id="gp-venue-name">' + pxSpan(v.name, "80", 0.48) + '</span>' +
                    '</div>' +
                  '</div>' +
                  '<button id="gp-venue-next" class="bsb-arrow-btn sm-arrow right" type="button">' +
                    '<img class="px-img" src="' + arrowSrc + '" alt="Next" />' +
                  '</button>' +
                '</div>' +
              '</div>' +

              // CPU difficulty
              '<div class="gp-diff-box">' +
                pxSpan("CPU LEVEL", "80", 0.50) +
                '<div class="bsb-diff-row">' +
                  '<button class="bsb-btn blue-btn bsb-diff-btn gp-diff-btn' + (gp.diff === 1 ? ' active' : '') + '" data-diff="1" type="button">' + pxSpan("EASY", "80", 0.48) + '</button>' +
                  '<button class="bsb-btn blue-btn bsb-diff-btn gp-diff-btn' + (gp.diff === 2 ? ' active' : '') + '" data-diff="2" type="button">' + pxSpan("PRO", "80", 0.48) + '</button>' +
                  '<button class="bsb-btn blue-btn bsb-diff-btn gp-diff-btn' + (gp.diff === 3 ? ' active' : '') + '" data-diff="3" type="button">' + pxSpan("CHAMP", "80", 0.48) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +

            // Escalating Wear Ladder
            '<div class="gp-ladder">' +
              BOUT_PROFILES.map(function (b) {
                return (
                  '<div class="gp-ladder-row">' +
                    '<span class="gp-ladder-stage">' + pxSpan("BOUT " + b.num + " - " + b.shortTag, "80", 0.48, b.condColor) + '</span>' +
                    '<span class="gp-ladder-stat">' + pxSpan("HP " + Math.round(b.hpPct * 100) + "%  PWR " + Math.round(b.powerScale * 100) + "%", "80", 0.44, "#ffffff") + '</span>' +
                  '</div>'
                );
              }).join("") +
            '</div>' +

            '<div class="gp-rule-banner">' +
              pxSpan("WHEEL ROLLS RANDOM FRESH OPPONENTS", "80", 0.44, "#ffc92b") +
              pxSpan("YOUR HP, STATS & FACE DAMAGE CARRY OVER!", "80", 0.42, "#ff99a8") +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bsb-footer">' +
          '<button id="gp-random-btn" class="bsb-btn blue-btn" type="button">' +
            pxSpan("RANDOM", "80", 0.70) +
          '</button>' +
          '<button id="gp-enter-btn" class="bsb-btn big-fight" type="button">' +
            pxSpan("ENTER GRAND PRIX!", "80", 0.84) +
          '</button>' +
        '</div>' +
      '</div>';

    // Populate fighter strip
    var strip = document.getElementById("gp-p1-strip");
    if (strip) {
      p1Roster.forEach(function (fighter, idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bsb-thumb" + (idx === gp.p1Idx ? " active" : "");
        btn.title = fighter.name;
        var img = document.createElement("img");
        img.className = "px-img";
        img.src = getPortrait(fighter, "p1");
        img.alt = fighter.name;
        btn.appendChild(img);
        btn.onclick = function () {
          gp.p1Idx = idx;
          playUiClick();
          updateSelectFighterCard();
        };
        strip.appendChild(btn);
      });
    }

    // Wire events
    document.getElementById("gp-close-btn").onclick = function () {
      playUiClick();
      window.closeGrandPrixMode();
      if (typeof window.openModesHub === "function") {
        window.openModesHub();
      }
    };
    document.getElementById("gp-p1-prev").onclick = function () {
      gp.p1Idx = (gp.p1Idx - 1 + p1Roster.length) % p1Roster.length;
      playUiClick();
      updateSelectFighterCard();
    };
    document.getElementById("gp-p1-next").onclick = function () {
      gp.p1Idx = (gp.p1Idx + 1) % p1Roster.length;
      playUiClick();
      updateSelectFighterCard();
    };
    document.getElementById("gp-random-btn").onclick = function () {
      gp.p1Idx = Math.floor(Math.random() * p1Roster.length);
      playUiClick();
      updateSelectFighterCard();
    };
    var cycleVenue = function (dir) {
      gp.venueIdx = (gp.venueIdx + dir + venues.length) % venues.length;
      playUiClick();
      var vv = venues[gp.venueIdx];
      document.getElementById("gp-venue-img").src = vv.img;
      var vn = document.getElementById("gp-venue-name");
      vn.innerHTML = pxSpan(vv.name, "80", 0.48);
      hydrateFonts(vn);
    };
    document.getElementById("gp-venue-prev").onclick = function () { cycleVenue(-1); };
    document.getElementById("gp-venue-next").onclick = function () { cycleVenue(1); };
    document.getElementById("gp-venue-stage").onclick = function () { cycleVenue(1); };

    modal.querySelectorAll(".gp-diff-btn").forEach(function (btn) {
      btn.onclick = function () {
        gp.diff = parseInt(btn.getAttribute("data-diff"), 10) || 2;
        playUiClick();
        modal.querySelectorAll(".gp-diff-btn").forEach(function (b) {
          b.classList.toggle("active", parseInt(b.getAttribute("data-diff"), 10) === gp.diff);
        });
      };
    });

    document.getElementById("gp-enter-btn").onclick = function () {
      playUiClick();
      startNewTournament();
    };

    hydrateFonts(modal);
    scrollActiveThumb();
  }

  function updateSelectFighterCard() {
    var p1Roster = getP1Roster();
    var f = p1Roster[gp.p1Idx];
    if (!f) return;
    var port = document.getElementById("gp-p1-portrait");
    if (port) port.src = getPortrait(f, "p1");
    var nameEl = document.getElementById("gp-p1-name");
    if (nameEl) {
      nameEl.innerHTML = pxSpan(f.name, "80", f.name.length > 14 ? 0.64 : 0.78);
      hydrateFonts(nameEl);
    }
    var cntEl = document.getElementById("gp-p1-counter");
    if (cntEl) {
      cntEl.innerHTML = pxSpan(pad2(gp.p1Idx + 1) + "/" + pad2(p1Roster.length), "80", 0.60);
      hydrateFonts(cntEl);
    }
    var thumbs = document.querySelectorAll("#gp-p1-strip .bsb-thumb");
    thumbs.forEach(function (t, i) {
      t.classList.toggle("active", i === gp.p1Idx);
    });
    scrollActiveThumb();
  }

  function scrollActiveThumb() {
    var active = document.querySelector("#gp-p1-strip .bsb-thumb.active");
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" }); } catch (e) {}
    }
  }

  function startNewTournament() {
    var p1Roster = getP1Roster();
    gp.p1Fighter = p1Roster[gp.p1Idx] || p1Roster[0];
    gp.baseMaxHp = getBaseFighterHp(gp.p1Fighter);
    gp.active = true;
    gp.boutIdx = 0;
    gp.p1PunchAccum = 0;
    gp.totalKdsTaken = 0;
    gp.defeatedIds = [];
    gp.history = [];
    gp.currentOpp = null;
    gp.lastResult = null;
    renderWheelScreen();
  }

  // ==================== SCREEN 2: SMOOTH SPINNING OPPONENT WHEEL ====================
  function renderWheelScreen() {
    stopWheelAnimation();
    gp.screen = "wheel";
    var modal = getModalEl();
    if (!modal) return;

    var stats = getCurrentBoutStats();
    var prof = stats.profile;
    var eligible = shuffleArray(getEligibleOpponents());
    // Build a 10-to-12 slice wheel (or all eligible if fewer)
    var sliceCount = Math.min(12, eligible.length);
    gp.wheelSlices = eligible.slice(0, sliceCount);
    gp.wheelTargetIdx = Math.floor(Math.random() * gp.wheelSlices.length);
    gp.currentOpp = gp.wheelSlices[gp.wheelTargetIdx];
    gp.wheelLocked = false;
    gp.wheelSpinning = false;
    gp.wheelLastSliceIdx = -1;
    gp.wheelPointerKick = 0;

    // Preload portrait Image objects for crisp rendering right on the spinning wheel!
    gp.wheelImgs = gp.wheelSlices.map(function (opp) {
      var im = new Image();
      im.src = getPortrait(opp, "p2");
      return im;
    });

    // Build top 4-bout bracket progress bar
    var bracketHtml = BOUT_PROFILES.map(function (b, idx) {
      var done = idx < gp.boutIdx;
      var cur = idx === gp.boutIdx;
      var hist = gp.history[idx];
      var cls = "gp-brk-step" + (done ? " done" : "") + (cur ? " current" : "");
      return (
        '<div class="' + cls + '">' +
          pxSpan(b.shortTag, "80", 0.44, cur ? "#ffc92b" : (done ? "#3ee87a" : "#7fa4d6")) +
          (done && hist
            ? '<span class="gp-brk-win">' + pxSpan("WIN", "80", 0.36, "#3ee87a") + '</span>'
            : (cur ? '<span class="gp-brk-win">' + pxSpan("NEXT", "80", 0.36, "#ffc92b") + '</span>' : '')) +
        '</div>'
      );
    }).join('<div class="gp-brk-arrow">&gt;</div>');

    modal.innerHTML =
      '<div class="bsb-screen gp-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' +
            pxSpan("BOUT " + prof.num + "/4 - " + prof.stageName, "140", 0.22, "#ffc92b") +
          '</div>' +
          '<div class="gp-bracket-bar">' + bracketHtml + '</div>' +
          '<button id="gp-quit-run-btn" class="bsb-btn blue-btn" type="button">' +
            pxSpan("QUIT", "80", 0.56) +
          '</button>' +
        '</div>' +

        '<div class="gp-wheel-layout">' +
          // LEFT CARD: Player Fighter + Live Carried-Over Condition & Damage
          '<div class="bsb-panel gp-fighter-card">' +
            '<div class="gp-card-tag">' + pxSpan("YOUR CONDITION", "80", 0.46, prof.condColor) + '</div>' +
            '<div class="gp-mini-portrait-wrap">' +
              '<img class="px-img" src="' + getPortrait(gp.p1Fighter, "p1") + '" alt="' + gp.p1Fighter.name + '" />' +
              '<div class="gp-face-pill" style="border-color:' + stats.facial.color + ';">' +
                pxSpan("FACE: " + stats.facial.label, "80", 0.34, stats.facial.color) +
              '</div>' +
            '</div>' +
            '<div class="gp-card-name">' + pxSpan(gp.p1Fighter.name, "80", gp.p1Fighter.name.length > 13 ? 0.48 : 0.56) + '</div>' +

            '<div class="gp-stat-bars">' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("HP " + stats.p1MaxHp + "/" + stats.baseMaxHp, "80", 0.40, "#ffffff") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:' + stats.hpPctDisplay + '%;background:' + prof.condColor + ';"></div></div>' +
              '</div>' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("POWER " + stats.powerPct + "%", "80", 0.38, "#cfdcf0") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:' + stats.powerPct + '%;background:#ff4b64;"></div></div>' +
              '</div>' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("CHIN " + stats.chinPct + "%", "80", 0.38, "#cfdcf0") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:' + stats.chinPct + '%;background:#ffc92b;"></div></div>' +
              '</div>' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("SPEED " + stats.speedPct + "%", "80", 0.38, "#cfdcf0") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:' + stats.speedPct + '%;background:#49b6ff;"></div></div>' +
              '</div>' +
            '</div>' +

            '<div class="gp-damage-meter">' +
              pxSpan("HEAD DMG: STAGE " + stats.facial.stage + "/4", "80", 0.38, stats.facial.color) +
            '</div>' +
          '</div>' +

          // CENTER: SMOOTH SPINNING OPPONENT WHEEL
          '<div class="gp-wheel-center">' +
            '<div class="gp-wheel-canvas-wrap">' +
              '<canvas id="gp-wheel-canvas" width="440" height="440"></canvas>' +
            '</div>' +
            '<div id="gp-wheel-status" class="gp-wheel-status">' +
              pxSpan("SPINNING OPPONENT WHEEL...", "80", 0.50, "#ffc92b") +
            '</div>' +
          '</div>' +

          // RIGHT CARD: Live Spinning Spotlight -> Locked Fresh Opponent
          '<div id="gp-opp-card" class="bsb-panel gp-fighter-card gp-opp-card">' +
            '<div id="gp-opp-tag" class="gp-card-tag">' + pxSpan("ROLLING...", "80", 0.46, "#ffc92b") + '</div>' +
            '<div class="gp-mini-portrait-wrap p2-wrap">' +
              '<img id="gp-opp-portrait" class="px-img" src="' + getPortrait(gp.wheelSlices[0], "p2") + '" alt="Opponent" />' +
              '<div class="gp-face-pill" style="border-color:#3ee87a;">' +
                pxSpan("FACE: FRESH", "80", 0.34, "#3ee87a") +
              '</div>' +
            '</div>' +
            '<div id="gp-opp-name" class="gp-card-name">' + pxSpan(gp.wheelSlices[0].name, "80", 0.54) + '</div>' +

            '<div class="gp-stat-bars">' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("HP 100% FRESH", "80", 0.40, "#3ee87a") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:100%;background:#3ee87a;"></div></div>' +
              '</div>' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("POWER 100%", "80", 0.38, "#cfdcf0") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:100%;background:#3ee87a;"></div></div>' +
              '</div>' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("CHIN 100%", "80", 0.38, "#cfdcf0") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:100%;background:#3ee87a;"></div></div>' +
              '</div>' +
              '<div class="gp-stat-row">' +
                '<div class="gp-stat-lbl">' + pxSpan("SPEED 100%", "80", 0.38, "#cfdcf0") + '</div>' +
                '<div class="gp-bar-track"><div class="gp-bar-fill" style="width:100%;background:#3ee87a;"></div></div>' +
              '</div>' +
            '</div>' +

            '<div class="gp-damage-meter">' +
              pxSpan("NO PRIOR DAMAGE", "80", 0.38, "#3ee87a") +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bsb-footer">' +
          '<button id="gp-skip-spin-btn" class="bsb-btn blue-btn" type="button">' +
            pxSpan("SKIP SPIN", "80", 0.62) +
          '</button>' +
          '<button id="gp-fight-btn" class="bsb-btn big-fight" type="button" disabled style="opacity:0.45;pointer-events:none;">' +
            pxSpan("FIGHT BOUT " + prof.num + "/4!", "80", 0.84) +
          '</button>' +
        '</div>' +
      '</div>';

    hydrateFonts(modal);

    document.getElementById("gp-quit-run-btn").onclick = function () {
      playUiClick();
      stopWheelAnimation();
      gp.active = false;
      renderSelectScreen();
    };

    document.getElementById("gp-skip-spin-btn").onclick = function () {
      if (gp.wheelLocked) return;
      playUiClick();
      finishWheelLock(true);
    };

    document.getElementById("gp-fight-btn").onclick = function () {
      if (!gp.wheelLocked) return;
      playUiClick();
      launchGrandPrixBout();
    };

    // Draw initial wheel and auto-start smooth spin after a tiny beat!
    drawWheelCanvas(0);
    setTimeout(function () {
      if (gp.screen === "wheel" && !gp.wheelLocked) {
        beginSmoothWheelSpin();
      }
    }, 260);
  }

  function beginSmoothWheelSpin() {
    var n = gp.wheelSlices.length;
    if (n <= 0) return;
    var sliceArc = (Math.PI * 2) / n;

    // Pointer sits at top (-PI/2). Slice i's center is at angle: wheelAngle + (i + 0.5) * sliceArc
    // We want (wheelTargetAngle + (targetIdx + 0.5) * sliceArc) === -PI/2 (mod 2*PI)
    var TWO_PI = Math.PI * 2;
    var baseStop = -Math.PI / 2 - (gp.wheelTargetIdx + 0.5) * sliceArc;
    // Slight natural off-center jitter inside the target slice (within +/- 22% of slice width) so it looks organic
    var jitter = (Math.random() - 0.5) * sliceArc * 0.44;
    // Always spin clockwise 6-7 full revolutions + exact angular delta from current wheelAngle so it NEVER teleports!
    var fullSpins = 6 + Math.floor(Math.random() * 2);
    var desiredMod = ((baseStop + jitter) % TWO_PI + TWO_PI) % TWO_PI;
    var startMod   = ((gp.wheelAngle) % TWO_PI + TWO_PI) % TWO_PI;
    var delta      = ((desiredMod - startMod) % TWO_PI + TWO_PI) % TWO_PI;

    gp.wheelStartAngle = gp.wheelAngle;
    gp.wheelTargetAngle = gp.wheelStartAngle + fullSpins * TWO_PI + delta;
    gp.wheelStartTime = performance.now();
    gp.wheelDuration = 4200;
    gp.wheelSpinning = true;
    gp.wheelLocked = false;
    gp.wheelLastSliceIdx = -1;

    function tick(now) {
      if (!gp.wheelSpinning || gp.screen !== "wheel") return;
      var elapsed = now - gp.wheelStartTime;
      var t = Math.min(1, elapsed / gp.wheelDuration);
      // Smooth quintic ease-out: fast whip at start, buttery suspenseful crawl into final wedge!
      var ease = 1 - Math.pow(1 - t, 5);
      gp.wheelAngle = gp.wheelStartAngle + (gp.wheelTargetAngle - gp.wheelStartAngle) * ease;

      // Decay pointer kickback smoothly
      gp.wheelPointerKick *= 0.80;

      // Determine which slice is currently under the 12-o'clock pointer
      var curSlice = getSliceAtPointer(gp.wheelAngle, n);
      if (curSlice !== gp.wheelLastSliceIdx) {
        gp.wheelLastSliceIdx = curSlice;
        gp.wheelPointerKick = 0.34;
        // Subtle pitch shift as wheel slows down
        playTickSound(0.85 + (1 - t) * 0.45);
        updateLiveOpponentPreview(gp.wheelSlices[curSlice], false);
      }

      drawWheelCanvas(gp.wheelAngle);

      if (t < 1) {
        gp.wheelRafId = requestAnimationFrame(tick);
      } else {
        finishWheelLock();
      }
    }

    gp.wheelRafId = requestAnimationFrame(tick);
  }

  function getSliceAtPointer(angle, n) {
    var sliceArc = (Math.PI * 2) / n;
    // Solve (angle + idx * sliceArc) = -PI/2  =>  theta = (-PI/2 - angle) mod 2PI
    var rel = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(rel / sliceArc) % n;
  }

  function finishWheelLock(fromSkip) {
    stopWheelAnimation();
    var n = gp.wheelSlices.length;
    var sliceArc = (Math.PI * 2) / n;
    // Keep exact natural stop angle when the spin finishes normally (zero jump/teleport!), only snap on Skip
    if (fromSkip) {
      gp.wheelAngle = -Math.PI / 2 - (gp.wheelTargetIdx + 0.5) * sliceArc;
    } else {
      gp.wheelAngle = gp.wheelTargetAngle;
    }
    gp.wheelPointerKick = 0;
    gp.wheelLocked = true;
    gp.currentOpp = gp.wheelSlices[gp.wheelTargetIdx];

    drawWheelCanvas(gp.wheelAngle);
    playLockChime();
    updateLiveOpponentPreview(gp.currentOpp, true);

    var statusEl = document.getElementById("gp-wheel-status");
    if (statusEl) {
      statusEl.innerHTML = pxSpan("MATCH LOCKED: " + gp.currentOpp.name + "!", "80", 0.52, "#3ee87a");
      hydrateFonts(statusEl);
    }

    var oppCard = document.getElementById("gp-opp-card");
    if (oppCard) oppCard.classList.add("locked-flash");

    var skipBtn = document.getElementById("gp-skip-spin-btn");
    if (skipBtn) skipBtn.style.visibility = "hidden";

    var fightBtn = document.getElementById("gp-fight-btn");
    if (fightBtn) {
      fightBtn.disabled = false;
      fightBtn.style.opacity = "1";
      fightBtn.style.pointerEvents = "auto";
      fightBtn.classList.add("gp-pulse-ready");
    }
  }

  function updateLiveOpponentPreview(opp, isLocked) {
    if (!opp) return;
    var port = document.getElementById("gp-opp-portrait");
    if (port) port.src = getPortrait(opp, "p2");

    var nameEl = document.getElementById("gp-opp-name");
    if (nameEl) {
      nameEl.innerHTML = pxSpan(opp.name, "80", opp.name.length > 13 ? 0.46 : 0.54);
      hydrateFonts(nameEl);
    }

    if (isLocked) {
      var tagEl = document.getElementById("gp-opp-tag");
      if (tagEl) {
        tagEl.innerHTML = pxSpan("OPPONENT LOCKED!", "80", 0.46, "#3ee87a");
        hydrateFonts(tagEl);
      }
    }
  }

  function drawWheelCanvas(angle) {
    var canvas = document.getElementById("gp-wheel-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var W = canvas.width;
    var H = canvas.height;
    var cx = W / 2;
    var cy = H / 2 + 8;
    var R = Math.min(W, H) * 0.44;
    var n = gp.wheelSlices.length;
    if (!n) return;
    var sliceArc = (Math.PI * 2) / n;

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    // Outer dark drop shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 5, R + 12, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fill();
    ctx.restore();

    // Outer gold/crimson championship rim
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R + 10, 0, Math.PI * 2);
    ctx.fillStyle = "#18294a";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffc92b";
    ctx.stroke();

    // Inner dark ring outline
    ctx.beginPath();
    ctx.arc(cx, cy, R + 2, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#000000";
    ctx.stroke();
    ctx.restore();

    // Draw each rotating fighter wedge
    var palette = ["#143a73", "#a80d2c", "#1d4e96", "#cc1236"];
    var activeSlice = getSliceAtPointer(angle, n);

    for (var i = 0; i < n; i++) {
      var a0 = angle + i * sliceArc;
      var a1 = a0 + sliceArc;
      var mid = (a0 + a1) / 2;
      var isHot = (i === activeSlice);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath();

      if (gp.wheelLocked && isHot) {
        ctx.fillStyle = "#ffc92b";
      } else if (isHot && gp.wheelSpinning) {
        ctx.fillStyle = "#e82246";
      } else {
        ctx.fillStyle = palette[i % palette.length];
      }
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.strokeStyle = "#081224";
      ctx.stroke();

      // Subtle inner highlight along outer arc
      ctx.beginPath();
      ctx.arc(cx, cy, R - 4, a0 + 0.02, a1 - 0.02);
      ctx.lineWidth = 3;
      ctx.strokeStyle = (gp.wheelLocked && isHot) ? "#fff4b0" : "rgba(255, 255, 255, 0.16)";
      ctx.stroke();

      // Fighter portrait & short name aligned radially inside wedge
      ctx.translate(cx, cy);
      ctx.rotate(mid);

      // Mini portrait near outer edge
      var im = gp.wheelImgs[i];
      var pSize = n <= 8 ? 44 : 36;
      var pDist = R - pSize * 0.68 - 6;
      if (im && im.complete && im.naturalWidth > 0) {
        ctx.save();
        ctx.translate(pDist, 0);
        ctx.rotate(Math.PI / 2);
        // Dark crisp portrait frame
        ctx.fillStyle = "#000000";
        ctx.fillRect(-pSize / 2 - 2, -pSize / 2 - 2, pSize + 4, pSize + 4);
        ctx.drawImage(im, -pSize / 2, -pSize / 2, pSize, pSize);
        ctx.strokeStyle = (gp.wheelLocked && isHot) ? "#ffffff" : "#ffc92b";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-pSize / 2 - 1, -pSize / 2 - 1, pSize + 2, pSize + 2);
        ctx.restore();
      }

      // Short uppercase name closer to hub
      var oppName = String(gp.wheelSlices[i].name || "").split(" ");
      var shortLbl = oppName[oppName.length - 1] || oppName[0];
      if (shortLbl.length > 9) shortLbl = shortLbl.slice(0, 9);
      ctx.fillStyle = (gp.wheelLocked && isHot) ? "#000000" : "#ffffff";
      ctx.font = "900 12px monospace";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(shortLbl, pDist - pSize * 0.56 - 4, 0);

      ctx.restore();
    }

    // Golden rivet pins around the outer rim at every wedge divider
    for (var k = 0; k < n; k++) {
      var ra = angle + k * sliceArc;
      var rx = cx + Math.cos(ra) * (R + 6);
      var ry = cy + Math.sin(ra) * (R + 6);
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#fff1a8";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "#000000";
      ctx.stroke();
    }

    // Center PRIDE Hub Cap
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = "#0c1b36";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffc92b";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = "#ff0c37";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#000000";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PRIDE", cx, cy - 6);
    ctx.fillStyle = "#ffc92b";
    ctx.font = "900 11px monospace";
    ctx.fillText("GP", cx, cy + 9);
    ctx.restore();

    // Top Pointer Arrow (12 o'clock) with physical tick deflection!
    ctx.save();
    ctx.translate(cx, cy - R - 14);
    ctx.rotate(-gp.wheelPointerKick);
    ctx.beginPath();
    ctx.moveTo(0, 30);
    ctx.lineTo(-14, -4);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fillStyle = gp.wheelLocked ? "#3ee87a" : "#ff0c37";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#000000";
    ctx.stroke();

    // Inner gold highlight triangle
    ctx.beginPath();
    ctx.moveTo(0, 21);
    ctx.lineTo(-7, 1);
    ctx.lineTo(7, 1);
    ctx.closePath();
    ctx.fillStyle = "#ffc92b";
    ctx.fill();
    ctx.restore();
  }

  // ==================== LAUNCH GRAND PRIX BOUT ====================
  function launchGrandPrixBout() {
    if (!gp.p1Fighter || !gp.currentOpp) return;
    var venues = getVenues();
    var venueObj = venues[gp.venueIdx] || venues[0];
    var stats = getCurrentBoutStats();
    var prof = stats.profile;

    // Close modal overlay while fighting
    var modal = getModalEl();
    if (modal) modal.style.display = "none";
    window.__GRAND_PRIX_OPEN__ = false;

    var gpFightPayload = {
      boutNumber: prof.num,
      stageName: prof.stageName,
      baseMaxHp: stats.baseMaxHp,
      p1MaxHp: stats.p1MaxHp,
      p1PunchAccum: gp.p1PunchAccum,
      liveP1PunchAccum: gp.p1PunchAccum,
      powerScale: prof.powerScale,
      chinDelta: prof.chinDelta,
      flashDelta: prof.flashDelta,
      speedScale: prof.speedScale,
      kickCdMult: prof.kickCdMult,
      getUpPenalty: prof.getUpPenalty,
      oppName: gp.currentOpp.name
    };

    if (typeof window.startCustomFight === "function") {
      window.startCustomFight(
        gp.p1Fighter.id,
        gp.currentOpp.id,
        gp.diff,
        venueObj.id,
        false,
        {
          p1MaxHp: stats.p1MaxHp,
          grandPrix: gpFightPayload
        }
      );
    }
  }

  // ==================== POST-FIGHT HANDLER (CALLED BY streetbeefs-mod.js) ====================
  window.onGrandPrixFightComplete = function (result) {
    if (!gp.active) return;
    result = result || {};
    gp.lastResult = result;

    // Carry over exact facial damage (NEVER heals below what player already accumulated!)
    var newAccum = Number(result.p1PunchAccum || 0);
    if (newAccum > gp.p1PunchAccum) {
      gp.p1PunchAccum = newAccum;
    }
    gp.totalKdsTaken += Number(result.p1Knockdowns || 0);

    var modal = getModalEl();
    if (modal) {
      modal.style.display = "flex";
      void modal.offsetWidth;
      modal.classList.add("modal-open");
    }
    window.__GRAND_PRIX_OPEN__ = true;

    if (result.won) {
      gp.defeatedIds.push(gp.currentOpp.id);
      gp.history.push({
        boutNum: gp.boutIdx + 1,
        opp: gp.currentOpp,
        won: true,
        method: result.method || "DECISION",
        round: result.round || 1
      });

      if (gp.boutIdx >= 3) {
        // WON ALL 4 FIGHTS — PRIDE GRAND PRIX CHAMPION!
        var winsData = saveGpWin(gp.p1Fighter ? gp.p1Fighter.name : "");
        gp.active = false;
        renderTrophyScreen(winsData);
      } else {
        // Advance to next bout and spin the wheel for the next fresh opponent!
        gp.boutIdx += 1;
        renderWheelScreen();
      }
    } else if (result.draw) {
      // Draw -> immediate rematch of the same bout (damage STILL carries over!)
      renderWheelScreen();
    } else {
      // Lost -> Eliminated!
      gp.history.push({
        boutNum: gp.boutIdx + 1,
        opp: gp.currentOpp,
        won: false,
        method: result.method || "DECISION",
        round: result.round || 1
      });
      gp.active = false;
      renderEliminatedScreen();
    }
  };

  // ==================== SCREEN 3: ELIMINATED SCREEN ====================
  function renderEliminatedScreen() {
    stopWheelAnimation();
    gp.screen = "eliminated";
    var modal = getModalEl();
    if (!modal) return;

    var prof = BOUT_PROFILES[Math.min(3, gp.boutIdx)];
    var facial = getFacialDamageInfo(gp.p1PunchAccum);
    var winsCount = gp.history.filter(function (h) { return h.won; }).length;

    modal.innerHTML =
      '<div class="bsb-screen gp-screen gp-elim-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' +
            pxSpan("ELIMINATED - BOUT " + prof.num + "/4", "140", 0.24, "#ff2947") +
          '</div>' +
          '<button id="gp-elim-home-btn" class="bsb-btn blue-btn" type="button">' +
            pxSpan("MAIN MENU", "80", 0.60) +
          '</button>' +
        '</div>' +

        '<div class="gp-elim-body">' +
          '<div class="bsb-panel gp-elim-card">' +
            '<div class="gp-elim-hero">' +
              '<div class="bsb-portrait-box" style="width:92px;height:90px;">' +
                '<img class="px-img" src="' + getPortrait(gp.p1Fighter, "p1") + '" alt="' + gp.p1Fighter.name + '" />' +
              '</div>' +
              '<div class="gp-elim-meta">' +
                pxSpan(gp.p1Fighter.name, "140", 0.20, "#ffffff") +
                pxSpan("DEFEATED BY " + (gp.currentOpp ? gp.currentOpp.name : "OPPONENT"), "80", 0.56, "#ff6b7f") +
                pxSpan("TOURNAMENT RECORD: " + winsCount + "-1", "80", 0.54, "#ffc92b") +
                pxSpan("FINAL FACE CONDITION: " + facial.label, "80", 0.48, facial.color) +
              '</div>' +
            '</div>' +

            '<div class="gp-elim-history">' +
              gp.history.map(function (h) {
                return (
                  '<div class="gp-hist-pill ' + (h.won ? 'win' : 'loss') + '">' +
                    '<img class="px-img" src="' + getPortrait(h.opp, "p2") + '" alt="' + h.opp.name + '" />' +
                    '<div>' +
                      pxSpan("BOUT " + h.boutNum + ": " + h.opp.name, "80", 0.42) +
                      pxSpan((h.won ? "WIN" : "LOSS") + " (" + h.method + " R" + h.round + ")", "80", 0.38, h.won ? "#3ee87a" : "#ff4b64") +
                    '</div>' +
                  '</div>'
                );
              }).join("") +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="bsb-footer">' +
          '<button id="gp-change-fighter-btn" class="bsb-btn blue-btn" type="button">' +
            pxSpan("CHANGE FIGHTER", "80", 0.64) +
          '</button>' +
          '<button id="gp-retry-btn" class="bsb-btn big-fight" type="button">' +
            pxSpan("TRY AGAIN!", "80", 0.84) +
          '</button>' +
        '</div>' +
      '</div>';

    hydrateFonts(modal);

    document.getElementById("gp-elim-home-btn").onclick = function () {
      playUiClick();
      window.closeGrandPrixMode();
    };
    document.getElementById("gp-change-fighter-btn").onclick = function () {
      playUiClick();
      renderSelectScreen();
    };
    document.getElementById("gp-retry-btn").onclick = function () {
      playUiClick();
      startNewTournament();
    };
  }

  // ==================== SCREEN 4: PRIDE GRAND PRIX CHAMPION TROPHY ====================
  function renderTrophyScreen(winsData) {
    stopWheelAnimation();
    gp.screen = "trophy";
    var modal = getModalEl();
    if (!modal) return;

    var facial = getFacialDamageInfo(gp.p1PunchAccum);
    var koCount = gp.history.filter(function (h) { return h.won && h.method === "KO"; }).length;
    var titles = (winsData && winsData.titles) ? winsData.titles : 1;

    modal.innerHTML =
      '<div class="bsb-screen gp-trophy-screen">' +
        '<img class="gp-trophy-art px-img" src="' + getTrophyImgSrc() + '" alt="PRIDE Grand Prix Trophy" />' +
        '<div class="gp-trophy-vignette"></div>' +

        '<div class="gp-trophy-top">' +
          '<div class="gp-trophy-banner">' +
            pxSpan("PRIDE GRAND PRIX CHAMPION!", "140", 0.28, "#ffc92b") +
          '</div>' +
          '<div class="gp-trophy-sub">' +
            pxSpan(gp.p1Fighter.name + "  -  4-0 UNDEFEATED  (" + koCount + " KO)", "80", 0.54, "#ffffff") +
          '</div>' +
        '</div>' +

        '<div class="gp-trophy-bottom">' +
          '<div class="gp-champ-strip">' +
            '<div class="gp-champ-hero">' +
              '<img class="px-img" src="' + getPortrait(gp.p1Fighter, "p1") + '" alt="' + gp.p1Fighter.name + '" />' +
              '<div class="gp-champ-meta">' +
                pxSpan("GP TITLES: " + titles, "80", 0.46, "#ffc92b") +
                pxSpan("SURVIVED: " + facial.label, "80", 0.40, facial.color) +
              '</div>' +
            '</div>' +

            '<div class="gp-defeated-row">' +
              gp.history.map(function (h) {
                return (
                  '<div class="gp-defeated-chip" title="Bout ' + h.boutNum + ': ' + h.opp.name + '">' +
                    '<img class="px-img" src="' + getPortrait(h.opp, "p2") + '" alt="' + h.opp.name + '" />' +
                    pxSpan("B" + h.boutNum + " " + h.method, "80", 0.34, "#3ee87a") +
                  '</div>'
                );
              }).join("") +
            '</div>' +
          '</div>' +

          '<div class="gp-trophy-actions">' +
            '<button id="gp-trophy-again-btn" class="bsb-btn gold-btn" type="button">' +
              pxSpan("NEW GRAND PRIX", "80", 0.62) +
            '</button>' +
            '<button id="gp-trophy-home-btn" class="bsb-btn blue-btn" type="button">' +
              pxSpan("MAIN MENU", "80", 0.62) +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    hydrateFonts(modal);
    playLockChime();

    document.getElementById("gp-trophy-again-btn").onclick = function () {
      playUiClick();
      renderSelectScreen();
    };
    document.getElementById("gp-trophy-home-btn").onclick = function () {
      playUiClick();
      window.closeGrandPrixMode();
    };
  }

  // ==================== PUBLIC MODAL OPEN / CLOSE & KEYBOARD SHORTCUTS ====================
  window.openGrandPrixMode = function () {
    var modal = getModalEl();
    if (!modal) return;
    window.__GRAND_PRIX_OPEN__ = true;
    modal.style.display = "flex";
    void modal.offsetWidth;
    modal.classList.add("modal-open");
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    if (gp.active) {
      renderWheelScreen();
    } else {
      // Default to PRIDE FC RING venue on first open
      var venues = getVenues();
      for (var i = 0; i < venues.length; i++) {
        if (venues[i].id === "pride") { gp.venueIdx = i; break; }
      }
      renderSelectScreen();
    }
  };

  window.abortGrandPrixRun = function () {
    stopWheelAnimation();
    gp.active = false;
    gp.boutIdx = 0;
    gp.p1PunchAccum = 0;
    gp.totalKdsTaken = 0;
    gp.defeatedIds = [];
    gp.history = [];
    gp.currentOpp = null;
    gp.lastResult = null;
    window.__GRAND_PRIX_FIGHT__ = null;
  };

  window.closeGrandPrixMode = function () {
    window.abortGrandPrixRun();
    window.__GRAND_PRIX_OPEN__ = false;
    var modal = getModalEl();
    if (modal) {
      modal.classList.remove("modal-open");
      setTimeout(function () {
        if (!window.__GRAND_PRIX_OPEN__) modal.style.display = "none";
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

  // Keyboard support inside Grand Prix modal (Arrows, Enter, Space, Escape)
  window.addEventListener("keydown", function (e) {
    if (!window.__GRAND_PRIX_OPEN__) return;
    var key = e.key;
    if (gp.screen === "select") {
      var roster = getP1Roster();
      if (key === "Escape") {
        e.preventDefault();
        window.closeGrandPrixMode();
      } else if (key === "ArrowLeft" && roster.length) {
        e.preventDefault();
        gp.p1Idx = (gp.p1Idx - 1 + roster.length) % roster.length;
        updateSelectFighterCard();
      } else if (key === "ArrowRight" && roster.length) {
        e.preventDefault();
        gp.p1Idx = (gp.p1Idx + 1) % roster.length;
        updateSelectFighterCard();
      } else if (key === "Enter" || key === " ") {
        e.preventDefault();
        playUiClick();
        startNewTournament();
      }
    } else if (gp.screen === "wheel") {
      if (key === "Enter" || key === " ") {
        e.preventDefault();
        if (gp.wheelLocked) {
          playUiClick();
          launchGrandPrixBout();
        } else if (gp.wheelSpinning) {
          finishWheelLock();
        }
      }
    } else if (gp.screen === "trophy" || gp.screen === "eliminated") {
      if (key === "Escape") {
        e.preventDefault();
        window.closeGrandPrixMode();
      }
    }
  }, true);
})();
