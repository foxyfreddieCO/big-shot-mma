/**
 * BIG SHOT MMA — Online Hub (Magma Bars + 16-Bit Broadcast Panel)
 * & Live Match Room (Fight Now Face-Off Style)
 */
(function () {
  "use strict";

  var hubRefreshTimer = null;
  var activeNavIdx = 0; // 0: Public Rooms, 1: Create Public, 2: Private Room, 3: Quick Match
  var guestBlockHeld = false;
  var lastStartedMatchSeq = 0;
  var NAV_IDS = ["btn-ol-nav-0", "btn-ol-nav-1", "btn-ol-nav-2", "btn-ol-nav-3"];
  var PANE_TITLES = ["PUBLIC ROOMS", "CREATE PUBLIC ROOM", "PRIVATE PASSWORD ROOM", "QUICK MATCH"];

  function el(id) { return document.getElementById(id); }

  // Note: sound-fx.js already plays click SFX globally on every <button> click!
  // Only play explicit sfxNav/sfxBack where no global button click runs (e.g. keyboard nav / hover).
  function sfxSelect() {}
  function sfxNav() {
    if (window.BSMMA_SFX && typeof window.BSMMA_SFX.playNav === "function") window.BSMMA_SFX.playNav();
  }
  function sfxBack() {
    if (window.BSMMA_SFX && typeof window.BSMMA_SFX.playBack === "function") window.BSMMA_SFX.playBack();
  }
  function doFade(fn) {
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(fn);
    } else if (typeof fn === "function") {
      fn();
    }
  }

  var remoteCafCache = { p1Key: "", p1Entry: null, p2Key: "", p2Entry: null };

  function getFighters() {
    var reg = window.BSMMA_REGISTRY || { fighters: [] };
    var list = (reg.fighters || []).slice();
    var customs = (window.__CUSTOM_FIGHTERS__ && Array.isArray(window.__CUSTOM_FIGHTERS__.custom))
      ? window.__CUSTOM_FIGHTERS__.custom
      : [];
    customs.forEach(function (c) {
      if (!c || !c.id || Number(c.id) >= 950) return;
      var pUri = c.portraitUrl || c.portrait || (c.assets && c.assets.portrait) || "";
      list.push({
        id: "caf_" + c.id,
        name: String(c.name || "CUSTOM FIGHTER").toUpperCase(),
        p1EngineId: Number(c.id),
        p2EngineId: Number(c.id),
        portrait: pUri,
        faceOffP1: c.faceOffP1 || "",
        faceOffP2: c.faceOffP2 || "",
        isCAF: true,
        stats: {
          maxHp: c.maxHp || 80,
          power: c.power || 1.15,
          chin: c.chin || 5,
          speed: c.speed || 5
        }
      });
    });
    return list;
  }

  function resolvePortraitSrc(p) {
    if (!p) return "";
    if (p.indexOf("data:") === 0 || p.indexOf("http") === 0 || p.indexOf("./") === 0) return p;
    return "./" + p;
  }

  function getCafPayloadForFighter(f) {
    if (!f || !f.isCAF || !window.CAF_ENGINE || typeof window.CAF_ENGINE.getConfigById !== "function") return null;
    var cfg = window.CAF_ENGINE.getConfigById(f.p1EngineId);
    if (!cfg) return null;
    return {
      name: cfg.name,
      skinHex: cfg.skinHex,
      hairStyle: cfg.hairStyle,
      hairHex: cfg.hairHex,
      beardStyle: cfg.beardStyle,
      shortsHex: cfg.shortsHex,
      trimHex: cfg.trimHex,
      gloveHex: cfg.gloveHex,
      archetype: cfg.archetype,
      points: cfg.points
    };
  }

  function ensureRemoteCafCompiled(side, cafCfg, onReady) {
    if (!cafCfg || !window.CAF_ENGINE || typeof window.CAF_ENGINE.registerRemoteCaf !== "function") return null;
    var key = JSON.stringify(cafCfg);
    var kProp = side === "p1" ? "p1Key" : "p2Key";
    var eProp = side === "p1" ? "p1Entry" : "p2Entry";
    if (remoteCafCache[kProp] === key && remoteCafCache[eProp]) {
      return remoteCafCache[eProp];
    }
    remoteCafCache[kProp] = key;
    var slotId = side === "p1" ? 951 : 952;
    window.CAF_ENGINE.registerRemoteCaf(cafCfg, slotId).then(function (entry) {
      if (entry && remoteCafCache[kProp] === key) {
        remoteCafCache[eProp] = {
          id: "caf_" + slotId,
          name: entry.name,
          p1EngineId: slotId,
          p2EngineId: slotId,
          portrait: entry.portraitUrl || "",
          faceOffP1: entry.faceOffP1 || "",
          faceOffP2: entry.faceOffP2 || "",
          isCAF: true,
          stats: { maxHp: entry.maxHp, power: entry.power, chin: entry.chin, speed: entry.speed }
        };
        if (typeof onReady === "function") onReady(remoteCafCache[eProp]);
      }
    });
    return remoteCafCache[eProp];
  }

  function getVenues() {
    var reg = window.BSMMA_REGISTRY || { venues: [] };
    return reg.venues || [];
  }

  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function scaleOnlineStages() {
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
    ["ol-hub-stage", "ol-room-stage"].forEach(function (id) {
      var st = el(id);
      if (!st) return;
      st.style.width = logicalW + "px";
      st.style.height = logicalH + "px";
      st.style.transform = "scale(" + scale.toFixed(5) + ")";
      st.style.transformOrigin = "center center";
    });
  }

  function splitFighterName(fullName) {
    var parts = String(fullName || "FIGHTER").trim().split(/\s+/);
    if (parts.length <= 1) return { first: parts[0] || "", last: "" };
    return { first: parts[0], last: parts.slice(1).join(" ") };
  }

  function computeStarRating(fighter) {
    if (fighter && typeof fighter.rating === "number" && fighter.rating > 0) {
      return Math.max(1.0, Math.min(5.0, Math.round(fighter.rating * 2) / 2));
    }
    var s = (fighter && fighter.stats) ? fighter.stats : {};
    var hp = Number(s.maxHp || 75);
    var pwr = Number(s.power || 1.0);
    var chin = Number(s.chin || 5);
    var spd = Number(s.speed || 5);
    var score = ((hp - 55) / 65) * 0.25 + ((pwr - 0.7) / 1.05) * 0.35 + ((chin - 3) / 6) * 0.20 + ((spd - 4) / 5) * 0.20;
    var raw = 3.2 + Math.max(0, Math.min(1, score)) * 1.8;
    return Math.max(3.0, Math.min(5.0, Math.round(raw * 2) / 2));
  }

  function renderStarsSvg(rating, side) {
    var out = "";
    var starPath = "M12 1.5 L14.55 9.2 L22.6 9.2 L16.1 13.95 L18.55 21.6 L12 16.9 L5.45 21.6 L7.9 13.95 L1.4 9.2 L9.45 9.2 Z";
    for (var i = 1; i <= 5; i++) {
      if (rating >= i) {
        out += '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + starPath + '" fill="#ffee00"/></svg>';
      } else if (rating >= i - 0.5) {
        var gid = "ol_hs_" + (side || "x") + "_" + i + "_" + Math.round(rating * 10);
        out += '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="' + gid + '"><stop offset="50%" stop-color="#ffee00" stop-opacity="1"/><stop offset="50%" stop-color="#ffee00" stop-opacity="0"/></linearGradient></defs><path d="' + starPath + '" fill="url(#' + gid + ')" stroke="#ffee00" stroke-width="1.35" stroke-linejoin="miter"/></svg>';
      } else {
        out += '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + starPath + '" fill="none" stroke="#ffee00" stroke-width="1.35" stroke-linejoin="miter" opacity="0.72"/></svg>';
      }
    }
    return out;
  }

  function showFeedback(msg, isSuccess) {
    var box = el("ol-hub-error");
    if (!box) return;
    if (!msg) {
      box.hidden = true;
      box.textContent = "";
      box.classList.remove("success");
    } else {
      box.hidden = false;
      box.textContent = msg;
      box.classList.toggle("success", !!isSuccess);
    }
  }

  function renderMagmaNav() {
    NAV_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      var isSel = (idx === activeNavIdx);
      btn.classList.toggle("selected", isSel);
      var pill = btn.querySelector(".mm-title-pill");
      var title = btn.getAttribute("data-ol-title") || "";
      if (pill && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(pill, title, {
          color: isSel ? "#000000" : "#ffffff",
          scale: 1.55,
          outline: false,
          shadow: !isSel,
          letterSpacing: 1
        });
      }
      var pane = el("ol-pane-" + idx);
      if (pane) pane.hidden = !isSel;
    });
  }

  function renderPixelHeaders() {
    if (!window.BSMMA_FONT || typeof window.BSMMA_FONT.render !== "function") return;
    var h = el("ol-hub-title");
    if (h) window.BSMMA_FONT.render(h, "ONLINE ARENA", { color: "#ffffff", scale: 1.55, outline: false, shadow: true, letterSpacing: 1 });
    var rh = el("ol-room-title");
    if (rh) window.BSMMA_FONT.render(rh, "ONLINE MATCH", { color: "#ffffff", scale: 1.35, outline: false, shadow: true, letterSpacing: 1 });

    PANE_TITLES.forEach(function (txt, idx) {
      var pt = el("ol-pane-title-" + idx);
      if (pt) window.BSMMA_FONT.render(pt, txt, { color: "#ffffff", scale: 1.2, outline: false, shadow: true, letterSpacing: 1 });
    });

    var createBtn = el("btn-ol-create-public");
    if (createBtn) window.BSMMA_FONT.render(createBtn, "CREATE", { color: "#ffffff", scale: 1.85, outline: false, shadow: true, letterSpacing: 2 });
    var quickBtn = el("btn-ol-quick-match");
    if (quickBtn) window.BSMMA_FONT.render(quickBtn, "FIGHT", { color: "#ffffff", scale: 1.85, outline: false, shadow: true, letterSpacing: 2 });

    ["btn-ol-hub-back", "btn-ol-room-leave", "btn-ol-refresh"].forEach(function (bid) {
      var b = el(bid);
      if (!b) return;
      var inner = b.querySelector(".fn-pill-inner");
      var lbl = inner && inner.getAttribute("data-px-label");
      var sc = bid === "btn-ol-refresh" ? 0.72 : 0.95;
      var col = bid === "btn-ol-refresh" ? "#ffffff" : "#ff2442";
      if (inner && lbl) window.BSMMA_FONT.render(inner, lbl, { color: col, scale: sc, outline: false, shadow: true, letterSpacing: 1 });
    });
  }

  async function refreshPublicRooms() {
    var OL = window.BSMMA_ONLINE;
    if (!OL) return;
    var listEl = el("ol-room-list");
    var dot = el("ol-server-dot");
    var res = await OL.listRooms();
    if (!res || !res.ok) {
      if (dot) {
        dot.classList.add("offline");
        dot.textContent = res && res.offlineFile ? "LOCAL FILE" : "OFFLINE";
      }
      if (listEl) {
        listEl.innerHTML = '<div class="ol-empty">' +
          ((res && res.error) ? escapeHtml(res.error) : "Cannot connect to Online Server.") +
          (window.location.protocol === "file:" ? '<br><br>Play on your Vercel URL or paste your Vercel Server URL below!' : '') +
        '</div>';
      }
      return;
    }

    if (dot) {
      dot.classList.remove("offline");
      dot.textContent = res.storage === "upstash_redis" ? "ONLINE · LIVE" : "ONLINE · LOCAL";
    }

    var rooms = (res.rooms || []).filter(function (r) { return !r.isPrivate; });
    if (!listEl) return;
    if (!rooms.length) {
      listEl.innerHTML = '<div class="ol-empty">No open public rooms right now.<br>Pick <b>CREATE PUBLIC</b> or <b>QUICK MATCH</b> on the left to host one!</div>';
      return;
    }
    var venues = getVenues();
    listEl.innerHTML = rooms.map(function (r) {
      var vName = (venues[r.venueIndex] && venues[r.venueIndex].name) ? venues[r.venueIndex].name : "UFC OCTAGON";
      var isFull = r.players >= 2;
      return '<div class="ol-room-row">' +
        '<div>' +
          '<div class="ol-room-name">' + escapeHtml(r.roomName) + '</div>' +
          '<div class="ol-room-meta">HOST: ' + escapeHtml(r.hostName) + ' &nbsp;•&nbsp; ' + escapeHtml(vName) + ' &nbsp;•&nbsp; CODE: ' + escapeHtml(r.id) + '</div>' +
        '</div>' +
        '<span class="ol-badge ' + (isFull ? 'full' : 'open') + '">' + (isFull ? '2/2 FULL' : '1/2 OPEN') + '</span>' +
        '<button class="ol-join-btn" type="button" data-join-room="' + escapeHtml(r.id) + '" ' + (isFull ? 'disabled' : '') + '>JOIN</button>' +
      '</div>';
    }).join("");

    listEl.querySelectorAll("[data-join-room]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        sfxSelect();
        var rid = btn.getAttribute("data-join-room");
        showFeedback("JOINING ROOM " + rid + "...", true);
        var jr = await OL.joinRoom({ roomId: rid });
        if (!jr || !jr.ok) {
          showFeedback((jr && jr.error) || "Could not join room.", false);
          refreshPublicRooms();
        } else {
          doFade(openMatchRoomScreen);
        }
      });
    });
  }

  function renderHubRankBadge() {
    var OL = window.BSMMA_ONLINE;
    if (!OL || typeof OL.getOnlineRecord !== "function") return;
    var rec = OL.getOnlineRecord();
    var tierEl = el("ol-hub-rank-tier");
    if (tierEl) {
      tierEl.textContent = rec.rank + " • " + (rec.rating || 1000) + " RP";
      tierEl.style.color = (rec.rank.indexOf("CHAMP") !== -1) ? "#ffee00" : (rec.rank === "TOP 5" ? "#fb923c" : "#ffffff");
    }
    if (el("ol-hub-rank-rec")) el("ol-hub-rank-rec").textContent = rec.text;
    if (el("ol-hub-rank-streak")) {
      var stParts = [];
      if (rec.streak >= 2) stParts.push("🔥 " + rec.streak + " STREAK");
      if (rec.bestStreak >= 2) stParts.push("BEST: " + rec.bestStreak);
      el("ol-hub-rank-streak").textContent = stParts.length ? ("• " + stParts.join(" • ")) : "";
    }
  }

  function runMatchCountdown(onDone) {
    var ov = el("ol-countdown-overlay");
    var num = el("ol-cd-num");
    if (!ov || !num) {
      if (typeof onDone === "function") onDone();
      return;
    }
    ov.hidden = false;
    var steps = [
      { label: "3", color: "#ffffff", scale: 4.0 },
      { label: "2", color: "#ffee00", scale: 4.0 },
      { label: "1", color: "#ff4d6d", scale: 4.0 },
      { label: "FIGHT!", color: "#22c55e", scale: 3.1 }
    ];
    var idx = 0;
    function showStep() {
      if (idx >= steps.length) {
        ov.hidden = true;
        if (typeof onDone === "function") onDone();
        return;
      }
      var stp = steps[idx++];
      num.classList.remove("ol-cd-num");
      void num.offsetWidth;
      num.classList.add("ol-cd-num");
      if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(num, stp.label, { color: stp.color, scale: stp.scale, outline: false, shadow: true, letterSpacing: 2 });
      } else {
        num.textContent = stp.label;
      }
      if (idx < steps.length) sfxNav();
      else if (window.BSMMA_SFX && typeof window.BSMMA_SFX.playFightStart === "function") window.BSMMA_SFX.playFightStart();
      setTimeout(showStep, idx === steps.length ? 360 : 420);
    }
    showStep();
  }

  function openOnlineHub() {
    var OL = window.BSMMA_ONLINE;
    if (!OL) return;
    activeNavIdx = 0;
    window.__ONLINE_HUB_OPEN__ = true;
    var hub = el("screen-online-hub");
    var roomSc = el("screen-online-room");
    if (roomSc) roomSc.hidden = true;
    if (hub) hub.hidden = false;

    var tagEl = el("ol-player-tag");
    if (tagEl) tagEl.textContent = OL.getPlayerName();
    renderHubRankBadge();

    var srvWrap = el("ol-file-server-wrap");
    if (srvWrap) {
      srvWrap.hidden = (window.location.protocol !== "file:");
      var srvIn = el("ol-server-url-input");
      if (srvIn) srvIn.value = OL.getServerUrl();
    }

    renderPixelHeaders();
    renderMagmaNav();
    scaleOnlineStages();
    showFeedback("", false);
    refreshPublicRooms();

    if (hubRefreshTimer) clearInterval(hubRefreshTimer);
    hubRefreshTimer = setInterval(function () {
      if (!el("screen-online-hub") || el("screen-online-hub").hidden) return;
      refreshPublicRooms();
    }, 3000);
  }

  function closeOnlineHub() {
    window.__ONLINE_HUB_OPEN__ = false;
    if (hubRefreshTimer) { clearInterval(hubRefreshTimer); hubRefreshTimer = null; }
    var hub = el("screen-online-hub");
    if (hub) hub.hidden = true;
  }

  function openMatchRoomScreen() {
    closeOnlineHub();
    window.__ONLINE_HUB_OPEN__ = true;
    var roomSc = el("screen-online-room");
    if (roomSc) roomSc.hidden = false;
    renderPixelHeaders();
    scaleOnlineStages();
    buildRoomRosters();
    var st = window.BSMMA_ONLINE.getState();
    if (st.room) {
      if (st.room.status !== "fighting") lastStartedMatchSeq = st.room.matchSeq || 0;
      renderMatchRoom(st.room);
    }
  }

  function buildRoomRosters() {
    var fighters = getFighters();
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    var isHost = st.role === "host";

    function fill(gridId, enabled, onPick) {
      var g = el(gridId);
      if (!g) return;
      g.innerHTML = "";
      g.classList.toggle("ol-grid-locked", !enabled);
      fighters.forEach(function (f, idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "fn-portrait-tile";
        b.title = f.name;
        b.disabled = !enabled;
        var img = document.createElement("img");
        img.className = "px-img";
        img.src = resolvePortraitSrc(f.portrait);
        img.alt = f.name;
        b.appendChild(img);
        if (enabled) {
          b.addEventListener("click", function () {
            sfxSelect();
            onPick(idx, f);
          });
        }
        g.appendChild(b);
      });
    }

    fill("ol-p1-roster", isHost, function (idx, f) {
      OL.updateRoom({ p1Index: idx, p1Caf: getCafPayloadForFighter(f) });
    });
    fill("ol-p2-roster", !isHost, function (idx, f) {
      OL.updateRoom({ p2Index: idx, p2Caf: getCafPayloadForFighter(f) });
    });
  }

  function renderMatchRoom(room) {
    if (!room) return;
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    var isHost = st.role === "host";
    var fighters = getFighters();
    var venues = getVenues();

    var codeChip = el("ol-room-code-chip");
    if (codeChip) {
      codeChip.textContent = (room.isPrivate ? "PRIVATE · CODE: " : "PUBLIC · CODE: ") + room.id + " (COPY)";
      codeChip.setAttribute("data-code", room.id);
    }

    var nameLbl = el("ol-room-name-lbl");
    if (nameLbl) nameLbl.textContent = room.roomName;

    var rulesBtn = el("btn-ol-rules");
    if (rulesBtn && !rulesBtn.disabled || (rulesBtn && !isHost)) {
      var rMode = room.rules || "mma";
      rulesBtn.textContent = rMode === "boxing" ? "RULES: BOXING" : (rMode === "kickboxing" ? "RULES: KICKBOXING" : "RULES: MMA");
      rulesBtn.classList.toggle("boxing", rMode !== "mma");
      rulesBtn.disabled = !isHost;
    }

    var p1f = (!isHost && room.p1Caf)
      ? (ensureRemoteCafCompiled("p1", room.p1Caf, function () { renderMatchRoom(room); }) || fighters[0])
      : (fighters[room.p1Index] || fighters[0]);
    var p2f = (isHost && room.p2Caf)
      ? (ensureRemoteCafCompiled("p2", room.p2Caf, function () { renderMatchRoom(room); }) || fighters[1] || fighters[0])
      : (fighters[room.p2Index] || fighters[1] || fighters[0]);

    var p1Head = el("ol-p1-player");
    if (p1Head) p1Head.innerHTML = escapeHtml(room.hostName + (isHost ? " (YOU)" : "")) + ' <span class="ol-mini-rank">' + escapeHtml(room.hostRank || "ROOKIE") + '</span>';
    var p1Badge = el("ol-p1-ready-badge");
    if (p1Badge) {
      p1Badge.className = "ol-badge " + (room.hostReady ? "open" : "full");
      p1Badge.textContent = room.hostReady ? "READY" : "PICKING";
    }
    if (p1f) {
      var p1n = splitFighterName(p1f.name);
      if (el("ol-p1-first-name")) el("ol-p1-first-name").textContent = p1n.first;
      if (el("ol-p1-last-name")) el("ol-p1-last-name").textContent = p1n.last;
      if (el("ol-p1-stars")) el("ol-p1-stars").innerHTML = renderStarsSvg(computeStarRating(p1f), "p1");
      var p1Img = el("ol-p1-face");
      if (p1Img) {
        if (p1f.isCAF && p1f.faceOffP1) p1Img.src = p1f.faceOffP1;
        else if (window.BSMMA_RENDERER) window.BSMMA_RENDERER.renderFighterFaceOff(p1Img, p1f, true);
      }
    }

    var hasGuest = !!room.guestId;
    var seriesEl = el("ol-series-pill");
    if (seriesEl) {
      var totalS = (room.hostWins || 0) + (room.guestWins || 0);
      seriesEl.hidden = (!hasGuest || totalS <= 0);
      if (el("ol-series-p1")) el("ol-series-p1").textContent = String(room.hostWins || 0);
      if (el("ol-series-p2")) el("ol-series-p2").textContent = String(room.guestWins || 0);
    }

    var waitEl = el("ol-p2-waiting");
    var p2Face = el("ol-p2-face");
    if (waitEl) {
      waitEl.hidden = hasGuest;
      waitEl.style.display = hasGuest ? "none" : "flex";
    }
    if (p2Face) {
      p2Face.hidden = !hasGuest;
      p2Face.style.display = hasGuest ? "" : "none";
    }

    var p2Head = el("ol-p2-player");
    if (p2Head) {
      p2Head.innerHTML = hasGuest
        ? ('<span class="ol-mini-rank">' + escapeHtml(room.guestRank || "ROOKIE") + '</span> ' + escapeHtml(room.guestName + (!isHost ? " (YOU)" : "")))
        : "OPEN SLOT";
    }
    var p2Badge = el("ol-p2-ready-badge");
    if (p2Badge) {
      p2Badge.className = "ol-badge " + (room.guestReady ? "open" : (hasGuest ? "priv" : "full"));
      p2Badge.textContent = !hasGuest ? "WAITING" : (room.guestReady ? "READY" : "PICKING");
    }
    if (hasGuest && p2f) {
      var p2n = splitFighterName(p2f.name);
      if (el("ol-p2-first-name")) el("ol-p2-first-name").textContent = p2n.first;
      if (el("ol-p2-last-name")) el("ol-p2-last-name").textContent = p2n.last;
      if (el("ol-p2-stars")) el("ol-p2-stars").innerHTML = renderStarsSvg(computeStarRating(p2f), "p2");
      if (p2Face) {
        if (p2f.isCAF && p2f.faceOffP2) p2Face.src = p2f.faceOffP2;
        else if (window.BSMMA_RENDERER) window.BSMMA_RENDERER.renderFighterFaceOff(p2Face, p2f, false);
      }
    } else {
      if (el("ol-p2-first-name")) el("ol-p2-first-name").textContent = "WAITING";
      if (el("ol-p2-last-name")) el("ol-p2-last-name").textContent = "FOR P2";
      if (el("ol-p2-stars")) el("ol-p2-stars").innerHTML = "";
    }

    ["ol-p1-roster", "ol-p2-roster"].forEach(function (gid, sideIdx) {
      var g = el(gid);
      if (!g) return;
      var sel = sideIdx === 0 ? room.p1Index : room.p2Index;
      g.querySelectorAll(".fn-portrait-tile").forEach(function (t, i) {
        t.classList.toggle("selected", i === sel);
      });
    });

    var v = venues[room.venueIndex] || venues[0];
    if (v) {
      var vi = el("ol-venue-img");
      if (vi) vi.src = "./" + v.preview;
      if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        if (el("ol-venue-count")) window.BSMMA_FONT.render(el("ol-venue-count"), (room.venueIndex + 1) + "/" + venues.length, { color: "#ffffff", scale: 0.62, shadow: true, letterSpacing: 1 });
        if (el("ol-venue-name")) window.BSMMA_FONT.render(el("ol-venue-name"), v.name, { color: "#ffffff", scale: 0.72, shadow: true, letterSpacing: 1 });
      } else {
        if (el("ol-venue-count")) el("ol-venue-count").textContent = (room.venueIndex + 1) + "/" + venues.length;
        if (el("ol-venue-name")) el("ol-venue-name").textContent = v.name;
      }
    }
    var vPrev = el("btn-ol-venue-prev");
    var vNext = el("btn-ol-venue-next");
    if (vPrev) vPrev.disabled = !isHost;
    if (vNext) vNext.disabled = !isHost;

    var latestEl = el("ol-chat-latest");
    if (latestEl && Array.isArray(room.chat) && room.chat.length) {
      var lastMsg = room.chat[room.chat.length - 1];
      latestEl.innerHTML = lastMsg.sender === "SYSTEM"
        ? escapeHtml(lastMsg.text)
        : ('<b>' + escapeHtml(lastMsg.sender) + ':</b> ' + escapeHtml(lastMsg.text));
    }

    var myReady = isHost ? room.hostReady : room.guestReady;
    var rBtn = el("btn-ol-ready");
    var rWrap = el("ol-ready-wrap");
    if (rWrap) rWrap.classList.toggle("ol-ready-green", !!myReady);
    if (rBtn) {
      rBtn.disabled = !hasGuest || !st.dcReady;
      rBtn.classList.toggle("is-ready", !!myReady);
      var btnText = "WAITING";
      if (hasGuest && !st.dcReady) btnText = "CONNECTING";
      else if (hasGuest && room.hostReady && room.guestReady) btnText = "FIGHT!";
      else if (hasGuest && myReady) btnText = "LOCKED IN";
      else if (hasGuest) btnText = "READY";
      rBtn.setAttribute("aria-label", btnText);
      if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(rBtn, btnText, { color: "#ffffff", scale: 1.75, outline: false, shadow: true, letterSpacing: 2 });
      } else {
        rBtn.textContent = btnText;
      }
    }

    if (isHost && hasGuest && st.dcReady && room.hostReady && room.guestReady && !st.inOnlineFight) {
      launchHostOnlineFight(room);
    }
  }

  function updatePingDisplay(info) {
    var phaseLabel = (info && info.phase && info.phase !== "idle" && info.phase !== "init")
      ? ("P2P: " + String(info.phase).replace(/_/g, " ").toUpperCase())
      : "WAITING P2P";
    var modeTag = (info && info.mode === "CLOUD") ? "CLOUD LIVE" : ((info && info.mode === "RELAY") ? "RELAY LIVE" : "P2P LIVE");
    var txt = info && info.connected
      ? (modeTag + (info.pingMs != null ? (" · " + info.pingMs + "ms") : ""))
      : phaseLabel;
    var badge = el("ol-room-ping");
    if (badge) {
      badge.className = "ol-status-dot" + (info && info.connected ? "" : " offline");
      badge.textContent = txt;
    }
    var fpill = el("ol-fight-ping-txt");
    if (fpill) {
      fpill.textContent = "ONLINE" + (info && info.pingMs != null ? (" · " + info.pingMs + "ms") : "");
    }
  }

  var matchResultRecordedForSeq = -1;

  function launchHostOnlineFight(room) {
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    st.inOnlineFight = true;
    window.__ONLINE_FIGHT_ACTIVE__ = true;
    window.__ONLINE_ROLE__ = "host";

    var fighters = getFighters();
    var venues = getVenues();
    var f1 = fighters[room.p1Index] || fighters[0];
    var f2 = (room.p2Caf && remoteCafCache.p2Entry) ? remoteCafCache.p2Entry : (fighters[room.p2Index] || fighters[1] || fighters[0]);
    var v = venues[room.venueIndex] || venues[0];
    var rModeLaunch = room.rules || "mma";
    var extraMode = rModeLaunch === "boxing"
      ? { mode: "classic_boxing", boxingMode: true, noGrappling: true, oppName: f2.name }
      : (rModeLaunch === "kickboxing"
        ? { mode: "kickboxing", kickboxingMode: true, boxingGloves: true, noGrappling: true, oppName: f2.name }
        : null);

    var matchSeed = Math.floor(Math.random() * 2147483000) + 1;
    var nextSeq = (room.matchSeq || 0) + 1;
    lastStartedMatchSeq = nextSeq;

    resetRematchVotes();
    OL.updateRoom({ status: "fighting", hostReady: false, guestReady: false, matchSeed: matchSeed, bumpMatchSeq: true });
    OL.sendData({
      t: "fight_start",
      matchSeq: nextSeq,
      seed: matchSeed,
      p1Index: room.p1Index,
      p2Index: room.p2Index,
      p1Caf: room.p1Caf || null,
      p2Caf: room.p2Caf || null,
      rules: room.rules || "mma",
      venueIndex: room.venueIndex,
      hostName: room.hostName,
      guestName: room.guestName
    });

    runMatchCountdown(function () {
      var roomSc = el("screen-online-room");
      if (roomSc) roomSc.hidden = true;
      window.__ONLINE_HUB_OPEN__ = false;

      var pill = el("online-fight-pill");
      if (pill) pill.hidden = false;
      var fpill = el("ol-fight-ping-txt");
      if (fpill) fpill.textContent = (room.hostName || "P1") + " VS " + (room.guestName || "P2") + (rModeLaunch === "boxing" ? " • BOXING" : (rModeLaunch === "kickboxing" ? " • KICKBOXING" : ""));

      OL.setRngSeed(matchSeed);
      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.startOnlineHostFight === "function") {
        window.BSMMA_MENU.startOnlineHostFight({ f1: f1, f2: f2, venue: v, extraMode: extraMode });
      }
      setTimeout(function () {
        OL.startHostSyncLoop();
      }, 300);
    });
  }

  function enterGuestFightView(msg) {
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    if (st.inOnlineFight) return;
    if (msg && typeof msg.matchSeq === "number") {
      if (msg.matchSeq <= lastStartedMatchSeq) return;
      lastStartedMatchSeq = msg.matchSeq;
    }
    resetRematchVotes();
    st.inOnlineFight = true;
    window.__ONLINE_FIGHT_ACTIVE__ = true;
    window.__ONLINE_ROLE__ = "guest";

    var fighters = getFighters();
    var venues = getVenues();
    var p1Idx = (msg && typeof msg.p1Index === "number") ? msg.p1Index : (st.room ? st.room.p1Index : 0);
    var p2Idx = (msg && typeof msg.p2Index === "number") ? msg.p2Index : (st.room ? st.room.p2Index : 1);
    var vIdx  = (msg && typeof msg.venueIndex === "number") ? msg.venueIndex : (st.room ? st.room.venueIndex : 0);
    var p1CafCfg = (msg && msg.p1Caf) || (st.room && st.room.p1Caf) || null;
    var rules = (msg && msg.rules) || (st.room && st.room.rules) || "mma";
    if (p1CafCfg) ensureRemoteCafCompiled("p1", p1CafCfg);

    var f1 = (p1CafCfg && remoteCafCache.p1Entry) ? remoteCafCache.p1Entry : (fighters[p1Idx] || fighters[0]);
    var f2 = fighters[p2Idx] || fighters[1] || fighters[0];
    var v  = venues[vIdx] || venues[0];
    var extraMode = rules === "boxing"
      ? { mode: "classic_boxing", boxingMode: true, noGrappling: true, oppName: f2.name }
      : (rules === "kickboxing"
        ? { mode: "kickboxing", kickboxingMode: true, boxingGloves: true, noGrappling: true, oppName: f2.name }
        : null);

    runMatchCountdown(function () {
      window.__ONLINE_HUB_OPEN__ = false;
      if (msg && typeof msg.seed === "number") OL.setRngSeed(msg.seed);
      if (p1CafCfg && remoteCafCache.p1Entry) f1 = remoteCafCache.p1Entry;

      var roomSc = el("screen-online-room");
      if (roomSc) roomSc.hidden = true;
      var gStage = el("online-guest-stage");
      if (gStage) gStage.hidden = true;
      var pill = el("online-fight-pill");
      if (pill) pill.hidden = false;
      var fpill = el("ol-fight-ping-txt");
      if (fpill && st.room) fpill.textContent = (st.room.hostName || "P1") + " VS " + (st.room.guestName || "P2") + (rules === "boxing" ? " • BOXING" : (rules === "kickboxing" ? " • KICKBOXING" : ""));

      // Render the REAL native 60fps fight on Guest's screen (crisp pixels + native audio!)
      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.startOnlineHostFight === "function") {
        window.BSMMA_MENU.startOnlineHostFight({ f1: f1, f2: f2, venue: v, extraMode: extraMode });
      }
    });
  }

  // ==================== ONLINE POST-FIGHT REMATCH VOTING (0/2 -> 1/2 -> 2/2) ====================
  var rematchVotes = { host: false, guest: false };
  var rematchLaunching = false;

  function resetRematchVotes() {
    rematchVotes.host = false;
    rematchVotes.guest = false;
    rematchLaunching = false;
  }

  function updateRematchVoteUI() {
    var OL = window.BSMMA_ONLINE;
    var st = OL ? OL.getState() : null;
    var myRole = st && st.role === "guest" ? "guest" : "host";
    var count = (rematchVotes.host ? 1 : 0) + (rematchVotes.guest ? 1 : 0);
    if (typeof window.BSMMA_UPDATE_REMATCH_BTN === "function") {
      window.BSMMA_UPDATE_REMATCH_BTN(count, !!rematchVotes[myRole]);
    }
    if (count >= 2 && !rematchLaunching && st && st.room) {
      rematchLaunching = true;
      setTimeout(function () {
        resetRematchVotes();
        if (st.role === "host") {
          st.inOnlineFight = false;
          if (typeof window.BSMMA_CLOSE_POST_FIGHT_FOR_REMATCH === "function") {
            window.BSMMA_CLOSE_POST_FIGHT_FOR_REMATCH(function () {
              launchHostOnlineFight(st.room);
            });
          } else {
            launchHostOnlineFight(st.room);
          }
        } else {
          // Guest closes Post-Fight Stats and prepares to receive Host's match_start!
          st.inOnlineFight = false;
          if (typeof window.BSMMA_CLOSE_POST_FIGHT_FOR_REMATCH === "function") {
            window.BSMMA_CLOSE_POST_FIGHT_FOR_REMATCH();
          }
        }
      }, 420);
    }
  }

  window.BSMMA_ONLINE_VOTE_REMATCH = function () {
    var OL = window.BSMMA_ONLINE;
    if (!OL) return;
    var st = OL.getState();
    var myRole = st && st.role === "guest" ? "guest" : "host";
    if (rematchVotes[myRole]) return;
    rematchVotes[myRole] = true;
    OL.sendData({ t: "rematch_vote", role: myRole, voted: true });
    updateRematchVoteUI();
  };

  window.BSMMA_ONLINE_ON_REMATCH_VOTE = function (role, voted) {
    if (role === "host" || role === "guest") {
      rematchVotes[role] = !!voted;
      updateRematchVoteUI();
    }
  };

  window.BSMMA_ONLINE_CLEAR_REMATCH_VOTE = function () {
    var OL = window.BSMMA_ONLINE;
    if (OL) {
      var st = OL.getState();
      var myRole = st && st.role === "guest" ? "guest" : "host";
      if (rematchVotes[myRole]) {
        OL.sendData({ t: "rematch_vote", role: myRole, voted: false });
      }
    }
    resetRematchVotes();
  };

  window.BSMMA_ONLINE_SYNC_REMATCH_BTN = function () {
    updateRematchVoteUI();
  };

  // Record Online Win/Loss + Win Streak + Room Series Scoreboard on Match End!
  window.BSMMA_ONLINE_ON_MATCH_END = function (winnerRole) {
    var OL = window.BSMMA_ONLINE;
    if (!OL || !winnerRole) return;
    var st = OL.getState();
    if (matchResultRecordedForSeq === lastStartedMatchSeq) return;
    matchResultRecordedForSeq = lastStartedMatchSeq;

    var iWon = (st.role === winnerRole);
    var isFinish = !!(window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.hasClip === "function" && window.BSMMA_REPLAY.hasClip());
    var rec = OL.recordOnlineResult(iWon, isFinish);
    renderHubRankBadge();
    if (st.role === "host" && st.room) {
      OL.updateRoom({ winner: winnerRole, hostRank: rec.rank, hostRecord: rec.text });
    } else if (st.role === "guest" && st.room) {
      OL.updateRoom({ guestRank: rec.rank, guestRecord: rec.text });
    }
  };

  function exitOnlineFightToRoom() {
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    OL.clearRngSeed();
    resetRematchVotes();
    st.inOnlineFight = false;
    window.__ONLINE_FIGHT_ACTIVE__ = false;
    window.__ONLINE_ROLE__ = null;
    window.__EXTRA_MODE_FIGHT__ = null;

    if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.cleanup === "function") {
      window.BSMMA_GRAPPLING.cleanup();
    }
    if (typeof window.BSMMA_CLOSE_POST_FIGHT_FOR_REMATCH === "function") {
      window.BSMMA_CLOSE_POST_FIGHT_FOR_REMATCH();
    }
    if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
    if (typeof window.exitFightToMenuScene === "function") window.exitFightToMenuScene();

    if (st.role === "host") {
      OL.stopHostCanvasStream();
      OL.sendData({ t: "return_lobby" });
      OL.updateRoom({ status: "lobby", hostReady: false, guestReady: false });
    }

    var gStage = el("online-guest-stage");
    if (gStage) gStage.hidden = true;
    var pill = el("online-fight-pill");
    if (pill) pill.hidden = true;
    if (window.BSMMA_MUSIC) window.BSMMA_MUSIC.setFightSuppressed(false);

    if (st.room) {
      openMatchRoomScreen();
      renderMatchRoom(st.room);
    } else if (window.BSMMA_MENU && typeof window.BSMMA_MENU.returnToMain === "function") {
      window.BSMMA_MENU.returnToMain();
    }
  }

  function bindGuestControls() {
    window.addEventListener("keydown", function (e) {
      var OL = window.BSMMA_ONLINE;
      if (!OL) return;
      var st = OL.getState();
      if (st.role !== "guest" || !st.inOnlineFight) return;
      var code = e.keyCode || e.which;

      if (code === 39 || code === 68) {
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("jab", true);
      } else if (code === 37 || code === 69) {
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("cross", true);
      } else if (code === 88 || code === 81) {
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("uppercut", true);
      } else if (code === 90) {
        e.preventDefault();
        if (!guestBlockHeld) {
          guestBlockHeld = true;
          OL.sendGuestInput("block", true);
        }
      } else if (code === 38 || code === 83 || code === 87) {
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("high_kick", true);
      } else if (code === 40 || code === 65) {
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("low_kick", true);
      } else if (code === 32 || code === 13) {
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("getup", true);
      }
    }, true);

    window.addEventListener("keyup", function (e) {
      var OL = window.BSMMA_ONLINE;
      if (!OL) return;
      var st = OL.getState();
      if (st.role !== "guest" || !st.inOnlineFight) return;
      var code = e.keyCode || e.which;
      if (code === 90 && guestBlockHeld) {
        guestBlockHeld = false;
        OL.sendGuestInput("block", false);
      }
    }, true);
  }

  function bindUIEvents() {
    var OL = window.BSMMA_ONLINE;
    if (!OL) return;

    // Left magma nav bars (hover + click)
    NAV_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      btn.addEventListener("mouseenter", function () {
        if (activeNavIdx !== idx) {
          activeNavIdx = idx;
          sfxNav();
          renderMagmaNav();
          showFeedback("", false);
          if (idx === 0) refreshPublicRooms();
        }
      });
      btn.addEventListener("click", function () {
        activeNavIdx = idx;
        sfxSelect();
        renderMagmaNav();
        showFeedback("", false);
        if (idx === 0) refreshPublicRooms();
      });
    });

    // Arrow-key nav on Online Hub when not typing inside an input
    window.addEventListener("keydown", function (e) {
      var hub = el("screen-online-hub");
      if (!hub || hub.hidden) return;
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeNavIdx = (activeNavIdx + 1) % NAV_IDS.length;
        sfxNav();
        renderMagmaNav();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeNavIdx = (activeNavIdx - 1 + NAV_IDS.length) % NAV_IDS.length;
        sfxNav();
        renderMagmaNav();
      } else if (e.key === "Escape") {
        e.preventDefault();
        sfxBack();
        doFade(function () {
          closeOnlineHub();
          if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
            window.BSMMA_MENU.showMainMenuImmediate();
          }
        });
      }
    });

    var rerollBtn = el("btn-ol-reroll-tag");
    if (rerollBtn) {
      rerollBtn.addEventListener("click", function () {
        sfxNav();
        var nextTag = OL.rerollPlayerName();
        var tagEl = el("ol-player-tag");
        if (tagEl) tagEl.textContent = nextTag;
      });
    }

    var saveSrv = el("btn-ol-save-server");
    if (saveSrv) {
      saveSrv.addEventListener("click", function () {
        sfxSelect();
        var v = el("ol-server-url-input") ? el("ol-server-url-input").value : "";
        OL.setServerUrl(v);
        refreshPublicRooms();
      });
    }

    var backBtn = el("btn-ol-hub-back");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        sfxBack();
        doFade(function () {
          closeOnlineHub();
          if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
            window.BSMMA_MENU.showMainMenuImmediate();
          }
        });
      });
    }

    var refBtn = el("btn-ol-refresh");
    if (refBtn) {
      refBtn.addEventListener("click", function () {
        sfxSelect();
        showFeedback("REFRESHING PUBLIC ROOMS...", true);
        refreshPublicRooms().then(function () {
          setTimeout(function () { showFeedback("", false); }, 900);
        });
      });
    }

    var qBtn = el("btn-ol-quick-match");
    if (qBtn) {
      qBtn.addEventListener("click", async function () {
        sfxSelect();
        showFeedback("SEARCHING FOR OPEN ARENA...", true);
        var res = await OL.quickMatch();
        if (!res || !res.ok) {
          showFeedback((res && res.error) || "Quick match failed.", false);
        } else {
          showFeedback("MATCH ROOM READY! CODE: " + res.room.id, true);
          doFade(openMatchRoomScreen);
        }
      });
    }

    var cPub = el("btn-ol-create-public");
    if (cPub) {
      cPub.addEventListener("click", async function () {
        sfxSelect();
        showFeedback("CREATING PUBLIC ROOM...", true);
        var res = await OL.createRoom({ isPrivate: false });
        if (!res || !res.ok) {
          showFeedback((res && res.error) || "Could not create room.", false);
        } else {
          showFeedback("PUBLIC ROOM CREATED! CODE: " + res.room.id, true);
          doFade(openMatchRoomScreen);
        }
      });
    }

    var cPriv = el("btn-ol-create-private");
    if (cPriv) {
      cPriv.addEventListener("click", async function () {
        sfxSelect();
        var pw = el("ol-priv-create-pw") ? el("ol-priv-create-pw").value : "";
        if (!pw.trim()) {
          showFeedback("PLEASE ENTER A PASSWORD FOR YOUR PRIVATE ROOM.", false);
          return;
        }
        showFeedback("CREATING PRIVATE ROOM...", true);
        var res = await OL.createRoom({ isPrivate: true, password: pw });
        if (!res || !res.ok) {
          showFeedback((res && res.error) || "Could not create private room.", false);
        } else {
          showFeedback("PRIVATE ROOM CREATED! CODE: " + res.room.id, true);
          doFade(openMatchRoomScreen);
        }
      });
    }

    var jPriv = el("btn-ol-join-private");
    if (jPriv) {
      jPriv.addEventListener("click", async function () {
        sfxSelect();
        var code = el("ol-priv-join-code") ? el("ol-priv-join-code").value : "";
        var pw = el("ol-priv-join-pw") ? el("ol-priv-join-pw").value : "";
        if (!code.trim()) {
          showFeedback("ENTER A ROOM CODE OR ROOM NAME.", false);
          return;
        }
        showFeedback("JOINING PRIVATE ROOM...", true);
        var res = await OL.joinRoom({ roomId: code, password: pw });
        if (!res || !res.ok) {
          showFeedback((res && res.error) || "Could not join private room.", false);
        } else {
          showFeedback("JOINED PRIVATE ROOM!", true);
          doFade(openMatchRoomScreen);
        }
      });
    }

    var leaveBtn = el("btn-ol-room-leave");
    if (leaveBtn) {
      leaveBtn.addEventListener("click", async function () {
        sfxBack();
        await OL.leaveRoom();
        doFade(openOnlineHub);
      });
    }

    var codeChip = el("ol-room-code-chip");
    if (codeChip) {
      codeChip.addEventListener("click", function () {
        var c = codeChip.getAttribute("data-code") || "";
        if (c && navigator.clipboard) {
          navigator.clipboard.writeText(c).catch(function () {});
          codeChip.textContent = "COPIED CODE: " + c + "!";
        }
      });
    }

    var rulesBtn = el("btn-ol-rules");
    var rulesBusy = false;
    if (rulesBtn) {
      rulesBtn.addEventListener("click", async function (e) {
        if (e) e.stopPropagation();
        rulesBtn.blur();
        var st = OL.getState();
        if (!st.room || st.role !== "host" || rulesBusy) return;
        rulesBusy = true;
        rulesBtn.disabled = true;
        var curR = st.room.rules || "mma";
        var nextRules = curR === "mma" ? "kickboxing" : (curR === "kickboxing" ? "boxing" : "mma");
        rulesBtn.textContent = nextRules === "boxing" ? "RULES: BOXING" : (nextRules === "kickboxing" ? "RULES: KICKBOXING" : "RULES: MMA");
        rulesBtn.classList.toggle("boxing", nextRules !== "mma");
        try {
          await OL.updateRoom({ rules: nextRules });
        } finally {
          setTimeout(function () {
            rulesBusy = false;
            var curSt = OL.getState();
            if (rulesBtn && curSt.room) rulesBtn.disabled = (curSt.role !== "host");
          }, 320);
        }
      });
    }

    var vPrev = el("btn-ol-venue-prev");
    var vNext = el("btn-ol-venue-next");
    if (vPrev) {
      vPrev.addEventListener("click", function () {
        sfxNav();
        var r = OL.getState().room;
        var vs = getVenues();
        if (!r || !vs.length) return;
        OL.updateRoom({ venueIndex: (r.venueIndex - 1 + vs.length) % vs.length });
      });
    }
    if (vNext) {
      vNext.addEventListener("click", function () {
        sfxNav();
        var r = OL.getState().room;
        var vs = getVenues();
        if (!r || !vs.length) return;
        OL.updateRoom({ venueIndex: (r.venueIndex + 1) % vs.length });
      });
    }

    var rBtn = el("btn-ol-ready");
    if (rBtn) {
      rBtn.addEventListener("click", function () {
        var st = OL.getState();
        if (!st.room) return;
        sfxSelect();
        if (st.role === "host") OL.updateRoom({ hostReady: !st.room.hostReady });
        else OL.updateRoom({ guestReady: !st.room.guestReady });
      });
    }

    document.querySelectorAll("[data-ol-emote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        sfxSelect();
        OL.updateRoom({ chatText: btn.getAttribute("data-ol-emote") });
      });
    });

    var leaveFightBtn = el("btn-ol-leave-fight");
    if (leaveFightBtn) {
      leaveFightBtn.addEventListener("click", async function () {
        if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
        if (typeof window.exitFightToMenuScene === "function") window.exitFightToMenuScene();
        await OL.leaveRoom();
        var gStage = el("online-guest-stage");
        if (gStage) gStage.hidden = true;
        var pill = el("online-fight-pill");
        if (pill) pill.hidden = true;
        if (window.BSMMA_MENU && typeof window.BSMMA_MENU.returnToMain === "function") {
          window.BSMMA_MENU.returnToMain();
        }
      });
    }

    OL.on("room_update", function (room) {
      var st = OL.getState();
      // Guaranteed fallback: if Guest missed the instant DataChannel fight_start packet,
      // launch automatically as soon as room.status === "fighting" with a new matchSeq!
      if (st.role === "guest" && !st.inOnlineFight && room && room.status === "fighting" && (room.matchSeq || 0) > lastStartedMatchSeq) {
        enterGuestFightView({
          matchSeq: room.matchSeq,
          seed: room.matchSeed || 1337,
          p1Index: room.p1Index,
          p2Index: room.p2Index,
          p1Caf: room.p1Caf || null,
          p2Caf: room.p2Caf || null,
          rules: room.rules || "mma",
          venueIndex: room.venueIndex
        });
        return;
      }
      if (!st.inOnlineFight && el("screen-online-room") && !el("screen-online-room").hidden) {
        renderMatchRoom(room);
      }
    });

    OL.on("rtc_state", function (info) {
      updatePingDisplay(info);
      var st = OL.getState();
      if (st.room && !st.inOnlineFight) renderMatchRoom(st.room);
    });

    OL.on("remote_stream", function (stream) {
      var vid = el("online-guest-video");
      var img = el("online-guest-frame");
      if (img) img.hidden = true;
      if (vid) {
        vid.hidden = false;
        vid.srcObject = stream;
        vid.play().catch(function () {
          vid.muted = true;
          vid.play().catch(function () {});
        });
      }
    });

    OL.on("relay_frame", function (dataUrl) {
      var vid = el("online-guest-video");
      var img = el("online-guest-frame");
      if (vid && (!vid.srcObject || vid.readyState < 2)) vid.hidden = true;
      if (img) {
        img.hidden = false;
        img.src = dataUrl;
      }
    });

    OL.on("data_message", function (msg) {
      if (msg.t === "fight_start") {
        enterGuestFightView(msg);
      } else if (msg.t === "return_lobby") {
        exitOnlineFightToRoom();
      }
    });

    OL.on("room_closed", function (ev) {
      if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
      if (typeof window.exitFightToMenuScene === "function") window.exitFightToMenuScene();
      var gStage = el("online-guest-stage");
      if (gStage) gStage.hidden = true;
      var pill = el("online-fight-pill");
      if (pill) pill.hidden = true;
      if (window.BSMMA_MUSIC) window.BSMMA_MUSIC.setFightSuppressed(false);
      openOnlineHub();
      showFeedback((ev && ev.reason) || "Room closed.", false);
    });

    OL.on("opponent_left", function () {
      var st = OL.getState();
      if (st.inOnlineFight) {
        exitOnlineFightToRoom();
      }
    });

    window.addEventListener("resize", scaleOnlineStages);
  }

  document.addEventListener("DOMContentLoaded", bindUIEvents);

  window.BSMMA_ONLINE_UI = {
    openHub: openOnlineHub,
    closeHub: closeOnlineHub,
    exitOnlineFightToRoom: exitOnlineFightToRoom,
    refreshRosters: function () {
      if (el("screen-online-room") && !el("screen-online-room").hidden) {
        buildRoomRosters();
        var st = window.BSMMA_ONLINE && window.BSMMA_ONLINE.getState();
        if (st && st.room) renderMatchRoom(st.room);
      }
    }
  };
})();
