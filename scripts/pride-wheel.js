/*
 * Big Shot MMA — Official PRIDE Grand Prix (Spinning Wheel) Mode
 * Matches the dark obsidian + crimson/gold 16-bit stepped broadcast UI system
 * and strict 2-font rule (native 16-bit font-80.png titles/buttons + sans-serif body).
 */
(function () {
  "use strict";

  var registry = window.BSMMA_REGISTRY || { fighters: [], venues: [] };
  var fighters = Array.isArray(registry.fighters) ? registry.fighters : [];

  var gpState = {
    phase: "select",      // "select" | "wheel" | "champion" | "eliminated"
    fighterIndex: 0,
    difficulty: 2,
    round: 1,             // 1..3
    pool: [],             // remaining opponent indices
    currentOppIndex: -1,
    wheelAngle: 0,
    pointerKick: 0,
    hoverOppIndex: -1,
    spinning: false,
    drawn: false,
    p1PunchAccum: 0
  };

  // Default to Ilia Topuria if present
  for (var di = 0; di < fighters.length; di++) {
    if (String(fighters[di].name || "").toUpperCase().indexOf("TOPURIA") !== -1) {
      gpState.fighterIndex = di;
      break;
    }
  }

  function el(id) { return document.getElementById(id); }

  function splitName(full) {
    var parts = String(full || "FIGHTER").trim().split(/\s+/);
    return parts.length <= 1 ? { first: parts[0] || "", last: "" } : { first: parts[0], last: parts.slice(1).join(" ") };
  }

  function computeStars(f) {
    if (f && typeof f.rating === "number" && f.rating > 0) {
      return Math.max(1.0, Math.min(5.0, Math.round(f.rating * 2) / 2));
    }
    var s = (f && f.stats) ? f.stats : {};
    var score = ((Number(s.maxHp || 75) - 55) / 65) * 0.25 + ((Number(s.power || 1) - 0.7) / 1.05) * 0.35 + ((Number(s.chin || 5) - 3) / 6) * 0.20 + ((Number(s.speed || 5) - 4) / 5) * 0.20;
    return Math.max(3.0, Math.min(5.0, Math.round((3.2 + Math.max(0, Math.min(1, score)) * 1.8) * 2) / 2));
  }

  function starsSvg(rating, tag) {
    var out = "";
    var starPath = "M12 1.5 L14.55 9.2 L22.6 9.2 L16.1 13.95 L18.55 21.6 L12 16.9 L5.45 21.6 L7.9 13.95 L1.4 9.2 L9.45 9.2 Z";
    for (var i = 1; i <= 5; i++) {
      if (rating >= i) {
        out += '<svg viewBox="0 0 24 24"><path d="' + starPath + '" fill="#ffee00"/></svg>';
      } else if (rating >= i - 0.5) {
        var gid = "pw_" + tag + "_" + i;
        out += '<svg viewBox="0 0 24 24"><defs><linearGradient id="' + gid + '"><stop offset="50%" stop-color="#ffee00" stop-opacity="1"/><stop offset="50%" stop-color="#ffee00" stop-opacity="0"/></linearGradient></defs><path d="' + starPath + '" fill="url(#' + gid + ')" stroke="#ffee00" stroke-width="1.35"/></svg>';
      } else {
        out += '<svg viewBox="0 0 24 24"><path d="' + starPath + '" fill="none" stroke="#ffee00" stroke-width="1.35" opacity="0.7"/></svg>';
      }
    }
    return out;
  }

  function scalePrideStage() {
    var st = el("pride-stage");
    if (!st) return;
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    var scale, logicalW, logicalH;
    if (vw / vh >= 1280 / 720) {
      scale = vh / 720;
      logicalW = Math.ceil(vw / scale);
      logicalH = 720;
    } else {
      scale = vw / 1280;
      logicalW = 1280;
      logicalH = Math.ceil(vh / scale);
    }
    st.style.width = logicalW + "px";
    st.style.height = logicalH + "px";
    st.style.transform = "scale(" + scale.toFixed(5) + ")";
  }
  window.addEventListener("resize", function () {
    if (window.__PRIDE_WHEEL_OPEN__) scalePrideStage();
  });

  var gridBuilt = false;
  function buildSelectGrid() {
    if (gridBuilt) return;
    gridBuilt = true;
    var g = el("pride-roster-grid");
    if (!g) return;
    g.innerHTML = "";
    fighters.forEach(function (f, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fn-portrait-tile";
      btn.title = f.name;
      var im = document.createElement("img");
      im.className = "px-img";
      im.src = "./" + f.portrait;
      im.alt = f.name;
      btn.appendChild(im);
      btn.onclick = function () {
        gpState.fighterIndex = idx;
        renderPrideScreen();
      };
      g.appendChild(btn);
    });
  }

  function startNewWheelRun() {
    var doEnter = function () {
      var pool = [];
      for (var i = 0; i < fighters.length; i++) {
        if (i !== gpState.fighterIndex) pool.push(i);
      }
      for (var j = pool.length - 1; j > 0; j--) {
        var r = Math.floor(Math.random() * (j + 1));
        var t = pool[j]; pool[j] = pool[r]; pool[r] = t;
      }
      gpState.pool = pool.slice(0, 8);
      gpState.round = 1;
      gpState.currentOppIndex = -1;
      gpState.hoverOppIndex = -1;
      gpState.pointerKick = 0;
      gpState.drawn = false;
      gpState.spinning = false;
      gpState.p1PunchAccum = 0;
      gpState.wheelAngle = 0;
      gpState.phase = "wheel";
      renderPrideScreen();
    };
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(doEnter);
    } else {
      doEnter();
    }
  }

  function updateLiveOppCard(oppIdx, isLocked) {
    var oppBox = el("pride-opp-card");
    if (!oppBox) return;
    var of = fighters[oppIdx];
    if (!of) {
      oppBox.innerHTML = '<div style="font-size:16px;color:#94a3b8;">Spin the PRIDE wheel to draw your next opponent!</div>';
      return;
    }
    var badge = isLocked ? ('Rating: ' + computeStars(of).toFixed(1) + '★  •  LOCKED IN') : ('Rating: ' + computeStars(of).toFixed(1) + '★');
    oppBox.innerHTML =
      '<img src="./' + of.portrait + '" alt=""><div><div style="font-size:19px;font-weight:700;color:#ffffff;">' + of.name + '</div>' +
      '<div style="font-size:14px;color:' + (isLocked ? '#ffee00' : '#ff5c72') + ';">' + badge + '</div></div>';
  }

  function drawWheelCanvas() {
    var canvas = el("pride-wheel-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var cx = W / 2, cy = H / 2, R = W * 0.45;
    ctx.clearRect(0, 0, W, H);

    var n = Math.max(1, gpState.pool.length);
    var slice = (Math.PI * 2) / n;

    // Outer gold glow ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R + 8, 0, Math.PI * 2);
    ctx.fillStyle = "#08050b";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#facc15";
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < n; i++) {
      var a0 = gpState.wheelAngle + i * slice;
      var a1 = a0 + slice;
      var isDrawn = gpState.drawn && gpState.pool[i] === gpState.currentOppIndex;
      var isHover = gpState.spinning && gpState.pool[i] === gpState.hoverOppIndex;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = isDrawn ? "#e10e2d" : (isHover ? "#7a0e22" : (i % 2 === 0 ? "#181020" : "#271018"));
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = (isDrawn || isHover) ? "#ffee00" : "rgba(250, 204, 21, 0.45)";
      ctx.stroke();

      // Fighter short name along slice radius
      var f = fighters[gpState.pool[i]];
      if (f) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a0 + slice / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.font = "700 15px Calibri, 'Segoe UI', Roboto, sans-serif";
        ctx.fillStyle = (isDrawn || isHover) ? "#ffffff" : "#e2e8f0";
        var label = String(f.name || "").toUpperCase();
        if (label.length > 14) label = label.split(" ").pop();
        ctx.fillText(label, R - 18, 0);
        ctx.restore();
      }
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fillStyle = "#0c0610";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#facc15";
    ctx.stroke();
    ctx.fillStyle = "#ffee00";
    ctx.font = "700 15px Calibri, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PRIDE", cx, cy);

    // Top golden pointer triangle with physical peg kickback rotation around its top pivot
    ctx.save();
    ctx.translate(cx, cy - R - 16);
    ctx.rotate(gpState.pointerKick || 0);
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fillStyle = "#ffee00";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#000000";
    ctx.stroke();
    ctx.restore();
  }

  function spinOpponentWheel() {
    if (gpState.spinning || !gpState.pool.length) return;
    gpState.spinning = true;
    gpState.drawn = false;
    gpState.pointerKick = 0;

    var n = gpState.pool.length;
    var slice = (Math.PI * 2) / n;
    var targetSlot = Math.floor(Math.random() * n);
    gpState.currentOppIndex = gpState.pool[targetSlot];

    // Pointer is at -PI/2 (top). We want slice center (targetAngle + (targetSlot + 0.5)*slice) === -PI/2 mod 2PI.
    var startAngle = gpState.wheelAngle;
    var desiredMod = ((-Math.PI / 2) - (targetSlot + 0.5) * slice) % (Math.PI * 2);
    var curMod = startAngle % (Math.PI * 2);
    var delta = desiredMod - curMod;
    while (delta <= 0) delta += Math.PI * 2;
    var totalRot = delta + (5 + Math.floor(Math.random() * 2)) * Math.PI * 2;

    var dur = 2500;
    var t0 = performance.now();
    var lastSlot = -1;

    function tick(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 4);
      gpState.wheelAngle = startAngle + totalRot * eased;

      // Determine which slice is currently under the top pointer (-PI/2)
      var rel = ((-Math.PI / 2) - gpState.wheelAngle) % (Math.PI * 2);
      if (rel < 0) rel += Math.PI * 2;
      var activeSlot = Math.floor(rel / slice) % n;

      if (activeSlot !== lastSlot) {
        lastSlot = activeSlot;
        gpState.pointerKick = -0.44; // Flick pointer back as peg passes
        gpState.hoverOppIndex = gpState.pool[activeSlot];
        updateLiveOppCard(gpState.hoverOppIndex, false);
      } else {
        gpState.pointerKick *= 0.80;
        if (Math.abs(gpState.pointerKick) < 0.005) gpState.pointerKick = 0;
      }

      drawWheelCanvas();
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        gpState.wheelAngle = startAngle + totalRot;
        gpState.pointerKick = 0;
        gpState.spinning = false;
        gpState.drawn = true;
        gpState.hoverOppIndex = gpState.currentOppIndex;
        drawWheelCanvas();
        renderPrideScreen();
      }
    }
    requestAnimationFrame(tick);
  }

  function launchPrideBout() {
    if (gpState.spinning) return;
    if (!gpState.drawn) {
      spinOpponentWheel();
      return;
    }
    var f1 = fighters[gpState.fighterIndex] || fighters[0];
    var f2 = fighters[gpState.currentOppIndex] || fighters[1] || fighters[0];
    var roundNames = ["OPENING ROUND", "QUARTERFINAL", "SEMIFINAL", "CHAMPIONSHIP FINAL"];
    var baseHp = Math.max(60, Number((f1.stats && f1.stats.maxHp) || 80));
    var condRatio = Math.max(0.55, 1.0 - gpState.p1PunchAccum * 0.0045);
    var p1MaxHp = Math.max(40, Math.round(baseHp * condRatio));

    closePrideOverlay();
    if (typeof window.startCustomFight === "function") {
      window.startCustomFight(f1.p1EngineId, f2.p2EngineId, Math.min(3, gpState.difficulty + (gpState.round >= 4 ? 1 : 0)), "pride", false, {
        grandPrix: {
          round: gpState.round,
          boutNumber: gpState.round,
          boutNum: gpState.round,
          totalBouts: 4,
          totalRounds: 4,
          oppName: f2.name,
          baseMaxHp: baseHp,
          p1MaxHp: p1MaxHp,
          p1StartHp: p1MaxHp,
          p1PunchAccum: gpState.p1PunchAccum,
          powerScale: 1.0 + (gpState.round - 1) * 0.06,
          speedScale: Math.max(0.86, 1.0 - (gpState.round - 1) * 0.03),
          subtitle: "PRIDE GRAND PRIX • " + (roundNames[gpState.round - 1] || "BOUT")
        }
      });
    }
  }

  function renderPrideScreen() {
    buildSelectGrid();
    if (window.BSMMA_FONT) {
      var hdr = el("pride-header-title");
      if (hdr) window.BSMMA_FONT.render(hdr, "PRIDE GRAND PRIX", { color: "#ffffff", scale: 2.3, outline: false, shadow: true, letterSpacing: 2 });
      var backInner = el("btn-pride-back") && el("btn-pride-back").querySelector(".fn-pill-inner");
      if (backInner) window.BSMMA_FONT.render(backInner, "BACK", { color: "#ff2442", scale: 1, outline: false, shadow: true, letterSpacing: 1 });
      var startBtn = el("btn-pride-enter");
      if (startBtn) window.BSMMA_FONT.render(startBtn, "ENTER WHEEL", { color: "#ffffff", scale: 1.85, outline: false, shadow: true, letterSpacing: 2 });
      var actBtn = el("btn-pride-action");
      if (actBtn) window.BSMMA_FONT.render(actBtn, gpState.drawn ? "FIGHT" : "SPIN WHEEL", { color: "#ffffff", scale: 1.9, outline: false, shadow: true, letterSpacing: 2 });
      var newBtn = el("btn-pride-new");
      if (newBtn) window.BSMMA_FONT.render(newBtn, "NEW RUN", { color: "#ffffff", scale: 1.85, outline: false, shadow: true, letterSpacing: 2 });
      var champTitle = el("pride-champ-title");
      if (champTitle) window.BSMMA_FONT.render(champTitle, gpState.phase === "eliminated" ? "ELIMINATED" : "PRIDE CHAMPION", { color: gpState.phase === "eliminated" ? "#ff2442" : "#ffee00", scale: 2.3, outline: false, shadow: true, letterSpacing: 2 });
    }

    el("pride-phase-select").hidden = (gpState.phase !== "select");
    el("pride-phase-wheel").hidden = (gpState.phase !== "wheel");
    el("pride-phase-end").hidden = (gpState.phase !== "champion" && gpState.phase !== "eliminated");

    if (gpState.phase === "select") {
      var f = fighters[gpState.fighterIndex] || fighters[0];
      if (f) {
        var sp = splitName(f.name);
        el("pride-first-name").textContent = sp.first;
        el("pride-last-name").textContent = sp.last;
        el("pride-stars").innerHTML = starsSvg(computeStars(f), "sel");
        if (window.BSMMA_RENDERER) window.BSMMA_RENDERER.renderFighterFaceOff(el("pride-faceoff-img"), f, true);
      }
      [1, 2, 3].forEach(function (d) {
        var b = el("btn-pride-diff-" + d);
        if (!b) return;
        b.classList.toggle("active", gpState.difficulty === d);
        var inner = b.querySelector(".fn-pill-inner");
        var lbl = inner && inner.getAttribute("data-px-label");
        if (inner && lbl && window.BSMMA_FONT) {
          window.BSMMA_FONT.render(inner, lbl, { color: gpState.difficulty === d ? "#ffffff" : "#ff2442", scale: 0.72, outline: false, shadow: true, letterSpacing: 1 });
        }
      });
      var tiles = el("pride-roster-grid") ? el("pride-roster-grid").querySelectorAll(".fn-portrait-tile") : [];
      tiles.forEach(function (t, i) { t.classList.toggle("selected", i === gpState.fighterIndex); });
    } else if (gpState.phase === "wheel") {
      drawWheelCanvas();
      var roundLabels = ["BOUT 1 OF 4 — OPENING ROUND", "BOUT 2 OF 4 — QUARTERFINAL", "BOUT 3 OF 4 — SEMIFINAL", "BOUT 4 OF 4 — CHAMPIONSHIP FINAL"];
      el("pride-round-label").textContent = roundLabels[gpState.round - 1] || "PRIDE GRAND PRIX";
      var pf = fighters[gpState.fighterIndex] || fighters[0];
      var condPct = Math.max(45, Math.round(100 - gpState.p1PunchAccum * 0.45));
      el("pride-player-card").innerHTML =
        '<img src="./' + pf.portrait + '" alt=""><div><div style="font-size:19px;font-weight:700;color:#ffee00;">' + pf.name + '</div>' +
        '<div style="font-size:14px;color:#cbd5e1;">Condition: ' + condPct + '%</div></div>';

      if (gpState.drawn && fighters[gpState.currentOppIndex]) {
        updateLiveOppCard(gpState.currentOppIndex, true);
      } else {
        updateLiveOppCard(-1, false);
      }
    } else {
      var cf = fighters[gpState.fighterIndex] || fighters[0];
      el("pride-trophy-img").hidden = (gpState.phase === "eliminated");
      el("pride-end-sub").textContent = gpState.phase === "champion"
        ? (cf.name + " conquered the PRIDE Grand Prix wheel!")
        : (cf.name + " was eliminated in Bout " + gpState.round + " of 4.");
    }
  }

  function openPrideOverlay() {
    window.__PRIDE_WHEEL_OPEN__ = true;
    window.__GRAND_PRIX_OPEN__ = true;
    var scr = el("screen-pride-gp");
    if (scr) scr.hidden = false;
    scalePrideStage();
    renderPrideScreen();
  }

  function closePrideOverlay() {
    window.__PRIDE_WHEEL_OPEN__ = false;
    window.__GRAND_PRIX_OPEN__ = false;
    var scr = el("screen-pride-gp");
    if (scr) scr.hidden = true;
  }

  window.openGrandPrixMode = function () {
    gpState.phase = "select";
    openPrideOverlay();
  };

  window.closeGrandPrixMode = function () {
    closePrideOverlay();
  };

  window.abortGrandPrixRun = function () {
    gpState.phase = "select";
    gpState.drawn = false;
    gpState.spinning = false;
  };

  window.onGrandPrixFightComplete = function (result) {
    window.__PRIDE_WHEEL_OPEN__ = true;
    window.__GRAND_PRIX_OPEN__ = true;
    var won = !!(result && result.won);
    if (!won) {
      gpState.phase = "eliminated";
    } else if (gpState.round >= 4) {
      gpState.phase = "champion";
    } else {
      gpState.pool = gpState.pool.filter(function (idx) { return idx !== gpState.currentOppIndex; });
      gpState.round += 1;
      gpState.currentOppIndex = -1;
      gpState.drawn = false;
      gpState.p1PunchAccum = Math.min(80, gpState.p1PunchAccum + 18);
      gpState.phase = "wheel";
    }
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(openPrideOverlay);
    } else {
      openPrideOverlay();
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    var back = el("btn-pride-back");
    if (back) back.onclick = function () {
      if (window.BSMMA_MENU && window.BSMMA_MENU.fadeWithAction) {
        window.BSMMA_MENU.fadeWithAction(function () {
          closePrideOverlay();
          if (window.BSMMA_MENU.openModes) window.BSMMA_MENU.openModes();
        });
      } else {
        closePrideOverlay();
      }
    };
    [1, 2, 3].forEach(function (d) {
      var b = el("btn-pride-diff-" + d);
      if (b) b.onclick = function () { gpState.difficulty = d; renderPrideScreen(); };
    });
    var enter = el("btn-pride-enter");
    if (enter) enter.onclick = startNewWheelRun;
    var act = el("btn-pride-action");
    if (act) act.onclick = launchPrideBout;
    var newBtn = el("btn-pride-new");
    if (newBtn) newBtn.onclick = function () { gpState.phase = "select"; renderPrideScreen(); };

    window.addEventListener("keydown", function (e) {
      if (!window.__PRIDE_WHEEL_OPEN__) return;
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        if (back) back.click();
      } else if (gpState.phase === "select") {
        var len = fighters.length;
        if (e.key === "ArrowLeft") { e.preventDefault(); gpState.fighterIndex = (gpState.fighterIndex - 1 + len) % len; renderPrideScreen(); }
        else if (e.key === "ArrowRight") { e.preventDefault(); gpState.fighterIndex = (gpState.fighterIndex + 1) % len; renderPrideScreen(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); gpState.fighterIndex = (gpState.fighterIndex - 5 + len) % len; renderPrideScreen(); }
        else if (e.key === "ArrowDown") { e.preventDefault(); gpState.fighterIndex = (gpState.fighterIndex + 5) % len; renderPrideScreen(); }
        else if (e.key === "Enter") { e.preventDefault(); startNewWheelRun(); }
      } else if (gpState.phase === "wheel" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        launchPrideBout();
      }
    });
  });
})();
