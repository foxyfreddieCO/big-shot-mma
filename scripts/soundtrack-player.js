/* =========================================================================
   BIG SHOT MMA — MENU SOUNDTRACK PLAYER & CORNER PILL CONTROLLER
   - Reads editable playlist from config/soundtrack.js (window.BSMMA_SOUNDTRACK)
   - Respects Settings -> MENU MUSIC toggle & Master Mute
   - Automatically fades out & hides during Event Poster, Tale of the Tape & Fights
   - Works seamlessly on both http:// and double-click file://
   ========================================================================= */
(function () {
  "use strict";

  var MUSIC_STORAGE_KEY = "bsmma_menu_music_on";
  var SHUFFLE_STORAGE_KEY = "bsmma_menu_music_shuffle";

  var enabled = true;
  var shuffle = true;
  var userPaused = false;
  var trackIdx = 0;
  var shuffleQueue = [];
  var shufflePos = 0;
  var audioEl = null;
  var targetVol = 0.34;
  var fadeTimer = null;
  var unlocked = false;
  var inFightSuppressed = false;

  try {
    var saved = localStorage.getItem(MUSIC_STORAGE_KEY);
    if (saved === "0" || saved === "false") enabled = false;
    var savedShuf = localStorage.getItem(SHUFFLE_STORAGE_KEY);
    if (savedShuf === "0" || savedShuf === "false") shuffle = false;
    else if (savedShuf === "1" || savedShuf === "true") shuffle = true;
  } catch (e) {}

  function buildShuffleQueue(len, avoidFirstIdx) {
    var arr = [];
    for (var i = 0; i < len; i++) arr.push(i);
    for (var j = arr.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = arr[j];
      arr[j] = arr[k];
      arr[k] = tmp;
    }
    if (len > 1 && typeof avoidFirstIdx === "number" && arr[0] === avoidFirstIdx) {
      var swapIdx = 1 + Math.floor(Math.random() * (len - 1));
      var t = arr[0];
      arr[0] = arr[swapIdx];
      arr[swapIdx] = t;
    }
    shuffleQueue = arr;
    shufflePos = 0;
  }

  function initTrackOrder() {
    var tracks = getTracks();
    if (!tracks.length) return;
    buildShuffleQueue(tracks.length);
    if (shuffle) {
      trackIdx = shuffleQueue[0];
    }
  }

  function getTracks() {
    return Array.isArray(window.BSMMA_SOUNDTRACK) ? window.BSMMA_SOUNDTRACK : [];
  }

  function resolveTrackSrc(relPath) {
    if (!relPath) return "";
    if (relPath.indexOf("data:") === 0 || relPath.indexOf("http") === 0) return relPath;
    var clean = relPath.replace(/^\.\//, "");
    if (window.__FILE_ASSETS__ && window.__FILE_ASSETS__[clean]) {
      return window.__FILE_ASSETS__[clean];
    }
    return "./" + clean;
  }

  function isOnMenuScreen() {
    if (document.hidden) return false;
    var splash = document.getElementById("screen-title-splash");
    if (splash && !splash.hidden) return false;
    var poster = document.getElementById("bsmma-event-poster-overlay");
    if (poster && poster.style.display && poster.style.display !== "none") return false;

    // Post-Fight Stats mounts inside #mma-tale-overlay — always allow soundtrack here!
    if (window.__POST_FIGHT_STATS_OPEN__) {
      inFightSuppressed = false;
      return true;
    }

    // Pre-Fight Tale of the Tape: keep music off during fighter walkout/intros
    var tape = document.getElementById("mma-tale-overlay");
    if (tape && tape.style.display && tape.style.display !== "none") return false;

    if (window.__STORY_CAREER_OPEN__ || window.__CAF_STUDIO_OPEN__) {
      inFightSuppressed = false;
      return true;
    }
    var sm = document.getElementById("story-career-modal");
    if (sm && sm.style.display && sm.style.display !== "none") {
      inFightSuppressed = false;
      return true;
    }
    var caf = document.getElementById("caf-studio-modal");
    if (caf && caf.style.display && caf.style.display !== "none") {
      inFightSuppressed = false;
      return true;
    }
    var menuIds = ["screen-main-menu", "screen-fight-now", "screen-settings", "screen-modes", "screen-grand-prix", "screen-pride-gp", "screen-online-hub", "screen-online-room", "screen-post-fight"];
    for (var i = 0; i < menuIds.length; i++) {
      var el = document.getElementById(menuIds[i]);
      if (el && !el.hidden) {
        inFightSuppressed = false;
        return true;
      }
    }
    if (inFightSuppressed) return false;
    return false;
  }

  function isOnMainMenuOnly() {
    var mm = document.getElementById("screen-main-menu");
    return !!(mm && !mm.hidden && !window.__STORY_CAREER_OPEN__ && !window.__CAF_STUDIO_OPEN__);
  }

  function ensurePill() {
    var pill = document.getElementById("bsmma-music-pill");
    if (pill) return pill;
    pill = document.createElement("div");
    pill.id = "bsmma-music-pill";
    pill.innerHTML =
      '<div class="mp-eq" aria-hidden="true"><span></span><span></span><span></span></div>' +
      '<div class="mp-meta">' +
        '<div id="mp-title" class="mp-title">SOUNDTRACK</div>' +
        '<div id="mp-artist" class="mp-artist">BIG SHOT AUDIO</div>' +
      '</div>' +
      '<div class="mp-controls">' +
        '<button id="mp-prev" class="mp-btn" type="button" title="Previous Track">&#9198;</button>' +
        '<button id="mp-play" class="mp-btn" type="button" title="Play / Pause">&#9654;</button>' +
        '<button id="mp-next" class="mp-btn" type="button" title="Next Track">&#9197;</button>' +
        '<button id="mp-shuf" class="mp-btn" type="button" title="Toggle Shuffle">&#128256;</button>' +
      '</div>';
    document.body.appendChild(pill);

    pill.querySelector("#mp-prev").onclick = function (e) { e.stopPropagation(); prevTrack(); };
    pill.querySelector("#mp-play").onclick = function (e) { e.stopPropagation(); togglePlayPause(); };
    pill.querySelector("#mp-next").onclick = function (e) { e.stopPropagation(); nextTrack(); };
    pill.querySelector("#mp-shuf").onclick = function (e) { e.stopPropagation(); toggleShuffle(); };
    return pill;
  }

  function updatePillUI() {
    var pill = ensurePill();
    var tracks = getTracks();
    var show = enabled && !window.__BSMMA_MUTED__ && tracks.length > 0 && isOnMenuScreen();
    pill.classList.toggle("visible", show);
    pill.style.display = show ? "flex" : "none";

    var isPlaying = !!(audioEl && !audioEl.paused && !window.__BSMMA_MUTED__);
    pill.classList.toggle("playing", isPlaying);

    var cur = tracks[trackIdx % Math.max(1, tracks.length)];
    if (cur) {
      var tEl = pill.querySelector("#mp-title");
      var aEl = pill.querySelector("#mp-artist");
      if (tEl) tEl.textContent = cur.title || "UNTITLED";
      if (aEl) aEl.textContent = cur.artist || "BIG SHOT MMA";
    }
    var playBtn = pill.querySelector("#mp-play");
    if (playBtn) playBtn.innerHTML = isPlaying ? "&#9208;" : "&#9654;";
    var shufBtn = pill.querySelector("#mp-shuf");
    if (shufBtn) shufBtn.classList.toggle("active", shuffle);
  }

  function ensureAudio() {
    if (audioEl) return audioEl;
    audioEl = new Audio();
    audioEl.preload = "auto";
    audioEl.volume = 0;
    audioEl.addEventListener("ended", function () {
      nextTrack(true);
    });
    audioEl.addEventListener("play", updatePillUI);
    audioEl.addEventListener("pause", updatePillUI);
    return audioEl;
  }

  function fadeVolumeTo(destVol, durationMs, onDone) {
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    var a = ensureAudio();
    var startVol = a.volume;
    var steps = Math.max(1, Math.round(durationMs / 25));
    var step = 0;
    fadeTimer = setInterval(function () {
      step++;
      var pct = Math.min(1, step / steps);
      a.volume = Math.max(0, Math.min(1, startVol + (destVol - startVol) * pct));
      if (step >= steps) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        if (typeof onDone === "function") onDone();
      }
    }, 25);
  }

  function loadAndPlayCurrent(forcePlay) {
    var tracks = getTracks();
    if (!tracks.length) return;
    trackIdx = ((trackIdx % tracks.length) + tracks.length) % tracks.length;
    var tr = tracks[trackIdx];
    var a = ensureAudio();
    var resolved = resolveTrackSrc(tr.file);
    if (a.getAttribute("data-track-file") !== tr.file) {
      a.setAttribute("data-track-file", tr.file);
      a.src = resolved;
    }
    updatePillUI();
    if (!enabled || window.__BSMMA_MUTED__ || !isOnMenuScreen()) return;
    if (userPaused && !forcePlay) return;

    a.play().then(function () {
      fadeVolumeTo(targetVol, 350);
      updatePillUI();
    }).catch(function () {
      updatePillUI();
    });
  }

  function nextTrack(autoAdvance) {
    var tracks = getTracks();
    if (!tracks.length) return;
    if (shuffle && tracks.length > 1) {
      if (shuffleQueue.length !== tracks.length) {
        buildShuffleQueue(tracks.length, trackIdx);
        trackIdx = shuffleQueue[0];
      } else {
        shufflePos++;
        if (shufflePos >= shuffleQueue.length) {
          buildShuffleQueue(tracks.length, trackIdx);
        }
        trackIdx = shuffleQueue[shufflePos];
      }
    } else {
      trackIdx = (trackIdx + 1) % tracks.length;
    }
    if (!autoAdvance) userPaused = false;
    loadAndPlayCurrent(!autoAdvance);
  }

  function prevTrack() {
    var tracks = getTracks();
    if (!tracks.length) return;
    var a = ensureAudio();
    if (a.currentTime > 3) {
      a.currentTime = 0;
      if (a.paused && !userPaused) loadAndPlayCurrent(true);
      return;
    }
    if (shuffle && tracks.length > 1 && shuffleQueue.length === tracks.length) {
      shufflePos = (shufflePos - 1 + shuffleQueue.length) % shuffleQueue.length;
      trackIdx = shuffleQueue[shufflePos];
    } else {
      trackIdx = (trackIdx - 1 + tracks.length) % tracks.length;
    }
    userPaused = false;
    loadAndPlayCurrent(true);
  }

  function togglePlayPause() {
    var a = ensureAudio();
    if (a.paused) {
      userPaused = false;
      loadAndPlayCurrent(true);
    } else {
      userPaused = true;
      fadeVolumeTo(0, 180, function () {
        a.pause();
        updatePillUI();
      });
    }
  }

  function toggleShuffle() {
    shuffle = !shuffle;
    if (shuffle) {
      var tracks = getTracks();
      if (tracks.length > 1) {
        buildShuffleQueue(tracks.length);
        var idxInQ = shuffleQueue.indexOf(trackIdx);
        if (idxInQ >= 0) shufflePos = idxInQ;
      }
    }
    try { localStorage.setItem(SHUFFLE_STORAGE_KEY, shuffle ? "1" : "0"); } catch (e) {}
    updatePillUI();
  }

  function setEnabled(val) {
    enabled = !!val;
    try { localStorage.setItem(MUSIC_STORAGE_KEY, enabled ? "1" : "0"); } catch (e) {}
    if (!enabled) {
      if (audioEl && !audioEl.paused) {
        fadeVolumeTo(0, 220, function () { audioEl.pause(); updatePillUI(); });
      }
    } else if (unlocked && isOnMenuScreen()) {
      userPaused = false;
      loadAndPlayCurrent(true);
    }
    updatePillUI();
  }

  var splashTransitionUntil = 0;

  function syncState() {
    var onMenu = isOnMenuScreen() || (Date.now() < splashTransitionUntil);
    if (!onMenu || !enabled || window.__BSMMA_MUTED__) {
      if (audioEl && !audioEl.paused) {
        fadeVolumeTo(0, 260, function () { if (audioEl) audioEl.pause(); updatePillUI(); });
      }
    } else if (unlocked && !userPaused && (!audioEl || audioEl.paused)) {
      loadAndPlayCurrent(false);
    }
    updatePillUI();
  }

  function tryAutoStart() {
    if (!enabled || userPaused || window.__BSMMA_MUTED__ || !isOnMenuScreen()) return;
    var tracks = getTracks();
    if (!tracks.length) return;
    var a = ensureAudio();
    if (!a.paused) { unlocked = true; return; }
    var tr = tracks[trackIdx % tracks.length];
    if (a.getAttribute("data-track-file") !== tr.file) {
      a.setAttribute("data-track-file", tr.file);
      a.src = resolveTrackSrc(tr.file);
    }
    a.volume = targetVol;
    var p = a.play();
    if (p && typeof p.then === "function") {
      p.then(function () {
        unlocked = true;
        updatePillUI();
      }).catch(function () {
        // Browser autoplay policy blocked unmuted playback until first click/key gesture
        updatePillUI();
      });
    }
  }

  // Unlock & start soundtrack on earliest possible gesture if browser blocked initial autoplay
  ["pointerdown", "mousedown", "keydown", "touchstart", "click"].forEach(function (evName) {
    window.addEventListener(evName, function () {
      if (!unlocked && isOnMenuScreen()) {
        unlocked = true;
        tryAutoStart();
      }
    }, { capture: true, passive: true });
  });

  // Mobile Power Button / Screen Lock / App Backgrounding:
  // Immediately pause soundtrack & clear MediaSession so iOS/Android NEVER keeps playing audio on the lock screen like Spotify!
  var pausedByBackground = false;
  function handleAppBackground() {
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    if (audioEl && !audioEl.paused) {
      pausedByBackground = true;
      try { audioEl.pause(); } catch (e) {}
    }
    try {
      if (navigator.mediaSession) {
        navigator.mediaSession.playbackState = "none";
        navigator.mediaSession.metadata = null;
      }
    } catch (e) {}
    updatePillUI();
  }
  function handleAppForeground() {
    if (pausedByBackground) {
      pausedByBackground = false;
      if (enabled && !userPaused && !window.__BSMMA_MUTED__ && isOnMenuScreen()) {
        loadAndPlayCurrent(false);
      }
    }
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) handleAppBackground();
    else handleAppForeground();
  });
  window.addEventListener("pagehide", handleAppBackground);
  window.addEventListener("freeze", handleAppBackground);

  // Periodic lightweight UI/screen sync (handles Story Mode, CAF Studio, Poster, Tale of the Tape, Fights seamlessly!)
  setInterval(syncState, 450);

  document.addEventListener("DOMContentLoaded", function () {
    ensurePill();
    updatePillUI();
    tryAutoStart();
  });
  window.addEventListener("load", tryAutoStart);

  initTrackOrder();

  window.BSMMA_MUSIC = {
    isEnabled: function () { return enabled; },
    setEnabled: setEnabled,
    next: nextTrack,
    prev: prevTrack,
    togglePlay: togglePlayPause,
    sync: syncState,
    resumeForMenu: function () { inFightSuppressed = false; syncState(); },
    startNow: function () {
      unlocked = true;
      userPaused = false;
      splashTransitionUntil = Date.now() + 650;
      if (!enabled || window.__BSMMA_MUTED__) {
        updatePillUI();
        return;
      }
      var tracks = getTracks();
      if (!tracks.length) return;
      var a = ensureAudio();
      var tr = tracks[trackIdx % tracks.length];
      if (a.getAttribute("data-track-file") !== tr.file) {
        a.setAttribute("data-track-file", tr.file);
        a.src = resolveTrackSrc(tr.file);
      }
      a.volume = 0;
      var p = a.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          fadeVolumeTo(targetVol, 420);
          updatePillUI();
        }).catch(function () {
          updatePillUI();
        });
      } else {
        fadeVolumeTo(targetVol, 420);
      }
      updatePillUI();
    },
    setFightSuppressed: function (v) { inFightSuppressed = !!v; syncState(); }
  };
})();
