/* =========================================================================
   BIG SHOT MMA — GRAPPLING LAB (LIVE ARTICULATED IN-OCTAGON ENGINE)
   100% isolated to Extra Modes -> GRAPPLING LAB (extraMode.grapplingTest).
   - Standing-matched controls:
       G = Shoot Takedown (and Lock Submission from top!)
       Z = Sprawl / Block ground punches
       X / C / V = Left Punch / Right Punch / Heavy Elbow in Ground & Pound
       Space = Scramble / Escape from bottom
       A / D (or Left / Right) = Rotate 16-bit Circular Submission Wheel
   - Native 16-bit Knockdown Get-Up Bar for Drive, Sprawl, and Escape.
   - 16-bit Circular Submission Wheel matching the Knockdown Bar palette.
   - Exact fighter-renderer head & elbow-socket kinematics for real G&P punches.
   - Respects Engine.engine.isPaused() so AI NEVER shoots while paused.
   - Keeps tapped-out / G&P TKO loser down on the mat (never pops upright!).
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
    phase: "idle", // "idle" | "sprawl" | "slam" | "gnp" | "sub" | "recover" | "finish_hold"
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
    finishLoser: 2,
    finishLabel: "",
    // Sprawl clash (0 = defender stuffs, 100 = attacker lands TD)
    sprawlMeter: 50,
    sprawlEndsAt: 0,
    // Ground & Pound
    escapeMeter: 0,
    topStrikeCdUntil: 0,
    bottomBlocking: false,
    bottomHurtUntil: 0,
    topStrikeKind: 1,      // 1 = Left Ground Punch, 2 = Right Ground Punch
    topStrikeStartMs: 0,
    topStrikeAnimUntil: 0,
    aiNextActionAt: 0,
    gnpStartedAt: 0,
    // Submission Deny telegraph window (850ms reaction counter!)
    subDenyEndsAt: 0,
    subDenyDurMs: 850,
    subDenyGraceUntil: 0,
    subDenyAiAt: 0,
    // 360-degree Circular Submission Wheel (angles in degrees 0..360)
    subName: "REAR NAKED CHOKE",
    subTapMeter: 0,
    subEscapeMeter: 0,
    subZoneDeg: 270,       // Attacker crimson arc center (deg)
    subZoneSpan: 68,       // Attacker crimson arc width (deg)
    subMarkerDeg: 270,     // Defender gold escape arc center (deg)
    subAiDir: 1,
    subAiFlipAt: 0,
    subWheelCanvas: null,
    subWheelCtx: null,
    calloutImgs: {},
    // Impact sparks drawn on live canvas
    sparks: [],
    // Input holds (separate P1 & P2 block/wheel for 2P Local & Online Host!)
    keys: { p1Left: false, p1Right: false, p2Left: false, p2Right: false, blockHold: false, p2BlockHold: false, p2WheelDir: 0 },
    touchDir: 0,
    lastTickMs: 0,
    lastOnlineBroadcastMs: 0,
    lastGuestWheelSent: 0,
    lastGuestBlockSent: false,
    netTarget: { sp: 50, esc: 0, subT: 0, subE: 0, subZ: 270, subM: 270, hasData: false },
    // Refs
    Engine: null,
    Script: null,
    hudEl: null,
    canvasEl: null,
    ctx: null,
    vignetteEl: null,
    topPillEl: null,
    mobOverlayEl: null,
    mobLastKey: "",
    listenersBound: false
  };

  function isOnline() {
    return !!window.__ONLINE_FIGHT_ACTIVE__;
  }

  function isOnlineHost() {
    return !!(window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host");
  }

  function isOnlineGuest() {
    return !!(window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest");
  }

  function mySide() {
    return isOnlineGuest() ? 2 : 1;
  }

  function isAnyMenuOverlayOpen() {
    if (window.__FIGHT_NOW_OPEN__ || window.__ONLINE_HUB_OPEN__ || window.__STORY_CAREER_OPEN__ ||
        window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ ||
        window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__) {
      return true;
    }
    var mainSc = document.getElementById("screen-main-menu");
    if (mainSc && !mainSc.hidden) return true;
    var splashSc = document.getElementById("screen-title-splash");
    if (splashSc && !splashSc.hidden) return true;
    var setSc = document.getElementById("screen-settings");
    if (setSc && !setSc.hidden) return true;
    return false;
  }

  function isGrapplingTestActive() {
    if (isAnyMenuOverlayOpen()) return false;
    var em = window.__EXTRA_MODE_FIGHT__;
    if (em && (em.boxingMode || em.kickboxingMode || em.noGrappling)) return false;
    return true;
  }

  function lerpAngleDeg(cur, target, t) {
    var diff = ((target - cur + 540) % 360) - 180;
    return normDeg(cur + diff * t);
  }

  function sendGuestInput(act, extra) {
    if (!isOnlineGuest() || !window.BSMMA_ONLINE || typeof window.BSMMA_ONLINE.sendData !== "function") return;
    var msg = Object.assign({ t: "grp_in", act: act }, extra || {});
    window.BSMMA_ONLINE.sendData(msg);

    // Zero-latency local visual prediction on Guest so P2 feels 1:1 as snappy as Host (P1)!
    var now = Date.now();
    if (act === "drive" && gState.phase === "sprawl" && gState.attacker === 2) {
      gState.sprawlMeter = Math.min(99, gState.sprawlMeter + 6.5);
      playSfx("select");
    } else if (act === "sprawl" && gState.phase === "sprawl" && gState.attacker === 1) {
      gState.sprawlMeter = Math.max(1, gState.sprawlMeter - 9.0);
      playSfx("block");
    } else if (act === "escape" && gState.phase === "gnp" && gState.attacker === 1 && !gState.bottomBlocking) {
      gState.escapeMeter = Math.min(99, gState.escapeMeter + 7.5);
      playSfx("select");
    } else if (act === "block" && gState.phase === "gnp" && gState.attacker === 1) {
      gState.bottomBlocking = !!(extra && extra.val);
    } else if (act === "strike" && gState.phase === "gnp" && gState.attacker === 2 && now >= gState.topStrikeCdUntil) {
      var isR = extra && extra.kind === 2;
      gState.topStrikeCdUntil = now + (isR ? 265 : 225);
      gState.topStrikeKind = isR ? 2 : 1;
      gState.topStrikeStartMs = now;
      gState.topStrikeAnimUntil = now + 230;
    }
  }

  function broadcastHostState(evObj) {
    if (!isOnlineHost() || !window.BSMMA_ONLINE || typeof window.BSMMA_ONLINE.sendData !== "function") return;
    var now = Date.now();
    gState.lastOnlineBroadcastMs = now;
    var h = getGameAttrs();
    var msg = {
      t: "grp_state",
      ph: gState.phase,
      atk: gState.attacker,
      mid: Math.round(gState.midPct * 1000) / 1000,
      sp: Math.round(gState.sprawlMeter * 10) / 10,
      esc: Math.round(gState.escapeMeter * 10) / 10,
      blk: gState.bottomBlocking ? 1 : 0,
      hurt: Math.max(0, gState.bottomHurtUntil - now),
      stk: gState.topStrikeKind,
      stkRem: Math.max(0, gState.topStrikeAnimUntil - now),
      subN: gState.subName,
      sdRem: Math.max(0, gState.subDenyEndsAt - now),
      sdDur: gState.subDenyDurMs,
      subSp: gState.subZoneSpan,
      subT: Math.round(gState.subTapMeter * 10) / 10,
      subE: Math.round(gState.subEscapeMeter * 10) / 10,
      subZ: Math.round(gState.subZoneDeg * 10) / 10,
      subM: Math.round(gState.subMarkerDeg * 10) / 10,
      p1Hp: h ? Math.max(0, Math.round(Number(h.P1HP || 0) * 10) / 10) : 75,
      p2Hp: h ? Math.max(0, Math.round(Number(h.P2HP || 0) * 10) / 10) : 75
    };
    if (evObj) msg.ev = evObj;
    window.BSMMA_ONLINE.sendData(msg);
  }

  function isEnginePaused() {
    var E = gState.Engine;
    if (!E || !E.engine) return false;
    if (typeof E.engine.isPaused === "function" && E.engine.isPaused()) return true;
    var h = E.engine.gameAttributes && E.engine.gameAttributes.h;
    if (h && h.Paused) return true;
    return false;
  }

  function getGameAttrs() {
    var E = gState.Engine;
    return (E && E.engine && E.engine.gameAttributes && E.engine.gameAttributes.h) ? E.engine.gameAttributes.h : null;
  }

  function getBridge() {
    return window.__BSMMA_GRAPPLE_BRIDGE__ || null;
  }

  function normDeg(d) {
    d = d % 360;
    return d < 0 ? d + 360 : d;
  }

  function angleDiffDeg(a, b) {
    var d = Math.abs(normDeg(a) - normDeg(b));
    return d > 180 ? 360 - d : d;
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

  function getFighterGrappleStats(side) {
    var b = getBridge();
    var id = b ? (side === 1 ? b.getP1Char() : b.getP2Char()) : side;
    var f = findFighterByEngineId(id, side === 1);
    var st = (f && f.stats) || {};
    var td = Math.max(1, Math.min(10, Number(st.takedown != null ? st.takedown : 5)));
    var tdd = Math.max(1, Math.min(10, Number(st.takedownDef != null ? st.takedownDef : 5)));
    var sub = Math.max(1, Math.min(10, Number(st.submission != null ? st.submission : 5)));
    if (side === 1 && window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats) {
      var ps = window.__STORY_FIGHT_ACTIVE__.p1Stats;
      if (typeof ps.wrestling === "number") {
        td = Math.max(1, Math.min(10, ps.wrestling));
        tdd = Math.max(1, Math.min(10, ps.wrestling));
      }
      if (typeof ps.jiujitsu === "number") {
        sub = Math.max(1, Math.min(10, ps.jiujitsu));
      }
    }
    return { takedown: td, takedownDef: tdd, submission: sub };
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
      window.addEventListener("pointerdown", onScreenPointerDown, true);
      window.addEventListener("pointerup", onScreenPointerUp, true);
      window.addEventListener("pointercancel", onScreenPointerUp, true);
    }
  }

  function onScreenPointerDown(ev) {
    if (!isGrapplingTestActive() || isEnginePaused()) return;
    // Ignore taps on mobile buttons or UI controls so buttons never double-fire or trigger Escape on Block!
    if (ev && ev.target && typeof ev.target.closest === "function" && ev.target.closest(".grp-mob-btn, button, a, input")) {
      return;
    }
    if (isOnlineGuest()) {
      if (gState.phase === "sprawl") {
        sendGuestInput(gState.attacker === 2 ? "drive" : "sprawl");
      } else if (gState.phase === "gnp" && gState.attacker === 1) {
        sendGuestInput("escape");
      } else if (gState.phase === "sub_deny" && gState.attacker === 1) {
        sendGuestInput("deny");
      } else if (gState.phase === "sub") {
        var vwG = window.innerWidth || 1280;
        var dG = (ev.clientX < vwG * 0.5) ? -1 : 1;
        gState.touchDir = dG;
        if (gState.lastGuestWheelSent !== dG) {
          gState.lastGuestWheelSent = dG;
          sendGuestInput("wheel", { dir: dG });
        }
      }
      return;
    }
    if (gState.phase === "sprawl") {
      if (gState.attacker === 1) doSprawlDrive();
      else doSprawlStuff();
    } else if (gState.phase === "gnp" && gState.attacker !== 1) {
      doBottomScrambleTap();
    } else if (gState.phase === "sub_deny" && gState.attacker !== 1) {
      doDenySubmission();
    } else if (gState.phase === "sub") {
      var vw = window.innerWidth || 1280;
      gState.touchDir = (ev.clientX < vw * 0.5) ? -1 : 1;
    }
  }

  function onScreenPointerUp() {
    gState.touchDir = 0;
    if (isOnlineGuest() && gState.lastGuestWheelSent !== 0) {
      gState.lastGuestWheelSent = 0;
      sendGuestInput("wheel", { dir: 0 });
    }
  }

  function clearTopPill() {
    if (gState.topPillEl && gState.topPillEl.parentNode) gState.topPillEl.parentNode.removeChild(gState.topPillEl);
    gState.topPillEl = null;
    if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "inset 0 0 90px rgba(225, 14, 45, 0)";
  }

  function ensureCalloutSpritesLoaded() {
    var map = {
      "TAKEDOWN!":   "./assets/effects/callout_takedown.png",
      "SPRAWL!":     "./assets/effects/callout_sprawl.png",
      "SUBMISSION!": "./assets/effects/callout_submission.png",
      "SCRAMBLE!":   "./assets/effects/callout_scramble.png",
      "BLOCKED!":    "./assets/effects/callout_blocked.png",
      "COUNTER!":    "./assets/effects/callout_counter.png",
      "DENIED!":     "./assets/effects/callout_denied.png",
      "TKO!":        "./assets/effects/callout_tko.png",
      "G&P TKO!":    "./assets/effects/callout_tko.png"
    };
    Object.keys(map).forEach(function (k) {
      if (gState.calloutImgs[k]) return;
      var im = new Image();
      var rel = map[k];
      var key = rel.replace(/^\.\//, "");
      im.src = (window.__FILE_ASSETS__ && window.__FILE_ASSETS__[key]) ? window.__FILE_ASSETS__[key] : rel;
      gState.calloutImgs[k] = im;
    });
  }

  function spawnSpark(x, y, color, text, calloutKey) {
    ensureCalloutSpritesLoaded();
    gState.sparks.push({
      x: x,
      y: y,
      color: color || "#ff9900",
      text: text || "",
      calloutKey: calloutKey || (gState.calloutImgs[text] ? text : null),
      born: Date.now(),
      life: 620
    });
  }

  function attemptTakedown(shooter) {
    if (!isGrapplingTestActive() || isEnginePaused()) return false;
    if (isOnlineGuest()) {
      sendGuestInput("shoot");
      return true;
    }
    if (gState.phase !== "idle") return false;
    var h = getGameAttrs();
    if (!h || h.RoundOver || h.fightOver || h.P1out || h.p2out) return false;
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

    gState.twoPlayer = !!(h["2player"]) || isOnline();
    gState.difficulty = Math.max(1, Math.min(3, Number(h.DifficultyLevel || 2)));
    gState.attacker = shooter;
    gState.phase = "sprawl";
    gState.phaseStartMs = now;
    gState.lastTickMs = now;
    gState.midPct = b ? b.getFighterMidPct() : 0.5;
    gState.sparks = [];
    gState.keys.p2BlockHold = false;
    gState.keys.p2WheelDir = 0;

    var atkGs = getFighterGrappleStats(shooter);
    var defGs = getFighterGrappleStats(shooter === 1 ? 2 : 1);
    var tdDiff = Math.max(-6, Math.min(6, atkGs.takedown - defGs.takedownDef));
    var defHp = shooter === 1 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
    var defMax = shooter === 1 ? Math.max(75, Number(h.P2MaxHP || 80)) : Math.max(75, Number(h.P1MaxHP || 75));
    var defRocked = shooter === 1 ? !!h.P2Stuned : !!h.P1Stun;
    var defHpFrac = defHp / defMax;
    var startBias = 36 + tdDiff * 2.6;
    if (dist < 140) startBias += 5;
    if (defRocked) startBias += 22;
    if (defHpFrac < 0.35) startBias += 14;
    else if (defHpFrac < 0.60) startBias += 6;
    gState.sprawlMeter = Math.max(20, Math.min(82, startBias));
    gState.sprawlEndsAt = now + 1650;
    gState.aiNextActionAt = now + 140;

    if (b) {
      b.setFightersVisible(false);
      b.shake(0.005, 0.16);
    }
    playSfx("select");
    spawnSpark(gState.midPct, 0.36, "#ff9900", "TAKEDOWN!", "TAKEDOWN!");
    clearTopPill();
    clearMobileMorphButtons();
    broadcastHostState({ k: "TAKEDOWN!", sfx: "select" });
    return true;
  }

  function enterMatSlamToGnP() {
    var now = Date.now();
    var b = getBridge();
    gState.phase = "slam";
    gState.phaseStartMs = now;
    gState.slamEndsAt = now + 320;
    clearTopPill();
    clearMobileMorphButtons();
    playSfx("slam");
    if (b) b.shake(0.009, 0.32);
    spawnSpark(gState.midPct, 0.52, "#ffee00", "TAKEDOWN!", "TAKEDOWN!");
    broadcastHostState({ k: "TAKEDOWN!", sfx: "slam" });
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
    gState.topStrikeKind = 1;
    gState.topStrikeAnimUntil = 0;
    gState.aiNextActionAt = now + 380;
    mountTopPill();
    broadcastHostState();
  }

  function enterSubmissionAttempt() {
    if (gState.phase !== "gnp") return;
    var now = Date.now();
    gState.phase = "sub_deny";
    gState.phaseStartMs = now;
    gState.subDenyDurMs = isOnline() ? 1050 : 850;
    gState.subDenyEndsAt = now + gState.subDenyDurMs;
    gState.subDenyGraceUntil = now + 120;
    gState.subDenyAiAt = 0;
    gState.subName = SUB_NAMES[Math.floor(Math.random() * SUB_NAMES.length)];
    gState.bottomBlocking = false;
    gState.keys.blockHold = false;
    gState.keys.p2BlockHold = false;

    // HP & stat-scaled CPU Submission Deny (fresh opponents stuff naked subs heavily; hurt opponents are vulnerable!)
    if (!gState.twoPlayer && !isOnline() && gState.attacker === 1) {
      var h = getGameAttrs();
      var p2HpNow = h ? Number(h.P2HP || 0) : 50;
      var p2MaxNow = h ? Math.max(75, Number(h.P2MaxHP || 80)) : 80;
      var hpPct = p2HpNow / p2MaxNow;
      if (hpPct >= 0.22) {
        var atkS = getFighterGrappleStats(1);
        var defS = getFighterGrappleStats(2);
        var hpBase = hpPct > 0.70 ? 0.76 : (hpPct > 0.45 ? 0.48 : 0.26);
        var diffAdj = gState.difficulty === 1 ? -0.14 : (gState.difficulty === 3 ? 0.10 : 0);
        var statMod = (defS.submission - atkS.submission) * 0.03;
        var rushPenalty = (now - gState.gnpStartedAt < 1600) ? 0.14 : 0;
        var denyCh = Math.max(0.12, Math.min(0.90, hpBase + diffAdj + statMod + rushPenalty));
        if (Math.random() < denyCh) {
          gState.subDenyAiAt = now + 260 + Math.random() * 320;
        }
      }
    }

    playSfx("select");
    mountTopPill();
    broadcastHostState({ sfx: "select" });
  }

  function doDenySubmission() {
    if (gState.phase !== "sub_deny") return;
    var now = Date.now();
    if (now < gState.subDenyGraceUntil) return;
    var b = getBridge();
    playSfx("block");
    if (b) b.shake(0.0055, 0.18);
    releaseToStanding("DENIED!", gState.attacker);
  }

  function enterSubmission() {
    var now = Date.now();
    var b = getBridge();
    gState.phase = "sub";
    gState.phaseStartMs = now;
    if (!gState.subName) gState.subName = SUB_NAMES[Math.floor(Math.random() * SUB_NAMES.length)];
    var hSubInit = getGameAttrs();
    var defHpInit = hSubInit ? Number(gState.attacker === 1 ? (hSubInit.P2HP || 50) : (hSubInit.P1HP || 50)) : 50;
    var defMaxInit = hSubInit ? Math.max(75, Number(gState.attacker === 1 ? (hSubInit.P2MaxHP || 80) : (hSubInit.P1MaxHP || 75))) : 80;
    var defFracInit = defHpInit / defMaxInit;
    gState.subTapMeter = defFracInit < 0.35 ? 16 : (defFracInit < 0.65 ? 10 : 5);
    gState.subEscapeMeter = defFracInit > 0.70 ? 10 : 0;
    var atkSubSt = getFighterGrappleStats(gState.attacker);
    gState.subZoneDeg = 270;
    gState.subMarkerDeg = normDeg(270 + (Math.random() < 0.5 ? -40 : 40));
    gState.subZoneSpan = Math.max(54, Math.min(78, Math.round(64 + (atkSubSt.submission - 5) * 2.2)));
    gState.subAiDir = Math.random() < 0.5 ? 1 : -1;
    gState.subAiFlipAt = now + 440;
    gState.touchDir = 0;
    gState.keys.p2WheelDir = 0;

    playSfx("slam");
    if (b) b.shake(0.006, 0.22);
    spawnSpark(gState.midPct, 0.40, "#ff9900", "SUBMISSION!", "SUBMISSION!");
    clearTopPill();
    clearMobileMorphButtons();
    broadcastHostState({ k: "SUBMISSION!", sfx: "slam" });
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
    gState.keys.p2BlockHold = false;
    gState.keys.p2WheelDir = 0;
    gState.touchDir = 0;
    gState.bottomBlocking = false;

    if (stuffedShooter === 1) gState.p1CooldownUntil = now + 5200;
    else if (stuffedShooter === 2) gState.p2CooldownUntil = now + 5200;
    else {
      gState.p1CooldownUntil = now + 4800;
      gState.p2CooldownUntil = now + 4800;
    }
    gState.aiNextShootAt = now + 15000 + Math.random() * 9000;
    if (calloutText) spawnSpark(gState.midPct, 0.42, "#38bdf8", calloutText);
    if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "none";
    clearTopPill();
    clearMobileMorphButtons();
    broadcastHostState(calloutText ? { k: calloutText, sfx: (calloutText === "DENIED!" || calloutText === "SPRAWL!") ? "block" : "select" } : null);
  }

  function finishRecoveryToIdle() {
    var b = getBridge();
    gState.phase = "idle";
    if (b) b.setFightersVisible(true);
    if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "none";
    clearTopPill();
    clearMobileMorphButtons();
    if (gState.canvasEl) gState.canvasEl.style.display = "none";
    var h = getGameAttrs();
    if (h) {
      h.canPunch = true;
      h.canPunch2 = true;
    }
    broadcastHostState();
  }

  function finishByStoppage(loserSide, methodLabel, isSubmission, subName) {
    var b = getBridge();
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) {
      releaseToStanding("SCRAMBLE!", 0);
      return;
    }
    gState.phase = "finish_hold";
    gState.phaseStartMs = Date.now();
    gState.finishLoser = loserSide;
    gState.finishLabel = methodLabel;
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.keys.p2BlockHold = false;
    gState.keys.p2WheelDir = 0;
    gState.touchDir = 0;
    clearTopPill();
    clearMobileMorphButtons();
    playSfx("ko");
    spawnSpark(gState.midPct, 0.40, "#ff9900", isSubmission ? "SUBMISSION!" : "TKO!", isSubmission ? "SUBMISSION!" : "TKO!");
    if (isOnlineHost() && window.BSMMA_ONLINE && typeof window.BSMMA_ONLINE.sendData === "function") {
      var hF = getGameAttrs();
      window.BSMMA_ONLINE.sendData({
        t: "grp_finish",
        loser: loserSide,
        label: methodLabel,
        isSub: !!isSubmission,
        subName: subName || gState.subName,
        p1Hp: hF ? Number(hF.P1HP || 0) : 0,
        p2Hp: hF ? Number(hF.P2HP || 0) : 0
      });
    }
    if (b && typeof b.finishFight === "function") {
      b.finishFight(loserSide, methodLabel, true, !!isSubmission, subName || gState.subName);
    }
  }

  function doTopStrike(kind) {
    if (gState.phase !== "gnp") return;
    var now = Date.now();
    if (now < gState.topStrikeCdUntil) return;
    // kind: 1 = Left Ground Punch (ArrowLeft), 2 = Right Ground Punch (ArrowRight)
    var isRight = (kind === 2);
    gState.topStrikeCdUntil = now + (isRight ? 265 : 225);
    gState.topStrikeKind = isRight ? 2 : 1;
    gState.topStrikeStartMs = now;
    gState.topStrikeAnimUntil = now + 230;

    var h = getGameAttrs();
    var b = getBridge();
    if (!h) return;
    var defSide = gState.attacker === 1 ? 2 : 1;
    var blocked = !!gState.bottomBlocking;
    var atkGnpSt = getFighterGrappleStats(gState.attacker);
    var baseDmg = (isRight ? 7.4 : 5.8) * (0.90 + (atkGnpSt.takedown - 1) * 0.026);
    var dmg = blocked ? (baseDmg * 0.25) : (baseDmg + Math.random() * 1.8);

    if (defSide === 2) h.P2HP = Math.max(0, Number(h.P2HP || 0) - dmg);
    else h.P1HP = Math.max(0, Number(h.P1HP || 0) - dmg);

    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) {
      if (defSide === 2) h.P2HP = Math.max(15, h.P2HP);
      else h.P1HP = Math.max(15, h.P1HP);
    }

    if (blocked) {
      playSfx("block");
      spawnSpark(gState.midPct, 0.50, "#ff9900", "BLOCKED!", "BLOCKED!");
      gState.escapeMeter = Math.min(100, gState.escapeMeter + 4.5);
      broadcastHostState({ k: "BLOCKED!", sfx: "block" });
    } else {
      playSfx("hit");
      gState.bottomHurtUntil = now + 185;
      if (b) {
        b.shake(isRight ? 0.007 : 0.0055, 0.16);
        if (typeof b.recordStrike === "function") b.recordStrike(gState.attacker);
        // Crowd roars during Ground & Pound (louder as defender's HP gets low!)
        var remHpLive = defSide === 2 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
        if (typeof b.crowdRoar === "function") {
          b.crowdRoar(remHpLive < 28 ? 0.92 : 0.62);
        }
      }
      spawnSpark(gState.midPct, 0.54, "#ff9900", "", null);
      gState.escapeMeter = Math.max(0, gState.escapeMeter - 3.4);
      broadcastHostState({ sfx: "hit" });
    }

    var remHp = defSide === 2 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
    if (remHp <= 0) {
      finishByStoppage(defSide, "G&P TKO!", false, null);
    }
  }

  function doBottomScrambleTap() {
    if (gState.phase !== "gnp" || gState.bottomBlocking) return;
    var atkS = getFighterGrappleStats(gState.attacker);
    var defS = getFighterGrappleStats(gState.attacker === 1 ? 2 : 1);
    var escGain = Math.max(7.5, Math.min(13.5, 10.5 + (defS.takedownDef - atkS.takedown) * 0.45));
    gState.escapeMeter = Math.min(100, gState.escapeMeter + escGain);
    playSfx("select");
    if (gState.escapeMeter >= 100) {
      releaseToStanding("SCRAMBLE!", 0);
    } else if (isOnlineHost() && Date.now() - gState.lastOnlineBroadcastMs >= 16) {
      broadcastHostState();
    }
  }

  function doSprawlDrive() {
    if (gState.phase !== "sprawl") return;
    var atkS = getFighterGrappleStats(gState.attacker);
    var driveGain = Math.max(6.8, Math.min(10.8, 8.6 + (atkS.takedown - 5) * 0.42));
    gState.sprawlMeter = Math.min(100, gState.sprawlMeter + driveGain);
    if (gState.sprawlMeter >= 100) enterMatSlamToGnP();
    else if (isOnlineHost() && Date.now() - gState.lastOnlineBroadcastMs >= 16) broadcastHostState();
  }

  function doSprawlStuff() {
    if (gState.phase !== "sprawl") return;
    var defS = getFighterGrappleStats(gState.attacker === 1 ? 2 : 1);
    var sprawlGain = Math.max(11.5, Math.min(17.5, 14 + (defS.takedownDef - 5) * 0.6));
    gState.sprawlMeter = Math.max(0, gState.sprawlMeter - sprawlGain);
    playSfx("block");
    if (gState.sprawlMeter <= 0) {
      releaseToStanding("SPRAWL!", gState.attacker);
    } else if (isOnlineHost() && Date.now() - gState.lastOnlineBroadcastMs >= 16) {
      broadcastHostState();
    }
  }

  function onKeyDown(ev) {
    if (!isGrapplingTestActive() || isEnginePaused()) return;
    if (isOnline()) return; // Online keys are routed cleanly through pre-Lime handleOnlineKey!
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
    if (gState.phase === "recover" || gState.phase === "slam" || gState.phase === "finish_hold") return;

    if ([" ", "Enter", "Shift", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(k) !== -1 ||
        ["a", "d", "s", "g", "j", "k", "z", "x", "c", "v", "b", "l"].indexOf(kl) !== -1) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    if (gState.phase === "sprawl") {
      if (ev.repeat) return;
      if (gState.attacker === 1) {
        if (kl === "g" || k === " " || k === "Enter" || k === "ArrowLeft" || k === "ArrowRight") doSprawlDrive();
        if (gState.twoPlayer && (kl === "l" || k === "Shift" || k === "ArrowDown")) doSprawlStuff();
      } else {
        // P1 defends takedown with SPACE (or ArrowDown)
        if (k === " " || k === "ArrowDown") doSprawlStuff();
        if (gState.twoPlayer && (kl === "l" || k === "Enter")) doSprawlDrive();
      }
      return;
    }

    if (gState.phase === "gnp") {
      var topIsP1 = (gState.attacker === 1);
      if (topIsP1) {
        if (!ev.repeat) {
          // Arrow keys just like standing Jab & Cross: Left = Left Ground Punch, Right = Right Ground Punch, G/Up = Sub!
          if (k === "ArrowLeft" || kl === "a" || kl === "x") doTopStrike(1);
          else if (k === "ArrowRight" || kl === "d" || kl === "c") doTopStrike(2);
          else if (kl === "g" || k === "ArrowUp" || kl === "s") enterSubmissionAttempt();
        }
        if (gState.twoPlayer) {
          if (k === "Shift" || kl === "l") gState.keys.blockHold = true;
          if (!ev.repeat && (k === " " || k === "Enter")) doBottomScrambleTap();
        }
      } else {
        // P1 on bottom: ArrowDown / Z = Block, Space = Escape!
        if (k === "ArrowDown" || kl === "z" || k === "Shift") gState.keys.blockHold = true;
        if (!ev.repeat && (k === " " || k === "Enter" || k === "ArrowUp")) doBottomScrambleTap();
        if (gState.twoPlayer && !ev.repeat) {
          if (kl === "j" || k === "ArrowLeft") doTopStrike(1);
          else if (kl === "k" || k === "ArrowRight") doTopStrike(2);
          else if (kl === "l") enterSubmissionAttempt();
        }
      }
      return;
    }

    if (gState.phase === "sub_deny") {
      if (!ev.repeat) {
        var topIsP1Deny = (gState.attacker === 1);
        if (!topIsP1Deny && (k === " " || k === "ArrowDown" || kl === "z" || k === "Enter" || k === "Shift")) {
          doDenySubmission();
        } else if (topIsP1Deny && gState.twoPlayer && (k === " " || k === "Enter" || k === "Shift" || kl === "l")) {
          doDenySubmission();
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
    if (kl === "z" || k === "Shift" || kl === "l" || k === "ArrowDown") gState.keys.blockHold = false;
  }

  function mountTopPill() {
    ensureHud();
    clearTopPill();
    var amITop = (gState.attacker === mySide());
    var pill = document.createElement("div");
    pill.className = "grp-top-pill";
    var gpOn = !!(window.BSMMA_GAMEPAD && typeof window.BSMMA_GAMEPAD.isActive === "function" && window.BSMMA_GAMEPAD.isActive());
    var isDenyPhase = (gState.phase === "sub_deny");
    var titleTxt = isDenyPhase ? ("SUB ATTEMPT: " + (gState.subName || "SUBMISSION")) : "GROUND &amp; POUND";
    var subTxt;
    if (isDenyPhase) {
      subTxt = amITop
        ? "LOCKING IN SUBMISSION..."
        : (gpOn ? ("PRESS " + window.BSMMA_GAMEPAD.btnLabel("confirm") + " NOW TO DENY!") : "PRESS SPACE OR ↓ NOW TO DENY!");
    } else if (gpOn) {
      subTxt = amITop
        ? (window.BSMMA_GAMEPAD.btnLabel("punches") + ": GROUND PUNCHES  •  " + window.BSMMA_GAMEPAD.btnLabel("sub") + ": SUB")
        : ("HOLD " + window.BSMMA_GAMEPAD.btnLabel("block") + ": BLOCK  •  " + window.BSMMA_GAMEPAD.btnLabel("confirm") + ": ESCAPE");
    } else {
      subTxt = amITop ? "← / →: GROUND PUNCHES  •  G: SUB" : "HOLD ↓ / Z: BLOCK  •  SPACE: ESCAPE";
    }
    pill.innerHTML =
      '<div class="grp-top-pill-head">' +
        '<span class="grp-top-title">' + titleTxt + '</span>' +
        '<span class="grp-top-sub">' + subTxt + '</span>' +
      '</div>';
    gState.hudEl.appendChild(pill);
    gState.topPillEl = pill;
  }

  // ==================== EXACT 1:1 ARTICULATED LIMB RENDERER ====================
  function drawArticulatedFighter(ctx, limbs, fallbackImg, isP1, x, y, scale, pose) {
    var dir = isP1 ? 1 : -1;
    ctx.save();
    ctx.translate(x, y);

    if (pose.tint === "hurt") {
      ctx.filter = "brightness(1.75) saturate(1.6)";
    } else if (pose.tint === "block") {
      ctx.filter = "drop-shadow(0 0 12px rgba(56,189,248,0.92))";
    }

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

    var offs = limbs.offs || {};
    function getOff(k) {
      var o = offs[k] || {};
      return {
        dx: (Number(o.dx) || 0) * dir,
        dy: Number(o.dy) || 0,
        sc: Math.max(0.5, Math.min(1.6, Number(o.scale || 1)))
      };
    }

    var torso = limbs.torso;
    var tw = torso.naturalWidth || torso.width || 100;
    var th = torso.naturalHeight || torso.height || 100;
    var tx = -tw * 0.5;
    var ty = -th * 0.78;

    function isDrawable(img) {
      if (!img) return false;
      var lw = img.naturalWidth || img.width || 0;
      var lh = img.naturalHeight || img.height || 0;
      if (!lw || !lh) return false;
      if (img.tagName === "IMG" && !img.complete) return false;
      return true;
    }

    function drawLimb(img, px, py, ax, ay, deg, sc) {
      if (!isDrawable(img)) return;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(deg * Math.PI / 180);
      if (sc && sc !== 1) ctx.scale(sc, sc);
      ctx.drawImage(img, -ax, -ay);
      ctx.restore();
    }

    // Helper: draw upper arm + forearm with EXACT locked elbow socket from fighter-renderer.js!
    function drawChainedArm(upImg, foImg, shX, shY, upAx, upAy, restUpDeg, restElbowDx, restElbowDy, foAx, foAy, restFoDeg, deltaUpDeg, deltaFoDeg, upKey, foKey) {
      var uo = getOff(upKey);
      var curUpDeg = restUpDeg + (deltaUpDeg || 0);
      var radDelta = ((deltaUpDeg || 0) * Math.PI) / 180;
      var cosD = Math.cos(radDelta);
      var sinD = Math.sin(radDelta);
      // Exact elbow position rotated by deltaUpDeg around shoulder pivot!
      var elbX = shX + uo.dx + (restElbowDx * cosD - restElbowDy * sinD);
      var elbY = shY + uo.dy + (restElbowDx * sinD + restElbowDy * cosD);

      if (isDrawable(upImg)) {
        drawLimb(upImg, shX + uo.dx, shY + uo.dy, upAx, upAy, curUpDeg, uo.sc);
      }
      if (isDrawable(foImg)) {
        var foOff = getOff(foKey);
        var curFoDeg = restFoDeg + (deltaUpDeg || 0) + (deltaFoDeg || 0);
        drawLimb(foImg, elbX, elbY, foAx, foAy, curFoDeg, foOff.sc);
      }
    }

    // 1. Back & front shins
    if (isP1) {
      drawLimb(limbs.back_shin,  tx + 62, ty + 102, 14, 4, pose.backShinDeg || 0, 1);
      drawLimb(limbs.front_shin, tx + 34, ty + 102, 14, 4, pose.frontShinDeg || 0, 1);
    } else {
      drawLimb(limbs.back_shin,  tx + 28, ty + 102, 14, 4, pose.backShinDeg || 0, 1);
      drawLimb(limbs.front_shin, tx + 56, ty + 102, 14, 4, pose.frontShinDeg || 0, 1);
    }

    // 2. Back arm (EXACT fighter-renderer.js pivots & locked elbow socket!)
    if (isP1) {
      drawChainedArm(limbs.back_upper_arm, limbs.back_forearm, tx + 68, ty + 32, 56, 12, -26, 22, 30, 15, 14, -30, pose.backUpDelta, pose.backFoDelta, "back_upper_arm", "back_forearm");
    } else {
      drawChainedArm(limbs.back_upper_arm, limbs.back_forearm, tx + 32, ty + 32, 64, 12, 26, -22, 30, 64, 14, 30, pose.backUpDelta, pose.backFoDelta, "back_upper_arm", "back_forearm");
    }

    // 3. Torso
    var to = getOff("torso");
    ctx.drawImage(torso, tx + to.dx, ty + to.dy);

    // 4. Head (EXACT fighter-renderer.js neck placement: tx+21, ty-34 for P1; tx-1, ty-34 for P2!)
    var headImg = limbs.headClean || limbs.head;
    if (isDrawable(headImg)) {
      var hw = headImg.naturalWidth || headImg.width || 48;
      var hh = headImg.naturalHeight || headImg.height || 48;
      var ho = getOff("head");
      var baseLeft = isP1 ? (tx + 21) : (tx - 1);
      var baseTop = ty - 34;
      // Pivot right at the bottom-center of the neck so tilting the head stays glued to the shoulders!
      var neckX = baseLeft + hw * 0.5 + ho.dx;
      var neckY = baseTop + hh * 0.86 + ho.dy;
      drawLimb(headImg, neckX, neckY, hw * 0.5, hh * 0.86, pose.headDeg || 0, ho.sc);
    }

    // 5. Front arm (EXACT fighter-renderer.js pivots & locked elbow socket!)
    if (isP1) {
      drawChainedArm(limbs.front_upper_arm, limbs.front_forearm, tx + 44, ty + 34, 57, 12, -10, 10, 36, 15, 14, -26, pose.frontUpDelta, pose.frontFoDelta, "front_upper_arm", "front_forearm");
    } else {
      drawChainedArm(limbs.front_upper_arm, limbs.front_forearm, tx + 56, ty + 34, 63, 12, 10, -10, 36, 64, 14, 26, pose.frontUpDelta, pose.frontFoDelta, "front_upper_arm", "front_forearm");
    }

    ctx.restore();
  }

  // Defender's gold area starts wider (42 deg -> half 21) so subs are catchable,
  // and gradually narrows as they near escaping (min 24 deg -> half 12, never super small!)
  function getSubMarkerHalfSpan() {
    var escFrac = Math.max(0, Math.min(1, gState.subEscapeMeter / 100));
    return 21 - 9 * escFrac;
  }

  // ==================== TRUE 16-BIT PIXEL-ART CIRCULAR SUBMISSION WHEEL ====================
  function drawSubmissionWheel(ctx, vw, vh, now) {
    var W = 96;
    if (!gState.subWheelCanvas) {
      var wc = document.createElement("canvas");
      wc.width = W;
      wc.height = W;
      gState.subWheelCanvas = wc;
      gState.subWheelCtx = wc.getContext("2d");
    }
    var wctx = gState.subWheelCtx;
    var imgData = wctx.createImageData(W, W);
    var d = imgData.data;

    var half = W * 0.5;
    var tapPct = Math.max(0, Math.min(1, gState.subTapMeter / 100));
    var escPct = Math.max(0, Math.min(1, gState.subEscapeMeter / 100));
    var halfSpan = gState.subZoneSpan * 0.5;
    var mHalf = getSubMarkerHalfSpan();
    var locked = angleDiffDeg(gState.subMarkerDeg, gState.subZoneDeg) <= (halfSpan + mHalf - 2);
    var pulse = (Math.floor(now / 140) % 2 === 0);

    // Pixel-exact radial ring rasterizer (ZERO anti-aliasing — pure chunky 16-bit pixel art!)
    function setPx(idx, r, g, b, a) {
      d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = a;
    }
    for (var py = 0; py < W; py++) {
      var dy = py + 0.5 - half;
      for (var px = 0; px < W; px++) {
        var dx = px + 0.5 - half;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 46.5) continue;
        var idx = (py * W + px) * 4;
        var deg = normDeg(Math.atan2(dy, dx) * 180 / Math.PI);

        // Outer black pixel border (44.5..46.5)
        if (dist >= 44.5) {
          setPx(idx, 0, 0, 0, 255);
          continue;
        }
        // Metallic bevel rim matching Knockdown Get-Up Bar (#5b677a or gold when locked!)
        if (dist >= 42.5) {
          if (locked) setPx(idx, 254, 240, 138, 255);
          else setPx(idx, 91, 103, 122, 255);
          continue;
        }
        // Main Chase Track Ring (31.5..42.5)
        if (dist >= 31.5) {
          var inMarker = angleDiffDeg(deg, gState.subMarkerDeg) <= mHalf;
          var inZone = angleDiffDeg(deg, gState.subZoneDeg) <= halfSpan;
          if (inMarker) {
            if (dist >= 41 || dist <= 33) setPx(idx, 0, 0, 0, 255);
            else setPx(idx, 254, 240, 138, 255); // Bright Gold Escape Marker
          } else if (inZone) {
            if (locked && (dist >= 41 || dist <= 33)) setPx(idx, 254, 240, 138, 255);
            else if (locked) setPx(idx, 255, 41, 71, 255); // Bright Crimson when locked
            else setPx(idx, 185, 28, 28, 255);             // Deep Crimson
          } else {
            // Dark track groove (#161f30) with subtle 16-bit tick marks every 45 deg
            var onTick = (Math.abs((deg % 45)) < 2.2);
            if (onTick) setPx(idx, 45, 58, 82, 255);
            else setPx(idx, 22, 31, 48, 255);
          }
          continue;
        }
        // Inner ring divider (29.5..31.5)
        if (dist >= 29.5) {
          setPx(idx, 0, 0, 0, 255);
          continue;
        }
        // Inner TAP OUT Progress Ring (25.5..29.5 — Crimson -> Amber -> Emerald!)
        if (dist >= 25.5) {
          var progDeg = normDeg(deg + 90); // start at 12 o'clock
          if (progDeg <= tapPct * 360) {
            if (tapPct >= 0.70) setPx(idx, 34, 197, 94, 255);
            else if (tapPct >= 0.35) setPx(idx, 245, 158, 11, 255);
            else setPx(idx, pulse ? 255 : 220, 41, 71, 255);
          } else {
            setPx(idx, 18, 24, 38, 255);
          }
          continue;
        }
        // Center Dark Capsule Plate (#0b101a)
        setPx(idx, 11, 16, 26, 240);
      }
    }
    wctx.putImageData(imgData, 0, 0);

    // Blit chunky 16-bit wheel onto main canvas with nearest-neighbor scaling!
    var drawSize = Math.round(Math.min(vh * 0.30, 212));
    var cx = Math.round(vw * 0.5);
    var cy = Math.round(vh * 0.80);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(gState.subWheelCanvas, Math.round(cx - drawSize * 0.5), Math.round(cy - drawSize * 0.5), drawSize, drawSize);

    // Crisp outlined readout inside the pixel wheel
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var fsSmall = Math.max(10, Math.round(drawSize * 0.068));
    var fsBig = Math.max(13, Math.round(drawSize * 0.105));
    var tapCol = tapPct >= 0.70 ? "#22c55e" : (tapPct >= 0.35 ? "#f59e0b" : "#ff2947");

    var shortSub = gState.subName.replace(" CHOKE", "").replace(" LOCK", "");
    ctx.font = "900 " + fsSmall + "px Calibri, Segoe UI, sans-serif";
    ctx.fillStyle = "#000000";
    ctx.fillText(shortSub, cx + 1, cy - fsBig * 0.92 + 1);
    ctx.fillStyle = "#fef08a";
    ctx.fillText(shortSub, cx, cy - fsBig * 0.92);

    ctx.font = "900 " + fsBig + "px Calibri, Segoe UI, sans-serif";
    var tapTxt = Math.round(tapPct * 100) + "%";
    ctx.fillStyle = "#000000";
    ctx.fillText(tapTxt, cx + 2, cy + 2);
    ctx.fillStyle = tapCol;
    ctx.fillText(tapTxt, cx, cy);

    ctx.font = "800 " + fsSmall + "px Calibri, Segoe UI, sans-serif";
    var escTxt = "ESC " + Math.round(escPct * 100) + "%";
    ctx.fillStyle = "#000000";
    ctx.fillText(escTxt, cx + 1, cy + fsBig * 0.92 + 1);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(escTxt, cx, cy + fsBig * 0.92);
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

    var scale = (vh / 360) * 1.06;
    var matY = vh * 0.65;
    var baseX = vw * gState.midPct;

    // Subtle canvas mat shadow under both fighters
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.ellipse(baseX, matY + 26 * scale, 118 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (gState.phase === "sprawl") {
      var pushPx = ((gState.sprawlMeter - 50) / 50) * (vw * 0.085) * dir;
      var bob = Math.sin(now * 0.038) * 4;
      var defX = baseX + 44 * scale * dir + pushPx;
      var atkX = baseX - 36 * scale * dir + pushPx + bob;

      // Defender sprawling legs back & framing down on shooter's back
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, defX, matY - 6 * scale, scale, {
        torsoDeg: -20 * dir,
        headDeg: 14 * dir,
        frontShinDeg: 34 * dir,
        backShinDeg: 46 * dir,
        frontUpDelta: 28 * dir,
        frontFoDelta: 18 * dir,
        backUpDelta: 24 * dir,
        backFoDelta: 14 * dir
      });

      // Shooter ducking low with BOTH arms reaching straight forward wrapping legs!
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, atkX, matY + 18 * scale, scale, {
        torsoDeg: 34 * dir,
        headDeg: -16 * dir,
        frontShinDeg: -22 * dir,
        backShinDeg: 38 * dir,
        frontUpDelta: -28 * dir + bob,
        frontFoDelta: 22 * dir,
        backUpDelta: -22 * dir - bob,
        backFoDelta: 20 * dir
      });
    } else if (gState.phase === "slam") {
      var p = Math.min(1, (now - gState.phaseStartMs) / 320);
      var e = p * p;
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 26 * scale * dir, matY + (4 + 34 * e) * scale, scale, {
        torsoDeg: (-20 - 66 * e) * dir,
        headDeg: (-14 * e) * dir,
        frontShinDeg: (34 - 64 * e) * dir,
        backShinDeg: (46 - 72 * e) * dir,
        frontUpDelta: (-30 * e) * dir,
        frontFoDelta: (-20 * e) * dir,
        backUpDelta: (-25 * e) * dir,
        backFoDelta: (-15 * e) * dir
      });
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - 18 * scale * dir, matY + (14 + 6 * e) * scale, scale, {
        torsoDeg: (34 - 10 * e) * dir,
        headDeg: -8 * dir,
        frontShinDeg: -20 * dir,
        backShinDeg: 28 * dir,
        frontUpDelta: -18 * dir,
        frontFoDelta: 14 * dir,
        backUpDelta: -22 * dir,
        backFoDelta: 16 * dir
      });
    } else if (gState.phase === "gnp") {
      var hurtNow = (now < gState.bottomHurtUntil);
      var jolt = hurtNow ? (Math.sin(now * 0.12) * 7 * dir) : 0;
      var blk = !!gState.bottomBlocking;
      var scram = Math.sin(now * 0.025) * (blk ? 2 : 10);

      // Bottom fighter flat on Octagon mat: arms fold tightly across face when BLOCKING!
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 28 * scale * dir + jolt, matY + 38 * scale, scale, {
        torsoDeg: -86 * dir,
        headDeg: (hurtNow ? -24 : (blk ? 6 : 0)) * dir,
        frontShinDeg: -34 * dir + scram * 0.4,
        backShinDeg: -22 * dir - scram * 0.4,
        frontUpDelta: (blk ? -38 : 16 + scram) * dir,
        frontFoDelta: (blk ? -52 : 12) * dir,
        backUpDelta: (blk ? -32 : 22 - scram) * dir,
        backFoDelta: (blk ? -48 : 14) * dir,
        tint: hurtNow ? "hurt" : (blk ? "block" : null)
      });

      // Top fighter in Full Mount: REAL Ground & Pound punch animation (chamber -> straight punch extension -> recoil)!
      var breath = Math.sin(now * 0.01) * 2.5;
      var topPose = {
        torsoDeg: 24 * dir,
        headDeg: 10 * dir,
        frontShinDeg: -32 * dir,
        backShinDeg: 30 * dir,
        frontUpDelta: 0,
        frontFoDelta: 0,
        backUpDelta: 0,
        backFoDelta: 0
      };
      var topX = baseX - 20 * scale * dir;
      var topY = matY + (12 + breath) * scale;

      if (now < gState.topStrikeAnimUntil) {
        var sp = Math.min(1, (now - gState.topStrikeStartMs) / 230);
        var useBackArm = (gState.topStrikeKind === 1); // Left Ground Punch = back arm, Right Ground Punch = front arm

        if (sp < 0.28) {
          // 1) Chamber back: pull punching shoulder & elbow back/up
          var wp = sp / 0.28;
          topPose.torsoDeg = (24 - 12 * wp) * dir;
          topY -= 5 * wp * scale;
          if (useBackArm) {
            topPose.backUpDelta = (-58 * wp) * dir;
            topPose.backFoDelta = (-46 * wp) * dir;
          } else {
            topPose.frontUpDelta = (-64 * wp) * dir;
            topPose.frontFoDelta = (-44 * wp) * dir;
          }
        } else if (sp < 0.66) {
          // 2) Punch straight down & forward into opponent's face!
          var ep = (sp - 0.28) / 0.38;
          var punch = Math.sin(ep * Math.PI * 0.5);
          topPose.torsoDeg = (24 + 20 * punch) * dir;
          topX += 11 * punch * scale * dir;
          topY += 8 * punch * scale;
          if (useBackArm) {
            topPose.backUpDelta = (-58 + 118 * punch) * dir;
            topPose.backFoDelta = (-46 + 88 * punch) * dir;
          } else {
            topPose.frontUpDelta = (-64 + 126 * punch) * dir;
            topPose.frontFoDelta = (-44 + 84 * punch) * dir;
          }
        } else {
          // 3) Smooth recoil back to mount guard
          var rc = 1 - ((sp - 0.66) / 0.34);
          topPose.torsoDeg = (24 + 20 * rc) * dir;
          topX += 11 * rc * scale * dir;
          topY += 8 * rc * scale;
          if (useBackArm) {
            topPose.backUpDelta = (60 * rc) * dir;
            topPose.backFoDelta = (42 * rc) * dir;
          } else {
            topPose.frontUpDelta = (62 * rc) * dir;
            topPose.frontFoDelta = (40 * rc) * dir;
          }
        }
      }
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, topX, topY, scale, topPose);
    } else if (gState.phase === "sub_deny") {
      // Telegraph lunge animation as top fighter reaches to lock the submission (bottom can DENY!)
      var dp = Math.min(1, (now - gState.phaseStartMs) / gState.subDenyDurMs);
      var lunge = Math.sin(dp * Math.PI * 0.5);
      var pulse = 0.5 + 0.5 * Math.sin(now * 0.032);
      // Pulsing danger ring around grapple center so telegraph is unmistakable
      ctx.save();
      ctx.strokeStyle = "rgba(255, 224, 0, " + (0.45 + pulse * 0.45).toFixed(2) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(baseX + 6 * scale * dir, matY + 26 * scale, (34 + pulse * 10) * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Bottom defender bracing to push off / deny!
      drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 20 * scale * dir, matY + 38 * scale, scale, {
        torsoDeg: (-88 + lunge * 6) * dir,
        headDeg: (-16) * dir,
        frontShinDeg: (-16 - lunge * 10) * dir,
        backShinDeg: (-8) * dir,
        frontUpDelta: (-48 - lunge * 16) * dir,
        frontFoDelta: (-22) * dir,
        backUpDelta: (-42 - lunge * 14) * dir,
        backFoDelta: (-18) * dir,
        tint: pulse > 0.55 ? "block" : null
      });
      // Top attacker lunging down/forward reaching for arm or neck!
      drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - (26 - lunge * 18) * scale * dir, matY + (20 + lunge * 12) * scale, scale, {
        torsoDeg: (26 + lunge * 30) * dir,
        headDeg: (14 + lunge * 10) * dir,
        frontShinDeg: (-42 - lunge * 12) * dir,
        backShinDeg: (-24) * dir,
        frontUpDelta: (20 + lunge * 54) * dir,
        frontFoDelta: (-28 - lunge * 22) * dir,
        backUpDelta: (16 + lunge * 46) * dir,
        backFoDelta: (-24 - lunge * 18) * dir
      });
    } else if (gState.phase === "sub") {
      // Distinct, dynamic MMA submission animations per submission type!
      var squeeze = 0.5 + 0.5 * Math.sin(now * 0.018);
      var strain = 2.5 + (gState.subTapMeter / 100) * 6.5;
      var sx = Math.sin(now * 0.065) * strain;
      var sy = Math.cos(now * 0.085) * (strain * 0.45);
      var thrash = Math.sin(now * 0.045) * 20;
      var subType = gState.subName;

      if (subType === "ARM BAR") {
        // ARM BAR: Attacker falls BACK onto the mat throwing BOTH legs across defender's chest,
        // hyperextending defender's arm straight back toward attacker's chest!
        drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 32 * scale * dir + sx * 0.5, matY + 38 * scale, scale, {
          torsoDeg: -86 * dir,
          headDeg: (-18 - squeeze * 12) * dir,
          frontShinDeg: (-24 + thrash) * dir,
          backShinDeg: (-12 - thrash) * dir,
          frontUpDelta: (-82 - squeeze * 14) * dir, // Arm trapped & hyperextended straight toward attacker!
          frontFoDelta: (26 + squeeze * 8) * dir,
          backUpDelta: (20 + thrash) * dir,
          backFoDelta: (-35) * dir,
          tint: gState.subTapMeter > 55 ? "hurt" : null
        });
        drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - 28 * scale * dir - squeeze * 8 * scale * dir, matY + 34 * scale + sy, scale, {
          torsoDeg: (-58 - squeeze * 14) * dir,     // Leaning far BACK cranking the armbar!
          headDeg: (22 + squeeze * 8) * dir,
          frontShinDeg: (-78 + squeeze * 10) * dir, // Legs clamped straight across opponent's chest!
          backShinDeg: (-66 - squeeze * 8) * dir,
          frontUpDelta: (46 + squeeze * 14) * dir,  // Pulling opponent's wrist tight to chest!
          frontFoDelta: (-58) * dir,
          backUpDelta: (40 + squeeze * 12) * dir,
          backFoDelta: (-52) * dir
        });
      } else if (subType === "REAR NAKED CHOKE") {
        // REAR NAKED CHOKE: Attacker takes the BACK with hooks in, choking arm wrapped tightly around neck!
        drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - 26 * scale * dir - sx * 0.3, matY + 26 * scale + sy, scale, {
          torsoDeg: (38 - squeeze * 12) * dir,      // Arching back to tighten the choke!
          headDeg: (10 + squeeze * 6) * dir,
          frontShinDeg: (-58) * dir,                // Hooks wrapped around waist!
          backShinDeg: (-44) * dir,
          frontUpDelta: (24 + squeeze * 18) * dir,  // Choking forearm squeezing across neck!
          frontFoDelta: (-68 - squeeze * 14) * dir,
          backUpDelta: (16 + squeeze * 12) * dir,
          backFoDelta: (-74) * dir
        });
        drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 12 * scale * dir + sx * 0.6, matY + 30 * scale, scale, {
          torsoDeg: (48 - squeeze * 10) * dir,      // Pulled backward into attacker's chest!
          headDeg: (-32 - squeeze * 14) * dir,      // Chin pulled up by the choke!
          frontShinDeg: (-26 + thrash) * dir,
          backShinDeg: (-14 - thrash) * dir,
          frontUpDelta: (-52 + thrash * 0.6) * dir, // Hands clawing desperately at the choking arm!
          frontFoDelta: (-64) * dir,
          backUpDelta: (-46 - thrash * 0.6) * dir,
          backFoDelta: (-58) * dir,
          tint: gState.subTapMeter > 55 ? "hurt" : null
        });
      } else {
        // GUILLOTINE / TRIANGLE / KIMURA: Attacker drops into high-guard crank pulling opponent's head/arm down!
        drawArticulatedFighter(ctx, defLimbs, defFb, !atkIsP1, baseX + 22 * scale * dir + sx, matY + 32 * scale + sy, scale, {
          torsoDeg: (-62 - squeeze * 12) * dir,
          headDeg: (26 + squeeze * 14) * dir,       // Head trapped tight in front headlock/triangle!
          frontShinDeg: (-28 + thrash) * dir,
          backShinDeg: (-16 - thrash) * dir,
          frontUpDelta: (-36 + thrash) * dir,
          frontFoDelta: (-42) * dir,
          backUpDelta: (-28 - thrash) * dir,
          backFoDelta: (-38) * dir,
          tint: gState.subTapMeter > 55 ? "hurt" : null
        });
        drawArticulatedFighter(ctx, atkLimbs, atkFb, atkIsP1, baseX - 24 * scale * dir - sx * 0.4, matY + 34 * scale - sy * 0.4, scale, {
          torsoDeg: (-44 - squeeze * 14) * dir,     // Arching hips & pulling guard tight!
          headDeg: (18) * dir,
          frontShinDeg: (-74 - squeeze * 10) * dir, // High guard legs locked around torso/neck!
          backShinDeg: (-62 + squeeze * 8) * dir,
          frontUpDelta: (42 + squeeze * 16) * dir,  // Squeezing arms around neck/shoulder!
          frontFoDelta: (-64 - squeeze * 12) * dir,
          backUpDelta: (36 + squeeze * 14) * dir,
          backFoDelta: (-58 - squeeze * 10) * dir
        });
      }

      // Draw the chunky 16-bit Pixel-Art Circular Submission Wheel!
      drawSubmissionWheel(ctx, vw, vh, now);
    } else if (gState.phase === "finish_hold") {
      // Winner rises up in victory while loser STAYS flat/tapped-out on the Octagon mat!
      var fp = Math.min(1, (now - gState.phaseStartMs) / 480);
      var loserIsP2 = (gState.finishLoser === 2);
      var winLimbs = loserIsP2 ? gState.p1Limbs : gState.p2Limbs;
      var loseLimbs = loserIsP2 ? gState.p2Limbs : gState.p1Limbs;
      var winFb = loserIsP2 ? gState.p1FallbackImg : gState.p2FallbackImg;
      var loseFb = loserIsP2 ? gState.p2FallbackImg : gState.p1FallbackImg;
      var wDir = loserIsP2 ? 1 : -1;

      // Tapped/TKO'd fighter stays flat squarely ON TOP of the Octagon mat (never below the canvas!)
      drawArticulatedFighter(ctx, loseLimbs, loseFb, !loserIsP2, baseX + 26 * scale * wDir, matY + 12 * scale, scale, {
        torsoDeg: -90 * wDir,
        headDeg: -14 * wDir,
        frontShinDeg: -12 * wDir,
        backShinDeg: -6 * wDir,
        frontUpDelta: 34 * wDir,
        frontFoDelta: 24 * wDir,
        backUpDelta: 28 * wDir,
        backFoDelta: 20 * wDir
      });
      // Winner steps back and raises BOTH arms in victory!
      drawArticulatedFighter(ctx, winLimbs, winFb, loserIsP2, baseX - (24 + 48 * fp) * scale * wDir, matY + (10 * (1 - fp)) * scale, scale, {
        torsoDeg: (24 * (1 - fp)) * wDir,
        headDeg: (-6 * fp) * wDir,
        frontUpDelta: (-88 * fp) * wDir,
        frontFoDelta: (-24 * fp) * wDir,
        backUpDelta: (-82 * fp) * wDir,
        backFoDelta: (-22 * fp) * wDir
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

    // Impact burst rings & bold arcadey 16-bit callout sprites!
    for (var i = gState.sparks.length - 1; i >= 0; i--) {
      var s = gState.sparks[i];
      var age = (now - s.born) / s.life;
      if (age >= 1) {
        gState.sparks.splice(i, 1);
        continue;
      }
      var px = vw * s.x;
      var py = vh * s.y - age * 40;
      ctx.save();
      ctx.globalAlpha = age < 0.72 ? 1 : (1 - (age - 0.72) / 0.28);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4 * (1 - age);
      ctx.beginPath();
      ctx.arc(px, py + 24, 16 + age * 48, 0, Math.PI * 2);
      ctx.stroke();

      var cImg = s.calloutKey ? gState.calloutImgs[s.calloutKey] : null;
      if (cImg && cImg.complete && cImg.naturalWidth > 0) {
        var pop = age < 0.16 ? (0.7 + (age / 0.16) * 0.45) : (age < 0.30 ? (1.15 - ((age - 0.16) / 0.14) * 0.15) : 1.0);
        var ch = Math.round(Math.max(46, vh * 0.095) * pop);
        var cw = Math.round(ch * (cImg.naturalWidth / cImg.naturalHeight));
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cImg, Math.round(px - cw * 0.5), Math.round(py - ch * 0.5), cw, ch);
      }
      ctx.restore();
    }
  }

  function stepGrappleLogic(now, dt, h) {
    var diffMult = gState.difficulty === 1 ? 0.78 : (gState.difficulty === 3 ? 1.25 : 1.0);
    h.canPunch = false;
    h.canPunch2 = false;

    if (gState.phase === "finish_hold") return;

    if (gState.phase === "slam") {
      if (now >= gState.slamEndsAt) enterGroundAndPound();
      return;
    }
    if (gState.phase === "recover") {
      if (now >= gState.recoverEndsAt) finishRecoveryToIdle();
      return;
    }

    if (gState.phase === "sprawl") {
      if (!gState.twoPlayer) {
        var defSpGs = getFighterGrappleStats(gState.attacker === 1 ? 2 : 1);
        var defSpHp = gState.attacker === 1 ? Number(h.P2HP || 50) : Number(h.P1HP || 50);
        var defSpMax = gState.attacker === 1 ? Math.max(75, Number(h.P2MaxHP || 80)) : Math.max(75, Number(h.P1MaxHP || 75));
        var freshMult = (defSpHp / defSpMax) > 0.65 ? 1.28 : ((defSpHp / defSpMax) < 0.32 ? 0.72 : 1.0);
        // Steady base sprawl resistance from fresh defenders so naked takedowns require real mashing or setup
        if (gState.attacker === 1) {
          gState.sprawlMeter = Math.max(0, gState.sprawlMeter - dt * (11 + (defSpGs.takedownDef - 5) * 1.4) * diffMult * freshMult);
        }
        if (now >= gState.aiNextActionAt) {
          gState.aiNextActionAt = now + (135 + Math.random() * 105) / diffMult;
          if (gState.attacker === 1) {
            var cpuSprawlHit = (9.2 + (defSpGs.takedownDef - 5) * 0.85) * diffMult * freshMult;
            gState.sprawlMeter = Math.max(0, gState.sprawlMeter - cpuSprawlHit);
          } else {
            gState.sprawlMeter = Math.min(100, gState.sprawlMeter + (9.5 * diffMult));
          }
        }
      }
      if (gState.sprawlMeter >= 100) enterMatSlamToGnP();
      else if (gState.sprawlMeter <= 0) releaseToStanding("SPRAWL!", gState.attacker);
      else if (now >= gState.sprawlEndsAt) {
        if (gState.sprawlMeter >= 58) enterMatSlamToGnP();
        else releaseToStanding("SPRAWL!", gState.attacker);
      }
    } else if (gState.phase === "gnp") {
      var topIsP1 = (gState.attacker === 1);
      if (topIsP1) {
        gState.bottomBlocking = isOnline()
          ? !!gState.keys.p2BlockHold
          : (gState.twoPlayer ? gState.keys.blockHold : gState.bottomBlocking);
        if (!gState.twoPlayer && !isOnline() && now >= gState.aiNextActionAt) {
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
        if (!gState.twoPlayer && !isOnline() && now >= gState.aiNextActionAt) {
          gState.aiNextActionAt = now + (440 + Math.random() * 260) / diffMult;
          var p1HpNow = Number(h.P1HP || 50);
          if (now - gState.gnpStartedAt > 2600 && (p1HpNow < 32 || Math.random() < 0.24)) {
            enterSubmissionAttempt();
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
    } else if (gState.phase === "sub_deny") {
      if (gState.subDenyAiAt > 0 && now >= gState.subDenyAiAt) {
        gState.subDenyAiAt = 0;
        doDenySubmission();
        return;
      }
      if (now >= gState.subDenyEndsAt) {
        enterSubmission();
        return;
      }
    } else if (gState.phase === "sub") {
      var topIsP1Sub = (gState.attacker === 1);
      var p1Dir = (gState.keys.p1Right ? 1 : 0) - (gState.keys.p1Left ? 1 : 0);
      if (p1Dir === 0) p1Dir = gState.touchDir;
      var p2Dir = isOnline()
        ? (gState.keys.p2WheelDir || 0)
        : ((gState.keys.p2Right ? 1 : 0) - (gState.keys.p2Left ? 1 : 0));

      // Slight bottom speed edge (catchable!) + wider gold defender area that narrows as they near escape!
      var zoneRotSpeed = 195;   // Attacker deg/sec
      var markerRotSpeed = 218; // Bottom defender deg/sec (modest edge)

      if (topIsP1Sub) {
        gState.subZoneDeg = normDeg(gState.subZoneDeg + p1Dir * zoneRotSpeed * dt);
        if (gState.twoPlayer) {
          gState.subMarkerDeg = normDeg(gState.subMarkerDeg + p2Dir * markerRotSpeed * dt);
        } else {
          // CPU defender dodges dynamically based on remaining HP & submission defense stat!
          var cpuDefHp = Number(h.P2HP || 40);
          var cpuDefMax = Math.max(75, Number(h.P2MaxHP || 80));
          var cpuHpFrac = cpuDefHp / cpuDefMax;
          var cpuDefSt = getFighterGrappleStats(2);
          var cpuDodgeSpd = (cpuHpFrac > 0.65 ? 196 : (cpuHpFrac > 0.35 ? 176 : 150)) * diffMult + (cpuDefSt.submission - 5) * 4.5;
          if (now >= gState.subAiFlipAt) {
            gState.subAiFlipAt = now + (260 + Math.random() * 240) / diffMult;
            var rel = normDeg(gState.subMarkerDeg - gState.subZoneDeg);
            gState.subAiDir = (rel < 180) ? 1 : -1;
            if (Math.random() < (cpuHpFrac > 0.6 ? 0.16 : 0.28)) gState.subAiDir *= -1;
          }
          gState.subMarkerDeg = normDeg(gState.subMarkerDeg + gState.subAiDir * cpuDodgeSpd * dt);
        }
      } else {
        gState.subMarkerDeg = normDeg(gState.subMarkerDeg + p1Dir * markerRotSpeed * dt);
        if (gState.twoPlayer) {
          gState.subZoneDeg = normDeg(gState.subZoneDeg + p2Dir * zoneRotSpeed * dt);
        } else {
          var diff = normDeg(gState.subMarkerDeg - gState.subZoneDeg);
          var chaseDir = (diff <= 180) ? 1 : -1;
          if (angleDiffDeg(gState.subMarkerDeg, gState.subZoneDeg) > 6) {
            gState.subZoneDeg = normDeg(gState.subZoneDeg + chaseDir * (145 * diffMult) * dt);
          }
        }
      }

      var curMHalf = getSubMarkerHalfSpan();
      var locked = angleDiffDeg(gState.subMarkerDeg, gState.subZoneDeg) <= (gState.subZoneSpan * 0.5 + curMHalf - 2);
      var defHpSub = Number(topIsP1Sub ? (h.P2HP || 40) : (h.P1HP || 40));
      var defMaxSub = Math.max(75, Number(topIsP1Sub ? (h.P2MaxHP || 80) : (h.P1MaxHP || 75)));
      var defSubFrac = defHpSub / defMaxSub;
      var lowHpBonus = defSubFrac < 0.32 ? 1.32 : (defSubFrac < 0.62 ? 0.94 : 0.62);
      var atkSubS = getFighterGrappleStats(gState.attacker);
      var defSubS = getFighterGrappleStats(gState.attacker === 1 ? 2 : 1);
      var subOffMult = Math.max(0.78, Math.min(1.25, 1 + (atkSubS.submission - defSubS.submission) * 0.045));
      var subDefMult = Math.max(0.80, Math.min(1.22, 1 + (defSubS.submission - atkSubS.submission) * 0.04));

      if (locked) {
        gState.subTapMeter = Math.min(100, gState.subTapMeter + dt * 17.5 * lowHpBonus * subOffMult);
      } else {
        gState.subEscapeMeter = Math.min(100, gState.subEscapeMeter + dt * (defSubFrac > 0.65 ? 23.0 : 19.5) * subDefMult);
      }

      if (gState.vignetteEl) {
        var alpha = Math.max(0, (gState.subTapMeter - 25) / 110);
        gState.vignetteEl.style.boxShadow = "inset 0 0 110px rgba(225, 14, 45, " + alpha.toFixed(2) + ")";
      }

      if (gState.subTapMeter >= 100) {
        finishByStoppage(topIsP1Sub ? 2 : 1, "SUBMISSION!", true, gState.subName);
      } else if (gState.subEscapeMeter >= 100) {
        releaseToStanding("SCRAMBLE!", 0);
      }
    }

    // Periodic 40Hz Host -> Guest authoritative state broadcast during active grappling (silky smooth for P2!)
    if (isOnlineHost() && now - gState.lastOnlineBroadcastMs >= 25) {
      broadcastHostState();
    }
  }

  function isMobileControlsVisible() {
    if (window.__HIDE_MOBILE_CONTROLS__) return false;
    var ga = gState.Engine && gState.Engine.engine;
    return !!(
      ("ontouchstart" in window) ||
      (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      (ga && !!ga.getGameAttribute("RunningOnMobile")) ||
      !!window.__SHOW_MOBILE_CONTROLS__
    );
  }

  function clearMobileMorphButtons() {
    if (gState.mobOverlayEl && gState.mobOverlayEl.parentNode) {
      gState.mobOverlayEl.parentNode.removeChild(gState.mobOverlayEl);
    }
    gState.mobOverlayEl = null;
    gState.mobLastKey = "";
  }

  function alignMobileOverlayToCanvas() {
    if (!gState.mobOverlayEl) return;
    var target = document.querySelector("#openfl-content canvas") || document.getElementById("noncontent");
    if (!target) return;
    var r = target.getBoundingClientRect();
    if (r.width > 40 && r.height > 40) {
      gState.mobOverlayEl.style.left = Math.round(r.left) + "px";
      gState.mobOverlayEl.style.top = Math.round(r.top) + "px";
      gState.mobOverlayEl.style.width = Math.round(r.width) + "px";
      gState.mobOverlayEl.style.height = Math.round(r.height) + "px";
    }
  }

  function syncMobileMorphButtons(inActiveFight, h) {
    if (!inActiveFight || isEnginePaused() || !isMobileControlsVisible() || (h && h["2player"] && !isOnline()) || gState.phase === "finish_hold") {
      clearMobileMorphButtons();
      return;
    }
    ensureHud();
    if (!gState.hudEl) return;
    var amITop = (gState.attacker === mySide());
    var key = gState.phase + ":" + (amITop ? "top" : "bot") + ":" + (isOnlineGuest() ? "g" : "h");
    if (gState.mobLastKey === key && gState.mobOverlayEl) {
      alignMobileOverlayToCanvas();
      return;
    }
    gState.mobLastKey = key;

    if (!gState.mobOverlayEl) {
      var ov = document.createElement("div");
      ov.id = "grp-mobile-overlay";
      gState.hudEl.appendChild(ov);
      gState.mobOverlayEl = ov;
    }
    alignMobileOverlayToCanvas();
    gState.mobOverlayEl.innerHTML = "";

    function addMobBtn(slotCls, colorCls, label, onDown, onUp) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "grp-mob-btn " + colorCls + " " + slotCls;
      if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(btn, label, {
          color: colorCls === "gold" ? "#fff6b8" : "#bfe0ff",
          scale: label.length > 7 ? 0.52 : 0.65,
          outline: false,
          shadow: true,
          letterSpacing: 1
        });
      } else {
        btn.textContent = label;
      }
      btn.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        btn.classList.add("pressed");
        if (typeof onDown === "function") onDown();
      });
      var endFn = function (ev) {
        if (ev) ev.stopPropagation();
        btn.classList.remove("pressed");
        if (typeof onUp === "function") onUp();
      };
      btn.addEventListener("pointerup", endFn);
      btn.addEventListener("pointerleave", endFn);
      btn.addEventListener("pointercancel", endFn);
      gState.mobOverlayEl.appendChild(btn);
    }

    var isGuest = isOnlineGuest();
    if (gState.phase === "idle") {
      addMobBtn("slot-td", "navy", "TAKEDOWN", function () {
        if (isGuest) sendGuestInput("shoot");
        else attemptTakedown(1);
      });
    } else if (gState.phase === "sprawl") {
      if (amITop) {
        var driveFn = function () { if (isGuest) sendGuestInput("drive"); else doSprawlDrive(); };
        addMobBtn("slot-cross", "gold", "DRIVE", driveFn);
        addMobBtn("slot-jab", "navy", "DRIVE", driveFn);
      } else {
        var sprawlFn = function () { if (isGuest) sendGuestInput("sprawl"); else doSprawlStuff(); };
        addMobBtn("slot-block", "navy", "SPRAWL", sprawlFn);
        addMobBtn("slot-uppercut", "gold", "SPRAWL", sprawlFn);
      }
    } else if (gState.phase === "gnp") {
      if (amITop) {
        addMobBtn("slot-uppercut", "gold", "SUBMIT", function () { if (isGuest) sendGuestInput("sub"); else enterSubmissionAttempt(); });
        addMobBtn("slot-cross", "gold", "L PUNCH", function () { if (isGuest) sendGuestInput("strike", { kind: 1 }); else doTopStrike(1); });
        addMobBtn("slot-jab", "navy", "R PUNCH", function () { if (isGuest) sendGuestInput("strike", { kind: 2 }); else doTopStrike(2); });
      } else {
        addMobBtn("slot-block", "navy", "BLOCK",
          function () { if (isGuest) sendGuestInput("block", { val: true }); else gState.keys.blockHold = true; },
          function () { if (isGuest) sendGuestInput("block", { val: false }); else gState.keys.blockHold = false; });
        var escFn = function () { if (isGuest) sendGuestInput("escape"); else doBottomScrambleTap(); };
        addMobBtn("slot-cross", "gold", "ESCAPE", escFn);
        addMobBtn("slot-jab", "navy", "ESCAPE", escFn);
      }
    } else if (gState.phase === "sub_deny") {
      if (!amITop) {
        var denyFn = function () { if (isGuest) sendGuestInput("deny"); else doDenySubmission(); };
        addMobBtn("slot-block", "gold", "DENY!", denyFn);
        addMobBtn("slot-uppercut", "gold", "DENY!", denyFn);
        addMobBtn("slot-cross", "gold", "DENY!", denyFn);
        addMobBtn("slot-jab", "gold", "DENY!", denyFn);
      }
    } else if (gState.phase === "sub") {
      var setDir = function (d) {
        gState.touchDir = d;
        if (isGuest && gState.lastGuestWheelSent !== d) {
          gState.lastGuestWheelSent = d;
          sendGuestInput("wheel", { dir: d });
        }
      };
      addMobBtn("slot-block", "navy", "LEFT", function () { setDir(-1); }, function () { if (gState.touchDir === -1) setDir(0); });
      addMobBtn("slot-uppercut", "gold", "LEFT", function () { setDir(-1); }, function () { if (gState.touchDir === -1) setDir(0); });
      addMobBtn("slot-cross", "gold", "RIGHT", function () { setDir(1); }, function () { if (gState.touchDir === 1) setDir(0); });
      addMobBtn("slot-jab", "navy", "RIGHT", function () { setDir(1); }, function () { if (gState.touchDir === 1) setDir(0); });
    }
  }

  // ==================== ONLINE MODE INPUT & HOST-AUTHORITATIVE SYNC ====================
  function handleOnlineKey(code, pressed, isRepeat) {
    if (!isOnline() || !isGrapplingTestActive() || isEnginePaused()) return false;
    var isGuest = isOnlineGuest();
    var amITop = (gState.attacker === mySide());

    // Standing: G (71) shoots takedown!
    if (gState.phase === "idle") {
      if (code === 71 && pressed && !isRepeat) {
        if (isGuest) sendGuestInput("shoot");
        else attemptTakedown(1);
        return true;
      }
      return false;
    }

    // Active grappling: consume fight keys so standing strikes NEVER leak!
    if (gState.phase === "slam" || gState.phase === "recover" || gState.phase === "finish_hold") return true;

    if (gState.phase === "sprawl") {
      if (pressed && !isRepeat) {
        if (amITop) {
          if (code === 71 || code === 32 || code === 13 || code === 37 || code === 39) {
            if (isGuest) sendGuestInput("drive"); else doSprawlDrive();
          }
        } else {
          if (code === 32 || code === 40) {
            if (isGuest) sendGuestInput("sprawl"); else doSprawlStuff();
          }
        }
      }
      return true;
    }

    if (gState.phase === "gnp") {
      if (amITop) {
        if (pressed && !isRepeat) {
          if (code === 37 || code === 65 || code === 88) {
            if (isGuest) sendGuestInput("strike", { kind: 1 }); else doTopStrike(1);
          } else if (code === 39 || code === 68 || code === 67) {
            if (isGuest) sendGuestInput("strike", { kind: 2 }); else doTopStrike(2);
          } else if (code === 71 || code === 38 || code === 83) {
            if (isGuest) sendGuestInput("sub"); else enterSubmissionAttempt();
          }
        }
      } else {
        if (code === 40 || code === 90) {
          if (isGuest) {
            if (gState.lastGuestBlockSent !== pressed) {
              gState.lastGuestBlockSent = pressed;
              sendGuestInput("block", { val: pressed });
            }
          } else {
            gState.keys.blockHold = pressed;
          }
        } else if (pressed && !isRepeat && (code === 32 || code === 13 || code === 38)) {
          if (isGuest) sendGuestInput("escape"); else doBottomScrambleTap();
        }
      }
      return true;
    }

    if (gState.phase === "sub_deny") {
      if (!amITop && pressed && !isRepeat && (code === 32 || code === 40 || code === 90 || code === 13 || code === 38)) {
        if (isGuest) sendGuestInput("deny"); else doDenySubmission();
      }
      return true;
    }

    if (gState.phase === "sub") {
      if (code === 37 || code === 65) gState.keys.p1Left = pressed;
      if (code === 39 || code === 68) gState.keys.p1Right = pressed;
      if (isGuest) {
        var dirG = (gState.keys.p1Right ? 1 : 0) - (gState.keys.p1Left ? 1 : 0);
        if (gState.lastGuestWheelSent !== dirG) {
          gState.lastGuestWheelSent = dirG;
          sendGuestInput("wheel", { dir: dirG });
        }
      }
      return true;
    }
    return true;
  }

  function onOnlineGuestInput(msg) {
    if (!isOnlineHost() || !msg || !isGrapplingTestActive()) return;
    if (msg.act === "shoot") {
      attemptTakedown(2);
    } else if (msg.act === "drive" && gState.phase === "sprawl" && gState.attacker === 2) {
      doSprawlDrive();
    } else if (msg.act === "sprawl" && gState.phase === "sprawl" && gState.attacker === 1) {
      doSprawlStuff();
    } else if (msg.act === "strike" && gState.phase === "gnp" && gState.attacker === 2) {
      doTopStrike(msg.kind === 2 ? 2 : 1);
    } else if (msg.act === "sub" && gState.phase === "gnp" && gState.attacker === 2) {
      enterSubmissionAttempt();
    } else if (msg.act === "deny" && gState.attacker === 1 &&
        (gState.phase === "sub_deny" || (gState.phase === "sub" && (Date.now() - gState.phaseStartMs) < 220))) {
      // Fair online latency grace: honor Guest's DENY even if ping delayed it up to 220ms past sub_deny!
      if (gState.phase === "sub") {
        gState.phase = "sub_deny";
        gState.subDenyGraceUntil = 0;
      }
      doDenySubmission();
    } else if (msg.act === "block" && gState.phase === "gnp" && gState.attacker === 1) {
      gState.keys.p2BlockHold = !!msg.val;
    } else if (msg.act === "escape" && gState.phase === "gnp" && gState.attacker === 1) {
      doBottomScrambleTap();
    } else if (msg.act === "wheel" && gState.phase === "sub") {
      gState.keys.p2WheelDir = Math.max(-1, Math.min(1, Number(msg.dir) || 0));
    }
  }

  function onOnlineHostState(msg) {
    if (!isOnlineGuest() || !msg) return;
    var now = Date.now();
    var prevPhase = gState.phase;
    var b = getBridge();
    ensureHud();
    ensureFighterRigsLoaded();

    gState.phase = msg.ph || "idle";
    gState.attacker = msg.atk === 2 ? 2 : 1;
    if (typeof msg.mid === "number") gState.midPct = msg.mid;
    if (typeof msg.sp === "number") {
      gState.netTarget.sp = msg.sp;
      if (prevPhase !== gState.phase) gState.sprawlMeter = msg.sp;
    }
    if (typeof msg.esc === "number") {
      gState.netTarget.esc = msg.esc;
      if (prevPhase !== gState.phase) gState.escapeMeter = msg.esc;
    }
    gState.bottomBlocking = !!msg.blk;
    if (typeof msg.hurt === "number" && msg.hurt > 0) gState.bottomHurtUntil = now + msg.hurt;
    if (typeof msg.stk === "number") gState.topStrikeKind = msg.stk;
    if (typeof msg.stkRem === "number" && msg.stkRem > 0) {
      // Don't reset Guest's own locally predicted punch if already mid-swing
      if (gState.attacker !== 2 || now >= gState.topStrikeAnimUntil - 40) {
        gState.topStrikeAnimUntil = now + msg.stkRem;
        gState.topStrikeStartMs = now - Math.max(0, 230 - msg.stkRem);
      }
    }
    if (msg.subN) gState.subName = msg.subN;
    if (typeof msg.sdDur === "number" && msg.sdDur > 0) gState.subDenyDurMs = msg.sdDur;
    if (typeof msg.sdRem === "number") gState.subDenyEndsAt = now + msg.sdRem;
    if (typeof msg.subSp === "number" && msg.subSp > 20) gState.subZoneSpan = msg.subSp;
    if (typeof msg.subT === "number") {
      gState.netTarget.subT = msg.subT;
      if (prevPhase !== gState.phase) gState.subTapMeter = msg.subT;
    }
    if (typeof msg.subE === "number") {
      gState.netTarget.subE = msg.subE;
      if (prevPhase !== gState.phase) gState.subEscapeMeter = msg.subE;
    }
    if (typeof msg.subZ === "number") {
      gState.netTarget.subZ = msg.subZ;
      if (prevPhase !== gState.phase) gState.subZoneDeg = msg.subZ;
    }
    if (typeof msg.subM === "number") {
      gState.netTarget.subM = msg.subM;
      if (prevPhase !== gState.phase) gState.subMarkerDeg = msg.subM;
    }
    gState.netTarget.hasData = true;

    // Exact Host-authoritative HP sync on every grappling snapshot!
    var h = getGameAttrs();
    if (h) {
      if (typeof msg.p1Hp === "number") h.P1HP = msg.p1Hp;
      if (typeof msg.p2Hp === "number") h.P2HP = msg.p2Hp;
    }

    if (prevPhase !== gState.phase) {
      gState.phaseStartMs = now;
      if (gState.phase !== "sub") {
        gState.keys.p1Left = false;
        gState.keys.p1Right = false;
        gState.touchDir = 0;
        gState.lastGuestWheelSent = 0;
        if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "none";
      }
      if (gState.phase !== "gnp") {
        gState.lastGuestBlockSent = false;
      }
      if (gState.phase === "idle") {
        if (b) b.setFightersVisible(true);
        clearTopPill();
        if (gState.canvasEl) gState.canvasEl.style.display = "none";
        if (h) { h.canPunch = true; h.canPunch2 = true; }
      } else {
        if (b) b.setFightersVisible(false);
        if (gState.phase === "gnp" || gState.phase === "sub_deny") mountTopPill();
        else clearTopPill();
      }
    }

    if (msg.ev) {
      if (msg.ev.sfx) playSfx(msg.ev.sfx);
      if (msg.ev.k) {
        ensureCalloutSpritesLoaded();
        spawnSpark(gState.midPct, 0.44, "#ff9900", msg.ev.k, gState.calloutImgs[msg.ev.k] ? msg.ev.k : null);
      }
      else if (msg.ev.sfx === "hit") {
        if (b) {
          b.shake(0.006, 0.16);
          if (typeof b.crowdRoar === "function") b.crowdRoar(0.68);
        }
        spawnSpark(gState.midPct, 0.54, "#ff9900", "", null);
      }
    }
  }

  function onOnlineHostFinish(msg) {
    if (!isOnlineGuest() || !msg) return;
    var b = getBridge();
    var h = getGameAttrs();
    if (h) {
      if (typeof msg.p1Hp === "number") h.P1HP = msg.p1Hp;
      if (typeof msg.p2Hp === "number") h.P2HP = msg.p2Hp;
    }
    gState.phase = "finish_hold";
    gState.phaseStartMs = Date.now();
    gState.finishLoser = msg.loser === 1 ? 1 : 2;
    gState.finishLabel = msg.label || "SUBMISSION!";
    gState.subName = msg.subName || gState.subName;
    clearTopPill();
    clearMobileMorphButtons();
    playSfx("ko");
    spawnSpark(gState.midPct, 0.40, "#ff9900", msg.isSub ? "SUBMISSION!" : "TKO!", msg.isSub ? "SUBMISSION!" : "TKO!");
    if (b && typeof b.finishFight === "function") {
      b.finishFight(gState.finishLoser, gState.finishLabel, true, !!msg.isSub, gState.subName);
    }
  }

  function tick(Engine, Script) {
    gState.Engine = Engine;
    gState.Script = Script;

    if (!isGrapplingTestActive()) {
      cleanup();
      return;
    }

    // NEVER tick grappling or let CPU shoot takedowns while the game is PAUSED!
    if (isEnginePaused()) {
      clearMobileMorphButtons();
      var pNow = Date.now();
      var pDt = gState.lastTickMs ? Math.max(0, pNow - gState.lastTickMs) : 0;
      if (pDt > 0) {
        if (gState.sprawlEndsAt > 0) gState.sprawlEndsAt += pDt;
        if (gState.slamEndsAt > 0) gState.slamEndsAt += pDt;
        if (gState.recoverEndsAt > 0) gState.recoverEndsAt += pDt;
        if (gState.subDenyEndsAt > 0) gState.subDenyEndsAt += pDt;
        if (gState.subDenyGraceUntil > 0) gState.subDenyGraceUntil += pDt;
        if (gState.subDenyAiAt > 0) gState.subDenyAiAt += pDt;
        if (gState.topStrikeCdUntil > 0) gState.topStrikeCdUntil += pDt;
        if (gState.topStrikeAnimUntil > 0) gState.topStrikeAnimUntil += pDt;
        if (gState.bottomHurtUntil > 0) gState.bottomHurtUntil += pDt;
        if (gState.aiNextActionAt > 0) gState.aiNextActionAt += pDt;
      }
      gState.lastTickMs = pNow;
      return;
    }

    var h = getGameAttrs();
    if (h) gState.twoPlayer = !!(h["2player"]) || isOnline();
    // If finish_hold is active, keep rendering the victory/tap-out pose until Post-Fight Stats opens!
    if (gState.phase === "finish_hold") {
      if (!h || h.fightOver || window.__POST_FIGHT_STATS_OPEN__) {
        cleanup();
        return;
      }
      // Keep Stencyl from firing a 10-count or Coach Advice round-break during the 1.65s wave-off hold!
      h.RoundOver = false;
      h.P1out = false;
      h.p2out = false;
      if (Number(h.Timer || 0) < 3) h.Timer = 5;
      renderLiveGrappleCanvas(Date.now());
      return;
    }

    var inActiveFight = !!(h && !h.RoundOver && !h.fightOver && !h.P1out && !h.p2out);
    if (!inActiveFight) {
      clearMobileMorphButtons();
      if (gState.phase !== "idle") finishRecoveryToIdle();
      return;
    }

    ensureHud();
    ensureFighterRigsLoaded();
    syncMobileMorphButtons(inActiveFight, h);

    var now = Date.now();
    var dt = gState.lastTickMs ? Math.min(0.05, Math.max(0.004, (now - gState.lastTickMs) / 1000)) : 0.016;
    gState.lastTickMs = now;

    if (gState.phase !== "idle") {
      // Online Guest: 60fps local prediction + smooth interpolation toward Host's authoritative 40Hz snapshots!
      if (isOnlineGuest()) {
        h.canPunch = false;
        h.canPunch2 = false;
        var nt = gState.netTarget;
        var blend = Math.min(1, dt * 16);
        if (nt && nt.hasData) {
          gState.sprawlMeter += (nt.sp - gState.sprawlMeter) * blend;
          gState.escapeMeter += (nt.esc - gState.escapeMeter) * blend;
          gState.subTapMeter += (nt.subT - gState.subTapMeter) * blend;
          gState.subEscapeMeter += (nt.subE - gState.subEscapeMeter) * blend;
        }
        if (gState.phase === "sub") {
          var guestDir = (gState.keys.p1Right ? 1 : 0) - (gState.keys.p1Left ? 1 : 0);
          if (guestDir === 0) guestDir = gState.touchDir;
          var guestIsTop = (gState.attacker === 2);
          var angBlend = Math.min(1, dt * 18);
          if (guestIsTop) {
            // Guest controls red zone directly at 60fps; smoothly interpolate Host's gold marker
            gState.subZoneDeg = normDeg(gState.subZoneDeg + guestDir * 195 * dt);
            if (nt && nt.hasData) {
              if (angleDiffDeg(gState.subZoneDeg, nt.subZ) > 14) {
                gState.subZoneDeg = lerpAngleDeg(gState.subZoneDeg, nt.subZ, Math.min(1, dt * 8));
              }
              gState.subMarkerDeg = lerpAngleDeg(gState.subMarkerDeg, nt.subM, angBlend);
            }
          } else {
            // Guest controls gold marker directly at 60fps; smoothly interpolate Host's red zone
            gState.subMarkerDeg = normDeg(gState.subMarkerDeg + guestDir * 218 * dt);
            if (nt && nt.hasData) {
              if (angleDiffDeg(gState.subMarkerDeg, nt.subM) > 14) {
                gState.subMarkerDeg = lerpAngleDeg(gState.subMarkerDeg, nt.subM, Math.min(1, dt * 8));
              }
              gState.subZoneDeg = lerpAngleDeg(gState.subZoneDeg, nt.subZ, angBlend);
            }
          }
          if (gState.vignetteEl) {
            var aG = Math.max(0, (gState.subTapMeter - 25) / 110);
            gState.vignetteEl.style.boxShadow = "inset 0 0 110px rgba(225, 14, 45, " + aG.toFixed(2) + ")";
          }
        }
        renderLiveGrappleCanvas(now);
        return;
      }
      stepGrappleLogic(now, dt, h);
      renderLiveGrappleCanvas(now);
      return;
    }

    // Occasional CPU takedown attempts in 1P offline mode (scaled by opponent's real takedown stat!)
    var b = getBridge();
    var dist = b ? b.getDistance() : 140;
    if (!h["2player"] && !isOnline()) {
      var p2Gs = getFighterGrappleStats(2);
      // High wrestlers (Islam 10, Jones 9) shoot every ~10-15s; pure strikers (Tyson 3, Pereira 4) rarely shoot (~24-34s)
      var aiFreqMs = Math.max(9500, 28000 - p2Gs.takedown * 1900);
      if (!gState.aiNextShootAt) {
        gState.aiNextShootAt = now + aiFreqMs * (0.75 + Math.random() * 0.5);
      } else if (now >= gState.aiNextShootAt && now >= gState.p2CooldownUntil && dist <= 185) {
        gState.aiNextShootAt = now + aiFreqMs * (0.85 + Math.random() * 0.55);
        attemptTakedown(2);
      }
    }
  }

  function isGrapplingActive() {
    return isGrapplingTestActive() && gState.phase !== "idle";
  }

  function getHudBarState() {
    if (!isGrapplingTestActive() || isEnginePaused()) return null;
    var amITop = (gState.attacker === mySide());
    var isMob = !!(navigator.maxTouchPoints > 0 && window.innerWidth <= 960);
    var gpOn = !!(window.BSMMA_GAMEPAD && typeof window.BSMMA_GAMEPAD.isActive === "function" && window.BSMMA_GAMEPAD.isActive());
    if (gState.phase === "sprawl") {
      var topIsP1 = (gState.attacker === 1);
      return {
        pct: (amITop ? gState.sprawlMeter : (100 - gState.sprawlMeter)) / 100,
        isP2: isOnlineGuest() ? true : !topIsP1,
        prompt: amITop
          ? (gpOn ? ("MASH " + window.BSMMA_GAMEPAD.btnLabel("drive") + " TO DRIVE!") : (isMob ? "TAP TO DRIVE TAKEDOWN!" : "MASH G TO DRIVE!"))
          : (gpOn ? ("MASH " + window.BSMMA_GAMEPAD.btnLabel("confirm") + " TO SPRAWL!") : (isMob ? "TAP TO SPRAWL!" : "MASH SPACE TO SPRAWL!"))
      };
    }
    if (gState.phase === "gnp") {
      return {
        pct: gState.escapeMeter / 100,
        isP2: (gState.attacker === 1),
        prompt: amITop
          ? "OPPONENT ESCAPING..."
          : (gpOn ? ("MASH " + window.BSMMA_GAMEPAD.btnLabel("confirm") + " TO ESCAPE!") : (isMob ? "TAP TO ESCAPE!" : "MASH SPACE TO ESCAPE!"))
      };
    }
    if (gState.phase === "sub_deny") {
      var remFrac = Math.max(0, Math.min(1, (gState.subDenyEndsAt - Date.now()) / gState.subDenyDurMs));
      return {
        pct: remFrac,
        isP2: (gState.attacker === 1),
        prompt: amITop
          ? "LOCKING SUBMISSION..."
          : (gpOn ? ("SUB ATTEMPT! PRESS " + window.BSMMA_GAMEPAD.btnLabel("confirm") + " TO DENY!") : (isMob ? "SUB ATTEMPT! TAP DENY!" : "SUB ATTEMPT! PRESS SPACE TO DENY!"))
      };
    }
    return null;
  }

  function cleanup() {
    var b = getBridge();
    if (b && typeof b.setFightersVisible === "function") b.setFightersVisible(true);
    gState.phase = "idle";
    gState.twoPlayer = false;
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
    gState.keys.p2BlockHold = false;
    gState.keys.p2WheelDir = 0;
    gState.lastGuestBlockSent = false;
    gState.lastGuestWheelSent = 0;
    gState.touchDir = 0;
    clearTopPill();
    clearMobileMorphButtons();
    if (gState.canvasEl && gState.canvasEl.parentNode) gState.canvasEl.parentNode.removeChild(gState.canvasEl);
    gState.canvasEl = null;
    gState.ctx = null;
    if (gState.vignetteEl && gState.vignetteEl.parentNode) gState.vignetteEl.parentNode.removeChild(gState.vignetteEl);
    gState.vignetteEl = null;
    if (gState.hudEl && gState.hudEl.parentNode) gState.hudEl.parentNode.removeChild(gState.hudEl);
    gState.hudEl = null;
  }

  // Preload all 16-bit callout sprites immediately so the very first callout is always instant
  ensureCalloutSpritesLoaded();

  window.BSMMA_GRAPPLING = {
    tick: tick,
    isGrapplingActive: isGrapplingActive,
    getHudBarState: getHudBarState,
    handleOnlineKey: handleOnlineKey,
    onOnlineGuestInput: onOnlineGuestInput,
    onOnlineHostState: onOnlineHostState,
    onOnlineHostFinish: onOnlineHostFinish,
    attemptTakedown: attemptTakedown,
    cleanup: cleanup
  };
})();
