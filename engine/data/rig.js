/*
 * Rig definition — pure DATA describing how a fighter's sprite parts attach and pivot.
 * The modder app's "limb positioning" tool will edit exactly this structure (per fighter overrides).
 *
 * COORDINATES: sprite pixels, relative to the torso sprite's TOP-LEFT corner (tx,ty), same numbers the
 * legacy fighter-renderer.js used so existing art lines up 1:1. The fighter ORIGIN (0,0) is the hip point:
 * x = torso center, y = 78% down the torso. Feet rest at +groundOffset below the origin.
 *
 * Two layouts exist because the legacy art ships separate player1 (faces right) / player2 (faces left)
 * sprite sets with mirrored pivots. `facing` (+1 right / -1 left) picks the layout.
 *
 * SLOTS vs SPRITES (this is what makes stance switching a data change, not a code change):
 *   - Animations & moves target SLOTS:  lead_arm, rear_arm, lead_leg, rear_leg.
 *   - A STANCE maps slots -> physical sprite sets (front/back). Orthodox is the legacy look.
 *   - Southpaw = same geometry slots, swapped sprite sets (+ draw order). Zero sim/animation changes.
 *
 * ANGLES (facing right, degrees, clockwise-positive like canvas):
 *   upper arm / leg sprites hang DOWN from the pivot => negative angle swings them FORWARD.
 *   forearm sprite points FORWARD (+x) at 0 => negative raises the glove.
 *   Left-facing fighters get angles & x offsets multiplied by -1 automatically.
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;

  var SHARED = {
    // Reference vertical metrics (sprite px) used for hurtboxes & height scaling.
    groundOffset: 98,      // hip origin -> sole of foot (full-size chunky 16-bit fighters!)
    headTopOffset: -151,   // hip origin -> top of head (approx)
    worldScale: 0.94       // near-1:1 sprite px -> world px on 640x360 native 16:9 canvas
  };

  // Layout per facing. Numbers are legacy-verified (see fighter-renderer.js / old grappling rig).
  var LAYOUT = {
    right: {
      lead_arm: { shoulder: [68, 32], upAnchor: [56, 12], upRest: -26, elbow: [22, 30], foAnchor: [15, 14], foRest: -30 },
      rear_arm: { shoulder: [44, 34], upAnchor: [57, 12], upRest: -10, elbow: [10, 36], foAnchor: [15, 14], foRest: -26 },
      lead_leg: { pivot: [58, 102], anchor: [14, 4], baseLen: 1.0 },
      rear_leg: { pivot: [42, 99],  anchor: [14, 3], baseLen: 1.06 },
      head: { base: [21, -34], anchorFrac: [0.5, 0.86] }
    },
    left: {
      lead_arm: { shoulder: [32, 32], upAnchor: [64, 12], upRest: 26, elbow: [-22, 30], foAnchor: [64, 14], foRest: 30 },
      rear_arm: { shoulder: [56, 34], upAnchor: [63, 12], upRest: 10, elbow: [-10, 36], foAnchor: [64, 14], foRest: 26 },
      lead_leg: { pivot: [32, 102], anchor: [14, 4], baseLen: 1.0 },
      rear_leg: { pivot: [48, 99],  anchor: [14, 3], baseLen: 1.06 },
      head: { base: [-1, -34], anchorFrac: [0.5, 0.86] }
    }
  };

  // Stances: slot -> sprite set key. `z` = draw order (low = behind torso, high = in front of torso).
  var STANCES = {
    orthodox: {
      id: "orthodox",
      lead_arm: "back",  rear_arm: "front",
      lead_leg: "front", rear_leg: "back"
    },
    // Future: southpaw just swaps which sprite set each slot uses. Not exposed in UI yet.
    southpaw: {
      id: "southpaw",
      lead_arm: "front", rear_arm: "back",
      lead_leg: "back",  rear_leg: "front"
    }
  };

  // Every sprite key a fighter profile must supply (matches asset-registry sprites.player1/2).
  var SPRITE_KEYS = ["head", "torso", "front_upper_arm", "front_forearm", "back_upper_arm", "back_forearm", "front_shin", "back_shin"];

  NS.rig = {
    shared: SHARED,
    layout: LAYOUT,
    stances: STANCES,
    spriteKeys: SPRITE_KEYS,
    // Draw order, back -> front, as slot names (+ "torso" / "head"). Stance may reorder via `drawOrder`.
    drawOrder: ["rear_leg", "lead_leg", "lead_arm", "torso", "head", "rear_arm"],
    // Pose channels an animation track may target (anything else is rejected by the validator).
    channels: [
      "root.x", "root.y", "root.rot",            // whole body (px offsets / degrees about the hip origin)
      "torso", "head",                            // degrees (torso rotates the whole upper body about the hip)
      "lead_arm.up", "lead_arm.fo", "rear_arm.up", "rear_arm.fo",
      "lead_leg.rot", "rear_leg.rot",             // whole leg swings about the hip
      "lead_leg.len", "rear_leg.len",             // stretch along the leg axis (1 = rest). Legacy art has NO real thigh
                                                  // sprite (it hides under the shorts), so kicks stretch the shin for reach.
                                                  // When thigh art exists, add a 'thigh' part to LAYOUT instead.
      "lead_leg.x", "lead_leg.y", "rear_leg.x", "rear_leg.y"  // leg pivot offsets (steps / knee lift)
    ]
  };

  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
