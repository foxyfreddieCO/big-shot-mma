/* =========================================================================
   BIG SHOT MMA — CINEMATIC FIGHT EVENT POSTER INTRO
   Shows a venue-themed vertical fight poster with BOTH fighters & names,
   then zooms in smoothly while fading to full-screen solid white, mounts
   Tale of the Tape underneath, and fades the white away to reveal it!
   ========================================================================= */
(function () {
  "use strict";

  var POSTER_THEMES = {
    streetbeefs: { bg: "./assets/posters/poster_streetbeefs.jpg", promo: "STREETBEEFS BACKYARD",   event: "SATAN'S BACKYARD", accent: "#f97316", glow: "rgba(249, 115, 22, 0.62)" },
    vegas:       { bg: "./assets/posters/poster_vegas.jpg",       promo: "LAS VEGAS FIGHT NIGHT",  event: "VEGAS ROOFTOP",    accent: "#ec4899", glow: "rgba(236, 72, 153, 0.58)" },
    tokyo:       { bg: "./assets/posters/poster_tokyo.jpg",       promo: "JAPAN FIGHT NIGHT",      event: "TOKYO ARENA",      accent: "#38bdf8", glow: "rgba(56, 189, 248, 0.58)" },
    tuf:         { bg: "./assets/posters/poster_tuf.jpg",         promo: "THE ULTIMATE FIGHTER",   event: "UFC APEX",         accent: "#ef4444", glow: "rgba(239, 68, 68, 0.62)" },
    ufc:         { bg: "./assets/posters/poster_ufc.jpg",         promo: "UFC PAY-PER-VIEW",       event: "MAIN EVENT",       accent: "#e10e2d", glow: "rgba(225, 14, 45, 0.62)" },
    whitehouse:  { bg: "./assets/posters/poster_whitehouse.jpg",  promo: "HISTORIC SUPERFIGHT",    event: "WHITE HOUSE",      accent: "#3b82f6", glow: "rgba(59, 130, 246, 0.62)" },
    pride:       { bg: "./assets/posters/poster_pride.jpg",       promo: "PRIDE FIGHTING",         event: "SUPERFIGHT",       accent: "#2563eb", glow: "rgba(37, 99, 235, 0.65)" },
    colosseum:   { bg: "./assets/posters/poster_colosseum.jpg",   promo: "G.O.A.T. CHAMPIONSHIP",  event: "THE COLOSSEUM",    accent: "#facc15", glow: "rgba(250, 204, 21, 0.62)" }
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureOverlay() {
    var el = document.getElementById("bsmma-event-poster-overlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "bsmma-event-poster-overlay";
      document.body.appendChild(el);
    }
    var wf = document.getElementById("bsmma-white-flash");
    if (!wf) {
      wf = document.createElement("div");
      wf.id = "bsmma-white-flash";
      document.body.appendChild(wf);
    }
    return { overlay: el, whiteFlash: wf };
  }

  function scalePosterStage(stageEl) {
    if (!stageEl) return;
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    var scale, lw, lh;
    if (vw / vh >= 1280 / 720) {
      scale = vh / 720;
      lw = Math.ceil(vw / scale);
      lh = 720;
    } else {
      scale = vw / 1280;
      lw = 1280;
      lh = Math.ceil(vh / scale);
    }
    stageEl.style.width = lw + "px";
    stageEl.style.height = lh + "px";
    stageEl.style.transform = "scale(" + scale.toFixed(5) + ")";
  }

  function findFighterObj(engineId, isP1) {
    var idNum = Number(engineId);
    if (idNum >= 900 && window.__CUSTOM_FIGHTERS__) {
      var cr = Array.isArray(window.__CUSTOM_FIGHTERS__.custom) ? window.__CUSTOM_FIGHTERS__.custom : (window.__CUSTOM_FIGHTERS__.roster || []);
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

  function findVenueName(venueId) {
    var vs = (window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.venues)) ? window.BSMMA_REGISTRY.venues : [];
    for (var i = 0; i < vs.length; i++) {
      if (vs[i].id === venueId) return vs[i].name;
    }
    return String(venueId || "UFC OCTAGON").toUpperCase();
  }

  /**
   * Show the cinematic vertical fight event poster, then zoom-in + fade to full white,
   * invoke `onPeakWhite()` (which mounts Tale of the Tape underneath), and smoothly fade
   * the white screen away to reveal Tale of the Tape!
   */
  function showFightEventPoster(cfg, onPeakWhite) {
    cfg = cfg || {};
    var dom = ensureOverlay();
    var overlay = dom.overlay;
    var whiteFlash = dom.whiteFlash;

    var venueKey = String(cfg.venue || "ufc").toLowerCase();
    var theme = POSTER_THEMES[venueKey] || POSTER_THEMES.ufc;
    var accent = cfg.isTitle ? "#facc15" : theme.accent;
    var glow = cfg.isTitle ? "rgba(250, 204, 21, 0.72)" : theme.glow;

    var f1 = findFighterObj(cfg.p1Char, true);
    var f2 = findFighterObj(cfg.p2Char, false);
    var p1Name = String(cfg.p1Name || (f1 && f1.name) || "FIGHTER 1").toUpperCase();
    var p2Name = String(cfg.p2Name || (f2 && f2.name) || "FIGHTER 2").toUpperCase();
    var boutTag = cfg.isGoat
      ? "UNDISPUTED G.O.A.T. FINALE"
      : (cfg.isTitle
        ? "UNDISPUTED CHAMPIONSHIP BOUT"
        : (cfg.isRival ? "BAD BLOOD RIVALRY MAIN EVENT" : (cfg.boutTitle || "OFFICIAL MAIN EVENT")));
    var promoLabel = cfg.promoLabel || (cfg.actName ? cfg.actName : theme.promo);
    var eventTitle = cfg.eventTitle || theme.event;
    var venueName = findVenueName(venueKey);

    overlay.innerHTML =
      '<div id="ep-stage" class="ep-stage" style="--ep-accent:' + accent + ';--ep-glow:' + glow + ';">' +
        '<div class="ep-ambient-bg" style="background-image:url(\'' + esc(theme.bg) + '\');"></div>' +
        '<div class="ep-ambient-vignette"></div>' +
        '<div id="ep-poster-card" class="ep-poster-card" style="background-image:url(\'' + esc(theme.bg) + '\');">' +
          '<div class="ep-top-grad"></div>' +
          '<div class="ep-header">' +
            '<div class="ep-promo-pill">' + esc(promoLabel) + '</div>' +
            '<span id="ep-event-px" class="ep-event-px"></span>' +
            '<div class="ep-header-rule"></div>' +
          '</div>' +
          '<div class="ep-fighters-layer">' +
            '<div class="ep-fighter-slot p1"><img id="ep-p1-img" alt=""></div>' +
            '<div class="ep-fighter-slot p2"><img id="ep-p2-img" alt=""></div>' +
            '<img class="ep-vs-badge" src="./assets/UI/vs_badge.png" alt="VS">' +
          '</div>' +
          '<div class="ep-bottom-grad"></div>' +
          '<div class="ep-billing">' +
            '<div class="ep-bout-tag">' + esc(boutTag) + '</div>' +
            '<div class="ep-names-stack">' +
              '<div class="ep-name-line">' + esc(p1Name) + '</div>' +
              '<div class="ep-vs-word">VS</div>' +
              '<div class="ep-name-line">' + esc(p2Name) + '</div>' +
            '</div>' +
            '<div class="ep-venue-footer">' + esc(venueName) + ' • LIVE PPV</div>' +
          '</div>' +
        '</div>' +
        '<div class="ep-skip-hint">PRESS ENTER OR CLICK TO CONTINUE</div>' +
      '</div>';

    var stageEl = overlay.querySelector("#ep-stage");
    var cardEl = overlay.querySelector("#ep-poster-card");
    scalePosterStage(stageEl);

    var resizeHandler = function () { scalePosterStage(stageEl); };
    window.addEventListener("resize", resizeHandler);

    // Render 16-bit pixel title on poster header
    if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
      window.BSMMA_FONT.render(overlay.querySelector("#ep-event-px"), eventTitle, {
        color: "#ffffff",
        scale: 1.35,
        outline: false,
        shadow: true,
        letterSpacing: 1
      });
    }

    // Render BOTH facing-off fighters cleanly inside the poster (including CAF custom fighters!)
    var p1Img = overlay.querySelector("#ep-p1-img");
    var p2Img = overlay.querySelector("#ep-p2-img");
    if (window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.renderFighterFaceOff === "function") {
      if (p1Img && f1) window.BSMMA_RENDERER.renderFighterFaceOff(p1Img, f1, true);
      if (p2Img && f2) window.BSMMA_RENDERER.renderFighterFaceOff(p2Img, f2, false);
    }

    // Reset white flash & show poster overlay
    var itsTimeAudio = cfg.itsTimeAudio || null;
    whiteFlash.style.transition = "none";
    whiteFlash.style.opacity = "0";
    overlay.style.display = "flex";
    void overlay.offsetWidth;
    overlay.classList.add("visible");
    if (!itsTimeAudio && window.BSMMA_SFX && typeof window.BSMMA_SFX.playPosterReveal === "function") {
      window.BSMMA_SFX.playPosterReveal();
    }

    var zoomStarted = false;
    var autoTimer = null;

    function stopIntroAudio() {
      if (itsTimeAudio) {
        try {
          itsTimeAudio.onended = null;
          itsTimeAudio.onerror = null;
          if (!itsTimeAudio.ended) {
            itsTimeAudio.pause();
            itsTimeAudio.currentTime = 0;
          }
        } catch (e) {}
        itsTimeAudio = null;
      }
    }

    function cleanupListeners() {
      window.removeEventListener("resize", resizeHandler);
      window.removeEventListener("keydown", onKey);
      overlay.onclick = null;
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    }

    function startZoomToWhite() {
      if (zoomStarted) return;
      zoomStarted = true;
      cleanupListeners();
      stopIntroAudio();

      // Step 1: Dramatic zoom-in on the poster + simultaneous fade to 100% solid white + rising zoom SFX!
      if (window.BSMMA_SFX && typeof window.BSMMA_SFX.playPosterZoom === "function") {
        window.BSMMA_SFX.playPosterZoom();
      }
      if (cardEl) {
        cardEl.classList.remove("breathing");
        cardEl.classList.remove("breathing-long");
        cardEl.classList.add("zooming");
      }
      whiteFlash.style.transition = "opacity 0.62s cubic-bezier(0.55, 0, 0.9, 0.45)";
      requestAnimationFrame(function () {
        whiteFlash.style.opacity = "1";
      });

      // Step 2: At peak full-screen solid white (650ms), hide poster & mount Tale of the Tape underneath!
      setTimeout(function () {
        overlay.classList.remove("visible");
        overlay.style.display = "none";
        overlay.innerHTML = "";

        if (typeof onPeakWhite === "function") {
          onPeakWhite();
        }

        // Step 3: Hold pure white briefly (160ms) so Tale of the Tape paints completely, then fade white away!
        setTimeout(function () {
          whiteFlash.style.transition = "opacity 0.58s ease-out";
          whiteFlash.style.opacity = "0";
        }, 160);
      }, 650);
    }

    function onKey(ev) {
      if (ev.key === "Enter" || ev.key === " " || ev.key === "Escape") {
        ev.preventDefault();
        startZoomToWhite();
      }
    }

    // Entrance pop -> slow dramatic breathe -> automatic zoom-to-white
    requestAnimationFrame(function () {
      if (cardEl) cardEl.classList.add("entered");
    });
    setTimeout(function () {
      if (cardEl && !zoomStarted) {
        cardEl.classList.add(itsTimeAudio ? "breathing-long" : "breathing");
      }
      window.addEventListener("keydown", onKey);
      overlay.onclick = startZoomToWhite;
    }, 420);

    if (itsTimeAudio) {
      if (itsTimeAudio.ended) {
        autoTimer = setTimeout(startZoomToWhite, 900);
      } else {
        itsTimeAudio.onended = startZoomToWhite;
        itsTimeAudio.onerror = startZoomToWhite;
        autoTimer = setTimeout(startZoomToWhite, 7900);
      }
    } else {
      autoTimer = setTimeout(startZoomToWhite, 2450);
    }
  }

  window.showFightEventPoster = showFightEventPoster;
})();
