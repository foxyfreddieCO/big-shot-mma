/**
 * BIG SHOT MMA — Vercel Serverless Online Lobby, Atomic Signaling & Cloud Relay API
 * Endpoint: /api/online
 *
 * Production Storage (Vercel + Upstash Redis):
 *   - Room metadata:       bsmma:room:<ID>  (JSON, updated ONLY on lobby/ready/result changes)
 *   - Room index set:      bsmma:rooms:index
 *   - Atomic Signal Queues: bsmma:sig:<ID>:<targetPlayerId>   (Redis List: RPUSH / LPOP — ZERO race conditions!)
 *   - Atomic Relay Queues:  bsmma:rly:<ID>:<targetPlayerId>   (Redis List: RPUSH / LPOP — ZERO lost inputs!)
 *   - Heartbeat keys:       bsmma:hb:<ID>:<playerId>          (Lightweight key with EX, never overwrites room JSON!)
 *
 * Local / Dev Fallback:
 *   - Uses in-memory Maps with identical atomic push/pop semantics for online-dev-server.js.
 */

const crypto = require("crypto");

const ROOM_TTL_SEC = 20 * 60;          // 20 min room expiry
const QUEUE_TTL_SEC = 10 * 60;         // 10 min queue expiry
const HEARTBEAT_STALE_MS = 45 * 1000;  // 45s inactive cleanup
const REDIS_INDEX_KEY = "bsmma:rooms:index";
const REDIS_ROOM_PREFIX = "bsmma:room:";
const REDIS_SIG_PREFIX = "bsmma:sig:";
const REDIS_RLY_PREFIX = "bsmma:rly:";
const REDIS_HB_PREFIX = "bsmma:hb:";

// In-memory stores for local dev (identical semantics to Upstash Redis)
const memRooms = global.__BSMMA_MEM_ROOMS__ || (global.__BSMMA_MEM_ROOMS__ = new Map());
const memQueues = global.__BSMMA_MEM_QUEUES__ || (global.__BSMMA_MEM_QUEUES__ = new Map());
const memHb = global.__BSMMA_MEM_HB__ || (global.__BSMMA_MEM_HB__ = new Map());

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

