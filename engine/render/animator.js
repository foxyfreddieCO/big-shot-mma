/*
 * Keyframe Animator — evaluates data-driven animation clips (engine/data/animations.js)
 * into a pose channel dictionary for any fighter state (standing or grappling).
 *
 * Supports automatic attack time-warping (maps clip markers.activeStart/activeEnd onto
 * move.startup/active/recovery) so frame-data tuning NEVER desyncs animations.
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;
  var EASE = NS.util.ease;

  function evalTrack(keys, t, defaultVal) {
    if (!keys || !keys.length) return defaultVal;
    if (t <= keys[0][0]) return keys[0][1];
    var last = keys[keys.length - 1];
    if (t >= last[0]) return last[1];
    for (var i = 0; i < keys.length - 1; i++) {
      var k0 = keys[i], k1 = keys[i + 1];
      if (t >= k0[0] && t <= k1[0]) {
        var span = k1[0] - k0[0];
        var frac = span > 0 ? (t - k0[0]) / span : 1;
        var fn = EASE[k0[2] || "inOut"] || EASE.inOut;
        return k0[1] + (k1[1] - k0[1]) * fn(frac);
      }
    }
    return last[1];
  }

  function sampleClip(clipId, frame, moveDef) {
    var clip = NS.animations.clips[clipId] || NS.animations.clips.idle;
    var t = frame;
    if (clip.loop) {
      t = ((frame % clip.frames) + clip.frames) % clip.frames;
    } else if (moveDef && clip.markers) {
      // Time-warp clip so markers.activeStart/End align 1:1 with move startup/active/recovery
      var mS = moveDef.startup, mA = moveDef.active, mR = moveDef.recovery;
      var cS = clip.markers.activeStart, cE = clip.markers.activeEnd, cF = clip.frames;
      if (frame <= mS) t = mS > 0 ? (frame / mS) * cS : cS;
      else if (frame <= mS + mA) t = cS + (mA > 0 ? ((frame - mS) / mA) * (cE - cS) : 0);
      else t = cE + (mR > 0 ? Math.min(1, (frame - mS - mA) / mR) * (cF - cE) : (cF - cE));
    } else {
      t = Math.max(0, Math.min(clip.frames, frame));
    }

    var pose = {};
    var tracks = clip.tracks || {};
    var keys = Object.keys(tracks);
    for (var i = 0; i < keys.length; i++) {
      var ch = keys[i];
      var defVal = (ch === "lead_leg.len" || ch === "rear_leg.len") ? 1 : 0;
      pose[ch] = evalTrack(tracks[ch], t, defVal);
    }
    return pose;
  }

  function poseForFighter(s, idx) {
    var f = s.f[idx];
    var g = s.grp;

    // Fight Over: Winner plays victory_celebrate_entry -> victory_celebrate; Loser plays unconscious_entry -> unconscious!
    if (s.phase === "over" && s.result && s.result.winner >= 0) {
      if (idx === s.result.winner) {
        var vEntry = NS.animations.clips.victory_celebrate_entry;
        var vLen = vEntry ? (vEntry.frames || 16) : 0;
        if (vEntry && s.phaseFrame < vLen) return sampleClip("victory_celebrate_entry", s.phaseFrame);
        return sampleClip("victory_celebrate", s.phaseFrame - vLen);
      }
      if (s.result.method !== "DECISION") {
        var uEntry = NS.animations.clips.unconscious_entry;
        var uLen = uEntry ? (uEntry.frames || 18) : 0;
        if (uEntry && s.phaseFrame < uLen) return sampleClip("unconscious_entry", s.phaseFrame);
        var koClip = NS.animations.clips.unconscious ? "unconscious" : "knockdown";
        return sampleClip(koClip, koClip === "unconscious" ? (s.phaseFrame - uLen) : 30);
      }
      return sampleClip("idle", s.frame);
    }

    // Active grappling poses
    if (g && g.phase !== "idle") {
      var amTop = (g.attacker === idx);
      if (g.phase === "sprawl") {
        if (amTop) {
          var entryClip = NS.animations.clips.grp_shoot_entry;
          var entryLen = entryClip ? (entryClip.frames || 12) : 0;
          if (entryClip && g.frame < entryLen) return sampleClip("grp_shoot_entry", g.frame);
          var loopId = NS.animations.clips.grp_shoot_loop ? "grp_shoot_loop" : "grp_shoot";
          return sampleClip(loopId, g.frame - entryLen);
        }
        var spEntry = NS.animations.clips.grp_sprawl_entry;
        var spLen = spEntry ? (spEntry.frames || 12) : 0;
        if (spEntry && g.frame < spLen) return sampleClip("grp_sprawl_entry", g.frame);
        var spLoop = NS.animations.clips.grp_sprawl_loop ? "grp_sprawl_loop" : "grp_sprawl";
        return sampleClip(spLoop, g.frame - spLen);
      }
      if (g.phase === "follow_mount") {
        var fmClip = NS.animations.clips.grp_shoot_entry ? "grp_shoot_entry" : "grp_shoot_loop";
        return sampleClip(amTop ? fmClip : "knockdown", Math.min(26, g.frame));
      }
      if (g.phase === "slam") {
        var slamClip = amTop
          ? (NS.animations.clips.grp_slam_top ? "grp_slam_top" : "grp_gnp_top")
          : (NS.animations.clips.grp_slam_bottom ? "grp_slam_bottom" : "grp_gnp_bottom");
        return sampleClip(slamClip, g.frame);
      }
      if (g.phase === "gnp") {
        if (amTop) {
          if (g.strikeFrame > 0) {
            var clipName = g.strikeKind === 2 ? "grp_gnp_punch_r" : "grp_gnp_punch_l";
            var tot = g.strikeKind === 2 ? 16 : 14;
            return sampleClip(clipName, tot - g.strikeFrame);
          }
          return sampleClip("grp_gnp_top", g.frame);
        }
        return sampleClip("grp_gnp_bottom", g.frame);
      }
      if (g.phase === "sub_deny") return sampleClip(amTop ? "grp_gnp_punch_r" : "grp_gnp_bottom", Math.min(8, g.frame));
      if (g.phase === "sub") return sampleClip(amTop ? "grp_sub_top" : "grp_sub_bottom", g.frame);
      if (g.phase === "recover") {
        var rk = g.releaseKind || "stuffed";
        var recId = rk === "kickoff" ? (amTop ? "grp_kickoff_top" : "grp_kickoff_bottom")
          : (rk === "standup" ? (amTop ? "grp_standup_top" : "grp_standup_bottom")
          : (amTop ? "grp_recover_shoot" : "grp_recover_sprawl"));
        var recClip = NS.animations.clips[recId];
        if (!recClip) return sampleClip("idle", s.frame);
        // Time-scale the clip so it always finishes exactly when the sim hands control back
        return sampleClip(recId, g.frame * recClip.frames / Math.max(1, g.recoverMax || recClip.frames));
      }
    }

    // Standing / knockdown poses
    if (f.state === "attack" && f.move) {
      var m = NS.moves.defs[f.move];
      return sampleClip(m ? m.anim : "idle", f.moveFrame, m);
    }
    if (f.state === "down" || f.state === "ko") return sampleClip("knockdown", f.stateFrame);
    if (f.state === "getup") return sampleClip("getup", f.stateFrame);
    if (f.state === "hitstun") return sampleClip(f.lastHitHeight === "low" ? "hit_low" : "hit_high", f.stateFrame);
    if (f.blocking || f.state === "blockstun") return sampleClip("block", Math.min(10, f.stateFrame + 5));
    if (f.rocked > 0) return sampleClip("rocked", s.frame);
    if (f.state === "walk") return sampleClip("walk", f.stateFrame);
    return sampleClip("idle", s.frame + idx * 14);
  }

  NS.animator = { sampleClip: sampleClip, poseForFighter: poseForFighter };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
