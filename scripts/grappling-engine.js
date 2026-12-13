/* =========================================================================
   BIG SHOT MMA — GRAPPLING LAB (LIVE ARTICULATED IN-OCTAGON ENGINE)
   100% isolated to Extra Modes -> GRAPPLING LAB (extraMode.grapplingTest).
   - ZERO bottom standing control bar & ZERO button clutter!
   - Knockdown Get-Up style 16-bit broadcast capsule bars for Drive / Sprawl / Escape.
   - True 1:1 standing scale with individually articulated limb animations
     (head, torso, upper arms, forearms, shins) directly on the live Octagon!
   - Standing Box2D actors cleanly hidden & silenced during grappling so
     invisible limbs/punches/kicks NEVER glitch or knock you down from bottom.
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
    // Articulated limb rigs + CAF fallback images
    p1CharLoaded: -1,
    p2CharLoaded: -1,
    p1Limbs: null,
    p2Limbs: null,
    p1FallbackImg: null,
    p2FallbackImg: null,
    // Anchor X on the Octagon (0..1 fraction of viewport width)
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
    kdBarEl: null,
    topPillEl: null,
    subCapEl: null,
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

  function ensureFighterRigsLoaded() {
    var b = getBridge();
    var R = window.BSMMA_RENDERER;
    if (!b || !R) return;
    var p1Id = b.getP1Char();
    var p2Id = b.getP2Char();
    if (gState.p1CharLoaded !== p1Id) {
      gState.p1CharLoaded = p1Id;
      gState.p1Limbs = null;
      var f1 = findFighterByEngineId(p1Id, true);
      if (f1) {
        if (typeof R.loadFighterLimbs === "function") {
          R.loadFighterLimbs(f1, true, function (limbs) { gState.p1Limbs = limbs; });
        }
        var im1 = new Image();
        gState.p1FallbackImg = im1;
        if (typeof R.renderFighterFaceOff === "function") R.renderFighterFaceOff(im1, f1, true);
      }
    }
    if (gState.p2CharLoaded !== p2Id) {
      gState.p2CharLoaded = p2Id;
      gState.p2Limbs = null;
      var f2 = findFighterByEngineId(p2Id, false);
      if (f2) {
        if (typeof R.loadFighterLimbs === "function") {
          R.loadFighterLimbs(f2, false, function (limbs) { gState.p2Limbs = limbs; });
        }
        var im2 = new Image();
        gState.p2FallbackImg = im2;
        if (typeof R.renderFighterFaceOff === "function") R.renderFighterFaceOff(im2, f2, false);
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
    if (!gState.listenersBound) {
      gState.listenersBound = true;
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("keyup", onKeyUp, true);
    }
  }

  function clearActiveBars() {
    if (gState.kdBarEl && gState.kdBarEl.parentNode) gState.kdBarEl.parentNode.removeChild(gState.kdBarEl);
    if (gState.topPillEl && gState.topPillEl.parentNode) gState.topPillEl.parentNode.removeChild(gState.topPillEl);
    if (gState.subCapEl && gState.subCapEl.parentNode) gState.subCapEl.parentNode.removeChild(gState.subCapEl);
    gState.kdBarEl = null;
    gState.topPillEl = null;
    gState.subCapEl = null;
    if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "inset 0 0 90px rgba(225, 14, 45, 0)";
  }

  function spawnSpark(x, y, color, text) {
    gState.sparks.push({
      x: x,
      y: y,
      color: color || "#ffee00",
      text: text || "",
      born: Date.now(),
      life: 400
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
      return false;
    }

    ensureFighterRigsLoaded();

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
    var startBias = 48;
    if (dist < 145) startBias += 8;
    if (defRocked) startBias += 18;
    if (defHp / defMax < 0.35) startBias += 10;
    gState.sprawlMeter = Math.max(32, Math.min(82, startBias));
    gState.sprawlEndsAt = now + 1500;
    gState.aiNextActionAt = now + 220;

    if (b) {
      b.setFightersVisible(false);
      b.shake(0.005, 0.16);
    }
    playSfx("select");
    spawnSpark(gState.midPct, 0.40, "#ffee00", dist < 130 ? "DOUBLE LEG!" : "SINGLE LEG!");
    mountBars();
    return true;
  }

  function enterMatSlamToGnP() {
    var now = Date.now();
    var b = getBridge();
    gState.phase = "slam";
    gState.phaseStartMs = now;
    gState.slamEndsAt = now + 320;
    clearActiveBars();
    playSfx("slam");
    if (b) b.shake(0.009, 0.32);
    spawnSpark(gState.midPct, 0.54, "#ffee00", "TAKEDOWN!");
  }

  function enterGroundAndPound() {
    var now = Date.now();
    gState.phase = "gnp";
    gState.phaseStartMs = now;
    gState.gnpStartedAt = now;
    gState.escapeMeter = 8;
    gState.topStrikeCdUntil = now + 220;
    gState.bottomBlocking = false;
    gState.bottomHurtUntil = 0;
    gState.topStrikeSide = 0;
    gState.topStrikeAnimUntil = 0;
    gState.aiNextActionAt = now + 380;
    mountBars();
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
    spawnSpark(gState.midPct, 0.48, "#ffee00", gState.subName + "!");
    mountBars();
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
    gState.aiNextShootAt = now + 8000 + Math.random() * 6000;
    if (calloutText) spawnSpark(gState.midPct, 0.44, "#38bdf8", calloutText);
    clearActiveBars();
  }

  function finishRecoveryToIdle() {
    var b = getBridge();
    gState.phase = "idle";
    if (b) b.setFightersVisible(true);
    clearActiveBars();
    if (gState.canvasEl) gState.canvasEl.style.display = "none";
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
    clearActiveBars();
    if (gState.canvasEl) gState.canvasEl.style.display = "none";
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
    gState.topStrikeCdUntil = now + 265;
    gState.topStrikeSide = sideHand;
    gState.topStrikeStartMs = now;
    gState.topStrikeAnimUntil = now + 240;

    var h = getGameAttrs();
    var b = getBridge();
    if (!h) return;
    var defSide = gState.attacker === 1 ? 2 : 1;
    var blocked = !!gState.bottomBlocking;
    var dmg = blocked ? 2.0 : (6.8 + Math.random() * 2.4);

    if (defSide === 2) h.P2HP = Math.max(0, Number(h.P2HP || 0) - dmg);
    else h.P1HP = Math.max(0, Number(h.P1HP || 0) - dmg);

    if (blocked) {
      playSfx("block");
      spawnSpark(gState.midPct, 0.56, "#38bdf8", "BLOCKED!");
      gState.escapeMeter = Math.min(100, gState.escapeMeter + 4.5);
    } else {
      playSfx("hit");
      gState.bottomHurtUntil = now + 185;
      if (b) b.shake(0.007, 0.16);
      spawnSpark(gState.midPct, 0.56, "#e10e2d", sideHand === 1 ? "ELBOW!" : "HAMMERFIST!");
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
    gState.sprawlMeter = Math.min(100, gState.sprawlMeter + 11);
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

  function mountBars() {
    ensureHud();
    clearActiveBars();
    var topIsP1 = (gState.attacker === 1);

    if (gState.phase === "sprawl") {
      // Exact Knockdown Get-Up Style Broadcast Capsule Bar!
      var bar = document.createElement("div");
      bar.className = "grp-kd-bar";
      bar.innerHTML =
        '<div class="grp-kd-pip ' + (topIsP1 ? "" : "p2") + '"></div>' +
        '<div class="grp-kd-track">' +
          '<div id="grp-kd-fill" class="grp-kd-fill" style="width:50%"></div>' +
          '<span id="grp-kd-label" class="grp-kd-label">' + (topIsP1 ? "MASH [G] TO DRIVE!" : "MASH [SHIFT] TO SPRAWL!") + '</span>' +
          '<span id="grp-kd-pct" class="grp-kd-pct">50%</span>' +
        '</div>';
      bar.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        if (topIsP1) doSprawlDrive();
        else doSprawlStuff();
      });
      gState.hudEl.appendChild(bar);
      gState.kdBarEl = bar;
    } else if (gState.phase === "gnp") {
      // Clean top pill (sits well below round clock)
      var pill = document.createElement("div");
      pill.className = "grp-top-pill";
      pill.innerHTML =
        '<div class="grp-top-pill-head">' +
          '<span class="grp-top-title">GROUND &amp; POUND</span>' +
          '<span class="grp-top-sub">' + (topIsP1 ? "J / K: STRIKE  •  S: SUB" : "SHIFT: BLOCK  •  SPACE: ESCAPE") + '</span>' +
        '</div>';
      gState.hudEl.appendChild(pill);
      gState.topPillEl = pill;

      // Knockdown-style Escape Capsule Bar
      var escBar = document.createElement("div");
      escBar.className = "grp-kd-bar";
      escBar.innerHTML =
        '<div class="grp-kd-pip ' + (topIsP1 ? "p2" : "") + '"></div>' +
        '<div class="grp-kd-track">' +
          '<div id="grp-kd-fill" class="grp-kd-fill cyan" style="width:10%"></div>' +
          '<span id="grp-kd-label" class="grp-kd-label">' + (topIsP1 ? "OPPONENT ESCAPING..." : "MASH [SPACE] TO ESCAPE!") + '</span>' +
          '<span id="grp-kd-pct" class="grp-kd-pct">10%</span>' +
        '</div>';
      if (!topIsP1) {
        escBar.addEventListener("pointerdown", function (ev) {
          ev.preventDefault();
          doBottomScrambleTap();
        });
      }
      gState.hudEl.appendChild(escBar);
      gState.kdBarEl = escBar;
    } else if (gState.phase === "sub") {
      var sPill = document.createElement("div");
      sPill.className = "grp-top-pill";
      sPill.innerHTML =
        '<div class="grp-top-pill-head">' +
          '<span class="grp-top-title">' + gState.subName + '</span>' +
          '<span style="color:#ff4d6d;">TAP: <b id="grp-tap-pct">0%</b> &nbsp;|&nbsp; <span style="color:#38bdf8;">ESC: <b id="grp-subesc-pct">0%</b></span></span>' +
        '</div>' +
        '<div class="grp-dual-bars">' +
          '<div class="grp-mini-track"><div id="grp-tap-fill" class="grp-mini-fill crimson" style="width:0%"></div></div>' +
          '<div class="grp-mini-track"><div id="grp-subesc-fill" class="grp-mini-fill cyan" style="width:0%"></div></div>' +
        '</div>';
      gState.hudEl.appendChild(sPill);
      gState.topPillEl = sPill;

      // Slim EA-style Submission Chase Capsule (tap/hold left or right half directly on mobile!)
      var cap = document.createElement("div");
      cap.className = "grp-sub-capsule";
      cap.innerHTML =
        '<div class="grp-sub-track">' +
          '<div id="grp-sub-zone" class="grp-sub-zone" style="left:36%;width:27%;"></div>' +
          '<div id="grp-sub-marker" class="grp-sub-marker" style="left:50%;"></div>' +
        '</div>';
      var setTouchFromEvent = function (ev) {
        var r = cap.getBoundingClientRect();
        gState.touchDir = (ev.clientX < r.left + r.width * 0.5) ? -1 : 1;
      };
      cap.addEventListener("pointerdown", function (ev) { ev.preventDefault(); setTouchFromEvent(ev); });
      cap.addEventListener("pointermove", function (ev) { if (ev.buttons > 0 || ev.pointerType === "touch") setTouchFromEvent(ev); });
      cap.addEventListener("pointerup", function () { gState.touchDir = 0; });
      cap.addEventListener("pointerleave", function () { gState.touchDir = 0; });
      cap.addEventListener("pointercancel", function () { gState.touchDir = 0; });
      gState.hudEl.appendChild(cap);
      gState.subCapEl = cap;
    }
  }

  function updateBarsUI() {
    var topIsP1 = (gState.attacker === 1);
    if (gState.phase === "sprawl" && gState.kdBarEl) {
      // Show Drive % when P1 is attacking, or Sprawl Defense % (100 - sprawlMeter) when P1 is defending!
      var pct = topIsP1 ? gState.sprawlMeter : (100 - gState.sprawlMeter);
      var fill = gState.kdBarEl.querySelector("#grp-kd-fill");
      var pctEl = gState.kdBarEl.querySelector("#grp-kd-pct");
      if (fill) {
        fill.style.width = Math.round(pct) + "%";
        fill.className = "grp-kd-fill" + (pct >= 70 ? " emerald" : (pct >= 35 ? " amber" : ""));
      }
      if (pctEl) pctEl.textContent = Math.round(pct) + "%";
    } else if (gState.phase === "gnp" && gState.kdBarEl) {
      var epct = gState.escapeMeter;
      var efill = gState.kdBarEl.querySelector("#grp-kd-fill");
      var epctEl = gState.kdBarEl.querySelector("#grp-kd-pct");
      if (efill) {
        efill.style.width = Math.round(epct) + "%";
        efill.className = "grp-kd-fill " + (epct >= 70 ? "emerald" : (epct >= 35 ? "amber" : "cyan"));
      }
      if (epctEl) epctEl.textContent = Math.round(epct) + "%";
    } else if (gState.phase === "sub" && gState.topPillEl && gState.subCapEl) {
      var zEl = gState.subCapEl.querySelector("#grp-sub-zone");
      var mkEl = gState.subCapEl.querySelector("#grp-sub-marker");
      var halfW = gState.subZoneWidth / 2;
      var overlapping = Math.abs(gState.subMarkerPos - gState.subZonePos) <= (halfW + 2.5);
      if (zEl) {
        zEl.style.left = (gState.subZonePos - halfW).toFixed(2) + "%";
        zEl.style.width = gState.subZoneWidth + "%";
        zEl.classList.toggle("locked", overlapping);
      }
      if (mkEl) mkEl.style.left = gState.subMarkerPos.toFixed(2) + "%";
      var tf = gState.topPillEl.querySelector("#grp-tap-fill");
      var tp = gState.topPillEl.querySelector("#grp-tap-pct");
      var sef = gState.topPillEl.querySelector("#grp-subesc-fill");
      var sep = gState.topPillEl.querySelector("#grp-subesc-pct");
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

  // ==================== 1:1 FULL-SCALE ARTICULATED LIMB RENDERER ====================
  function drawArticulatedFighter(ctx, limbs, fallbackImg, isP1, x, y, scale, pose) {
    var dir = isP1 ? 1 : -1;
    ctx.save();
    ctx.translate(x, y);

    if (pose.tint === "hurt") {
      ctx.filter = "brightness(1.75) saturate(1.6)";
    } else if (pose.tint === "block") {
      ctx.filter = "drop-shadow(0 0 12px rgba(56,189,248,0.92))";
    }

    // Fallback for CAFs (compiled faceOff sprite at 1:1 standing scale)
    if (!limbs || !limbs.torso) {
      if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) {
        var h = 215 * scale;
        var w = h * (fallbackImg.naturalWidth / fallbackImg.naturalHeight);
        ctx.rotate((pose.torsoDeg || 0) * Math.PI / 180);
        ctx.drawImage(fallbackImg, -w * 0.5, -h * 0.78, w, h);
      }
      ctx.restore();
      return;
    }

    var sx = Math.max(0.75, Math.min(1.35, Number((limbs.bScale && limbs.bScale.x) || 1))) * scale;
    var sy = Math.max(0.75, Math.min(1.35, Number((limbs.bScale && limbs.bScale.y) || 1))) * scale;
    ctx.scale(sx, sy);
    ctx.rotate((pose.torsoDeg || 0) * Math.PI / 180);

    var torso = limbs.torso;
    var tw = torso.naturalWidth || torso.width || 100;
    var th = torso.naturalHeight || torso.height || 100;
    var tx = -tw * 0.5;
    var ty = -th * 0.78;

    function drawLimb(img, px, py, ax, ay, deg) {
      if (!img || !img.complete || !(img.naturalWidth > 0)) return;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(deg * Math.PI / 180);
      ctx.drawImage(img, -ax, -ay);
      ctx.restore();
    }

    // Back shin & front shin (anchored at hips, swinging naturally!)
    if (isP1) {
      drawLimb(limbs.back_shin,  tx + 62, ty + 102, 14, 4, pose.backShinDeg || 0);
      drawLimb(limbs.front_shin, tx + 34, ty + 102, 14, 4, pose.frontShinDeg || 0);
    } else {
      drawLimb(limbs.back_shin,  tx + 28, ty + 102, 14, 4, pose.backShinDeg || 0);
      drawLimb(limbs.front_shin, tx + 56, ty + 102, 14, 4, pose.frontShinDeg || 0);
    }

    // Back arm (upper arm -> forearm chained from elbow!)
    var bShX = isP1 ? (tx + 68) : (tx + 32);
    var bShY = ty + 32;
    var bUpDeg = (pose.backUpperDeg != null ? pose.backUpperDeg : -26 * dir);
    var bFoDeg = (pose.backForeDeg != null ? pose.backForeDeg : -12 * dir);
    ctx.save();
    ctx.translate(bShX, bShY);
    ctx.rotate(bUpDeg * Math.PI / 180);
    if (limbs.back_upper_arm) ctx.drawImage(limbs.back_upper_arm, isP1 ? -56 : -64, -12);
    ctx.translate(isP1 ? 26 : -26, 26);
    ctx.rotate(bFoDeg * Math.PI / 180);
    if (limbs.back_forearm) ctx.drawImage(limbs.back_forearm, isP1 ? -15 : -64, -14);
    ctx.restore();

    // Torso
    ctx.drawImage(torso, tx, ty);

    // Head (rotates independently — tucks on shoot, snaps back on clean hit!)
    var headImg = limbs.headClean || limbs.head;
    if (headImg) {
      var hx = isP1 ? (tx + 44) : (tx + 24);
      var hy = ty - 2;
      drawLimb(headImg, hx, hy, (headImg.width || 46) * 0.5, (headImg.height || 46) * 0.85, pose.headDeg || 0);
    }

    // Front arm (upper arm -> forearm chained from elbow!)
    var fShX = isP1 ? (tx + 44) : (tx + 56);
    var fShY = ty + 34;
    var fUpDeg = (pose.frontUpperDeg != null ? pose.frontUpperDeg : -10 * dir);
    var fFoDeg = (pose.frontForeDeg != null ? pose.frontForeDeg : -18 * dir);
    ctx.save();
    ctx.translate(fShX, fShY);
    ctx.rotate(fUpDeg * Math.PI / 180);
    if (limbs.front_upper_arm) ctx.drawImage(limbs.front_upper_arm, isP1 ? -57 : -63, -12);
    ctx.translate(isP1 ? 22 : -22, 30);
    ctx.rotate(fFoDeg * Math.PI / 180);
    if (limbs.front_forearm) ctx.drawImage(limbs.front_forearm, isP1 ? -15 : -64, -14);
    ctx.restore();

    ctx.restore();
  }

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
    var atkLimbs = atkIsP1 ? gState.p1Limbs : gState.p2Limbs;
    var defLimbs = atkIsP1 ? gState.p2Limbs : gState.p1Limbs;
    var atkFb = atkIsP1 ? gState.p1FallbackImg : gState.p2FallbackImg;
    var defFb = atkIsP1 ? gState.p2FallbackImg : gState.p1FallbackImg;
    var dir = atkIsP1 ? 1 : -1;

    // 1:1 standing scale matched to the real Stencyl Octagon fighters!
    var scale = (vh / 360) * 1.06;
    var matY = vh * 0.72;
    var baseX = vw * gState.midPct;

    // Subtle canvas mat shadow under both fighters
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.ellipse(baseX, matY + 24 * scale, 115 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (gState.phase === "sprawl") {
      var pushPx = ((gState.sprawlMeter - 50) / 50) * (vw * 0.085) * dir;
      var bob = Math.sin(now * 0.038) * 5;
      var defX = baseX + 44 * scale * dir + pushPx;
      var atkX = baseX - 36 * scale * dir + pushPx + bob;

      // Defender sprawling legs back & framing arms down on shooter's shoulders!
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, defX, matY - 6 * scale, scale, {
        torsoDeg: -22 * dir,
        headDeg: 18 * dir,
        frontShinDeg: 38 * dir,
        backShinDeg: 52 * dir,
        frontUpperDeg: 28 * dir,
        frontForeDeg: 20 * dir,
        backUpperDeg: 22 * dir,
        backForeDeg: 18 * dir
      });

      // Shooter ducking low with BOTH arms reaching forward wrapping the legs!
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, atkX, matY + 18 * scale, scale, {
        torsoDeg: 36 * dir,
        headDeg: -22 * dir,
        frontShinDeg: -26 * dir,
        backShinDeg: 42 * dir,
        frontUpperDeg: -42 * dir + bob * 1.2,
        frontForeDeg: -14 * dir,
        backUpperDeg: -34 * dir - bob * 1.2,
        backForeDeg: -10 * dir
      });
    } else if (gState.phase === "slam") {
      var p = Math.min(1, (now - gState.phaseStartMs) / 320);
      var e = p * p;
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 26 * scale * dir, matY + (4 + 34 * e) * scale, scale, {
        torsoDeg: (-22 - 64 * e) * dir,
        headDeg: (-18 * e) * dir,
        frontShinDeg: (38 - 68 * e) * dir,
        backShinDeg: (52 - 78 * e) * dir,
        frontUpperDeg: (-45 * e) * dir,
        frontForeDeg: (-25 * e) * dir,
        backUpperDeg: (-35 * e) * dir,
        backForeDeg: (-20 * e) * dir
      });
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - 18 * scale * dir, matY + (14 + 6 * e) * scale, scale, {
        torsoDeg: (36 - 10 * e) * dir,
        headDeg: -10 * dir,
        frontShinDeg: -20 * dir,
        backShinDeg: 28 * dir,
        frontUpperDeg: -24 * dir,
        frontForeDeg: -18 * dir,
        backUpperDeg: -30 * dir,
        backForeDeg: -20 * dir
      });
    } else if (gState.phase === "gnp") {
      var hurtNow = (now < gState.bottomHurtUntil);
      var jolt = hurtNow ? (Math.sin(now * 0.12) * 8 * dir) : 0;
      var blk = !!gState.bottomBlocking;
      var scram = Math.sin(now * 0.025) * (blk ? 2 : 12);

      // Bottom fighter flat on the Octagon mat: arms raise across face when BLOCKING!
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 28 * scale * dir + jolt, matY + 38 * scale, scale, {
        torsoDeg: -86 * dir,
        headDeg: (hurtNow ? -28 : (blk ? 8 : 0)) * dir,
        frontShinDeg: -36 * dir + scram * 0.4,
        backShinDeg: -24 * dir - scram * 0.4,
        frontUpperDeg: (blk ? -64 : 18 + scram) * dir,
        frontForeDeg: (blk ? -88 : 14) * dir,
        backUpperDeg: (blk ? -54 : 26 - scram) * dir,
        backForeDeg: (blk ? -82 : 18) * dir,
        tint: hurtNow ? "hurt" : (blk ? "block" : null)
      });

      // Top fighter in Full Mount: real overhead windup -> smash elbow/hammerfist arm animation!
      var breath = Math.sin(now * 0.01) * 3;
      var topPose = {
        torsoDeg: 22 * dir,
        headDeg: 14 * dir,
        frontShinDeg: -34 * dir,
        backShinDeg: 32 * dir,
        frontUpperDeg: -16 * dir,
        frontForeDeg: -28 * dir,
        backUpperDeg: -28 * dir,
        backForeDeg: -24 * dir
      };
      var topX = baseX - 18 * scale * dir;
      var topY = matY + (12 + breath) * scale;

      if (now < gState.topStrikeAnimUntil) {
        var sp = (now - gState.topStrikeStartMs) / 240;
        var isLeft = (gState.topStrikeSide === 1);
        if (sp < 0.34) {
          // Windup: rear torso back & raise striking arm high overhead!
          var wp = sp / 0.34;
          topPose.torsoDeg = (22 - 16 * wp) * dir;
          topY -= 8 * wp * scale;
          if (isLeft) {
            topPose.backUpperDeg = (-28 - 98 * wp) * dir;
            topPose.backForeDeg = (-24 - 44 * wp) * dir;
          } else {
            topPose.frontUpperDeg = (-16 - 115 * wp) * dir;
            topPose.frontForeDeg = (-28 - 40 * wp) * dir;
          }
        } else {
          // Smash down into bottom fighter's face!
          var sm = Math.sin(((sp - 0.34) / 0.66) * Math.PI);
          topPose.torsoDeg = (22 + 28 * sm) * dir;
          topX += 14 * sm * scale * dir;
          topY += 12 * sm * scale;
          if (isLeft) {
            topPose.backUpperDeg = (-126 + 185 * sm) * dir;
            topPose.backForeDeg = (-68 + 85 * sm) * dir;
          } else {
            topPose.frontUpperDeg = (-131 + 195 * sm) * dir;
            topPose.frontForeDeg = (-68 + 90 * sm) * dir;
          }
        }
      }
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, topX, topY, scale, topPose);
    } else if (gState.phase === "sub") {
      var strain = 2 + (gState.subTapMeter / 100) * 6;
      var sx = Math.sin(now * 0.065) * strain;
      var sy = Math.cos(now * 0.085) * (strain * 0.5);
      var thrash = Math.sin(now * 0.045) * 18;

      // Defender trapped on mat thrashing limbs
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 20 * scale * dir + sx, matY + 38 * scale + sy, scale, {
        torsoDeg: -88 * dir,
        headDeg: (-10 + thrash * 0.4) * dir,
        frontShinDeg: (-32 + thrash) * dir,
        backShinDeg: (-18 - thrash) * dir,
        frontUpperDeg: (-30 + thrash) * dir,
        frontForeDeg: (-45 - thrash * 0.5) * dir,
        backUpperDeg: (-24 - thrash) * dir,
        backForeDeg: (-40 + thrash * 0.5) * dir,
        tint: gState.subTapMeter > 55 ? "hurt" : null
      });

      // Attacker cinched tight with BOTH arms wrapped & squeezing!
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - 4 * scale * dir - sx * 0.5, matY + 24 * scale - sy * 0.5, scale, {
        torsoDeg: 52 * dir,
        headDeg: 18 * dir,
        frontShinDeg: -26 * dir,
        backShinDeg: 38 * dir,
        frontUpperDeg: (44 + sx * 2) * dir,
        frontForeDeg: (-48 - sx * 2) * dir,
        backUpperDeg: (36 - sx * 2) * dir,
        backForeDeg: (-42 + sx * 2) * dir
      });
    } else if (gState.phase === "recover") {
      var rp = Math.min(1, (now - gState.phaseStartMs) / 240);
      var sep = (30 + 42 * rp) * scale;
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + sep * dir, matY + 30 * (1 - rp) * scale, scale, {
        torsoDeg: -50 * (1 - rp) * dir,
        frontShinDeg: -20 * (1 - rp) * dir,
        backShinDeg: 20 * (1 - rp) * dir
      });
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - sep * dir, matY + 14 * (1 - rp) * scale, scale, {
        torsoDeg: 26 * (1 - rp) * dir,
        frontShinDeg: -14 * (1 - rp) * dir,
        backShinDeg: 14 * (1 - rp) * dir
      });
    }

    // Impact burst rings & callouts
    for (var i = gState.sparks.length - 1; i >= 0; i--) {
      var s = gState.sparks[i];
      var age = (now - s.born) / s.life;
      if (age >= 1) {
        gState.sparks.splice(i, 1);
        continue;
      }
      var px = vw * s.x;
      var py = vh * s.y - age * 38;
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4 * (1 - age);
      ctx.beginPath();
      ctx.arc(px, py + 24, 16 + age * 48, 0, Math.PI * 2);
      ctx.stroke();
      if (s.text) {
        ctx.font = "900 " + Math.round(Math.max(22, vh * 0.038)) + "px Calibri, Segoe UI, sans-serif";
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
          if (Math.random() < 0.42) {
            gState.bottomBlocking = true;
          } else {
            gState.bottomBlocking = false;
            gState.escapeMeter = Math.min(100, gState.escapeMeter + (8.2 * diffMult));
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

    updateBarsUI();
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
      if (gState.phase !== "idle") finishRecoveryToIdle();
      return;
    }

    ensureHud();
    ensureFighterRigsLoaded();

    var now = Date.now();
    var dt = gState.lastTickMs ? Math.min(0.05, Math.max(0.004, (now - gState.lastTickMs) / 1000)) : 0.016;
    gState.lastTickMs = now;

    if (gState.phase !== "idle") {
      stepGrappleLogic(now, dt, h);
      renderLiveGrappleCanvas(now);
      return;
    }

    // Occasional CPU takedown attempts in 1P mode so player can test Sprawl & Bottom Defense too!
    var b = getBridge();
    var dist = b ? b.getDistance() : 140;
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
    gState.p1Limbs = null;
    gState.p2Limbs = null;
    gState.sparks = [];
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.touchDir = 0;
    clearActiveBars();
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
