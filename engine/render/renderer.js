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
  var HUD_SCALE = 3; // 1920x1080 HD display canvas: 3x crisp pixel-art world + razor-sharp vector HUD & text!
  var imgCache = {};
  var subWheelBuf = null, subWheelCtx = null;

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
          worldX = isWin ? (g.midX - (20 + 44 * wp) * gDir) : (g.midX + 26 * gDir);
          worldY = groundY - NS.rig.shared.groundOffset * sc + (isWin ? (pose["root.y"] || 0) : 16);
        } else if (g.phase === "follow_mount") {
          var fp = Math.min(1, g.frame / 26);
          worldX = amTop ? (f.x + (g.midX - 18 * gDir - f.x) * fp) : g.midX;
          var jumpArc = amTop ? (-Math.sin(fp * Math.PI) * 34) : 0;
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0) + jumpArc;
        } else {
          worldX = g.midX + (amTop ? -18 : 18) * gDir;
          worldY = groundY - NS.rig.shared.groundOffset * sc + (pose["root.y"] || 0);
        }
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
      if (f.state === "hitstun" && f.stateFrame < 4) ctx.filter = "brightness(1.75) saturate(1.5)";
      else if (f.blocking || (g && g.phase === "gnp" && g.attacker !== idx && g.bottomBlocking)) {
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
        var L = layout[slotName];
        var set = stance[slotName]; // "front" | "back"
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
        var L = layout[slotName];
        var set = stance[slotName];
        var shinKey = set + "_shin";
        var lo = getOff(shinKey);
        var rot = (pose[slotName + ".rot"] || 0) * dir;
        var len = pose[slotName + ".len"] || 1;
        drawLimb(limbs[shinKey], tx + L.pivot[0] + lo.dx + (pose[slotName + ".x"] || 0) * dir, ty + L.pivot[1] + lo.dy + (pose[slotName + ".y"] || 0),
          L.anchor[0], L.anchor[1], rot, lo.sc, lo.sc * len, null);
      }

      var dmgFrac = 1 - (f.hp / Math.max(1, f.maxHp));
      var order = NS.rig.drawOrder;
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

    // ==================== HD ROUNDED PILL HUD HELPERS (1920x1080) ====================
    var HUD_FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

    function roundRectPath(c, x, y, w, h, r) {
      var rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
      c.beginPath();
      c.moveTo(x + rr, y);
      c.arcTo(x + w, y, x + w, y + h, rr);
      c.arcTo(x + w, y + h, x, y + h, rr);
      c.arcTo(x, y + h, x, y, rr);
      c.arcTo(x, y, x + w, y, rr);
      c.closePath();
    }

    function drawCrispText(c, text, x, y, sizePx, align, fillCol, strokeW) {
      c.font = "900 " + sizePx + "px " + HUD_FONT;
      c.textAlign = align || "left";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      c.miterLimit = 2;
      c.lineWidth = strokeW != null ? strokeW : Math.max(2.2, sizePx * 0.24);
      c.strokeStyle = "rgba(0,0,0,0.95)";
      c.strokeText(text, x, y);
      c.fillStyle = fillCol || "#ffffff";
      c.fillText(text, x, y);
    }

    function drawPillFrame(c, x, y, w, h, r, bgCol, rimCol) {
      // Soft drop shadow
      c.save();
      roundRectPath(c, x, y + 1, w, h, r);
      c.fillStyle = "rgba(0,0,0,0.55)";
      c.fill();
      c.restore();

      // Main dark fill
      roundRectPath(c, x, y, w, h, r);
      c.fillStyle = bgCol || "#0b101a";
      c.fill();

      // Crisp metallic inner rim + black outer stroke
      roundRectPath(c, x + 0.75, y + 0.75, w - 1.5, h - 1.5, Math.max(1, r - 0.75));
      c.strokeStyle = rimCol || "#64748b";
      c.lineWidth = 1.1;
      c.stroke();

      roundRectPath(c, x, y, w, h, r);
      c.strokeStyle = "#000000";
      c.lineWidth = 1.6;
      c.stroke();
    }

    function drawOgHealthBar(c, x, y, w, h, pct, trailPct, isP2, name) {
      pct = Math.max(0, Math.min(1, pct));
      trailPct = Math.max(pct, Math.min(1, trailPct || pct));
      var r = h * 0.42;

      drawPillFrame(c, x, y, w, h, r, "#0b101a", "#64748b");

      // Clip interior to rounded pill so corner pip & green fill curve cleanly
      var pad = 2.2;
      var ix = x + pad, iy = y + pad, iw = w - pad * 2, ih = h - pad * 2;
      var ir = Math.max(2, r - pad);

      c.save();
      roundRectPath(c, ix, iy, iw, ih, ir);
      c.clip();

      // Iconic OG corner pip: RED on P1 far-left, BLUE on P2 far-right
      var pipW = 10;
      var pipX = isP2 ? (ix + iw - pipW) : ix;
      var pipGrad = c.createLinearGradient(0, iy, 0, iy + ih);
      if (isP2) {
        pipGrad.addColorStop(0, "#60a5fa");
        pipGrad.addColorStop(0.45, "#2563eb");
        pipGrad.addColorStop(1, "#1d4ed8");
      } else {
        pipGrad.addColorStop(0, "#ff4d6d");
        pipGrad.addColorStop(0.45, "#e11d38");
        pipGrad.addColorStop(1, "#9f1239");
      }
      c.fillStyle = pipGrad;
      c.fillRect(pipX, iy, pipW, ih);

      // Thin black separator between corner pip and health track
      c.fillStyle = "#000000";
      c.fillRect(isP2 ? (pipX - 1.5) : (pipX + pipW), iy, 1.5, ih);

      var tx = isP2 ? ix : (ix + pipW + 1.5);
      var twFull = iw - pipW - 1.5;

      // Yellow trailing damage bar
      var tw = twFull * trailPct;
      var fw = twFull * pct;
      if (tw > fw) {
        c.fillStyle = "#facc15";
        c.fillRect(isP2 ? (tx + twFull - tw) : tx, iy, tw, ih);
      }

      // OG Vibrant Green Health Fill (turns amber <42%, crimson <22%)
      if (fw > 0.5) {
        var fx0 = isP2 ? (tx + twFull - fw) : tx;
        var g = c.createLinearGradient(0, iy, 0, iy + ih);
        if (pct <= 0.22) {
          g.addColorStop(0, "#fca5a5");
          g.addColorStop(0.32, "#ef4444");
          g.addColorStop(1, "#991b1b");
        } else if (pct <= 0.42) {
          g.addColorStop(0, "#fef08a");
          g.addColorStop(0.32, "#f59e0b");
          g.addColorStop(1, "#b45309");
        } else {
          g.addColorStop(0, "#86efac");
          g.addColorStop(0.30, "#22c55e");
          g.addColorStop(1, "#15803d");
        }
        c.fillStyle = g;
        c.fillRect(fx0, iy, fw, ih);

        // Subtle glossy top sheen
        c.fillStyle = "rgba(255,255,255,0.22)";
        c.fillRect(fx0, iy, fw, ih * 0.32);
      }
      c.restore();

      // Re-stroke clean outer border on top
      roundRectPath(c, x, y, w, h, r);
      c.strokeStyle = "#000000";
      c.lineWidth = 1.5;
      c.stroke();

      if (name) {
        var labelX = isP2 ? (ix + iw - pipW - 7) : (ix + pipW + 7);
        var labelY = y + h * 0.5 + 0.4;
        drawCrispText(c, String(name).toUpperCase(), labelX, labelY, 10.5, isP2 ? "right" : "left", "#ffffff", 2.6);
      }
    }

    function drawMiniPill(c, x, y, w, h, pct, alignRight, hiCol, midCol, darkCol, label, labelCol) {
      pct = Math.max(0, Math.min(1, pct));
      var r = h * 0.5;
      drawPillFrame(c, x, y, w, h, r, "#0b101a", "#64748b");

      var pad = 1.5;
      var ix = x + pad, iy = y + pad, iw = w - pad * 2, ih = h - pad * 2;
      var fw = iw * pct;
      if (fw > 0.5) {
        c.save();
        roundRectPath(c, ix, iy, iw, ih, Math.max(1.5, ih * 0.5));
        c.clip();
        var g = c.createLinearGradient(0, iy, 0, iy + ih);
        g.addColorStop(0, hiCol);
        g.addColorStop(0.45, midCol);
        g.addColorStop(1, darkCol);
        c.fillStyle = g;
        c.fillRect(alignRight ? (ix + iw - fw) : ix, iy, fw, ih);
        c.restore();
      }

      if (label) {
        drawCrispText(c, label, x + w * 0.5, y + h * 0.5 + 0.3, Math.max(7.5, h * 0.72), "center", labelCol || "#ffffff", 2.2);
      }
    }

    function drawCapsuleBar(c, x, y, w, h, pct, isP2, promptStr) {
      pct = Math.max(0, Math.min(1, pct));
      var r = h * 0.5;
      drawPillFrame(c, x, y, w, h, r, "#0b101a", "#64748b");

      var pad = 2.2;
      var ix = x + pad, iy = y + pad, iw = w - pad * 2, ih = h - pad * 2;

      c.save();
      roundRectPath(c, ix, iy, iw, ih, Math.max(2, ih * 0.5));
      c.clip();

      // Iconic P1 Crimson / P2 Blue rounded end pip
      var pipW = 14;
      var pipG = c.createLinearGradient(0, iy, 0, iy + ih);
      if (isP2) {
        pipG.addColorStop(0, "#60a5fa"); pipG.addColorStop(0.5, "#2563eb"); pipG.addColorStop(1, "#1d4ed8");
      } else {
        pipG.addColorStop(0, "#ff4d6d"); pipG.addColorStop(0.5, "#e11d38"); pipG.addColorStop(1, "#9f1239");
      }
      c.fillStyle = pipG;
      c.fillRect(ix, iy, pipW, ih);
      c.fillStyle = "#000000";
      c.fillRect(ix + pipW, iy, 1.5, ih);

      var tx = ix + pipW + 1.5, tw = iw - pipW - 1.5;
      var fw = tw * pct;
      if (fw > 0.5) {
        var g = c.createLinearGradient(0, iy, 0, iy + ih);
        g.addColorStop(0, "#fef08a");
        g.addColorStop(0.45, "#f59e0b");
        g.addColorStop(1, "#b45309");
        c.fillStyle = g;
        c.fillRect(tx, iy, fw, ih);
      }
      c.restore();

      drawCrispText(c, promptStr, tx + tw * 0.5, y + h * 0.5 + 0.4, 10, "center", "#ffffff", 2.6);
    }

    function drawSubmissionWheel(c, g, wCfg) {
      var S = 96;
      if (!subWheelBuf) {
        subWheelBuf = document.createElement("canvas");
        subWheelBuf.width = S; subWheelBuf.height = S;
        subWheelCtx = subWheelBuf.getContext("2d");
      }
      var wc = subWheelCtx;
      wc.imageSmoothingEnabled = false;
      wc.clearRect(0, 0, S, S);
      var cx = S / 2, cy = S / 2, r = 38;
      // Outer dark 16-bit ring
      wc.beginPath(); wc.arc(cx, cy, r, 0, Math.PI * 2); wc.strokeStyle = "#0b101a"; wc.lineWidth = 14; wc.stroke();
      wc.beginPath(); wc.arc(cx, cy, r, 0, Math.PI * 2); wc.strokeStyle = "#334155"; wc.lineWidth = 10; wc.stroke();
      // Attacker crimson arc
      var z0 = (g.subZoneDeg - g.subZoneSpan * 0.5) * Math.PI / 180;
      var z1 = (g.subZoneDeg + g.subZoneSpan * 0.5) * Math.PI / 180;
      wc.beginPath(); wc.arc(cx, cy, r, z0, z1); wc.strokeStyle = "#e10e2d"; wc.lineWidth = 10; wc.stroke();
      // Defender gold arc
      var mHalf = 21 - 9 * Math.max(0, Math.min(1, g.subEsc / 100));
      var m0 = (g.subMarkerDeg - mHalf) * Math.PI / 180;
      var m1 = (g.subMarkerDeg + mHalf) * Math.PI / 180;
      wc.beginPath(); wc.arc(cx, cy, r, m0, m1); wc.strokeStyle = "#ffee00"; wc.lineWidth = 10; wc.stroke();

      var sz = wCfg.size || 116;
      c.save();
      c.imageSmoothingEnabled = false;
      c.drawImage(subWheelBuf, Math.round(wCfg.cx - sz / 2), Math.round(wCfg.cy - sz / 2), sz, sz);
      c.restore();

      drawCrispText(c, g.subName, wCfg.cx, wCfg.cy - 14, 9.5, "center", "#ffee00", 2.5);
      drawCrispText(c, "TAP " + Math.round(g.subTap) + "%", wCfg.cx, wCfg.cy, 10, "center", "#ff4d6d", 2.5);
      drawCrispText(c, "ESC " + Math.round(g.subEsc) + "%", wCfg.cx, wCfg.cy + 14, 10, "center", "#38bdf8", 2.5);
    }

    function drawHud(c, s, meta) {
      var L = NS.hudLayout.current.widgets;
      for (var i = 0; i < 2; i++) {
        if (fx.trailHp[i] < s.f[i].hp) fx.trailHp[i] = s.f[i].hp;
        else fx.trailHp[i] = Math.max(s.f[i].hp, fx.trailHp[i] - 0.35);
      }

      // OG Rounded-Pill UFC Broadcast Health Bars (Green fill + Red P1 / Blue P2 corner pip!)
      var p1N = (meta && meta.p1Name) || "PLAYER 1";
      var p2N = (meta && meta.p2Name) || "PLAYER 2";
      drawOgHealthBar(c, L.p1Health.x, L.p1Health.y, L.p1Health.w, L.p1Health.h, s.f[0].hp / s.f[0].maxHp, fx.trailHp[0] / s.f[0].maxHp, false, p1N);
      drawOgHealthBar(c, L.p2Health.x, L.p2Health.y, L.p2Health.w, L.p2Health.h, s.f[1].hp / s.f[1].maxHp, fx.trailHp[1] / s.f[1].maxHp, true,  p2N);

      // Row 2: Cyan Kick Stamina Pill & Guard Integrity Pill
      if (!s.cfg.rules.noKicks) {
        var rdy1 = s.f[0].cooldowns.kick <= 0, rdy2 = s.f[1].cooldowns.kick <= 0;
        drawMiniPill(c, L.p1KickCd.x, L.p1KickCd.y, L.p1KickCd.w, L.p1KickCd.h, 1 - s.f[0].cooldowns.kick / 42, false,
          rdy1 ? "#67e8f9" : "#fef08a", rdy1 ? "#06b6d4" : "#f59e0b", rdy1 ? "#0e7490" : "#b45309");
        if (s.cfg.twoPlayer) {
          drawMiniPill(c, L.p2KickCd.x, L.p2KickCd.y, L.p2KickCd.w, L.p2KickCd.h, 1 - s.f[1].cooldowns.kick / 42, true,
            rdy2 ? "#67e8f9" : "#fef08a", rdy2 ? "#06b6d4" : "#f59e0b", rdy2 ? "#0e7490" : "#b45309");
        }
      }
      var gb1 = s.f[0].guardBroken > 0, gb2 = s.f[1].guardBroken > 0;
      if (s.f[0].guard < 99 || gb1) {
        drawMiniPill(c, L.p1Guard.x, L.p1Guard.y, L.p1Guard.w, L.p1Guard.h, gb1 ? 1 : s.f[0].guard / 100, false,
          gb1 ? "#fca5a5" : "#e2e8f0", gb1 ? "#ef4444" : "#94a3b8", gb1 ? "#7f1d1d" : "#475569", gb1 ? "GUARD BROKEN!" : null, "#fef08a");
      }
      if (s.f[1].guard < 99 || gb2) {
        drawMiniPill(c, L.p2Guard.x, L.p2Guard.y, L.p2Guard.w, L.p2Guard.h, gb2 ? 1 : s.f[1].guard / 100, true,
          gb2 ? "#fca5a5" : "#e2e8f0", gb2 ? "#ef4444" : "#94a3b8", gb2 ? "#7f1d1d" : "#475569", gb2 ? "GUARD BROKEN!" : null, "#fef08a");
      }

      // Row 3: Classic ROCKED! / ADRENALINE! Status Pills
      var flash = (Math.floor(s.frame / 8) % 2 === 0);
      for (var stI = 0; stI < 2; stI++) {
        var sf = s.f[stI], sw = stI === 0 ? L.p1Status : L.p2Status;
        if (sf.rocked > 0) {
          drawMiniPill(c, sw.x, sw.y, sw.w, sw.h, Math.min(1, sf.rocked / 170), stI === 1,
            "#fef08a", flash ? "#facc15" : "#f59e0b", "#b45309", "ROCKED!", "#ffffff");
        } else if (sf.hp > 0 && sf.hp / sf.maxHp <= 0.25) {
          drawMiniPill(c, sw.x, sw.y, sw.w, sw.h, 1, stI === 1,
            "#fca5a5", flash ? "#ef4444" : "#b91c1c", "#7f1d1d", "ADRENALINE!", "#fef08a");
        }
      }

      // OG UFC Broadcast Clock: dark rounded box, red R1 pill badge top-left, venue tag top-right, crisp white timer, crimson bottom stripe
      var cl = L.clock;
      var clR = 7;
      var clGrad = c.createLinearGradient(0, cl.y, 0, cl.y + cl.h);
      clGrad.addColorStop(0, "#171f30");
      clGrad.addColorStop(1, "#090d16");
      drawPillFrame(c, cl.x, cl.y, cl.w, cl.h, clR, clGrad, "#64748b");

      c.save();
      roundRectPath(c, cl.x + 1.5, cl.y + 1.5, cl.w - 3, cl.h - 3, clR - 1.5);
      c.clip();

      // Red rounded R1 badge top-left
      roundRectPath(c, cl.x + 5, cl.y + 4, 24, 10.5, 3);
      c.fillStyle = "#e10e2d";
      c.fill();
      drawCrispText(c, "R" + s.round, cl.x + 17, cl.y + 9.5, 8, "center", "#ffffff", 1.8);

      // Venue tag top-right ("UFC", "PRIDE", "TUF", etc.)
      var vTag = (meta && meta.venueObj && meta.venueObj.id) ? String(meta.venueObj.id).toUpperCase().slice(0, 6) : "UFC";
      drawCrispText(c, vTag, cl.x + cl.w - 7, cl.y + 9.5, 8, "right", "#e2e8f0", 1.8);

      // Big centered crisp timer
      var remSec = Math.max(0, Math.ceil((s.cfg.roundFrames - s.roundFrame) / 60));
      var mm = Math.floor(remSec / 60), ss = remSec % 60;
      var timerCol = remSec <= 10 ? (flash ? "#ff4d6d" : "#ffee00") : "#ffffff";
      drawCrispText(c, mm + ":" + (ss < 10 ? "0" : "") + ss, cl.x + cl.w * 0.5, cl.y + 24, 17, "center", timerCol, 2.8);

      // Crimson bottom accent stripe
      c.fillStyle = "#e10e2d";
      c.fillRect(cl.x, cl.y + cl.h - 4, cl.w, 4);
      c.restore();

      // Re-stroke clock outer rim
      roundRectPath(c, cl.x, cl.y, cl.w, cl.h, clR);
      c.strokeStyle = "#000000";
      c.lineWidth = 1.6;
      c.stroke();

      // OG Bottom-Center Rounded Pause || Icon (offline fights)
      if (!window.__ONLINE_FIGHT_ACTIVE__ && s.phase === "fighting" && s.grp.phase === "idle") {
        var bars = [W / 2 - 10, W / 2 + 3];
        for (var bi = 0; bi < 2; bi++) {
          roundRectPath(c, bars[bi], H - 24, 7, 19, 2.5);
          c.fillStyle = "#f1f5f9";
          c.fill();
          c.strokeStyle = "#000000";
          c.lineWidth = 1.6;
          c.stroke();
        }
      }

      // Classic Rounded Combo Pills (both P1 & P2 sides)
      for (var ci = 0; ci < 2; ci++) {
        if (s.f[ci].combo >= 2) {
          var cb = ci === 0 ? L.p1Combo : L.p2Combo;
          drawPillFrame(c, cb.x, cb.y, cb.w, cb.h, cb.h * 0.5, "#0b101a", "#facc15");
          drawCrispText(c, s.f[ci].combo + "x COMBO", cb.x + cb.w * 0.5, cb.y + cb.h * 0.5 + 0.4, 9.5, "center", "#ffee00", 2.4);
        }
      }

      // Classic Rounded Capsule Bar (Knockdown / Sprawl / Escape / Submission Deny)
      var cap = L.capsule;
      var gpOn = !!(typeof window !== "undefined" && window.BSMMA_GAMEPAD && window.BSMMA_GAMEPAD.isActive());
      var btnC = gpOn ? window.BSMMA_GAMEPAD.btnLabel("confirm") : "SPACE";
      var btnD = gpOn ? window.BSMMA_GAMEPAD.btnLabel("drive") : "G";
      var myIdx = (meta && meta.mySide === 1) ? 1 : 0;

      if (s.phase === "count" && s.countFighter >= 0) {
        var df = s.f[s.countFighter];
        var cnt = Math.min(10, Math.floor(df.downFrames / 60) + 1);
        var pStr = df.idx === myIdx ? ("MASH " + btnC + " TO GET UP! (" + cnt + ")") : ("REF COUNT: " + cnt);
        drawCapsuleBar(c, cap.x, cap.y, cap.w, cap.h, df.downTaps / Math.max(1, df.downNeed), df.idx === 1, pStr);
      } else if (s.grp.phase === "sprawl") {
        var amTop = (s.grp.attacker === myIdx);
        var pctSp = (amTop ? s.grp.sprawlMeter : (100 - s.grp.sprawlMeter)) / 100;
        drawCapsuleBar(c, cap.x, cap.y, cap.w, cap.h, pctSp, !amTop,
          amTop ? ("MASH " + btnD + " TO DRIVE TAKEDOWN!") : ("MASH " + btnC + " TO SPRAWL!"));
      } else if (s.grp.phase === "gnp") {
        var amTopG = (s.grp.attacker === myIdx);
        drawCapsuleBar(c, cap.x, cap.y, cap.w, cap.h, s.grp.escapeMeter / 100, s.grp.attacker === 0,
          amTopG ? "G&P: ←/→ PUNCH  •  G: SUB" : ("HOLD Z BLOCK  •  MASH " + btnC + " ESCAPE"));
      } else if (s.grp.phase === "sub_deny") {
        var amTopD = (s.grp.attacker === myIdx);
        var remF = Math.max(0, 1 - s.grp.subDenyFrames / Math.max(1, s.grp.subDenyMax));
        drawCapsuleBar(c, cap.x, cap.y, cap.w, cap.h, remF, s.grp.attacker === 0,
          amTopD ? "LOCKING SUBMISSION..." : ("SUB ATTEMPT! PRESS " + btnC + " TO DENY!"));
      } else if (s.grp.phase === "sub" && s.phase !== "over") {
        drawSubmissionWheel(c, s.grp, L.subWheel);
      }

      // Intro / Round Break Banner (crisp 1080p stroked typography)
      if (s.phase === "intro") {
        var introTxt = s.phaseFrame < 90 ? ("ROUND " + s.round) : "FIGHT!";
        drawCrispText(c, introTxt, W / 2, 130, 30, "center", s.phaseFrame < 90 ? "#ffffff" : "#ffee00", 5.5);
      } else if (s.phase === "break") {
        drawCrispText(c, "END OF ROUND " + s.round, W / 2, 130, 24, "center", "#ffee00", 4.8);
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

      if (fx.flashFrames > 0) {
        fx.flashFrames--;
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();

      // Blit 640x360 pixel-art world onto 1920x1080 display canvas with crisp nearest-neighbor scaling
      outCtx.save();
      outCtx.imageSmoothingEnabled = false;
      outCtx.clearRect(0, 0, W * HUD_SCALE, H * HUD_SCALE);
      outCtx.drawImage(worldBuf, 0, 0, W, H, 0, 0, W * HUD_SCALE, H * HUD_SCALE);
      outCtx.restore();

      // Draw rounded-pill UFC Broadcast HUD & typography at crisp native 1080p HD resolution!
      outCtx.save();
      outCtx.imageSmoothingEnabled = true;
      outCtx.scale(HUD_SCALE, HUD_SCALE);
      drawHud(outCtx, s, meta);
      outCtx.restore();
    }

    return { render: render, resetFx: function () { fx.callouts = []; fx.sparks = []; fx.shakeFrames = 0; fx.flashFrames = 0; } };
  }

  NS.renderer = { create: createRenderer, W: W, H: H };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
