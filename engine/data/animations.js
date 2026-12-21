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
      id: "walk", frames: 20, loop: true,
      tracks: {
        "root.y": [[0, 0], [10, 1.8, "out"], [20, 0, "in"]],
        "torso": [[0, 1.5], [10, -0.5], [20, 1.5]],
        "lead_leg.rot": [[0, -1.5], [10, 0.5], [20, -1.5]],
        "rear_leg.rot": [[0, -1.5], [10, 0.5], [20, -1.5]],
        "head": [[0, -1], [10, 0.5], [20, -1]],
        "lead_arm.fo": [[0, -3], [10, 2], [20, -3]],
        "rear_arm.fo": [[0, 2], [10, -3], [20, 2]]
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
    knockdown: {   // falls backward and ends LYING FLAT on the mat (last frame holds)
      id: "knockdown", frames: 30, loop: false,
      tracks: {
        "root.rot": [[0, 0], [10, -22, "in"], [24, -90, "in"], [30, -90]],
        "root.y": [[0, 0], [24, 68, "in"], [30, 70]],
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
        "root.y": [[0, 70], [14, 42, "out"], [26, 12, "inOut"], [34, 0]],
        "root.x": [[0, -18], [34, 0]],
        "head": [[0, -12], [20, 6], [34, 0]],
        "lead_arm.up": [[0, 40], [20, 16], [34, 0]],
        "rear_arm.up": [[0, 34], [20, 12], [34, 0]]
      }
    },

    // ---- grappling clips (accurate MMA positioning & editable in Animation Editor!) ----
    grp_shoot_entry: {
      id: "grp_shoot_entry", frames: 12, loop: false,
      tracks: {
        "root.x": [[0, -14], [6, -2, "out"], [12, 0, "out"]],
        "root.y": [[0, 0], [6, 12, "out"], [12, 18, "out"]],
        "torso": [[0, 0], [6, 26, "out"], [12, 42, "out"]],
        "head": [[0, 0], [6, -14, "out"], [12, -24, "out"]],
        "lead_arm.up": [[0, 0], [12, -48, "out"]],
        "lead_arm.fo": [[0, 0], [12, 56, "out"]],
        "rear_arm.up": [[0, 0], [12, -40, "out"]],
        "rear_arm.fo": [[0, 0], [12, 48, "out"]],
        "lead_leg.rot": [[0, 0], [12, -56, "out"]],
        "rear_leg.rot": [[0, 0], [12, 22, "out"]]
      }
    },
    grp_shoot_loop: {
      id: "grp_shoot_loop", frames: 20, loop: true,
      tracks: {
        "root.y": [[0, 18], [10, 21], [20, 18]],
        "torso": [[0, 42], [10, 46], [20, 42]],
        "head": [[0, -24], [10, -20], [20, -24]],
        "lead_arm.up": [[0, -48], [10, -42], [20, -48]],
        "lead_arm.fo": [[0, 56], [10, 62], [20, 56]],
        "rear_arm.up": [[0, -40], [10, -46], [20, -40]],
        "rear_arm.fo": [[0, 48], [10, 54], [20, 48]],
        "lead_leg.rot": [[0, -56], [20, -56]],
        "rear_leg.rot": [[0, 22], [20, 22]]
      }
    },
    grp_sprawl_entry: {
      id: "grp_sprawl_entry", frames: 12, loop: false,
      tracks: {
        "root.x": [[0, 0], [12, 6, "out"]],
        "root.y": [[0, 0], [6, 6, "out"], [12, 10, "out"]],
        "torso": [[0, 0], [12, 26, "out"]],
        "head": [[0, 0], [12, -14, "out"]],
        "lead_arm.up": [[0, 0], [12, -14, "out"]],
        "lead_arm.fo": [[0, 0], [12, 44, "out"]],
        "rear_arm.up": [[0, 0], [12, -8, "out"]],
        "rear_arm.fo": [[0, 0], [12, 38, "out"]],
        "lead_leg.rot": [[0, 0], [12, 26, "out"]],
        "rear_leg.rot": [[0, 0], [12, 44, "out"]]
      }
    },
    grp_sprawl_loop: {
      id: "grp_sprawl_loop", frames: 20, loop: true,
      tracks: {
        "root.y": [[0, 10], [10, 13], [20, 10]],
        "torso": [[0, 26], [10, 30], [20, 26]],
        "head": [[0, -14], [20, -14]],
        "lead_arm.up": [[0, -14], [10, -8], [20, -14]],
        "lead_arm.fo": [[0, 44], [10, 50], [20, 44]],
        "rear_arm.up": [[0, -8], [10, -14], [20, -8]],
        "rear_arm.fo": [[0, 38], [10, 44], [20, 38]],
        "lead_leg.rot": [[0, 26], [20, 26]],
        "rear_leg.rot": [[0, 44], [20, 44]]
      }
    },
    // ---- grappling recoveries: smooth get-ups, kick-offs & disengages (all editable in the Animation Editor!) ----
    grp_kickoff_bottom: {   // bottom fighter chambers both legs, kicks the mounted fighter off, then rolls up to their feet
      id: "grp_kickoff_bottom", frames: 28, loop: false,
      tracks: {
        "root.rot": [[0, -90], [8, -90], [12, -82, "out"], [18, -46, "inOut"], [24, -12, "out"], [28, 0, "out"]],
        "root.y": [[0, 68], [8, 66], [12, 60, "out"], [18, 40, "inOut"], [24, 12, "out"], [28, 0, "out"]],
        "torso": [[0, 0], [12, 8], [18, 14], [28, 0, "out"]],
        "head": [[0, -14], [12, -6], [28, 0, "out"]],
        "lead_leg.rot": [[0, -28], [8, -78, "out"], [11, -112, "snap"], [14, -112], [22, -20, "out"], [28, 0, "out"]],
        "rear_leg.rot": [[0, -12], [8, -64, "out"], [11, -104, "snap"], [14, -104], [22, -14, "out"], [28, 0, "out"]],
        "lead_leg.len": [[0, 1], [8, 0.9], [11, 1.22, "snap"], [14, 1.22], [22, 1, "out"]],
        "rear_leg.len": [[0, 1], [8, 0.9], [11, 1.22, "snap"], [14, 1.22], [22, 1, "out"]],
        "lead_arm.up": [[0, -32], [8, -44], [14, -70, "out"], [22, -20, "out"], [28, 0, "out"]],
        "lead_arm.fo": [[0, -34], [14, 22], [28, 0, "out"]],
        "rear_arm.up": [[0, -26], [8, -38], [14, -64, "out"], [22, -16, "out"], [28, 0, "out"]],
        "rear_arm.fo": [[0, -30], [14, 18], [28, 0, "out"]]
      }
    },
    grp_kickoff_top: {      // mounted fighter is launched backward, stumbles, and recovers their stance
      id: "grp_kickoff_top", frames: 28, loop: false,
      tracks: {
        "root.x": [[0, 0], [10, 0], [15, -30, "out"], [22, -18, "inOut"], [28, 0, "out"]],
        "root.y": [[0, 18], [10, 18], [15, 6, "out"], [22, 8], [28, 0, "out"]],
        "root.rot": [[0, 0], [10, 0], [15, 22, "out"], [22, 8, "inOut"], [28, 0, "out"]],
        "torso": [[0, 26], [10, 26], [15, -14, "out"], [22, 6], [28, 0, "out"]],
        "head": [[0, 14], [15, 12, "out"], [28, 0, "out"]],
        "lead_arm.up": [[0, -16], [10, -16], [15, -76, "out"], [22, -34, "inOut"], [28, 0, "out"]],
        "lead_arm.fo": [[0, 22], [15, 44, "out"], [28, 0, "out"]],
        "rear_arm.up": [[0, -12], [10, -12], [15, -66, "out"], [22, -28, "inOut"], [28, 0, "out"]],
        "rear_arm.fo": [[0, 18], [15, 40, "out"], [28, 0, "out"]],
        "lead_leg.rot": [[0, -56], [10, -56], [15, 18, "out"], [22, 6], [28, 0, "out"]],
        "rear_leg.rot": [[0, 32], [10, 32], [15, -16, "out"], [22, -4], [28, 0, "out"]]
      }
    },
    grp_standup_bottom: {   // posts on hands, sits up, rises to a crouch, then back into the fighting stance
      id: "grp_standup_bottom", frames: 28, loop: false,
      tracks: {
        "root.rot": [[0, -88], [6, -64, "out"], [14, -26, "inOut"], [22, -6, "out"], [28, 0, "out"]],
        "root.y": [[0, 66], [6, 56, "out"], [14, 28, "inOut"], [22, 8, "out"], [28, 0, "out"]],
        "torso": [[0, 0], [6, 10], [14, 16], [22, 6], [28, 0, "out"]],
        "head": [[0, -18], [14, 4], [28, 0, "out"]],
        "lead_arm.up": [[0, -34], [6, 30, "out"], [14, 12], [22, -14, "out"], [28, 0, "out"]],
        "lead_arm.fo": [[0, -30], [6, 10], [28, 0, "out"]],
        "rear_arm.up": [[0, -28], [6, 24, "out"], [14, 10], [22, -10, "out"], [28, 0, "out"]],
        "rear_arm.fo": [[0, -26], [6, 8], [28, 0, "out"]],
        "lead_leg.rot": [[0, -28], [6, -52, "out"], [14, -34], [22, -8, "out"], [28, 0, "out"]],
        "rear_leg.rot": [[0, -12], [6, 30, "out"], [14, 22], [22, 6, "out"], [28, 0, "out"]]
      }
    },
    grp_standup_top: {      // top fighter pushes off, posts up out of the grapple and resets to their stance
      id: "grp_standup_top", frames: 28, loop: false,
      tracks: {
        "root.y": [[0, 20], [8, 12, "out"], [18, 6, "inOut"], [28, 0, "out"]],
        "torso": [[0, 30], [8, 20], [18, 8], [28, 0, "out"]],
        "head": [[0, 12], [14, 6], [28, 0, "out"]],
        "lead_arm.up": [[0, -16], [8, -30, "out"], [18, -10], [28, 0, "out"]],
        "lead_arm.fo": [[0, 22], [8, 30], [28, 0, "out"]],
        "rear_arm.up": [[0, -12], [8, -24, "out"], [18, -8], [28, 0, "out"]],
        "rear_arm.fo": [[0, 18], [8, 26], [28, 0, "out"]],
        "lead_leg.rot": [[0, -56], [8, -40], [18, -14, "out"], [28, 0, "out"]],
        "rear_leg.rot": [[0, 32], [8, 24], [18, 8, "out"], [28, 0, "out"]]
      }
    },
    grp_recover_shoot: {    // stuffed shooter pulls out of the failed takedown and squares back up
      id: "grp_recover_shoot", frames: 16, loop: false,
      tracks: {
        "root.y": [[0, 18], [8, 8, "out"], [16, 0, "out"]],
        "torso": [[0, 42], [8, 18, "out"], [16, 0, "out"]],
        "head": [[0, -24], [8, -8], [16, 0, "out"]],
        "lead_arm.up": [[0, -48], [8, -22], [16, 0, "out"]],
        "lead_arm.fo": [[0, 56], [8, 24], [16, 0, "out"]],
        "rear_arm.up": [[0, -40], [8, -18], [16, 0, "out"]],
        "rear_arm.fo": [[0, 48], [8, 20], [16, 0, "out"]],
        "lead_leg.rot": [[0, -56], [8, -22], [16, 0, "out"]],
        "rear_leg.rot": [[0, 22], [8, 10], [16, 0, "out"]]
      }
    },
    grp_recover_sprawl: {   // successful sprawler hops their hips back up into the fighting stance
      id: "grp_recover_sprawl", frames: 16, loop: false,
      tracks: {
        "root.y": [[0, 10], [8, 4, "out"], [16, 0, "out"]],
        "torso": [[0, 26], [8, 10, "out"], [16, 0, "out"]],
        "head": [[0, -14], [8, -4], [16, 0, "out"]],
        "lead_arm.up": [[0, -14], [8, -6], [16, 0, "out"]],
        "lead_arm.fo": [[0, 44], [8, 18], [16, 0, "out"]],
        "rear_arm.up": [[0, -8], [8, -4], [16, 0, "out"]],
        "rear_arm.fo": [[0, 38], [8, 16], [16, 0, "out"]],
        "lead_leg.rot": [[0, 26], [8, 10], [16, 0, "out"]],
        "rear_leg.rot": [[0, 44], [8, 18], [16, 0, "out"]]
      }
    },
    grp_slam_top: {
      id: "grp_slam_top", frames: 20, loop: false,
      tracks: {
        "root.y": [[0, 18], [8, 2, "out"], [15, 22, "in"], [20, 18, "out"]],
        "torso": [[0, 42], [8, 12, "out"], [15, 36, "in"], [20, 26, "out"]],
        "head": [[0, -24], [8, -6], [20, 14, "out"]],
        "lead_arm.up": [[0, -48], [8, -32], [20, -16, "out"]],
        "lead_arm.fo": [[0, 56], [8, 40], [20, 22, "out"]],
        "rear_arm.up": [[0, -40], [8, -26], [20, -12, "out"]],
        "rear_arm.fo": [[0, 48], [8, 34], [20, 18, "out"]],
        "lead_leg.rot": [[0, -56], [20, -56]],
        "rear_leg.rot": [[0, 22], [12, 10], [20, 32, "out"]]
      }
    },
    grp_slam_bottom: {
      id: "grp_slam_bottom", frames: 20, loop: false,
      tracks: {
        "root.rot": [[0, 0], [8, -42, "out"], [15, -90, "in"], [20, -90]],
        "root.y": [[0, 10], [8, -8, "out"], [15, 68, "in"], [20, 68]],
        "torso": [[0, 26], [8, 10], [15, 0, "out"], [20, 0]],
        "head": [[0, -14], [15, -24, "out"], [20, -14]],
        "lead_arm.up": [[0, -14], [10, 22], [20, -32, "out"]],
        "lead_arm.fo": [[0, 44], [10, 12], [20, -34, "out"]],
        "rear_arm.up": [[0, -8], [10, 18], [20, -26, "out"]],
        "rear_arm.fo": [[0, 38], [10, 8], [20, -30, "out"]],
        "lead_leg.rot": [[0, 26], [10, -16], [20, -28, "out"]],
        "rear_leg.rot": [[0, 44], [10, 4], [20, -12, "out"]]
      }
    },
    grp_gnp_top: {
      id: "grp_gnp_top", frames: 28, loop: true,
      tracks: {
        "root.y": [[0, 18], [14, 20], [28, 18]],
        "torso": [[0, 26], [14, 30], [28, 26]],
        "head": [[0, 14], [14, 16], [28, 14]],
        "lead_arm.up": [[0, -16], [14, -10], [28, -16]],
        "lead_arm.fo": [[0, 22], [28, 22]],
        "rear_arm.up": [[0, -12], [14, -18], [28, -12]],
        "rear_arm.fo": [[0, 18], [28, 18]],
        "lead_leg.rot": [[0, -56], [28, -56]],
        "rear_leg.rot": [[0, 32], [28, 32]]
      }
    },
    grp_gnp_punch_l: {
      id: "grp_gnp_punch_l", frames: 14, loop: false, markers: { activeStart: 4, activeEnd: 8 },
      tracks: {
        "root.y": [[0, 18], [3, 12, "out"], [7, 24, "snap"], [14, 18]],
        "torso": [[0, 26], [3, 12, "out"], [7, 46, "snap"], [14, 26]],
        "head": [[0, 14], [7, 22], [14, 14]],
        "lead_arm.up": [[0, -16], [3, -88, "out"], [7, 36, "snap"], [14, -16]],
        "lead_arm.fo": [[0, 22], [3, -24, "out"], [7, 68, "snap"], [14, 22]],
        "lead_leg.rot": [[0, -56], [14, -56]],
        "rear_leg.rot": [[0, 32], [14, 32]]
      }
    },
    grp_gnp_punch_r: {
      id: "grp_gnp_punch_r", frames: 16, loop: false, markers: { activeStart: 4, activeEnd: 9 },
      tracks: {
        "root.y": [[0, 18], [3, 10, "out"], [8, 26, "snap"], [16, 18]],
        "torso": [[0, 26], [3, 10, "out"], [8, 48, "snap"], [16, 26]],
        "head": [[0, 14], [8, 24], [16, 14]],
        "rear_arm.up": [[0, -12], [3, -92, "out"], [8, 40, "snap"], [16, -12]],
        "rear_arm.fo": [[0, 18], [3, -28, "out"], [8, 72, "snap"], [16, 18]],
        "lead_leg.rot": [[0, -56], [16, -56]],
        "rear_leg.rot": [[0, 32], [16, 32]]
      }
    },
    grp_gnp_bottom: {
      id: "grp_gnp_bottom", frames: 30, loop: true,
      tracks: {
        "root.rot": [[0, -90], [30, -90]],
        "root.y": [[0, 68], [30, 68]],
        "head": [[0, -14], [15, -20], [30, -14]],
        "lead_arm.up": [[0, -32], [15, -42], [30, -32]],
        "lead_arm.fo": [[0, -34], [30, -34]],
        "rear_arm.up": [[0, -26], [15, -36], [30, -26]],
        "rear_arm.fo": [[0, -30], [30, -30]],
        "lead_leg.rot": [[0, -28], [30, -28]],
        "rear_leg.rot": [[0, -12], [30, -12]]
      }
    },
    grp_pride_stomp_top: {
      id: "grp_pride_stomp_top", frames: 20, loop: false, markers: { activeStart: 9, activeEnd: 13 },
      tracks: {
        "root.x": [[0, 0], [5, -6, "out"], [11, 2, "snap"], [20, 0]],
        "root.y": [[0, 18], [5, -16, "out"], [8, -24, "out"], [11, 8, "snap"], [15, 14, "out"], [20, 18]],
        "torso": [[0, 26], [6, -6, "out"], [11, 24, "snap"], [20, 26]],
        "head": [[0, 14], [6, 10, "out"], [11, 26, "snap"], [20, 14]],
        "lead_arm.up": [[0, -16], [6, -68, "out"], [11, -24, "snap"], [20, -16]],
        "lead_arm.fo": [[0, 22], [6, -12, "out"], [11, 32, "snap"], [20, 22]],
        "rear_arm.up": [[0, -12], [6, 52, "out"], [11, 14, "snap"], [20, -12]],
        "rear_arm.fo": [[0, 18], [6, 36, "out"], [11, 24, "snap"], [20, 18]],
        "lead_leg.rot": [[0, -56], [6, -104, "out"], [11, -8, "snap"], [15, -14, "out"], [20, -56]],
        "lead_leg.y": [[0, 0], [6, -22, "out"], [11, 16, "snap"], [15, 10, "out"], [20, 0]],
        "lead_leg.len": [[0, 1.0], [6, 0.92, "out"], [11, 1.20, "snap"], [15, 1.08, "out"], [20, 1.0]],
        "rear_leg.rot": [[0, 32], [6, 10, "out"], [11, 26, "snap"], [20, 32]]
      }
    },
    grp_pride_stomp_bottom: {
      id: "grp_pride_stomp_bottom", frames: 20, loop: false,
      tracks: {
        "root.rot": [[0, -90], [11, -94, "snap"], [20, -90]],
        "root.y": [[0, 68], [11, 72, "snap"], [20, 68]],
        "head": [[0, -14], [9, -18], [11, -46, "snap"], [16, -26, "out"], [20, -14]],
        "lead_arm.up": [[0, -32], [11, 18, "snap"], [20, -32]],
        "lead_arm.fo": [[0, -34], [11, 12, "snap"], [20, -34]],
        "rear_arm.up": [[0, -26], [11, 14, "snap"], [20, -26]],
        "rear_arm.fo": [[0, -30], [11, 8, "snap"], [20, -30]],
        "lead_leg.rot": [[0, -28], [11, -4, "snap"], [20, -28]],
        "rear_leg.rot": [[0, -12], [11, 14, "snap"], [20, -12]]
      }
    },
    grp_soccer_kick_top: {
      id: "grp_soccer_kick_top", frames: 18, loop: false, markers: { activeStart: 7, activeEnd: 11 },
      tracks: {
        "root.x": [[0, 0], [4, -30, "out"], [9, -18, "snap"], [13, -12, "out"], [18, 0]],
        "root.y": [[0, 18], [4, -4, "out"], [9, -2, "snap"], [14, 10, "out"], [18, 18]],
        "torso": [[0, 26], [4, -18, "out"], [9, 20, "snap"], [14, 24, "out"], [18, 26]],
        "head": [[0, 14], [4, 6, "out"], [9, 20, "snap"], [18, 14]],
        "lead_arm.up": [[0, -16], [4, -56, "out"], [9, 32, "snap"], [18, -16]],
        "lead_arm.fo": [[0, 22], [4, 10, "out"], [9, 44, "snap"], [18, 22]],
        "rear_arm.up": [[0, -12], [4, 48, "out"], [9, -46, "snap"], [18, -12]],
        "rear_arm.fo": [[0, 18], [4, 28, "out"], [9, -10, "snap"], [18, 18]],
        "lead_leg.rot": [[0, -56], [4, -8, "out"], [9, 6, "snap"], [18, -56]],
        "rear_leg.rot": [[0, 32], [4, 78, "out"], [9, -86, "snap"], [13, -44, "out"], [18, 32]],
        "rear_leg.y": [[0, 0], [4, -4, "out"], [9, 10, "snap"], [18, 0]],
        "rear_leg.len": [[0, 1.0], [4, 1.0], [9, 1.24, "snap"], [13, 1.12, "out"], [18, 1.0]]
      }
    },
    grp_soccer_kick_bottom: {
      id: "grp_soccer_kick_bottom", frames: 18, loop: false,
      tracks: {
        "root.x": [[0, 0], [8, 0], [10, 18, "snap"], [14, 10, "out"], [18, 0]],
        "root.rot": [[0, -90], [10, -98, "snap"], [18, -90]],
        "root.y": [[0, 68], [10, 64, "snap"], [18, 68]],
        "head": [[0, -14], [8, -14], [10, -52, "snap"], [15, -28, "out"], [18, -14]],
        "lead_arm.up": [[0, -32], [10, 24, "snap"], [18, -32]],
        "lead_arm.fo": [[0, -34], [10, 14, "snap"], [18, -34]],
        "rear_arm.up": [[0, -26], [10, 18, "snap"], [18, -26]],
        "rear_arm.fo": [[0, -30], [10, 10, "snap"], [18, -30]],
        "lead_leg.rot": [[0, -28], [10, -8, "snap"], [18, -28]],
        "rear_leg.rot": [[0, -12], [10, 10, "snap"], [18, -12]]
      }
    },
    grp_sub_top: {
      id: "grp_sub_top", frames: 24, loop: true,
      tracks: {
        "root.y": [[0, 22], [12, 25], [24, 22]],
        "torso": [[0, 34], [12, 44], [24, 34]],
        "head": [[0, 12], [12, 18], [24, 12]],
        "lead_arm.up": [[0, -34], [12, -22], [24, -34]],
        "lead_arm.fo": [[0, 68], [12, 82], [24, 68]],
        "rear_arm.up": [[0, -26], [12, -16], [24, -26]],
        "rear_arm.fo": [[0, 62], [12, 76], [24, 62]],
        "lead_leg.rot": [[0, -68], [12, -76], [24, -68]],
        "rear_leg.rot": [[0, 28], [12, 36], [24, 28]]
      }
    },
    grp_sub_bottom: {
      id: "grp_sub_bottom", frames: 24, loop: true,
      tracks: {
        "root.rot": [[0, -84], [12, -92], [24, -84]],
        "root.y": [[0, 66], [24, 66]],
        "head": [[0, -22], [12, -34], [24, -22]],
        "lead_arm.up": [[0, -58], [12, -74], [24, -58]],
        "lead_arm.fo": [[0, -32], [24, -32]],
        "rear_arm.up": [[0, -48], [12, -62], [24, -48]],
        "rear_arm.fo": [[0, -28], [24, -28]],
        "lead_leg.rot": [[0, -32], [12, -14], [24, -32]],
        "rear_leg.rot": [[0, -14], [12, -32], [24, -14]]
      }
    },
    unconscious_entry: {
      id: "unconscious_entry", frames: 18, loop: false,
      tracks: {
        "root.rot": [[0, -68], [10, -86, "out"], [18, -90, "out"]],
        "root.y": [[0, 52], [10, 67, "in"], [18, 70, "out"]],
        "torso": [[0, 6], [18, 0, "out"]],
        "head": [[0, -18], [10, -12], [18, -10, "out"]],
        "lead_arm.up": [[0, -12], [10, 14, "out"], [18, 26, "out"]],
        "lead_arm.fo": [[0, 20], [10, 68, "out"], [18, 92, "out"]],
        "rear_arm.up": [[0, -16], [10, 4, "out"], [18, 10, "out"]],
        "rear_arm.fo": [[0, 24], [10, 78, "out"], [18, 106, "out"]],
        "lead_leg.rot": [[0, -18], [18, -6, "out"]],
        "rear_leg.rot": [[0, 10], [18, 4, "out"]]
      }
    },
    unconscious: {
      id: "unconscious", frames: 48, loop: true,
      tracks: {
        "root.rot": [[0, -90], [48, -90]],
        "root.y": [[0, 70], [24, 68.5, "inOut"], [48, 70, "inOut"]],
        "torso": [[0, 0], [24, 1.5, "inOut"], [48, 0, "inOut"]],
        "head": [[0, -10], [24, -8, "inOut"], [48, -10, "inOut"]],
        "lead_arm.up": [[0, 26], [24, 22, "inOut"], [48, 26, "inOut"]],
        "lead_arm.fo": [[0, 92], [24, 95, "inOut"], [48, 92, "inOut"]],
        "rear_arm.up": [[0, 10], [24, 7, "inOut"], [48, 10, "inOut"]],
        "rear_arm.fo": [[0, 106], [24, 109, "inOut"], [48, 106, "inOut"]],
        "lead_leg.rot": [[0, -6], [48, -6]],
        "rear_leg.rot": [[0, 4], [48, 4]]
      }
    },
    victory_celebrate_entry: {
      id: "victory_celebrate_entry", frames: 16, loop: false,
      tracks: {
        "root.y": [[0, 8], [8, 2, "out"], [16, 2, "out"]],
        "torso": [[0, 8], [8, -2, "out"], [16, -3, "out"]],
        "lead_leg.rot": [[0, -8], [16, 3, "out"]],
        "rear_leg.rot": [[0, -8], [16, 3, "out"]],
        "head": [[0, 4], [16, -6, "out"]],
        "lead_arm.up": [[0, 0], [8, -74, "out"], [16, -126, "out"]],
        "lead_arm.fo": [[0, 0], [8, 36, "out"], [16, 66, "out"]],
        "rear_arm.up": [[0, 0], [8, -78, "out"], [16, -132, "out"]],
        "rear_arm.fo": [[0, 0], [8, 38, "out"], [16, 68, "out"]]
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
    },
    // ---- Story Mode Press Conference, Face-Off & Post-Fight Interview ----
    story_press_sit: {
      id: "story_press_sit", frames: 30, loop: true,
      tracks: {
        "root.y": [[0, 22], [15, 24, "inOut"], [30, 22]],
        "torso": [[0, 6], [15, 9, "inOut"], [30, 6]],
        "head": [[0, -4], [15, -1, "inOut"], [30, -4]],
        "lead_arm.up": [[0, -18], [15, -14, "inOut"], [30, -18]],
        "lead_arm.fo": [[0, 42], [15, 38, "inOut"], [30, 42]],
        "rear_arm.up": [[0, -12], [15, -16, "inOut"], [30, -12]],
        "rear_arm.fo": [[0, 36], [15, 40, "inOut"], [30, 36]],
        "lead_leg.rot": [[0, -78], [30, -78]],
        "rear_leg.rot": [[0, -70], [30, -70]]
      }
    },
    story_press_talk: {
      id: "story_press_talk", frames: 24, loop: true,
      tracks: {
        "root.y": [[0, 22], [8, 19, "out"], [16, 23, "inOut"], [24, 22]],
        "torso": [[0, 10], [8, 18, "out"], [16, 8, "inOut"], [24, 10]],
        "head": [[0, -2], [6, 10, "out"], [14, -8, "inOut"], [24, -2]],
        "lead_arm.up": [[0, -24], [8, -56, "out"], [16, -28, "inOut"], [24, -24]],
        "lead_arm.fo": [[0, 34], [8, 12, "out"], [16, 40, "inOut"], [24, 34]],
        "rear_arm.up": [[0, -14], [12, -26, "inOut"], [24, -14]],
        "rear_arm.fo": [[0, 38], [12, 26, "inOut"], [24, 38]],
        "lead_leg.rot": [[0, -78], [24, -78]],
        "rear_leg.rot": [[0, -70], [24, -70]]
      }
    },
    story_press_stand: {
      id: "story_press_stand", frames: 18, loop: false,
      tracks: {
        "root.y": [[0, 22], [10, 6, "out"], [18, 0, "out"]],
        "torso": [[0, 8], [8, 14, "out"], [18, 0, "out"]],
        "head": [[0, -4], [18, -2, "out"]],
        "lead_arm.up": [[0, -18], [9, 6, "out"], [18, 12, "out"]],
        "lead_arm.fo": [[0, 42], [18, 16, "out"]],
        "rear_arm.up": [[0, -12], [18, 16, "out"]],
        "rear_arm.fo": [[0, 36], [18, 14, "out"]],
        "lead_leg.rot": [[0, -78], [12, -20, "out"], [18, 0, "out"]],
        "rear_leg.rot": [[0, -70], [12, -16, "out"], [18, 0, "out"]]
      }
    },
    story_faceoff_idle: {
      id: "story_faceoff_idle", frames: 30, loop: true,
      tracks: {
        "root.y": [[0, 0], [15, -2, "inOut"], [30, 0]],
        "torso": [[0, -4], [15, -1, "inOut"], [30, -4]],
        "head": [[0, -6], [15, -10, "inOut"], [30, -6]],
        "lead_arm.up": [[0, 14], [15, 10, "inOut"], [30, 14]],
        "lead_arm.fo": [[0, 18], [15, 14, "inOut"], [30, 18]],
        "rear_arm.up": [[0, 18], [15, 14, "inOut"], [30, 18]],
        "rear_arm.fo": [[0, 16], [15, 12, "inOut"], [30, 16]],
        "lead_leg.rot": [[0, -5], [30, -5]],
        "rear_leg.rot": [[0, 5], [30, 5]]
      }
    },
    story_faceoff_shove: {
      id: "story_faceoff_shove", frames: 20, loop: false,
      tracks: {
        "root.x": [[0, 0], [6, 22, "snap"], [12, 16, "out"], [20, 0, "out"]],
        "torso": [[0, -4], [6, 18, "snap"], [12, 8, "out"], [20, -4, "out"]],
        "head": [[0, -6], [6, 8, "snap"], [20, -6]],
        "lead_arm.up": [[0, 14], [6, -72, "snap"], [12, -48, "out"], [20, 14, "out"]],
        "lead_arm.fo": [[0, 18], [6, 6, "snap"], [20, 18]],
        "rear_arm.up": [[0, 18], [6, -64, "snap"], [12, -40, "out"], [20, 18, "out"]],
        "rear_arm.fo": [[0, 16], [6, 8, "snap"], [20, 16]],
        "lead_leg.rot": [[0, -5], [6, -18, "snap"], [20, -5]],
        "rear_leg.rot": [[0, 5], [6, 20, "snap"], [20, 5]]
      }
    },
    story_interview_mic: {
      id: "story_interview_mic", frames: 28, loop: true,
      tracks: {
        "root.y": [[0, 0], [14, -3, "inOut"], [28, 0]],
        "torso": [[0, -2], [14, 4, "inOut"], [28, -2]],
        "head": [[0, -4], [14, 6, "inOut"], [28, -4]],
        "lead_arm.up": [[0, -42], [14, -54, "inOut"], [28, -42]],
        "lead_arm.fo": [[0, -34], [14, -44, "inOut"], [28, -34]],
        "rear_arm.up": [[0, -118], [14, -138, "inOut"], [28, -118]],
        "rear_arm.fo": [[0, 14], [14, 4, "inOut"], [28, 14]],
        "lead_leg.rot": [[0, -4], [28, -4]],
        "rear_leg.rot": [[0, 6], [28, 6]]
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

  var DEFAULT_CLIPS = NS.util.clone(CLIPS);

  function applyOverrides(map) {
    if (!map || typeof map !== "object") return;
    var src = (map.kicks && typeof map.kicks === "object") ? map.kicks : map;
    Object.keys(src).forEach(function (id) {
      var c = src[id];
      if (c && typeof c === "object" && c.tracks) {
        c.id = id;
        CLIPS[id] = NS.util.clone(c);
      }
    });
  }

  function resetToDefaults() {
    Object.keys(CLIPS).forEach(function (k) { delete CLIPS[k]; });
    Object.keys(DEFAULT_CLIPS).forEach(function (k) { CLIPS[k] = NS.util.clone(DEFAULT_CLIPS[k]); });
  }

  NS.animations = {
    clips: CLIPS,
    defaults: DEFAULT_CLIPS,
    applyOverrides: applyOverrides,
    resetToDefaults: resetToDefaults,
    validate: validate
  };
  if (typeof window !== "undefined" && window.BSMMA_ANIMATION_OVERRIDES) {
    applyOverrides(window.BSMMA_ANIMATION_OVERRIDES);
  }
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
