/*
 * Big Shot MMA Engine v2 — Native 16:9 (640x360) Pixel-Art Canvas 2D Renderer.
 *
 * Zero black bars, zero blurred ambient sidebars, crisp nearest-neighbor pixel art.
 * Reads ONLY sim state + data schemas (rig.js, animations.js, hud-layout.js) and asset images.
 * Supports: custom fighter heights, per-limb offsets, orthodox/southpaw stances, boxing gloves,
 * 4-stage facial damage, hit sparks/shockwaves, arched 16-bit callout sprites, 16-bit circular
 * submission wheel, and UFC 5 broadcast HUD.
 */
(function (root) {
  "use strict";
  var NS = root.BSMMA_ENGINE;

  var W = 640, H = 360;
  var HUD_SCALE = 2; // 1280x720 crisp 16-bit pixel-art display canvas (exact 2x of 640x360 world + 1:1 native 16-bit bitmap font HUD!)
  var imgCache = {};
  var subWheelBuf = null, subWheelCtx = null;
  var bmpTextCache = {};
  var bmpTextCacheCount = 0;

  function resolveUrl(rel) {
    if (!rel) return null;
    if (rel.indexOf("data:") === 0) return rel;
    var clean = rel.replace(/^\.\//, "");
    if (typeof window !== "undefined" && window.__FILE_ASSETS__ && window.__FILE_ASSETS__[clean]) {
      return window.__FILE_ASSETS__[clean];
    }
    return "./" + clean;
  }

  function getImg(rel) {
    if (!rel) return null;
    if (imgCache[rel]) return imgCache[rel];
    var im = new Image();
    im.src = resolveUrl(rel);
    imgCache[rel] = im;
    return im;
  }

  function isReady(im) {
    if (!im) return false;
    var lw = im.naturalWidth || im.width || 0;
    var lh = im.naturalHeight || im.height || 0;
    if (!lw || !lh) return false;
    if (im.tagName === "IMG" && !im.complete) return false;
    return true;
  }

  var CALLOUT_FILES = {
    "HEAD KICK!": "assets/effects/callout_headkick.png",
    "LOW KICK!": "assets/effects/callout_lowkick.png",
    "LEG CHOP!": "assets/effects/callout_legchop.png",
    "LEG HURT!": "assets/effects/callout_leghurt.png",
    "ROCKED!": "assets/effects/callout_rocked.png",
    "CHECKED!": "assets/effects/callout_checked.png",
    "BLOCKED!": "assets/effects/callout_blocked.png",
    "DOWN!": "assets/effects/callout_down.png",
    "COUNTER!": "assets/effects/callout_counter.png",
    "GUARD BROKEN!": "assets/effects/callout_guardbroken.png",
    "TAKEDOWN!": "assets/effects/callout_takedown.png",
    "SPRAWL!": "assets/effects/callout_sprawl.png",
    "SUBMISSION!": "assets/effects/callout_submission.png",
    "SCRAMBLE!": "assets/effects/callout_scramble.png",
    "DENIED!": "assets/effects/callout_denied.png",
    "TKO!": "assets/effects/callout_tko.png",
    "KICKS ONLY!": "assets/effects/callout_kicksonly.png"
  };

  function preloadCallouts() {
    Object.keys(CALLOUT_FILES).forEach(function (k) { getImg(CALLOUT_FILES[k]); });
  }

  function createRenderer(canvas) {
    canvas.width = W * HUD_SCALE;
    canvas.height = H * HUD_SCALE;
    var outCtx = canvas.getContext("2d");

    // Offscreen 640x360 pixel-art world buffer (blitted 3x nearest-neighbor onto 1920x1080 display canvas)
    var worldBuf = document.createElement("canvas");
    worldBuf.width = W;
    worldBuf.height = H;
    var ctx = worldBuf.getContext("2d");
    preloadCallouts();

    var fx = {
      shakeFrames: 0, shakeMag: 0,
      callouts: [],    // { label, x, y, age, dur }
      sparks: [],      // { x, y, color, age, dur, maxR }
      trailHp: [80, 80],
      flashFrames: 0
    };

    function ingestEvents(s) {
      if (!s || !s.events || !s.events.length) return;
      for (var i = 0; i < s.events.length; i++) {
        var ev = s.events[i];
        if (ev.type === "hit") {
          fx.shakeFrames = ev.power ? 11 : 6;
          fx.shakeMag = ev.power ? 5 : 2.5;
          fx.sparks.push({ x: ev.x || 320, y: ev.height === "low" ? 260 : 190, color: ev.power ? "#ffee00" : "#ff9900", age: 0, dur: 16, maxR: ev.power ? 34 : 22 });
          if (ev.move === "high_kick") pushCallout("HEAD KICK!", ev.x, 150);
          else if (ev.move === "low_kick") pushCallout("LOW KICK!", ev.x, 225);
        } else if (ev.type === "block") {
          fx.sparks.push({ x: ev.x || 320, y: 195, color: "#38bdf8", age: 0, dur: 12, maxR: 20 });
          if (ev.move === "high_kick" || ev.move === "low_kick") pushCallout(ev.move === "low_kick" ? "CHECKED!" : "BLOCKED!", ev.x, 165);
        } else if (ev.type === "guard_break") {
          fx.shakeFrames = 14; fx.shakeMag = 6;
          pushCallout("GUARD BROKEN!", s.f[ev.who].x, 145);
        } else if (ev.type === "rocked") {
          fx.shakeFrames = 12; fx.shakeMag = 5;
          pushCallout("ROCKED!", s.f[ev.who].x, 130);
        } else if (ev.type === "knockdown") {
          fx.shakeFrames = 18; fx.shakeMag = 7; fx.flashFrames = 5;
          pushCallout("DOWN!", s.f[ev.who].x, 145);
        } else if (ev.type === "callout" && ev.label) {
          pushCallout(ev.label, ev.x || 320, 145);
        }
      }
    }

    function pushCallout(label, x, y) {
      fx.callouts.push({ label: String(label).toUpperCase(), x: x, y: y, age: 0, dur: 66 });
      if (fx.callouts.length > 6) fx.callouts.shift();
    }

    function drawVenue(venueObj, isBoxing) {
      var bg = venueObj && venueObj.background ? getImg(venueObj.background) : getImg("assets/backgrounds/sprite-93-1.png");
      var ring = isBoxing ? getImg("assets/venues/boxing/ring.png") : (venueObj && venueObj.ring ? getImg(venueObj.ring) : getImg("assets/venues/sprite-5-2.png"));
      ctx.fillStyle = "#080b12";
      ctx.fillRect(0, 0, W, H);
      if (isReady(bg)) ctx.drawImage(bg, 0, 0, W, 272);
      if (isReady(ring)) ctx.drawImage(ring, 0, 152, W, 208);
    }

    function drawHeadFrame(headImg, dmgFrac, x, y, ax, ay, deg, sc) {
      if (!isReady(headImg)) return;
      var iw = headImg.naturalWidth || headImg.width;
      var ih = headImg.naturalHeight || headImg.height;
      var isSheet = (iw >= 120 && ih >= 110);
      var fw = isSheet ? Math.floor(iw / 2) : iw;
      var fh = isSheet ? Math.floor(ih / 2) : ih;
      var stage = dmgFrac > 0.72 ? 3 : (dmgFrac > 0.45 ? 2 : (dmgFrac > 0.2 ? 1 : 0));
      var sx = isSheet ? (stage % 2) * fw : 0;
      var sy = isSheet ? Math.floor(stage / 2) * fh : 0;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((deg || 0) * Math.PI / 180);
      if (sc && sc !== 1) ctx.scale(sc, sc);
      ctx.drawImage(headImg, sx, sy, fw, fh, -ax, -ay, fw, fh);
      ctx.restore();
    }

    function drawLimb(img, px, py, ax, ay, deg, scX, scY, gloveOverlay) {
      if (!isReady(img)) return;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((deg || 0) * Math.PI / 180);
      if ((scX && scX !== 1) || (scY && scY !== 1)) ctx.scale(scX || 1, scY || 1);
      ctx.drawImage(img, -ax, -ay);
      if (gloveOverlay && isReady(gloveOverlay)) ctx.drawImage(gloveOverlay, -ax, -ay);
      ctx.restore();
    }

    function drawFighter(s, idx, rigAsset, opts) {
      var f = s.f[idx];
      var pose = NS.animator.poseForFighter(s, idx);
      var g = s.grp;
      var dir = f.facing; // +1 right, -1 left
      var isRight = (dir === 1);
      var layout = isRight ? NS.rig.layout.right : NS.rig.layout.left;
      var stance = NS.rig.stances[f.stance] || NS.rig.stances.orthodox;
      var sc = NS.rig.shared.worldScale * (f.heightScale || 1.0);
      var groundY = s.cfg.stage.groundY;

      var worldX = f.x + (pose["root.x"] || 0) * dir;
      var worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0);
      if (g && g.phase !== "idle") {
        var amTop = (g.attacker === idx);
        var gDir = s.f[g.attacker].facing;
        if (s.phase === "over" && s.result && s.result.winner >= 0) {
          var isWin = (idx === s.result.winner);
          var wp = Math.min(1, s.phaseFrame / 22);
          worldX = isWin ? (g.midX - (24 + 48 * wp) * gDir) : (g.midX + 26 * gDir);
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0);
        } else if (g.phase === "follow_mount") {
          var fp = Math.min(1, g.frame / 26);
          worldX = amTop ? (f.x + (g.midX - 8 * gDir - f.x) * fp) : (g.midX + 8 * gDir);
          var jumpArc = amTop ? (-Math.sin(fp * Math.PI) * 34) : 0;
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0) + jumpArc;
        } else if (g.phase === "slam") {
          // Smoothly glide from takedown/sprawl spacing (-44/+44) into Full Mount (-8/+8)
          var sp = Math.min(1, g.frame / 20);
          var offX = amTop ? (-44 + 36 * sp) : (44 - 36 * sp);
          worldX = g.midX + offX * gDir;
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0);
        } else if (g.phase === "gnp") {
          // Accurate Full Mount: top fighter sits directly over bottom fighter's chest/hips!
          worldX = g.midX + (amTop ? -8 : 8) * gDir;
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0);
        } else if (g.phase === "sub" || g.phase === "sub_deny") {
          // Accurate Submission Lock: attacker tightly wrapped on opponent's neck/arm!
          worldX = g.midX + (amTop ? -14 : 10) * gDir;
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0);
        } else {
          // Double-leg shoot vs sprawl: clean 88px separation so fighters NEVER overlap!
          worldX = g.midX + (amTop ? -44 : 44) * gDir;
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0);
        }
      }

      // Keep knocked-down / unconscious fighters safely inside the octagon cage walls (no fence overlap!)
      var isLyingFlat = (f.state === "down" || f.state === "ko" || (s.phase === "over" && s.result && s.result.winner >= 0 && idx !== s.result.winner && s.result.method !== "DECISION"));
      if (isLyingFlat) {
        worldX = Math.max(134, Math.min(W - 134, worldX));
      }

      // Ground shadow
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.ellipse(worldX, groundY + 4, 34 * sc * 2, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      var limbs = rigAsset && rigAsset.limbs;
      ctx.save();
      ctx.translate(worldX, worldY);
      if (f.blocking || (g && g.phase === "gnp" && g.attacker !== idx && g.bottomBlocking)) {
        ctx.filter = "drop-shadow(0 0 6px rgba(56,189,248,0.85))";
      }

      if (!limbs || !isReady(limbs.torso)) {
        // Fallback face-off image (CAFs or while PNGs load)
        var fb = rigAsset && rigAsset.fallbackImg;
        if (isReady(fb)) {
          var fh = 210 * (f.heightScale || 1.0);
          var fw = fh * (fb.naturalWidth / fb.naturalHeight);
          ctx.rotate(((pose["root.rot"] || 0) + (pose.torso || 0)) * dir * Math.PI / 180);
          ctx.drawImage(fb, -fw * 0.5, -fh * 0.78, fw, fh);
        }
        ctx.restore();
        return;
      }

      var bScale = limbs.bScale || { x: 1, y: 1 };
      ctx.scale(Math.max(0.75, Math.min(1.35, bScale.x || 1)) * sc, Math.max(0.75, Math.min(1.35, bScale.y || 1)) * sc);
      ctx.rotate(((pose["root.rot"] || 0) + (pose.torso || 0)) * dir * Math.PI / 180);

      var offs = limbs.offs || {};
      function getOff(k) {
        var o = offs[k] || {};
        return { dx: (Number(o.dx) || 0) * dir, dy: Number(o.dy) || 0, sc: Math.max(0.5, Math.min(1.6, Number(o.scale || 1))) };
      }

      var tw = limbs.torso.naturalWidth || 100;
      var th = limbs.torso.naturalHeight || 150;
      var tx = -tw * 0.5, ty = -th * 0.78;
      var useGloves = !!(opts && (opts.boxingMode || opts.kickboxingMode));
      var gFront = useGloves ? getImg(isRight ? "assets/effects/boxing_glove_p1_front.png" : "assets/effects/boxing_glove_p2_front.png") : null;
      var gBack = useGloves ? getImg(isRight ? "assets/effects/boxing_glove_p1_back.png" : "assets/effects/boxing_glove_p2_back.png") : null;

      function drawArmSlot(slotName) {
        var set = stance[slotName]; // "front" | "back" (swapped in southpaw!)
        var L = layout[slotName];
        var upKey = set + "_upper_arm", foKey = set + "_forearm";
        var uo = getOff(upKey), fo = getOff(foKey);
        var dUp = (pose[slotName + ".up"] || 0) * dir;
        var dFo = (pose[slotName + ".fo"] || 0) * dir;
        var rad = (dUp * Math.PI) / 180;
        var shX = tx + L.shoulder[0] + uo.dx, shY = ty + L.shoulder[1] + uo.dy;
        var elbX = shX + (L.elbow[0] * Math.cos(rad) - L.elbow[1] * Math.sin(rad));
        var elbY = shY + (L.elbow[0] * Math.sin(rad) + L.elbow[1] * Math.cos(rad));
        drawLimb(limbs[upKey], shX, shY, L.upAnchor[0], L.upAnchor[1], L.upRest + dUp, uo.sc, uo.sc, null);
        drawLimb(limbs[foKey], elbX, elbY, L.foAnchor[0], L.foAnchor[1], L.foRest + dUp + dFo, fo.sc, fo.sc, set === "front" ? gFront : gBack);
      }

      function drawLegSlot(slotName) {
        var set = stance[slotName]; // "front" | "back" (swapped in southpaw!)
        var L = layout[slotName];
        var shinKey = set + "_shin";
        var lo = getOff(shinKey);
        var rot = (pose[slotName + ".rot"] || 0) * dir;
        var len = pose[slotName + ".len"] || 1;
        drawLimb(limbs[shinKey], tx + L.pivot[0] + lo.dx + (pose[slotName + ".x"] || 0) * dir, ty + L.pivot[1] + lo.dy + (pose[slotName + ".y"] || 0),
          L.anchor[0], L.anchor[1], rot, lo.sc, lo.sc * len, null);
      }

      var dmgFrac = 1 - (f.hp / Math.max(1, f.maxHp));
      // Keep back-side limbs behind torso and front-side limbs in front in BOTH orthodox & southpaw!
      var order = (f.stance === "southpaw")
        ? ["lead_leg", "rear_leg", "rear_arm", "torso", "head", "lead_arm"]
        : NS.rig.drawOrder;
      for (var oi = 0; oi < order.length; oi++) {
        var part = order[oi];
        if (part === "rear_leg" || part === "lead_leg") drawLegSlot(part);
        else if (part === "lead_arm" || part === "rear_arm") drawArmSlot(part);
        else if (part === "torso") {
          var to = getOff("torso");
          ctx.drawImage(limbs.torso, tx + to.dx, ty + to.dy);
        } else if (part === "head") {
          var ho = getOff("head");
          var hImg = limbs.head;
          var iw = hImg ? (hImg.naturalWidth || hImg.width || 80) : 80;
          var ih = hImg ? (hImg.naturalHeight || hImg.height || 71) : 71;
          var fw = iw >= 120 ? Math.floor(iw / 2) : iw;
          var fh = ih >= 110 ? Math.floor(ih / 2) : ih;
          var hl = layout.head;
          drawHeadFrame(hImg, dmgFrac, tx + hl.base[0] + fw * hl.anchorFrac[0] + ho.dx, ty + hl.base[1] + fh * hl.anchorFrac[1] + ho.dy,
            fw * hl.anchorFrac[0], fh * hl.anchorFrac[1], (pose.head || 0) * dir, ho.sc);
        }
      }
      ctx.restore();

      // Rocked stars above head
      if (f.rocked > 0) {
        ctx.save();
        for (var si = 0; si < 3; si++) {
          var a = (s.frame * 0.14) + si * 2.094;
          var sx = worldX + Math.cos(a) * 18;
          var sy = worldY - 82 * (f.heightScale || 1) + Math.sin(a) * 5;
          ctx.fillStyle = "#ffee00";
          ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 2, 4, 4);
        }
        ctx.restore();
      }
    }

    // ==================== 16-BIT PIXEL-ART ROUNDED PILL & BITMAP FONT HUD ====================
    var font80Img = getImg("assets/UI/font-80.png");
    var font143Img = getImg("assets/UI/font-143.png");

    // Pre-compute pixel-stepped corner inset table for a given radius r on a 2px 16-bit pixel grid
    var PX = 2;
    function cornerInsets(r) {
      var steps = Math.max(0, Math.floor(r / PX));
      var arr = [];
      for (var i = 0; i < steps; i++) {
        var dy = (steps - i - 0.5) * PX;
        var dx = r - Math.sqrt(Math.max(0, r * r - dy * dy));
        arr.push(Math.round(dx / PX) * PX);
      }
      return arr;
    }

    // Fill a crisp, non-antialiased 16-bit rounded pill using horizontal 2px scanlines
    function fillPixelPill(c, x, y, w, h, r, color) {
      x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
      r = Math.min(r, Math.floor(w / 2), Math.floor(h / 2));
      var ins = cornerInsets(r);
      var capH = ins.length * PX;
      c.fillStyle = color;
      for (var i = 0; i < ins.length; i++) {
        var inset = ins[i];
        var rw = w - inset * 2;
        if (rw > 0) {
          c.fillRect(x + inset, y + i * PX, rw, PX);
          c.fillRect(x + inset, y + h - (i + 1) * PX, rw, PX);
        }
      }
      var midH = h - capH * 2;
      if (midH > 0) c.fillRect(x, y + capH, w, midH);
    }

    // Orthogonal stepped clip path matching fillPixelPill (zero anti-aliased edge bleed)
    function clipPixelPill(c, x, y, w, h, r) {
      x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
      r = Math.min(r, Math.floor(w / 2), Math.floor(h / 2));
      var ins = cornerInsets(r);
      var n = ins.length;
      c.beginPath();
      if (n === 0) {
        c.rect(x, y, w, h);
        c.clip();
        return;
      }
      // Top-left to top-right
      c.moveTo(x + ins[0], y);
      c.lineTo(x + w - ins[0], y);
      for (var i = 0; i < n; i++) {
        var nextIn = (i + 1 < n) ? ins[i + 1] : 0;
        c.lineTo(x + w - ins[i], y + (i + 1) * PX);
        c.lineTo(x + w - nextIn, y + (i + 1) * PX);
      }
      // Right edge down to bottom cap
      c.lineTo(x + w, y + h - n * PX);
      for (var j = n - 1; j >= 0; j--) {
        var botY = y + h - (j + 1) * PX;
        c.lineTo(x + w - ins[j], botY);
        c.lineTo(x + w - ins[j], botY + PX);
      }
      // Bottom edge to bottom-left
      c.lineTo(x + ins[0], y + h);
      for (var k = 0; k < n; k++) {
        var by = y + h - (k + 1) * PX;
        var nextL = (k + 1 < n) ? ins[k + 1] : 0;
        c.lineTo(x + ins[k], by);
        c.lineTo(x + nextL, by);
      }
      // Left edge up to top cap
      c.lineTo(x, y + n * PX);
      for (var m = n - 1; m >= 0; m--) {
        var ty = y + (m + 1) * PX;
        c.lineTo(x + ins[m], ty);
        c.lineTo(x + ins[m], ty - PX);
      }
      c.closePath();
      c.clip();
    }

    function drawPixelPillFrame(c, x, y, w, h, r, rimCol, bgCol) {
      fillPixelPill(c, x, y, w, h, r, "#000000");
      fillPixelPill(c, x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2), rimCol || "#5b677a");
      fillPixelPill(c, x + 4, y + 4, w - 8, h - 8, Math.max(2, r - 4), bgCol || "#0b101a");
    }

    // Authentic 16-bit Bitmap Font Renderer using assets/UI/font-80.png & font-143.png
    function renderBitmapLabel(fontId, text, fillCol, outlinePx) {
      var str = String(text == null ? "" : text).toUpperCase();
      var key = fontId + "|" + str + "|" + fillCol + "|" + outlinePx;
      if (bmpTextCache[key]) return bmpTextCache[key];

      var fImg = (fontId === "143") ? font143Img : font80Img;
      var fData = (typeof window !== "undefined" && window.GAME_FONTS) ? window.GAME_FONTS[fontId] : null;
      if (!fData || !isReady(fImg)) return null;

      var glyphs = fData.glyphs;
      var spacing = (fontId === "143") ? 1 : 1;
      var totalW = 0, minY = 999, maxY = 0;
      var list = [];
      for (var i = 0; i < str.length; i++) {
        var code = str.charCodeAt(i);
        var g = glyphs[code] || glyphs[32];
        if (!g) continue;
        list.push(g);
        totalW += (g[6] || g[2] || 6) + (i < str.length - 1 ? spacing : 0);
        if (g[3] > 0) {
          if (g[5] < minY) minY = g[5];
          if (g[5] + g[3] > maxY) maxY = g[5] + g[3];
        }
      }
      if (totalW <= 0) totalW = 1;
      if (minY > maxY) { minY = 0; maxY = 12; }
      var rawH = Math.max(8, maxY - minY);

      var mask = document.createElement("canvas");
      mask.width = totalW; mask.height = rawH;
      var mc = mask.getContext("2d");
      mc.imageSmoothingEnabled = false;
      var cx = 0;
      for (var j = 0; j < list.length; j++) {
        var gl = list[j];
        if (gl[2] > 0 && gl[3] > 0) {
          mc.drawImage(fImg, gl[0], gl[1], gl[2], gl[3], cx + gl[4], gl[5] - minY, gl[2], gl[3]);
        }
        cx += (gl[6] || gl[2] || 6) + spacing;
      }

      function tint(col) {
        var tc = document.createElement("canvas");
        tc.width = totalW; tc.height = rawH;
        var tctx = tc.getContext("2d");
        tctx.imageSmoothingEnabled = false;
        tctx.drawImage(mask, 0, 0);
        tctx.globalCompositeOperation = "source-in";
        tctx.fillStyle = col;
        tctx.fillRect(0, 0, totalW, rawH);
        return tc;
      }

      var pad = outlinePx || 1;
      var out = document.createElement("canvas");
      out.width = totalW + pad * 2;
      out.height = rawH + pad * 2 + 1;
      var oc = out.getContext("2d");
      oc.imageSmoothingEnabled = false;

      var black = tint("#000000");
      var main = tint(fillCol || "#ffffff");
      // Crisp 8-way pixel outline + 1px drop shadow
      for (var ox = -pad; ox <= pad; ox++) {
        for (var oy = -pad; oy <= pad; oy++) {
          if (ox === 0 && oy === 0) continue;
          oc.drawImage(black, pad + ox, pad + oy);
        }
      }
      oc.drawImage(black, pad, pad + pad + 1);
      oc.drawImage(main, pad, pad);

      if (bmpTextCacheCount > 240) { bmpTextCache = {}; bmpTextCacheCount = 0; }
      bmpTextCache[key] = out;
      bmpTextCacheCount++;
      return out;
    }

    function drawBitmapText(c, fontId, text, x, y, scale, align, fillCol, outlinePx) {
      var bmp = renderBitmapLabel(fontId, text, fillCol || "#ffffff", outlinePx != null ? outlinePx : 1);
      if (bmp) {
        var dw = bmp.width * scale;
        var dh = bmp.height * scale;
        var dx = Math.round(align === "center" ? (x - dw * 0.5) : (align === "right" ? (x - dw) : x));
        var dy = Math.round(y - dh * 0.5);
        c.imageSmoothingEnabled = false;
        c.drawImage(bmp, dx, dy, dw, dh);
      } else {
        // Fallback while font atlas loads
        var pxSz = (fontId === "143" ? 12 : 18) * scale;
        c.font = "900 " + pxSz + "px monospace";
        c.textAlign = align || "left";
        c.textBaseline = "middle";
        c.fillStyle = "#000000";
        c.fillText(String(text).toUpperCase(), x + 2, y + 2);
        c.fillStyle = fillCol || "#ffffff";
        c.fillText(String(text).toUpperCase(), x, y);
      }
    }

    function getHudImg(slotKey) {
      var imgs = NS.hudLayout && NS.hudLayout.current && NS.hudLayout.current.images;
      var rel = imgs && imgs[slotKey];
      if (!rel) return null;
      var im = getImg(rel);
      return isReady(im) ? im : null;
    }

    function drawOgHealthBar(c, x, y, w, h, pct, trailPct, isP2, name) {
      pct = Math.max(0, Math.min(1, pct));
      trailPct = Math.max(pct, Math.min(1, trailPct || pct));
      var r = 14; // Crisp 16-bit rounded pill corners (7 logical px)
      var customFrame = getHudImg(isP2 ? "p2HealthFrame" : "p1HealthFrame");
      if (customFrame) {
        c.imageSmoothingEnabled = false;
        c.drawImage(customFrame, x, y, w, h);
      } else {
        drawPixelPillFrame(c, x, y, w, h, r, "#5b677a", "#0b101a");
      }

      var ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 8;
      var ir = Math.max(4, r - 4);

      c.save();
      clipPixelPill(c, ix, iy, iw, ih, ir);

      // Iconic OG corner pip: RED on P1 far-left, BLUE on P2 far-right (flat 16-bit highlight + mid + shade!)
      var pipW = 20;
      var pipX = isP2 ? (ix + iw - pipW) : ix;
      c.fillStyle = isP2 ? "#2563eb" : "#e11d38";
      c.fillRect(pipX, iy, pipW, ih);
      c.fillStyle = isP2 ? "#60a5fa" : "#ff4d6d";
      c.fillRect(pipX, iy, pipW, 8);
      c.fillStyle = isP2 ? "#1e40af" : "#9f1239";
      c.fillRect(pipX, iy + ih - 6, pipW, 6);

      // Crisp 2px black divider
      c.fillStyle = "#000000";
      c.fillRect(isP2 ? (pipX - 2) : (pipX + pipW), iy, 2, ih);

      var tx = isP2 ? ix : (ix + pipW + 2);
      var twFull = iw - pipW - 2;

      var tw = Math.round(twFull * trailPct);
      var fw = Math.round(twFull * pct);
      if (tw > fw) {
        c.fillStyle = "#facc15";
        c.fillRect(isP2 ? (tx + twFull - tw) : tx, iy, tw, ih);
      }
      if (fw > 0) {
        var fx0 = isP2 ? (tx + twFull - fw) : tx;
        var hiC  = pct <= 0.22 ? "#fca5a5" : (pct <= 0.42 ? "#fef08a" : "#4ade80");
        var midC = pct <= 0.22 ? "#ef4444" : (pct <= 0.42 ? "#f59e0b" : "#22c55e");
        var dkC  = pct <= 0.22 ? "#991b1b" : (pct <= 0.42 ? "#b45309" : "#15803d");
        c.fillStyle = midC;
        c.fillRect(fx0, iy, fw, ih);
        c.fillStyle = hiC;
        c.fillRect(fx0, iy, fw, 8);
        c.fillStyle = dkC;
        c.fillRect(fx0, iy + ih - 6, fw, 6);
      }
      c.restore();

      if (name) {
        var labelX = isP2 ? (ix + iw - pipW - 12) : (ix + pipW + 12);
        var labelY = y + h * 0.5;
        drawBitmapText(c, "80", name, labelX, labelY, 1, isP2 ? "right" : "left", "#ffffff", 1);
      }
    }

    function drawMiniPill(c, x, y, w, h, pct, alignRight, hiCol, midCol, darkCol, label, labelCol) {
      pct = Math.max(0, Math.min(1, pct));
      var r = Math.floor(h * 0.5);
      drawPixelPillFrame(c, x, y, w, h, r, "#5b677a", "#0b101a");

      var ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 8;
      var fw = Math.round(iw * pct);
      if (fw > 0 && ih > 0) {
        c.save();
        clipPixelPill(c, ix, iy, iw, ih, Math.max(2, Math.floor(ih * 0.5)));
        var fx0 = alignRight ? (ix + iw - fw) : ix;
        c.fillStyle = midCol;
        c.fillRect(fx0, iy, fw, ih);
        c.fillStyle = hiCol;
        c.fillRect(fx0, iy, fw, Math.max(2, Math.floor(ih * 0.35)));
        c.fillStyle = darkCol;
        c.fillRect(fx0, iy + ih - Math.max(2, Math.floor(ih * 0.25)), fw, Math.max(2, Math.floor(ih * 0.25)));
        c.restore();
      }

      if (label) {
        drawBitmapText(c, "143", label, x + w * 0.5, y + h * 0.5, 1, "center", labelCol || "#ffffff", 1);
      }
    }

    function drawCapsuleBar(c, x, y, w, h, pct, isP2, promptStr) {
      pct = Math.max(0, Math.min(1, pct));
      var r = Math.floor(h * 0.5);
      var capImg = getHudImg("capsuleFrame");
      if (capImg) { c.imageSmoothingEnabled = false; c.drawImage(capImg, x, y, w, h); }
      else drawPixelPillFrame(c, x, y, w, h, r, "#5b677a", "#0b101a");

      var ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 8;
      c.save();
      clipPixelPill(c, ix, iy, iw, ih, Math.max(4, Math.floor(ih * 0.5)));

      var pipW = 24;
      c.fillStyle = isP2 ? "#2563eb" : "#e11d38";
      c.fillRect(ix, iy, pipW, ih);
      c.fillStyle = isP2 ? "#60a5fa" : "#ff4d6d";
      c.fillRect(ix, iy, pipW, 8);
      c.fillStyle = "#000000";
      c.fillRect(ix + pipW, iy, 2, ih);

      var tx = ix + pipW + 2, tw = iw - pipW - 2;
      var fw = Math.round(tw * pct);
      if (fw > 0) {
        c.fillStyle = "#f59e0b";
        c.fillRect(tx, iy, fw, ih);
        c.fillStyle = "#fef08a";
        c.fillRect(tx, iy, fw, 8);
        c.fillStyle = "#b45309";
        c.fillRect(tx, iy + ih - 8, fw, 8);
      }
      c.restore();

      drawBitmapText(c, "80", promptStr, tx + tw * 0.5, y + h * 0.5, 1, "center", "#ffffff", 1);
    }

    function drawSubmissionWheel(c, g, wCfg) {
      // True 16-bit pixel-rasterized ring (48x48 pixel grid, ZERO smooth arc anti-aliasing!)
      var S = 48;
      if (!subWheelBuf || subWheelBuf.width !== S) {
        subWheelBuf = document.createElement("canvas");
        subWheelBuf.width = S; subWheelBuf.height = S;
        subWheelCtx = subWheelBuf.getContext("2d");
      }
      var wc = subWheelCtx;
      wc.imageSmoothingEnabled = false;
      wc.clearRect(0, 0, S, S);

      var cx = S * 0.5, cy = S * 0.5;
      var zDeg = ((g.subZoneDeg % 360) + 360) % 360;
      var zHalf = (g.subZoneSpan || 64) * 0.5;
      var mDeg = ((g.subMarkerDeg % 360) + 360) % 360;
      var mHalf = 21 - 9 * Math.max(0, Math.min(1, g.subEsc / 100));

      function angDiff(a, b) {
        var d = Math.abs(a - b) % 360;
        return d > 180 ? 360 - d : d;
      }

      for (var py = 0; py < S; py++) {
        for (var px = 0; px < S; px++) {
          var dx = (px + 0.5) - cx;
          var dy = (py + 0.5) - cy;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 12.2 || dist > 23.2) continue;

          // Inner dark center fill behind text
          if (dist < 13.8 || dist > 21.4) {
            wc.fillStyle = "#000000";
            wc.fillRect(px, py, 1, 1);
            continue;
          }
          if (dist < 14.8 || dist > 20.4) {
            wc.fillStyle = "#5b677a";
            wc.fillRect(px, py, 1, 1);
            continue;
          }

          var deg = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
          var inMarker = angDiff(deg, mDeg) <= mHalf;
          var inZone = angDiff(deg, zDeg) <= zHalf;

          if (inMarker) {
            wc.fillStyle = dist > 18.6 ? "#fef08a" : (dist < 16.0 ? "#ca8a04" : "#ffee00");
          } else if (inZone) {
            wc.fillStyle = dist > 18.6 ? "#ff4d6d" : (dist < 16.0 ? "#9f1239" : "#e10e2d");
          } else {
            wc.fillStyle = dist > 18.6 ? "#334155" : "#0f172a";
          }
          wc.fillRect(px, py, 1, 1);
        }
      }

      // 4 crisp 16-bit cardinal notch ticks
      wc.fillStyle = "#000000";
      wc.fillRect(23, 1, 2, 2); wc.fillRect(23, 45, 2, 2);
      wc.fillRect(1, 23, 2, 2); wc.fillRect(45, 23, 2, 2);

      var scale = 5; // 48 * 5 = 240px exact integer 16-bit pixels!
      var sz = S * scale;
      var wcx = Math.round(wCfg.cx * HUD_SCALE), wcy = Math.round(wCfg.cy * HUD_SCALE);
      c.imageSmoothingEnabled = false;
      c.drawImage(subWheelBuf, Math.round(wcx - sz / 2), Math.round(wcy - sz / 2), sz, sz);

      drawBitmapText(c, "143", g.subName, wcx, wcy - 24, 1, "center", "#ffee00", 1);
      drawBitmapText(c, "80", "TAP " + Math.round(g.subTap) + "%", wcx, wcy, 1, "center", "#ff4d6d", 1);
      drawBitmapText(c, "80", "ESC " + Math.round(g.subEsc) + "%", wcx, wcy + 24, 1, "center", "#38bdf8", 1);
    }

    function drawHud(c, s, meta) {
      var L = NS.hudLayout.current.widgets;
      var SC = HUD_SCALE;
      c.imageSmoothingEnabled = false;

      for (var i = 0; i < 2; i++) {
        if (fx.trailHp[i] < s.f[i].hp) fx.trailHp[i] = s.f[i].hp;
        else fx.trailHp[i] = Math.max(s.f[i].hp, fx.trailHp[i] - 0.35);
      }

      // OG 16-Bit Rounded-Pill UFC Broadcast Health Bars
      var p1N = ((meta && meta.p1Name) || "PLAYER 1") + (s.f[0].stance === "southpaw" ? " (SP)" : "");
      var p2N = (s.f[1].stance === "southpaw" ? "(SP) " : "") + ((meta && meta.p2Name) || "PLAYER 2");
      if (L.p1Health.visible !== false) drawOgHealthBar(c, L.p1Health.x * SC, L.p1Health.y * SC, L.p1Health.w * SC, L.p1Health.h * SC, s.f[0].hp / s.f[0].maxHp, fx.trailHp[0] / s.f[0].maxHp, false, p1N);
      if (L.p2Health.visible !== false) drawOgHealthBar(c, L.p2Health.x * SC, L.p2Health.y * SC, L.p2Health.w * SC, L.p2Health.h * SC, s.f[1].hp / s.f[1].maxHp, fx.trailHp[1] / s.f[1].maxHp, true,  p2N);

      // Row 2: Cyan Kick Stamina Pill & Guard Integrity Pill
      if (!s.cfg.rules.noKicks) {
        var rdy1 = s.f[0].cooldowns.kick <= 0, rdy2 = s.f[1].cooldowns.kick <= 0;
        drawMiniPill(c, L.p1KickCd.x * SC, L.p1KickCd.y * SC, L.p1KickCd.w * SC, L.p1KickCd.h * SC, 1 - s.f[0].cooldowns.kick / 42, false,
          rdy1 ? "#67e8f9" : "#fef08a", rdy1 ? "#06b6d4" : "#f59e0b", rdy1 ? "#0e7490" : "#b45309");
        if (s.cfg.twoPlayer) {
          drawMiniPill(c, L.p2KickCd.x * SC, L.p2KickCd.y * SC, L.p2KickCd.w * SC, L.p2KickCd.h * SC, 1 - s.f[1].cooldowns.kick / 42, true,
            rdy2 ? "#67e8f9" : "#fef08a", rdy2 ? "#06b6d4" : "#f59e0b", rdy2 ? "#0e7490" : "#b45309");
        }
      }
      var gb1 = s.f[0].guardBroken > 0, gb2 = s.f[1].guardBroken > 0;
      if (s.f[0].guard < 99 || gb1) {
        drawMiniPill(c, L.p1Guard.x * SC, L.p1Guard.y * SC, L.p1Guard.w * SC, L.p1Guard.h * SC, gb1 ? 1 : s.f[0].guard / 100, false,
          gb1 ? "#fca5a5" : "#e2e8f0", gb1 ? "#ef4444" : "#94a3b8", gb1 ? "#7f1d1d" : "#475569", gb1 ? "GUARD BROKEN!" : null, "#fef08a");
      }
      if (s.f[1].guard < 99 || gb2) {
        drawMiniPill(c, L.p2Guard.x * SC, L.p2Guard.y * SC, L.p2Guard.w * SC, L.p2Guard.h * SC, gb2 ? 1 : s.f[1].guard / 100, true,
          gb2 ? "#fca5a5" : "#e2e8f0", gb2 ? "#ef4444" : "#94a3b8", gb2 ? "#7f1d1d" : "#475569", gb2 ? "GUARD BROKEN!" : null, "#fef08a");
      }

      // Row 3: Classic ROCKED! / ADRENALINE! Status Pills
      var flash = (Math.floor(s.frame / 8) % 2 === 0);
      for (var stI = 0; stI < 2; stI++) {
        var sf = s.f[stI], sw = stI === 0 ? L.p1Status : L.p2Status;
        if (sf.rocked > 0) {
          drawMiniPill(c, sw.x * SC, sw.y * SC, sw.w * SC, sw.h * SC, Math.min(1, sf.rocked / 170), stI === 1,
            "#fef08a", flash ? "#facc15" : "#f59e0b", "#b45309", "ROCKED!", "#ffffff");
        } else if (sf.hp > 0 && sf.hp / sf.maxHp <= 0.25) {
          drawMiniPill(c, sw.x * SC, sw.y * SC, sw.w * SC, sw.h * SC, 1, stI === 1,
            "#fca5a5", flash ? "#ef4444" : "#b91c1c", "#7f1d1d", "ADRENALINE!", "#fef08a");
        }
      }

      // OG 16-Bit UFC Broadcast Clock: pixel-stepped rounded dark box (or custom HUD image), red R1 badge, venue tag, crisp 2x bitmap timer, crimson bottom stripe
      if (L.clock.visible !== false) {
        var clx = L.clock.x * SC, cly = L.clock.y * SC, clw = L.clock.w * SC, clh = L.clock.h * SC;
        var clR = 12;
        var customClk = getHudImg("clockBg");
        if (customClk) { c.imageSmoothingEnabled = false; c.drawImage(customClk, clx, cly, clw, clh); }
        else drawPixelPillFrame(c, clx, cly, clw, clh, clR, "#5b677a", "#0b101a");

        c.save();
        if (!customClk) {
          clipPixelPill(c, clx + 4, cly + 4, clw - 8, clh - 8, Math.max(4, clR - 4));
          c.fillStyle = "#161e2e";
          c.fillRect(clx + 4, cly + 4, clw - 8, 22);
          c.fillStyle = "#e10e2d";
          c.fillRect(clx, cly + clh - 8, clw, 4);
        }
        // Red stepped R1 badge top-left
        fillPixelPill(c, clx + 8, cly + 7, 46, 18, 4, "#e10e2d");
        drawBitmapText(c, "143", "R" + s.round, clx + 31, cly + 16, 1, "center", "#ffffff", 1);
        // Venue tag top-right ("UFC", "PRIDE", "TUF", etc.)
        var vTag = (meta && meta.venueObj && meta.venueObj.id) ? String(meta.venueObj.id).toUpperCase().slice(0, 6) : "UFC";
        drawBitmapText(c, "143", vTag, clx + clw - 10, cly + 16, 1, "right", "#e2e8f0", 1);
        // Big 2x crisp 16-bit bitmap timer
        var remSec = Math.max(0, Math.ceil((s.cfg.roundFrames - s.roundFrame) / 60));
        var mm = Math.floor(remSec / 60), ss = remSec % 60;
        var timerCol = remSec <= 10 ? (flash ? "#ff4d6d" : "#ffee00") : "#ffffff";
        drawBitmapText(c, "80", mm + ":" + (ss < 10 ? "0" : "") + ss, clx + clw * 0.5, cly + 46, 2, "center", timerCol, 1);
        c.restore();
      }

      // OG 16-Bit Pixel-Art Pause/Play & Home Buttons (offline fights, NO PAUSED text & NO gray overlay!)
      if (!window.__ONLINE_FIGHT_ACTIVE__ && s.phase === "fighting" && s.grp.phase === "idle") {
        var isPaused = !!(meta && meta.paused);
        var pb = L.pauseBtn || { x: 306, y: 332, w: 28, h: 24, visible: true };
        var hb = L.homeBtn  || { x: 270, y: 332, w: 28, h: 24, visible: true };

        if (pb.visible !== false) {
          var px0 = pb.x * SC, py0 = pb.y * SC, bw = pb.w * SC, bh = pb.h * SC;
          var pImg = getHudImg(isPaused ? "resumeBtn" : "pauseBtn");
          if (pImg) {
            c.imageSmoothingEnabled = false;
            c.drawImage(pImg, px0, py0, bw, bh);
          } else {
            c.fillStyle = "#000000"; c.fillRect(px0 + 4, py0 + 4, bw, bh);
            c.fillStyle = "#000000"; c.fillRect(px0, py0, bw, bh);
            c.fillStyle = isPaused ? "#22c55e" : "#475569"; c.fillRect(px0 + 4, py0 + 4, bw - 8, bh - 8);
            c.fillStyle = isPaused ? "#86efac" : "#94a3b8"; c.fillRect(px0 + 4, py0 + 4, bw - 8, 6);
            c.fillStyle = isPaused ? "#15803d" : "#1e293b"; c.fillRect(px0 + 4, py0 + bh - 10, bw - 8, 6);
            if (!isPaused) {
              c.fillStyle = "#000000";
              c.fillRect(px0 + Math.round(bw * 0.25), py0 + 12, 10, Math.max(12, bh - 22));
              c.fillRect(px0 + Math.round(bw * 0.57), py0 + 12, 10, Math.max(12, bh - 22));
              c.fillStyle = "#ffffff";
              c.fillRect(px0 + Math.round(bw * 0.25) + 2, py0 + 14, 6, Math.max(8, bh - 26));
              c.fillRect(px0 + Math.round(bw * 0.57) + 2, py0 + 14, 6, Math.max(8, bh - 26));
            } else {
              var triX = px0 + Math.round(bw * 0.32), triY = py0 + 12;
              for (var row = 0; row < 12; row++) {
                var span = (row < 6 ? (row + 1) : (12 - row)) * 4;
                c.fillStyle = "#000000"; c.fillRect(triX - 2, triY + row * 2, span + 4, 2);
                c.fillStyle = "#ffffff"; c.fillRect(triX, triY + row * 2, span, 2);
              }
            }
          }
        }

        if (isPaused && hb.visible !== false) {
          var hx0 = hb.x * SC, hy0 = hb.y * SC, hbw = hb.w * SC, hbh = hb.h * SC;
          var hImg = getHudImg("homeBtn");
          if (hImg) {
            c.imageSmoothingEnabled = false;
            c.drawImage(hImg, hx0, hy0, hbw, hbh);
          } else {
            c.fillStyle = "#000000"; c.fillRect(hx0 + 4, hy0 + 4, hbw, hbh);
            c.fillStyle = "#000000"; c.fillRect(hx0, hy0, hbw, hbh);
            c.fillStyle = "#e11d38"; c.fillRect(hx0 + 4, hy0 + 4, hbw - 8, hbh - 8);
            c.fillStyle = "#ff4d6d"; c.fillRect(hx0 + 4, hy0 + 4, hbw - 8, 6);
            c.fillStyle = "#9f1239"; c.fillRect(hx0 + 4, hy0 + hbh - 10, hbw - 8, 6);
            var cxH = hx0 + hbw / 2;
            for (var rr = 0; rr < 6; rr++) {
              var rw = (rr + 1) * 6;
              c.fillStyle = "#000000"; c.fillRect(cxH - rw / 2 - 2, hy0 + 10 + rr * 2, rw + 4, 2);
              c.fillStyle = "#ffffff"; c.fillRect(cxH - rw / 2, hy0 + 10 + rr * 2, rw, 2);
            }
            c.fillStyle = "#000000"; c.fillRect(cxH - 14, hy0 + 22, 28, 16);
            c.fillStyle = "#ffffff"; c.fillRect(cxH - 12, hy0 + 22, 24, 14);
            c.fillStyle = "#000000"; c.fillRect(cxH - 4, hy0 + 28, 8, 8);
          }
        }
      }

      // Classic 16-Bit Combo Pills (both P1 & P2 sides)
      for (var ci = 0; ci < 2; ci++) {
        if (s.f[ci].combo >= 2) {
          var cb = ci === 0 ? L.p1Combo : L.p2Combo;
          drawPixelPillFrame(c, cb.x * SC, cb.y * SC, cb.w * SC, cb.h * SC, Math.floor(cb.h * SC * 0.5), "#facc15", "#0b101a");
          drawBitmapText(c, "143", s.f[ci].combo + "X COMBO", (cb.x + cb.w * 0.5) * SC, (cb.y + cb.h * 0.5) * SC, 1, "center", "#ffee00", 1);
        }
      }

      // Classic 16-Bit Knockdown / Sprawl / Escape / Submission Deny Capsule Bar
      var cap = L.capsule;
      var gpOn = !!(typeof window !== "undefined" && window.BSMMA_GAMEPAD && window.BSMMA_GAMEPAD.isActive());
      var btnC = gpOn ? window.BSMMA_GAMEPAD.btnLabel("confirm") : "SPACE";
      var btnD = gpOn ? window.BSMMA_GAMEPAD.btnLabel("drive") : "G";
      var myIdx = (meta && meta.mySide === 1) ? 1 : 0;

      if (s.phase === "count" && s.countFighter >= 0) {
        var df = s.f[s.countFighter];
        var cnt = Math.min(10, Math.floor(df.downFrames / 60) + 1);
        var pStr = df.idx === myIdx ? ("MASH " + btnC + " TO GET UP! (" + cnt + ")") : ("REF COUNT: " + cnt);
        drawCapsuleBar(c, cap.x * SC, cap.y * SC, cap.w * SC, cap.h * SC, df.downTaps / Math.max(1, df.downNeed), df.idx === 1, pStr);
      } else if (s.grp.phase === "sprawl") {
        var amTop = (s.grp.attacker === myIdx);
        var pctSp = (amTop ? s.grp.sprawlMeter : (100 - s.grp.sprawlMeter)) / 100;
        drawCapsuleBar(c, cap.x * SC, cap.y * SC, cap.w * SC, cap.h * SC, pctSp, !amTop,
          amTop ? ("MASH " + btnD + " TO DRIVE TAKEDOWN!") : ("MASH " + btnC + " TO SPRAWL!"));
      } else if (s.grp.phase === "gnp") {
        var amTopG = (s.grp.attacker === myIdx);
        drawCapsuleBar(c, cap.x * SC, cap.y * SC, cap.w * SC, cap.h * SC, s.grp.escapeMeter / 100, s.grp.attacker === 0,
          amTopG ? "G&P: L/R PUNCH - G: SUB" : ("HOLD Z BLOCK - MASH " + btnC + " ESCAPE"));
      } else if (s.grp.phase === "sub_deny") {
        var amTopD = (s.grp.attacker === myIdx);
        var remF = Math.max(0, 1 - s.grp.subDenyFrames / Math.max(1, s.grp.subDenyMax));
        drawCapsuleBar(c, cap.x * SC, cap.y * SC, cap.w * SC, cap.h * SC, remF, s.grp.attacker === 0,
          amTopD ? "LOCKING SUBMISSION..." : ("SUB ATTEMPT! PRESS " + btnC + " TO DENY!"));
      } else if (s.grp.phase === "sub" && s.phase !== "over") {
        drawSubmissionWheel(c, s.grp, L.subWheel);
      }

      // Intro / Round Break Banner (crisp 3x 16-bit bitmap font!)
      if (s.phase === "intro") {
        var introTxt = s.phaseFrame < 90 ? ("ROUND " + s.round) : "FIGHT!";
        drawBitmapText(c, "80", introTxt, (W / 2) * SC, 130 * SC, 3, "center", s.phaseFrame < 90 ? "#ffffff" : "#ffee00", 1);
      } else if (s.phase === "break") {
        drawBitmapText(c, "80", "END OF ROUND " + s.round, (W / 2) * SC, 130 * SC, 2, "center", "#ffee00", 1);
      }
    }

    function render(s, rigs, meta) {
      ingestEvents(s);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (fx.shakeFrames > 0) {
        fx.shakeFrames--;
        ctx.translate((Math.random() - 0.5) * fx.shakeMag * 2, (Math.random() - 0.5) * fx.shakeMag * 2);
      }
      drawVenue(meta && meta.venueObj, !!(meta && meta.rules && meta.rules.boxingMode));

      // Draw grappling bottom fighter first, then top fighter; otherwise P1 & P2
      var drawOrderIdx = (s.grp && s.grp.phase !== "idle") ? [1 - s.grp.attacker, s.grp.attacker] : [0, 1];
      for (var di = 0; di < 2; di++) {
        var idx = drawOrderIdx[di];
        drawFighter(s, idx, rigs && rigs[idx], meta && meta.rules);
      }

      // Sparks / shockwaves
      for (var si = fx.sparks.length - 1; si >= 0; si--) {
        var sp = fx.sparks[si]; sp.age++;
        if (sp.age >= sp.dur) { fx.sparks.splice(si, 1); continue; }
        var p = sp.age / sp.dur;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 3 * (1 - p);
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 6 + p * sp.maxR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Floating 16-bit arched impact callout sprites!
      for (var ci = fx.callouts.length - 1; ci >= 0; ci--) {
        var co = fx.callouts[ci]; co.age++;
        if (co.age >= co.dur) { fx.callouts.splice(ci, 1); continue; }
        var cp = co.age / co.dur;
        var cImg = CALLOUT_FILES[co.label] ? getImg(CALLOUT_FILES[co.label]) : null;
        if (isReady(cImg)) {
          ctx.save();
          ctx.globalAlpha = cp < 0.72 ? 1 : Math.max(0.05, 1 - (cp - 0.72) / 0.28);
          var cw = cImg.naturalWidth, ch = cImg.naturalHeight;
          var cx = Math.max(4, Math.min(W - cw - 4, Math.round(co.x - cw / 2)));
          var cy = Math.max(8, Math.round(co.y - cp * 42 - ch / 2));
          ctx.drawImage(cImg, cx, cy);
          ctx.restore();
        }
      }

      if (fx.flashFrames > 0) fx.flashFrames--;
      ctx.restore();

      // Blit 640x360 pixel-art world onto 1920x1080 display canvas with crisp nearest-neighbor scaling
      outCtx.save();
      outCtx.imageSmoothingEnabled = false;
      outCtx.clearRect(0, 0, W * HUD_SCALE, H * HUD_SCALE);
      outCtx.drawImage(worldBuf, 0, 0, W, H, 0, 0, W * HUD_SCALE, H * HUD_SCALE);
      outCtx.restore();

      // Draw authentic 16-bit pixel-stepped rounded-pill HUD & bitmap pixel font directly on 1280x720 grid!
      outCtx.save();
      outCtx.imageSmoothingEnabled = false;
      drawHud(outCtx, s, meta);
      outCtx.restore();
    }

    return { render: render, resetFx: function () { fx.callouts = []; fx.sparks = []; fx.shakeFrames = 0; fx.flashFrames = 0; } };
  }

  NS.renderer = { create: createRenderer, W: W, H: H };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
