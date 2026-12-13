/* =========================================================================
   BIG SHOT MMA — GRAPPLING LAB (LIVE IN-OCTAGON ANIMATED ENGINE)
   100% isolated to Extra Modes -> GRAPPLING LAB (extraMode.grapplingTest).
   ZERO modal popup, ZERO game pause, ZERO Box2D joint fighting/freezes!
   Hides standing actors cleanly via set_alpha(0) and renders BOTH EXACT
   fighters (including CAFs!) with 60fps animations directly on the live
   Octagon mat:
     1) Live Takedown Shoot & Sprawl Clash
     2) Live Mat Slam & Full-Mount Ground & Pound (Elbows / Hammerfists / Block)
     3) Live EA-Style Submission Struggle on the Mat
     4) Live Scramble / Stand-Up back into striking
   ========================================================================= */
(function () {
  "use strict";

  var SUB_NAMES = [
    "REAR NAKED CHOKE",
    "ARM BAR",
    "GUILLOTINE CHOKE",
    "TRIANGLE CHOKE",
    "KIMURA LOCK"
  ];

  var gState = {
    phase: "idle", // "idle" | "sprawl" | "slam" | "gnp" | "sub" | "recover"
    attacker: 1,   // 1 = P1 shooting/top, 2 = P2 shooting/top
    twoPlayer: false,
    difficulty: 2,
    p1CooldownUntil: 0,
    p2CooldownUntil: 0,
    aiNextShootAt: 0,
    // Exact fighter sprites (loaded via BSMMA_RENDERER using state.lastFightCfg)
    p1CharLoaded: -1,
    p2CharLoaded: -1,
    p1Img: null,
    p2Img: null,
    // Anchor X on the Octagon (0..1 fraction of canvas width)
    midPct: 0.5,
    phaseStartMs: 0,
    slamEndsAt: 0,
    recoverEndsAt: 0,
    // Sprawl clash (0 = defender stuffs, 100 = attacker lands TD)
    sprawlMeter: 50,
    sprawlEndsAt: 0,
    // Ground & Pound
    escapeMeter: 0,
    topStrikeCdUntil: 0,
    bottomBlocking: false,
    bottomHurtUntil: 0,
    topStrikeSide: 0,      // 1 = left elbow, 2 = right hammerfist
    topStrikeStartMs: 0,
    topStrikeAnimUntil: 0,
    aiNextActionAt: 0,
    gnpStartedAt: 0,
    // Submission minigame
    subName: "REAR NAKED CHOKE",
    subTapMeter: 0,
    subEscapeMeter: 0,
    subZonePos: 50,
    subZoneWidth: 26,
    subMarkerPos: 50,
    subAiTarget: 50,
    subAiFlipAt: 0,
    // Impact sparks drawn on live canvas
    sparks: [],
    // Input holds
    keys: { p1Left: false, p1Right: false, p2Left: false, p2Right: false, blockHold: false },
    touchDir: 0,
    lastTickMs: 0,
    // Refs
    Engine: null,
    Script: null,
    hudEl: null,
    canvasEl: null,
    ctx: null,
    vignetteEl: null,
    standBarEl: null,
    topStripEl: null,
    botStripEl: null,
    listenersBound: false
  };

  function isGrapplingTestActive() {
    return !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.grapplingTest && !window.__ONLINE_FIGHT_ACTIVE__);
  }

  function getGameAttrs() {
    var E = gState.Engine;
    return (E && E.engine && E.engine.gameAttributes && E.engine.gameAttributes.h) ? E.engine.gameAttributes.h : null;
  }

  function getBridge() {
    return window.__BSMMA_GRAPPLE_BRIDGE__ || null;
  }

  function playSfx(kind) {
    if (window.__BSMMA_MUTED__) return;
    try {
      var sfx = window.BSMMA_SFX;
      if (kind === "slam" && sfx && typeof sfx.playImpact === "function") { sfx.playImpact(1.25); return; }
      if (kind === "hit" && sfx && typeof sfx.playImpact === "function") { sfx.playImpact(0.95); return; }
      if (kind === "block" && sfx && typeof sfx.playBlock === "function") { sfx.playBlock(); return; }
      if (kind === "select" && sfx && typeof sfx.playSelect === "function") { sfx.playSelect(); return; }
      if (kind === "back" && sfx && typeof sfx.playBack === "function") { sfx.playBack(); return; }
      if (gState.Script && gState.Script.playSoundOnChannel && gState.Script.getSound) {
        var sndId = (kind === "slam" || kind === "ko") ? 107 : 105;
        gState.Script.playSoundOnChannel(gState.Script.getSound(sndId), 1);
      }
    } catch (e) {}
  }

  function findFighterByEngineId(engineId, isP1) {
    var idNum = Number(engineId);
    if (idNum >= 900 && window.__CUSTOM_FIGHTERS__) {
      var cr = Array.isArray(window.__CUSTOM_FIGHTERS__.custom) ? window.__CUSTOM_FIGHTERS__.custom : [];
      for (var c = 0; c < cr.length; c++) {
        if (Number(cr[c].id) === idNum) return cr[c];
      }
    }
    var regF = (window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.fighters)) ? window.BSMMA_REGISTRY.fighters : [];
    for (var i = 0; i < regF.length; i++) {
      if (isP1 ? regF[i].p1EngineId === idNum : regF[i].p2EngineId === idNum) return regF[i];
    }
    return regF[0] || null;
  }

  function ensureFighterSpritesLoaded() {
    var b = getBridge();
    if (!b || !window.BSMMA_RENDERER || typeof window.BSMMA_RENDERER.renderFighterFaceOff !== "function") return;
    var p1Id = b.getP1Char();
    var p2Id = b.getP2Char();
    if (gState.p1CharLoaded !== p1Id || !gState.p1Img) {
      gState.p1CharLoaded = p1Id;
      var f1 = findFighterByEngineId(p1Id, true);
      if (f1) {
        var im1 = new Image();
        gState.p1Img = im1;
        window.BSMMA_RENDERER.renderFighterFaceOff(im1, f1, true);
      }
    }
    if (gState.p2CharLoaded !== p2Id || !gState.p2Img) {
      gState.p2CharLoaded = p2Id;
      var f2 = findFighterByEngineId(p2Id, false);
      if (f2) {
        var im2 = new Image();
        gState.p2Img = im2;
        window.BSMMA_RENDERER.renderFighterFaceOff(im2, f2, false);
      }
    }
  }

  function ensureHud() {
    if (!gState.hudEl) {
      var hud = document.getElementById("bsmma-grapple-hud");
      if (!hud) {
        hud = document.createElement("div");
        hud.id = "bsmma-grapple-hud";
        document.body.appendChild(hud);
      }
      gState.hudEl = hud;
    }
    if (!gState.canvasEl) {
      var c = document.createElement("canvas");
      c.id = "grp-live-canvas";
      gState.hudEl.appendChild(c);
      gState.canvasEl = c;
      gState.ctx = c.getContext("2d");
    }
    if (!gState.vignetteEl) {
      var v = document.createElement("div");
      v.className = "grp-sub-vignette";
      gState.hudEl.appendChild(v);
      gState.vignetteEl = v;
    }
    if (!gState.standBarEl) {
      var bar = document.createElement("div");
      bar.className = "grp-stand-bar";
      bar.innerHTML =
        '<span class="grp-stand-tag">GRAPPLING LAB</span>' +
        '<button id="grp-btn-td" class="grp-shoot-btn" type="button">TAKEDOWN [G]</button>' +
        '<span id="grp-stand-hint" class="grp-stand-hint">MOVE CLOSE &amp; PRESS G</span>';
      gState.hudEl.appendChild(bar);
      gState.standBarEl = bar;

      var tdBtn = bar.querySelector("#grp-btn-td");
      if (tdBtn) {
        tdBtn.addEventListener("pointerdown", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          attemptTakedown(1);
        });
      }
    }
    if (!gState.listenersBound) {
      gState.listenersBound = true;
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("keyup", onKeyUp, true);
    }
  }

  function clearActiveStrips() {
    if (gState.topStripEl && gState.topStripEl.parentNode) gState.topStripEl.parentNode.removeChild(gState.topStripEl);
    if (gState.botStripEl && gState.botStripEl.parentNode) gState.botStripEl.parentNode.removeChild(gState.botStripEl);
    gState.topStripEl = null;
    gState.botStripEl = null;
    if (gState.canvasEl) gState.canvasEl.style.display = "none";
    if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "inset 0 0 90px rgba(225, 14, 45, 0)";
  }

  function spawnSpark(x, y, color, text) {
    gState.sparks.push({
      x: x,
      y: y,
      color: color || "#ffee00",
      text: text || "",
      born: Date.now(),
      life: 360
    });
  }

  function attemptTakedown(shooter) {
    if (!isGrapplingTestActive()) return false;
    if (gState.phase !== "idle") return false;
    var h = getGameAttrs();
    if (!h || h.RoundOver || h.fightOver || h.P1out || h.p2out || h.Paused) return false;
    var now = Date.now();
    if (shooter === 1 && now < gState.p1CooldownUntil) return false;
    if (shooter === 2 && now < gState.p2CooldownUntil) return false;

    var b = getBridge();
    var dist = b ? b.getDistance() : 120;
    if (dist > 265) {
      playSfx("back");
      if (gState.standBarEl) {
        var hint = gState.standBarEl.querySelector("#grp-stand-hint");
        if (hint) hint.textContent = "MOVE CLOSER TO SHOOT!";
      }
      return false;
    }

    ensureFighterSpritesLoaded();

    gState.twoPlayer = !!(h["2player"]);
    gState.difficulty = Math.max(1, Math.min(3, Number(h.DifficultyLevel || 2)));
    gState.attacker = shooter;
    gState.phase = "sprawl";
    gState.phaseStartMs = now;
    gState.lastTickMs = now;
    gState.midPct = b ? b.getFighterMidPct() : 0.5;
    gState.sparks = [];

    var defHp = shooter === 1 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
    var defMax = shooter === 1 ? Math.max(75, Number(h.P2MaxHP || 80)) : Math.max(75, Number(h.P1MaxHP || 75));
    var defRocked = shooter === 1 ? !!h.P2Stuned : !!h.P1Stun;
    var startBias = 54;
    if (dist < 145) startBias += 8;
    if (defRocked) startBias += 18;
    if (defHp / defMax < 0.35) startBias += 10;
    gState.sprawlMeter = Math.max(36, Math.min(84, startBias));
    gState.sprawlEndsAt = now + 1350;
    gState.aiNextActionAt = now + 200;

    // Safely hide standing Box2D actors (zero joint fighting!) and show live grappling canvas!
    if (b) {
      b.setFightersVisible(false);
      b.shake(0.005, 0.16);
    }
    playSfx("select");
    spawnSpark(0.5, 0.45, "#ffee00", dist < 130 ? "DOUBLE LEG!" : "SINGLE LEG!");
    mountStrips();
    return true;
  }

  function enterMatSlamToGnP() {
    var now = Date.now();
    var b = getBridge();
    gState.phase = "slam";
    gState.phaseStartMs = now;
    gState.slamEndsAt = now + 300;
    playSfx("slam");
    if (b) b.shake(0.009, 0.32);
    spawnSpark(0.5, 0.62, "#ffee00", "TAKEDOWN!");
  }

  function enterGroundAndPound() {
    var now = Date.now();
    gState.phase = "gnp";
    gState.phaseStartMs = now;
    gState.gnpStartedAt = now;
    gState.escapeMeter = 10;
    gState.topStrikeCdUntil = now + 240;
    gState.bottomBlocking = false;
    gState.bottomHurtUntil = 0;
    gState.topStrikeSide = 0;
    gState.topStrikeAnimUntil = 0;
    gState.aiNextActionAt = now + 380;
    mountStrips();
  }

  function enterSubmission() {
    var now = Date.now();
    var b = getBridge();
    gState.phase = "sub";
    gState.phaseStartMs = now;
    gState.subName = SUB_NAMES[Math.floor(Math.random() * SUB_NAMES.length)];
    gState.subTapMeter = 12;
    gState.subEscapeMeter = 0;
    gState.subZonePos = 50;
    gState.subMarkerPos = 50 + (Math.random() < 0.5 ? -14 : 14);
    gState.subZoneWidth = 27;
    gState.subAiTarget = 25 + Math.random() * 50;
    gState.subAiFlipAt = now + 520;
    gState.touchDir = 0;

    playSfx("slam");
    if (b) b.shake(0.006, 0.22);
    spawnSpark(0.5, 0.54, "#ffee00", gState.subName + "!");
    mountStrips();
  }

  function releaseToStanding(calloutText, stuffedShooter) {
    var now = Date.now();
    gState.phase = "recover";
    gState.phaseStartMs = now;
    gState.recoverEndsAt = now + 240;
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.touchDir = 0;
    gState.bottomBlocking = false;

    if (stuffedShooter === 1) gState.p1CooldownUntil = now + 4800;
    else if (stuffedShooter === 2) gState.p2CooldownUntil = now + 4800;
    else {
      gState.p1CooldownUntil = now + 4200;
      gState.p2CooldownUntil = now + 4200;
    }
    gState.aiNextShootAt = now + 7500 + Math.random() * 5500;
    if (calloutText) spawnSpark(0.5, 0.48, "#38bdf8", calloutText);
    if (gState.topStripEl && gState.topStripEl.parentNode) gState.topStripEl.parentNode.removeChild(gState.topStripEl);
    if (gState.botStripEl && gState.botStripEl.parentNode) gState.botStripEl.parentNode.removeChild(gState.botStripEl);
    gState.topStripEl = null;
    gState.botStripEl = null;
    if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "inset 0 0 90px rgba(225, 14, 45, 0)";
  }

  function finishRecoveryToIdle() {
    var b = getBridge();
    gState.phase = "idle";
    if (b) b.setFightersVisible(true);
    clearActiveStrips();
    var h = getGameAttrs();
    if (h) {
      h.canPunch = true;
      h.canPunch2 = true;
    }
  }

  function finishByStoppage(loserSide, methodLabel) {
    var b = getBridge();
    gState.phase = "idle";
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.touchDir = 0;
    clearActiveStrips();
    var h = getGameAttrs();
    if (h) {
      h.canPunch = true;
      h.canPunch2 = true;
    }
    playSfx("ko");
    if (b && typeof b.finishFight === "function") {
      b.finishFight(loserSide, methodLabel);
    }
  }

  function doTopStrike(sideHand) {
    if (gState.phase !== "gnp") return;
    var now = Date.now();
    if (now < gState.topStrikeCdUntil) return;
    gState.topStrikeCdUntil = now + 270;
    gState.topStrikeSide = sideHand;
    gState.topStrikeStartMs = now;
    gState.topStrikeAnimUntil = now + 220;

    var h = getGameAttrs();
    var b = getBridge();
    if (!h) return;
    var defSide = gState.attacker === 1 ? 2 : 1;
    var blocked = !!gState.bottomBlocking;
    var dmg = blocked ? 2.2 : (6.8 + Math.random() * 2.4);

    if (defSide === 2) h.P2HP = Math.max(0, Number(h.P2HP || 0) - dmg);
    else h.P1HP = Math.max(0, Number(h.P1HP || 0) - dmg);

    if (blocked) {
      playSfx("block");
      spawnSpark(0.5, 0.58, "#38bdf8", "BLOCKED!");
      gState.escapeMeter = Math.min(100, gState.escapeMeter + 4.5);
    } else {
      playSfx("hit");
      gState.bottomHurtUntil = now + 180;
      if (b) b.shake(0.007, 0.16);
      spawnSpark(0.5, 0.58, "#e10e2d", sideHand === 1 ? "ELBOW!" : "HAMMERFIST!");
      gState.escapeMeter = Math.max(0, gState.escapeMeter - 3.5);
    }

    var remHp = defSide === 2 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
    if (remHp <= 0) {
      finishByStoppage(defSide, "G&P TKO!");
    }
  }

  function doBottomScrambleTap() {
    if (gState.phase !== "gnp" || gState.bottomBlocking) return;
    gState.escapeMeter = Math.min(100, gState.escapeMeter + 10.5);
    playSfx("select");
    if (gState.escapeMeter >= 100) {
      releaseToStanding("SCRAMBLE!", 0);
    }
  }

  function doSprawlDrive() {
    if (gState.phase !== "sprawl") return;
    gState.sprawlMeter = Math.min(100, gState.sprawlMeter + 10);
    if (gState.sprawlMeter >= 100) enterMatSlamToGnP();
  }

  function doSprawlStuff() {
    if (gState.phase !== "sprawl") return;
    gState.sprawlMeter = Math.max(0, gState.sprawlMeter - 14);
    playSfx("block");
    if (gState.sprawlMeter <= 0) {
      releaseToStanding("SPRAWL! STUFFED!", gState.attacker);
    }
  }

  function onKeyDown(ev) {
    if (!isGrapplingTestActive()) return;
    var k = ev.key || "";
    var kl = k.toLowerCase();

    if (gState.phase === "idle") {
      if (kl === "g" && !ev.repeat) {
        if (attemptTakedown(1)) { ev.preventDefault(); ev.stopPropagation(); }
      } else if (gState.twoPlayer && (kl === "l" || k === "/") && !ev.repeat) {
        if (attemptTakedown(2)) { ev.preventDefault(); ev.stopPropagation(); }
      }
      return;
    }
    if (gState.phase === "recover" || gState.phase === "slam") return;

    if ([" ", "Enter", "Shift", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(k) !== -1 ||
        ["a", "d", "s", "g", "j", "k", "z", "x", "b", "c", "l"].indexOf(kl) !== -1) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    if (gState.phase === "sprawl") {
      if (ev.repeat) return;
      if (gState.attacker === 1) {
        if (kl === "g" || k === " " || k === "Enter" || kl === "j" || kl === "k") doSprawlDrive();
        if (gState.twoPlayer && (k === "Shift" || kl === "l" || k === "ArrowDown")) doSprawlStuff();
      } else {
        if (k === "Shift" || kl === "b" || k === " " || k === "ArrowDown") doSprawlStuff();
        if (gState.twoPlayer && (kl === "l" || k === "Enter")) doSprawlDrive();
      }
      return;
    }

    if (gState.phase === "gnp") {
      var topIsP1 = (gState.attacker === 1);
      if (topIsP1) {
        if (!ev.repeat) {
          if (kl === "j" || kl === "z" || k === "ArrowLeft") doTopStrike(1);
          else if (kl === "k" || kl === "x" || k === "ArrowRight") doTopStrike(2);
          else if (kl === "s" || kl === "c") enterSubmission();
        }
        if (gState.twoPlayer) {
          if (k === "Shift" || kl === "l") gState.keys.blockHold = true;
          if (!ev.repeat && (k === " " || k === "Enter" || k === "ArrowUp")) doBottomScrambleTap();
        }
      } else {
        if (k === "Shift" || kl === "b") gState.keys.blockHold = true;
        if (!ev.repeat && (k === " " || k === "Enter" || k === "ArrowUp")) doBottomScrambleTap();
        if (gState.twoPlayer && !ev.repeat) {
          if (kl === "j" || k === "ArrowLeft") doTopStrike(1);
          else if (kl === "k" || k === "ArrowRight") doTopStrike(2);
          else if (kl === "s" || kl === "l") enterSubmission();
        }
      }
      return;
    }

    if (gState.phase === "sub") {
      if (kl === "a") gState.keys.p1Left = true;
      if (kl === "d") gState.keys.p1Right = true;
      if (k === "ArrowLeft") {
        if (gState.twoPlayer) gState.keys.p2Left = true;
        else gState.keys.p1Left = true;
      }
      if (k === "ArrowRight") {
        if (gState.twoPlayer) gState.keys.p2Right = true;
        else gState.keys.p1Right = true;
      }
    }
  }

  function onKeyUp(ev) {
    var k = ev.key || "";
    var kl = k.toLowerCase();
    if (kl === "a") gState.keys.p1Left = false;
    if (kl === "d") gState.keys.p1Right = false;
    if (k === "ArrowLeft") { gState.keys.p2Left = false; gState.keys.p1Left = false; }
    if (k === "ArrowRight") { gState.keys.p2Right = false; gState.keys.p1Right = false; }
    if (k === "Shift" || kl === "b" || kl === "l") gState.keys.blockHold = false;
  }

  function mountStrips() {
    ensureHud();
    if (gState.topStripEl && gState.topStripEl.parentNode) gState.topStripEl.parentNode.removeChild(gState.topStripEl);
    if (gState.botStripEl && gState.botStripEl.parentNode) gState.botStripEl.parentNode.removeChild(gState.botStripEl);
    gState.topStripEl = null;
    gState.botStripEl = null;

    var topIsP1 = (gState.attacker === 1);
    var topStrip = document.createElement("div");
    topStrip.className = "grp-top-strip" + (gState.phase === "sub" ? " sub-mode" : "");

    var botStrip = document.createElement("div");
    botStrip.className = "grp-bottom-strip" + (gState.phase === "sub" ? " sub-mode" : "");

    if (gState.phase === "sprawl") {
      topStrip.innerHTML =
        '<div class="grp-strip-head"><span class="grp-strip-title">TAKEDOWN CLASH</span><span id="grp-sprawl-pct">50%</span></div>' +
        '<div class="grp-bar-track"><div id="grp-sprawl-fill" class="grp-bar-fill crimson" style="width:50%"></div><div class="grp-bar-midline"></div></div>';
      botStrip.innerHTML =
        '<div class="grp-actions">' +
          (topIsP1
            ? '<button id="grp-act-drive" class="grp-btn atk" type="button">DRIVE TAKEDOWN [G / SPACE]</button>'
            : '<button id="grp-act-stuff" class="grp-btn def" type="button">SPRAWL / STUFF! [SHIFT / SPACE]</button>') +
        '</div>';
    } else if (gState.phase === "gnp") {
      topStrip.innerHTML =
        '<div class="grp-strip-head"><span class="grp-strip-title">GROUND &amp; POUND</span><span>ESCAPE: <b id="grp-esc-pct">0%</b></span></div>' +
        '<div class="grp-bar-track"><div id="grp-esc-fill" class="grp-bar-fill cyan" style="width:0%"></div></div>';
      botStrip.innerHTML =
        '<div class="grp-actions">' +
          (topIsP1
            ? '<button id="grp-act-left" class="grp-btn atk" type="button">ELBOW [J]</button>' +
              '<button id="grp-act-right" class="grp-btn atk" type="button">HAMMERFIST [K]</button>' +
              '<button id="grp-act-sub" class="grp-btn sub" type="button">LOCK SUB [S]</button>'
            : '<button id="grp-act-block" class="grp-btn def" type="button">HOLD BLOCK [SHIFT]</button>' +
              '<button id="grp-act-esc" class="grp-btn sub" type="button">SCRAMBLE [SPACE]</button>') +
        '</div>' +
        '<div class="grp-hint">' +
          (topIsP1 ? 'J / K: Ground Strikes  •  S: Lock Submission' : 'Hold SHIFT to Block  •  Mash SPACE to Stand Up') +
        '</div>';
    } else if (gState.phase === "sub") {
      topStrip.innerHTML =
        '<div class="grp-strip-head"><span class="grp-strip-title">' + gState.subName + '</span><span style="color:#ff4d6d;">TAP: <b id="grp-tap-pct">0%</b> &nbsp;|&nbsp; <span style="color:#38bdf8;">ESC: <b id="grp-subesc-pct">0%</b></span></span></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
          '<div class="grp-bar-track" style="height:12px;"><div id="grp-tap-fill" class="grp-bar-fill crimson" style="width:0%"></div></div>' +
          '<div class="grp-bar-track" style="height:12px;"><div id="grp-subesc-fill" class="grp-bar-fill cyan" style="width:0%"></div></div>' +
        '</div>';
      botStrip.innerHTML =
        '<div class="grp-sub-track">' +
          '<div id="grp-sub-zone" class="grp-sub-zone" style="left:36%;width:27%;"></div>' +
          '<div id="grp-sub-marker" class="grp-sub-marker" style="left:50%;"></div>' +
        '</div>' +
        '<div class="grp-actions">' +
          '<button id="grp-sub-left" class="grp-btn ' + (topIsP1 ? "atk" : "def") + '" type="button">◀ LEFT [A]</button>' +
          '<button id="grp-sub-right" class="grp-btn ' + (topIsP1 ? "atk" : "def") + '" type="button">RIGHT [D] ▶</button>' +
        '</div>' +
        '<div class="grp-hint">' +
          (topIsP1 ? 'Keep the RED CHOKE ZONE over the GOLD MARKER to force the TAP OUT!' : 'Dodge the RED ZONE with your GOLD MARKER to ESCAPE!') +
        '</div>';
    }

    gState.hudEl.appendChild(topStrip);
    gState.hudEl.appendChild(botStrip);
    gState.topStripEl = topStrip;
    gState.botStripEl = botStrip;

    function bindTap(sel, fn) {
      var btn = botStrip.querySelector(sel);
      if (!btn) return;
      btn.addEventListener("pointerdown", function (ev) { ev.preventDefault(); fn(); });
    }
    bindTap("#grp-act-drive", doSprawlDrive);
    bindTap("#grp-act-stuff", doSprawlStuff);
    bindTap("#grp-act-left", function () { doTopStrike(1); });
    bindTap("#grp-act-right", function () { doTopStrike(2); });
    bindTap("#grp-act-sub", enterSubmission);
    bindTap("#grp-act-esc", doBottomScrambleTap);

    var blkBtn = botStrip.querySelector("#grp-act-block");
    if (blkBtn) {
      blkBtn.addEventListener("pointerdown", function (ev) { ev.preventDefault(); gState.keys.blockHold = true; });
      blkBtn.addEventListener("pointerup", function () { gState.keys.blockHold = false; });
      blkBtn.addEventListener("pointerleave", function () { gState.keys.blockHold = false; });
      blkBtn.addEventListener("pointercancel", function () { gState.keys.blockHold = false; });
    }
    var subL = botStrip.querySelector("#grp-sub-left");
    var subR = botStrip.querySelector("#grp-sub-right");
    if (subL) {
      subL.addEventListener("pointerdown", function (ev) { ev.preventDefault(); gState.touchDir = -1; });
      subL.addEventListener("pointerup", function () { if (gState.touchDir === -1) gState.touchDir = 0; });
      subL.addEventListener("pointerleave", function () { if (gState.touchDir === -1) gState.touchDir = 0; });
      subL.addEventListener("pointercancel", function () { if (gState.touchDir === -1) gState.touchDir = 0; });
    }
    if (subR) {
      subR.addEventListener("pointerdown", function (ev) { ev.preventDefault(); gState.touchDir = 1; });
      subR.addEventListener("pointerup", function () { if (gState.touchDir === 1) gState.touchDir = 0; });
      subR.addEventListener("pointerleave", function () { if (gState.touchDir === 1) gState.touchDir = 0; });
      subR.addEventListener("pointercancel", function () { if (gState.touchDir === 1) gState.touchDir = 0; });
    }
  }

  function updateStripUI() {
    var t = gState.topStripEl;
    var b = gState.botStripEl;
    if (!t || !b) return;

    if (gState.phase === "sprawl") {
      var sf = t.querySelector("#grp-sprawl-fill");
      var sp = t.querySelector("#grp-sprawl-pct");
      if (sf) sf.style.width = Math.round(gState.sprawlMeter) + "%";
      if (sp) sp.textContent = Math.round(gState.sprawlMeter) + "%";
    } else if (gState.phase === "gnp") {
      var ef = t.querySelector("#grp-esc-fill");
      var ep = t.querySelector("#grp-esc-pct");
      if (ef) ef.style.width = Math.round(gState.escapeMeter) + "%";
      if (ep) ep.textContent = Math.round(gState.escapeMeter) + "%";
    } else if (gState.phase === "sub") {
      var zEl = b.querySelector("#grp-sub-zone");
      var mkEl = b.querySelector("#grp-sub-marker");
      var halfW = gState.subZoneWidth / 2;
      var overlapping = Math.abs(gState.subMarkerPos - gState.subZonePos) <= (halfW + 2.5);
      if (zEl) {
        zEl.style.left = (gState.subZonePos - halfW).toFixed(2) + "%";
        zEl.style.width = gState.subZoneWidth + "%";
        zEl.classList.toggle("locked", overlapping);
      }
      if (mkEl) mkEl.style.left = gState.subMarkerPos.toFixed(2) + "%";
      var tf = t.querySelector("#grp-tap-fill");
      var tp = t.querySelector("#grp-tap-pct");
      var sef = t.querySelector("#grp-subesc-fill");
      var sep = t.querySelector("#grp-subesc-pct");
      if (tf) tf.style.width = Math.round(gState.subTapMeter) + "%";
      if (tp) tp.textContent = Math.round(gState.subTapMeter) + "%";
      if (sef) sef.style.width = Math.round(gState.subEscapeMeter) + "%";
      if (sep) sep.textContent = Math.round(gState.subEscapeMeter) + "%";
      if (gState.vignetteEl) {
        var alpha = Math.max(0, (gState.subTapMeter - 25) / 110);
        gState.vignetteEl.style.boxShadow = "inset 0 0 110px rgba(225, 14, 45, " + alpha.toFixed(2) + ")";
      }
    }
  }

  // ==================== 60FPS PIXEL-ART IN-OCTAGON ANIMATION RENDERER ====================
  function renderLiveGrappleCanvas(now) {
    var c = gState.canvasEl;
    var ctx = gState.ctx;
    if (!c || !ctx) return;

    if (gState.phase === "idle") {
      c.style.display = "none";
      return;
    }
    c.style.display = "block";

    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    if (c.width !== vw || c.height !== vh) {
      c.width = vw;
      c.height = vh;
    }
    ctx.clearRect(0, 0, vw, vh);
    ctx.imageSmoothingEnabled = false;

    var atkIsP1 = (gState.attacker === 1);
    var atkImg = atkIsP1 ? gState.p1Img : gState.p2Img;
    var defImg = atkIsP1 ? gState.p2Img : gState.p1Img;
    var dir = atkIsP1 ? 1 : -1;

    // Anchor fighters directly onto the Octagon canvas floor (~74% viewport height)
    var matY = vh * 0.72;
    var baseX = vw * gState.midPct;
    var figH = Math.min(vh * 0.44, 340);

    function drawFighter(img, x, y, deg, scaleX, scaleY, tint) {
      if (!img || !img.complete || !(img.naturalWidth > 0)) return;
      var aspect = img.naturalWidth / img.naturalHeight;
      var dh = figH * (scaleY || 1);
      var dw = dh * aspect * (scaleX || 1);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(deg * Math.PI / 180);
      if (tint === "hurt") {
        ctx.filter = "brightness(1.75) saturate(1.6)";
      } else if (tint === "block") {
        ctx.filter = "drop-shadow(0 0 12px rgba(56,189,248,0.9))";
      }
      ctx.drawImage(img, -dw * 0.5, -dh * 0.85, dw, dh);
      ctx.restore();
    }

    // Soft mat shadow beneath both fighters
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(baseX, matY + figH * 0.08, figH * 0.65, figH * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (gState.phase === "sprawl") {
      var pushPx = ((gState.sprawlMeter - 50) / 50) * (vw * 0.08) * dir;
      var driveBob = Math.sin(now * 0.04) * 5;
      var defX = baseX + figH * 0.24 * dir + pushPx;
      var atkX = baseX - figH * 0.22 * dir + pushPx + driveBob;
      // Defender sprawling back
      drawFighter(defImg, defX, matY - figH * 0.04, -26 * dir, 1, 0.96);
      // Shooter ducking low into legs/hips
      drawFighter(atkImg, atkX, matY + figH * 0.07, 36 * dir, 1.02, 0.92);
    } else if (gState.phase === "slam") {
      var p = Math.min(1, (now - gState.phaseStartMs) / 300);
      var ease = p * p;
      var defDeg = (-26 + (-58 * ease)) * dir;
      var defY = matY + figH * (0.04 + 0.14 * ease);
      var atkDeg = (36 - 8 * ease) * dir;
      var atkY = matY + figH * (0.02 + 0.04 * ease);
      drawFighter(defImg, baseX + figH * 0.14 * dir, defY, defDeg, 1, 0.94);
      drawFighter(atkImg, baseX - figH * 0.10 * dir, atkY, atkDeg, 1, 0.96);
    } else if (gState.phase === "gnp") {
      var hurtNow = (now < gState.bottomHurtUntil);
      var joltX = hurtNow ? (Math.sin(now * 0.11) * 9 * dir) : 0;
      var defTint = hurtNow ? "hurt" : (gState.bottomBlocking ? "block" : null);
      // Bottom fighter flat on their back on the canvas
      drawFighter(defImg, baseX + figH * 0.14 * dir + joltX, matY + figH * 0.19, -84 * dir, 1, 0.94, defTint);

      // Top fighter postured up in Full Mount with real windup -> elbow/hammerfist smash!
      var topX = baseX - figH * 0.12 * dir;
      var topY = matY + figH * 0.03 + Math.sin(now * 0.01) * 4;
      var topDeg = 24 * dir;
      var topScale = 1.0;
      if (now < gState.topStrikeAnimUntil) {
        var sp = (now - gState.topStrikeStartMs) / 220;
        if (sp < 0.32) {
          // Windup: rear back & posture tall
          topY -= figH * 0.09;
          topDeg = 6 * dir;
        } else {
          // Smash down into bottom fighter!
          var sm = Math.sin(((sp - 0.32) / 0.68) * Math.PI);
          topX += figH * 0.12 * sm * dir;
          topY += figH * 0.11 * sm;
          topDeg = (gState.topStrikeSide === 1 ? 52 : 60) * dir;
          topScale = 1.06;
        }
      }
      drawFighter(atkImg, topX, topY, topDeg, topScale, topScale);
    } else if (gState.phase === "sub") {
      var strain = 2 + (gState.subTapMeter / 100) * 7;
      var sx = Math.sin(now * 0.06) * strain;
      var sy = Math.cos(now * 0.08) * (strain * 0.5);
      // Defender cinched on mat
      drawFighter(defImg, baseX + figH * 0.10 * dir + sx, matY + figH * 0.19 + sy, -86 * dir, 1, 0.94, gState.subTapMeter > 55 ? "hurt" : null);
      // Attacker wrapped tight over neck/arm
      drawFighter(atkImg, baseX - figH * 0.02 * dir - sx * 0.5, matY + figH * 0.11 - sy * 0.5, 58 * dir, 1.02, 0.96);
    } else if (gState.phase === "recover") {
      var rp = Math.min(1, (now - gState.phaseStartMs) / 240);
      var sep = figH * (0.20 + 0.28 * rp);
      drawFighter(defImg, baseX + sep * dir, matY + figH * 0.15 * (1 - rp), -50 * (1 - rp) * dir, 1, 1);
      drawFighter(atkImg, baseX - sep * dir, matY + figH * 0.08 * (1 - rp), 30 * (1 - rp) * dir, 1, 1);
    }

    // Render crisp impact burst rings & callouts
    for (var i = gState.sparks.length - 1; i >= 0; i--) {
      var s = gState.sparks[i];
      var age = (now - s.born) / s.life;
      if (age >= 1) {
        gState.sparks.splice(i, 1);
        continue;
      }
      var px = vw * s.x;
      var py = vh * s.y - age * 36;
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4 * (1 - age);
      ctx.beginPath();
      ctx.arc(px, py + 24, 14 + age * 46, 0, Math.PI * 2);
      ctx.stroke();
      if (s.text) {
        ctx.font = "900 " + Math.round(Math.max(20, vh * 0.036)) + "px Calibri, Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#000000";
        ctx.fillText(s.text, px + 2, py + 2);
        ctx.fillStyle = s.color;
        ctx.fillText(s.text, px, py);
      }
      ctx.restore();
    }
  }

  function stepGrappleLogic(now, dt, h) {
    var diffMult = gState.difficulty === 1 ? 0.78 : (gState.difficulty === 3 ? 1.25 : 1.0);

    // Keep standing punches locked while grappling
    h.canPunch = false;
    h.canPunch2 = false;

    if (gState.phase === "slam") {
      if (now >= gState.slamEndsAt) enterGroundAndPound();
      return;
    }
    if (gState.phase === "recover") {
      if (now >= gState.recoverEndsAt) finishRecoveryToIdle();
      return;
    }

    if (gState.phase === "sprawl") {
      if (!gState.twoPlayer && now >= gState.aiNextActionAt) {
        gState.aiNextActionAt = now + (220 + Math.random() * 160) / diffMult;
        if (gState.attacker === 1) {
          gState.sprawlMeter = Math.max(0, gState.sprawlMeter - (7.5 * diffMult));
        } else {
          gState.sprawlMeter = Math.min(100, gState.sprawlMeter + (8.5 * diffMult));
        }
      }
      if (gState.sprawlMeter >= 100) enterMatSlamToGnP();
      else if (gState.sprawlMeter <= 0) releaseToStanding("SPRAWL! STUFFED!", gState.attacker);
      else if (now >= gState.sprawlEndsAt) {
        if (gState.sprawlMeter >= 50) enterMatSlamToGnP();
        else releaseToStanding("SPRAWL! STUFFED!", gState.attacker);
      }
    } else if (gState.phase === "gnp") {
      var topIsP1 = (gState.attacker === 1);
      if (topIsP1) {
        gState.bottomBlocking = gState.twoPlayer ? gState.keys.blockHold : gState.bottomBlocking;
        if (!gState.twoPlayer && now >= gState.aiNextActionAt) {
          gState.aiNextActionAt = now + (360 + Math.random() * 260) / diffMult;
          if (Math.random() < 0.45) {
            gState.bottomBlocking = true;
          } else {
            gState.bottomBlocking = false;
            gState.escapeMeter = Math.min(100, gState.escapeMeter + (8.5 * diffMult));
          }
        }
      } else {
        gState.bottomBlocking = gState.keys.blockHold;
        if (!gState.twoPlayer && now >= gState.aiNextActionAt) {
          gState.aiNextActionAt = now + (440 + Math.random() * 260) / diffMult;
          var p1HpNow = Number(h.P1HP || 50);
          if (now - gState.gnpStartedAt > 2600 && (p1HpNow < 32 || Math.random() < 0.24)) {
            enterSubmission();
          } else {
            doTopStrike(Math.random() < 0.5 ? 1 : 2);
          }
        }
      }

      if (!gState.bottomBlocking) {
        gState.escapeMeter = Math.min(100, gState.escapeMeter + dt * 3.8);
      }
      if (gState.escapeMeter >= 100) {
        releaseToStanding("SCRAMBLE!", 0);
      }
    } else if (gState.phase === "sub") {
      var topIsP1Sub = (gState.attacker === 1);
      var p1Dir = (gState.keys.p1Right ? 1 : 0) - (gState.keys.p1Left ? 1 : 0);
      if (p1Dir === 0) p1Dir = gState.touchDir;
      var p2Dir = (gState.keys.p2Right ? 1 : 0) - (gState.keys.p2Left ? 1 : 0);

      if (topIsP1Sub) {
        gState.subZonePos += p1Dir * 62 * dt;
        if (gState.twoPlayer) {
          gState.subMarkerPos += p2Dir * 72 * dt;
        } else {
          if (now >= gState.subAiFlipAt) {
            gState.subAiFlipAt = now + (360 + Math.random() * 440) / diffMult;
            gState.subAiTarget = (gState.subZonePos > 50)
              ? (10 + Math.random() * 34)
              : (56 + Math.random() * 34);
          }
          var dErr = gState.subAiTarget - gState.subMarkerPos;
          if (Math.abs(dErr) > 2) gState.subMarkerPos += Math.sign(dErr) * (54 * diffMult) * dt;
        }
      } else {
        gState.subMarkerPos += p1Dir * 72 * dt;
        if (gState.twoPlayer) {
          gState.subZonePos += p2Dir * 62 * dt;
        } else {
          var aErr = gState.subMarkerPos - gState.subZonePos;
          if (Math.abs(aErr) > 2.5) gState.subZonePos += Math.sign(aErr) * (48 * diffMult) * dt;
        }
      }

      var halfW = gState.subZoneWidth / 2;
      gState.subZonePos = Math.max(halfW, Math.min(100 - halfW, gState.subZonePos));
      gState.subMarkerPos = Math.max(5, Math.min(95, gState.subMarkerPos));

      var overlapping = Math.abs(gState.subMarkerPos - gState.subZonePos) <= (halfW + 2.5);
      var defHpSub = Number(topIsP1Sub ? (h.P2HP || 40) : (h.P1HP || 40));
      var lowHpBonus = defHpSub < 30 ? 1.32 : (defHpSub < 50 ? 1.12 : 1.0);

      if (overlapping) {
        gState.subTapMeter = Math.min(100, gState.subTapMeter + dt * 21.5 * lowHpBonus);
      } else {
        gState.subEscapeMeter = Math.min(100, gState.subEscapeMeter + dt * 20.5);
      }

      if (gState.subTapMeter >= 100) {
        finishByStoppage(topIsP1Sub ? 2 : 1, "SUBMISSION! TAP OUT!");
      } else if (gState.subEscapeMeter >= 100) {
        releaseToStanding("ESCAPED!", 0);
      }
    }

    updateStripUI();
  }

  function tick(Engine, Script) {
    gState.Engine = Engine;
    gState.Script = Script;

    if (!isGrapplingTestActive()) {
      cleanup();
      return;
    }

    var h = getGameAttrs();
    var inActiveFight = !!(h && !h.RoundOver && !h.fightOver && !h.P1out && !h.p2out && !h.Paused);
    if (!inActiveFight) {
      if (gState.standBarEl) gState.standBarEl.style.display = "none";
      if (gState.phase !== "idle") finishRecoveryToIdle();
      return;
    }

    ensureHud();
    ensureFighterSpritesLoaded();

    if (gState.standBarEl) {
      gState.standBarEl.style.display = (gState.phase === "idle") ? "flex" : "none";
    }

    var now = Date.now();
    var dt = gState.lastTickMs ? Math.min(0.05, Math.max(0.004, (now - gState.lastTickMs) / 1000)) : 0.016;
    gState.lastTickMs = now;

    if (gState.phase !== "idle") {
      stepGrappleLogic(now, dt, h);
      renderLiveGrappleCanvas(now);
      return;
    }

    var b = getBridge();
    var dist = b ? b.getDistance() : 140;
    var inRange = dist <= 235;

    if (gState.standBarEl) {
      gState.standBarEl.classList.toggle("in-range", inRange && now >= gState.p1CooldownUntil);
      var btn = gState.standBarEl.querySelector("#grp-btn-td");
      var hint = gState.standBarEl.querySelector("#grp-stand-hint");
      var onCd = now < gState.p1CooldownUntil;
      if (btn) {
        btn.classList.toggle("cooldown", onCd);
        btn.classList.toggle("ready", !onCd && inRange);
        btn.textContent = onCd
          ? ("COOLDOWN " + Math.ceil((gState.p1CooldownUntil - now) / 1000) + "S")
          : (h.P2Stuned ? "TAKEDOWN! [G] (+BONUS)" : "TAKEDOWN [G]");
      }
      if (hint) {
        hint.textContent = h.P2Stuned
          ? "OPPONENT ROCKED — EASY TAKEDOWN!"
          : (inRange ? "IN RANGE — PRESS G TO SHOOT!" : "MOVE CLOSER TO SHOOT");
      }
    }

    if (!h["2player"]) {
      if (!gState.aiNextShootAt) {
        gState.aiNextShootAt = now + 9000 + Math.random() * 6000;
      } else if (now >= gState.aiNextShootAt && now >= gState.p2CooldownUntil && dist <= 185) {
        gState.aiNextShootAt = now + 11000 + Math.random() * 7000;
        attemptTakedown(2);
      }
    }
  }

  function isGrapplingActive() {
    return isGrapplingTestActive() && gState.phase !== "idle";
  }

  function cleanup() {
    var b = getBridge();
    if (b && typeof b.setFightersVisible === "function") b.setFightersVisible(true);
    gState.phase = "idle";
    gState.p1CooldownUntil = 0;
    gState.p2CooldownUntil = 0;
    gState.aiNextShootAt = 0;
    gState.p1CharLoaded = -1;
    gState.p2CharLoaded = -1;
    gState.sparks = [];
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.touchDir = 0;
    clearActiveStrips();
    if (gState.standBarEl && gState.standBarEl.parentNode) gState.standBarEl.parentNode.removeChild(gState.standBarEl);
    gState.standBarEl = null;
    if (gState.canvasEl && gState.canvasEl.parentNode) gState.canvasEl.parentNode.removeChild(gState.canvasEl);
    gState.canvasEl = null;
    gState.ctx = null;
    if (gState.vignetteEl && gState.vignetteEl.parentNode) gState.vignetteEl.parentNode.removeChild(gState.vignetteEl);
    gState.vignetteEl = null;
    if (gState.hudEl && gState.hudEl.parentNode) gState.hudEl.parentNode.removeChild(gState.hudEl);
    gState.hudEl = null;
  }

  window.BSMMA_GRAPPLING = {
    tick: tick,
    isGrapplingActive: isGrapplingActive,
    attemptTakedown: attemptTakedown,
    cleanup: cleanup
  };
})();
