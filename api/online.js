/**
 * BIG SHOT MMA — Vercel Serverless Online Lobby & WebRTC Signaling API
 * Endpoint: /api/online
 *
 * Storage:
 *   - Production (Vercel): Automatically uses Upstash Redis when connected via
 *     Vercel Storage (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN or
 *     KV_REST_API_URL / KV_REST_API_TOKEN).
 *   - Local / Fallback: Uses in-memory Map (perfect for local testing via online-dev-server.js).
 *
 * Actions (POST /api/online with JSON body { action, ... }):
 *   - list_rooms
 *   - create_room      { hostId, hostName, roomName, isPrivate, password, venueIndex, p1Index }
 *   - join_room        { roomId, guestId, guestName, password }
 *   - quick_match      { playerId, playerName }
 *   - update_room      { roomId, playerId, patch }
 *   - push_signal      { roomId, fromId, toId, type, payload }
 *   - poll             { roomId, playerId, sinceSignalId }
 *   - leave_room       { roomId, playerId }
 */

const crypto = require("crypto");

const ROOM_TTL_MS = 20 * 60 * 1000;   // 20 min room expiry
const HEARTBEAT_STALE_MS = 45 * 1000; // 45s inactive cleanup
const REDIS_INDEX_KEY = "bsmma:rooms:index";
const REDIS_ROOM_PREFIX = "bsmma:room:";

// In-memory store (used in local dev or when Redis env vars are absent)
const memStore = global.__BSMMA_MEM_ROOMS__ || (global.__BSMMA_MEM_ROOMS__ = new Map());

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (url && token) return { url: url.replace(/\/$/, ""), token };
  return null;
}

async function redisCmd(args) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  const data = await res.json();
  return data.result;
}

async function getRoom(roomId) {
  if (!roomId) return null;
  const id = String(roomId).toUpperCase().trim();
  const cfg = getRedisConfig();
  let room = null;
  if (cfg) {
    const raw = await redisCmd(["GET", REDIS_ROOM_PREFIX + id]);
    if (raw) {
      try { room = JSON.parse(raw); } catch (e) { room = null; }
    }
  } else {
    room = memStore.get(id) || null;
  }
  if (!room) return null;
  if (Date.now() - (room.updatedAt || 0) > ROOM_TTL_MS) {
    await deleteRoom(id);
    return null;
  }
  return room;
}

async function saveRoom(room) {
  room.updatedAt = Date.now();
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCmd(["SET", REDIS_ROOM_PREFIX + room.id, JSON.stringify(room), "EX", String(Math.ceil(ROOM_TTL_MS / 1000))]);
    await redisCmd(["SADD", REDIS_INDEX_KEY, room.id]);
  } else {
    memStore.set(room.id, room);
  }
}

async function deleteRoom(roomId) {
  const id = String(roomId || "").toUpperCase().trim();
  if (!id) return;
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCmd(["DEL", REDIS_ROOM_PREFIX + id]);
    await redisCmd(["SREM", REDIS_INDEX_KEY, id]);
  } else {
    memStore.delete(id);
  }
}

async function listAllRooms() {
  const cfg = getRedisConfig();
  const now = Date.now();
  let ids = [];
  if (cfg) {
    const members = await redisCmd(["SMEMBERS", REDIS_INDEX_KEY]);
    ids = Array.isArray(members) ? members : [];
  } else {
    ids = Array.from(memStore.keys());
  }
  const rooms = [];
  for (const id of ids) {
    const r = await getRoom(id);
    if (!r) {
      if (cfg) await redisCmd(["SREM", REDIS_INDEX_KEY, id]);
      continue;
    }
    // Prune dead rooms whose host stopped polling
    if (now - (r.hostLastSeen || r.updatedAt || 0) > HEARTBEAT_STALE_MS) {
      await deleteRoom(id);
      continue;
    }
    rooms.push(r);
  }
  rooms.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return rooms;
}

function hashPassword(pw) {
  const s = String(pw || "").trim();
  if (!s) return "";
  return crypto.createHash("sha256").update("bsmma:" + s).digest("hex");
}

function makeRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function sanitizeName(str, fallback, maxLen) {
  const cleaned = String(str || "").replace(/[^\w\s\-'.!]/g, "").trim().slice(0, maxLen || 18);
  return cleaned || fallback;
}

function publicRoomSummary(r) {
  return {
    id: r.id,
    roomName: r.roomName,
    hostName: r.hostName,
    isPrivate: !!r.isPrivate,
    status: r.status, // "waiting" | "lobby" | "fighting"
    players: r.guestId ? 2 : 1,
    venueIndex: r.venueIndex || 0,
    createdAt: r.createdAt
  };
}

function roomClientView(r) {
  return {
    id: r.id,
    roomName: r.roomName,
    isPrivate: !!r.isPrivate,
    status: r.status,
    hostId: r.hostId,
    hostName: r.hostName,
    guestId: r.guestId || null,
    guestName: r.guestName || "",
    p1Index: r.p1Index || 0,
    p2Index: r.p2Index || 1,
    venueIndex: r.venueIndex || 0,
    hostReady: !!r.hostReady,
    guestReady: !!r.guestReady,
    chat: (r.chat || []).slice(-12),
    matchSeq: r.matchSeq || 0,
    matchSeed: r.matchSeed || 0
  };
}

async function handleAction(body) {
  const action = String(body.action || "");
  const now = Date.now();

  if (action === "ping" || action === "health") {
    return {
      ok: true,
      storage: getRedisConfig() ? "upstash_redis" : "memory",
      serverTime: now
    };
  }

  if (action === "list_rooms") {
    const rooms = await listAllRooms();
    return {
      ok: true,
      storage: getRedisConfig() ? "upstash_redis" : "memory",
      rooms: rooms.map(publicRoomSummary)
    };
  }

  if (action === "create_room") {
    const hostId = String(body.hostId || "").trim();
    if (!hostId) return { ok: false, error: "Missing hostId" };
    const hostName = sanitizeName(body.hostName, "PLAYER 1", 16).toUpperCase();
    const isPrivate = !!body.isPrivate;
    const rawPw = String(body.password || "").trim();
    if (isPrivate && rawPw.length < 1) {
      return { ok: false, error: "Please enter a room password." };
    }
    let id = makeRoomCode();
    for (let i = 0; i < 5 && (await getRoom(id)); i++) id = makeRoomCode();
    // Always auto-name rooms safely from the Host's generated Fighter Tag (no custom free-text room names!)
    const roomName = hostName + "'S ARENA";

    const room = {
      id,
      roomName,
      isPrivate,
      passwordHash: isPrivate ? hashPassword(rawPw) : "",
      status: "waiting",
      hostId,
      hostName,
      guestId: null,
      guestName: "",
      p1Index: Number(body.p1Index || 0),
      p2Index: Number(body.p2Index != null ? body.p2Index : 1),
      venueIndex: Number(body.venueIndex || 0),
      hostReady: false,
      guestReady: false,
      hostLastSeen: now,
      guestLastSeen: 0,
      createdAt: now,
      updatedAt: now,
      matchSeq: 0,
      signalSeq: 0,
      signals: [],
      relaySeq: 0,
      relay: [],
      chat: [{ id: 1, sender: "SYSTEM", text: isPrivate ? "PRIVATE ROOM CREATED. SHARE CODE & PASSWORD!" : "PUBLIC ROOM OPEN. WAITING FOR OPPONENT..." }]
    };
    await saveRoom(room);
    return { ok: true, role: "host", room: roomClientView(room) };
  }

  if (action === "join_room") {
    const roomId = String(body.roomId || "").toUpperCase().trim();
    const guestId = String(body.guestId || "").trim();
    const guestName = sanitizeName(body.guestName, "PLAYER 2", 16).toUpperCase();
    if (!roomId || !guestId) return { ok: false, error: "Enter a Room Code." };

    let room = await getRoom(roomId);
    // Also allow joining a private room by exact Room Name if code didn't match
    if (!room) {
      const all = await listAllRooms();
      room = all.find(r => r.roomName.toUpperCase() === roomId);
    }
    if (!room) return { ok: false, error: "Room not found or expired." };

    if (room.isPrivate) {
      const pwHash = hashPassword(body.password);
      if (!pwHash || pwHash !== room.passwordHash) {
        return { ok: false, error: "Incorrect room password." };
      }
    }

    if (room.guestId && room.guestId !== guestId) {
      // Check if previous guest went stale
      if (now - (room.guestLastSeen || 0) < HEARTBEAT_STALE_MS) {
        return { ok: false, error: "Room is already full (2/2)." };
      }
    }

    room.guestId = guestId;
    room.guestName = (guestName === room.hostName) ? (guestName + " II") : guestName;
    room.guestLastSeen = now;
    room.status = "lobby";
    room.hostReady = false;
    room.guestReady = false;
    room.chat = (room.chat || []).slice(-10);
    room.chat.push({ id: now, sender: "SYSTEM", text: guestName + " JOINED THE ARENA!" });
    await saveRoom(room);
    return { ok: true, role: "guest", room: roomClientView(room) };
  }

  if (action === "quick_match") {
    const playerId = String(body.playerId || "").trim();
    const playerName = sanitizeName(body.playerName, "FIGHTER", 16).toUpperCase();
    if (!playerId) return { ok: false, error: "Missing playerId" };

    const rooms = await listAllRooms();
    const openPublic = rooms.find(r => !r.isPrivate && !r.guestId && r.status === "waiting" && r.hostId !== playerId);
    if (openPublic) {
      return await handleAction({
        action: "join_room",
        roomId: openPublic.id,
        guestId: playerId,
        guestName: playerName
      });
    }
    return await handleAction({
      action: "create_room",
      hostId: playerId,
      hostName: playerName,
      roomName: playerName + "'S FIGHT NIGHT",
      isPrivate: false
    });
  }

  if (action === "update_room") {
    const room = await getRoom(body.roomId);
    if (!room) return { ok: false, error: "Room closed." };
    const pid = String(body.playerId || "");
    const isHost = pid === room.hostId;
    const isGuest = pid === room.guestId;
    if (!isHost && !isGuest) return { ok: false, error: "Not in room." };

    const patch = body.patch || {};
    if (isHost) {
      room.hostLastSeen = now;
      if (typeof patch.p1Index === "number" && patch.p1Index !== room.p1Index) {
        room.p1Index = patch.p1Index;
        // Reset BOTH players' Ready state so opponent must confirm the new matchup!
        room.hostReady = false;
        room.guestReady = false;
      }
      if (typeof patch.venueIndex === "number" && patch.venueIndex !== room.venueIndex) {
        room.venueIndex = patch.venueIndex;
        room.hostReady = false;
        room.guestReady = false;
      }
      if (typeof patch.hostReady === "boolean") room.hostReady = patch.hostReady;
      if (patch.status === "lobby" || patch.status === "fighting") room.status = patch.status;
      if (typeof patch.matchSeed === "number") room.matchSeed = patch.matchSeed;
      if (patch.bumpMatchSeq) room.matchSeq = (room.matchSeq || 0) + 1;
    } else if (isGuest) {
      room.guestLastSeen = now;
      if (typeof patch.p2Index === "number" && patch.p2Index !== room.p2Index) {
        room.p2Index = patch.p2Index;
        // Reset BOTH players' Ready state so Host must confirm the new matchup!
        room.hostReady = false;
        room.guestReady = false;
      }
      if (typeof patch.guestReady === "boolean") room.guestReady = patch.guestReady;
    }

    if (typeof patch.chatText === "string" && patch.chatText.trim()) {
      const txt = sanitizeName(patch.chatText, "", 48).toUpperCase();
      if (txt) {
        room.chat = (room.chat || []).slice(-11);
        room.chat.push({ id: now, sender: isHost ? room.hostName : room.guestName, text: txt });
      }
    }

    await saveRoom(room);
    return { ok: true, room: roomClientView(room) };
  }

  if (action === "push_signal") {
    const room = await getRoom(body.roomId);
    if (!room) return { ok: false, error: "Room closed." };
    const fromId = String(body.fromId || "");
    const toId = String(body.toId || "");
    if (fromId !== room.hostId && fromId !== room.guestId) {
      return { ok: false, error: "Unauthorized signal." };
    }
    room.signalSeq = (room.signalSeq || 0) + 1;
    room.signals = (room.signals || []).slice(-40);
    room.signals.push({
      id: room.signalSeq,
      fromId,
      toId,
      type: String(body.type || ""),
      payload: body.payload || null,
      ts: now
    });
    if (fromId === room.hostId) room.hostLastSeen = now;
    if (fromId === room.guestId) room.guestLastSeen = now;
    await saveRoom(room);
    return { ok: true, signalId: room.signalSeq };
  }

  if (action === "poll") {
    const room = await getRoom(body.roomId);
    if (!room) return { ok: false, closed: true, error: "Room closed by host." };
    const pid = String(body.playerId || "");
    const sinceId = Number(body.sinceSignalId || 0);

    let changed = false;
    if (pid === room.hostId) {
      room.hostLastSeen = now;
      changed = true;
      // If guest disappeared for > 25s, free the guest slot
      if (room.guestId && now - (room.guestLastSeen || 0) > 25000) {
        const leftName = room.guestName || "OPPONENT";
        room.guestId = null;
        room.guestName = "";
        room.guestReady = false;
        room.hostReady = false;
        room.status = "waiting";
        room.chat = (room.chat || []).slice(-10);
        room.chat.push({ id: now, sender: "SYSTEM", text: leftName + " DISCONNECTED." });
      }
    } else if (pid === room.guestId) {
      room.guestLastSeen = now;
      changed = true;
      if (now - (room.hostLastSeen || 0) > 25000) {
        await deleteRoom(room.id);
        return { ok: false, closed: true, error: "Host disconnected." };
      }
    }
    if (changed) await saveRoom(room);

    const signals = (room.signals || []).filter(s => s.id > sinceId && s.toId === pid);
    return {
      ok: true,
      room: roomClientView(room),
      signals
    };
  }

  if (action === "relay_msgs") {
    const room = await getRoom(body.roomId);
    if (!room) return { ok: false, closed: true, error: "Room closed." };
    const fromId = String(body.fromId || "");
    const toId = String(body.toId || "");
    if (fromId !== room.hostId && fromId !== room.guestId) {
      return { ok: false, error: "Not in room." };
    }
    const outMsgs = Array.isArray(body.msgs) ? body.msgs : [];
    const sinceId = Number(body.sinceRelayId || 0);
    room.relay = Array.isArray(room.relay) ? room.relay : [];
    room.relaySeq = room.relaySeq || 0;
    let mutated = false;
    if (outMsgs.length && toId) {
      for (let i = 0; i < outMsgs.length; i++) {
        room.relaySeq += 1;
        room.relay.push({ id: room.relaySeq, fromId, toId, data: outMsgs[i] });
      }
      if (room.relay.length > 90) room.relay = room.relay.slice(-90);
      mutated = true;
    }
    if (fromId === room.hostId) { room.hostLastSeen = now; mutated = true; }
    if (fromId === room.guestId) { room.guestLastSeen = now; mutated = true; }
    if (mutated) await saveRoom(room);

    const incoming = room.relay.filter(m => m.id > sinceId && m.toId === fromId);
    return { ok: true, msgs: incoming, latestId: room.relaySeq };
  }

  if (action === "leave_room") {
    const room = await getRoom(body.roomId);
    if (!room) return { ok: true };
    const pid = String(body.playerId || "");
    if (pid === room.hostId) {
      await deleteRoom(room.id);
    } else if (pid === room.guestId) {
      const leftName = room.guestName || "PLAYER 2";
      room.guestId = null;
      room.guestName = "";
      room.guestReady = false;
      room.hostReady = false;
      room.status = "waiting";
      room.signals = [];
      room.chat = (room.chat || []).slice(-10);
      room.chat.push({ id: now, sender: "SYSTEM", text: leftName + " LEFT THE ROOM." });
      await saveRoom(room);
    }
    return { ok: true };
  }

  return { ok: false, error: "Unknown action: " + action };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  try {
    let body = req.body;
    if (req.method === "GET") {
      const q = req.query || {};
      body = { action: q.action || "health" };
    } else if (!body || typeof body === "string") {
      if (typeof body === "string") {
        body = JSON.parse(body || "{}");
      } else {
        const chunks = [];
        for await (const ch of req) chunks.push(ch);
        const raw = Buffer.concat(chunks).toString("utf8");
        body = raw ? JSON.parse(raw) : {};
      }
    }
    const result = await handleAction(body || {});
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(result));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, error: err && err.message ? err.message : "Server error" }));
  }
};
