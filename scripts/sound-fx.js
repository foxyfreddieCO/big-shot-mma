/* =========================================================================
   BIG SHOT MMA — MENU & CINEMATIC SOUND DESIGN ENGINE (Web Audio API)
   - Crisp EA Sports UFC x Arcade Menu SFX (nav tick, confirm thud, back, fight launch)
   - Cinematic Event Poster Reveal & Zoom-to-White Rising Whoosh + Flash Impact
   - 100% offline-compatible (works on both http:// and double-click file://)
   - Respects global mute state & unlocks automatically on first user gesture
   ========================================================================= */
(function () {
  "use strict";

  var ctx = null;
  var noiseBuf = null;
  var lastNavMs = 0;
  var lastHoverEl = null;

  function isMuted() {
    if (window.__BSMMA_MUTED__) return true;
    try {
      if (window.Howler && window.Howler._muted) return true;
    } catch (e) {}
    return false;
  }

  function getCtx() {
    if (isMuted()) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function getNoiseBuffer(c) {
    if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
    var len = Math.floor(c.sampleRate * 1.5);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuf = buf;
    return buf;
  }

  // Unlock AudioContext on first interaction
  ["pointerdown", "keydown", "touchstart"].forEach(function (evName) {
    window.addEventListener(evName, function () {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!ctx) ctx = new AC();
        if (ctx.state === "suspended") ctx.resume().catch(function () {});
      } catch (e) {}
    }, { passive: true });
  });

  // 1. Crisp EA UFC-style Menu Navigation Tick
  function playNav() {
    var now = Date.now();
    if (now - lastNavMs < 55) return;
    lastNavMs = now;
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime;

    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.042);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);

    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.052);
  }

  // 2. Punchy Arcade/UFC Confirm Select
  function playSelect() {
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime;

    // Low tactile thud
    var sub = c.createOscillator();
    var sg = c.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(165, t);
    sub.frequency.exponentialRampToValueAtTime(58, t + 0.09);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.22, t + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
    sub.connect(sg);
    sg.connect(c.destination);
    sub.start(t);
    sub.stop(t + 0.11);

    // Crisp upper metallic snap
    var hi = c.createOscillator();
    var hg = c.createGain();
    hi.type = "triangle";
    hi.frequency.setValueAtTime(640, t);
    hi.frequency.exponentialRampToValueAtTime(1060, t + 0.075);
    hg.gain.setValueAtTime(0.001, t);
    hg.gain.linearRampToValueAtTime(0.10, t + 0.006);
    hg.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    hi.connect(hg);
    hg.connect(c.destination);
    hi.start(t);
    hi.stop(t + 0.09);
  }

  // 3. Clean Descending Back / Cancel Click
  function playBack() {
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime;

    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.085);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.13, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.10);
  }

  // 4. Heavy Arena Slam on FIGHT Launch
  function playFightStart() {
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime;

    // Deep arena sub boom
    var sub = c.createOscillator();
    var sg = c.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(135, t);
    sub.frequency.exponentialRampToValueAtTime(36, t + 0.36);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.34, t + 0.015);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.40);
    sub.connect(sg);
    sg.connect(c.destination);
    sub.start(t);
    sub.stop(t + 0.42);

    // Filtered metallic impact burst
    var src = c.createBufferSource();
    src.buffer = getNoiseBuffer(c);
    var filt = c.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(1200, t);
    filt.frequency.exponentialRampToValueAtTime(260, t + 0.24);
    filt.Q.value = 1.6;
    var ng = c.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.22, t + 0.012);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(c.destination);
    src.start(t);
    src.stop(t + 0.30);
  }

  // 5. Event Poster Reveal Swell
  function playPosterReveal() {
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime;

    var sub = c.createOscillator();
    var sg = c.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(92, t);
    sub.frequency.exponentialRampToValueAtTime(44, t + 0.55);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.26, t + 0.04);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    sub.connect(sg);
    sg.connect(c.destination);
    sub.start(t);
    sub.stop(t + 0.65);

    var shimmer = c.createBufferSource();
    shimmer.buffer = getNoiseBuffer(c);
    var filt = c.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(520, t);
    filt.frequency.exponentialRampToValueAtTime(1600, t + 0.32);
    var ng = c.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.09, t + 0.14);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
    shimmer.connect(filt);
    filt.connect(ng);
    ng.connect(c.destination);
    shimmer.start(t);
    shimmer.stop(t + 0.55);
  }

  // 6. Signature Poster Zoom-In + Full-Screen White Flash Whoosh & Peak Impact!
  function playPosterZoom() {
    var c = getCtx();
    if (!c) return;
    var t = c.currentTime;

    // A) Cinematic rising air/whoosh sweep (0.0s -> 0.68s)
    var whoosh = c.createBufferSource();
    whoosh.buffer = getNoiseBuffer(c);
    var wf = c.createBiquadFilter();
    wf.type = "bandpass";
    wf.frequency.setValueAtTime(220, t);
    wf.frequency.exponentialRampToValueAtTime(3400, t + 0.64);
    wf.Q.value = 1.9;
    var wg = c.createGain();
    wg.gain.setValueAtTime(0.001, t);
    wg.gain.linearRampToValueAtTime(0.10, t + 0.22);
    wg.gain.exponentialRampToValueAtTime(0.32, t + 0.63);
    wg.gain.exponentialRampToValueAtTime(0.001, t + 0.88);
    whoosh.connect(wf);
    wf.connect(wg);
    wg.connect(c.destination);
    whoosh.start(t);
    whoosh.stop(t + 0.92);

    // B) Tonal zoom riser (150Hz -> 680Hz)
    var riser = c.createOscillator();
    var rg = c.createGain();
    riser.type = "sawtooth";
    var rf = c.createBiquadFilter();
    rf.type = "lowpass";
    rf.frequency.setValueAtTime(420, t);
    rf.frequency.exponentialRampToValueAtTime(2600, t + 0.64);
    riser.frequency.setValueAtTime(140, t);
    riser.frequency.exponentialRampToValueAtTime(660, t + 0.64);
    rg.gain.setValueAtTime(0.001, t);
    rg.gain.linearRampToValueAtTime(0.11, t + 0.45);
    rg.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
    riser.connect(rf);
    rf.connect(rg);
    rg.connect(c.destination);
    riser.start(t);
    riser.stop(t + 0.74);

    // C) Peak White-Flash Impact Boom right at t + 0.63s!
    var hitT = t + 0.63;
    var boom = c.createOscillator();
    var bg = c.createGain();
    boom.type = "sine";
    boom.frequency.setValueAtTime(128, hitT);
    boom.frequency.exponentialRampToValueAtTime(34, hitT + 0.46);
    bg.gain.setValueAtTime(0.001, hitT);
    bg.gain.linearRampToValueAtTime(0.34, hitT + 0.015);
    bg.gain.exponentialRampToValueAtTime(0.001, hitT + 0.50);
    boom.connect(bg);
    bg.connect(c.destination);
    boom.start(hitT);
    boom.stop(hitT + 0.52);
  }

  // ---- Auto-Wire Crisp Menu SFX Across All Menus (Zero Boilerplate!) ----
  var NAV_SELECTOR = ".mm-item, .sm-magma-bar, .set-magma-item, .modes-magma-item, .fn-portrait-tile, .sm-mini-tab, .caf-tab-btn, .caf-swatch, .caf-arch-item, .sm-arrow-btn, .fn-venue-arrow";
  var BTN_SELECTOR = "button, .fn-pill-btn, .fn-fight-btn, .mm-item, .sm-magma-bar, .set-magma-item, .modes-magma-item, .fn-portrait-tile, .sm-mini-tab, .caf-tab-btn, .caf-swatch, .caf-arch-item";

  document.addEventListener("pointerover", function (ev) {
    var target = ev.target && ev.target.closest ? ev.target.closest(NAV_SELECTOR) : null;
    if (!target || target === lastHoverEl || target.disabled) return;
    lastHoverEl = target;
    playNav();
  }, true);

  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest(BTN_SELECTOR) : null;
    if (!btn || btn.disabled) return;
    var id = String(btn.id || "").toLowerCase();
    var cls = String(btn.className || "").toLowerCase();
    if (cls.indexOf("fn-back-btn") !== -1 || id.indexOf("back") !== -1 || id.indexOf("del") !== -1) {
      playBack();
    } else if (id === "sm-btn-launch-fight" || (id === "btn-start-fight" && btn.getAttribute("aria-label") === "FIGHT")) {
      playFightStart();
    } else if (cls.indexOf("fn-portrait-tile") !== -1 || cls.indexOf("sm-arrow-btn") !== -1 || cls.indexOf("fn-venue-arrow") !== -1 || cls.indexOf("caf-swatch") !== -1) {
      playNav();
    } else {
      playSelect();
    }
  }, true);

  document.addEventListener("keydown", function (ev) {
    // Only play keyboard nav SFX when a menu overlay is active (not mid-fight!)
    var canvasActive = !!(document.getElementById("screen-main-menu") && document.getElementById("screen-main-menu").hidden &&
      document.getElementById("screen-fight-now") && document.getElementById("screen-fight-now").hidden &&
      document.getElementById("screen-settings") && document.getElementById("screen-settings").hidden &&
      document.getElementById("screen-modes") && document.getElementById("screen-modes").hidden &&
      document.getElementById("screen-grand-prix") && document.getElementById("screen-grand-prix").hidden &&
      !window.__STORY_CAREER_OPEN__ && !window.__CAF_STUDIO_OPEN__);
    if (canvasActive) return;

    if (ev.key === "ArrowUp" || ev.key === "ArrowDown" || ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
      playNav();
    } else if (ev.key === "Escape") {
      playBack();
    } else if (ev.key === "Enter") {
      playSelect();
    }
  }, true);

  window.BSMMA_SFX = {
    playNav: playNav,
    playSelect: playSelect,
    playBack: playBack,
    playFightStart: playFightStart,
    playPosterReveal: playPosterReveal,
    playPosterZoom: playPosterZoom
  };
})();
