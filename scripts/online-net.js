/**
 * BIG SHOT MMA — Online Multiplayer Network Client (Vercel + WebRTC)
 *
 * Uses:
 *   - /api/online (Vercel Serverless + Upstash Redis) for Public Room Browser,
 *     Private Password Rooms, Quick Match, and WebRTC Signaling.
 *   - Direct Peer-to-Peer WebRTC DataChannel (unordered, low-latency) for P2 inputs & ping.
 *   - Host-Authoritative 60fps Canvas+Audio WebRTC MediaStream for 100% zero-desync Box2D fights.
 */
(function () {
  "use strict";

  var NAME_KEY = "bsmma_online_player_name_v1";
  var SERVER_URL_KEY = "bsmma_online_server_url_v1";
  var ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" }
  ];

  // Unique per browser tab so two tabs on the same PC can play against each other!
  var playerId = "";
  try {
    playerId = sessionStorage.getItem("bsmma_tab_pid") || "";
    if (!playerId) {
      playerId = "p_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
      sessionStorage.setItem("bsmma_tab_pid", playerId);
    }
  } catch (e) {
    playerId = "p_" + Math.random().toString(36).slice(2, 10);
  }

  var state = {
    playerId: playerId,
    playerName: loadPlayerName(),
    serverUrl: loadServerUrl(),
    room: null,
    role: null, // "host" | "guest" | null
    pc: null,
    dc: null,
    dcReady: false,
    remoteStream: null,
    localCanvasStream: null,
    pollTimer: null,
    pingTimer: null,
    pingMs: null,
    lastSignalId: 0,
    rtcStartedForPeer: null,
    makingOffer: false,
    inOnlineFight: false,
    listeners: {}
  };

  function loadPlayerName() {
    try {
      var s = localStorage.getItem(NAME_KEY);
      if (s && s.trim()) return s.trim().toUpperCase().slice(0, 16);
    } catch (e) {}
    return "FIGHTER" + Math.floor(100 + Math.random() * 899);
  }

  function setPlayerName(name) {
    var clean = String(name || "").replace(/[^\w\s\-'.]/g, "").trim().toUpperCase().slice(0, 16);
    if (!clean) clean = "FIGHTER";
    state.playerName = clean;
    try { localStorage.setItem(NAME_KEY, clean); } catch (e) {}
    return clean;
  }

  function loadServerUrl() {
    try {
      var u = localStorage.getItem(SERVER_URL_KEY);
      if (u && u.trim()) return u.trim().replace(/\/$/, "");
    } catch (e) {}
    return "";
  }

  function setServerUrl(url) {
    var clean = String(url || "").trim().replace(/\/$/, "");
    state.serverUrl = clean;
    try { localStorage.setItem(SERVER_URL_KEY, clean); } catch (e) {}
    return clean;
  }

  function getApiEndpoint() {
    if (window.location.protocol === "file:") {
      if (state.serverUrl) return state.serverUrl + "/api/online";
      return "";
    }
    if (state.serverUrl) return state.serverUrl + "/api/online";
    return "/api/online";
  }

  function emit(eventName, payload) {
    var list = state.listeners[eventName];
    if (!list) return;
    list.forEach(function (fn) {
      try { fn(payload); } catch (e) {}
    });
  }

  function on(eventName, fn) {
    if (!state.listeners[eventName]) state.listeners[eventName] = [];
    state.listeners[eventName].push(fn);
    return function off() {
      state.listeners[eventName] = (state.listeners[eventName] || []).filter(function (f) { return f !== fn; });
    };
  }

  async function apiCall(payload) {
    var url = getApiEndpoint();
    if (!url) {
      return {
        ok: false,
        offlineFile: true,
        error: "OPEN THE VERCEL URL (OR SET SERVER URL) TO PLAY ONLINE."
      };
    }
    try {
      var res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        return { ok: false, error: "Server HTTP " + res.status };
      }
      return await res.json();
    } catch (err) {
      return { ok: false, error: "Cannot reach online server." };
    }
  }

  async function listRooms() {
    return await apiCall({ action: "list_rooms" });
  }

  async function createRoom(opts) {
    cleanupPeer();
    stopPolling();
    var res = await apiCall({
      action: "create_room",
      hostId: state.playerId,
      hostName: state.playerName,
      roomName: opts && opts.roomName ? opts.roomName : "",
      isPrivate: !!(opts && opts.isPrivate),
      password: opts && opts.password ? opts.password : "",
      venueIndex: opts && typeof opts.venueIndex === "number" ? opts.venueIndex : 0,
      p1Index: opts && typeof opts.p1Index === "number" ? opts.p1Index : 0
    });
    if (res && res.ok && res.room) {
      state.room = res.room;
      state.role = "host";
      state.lastSignalId = 0;
      startPolling();
      emit("room_update", state.room);
    }
    return res;
  }

  async function joinRoom(opts) {
    cleanupPeer();
    stopPolling();
    var res = await apiCall({
      action: "join_room",
      roomId: opts && opts.roomId ? opts.roomId : "",
      guestId: state.playerId,
      guestName: state.playerName,
      password: opts && opts.password ? opts.password : ""
    });
    if (res && res.ok && res.room) {
      state.room = res.room;
      state.role = "guest";
      state.lastSignalId = 0;
      startPolling();
      emit("room_update", state.room);
    }
    return res;
  }

  async function quickMatch() {
    cleanupPeer();
    stopPolling();
    var res = await apiCall({
      action: "quick_match",
      playerId: state.playerId,
      playerName: state.playerName
    });
    if (res && res.ok && res.room) {
      state.room = res.room;
      state.role = res.role || (res.room.hostId === state.playerId ? "host" : "guest");
      state.lastSignalId = 0;
      startPolling();
      emit("room_update", state.room);
    }
    return res;
  }

  async function updateRoom(patch) {
    if (!state.room) return { ok: false };
    var res = await apiCall({
      action: "update_room",
      roomId: state.room.id,
      playerId: state.playerId,
      patch: patch || {}
    });
    if (res && res.ok && res.room) {
      state.room = res.room;
      emit("room_update", state.room);
    }
    return res;
  }

  async function leaveRoom(silent) {
    var rid = state.room ? state.room.id : null;
    stopPolling();
    cleanupPeer();
    state.room = null;
    state.role = null;
    state.inOnlineFight = false;
    window.__ONLINE_FIGHT_ACTIVE__ = false;
    window.__ONLINE_ROLE__ = null;
    if (rid) {
      try {
        await apiCall({ action: "leave_room", roomId: rid, playerId: state.playerId });
      } catch (e) {}
    }
    if (!silent) emit("room_left", {});
  }

  function getPeerId() {
    if (!state.room) return null;
    return state.role === "host" ? state.room.guestId : state.room.hostId;
  }

  async function pushSignal(type, payload) {
    var toId = getPeerId();
    if (!state.room || !toId) return;
    await apiCall({
      action: "push_signal",
      roomId: state.room.id,
      fromId: state.playerId,
      toId: toId,
      type: type,
      payload: payload
    });
  }

  function cleanupPeer() {
    if (state.pingTimer) { clearInterval(state.pingTimer); state.pingTimer = null; }
    state.dcReady = false;
    state.pingMs = null;
    state.rtcStartedForPeer = null;
    state.makingOffer = false;
    if (state.localCanvasStream) {
      try {
        state.localCanvasStream.getTracks().forEach(function (t) { t.stop(); });
      } catch (e) {}
      state.localCanvasStream = null;
    }
    state.remoteStream = null;
    if (state.dc) {
      try { state.dc.close(); } catch (e) {}
      state.dc = null;
    }
    if (state.pc) {
      try { state.pc.close(); } catch (e) {}
      state.pc = null;
    }
    emit("rtc_state", { connected: false, pingMs: null });
  }

  function setupDataChannel(dc) {
    state.dc = dc;
    dc.onopen = function () {
      state.dcReady = true;
      emit("rtc_state", { connected: true, pingMs: state.pingMs });
      if (state.pingTimer) clearInterval(state.pingTimer);
      state.pingTimer = setInterval(function () {
        if (state.dcReady) sendData({ t: "ping", ts: Date.now() });
      }, 2000);
      sendData({ t: "ping", ts: Date.now() });
    };
    dc.onclose = function () {
      state.dcReady = false;
      emit("rtc_state", { connected: false, pingMs: null });
    };
    dc.onmessage = function (ev) {
      var msg = null;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (!msg || !msg.t) return;
      if (msg.t === "ping") {
        sendData({ t: "pong", ts: msg.ts });
        return;
      }
      if (msg.t === "pong") {
        state.pingMs = Math.max(1, Math.round((Date.now() - msg.ts) / 2));
        emit("rtc_state", { connected: true, pingMs: state.pingMs });
        return;
      }
      if (msg.t === "in" && state.role === "host") {
        if (typeof window.BSMMA_ONLINE_INJECT_P2 === "function") {
          window.BSMMA_ONLINE_INJECT_P2(msg.a, !!msg.d);
        }
        return;
      }
      emit("data_message", msg);
    };
  }

  function ensurePeerConnection() {
    if (state.pc) return state.pc;
    if (typeof RTCPeerConnection === "undefined") return null;

    var pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    state.pc = pc;

    pc.onicecandidate = function (ev) {
      if (ev.candidate) {
        pushSignal("ice", ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate);
      }
    };

    pc.onnegotiationneeded = async function () {
      if (state.role !== "host" || !getPeerId()) return;
      try {
        state.makingOffer = true;
        var offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await pushSignal("offer", pc.localDescription);
      } catch (e) {
      } finally {
        state.makingOffer = false;
      }
    };

    pc.ontrack = function (ev) {
      var stream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
      state.remoteStream = stream;
      emit("remote_stream", stream);
    };

    pc.onconnectionstatechange = function () {
      var cs = pc.connectionState;
      if (cs === "disconnected" || cs === "failed" || cs === "closed") {
        state.dcReady = false;
        emit("rtc_state", { connected: false, pingMs: null, state: cs });
      }
    };

    if (state.role === "host") {
      var dc = pc.createDataChannel("bsmma-ctrl", { ordered: false, maxRetransmits: 0 });
      setupDataChannel(dc);
    } else {
      pc.ondatachannel = function (ev) {
        if (ev.channel) setupDataChannel(ev.channel);
      };
    }

    return pc;
  }

  async function handleIncomingSignal(sig) {
    var pc = ensurePeerConnection();
    if (!pc) return;
    try {
      if (sig.type === "offer" && sig.payload) {
        await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
        var ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        await pushSignal("answer", pc.localDescription);
      } else if (sig.type === "answer" && sig.payload) {
        if (pc.signalingState !== "stable") {
          await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
        }
      } else if (sig.type === "ice" && sig.payload) {
        await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
      }
    } catch (e) {}
  }

  function startHostCanvasStream() {
    if (state.role !== "host") return false;
    var pc = ensurePeerConnection();
    if (!pc) return false;
    var canvas = document.querySelector("#openfl-content canvas");
    if (!canvas || typeof canvas.captureStream !== "function") return false;

    try {
      // Remove old video/audio senders if any
      pc.getSenders().forEach(function (sender) {
        try { pc.removeTrack(sender); } catch (e) {}
      });
      if (state.localCanvasStream) {
        state.localCanvasStream.getTracks().forEach(function (t) { t.stop(); });
      }
      var stream = canvas.captureStream(60);
      // Mix in Web Audio fight SFX stream if available!
      if (window.__BSMMA_ONLINE_AUDIO_STREAM__) {
        window.__BSMMA_ONLINE_AUDIO_STREAM__.getAudioTracks().forEach(function (at) {
          stream.addTrack(at);
        });
      }
      state.localCanvasStream = stream;
      stream.getTracks().forEach(function (track) {
        pc.addTrack(track, stream);
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function stopHostCanvasStream() {
    if (state.localCanvasStream) {
      try {
        state.localCanvasStream.getTracks().forEach(function (t) { t.stop(); });
      } catch (e) {}
      state.localCanvasStream = null;
    }
    if (state.pc) {
      try {
        state.pc.getSenders().forEach(function (sender) {
          try { state.pc.removeTrack(sender); } catch (e) {}
        });
      } catch (e) {}
    }
  }

  function sendData(obj) {
    if (!state.dc || state.dc.readyState !== "open") return false;
    try {
      state.dc.send(JSON.stringify(obj));
      return true;
    } catch (e) {
      return false;
    }
  }

  function sendGuestInput(action, pressed) {
    if (state.role !== "guest" || !state.inOnlineFight) return;
    sendData({ t: "in", a: action, d: pressed ? 1 : 0 });
  }

  function stopPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  function startPolling() {
    stopPolling();
    async function tick() {
      if (!state.room) return;
      var res = await apiCall({
        action: "poll",
        roomId: state.room.id,
        playerId: state.playerId,
        sinceSignalId: state.lastSignalId
      });
      if (!res || res.closed) {
        var msg = (res && res.error) ? res.error : "Room closed.";
        stopPolling();
        cleanupPeer();
        state.room = null;
        state.role = null;
        state.inOnlineFight = false;
        window.__ONLINE_FIGHT_ACTIVE__ = false;
        window.__ONLINE_ROLE__ = null;
        emit("room_closed", { reason: msg });
        return;
      }
      if (!res.ok) return;

      var prevGuest = state.room ? state.room.guestId : null;
      state.room = res.room;

      // If guest left while we are host, reset peer connection cleanly
      if (state.role === "host" && prevGuest && !state.room.guestId) {
        cleanupPeer();
        emit("opponent_left", {});
      }

      // If both players are present, establish WebRTC P2P connection!
      var peerId = getPeerId();
      if (peerId && state.rtcStartedForPeer !== peerId) {
        state.rtcStartedForPeer = peerId;
        ensurePeerConnection();
      }

      // Process any incoming WebRTC signals
      var sigs = Array.isArray(res.signals) ? res.signals : [];
      for (var i = 0; i < sigs.length; i++) {
        if (sigs[i].id > state.lastSignalId) state.lastSignalId = sigs[i].id;
        await handleIncomingSignal(sigs[i]);
      }

      emit("room_update", state.room);
    }

    // Poll every 900ms while in lobby/connecting; slower (3500ms) during active fight to keep heartbeat alive
    state.pollTimer = setInterval(function () {
      tick();
    }, 950);
    tick();
  }

  window.addEventListener("beforeunload", function () {
    if (state.room && getApiEndpoint() && navigator.sendBeacon) {
      try {
        navigator.sendBeacon(
          getApiEndpoint(),
          new Blob([JSON.stringify({ action: "leave_room", roomId: state.room.id, playerId: state.playerId })], { type: "application/json" })
        );
      } catch (e) {}
    }
  });

  window.BSMMA_ONLINE = {
    getState: function () { return state; },
    getPlayerId: function () { return state.playerId; },
    getPlayerName: function () { return state.playerName; },
    setPlayerName: setPlayerName,
    getServerUrl: function () { return state.serverUrl; },
    setServerUrl: setServerUrl,
    getApiEndpoint: getApiEndpoint,
    on: on,
    listRooms: listRooms,
    createRoom: createRoom,
    joinRoom: joinRoom,
    quickMatch: quickMatch,
    updateRoom: updateRoom,
    leaveRoom: leaveRoom,
    sendData: sendData,
    sendGuestInput: sendGuestInput,
    startHostCanvasStream: startHostCanvasStream,
    stopHostCanvasStream: stopHostCanvasStream
  };
})();
