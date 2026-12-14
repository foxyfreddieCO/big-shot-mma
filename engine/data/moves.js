/*
 * Move definitions — pure DATA. Adding a strike = add one object here + one clip in animations.js.
 *
 * TIMING is in sim frames (60/sec). The animation clip is time-warped by the renderer so its
 * `activeStart/activeEnd` markers line up with this move's startup/active window — you can retune
 * frame data without ever touching the animation, and a new clip can't "look sloppy" out of sync.
 *
 *  id          unique id (also used by input bindings & netcode — keep stable)
 *  anim        animation clip id (animations.js)
 *  input       logical button that triggers it (see INPUT_MAP in sim.js)
 *  startup/active/recovery  frame counts
 *  hitHeight   'high' | 'mid' | 'low'   (block/evade rules key off this)
 *  reach       [x0, x1] world-px forward of the attacker's center that the active hitbox covers
 *  damage      HP removed on clean hit            guardDamage  guard meter removed when blocked
 *  stun        added to target's rocked-meter     power        true = can floor a rocked fighter
 *  hitstun/blockstun  frames the defender is locked        pushback  world px/frame impulse on defender
 *  lunge       forward drift in world px applied evenly across startup+active
 *  cooldown    frames before the SAME fighter may throw another move with `cooldownGroup`
 *  cancels     [{ into: moveId, from: frame, to: frame }]  windows where this move may be cancelled
 *  tags        free-form ('punch','kick','elbow'...) for future AI / stats / modder filtering
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;

  var MOVES = {
    jab: {
      id: "jab", anim: "jab", input: "jab", kind: "strike", tags: ["punch", "lead"],
      startup: 3, active: 3, recovery: 8,
      hitHeight: "high", reach: [12, 120], damage: 1.4, guardDamage: 14, stun: 3, power: false,
      hitstun: 14, blockstun: 9, pushback: 3.6, lunge: 20, hitstop: 3,
      cancels: [
        { into: "cross", from: 4, to: 12 },
        { into: "uppercut", from: 4, to: 12 },
        { into: "low_kick", from: 4, to: 12 },
        { into: "high_kick", from: 4, to: 12 }
      ]
    },
    cross: {
      id: "cross", anim: "cross", input: "cross", kind: "strike", tags: ["punch", "rear"],
      startup: 5, active: 3, recovery: 10,
      hitHeight: "high", reach: [12, 130], damage: 2.8, guardDamage: 20, stun: 10, power: true,
      hitstun: 18, blockstun: 12, pushback: 5.0, lunge: 26, hitstop: 5,
      cancels: [
        { into: "uppercut", from: 6, to: 15 },
        { into: "low_kick", from: 6, to: 15 },
        { into: "high_kick", from: 6, to: 15 }
      ]
    },
    uppercut: {
      id: "uppercut", anim: "uppercut_r", input: "uppercut", kind: "strike", tags: ["punch", "rear"],
      startup: 6, active: 3, recovery: 12,
      hitHeight: "high", reach: [10, 118], damage: 3.0, guardDamage: 28, stun: 14, power: true,
      hitstun: 20, blockstun: 14, pushback: 4.8, lunge: 22, hitstop: 5, cancels: []
    },
    uppercut_l: {
      id: "uppercut_l", anim: "uppercut_l", input: "uppercut_l", kind: "strike", tags: ["punch", "lead"],
      startup: 6, active: 3, recovery: 12,
      hitHeight: "high", reach: [10, 118], damage: 3.0, guardDamage: 28, stun: 14, power: true,
      hitstun: 20, blockstun: 14, pushback: 4.8, lunge: 22, hitstop: 5, cancels: []
    },
    uppercut_r: {
      id: "uppercut_r", anim: "uppercut_r", input: "uppercut_r", kind: "strike", tags: ["punch", "rear"],
      startup: 6, active: 3, recovery: 12,
      hitHeight: "high", reach: [10, 118], damage: 3.0, guardDamage: 28, stun: 14, power: true,
      hitstun: 20, blockstun: 14, pushback: 4.8, lunge: 22, hitstop: 5, cancels: []
    },
    low_kick: {
      id: "low_kick", anim: "low_kick", input: "low", kind: "kick", tags: ["kick", "low"],
      startup: 5, active: 3, recovery: 11,
      hitHeight: "low", reach: [14, 142], damage: 1.4, guardDamage: 16, stun: 0, power: false,
      hitstun: 16, blockstun: 10, pushback: 4.0, lunge: 18, hitstop: 3,
      cooldown: 32, cooldownGroup: "kick", cancels: []
    },
    high_kick: {
      id: "high_kick", anim: "high_kick", input: "high", kind: "kick", tags: ["kick", "high"],
      startup: 7, active: 3, recovery: 13,
      hitHeight: "high", reach: [14, 152], damage: 3.0, guardDamage: 26, stun: 12, power: true,
      hitstun: 22, blockstun: 14, pushback: 5.6, lunge: 22, hitstop: 6,
      cooldown: 34, cooldownGroup: "kick", cancels: []
    }
  };

  // Physical buttons -> logical buttons are resolved in sim.js; this lists which logical button starts which move.
  var INPUT_TO_MOVE = {};
  Object.keys(MOVES).forEach(function (id) { INPUT_TO_MOVE[MOVES[id].input] = id; });

  function validate() {
    var errs = [];
    var anims = NS.animations ? NS.animations.clips : null;
    Object.keys(MOVES).forEach(function (id) {
      var m = MOVES[id];
      if (m.id !== id) errs.push(id + ": id mismatch");
      ["startup", "active", "recovery", "damage"].forEach(function (k) {
        if (typeof m[k] !== "number" || m[k] < 0) errs.push(id + ": bad " + k);
      });
      if (!Array.isArray(m.reach) || m.reach.length !== 2) errs.push(id + ": bad reach");
      if (anims && !anims[m.anim]) errs.push(id + ": missing animation '" + m.anim + "'");
      (m.cancels || []).forEach(function (c) { if (!MOVES[c.into]) errs.push(id + ": cancel into unknown '" + c.into + "'"); });
    });
    return errs;
  }

  NS.moves = { defs: MOVES, inputToMove: INPUT_TO_MOVE, validate: validate };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
