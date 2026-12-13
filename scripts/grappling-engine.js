/* =========================================================================
   BIG SHOT MMA — GRAPPLING LAB (TEST MODE ENGINE)
   100% isolated to Extra Modes -> GRAPPLING LAB (extraMode.grapplingTest).
   Includes:
     1) Standing Takedown Shoot + Range & Rocked Bonus
     2) Sprawl / Takedown Defense Clash
     3) Ground & Pound (real HP damage, Block, Scramble/Stand-Up, G&P TKO)
     4) EA Sports UFC-Style Submission Chase Minigame (Tap Out / Escape)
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
    phase: "idle", // "idle" | "sprawl" | "gnp" | "sub" | "result"
    attacker: 1,   // 1 = P1 shooting/top, 2 = P2 shooting/top
    twoPlayer: false,
    difficulty: 2,
    p1Name: "FIGHTER 1",
    p2Name: "FIGHTER 2",
    p1Fighter: null,
    p2Fighter: null,
    p1CooldownUntil: 0,
    p2CooldownUntil: 0,
    aiNextShootAt: 0,
    inRange: false,
    // Sprawl clash (0 = defender stuffs, 100 = attacker lands TD)
    sprawlMeter: 50,
    sprawlEndsAt: 0,
    // Ground & Pound
    escapeMeter: 0,        // 0..100 (100 = bottom scrambles back to feet)
    topStrikeCdUntil: 0,
    bottomBlocking: false,
    bottomHurtUntil: 0,
    topStrikeSide: 0,      // 0 = neutral, 1 = left, 2 = right
    topStrikeAnimUntil: 0,
    aiNextActionAt: 0,
    gnpStartedAt: 0,
    // Submission minigame
    subName: "REAR NAKED CHOKE",
    subTapMeter: 0,        // 0..100 -> TAP OUT!
    subEscapeMeter: 0,     // 0..100 -> ESCAPE!
    subZonePos: 50,        // Attacker crimson zone center (14..86)
    subZoneWidth: 26,      // Attacker zone width (%)
    subMarkerPos: 50,      // Defender gold marker center (6..94)
    subAiTarget: 50,
    subAiFlipAt: 0,
    // Input holds
    keys: { p1Left: false, p1Right: false, p2Left: false, p2Right: false, blockHold: false },
    touchDir: 0,           // -1 left, 0 none, +1 right
    // Clock & loop
    lastFrameMs: 0,
    clockAccumMs: 0,
    rafId: 0,
    resultTimer: null,
    impactText: "",
    impactUntil: 0,
    shakeUntil: 0,
    // Refs
    Engine: null,
    Script: null,
    hudEl: null,
    standBarEl: null,
    modalEl: null,
    listenersBound: false
  };

  function isGrapplingTestActive() {
    return !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.grapplingTest && !window.__ONLINE_FIGHT_ACTIVE__);
  }

  function playSfx(kind) {
    if (window.__BSMMA_MUTED__) return;
    try {
      var sfx = window.BSMMA_SFX;
      if (kind === "slam" && sfx && typeof sfx.playImpact === "function") { sfx.playImpact(1.2); return; }
      if (kind === "hit" && sfx && typeof sfx.playImpact === "function") { sfx.playImpact(0.9); return; }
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
    if (!gState.standBarEl) {
      var bar = document.createElement("div");
      bar.className = "grp-stand-bar";
      bar.innerHTML =
        '<span class="grp-stand-tag">GRAPPLING LAB</span>' +
        '<button id="grp-btn-td" class="grp-shoot-btn" type="button">TAKEDOWN [G]</button>' +
        '<span id="grp-stand-hint" class="grp-stand-hint">CLOSE RANGE FOR BONUS</span>';
      gState.hudEl.appendChild(bar);
      gState.standBarEl = bar;

      var tdBtn = bar.querySelector("#grp-btn-td");
      if (tdBtn) {
        var fireTd = function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          attemptTakedown(1);
        };
        tdBtn.addEventListener("pointerdown", fireTd);
      }
    }
    if (!gState.listenersBound) {
      gState.listenersBound = true;
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("keyup", onKeyUp, true);
    }
  }

  function getGameAttrs() {
    var E = gState.Engine;
    return (E && E.engine && E.engine.gameAttributes && E.engine.gameAttributes.h) ? E.engine.gameAttributes.h : null;
  }

  function getBridge() {
    return window.__BSMMA_GRAPPLE_BRIDGE__ || null;
  }

  function computeDistance() {
    var b = getBridge();
    if (!b || typeof b.getDistance !== "function") return 110;
    return b.getDistance();
  }

  function refreshFighterMeta() {
    var b = getBridge();
    var h = getGameAttrs();
    gState.twoPlayer = !!(h && h["2Player"]);
    gState.difficulty = Math.max(1, Math.min(3, Number((h && h.Difficulty) || 2)));
    var p1Id = b ? b.getP1Char() : 1;
    var p2Id = b ? b.getP2Char() : 2;
    gState.p1Fighter = findFighterByEngineId(p1Id, true);
    gState.p2Fighter = findFighterByEngineId(p2Id, false);
    gState.p1Name = String((gState.p1Fighter && gState.p1Fighter.name) || "FIGHTER 1").toUpperCase();
    gState.p2Name = String((gState.p2Fighter && gState.p2Fighter.name) || "FIGHTER 2").toUpperCase();
  }

  function flashImpact(text, shake) {
    gState.impactText = text;
    gState.impactUntil = Date.now() + 420;
    if (shake) gState.shakeUntil = Date.now() + 180;
  }

  function attemptTakedown(shooter) {
    if (!isGrapplingTestActive()) return false;
    if (gState.phase !== "idle") return false;
    var h = getGameAttrs();
    if (!h || h.RoundOver || h.fightOver || h.P1out || h.p2out || h.Paused) return false;
    var now = Date.now();
    if (shooter === 1 && now < gState.p1CooldownUntil) return false;
    if (shooter === 2 && now < gState.p2CooldownUntil) return false;

    var dist = computeDistance();
    if (dist > 265) {
      // Too far across the cage
      playSfx("back");
      if (gState.standBarEl) {
        var hint = gState.standBarEl.querySelector("#grp-stand-hint");
        if (hint) hint.textContent = "MOVE CLOSER TO SHOOT!";
      }
      return false;
    }

    refreshFighterMeta();
    gState.attacker = shooter;
    gState.phase = "sprawl";
    gState.lastFrameMs = now;
    gState.clockAccumMs = 0;

    // Advantage if defender is rocked or low HP or shooter is super close
    var defHp = shooter === 1 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
    var defMax = shooter === 1 ? Math.max(75, Number(h.P2MaxHP || 80)) : Math.max(75, Number(h.P1MaxHP || 75));
    var defRocked = shooter === 1 ? !!h.P2Stuned : !!h.P1Stun;
    var startBias = 52;
    if (dist < 145) startBias += 8;
    if (defRocked) startBias += 18;
    if (defHp / defMax < 0.35) startBias += 10;
    gState.sprawlMeter = Math.max(35, Math.min(82, startBias));
    gState.sprawlEndsAt = now + 1350;
    gState.aiNextActionAt = now + 200;

    playSfx("select");
    flashImpact(dist < 130 ? "DOUBLE LEG!" : "SINGLE LEG!", true);
    mountModal();
    startRaf();
    return true;
  }

  function enterGroundAndPound() {
    var now = Date.now();
    gState.phase = "gnp";
    gState.escapeMeter = 10;
    gState.topStrikeCdUntil = now + 260;
    gState.bottomBlocking = false;
    gState.bottomHurtUntil = 0;
    gState.topStrikeSide = 0;
    gState.topStrikeAnimUntil = 0;
    gState.gnpStartedAt = now;
    gState.aiNextActionAt = now + 380;
    playSfx("slam");
    flashImpact("TAKEDOWN!", true);
    mountModal();
  }

  function enterSubmission() {
    var now = Date.now();
    gState.phase = "sub";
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
    flashImpact(gState.subName + "!", true);
    mountModal();
  }

  function finishGrappleBackToStanding(bannerText, stuffedShooter) {
    var now = Date.now();
    gState.phase = "result";
    flashImpact(bannerText, false);
    if (stuffedShooter === 1) gState.p1CooldownUntil = now + 5200;
    else if (stuffedShooter === 2) gState.p2CooldownUntil = now + 5200;
    else {
      gState.p1CooldownUntil = now + 4500;
      gState.p2CooldownUntil = now + 4500;
    }
    gState.aiNextShootAt = now + 7500 + Math.random() * 5500;
    updateModalUI();
    if (gState.resultTimer) clearTimeout(gState.resultTimer);
    gState.resultTimer = setTimeout(function () {
      gState.resultTimer = null;
      closeModalToStanding();
    }, 680);
  }

  function finishByStoppage(loserSide, methodLabel) {
    gState.phase = "result";
    playSfx("ko");
    flashImpact(methodLabel, true);
    updateModalUI();
    if (gState.resultTimer) clearTimeout(gState.resultTimer);
    gState.resultTimer = setTimeout(function () {
      gState.resultTimer = null;
      closeModalToStanding();
      var b = getBridge();
      if (b && typeof b.finishFight === "function") {
        b.finishFight(loserSide, methodLabel);
      }
    }, 780);
  }

  function closeModalToStanding() {
    gState.phase = "idle";
    gState.keys.p1Left = false;
    gState.keys.p1Right = false;
    gState.keys.p2Left = false;
    gState.keys.p2Right = false;
    gState.keys.blockHold = false;
    gState.touchDir = 0;
    if (gState.rafId) {
      cancelAnimationFrame(gState.rafId);
      gState.rafId = 0;
    }
    if (gState.modalEl && gState.modalEl.parentNode) {
      gState.modalEl.parentNode.removeChild(gState.modalEl);
    }
    gState.modalEl = null;
  }

  function isHumanRole(side) {
    return side === 1 || gState.twoPlayer;
  }

  function doTopStrike(sideHand) {
    if (gState.phase !== "gnp") return;
    var now = Date.now();
    if (now < gState.topStrikeCdUntil) return;
    gState.topStrikeCdUntil = now + 270;
    gState.topStrikeSide = sideHand;
    gState.topStrikeAnimUntil = now + 170;

    var h = getGameAttrs();
    if (!h) return;
    var defSide = gState.attacker === 1 ? 2 : 1;
    var blocked = !!gState.bottomBlocking;
    var dmg = blocked ? 2.2 : (6.5 + Math.random() * 2.5);

    if (defSide === 2) {
      h.P2HP = Math.max(0, Number(h.P2HP || 0) - dmg);
    } else {
      h.P1HP = Math.max(0, Number(h.P1HP || 0) - dmg);
    }

    if (blocked) {
      playSfx("block");
      flashImpact("BLOCKED!", false);
      // Blocking a strike gives the defender a small scramble opening
      gState.escapeMeter = Math.min(100, gState.escapeMeter + 4.5);
    } else {
      playSfx("hit");
      gState.bottomHurtUntil = now + 180;
      flashImpact(sideHand === 1 ? "ELBOW!" : "HAMMERFIST!", true);
      gState.escapeMeter = Math.max(0, gState.escapeMeter - 3.5);
    }

    var remHp = defSide === 2 ? Number(h.P2HP || 0) : Number(h.P1HP || 0);
    if (remHp <= 0) {
      finishByStoppage(defSide, "G&P TKO!");
    }
  }

  function doBottomScrambleTap() {
    if (gState.phase !== "gnp") return;
    if (gState.bottomBlocking) return;
    gState.escapeMeter = Math.min(100, gState.escapeMeter + 10.5);
    playSfx("select");
    if (gState.escapeMeter >= 100) {
      finishGrappleBackToStanding("SCRAMBLE! BACK TO FEET!", 0);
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
      finishGrappleBackToStanding("SPRAWL! STUFFED!", gState.attacker);
    }
  }

  function onKeyDown(ev) {
    if (!isGrapplingTestActive()) return;
    var k = ev.key || "";
    var kl = k.toLowerCase();

    if (gState.phase === "idle") {
      if (kl === "g" && !ev.repeat) {
        if (attemptTakedown(1)) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      } else if (gState.twoPlayer && (kl === "l" || k === "/") && !ev.repeat) {
        if (attemptTakedown(2)) {
          ev.preventDefault();
          ev.stopPropagation();
        }
      }
      return;
    }

    // Active grappling phase — capture keys so standing engine doesn't see them
    if ([" ", "Enter", "Shift", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(k) !== -1 ||
        ["a", "d", "s", "g", "j", "k", "z", "x", "b", "c", "l"].indexOf(kl) !== -1) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    if (gState.phase === "sprawl") {
      if (ev.repeat) return;
      var atk = gState.attacker;
      if (atk === 1) {
        if (kl === "g" || k === " " || k === "Enter" || kl === "j" || kl === "k") doSprawlDrive();
        if (gState.twoPlayer && (k === "Shift" || kl === "l" || k === "ArrowDown")) doSprawlStuff();
      } else {
        // P2 (or CPU) shot on P1 — P1 defends with Shift / B / Space / ArrowDown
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
        // P1 is on bottom!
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

  function mountModal() {
    ensureHud();
    if (gState.modalEl && gState.modalEl.parentNode) {
      gState.modalEl.parentNode.removeChild(gState.modalEl);
    }
    var modal = document.createElement("div");
    modal.className = "grp-modal";

    var topIsP1 = (gState.attacker === 1);
    var topName = topIsP1 ? gState.p1Name : gState.p2Name;
    var botName = topIsP1 ? gState.p2Name : gState.p1Name;
    var p1Role = topIsP1 ? (gState.phase === "sprawl" ? "SHOOTING" : "TOP CONTROL") : (gState.phase === "sprawl" ? "DEFENDING" : "BOTTOM");
    var p2Role = !topIsP1 ? (gState.phase === "sprawl" ? "SHOOTING" : "TOP CONTROL") : (gState.phase === "sprawl" ? "DEFENDING" : "BOTTOM");

    var kicker = gState.phase === "sprawl" ? "TAKEDOWN ATTEMPT" : (gState.phase === "sub" ? "EA-STYLE SUBMISSION" : "GROUND & POUND");
    var title = gState.phase === "sprawl" ? (topName + " SHOOTS!") : (gState.phase === "sub" ? gState.subName : (topName + " IN TOP CONTROL"));

    var controlsHtml = "";
    var meterHtml = "";
    var hintText = "";

    if (gState.phase === "sprawl") {
      meterHtml =
        '<div class="grp-meter-block">' +
          '<div class="grp-meter-head"><span>◀ STUFF / SPRAWL</span><span id="grp-sprawl-pct">50%</span><span>TAKEDOWN ▶</span></div>' +
          '<div class="grp-bar-track"><div id="grp-sprawl-fill" class="grp-bar-fill crimson" style="width:50%"></div><div class="grp-bar-midline"></div></div>' +
        '</div>';
      if (topIsP1) {
        controlsHtml = '<button id="grp-act-drive" class="grp-btn atk" type="button">DRIVE TAKEDOWN [G / SPACE]</button>';
        hintText = gState.twoPlayer ? "P1: Tap G/Space to Drive  •  P2: Tap Shift/Down to Sprawl!" : "Tap G / SPACE (or button) to finish the takedown!";
      } else {
        controlsHtml = '<button id="grp-act-stuff" class="grp-btn def" type="button">SPRAWL / STUFF! [SHIFT / SPACE]</button>';
        hintText = "Defend the takedown! Tap SHIFT / SPACE (or button) fast to SPRAWL!";
      }
    } else if (gState.phase === "gnp") {
      meterHtml =
        '<div class="grp-meter-block">' +
          '<div class="grp-meter-head"><span>' + botName + ' ESCAPE / STAND UP</span><span id="grp-esc-pct">0%</span></div>' +
          '<div class="grp-bar-track"><div id="grp-esc-fill" class="grp-bar-fill cyan" style="width:0%"></div></div>' +
        '</div>';
      if (topIsP1) {
        controlsHtml =
          '<button id="grp-act-left" class="grp-btn atk" type="button">LEFT ELBOW [J]</button>' +
          '<button id="grp-act-right" class="grp-btn atk" type="button">HAMMERFIST [K]</button>' +
          '<button id="grp-act-sub" class="grp-btn sub" type="button">LOCK SUBMISSION [S]</button>';
        hintText = "J / K: Ground Strikes  •  S: Attempt Submission!  •  Drop HP to 0 for G&P TKO!";
      } else {
        controlsHtml =
          '<button id="grp-act-block" class="grp-btn def" type="button">HOLD BLOCK [SHIFT]</button>' +
          '<button id="grp-act-esc" class="grp-btn sub" type="button">SCRAMBLE / STAND UP [SPACE]</button>';
        hintText = "Hold SHIFT to block ground strikes  •  Mash SPACE to scramble back to your feet!";
      }
    } else if (gState.phase === "sub") {
      meterHtml =
        '<div class="grp-meter-block">' +
          '<div class="grp-meter-head"><span style="color:#ff4d6d;">CHOKE / TAP OUT: <b id="grp-tap-pct">0%</b></span><span style="color:#38bdf8;">ESCAPE: <b id="grp-subesc-pct">0%</b></span></div>' +
          '<div class="grp-sub-track">' +
            '<div id="grp-sub-zone" class="grp-sub-zone" style="left:36%;width:27%;"></div>' +
            '<div id="grp-sub-marker" class="grp-sub-marker" style="left:50%;"></div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">' +
            '<div class="grp-bar-track" style="height:14px;"><div id="grp-tap-fill" class="grp-bar-fill crimson" style="width:0%"></div></div>' +
            '<div class="grp-bar-track" style="height:14px;"><div id="grp-subesc-fill" class="grp-bar-fill cyan" style="width:0%"></div></div>' +
          '</div>' +
        '</div>';
      controlsHtml =
        '<button id="grp-sub-left" class="grp-btn ' + (topIsP1 ? "atk" : "def") + '" type="button">◀ MOVE LEFT [A / ◀]</button>' +
        '<button id="grp-sub-right" class="grp-btn ' + (topIsP1 ? "atk" : "def") + '" type="button">MOVE RIGHT [D / ▶] ▶</button>';
      hintText = topIsP1
        ? "KEEP YOUR RED ZONE OVER THE GOLD MARKER to force the TAP OUT!"
        : "DODGE THE RED ZONE with your GOLD MARKER to ESCAPE!";
    }

    modal.innerHTML =
      '<div id="grp-card" class="grp-card ' + (gState.phase === "sub" ? "sub-mode" : "") + '">' +
        '<div class="grp-header">' +
          '<div class="grp-title-wrap">' +
            '<div class="grp-kicker">' + kicker + '</div>' +
            '<div class="grp-title">' + title + '</div>' +
          '</div>' +
          '<div id="grp-clock" class="grp-clock-badge">0:60</div>' +
        '</div>' +
        '<div class="grp-hp-row">' +
          '<div class="grp-hp-side p1">' +
            '<div class="grp-hp-label"><span>' + gState.p1Name + '</span><span class="grp-hp-role">' + p1Role + '</span></div>' +
            '<div class="grp-hp-track"><div id="grp-hp-p1" class="grp-hp-fill p1" style="width:100%"></div></div>' +
          '</div>' +
          '<div class="grp-vs-pill">VS</div>' +
          '<div class="grp-hp-side p2">' +
            '<div class="grp-hp-label"><span class="grp-hp-role">' + p2Role + '</span><span>' + gState.p2Name + '</span></div>' +
            '<div class="grp-hp-track"><div id="grp-hp-p2" class="grp-hp-fill p2" style="width:100%"></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="grp-mat-stage">' +
          '<div class="grp-mat-line"></div>' +
          '<img id="grp-spr-bot" class="grp-sprite-bottom ' + (gState.phase === "sprawl" ? "sprawl-def" : "") + '" alt="">' +
          '<img id="grp-spr-top" class="grp-sprite-top ' + (gState.phase === "sprawl" ? "sprawl-atk" : "") + '" alt="">' +
          '<div id="grp-impact" class="grp-impact-flash"></div>' +
        '</div>' +
        meterHtml +
        '<div class="grp-actions">' + controlsHtml + '</div>' +
        '<div class="grp-footer-hint">' + hintText + '</div>' +
      '</div>';

    gState.hudEl.appendChild(modal);
    gState.modalEl = modal;

    // Render BOTH fighters' actual sprites onto the mat stage!
    var sprTop = modal.querySelector("#grp-spr-top");
    var sprBot = modal.querySelector("#grp-spr-bot");
    if (window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.renderFighterFaceOff === "function") {
      var topF = topIsP1 ? gState.p1Fighter : gState.p2Fighter;
      var botF = topIsP1 ? gState.p2Fighter : gState.p1Fighter;
      if (sprTop && topF) window.BSMMA_RENDERER.renderFighterFaceOff(sprTop, topF, topIsP1);
      if (sprBot && botF) window.BSMMA_RENDERER.renderFighterFaceOff(sprBot, botF, !topIsP1);
    }

    // Bind interactive buttons (pointerdown so desktop click + mobile touch are instant)
    function bindTap(sel, fn) {
      var b = modal.querySelector(sel);
      if (!b) return;
      b.addEventListener("pointerdown", function (ev) {
        ev.preventDefault();
        fn();
      });
    }
    bindTap("#grp-act-drive", doSprawlDrive);
    bindTap("#grp-act-stuff", doSprawlStuff);
    bindTap("#grp-act-left", function () { doTopStrike(1); });
    bindTap("#grp-act-right", function () { doTopStrike(2); });
    bindTap("#grp-act-sub", enterSubmission);
    bindTap("#grp-act-esc", doBottomScrambleTap);

    var blkBtn = modal.querySelector("#grp-act-block");
    if (blkBtn) {
      blkBtn.addEventListener("pointerdown", function (ev) { ev.preventDefault(); gState.keys.blockHold = true; });
      blkBtn.addEventListener("pointerup", function () { gState.keys.blockHold = false; });
      blkBtn.addEventListener("pointerleave", function () { gState.keys.blockHold = false; });
      blkBtn.addEventListener("pointercancel", function () { gState.keys.blockHold = false; });
    }
    var subL = modal.querySelector("#grp-sub-left");
    var subR = modal.querySelector("#grp-sub-right");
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

    updateModalUI();
  }

  function updateModalUI() {
    var m = gState.modalEl;
    if (!m) return;
    var h = getGameAttrs();
    var now = Date.now();

    if (h) {
      var p1Max = Math.max(75, Number(h.P1MaxHP || 75));
      var p2Max = Math.max(75, Number(h.P2MaxHP || 80));
      var p1Pct = Math.max(0, Math.min(100, (Number(h.P1HP || 0) / p1Max) * 100));
      var p2Pct = Math.max(0, Math.min(100, (Number(h.P2HP || 0) / p2Max) * 100));
      var hp1 = m.querySelector("#grp-hp-p1");
      var hp2 = m.querySelector("#grp-hp-p2");
      if (hp1) hp1.style.width = p1Pct.toFixed(1) + "%";
      if (hp2) hp2.style.width = p2Pct.toFixed(1) + "%";
      var clk = m.querySelector("#grp-clock");
      if (clk) {
        var secs = Math.max(0, Math.ceil(Number(h.Timer || 0)));
        clk.textContent = "0:" + (secs < 10 ? "0" : "") + secs;
      }
    }

    var card = m.querySelector("#grp-card");
    if (card) card.classList.toggle("hit-shake", now < gState.shakeUntil);

    var imp = m.querySelector("#grp-impact");
    if (imp) {
      imp.textContent = gState.impactText;
      imp.classList.toggle("show", now < gState.impactUntil);
    }

    var sprTop = m.querySelector("#grp-spr-top");
    var sprBot = m.querySelector("#grp-spr-bot");
    if (sprTop && gState.phase === "gnp") {
      sprTop.classList.toggle("strike-l", now < gState.topStrikeAnimUntil && gState.topStrikeSide === 1);
      sprTop.classList.toggle("strike-r", now < gState.topStrikeAnimUntil && gState.topStrikeSide === 2);
    }
    if (sprBot && gState.phase === "gnp") {
      sprBot.classList.toggle("blocking", !!gState.bottomBlocking);
      sprBot.classList.toggle("hurt", now < gState.bottomHurtUntil);
    }

    if (gState.phase === "sprawl") {
      var sf = m.querySelector("#grp-sprawl-fill");
      var sp = m.querySelector("#grp-sprawl-pct");
      if (sf) sf.style.width = Math.round(gState.sprawlMeter) + "%";
      if (sp) sp.textContent = Math.round(gState.sprawlMeter) + "%";
    } else if (gState.phase === "gnp") {
      var ef = m.querySelector("#grp-esc-fill");
      var ep = m.querySelector("#grp-esc-pct");
      if (ef) ef.style.width = Math.round(gState.escapeMeter) + "%";
      if (ep) ep.textContent = Math.round(gState.escapeMeter) + "%";
    } else if (gState.phase === "sub") {
      var zEl = m.querySelector("#grp-sub-zone");
      var mkEl = m.querySelector("#grp-sub-marker");
      var halfW = gState.subZoneWidth / 2;
      var overlapping = Math.abs(gState.subMarkerPos - gState.subZonePos) <= (halfW + 2.5);
      if (zEl) {
        zEl.style.left = (gState.subZonePos - halfW).toFixed(2) + "%";
        zEl.style.width = gState.subZoneWidth + "%";
        zEl.classList.toggle("locked", overlapping);
      }
      if (mkEl) mkEl.style.left = gState.subMarkerPos.toFixed(2) + "%";
      var tf = m.querySelector("#grp-tap-fill");
      var tp = m.querySelector("#grp-tap-pct");
      var sef = m.querySelector("#grp-subesc-fill");
      var sep = m.querySelector("#grp-subesc-pct");
      if (tf) tf.style.width = Math.round(gState.subTapMeter) + "%";
      if (tp) tp.textContent = Math.round(gState.subTapMeter) + "%";
      if (sef) sef.style.width = Math.round(gState.subEscapeMeter) + "%";
      if (sep) sep.textContent = Math.round(gState.subEscapeMeter) + "%";
    }
  }

  function startRaf() {
    if (gState.rafId) cancelAnimationFrame(gState.rafId);
    gState.lastFrameMs = Date.now();
    function loop() {
      if (gState.phase === "idle") {
        gState.rafId = 0;
        return;
      }
      stepActivePhase();
      gState.rafId = requestAnimationFrame(loop);
    }
    gState.rafId = requestAnimationFrame(loop);
  }

  function stepActivePhase() {
    var now = Date.now();
    var dt = Math.min(0.05, Math.max(0.004, (now - gState.lastFrameMs) / 1000));
    gState.lastFrameMs = now;

    // Tick the round clock smoothly during grappling so rounds stay authentic
    var h = getGameAttrs();
    if (h && !h.RoundOver && !h.fightOver && gState.phase !== "result") {
      gState.clockAccumMs += dt * 1000;
      if (gState.clockAccumMs >= 1000) {
        gState.clockAccumMs -= 1000;
        var tNow = Number(h.Timer || 0);
        if (tNow > 1) {
          h.Timer = tNow - 1;
        } else {
          // End of round — bell saves the fighter!
          h.Timer = 0;
          finishGrappleBackToStanding("END OF ROUND!", 0);
          return;
        }
      }
    }

    var diffMult = gState.difficulty === 1 ? 0.78 : (gState.difficulty === 3 ? 1.25 : 1.0);

    if (gState.phase === "sprawl") {
      // AI tug-of-war in 1P mode
      if (!gState.twoPlayer && now >= gState.aiNextActionAt) {
        gState.aiNextActionAt = now + (220 + Math.random() * 160) / diffMult;
        if (gState.attacker === 1) {
          // CPU defends
          gState.sprawlMeter = Math.max(0, gState.sprawlMeter - (7.5 * diffMult));
        } else {
          // CPU shoots
          gState.sprawlMeter = Math.min(100, gState.sprawlMeter + (8.5 * diffMult));
        }
      }
      if (gState.sprawlMeter >= 100) {
        enterGroundAndPound();
      } else if (gState.sprawlMeter <= 0) {
        finishGrappleBackToStanding("SPRAWL! STUFFED!", gState.attacker);
      } else if (now >= gState.sprawlEndsAt) {
        if (gState.sprawlMeter >= 50) enterGroundAndPound();
        else finishGrappleBackToStanding("SPRAWL! STUFFED!", gState.attacker);
      }
    } else if (gState.phase === "gnp") {
      var topIsP1 = (gState.attacker === 1);
      if (topIsP1) {
        gState.bottomBlocking = gState.twoPlayer ? gState.keys.blockHold : gState.bottomBlocking;
        // CPU on bottom: alternates blocking & scrambling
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
        // P1 is on bottom!
        gState.bottomBlocking = gState.keys.blockHold;
        if (!gState.twoPlayer && now >= gState.aiNextActionAt) {
          gState.aiNextActionAt = now + (440 + Math.random() * 260) / diffMult;
          var p1HpNow = h ? Number(h.P1HP || 50) : 50;
          if (now - gState.gnpStartedAt > 2600 && (p1HpNow < 32 || Math.random() < 0.24)) {
            enterSubmission();
          } else {
            doTopStrike(Math.random() < 0.5 ? 1 : 2);
          }
        }
      }
      // Natural slow escape gain so G&P stays dynamic
      if (!gState.bottomBlocking) {
        gState.escapeMeter = Math.min(100, gState.escapeMeter + dt * 3.8);
      }
      if (gState.escapeMeter >= 100) {
        finishGrappleBackToStanding("SCRAMBLE! BACK TO FEET!", 0);
      }
    } else if (gState.phase === "sub") {
      var topIsP1Sub = (gState.attacker === 1);
      var p1Dir = (gState.keys.p1Right ? 1 : 0) - (gState.keys.p1Left ? 1 : 0);
      if (p1Dir === 0) p1Dir = gState.touchDir;
      var p2Dir = (gState.keys.p2Right ? 1 : 0) - (gState.keys.p2Left ? 1 : 0);

      var zoneSpeed = 62;
      var markerSpeed = 72;

      if (topIsP1Sub) {
        // P1 moves crimson zone
        gState.subZonePos += p1Dir * zoneSpeed * dt;
        if (gState.twoPlayer) {
          gState.subMarkerPos += p2Dir * markerSpeed * dt;
        } else {
          // CPU defender dodges away from attacker's zone!
          if (now >= gState.subAiFlipAt) {
            gState.subAiFlipAt = now + (360 + Math.random() * 440) / diffMult;
            gState.subAiTarget = (gState.subZonePos > 50)
              ? (10 + Math.random() * 34)
              : (56 + Math.random() * 34);
          }
          var dErr = gState.subAiTarget - gState.subMarkerPos;
          if (Math.abs(dErr) > 2) {
            gState.subMarkerPos += Math.sign(dErr) * (54 * diffMult) * dt;
          }
        }
      } else {
        // P1 moves gold escape marker
        gState.subMarkerPos += p1Dir * markerSpeed * dt;
        if (gState.twoPlayer) {
          gState.subZonePos += p2Dir * zoneSpeed * dt;
        } else {
          // CPU attacker chases P1's escape marker!
          var aErr = gState.subMarkerPos - gState.subZonePos;
          if (Math.abs(aErr) > 2.5) {
            gState.subZonePos += Math.sign(aErr) * (48 * diffMult) * dt;
          }
        }
      }

      var halfW = gState.subZoneWidth / 2;
      gState.subZonePos = Math.max(halfW, Math.min(100 - halfW, gState.subZonePos));
      gState.subMarkerPos = Math.max(5, Math.min(95, gState.subMarkerPos));

      var overlapping = Math.abs(gState.subMarkerPos - gState.subZonePos) <= (halfW + 2.5);
      var defHpSub = h ? Number(topIsP1Sub ? (h.P2HP || 40) : (h.P1HP || 40)) : 40;
      var lowHpBonus = defHpSub < 30 ? 1.32 : (defHpSub < 50 ? 1.12 : 1.0);

      if (overlapping) {
        gState.subTapMeter = Math.min(100, gState.subTapMeter + dt * 21.5 * lowHpBonus);
      } else {
        gState.subEscapeMeter = Math.min(100, gState.subEscapeMeter + dt * 20.5);
      }

      if (gState.subTapMeter >= 100) {
        finishByStoppage(topIsP1Sub ? 2 : 1, "SUBMISSION! TAP OUT!");
      } else if (gState.subEscapeMeter >= 100) {
        finishGrappleBackToStanding("SUBMISSION ESCAPED!", 0);
      }
    }

    updateModalUI();
  }

  function tickStanding(Engine, Script) {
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
      if (gState.phase !== "idle" && gState.phase !== "result") closeModalToStanding();
      return;
    }

    ensureHud();
    if (gState.standBarEl) {
      gState.standBarEl.style.display = (gState.phase === "idle") ? "flex" : "none";
    }

    if (gState.phase !== "idle") return;

    var now = Date.now();
    var dist = computeDistance();
    var inRange = dist <= 235;
    gState.inRange = inRange;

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
    if (!h["2Player"]) {
      if (!gState.aiNextShootAt) {
        gState.aiNextShootAt = now + 9000 + Math.random() * 6000;
      } else if (now >= gState.aiNextShootAt && now >= gState.p2CooldownUntil && dist <= 185) {
        gState.aiNextShootAt = now + 11000 + Math.random() * 7000;
        attemptTakedown(2);
      }
    }
  }

  function isBlockingStandup() {
    return isGrapplingTestActive() && gState.phase !== "idle";
  }

  function cleanup() {
    if (gState.resultTimer) {
      clearTimeout(gState.resultTimer);
      gState.resultTimer = null;
    }
    closeModalToStanding();
    gState.p1CooldownUntil = 0;
    gState.p2CooldownUntil = 0;
    gState.aiNextShootAt = 0;
    if (gState.standBarEl && gState.standBarEl.parentNode) {
      gState.standBarEl.parentNode.removeChild(gState.standBarEl);
    }
    gState.standBarEl = null;
    if (gState.hudEl && gState.hudEl.parentNode) {
      gState.hudEl.parentNode.removeChild(gState.hudEl);
    }
    gState.hudEl = null;
  }

  window.BSMMA_GRAPPLING = {
    tick: tickStanding,
    isBlockingStandup: isBlockingStandup,
    attemptTakedown: attemptTakedown,
    cleanup: cleanup
  };
})();
