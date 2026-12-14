/* BIG SHOT MMA — Full Gamepad / Controller Support (Xbox, PlayStation, Switch Pro, USB/Bluetooth)
 * Supports Menus, Fight Now, Story, Grand Prix, Online Mode, Grappling/Submissions, and 2-Controller Local 2P!
 */
(function () {
  if (window.__BSMMA_GAMEPAD_INSTALLED__) return;
  window.__BSMMA_GAMEPAD_INSTALLED__ = true;

  var KEY_DEFS = {
    37: { key: "ArrowLeft",  code: "ArrowLeft" },
    38: { key: "ArrowUp",    code: "ArrowUp" },
    39: { key: "ArrowRight", code: "ArrowRight" },
    40: { key: "ArrowDown",  code: "ArrowDown" },
    32: { key: " ",          code: "Space" },
    13: { key: "Enter",      code: "Enter" },
    27: { key: "Escape",     code: "Escape" },
    65: { key: "a",          code: "KeyA" },
    68: { key: "d",          code: "KeyD" },
    69: { key: "e",          code: "KeyE" },
    71: { key: "g",          code: "KeyG" },
    73: { key: "i",          code: "KeyI" },
    74: { key: "j",          code: "KeyJ" },
    75: { key: "k",          code: "KeyK" },
    76: { key: "l",          code: "KeyL" },
    79: { key: "o",          code: "KeyO" },
    81: { key: "q",          code: "KeyQ" },
    83: { key: "s",          code: "KeyS" },
    85: { key: "u",          code: "KeyU" },
    87: { key: "w",          code: "KeyW" },
    88: { key: "x",          code: "KeyX" },
    90: { key: "z",          code: "KeyZ" },
    191:{ key: "/",          code: "Slash" }
  };

  function dispatchSyntheticKey(type, keyCode) {
    var def = KEY_DEFS[keyCode] || { key: "", code: "" };
    try {
      var ev = new KeyboardEvent(type, {
        key: def.key,
        code: def.code,
        bubbles: true,
        cancelable: true,
        repeat: false
      });
      try { Object.defineProperty(ev, "keyCode", { get: function () { return keyCode; } }); } catch (e) {}
      try { Object.defineProperty(ev, "which",   { get: function () { return keyCode; } }); } catch (e) {}
      window.dispatchEvent(ev);
    } catch (e) {}
  }

  function isInMenuContext() {
    if (window.__FIGHT_NOW_OPEN__ || window.__ONLINE_HUB_OPEN__ || window.__STORY_CAREER_OPEN__ ||
        window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ ||
        window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__) {
      return true;
    }
    var splash = document.getElementById("screen-title-splash");
    if (splash && !splash.hidden) return true;
    var main = document.getElementById("screen-main-menu");
    if (main && !main.hidden) return true;
    var set = document.getElementById("screen-settings");
    if (set && !set.hidden) return true;
    return false;
  }

  function isLocalTwoPlayerFight() {
    if (window.__ONLINE_FIGHT_ACTIVE__) return false;
    try {
      var HX = window.$hx_classes;
      var E = HX && HX["com.stencyl.Engine"];
      if (E && E.engine && E.engine.gameAttributes && E.engine.gameAttributes.h) {
        return !!E.engine.gameAttributes.h["2player"];
      }
    } catch (e) {}
    return false;
  }

  function isGrapplingActiveNow() {
    return !!(window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.isGrapplingActive === "function" && window.BSMMA_GRAPPLING.isGrapplingActive());
  }

  // Per-pad state: held keys & repeat timers
  var padState = {};
  var prevModeKey = "";
  var toastEl = null;
  var toastTimer = null;
  var usingGamepad = false;
  var padType = "xbox"; // "xbox" | "playstation" | "nintendo"

  function detectPadType(gp) {
    if (!gp || !gp.id) return "xbox";
    var id = String(gp.id);
    if (/nintendo|pro controller|joy-con|switch|057e/i.test(id)) return "nintendo";
    if (/sony|playstation|dualsense|dualshock|wireless controller|054c/i.test(id)) return "playstation";
    return "xbox";
  }

  function setUsingGamepad(active, gp) {
    usingGamepad = !!active;
    window.__BSMMA_USING_GAMEPAD__ = usingGamepad;
    if (active && gp) padType = detectPadType(gp);
  }

  // Real physical keyboard or touch input switches prompts back from controller -> keyboard/touch
  window.addEventListener("keydown", function (e) {
    if (e && e.isTrusted) setUsingGamepad(false);
  }, true);
  window.addEventListener("pointerdown", function (e) {
    if (e && e.isTrusted && e.pointerType === "touch") setUsingGamepad(false);
  }, true);

  function showPadToast(msg, isDisconnect) {
    try {
      if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.id = "bsmma-gamepad-toast";
        toastEl.style.cssText =
          "position:fixed;left:50%;bottom:18px;transform:translateX(-50%) translateY(14px);" +
          "z-index:10060;padding:8px 18px;border-radius:6px;pointer-events:none;" +
          "font:900 13px/1.2 Calibri,'Segoe UI',sans-serif;letter-spacing:1.4px;text-transform:uppercase;" +
          "color:#ffffff;background:rgba(10,12,18,0.92);border:2px solid #e10e2d;" +
          "box-shadow:0 6px 24px rgba(0,0,0,0.65);opacity:0;transition:opacity 0.18s ease,transform 0.18s ease;";
        document.body.appendChild(toastEl);
      }
      toastEl.style.borderColor = isDisconnect ? "#64748b" : "#ffee00";
      toastEl.textContent = msg;
      toastEl.style.opacity = "1";
      toastEl.style.transform = "translateX(-50%) translateY(0)";
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        if (toastEl) {
          toastEl.style.opacity = "0";
          toastEl.style.transform = "translateX(-50%) translateY(14px)";
        }
      }, 2800);
    } catch (e) {}
  }

  function getPadSlotState(idx) {
    if (!padState[idx]) {
      padState[idx] = {
        heldKeys: {},      // keyCode -> true
        prevBtns: {},      // actionName -> bool
        navRepeat: {}      // dirKeyCode -> { nextAt }
      };
    }
    return padState[idx];
  }

  function releaseAllHeldForSlot(slot) {
    var st = padState[slot];
    if (!st) return;
    Object.keys(st.heldKeys).forEach(function (kcStr) {
      if (st.heldKeys[kcStr]) {
        st.heldKeys[kcStr] = false;
        dispatchSyntheticKey("keyup", Number(kcStr));
      }
    });
    st.navRepeat = {};
  }

  function releaseAllPads() {
    Object.keys(padState).forEach(function (k) {
      releaseAllHeldForSlot(k);
    });
  }

  function setHoldKey(st, keyCode, isDown) {
    var wasDown = !!st.heldKeys[keyCode];
    if (isDown && !wasDown) {
      st.heldKeys[keyCode] = true;
      dispatchSyntheticKey("keydown", keyCode);
    } else if (!isDown && wasDown) {
      st.heldKeys[keyCode] = false;
      dispatchSyntheticKey("keyup", keyCode);
    }
  }

  function tapEdgeKey(st, actId, isDown, keyCode) {
    var wasDown = !!st.prevBtns[actId];
    st.prevBtns[actId] = !!isDown;
    if (isDown && !wasDown) {
      dispatchSyntheticKey("keydown", keyCode);
      setTimeout(function () { dispatchSyntheticKey("keyup", keyCode); }, 45);
    }
  }

  function tapEdgeFn(st, actId, isDown, fn) {
    var wasDown = !!st.prevBtns[actId];
    st.prevBtns[actId] = !!isDown;
    if (isDown && !wasDown && typeof fn === "function") {
      try { fn(); } catch (e) {}
    }
  }

  function clickElById(id) {
    var el = document.getElementById(id);
    if (el && !el.disabled && el.offsetParent !== null) el.click();
  }

  function isVisibleId(id) {
    var el = document.getElementById(id);
    return !!(el && !el.hidden);
  }

  function cycleFightNowDiff(dir) {
    var cur = 2;
    for (var d = 1; d <= 3; d++) {
      var b = document.getElementById("btn-diff-" + d);
      if (b && b.classList.contains("active")) { cur = d; break; }
    }
    var next = ((cur - 1 + dir + 3) % 3) + 1;
    clickElById("btn-diff-" + next);
  }

  function toggleFightNowPlayers() {
    var b1 = document.getElementById("btn-mode-1p");
    if (b1 && b1.classList.contains("active")) clickElById("btn-mode-2p");
    else clickElById("btn-mode-1p");
  }

  function repeatMenuDir(st, keyCode, isDown, now) {
    if (!isDown) {
      delete st.navRepeat[keyCode];
      return;
    }
    var rec = st.navRepeat[keyCode];
    if (!rec) {
      st.navRepeat[keyCode] = { nextAt: now + 260 };
      dispatchSyntheticKey("keydown", keyCode);
      setTimeout(function () { dispatchSyntheticKey("keyup", keyCode); }, 35);
    } else if (now >= rec.nextAt) {
      rec.nextAt = now + 115;
      dispatchSyntheticKey("keydown", keyCode);
      setTimeout(function () { dispatchSyntheticKey("keyup", keyCode); }, 35);
    }
  }

  function btnPressed(gp, idx) {
    if (!gp || !gp.buttons || !gp.buttons[idx]) return false;
    var b = gp.buttons[idx];
    return !!(b.pressed || b.value > 0.45);
  }

  function axisVal(gp, idx) {
    if (!gp || !gp.axes || typeof gp.axes[idx] !== "number") return 0;
    return gp.axes[idx];
  }

  function getActiveGamepads() {
    if (!navigator.getGamepads) return [];
    var raw = navigator.getGamepads();
    var list = [];
    for (var i = 0; i < raw.length; i++) {
      if (raw[i] && raw[i].connected) list.push(raw[i]);
    }
    return list;
  }

  function pollGamepads() {
    requestAnimationFrame(pollGamepads);
    var pads = getActiveGamepads();
    if (!pads.length) return;

    var inMenu = isInMenuContext();
    var is2P = !inMenu && isLocalTwoPlayerFight();
    var inGrp = !inMenu && isGrapplingActiveNow();
    var modeKey = inMenu ? "menu" : (is2P ? "2p" : "1p") + (inGrp ? ":grp" : "");
    if (prevModeKey && prevModeKey !== modeKey) {
      releaseAllPads();
    }
    prevModeKey = modeKey;

    var now = Date.now();
    var maxPads = is2P ? Math.min(2, pads.length) : 1;

    for (var slot = 0; slot < maxPads; slot++) {
      var gp = pads[slot];
      var st = getPadSlotState(slot);
      var ax = axisVal(gp, 0);
      var ay = axisVal(gp, 1);

      var dUp    = btnPressed(gp, 12) || ay < -0.52;
      var dDown  = btnPressed(gp, 13) || ay > 0.52;
      var dLeft  = btnPressed(gp, 14) || ax < -0.52;
      var dRight = btnPressed(gp, 15) || ax > 0.52;

      var bA     = btnPressed(gp, 0);  // Xbox A / PS Cross
      var bB     = btnPressed(gp, 1);  // Xbox B / PS Circle
      var bX     = btnPressed(gp, 2);  // Xbox X / PS Square
      var bY     = btnPressed(gp, 3);  // Xbox Y / PS Triangle
      var bLB    = btnPressed(gp, 4);  // LB / L1
      var bRB    = btnPressed(gp, 5);  // RB / R1
      var bLT    = btnPressed(gp, 6);  // LT / L2
      var bRT    = btnPressed(gp, 7);  // RT / R2
      var bStart = btnPressed(gp, 9);  // Start / Options
      var bL3    = btnPressed(gp, 10); // L3 click
      var bDUp   = btnPressed(gp, 12); // D-Pad Up (Takedown/Submit in fight)

      if (bA || bB || bX || bY || bLB || bRB || bLT || bRT || bStart || bL3 || dUp || dDown || dLeft || dRight) {
        if (!usingGamepad) setUsingGamepad(true, gp);
        else padType = detectPadType(gp);
      }

      if (inMenu) {
        var isNin = (padType === "nintendo");
        var mConfirm = isNin ? bB : bA; // Nintendo: physical A (right, btn 1) confirms; B (bottom, btn 0) goes back
        var mBack    = isNin ? bA : bB;
        repeatMenuDir(st, 38, dUp, now);
        repeatMenuDir(st, 40, dDown, now);
        repeatMenuDir(st, 37, dLeft, now);
        repeatMenuDir(st, 39, dRight, now);
        tapEdgeKey(st, "m_a", mConfirm, 13);
        tapEdgeKey(st, "m_b", mBack, 27);
        tapEdgeKey(st, "m_start", bStart, 13);

        // Fight Now, Online Room & Post-Fight Stats controller shortcuts!
        if (window.__POST_FIGHT_STATS_OPEN__) {
          tapEdgeFn(st, "m_pf_y", bY, function () { clickElById("tot-rematch-btn"); });
          tapEdgeFn(st, "m_pf_x", bX, function () { clickElById("tot-judge-btn"); });
        } else if (isVisibleId("screen-fight-now")) {
          tapEdgeFn(st, "m_fn_lb", bLB, function () { clickElById("btn-venue-prev"); });
          tapEdgeFn(st, "m_fn_rb", bRB, function () { clickElById("btn-venue-next"); });
          tapEdgeFn(st, "m_fn_lt", bLT, function () { cycleFightNowDiff(-1); });
          tapEdgeFn(st, "m_fn_rt", bRT, function () { cycleFightNowDiff(1); });
          tapEdgeFn(st, "m_fn_x",  bX,  function () { clickElById("btn-random"); });
          tapEdgeFn(st, "m_fn_y",  bY,  function () { toggleFightNowPlayers(); });
        } else if (isVisibleId("screen-online-room")) {
          tapEdgeFn(st, "m_ol_lb", bLB, function () { clickElById("btn-ol-venue-prev"); });
          tapEdgeFn(st, "m_ol_rb", bRB, function () { clickElById("btn-ol-venue-next"); });
          tapEdgeFn(st, "m_ol_y",  bY,  function () { clickElById("btn-ol-rules"); });
        }
        continue;
      }

      if (!is2P) {
        // ===== 1P vs CPU & ONLINE MODE (Host or Guest) =====
        if (inGrp) {
          // Grappling: Left Stick / D-Pad Left & Right hold for Submission Wheel; X/Y ground punches; LB/LT block; A escape/sprawl/deny; D-Up/L3 submit/drive
          setHoldKey(st, 37, dLeft);
          setHoldKey(st, 39, dRight);
          setHoldKey(st, 90, bLB || bLT);
          tapEdgeKey(st, "g_x", bX, 37);
          tapEdgeKey(st, "g_y", bY, 39);
          tapEdgeKey(st, "g_a", bA, 32);
          tapEdgeKey(st, "g_td", bDUp || bL3 || bB, 71);
        } else {
          // Standing 1P / Online:
          // X = Jab (ArrowRight), Y = Cross (ArrowLeft), B = Uppercut (X), LB/LT = Hold Block (Z)
          // RB = High Kick (ArrowUp), RT = Low Kick (ArrowDown), A = Get-Up Mash (Space), D-Pad Up / L3 = Takedown (G)
          setHoldKey(st, 90, bLB || bLT);
          tapEdgeKey(st, "f_jab",   bX, 39);
          tapEdgeKey(st, "f_cross", bY, 37);
          tapEdgeKey(st, "f_upper", bB, 88);
          tapEdgeKey(st, "f_hk",    bRB, 38);
          tapEdgeKey(st, "f_lk",    bRT, 40);
          tapEdgeKey(st, "f_getup", bA, 32);
          tapEdgeKey(st, "f_td",    bDUp || bL3, 71);
        }
        tapEdgeKey(st, "f_start", bStart, 27);
      } else if (slot === 0) {
        // ===== 2P LOCAL — CONTROLLER 1 (PLAYER 1: D/E/Q/A/W/S + Space + G) =====
        if (inGrp) {
          setHoldKey(st, 65, dLeft);
          setHoldKey(st, 68, dRight);
          setHoldKey(st, 90, bLB || bLT);
          tapEdgeKey(st, "p1_gx", bX, 65);
          tapEdgeKey(st, "p1_gy", bY, 68);
          tapEdgeKey(st, "p1_ga", bA, 32);
          tapEdgeKey(st, "p1_gtd", bDUp || bL3 || bB, 71);
        } else {
          setHoldKey(st, 65, bLB || bLT);
          tapEdgeKey(st, "p1_jab",   bX, 68);
          tapEdgeKey(st, "p1_cross", bY, 69);
          tapEdgeKey(st, "p1_upper", bB, 81);
          tapEdgeKey(st, "p1_hk",    bRB, 87);
          tapEdgeKey(st, "p1_lk",    bRT, 83);
          tapEdgeKey(st, "p1_getup", bA, 32);
          tapEdgeKey(st, "p1_td",    bDUp || bL3, 71);
        }
      } else if (slot === 1) {
        // ===== 2P LOCAL — CONTROLLER 2 (PLAYER 2: J/U/O/L/I/K + Enter + /) =====
        if (inGrp) {
          setHoldKey(st, 37, dLeft);
          setHoldKey(st, 39, dRight);
          setHoldKey(st, 76, bLB || bLT);
          tapEdgeKey(st, "p2_gx", bX, 74);
          tapEdgeKey(st, "p2_gy", bY, 75);
          tapEdgeKey(st, "p2_ga", bA, 13);
          tapEdgeKey(st, "p2_gtd", bDUp || bL3 || bB, 76);
        } else {
          setHoldKey(st, 76, bLB || bLT);
          tapEdgeKey(st, "p2_jab",   bX, 74);
          tapEdgeKey(st, "p2_cross", bY, 85);
          tapEdgeKey(st, "p2_upper", bB, 79);
          tapEdgeKey(st, "p2_hk",    bRB, 73);
          tapEdgeKey(st, "p2_lk",    bRT, 75);
          tapEdgeKey(st, "p2_getup", bA, 13);
          tapEdgeKey(st, "p2_td",    bDUp || bL3, 191);
        }
      }
    }
  }

  window.addEventListener("gamepadconnected", function (e) {
    var pads = getActiveGamepads();
    var num = Math.max(1, pads.length);
    setUsingGamepad(true, e.gamepad || pads[0]);
    var label = (e.gamepad && e.gamepad.id) ? String(e.gamepad.id).slice(0, 26) : "GAMEPAD";
    showPadToast("CONTROLLER CONNECTED (P" + num + ") • " + label, false);
  });

  window.addEventListener("gamepaddisconnected", function (e) {
    releaseAllPads();
    if (!getActiveGamepads().length) setUsingGamepad(false);
    showPadToast("CONTROLLER DISCONNECTED", true);
  });

  window.addEventListener("blur", function () {
    releaseAllPads();
  });

  window.BSMMA_GAMEPAD = {
    getConnectedCount: function () { return getActiveGamepads().length; },
    isActive: function () { return !!usingGamepad && getActiveGamepads().length > 0; },
    getPadType: function () { return padType; },
    isPlayStation: function () { return padType === "playstation"; },
    isNintendo: function () { return padType === "nintendo"; },
    btnLabel: function (kind) {
      if (padType === "nintendo") {
        if (kind === "confirm") return "B";
        if (kind === "drive")   return "A / D-UP";
        if (kind === "sub")     return "A / L3";
        if (kind === "block")   return "L / ZL";
        if (kind === "punches") return "Y / X";
        if (kind === "hk")      return "R";
        if (kind === "lk")      return "ZR";
        return "B";
      }
      var ps = (padType === "playstation");
      if (kind === "confirm") return ps ? "X" : "A";
      if (kind === "drive")   return ps ? "O / D-UP" : "B / D-UP";
      if (kind === "sub")     return ps ? "O / L3" : "B / L3";
      if (kind === "block")   return ps ? "L1 / L2" : "LB / LT";
      if (kind === "punches") return ps ? "SQ / TRI" : "X / Y";
      if (kind === "hk")      return ps ? "R1" : "RB";
      if (kind === "lk")      return ps ? "R2" : "RT";
      return ps ? "X" : "A";
    },
    rumble: function (padIdx, strong, weak, durationMs) {
      try {
        var pads = getActiveGamepads();
        var gp = pads[padIdx || 0];
        if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === "function") {
          gp.vibrationActuator.playEffect("dual-rumble", {
            startDelay: 0,
            duration: Math.max(40, Math.min(400, durationMs || 120)),
            weakMagnitude: Math.max(0, Math.min(1, weak != null ? weak : 0.4)),
            strongMagnitude: Math.max(0, Math.min(1, strong != null ? strong : 0.7))
          });
        }
      } catch (e) {}
    }
  };

  requestAnimationFrame(pollGamepads);
})();
