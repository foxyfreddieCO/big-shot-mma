/*
 * Big Shot MMA Engine v2 — Runtime Fight Runner & Shell Bridge.
 *
 * Implements the exact external contract expected by all existing menus, Story Mode,
 * Grand Prix, TUF, Extra Modes, Tale of the Tape, Post-Fight Stats, Gamepad, and Online P2P:
 *   - window.startCustomFight(p1Char, p2Char, difficulty, venue, twoPlayer, opts)
 *   - window.exitFightToMenuScene()
 *   - window.stopAllFightAudio()
 *   - window.BSMMA_IS_IN_FIGHT_SCENE()
 *   - window.getP1Roster() / window.getP2Roster()
 *   - window.BSMMA_ENGINE_V2.{ onNetInput, onNetState, isActive, getState }
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;
  var BTN = NS.sim.BTN;

  var active = false;
  var paused = false;
  var rafId = 0;
  var lastFrameMs = 0;
  var accumMs = 0;
  var STEP_MS = 1000 / 60;

  var simState = null;
  var renderer = null;
  var canvasEl = null;
  var stageEl = null;
  var touchEl = null;
  var pauseEl = null;
  var rigs = [null, null];
  var fightMeta = null;
  var lastFightArgs = null;
  var postFightOpened = false;
  var finishHoldTimer = null;

  // Input state (physical keys + mobile touch bits)
  var keysDown = {};
  var touchBits = 0;
  var remoteGuestBits = 0;
  var remoteGuestEdges = 0;
  var prevGuestBits = 0;
  var pendingGuestEdges = 0;
  var lastSentGuestBits = -1;
  var lastNetBroadcastMs = 0;
  var lastNetStateFrame = -1;
  var pendingHostEvents = [];
  var pendingGuestRenderEvents = [];
  var lastTouchModeKey = "";

  // Audio tracking
  var activeAudios = [];
  function playAudioFile(rel, vol) {
    if (window.__BSMMA_MUTED__) return null;
    try {
      var clean = rel.replace(/^\.\//, "");
      var src = (window.__FILE_ASSETS__ && window.__FILE_ASSETS__[clean]) ? window.__FILE_ASSETS__[clean] : ("./" + clean);
      var a = new Audio(src);
      a.volume = Math.max(0, Math.min(1, vol != null ? vol : 0.7));
      activeAudios.push(a);
      a.onended = function () {
        var idx = activeAudios.indexOf(a);
        if (idx >= 0) activeAudios.splice(idx, 1);
      };
      var p = a.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
      return a;
    } catch (e) { return null; }
  }

  window.stopAllFightAudio = function () {
    for (var i = 0; i < activeAudios.length; i++) {
      try { activeAudios[i].pause(); activeAudios[i].currentTime = 0; } catch (e) {}
    }
    activeAudios = [];
  };

  function getRegistryFighters() {
    var base = (window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.fighters)) ? window.BSMMA_REGISTRY.fighters.slice() : [];
    var cf = window.__CUSTOM_FIGHTERS__;
    var customs = (cf && Array.isArray(cf.custom)) ? cf.custom : [];
    return base.concat(customs);
  }

  window.getP1Roster = window.getP1Roster || function () { return getRegistryFighters(); };
  window.getP2Roster = window.getP2Roster || function () { return getRegistryFighters(); };

  function findFighter(charId, isP1) {
    var list = getRegistryFighters();
    var num = Number(charId);
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (isP1 && Number(f.p1EngineId) === num) return f;
      if (!isP1 && Number(f.p2EngineId) === num) return f;
      if (Number(f.id) === num || Number(f.index) === num) return f;
    }
    return list[0] || { id: "fighter_01", name: isP1 ? "PLAYER 1" : "PLAYER 2", stats: {} };
  }

  function findVenue(venueId) {
    var vs = (window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.venues)) ? window.BSMMA_REGISTRY.venues : [];
    var key = String(venueId || "ufc").toLowerCase();
    for (var i = 0; i < vs.length; i++) {
      if (vs[i].id === key) return vs[i];
    }
    return vs[0] || { id: "ufc", name: "UFC OCTAGON" };
  }

  function buildProfile(f, isP1, opts) {
    var st = Object.assign({ maxHp: 80, power: 1, chin: 5, speed: 5, kickChance: 45, aggressive: false, takedown: 5, takedownDef: 5, submission: 5 }, f.stats || {});
    if (isP1 && opts && opts.storyMode && window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats) {
      var ps = window.__STORY_FIGHT_ACTIVE__.p1Stats;
      if (typeof ps.chin === "number") st.chin = ps.chin;
      if (typeof ps.power === "number") st.power = 0.85 + ps.power * 0.06;
      if (typeof ps.wrestling === "number") { st.takedown = ps.wrestling; st.takedownDef = ps.wrestling; }
      if (typeof ps.jiujitsu === "number") st.submission = ps.jiujitsu;
    }
    return {
      id: f.id,
      name: f.name,
      stance: f.stance || "orthodox",
      heightScale: f.heightScale || 1.0,
      stats: st
    };
  }

  function loadFighterRig(f, isP1, slotIdx) {
    var rig = { limbs: null, fallbackImg: null };
    rigs[slotIdx] = rig;
    var R = window.BSMMA_RENDERER;
    if (R && typeof R.loadFighterLimbs === "function") {
      R.loadFighterLimbs(f, isP1, function (limbs) { rig.limbs = limbs; });
    }
    if (R && typeof R.renderFighterFaceOff === "function") {
      var fb = new Image();
      rig.fallbackImg = fb;
      R.renderFighterFaceOff(fb, f, isP1);
    }
  }

  // ==================== STAGE & NATIVE 16:9 CANVAS ====================
  function ensureStage() {
    if (!stageEl) {
      stageEl = document.createElement("div");
      stageEl.id = "bsmma-v2-stage";
      stageEl.style.cssText =
        "position:fixed;inset:0;z-index:200;background:#05070c;display:none;" +
        "align-items:center;justify-content:center;overflow:hidden;touch-action:none;user-select:none;";
      canvasEl = document.createElement("canvas");
      canvasEl.id = "bsmma-v2-canvas";
      canvasEl.style.cssText =
        "width:100%;height:100%;max-width:100vw;max-height:100vh;aspect-ratio:16/9;" +
        "object-fit:contain;image-rendering:pixelated;display:block;cursor:pointer;";
      canvasEl.addEventListener("pointerdown", function (e) {
        if (!active || window.__ONLINE_FIGHT_ACTIVE__) return;
        if (!simState || simState.phase !== "fighting" || (simState.grp && simState.grp.phase !== "idle")) return;
        var rect = canvasEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        // Map click into exact 16:9 letterboxed/pillarboxed content box (640x360 logical coords)
        var targetRatio = 16 / 9;
        var boxRatio = rect.width / rect.height;
        var cw = rect.width, ch = rect.height, ox = rect.left, oy = rect.top;
        if (boxRatio > targetRatio) {
          cw = rect.height * targetRatio;
          ox = rect.left + (rect.width - cw) * 0.5;
        } else {
          ch = rect.width / targetRatio;
          oy = rect.top + (rect.height - ch) * 0.5;
        }
        var lx = ((e.clientX - ox) / cw) * 640;
        var ly = ((e.clientY - oy) / ch) * 360;
        var Wd = (NS.hudLayout && NS.hudLayout.current && NS.hudLayout.current.widgets) || {};
        var pb = Wd.pauseBtn || { x: 306, y: 332, w: 28, h: 24 };
        var hb = Wd.homeBtn  || { x: 270, y: 332, w: 28, h: 24 };
        // Dynamic 16-bit Pause/Resume button hitbox (follows HUD Editor placement!)
        if (lx >= pb.x - 4 && lx <= pb.x + pb.w + 4 && ly >= pb.y - 4 && ly <= pb.y + pb.h + 4) {
          e.preventDefault();
          e.stopPropagation();
          setPaused(!paused);
          return;
        }
        // When paused: dynamic 16-bit Home button hitbox -> return to Main Menu!
        if (paused && lx >= hb.x - 4 && lx <= hb.x + hb.w + 4 && ly >= hb.y - 4 && ly <= hb.y + hb.h + 4) {
          e.preventDefault();
          e.stopPropagation();
          setPaused(false);
          window.exitFightToMenuScene();
          if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
            window.BSMMA_MENU.showMainMenuImmediate();
          }
        }
      });
      stageEl.appendChild(canvasEl);

      touchEl = document.createElement("div");
      touchEl.id = "bsmma-v2-touch";
      touchEl.style.cssText = "position:fixed;z-index:8700;pointer-events:none;touch-action:none;";
      stageEl.appendChild(touchEl);

      pauseEl = document.createElement("div");
      pauseEl.id = "bsmma-v2-pause";
      pauseEl.style.cssText =
        "position:fixed;inset:0;z-index:8800;background:rgba(5,7,12,0.82);display:none;" +
        "flex-direction:column;align-items:center;justify-content:center;gap:14px;" +
        "font-family:Calibri,'Segoe UI',sans-serif;color:#fff;";
      pauseEl.innerHTML =
        '<div style="font-size:32px;font-weight:900;letter-spacing:0.12em;color:#ffee00;text-shadow:0 3px 0 #000;">PAUSED</div>' +
        '<div style="display:flex;gap:12px;">' +
          '<button id="v2-btn-resume" class="bsb-btn blue-btn" type="button" style="padding:10px 24px;font-weight:900;cursor:pointer;">RESUME</button>' +
          '<button id="v2-btn-quit" class="bsb-btn" type="button" style="padding:10px 24px;font-weight:900;cursor:pointer;background:#e10e2d;color:#fff;border:2px solid #000;">QUIT TO MENU</button>' +
        '</div>';
      stageEl.appendChild(pauseEl);
      document.body.appendChild(stageEl);

      var bRes = document.getElementById("v2-btn-resume");
      var bQuit = document.getElementById("v2-btn-quit");
      if (bRes) bRes.onclick = function () { setPaused(false); };
      if (bQuit) bQuit.onclick = function () {
        setPaused(false);
        if (window.__ONLINE_FIGHT_ACTIVE__ && window.BSMMA_ONLINE_UI) {
          window.BSMMA_ONLINE_UI.exitOnlineFightToRoom();
        } else {
          window.exitFightToMenuScene();
          if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
            window.BSMMA_MENU.showMainMenuImmediate();
          }
        }
      };

      renderer = NS.renderer.create(canvasEl);
    }
    stageEl.style.display = "flex";
    // Hide legacy Stencyl canvas & blurred ambient backdrop completely during v2 fights!
    var legacy = document.getElementById("noncontent");
    if (legacy) legacy.style.visibility = "hidden";
    var amb = document.getElementById("fight-ambient-bg");
    if (amb) amb.style.display = "none";
  }

  function hideStage() {
    if (stageEl) stageEl.style.display = "none";
    if (pauseEl) pauseEl.style.display = "none";
    if (touchEl) touchEl.innerHTML = "";
    lastTouchModeKey = "";
    var legacy = document.getElementById("noncontent");
    if (legacy) legacy.style.visibility = "";
    var amb = document.getElementById("fight-ambient-bg");
    if (amb) amb.style.display = "";
  }

  function setPaused(val) {
    if (!active || window.__ONLINE_FIGHT_ACTIVE__) return;
    paused = !!val;
    if (pauseEl) pauseEl.style.display = "none";
    if (fightMeta) fightMeta.paused = paused;
    if (renderer && simState) renderer.render(simState, rigs, fightMeta);
  }

  // ==================== INPUT MAPPING (1P, 2P LOCAL, ONLINE, MOBILE) ====================
  function onKeyDown(e) {
    if (!active || window.__POST_FIGHT_STATS_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__ONLINE_HUB_OPEN__) return;
    var code = e.keyCode || e.which;
    if (code === 27 || code === 80) { // Esc / P -> Pause (offline only)
      if (!e.repeat && !window.__ONLINE_FIGHT_ACTIVE__) {
        e.preventDefault();
        setPaused(!paused);
      }
      return;
    }
    keysDown[code] = true;
    if ([32, 37, 38, 39, 40].indexOf(code) >= 0) e.preventDefault();
  }

  function onKeyUp(e) {
    var code = e.keyCode || e.which;
    keysDown[code] = false;
  }

  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", function () { keysDown = {}; touchBits = 0; });

  function readSinglePlayerMask() {
    var m = touchBits;
    var grpSub = simState && simState.grp && simState.grp.phase === "sub";
    var grpGnp = simState && simState.grp && simState.grp.phase === "gnp";
    if (grpSub || grpGnp) {
      if (keysDown[37] || keysDown[65]) m |= BTN.LEFT;
      if (keysDown[39] || keysDown[68]) m |= BTN.RIGHT;
    } else {
      // Classic Big Shot MMA 1P controls: ArrowRight = Jab, ArrowLeft = Cross, X = Uppercut, Z = Block/Retreat, A/Down = Low Kick, S/Up = High Kick!
      if (keysDown[39]) m |= BTN.JAB;
      if (keysDown[37]) m |= BTN.CROSS;
      if (keysDown[65] || keysDown[40]) m |= BTN.LOW;
      if (keysDown[83] || keysDown[38]) m |= BTN.HIGH;
    }
    if (keysDown[88]) m |= BTN.UPPER;      // X = Uppercut
    if (keysDown[90]) m |= BTN.BLOCK;      // Z = Block & Retreat
    if (keysDown[32] || keysDown[13]) m |= BTN.GETUP; // Space / Enter = Get-Up / Sprawl / Escape / Deny
    if (keysDown[71]) m |= BTN.TAKEDOWN;   // G = Takedown / Drive / Submit
    if (keysDown[81] || keysDown[67]) m |= BTN.STANCE; // Q / C = Switch Stance (Orthodox <-> Southpaw)
    return m;
  }

  function read2PMasks() {
    var p1 = 0, p2 = 0;
    if (keysDown[68]) p1 |= BTN.JAB | BTN.RIGHT;
    if (keysDown[69]) p1 |= BTN.CROSS;
    if (keysDown[81]) p1 |= BTN.UPPER;
    if (keysDown[65]) p1 |= BTN.BLOCK | BTN.LEFT;
    if (keysDown[87]) p1 |= BTN.HIGH;
    if (keysDown[83]) p1 |= BTN.LOW;
    if (keysDown[32]) p1 |= BTN.GETUP;
    if (keysDown[71]) p1 |= BTN.TAKEDOWN;
    if (keysDown[67]) p1 |= BTN.STANCE;

    if (keysDown[74]) p2 |= BTN.JAB;
    if (keysDown[85]) p2 |= BTN.CROSS;
    if (keysDown[79]) p2 |= BTN.UPPER;
    if (keysDown[77]) p2 |= BTN.STANCE;
    if (keysDown[76]) p2 |= BTN.BLOCK;
    if (keysDown[73]) p2 |= BTN.HIGH;
    if (keysDown[75]) p2 |= BTN.LOW;
    if (keysDown[37]) p2 |= BTN.LEFT;
    if (keysDown[39]) p2 |= BTN.RIGHT;
    if (keysDown[13]) p2 |= BTN.GETUP;
    if (keysDown[191]) p2 |= BTN.TAKEDOWN;
    return [p1, p2];
  }

  // ==================== MOBILE TOUCH CONTROLS (ALIGNED TO 16:9 CANVAS) ====================
  function isTouchDevice() {
    if (window.__HIDE_MOBILE_CONTROLS__) return false;
    return !!(("ontouchstart" in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || window.__SHOW_MOBILE_CONTROLS__);
  }

  function syncTouchOverlay() {
    if (!touchEl || !canvasEl || !simState) return;
    if (!isTouchDevice() || paused || (simState.cfg.twoPlayer && !window.__ONLINE_FIGHT_ACTIVE__)) {
      touchEl.style.display = "none";
      return;
    }
    var r = canvasEl.getBoundingClientRect();
    if (r.width > 40 && r.height > 40) {
      touchEl.style.display = "block";
      touchEl.style.left = Math.round(r.left) + "px";
      touchEl.style.top = Math.round(r.top) + "px";
      touchEl.style.width = Math.round(r.width) + "px";
      touchEl.style.height = Math.round(r.height) + "px";
    }
    var myIdx = (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest") ? 1 : 0;
    var mode = simState.phase === "count" ? "count" : (simState.grp.phase !== "idle" ? ("grp:" + simState.grp.phase + ":" + (simState.grp.attacker === myIdx ? "top" : "bot")) : "stand");
    if (mode === lastTouchModeKey) return;
    lastTouchModeKey = mode;
    touchEl.innerHTML = "";
    touchBits = 0;

    function addBtn(cls, colorCls, label, bit) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "grp-mob-btn " + colorCls + " " + cls;
      b.textContent = label;
      b.addEventListener("pointerdown", function (ev) { ev.preventDefault(); ev.stopPropagation(); b.classList.add("pressed"); touchBits |= bit; });
      var up = function (ev) { if (ev) ev.stopPropagation(); b.classList.remove("pressed"); touchBits &= ~bit; };
      b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); b.addEventListener("pointercancel", up);
      touchEl.appendChild(b);
    }

    if (mode === "count") {
      addBtn("slot-cross", "gold", "GET UP!", BTN.GETUP);
      addBtn("slot-jab", "navy", "GET UP!", BTN.GETUP);
    } else if (mode === "stand") {
      addBtn("slot-block", "navy", "BLOCK", BTN.BLOCK);
      addBtn("slot-uppercut", "gold", "UPPER", BTN.UPPER);
      addBtn("slot-cross", "gold", "CROSS", BTN.CROSS);
      addBtn("slot-jab", "navy", "JAB", BTN.JAB);
      if (!simState.cfg.rules.noGrappling) addBtn("slot-td", "navy", "TAKEDOWN", BTN.TAKEDOWN);
      if (!simState.cfg.rules.noKicks) {
        var hk = document.createElement("button"); hk.type = "button"; hk.className = "grp-mob-btn gold";
        hk.style.cssText = "right:15.0%;bottom:18.8%;width:12.2%;height:12.2%;"; hk.textContent = "HI KICK";
        hk.addEventListener("pointerdown", function (e) { e.preventDefault(); hk.classList.add("pressed"); touchBits |= BTN.HIGH; });
        var hkUp = function () { hk.classList.remove("pressed"); touchBits &= ~BTN.HIGH; };
        hk.addEventListener("pointerup", hkUp); hk.addEventListener("pointerleave", hkUp); hk.addEventListener("pointercancel", hkUp);
        touchEl.appendChild(hk);

        var lk = document.createElement("button"); lk.type = "button"; lk.className = "grp-mob-btn navy";
        lk.style.cssText = "right:1.5%;bottom:18.8%;width:12.2%;height:12.2%;"; lk.textContent = "LO KICK";
        lk.addEventListener("pointerdown", function (e) { e.preventDefault(); lk.classList.add("pressed"); touchBits |= BTN.LOW; });
        var lkUp = function () { lk.classList.remove("pressed"); touchBits &= ~BTN.LOW; };
        lk.addEventListener("pointerup", lkUp); lk.addEventListener("pointerleave", lkUp); lk.addEventListener("pointercancel", lkUp);
        touchEl.appendChild(lk);
      }
    } else if (simState.grp.phase === "sprawl") {
      var amT = (simState.grp.attacker === myIdx);
      addBtn(amT ? "slot-cross" : "slot-block", amT ? "gold" : "navy", amT ? "DRIVE" : "SPRAWL", amT ? BTN.TAKEDOWN : BTN.GETUP);
      addBtn(amT ? "slot-jab" : "slot-uppercut", amT ? "navy" : "gold", amT ? "DRIVE" : "SPRAWL", amT ? BTN.TAKEDOWN : BTN.GETUP);
    } else if (simState.grp.phase === "gnp") {
      if (simState.grp.attacker === myIdx) {
        addBtn("slot-uppercut", "gold", "SUBMIT", BTN.TAKEDOWN);
        addBtn("slot-cross", "gold", "L PUNCH", BTN.JAB);
        addBtn("slot-jab", "navy", "R PUNCH", BTN.CROSS);
      } else {
        addBtn("slot-block", "navy", "BLOCK", BTN.BLOCK);
        addBtn("slot-cross", "gold", "ESCAPE", BTN.GETUP);
        addBtn("slot-jab", "navy", "ESCAPE", BTN.GETUP);
      }
    } else if (simState.grp.phase === "sub_deny") {
      if (simState.grp.attacker !== myIdx) {
        addBtn("slot-block", "gold", "DENY!", BTN.GETUP);
        addBtn("slot-uppercut", "gold", "DENY!", BTN.GETUP);
        addBtn("slot-cross", "gold", "DENY!", BTN.GETUP);
        addBtn("slot-jab", "gold", "DENY!", BTN.GETUP);
      }
    } else if (simState.grp.phase === "sub") {
      addBtn("slot-block", "navy", "LEFT", BTN.LEFT);
      addBtn("slot-uppercut", "gold", "LEFT", BTN.LEFT);
      addBtn("slot-cross", "gold", "RIGHT", BTN.RIGHT);
      addBtn("slot-jab", "navy", "RIGHT", BTN.RIGHT);
    }
  }

  // ==================== AUDIO REACTIONS TO SIM EVENTS ====================
  function playEventAudio(s) {
    if (!s || !s.events || !s.events.length) return;
    var sfx = window.BSMMA_SFX;
    for (var i = 0; i < s.events.length; i++) {
      var ev = s.events[i];
      if (ev.type === "hit") {
        playAudioFile(ev.power ? "assets/audio/sound-107.mp3" : "assets/audio/sound-106.mp3", ev.power ? 0.8 : 0.6);
      } else if (ev.type === "gnp_hit") {
        if (sfx && typeof sfx.playImpact === "function") sfx.playImpact(ev.power ? 1.15 : 0.9);
      } else if (ev.type === "block") {
        playAudioFile("assets/audio/sound-108.mp3", 0.55);
      } else if (ev.type === "knockdown") {
        playAudioFile("assets/audio/sound-107.mp3", 0.95);
        if (sfx && typeof sfx.playImpact === "function") sfx.playImpact(1.25);
      } else if (ev.type === "takedown_shoot") {
        if (sfx && typeof sfx.playSelect === "function") sfx.playSelect();
      } else if (ev.type === "mat_slam") {
        playAudioFile("assets/audio/sound-107.mp3", 0.90);
        if (sfx && typeof sfx.playImpact === "function") sfx.playImpact(1.35);
      } else if (ev.type === "sprawl_stuff") {
        playAudioFile("assets/audio/sound-108.mp3", 0.80);
        if (sfx && typeof sfx.playImpact === "function") sfx.playImpact(0.85);
      } else if (ev.type === "sub_attempt" || ev.type === "scramble") {
        if (sfx && typeof sfx.playSelect === "function") sfx.playSelect();
      } else if (ev.type === "sub_lock") {
        playAudioFile("assets/audio/sound-107.mp3", 0.85);
        if (sfx && typeof sfx.playImpact === "function") sfx.playImpact(1.25);
      } else if (ev.type === "fight_end") {
        if (sfx && typeof sfx.playImpact === "function") sfx.playImpact(1.4);
      }
    }
  }

  // ==================== POST-FIGHT DISPATCH ====================
  function openPostFight() {
    if (postFightOpened || !simState || !simState.result) return;
    postFightOpened = true;
    var res = simState.result;
    var p1Won = (res.winner === 0);
    var p1F = simState.f[0], p2F = simState.f[1];
    var isOnline = !!window.__ONLINE_FIGHT_ACTIVE__;

    if (isOnline && typeof window.BSMMA_ONLINE_ON_MATCH_END === "function") {
      window.BSMMA_ONLINE_ON_MATCH_END(p1Won ? "host" : "guest");
    }

    var summary = {
      won: isOnline && window.__ONLINE_ROLE__ === "guest" ? !p1Won : p1Won,
      p1Won: p1Won,
      method: res.method + " • R" + res.round,
      p1Name: fightMeta.p1Name,
      p2Name: fightMeta.p2Name,
      p1Char: lastFightArgs.p1Char,
      p2Char: lastFightArgs.p2Char,
      venue: lastFightArgs.venue,
      isBoxingMode: !!(fightMeta.rules && fightMeta.rules.boxingMode),
      canRematch: !window.__GRAND_PRIX_FIGHT__ && !window.__STORY_FIGHT_ACTIVE__ && (!window.__EXTRA_MODE_FIGHT__ || isOnline),
      stats: {
        p1Thrown: p1F.fight.thrown, p1Landed: p1F.fight.landed, p1Damage: Math.round(p1F.fight.damage), p1Kds: p1F.fight.kds, p1MaxCombo: p1F.fight.maxCombo,
        p2Thrown: p2F.fight.thrown, p2Landed: p2F.fight.landed, p2Damage: Math.round(p2F.fight.damage), p2Kds: p2F.fight.kds, p2MaxCombo: p2F.fight.maxCombo
      },
      judgeCards: (simState.roundScores || []).map(function (r) { return r.cards; }),
      extraMode: window.__EXTRA_MODE_FIGHT__ || null
    };

    var onContinue = function () {
      if (isOnline && window.BSMMA_ONLINE_UI) {
        window.BSMMA_ONLINE_UI.exitOnlineFightToRoom();
        return;
      }
      var gpF = window.__GRAND_PRIX_FIGHT__;
      var exF = window.__EXTRA_MODE_FIGHT__;
      var stF = window.__STORY_FIGHT_ACTIVE__;
      window.exitFightToMenuScene();
      if (gpF && typeof window.onGrandPrixFightComplete === "function") {
        window.__GRAND_PRIX_FIGHT__ = null;
        window.onGrandPrixFightComplete(summary);
      } else if (exF && typeof window.onExtraModeFightComplete === "function") {
        window.__EXTRA_MODE_FIGHT__ = null;
        window.onExtraModeFightComplete(summary);
      } else if (stF && typeof window.onStoryFightComplete === "function") {
        window.onStoryFightComplete(summary);
      } else if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
        window.BSMMA_MENU.showMainMenuImmediate();
      }
    };

    var onRematch = function () {
      if (isOnline && typeof window.BSMMA_ONLINE_VOTE_REMATCH === "function") {
        window.BSMMA_ONLINE_VOTE_REMATCH();
        return;
      }
      var a = lastFightArgs;
      window.startCustomFight(a.p1Char, a.p2Char, a.difficulty, a.venue, a.twoPlayer, Object.assign({}, a.opts, { _skipTape: true }));
    };

    if (typeof window.showPostFightStats === "function") {
      window.showPostFightStats(summary, onContinue, onRematch);
    } else {
      onContinue();
    }
  }

  // ==================== 60HZ FIXED-STEP LOOP ====================
  function loop(nowMs) {
    if (!active || !simState) return;
    rafId = requestAnimationFrame(loop);

    if (paused) { lastFrameMs = nowMs; return; }
    var dt = lastFrameMs ? Math.min(80, Math.max(0, nowMs - lastFrameMs)) : STEP_MS;
    lastFrameMs = nowMs;
    accumMs += dt;

    var isOnline = !!window.__ONLINE_FIGHT_ACTIVE__;
    var isHost = isOnline && window.__ONLINE_ROLE__ === "host";
    var isGuest = isOnline && window.__ONLINE_ROLE__ === "guest";

    if (isGuest) {
      // Guest: capture local inputs + rising edges and stream to Host immediately (zero dropped taps!).
      // Rendering follows Host's authoritative v2_state snapshots -> 100% synced HP/stuns/KDs/grappling/cards!
      accumMs = 0;
      var gBits = readSinglePlayerMask();
      pendingGuestEdges |= (gBits & ~prevGuestBits);
      prevGuestBits = gBits;
      if (gBits !== lastSentGuestBits || pendingGuestEdges !== 0 || (nowMs - lastNetBroadcastMs) >= 40) {
        lastSentGuestBits = gBits;
        lastNetBroadcastMs = nowMs;
        if (window.BSMMA_ONLINE && typeof window.BSMMA_ONLINE.sendData === "function") {
          window.BSMMA_ONLINE.sendData({ t: "v2_in", mask: gBits, edge: pendingGuestEdges });
        }
        pendingGuestEdges = 0;
      }
      if (pendingGuestRenderEvents.length) {
        simState.events = pendingGuestRenderEvents.slice();
        pendingGuestRenderEvents = [];
      } else {
        simState.events = [];
      }
      syncTouchOverlay();
      if (renderer) renderer.render(simState, rigs, fightMeta);
      simState.events = [];
      return;
    }

    while (accumMs >= STEP_MS) {
      accumMs -= STEP_MS;
      var inputs;
      if (isHost) {
        inputs = [readSinglePlayerMask(), remoteGuestBits | remoteGuestEdges];
        remoteGuestEdges = 0;
      } else if (simState.cfg.twoPlayer) {
        inputs = read2PMasks();
      } else {
        inputs = [readSinglePlayerMask(), NS.ai.decide(simState, 1)];
      }

      NS.sim.step(simState, inputs);
      playEventAudio(simState);

      if (isHost && simState.events && simState.events.length) {
        for (var ei = 0; ei < simState.events.length; ei++) pendingHostEvents.push(simState.events[ei]);
      }

      if (isHost && window.BSMMA_ONLINE && typeof window.BSMMA_ONLINE.sendData === "function") {
        var olSt = window.BSMMA_ONLINE.getState ? window.BSMMA_ONLINE.getState() : null;
        var netInterval = (olSt && olSt.transport === "CLOUD") ? 100 : 33;
        var important = pendingHostEvents.length > 0 || !!simState.result;
        if (important || (nowMs - lastNetBroadcastMs) >= netInterval) {
          lastNetBroadcastMs = nowMs;
          var snap = NS.sim.snapshot(simState);
          snap.events = pendingHostEvents.slice();
          pendingHostEvents = [];
          window.BSMMA_ONLINE.sendData({ t: "v2_state", snap: snap });
        }
      }

      if (simState.result && !finishHoldTimer && !postFightOpened) {
        finishHoldTimer = setTimeout(function () {
          finishHoldTimer = null;
          openPostFight();
        }, 1450);
      }
    }

    syncTouchOverlay();
    if (renderer) renderer.render(simState, rigs, fightMeta);
  }

  // ==================== PUBLIC SHELL CONTRACT ====================
  window.BSMMA_IS_IN_FIGHT_SCENE = function () { return !!active; };

  window.exitFightToMenuScene = function () {
    active = false;
    paused = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (finishHoldTimer) { clearTimeout(finishHoldTimer); finishHoldTimer = null; }
    keysDown = {};
    touchBits = 0;
    remoteGuestBits = 0;
    remoteGuestEdges = 0;
    prevGuestBits = 0;
    pendingGuestEdges = 0;
    lastSentGuestBits = -1;
    lastNetStateFrame = -1;
    pendingHostEvents = [];
    pendingGuestRenderEvents = [];
    window.stopAllFightAudio();
    hideStage();
  };

  window.startCustomFight = function (p1Char, p2Char, difficulty, venue, twoPlayer, opts) {
    opts = opts || {};
    if (!opts._skipTape && typeof window.showTaleOfTheTape === "function") {
      var runTape = function () {
        if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") {
          window.BSMMA_MENU.hideAllMenusForFight();
        }
        window.showTaleOfTheTape({ p1Char: p1Char, p2Char: p2Char, difficulty: difficulty, venue: venue, twoPlayer: twoPlayer, opts: opts }, function () {
          var nextOpts = Object.assign({}, opts, { _skipTape: true });
          window.startCustomFight(p1Char, p2Char, difficulty, venue, twoPlayer, nextOpts);
        });
      };
      if ((opts.storyMode || opts.showEventPoster) && typeof window.showFightEventPoster === "function") {
        var sb = (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.bout) || {};
        if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") window.BSMMA_MENU.hideAllMenusForFight();
        window.showFightEventPoster({
          p1Char: p1Char, p2Char: p2Char, p1Name: opts.p1NameOverride || null, p2Name: opts.p2NameOverride || sb.oppName || null,
          venue: venue, actName: sb.actName || null, boutTitle: sb.title || null,
          isTitle: !!sb.isTitle, isGoat: !!sb.isGoat, isRival: !!sb.isRival, itsTimeAudio: opts.itsTimeAudio || null
        }, runTape);
        return;
      }
      runTape();
      return;
    }

    window.exitFightToMenuScene();
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") {
      window.BSMMA_MENU.hideAllMenusForFight();
    }
    window.__FIGHT_LAUNCH_GRACE_UNTIL__ = Date.now() + 6000;
    if (!opts.storyMode) window.__STORY_FIGHT_ACTIVE__ = null;
    window.__GRAND_PRIX_FIGHT__ = opts.grandPrix || null;
    window.__EXTRA_MODE_FIGHT__ = opts.extraMode || null;

    var f1 = findFighter(p1Char, true);
    var f2 = findFighter(p2Char, false);
    var vObj = findVenue(venue);
    var ex = opts.extraMode || {};
    var isOnline = !!window.__ONLINE_FIGHT_ACTIVE__;

    var rules = {
      noKicks: !!ex.boxingMode,
      kicksOnly: !!ex.kicksOnly,
      oneShot: !!ex.oneShot,
      sparring: !!ex.sparring,
      noGrappling: !!(ex.boxingMode || ex.kickboxingMode || ex.noGrappling),
      boxingMode: !!ex.boxingMode,
      kickboxingMode: !!ex.kickboxingMode
    };

    lastFightArgs = { p1Char: p1Char, p2Char: p2Char, difficulty: difficulty, venue: venue, twoPlayer: twoPlayer, opts: opts };
    fightMeta = {
      p1Name: (opts.p1NameOverride || f1.name || "PLAYER 1").toUpperCase(),
      p2Name: (opts.p2NameOverride || ex.oppName || f2.name || "PLAYER 2").toUpperCase(),
      venueObj: vObj,
      rules: rules,
      mySide: (isOnline && window.__ONLINE_ROLE__ === "guest") ? 1 : 0
    };

    simState = NS.sim.create({
      seed: (opts.seed || (Date.now() & 0xfffffff)),
      rounds: ex.rounds || 3,
      roundSeconds: ex.sparring ? 999 : 90,
      introFrames: isOnline ? 60 : 90,
      difficulty: Number(difficulty) || 2,
      twoPlayer: !!twoPlayer || isOnline,
      aiSides: [false, !(twoPlayer || isOnline)],
      rules: rules,
      profiles: [buildProfile(f1, true, opts), buildProfile(f2, false, opts)]
    });

    postFightOpened = false;
    loadFighterRig(f1, true, 0);
    loadFighterRig(f2, false, 1);
    ensureStage();
    if (renderer) renderer.resetFx();

    active = true;
    paused = false;
    lastFrameMs = 0;
    accumMs = 0;
    rafId = requestAnimationFrame(loop);
  };

  // Dismiss any legacy loading overlay immediately once DOM is ready
  if (typeof document !== "undefined") {
    var dismissLoad = function () {
      if (typeof window.hideBsmmaLoadingScreen === "function") window.hideBsmmaLoadingScreen();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dismissLoad);
    else setTimeout(dismissLoad, 50);
  }

  // Online P2P hooks for Engine v2
  window.BSMMA_ENGINE_V2 = {
    isActive: function () { return active; },
    getState: function () { return simState; },
    onNetInput: function (mask, edge) {
      remoteGuestBits = mask | 0;
      if (edge) remoteGuestEdges |= (edge | 0);
    },
    onNetState: function (snap) {
      if (!active || !simState || !snap || window.__ONLINE_ROLE__ !== "guest") return;
      if (typeof snap.frame === "number" && snap.frame < lastNetStateFrame) return;
      lastNetStateFrame = typeof snap.frame === "number" ? snap.frame : lastNetStateFrame;
      var evs = Array.isArray(snap.events) ? snap.events.slice() : [];
      NS.sim.restore(simState, snap);
      if (evs.length) {
        simState.events = evs;
        playEventAudio(simState);
        for (var i = 0; i < evs.length; i++) pendingGuestRenderEvents.push(evs[i]);
      }
      if (simState.result && !finishHoldTimer && !postFightOpened) {
        finishHoldTimer = setTimeout(function () {
          finishHoldTimer = null;
          openPostFight();
        }, 1450);
      }
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
