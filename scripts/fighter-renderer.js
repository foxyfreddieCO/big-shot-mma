/*
 * Big Shot MMA — Crisp Unpacked Pixel-Art Fighter Face-Off Renderer
 * Assembles bold, close-up fighting guard face-off sprites directly from unpacked
 * assets/fighters/<folder>/player1/ and player2/ PNGs with zero blur.
 */
(function () {
  "use strict";

  var imageCache = Object.create(null);
  var imageInFlight = Object.create(null);
  var compositeCache = Object.create(null);

  function loadImg(url, cb) {
    if (!url) { cb(null); return; }
    var cached = imageCache[url];
    if (cached && cached.complete && cached.naturalWidth > 0) {
      cb(cached);
      return;
    }
    if (imageInFlight[url]) {
      imageInFlight[url].push(cb);
      return;
    }
    imageInFlight[url] = [cb];
    var im = new Image();
    im.decoding = "async";
    im.onload = function () {
      imageCache[url] = im;
      var q = imageInFlight[url] || [];
      delete imageInFlight[url];
      for (var i = 0; i < q.length; i++) q[i](im);
    };
    im.onerror = function () {
      var q = imageInFlight[url] || [];
      delete imageInFlight[url];
      for (var i = 0; i < q.length; i++) q[i](null);
    };
    im.src = url;
  }

  function extractCleanHead(img, mirrorX) {
    if (!img || !img.naturalWidth) return null;
    var w = img.naturalWidth, h = img.naturalHeight;
    var fw = w >= 120 ? Math.floor(w / 2) : w;
    var fh = h >= 110 ? Math.floor(h / 2) : h;
    var c = document.createElement("canvas");
    c.width = fw;
    c.height = fh;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    if (mirrorX) {
      ctx.translate(fw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img, 0, 0, fw, fh, 0, 0, fw, fh);
    return c;
  }

  function findCafEntryById(id) {
    var cf = window.__CUSTOM_FIGHTERS__;
    var list = (cf && Array.isArray(cf.custom)) ? cf.custom : ((cf && Array.isArray(cf.roster)) ? cf.roster : []);
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].id) === Number(id)) return list[i];
    }
    return null;
  }

  function renderFighterFaceOff(imgEl, fighter, isP1, onReady) {
    if (!fighter) return;
    var reqId = 0;
    if (imgEl) {
      reqId = (imgEl.__bsmmaRenderReq = (imgEl.__bsmmaRenderReq || 0) + 1);
    }
    function finishWithSrc(url) {
      if (imgEl) {
        if (imgEl.__bsmmaRenderReq !== reqId) return;
        imgEl.style.imageRendering = "pixelated";
        imgEl.src = url;
      }
      if (typeof onReady === "function") onReady(url);
    }
    // Direct support for CAF custom fighters (compiled faceOffP1 / faceOffP2 sprites!)
    var cafFace = isP1
      ? (fighter.faceOffP1 || (fighter.assets && fighter.assets.faceOffP1))
      : (fighter.faceOffP2 || (fighter.assets && fighter.assets.faceOffP2));
    if (!cafFace && Number(fighter.p1EngineId || fighter.id) >= 900) {
      var found = findCafEntryById(fighter.p1EngineId || fighter.id);
      if (found) {
        cafFace = isP1
          ? (found.faceOffP1 || (found.assets && found.assets.faceOffP1))
          : (found.faceOffP2 || (found.assets && found.assets.faceOffP2));
      }
    }
    if (cafFace) {
      finishWithSrc(cafFace);
      return;
    }
    if (!fighter.sprites) {
      if (typeof onReady === "function") onReady(null);
      return;
    }
    var sideKey = isP1 ? "player1" : "player2";
    var offs = fighter.limbOffsets || {};
    var bScale = fighter.bodyScale || { x: 1, y: 1 };
    var gear = (isP1 && window.__STORY_ACTIVE_GEAR__ && Number(window.__STORY_ACTIVE_GEAR__.fighterId) === Number(fighter.p1EngineId))
      ? window.__STORY_ACTIVE_GEAR__ : null;
    var sStyle = gear ? Number(gear.shortsStyle || 0) : 0;
    var gStyle = gear ? Number(gear.glovesStyle || 0) : 0;
    var cacheKey = "v8:" + fighter.id + ":" + sideKey + ":" + JSON.stringify(offs) + ":" + JSON.stringify(bScale) + ":s" + sStyle + ":g" + gStyle;
    if (compositeCache[cacheKey]) {
      finishWithSrc(compositeCache[cacheKey]);
      return;
    }

    var sp = fighter.sprites[sideKey] || {};
    var keys = ["head", "torso", "front_upper_arm", "front_forearm", "back_upper_arm", "back_forearm", "front_shin", "back_shin"];
    var extraMap = {};
    if (sStyle > 0) extraMap.story_shorts = "./assets/UI/sprite-174-" + sStyle + ".png";
    if (gStyle > 0) extraMap.story_gloves = "./assets/misc/sprite-243-" + gStyle + ".png";
    var allKeys = keys.concat(Object.keys(extraMap));
    var loaded = {};
    var remaining = allKeys.length;

    allKeys.forEach(function (k) {
      var p = extraMap[k] || sp[k];
      var rel = p ? ((p.indexOf("data:") === 0 || p.indexOf("./") === 0) ? p : ("./" + p)) : null;
      loadImg(rel, function (im) {
        loaded[k] = im;
        remaining--;
        if (remaining <= 0) assemble();
      });
    });

    function assemble() {
      if (imgEl && imgEl.__bsmmaRenderReq !== reqId) return;
      if (!loaded.torso || !loaded.head) {
        if (fighter.portrait) finishWithSrc("./" + fighter.portrait);
        else if (typeof onReady === "function") onReady(null);
        return;
      }

      var headC = extractCleanHead(loaded.head, false);
      // Crop cleanly at lower-thigh/knee so both complete legs emerge smoothly from shorts
      var W = 260, H = 220;
      var c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      var sx = Math.max(0.65, Math.min(1.45, Number(bScale.x || 1)));
      var sy = Math.max(0.75, Math.min(1.35, Number(bScale.y || 1)));
      var dir = isP1 ? 1 : -1;

      function getOff(partKey) {
        var o = offs[partKey] || {};
        return {
          dx: (Number(o.dx) || 0) * dir,
          dy: Number(o.dy) || 0,
          sc: Math.max(0.5, Math.min(1.6, Number(o.scale || 1)))
        };
      }

      function drawPart(part, x, y, partKey) {
        if (!part) return;
        var o = getOff(partKey);
        var pw = part.width || part.naturalWidth || 0;
        var ph = part.height || part.naturalHeight || 0;
        var cx = x + o.dx + pw / 2;
        var cy = y + o.dy + ph / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(o.sc, o.sc);
        ctx.drawImage(part, -pw / 2, -ph / 2);
        ctx.restore();
      }

      function drawRot(part, pivotX, pivotY, anchorX, anchorY, deg, partKey, gloveOverlay) {
        if (!part) return;
        var o = getOff(partKey);
        ctx.save();
        ctx.translate(pivotX + o.dx, pivotY + o.dy);
        ctx.rotate(deg * Math.PI / 180);
        ctx.scale(o.sc, o.sc);
        ctx.drawImage(part, -anchorX, -anchorY);
        if (gloveOverlay) {
          ctx.drawImage(gloveOverlay, 39 - anchorX, -anchorY);
        }
        ctx.restore();
      }

      // Apply overall body build scaling (skinny / heavy / tall / short) around fighter center
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(sx, sy);
      ctx.translate(-W / 2, -H / 2);

      var tx = isP1 ? 52 : 108;
      var ty = 62;

      if (isP1) {
        drawPart(loaded.back_shin,  tx + 48, ty + 100, "back_shin");
        drawPart(loaded.front_shin, tx + 20, ty + 100, "front_shin");
        drawRot(loaded.back_upper_arm, tx + 68, ty + 32, 56, 12, -26, "back_upper_arm");
        drawRot(loaded.back_forearm,   tx + 90, ty + 62, 15, 14, -30, "back_forearm", loaded.story_gloves);
        drawPart(loaded.torso, tx, ty, "torso");
        if (loaded.story_shorts) drawPart(loaded.story_shorts, tx + 29, ty + 64, "torso");
        if (headC) drawPart(headC, tx + 21, ty - 34, "head");
        drawRot(loaded.front_upper_arm, tx + 44, ty + 34, 57, 12, -10, "front_upper_arm");
        drawRot(loaded.front_forearm,   tx + 54, ty + 70, 15, 14, -26, "front_forearm", loaded.story_gloves);
      } else {
        drawPart(loaded.back_shin,  tx + 12, ty + 100, "back_shin");
        drawPart(loaded.front_shin, tx + 40, ty + 100, "front_shin");
        drawRot(loaded.back_upper_arm, tx + 32, ty + 32, 64, 12, 26, "back_upper_arm");
        drawRot(loaded.back_forearm,   tx + 10, ty + 62, 64, 14, 30, "back_forearm");
        drawPart(loaded.torso, tx, ty, "torso");
        if (headC) drawPart(headC, tx - 1, ty - 34, "head");
        drawRot(loaded.front_upper_arm, tx + 56, ty + 34, 63, 12, 10, "front_upper_arm");
        drawRot(loaded.front_forearm,   tx + 46, ty + 70, 64, 14, 26, "front_forearm");
      }
      ctx.restore();

      // Tight-crop transparent margins
      try {
        var idata = ctx.getImageData(0, 0, W, H).data;
        var minX = W, minY = H, maxX = 0, maxY = 0;
        for (var py = 0; py < H; py++) {
          for (var px = 0; px < W; px++) {
            if (idata[(py * W + px) * 4 + 3] > 20) {
              if (px < minX) minX = px;
              if (px > maxX) maxX = px;
              if (py < minY) minY = py;
              if (py > maxY) maxY = py;
            }
          }
        }
        if (maxX > minX && maxY > minY) {
          var pad = 2;
          var x0 = Math.max(0, minX - pad);
          var y0 = Math.max(0, minY - pad);
          var cw = Math.min(W - x0, (maxX - minX + 1) + pad * 2);
          var ch = Math.min(H - y0, (maxY - minY + 1) + pad * 2);
          var out = document.createElement("canvas");
          out.width = cw;
          out.height = ch;
          var octx = out.getContext("2d");
          octx.imageSmoothingEnabled = false;
          octx.drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
          var url = out.toDataURL("image/png");
          compositeCache[cacheKey] = url;
          finishWithSrc(url);
          return;
        }
      } catch (e) {}

      var fallbackUrl = c.toDataURL("image/png");
      compositeCache[cacheKey] = fallbackUrl;
      finishWithSrc(fallbackUrl);
    }
  }

  // Disabled background prewarming so opening Fight Now never saturates the browser's network queue
  // with 128+ limb PNGs ahead of the background and portraits!
  function prewarmFighters() {}

  var limbCache = {};
  function loadFighterLimbs(fighter, isP1, cb) {
    if (!fighter || !fighter.sprites) {
      if (typeof cb === "function") cb(null);
      return;
    }
    var sideKey = isP1 ? "player1" : "player2";
    var cacheKey = "limbs:" + fighter.id + ":" + sideKey;
    if (limbCache[cacheKey]) {
      if (typeof cb === "function") cb(limbCache[cacheKey]);
      return;
    }
    var sp = fighter.sprites[sideKey] || {};
    var keys = ["head", "torso", "front_upper_arm", "front_forearm", "back_upper_arm", "back_forearm", "front_shin", "back_shin"];
    var loaded = {};
    var remaining = keys.length;
    keys.forEach(function (k) {
      var p = sp[k];
      var rel = p ? ((p.indexOf("data:") === 0 || p.indexOf("./") === 0) ? p : ("./" + p)) : null;
      loadImg(rel, function (im) {
        loaded[k] = im;
        remaining--;
        if (remaining <= 0) {
          if (loaded.head) {
            try { loaded.headClean = extractCleanHead(loaded.head, false); } catch (e) { loaded.headClean = loaded.head; }
          }
          loaded.offs = fighter.limbOffsets || {};
          loaded.bScale = fighter.bodyScale || { x: 1, y: 1 };
          limbCache[cacheKey] = loaded;
          if (typeof cb === "function") cb(loaded);
        }
      });
    });
  }

  window.BSMMA_RENDERER = {
    renderFighterFaceOff: renderFighterFaceOff,
    prewarmFighters: prewarmFighters,
    loadFighterLimbs: loadFighterLimbs
  };
})();
