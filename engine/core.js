/*
 * Big Shot MMA Engine v2 — core namespace + tiny shared utilities.
 *
 * Every engine file is a UMD-lite IIFE that attaches to `BSMMA_ENGINE` (browser: window, node: globalThis)
 * so the SAME files run in the browser and in `node engine/tests/run.js` (the sim has zero DOM deps).
 *
 * DETERMINISM RULE (needed for rollback netcode): code under engine/sim/ may only use + - * / % and
 * Math.floor/ceil/round/abs/min/max/sqrt. NEVER Math.random / Date.now / Math.sin / Math.cos in the sim.
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE = root.BSMMA_ENGINE || {};
  NS.version = "2.0.0-alpha.1";

  NS.util = {
    clamp: function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    clone: function (o) { return JSON.parse(JSON.stringify(o)); },
    // Deep-merge `src` into a clone of `dst` (arrays are replaced, not merged).
    merge: function (dst, src) {
      var out = Array.isArray(dst) ? dst.slice() : Object.assign({}, dst);
      if (!src) return out;
      Object.keys(src).forEach(function (k) {
        var v = src[k];
        if (v && typeof v === "object" && !Array.isArray(v) && dst && typeof dst[k] === "object" && !Array.isArray(dst[k])) {
          out[k] = NS.util.merge(dst[k], v);
        } else {
          out[k] = v;
        }
      });
      return out;
    },
    // Easing functions used by animation tracks (name -> f(t in 0..1)).
    ease: {
      linear: function (t) { return t; },
      "in": function (t) { return t * t; },
      out: function (t) { return 1 - (1 - t) * (1 - t); },
      inOut: function (t) { return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); },
      snap: function (t) { return t >= 1 ? 1 : 0; }
    }
  };

  // Deterministic PRNG (mulberry32) whose entire state is ONE integer -> trivially snapshot-able.
  NS.rng = {
    next: function (stateHolder) {
      stateHolder.rng = (stateHolder.rng + 0x6D2B79F5) | 0;
      var t = stateHolder.rng;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
