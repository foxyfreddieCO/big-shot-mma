/* =========================================================================
   BIG SHOT MMA — SLOW-MO VIDEO FINISH REPLAY (RING-BUFFER RECORDER + PLAYER)
   Captures 20fps frames from #openfl-content canvas (+ #grp-live-canvas)
   into a zero-GC canvas ring buffer, freezes on KO / TKO / Submission, and
   plays back as a real looping slow-motion video replay on Post-Fight Stats!
   ========================================================================= */
(function () {
  "use strict";

  var MAX_FRAMES = 48;      // ~2.4 seconds at 20 FPS
  var CAPTURE_MS = 50;      // 20 FPS capture
  var FRAME_W = 400;
  var FRAME_H = 225;

  var pool = [];
  var ring = [];
  var ringHead = 0;
  var ringCount = 0;
  var timerId = null;
  var freezeTimer = null;
  var recording = false;
  var frozenFrames = [];
  var finishLabel = "FINISH REPLAY";

  // Player state
  var modalEl = null;
  var playRaf = 0;
  var playing = true;
  var speed = 0.45;
  var playPos = 0;
  var lastTs = 0;

  function allocFrameCanvas() {
    var c = document.createElement("canvas");
    c.width = FRAME_W;
    c.height = FRAME_H;
    return c;
  }

  function ensurePool() {
    if (pool.length === MAX_FRAMES) return;
    pool = [];
    for (var i = 0; i < MAX_FRAMES; i++) pool.push(allocFrameCanvas());
  }

  function findFightCanvas() {
    var c = document.querySelector("#noncontent canvas") || document.querySelector("#openfl-content canvas");
    if (c && c.width > 0 && c.height > 0) return c;
    var all = document.querySelectorAll("canvas");
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === "grp-live-canvas" || all[i].id === "rep-canvas") continue;
      if (all[i].width >= 200 && all[i].height >= 120) return all[i];
    }
    return null;
  }

  function captureOneFrame() {
    if (!recording) return;
    if (window.__POST_FIGHT_STATS_OPEN__ || window.__TALE_OF_TAPE_OPEN__) return;
    var mainCanvas = findFightCanvas();
    if (!mainCanvas) return;

    ensurePool();
    var dst = pool[ringHead];
    var ctx = dst.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    try {
      ctx.clearRect(0, 0, FRAME_W, FRAME_H);
      ctx.drawImage(mainCanvas, 0, 0, mainCanvas.width, mainCanvas.height, 0, 0, FRAME_W, FRAME_H);
      var grpCanvas = document.getElementById("grp-live-canvas");
      if (grpCanvas && grpCanvas.style.display !== "none" && grpCanvas.width > 0 && grpCanvas.height > 0) {
        ctx.drawImage(grpCanvas, 0, 0, grpCanvas.width, grpCanvas.height, 0, 0, FRAME_W, FRAME_H);
      }
      ring[ringHead] = dst;
      ringHead = (ringHead + 1) % MAX_FRAMES;
      if (ringCount < MAX_FRAMES) ringCount++;
    } catch (e) {}
  }

  function startRecording() {
    stopRecording();
    clearClip();
    ensurePool();
    recording = true;
    ring = new Array(MAX_FRAMES);
    ringHead = 0;
    ringCount = 0;
    timerId = setInterval(captureOneFrame, CAPTURE_MS);
  }

  function stopRecording() {
    recording = false;
    if (timerId) { clearInterval(timerId); timerId = null; }
    if (freezeTimer) { clearTimeout(freezeTimer); freezeTimer = null; }
  }

  function snapshotRingToFrozen() {
    var out = [];
    var start = (ringCount < MAX_FRAMES) ? 0 : ringHead;
    for (var i = 0; i < ringCount; i++) {
      var idx = (start + i) % MAX_FRAMES;
      var src = ring[idx];
      if (!src) continue;
      var copy = allocFrameCanvas();
      var cctx = copy.getContext("2d");
      if (cctx) {
        cctx.imageSmoothingEnabled = false;
        cctx.drawImage(src, 0, 0);
      }
      out.push(copy);
    }
    frozenFrames = out;
  }

  function freezeFinish(label, aftermathMs) {
    finishLabel = String(label || "FINISH REPLAY").toUpperCase();
    if (!recording && ringCount > 3) {
      snapshotRingToFrozen();
      return;
    }
    if (freezeTimer) clearTimeout(freezeTimer);
    var delay = Math.max(120, Number(aftermathMs) || 380);
    freezeTimer = setTimeout(function () {
      freezeTimer = null;
      captureOneFrame();
      stopRecording();
      snapshotRingToFrozen();
    }, delay);
  }

  function finalizeIfReady() {
    if (frozenFrames.length >= 4) return true;
    if (ringCount >= 4) {
      if (freezeTimer) { clearTimeout(freezeTimer); freezeTimer = null; }
      captureOneFrame();
      stopRecording();
      snapshotRingToFrozen();
      return frozenFrames.length >= 4;
    }
    return false;
  }

  function clearClip() {
    frozenFrames = [];
    finishLabel = "FINISH REPLAY";
    closeModal();
  }

  function hasClip() {
    if (frozenFrames.length >= 4) return true;
    return finalizeIfReady();
  }

  function closeModal() {
    if (playRaf) { cancelAnimationFrame(playRaf); playRaf = 0; }
    if (modalEl && modalEl.parentNode) modalEl.parentNode.removeChild(modalEl);
    modalEl = null;
    window.__FINISH_REPLAY_OPEN__ = false;
  }

  function openModal() {
    if (!hasClip()) return;
    closeModal();
    window.__FINISH_REPLAY_OPEN__ = true;
    playing = true;
    speed = 0.45;
    playPos = 0;
    lastTs = performance.now();

    var wrap = document.createElement("div");
    wrap.id = "bsmma-replay-modal";
    wrap.style.cssText = [
      "position:fixed;inset:0;z-index:10600;display:flex;align-items:center;justify-content:center;",
      "background:rgba(4,4,8,0.92);backdrop-filter:blur(6px);font-family:'Barlow Condensed','Arial Narrow',system-ui,sans-serif;"
    ].join("");

    wrap.innerHTML =
      '<div style="width:min(92vw,860px);background:#0c0d14;border:3px solid #e10e2d;box-shadow:0 0 40px rgba(225,14,45,0.45),0 18px 50px rgba(0,0,0,0.95);border-radius:6px;overflow:hidden;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px;background:linear-gradient(90deg,#1f060c 0%,#0f1018 65%);border-bottom:2px solid #e10e2d;">' +
          '<div style="display:flex;align-items:center;gap:10px;">' +
            '<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ff1e3c;box-shadow:0 0 10px #ff1e3c;"></span>' +
            '<span style="font-size:17px;font-weight:900;letter-spacing:0.10em;color:#ffffff;">INSTANT REPLAY</span>' +
            '<span style="font-size:12px;font-weight:800;letter-spacing:0.08em;padding:2px 8px;background:#e10e2d;color:#ffee00;border-radius:3px;">' + finishLabel.replace(/</g, "&lt;") + '</span>' +
          '</div>' +
          '<button id="rep-close" type="button" style="appearance:none;background:#1a1c28;color:#fff;border:1px solid rgba(255,255,255,0.28);padding:4px 12px;font-size:13px;font-weight:800;letter-spacing:0.08em;cursor:pointer;border-radius:3px;">CLOSE (ESC)</button>' +
        '</div>' +
        '<div style="position:relative;width:100%;aspect-ratio:16/9;background:#000;">' +
          '<canvas id="rep-canvas" width="' + FRAME_W + '" height="' + FRAME_H + '" style="width:100%;height:100%;display:block;image-rendering:pixelated;"></canvas>' +
          '<div id="rep-spd-bug" style="position:absolute;top:12px;right:14px;padding:3px 9px;background:rgba(0,0,0,0.75);border:1px solid rgba(255,238,0,0.6);color:#ffee00;font-size:12px;font-weight:900;letter-spacing:0.1em;">0.45X SLOW-MO</div>' +
        '</div>' +
        '<div style="padding:10px 14px;background:#090a10;border-top:1px solid rgba(255,255,255,0.12);display:flex;flex-direction:column;gap:8px;">' +
          '<input id="rep-scrub" type="range" min="0" max="' + (frozenFrames.length - 1) + '" step="1" value="0" style="width:100%;accent-color:#e10e2d;cursor:pointer;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<div style="display:flex;align-items:center;gap:6px;">' +
              '<button id="rep-play" type="button" style="appearance:none;background:#e10e2d;color:#fff;border:1px solid #ff5570;padding:5px 14px;font-size:13px;font-weight:900;letter-spacing:0.08em;cursor:pointer;border-radius:3px;">PAUSE</button>' +
              '<button data-rep-spd="0.25" type="button" class="rep-spd-btn" style="appearance:none;background:#161926;color:#cbd5e1;border:1px solid rgba(255,255,255,0.2);padding:5px 10px;font-size:12px;font-weight:800;cursor:pointer;border-radius:3px;">0.25X</button>' +
              '<button data-rep-spd="0.45" type="button" class="rep-spd-btn" style="appearance:none;background:#facc15;color:#000;border:1px solid #ffee00;padding:5px 10px;font-size:12px;font-weight:900;cursor:pointer;border-radius:3px;">0.45X</button>' +
              '<button data-rep-spd="1" type="button" class="rep-spd-btn" style="appearance:none;background:#161926;color:#cbd5e1;border:1px solid rgba(255,255,255,0.2);padding:5px 10px;font-size:12px;font-weight:800;cursor:pointer;border-radius:3px;">1.0X</button>' +
            '</div>' +
            '<span id="rep-frame-lbl" style="font-size:12px;color:#94a3b8;font-family:ui-monospace,monospace;">FRAME 1 / ' + frozenFrames.length + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap);
    modalEl = wrap;

    var canvas = wrap.querySelector("#rep-canvas");
    var rctx = canvas.getContext("2d");
    var scrub = wrap.querySelector("#rep-scrub");
    var playBtn = wrap.querySelector("#rep-play");
    var frameLbl = wrap.querySelector("#rep-frame-lbl");
    var spdBug = wrap.querySelector("#rep-spd-bug");

    function renderFrame(idx) {
      var fIdx = Math.max(0, Math.min(frozenFrames.length - 1, Math.floor(idx)));
      var src = frozenFrames[fIdx];
      if (src && rctx) {
        rctx.imageSmoothingEnabled = false;
        rctx.clearRect(0, 0, FRAME_W, FRAME_H);
        rctx.drawImage(src, 0, 0);
      }
      if (scrub) scrub.value = fIdx;
      if (frameLbl) frameLbl.textContent = "FRAME " + (fIdx + 1) + " / " + frozenFrames.length;
    }

    wrap.querySelector("#rep-close").onclick = closeModal;
    wrap.addEventListener("click", function (ev) { if (ev.target === wrap) closeModal(); });

    playBtn.onclick = function () {
      playing = !playing;
      playBtn.textContent = playing ? "PAUSE" : "PLAY";
      lastTs = performance.now();
    };
    scrub.oninput = function () {
      playing = false;
      playBtn.textContent = "PLAY";
      playPos = Number(scrub.value) || 0;
      renderFrame(playPos);
    };
    wrap.querySelectorAll("[data-rep-spd]").forEach(function (b) {
      b.onclick = function () {
        speed = Number(b.getAttribute("data-rep-spd")) || 0.45;
        if (spdBug) spdBug.textContent = speed < 1 ? (speed + "X SLOW-MO") : "1.0X REAL-TIME";
        wrap.querySelectorAll("[data-rep-spd]").forEach(function (x) {
          var active = (x === b);
          x.style.background = active ? "#facc15" : "#161926";
          x.style.color = active ? "#000" : "#cbd5e1";
          x.style.borderColor = active ? "#ffee00" : "rgba(255,255,255,0.2)";
        });
      };
    });

    function onKey(ev) {
      if (!modalEl) { window.removeEventListener("keydown", onKey, true); return; }
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeModal();
      } else if (ev.key === " ") {
        ev.preventDefault();
        ev.stopPropagation();
        playBtn.click();
      }
    }
    window.addEventListener("keydown", onKey, true);

    renderFrame(0);
    function tick(ts) {
      if (!modalEl) return;
      var dt = Math.min(80, ts - lastTs);
      lastTs = ts;
      if (playing && frozenFrames.length > 1) {
        playPos += (dt / CAPTURE_MS) * speed;
        if (playPos >= frozenFrames.length) playPos = 0;
        renderFrame(playPos);
      }
      playRaf = requestAnimationFrame(tick);
    }
    playRaf = requestAnimationFrame(tick);
  }

  window.BSMMA_REPLAY = {
    startRecording: startRecording,
    stopRecording: stopRecording,
    freezeFinish: freezeFinish,
    clearClip: clearClip,
    hasClip: hasClip,
    openModal: openModal,
    closeModal: closeModal
  };
})();
