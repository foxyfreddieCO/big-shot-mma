/*
 * Animation clips — pure DATA, authored for a RIGHT-facing ORTHODOX fighter (the renderer mirrors).
 * The modder app's animation editor will read/write exactly this JSON shape.
 *
 * Clip:
 *   id, frames (clip length in clip-frames), loop (bool)
 *   markers: { activeStart, activeEnd }   — attack clips only; the renderer time-warps the clip so these
 *                                           line up with the move's startup/active window (see moves.js)
 *   tracks:  { "<channel>": [ [frame, value, easeToNext?], ... ] }   channels are listed in rig.js
 *            easeToNext: 'linear' | 'in' | 'out' | 'inOut' | 'snap'  (default 'inOut')
 *
 * Unspecified channels = 0 (rest pose). Values are DELTAS from the rig's rest pose (len = multiplier, default 1).
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;

  var CLIPS = {
    idle: {
      id: "idle", frames: 26, loop: true,
      tracks: {
        "root.y": [[0, 0], [13, 3.2, "out"], [26, 0, "in"]],
        "torso": [[0, -1], [13, 2.2], [26, -1]],
        "head": [[0, 1], [13, -2.5], [26, 1]],
        "lead_arm.up": [[0, 0], [13, -4], [26, 0]],
        "lead_arm.fo": [[0, 0], [13, -5], [26, 0]],
        "rear_arm.up": [[0, 0], [13, 3], [26, 0]],
        "rear_arm.fo": [[0, 0], [13, 4], [26, 0]]
      }
    },
    walk: {
      id: "walk", frames: 18, loop: true,
      tracks: {
        "root.y": [[0, 0], [5, 2.5, "out"], [9, 0, "in"], [14, 2.5, "out"], [18, 0, "in"]],
        "lead_leg.rot": [[0, -5], [9, 5, "out"], [18, -5, "out"]],
        "rear_leg.rot": [[0, 5], [9, -5, "out"], [18, 5, "out"]],
        "torso": [[0, 2], [9, -1], [18, 2]],
        "head": [[0, -1], [9, 1], [18, -1]],
        "lead_arm.fo": [[0, -5], [9, 4], [18, -5]],
        "rear_arm.fo": [[0, 4], [9, -5], [18, 4]]
      }
    },

    // ---- strikes (frames = startup+active+recovery of the matching move; markers = active window) ----
    jab: {
      id: "jab", frames: 16, loop: false, markers: { activeStart: 4, activeEnd: 6 },
      tracks: {
        "lead_arm.up": [[0, 0], [4, -62, "out"], [6, -62], [16, 0, "inOut"]],
        "lead_arm.fo": [[0, 0], [4, 92, "out"], [6, 92], [16, 0, "inOut"]],
        "rear_arm.up": [[0, 0], [4, -6], [16, 0]],
        "torso": [[0, 0], [4, 7, "out"], [6, 7], [16, 0]],
        "lead_leg.rot": [[0, 0], [4, -7, "out"], [6, -7], [16, 0]],
        "rear_leg.rot": [[0, 0], [4, -7, "out"], [6, -7], [16, 0]],
        "head": [[0, 0], [4, -4], [16, 0]],
        "root.x": [[0, 0], [4, 5, "out"], [16, 0]]
      }
    },
    cross: {
      id: "cross", frames: 22, loop: false, markers: { activeStart: 6, activeEnd: 9 },
      tracks: {
        "rear_arm.up": [[0, 0], [3, 14, "out"], [6, -78, "out"], [9, -78], [22, 0, "inOut"]],
        "rear_arm.fo": [[0, 0], [3, -8], [6, 104, "out"], [9, 104], [22, 0, "inOut"]],
        "lead_arm.up": [[0, 0], [6, 8], [22, 0]],
        "torso": [[0, 0], [3, -5], [6, 12, "out"], [9, 12], [22, 0]],
        "head": [[0, 0], [6, -6], [22, 0]],
        "root.x": [[0, 0], [6, 9, "out"], [9, 9], [22, 0]],
        "lead_leg.rot": [[0, 0], [6, -12, "out"], [9, -12], [22, 0]],
        "rear_leg.rot": [[0, 0], [6, -10, "out"], [9, -10], [22, 0]]
      }
    },
    uppercut_r: {
      id: "uppercut_r", frames: 28, loop: false, markers: { activeStart: 8, activeEnd: 11 },
      tracks: {
        "root.y": [[0, 0], [5, 5, "out"], [8, 0, "out"], [11, 0], [28, 0]],
        "rear_arm.up": [[0, 0], [5, 32, "out"], [8, -64, "out"], [11, -64], [28, 0]],
        "rear_arm.fo": [[0, 0], [5, 22], [8, -12, "out"], [11, -12], [28, 0]],
        "lead_arm.up": [[0, 0], [8, 10], [28, 0]],
        "torso": [[0, 0], [5, 8], [8, 11, "out"], [11, 11], [28, 0]],
        "lead_leg.rot": [[0, 0], [5, -8], [8, -11, "out"], [11, -11], [28, 0]],
        "rear_leg.rot": [[0, 0], [5, -8], [8, -11, "out"], [11, -11], [28, 0]],
        "head": [[0, 0], [8, -8], [28, 0]],
        "root.x": [[0, 0], [8, 6, "out"], [28, 0]]
      }
    },
    uppercut_l: {
      id: "uppercut_l", frames: 28, loop: false, markers: { activeStart: 8, activeEnd: 11 },
      tracks: {
        "root.y": [[0, 0], [5, 5, "out"], [8, 0, "out"], [11, 0], [28, 0]],
        "lead_arm.up": [[0, 0], [5, 30, "out"], [8, -62, "out"], [11, -62], [28, 0]],
        "lead_arm.fo": [[0, 0], [5, 20], [8, -10, "out"], [11, -10], [28, 0]],
        "rear_arm.up": [[0, 0], [8, 10], [28, 0]],
        "torso": [[0, 0], [5, 7], [8, 10, "out"], [11, 10], [28, 0]],
        "lead_leg.rot": [[0, 0], [5, -7], [8, -10, "out"], [11, -10], [28, 0]],
        "rear_leg.rot": [[0, 0], [5, -7], [8, -10, "out"], [11, -10], [28, 0]],
        "head": [[0, 0], [8, -8], [28, 0]],
        "root.x": [[0, 0], [8, 6, "out"], [28, 0]]
      }
    },
    low_kick: {
      id: "low_kick", frames: 19, loop: false, markers: { activeStart: 5, activeEnd: 8 },
      tracks: {
        "rear_leg.rot": [[0, 0], [3, -24, "out"], [5, -66, "snap"], [8, -66], [19, 0, "out"]],
        "rear_leg.len": [[0, 1], [5, 1.40, "snap"], [8, 1.40], [19, 1, "out"]],
        "rear_leg.x": [[0, 0], [5, 16, "snap"], [8, 16], [19, 0, "out"]],
        "rear_leg.y": [[0, 0], [3, -4], [5, -2], [19, 0]],
        "lead_leg.rot": [[0, 0], [5, 10, "out"], [8, 10], [19, 0]],
        "torso": [[0, 0], [5, -10, "out"], [8, -10], [19, 0]],
        "head": [[0, 0], [5, 6], [19, 0]],
        "lead_arm.up": [[0, 0], [5, 16, "out"], [19, 0]],
        "rear_arm.up": [[0, 0], [5, 30, "out"], [19, 0]],
        "rear_arm.fo": [[0, 0], [5, 20, "out"], [19, 0]],
        "root.x": [[0, 0], [5, 8, "out"], [8, 8], [19, 0]]
      }
    },
    high_kick: {
      id: "high_kick", frames: 23, loop: false, markers: { activeStart: 7, activeEnd: 10 },
      tracks: {
        "rear_leg.rot": [[0, 0], [4, -46, "out"], [7, -116, "snap"], [10, -116], [23, 0, "out"]],
        "rear_leg.len": [[0, 1], [7, 1.48, "snap"], [10, 1.48], [23, 1, "out"]],
        "rear_leg.x": [[0, 0], [4, 8], [7, 20, "snap"], [10, 20], [23, 0, "out"]],
        "rear_leg.y": [[0, 0], [4, -12], [7, -26, "snap"], [10, -26], [23, 0, "out"]],
        "lead_leg.rot": [[0, 0], [7, 24, "out"], [10, 24], [23, 0]],
        "torso": [[0, 0], [7, -24, "out"], [10, -24], [23, 0]],
        "head": [[0, 0], [7, 14], [23, 0]],
        "lead_arm.up": [[0, 0], [7, -14, "out"], [23, 0]],
        "lead_arm.fo": [[0, 0], [7, -20, "out"], [23, 0]],
        "rear_arm.up": [[0, 0], [7, 38, "out"], [23, 0]],
        "rear_arm.fo": [[0, 0], [7, 24, "out"], [23, 0]],
        "root.x": [[0, 0], [7, 10, "out"], [10, 10], [23, 0]]
      }
    },

    // ---- defensive / reaction states ----
    block: {
      id: "block", frames: 10, loop: false,   // plays once then HOLDS the last frame while guard is up
      tracks: {
        "lead_arm.up": [[0, 0], [5, -20, "out"]],
        "lead_arm.fo": [[0, 0], [5, -34, "out"]],
        "rear_arm.up": [[0, 0], [5, -8, "out"]],
        "rear_arm.fo": [[0, 0], [5, -48, "out"]],
        "head": [[0, 0], [5, 4]],
        "torso": [[0, 0], [5, 5]],
        "lead_leg.rot": [[0, 0], [5, -5]],
        "rear_leg.rot": [[0, 0], [5, -5]],
        "root.y": [[0, 0], [5, 3]]
      }
    },
    hit_high: {
      id: "hit_high", frames: 20, loop: false,
      tracks: {
        "head": [[0, 0], [3, -18, "out"], [20, 0]],
        "torso": [[0, 0], [3, -9, "out"], [20, 0]],
        "lead_leg.rot": [[0, 0], [3, 9, "out"], [20, 0]],
        "rear_leg.rot": [[0, 0], [3, 9, "out"], [20, 0]],
        "root.x": [[0, 0], [3, -4, "out"], [20, 0]],
        "lead_arm.up": [[0, 0], [3, 22, "out"], [20, 0]],
        "rear_arm.up": [[0, 0], [3, 18, "out"], [20, 0]]
      }
    },
    hit_low: {
      id: "hit_low", frames: 20, loop: false,
      tracks: {
        "root.y": [[0, 0], [3, 5, "out"], [20, 0]],
        "torso": [[0, 0], [3, 7, "out"], [20, 0]],
        "lead_leg.rot": [[0, 0], [3, -7, "out"], [20, 0]],
        "rear_leg.rot": [[0, 0], [3, -7, "out"], [20, 0]],
        "head": [[0, 0], [3, 6], [20, 0]]
      }
    },
    rocked: {
      id: "rocked", frames: 40, loop: true,
      tracks: {
        "root.y": [[0, 2], [20, 4], [40, 2]],
        "torso": [[0, -6], [20, 7], [40, -6]],
        "head": [[0, 10], [20, -12], [40, 10]],
        "lead_arm.up": [[0, 22], [20, 30], [40, 22]],
        "lead_arm.fo": [[0, 18], [20, 6], [40, 18]],
        "rear_arm.up": [[0, 26], [20, 18], [40, 26]],
        "rear_arm.fo": [[0, 10], [20, 22], [40, 10]],
        "lead_leg.rot": [[0, 6], [20, -7], [40, 6]],
        "rear_leg.rot": [[0, 6], [20, -7], [40, 6]]
      }
    },
    knockdown: {   // falls backward and ends LYING (last frame holds)
      id: "knockdown", frames: 30, loop: false,
      tracks: {
        "root.rot": [[0, 0], [10, -22, "in"], [24, -90, "in"], [30, -90]],
        "root.y": [[0, 0], [24, 27, "in"], [30, 27]],
        "root.x": [[0, 0], [24, -18, "out"], [30, -18]],
        "lead_arm.up": [[0, 0], [14, 52], [30, 40]],
        "rear_arm.up": [[0, 0], [14, 44], [30, 34]],
        "head": [[0, 0], [10, -22], [30, -12]],
        "lead_leg.rot": [[0, 0], [14, -18], [30, -8]],
        "rear_leg.rot": [[0, 0], [14, 10], [30, 6]]
      }
    },
    getup: {
      id: "getup", frames: 34, loop: false,
      tracks: {
        "root.rot": [[0, -90], [14, -58, "out"], [26, -12, "inOut"], [34, 0]],
        "root.y": [[0, 27], [14, 18], [26, 6], [34, 0]],
        "root.x": [[0, -18], [34, 0]],
        "head": [[0, -12], [20, 6], [34, 0]],
        "lead_arm.up": [[0, 40], [20, 16], [34, 0]],
        "rear_arm.up": [[0, 34], [20, 12], [34, 0]]
      }
    },

    // ---- grappling clips (editable in future Animation Editor!) ----
    grp_shoot: {
      id: "grp_shoot", frames: 20, loop: true,
      tracks: {
        "root.y": [[0, 10], [10, 13], [20, 10]],
        "torso": [[0, 32], [10, 36], [20, 32]],
        "head": [[0, -16], [20, -16]],
        "lead_arm.up": [[0, -28], [10, -22], [20, -28]],
        "lead_arm.fo": [[0, 22], [20, 22]],
        "rear_arm.up": [[0, -22], [10, -28], [20, -22]],
        "rear_arm.fo": [[0, 20], [20, 20]],
        "lead_leg.rot": [[0, -20], [20, -20]],
        "rear_leg.rot": [[0, 36], [20, 36]]
      }
    },
    grp_sprawl: {
      id: "grp_sprawl", frames: 20, loop: true,
      tracks: {
        "root.y": [[0, -4], [10, -1], [20, -4]],
        "torso": [[0, -20], [10, -16], [20, -20]],
        "head": [[0, 14], [20, 14]],
        "lead_arm.up": [[0, 28], [20, 28]],
        "lead_arm.fo": [[0, 18], [20, 18]],
        "rear_arm.up": [[0, 24], [20, 24]],
        "rear_arm.fo": [[0, 14], [20, 14]],
        "lead_leg.rot": [[0, 34], [20, 34]],
        "rear_leg.rot": [[0, 46], [20, 46]]
      }
    },
    grp_gnp_top: {
      id: "grp_gnp_top", frames: 30, loop: true,
      tracks: {
        "root.y": [[0, 14], [15, 16], [30, 14]],
        "torso": [[0, 24], [15, 27], [30, 24]],
        "head": [[0, 10], [30, 10]],
        "lead_leg.rot": [[0, -40], [30, -40]],
        "rear_leg.rot": [[0, -24], [30, -24]]
      }
    },
    grp_gnp_punch_l: {
      id: "grp_gnp_punch_l", frames: 14, loop: false, markers: { activeStart: 4, activeEnd: 8 },
      tracks: {
        "root.y": [[0, 14], [3, 8, "out"], [7, 22, "out"], [14, 14]],
        "torso": [[0, 24], [3, 12, "out"], [7, 44, "out"], [14, 24]],
        "lead_arm.up": [[0, 0], [3, -60, "out"], [7, 62, "out"], [14, 0]],
        "lead_arm.fo": [[0, 0], [3, -42, "out"], [7, 40, "out"], [14, 0]],
        "lead_leg.rot": [[0, -40], [14, -40]],
        "rear_leg.rot": [[0, -24], [14, -24]]
      }
    },
    grp_gnp_punch_r: {
      id: "grp_gnp_punch_r", frames: 16, loop: false, markers: { activeStart: 4, activeEnd: 9 },
      tracks: {
        "root.y": [[0, 14], [3, 8, "out"], [8, 24, "out"], [16, 14]],
        "torso": [[0, 24], [3, 10, "out"], [8, 46, "out"], [16, 24]],
        "rear_arm.up": [[0, 0], [3, -64, "out"], [8, 64, "out"], [16, 0]],
        "rear_arm.fo": [[0, 0], [3, -44, "out"], [8, 42, "out"], [16, 0]],
        "lead_leg.rot": [[0, -40], [16, -40]],
        "rear_leg.rot": [[0, -24], [16, -24]]
      }
    },
    grp_gnp_bottom: {
      id: "grp_gnp_bottom", frames: 30, loop: true,
      tracks: {
        "root.rot": [[0, -88], [30, -88]],
        "root.y": [[0, 24], [30, 24]],
        "head": [[0, -14], [15, -18], [30, -14]],
        "lead_arm.up": [[0, -34], [15, -42], [30, -34]],
        "lead_arm.fo": [[0, -28], [30, -28]],
        "rear_arm.up": [[0, -28], [15, -36], [30, -28]],
        "rear_arm.fo": [[0, -24], [30, -24]],
        "lead_leg.rot": [[0, -18], [30, -18]],
        "rear_leg.rot": [[0, -8], [30, -8]]
      }
    },
    grp_sub_top: {
      id: "grp_sub_top", frames: 24, loop: true,
      tracks: {
        "root.y": [[0, 20], [12, 22], [24, 20]],
        "torso": [[0, -44], [12, -56], [24, -44]],
        "head": [[0, 18], [12, 24], [24, 18]],
        "lead_arm.up": [[0, 42], [12, 56], [24, 42]],
        "lead_arm.fo": [[0, -62], [12, -74], [24, -62]],
        "rear_arm.up": [[0, 36], [12, 48], [24, 36]],
        "rear_arm.fo": [[0, -56], [12, -66], [24, -56]],
        "lead_leg.rot": [[0, -74], [12, -82], [24, -74]],
        "rear_leg.rot": [[0, -62], [12, -54], [24, -62]]
      }
    },
    grp_sub_bottom: {
      id: "grp_sub_bottom", frames: 24, loop: true,
      tracks: {
        "root.rot": [[0, -76], [12, -84], [24, -76]],
        "root.y": [[0, 22], [24, 22]],
        "head": [[0, -18], [12, -28], [24, -18]],
        "lead_arm.up": [[0, -56], [12, -70], [24, -56]],
        "lead_arm.fo": [[0, -34], [24, -34]],
        "rear_arm.up": [[0, 16], [12, 28], [24, 16]],
        "lead_leg.rot": [[0, -24], [12, -8], [24, -24]],
        "rear_leg.rot": [[0, -12], [12, -26], [24, -12]]
      }
    },
    victory_celebrate: {
      id: "victory_celebrate", frames: 32, loop: true,
      tracks: {
        "root.y": [[0, 2], [8, -2, "out"], [16, 2, "in"], [24, -1.5, "out"], [32, 2, "in"]],
        "torso": [[0, -3], [8, -7, "out"], [16, -3], [24, -6, "out"], [32, -3]],
        "lead_leg.rot": [[0, 3], [8, 7, "out"], [16, 3], [24, 6, "out"], [32, 3]],
        "rear_leg.rot": [[0, 3], [8, 7, "out"], [16, 3], [24, 6, "out"], [32, 3]],
        "head": [[0, -6], [8, -11, "out"], [16, -6], [24, -10, "out"], [32, -6]],
        "lead_arm.up": [[0, -126], [8, -138, "out"], [16, -126], [24, -136, "out"], [32, -126]],
        "lead_arm.fo": [[0, 66], [8, 78, "out"], [16, 66], [24, 76, "out"], [32, 66]],
        "rear_arm.up": [[0, -132], [8, -144, "out"], [16, -132], [24, -142, "out"], [32, -132]],
        "rear_arm.fo": [[0, 68], [8, 80, "out"], [16, 68], [24, 78, "out"], [32, 68]]
      }
    }
  };

  var CHANNEL_SET = null;
  function validate() {
    var errs = [];
    if (!CHANNEL_SET && NS.rig) { CHANNEL_SET = {}; NS.rig.channels.forEach(function (c) { CHANNEL_SET[c] = 1; }); }
    Object.keys(CLIPS).forEach(function (id) {
      var c = CLIPS[id];
      if (c.id !== id) errs.push(id + ": id mismatch");
      if (!(c.frames > 0)) errs.push(id + ": bad frames");
      if (c.markers && !(c.markers.activeStart >= 0 && c.markers.activeEnd > c.markers.activeStart && c.markers.activeEnd <= c.frames)) {
        errs.push(id + ": bad markers");
      }
      Object.keys(c.tracks).forEach(function (ch) {
        if (CHANNEL_SET && !CHANNEL_SET[ch]) errs.push(id + ": unknown channel '" + ch + "'");
        var prev = -1;
        c.tracks[ch].forEach(function (k) {
          if (k[0] <= prev) errs.push(id + "." + ch + ": keyframes not strictly increasing");
          if (k[0] > c.frames) errs.push(id + "." + ch + ": keyframe past clip end");
          prev = k[0];
        });
      });
    });
    return errs;
  }

  NS.animations = { clips: CLIPS, validate: validate };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
