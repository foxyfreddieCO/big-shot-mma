/*
 * Data-driven HUD Layout Schema (640x360 native 16:9 logical canvas).
 * Future Modder App HUD Editor can edit/export this exact JSON object without touching renderer code.
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;

  var DEFAULT_LAYOUT = {
    canvasW: 640,
    canvasH: 360,
    widgets: {
      p1Health: { x: 10,  y: 8,  w: 242, h: 22, alignRight: false, visible: true },
      p2Health: { x: 388, y: 8,  w: 242, h: 22, alignRight: true,  visible: true },
      clock:    { x: 263, y: 4,  w: 114, h: 36, visible: true },
      p1KickCd: { x: 14,  y: 33, w: 88,  h: 7,  alignRight: false, visible: true },
      p2KickCd: { x: 538, y: 33, w: 88,  h: 7,  alignRight: true,  visible: true },
      p1Guard:  { x: 108, y: 33, w: 88,  h: 7,  alignRight: false, visible: true },
      p2Guard:  { x: 444, y: 33, w: 88,  h: 7,  alignRight: true,  visible: true },
      p1Status: { x: 14,  y: 43, w: 92,  h: 11, alignRight: false, visible: true },
      p2Status: { x: 534, y: 43, w: 92,  h: 11, alignRight: true,  visible: true },
      p1Combo:  { x: 14,  y: 58, w: 72,  h: 16, alignRight: false, visible: true },
      p2Combo:  { x: 554, y: 58, w: 72,  h: 16, alignRight: true,  visible: true },
      capsule:  { x: 160, y: 312, w: 320, h: 24, visible: true },
      subWheel: { cx: 320, cy: 142, size: 116, visible: true },
      pauseBtn: { x: 306, y: 332, w: 28, h: 24, visible: true },
      homeBtn:  { x: 270, y: 332, w: 28, h: 24, visible: true },
      chyron:   { x: 10,  y: 338, visible: true }
    },
    images: {}
  };

  NS.hudLayout = {
    current: NS.util.clone(DEFAULT_LAYOUT),
    defaults: DEFAULT_LAYOUT,
    applyOverride: function (patch) {
      NS.hudLayout.current = NS.util.merge(DEFAULT_LAYOUT, patch || {});
    },
    reset: function () {
      NS.hudLayout.current = NS.util.clone(DEFAULT_LAYOUT);
    }
  };
  if (typeof window !== "undefined" && window.BSMMA_HUD_OVERRIDES) {
    NS.hudLayout.applyOverride(window.BSMMA_HUD_OVERRIDES);
  }

  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
