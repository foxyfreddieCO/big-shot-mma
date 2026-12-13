/**
 * BIG SHOT MMA — Online Hub, Room Browser, Password Rooms & Live Match Room UI
 */
(function () {
  "use strict";

  var hubRefreshTimer = null;
  var activeHubTab = "public"; // "public" | "private"
  var lastRenderedMatchSeq = 0;
  var guestBlockHeld = false;

  function el(id) { return document.getElementById(id); }

  function getFighters() {
    var reg = window.BSMMA_REGISTRY || { fighters: [] };
    return reg.fighters || [];
  }

  function getVenues() {
    var reg = window.BSMMA_REGISTRY || { venues: [] };
    return reg.venues || [];
  }

  function scaleOnlineStages() {
    ["ol-hub-stage", "ol-room-stage"].forEach(function (id) {
      var st = el(id);
      if (!st) return;
      var s = Math.max(window.innerWidth / 1280, window.innerHeight / 720);
      st.style.transform = "scale(" + s + ")";
      st.style.transformOrigin = "center center";
    });
  }

  function showError(msg) {
    var box = el("ol-hub-error");
    if (!box) return;
    if (!msg) {
      box.hidden = true;
      box.textContent = "";
    } else {
      box.hidden = false;
      box.textContent = msg;
    }
  }

  function renderPixelHeaders() {
    if (!window.BSMMA_FONT || typeof window.BSMMA_FONT.render !== "function") return;
    var h = el("ol-hub-title");
    if (h) window.BSMMA_FONT.render(h, "ONLINE ARENA", { color: "#ffffff", scale: 1.55, outline: false, shadow: true, letterSpacing: 1 });
    var rh = el("ol-room-title");
    if (rh) window.BSMMA_FONT.render(rh, "ONLINE MATCH ROOM", { color: "#ffffff", scale: 1.45, outline: false, shadow: true, letterSpacing: 1 });
    var q = el("ol-quick-match-lbl");
    if (q) window.BSMMA_FONT.render(q, "QUICK MATCH", { color: "#ffffff", scale: 1.35, outline: false, shadow: true, letterSpacing: 2 });
    ["btn-ol-hub-back", "btn-ol-room-leave"].forEach(function (bid) {
      var b = el(bid);
      if (!b) return;
      var inner = b.querySelector(".fn-pill-inner");
      var lbl = inner && inner.getAttribute("data-px-label");
      if (inner && lbl) window.BSMMA_FONT.render(inner, lbl, { color: "#ff2442", scale: 0.95, outline: false, shadow: true, letterSpacing: 1 });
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
          ((res && res.error) ? res.error : "Cannot connect to Online Server.") +
          (window.location.protocol === "file:" ? '<br><br>Play on your Vercel site URL or enter your Vercel URL on the left!' : '') +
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
      listEl.innerHTML = '<div class="ol-empty">No open public rooms right now.<br>Click <b>QUICK MATCH</b> or <b>CREATE PUBLIC ROOM</b> to host one!</div>';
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
        '<span class="ol-badge ' + (isFull ? 'full' : 'open') + '">' + (isFull ? '2/2 IN MATCH' : '1/2 OPEN') + '</span>' +
        '<span style="font-size:12px;color:rgba(255,255,255,0.65);font-weight:700;">PUBLIC</span>' +
        '<button class="ol-action-btn primary" type="button" data-join-room="' + escapeHtml(r.id) + '" ' + (isFull ? 'disabled' : '') + '>JOIN</button>' +
      '</div>';
    }).join("");

    listEl.querySelectorAll("[data-join-room]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var rid = btn.getAttribute("data-join-room");
        showError("");
        var jr = await OL.joinRoom({ roomId: rid });
        if (!jr || !jr.ok) {
          showError((jr && jr.error) || "Could not join room.");
          refreshPublicRooms();
        } else {
          openMatchRoomScreen();
        }
      });
    });
  }

  function escapeHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function openOnlineHub() {
    var OL = window.BSMMA_ONLINE;
    if (!OL) return;
    window.__ONLINE_HUB_OPEN__ = true;
    var hub = el("screen-online-hub");
    var roomSc = el("screen-online-room");
    if (roomSc) roomSc.hidden = true;
    if (hub) hub.hidden = false;

    var tagIn = el("ol-player-tag");
    if (tagIn) tagIn.value = OL.getPlayerName();

    var srvWrap = el("ol-file-server-wrap");
    if (srvWrap) {
      srvWrap.hidden = (window.location.protocol !== "file:");
      var srvIn = el("ol-server-url-input");
      if (srvIn) srvIn.value = OL.getServerUrl();
    }

    renderPixelHeaders();
    scaleOnlineStages();
    showError("");
    switchHubTab(activeHubTab);
    refreshPublicRooms();

    if (hubRefreshTimer) clearInterval(hubRefreshTimer);
    hubRefreshTimer = setInterval(function () {
      if (!el("screen-online-hub") || el("screen-online-hub").hidden) return;
      refreshPublicRooms();
    }, 3500);
  }

  function closeOnlineHub() {
    window.__ONLINE_HUB_OPEN__ = false;
    if (hubRefreshTimer) { clearInterval(hubRefreshTimer); hubRefreshTimer = null; }
    var hub = el("screen-online-hub");
    if (hub) hub.hidden = true;
  }

  function switchHubTab(tab) {
    activeHubTab = tab;
    var tPub = el("ol-tab-public");
    var tPriv = el("ol-tab-private");
    var pPub = el("ol-pane-public");
    var pPriv = el("ol-pane-private");
    if (tPub) tPub.classList.toggle("active", tab === "public");
    if (tPriv) tPriv.classList.toggle("active", tab === "private");
    if (pPub) pPub.hidden = (tab !== "public");
    if (pPriv) pPriv.hidden = (tab !== "private");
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
    if (st.room) renderMatchRoom(st.room);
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
      fighters.forEach(function (f, idx) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ol-mini-tile";
        b.title = f.name;
        b.disabled = !enabled;
        var img = document.createElement("img");
        img.src = "./" + f.portrait;
        img.alt = f.name;
        b.appendChild(img);
        if (enabled) {
          b.addEventListener("click", function () {
            if (window.BSMMA_SFX) window.BSMMA_SFX.playSelect();
            onPick(idx);
          });
        }
        g.appendChild(b);
      });
    }

    fill("ol-p1-roster", isHost, function (idx) {
      OL.updateRoom({ p1Index: idx });
    });
    fill("ol-p2-roster", !isHost, function (idx) {
      OL.updateRoom({ p2Index: idx });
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
      codeChip.textContent = (room.isPrivate ? "PRIVATE · CODE: " : "PUBLIC · CODE: ") + room.id + " (CLICK TO COPY)";
      codeChip.setAttribute("data-code", room.id);
    }

    var nameLbl = el("ol-room-name-lbl");
    if (nameLbl) nameLbl.textContent = room.roomName;

    var p1f = fighters[room.p1Index] || fighters[0];
    var p2f = fighters[room.p2Index] || fighters[1] || fighters[0];

    var p1Head = el("ol-p1-player");
    if (p1Head) p1Head.textContent = room.hostName + (isHost ? " (YOU)" : "");
    var p1Badge = el("ol-p1-ready-badge");
    if (p1Badge) {
      p1Badge.className = "ol-badge " + (room.hostReady ? "open" : "full");
      p1Badge.textContent = room.hostReady ? "READY" : "PICKING";
    }
    var p1Name = el("ol-p1-fighter-name");
    if (p1Name && p1f) p1Name.textContent = p1f.name;
    if (p1f && window.BSMMA_RENDERER) {
      window.BSMMA_RENDERER.renderFighterFaceOff(el("ol-p1-face"), p1f, true);
    }

    var hasGuest = !!room.guestId;
    var waitEl = el("ol-p2-waiting");
    var p2Face = el("ol-p2-face");
    if (waitEl) waitEl.hidden = hasGuest;
    if (p2Face) p2Face.hidden = !hasGuest;

    var p2Head = el("ol-p2-player");
    if (p2Head) p2Head.textContent = hasGuest ? (room.guestName + (!isHost ? " (YOU)" : "")) : "WAITING FOR CHALLENGER...";
    var p2Badge = el("ol-p2-ready-badge");
    if (p2Badge) {
      p2Badge.className = "ol-badge " + (room.guestReady ? "open" : (hasGuest ? "priv" : "full"));
      p2Badge.textContent = !hasGuest ? "OPEN" : (room.guestReady ? "READY" : "PICKING");
    }
    var p2Name = el("ol-p2-fighter-name");
    if (p2Name) p2Name.textContent = hasGuest && p2f ? p2f.name : "—";
    if (hasGuest && p2f && window.BSMMA_RENDERER) {
      window.BSMMA_RENDERER.renderFighterFaceOff(p2Face, p2f, false);
    }

    // Highlight selected portraits
    ["ol-p1-roster", "ol-p2-roster"].forEach(function (gid, sideIdx) {
      var g = el(gid);
      if (!g) return;
      var sel = sideIdx === 0 ? room.p1Index : room.p2Index;
      g.querySelectorAll(".ol-mini-tile").forEach(function (t, i) {
        t.classList.toggle("selected", i === sel);
      });
    });

    // Venue display
    var v = venues[room.venueIndex] || venues[0];
    if (v) {
      var vi = el("ol-venue-img");
      if (vi) vi.src = "./" + v.preview;
      var vn = el("ol-venue-name");
      if (vn) vn.textContent = v.name;
    }
    var vPrev = el("btn-ol-venue-prev");
    var vNext = el("btn-ol-venue-next");
    if (vPrev) vPrev.disabled = !isHost;
    if (vNext) vNext.disabled = !isHost;

    // Chat log
    var clog = el("ol-chat-log");
    if (clog && Array.isArray(room.chat)) {
      clog.innerHTML = room.chat.map(function (c) {
        var isSys = c.sender === "SYSTEM";
        return '<div class="ol-chat-line' + (isSys ? ' sys' : '') + '">' +
          (isSys ? escapeHtml(c.text) : ('<b>' + escapeHtml(c.sender) + ':</b> ' + escapeHtml(c.text))) +
        '</div>';
      }).join("");
      clog.scrollTop = clog.scrollHeight;
    }

    // Ready button state
    var myReady = isHost ? room.hostReady : room.guestReady;
    var rBtn = el("btn-ol-ready");
    if (rBtn) {
      rBtn.disabled = !hasGuest || !st.dcReady;
      rBtn.classList.toggle("is-ready", !!myReady);
      if (!hasGuest) rBtn.textContent = "WAITING FOR OPPONENT...";
      else if (!st.dcReady) rBtn.textContent = "CONNECTING P2P...";
      else if (room.hostReady && room.guestReady) rBtn.textContent = "STARTING FIGHT...";
      else rBtn.textContent = myReady ? "LOCKED IN (CANCEL)" : "READY TO FIGHT";
    }

    // Host starts the match automatically once both players are READY and DataChannel is open!
    if (isHost && hasGuest && st.dcReady && room.hostReady && room.guestReady && !st.inOnlineFight) {
      launchHostOnlineFight(room);
    }
  }

  function updatePingDisplay(info) {
    var txt = info && info.connected
      ? ("P2P CONNECTED" + (info.pingMs != null ? (" · " + info.pingMs + "ms") : ""))
      : "WAITING P2P";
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

  function launchHostOnlineFight(room) {
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    st.inOnlineFight = true;
    window.__ONLINE_FIGHT_ACTIVE__ = true;
    window.__ONLINE_ROLE__ = "host";

    var fighters = getFighters();
    var venues = getVenues();
    var f1 = fighters[room.p1Index] || fighters[0];
    var f2 = fighters[room.p2Index] || fighters[1] || fighters[0];
    var v = venues[room.venueIndex] || venues[0];

    OL.updateRoom({ status: "fighting", hostReady: false, guestReady: false, bumpMatchSeq: true });
    OL.sendData({
      t: "fight_start",
      p1Index: room.p1Index,
      p2Index: room.p2Index,
      venueIndex: room.venueIndex,
      hostName: room.hostName,
      guestName: room.guestName
    });

    // Hide online room & launch real 2P match locally on Host!
    var roomSc = el("screen-online-room");
    if (roomSc) roomSc.hidden = true;
    window.__ONLINE_HUB_OPEN__ = false;

    var pill = el("online-fight-pill");
    if (pill) pill.hidden = false;

    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.startOnlineHostFight === "function") {
      window.BSMMA_MENU.startOnlineHostFight({ f1: f1, f2: f2, venue: v });
    }

    // Attach 60fps canvas + audio stream right after fight canvas is active
    setTimeout(function () {
      OL.startHostCanvasStream();
    }, 650);
  }

  function enterGuestFightView(msg) {
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    st.inOnlineFight = true;
    window.__ONLINE_FIGHT_ACTIVE__ = true;
    window.__ONLINE_ROLE__ = "guest";
    window.__ONLINE_HUB_OPEN__ = false;

    var roomSc = el("screen-online-room");
    if (roomSc) roomSc.hidden = true;
    var gStage = el("online-guest-stage");
    if (gStage) gStage.hidden = false;
    var pill = el("online-fight-pill");
    if (pill) pill.hidden = false;

    if (window.BSMMA_MUSIC) window.BSMMA_MUSIC.setFightSuppressed(true);

    var vid = el("online-guest-video");
    if (vid && st.remoteStream) {
      vid.srcObject = st.remoteStream;
      vid.play().catch(function () {});
    }
  }

  function exitOnlineFightToRoom() {
    var OL = window.BSMMA_ONLINE;
    var st = OL.getState();
    st.inOnlineFight = false;
    window.__ONLINE_FIGHT_ACTIVE__ = false;
    window.__ONLINE_ROLE__ = null;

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

  // Guest keyboard controls -> sent straight to Host as P2 actions!
  function bindGuestControls() {
    window.addEventListener("keydown", function (e) {
      var OL = window.BSMMA_ONLINE;
      if (!OL) return;
      var st = OL.getState();
      if (st.role !== "guest" || !st.inOnlineFight) return;
      var code = e.keyCode || e.which;

      if (code === 39 || code === 68) { // Right Arrow or D -> Jab
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("jab", true);
      } else if (code === 37 || code === 69) { // Left Arrow or E -> Cross
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("cross", true);
      } else if (code === 88 || code === 81) { // X or Q -> Uppercut
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("uppercut", true);
      } else if (code === 90) { // Z -> Block (hold)
        e.preventDefault();
        if (!guestBlockHeld) {
          guestBlockHeld = true;
          OL.sendGuestInput("block", true);
        }
      } else if (code === 38 || code === 83 || code === 87) { // Up Arrow or S or W -> High Kick
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("high_kick", true);
      } else if (code === 40 || code === 65) { // Down Arrow or A -> Low Kick
        e.preventDefault();
        if (!e.repeat) OL.sendGuestInput("low_kick", true);
      } else if (code === 32 || code === 13) { // Space or Enter -> Mash Get-Up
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

    var tagIn = el("ol-player-tag");
    if (tagIn) {
      tagIn.addEventListener("change", function () {
        tagIn.value = OL.setPlayerName(tagIn.value);
      });
    }

    var saveSrv = el("btn-ol-save-server");
    if (saveSrv) {
      saveSrv.addEventListener("click", function () {
        var v = el("ol-server-url-input") ? el("ol-server-url-input").value : "";
        OL.setServerUrl(v);
        refreshPublicRooms();
      });
    }

    var backBtn = el("btn-ol-hub-back");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        if (window.BSMMA_SFX) window.BSMMA_SFX.playBack();
        closeOnlineHub();
        if (window.BSMMA_MENU && typeof window.BSMMA_MENU.returnToMain === "function") {
          window.BSMMA_MENU.returnToMain();
        }
      });
    }

    var tPub = el("ol-tab-public");
    var tPriv = el("ol-tab-private");
    if (tPub) tPub.addEventListener("click", function () { switchHubTab("public"); refreshPublicRooms(); });
    if (tPriv) tPriv.addEventListener("click", function () { switchHubTab("private"); });

    var refBtn = el("btn-ol-refresh");
    if (refBtn) refBtn.addEventListener("click", function () { refreshPublicRooms(); });

    var qBtn = el("btn-ol-quick-match");
    if (qBtn) {
      qBtn.addEventListener("click", async function () {
        if (window.BSMMA_SFX) window.BSMMA_SFX.playConfirm();
        showError("");
        var res = await OL.quickMatch();
        if (!res || !res.ok) showError((res && res.error) || "Quick match failed.");
        else openMatchRoomScreen();
      });
    }

    var cPub = el("btn-ol-create-public");
    if (cPub) {
      cPub.addEventListener("click", async function () {
        if (window.BSMMA_SFX) window.BSMMA_SFX.playConfirm();
        showError("");
        var rName = el("ol-pub-room-name") ? el("ol-pub-room-name").value : "";
        var res = await OL.createRoom({ roomName: rName, isPrivate: false });
        if (!res || !res.ok) showError((res && res.error) || "Could not create room.");
        else openMatchRoomScreen();
      });
    }

    var cPriv = el("btn-ol-create-private");
    if (cPriv) {
      cPriv.addEventListener("click", async function () {
        if (window.BSMMA_SFX) window.BSMMA_SFX.playConfirm();
        showError("");
        var rName = el("ol-priv-create-name") ? el("ol-priv-create-name").value : "";
        var pw = el("ol-priv-create-pw") ? el("ol-priv-create-pw").value : "";
        var res = await OL.createRoom({ roomName: rName, isPrivate: true, password: pw });
        if (!res || !res.ok) showError((res && res.error) || "Could not create private room.");
        else openMatchRoomScreen();
      });
    }

    var jPriv = el("btn-ol-join-private");
    if (jPriv) {
      jPriv.addEventListener("click", async function () {
        if (window.BSMMA_SFX) window.BSMMA_SFX.playConfirm();
        showError("");
        var code = el("ol-priv-join-code") ? el("ol-priv-join-code").value : "";
        var pw = el("ol-priv-join-pw") ? el("ol-priv-join-pw").value : "";
        var res = await OL.joinRoom({ roomId: code, password: pw });
        if (!res || !res.ok) showError((res && res.error) || "Could not join private room.");
        else openMatchRoomScreen();
      });
    }

    var leaveBtn = el("btn-ol-room-leave");
    if (leaveBtn) {
      leaveBtn.addEventListener("click", async function () {
        if (window.BSMMA_SFX) window.BSMMA_SFX.playBack();
        await OL.leaveRoom();
        openOnlineHub();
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

    var vPrev = el("btn-ol-venue-prev");
    var vNext = el("btn-ol-venue-next");
    if (vPrev) {
      vPrev.addEventListener("click", function () {
        var r = OL.getState().room;
        var vs = getVenues();
        if (!r || !vs.length) return;
        OL.updateRoom({ venueIndex: (r.venueIndex - 1 + vs.length) % vs.length });
      });
    }
    if (vNext) {
      vNext.addEventListener("click", function () {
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
        if (window.BSMMA_SFX) window.BSMMA_SFX.playConfirm();
        if (st.role === "host") OL.updateRoom({ hostReady: !st.room.hostReady });
        else OL.updateRoom({ guestReady: !st.room.guestReady });
      });
    }

    document.querySelectorAll("[data-ol-emote]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        OL.updateRoom({ chatText: btn.getAttribute("data-ol-emote") });
      });
    });

    var leaveFightBtn = el("btn-ol-leave-fight");
    if (leaveFightBtn) {
      leaveFightBtn.addEventListener("click", async function () {
        if (window.stopAllFightAudio) window.stopAllFightAudio();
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

    // Network event subscriptions
    OL.on("room_update", function (room) {
      if (!OL.getState().inOnlineFight && el("screen-online-room") && !el("screen-online-room").hidden) {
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
      if (vid) {
        vid.srcObject = stream;
        vid.play().catch(function () {});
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
      var gStage = el("online-guest-stage");
      if (gStage) gStage.hidden = true;
      var pill = el("online-fight-pill");
      if (pill) pill.hidden = true;
      if (window.BSMMA_MUSIC) window.BSMMA_MUSIC.setFightSuppressed(false);
      openOnlineHub();
      showError((ev && ev.reason) || "Room closed.");
    });

    OL.on("opponent_left", function () {
      var st = OL.getState();
      if (st.inOnlineFight) {
        exitOnlineFightToRoom();
      }
    });

    window.addEventListener("resize", scaleOnlineStages);
    bindGuestControls();
  }

  document.addEventListener("DOMContentLoaded", bindUIEvents);

  window.BSMMA_ONLINE_UI = {
    openHub: openOnlineHub,
    closeHub: closeOnlineHub,
    exitOnlineFightToRoom: exitOnlineFightToRoom
  };
})();