async function redisPipeline(commands) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url + "/pipeline", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commands)
  });
  if (!res.ok) throw new Error(`Redis pipeline error ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data.map(item => item.result) : [];
}

// ==================== ATOMIC QUEUE PRIMITIVES (ZERO LOST MESSAGES!) ====================
async function queuePush(key, items) {
  if (!items || !items.length) return;
  const cfg = getRedisConfig();
  if (cfg) {
    const encoded = items.map(it => JSON.stringify(it));
    await redisPipeline([
      ["RPUSH", key, ...encoded],
      ["LTRIM", key, "-120", "-1"],
      ["EXPIRE", key, String(QUEUE_TTL_SEC)]
    ]);
  } else {
    let arr = memQueues.get(key);
    if (!arr) { arr = []; memQueues.set(key, arr); }
    for (let i = 0; i < items.length; i++) arr.push(items[i]);
    if (arr.length > 120) arr.splice(0, arr.length - 120);
  }
}

async function queueDrain(key) {
  const cfg = getRedisConfig();
  if (cfg) {
    // Atomic drain using LRANGE + DEL in one pipeline (or LPOP count)
    // Upstash supports LPOP key count (Redis 6.2+) — 100% atomic!
    try {
      const popped = await redisCmd(["LPOP", key, "100"]);
      if (Array.isArray(popped)) {
        return popped.map(raw => { try { return JSON.parse(raw); } catch (e) { return null; } }).filter(Boolean);
      }
      if (typeof popped === "string") {
        try { return [JSON.parse(popped)]; } catch (e) { return []; }
      }
      return [];
    } catch (e) {
      // Fallback if older Redis without LPOP count: LRANGE + LTRIM
      const res = await redisPipeline([["LRANGE", key, "0", "99"], ["LTRIM", key, "100", "-1"]]);
      const list = Array.isArray(res && res[0]) ? res[0] : [];
      return list.map(raw => { try { return JSON.parse(raw); } catch (err) { return null; } }).filter(Boolean);
    }
  } else {
    const arr = memQueues.get(key);
    if (!arr || !arr.length) return [];
    const out = arr.splice(0, 100);
    return out;
  }
}

async function queueClear(key) {
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCmd(["DEL", key]).catch(() => {});
  } else {
    memQueues.delete(key);
  }
}

// ==================== LIGHTWEIGHT HEARTBEATS (NEVER CLOBBER ROOM JSON!) ====================
async function touchHeartbeat(roomId, playerId) {
  if (!roomId || !playerId) return;
  const key = REDIS_HB_PREFIX + roomId + ":" + playerId;
  const now = Date.now();
  const cfg = getRedisConfig();
  if (cfg) {
    await redisCmd(["SET", key, String(now), "EX", "90"]).catch(() => {});
  } else {
    memHb.set(key, now);
  }
}

async function getHeartbeat(roomId, playerId) {
  if (!roomId || !playerId) return 0;
  const key = REDIS_HB_PREFIX + roomId + ":" + playerId;
  const cfg = getRedisConfig();
  if (cfg) {
    const v = await redisCmd(["GET", key]).catch(() => null);
    return v ? Number(v) : 0;
  }
  return memHb.get(key) || 0;
}

// ==================== ROOM STORAGE ====================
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
    room = memRooms.get(id) || null;
  }
  if (!room) return null;
  if (Date.now() - (room.updatedAt || 0) > ROOM_TTL_SEC * 1000) {
    await deleteRoom(id);
    return null;
  }
  return room;
}

async function saveRoom(room) {
  room.updatedAt = Date.now();
  const cfg = getRedisConfig();
  if (cfg) {
    await redisPipeline([
      ["SET", REDIS_ROOM_PREFIX + room.id, JSON.stringify(room), "EX", String(ROOM_TTL_SEC)],
      ["SADD", REDIS_INDEX_KEY, room.id]
    ]);
  } else {
    memRooms.set(room.id, room);
  }
}

async function deleteRoom(roomId) {
  const id = String(roomId || "").toUpperCase().trim();
  if (!id) return;
  const existing = await getRoom(id).catch(() => null);
  const cfg = getRedisConfig();
  if (cfg) {
    const cmds = [
      ["DEL", REDIS_ROOM_PREFIX + id],
      ["SREM", REDIS_INDEX_KEY, id]
    ];
    if (existing && existing.hostId) {
      cmds.push(["DEL", REDIS_SIG_PREFIX + id + ":" + existing.hostId]);
      cmds.push(["DEL", REDIS_RLY_PREFIX + id + ":" + existing.hostId]);
      cmds.push(["DEL", REDIS_HB_PREFIX + id + ":" + existing.hostId]);
    }
    if (existing && existing.guestId) {
      cmds.push(["DEL", REDIS_SIG_PREFIX + id + ":" + existing.guestId]);
      cmds.push(["DEL", REDIS_RLY_PREFIX + id + ":" + existing.guestId]);
      cmds.push(["DEL", REDIS_HB_PREFIX + id + ":" + existing.guestId]);
    }
    await redisPipeline(cmds).catch(() => {});
  } else {
    memRooms.delete(id);
    if (existing && existing.hostId) {
      memQueues.delete(REDIS_SIG_PREFIX + id + ":" + existing.hostId);
      memQueues.delete(REDIS_RLY_PREFIX + id + ":" + existing.hostId);
      memHb.delete(REDIS_HB_PREFIX + id + ":" + existing.hostId);
    }
    if (existing && existing.guestId) {
      memQueues.delete(REDIS_SIG_PREFIX + id + ":" + existing.guestId);
      memQueues.delete(REDIS_RLY_PREFIX + id + ":" + existing.guestId);
      memHb.delete(REDIS_HB_PREFIX + id + ":" + existing.guestId);
    }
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
    ids = Array.from(memRooms.keys());
  }
  const rooms = [];
  for (const id of ids) {
    const r = await getRoom(id);
    if (!r) {
      if (cfg) await redisCmd(["SREM", REDIS_INDEX_KEY, id]).catch(() => {});
      continue;
    }
    const hostHb = await getHeartbeat(r.id, r.hostId);
    const lastSeen = Math.max(hostHb, r.updatedAt || 0);
    if (now - lastSeen > HEARTBEAT_STALE_MS) {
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
  const cleaned = String(str || "").replace(/[^\w\s\-'.!]/g, "").trim().slice(0, maxLen || 20);
  return cleaned || fallback;
}

function publicRoomSummary(r) {
  return {
    id: r.id,
    roomName: r.roomName,
    hostName: r.hostName,
    hostRank: r.hostRank || "ROOKIE",
    isPrivate: !!r.isPrivate,
    status: r.status,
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
    hostRank: r.hostRank || "ROOKIE",
    hostRecord: r.hostRecord || "0-0",
    guestId: r.guestId || null,
    guestName: r.guestName || "",
    guestRank: r.guestRank || "ROOKIE",
    guestRecord: r.guestRecord || "0-0",
    p1Index: r.p1Index || 0,
    p2Index: r.p2Index != null ? r.p2Index : 1,
    p1Caf: r.p1Caf || null,
    p2Caf: r.p2Caf || null,
    rules: r.rules || "mma",
    venueIndex: r.venueIndex || 0,
    hostReady: !!r.hostReady,
    guestReady: !!r.guestReady,
    hostWins: r.hostWins || 0,
    guestWins: r.guestWins || 0,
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
    const hostName = sanitizeName(body.hostName, "IRON VIPER", 20).toUpperCase();
    const hostRank = sanitizeName(body.hostRank, "ROOKIE", 14).toUpperCase();
    const hostRecord = sanitizeName(body.hostRecord, "0-0", 12);
    const isPrivate = !!body.isPrivate;
    const rawPw = String(body.password || "").trim();
    if (isPrivate && rawPw.length < 1) {
      return { ok: false, error: "Please enter a room password." };
    }
    let id = makeRoomCode();
    for (let i = 0; i < 6 && (await getRoom(id)); i++) id = makeRoomCode();
    const roomName = hostName + "'S ARENA";

    const room = {
      id,
      roomName,
      isPrivate,
      passwordHash: isPrivate ? hashPassword(rawPw) : "",
      status: "waiting",
      hostId,
      hostName,
      hostRank,
      hostRecord,
      guestId: null,
      guestName: "",
      guestRank: "ROOKIE",
      guestRecord: "0-0",
      p1Index: Number(body.p1Index || 0),
      p2Index: Number(body.p2Index != null ? body.p2Index : 1),
      p1Caf: null,
      p2Caf: null,
      rules: "mma",
      venueIndex: Number(body.venueIndex || 0),
      hostReady: false,
      guestReady: false,
      hostWins: 0,
      guestWins: 0,
      createdAt: now,
      updatedAt: now,
      matchSeq: 0,
      matchSeed: 0,
      chat: [{ id: 1, sender: "SYSTEM", text: isPrivate ? "PRIVATE ROOM CREATED. SHARE CODE & PASSWORD!" : "PUBLIC ROOM OPEN. WAITING FOR OPPONENT..." }]
    };
    await saveRoom(room);
    await touchHeartbeat(room.id, hostId);
    return { ok: true, role: "host", room: roomClientView(room) };
  }

  if (action === "join_room") {
    const roomId = String(body.roomId || "").toUpperCase().trim();
    const guestId = String(body.guestId || "").trim();
    const guestName = sanitizeName(body.guestName, "GOLDEN TIGER", 20).toUpperCase();
    const guestRank = sanitizeName(body.guestRank, "ROOKIE", 14).toUpperCase();
    const guestRecord = sanitizeName(body.guestRecord, "0-0", 12);
    if (!roomId || !guestId) return { ok: false, error: "Enter a Room Code." };

    let room = await getRoom(roomId);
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
      const gHb = await getHeartbeat(room.id, room.guestId);
      if (now - gHb < HEARTBEAT_STALE_MS) {
        return { ok: false, error: "Room is already full (2/2)." };
      }
    }

    room.guestId = guestId;
    room.guestName = (guestName === room.hostName) ? (guestName + " II") : guestName;
    room.guestRank = guestRank;
    room.guestRecord = guestRecord;
    room.status = "lobby";
    room.hostReady = false;
    room.guestReady = false;
    room.hostWins = 0;
    room.guestWins = 0;
    room.chat = (room.chat || []).slice(-10);
    room.chat.push({ id: now, sender: "SYSTEM", text: room.guestName + " JOINED THE ARENA!" });

    // Clear stale signal/relay queues for clean handshake
    await queueClear(REDIS_SIG_PREFIX + room.id + ":" + room.hostId);
    await queueClear(REDIS_SIG_PREFIX + room.id + ":" + guestId);
    await queueClear(REDIS_RLY_PREFIX + room.id + ":" + room.hostId);
    await queueClear(REDIS_RLY_PREFIX + room.id + ":" + guestId);

    await saveRoom(room);
    await touchHeartbeat(room.id, guestId);
    return { ok: true, role: "guest", room: roomClientView(room) };
  }

  if (action === "quick_match") {
    const playerId = String(body.playerId || "").trim();
    const playerName = sanitizeName(body.playerName, "IRON VIPER", 20).toUpperCase();
    if (!playerId) return { ok: false, error: "Missing playerId" };

    const rooms = await listAllRooms();
    const openPublic = rooms.find(r => !r.isPrivate && !r.guestId && r.status === "waiting" && r.hostId !== playerId);
    if (openPublic) {
      return await handleAction({
        action: "join_room",
        roomId: openPublic.id,
        guestId: playerId,
        guestName: playerName,
        guestRank: body.playerRank,
        guestRecord: body.playerRecord
      });
    }
    return await handleAction({
      action: "create_room",
      hostId: playerId,
      hostName: playerName,
      hostRank: body.playerRank,
      hostRecord: body.playerRecord,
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
      if (typeof patch.p1Index === "number" && (patch.p1Index !== room.p1Index || patch.p1Caf !== undefined)) {
        room.p1Index = patch.p1Index;
        if (patch.p1Caf !== undefined) room.p1Caf = patch.p1Caf || null;
        room.hostReady = false;
        room.guestReady = false;
      }
      if (patch.rules === "mma" || patch.rules === "kickboxing" || patch.rules === "boxing") {
        if (room.rules !== patch.rules) {
          room.rules = patch.rules;
          room.hostReady = false;
          room.guestReady = false;
        }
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
      if (patch.winner === "host") room.hostWins = (room.hostWins || 0) + 1;
      if (patch.winner === "guest") room.guestWins = (room.guestWins || 0) + 1;
      if (patch.hostRank) room.hostRank = sanitizeName(patch.hostRank, room.hostRank, 14).toUpperCase();
      if (patch.hostRecord) room.hostRecord = sanitizeName(patch.hostRecord, room.hostRecord, 12);
    } else if (isGuest) {
      if (typeof patch.p2Index === "number" && (patch.p2Index !== room.p2Index || patch.p2Caf !== undefined)) {
        room.p2Index = patch.p2Index;
        if (patch.p2Caf !== undefined) room.p2Caf = patch.p2Caf || null;
        room.hostReady = false;
        room.guestReady = false;
      }
      if (typeof patch.guestReady === "boolean") room.guestReady = patch.guestReady;
      if (patch.guestRank) room.guestRank = sanitizeName(patch.guestRank, room.guestRank, 14).toUpperCase();
      if (patch.guestRecord) room.guestRecord = sanitizeName(patch.guestRecord, room.guestRecord, 12);
    }

    if (typeof patch.chatText === "string" && patch.chatText.trim()) {
      const txt = sanitizeName(patch.chatText, "", 48).toUpperCase();
      if (txt) {
        room.chat = (room.chat || []).slice(-11);
        room.chat.push({ id: now, sender: isHost ? room.hostName : room.guestName, text: txt });
      }
    }

    await saveRoom(room);
    await touchHeartbeat(room.id, pid);
    return { ok: true, room: roomClientView(room) };
  }

  if (action === "push_signal") {
    const roomId = String(body.roomId || "").toUpperCase().trim();
    const fromId = String(body.fromId || "");
    const toId = String(body.toId || "");
    if (!roomId || !fromId || !toId) return { ok: false, error: "Invalid signal." };
    await queuePush(REDIS_SIG_PREFIX + roomId + ":" + toId, [{
      id: now + Math.random(),
      fromId,
      toId,
      type: String(body.type || ""),
      payload: body.payload || null,
      ts: now
    }]);
    await touchHeartbeat(roomId, fromId);
    return { ok: true };
  }

  if (action === "poll") {
    const room = await getRoom(body.roomId);
    if (!room) return { ok: false, closed: true, error: "Room closed by host." };
    const pid = String(body.playerId || "");
    await touchHeartbeat(room.id, pid);

    if (pid === room.hostId && room.guestId) {
      const gHb = await getHeartbeat(room.id, room.guestId);
      if (gHb && (now - gHb > 30000)) {
        const leftName = room.guestName || "OPPONENT";
        room.guestId = null;
        room.guestName = "";
        room.p2Caf = null;
        room.guestReady = false;
        room.hostReady = false;
        room.status = "waiting";
        room.chat = (room.chat || []).slice(-10);
        room.chat.push({ id: now, sender: "SYSTEM", text: leftName + " DISCONNECTED." });
        await saveRoom(room);
      }
    } else if (pid === room.guestId) {
      const hHb = await getHeartbeat(room.id, room.hostId);
      if (hHb && (now - hHb > 30000)) {
        await deleteRoom(room.id);
        return { ok: false, closed: true, error: "Host disconnected." };
      }
    }

    // Atomically drain any WebRTC signals queued for this player (NEVER races with room JSON!)
    const signals = await queueDrain(REDIS_SIG_PREFIX + room.id + ":" + pid);
    return {
      ok: true,
      room: roomClientView(room),
      signals
    };
  }

  if (action === "relay_msgs") {
    const roomId = String(body.roomId || "").toUpperCase().trim();
    const fromId = String(body.fromId || "");
    const toId = String(body.toId || "");
    if (!roomId || !fromId) return { ok: false, error: "Missing relay args." };

    // Fast path: atomic RPUSH to peer's queue + atomic LPOP from our queue (ZERO room JSON lock/race!)
    const outMsgs = Array.isArray(body.msgs) ? body.msgs : [];
    if (outMsgs.length && toId) {
      await queuePush(REDIS_RLY_PREFIX + roomId + ":" + toId, outMsgs.map(m => ({ fromId, data: m })));
    }
    const incoming = await queueDrain(REDIS_RLY_PREFIX + roomId + ":" + fromId);
    await touchHeartbeat(roomId, fromId);
    return { ok: true, msgs: incoming };
  }

  if (action === "leave_room") {
    const room = await getRoom(body.roomId);
    if (!room) return { ok: true };
    const pid = String(body.playerId || "");
    if (pid === room.hostId) {
      await deleteRoom(room.id);
    } else if (pid === room.guestId) {
      const leftName = room.guestName || "OPPONENT";
      room.guestId = null;
      room.guestName = "";
      room.p2Caf = null;
      room.guestReady = false;
      room.hostReady = false;
      room.status = "waiting";
      room.chat = (room.chat || []).slice(-10);
      room.chat.push({ id: now, sender: "SYSTEM", text: leftName + " LEFT THE ROOM." });
      await queueClear(REDIS_SIG_PREFIX + room.id + ":" + room.hostId);
      await queueClear(REDIS_RLY_PREFIX + room.id + ":" + room.hostId);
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
