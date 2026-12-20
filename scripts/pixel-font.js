/*
 * Big Shot MMA — Native 16-Bit Bitmap Font Renderer (assets/UI/font-80.fnt/.png)
 * Renders crisp nearest-neighbor pixel-art text for FIGHT, BACK, venue labels,
 * and arcade buttons using the game's actual 16-bit bitmap font atlas.
 */
(function () {
  "use strict";

  var fontReady = false;
  var fontLoading = false;
  var fontImg = null;
  var glyphMap = {};
  var lineHeight = 23;
  var waitQueue = [];
  var dataUrlCache = {};

  function loadGlyphsFromGameFonts() {
    var gf = (typeof window !== "undefined" && window.GAME_FONTS && window.GAME_FONTS["80"]) ? window.GAME_FONTS["80"] : null;
    if (!gf || !gf.glyphs) return false;
    lineHeight = gf.lineHeight || 23;
    Object.keys(gf.glyphs).forEach(function (k) {
      var arr = gf.glyphs[k];
      if (!arr || arr.length < 7) return;
      glyphMap[parseInt(k, 10)] = {
        x: arr[0], y: arr[1], w: arr[2], h: arr[3], xo: arr[4], yo: arr[5], xa: arr[6]
      };
    });
    return true;
  }

  function loadFont(cb) {
    if (fontReady) { if (cb) cb(); return; }
    if (cb) waitQueue.push(cb);
    if (fontLoading) return;
    fontLoading = true;

    var glyphsReady = loadGlyphsFromGameFonts();
    var loadedXml = glyphsReady ? "__SYNC__" : null;
    var loadedImg = null;

    function maybeDone() {
      if (!loadedXml || !loadedImg) return;
      if (loadedXml !== "__SYNC__") parseFntXml(loadedXml);
      fontImg = loadedImg;
      fontReady = true;
      var q = waitQueue.slice();
      waitQueue = [];
      q.forEach(function (fn) { try { fn(); } catch (e) {} });
    }

    if (!glyphsReady) {
      fetch("./assets/UI/font-80.fnt")
        .then(function (r) { return r.text(); })
        .then(function (txt) { loadedXml = txt; maybeDone(); })
        .catch(function () { fontLoading = false; });
    }

    var im = new Image();
    im.onload = function () { loadedImg = im; maybeDone(); };
    im.onerror = function () { fontLoading = false; };
    var offlineSrc = (typeof window !== "undefined" && window.__FILE_ASSETS__ && window.__FILE_ASSETS__["assets/UI/font-80.png"])
      ? window.__FILE_ASSETS__["assets/UI/font-80.png"]
      : null;
    im.src = offlineSrc || "./assets/UI/font-80.png";
    if (im.complete && im.naturalWidth > 0) {
      loadedImg = im;
      maybeDone();
    }
  }

  // Eagerly preload font-80 right at script boot so Title Splash & Main Menu text appear INSTANTLY!
  loadFont(null);

  function parseFntXml(xmlText) {
    var lhMatch = xmlText.match(/lineHeight="(\d+)"/);
    if (lhMatch) lineHeight = parseInt(lhMatch[1], 10) || 23;
    var re = /<char\s+([^>]+)\/>/g;
    var m;
    while ((m = re.exec(xmlText)) !== null) {
      var attrs = m[1];
      function num(k) {
        var am = attrs.match(new RegExp(k + '="(-?\\d+)"'));
        return am ? parseInt(am[1], 10) : 0;
      }
      var id = num("id");
      glyphMap[id] = {
        x: num("x"),
        y: num("y"),
        w: num("width"),
        h: num("height"),
        xo: num("xoffset"),
        yo: num("yoffset"),
        xa: num("xadvance")
      };
    }
  }

  function renderDataUrl(text, opts) {
    opts = opts || {};
    var str = String(text == null ? "" : text).toUpperCase();
    var color = opts.color || "#ffffff";
    var shadow = opts.shadow !== false;
    var shadowColor = opts.shadowColor || "#000000";
    var outline = !!opts.outline;
    var letterSpacing = typeof opts.letterSpacing === "number" ? opts.letterSpacing : 1;

    var key = str + "|" + color + "|" + (shadow ? shadowColor : "0") + "|" + (outline ? "1" : "0") + "|" + letterSpacing;
    if (dataUrlCache[key]) return dataUrlCache[key];

    var totalW = 0;
    var maxH = 19;
    var glyphs = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      var g = glyphMap[code] || glyphMap[32];
      if (!g) continue;
      glyphs.push(g);
      totalW += (g.xa || g.w || 7) + (i < str.length - 1 ? letterSpacing : 0);
      if (g.yo + g.h > maxH) maxH = g.yo + g.h;
    }
    if (totalW <= 0) totalW = 1;

    var padL = outline ? 1 : 0;
    var padT = outline ? 1 : 0;
    var padR = (outline ? 1 : 0) + (shadow ? 1 : 0);
    var padB = (outline ? 1 : 0) + (shadow ? 2 : 0);

    var cw = totalW + padL + padR;
    var ch = maxH + padT + padB;

    // 1. Draw raw white glyphs onto offscreen mask
    var mask = document.createElement("canvas");
    mask.width = totalW;
    mask.height = maxH;
    var mctx = mask.getContext("2d");
    mctx.imageSmoothingEnabled = false;
    var curX = 0;
    for (var j = 0; j < glyphs.length; j++) {
      var gl = glyphs[j];
      if (gl.w > 0 && gl.h > 0) {
        mctx.drawImage(fontImg, gl.x, gl.y, gl.w, gl.h, curX + gl.xo, gl.yo, gl.w, gl.h);
      }
      curX += (gl.xa || gl.w || 7) + letterSpacing;
    }

    function tintMask(fillStyle) {
      var tc = document.createElement("canvas");
      tc.width = totalW;
      tc.height = maxH;
      var tctx = tc.getContext("2d");
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(mask, 0, 0);
      tctx.globalCompositeOperation = "source-in";
      tctx.fillStyle = fillStyle;
      tctx.fillRect(0, 0, totalW, maxH);
      return tc;
    }

    var out = document.createElement("canvas");
    out.width = cw;
    out.height = ch;
    var octx = out.getContext("2d");
    octx.imageSmoothingEnabled = false;

    if (outline || shadow) {
      var dark = tintMask(shadowColor);
      if (outline) {
        octx.drawImage(dark, padL - 1, padT);
        octx.drawImage(dark, padL + 1, padT);
        octx.drawImage(dark, padL, padT - 1);
        octx.drawImage(dark, padL, padT + 1);
      }
      if (shadow) {
        octx.drawImage(dark, padL + 1, padT + 1);
        octx.drawImage(dark, padL + 1, padT + 2);
      }
    }

    var colored = tintMask(color);
    octx.drawImage(colored, padL, padT);

    var result = { url: out.toDataURL("image/png"), width: cw, height: ch };
    dataUrlCache[key] = result;
    return result;
  }

  function applyToContainer(el, text, opts) {
    if (!el) return;
    opts = opts || {};
    var scale = opts.scale || 1;
    el.setAttribute("data-px-text", String(text || ""));
    loadFont(function () {
      var res = renderDataUrl(text, opts);
      var img = el.querySelector("img.px-font-img");
      if (!img) {
        el.innerHTML = "";
        img = document.createElement("img");
        img.className = "px-font-img";
        img.alt = String(text || "");
        el.appendChild(img);
      }
      img.src = res.url;
      img.alt = String(text || "");
      img.style.width = Math.round(res.width * scale) + "px";
      img.style.height = Math.round(res.height * scale) + "px";
    });
  }

  // Kick off font load immediately
  loadFont(function () {});

  window.BSMMA_FONT = {
    load: loadFont,
    render: applyToContainer
  };

  // Compatibility bridge for ported broadcast overlays (Tale of the Tape, Post-Fight Stats & Career Mode)
  window.hydratePixelTexts = function (root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll ? scope.querySelectorAll(".px-txt, .px-text, [data-px-text], [data-text]") : [];
    nodes.forEach(function (node) {
      var txt = node.getAttribute("data-text") || node.getAttribute("data-px-text") || node.textContent || "";
      txt = String(txt).trim();
      if (!txt) return;
      var fontId = node.getAttribute("data-font") || "80";
      var color = node.getAttribute("data-color") || node.getAttribute("data-px-color") || "#ffffff";
      var sz = Number(node.getAttribute("data-scale") || node.getAttribute("data-px-scale") || 0.85);
      // Stencyl font-140 was ~2.6x larger per glyph than font-80, so scale up font-140 labels cleanly
      if (fontId === "140") sz = sz * 2.55;
      if (sz < 0.62) sz = 0.62;
      applyToContainer(node, txt, { color: color, scale: sz, outline: false, shadow: true, letterSpacing: 1 });
    });
  };
})();
