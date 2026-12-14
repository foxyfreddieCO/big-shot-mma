/*
 * CPU brain — produces a button bitmask for one fighter per frame. Deterministic: uses ONLY the sim's
 * seeded RNG and the fighter's own `ai` sub-state (which lives inside the sim state, so snapshots include it).
 * Replace/extend freely; the sim never knows this file exists (it just receives bitmasks).
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;
  var BTN = NS.sim.BTN;

  function rnd(s) { return NS.rng.next(s); }

  function decide(s, i) {
    var f = s.f[i], o = s.f[1 - i], ai = f.ai;
    var diff = s.cfg.difficulty;                       // 1 easy, 2 pro, 3 champ
    var out = 0;

    // ---- active grappling AI ----
    var g = s.grp;
    if (g && g.phase !== "idle") {
      var amTop = (g.attacker === i);
      if (g.phase === "sprawl") {
        ai.tapTimer--;
        if (ai.tapTimer <= 0) {
          ai.tapTimer = Math.max(6, Math.round((14 - diff * 2) + rnd(s) * 7));
          out |= amTop ? BTN.TAKEDOWN : BTN.GETUP;
        }
        return out;
      }
      if (g.phase === "gnp") {
        if (amTop) {
          ai.tapTimer--;
          if (ai.tapTimer <= 0) {
            ai.tapTimer = Math.max(16, Math.round((32 - diff * 5) + rnd(s) * 14));
            if (g.gnpFrames > 140 && (o.hp / o.maxHp < 0.35 || rnd(s) < 0.22)) out |= BTN.TAKEDOWN;
            else out |= (rnd(s) < 0.5 ? BTN.JAB : BTN.CROSS);
          }
        } else {
          ai.planFrames--;
          if (ai.planFrames <= 0) {
            ai.plan = rnd(s) < 0.42 ? "g_block" : "g_esc";
            ai.planFrames = 18 + Math.floor(rnd(s) * 16);
          }
          if (ai.plan === "g_block") out |= BTN.BLOCK;
          else if (ai.tapTimer-- <= 0) {
            ai.tapTimer = Math.max(12, Math.round((24 - diff * 4) + rnd(s) * 10));
            out |= BTN.GETUP;
          }
        }
        return out;
      }
      if (g.phase === "sub_deny") {
        if (!amTop && ai.denyAt >= 0 && g.subDenyFrames >= ai.denyAt) {
          ai.denyAt = -1;
          out |= BTN.GETUP;
        }
        return out;
      }
      if (g.phase === "sub") {
        if (amTop) {
          var dA = ((g.subMarkerDeg - g.subZoneDeg) % 360 + 360) % 360;
          if (Math.min(dA, 360 - dA) > 6) out |= (dA <= 180 ? BTN.RIGHT : BTN.LEFT);
        } else {
          ai.subFlip--;
          if (ai.subFlip <= 0) {
            ai.subFlip = Math.max(14, Math.round((26 - diff * 4) + rnd(s) * 16));
            var rel = ((g.subMarkerDeg - g.subZoneDeg) % 360 + 360) % 360;
            ai.subDir = rel < 180 ? 1 : -1;
            if (rnd(s) < (f.hp / f.maxHp > 0.6 ? 0.16 : 0.28)) ai.subDir *= -1;
          }
          out |= (ai.subDir > 0 ? BTN.RIGHT : BTN.LEFT);
        }
        return out;
      }
      return 0;
    }

    // ---- knocked down: mash to get up (faster on higher difficulty) ----
    if (f.state === "down") {
      ai.tapTimer--;
      if (ai.tapTimer <= 0) { out |= BTN.GETUP; ai.tapTimer = 8 + Math.floor(rnd(s) * 9) + (3 - diff) * 4; }
      return out;
    }
    if (f.state === "getup" || f.state === "ko") return 0;

    var dist = Math.abs(o.x - f.x);
    // Occasional takedown attempts scaled by takedown stat
    if (!s.cfg.rules.noGrappling && f.cooldowns.takedown <= 0 && dist <= 190) {
      ai.tdTimer++;
      var tdFreq = Math.max(540, 1560 - f.stats.takedown * 105);
      if (ai.tdTimer >= tdFreq) {
        ai.tdTimer = 0;
        if (rnd(s) < 0.45) return BTN.TAKEDOWN;
      }
    }
    var toward = o.x >= f.x ? BTN.RIGHT : BTN.LEFT, away = toward === BTN.RIGHT ? BTN.LEFT : BTN.RIGHT;

    // ---- react to an incoming strike (once, at its startup) ----
    if (o.state === "attack" && o.moveFrame === 1 && dist < 160) {
      var reactChance = diff === 1 ? 0.22 : (diff === 2 ? 0.42 : 0.62);
      if (rnd(s) < reactChance) { ai.plan = "block"; ai.planFrames = 18 + Math.floor(rnd(s) * 14); }
    }

    // ---- pick a new plan when the old one expires ----
    ai.planFrames--;
    if (ai.planFrames <= 0) {
      var r = rnd(s);
      var spacing = 126;
      if (dist > spacing + 22) {
        ai.plan = r < 0.8 ? "approach" : "wait"; ai.planFrames = 14 + Math.floor(rnd(s) * 22);
      } else {
        var aggr = (f.stats.aggressive ? 0.12 : 0) + (diff - 1) * 0.08;
        if (r < 0.46 + aggr) { ai.plan = "attack"; ai.planFrames = 10; }
        else if (r < 0.62 + aggr) { ai.plan = "block"; ai.planFrames = 16 + Math.floor(rnd(s) * 18); }
        else if (r < 0.82) { ai.plan = "retreat"; ai.planFrames = 12 + Math.floor(rnd(s) * 14); }
        else { ai.plan = "wait"; ai.planFrames = 10 + Math.floor(rnd(s) * 10); }
      }
    }

    var actionable = f.state === "idle" || f.state === "walk";
    switch (ai.plan) {
      case "approach": out |= toward; break;
      case "retreat": out |= away; break;
      case "block": out |= BTN.BLOCK; break;
      case "attack":
        if (actionable && dist < 146 && !f.buf) {
          var p = rnd(s);
          var kickP = f.stats.kickChance / 100 * 0.35;
          if (!s.cfg.rules.noKicks && p < kickP) out |= (rnd(s) < 0.45 ? BTN.HIGH : BTN.LOW);
          else if (p < kickP + 0.46) out |= BTN.JAB;
          else if (p < kickP + 0.76) out |= BTN.CROSS;
          else out |= BTN.UPPER;
        } else if (dist >= 84) out |= toward;
        break;
      default: break;                                  // wait
    }
    return out;
  }

  NS.ai = { decide: decide };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
