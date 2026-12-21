/* =========================================================================
   BIG SHOT MMA — TRAINING LAB CPU MODE PILL (16-BIT TEAL PIXEL PILL)
   Matches the exact 16-bit pixel-art style of the Training Lab telemetry
   pill (#061922 fill, #000 outer border, #14b8a6 inner trim, #2dd4bf text)
   and anchors cleanly directly ABOVE it on #noncontent canvas so they
   never overlap!
   ========================================================================= */
(function () {
  "use strict";

  var MODES = [
    { id: "free",     label: "FREE" },
    { id: "idle",     label: "IDLE" },
    { id: "block",    label: "BLOCK" },
    { id: "counter",  label: "COUNTER" },
    { id: "grappler", label: "GRAPPLE" }
  ];

  var hudEl = null;
  window.__PRACTICE_CPU_MODE__ = "free";

  function isPracticeActive() {
    var ex = window.__EXTRA_MODE_FIGHT__;
    if (!ex || !ex.sparring) return false;
    if (window.__POST_FIGHT_STATS_OPEN__ || window.__TALE_OF_TAPE_OPEN__) return false;
    if (typeof window.BSMMA_IS_IN_FIGHT_SCENE === "function" && !window.BSMMA_IS_IN_FIGHT_SCENE()) return false;
    return true;
  }

  function positionAboveStatsPill() {
    if (!hudEl) return;
    var target = document.querySelector("#noncontent canvas") || document.getElementById("noncontent");
    if (!target) return;
    var r = target.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return;
    // Stats pill in combat-core.js sits at lx=6, ly=sh-19 (height=15, bottom margin=4) on 600x338 canvas.
    // Place our 16-bit CPU mode pill directly above it with a crisp 4px gap!
    var leftPx = Math.round(r.left + r.width * (6 / 600));
    var bottomPx = Math.round((window.innerHeight - r.bottom) + r.height * (23 / 338));
    hudEl.style.left = leftPx + "px";
    hudEl.style.bottom = bottomPx + "px";
  }

  function ensureHud() {
    if (hudEl) return hudEl;
    var el = document.createElement("div");
    el.id = "bsmma-practice-hud";
    el.style.cssText = [
      "position:fixed;left:12px;bottom:56px;z-index:8400;display:none;",
      "background:#061922;border:2px solid #000000;border-radius:4px;",
      "box-shadow:inset 0 0 0 2px #14b8a6, 0 3px 0 rgba(0,0,0,0.85);",
      "padding:4px 7px;color:#2dd4bf;user-select:none;image-rendering:pixelated;",
      "font-family:'Courier New',ui-monospace,monospace;align-items:center;gap:5px;flex-wrap:wrap;"
    ].join("");

    var btnsHtml = MODES.map(function (m) {
      return '<button type="button" data-pmode="' + m.id + '" style="' +
        'appearance:none;background:#0a2532;color:#2dd4bf;border:1px solid #0f5f5a;' +
        'border-radius:2px;padding:2px 6px;font-family:inherit;font-size:10px;font-weight:900;' +
        'letter-spacing:0.06em;cursor:pointer;line-height:1.15;text-shadow:1px 1px 0 #000;' +
      '">' + m.label + '</button>';
    }).join("");

    el.innerHTML =
      '<span style="font-size:10px;font-weight:900;letter-spacing:0.08em;color:#2dd4bf;text-shadow:1px 1px 0 #000;margin-right:2px;">CPU |</span>' +
      btnsHtml +
      '<button id="prac-reset-hp" type="button" style="' +
        'appearance:none;background:#0c2b3a;color:#ffee00;border:1px solid #14b8a6;' +
        'border-radius:2px;padding:2px 6px;font-family:inherit;font-size:10px;font-weight:900;' +
        'letter-spacing:0.06em;cursor:pointer;line-height:1.15;text-shadow:1px 1px 0 #000;margin-left:2px;' +
      '">RST HP</button>';

    document.body.appendChild(el);
    hudEl = el;

    el.querySelectorAll("[data-pmode]").forEach(function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        setMode(b.getAttribute("data-pmode"));
        if (typeof window.focusGameCanvas === "function") window.focusGameCanvas();
      };
    });
    el.querySelector("#prac-reset-hp").onclick = function (ev) {
      ev.stopPropagation();
      try {
        var HX = window.__SB_HX__;
        var Eng = HX && HX["com.stencyl.Engine"];
        if (Eng && Eng.engine && Eng.engine.gameAttributes && Eng.engine.gameAttributes.h) {
          var h = Eng.engine.gameAttributes.h;
          h.P1HP = Number(h.P1MaxHP || 75);
          h.P2HP = Number(h.P2MaxHP || 80);
          h.P1Stun = false;
          h.P2Stuned = false;
        }
      } catch (e) {}
      if (typeof window.focusGameCanvas === "function") window.focusGameCanvas();
    };

    refreshModeButtons();
    return el;
  }

  function refreshModeButtons() {
    if (!hudEl) return;
    var cur = window.__PRACTICE_CPU_MODE__ || "free";
    hudEl.querySelectorAll("[data-pmode]").forEach(function (b) {
      var active = (b.getAttribute("data-pmode") === cur);
      b.style.background = active ? "#14b8a6" : "#0a2532";
      b.style.color = active ? "#041218" : "#2dd4bf";
      b.style.borderColor = active ? "#5eead4" : "#0f5f5a";
      b.style.textShadow = active ? "none" : "1px 1px 0 #000";
    });
  }

  function setMode(modeId) {
    window.__PRACTICE_CPU_MODE__ = modeId || "free";
    refreshModeButtons();
  }

  function sync() {
    var show = isPracticeActive();
    if (!show) {
      if (hudEl) hudEl.style.display = "none";
      return;
    }
    ensureHud();
    positionAboveStatsPill();
    hudEl.style.display = "flex";
  }

  window.addEventListener("resize", positionAboveStatsPill);
  setInterval(sync, 250);

  window.BSMMA_PRACTICE = {
    setMode: setMode,
    getMode: function () { return window.__PRACTICE_CPU_MODE__ || "free"; },
    recordHit: function () {},
    sync: sync
  };
})();
