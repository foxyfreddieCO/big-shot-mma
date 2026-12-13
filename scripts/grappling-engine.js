/* =========================================================================
   BIG SHOT MMA — GRAPPLING LAB (LIVE IN-OCTAGON ENGINE)
   100% isolated to Extra Modes -> GRAPPLING LAB (extraMode.grapplingTest).
   ZERO modal popup, ZERO game pause — animates the ACTUAL live fighters
   directly inside the Octagon at 60fps:
     1) Live Takedown Shoot & Sprawl Clash (duck-in + sprawl physics)
     2) Live Mat Slam & Ground & Pound (postured top strikes + bottom guard)
     3) Live EA-Style Submission Struggle (cinched mat choke + chase meter)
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
    phase: "idle", // "idle" | "sprawl" | "gnp" | "sub" | "recover"
    attacker: 1,   // 1 = P1 shooting/top, 2 = P2 shooting/top
    twoPlayer: false,
    difficulty: 2,
    p1CooldownUntil: 0,
    p2CooldownUntil: 0,
    aiNextShootAt: 0,
    // Live Octagon anchor coords captured on shoot
    baseY: 165,
    midX: 300,
    phaseStartMs: 0,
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
    // Input holds
    keys: { p1Left: false, p1Right: false, p2Left: false, p2Right: false, blockHold: false },
    touchDir: 0,
    lastTickMs: 0,
    // Refs
    Engine: null,
    Script: null,
    hudEl: null,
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

  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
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
    if (gState.vignetteEl) gState.vignetteEl.style.boxShadow = "inset 0 0 90px rgba(225, 14, 45, 0)";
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

    var acts = b ? b.getActors() : null;
    if (!acts || !acts.p1Actor || !acts.p2Actor) return false;

    gState.twoPlayer = !!(h["2player"]);
    gState.difficulty = Math.max(1, Math.min(3, Number(h.DifficultyLevel || 2)));
    gState.attacker = shooter;
    gState.phase = "sprawl";
    gState.phaseStartMs = now;
    gState.lastTickMs = now;

    // Anchor live mat coordinates directly to where the fighters currently stand in the Octagon!
    gState.baseY = Math.max(acts.p1Actor.getY(), acts.p2Actor.getY());
    var rawMid = (acts.p1Actor.getX() + acts.p2Actor.getX()) * 0.5;
    gState.midX = Math.max(150, Math.min(430, rawMid));

    var defHp = shooter === 1 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
    var defMax = shooter === 1 ? Math.max(75, Number(h.P2MaxHP || 80)) : Math.max(75, Number(h.P1MaxHP || 75));
    var defRocked = shooter === 1 ? !!h.P2Stuned : !!h.P1Stun;
    var startBias = 52;
    if (dist < 145) startBias += 8;
    if (defRocked) startBias += 18;
    if (defHp / defMax < 0.35) startBias += 10;
    gState.sprawlMeter = Math.max(34, Math.min(82, startBias));
    gState.sprawlEndsAt = now + 1350;
    gState.aiNextActionAt = now + 200;

    playSfx("select");
    b.shake(0.005, 0.16);
    b.callout(dist < 130 ? "DOUBLE LEG!" : "SINGLE LEG!", gState.midX - 24, gState.baseY - 26);
    mountStrips();
    return true;
  }

  function enterGroundAndPound() {
    var now = Date.now();
    var b = getBridge();
    gState.phase = "gnp";
    gState.phaseStartMs = now;
    gState.gnpStartedAt = now;
    gState.escapeMeter = 10;
    gState.topStrikeCdUntil = now + 260;
    gState.bottomBlocking = false;
    gState.bottomHurtUntil = 0;
    gState.topStrikeSide = 0;
    gState.topStrikeAnimUntil = 0;
    gState.aiNextActionAt = now + 380;

    playSfx("slam");
    if (b) {
      b.shake(0.009, 0.32);
      b.shockwave(gState.midX + 20, gState.baseY + 75, 0xfacc15, 58);
      b.callout("TAKEDOWN!", gState.midX - 26, gState.baseY - 12);
    }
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
    if (b) {
      b.shake(0.006, 0.22);
      b.callout(gState.subName + "!", gState.midX - 46, gState.baseY - 16);
    }
    mountStrips();
  }

  function releaseToStanding(calloutText, stuffedShooter) {
    var now = Date.now();
    var b = getBridge();
    gState.phase = "recover";
    gState.recoverEndsAt = now + 240;
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.touchDir = 0;
    gState.bottomBlocking = false;

    if (stuffedShooter === 1) gState.p1CooldownUntil = now + 5000;
    else if (stuffedShooter === 2) gState.p2CooldownUntil = now + 5000;
    else {
      gState.p1CooldownUntil = now + 4500;
      gState.p2CooldownUntil = now + 4500;
    }
    gState.aiNextShootAt = now + 7500 + Math.random() * 5500;

    if (b) {
      b.setGuard(true, false);
      b.setGuard(false, false);
      if (calloutText) b.callout(calloutText, gState.midX - 36, gState.baseY - 22);
    }
    clearActiveStrips();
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
    if (h) h.canPunch = true;
    playSfx("ko");
    if (b && typeof b.finishFight === "function") {
      b.finishFight(loserSide, methodLabel);
    }
  }

  function doTopStrike(sideHand) {
    if (gState.phase !== "gnp") return;
    var now = Date.now();
    if (now < gState.topStrikeCdUntil) return;
    gState.topStrikeCdUntil = now + 275;
    gState.topStrikeSide = sideHand;
    gState.topStrikeStartMs = now;
    gState.topStrikeAnimUntil = now + 210;

    var h = getGameAttrs();
    var b = getBridge();
    if (!h) return;
    var defSide = gState.attacker === 1 ? 2 : 1;
    var blocked = !!gState.bottomBlocking;
    var dmg = blocked ? 2.2 : (6.8 + Math.random() * 2.4);

    if (defSide === 2) h.P2HP = Math.max(0, Number(h.P2HP || 0) - dmg);
    else h.P1HP = Math.max(0, Number(h.P1HP || 0) - dmg);

    var acts = b ? b.getActors() : null;
    var defHead = acts ? (defSide === 2 ? acts.p2Head : acts.p1Head) : null;
    var hx = defHead ? defHead.actor.getXCenter() : (gState.midX + (defSide === 2 ? 20 : -20));
    var hy = defHead ? defHead.actor.getYCenter() : (gState.baseY + 54);

    if (blocked) {
      playSfx("block");
      if (b) {
        b.shockwave(hx, hy, 0x38bdf8, 30);
        b.callout("BLOCKED!", hx - 28, hy - 22);
      }
      gState.escapeMeter = Math.min(100, gState.escapeMeter + 4.5);
    } else {
      playSfx("hit");
      gState.bottomHurtUntil = now + 180;
      if (defHead && defHead.actor) {
        try { defHead.actor.setAngularVelocity(defSide === 2 ? 22 : -22); } catch (e) {}
      }
      if (b) {
        b.shake(0.007, 0.16);
        b.shockwave(hx, hy, 0xe10e2d, 44);
        b.callout(sideHand === 1 ? "ELBOW!" : "HAMMERFIST!", hx - 32, hy - 26);
      }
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
    gState.sprawlMeter = Math.min(100, gState.sprawlMeter + 9);
    if (gState.sprawlMeter >= 100) enterGroundAndPound();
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
    if (gState.phase === "recover") return;

    // While actively grappling, capture grappling controls so standing punches don't fire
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
    clearActiveStrips();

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

  function stepGrappleLogic(now, dt, h) {
    var diffMult = gState.difficulty === 1 ? 0.78 : (gState.difficulty === 3 ? 1.25 : 1.0);
    var b = getBridge();

    if (gState.phase === "recover") {
      if (now >= gState.recoverEndsAt) {
        gState.phase = "idle";
        h.canPunch = true;
      }
      return;
    }

    // Lock standing punches during active grappling
    h.canPunch = false;

    if (gState.phase === "sprawl") {
      if (!gState.twoPlayer && now >= gState.aiNextActionAt) {
        gState.aiNextActionAt = now + (220 + Math.random() * 160) / diffMult;
        if (gState.attacker === 1) {
          gState.sprawlMeter = Math.max(0, gState.sprawlMeter - (7.5 * diffMult));
        } else {
          gState.sprawlMeter = Math.min(100, gState.sprawlMeter + (8.5 * diffMult));
        }
      }
      if (gState.sprawlMeter >= 100) enterGroundAndPound();
      else if (gState.sprawlMeter <= 0) releaseToStanding("SPRAWL! STUFFED!", gState.attacker);
      else if (now >= gState.sprawlEndsAt) {
        if (gState.sprawlMeter >= 50) enterGroundAndPound();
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
      if (b) b.setGuard(!topIsP1, !!gState.bottomBlocking);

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

  // ==================== LIVE 60FPS IN-OCTAGON PHYSICS ANIMATOR ====================
  function applyLivePose() {
    if (gState.phase === "idle") return;
    var b = getBridge();
    if (!b) return;
    var acts = b.getActors();
    if (!acts || !acts.p1Actor || !acts.p2Actor) return;

    var now = Date.now();
    var atkIsP1 = (gState.attacker === 1);
    var atkBody = atkIsP1 ? acts.p1Body : acts.p2Body;
    var defBody = atkIsP1 ? acts.p2Body : acts.p1Body;
    var atkA = atkBody.actor;
    var defA = defBody.actor;
    var dir = atkIsP1 ? 1 : -1; // +1 when P1 attacks rightward, -1 when P2 attacks leftward

    function poseActor(a, tx, ty, tAngle, blend) {
      a.setX(lerp(a.getX(), tx, blend));
      a.setY(lerp(a.getY(), ty, blend));
      a.setAngle(lerp(a.getAngle(), tAngle, blend));
      a.setXVelocity(0);
      a.setYVelocity(0);
      a.setAngularVelocity(0);
    }

    if (gState.phase === "sprawl") {
      // Dynamic physical tug-of-war: shooter ducks low into defender's hips; defender sprawls back!
      var shift = ((gState.sprawlMeter - 50) / 50) * 34 * dir;
      var tremble = Math.sin(now * 0.045) * 2.5;
      var atkX = gState.midX - 24 * dir + shift + tremble;
      var defX = gState.midX + 24 * dir + shift - tremble * 0.6;
      poseActor(atkA, atkX, gState.baseY + 26, 0.52 * dir, 0.32);
      poseActor(defA, defX, gState.baseY + 12, -0.38 * dir, 0.32);
      // Reach attacker's arms forward around defender's legs
      if (atkBody._arm) try { atkBody._arm.setAngularVelocity(6 * dir); } catch (e) {}
      if (atkBody._arm2) try { atkBody._arm2.setAngularVelocity(6 * dir); } catch (e) {}
    } else if (gState.phase === "gnp") {
      // Bottom fighter flat on the Octagon mat; Top fighter postured up raining elbows & hammerfists!
      var botX = gState.midX + 12 * dir;
      var botY = gState.baseY + 62;
      var hurtJolt = (now < gState.bottomHurtUntil) ? (Math.sin(now * 0.09) * 5) : 0;
      poseActor(defA, botX + hurtJolt * dir, botY, -1.36 * dir, 0.28);

      // Top fighter strike windup -> smash animation!
      var topX = gState.midX - 18 * dir;
      var topY = gState.baseY + 30;
      var topAngle = 0.58 * dir;
      if (now < gState.topStrikeAnimUntil) {
        var prog = (now - gState.topStrikeStartMs) / 210;
        if (prog < 0.32) {
          // Windup: posture higher
          topY -= 9;
          topAngle = 0.35 * dir;
          if (atkBody._arm) try { atkBody._arm.setAngularVelocity(-14 * dir); } catch (e) {}
          if (atkBody._arm2) try { atkBody._arm2.setAngularVelocity(-14 * dir); } catch (e) {}
        } else {
          // Smash down into bottom fighter!
          topX += 10 * dir;
          topY += 13;
          topAngle = (gState.topStrikeSide === 1 ? 0.92 : 0.98) * dir;
          if (gState.topStrikeSide === 1 && atkBody._arm2) {
            try { atkBody._arm2.setAngularVelocity(24 * dir); } catch (e) {}
          } else if (atkBody._arm) {
            try { atkBody._arm.setAngularVelocity(24 * dir); } catch (e) {}
          }
        }
      } else {
        // Subtle breathing posture while mounted
        topY += Math.sin(now * 0.012) * 2.5;
      }
      poseActor(atkA, topX, topY, topAngle, 0.36);
    } else if (gState.phase === "sub") {
      // Both fighters cinched tight on the Octagon mat, straining & pulsing as the choke tightens!
      var intensity = 1.5 + (gState.subTapMeter / 100) * 4.5;
      var strainX = Math.sin(now * 0.055) * intensity;
      var strainY = Math.cos(now * 0.07) * (intensity * 0.5);
      poseActor(defA, gState.midX + 10 * dir + strainX, gState.baseY + 62 + strainY, -1.42 * dir, 0.3);
      poseActor(atkA, gState.midX - 2 * dir - strainX * 0.5, gState.baseY + 46 - strainY * 0.5, 1.05 * dir, 0.3);
      // Lock arms tightly around the opponent
      if (atkBody._arm) try { atkBody._arm.setAngularVelocity(10 * dir); } catch (e) {}
      if (atkBody._arm2) try { atkBody._arm2.setAngularVelocity(10 * dir); } catch (e) {}
    } else if (gState.phase === "recover") {
      // Smooth spring back up to standing posture!
      poseActor(atkA, gState.midX - 42 * dir, gState.baseY, 0, 0.32);
      poseActor(defA, gState.midX + 42 * dir, gState.baseY, 0, 0.32);
    }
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
      if (gState.phase !== "idle") {
        gState.phase = "idle";
        clearActiveStrips();
      }
      return;
    }

    ensureHud();
    if (gState.standBarEl) {
      gState.standBarEl.style.display = (gState.phase === "idle") ? "flex" : "none";
    }

    var now = Date.now();
    var dt = gState.lastTickMs ? Math.min(0.05, Math.max(0.004, (now - gState.lastTickMs) / 1000)) : 0.016;
    gState.lastTickMs = now;

    if (gState.phase !== "idle") {
      stepGrappleLogic(now, dt, h);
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

    // Occasional CPU takedown attempts in 1P mode so player can test Sprawl & Bottom Defense too!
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
    gState.phase = "idle";
    gState.p1CooldownUntil = 0;
    gState.p2CooldownUntil = 0;
    gState.aiNextShootAt = 0;
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.touchDir = 0;
    clearActiveStrips();
    if (gState.standBarEl && gState.standBarEl.parentNode) gState.standBarEl.parentNode.removeChild(gState.standBarEl);
    gState.standBarEl = null;
    if (gState.vignetteEl && gState.vignetteEl.parentNode) gState.vignetteEl.parentNode.removeChild(gState.vignetteEl);
    gState.vignetteEl = null;
    if (gState.hudEl && gState.hudEl.parentNode) gState.hudEl.parentNode.removeChild(gState.hudEl);
    gState.hudEl = null;
  }

  window.BSMMA_GRAPPLING = {
    tick: tick,
    applyLivePose: applyLivePose,
    isGrapplingActive: isGrapplingActive,
    attemptTakedown: attemptTakedown,
    cleanup: cleanup
  };
})();
