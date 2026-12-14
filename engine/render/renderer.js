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
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");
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

    // Classic 16-bit UFC 5 Rounded Bevel Frame helper
    function drawUfcFrame(x, y, w, h, borderCol, innerCol, bgCol) {
      ctx.fillStyle = borderCol || "#000000";
      ctx.fillRect(x + 1, y, w - 2, h);
      ctx.fillRect(x, y + 1, w, h - 2);
      ctx.fillStyle = innerCol || "#5b677a";
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.fillStyle = bgCol || "#0b101a";
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    }

    function drawOgHealthBar(x, y, w, h, pct, trailPct, isP2, name) {
      pct = Math.max(0, Math.min(1, pct));
      trailPct = Math.max(pct, Math.min(1, trailPct || pct));
      drawUfcFrame(x, y, w, h, "#000000", "#5b677a", "#0b101a");

      // Iconic OG corner pip: RED on P1 far-left, BLUE on P2 far-right!
      var pipW = 9;
      var pipX = isP2 ? (x + w - 3 - pipW) : (x + 3);
      ctx.fillStyle = isP2 ? "#2563eb" : "#e11d38";
      ctx.fillRect(pipX, y + 3, pipW, h - 6);
      ctx.fillStyle = isP2 ? "#60a5fa" : "#ff4d6d";
      ctx.fillRect(pipX, y + 3, pipW, 4);

      var ix = isP2 ? (x + 3) : (x + 3 + pipW + 2);
      var iy = y + 3;
      var iw = w - 6 - pipW - 2;
      var ih = h - 6;

      var tw = Math.round(iw * trailPct), fw = Math.round(iw * pct);
      if (tw > fw) {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(isP2 ? (ix + iw - tw) : ix, iy, tw, ih);
      }
      if (fw > 0) {
        // OG Green health fill (turns amber < 40%, crimson < 20%)
        var hiC  = pct <= 0.22 ? "#fca5a5" : (pct <= 0.42 ? "#fef08a" : "#4ade80");
        var midC = pct <= 0.22 ? "#ef4444" : (pct <= 0.42 ? "#f59e0b" : "#22c55e");
        var dkC  = pct <= 0.22 ? "#991b1b" : (pct <= 0.42 ? "#b45309" : "#15803d");
        var fx0 = isP2 ? (ix + iw - fw) : ix;
        ctx.fillStyle = midC;
        ctx.fillRect(fx0, iy, fw, ih);
        ctx.fillStyle = hiC;
        ctx.fillRect(fx0, iy, fw, Math.max(2, Math.floor(ih * 0.28)));
        ctx.fillStyle = dkC;
        ctx.fillRect(fx0, iy + ih - Math.max(2, Math.floor(ih * 0.22)), fw, Math.max(2, Math.floor(ih * 0.22)));
      }

      if (name) {
        ctx.font = "900 11px Calibri, 'Segoe UI', sans-serif";
        ctx.textAlign = isP2 ? "right" : "left";
        ctx.textBaseline = "middle";
        var tx = isP2 ? (ix + iw - 5) : (ix + 5);
        var ty = y + Math.round(h * 0.5) + 0.5;
        ctx.fillStyle = "#000000";
        ctx.fillText(name, tx - 1, ty); ctx.fillText(name, tx + 1, ty);
        ctx.fillText(name, tx, ty - 1); ctx.fillText(name, tx, ty + 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(name, tx, ty);
      }
    }

    function drawBar(x, y, w, h, pct, trailPct, alignRight, hiCol, midCol, darkCol, name) {
      pct = Math.max(0, Math.min(1, pct));
      trailPct = Math.max(pct, Math.min(1, trailPct || pct));
      drawUfcFrame(x, y, w, h, "#000000", "#5b677a", "#0b101a");

      var ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 6;
      var tw = Math.round(iw * trailPct), fw = Math.round(iw * pct);
      if (tw > fw) {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(alignRight ? (ix + iw - tw) : ix, iy, tw, ih);
      }
      if (fw > 0) {
        var fx0 = alignRight ? (ix + iw - fw) : ix;
        ctx.fillStyle = midCol;
        ctx.fillRect(fx0, iy, fw, ih);
        // Classic 16-bit glossy top highlight & bottom shade
        ctx.fillStyle = hiCol;
        ctx.fillRect(fx0, iy, fw, Math.max(2, Math.floor(ih * 0.30)));
        ctx.fillStyle = darkCol;
        ctx.fillRect(fx0, iy + ih - Math.max(2, Math.floor(ih * 0.25)), fw, Math.max(2, Math.floor(ih * 0.25)));
      }

      if (name) {
        ctx.font = "900 " + (h >= 18 ? 11 : 9) + "px Calibri, 'Segoe UI', sans-serif";
        ctx.textAlign = alignRight ? "right" : "left";
        ctx.textBaseline = "middle";
        var tx = alignRight ? (x + w - 8) : (x + 8);
        var ty = y + Math.round(h * 0.5) + 0.5;
        ctx.fillStyle = "#000000";
        ctx.fillText(name, tx - 1, ty); ctx.fillText(name, tx + 1, ty);
        ctx.fillText(name, tx, ty - 1); ctx.fillText(name, tx, ty + 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(name, tx, ty);
      }
    }

    function drawMiniPill(x, y, w, h, pct, alignRight, hiCol, midCol, darkCol, label, labelCol) {
      drawBar(x, y, w, h, pct, 0, alignRight, hiCol, midCol, darkCol, null);
      if (label) {
        ctx.font = "900 8px Calibri, 'Segoe UI', sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        var cx = x + w * 0.5, cy = y + h * 0.5 + 0.5;
        ctx.fillStyle = "#000000";
        ctx.fillText(label, cx + 1, cy + 1);
        ctx.fillStyle = labelCol || "#ffffff";
        ctx.fillText(label, cx, cy);
      }
    }

    function drawCapsuleBar(x, y, w, h, pct, isP2, promptStr) {
      drawUfcFrame(x, y, w, h, "#000000", "#5b677a", "#0b101a");
      // Iconic P1 Crimson / P2 Blue side pip
      ctx.fillStyle = isP2 ? "#2563eb" : "#e11d38";
      ctx.fillRect(x + 3, y + 3, 10, h - 6);
      ctx.fillStyle = isP2 ? "#60a5fa" : "#ff4d6d";
      ctx.fillRect(x + 3, y + 3, 10, 4);

      var tx = x + 15, ty = y + 3, tw = w - 18, th = h - 6;
      var fw = Math.round(tw * Math.max(0, Math.min(1, pct)));
      if (fw > 0) {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(tx, ty, fw, th);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(tx, ty, fw, 4);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(tx, ty + th - 4, fw, 4);
      }
      ctx.font = "900 10px Calibri, 'Segoe UI', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var cx = tx + tw * 0.5, cy = ty + th * 0.5 + 0.5;
      ctx.fillStyle = "#000000";
      ctx.fillText(promptStr, cx - 1, cy); ctx.fillText(promptStr, cx + 1, cy);
      ctx.fillText(promptStr, cx, cy - 1); ctx.fillText(promptStr, cx, cy + 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(promptStr, cx, cy);
    }

    function drawSubmissionWheel(g, wCfg) {
      var S = 96;
      if (!subWheelBuf) {
        subWheelBuf = document.createElement("canvas");
        subWheelBuf.width = S; subWheelBuf.height = S;
        subWheelCtx = subWheelBuf.getContext("2d");
      }
      var c = subWheelCtx;
      c.imageSmoothingEnabled = false;
      c.clearRect(0, 0, S, S);
      var cx = S / 2, cy = S / 2, r = 38;
      // Outer dark ring
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.strokeStyle = "#0b101a"; c.lineWidth = 14; c.stroke();
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.strokeStyle = "#334155"; c.lineWidth = 10; c.stroke();
      // Attacker crimson arc
      var z0 = (g.subZoneDeg - g.subZoneSpan * 0.5) * Math.PI / 180;
      var z1 = (g.subZoneDeg + g.subZoneSpan * 0.5) * Math.PI / 180;
      c.beginPath(); c.arc(cx, cy, r, z0, z1); c.strokeStyle = "#e10e2d"; c.lineWidth = 10; c.stroke();
      // Defender gold arc
      var mHalf = 21 - 9 * Math.max(0, Math.min(1, g.subEsc / 100));
      var m0 = (g.subMarkerDeg - mHalf) * Math.PI / 180;
      var m1 = (g.subMarkerDeg + mHalf) * Math.PI / 180;
      c.beginPath(); c.arc(cx, cy, r, m0, m1); c.strokeStyle = "#ffee00"; c.lineWidth = 10; c.stroke();

      var sz = wCfg.size || 116;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(subWheelBuf, Math.round(wCfg.cx - sz / 2), Math.round(wCfg.cy - sz / 2), sz, sz);
      ctx.font = "900 10px Calibri, 'Segoe UI', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffee00"; ctx.fillText(g.subName, wCfg.cx, wCfg.cy - 14);
      ctx.fillStyle = "#ff4d6d"; ctx.fillText("TAP " + Math.round(g.subTap) + "%", wCfg.cx, wCfg.cy);
      ctx.fillStyle = "#38bdf8"; ctx.fillText("ESC " + Math.round(g.subEsc) + "%", wCfg.cx, wCfg.cy + 14);
    }

    function drawHud(s, meta) {
      var L = NS.hudLayout.current.widgets;
      for (var i = 0; i < 2; i++) {
        if (fx.trailHp[i] < s.f[i].hp) fx.trailHp[i] = s.f[i].hp;
        else fx.trailHp[i] = Math.max(s.f[i].hp, fx.trailHp[i] - 0.35);
      }

      // OG 16-bit UFC Broadcast Health Bars (Green fill + Red P1 / Blue P2 corner pip!)
      var p1N = (meta && meta.p1Name) || "PLAYER 1";
      var p2N = (meta && meta.p2Name) || "PLAYER 2";
      drawOgHealthBar(L.p1Health.x, L.p1Health.y, L.p1Health.w, L.p1Health.h, s.f[0].hp / s.f[0].maxHp, fx.trailHp[0] / s.f[0].maxHp, false, p1N);
      drawOgHealthBar(L.p2Health.x, L.p2Health.y, L.p2Health.w, L.p2Health.h, s.f[1].hp / s.f[1].maxHp, fx.trailHp[1] / s.f[1].maxHp, true,  p2N);

      // Row 2: Cyan Kick Stamina Pill (left under P1 bar) & Guard Integrity Bar
      if (!s.cfg.rules.noKicks) {
        var rdy1 = s.f[0].cooldowns.kick <= 0, rdy2 = s.f[1].cooldowns.kick <= 0;
        drawMiniPill(L.p1KickCd.x, L.p1KickCd.y, L.p1KickCd.w, L.p1KickCd.h, 1 - s.f[0].cooldowns.kick / 42, false,
          rdy1 ? "#67e8f9" : "#fef08a", rdy1 ? "#06b6d4" : "#f59e0b", rdy1 ? "#0e7490" : "#b45309");
        if (s.cfg.twoPlayer) {
          drawMiniPill(L.p2KickCd.x, L.p2KickCd.y, L.p2KickCd.w, L.p2KickCd.h, 1 - s.f[1].cooldowns.kick / 42, true,
            rdy2 ? "#67e8f9" : "#fef08a", rdy2 ? "#06b6d4" : "#f59e0b", rdy2 ? "#0e7490" : "#b45309");
        }
      }
      var gb1 = s.f[0].guardBroken > 0, gb2 = s.f[1].guardBroken > 0;
      if (s.f[0].guard < 99 || gb1) {
        drawMiniPill(L.p1Guard.x, L.p1Guard.y, L.p1Guard.w, L.p1Guard.h, gb1 ? 1 : s.f[0].guard / 100, false,
          gb1 ? "#fca5a5" : "#e2e8f0", gb1 ? "#ef4444" : "#94a3b8", gb1 ? "#7f1d1d" : "#475569", gb1 ? "GUARD BROKEN!" : null, "#fef08a");
      }
      if (s.f[1].guard < 99 || gb2) {
        drawMiniPill(L.p2Guard.x, L.p2Guard.y, L.p2Guard.w, L.p2Guard.h, gb2 ? 1 : s.f[1].guard / 100, true,
          gb2 ? "#fca5a5" : "#e2e8f0", gb2 ? "#ef4444" : "#94a3b8", gb2 ? "#7f1d1d" : "#475569", gb2 ? "GUARD BROKEN!" : null, "#fef08a");
      }

      // Row 3: Classic ROCKED! / ADRENALINE! Status Pills
      var flash = (Math.floor(s.frame / 8) % 2 === 0);
      for (var stI = 0; stI < 2; stI++) {
        var sf = s.f[stI], sw = stI === 0 ? L.p1Status : L.p2Status;
        if (sf.rocked > 0) {
          drawMiniPill(sw.x, sw.y, sw.w, sw.h, Math.min(1, sf.rocked / 170), stI === 1,
            "#fef08a", flash ? "#facc15" : "#f59e0b", "#b45309", "ROCKED!", "#ffffff");
        } else if (sf.hp > 0 && sf.hp / sf.maxHp <= 0.25) {
          drawMiniPill(sw.x, sw.y, sw.w, sw.h, 1, stI === 1,
            "#fca5a5", flash ? "#ef4444" : "#b91c1c", "#7f1d1d", "ADRENALINE!", "#fef08a");
        }
      }

      // OG UFC Broadcast Clock: dark rounded box, red R1 badge top-left, venue tag top-right, big white timer, crimson bottom stripe!
      var c = L.clock;
      drawUfcFrame(c.x, c.y, c.w, c.h, "#000000", "#5b677a", "#0b101a");
      // Red R1 badge top-left
      ctx.fillStyle = "#e10e2d";
      ctx.fillRect(c.x + 4, c.y + 4, 24, 10);
      ctx.font = "900 8px Calibri, 'Segoe UI', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("R" + s.round, c.x + 16, c.y + 9.5);
      // Venue tag top-right ("UFC", "PRIDE", "TUF", etc.)
      var vTag = (meta && meta.venueObj && meta.venueObj.id) ? String(meta.venueObj.id).toUpperCase().slice(0, 6) : "UFC";
      ctx.textAlign = "right"; ctx.fillStyle = "#cbd5e1";
      ctx.fillText(vTag, c.x + c.w - 6, c.y + 9.5);
      // Big centered timer
      var remSec = Math.max(0, Math.ceil((s.cfg.roundFrames - s.roundFrame) / 60));
      var mm = Math.floor(remSec / 60), ss = remSec % 60;
      ctx.font = "900 17px Calibri, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = remSec <= 10 ? (flash ? "#ff4d6d" : "#ffee00") : "#ffffff";
      ctx.fillText(mm + ":" + (ss < 10 ? "0" : "") + ss, c.x + c.w / 2, c.y + 23.5);
      // Crimson bottom accent stripe
      ctx.fillStyle = "#e10e2d";
      ctx.fillRect(c.x + 3, c.y + c.h - 5, c.w - 6, 2);

      // OG Bottom-Center Pause || Icon (offline fights)
      if (!window.__ONLINE_FIGHT_ACTIVE__ && s.phase === "fighting" && s.grp.phase === "idle") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(W / 2 - 11, H - 24, 8, 20);
        ctx.fillRect(W / 2 + 3,  H - 24, 8, 20);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(W / 2 - 10, H - 23, 6, 18);
        ctx.fillRect(W / 2 + 4,  H - 23, 6, 18);
      }

      // Classic Combo Pills (both P1 & P2 sides)
      for (var ci = 0; ci < 2; ci++) {
        if (s.f[ci].combo >= 2) {
          var cb = ci === 0 ? L.p1Combo : L.p2Combo;
          drawUfcFrame(cb.x, cb.y, cb.w, cb.h, "#000000", "#facc15", "#0b101a");
          ctx.font = "900 10px Calibri, 'Segoe UI', sans-serif";
          ctx.textAlign = "center"; ctx.fillStyle = "#ffee00";
          ctx.fillText(s.f[ci].combo + "x COMBO", cb.x + cb.w / 2, cb.y + cb.h / 2 + 0.5);
        }
      }

      // Classic 16-bit Knockdown / Sprawl / Escape / Submission Deny Capsule Bar
      var cap = L.capsule;
      var gpOn = !!(typeof window !== "undefined" && window.BSMMA_GAMEPAD && window.BSMMA_GAMEPAD.isActive());
      var btnC = gpOn ? window.BSMMA_GAMEPAD.btnLabel("confirm") : "SPACE";
      var btnD = gpOn ? window.BSMMA_GAMEPAD.btnLabel("drive") : "G";
      var myIdx = (meta && meta.mySide === 1) ? 1 : 0;

      if (s.phase === "count" && s.countFighter >= 0) {
        var df = s.f[s.countFighter];
        var cnt = Math.min(10, Math.floor(df.downFrames / 60) + 1);
        var pStr = df.idx === myIdx ? ("MASH " + btnC + " TO GET UP! (" + cnt + ")") : ("REF COUNT: " + cnt);
        drawCapsuleBar(cap.x, cap.y, cap.w, cap.h, df.downTaps / Math.max(1, df.downNeed), df.idx === 1, pStr);
      } else if (s.grp.phase === "sprawl") {
        var amTop = (s.grp.attacker === myIdx);
        var pctSp = (amTop ? s.grp.sprawlMeter : (100 - s.grp.sprawlMeter)) / 100;
        drawCapsuleBar(cap.x, cap.y, cap.w, cap.h, pctSp, !amTop,
          amTop ? ("MASH " + btnD + " TO DRIVE TAKEDOWN!") : ("MASH " + btnC + " TO SPRAWL!"));
      } else if (s.grp.phase === "gnp") {
        var amTopG = (s.grp.attacker === myIdx);
        drawCapsuleBar(cap.x, cap.y, cap.w, cap.h, s.grp.escapeMeter / 100, s.grp.attacker === 0,
          amTopG ? "G&P: ←/→ PUNCH • G: SUB" : ("HOLD Z BLOCK • MASH " + btnC + " ESCAPE"));
      } else if (s.grp.phase === "sub_deny") {
        var amTopD = (s.grp.attacker === myIdx);
        var remF = Math.max(0, 1 - s.grp.subDenyFrames / Math.max(1, s.grp.subDenyMax));
        drawCapsuleBar(cap.x, cap.y, cap.w, cap.h, remF, s.grp.attacker === 0,
          amTopD ? "LOCKING SUBMISSION..." : ("SUB ATTEMPT! PRESS " + btnC + " TO DENY!"));
      } else if (s.grp.phase === "sub" && s.phase !== "over") {
        drawSubmissionWheel(s.grp, L.subWheel);
      }

      // Intro / Round Break Banner
      if (s.phase === "intro") {
        ctx.font = "900 28px Calibri, 'Segoe UI', sans-serif";
        ctx.textAlign = "center"; ctx.fillStyle = "#000000";
        ctx.fillText(s.phaseFrame < 90 ? ("ROUND " + s.round) : "FIGHT!", W / 2 + 2, 132);
        ctx.fillStyle = s.phaseFrame < 90 ? "#ffffff" : "#ffee00";
        ctx.fillText(s.phaseFrame < 90 ? ("ROUND " + s.round) : "FIGHT!", W / 2, 130);
      } else if (s.phase === "break") {
        ctx.font = "900 24px Calibri, 'Segoe UI', sans-serif";
        ctx.textAlign = "center"; ctx.fillStyle = "#ffee00";
        ctx.fillText("END OF ROUND " + s.round, W / 2, 130);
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

      drawHud(s, meta);
    }

    return { render: render, resetFx: function () { fx.callouts = []; fx.sparks = []; fx.shakeFrames = 0; fx.flashFrames = 0; } };
  }

  NS.renderer = { create: createRenderer, W: W, H: H };
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
