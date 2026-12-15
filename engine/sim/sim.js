/*
 * Simulation — deterministic fixed-step (60 Hz) fight logic. PURE DATA IN / PURE DATA OUT.
 *
 *   state = Sim.create(cfg)            plain JSON-serializable object (the ONLY source of truth)
 *   Sim.step(state, [inP1, inP2])      advance exactly one frame; inputs are button bitmasks (BTN)
 *   Sim.snapshot(state) / restore      JSON clone — this is what rollback netcode saves each frame
 *   Sim.checksum(state)                tiny hash exchanged between peers to detect desyncs
 *
 * Rules for anything in this folder: no DOM, no Date.now, no Math.random/sin/cos (see core.js).
 * Everything the renderer/audio/HUD needs is either in `state` or emitted in `state.events` (cleared each step).
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;
  var U = NS.util;

  var BTN = { LEFT: 1, RIGHT: 2, JAB: 4, CROSS: 8, UPPER: 16, LOW: 32, HIGH: 64, BLOCK: 128, GETUP: 256, TAKEDOWN: 512, STANCE: 1024 };
  // logical attack button -> bit (moves.js `input` field values)
  var ATTACK_BTN = { jab: BTN.JAB, cross: BTN.CROSS, uppercut: BTN.UPPER, low: BTN.LOW, high: BTN.HIGH };
  // If several attack buttons arrive on the same frame, earlier entries win.
  var ATTACK_PRIORITY = ["high", "low", "uppercut", "cross", "jab"];

  var CFG_DEFAULTS = {
    seed: 12345, rounds: 3, roundSeconds: 90, breakSeconds: 4, introFrames: 150,
    difficulty: 2, twoPlayer: false,
    rules: { noKicks: false, kicksOnly: false, oneShot: false, sparring: false, noGrappling: false },
    stage: { minX: 68, maxX: 572, groundY: 326, startX: [128, 512] },
    maxKdPerRound: 3
  };
  var BODY_RADIUS = 44;
  var BUFFER_FRAMES = 8;
  var COUNT_FRAMES = 600;      // 10-count
  var GETUP_ANIM_FRAMES = 34;

  function newFighter(idx, profile, cfg) {
    var st = profile.stats || {};
    return {
      idx: idx,
      x: cfg.stage.startX[idx], vx: 0, facing: idx === 0 ? 1 : -1,
      state: "idle", stateFrame: 0,
      move: null, moveFrame: 0, hitDone: false, hitConfirm: false,
      hp: st.maxHp || 80, maxHp: st.maxHp || 80,
      guard: 100, guardBroken: 0, blocking: false,
      stunMeter: 0, rocked: 0, invuln: 0, hitstun: 0,
      hitstopImmune: 0,
      kdRound: 0, kdTotal: 0,
      downFrames: 0, downTaps: 0, downNeed: 0,
      buf: null, prevInput: 0, cooldowns: { kick: 0, takedown: 0 },
      combo: 0, comboTimer: 0,
      lastHitHeight: "high", walkDir: 0,
      lastPunchHand: "lead",
      retreatFrames: 0, noDriftFrames: 0, stanceCd: 0,
      stance: profile.stance || "orthodox",
      heightScale: profile.heightScale || 1.0,
      ai: { think: 0, plan: "approach", planFrames: 0, tapTimer: 0, tdTimer: 0, subFlip: 0, subDir: 1, denyAt: -1 },
      stats: {
        power: st.power || 1, chin: st.chin || 5, speed: st.speed || 5,
        kickChance: st.kickChance == null ? 45 : st.kickChance, aggressive: !!st.aggressive,
        takedown: st.takedown || 5, takedownDef: st.takedownDef || 5, submission: st.submission || 5
      },
      fight: { thrown: 0, landed: 0, damage: 0, kds: 0, power: 0, blocked: 0, maxCombo: 0, takedowns: 0 }
    };
  }

  function create(cfgIn) {
    var cfg = U.merge(CFG_DEFAULTS, cfgIn || {});
    var profiles = cfg.profiles || [{}, {}];
    var s = {
      v: 1, frame: 0, rng: cfg.seed | 0,
      cfg: { rounds: cfg.rounds, roundFrames: cfg.roundSeconds * 60, breakFrames: cfg.breakSeconds * 60,
             introFrames: cfg.introFrames != null ? cfg.introFrames : 150,
             difficulty: cfg.difficulty, twoPlayer: !!cfg.twoPlayer, rules: cfg.rules, stage: cfg.stage,
             maxKdPerRound: cfg.maxKdPerRound, aiSides: cfg.aiSides || (cfg.twoPlayer ? [false, false] : [false, true]) },
      phase: "intro", phaseFrame: 0, round: 1, roundFrame: 0, hitstop: 0,
      f: [newFighter(0, profiles[0], cfg), newFighter(1, profiles[1], cfg)],
      grp: {
        phase: "idle", attacker: 0, frame: 0, midX: 320,
        sprawlMeter: 50, sprawlMaxFrames: 100,
        escapeMeter: 0, strikeCd: 0, strikeKind: 0, strikeFrame: 0, bottomBlocking: false, bottomHurt: 0, gnpFrames: 0,
        subName: "REAR NAKED CHOKE", subDenyFrames: 0, subDenyMax: 54,
        subTap: 0, subEsc: 0, subZoneDeg: 270, subZoneSpan: 64, subMarkerDeg: 270
      },
      countFighter: -1,
      roundScores: [],            // [{ dmg:[a,b], kd:[a,b], cards:[[10,9],...] }]
      events: [],
      result: null
    };
    return s;
  }

  // ------------------------------------------------------------------ helpers
  function emit(s, type, data) { data = data || {}; data.type = type; data.frame = s.frame; s.events.push(data); }
  function rnd(s) { return NS.rng.next(s); }

  function moveTotal(m) { return m.startup + m.active + m.recovery; }
  function isActionable(f) { return f.state === "idle" || f.state === "walk"; }
  function isBusyDown(f) { return f.state === "down" || f.state === "getup" || f.state === "ko"; }

  function canStartMove(s, f, m) {
    if (s.cfg.rules.noKicks && m.kind === "kick") return false;
    if (m.cooldownGroup && f.cooldowns[m.cooldownGroup] > 0) return false;
    return true;
  }

  function startMove(s, f, id) {
    // Alternate Left/Right Uppercut based on which hand threw the last punch!
    if (id === "uppercut") {
      id = (f.lastPunchHand === "lead") ? "uppercut_r" : "uppercut_l";
    }
    var m = NS.moves.defs[id];
    if (id === "jab" || id === "uppercut_l") f.lastPunchHand = "lead";
    else if (id === "cross" || id === "uppercut_r") f.lastPunchHand = "rear";
    f.state = "attack"; f.stateFrame = 0; f.move = id; f.moveFrame = 0; f.hitDone = false; f.hitConfirm = false;
    f.blocking = false; f.buf = null;
    f.fight.thrown++;
    emit(s, "whiff_swing", { who: f.idx, move: id });
    return m;
  }

  // ------------------------------------------------------------------ per-fighter update
  function updateFighter(s, f, input, opp) {
    var pressed = input & ~f.prevInput;
    f.prevInput = input;

    if (f.cooldowns.kick > 0) f.cooldowns.kick--;
    if (f.cooldowns.takedown > 0) f.cooldowns.takedown--;
    if (f.invuln > 0) f.invuln--;
    if (f.guardBroken > 0) { f.guardBroken--; if (f.guardBroken === 0) f.guard = 40; }
    else if (!f.blocking && f.guard < 100) f.guard = Math.min(100, f.guard + 0.2);
    if (f.stunMeter > 0) f.stunMeter = Math.max(0, f.stunMeter - 0.12);
    if (f.comboTimer > 0) { f.comboTimer--; if (f.comboTimer === 0) f.combo = 0; }
    f.stateFrame++;

    // buffer new attack presses (so mashing/combos feel responsive)
    for (var i = 0; i < ATTACK_PRIORITY.length; i++) {
      var name = ATTACK_PRIORITY[i];
      if (pressed & ATTACK_BTN[name]) { f.buf = { move: NS.moves.inputToMove[name], age: 0 }; break; }
    }
    if (f.buf) { f.buf.age++; if (f.buf.age > BUFFER_FRAMES) f.buf = null; }

    // facing (locked while attacking / down so spinning kicks can't flip mid-swing)
    if (f.state === "idle" || f.state === "walk" || f.state === "hitstun" || f.state === "blockstun") {
      f.facing = opp.x >= f.x ? 1 : -1;
    }

    switch (f.state) {
      case "idle":
      case "walk": updateNeutral(s, f, input, pressed, opp); break;
      case "attack": updateAttack(s, f); break;
      case "hitstun":
        f.hitstun--; f.vx *= 0.82;
        if (f.hitstun <= 0) setState(f, f.rocked > 0 ? "walk" : "idle");
        break;
      case "blockstun":
        f.hitstun--; f.vx *= 0.82;
        f.blocking = !!(input & BTN.BLOCK) && f.guardBroken === 0;
        if (f.hitstun <= 0) setState(f, "idle");
        break;
      case "down": updateDown(s, f, pressed); break;
      case "getup":
        if (f.stateFrame >= GETUP_ANIM_FRAMES) { setState(f, "idle"); f.invuln = 40; emit(s, "up", { who: f.idx }); }
        break;
      default: break;
    }

    if (f.rocked > 0) f.rocked--;

    f.x += f.vx;
    var st = s.cfg.stage;
    if (f.x < st.minX) { f.x = st.minX; f.vx = 0; }
    if (f.x > st.maxX) { f.x = st.maxX; f.vx = 0; }
  }

  function setState(f, state) { f.state = state; f.stateFrame = 0; if (state !== "attack") { f.move = null; } }

  function updateNeutral(s, f, input, pressed, opp) {
    // Classic Big Shot Boxing/MMA movement:
    // - Holding Block (Z) raises guard AND steps back defensively (tapping while rocked scoots back faster!).
    // - Throwing a punch/kick automatically steps forward into range (lunge in updateAttack).
    // - When neither blocking nor attacking, subtle natural footwork keeps fighters in active striking range.
    var speedMul = 0.85 + f.stats.speed * 0.035;
    if (f.rocked > 0) speedMul *= 0.65;
    if (f.retreatFrames > 0) f.retreatFrames--;
    if (f.noDriftFrames > 0) f.noDriftFrames--;
    if (f.stanceCd > 0) f.stanceCd--;

    if ((pressed & BTN.STANCE) && f.stanceCd <= 0) {
      f.stance = (f.stance === "southpaw") ? "orthodox" : "southpaw";
      f.stanceCd = 14;
      emit(s, "stance", { who: f.idx, stance: f.stance });
    }

    f.blocking = !!(input & BTN.BLOCK) && f.guardBroken === 0;

    // Classic Big Shot Z-tap: spamming Z repeatedly hops backward; holding Z stays planted in guard!
    if (pressed & BTN.BLOCK) {
      f.retreatFrames = 9;
      f.noDriftFrames = 42;
      f.vx = -f.facing * (f.rocked > 0 ? 7.6 : 6.0) * speedMul;
    }

    if (f.buf && !f.blocking) {
      var m = NS.moves.defs[f.buf.move];
      if (m && canStartMove(s, f, m)) { startMove(s, f, m.id); return; }
    }

    if (f.blocking) {
      if (f.retreatFrames > 0) {
        f.vx *= 0.86;
      } else {
        f.vx *= 0.62;
      }
      f.walkDir = Math.abs(f.vx) > 0.6 ? -1 : 0;
      if (f.walkDir !== 0) { if (f.state !== "walk") setState(f, "walk"); }
      else { if (f.state !== "idle") setState(f, "idle"); }
      return;
    }

    // Carry through any active Z back-hop impulse even after Z is released (so spamming Z works smoothly!)
    if (f.retreatFrames > 0) {
      f.vx *= 0.86;
      f.walkDir = -1;
      if (f.state !== "walk") setState(f, "walk");
      return;
    }

    var dir = ((input & BTN.RIGHT) ? 1 : 0) - ((input & BTN.LEFT) ? 1 : 0);
    if (dir !== 0) {
      var toward = (dir === f.facing);
      f.vx = dir * (toward ? 1.75 : 1.40) * speedMul;
      f.walkDir = toward ? 1 : -1;
      if (f.state !== "walk") setState(f, "walk");
    } else if (opp && !isBusyDown(opp) && f.noDriftFrames <= 0) {
      // Natural classic pocket drift: briskly close big gaps (> 150px) so exchanges stay lively & arcadey
      var gap = Math.abs(opp.x - f.x);
      if (gap > 150) {
        f.vx = f.facing * 1.15 * speedMul;
        f.walkDir = 1;
        if (f.state !== "walk") setState(f, "walk");
      } else {
        f.vx *= 0.72;
        f.walkDir = 0;
        if (f.state !== "idle") setState(f, "idle");
      }
    } else {
      f.vx *= 0.72; f.walkDir = 0;
      if (f.state !== "idle") setState(f, "idle");
    }
  }

  function updateAttack(s, f) {
    var m = NS.moves.defs[f.move];
    var total = moveTotal(m);
    // lunge drift across startup+active
    if (f.moveFrame < m.startup + m.active) f.vx = f.facing * (m.lunge || 0) / (m.startup + m.active);
    else f.vx *= 0.6;
    f.moveFrame++;

    // cancel windows (only once the hit connected/blocked — no free whiff-cancels)
    if (f.hitConfirm && f.buf && m.cancels) {
      for (var i = 0; i < m.cancels.length; i++) {
        var c = m.cancels[i];
        if (c.into === f.buf.move && f.moveFrame >= c.from && f.moveFrame <= c.to) {
          var nm = NS.moves.defs[c.into];
          if (canStartMove(s, f, nm)) { startMove(s, f, nm.id); return; }
        }
      }
    }
    if (f.moveFrame >= total) {
      if (m.cooldownGroup) f.cooldowns[m.cooldownGroup] = m.cooldown || 0;
      setState(f, "idle"); f.vx = 0;
    }
  }

  function updateDown(s, f, pressed) {
    f.downFrames++; f.vx = 0;
    if (pressed & BTN.GETUP) f.downTaps++;
    // bar decays slowly so it can't be filled by a single early burst forever
    if (f.downFrames % 30 === 0 && f.downTaps > 0 && f.downTaps < f.downNeed) f.downTaps -= 0.35;
  }

  // ------------------------------------------------------------------ hit resolution
  function hitInterval(att, m) {
    var a = att.x + att.facing * m.reach[0], b = att.x + att.facing * m.reach[1];
    return a < b ? [a, b] : [b, a];
  }

  function isActiveFrame(f) {
    if (f.state !== "attack" || f.hitDone) return false;
    var m = NS.moves.defs[f.move];
    return f.moveFrame > m.startup && f.moveFrame <= m.startup + m.active;
  }

  function canBeHit(d) {
    return !isBusyDown(d) && d.invuln <= 0;
  }

  function resolveHits(s) {
    var hits = [];
    for (var a = 0; a < 2; a++) {
      var att = s.f[a], def = s.f[1 - a];
      if (!isActiveFrame(att) || !canBeHit(def)) continue;
      var m = NS.moves.defs[att.move];
      var iv = hitInterval(att, m);
      if (iv[1] >= def.x - BODY_RADIUS && iv[0] <= def.x + BODY_RADIUS) hits.push({ a: a, m: m });
    }
    for (var i = 0; i < hits.length; i++) applyHit(s, s.f[hits[i].a], s.f[1 - hits[i].a], hits[i].m);
  }

  function applyHit(s, att, def, m) {
    att.hitDone = true; att.hitConfirm = true;
    var rules = s.cfg.rules;
    var blocked = def.blocking && def.guardBroken === 0 && (def.state === "idle" || def.state === "walk" || def.state === "blockstun");
    var hx = def.x - def.facing * 6;

    if (blocked) {
      def.guard -= m.guardDamage;
      def.state = "blockstun"; def.stateFrame = 0; def.hitstun = m.blockstun; def.vx = att.facing * m.pushback;
      att.fight.blocked++;
      emit(s, "block", { atk: att.idx, def: def.idx, move: m.id, x: hx });
      if (def.guard <= 0) {
        def.guard = 0; def.guardBroken = 100; def.blocking = false;
        emit(s, "guard_break", { who: def.idx });
      }
      s.hitstop = Math.max(s.hitstop, 2);
      return;
    }

    var dmg = m.damage * att.stats.power * (def.rocked > 0 ? 1.25 : 1);
    if (rules.kicksOnly && m.kind === "strike") dmg = 0;
    if (rules.sparring) dmg = Math.min(dmg, Math.max(0, def.hp - 15));
    def.hp = Math.max(0, def.hp - dmg);
    att.fight.landed++; att.fight.damage += dmg; if (m.power) att.fight.power++;
    att.combo++; att.comboTimer = 90; if (att.combo > att.fight.maxCombo) att.fight.maxCombo = att.combo;
    def.combo = 0;
    def.lastHitHeight = m.hitHeight;
    def.state = "hitstun"; def.stateFrame = 0; def.hitstun = m.hitstun; def.vx = att.facing * m.pushback;
    def.blocking = false; def.buf = null; def.move = null;
    emit(s, "hit", { atk: att.idx, def: def.idx, move: m.id, dmg: dmg, power: !!m.power, height: m.hitHeight, x: hx, combo: att.combo });
    s.hitstop = Math.max(s.hitstop, m.hitstop || 3);

    // ---- rocked / knockdown ----
    var wasRocked = def.rocked > 0;
    def.stunMeter += m.stun;
    var threshold = 30 + def.stats.chin * 4;
    if (rules.oneShot && m.power) { knockDown(s, def, att, m); return; }
    if (def.hp <= 0) { knockDown(s, def, att, m); return; }
    if (wasRocked && m.power) { knockDown(s, def, att, m); return; }
    if (!wasRocked && def.stunMeter >= threshold) {
      def.rocked = 170; def.stunMeter = 0;
      emit(s, "rocked", { who: def.idx });
    }
  }

  function knockDown(s, def, att, m) {
    setState(def, "down");
    def.vx = att.facing * 2.2; def.rocked = 0; def.stunMeter = 0; def.blocking = false; def.buf = null;
    def.kdRound++; def.kdTotal++; att.fight.kds++;
    def.downFrames = 0; def.downTaps = 0; def.downNeed = 9 + def.kdTotal * 4;
    emit(s, "knockdown", { who: def.idx, by: att.idx, move: m.id, count: def.kdTotal });
    s.hitstop = Math.max(s.hitstop, 8);

    // Classic Boxing / Kickboxing (noGrappling): authentic 10-count knockdown!
    if (s.cfg.rules.noGrappling) {
      s.phase = "count"; s.phaseFrame = 0; s.countFighter = def.idx;
      return;
    }

    // MMA Mode: 3rd KD in a round or One-Shot KO = clean walk-off KO!
    if (s.cfg.rules.oneShot || def.kdRound >= s.cfg.maxKdPerRound) {
      setState(def, "ko");
      finish(s, att.idx, "KO");
      return;
    }

    // MMA Mode: Attacker JUMPS ON the dropped opponent to take FULL MOUNT (Ground & Pound finish opportunity!)
    def.hp = Math.max(def.hp, Math.round(def.maxHp * Math.max(0.14, 0.24 - 0.04 * def.kdTotal)));
    var g = s.grp;
    g.phase = "follow_mount";
    g.attacker = att.idx;
    g.frame = 0;
    g.midX = U.clamp(def.x, s.cfg.stage.minX + 60, s.cfg.stage.maxX - 60);
    att.vx = 0; def.vx = 0; att.blocking = false; def.blocking = false;
    emit(s, "takedown_shoot", { who: att.idx });
  }

  // ------------------------------------------------------------------ phase machine
  function separate(s) {
    var a = s.f[0], b = s.f[1];
    var minDist = BODY_RADIUS * 2;
    if (isBusyDown(a) || isBusyDown(b)) return;
    // Strict non-crossing solid body collision: P1 (a) can NEVER walk through P2 (b)!
    if (b.x - a.x < minDist) {
      var mid = (a.x + b.x) * 0.5;
      a.x = mid - minDist * 0.5;
      b.x = mid + minDist * 0.5;
      var st = s.cfg.stage;
      if (a.x < st.minX) { a.x = st.minX; b.x = Math.min(st.maxX, a.x + minDist); }
      if (b.x > st.maxX) { b.x = st.maxX; a.x = Math.max(st.minX, b.x - minDist); }
      if (a.vx > 0) a.vx = 0;
      if (b.vx < 0) b.vx = 0;
    }
  }

  function roundScoreFor(s) {
    var a = s.f[0], b = s.f[1];
    var pa = a.fight.damage + a.fight.landed * 0.6 + a.fight.kds * 12;
    var pb = b.fight.damage + b.fight.landed * 0.6 + b.fight.kds * 12;
    return [pa, pb];
  }

  function endRound(s) {
    var snap = s.roundScores.length ? s.roundScores[s.roundScores.length - 1].totals : [0, 0];
    var cur = roundScoreFor(s);
    var dA = cur[0] - snap[0], dB = cur[1] - snap[1];
    var cards = [];
    for (var j = 0; j < 3; j++) {
      var na = dA + (rnd(s) * 3 - 1.5), nb = dB + (rnd(s) * 3 - 1.5);
      var margin = na - nb, k = s.f[0].kdRound - s.f[1].kdRound;
      if (Math.abs(margin) < 1.2 && k === 0) cards.push([10, 10]);
      else if (margin > 0) cards.push([10, (margin > 16 || s.f[1].kdRound >= 2) ? 8 : 9]);
      else cards.push([(-margin > 16 || s.f[0].kdRound >= 2) ? 8 : 9, 10]);
    }
    s.roundScores.push({ round: s.round, totals: cur, cards: cards });
    emit(s, "round_end", { round: s.round, cards: cards });
    s.phase = "break"; s.phaseFrame = 0;
  }

  function finish(s, winner, method) {
    s.phase = "over"; s.phaseFrame = 0;
    s.result = { winner: winner, method: method, round: s.round, frame: s.frame, cards: totalCards(s) };
    emit(s, "fight_end", { winner: winner, method: method, round: s.round });
  }

  function totalCards(s) {
    var tot = [[0, 0], [0, 0], [0, 0]];
    s.roundScores.forEach(function (r) { r.cards.forEach(function (c, j) { tot[j][0] += c[0]; tot[j][1] += c[1]; }); });
    return tot;
  }

  function decide(s) {
    var tot = totalCards(s), a = 0, b = 0;
    tot.forEach(function (c) { if (c[0] > c[1]) a++; else if (c[1] > c[0]) b++; });
    if (a > b) finish(s, 0, "DECISION"); else if (b > a) finish(s, 1, "DECISION"); else finish(s, -1, "DRAW");
  }

  // ------------------------------------------------------------------ deterministic grappling
  var SUB_NAMES = ["REAR NAKED CHOKE", "ARM BAR", "GUILLOTINE", "TRIANGLE CHOKE", "KIMURA"];
  function normDeg(d) { d = d % 360; return d < 0 ? d + 360 : d; }
  function angDiff(a, b) { var d = Math.abs(normDeg(a) - normDeg(b)); return d > 180 ? 360 - d : d; }

  function attemptTakedown(s, atkIdx) {
    if (s.cfg.rules.noGrappling || s.phase !== "fighting" || s.grp.phase !== "idle") return false;
    var atk = s.f[atkIdx], def = s.f[1 - atkIdx];
    if (!isActionable(atk) || isBusyDown(def) || atk.cooldowns.takedown > 0) return false;
    var dist = Math.abs(def.x - atk.x);
    if (dist > 220) return false;
    var g = s.grp;
    g.phase = "sprawl"; g.attacker = atkIdx; g.frame = 0;
    g.midX = U.clamp((atk.x + def.x) * 0.5, s.cfg.stage.minX + 60, s.cfg.stage.maxX - 60);
    var tdDiff = U.clamp(atk.stats.takedown - def.stats.takedownDef, -6, 6);
    var hpFrac = def.hp / def.maxHp;
    var bias = 36 + tdDiff * 2.6 + (dist < 85 ? 5 : 0) + (def.rocked > 0 ? 22 : 0) + (hpFrac < 0.35 ? 14 : (hpFrac < 0.6 ? 6 : 0));
    g.sprawlMeter = U.clamp(bias, 20, 82);
    g.sprawlMaxFrames = 100;
    atk.vx = 0; def.vx = 0; atk.blocking = false; def.blocking = false;
    emit(s, "takedown_shoot", { who: atkIdx });
    emit(s, "callout", { label: "TAKEDOWN!", x: g.midX });
    return true;
  }

  function releaseGrapple(s, calloutLabel, stuffedIdx) {
    var g = s.grp;
    g.phase = "recover"; g.frame = 0; g.bottomBlocking = false;
    if (stuffedIdx === 0 || stuffedIdx === 1) s.f[stuffedIdx].cooldowns.takedown = 300;
    else { s.f[0].cooldowns.takedown = 260; s.f[1].cooldowns.takedown = 260; }
    emit(s, (calloutLabel === "SPRAWL!" || calloutLabel === "DENIED!") ? "sprawl_stuff" : "scramble", { label: calloutLabel });
    if (calloutLabel) emit(s, "callout", { label: calloutLabel, x: g.midX });
  }

  function enterSubAttempt(s) {
    var g = s.grp;
    g.phase = "sub_deny"; g.frame = 0; g.subDenyFrames = 0; g.subDenyMax = 58;
    g.subName = SUB_NAMES[Math.floor(rnd(s) * SUB_NAMES.length)];
    g.bottomBlocking = false;
    var def = s.f[1 - g.attacker], atk = s.f[g.attacker];
    def.ai.denyAt = -1;
    if (s.cfg.aiSides[def.idx]) {
      var hpFrac = def.hp / def.maxHp;
      if (hpFrac >= 0.22) {
        var hpBase = hpFrac > 0.70 ? 0.74 : (hpFrac > 0.45 ? 0.46 : 0.24);
        var diffAdj = s.cfg.difficulty === 1 ? -0.14 : (s.cfg.difficulty === 3 ? 0.10 : 0);
        var ch = U.clamp(hpBase + diffAdj + (def.stats.submission - atk.stats.submission) * 0.03 + (g.gnpFrames < 95 ? 0.14 : 0), 0.12, 0.90);
        if (rnd(s) < ch) def.ai.denyAt = 16 + Math.floor(rnd(s) * 20);
      }
    }
    emit(s, "sub_attempt", { who: g.attacker, subName: g.subName });
  }

  function enterSubWheel(s) {
    var g = s.grp;
    var atk = s.f[g.attacker], def = s.f[1 - g.attacker];
    var hpFrac = def.hp / def.maxHp;
    g.phase = "sub"; g.frame = 0;
    g.subTap = hpFrac < 0.35 ? 16 : (hpFrac < 0.65 ? 10 : 5);
    g.subEsc = hpFrac > 0.70 ? 10 : 0;
    g.subZoneDeg = 270;
    g.subMarkerDeg = normDeg(270 + (rnd(s) < 0.5 ? -40 : 40));
    g.subZoneSpan = U.clamp(Math.round(64 + (atk.stats.submission - 5) * 2.2), 54, 78);
    emit(s, "sub_lock", { who: g.attacker, subName: g.subName });
    emit(s, "callout", { label: "SUBMISSION!", x: g.midX });
  }

  function stepGrapple(s, in0, in1) {
    var g = s.grp;
    var ins = [in0, in1];
    var pr = [in0 & ~s.f[0].prevInput, in1 & ~s.f[1].prevInput];
    s.f[0].prevInput = in0; s.f[1].prevInput = in1;
    var atk = s.f[g.attacker], def = s.f[1 - g.attacker];
    var aIn = ins[atk.idx], dIn = ins[def.idx];
    var aPr = pr[atk.idx], dPr = pr[def.idx];
    g.frame++;

    if (g.phase === "recover") {
      if (g.frame >= 15) {
        g.phase = "idle"; g.frame = 0;
        atk.x = U.clamp(g.midX - atk.facing * 42, s.cfg.stage.minX, s.cfg.stage.maxX);
        def.x = U.clamp(g.midX + atk.facing * 42, s.cfg.stage.minX, s.cfg.stage.maxX);
        setState(atk, "idle"); setState(def, "idle");
      }
      return;
    }

    if (g.phase === "follow_mount") {
      // Attacker leaps onto the knocked-down opponent and lands in Full Mount (G&P)!
      if (g.frame >= 26) {
        g.phase = "gnp"; g.frame = 0; g.gnpFrames = 0; g.escapeMeter = 4;
        g.strikeCd = 10; g.strikeFrame = 0; g.bottomBlocking = false; g.bottomHurt = 0;
        setState(def, "idle");
        emit(s, "mat_slam", { who: atk.idx });
      }
      return;
    }

    if (g.phase === "slam") {
      if (g.frame >= 20) {
        g.phase = "gnp"; g.frame = 0; g.gnpFrames = 0; g.escapeMeter = 8;
        g.strikeCd = 14; g.strikeFrame = 0; g.bottomBlocking = false; g.bottomHurt = 0;
        atk.fight.takedowns++;
        emit(s, "mat_slam", { who: atk.idx });
      }
      return;
    }

    if (g.phase === "sprawl") {
      if (aPr & (BTN.TAKEDOWN | BTN.GETUP | BTN.JAB | BTN.CROSS)) {
        g.sprawlMeter = Math.min(100, g.sprawlMeter + U.clamp(8.6 + (atk.stats.takedown - 5) * 0.42, 6.8, 10.8));
      }
      if (dPr & (BTN.GETUP | BTN.BLOCK | BTN.LOW)) {
        g.sprawlMeter = Math.max(0, g.sprawlMeter - U.clamp(14 + (def.stats.takedownDef - 5) * 0.6, 11.5, 17.5));
        emit(s, "block", { atk: atk.idx, def: def.idx, move: "sprawl", x: g.midX });
      }
      // Natural fresh-defender resistance when CPU is defending
      if (s.cfg.aiSides[def.idx]) {
        var freshM = (def.hp / def.maxHp) > 0.65 ? 1.25 : ((def.hp / def.maxHp) < 0.32 ? 0.72 : 1.0);
        var diffM = s.cfg.difficulty === 1 ? 0.78 : (s.cfg.difficulty === 3 ? 1.25 : 1.0);
        g.sprawlMeter = Math.max(0, g.sprawlMeter - (0.18 + (def.stats.takedownDef - 5) * 0.022) * diffM * freshM);
      }
      if (g.sprawlMeter >= 100 || (g.frame >= g.sprawlMaxFrames && g.sprawlMeter >= 58)) {
        g.phase = "slam"; g.frame = 0;
        emit(s, "callout", { label: "TAKEDOWN!", x: g.midX });
      } else if (g.sprawlMeter <= 0 || g.frame >= g.sprawlMaxFrames) {
        releaseGrapple(s, "SPRAWL!", atk.idx);
      }
      return;
    }

    if (g.phase === "gnp") {
      g.gnpFrames++;
      if (g.strikeCd > 0) g.strikeCd--;
      if (g.strikeFrame > 0) g.strikeFrame--;
      if (g.bottomHurt > 0) g.bottomHurt--;
      g.bottomBlocking = !!(dIn & BTN.BLOCK);

      if ((aPr & (BTN.TAKEDOWN | BTN.HIGH)) && g.strikeCd <= 6) { enterSubAttempt(s); return; }
      if (g.strikeCd <= 0 && (aPr & (BTN.JAB | BTN.CROSS | BTN.LEFT | BTN.RIGHT))) {
        var isRight = !!(aPr & (BTN.CROSS | BTN.RIGHT));
        g.strikeKind = isRight ? 2 : 1; g.strikeCd = isRight ? 16 : 14; g.strikeFrame = 14;
        var base = (isRight ? 2.6 : 1.9) * (0.90 + (atk.stats.takedown - 1) * 0.025);
        var dmg = g.bottomBlocking ? base * 0.20 : base;
        if (s.cfg.rules.sparring) dmg = Math.min(dmg, Math.max(0, def.hp - 15));
        def.hp = Math.max(0, def.hp - dmg);
        atk.fight.thrown++;
        if (g.bottomBlocking) {
          atk.fight.blocked++; g.escapeMeter = Math.min(100, g.escapeMeter + 4.5);
          emit(s, "block", { atk: atk.idx, def: def.idx, move: "gnp", x: g.midX });
          emit(s, "callout", { label: "BLOCKED!", x: g.midX });
        } else {
          atk.fight.landed++; atk.fight.damage += dmg; g.bottomHurt = 11;
          g.escapeMeter = Math.max(0, g.escapeMeter - 3.4);
          emit(s, "gnp_hit", { atk: atk.idx, def: def.idx, dmg: dmg, power: isRight, x: g.midX, lowHp: def.hp < def.maxHp * 0.35 });
          emit(s, "hit", { atk: atk.idx, def: def.idx, move: "gnp", dmg: dmg, power: isRight, height: "high", x: g.midX, combo: 1 });
        }
        if (def.hp <= 0) {
          emit(s, "callout", { label: "TKO!", x: g.midX });
          finish(s, atk.idx, "GROUND & POUND TKO");
          return;
        }
      }
      if (!g.bottomBlocking) {
        if (dPr & BTN.GETUP) {
          g.escapeMeter = Math.min(100, g.escapeMeter + U.clamp(10.5 + (def.stats.takedownDef - atk.stats.takedown) * 0.45, 7.5, 13.5));
        }
        g.escapeMeter = Math.min(100, g.escapeMeter + 0.063);
      }
      if (g.escapeMeter >= 100) releaseGrapple(s, "SCRAMBLE!", -1);
      return;
    }

    if (g.phase === "sub_deny") {
      g.subDenyFrames++;
      if (g.subDenyFrames >= 7 && (dPr & (BTN.GETUP | BTN.BLOCK | BTN.LOW))) {
        releaseGrapple(s, "DENIED!", atk.idx);
        return;
      }
      if (g.subDenyFrames >= g.subDenyMax) enterSubWheel(s);
      return;
    }

    if (g.phase === "sub") {
      var aDir = ((aIn & BTN.RIGHT) ? 1 : 0) - ((aIn & BTN.LEFT) ? 1 : 0);
      var dDir = ((dIn & BTN.RIGHT) ? 1 : 0) - ((dIn & BTN.LEFT) ? 1 : 0);
      g.subZoneDeg = normDeg(g.subZoneDeg + aDir * 3.25);      // 195 deg/s at 60Hz
      g.subMarkerDeg = normDeg(g.subMarkerDeg + dDir * 3.63);  // 218 deg/s at 60Hz
      var mHalf = 21 - 9 * U.clamp(g.subEsc / 100, 0, 1);
      var locked = angDiff(g.subMarkerDeg, g.subZoneDeg) <= (g.subZoneSpan * 0.5 + mHalf - 2);
      var hpFrac = def.hp / def.maxHp;
      var lowBonus = hpFrac < 0.32 ? 1.32 : (hpFrac < 0.62 ? 0.94 : 0.62);
      var offM = U.clamp(1 + (atk.stats.submission - def.stats.submission) * 0.045, 0.78, 1.25);
      var defM = U.clamp(1 + (def.stats.submission - atk.stats.submission) * 0.04, 0.80, 1.22);
      if (locked) g.subTap = Math.min(100, g.subTap + (17.5 / 60) * lowBonus * offM);
      else g.subEsc = Math.min(100, g.subEsc + ((hpFrac > 0.65 ? 23.0 : 19.5) / 60) * defM);

      if (g.subTap >= 100) {
        emit(s, "callout", { label: "SUBMISSION!", x: g.midX });
        finish(s, atk.idx, "SUBMISSION (" + g.subName + ")");
      } else if (g.subEsc >= 100) {
        releaseGrapple(s, "SCRAMBLE!", -1);
      }
    }
  }

  function nextRound(s) {
    s.round++; s.roundFrame = 0; s.phase = "fighting"; s.phaseFrame = 0;
    s.grp.phase = "idle"; s.grp.frame = 0;
    var st = s.cfg.stage;
    s.f.forEach(function (f, i) {
      f.x = st.startX[i]; f.vx = 0; f.kdRound = 0; f.state = "idle"; f.stateFrame = 0; f.move = null;
      f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.12); f.guard = 100; f.guardBroken = 0; f.stunMeter = 0; f.rocked = 0; f.buf = null;
      f.fight = f.fight; // cumulative
    });
    emit(s, "round_start", { round: s.round });
  }

  // ------------------------------------------------------------------ main step
  function step(s, inputs) {
    s.events.length = 0;
    s.frame++;
    if (s.result && s.phase === "over") { s.phaseFrame++; return s; }

    // hit-stop freezes the fight for a few frames (impact feel) but still buffers fresh attack presses!
    if (s.hitstop > 0) {
      var hsIn = [inputs && inputs[0] | 0, inputs && inputs[1] | 0];
      for (var hi = 0; hi < 2; hi++) {
        var hf = s.f[hi];
        var hPr = hsIn[hi] & ~hf.prevInput;
        hf.prevInput = hsIn[hi];
        for (var ai = 0; ai < ATTACK_PRIORITY.length; ai++) {
          var an = ATTACK_PRIORITY[ai];
          if (hPr & ATTACK_BTN[an]) { hf.buf = { move: NS.moves.inputToMove[an], age: 0 }; break; }
        }
      }
      s.hitstop--;
      return s;
    }

    var in0 = inputs && inputs[0] | 0, in1 = inputs && inputs[1] | 0;
    s.phaseFrame++;

    if (s.phase === "intro") {
      s.f.forEach(function (f) { f.vx = 0; });
      if (s.phaseFrame >= (s.cfg.introFrames || 150)) { s.phase = "fighting"; s.phaseFrame = 0; emit(s, "round_start", { round: 1 }); }
      return s;
    }

    if (s.phase === "break") {
      s.f.forEach(function (f) { f.vx = 0; if (f.state !== "idle") setState(f, "idle"); });
      if (s.phaseFrame >= s.cfg.breakFrames) nextRound(s);
      return s;
    }

    if (s.phase === "fighting" || s.phase === "count") {
      if (s.phase === "fighting" && s.grp.phase !== "idle") {
        stepGrapple(s, in0, in1);
        s.roundFrame++;
        if (s.phase === "fighting" && s.roundFrame >= s.cfg.roundFrames) {
          s.grp.phase = "idle";
          if (s.round >= s.cfg.rounds) { endRound(s); s.phase = "over_pending"; }
          else endRound(s);
        }
        return s;
      }
      var inAll = [in0, in1];
      var counting = s.phase === "count";
      // Check standing takedown initiation before strike updates
      if (!counting && !s.cfg.rules.noGrappling) {
        for (var ti = 0; ti < 2; ti++) {
          if ((inAll[ti] & ~s.f[ti].prevInput) & BTN.TAKEDOWN) {
            if (attemptTakedown(s, ti)) {
              s.f[0].prevInput = in0; s.f[1].prevInput = in1;
              return s;
            }
          }
        }
      }
      for (var i = 0; i < 2; i++) {
        var f = s.f[i], o = s.f[1 - i];
        // while someone is down, the other fighter just idles and backs off (no free hits during the count)
        var inp = inAll[i];
        if (counting && i !== s.countFighter) inp = 0;
        updateFighter(s, f, inp, o);
      }
      resolveHits(s);
      separate(s);

      if (s.phase === "fighting") {
        s.roundFrame++;
        if (s.roundFrame >= s.cfg.roundFrames) {
          if (s.round >= s.cfg.rounds) { endRound(s); s.phase = "over_pending"; }
          else endRound(s);
        }
      } else if (counting) {
        var d = s.f[s.countFighter];
        var kdCap = s.cfg.maxKdPerRound;
        if (d.state === "down" && d.downTaps >= d.downNeed) {
          setState(d, "getup");
          d.hp = Math.max(d.hp, d.maxHp * Math.max(0.1, 0.24 - 0.05 * d.kdTotal));
          emit(s, "getup", { who: d.idx });
        } else if (d.state === "down" && d.downFrames >= COUNT_FRAMES) {
          setState(d, "ko");
          finish(s, 1 - d.idx, "KO");
        } else if (d.state === "getup" && d.stateFrame >= GETUP_ANIM_FRAMES - 1) {
          if (d.kdRound >= kdCap) { finish(s, 1 - d.idx, "TKO"); }
          else { s.phase = "fighting"; s.phaseFrame = 0; s.countFighter = -1; }
        }
      }
      return s;
    }

    if (s.phase === "over_pending") { decide(s); return s; }
    return s;
  }

  // ------------------------------------------------------------------ snapshot / determinism helpers
  function snapshot(s) { return JSON.parse(JSON.stringify(s)); }
  function restore(target, snap) { var c = JSON.parse(JSON.stringify(snap)); Object.keys(target).forEach(function (k) { delete target[k]; }); Object.assign(target, c); return target; }

  function checksum(s) {
    var h = (s.frame * 2654435761) | 0;
    function mix(v) { h = Math.imul(h ^ (Math.round(v * 64) | 0), 16777619); }
    mix(s.rng); mix(s.round); mix(s.roundFrame); mix(s.phase.length);
    mix(s.grp.phase.length); mix(s.grp.sprawlMeter); mix(s.grp.escapeMeter); mix(s.grp.subTap); mix(s.grp.subEsc); mix(s.grp.subZoneDeg); mix(s.grp.subMarkerDeg);
    for (var i = 0; i < 2; i++) {
      var f = s.f[i];
      mix(f.x); mix(f.hp); mix(f.guard); mix(f.stunMeter); mix(f.rocked); mix(f.moveFrame); mix(f.stateFrame);
      mix(f.state.length); mix(f.kdTotal); mix(f.downTaps);
    }
    return h >>> 0;
  }

  // World-space hurtbox for debug rendering / future AI & grappling range checks.
  function hurtbox(f) { return { x0: f.x - BODY_RADIUS, x1: f.x + BODY_RADIUS }; }

  NS.sim = {
    BTN: BTN, create: create, step: step, snapshot: snapshot, restore: restore, checksum: checksum,
    hurtbox: hurtbox, moveTotal: moveTotal, BODY_RADIUS: BODY_RADIUS, COUNT_FRAMES: COUNT_FRAMES,
    GETUP_ANIM_FRAMES: GETUP_ANIM_FRAMES, CFG_DEFAULTS: CFG_DEFAULTS
  };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
