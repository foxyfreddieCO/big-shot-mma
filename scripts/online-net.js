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
  var RECORD_KEY = "bsmma_online_record_v1";
  var FORCE_CLOUD = (typeof window !== "undefined" && window.location && String(window.location.search || "").indexOf("onlineMode=cloud") >= 0);
  var ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" }
  ];

  function computeOnlineRank(rp, wins) {
    var r = Number(rp || 1000);
    var w = Number(wins || 0);
    if (r >= 1500 || w >= 20) return "UNDISPUTED CHAMP";
    if (r >= 1300 || w >= 12) return "INTERIM CHAMP";
    if (r >= 1150 || w >= 6)  return "TOP 5";
    if (r >= 1050 || w >= 2)  return "TOP 15";
    return "CONTENDER";
  }

  function getOnlineRecord() {
    var def = { wins: 0, losses: 0, streak: 0, bestStreak: 0, rating: 1000, finishes: 0 };
    try {
      var raw = localStorage.getItem(RECORD_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          def.wins = Math.max(0, Number(parsed.wins || 0));
          def.losses = Math.max(0, Number(parsed.losses || 0));
          def.streak = Math.max(0, Number(parsed.streak || 0));
          def.bestStreak = Math.max(0, Number(parsed.bestStreak || 0));
          def.finishes = Math.max(0, Number(parsed.finishes || 0));
          def.rating = (typeof parsed.rating === "number" && parsed.rating >= 800)
            ? Math.round(parsed.rating)
            : Math.max(800, 1000 + def.wins * 25 - def.losses * 18);
        }
      }
    } catch (e) {}
    def.rank = computeOnlineRank(def.rating, def.wins);
    def.text = def.wins + "-" + def.losses;
    return def;
  }

  function recordOnlineResult(won, isFinish) {
    var rec = getOnlineRecord();
    if (won) {
      rec.wins += 1;
      rec.streak += 1;
      if (rec.streak > rec.bestStreak) rec.bestStreak = rec.streak;
      if (isFinish) rec.finishes += 1;
      rec.rating = Math.min(2500, rec.rating + 25 + (isFinish ? 5 : 0) + Math.min(10, Math.max(0, rec.streak - 1) * 2));
    } else {
      rec.losses += 1;
      rec.streak = 0;
      rec.rating = Math.max(800, rec.rating - 18);
    }
    rec.rank = computeOnlineRank(rec.rating, rec.wins);
    rec.text = rec.wins + "-" + rec.losses;
    try {
      localStorage.setItem(RECORD_KEY, JSON.stringify({
        wins: rec.wins, losses: rec.losses, streak: rec.streak,
        bestStreak: rec.bestStreak, rating: rec.rating, finishes: rec.finishes
      }));
    } catch (e) {}
    emit("record_update", rec);
    return rec;
  }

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

  var TAG_ADJECTIVES = [
    "IRON", "GOLDEN", "CRIMSON", "SHADOW", "APEX", "THUNDER", "STEEL", "NITRO",
    "SAVAGE", "ROYAL", "HYPER", "BLAZING", "ATOMIC", "FROST", "VENOM", "TITAN",
    "TURBO", "WILD", "CYBER", "RAPID", "OMEGA", "PRIME", "PHANTOM", "SONIC",
    "MYSTIC", "VORTEX", "SOLAR", "COBALT", "FIERCE", "MIGHTY", "NEON", "ROGUE"
  ];
  var TAG_NOUNS = [
    "VIPER", "TIGER", "WOLF", "SHARK", "STRIKER", "BRAWLER", "KNUCKLE", "FALCON",
    "DRAGON", "PANTHER", "COBRA", "HAWK", "BEAR", "RHINO", "LION", "BULL",
    "CHAMP", "BOXER", "KICKER", "CRUSHER", "RANGER", "KNIGHT", "GLADIATOR", "SAMURAI",
    "NINJA", "STORM", "BLADE", "FIST", "HAMMER", "COMET", "SPARK", "LEGEND"
  ];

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

  function generateRandomTag() {
    var adj = TAG_ADJECTIVES[Math.floor(Math.random() * TAG_ADJECTIVES.length)];
    var noun = TAG_NOUNS[Math.floor(Math.random() * TAG_NOUNS.length)];
    return adj + " " + noun;
  }

  function isValidGeneratedTag(s) {
    if (!s) return false;
    var parts = String(s).trim().toUpperCase().split(/\s+/);
    return parts.length === 2 && TAG_ADJECTIVES.indexOf(parts[0]) >= 0 && TAG_NOUNS.indexOf(parts[1]) >= 0;
  }

  function loadPlayerName() {
    // Use per-tab sessionStorage so two tabs on the same computer always get distinct random tags!
    try {
      var tabTag = sessionStorage.getItem("bsmma_tab_tag");
      if (isValidGeneratedTag(tabTag)) return tabTag.trim().toUpperCase();
    } catch (e) {}
    var tag = generateRandomTag();
    try {
      var prev = localStorage.getItem(NAME_KEY);
      // Avoid reusing the exact tag another open tab just generated
      for (var i = 0; i < 6 && tag === prev; i++) tag = generateRandomTag();
      localStorage.setItem(NAME_KEY, tag);
      sessionStorage.setItem("bsmma_tab_tag", tag);
    } catch (e) {}
    return tag;
  }

  function rerollPlayerName() {
    var cur = state.playerName;
    var next = generateRandomTag();
    for (var i = 0; i < 6 && next === cur; i++) next = generateRandomTag();
    state.playerName = next;
    try {
      localStorage.setItem(NAME_KEY, next);
      sessionStorage.setItem("bsmma_tab_tag", next);
    } catch (e) {}
    return next;
  }

  function setPlayerName(name) {
    if (isValidGeneratedTag(name)) {
      state.playerName = String(name).trim().toUpperCase();
      try { localStorage.setItem(NAME_KEY, state.playerName); } catch (e) {}
    }
    return state.playerName;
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
    var rec = getOnlineRecord();
    var res = await apiCall({
      action: "create_room",
      hostId: state.playerId,
      hostName: state.playerName,
      hostRank: rec.rank,
      hostRecord: rec.text,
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
    var rec = getOnlineRecord();
    var res = await apiCall({
      action: "join_room",
      roomId: opts && opts.roomId ? opts.roomId : "",
      guestId: state.playerId,
      guestName: state.playerName,
      guestRank: rec.rank,
      guestRecord: rec.text,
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
    var rec = getOnlineRecord();
    var res = await apiCall({
      action: "quick_match",
      playerId: state.playerId,
      playerName: state.playerName,
      playerRank: rec.rank,
      playerRecord: rec.text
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
    clearOnlineRngSeed();
    state.room = null;
    state.role = null;
    state.inOnlineFight = false;
    window.__ONLINE_FIGHT_ACTIVE__ = false;
    window.__ONLINE_ROLE__ = null;
    window.__EXTRA_MODE_FIGHT__ = null;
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

  var pendingIce = [];
  var pollInFlight = false;
  var rtcPhase = "idle";
  var bcChannel = null;
  var bcRoomId = null;
  var relayFallbackTimer = null;
  var relayFrameTimer = null;
  var cloudOutQueue = [];
  var cloudRelayTimer = null;
  var cloudRelayBusy = false;
  var lastCloudRelayId = 0;

  function setRtcPhase(phase) {
    rtcPhase = phase;
    emit("rtc_state", { connected: state.dcReady, pingMs: state.pingMs, phase: phase, mode: state.transport || "P2P" });
  }

  function handleIncomingDataObj(msg) {
    if (!msg || !msg.t) return;
    if (msg.t === "ping") {
      sendData({ t: "pong", ts: msg.ts });
      return;
    }
    if (msg.t === "pong") {
      state.pingMs = Math.max(1, Math.round((Date.now() - msg.ts) / 2));
      emit("rtc_state", { connected: true, pingMs: state.pingMs, phase: "connected", mode: state.transport || "P2P" });
      return;
    }
    if (msg.t === "dmg" && state.role === "guest" && typeof msg.hp === "number") {
      if (typeof window.BSMMA_ONLINE_APPLY_DMG === "function") {
        window.BSMMA_ONLINE_APPLY_DMG(msg.side, msg.hp);
      }
      return;
    }
    if (msg.t === "hp" && state.role === "guest") {
      if (typeof window.BSMMA_ONLINE_APPLY_HP === "function") {
        window.BSMMA_ONLINE_APPLY_HP(msg.p1, msg.p2);
      }
      return;
    }
    if (msg.t === "guard" && state.role === "guest" && msg.side) {
      if (typeof window.BSMMA_ONLINE_APPLY_GUARD === "function") {
        window.BSMMA_ONLINE_APPLY_GUARD(msg.side, msg.val, !!msg.broken);
      }
      return;
    }
    if (msg.t === "getup_bar" && state.role === "guest") {
      if (typeof window.BSMMA_ONLINE_APPLY_GETUP === "function") {
        window.BSMMA_ONLINE_APPLY_GETUP(msg.side, msg.bar, !!msg.up, msg.hp);
      }
      return;
    }
    if (msg.t === "stun" && state.role === "guest" && msg.side) {
      if (typeof window.BSMMA_ONLINE_APPLY_STUN === "function") {
        window.BSMMA_ONLINE_APPLY_STUN(msg.side, msg.active);
      }
      return;
    }
    if (msg.t === "drop" && state.role === "guest" && msg.side) {
      if (typeof window.BSMMA_ONLINE_APPLY_DROP === "function") {
        window.BSMMA_ONLINE_APPLY_DROP(msg.side, msg.kind);
      }
      return;
    }
    if (msg.t === "rematch_vote") {
      if (typeof window.BSMMA_ONLINE_ON_REMATCH_VOTE === "function") {
        window.BSMMA_ONLINE_ON_REMATCH_VOTE(msg.role, !!msg.voted);
      }
      return;
    }
    if (msg.t === "grp_in" && state.role === "host") {
      if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.onOnlineGuestInput === "function") {
        window.BSMMA_GRAPPLING.onOnlineGuestInput(msg);
      }
      return;
    }
    if (msg.t === "grp_state" && state.role === "guest") {
      if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.onOnlineHostState === "function") {
        window.BSMMA_GRAPPLING.onOnlineHostState(msg);
      }
      return;
    }
    if (msg.t === "grp_finish" && state.role === "guest") {
      if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.onOnlineHostFinish === "function") {
        window.BSMMA_GRAPPLING.onOnlineHostFinish(msg);
      }
      return;
    }
    if (msg.t === "fight_stats" && state.role === "guest") {
      if (typeof window.BSMMA_ONLINE_APPLY_STATS === "function") {
        window.BSMMA_ONLINE_APPLY_STATS(msg.stats, msg.judgeCards, msg.lastScoredRound);
      }
      return;
    }
    if ((msg.t === "round_over" || msg.t === "fight_over") && state.role === "guest") {
      if (typeof window.BSMMA_ONLINE_APPLY_PHASE === "function") {
        window.BSMMA_ONLINE_APPLY_PHASE(msg.t, msg.winner);
      }
      return;
    }
    if (msg.t === "snap" && state.role === "guest" && msg.s) {
      if (typeof window.BSMMA_ONLINE_APPLY_SNAPSHOT === "function") {
        window.BSMMA_ONLINE_APPLY_SNAPSHOT(msg.s);
      }
      return;
    }
    if (msg.t === "in") {
      if (state.role === "host" && typeof window.BSMMA_ONLINE_INJECT_P2 === "function") {
        window.BSMMA_ONLINE_INJECT_P2(msg.a, !!msg.d);
      } else if (state.role === "guest" && typeof window.BSMMA_ONLINE_INJECT_P1 === "function") {
        window.BSMMA_ONLINE_INJECT_P1(msg.a, !!msg.d);
      }
      return;
    }
    emit("data_message", msg);
  }

  var bcPeerVerified = false;

  function ensureBroadcastRelay(roomId) {
    if (typeof BroadcastChannel === "undefined" || !roomId) return;
    if (bcChannel && bcRoomId === roomId) return;
    if (bcChannel) { try { bcChannel.close(); } catch (e) {} }
    bcRoomId = roomId;
    bcPeerVerified = false;
    bcChannel = new BroadcastChannel("bsmma_online_room_" + roomId);
    bcChannel.onmessage = function (ev) {
      var env = ev.data;
      if (!env || env.fromId === state.playerId) return;
      if (env.t === "bc_ping") {
        bcPeerVerified = true;
        try { bcChannel.postMessage({ fromId: state.playerId, t: "bc_pong" }); } catch (e) {}
        return;
      }
      if (env.t === "bc_pong") {
        bcPeerVerified = true;
        return;
      }
      if (env.t === "bc_hello") {
        bcPeerVerified = true;
        if (!state.dcReady) {
          state.transport = "RELAY";
          state.dcReady = true;
          state.pingMs = 1;
          emit("rtc_state", { connected: true, pingMs: 1, phase: "connected", mode: "RELAY" });
        }
        return;
      }
      handleIncomingDataObj(env);
    };
    // Probe whether the opponent is actually another tab in this same browser
    try { bcChannel.postMessage({ fromId: state.playerId, t: "bc_ping" }); } catch (e) {}
  }

  var cloudFlushScheduled = null;

  function startCloudRelay() {
    if (state.transport === "CLOUD") return;
    state.transport = "CLOUD";
    state.dcReady = true;
    cloudOutQueue = [];
    if (state.pc) {
      try {
        state.pc.onconnectionstatechange = null;
        state.pc.oniceconnectionstatechange = null;
        state.pc.close();
      } catch (e) {}
      state.pc = null;
    }
    emit("rtc_state", { connected: true, pingMs: state.pingMs || 45, phase: "connected", mode: "CLOUD" });
    if (cloudRelayTimer) clearInterval(cloudRelayTimer);
    cloudRelayTimer = setInterval(function () {
      if (state.inOnlineFight || cloudOutQueue.length > 0) {
        flushCloudRelay();
      } else if ((Date.now() % 450) < 130) {
        flushCloudRelay();
      }
    }, 115);
    flushCloudRelay();
  }

  async function flushCloudRelay() {
    if (state.transport !== "CLOUD" || !state.room || !getPeerId()) return;
    if (cloudRelayBusy) return;
    cloudRelayBusy = true;
    var batch = cloudOutQueue.splice(0, 32);
    var t0 = Date.now();
    try {
      var res = await apiCall({
        action: "relay_msgs",
        roomId: state.room.id,
        fromId: state.playerId,
        toId: getPeerId(),
        msgs: batch
      });
      if (res && res.ok) {
        state.pingMs = Math.max(8, Math.round((Date.now() - t0) / 2));
        var incoming = Array.isArray(res.msgs) ? res.msgs : [];
        for (var i = 0; i < incoming.length; i++) {
          if (incoming[i] && incoming[i].data) handleIncomingDataObj(incoming[i].data);
        }
      }
    } catch (e) {
    } finally {
      cloudRelayBusy = false;
      // If more urgent messages queued while this request was in flight, flush immediately!
      if (cloudOutQueue.length > 0 && state.transport === "CLOUD") {
        setTimeout(flushCloudRelay, 15);
      }
    }
  }

  function activateRelayFallback() {
    if (state.dcReady || !state.room || !getPeerId()) return;
    if (bcPeerVerified && bcChannel) {
      state.transport = "RELAY";
      state.dcReady = true;
      state.pingMs = 1;
      if (state.pc) {
        try {
          state.pc.onconnectionstatechange = null;
          state.pc.oniceconnectionstatechange = null;
          state.pc.close();
        } catch (e) {}
        state.pc = null;
      }
      try { bcChannel.postMessage({ fromId: state.playerId, t: "bc_hello" }); } catch (e) {}
      emit("rtc_state", { connected: true, pingMs: 1, phase: "connected", mode: "RELAY" });
    } else {
      // Two different devices where WebRTC P2P couldn't pierce NAT/firewall -> switch seamlessly to Vercel Cloud Relay!
      startCloudRelay();
    }
  }

  function cleanupPeer() {
    if (state.pingTimer) { clearInterval(state.pingTimer); state.pingTimer = null; }
    if (relayFallbackTimer) { clearTimeout(relayFallbackTimer); relayFallbackTimer = null; }
    if (relayFrameTimer) { clearInterval(relayFrameTimer); relayFrameTimer = null; }
    if (cloudRelayTimer) { clearInterval(cloudRelayTimer); cloudRelayTimer = null; }
    cloudOutQueue = [];
    cloudRelayBusy = false;
    lastCloudRelayId = 0;
    if (bcChannel) { try { bcChannel.close(); } catch (e) {} bcChannel = null; bcRoomId = null; }
    state.dcReady = false;
    state.transport = null;
    state.pingMs = null;
    state.rtcStartedForPeer = null;
    state.makingOffer = false;
    pendingIce = [];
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
    function markOpen() {
      if (relayFallbackTimer) { clearTimeout(relayFallbackTimer); relayFallbackTimer = null; }
      state.transport = "P2P";
      state.dcReady = true;
      rtcPhase = "connected";
      emit("rtc_state", { connected: true, pingMs: state.pingMs, phase: "connected", mode: "P2P" });
      if (state.pingTimer) clearInterval(state.pingTimer);
      state.pingTimer = setInterval(function () {
        if (state.dcReady) sendData({ t: "ping", ts: Date.now() });
      }, 2000);
      sendData({ t: "ping", ts: Date.now() });
    }
    dc.onopen = markOpen;
    dc.onclose = function () {
      if (state.transport === "P2P") {
        state.dcReady = false;
        emit("rtc_state", { connected: false, pingMs: null });
      }
    };
    dc.onmessage = function (ev) {
      var msg = null;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      handleIncomingDataObj(msg);
    };
    if (dc.readyState === "open") markOpen();
  }

  async function flushPendingIce(pc) {
    if (!pc || !pc.remoteDescription || !pendingIce.length) return;
    var list = pendingIce.slice();
    pendingIce = [];
    for (var i = 0; i < list.length; i++) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(list[i]));
      } catch (e) {}
    }
  }

  async function sendHostOffer(pc) {
    if (!pc || state.role !== "host" || !getPeerId() || state.makingOffer) return;
    try {
      state.makingOffer = true;
      setRtcPhase("offering");
      var offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      var ld = pc.localDescription;
      await pushSignal("offer", { type: ld.type, sdp: ld.sdp });
      setRtcPhase("offer_sent");
    } catch (e) {
      console.warn("[ONLINE] Offer error:", e);
      setRtcPhase("error");
    } finally {
      state.makingOffer = false;
    }
  }

  function ensurePeerConnection() {
    if (FORCE_CLOUD) {
      startCloudRelay();
      return null;
    }
    if (state.pc) return state.pc;
    if (typeof RTCPeerConnection === "undefined") return null;

    var pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    state.pc = pc;
    pendingIce = [];
    setRtcPhase("init");

    pc.onicecandidate = function (ev) {
      if (ev.candidate && ev.candidate.candidate) {
        var c = ev.candidate;
        var payload = (typeof c.toJSON === "function")
          ? c.toJSON()
          : { candidate: c.candidate, sdpMid: c.sdpMid, sdpMLineIndex: c.sdpMLineIndex };
        pushSignal("ice", payload);
      }
    };

    pc.oniceconnectionstatechange = function () {
      if (state.transport === "RELAY" || state.transport === "CLOUD") return;
      var ics = pc.iceConnectionState;
      if (ics === "checking") setRtcPhase("checking");
      else if (ics === "connected" || ics === "completed") setRtcPhase(state.dcReady ? "connected" : "ice_ok");
      else if (ics === "failed") {
        activateRelayFallback();
      }
    };

    pc.onnegotiationneeded = function () {
      sendHostOffer(pc);
    };

    pc.ontrack = function (ev) {
      var stream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
      state.remoteStream = stream;
      emit("remote_stream", stream);
    };

    pc.onconnectionstatechange = function () {
      if (state.transport === "RELAY" || state.transport === "CLOUD") return;
      var cs = pc.connectionState;
      if (cs === "failed") {
        activateRelayFallback();
      } else if (cs === "disconnected" || cs === "closed") {
        state.dcReady = false;
        setRtcPhase(cs);
      }
    };

    if (state.role === "host") {
      var dc = pc.createDataChannel("bsmma-ctrl", { ordered: true });
      setupDataChannel(dc);
      setTimeout(function () {
        if (state.pc === pc && pc.signalingState === "stable" && !pc.localDescription) {
          sendHostOffer(pc);
        }
      }, 120);
      // If P2P hasn't opened after 4.5s (e.g. Safari/strict firewall), re-send offer once
      setTimeout(function () {
        if (state.pc === pc && !state.dcReady && getPeerId()) {
          sendHostOffer(pc);
        }
      }, 4500);
    } else {
      pc.ondatachannel = function (ev) {
        if (ev.channel) setupDataChannel(ev.channel);
      };
    }

    if (state.room) ensureBroadcastRelay(state.room.id);
    if (relayFallbackTimer) clearTimeout(relayFallbackTimer);
    relayFallbackTimer = setTimeout(function () {
      if (!state.dcReady && state.room && getPeerId()) {
        activateRelayFallback();
      }
    }, 3800);

    return pc;
  }

  async function handleIncomingSignal(sig) {
    if (state.transport === "RELAY" || state.transport === "CLOUD") return;
    var pc = ensurePeerConnection();
    if (!pc) return;
    try {
      if (sig.type === "offer" && sig.payload && sig.payload.sdp) {
        setRtcPhase("answering");
        await pc.setRemoteDescription(new RTCSessionDescription({ type: sig.payload.type || "offer", sdp: sig.payload.sdp }));
        await flushPendingIce(pc);
        var ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        var ld = pc.localDescription;
        await pushSignal("answer", { type: ld.type, sdp: ld.sdp });
        setRtcPhase("answer_sent");
      } else if (sig.type === "answer" && sig.payload && sig.payload.sdp) {
        if (pc.signalingState !== "stable") {
          await pc.setRemoteDescription(new RTCSessionDescription({ type: sig.payload.type || "answer", sdp: sig.payload.sdp }));
          await flushPendingIce(pc);
          setRtcPhase("checking");
        }
      } else if (sig.type === "ice" && sig.payload && sig.payload.candidate) {
        if (pc.remoteDescription && pc.remoteDescription.type) {
          await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
        } else {
          pendingIce.push(sig.payload);
        }
      }
    } catch (e) {
      console.warn("[ONLINE] Signal error:", sig.type, e);
    }
  }

  function startHostSyncLoop() {
    if (state.role !== "host") return false;
    stopHostSyncLoop();
    var intervalMs = (state.transport === "CLOUD") ? 200 : 65;
    relayFrameTimer = setInterval(function () {
      if (!state.inOnlineFight || state.role !== "host") return;
      if (typeof window.BSMMA_ONLINE_GET_SNAPSHOT === "function") {
        var snap = window.BSMMA_ONLINE_GET_SNAPSHOT();
        if (snap) sendData({ t: "snap", s: snap });
      }
    }, intervalMs);
    return true;
  }

  function stopHostSyncLoop() {
    if (relayFrameTimer) { clearInterval(relayFrameTimer); relayFrameTimer = null; }
  }

  function sendData(obj) {
    if (state.dc && state.dc.readyState === "open") {
      try {
        state.dc.send(JSON.stringify(obj));
        return true;
      } catch (e) {}
    }
    if (state.transport === "RELAY" && bcChannel) {
      try {
        var copy = Object.assign({ fromId: state.playerId }, obj);
        bcChannel.postMessage(copy);
        return true;
      } catch (e) {}
    }
    if (state.transport === "CLOUD") {
      cloudOutQueue.push(obj);
      if (cloudOutQueue.length > 48) cloudOutQueue.shift();
      // Micro-batch critical combat/start events and flush within 18ms!
      if (obj && obj.t !== "snap") {
        if (!cloudFlushScheduled) {
          cloudFlushScheduled = setTimeout(function () {
            cloudFlushScheduled = null;
            flushCloudRelay();
          }, 18);
        }
      }
      return true;
    }
    return false;
  }

  function sendOnlineInput(action, pressed) {
    if (!state.inOnlineFight) return;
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
    pollInFlight = false;
    var lastFightPollMs = 0;
    async function tick() {
      if (!state.room || pollInFlight) return;
      // During an active fight, slow room-meta polling to every 3.5s (inputs & sync fly over DataChannel / Cloud Relay)
      if (state.inOnlineFight && (Date.now() - lastFightPollMs) < 3500) return;
      lastFightPollMs = Date.now();
      pollInFlight = true;
      try {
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
          clearOnlineRngSeed();
          state.room = null;
          state.role = null;
          state.inOnlineFight = false;
          window.__ONLINE_FIGHT_ACTIVE__ = false;
          window.__ONLINE_ROLE__ = null;
          window.__EXTRA_MODE_FIGHT__ = null;
          emit("room_closed", { reason: msg });
          return;
        }
        if (!res.ok) return;

        var prevGuest = state.room ? state.room.guestId : null;
        state.room = res.room;

        if (state.role === "host" && prevGuest && !state.room.guestId) {
          cleanupPeer();
          emit("opponent_left", {});
        }

        var peerId = getPeerId();
        if (peerId && state.rtcStartedForPeer !== peerId) {
          state.rtcStartedForPeer = peerId;
          ensurePeerConnection();
        }

        var sigs = Array.isArray(res.signals) ? res.signals : [];
        for (var i = 0; i < sigs.length; i++) {
          if (sigs[i].id > state.lastSignalId) state.lastSignalId = sigs[i].id;
          await handleIncomingSignal(sigs[i]);
        }

        emit("room_update", state.room);
      } finally {
        pollInFlight = false;
      }
    }

    state.pollTimer = setInterval(function () {
      tick();
    }, 700);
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

  // Deterministic Mulberry32 PRNG for Online Fights so both Host & Guest roll identical damage/stun/knockdown RNG!
  var origMathRandom = Math.random;
  function setOnlineRngSeed(seed) {
    var a = (Number(seed) >>> 0) || 1337;
    Math.random = function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clearOnlineRngSeed() {
    Math.random = origMathRandom;
  }

  window.BSMMA_ONLINE = {
    setRngSeed: setOnlineRngSeed,
    clearRngSeed: clearOnlineRngSeed,
    getState: function () { return state; },
    getPlayerId: function () { return state.playerId; },
    getPlayerName: function () { return state.playerName; },
    setPlayerName: setPlayerName,
    rerollPlayerName: rerollPlayerName,
    getOnlineRecord: getOnlineRecord,
    recordOnlineResult: recordOnlineResult,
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
    sendOnlineInput: sendOnlineInput,
    sendGuestInput: sendOnlineInput,
    startHostSyncLoop: startHostSyncLoop,
    stopHostSyncLoop: stopHostSyncLoop,
    startHostCanvasStream: startHostSyncLoop,
    stopHostCanvasStream: stopHostSyncLoop
  };
})();
