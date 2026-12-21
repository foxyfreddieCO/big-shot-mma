/*
 * BIG SHOT MMA — BROADCAST-ACCURATE 1280x720 ANIMATED 7-VENUE TALE OF THE TAPE
 * - Locked 1280x720 virtual broadcast stage auto-scaled 1:1 to any screen
 * - Real in-game Fighter Sprite Freeze-Frame Composer (assembles actual Stencyl torso, head,
 *   upper arms & forearms in a waist-up guard stance — supports all vanilla fighters,
 *   Custom Fighters from Big Shot MMA Studio, and Boxing Mode glove overlays!)
 * - 7 Distinct Venue Broadcast Architectures:
 *     1. UFC PPV (authentic dark center tower + vertical gold rails + stacked lower-thirds)
 *     2. UFC Freedom 250 / White House (official logo_freedom250.png + winged star banner + marble card + flag frames)
 *     3. Streetbeefs (2000s backyard VHS camcorder + caution tape rails + REC 2006)
 *     4. PRIDE FC Saitama (arched crown banner + beveled navy monolith + diamond stat badges + slanted corner plates)
 *     5. Roman Colosseum (triangular marble pediment + fluted Doric columns + arched stone alcoves + Roman serif tablet)
 *     6. Las Vegas Rooftop (glowing Strip marquee + neon tubes + glass pill stats + casino odds chips)
 *     7. Tokyo Arena (chamfered cyber-HUD glass + targeting reticles + segmented telemetry bars)
 * - Instant top-right SKIP > button (plus Space/Enter/Esc)
 */
(function () {
  "use strict";

  var VENUE_THEMES = {
    ufc: {
      cls: "tot-ufc",
      crestTop: "UFC",
      crestSub: "PPV",
      division: "BIG SHOT MMA",
      subTitle: "MAIN EVENT",
      bottomBrand: "BIG SHOT MMA",
      ticker: "UFC PPV  —  TALE OF THE TAPE  —  BIG SHOT MMA  —  LIVE  —  ",
      accent: "#d4af37"
    },
    tuf: {
      cls: "tot-tuf",
      crestTop: "UFC",
      crestSub: "TUF",
      division: "THE ULTIMATE FIGHTER",
      subTitle: "UFC APEX • 3-ROUND BOUT",
      bottomBrand: "THE ULTIMATE FIGHTER",
      ticker: "THE ULTIMATE FIGHTER  —  UFC APEX  —  TALE OF THE TAPE  —  3 ROUNDS  —  ",
      accent: "#e10e2d"
    },
    streetbeefs: {
      cls: "tot-streetbeefs",
      crestTop: "BEEFS",
      crestSub: "2006",
      division: "SATAN'S BACKYARD",
      subTitle: "BACKYARD BOUT",
      bottomBrand: "STREETBEEFS",
      ticker: "STREETBEEFS  —  SATAN'S BACKYARD  —  NO EXCUSES  —  ",
      accent: "#facc15"
    },
    whitehouse: {
      cls: "tot-whitehouse",
      crestTop: "UFC",
      crestSub: "250",
      division: "FREEDOM 250",
      subTitle: "WHITE HOUSE BOUT",
      bottomBrand: "WHITE HOUSE SOUTH LAWN",
      ticker: "UFC FREEDOM 250  —  WHITE HOUSE  —  ",
      accent: "#d4af37"
    },
    pride: {
      cls: "tot-pride",
      crestTop: "PRIDE",
      crestSub: "FC",
      division: "SAITAMA SUPER ARENA",
      subTitle: "PRIDE RULES • OPENWEIGHT",
      bottomBrand: "PRIDE FIGHTING CHAMPIONSHIPS",
      ticker: "プライド  —  SAITAMA SUPER ARENA  —  ",
      accent: "#ffc92b"
    },
    colosseum: {
      cls: "tot-colosseum",
      crestTop: "SPQR",
      crestSub: "ROMA",
      division: "COLOSSEUM",
      subTitle: "GLADIATORUM CERTAMEN",
      bottomBrand: "LUDUS MAGNUS • ROMA",
      ticker: "SENATVS POPVLVSQVE ROMANVS  —  ",
      accent: "#d97706"
    },
    vegas: {
      cls: "tot-vegas",
      crestTop: "VEGAS",
      crestSub: "STRIP PPV",
      division: "SIN CITY ROOFTOP",
      subTitle: "CHAMPIONSHIP SHOWDOWN",
      bottomBrand: "LAS VEGAS • NEVADA",
      ticker: "LAS VEGAS ROOFTOP  —  SIN CITY SHOWDOWN  —  ",
      accent: "#ff4db8"
    },
    tokyo: {
      cls: "tot-tokyo",
      crestTop: "TOKYO",
      crestSub: "LIVE // 01",
      division: "TOKYO ARENA",
      subTitle: "WORLD STRIKING SHOWDOWN",
      bottomBrand: "NEO-TOKYO COMBAT NETWORK",
      ticker: "TOKYO ARENA  —  WORLD STRIKING  —  ",
      accent: "#38bdf8"
    }
  };

  var activeTimer = null;
  var activeDoneCb = null;
  var activeAudioCtx = null;
  var activeResizeHandler = null;
  var cutoutCache = {};
  var freezeFrameCache = {};
  var imgLoadCache = {};

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function playSubtleTick(freq, dur, vol) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!activeAudioCtx) activeAudioCtx = new AC();
      if (activeAudioCtx.state === "suspended") activeAudioCtx.resume().catch(function () {});
      var now = activeAudioCtx.currentTime;
      var osc = activeAudioCtx.createOscillator();
      var gain = activeAudioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq || 420, now);
      osc.frequency.exponentialRampToValueAtTime((freq || 420) * 0.45, now + (dur || 0.05));
      gain.gain.setValueAtTime(vol || 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (dur || 0.05) + 0.01);
      osc.connect(gain);
      gain.connect(activeAudioCtx.destination);
      osc.start(now);
      osc.stop(now + (dur || 0.05) + 0.02);
    } catch (e) {}
  }

  function findFighter(roster, id) {
    for (var i = 0; i < roster.length; i++) {
      if (Number(roster[i].id) === Number(id)) return roster[i];
    }
    return roster[0] || { id: id, name: "FIGHTER " + id };
  }

  function getPortrait(f, prefix) {
    if (typeof window.getFighterPortraitUrl === "function") {
      return window.getFighterPortraitUrl(f, prefix);
    }
    if (f && (f.portraitUrl || f.portrait)) {
      var u = f.portraitUrl || f.portrait;
      return (u.indexOf("data:") === 0 || u.indexOf("./") === 0) ? u : ("./" + u);
    }
    var fid = f ? Number(f.id) : 1;
    var customs = (window.__CUSTOM_FIGHTERS__ && Array.isArray(window.__CUSTOM_FIGHTERS__.custom)) ? window.__CUSTOM_FIGHTERS__.custom : [];
    for (var ci = 0; ci < customs.length; ci++) {
      if (Number(customs[ci].id) === fid && customs[ci].portrait) return customs[ci].portrait;
    }
    var regF = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.fighters) || [];
    for (var ri = 0; ri < regF.length; ri++) { if (prefix === "p1" ? regF[ri].p1EngineId === fid : regF[ri].p2EngineId === fid) return "./" + regF[ri].portrait; }
    return regF[0] ? ("./" + regF[0].portrait) : "";
  }

  function getVenueBgUrl(venueKey) {
    if (typeof window.getVenuesList === "function") {
      var list = window.getVenuesList();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === venueKey && list[i].img) return list[i].img;
      }
    }
    var vk = String(venueKey || "ufc").toLowerCase();
    if (vk === "tuf") return "./assets/venues/tuf/background.png";
    var regV = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.venues) || [];
    for (var vi = 0; vi < regV.length; vi++) { if (regV[vi].id === vk) return "./" + (regV[vi].preview || regV[vi].background); }
    return "./assets/venues/" + vk + "/preview.png";
  }

  // ==================== IN-GAME SPRITE FREEZE-FRAME COMPOSER ====================
  // Reads a Stencyl BitmapData frame directly into an HTMLCanvasElement (zero CORS issues!)
  function bmpToCanvas(bmp) {
    if (!bmp) return null;
    var w = bmp.width | 0;
    var h = bmp.height | 0;
    if (w <= 0 || h <= 0) return null;
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    var idata = ctx.createImageData(w, h);
    var out = idata.data;
    if (typeof bmp.getPixel32 === "function") {
      for (var y = 0; y < h; y++) {
        var rOff = y * w;
        for (var x = 0; x < w; x++) {
          var p = bmp.getPixel32(x, y);
          var a = (p >>> 24) & 255;
          if (a > 0) {
            var idx = (rOff + x) << 2;
            out[idx]     = (p >>> 16) & 255;
            out[idx + 1] = (p >>> 8) & 255;
            out[idx + 2] = p & 255;
            out[idx + 3] = a;
          }
        }
      }
      ctx.putImageData(idata, 0, 0);
      return c;
    }
    return null;
  }

  function getStencylLimbCanvas(spriteId, animCandidates, frameIdx) {
    try {
      var HX = window.__SB_HX__;
      if (!HX) return null;
      var Data = HX["com.stencyl.Data"];
      var AnimCls = HX["com.stencyl.models.actor.Animation"];
      if (!Data || typeof Data.get !== "function") return null;
      var res = Data.get().resources;
      var sprite = res ? (typeof res.get === "function" ? res.get(spriteId) : (res.h && res.h[spriteId])) : null;
      if (!sprite) return null;
      if (typeof sprite.loadGraphics === "function") {
        try { sprite.loadGraphics(); } catch (e) {}
      }
      var anims = sprite.animations && sprite.animations.h ? sprite.animations.h : null;
      if (!anims) return null;
      // Stencyl Sprite.animations is an IntMap keyed by animID (0,1,2...), NOT animName!
      // Build a quick animName -> Animation lookup so we always pick the EXACT fighter!
      var byName = {};
      var allKeys = Object.keys(anims);
      for (var k = 0; k < allKeys.length; k++) {
        var aObj = anims[allKeys[k]];
        if (aObj && aObj.animName) byName[String(aObj.animName)] = aObj;
      }
      var anim = null;
      for (var i = 0; i < animCandidates.length; i++) {
        if (byName[animCandidates[i]]) {
          anim = byName[animCandidates[i]];
          break;
        }
      }
      if (!anim && allKeys.length) {
        anim = anims[allKeys[0]];
      }
      if (!anim) return null;
      if (!anim.frames || !anim.frames.length || (AnimCls && anim.frames[0] === AnimCls.UNLOADED) || !anim.frames[0] || !anim.frames[0].width) {
        if (typeof anim.loadGraphics === "function") {
          try { anim.loadGraphics(); } catch (e) {}
        }
      }
      if (!anim.frames || !anim.frames.length) return null;
      var idx = Math.max(0, Math.min(anim.frames.length - 1, frameIdx || 0));
      return bmpToCanvas(anim.frames[idx]);
    } catch (e) {
      return null;
    }
  }

  function loadImageUrl(url, cb) {
    if (!url) { cb(null); return; }
    var isData = url.indexOf("data:") === 0;
    var resolved = isData ? url : ((window.__OFFLINE_DATA_URIS__ && window.__OFFLINE_DATA_URIS__[url]) || url);
    if (!isData && imgLoadCache[resolved]) {
      cb(imgLoadCache[resolved]);
      return;
    }
    var im = new Image();
    if (!isData) im.crossOrigin = "anonymous";
    im.onload = function () {
      if (!isData) imgLoadCache[resolved] = im;
      cb(im);
    };
    im.onerror = function () { cb(null); };
    im.src = resolved;
  }

  window.clearTotFreezeCache = function (fighterId) {
    var keys = Object.keys(freezeFrameCache);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(":" + fighterId + ":") !== -1) delete freezeFrameCache[keys[i]];
    }
  };

  // Extract a single frame from a custom limb PNG (handles 2x2 head sheets or horizontal strips)
  function imageToSingleFrameCanvas(img, targetW, targetH, isHead) {
    if (!img) return null;
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return null;
    var sw = iw, sh = ih;
    if (isHead && iw >= 140 && ih >= 120) {
      // Standard 2x2 damage head sheet -> top-left clean frame
      sw = Math.floor(iw / 2);
      sh = Math.floor(ih / 2);
    }
    var c = document.createElement("canvas");
    c.width = targetW || sw;
    c.height = targetH || sh;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, sw, sh, 0, 0, c.width, c.height);
    return c;
  }

  // Overlay boxing glove onto a forearm canvas (keeps real forearm skin/tattoos, swaps hand tip!)
  function overlayBoxingGloveOnForearm(forearmCanvas, gloveImg, isP1) {
    if (!forearmCanvas || !gloveImg) return forearmCanvas;
    var fw = forearmCanvas.width;
    var fh = forearmCanvas.height;
    var c = document.createElement("canvas");
    c.width = fw;
    c.height = fh;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(forearmCanvas, 0, 0);
    // Clear old 4oz MMA fingers at hand tip
    var clearX = isP1 ? Math.round(fw * 0.56) : 0;
    var clearW = isP1 ? (fw - clearX) : Math.round(fw * 0.44);
    ctx.clearRect(clearX, 0, clearW, fh);
    ctx.drawImage(gloveImg, 0, 0, fw, fh);
    return c;
  }

  function findCustomFighter(fid) {
    try {
      var cf = window.__CUSTOM_FIGHTERS__;
      if (!cf || !Array.isArray(cf.custom)) return null;
      for (var i = 0; i < cf.custom.length; i++) {
        if (Number(cf.custom[i].id) === Number(fid)) return cf.custom[i];
      }
    } catch (e) {}
    return null;
  }

  function renderFighterFreezeFrame(imgEl, isP1, fighterId, isBoxingMode, fallbackPortraitUrl) {
    if (!imgEl) return;
    var fid = Number(fighterId) || 1;
    var cacheKey = (isP1 ? "p1" : "p2") + "_" + fid + "_" + (isBoxingMode ? "box" : "mma");
    if (freezeFrameCache[cacheKey]) {
      imgEl.src = freezeFrameCache[cacheKey];
      return;
    }

    var customCfg = fid >= 100 ? findCustomFighter(fid) : null;
    var vanillaId = customCfg ? (Number(isP1 ? customCfg.baseP1Id : customCfg.baseP2Id) || (isP1 ? 1 : 3)) : fid;
    var sids = isP1
      ? { torso: 1, head: 7, fUarm: 3, fFarm: 15, bUarm: 65, bFarm: 77 }
      : { torso: 9, head: 13, fUarm: 11, fFarm: 17, bUarm: 67, bFarm: 82 };

    var parts = {
      torso: getStencylLimbCanvas(sids.torso, [vanillaId + "ani1", "ani" + vanillaId, "ani1"], 0),
      head:  getStencylLimbCanvas(sids.head,  ["ani" + vanillaId, vanillaId + "ani1", "ani1"], 0),
      fUarm: getStencylLimbCanvas(sids.fUarm, ["ani" + vanillaId, "ani1"], 0),
      fFarm: getStencylLimbCanvas(sids.fFarm, [vanillaId + "ani1", "ani" + vanillaId, "ani1"], 0),
      bUarm: getStencylLimbCanvas(sids.bUarm, ["ani" + vanillaId, "ani1"], 0),
      bFarm: getStencylLimbCanvas(sids.bFarm, ["ani" + vanillaId, "ani1"], 0)
    };

    var tasks = [];
    if (customCfg) {
      var bag = (!isP1 && customCfg.p2_assets) ? customCfg.p2_assets : (customCfg.assets || {});
      var mapKeys = [
        ["torso", "torso",           100, 150, false],
        ["head",  "head",            80,  71,  true],
        ["fUarm", "front_upper_arm", 120, 61,  false],
        ["fFarm", "front_forearm",   79,  29,  false],
        ["bUarm", "back_upper_arm",  120, 66,  false],
        ["bFarm", "back_forearm",    79,  29,  false]
      ];
      mapKeys.forEach(function (spec) {
        if (bag[spec[1]]) {
          tasks.push(function (done) {
            loadImageUrl(bag[spec[1]], function (im) {
              if (im) parts[spec[0]] = imageToSingleFrameCanvas(im, spec[2], spec[3], spec[4]);
              done();
            });
          });
        }
      });
    }

    var boxingGloves = { front: null, back: null };
    if (isBoxingMode) {
      var gFrontUrl = "./assets/effects/boxing_glove_" + (isP1 ? "p1" : "p2") + "_front.png";
      var gBackUrl  = "./assets/effects/boxing_glove_" + (isP1 ? "p1" : "p2") + "_back.png";
      tasks.push(function (done) { loadImageUrl(gFrontUrl, function (im) { boxingGloves.front = im; done(); }); });
      tasks.push(function (done) { loadImageUrl(gBackUrl,  function (im) { boxingGloves.back  = im; done(); }); });
    }

    function finishAssemble() {
      if (!parts.torso || !parts.head) {
        // Fallback to cutout portrait if Stencyl sprites aren't available yet
        applyCutoutPortrait(imgEl, fallbackPortraitUrl);
        return;
      }

      if (isBoxingMode) {
        if (boxingGloves.front && parts.fFarm) parts.fFarm = overlayBoxingGloveOnForearm(parts.fFarm, boxingGloves.front, isP1);
        if (boxingGloves.back  && parts.bFarm) parts.bFarm = overlayBoxingGloveOnForearm(parts.bFarm, boxingGloves.back,  isP1);
      }

      // Assemble crisp waist-up fighting guard stance on pixel-art canvas!
      var W = 210, H = 205;
      var c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      var ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      var tx = 55;
      var ty = 52;

      function drawRotated(partCanvas, pivotX, pivotY, anchorX, anchorY, deg) {
        if (!partCanvas) return;
        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate(deg * Math.PI / 180);
        ctx.drawImage(partCanvas, -anchorX, -anchorY);
        ctx.restore();
      }

      if (isP1) {
        // 1. Back Arm (tucked behind torso, rear glove raised tightly in guard)
        drawRotated(parts.bUarm, tx + 66, ty + 32, 56, 12, -16);
        drawRotated(parts.bFarm, tx + 76, ty + 70, 15, 14, -56);
        // 2. Torso + Shorts
        ctx.drawImage(parts.torso, tx, ty);
        // 3. Head seated directly on the neck
        ctx.drawImage(parts.head, tx + 21, ty - 34);
        // 4. Front Arm (shoulder seated cleanly, forearm raised sharply to chin guard)
        drawRotated(parts.fUarm, tx + 43, ty + 33, 57, 12, 6);
        drawRotated(parts.fFarm, tx + 39, ty + 74, 15, 14, -38);
      } else {
        // Exact horizontal mirror for P2 (facing left)
        // 1. Back Arm
        drawRotated(parts.bUarm, tx + 34, ty + 32, 64, 12, 16);
        drawRotated(parts.bFarm, tx + 24, ty + 70, 64, 14, 56);
        // 2. Torso + Shorts
        ctx.drawImage(parts.torso, tx, ty);
        // 3. Head seated directly on the neck
        ctx.drawImage(parts.head, tx - 1, ty - 34);
        // 4. Front Arm
        drawRotated(parts.fUarm, tx + 57, ty + 33, 63, 12, -6);
        drawRotated(parts.fFarm, tx + 61, ty + 74, 64, 14, 38);
      }

      // Tight-crop transparent margins (keep bottom flush with shorts hem!)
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
          var cx0 = Math.max(0, minX - pad);
          var cy0 = Math.max(0, minY - pad);
          var cw = Math.min(W - cx0, (maxX - minX + 1) + pad * 2);
          var ch = Math.min(H - cy0, (maxY - minY + 1) + pad);
          var out = document.createElement("canvas");
          out.width = cw;
          out.height = ch;
          var octx = out.getContext("2d");
          octx.imageSmoothingEnabled = false;
          octx.drawImage(c, cx0, cy0, cw, ch, 0, 0, cw, ch);
          var dataUrl = out.toDataURL("image/png");
          freezeFrameCache[cacheKey] = dataUrl;
          imgEl.src = dataUrl;
          return;
        }
      } catch (e) {}

      var url = c.toDataURL("image/png");
      freezeFrameCache[cacheKey] = url;
      imgEl.src = url;
    }

    if (tasks.length === 0) {
      finishAssemble();
    } else {
      var remaining = tasks.length;
      tasks.forEach(function (fn) {
        fn(function () {
          remaining--;
          if (remaining <= 0) finishAssemble();
        });
      });
    }
  }
  window.renderFighterFreezeFrame = renderFighterFreezeFrame;

  // Fallback portrait cutout (only used if Stencyl sprites haven't loaded yet)
  function applyCutoutPortrait(imgEl, srcUrl) {
    if (!imgEl || !srcUrl) return;
    if (cutoutCache[srcUrl]) {
      imgEl.src = cutoutCache[srcUrl];
      return;
    }
    var probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.onload = function () {
      try {
        var w = probe.naturalWidth || probe.width;
        var h = probe.naturalHeight || probe.height;
        if (!w || !h || w > 256 || h > 256) return;
        var c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        var ctx = c.getContext("2d");
        ctx.drawImage(probe, 0, 0);
        var imgData = ctx.getImageData(0, 0, w, h);
        var d = imgData.data;
        function isCardBg(r, g, b, a) {
          if (a < 30) return true;
          if (r > 195 && g > 205 && b > 210) return true;
          if (b > r + 18 && b > 95 && r < 185) return true;
          if (b >= r + 8 && g >= r + 4 && b > 140) return true;
          return false;
        }
        var trOff = (w - 1) * 4;
        if (!isCardBg(d[0], d[1], d[2], d[3]) && !isCardBg(d[trOff], d[trOff + 1], d[trOff + 2], d[trOff + 3])) return;
        var visited = new Uint8Array(w * h);
        var queue = new Int32Array(w * h);
        var head = 0, tail = 0;
        function enqueue(x, y) {
          var idx = y * w + x;
          if (visited[idx]) return;
          var p = idx * 4;
          if (!isCardBg(d[p], d[p + 1], d[p + 2], d[p + 3])) return;
          visited[idx] = 1;
          queue[tail++] = idx;
        }
        for (var x = 0; x < w; x++) { enqueue(x, 0); enqueue(x, h - 1); }
        for (var y = 0; y < h; y++) { enqueue(0, y); enqueue(w - 1, y); }
        while (head < tail) {
          var cur = queue[head++];
          var cx = cur % w;
          var cy = (cur - cx) / w;
          d[cur * 4 + 3] = 0;
          if (cx > 0) enqueue(cx - 1, cy);
          if (cx < w - 1) enqueue(cx + 1, cy);
          if (cy > 0) enqueue(cx, cy - 1);
          if (cy < h - 1) enqueue(cx, cy + 1);
        }
        ctx.putImageData(imgData, 0, 0);
        var url = c.toDataURL("image/png");
        cutoutCache[srcUrl] = url;
        imgEl.src = url;
      } catch (e) {}
    };
    probe.src = srcUrl;
  }

  function getPhysicalProfile(fighterId, fighterName) {
    var seed = (Number(fighterId) || 1) * 37 + String(fighterName || "").length * 13;
    var inches = 67 + (seed % 9);
    var ft = Math.floor(inches / 12);
    var rem = inches % 12;
    var reach = inches + 1 + ((seed >> 2) % 5);
    var weight = 145 + ((seed * 3) % 7) * 15;
    var wins = 11 + (seed % 18);
    var losses = 1 + ((seed >> 3) % 6);
    var age = 24 + (seed % 12);
    var recStr = wins + "-" + losses;
    // Use real-life record from centralized asset registry when available
    var regF = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.fighters) || [];
    var upName = String(fighterName || "").toUpperCase().trim();
    for (var i = 0; i < regF.length; i++) {
      if (regF[i] && regF[i].record && String(regF[i].name || "").toUpperCase().trim() === upName) {
        recStr = String(regF[i].record);
        break;
      }
    }
    return {
      age: age,
      height: ft + "'" + rem + '"',
      reach: reach + '"',
      weightNum: String(weight),
      weight: weight + " LBS",
      record: recStr
    };
  }

  function formatPowerMult(val) {
    var r = Math.round(val * 100) / 100;
    if (Math.abs(r - Math.round(r)) < 0.005) return r.toFixed(1) + "x";
    return String(r) + "x";
  }

  // Exact real in-game stats matching Big Shot MMA gameplay & Big Shot MMA Studio!
  function computeFighterStats(isP1, fighter, cfg) {
    var opts = cfg.opts || {};
    var gp = opts.grandPrix || null;
    var em = opts.extraMode || null;
    var story = window.__STORY_FIGHT_ACTIVE__ || null;

    // 1. Base vanilla gameplay defaults (75 HP, 1.0x Power, 5/10 Chin, 5/10 Speed)
    var hp = 75;
    var power = 1.0;
    var chin = 5;
    var speed = 5;

    // 2. Apply Custom Fighter or Big Shot MMA Studio overrides (exact same lookup as streetbeefs-mod.js)
    try {
      var cf = window.__CUSTOM_FIGHTERS__;
      if (cf && fighter) {
        var ov = null;
        if (fighter.id >= 100 && Array.isArray(cf.custom)) {
          ov = cf.custom.find(function (c) { return Number(c.id) === Number(fighter.id); });
        } else if (cf.overrides && cf.overrides[isP1 ? "p1" : "p2"]) {
          ov = cf.overrides[isP1 ? "p1" : "p2"][String(fighter.id)];
        }
        if (ov) {
          if (typeof ov.maxHp === "number" && ov.maxHp >= 30) hp = Math.round(ov.maxHp);
          if (typeof ov.power === "number" && ov.power > 0) power = ov.power;
          if (typeof ov.chin === "number" && ov.chin > 0) chin = Math.round(ov.chin);
          if (typeof ov.speed === "number" && ov.speed > 0) speed = Math.round(ov.speed);
        }
      }
    } catch (e) {}

    // 3. Apply active mode modifiers (Career Camp, PRIDE Grand Prix wear, Extra Modes, explicit HP caps)
    if (isP1) {
      if (typeof opts.p1MaxHp === "number" && opts.p1MaxHp >= 30) hp = Math.round(opts.p1MaxHp);
      if (story && story.p1Stats) {
        if (typeof story.p1Stats.powerMult === "number") power *= story.p1Stats.powerMult;
        if (typeof story.p1Stats.chin === "number") chin = Math.round(story.p1Stats.chin);
        if (typeof story.p1Stats.speed === "number") speed = Math.round(story.p1Stats.speed);
      }
      if (gp) {
        if (typeof gp.p1MaxHp === "number" && gp.p1MaxHp >= 30) hp = Math.round(gp.p1MaxHp);
        if (typeof gp.powerScale === "number") power *= gp.powerScale;
        if (typeof gp.chinDelta === "number") chin += gp.chinDelta;
      }
      if (em) {
        if (typeof em.powerScale === "number") power *= em.powerScale;
        if (typeof em.chinDelta === "number") chin += em.chinDelta;
      }
    } else {
      if (typeof opts.p2MaxHp === "number" && opts.p2MaxHp >= 30) hp = Math.round(opts.p2MaxHp);
    }

    return {
      hp: Math.max(10, Math.round(hp)),
      power: Math.max(0.4, Math.min(2.5, power)),
      chin: Math.max(1, Math.min(12, Math.round(chin))),
      speed: Math.max(1, Math.min(10, Math.round(speed)))
    };
  }

  function splitStackedName(fullName) {
    var parts = String(fullName || "FIGHTER").trim().split(/\s+/);
    if (parts.length <= 1) return [parts[0] || "FIGHTER", ""];
    var last = parts.pop();
    return [parts.join(" "), last];
  }

  function buildFreedom250CrestHtml() {
    return '<img class="tot-f250-crest-img" src="./assets/UI/logo_freedom250.png" alt="UFC Freedom 250" />';
  }

  function buildFlagSvg(side) {
    if (side === "left") {
      return (
        '<svg class="tot-f250-flag-svg" viewBox="0 0 300 420" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
          '<defs><linearGradient id="waveShadeL" x1="0" y1="0" x2="1" y2="0.3">' +
            '<stop offset="0%" stop-color="rgba(0,0,0,0.32)"/><stop offset="35%" stop-color="rgba(255,255,255,0.14)"/>' +
            '<stop offset="68%" stop-color="rgba(0,0,0,0.22)"/><stop offset="100%" stop-color="rgba(0,0,0,0.40)"/>' +
          '</linearGradient></defs>' +
          '<rect width="300" height="420" fill="#0d2a63"/>' +
          '<path d="M0,45 Q150,15 300,65 L300,125 Q150,75 0,105 Z" fill="#c8102e"/>' +
          '<path d="M0,105 Q150,75 300,125 L300,185 Q150,135 0,165 Z" fill="#f3f2ed"/>' +
          '<path d="M0,165 Q150,135 300,185 L300,245 Q150,195 0,225 Z" fill="#c8102e"/>' +
          '<path d="M0,225 Q150,195 300,245 L300,305 Q150,255 0,285 Z" fill="#f3f2ed"/>' +
          '<path d="M0,285 Q150,255 300,305 L300,365 Q150,315 0,345 Z" fill="#c8102e"/>' +
          '<path d="M0,345 Q150,315 300,365 L300,420 L0,420 Z" fill="#f3f2ed"/>' +
          '<rect x="0" y="0" width="155" height="215" fill="#0a2152"/>' +
          '<g fill="#ffffff" opacity="0.92" font-size="24">' +
            '<text x="20" y="46">&#9733;</text><text x="68" y="46">&#9733;</text><text x="116" y="46">&#9733;</text>' +
            '<text x="44" y="88">&#9733;</text><text x="92" y="88">&#9733;</text>' +
            '<text x="20" y="130">&#9733;</text><text x="68" y="130">&#9733;</text><text x="116" y="130">&#9733;</text>' +
            '<text x="44" y="172">&#9733;</text><text x="92" y="172">&#9733;</text>' +
          '</g>' +
          '<rect width="300" height="420" fill="url(#waveShadeL)"/>' +
        '</svg>'
      );
    }
    return (
      '<svg class="tot-f250-flag-svg" viewBox="0 0 300 420" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><linearGradient id="waveShadeR" x1="0" y1="0" x2="1" y2="0.25">' +
          '<stop offset="0%" stop-color="rgba(0,0,0,0.36)"/><stop offset="40%" stop-color="rgba(255,255,255,0.12)"/>' +
          '<stop offset="75%" stop-color="rgba(0,0,0,0.22)"/><stop offset="100%" stop-color="rgba(0,0,0,0.38)"/>' +
        '</linearGradient></defs>' +
        '<rect width="300" height="420" fill="#f3f2ed"/>' +
        '<path d="M0,0 L300,0 L300,56 Q150,82 0,48 Z" fill="#b91c1c"/>' +
        '<path d="M0,104 Q150,138 300,112 L300,168 Q150,194 0,160 Z" fill="#b91c1c"/>' +
        '<path d="M0,216 Q150,250 300,224 L300,280 Q150,306 0,272 Z" fill="#b91c1c"/>' +
        '<path d="M0,328 Q150,362 300,336 L300,392 Q150,418 0,384 Z" fill="#b91c1c"/>' +
        '<rect x="0" y="0" width="142" height="236" fill="#0a1f4d"/>' +
        '<g fill="#ffffff" opacity="0.92" font-size="24">' +
          '<text x="16" y="44">&#9733;</text><text x="64" y="44">&#9733;</text><text x="108" y="44">&#9733;</text>' +
          '<text x="40" y="90">&#9733;</text><text x="86" y="90">&#9733;</text>' +
          '<text x="16" y="136">&#9733;</text><text x="64" y="136">&#9733;</text><text x="108" y="136">&#9733;</text>' +
          '<text x="40" y="182">&#9733;</text><text x="86" y="182">&#9733;</text>' +
          '<text x="16" y="224">&#9733;</text><text x="64" y="224">&#9733;</text><text x="108" y="224">&#9733;</text>' +
        '</g>' +
        '<rect width="300" height="420" fill="url(#waveShadeR)"/>' +
      '</svg>'
    );
  }

  function scaleStageToFit(overlay) {
    if (!overlay) return;
    var stage = overlay.querySelector(".tot-stage");
    if (!stage) return;
    var rect = overlay.getBoundingClientRect();
    var w = rect.width || window.innerWidth || 1280;
    var h = rect.height || window.innerHeight || 720;
    var scale = Math.min(w / 1280, h / 720);
    stage.style.transform = "scale(" + scale.toFixed(4) + ")";
  }

  var taleThemeAudio = null;
  var taleThemeFadeTimer = null;
  var taleThemeDelayTimer = null;

  function isGameMuted() {
    try {
      var HX = window.__SB_HX__;
      var Eng = HX && HX["com.stencyl.Engine"];
      if (Eng && Eng.engine && Eng.engine.getGameAttribute("Mute")) return true;
    } catch (e) {}
    return false;
  }

  function setTapeProgressDuration(sec) {
    try {
      var fills = document.querySelectorAll("#mma-tale-overlay .tot-prog-fill");
      for (var i = 0; i < fills.length; i++) {
        fills[i].style.animationDuration = Math.max(1, Number(sec) || 34.5).toFixed(2) + "s";
      }
    } catch (e) {}
  }

  function startTaleTheme(onFinishCb, onFallbackCb) {
    if (taleThemeDelayTimer) {
      clearTimeout(taleThemeDelayTimer);
      taleThemeDelayTimer = null;
    }
    if (taleThemeFadeTimer) {
      clearInterval(taleThemeFadeTimer);
      taleThemeFadeTimer = null;
    }
    if (isGameMuted()) {
      if (typeof onFallbackCb === "function") onFallbackCb();
      return;
    }
    try {
      if (!taleThemeAudio) {
        var b64 = window.__OFFLINE_FILES__ && window.__OFFLINE_FILES__["assets/audio/tale_of_the_tape.mp3"];
        var src = b64 ? ("data:audio/mpeg;base64," + b64) : "./assets/audio/tale_of_the_tape.mp3";
        taleThemeAudio = new Audio(src);
        taleThemeAudio.preload = "auto";
        taleThemeAudio.loop = false;
      }
      var aud = taleThemeAudio;
      aud.pause();
      aud.currentTime = 0;
      aud.volume = 0.65;
      aud.onended = function () {
        if (window.__TALE_OF_TAPE_OPEN__ && typeof onFinishCb === "function") {
          onFinishCb();
        }
      };
      var syncDur = function () {
        if (aud.duration && isFinite(aud.duration) && aud.duration > 1) {
          setTapeProgressDuration(aud.duration + 0.45);
        }
      };
      aud.onloadedmetadata = syncDur;
      if (aud.readyState >= 1) syncDur();

      // Slight 450ms cinematic beat before the Tale of the Tape theme kicks in!
      taleThemeDelayTimer = setTimeout(function () {
        taleThemeDelayTimer = null;
        if (!window.__TALE_OF_TAPE_OPEN__ || isGameMuted()) return;
        try {
          aud.currentTime = 0;
          aud.volume = 0.65;
          var p = aud.play();
          if (p && typeof p.catch === "function") {
            p.catch(function () {
              if (window.__TALE_OF_TAPE_OPEN__ && typeof onFallbackCb === "function") onFallbackCb();
            });
          }
        } catch (e) {
          if (window.__TALE_OF_TAPE_OPEN__ && typeof onFallbackCb === "function") onFallbackCb();
        }
      }, 450);
    } catch (e) {
      if (typeof onFallbackCb === "function") onFallbackCb();
    }
  }

  function stopTaleTheme(immediate) {
    if (taleThemeDelayTimer) {
      clearTimeout(taleThemeDelayTimer);
      taleThemeDelayTimer = null;
    }
    if (taleThemeFadeTimer) {
      clearInterval(taleThemeFadeTimer);
      taleThemeFadeTimer = null;
    }
    if (!taleThemeAudio) return;
    try {
      taleThemeAudio.onended = null;
      if (immediate) {
        taleThemeAudio.pause();
        taleThemeAudio.currentTime = 0;
        return;
      }
      var aud = taleThemeAudio;
      var startVol = aud.volume || 0.65;
      var steps = 8;
      var step = 0;
      taleThemeFadeTimer = setInterval(function () {
        step++;
        var v = Math.max(0, startVol * (1 - step / steps));
        try { aud.volume = v; } catch (e) {}
        if (step >= steps) {
          clearInterval(taleThemeFadeTimer);
          taleThemeFadeTimer = null;
          try { aud.pause(); aud.currentTime = 0; } catch (e) {}
        }
      }, 40);
    } catch (e) {}
  }

  function finishTape(immediate) {
    stopTaleTheme(immediate);
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
    if (activeResizeHandler) {
      window.removeEventListener("resize", activeResizeHandler);
      activeResizeHandler = null;
    }
    var overlay = document.getElementById("mma-tale-overlay");
    var cb = activeDoneCb;
    activeDoneCb = null;
    window.__TALE_OF_TAPE_OPEN__ = false;

    // Raise pure-black transition curtain BEFORE hiding Tale of the Tape so Main Menu NEVER flashes!
    if (typeof window.showSceneCurtain === "function") {
      window.showSceneCurtain(true);
    }

    if (overlay) {
      if (immediate) {
        overlay.style.display = "none";
        overlay.innerHTML = "";
      } else {
        overlay.classList.add("tot-fade-out");
        setTimeout(function () {
          overlay.style.display = "none";
          overlay.classList.remove("tot-fade-out");
          overlay.innerHTML = "";
        }, 180);
      }
    }
    if (typeof cb === "function") cb();
  }

  window.showTaleOfTheTape = function (cfg, onDone) {
    var overlay = document.getElementById("mma-tale-overlay");
    if (!overlay) {
      if (typeof onDone === "function") onDone();
      return;
    }

    if (activeTimer) clearTimeout(activeTimer);
    if (activeResizeHandler) window.removeEventListener("resize", activeResizeHandler);
    activeDoneCb = onDone;
    window.__TALE_OF_TAPE_OPEN__ = true;

    var p1Roster = (typeof window.getP1Roster === "function") ? window.getP1Roster() : [];
    var p2Roster = (typeof window.getP2Roster === "function") ? window.getP2Roster() : [];
    var p1 = findFighter(p1Roster, cfg.p1Char);
    var p2 = findFighter(p2Roster, cfg.p2Char);
    var storyActive = (cfg.opts && cfg.opts.storyMode && window.__STORY_FIGHT_ACTIVE__) ? window.__STORY_FIGHT_ACTIVE__ : null;
    var p1Name = String(
      (cfg.opts && cfg.opts.p1NameOverride) ||
      (storyActive && storyActive.p1Stats && storyActive.p1Stats.name) ||
      p1.name || "PLAYER 1"
    ).toUpperCase();
    var p2Name = String(
      (cfg.opts && cfg.opts.p2NameOverride) ||
      (cfg.opts && cfg.opts.grandPrix && cfg.opts.grandPrix.oppName) ||
      (cfg.opts && cfg.opts.extraMode && cfg.opts.extraMode.oppName) ||
      (cfg.opts && cfg.opts.p2Name) ||
      p2.name || "OPPONENT"
    ).toUpperCase();

    var p1Lines = splitStackedName(p1Name);
    var p2Lines = splitStackedName(p2Name);

    var venueKey = VENUE_THEMES[cfg.venue] ? cfg.venue : "ufc";
    var theme = VENUE_THEMES[venueKey];
    var venueBgUrl = getVenueBgUrl(venueKey);
    var p1PortraitUrl = getPortrait(p1, "p1");
    var p2PortraitUrl = getPortrait(p2, "p2");
    var p1Phys = getPhysicalProfile(p1.id, p1Name);
    var p2Phys = getPhysicalProfile(p2.id, p2Name);
    if (storyActive && storyActive.p1Stats && storyActive.p1Stats.record) {
      p1Phys.record = storyActive.p1Stats.record;
    }
    if (storyActive && storyActive.p1Stats && storyActive.p1Stats.oppRecord) {
      p2Phys.record = storyActive.p1Stats.oppRecord;
    }
    var p1Stats = computeFighterStats(true, p1, cfg);
    var p2Stats = computeFighterStats(false, p2, cfg);
    var isBoxingMode = !!(cfg.opts && cfg.opts.extraMode && cfg.opts.extraMode.boxingMode);

    var p1Total = p1Stats.hp + p1Stats.power + p1Stats.chin;
    var p2Total = p2Stats.hp + p2Stats.power + p2Stats.chin;
    var diffPts = Math.abs(p1Total - p2Total);
    var favOdds = "-" + (140 + diffPts * 6);
    var dogOdds = "+" + (115 + diffPts * 5);
    var p1Fav = p1Total >= p2Total;

    var towerTitle = theme.division;
    var towerSub = theme.subTitle;
    var crestTop = theme.crestTop;
    var crestSub = theme.crestSub;
    var p1Badge = "1";
    var p2Badge = "2";
    var hypeBanner = null;

    if (cfg.opts && cfg.opts.grandPrix) {
      towerTitle = "PRIDE GRAND PRIX";
      towerSub = "BOUT " + cfg.opts.grandPrix.boutNumber + " OF 4";
    } else if (cfg.opts && cfg.opts.extraMode) {
      towerTitle = isBoxingMode ? "CLASSIC BOXING" : (cfg.opts.extraMode.mode || "SPECIAL").toUpperCase();
      towerSub = cfg.opts.extraMode.chyronText || "SPECIAL BOUT";
    } else if (storyActive && storyActive.bout) {
      towerTitle = storyActive.bout.title || theme.division;
      towerSub = storyActive.bout.isSuperfight ? "DOUBLE-CHAMP SUPERFIGHT"
               : storyActive.bout.isRival ? "GRUDGE MATCH • RIVALRY"
               : (storyActive.bout.isTitle ? "CHAMPIONSHIP" : "CAREER BOUT");
      if (storyActive.p1Stats && storyActive.p1Stats.rank) p1Badge = storyActive.p1Stats.rank;
      if (storyActive.p1Stats && storyActive.p1Stats.oppRank) p2Badge = storyActive.p1Stats.oppRank;
      else if (storyActive.bout.isTitle) p2Badge = "C";
      if (storyActive.bout.isSuperfight) {
        hypeBanner = { text: "★ DOUBLE-CHAMP SUPERFIGHT • 2 BELTS ON THE LINE ★", cls: "gold" };
      } else if (storyActive.bout.isRival) {
        hypeBanner = { text: "🔥 GRUDGE MATCH • BITTER RIVALRY (+40% PURSE) 🔥", cls: "rival" };
      } else if (storyActive.p1Stats && storyActive.p1Stats.doubleChamp) {
        hypeBanner = { text: "★★ TWO-DIVISION UNDISPUTED CHAMPION ★★", cls: "gold" };
      }
    }

    var rows = [
      { label: "HEALTH", v1: String(p1Stats.hp),            v2: String(p2Stats.hp),            p1Pct: Math.min(100, Math.round((p1Stats.hp / 120) * 100)),    p2Pct: Math.min(100, Math.round((p2Stats.hp / 120) * 100)) },
      { label: "POWER",  v1: formatPowerMult(p1Stats.power), v2: formatPowerMult(p2Stats.power), p1Pct: Math.min(100, Math.round((p1Stats.power / 2.0) * 100)), p2Pct: Math.min(100, Math.round((p2Stats.power / 2.0) * 100)) },
      { label: "CHIN",   v1: p1Stats.chin + "/10",          v2: p2Stats.chin + "/10",          p1Pct: Math.min(100, Math.round((p1Stats.chin / 10) * 100)),   p2Pct: Math.min(100, Math.round((p2Stats.chin / 10) * 100)) },
      { label: "SPEED",  v1: p1Stats.speed + "/10",         v2: p2Stats.speed + "/10",         p1Pct: Math.min(100, Math.round((p1Stats.speed / 10) * 100)),  p2Pct: Math.min(100, Math.round((p2Stats.speed / 10) * 100)) }
    ];

    var p1Arch = (typeof window.getFighterArchetype === "function") ? window.getFighterArchetype(true, p1.id) : { name: "RED CORNER", color: "#ff4b64" };
    var p2Arch = (typeof window.getFighterArchetype === "function") ? window.getFighterArchetype(false, p2.id) : { name: "BLUE CORNER", color: "#38bdf8" };

    renderVenueBroadcastCard({
      mode: "tape",
      venueKey: venueKey,
      theme: theme,
      venueBgUrl: venueBgUrl,
      p1Id: p1.id,
      p2Id: p2.id,
      p1Name: p1Name,
      p2Name: p2Name,
      p1Lines: p1Lines,
      p2Lines: p2Lines,
      p1PortraitUrl: p1PortraitUrl,
      p2PortraitUrl: p2PortraitUrl,
      p1Badge: p1Badge,
      p2Badge: p2Badge,
      p1SubLeft: p1Phys.record,
      p2SubLeft: p2Phys.record,
      p1SubRight: p1Arch.name,
      p2SubRight: p2Arch.name,
      p1SubColor: p1Arch.color,
      p2SubColor: p2Arch.color,
      towerTitle: towerTitle,
      towerSub: towerSub,
      crestTop: crestTop,
      crestSub: crestSub,
      rows: rows,
      isBoxingMode: isBoxingMode,
      winnerSide: null,
      canRematch: false,
      hypeBanner: hypeBanner,
      koSnapshot: null
    }, overlay, onDone, null);
  };

  // ==================== VENUE-THEMED POST-FIGHT BROADCAST STAT CARD ====================
  var activePostContinue = null;
  var activePostRematch = null;

  function closePostFightStats(cb) {
    if (activeResizeHandler) {
      window.removeEventListener("resize", activeResizeHandler);
      activeResizeHandler = null;
    }
    window.__POST_FIGHT_STATS_OPEN__ = false;
    activePostContinue = null;
    activePostRematch = null;
    var overlay = document.getElementById("mma-tale-overlay");
    if (overlay) {
      overlay.classList.add("tot-fade-out");
      setTimeout(function () {
        if (!window.__TALE_OF_TAPE_OPEN__ && !window.__POST_FIGHT_STATS_OPEN__) {
          overlay.style.display = "none";
          overlay.classList.remove("tot-fade-out");
          overlay.innerHTML = "";
        }
        if (typeof window.syncGrandPrixMainMenuButton === "function") {
          window.syncGrandPrixMainMenuButton();
        }
        if (typeof cb === "function") cb();
      }, 160);
      return;
    }
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    if (typeof cb === "function") cb();
  }

  window.showPostFightStats = function (summary, onContinue, onRematch) {
    var overlay = document.getElementById("mma-tale-overlay");
    if (!overlay || !summary) {
      if (typeof onContinue === "function") onContinue();
      return;
    }
    if (activeTimer) { clearTimeout(activeTimer); activeTimer = null; }
    if (activeResizeHandler) window.removeEventListener("resize", activeResizeHandler);
    window.__TALE_OF_TAPE_OPEN__ = false;
    window.__POST_FIGHT_STATS_OPEN__ = true;
    if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.resumeForMenu === "function") {
      window.BSMMA_MUSIC.resumeForMenu();
    }
    activePostContinue = onContinue || null;
    activePostRematch = onRematch || null;

    var venueKey = VENUE_THEMES[summary.venue] ? summary.venue : "ufc";
    var theme = VENUE_THEMES[venueKey];
    var venueBgUrl = getVenueBgUrl(venueKey);
    var p1Name = String(summary.p1Name || "PLAYER 1").toUpperCase();
    var p2Name = String(summary.p2Name || "OPPONENT").toUpperCase();
    var p1Lines = splitStackedName(p1Name);
    var p2Lines = splitStackedName(p2Name);
    var p1Roster = (typeof window.getP1Roster === "function") ? window.getP1Roster() : [];
    var p2Roster = (typeof window.getP2Roster === "function") ? window.getP2Roster() : [];
    var p1Obj = findFighter(p1Roster, summary.p1Char);
    var p2Obj = findFighter(p2Roster, summary.p2Char);
    var p1PortraitUrl = getPortrait(p1Obj, "p1");
    var p2PortraitUrl = getPortrait(p2Obj, "p2");
    var s = summary.stats || {};

    var maxS = Math.max(1, s.p1Strikes || 0, s.p2Strikes || 0);
    var maxK = Math.max(1, s.p1Kicks || 0, s.p2Kicks || 0);
    var maxKd = Math.max(1, s.p1Kds || 0, s.p2Kds || 0);
    var maxC = Math.max(1, s.p1Counters || 0, s.p2Counters || 0);
    var maxCb = Math.max(1, s.p1MaxCombo || 0, s.p2MaxCombo || 0);

    var statRows = [
      { label: "STRIKES",    v1: String(s.p1Strikes || 0),  v2: String(s.p2Strikes || 0),  p1Pct: Math.round(((s.p1Strikes || 0) / maxS) * 100),  p2Pct: Math.round(((s.p2Strikes || 0) / maxS) * 100) },
      { label: "KICKS",      v1: String(s.p1Kicks || 0),    v2: String(s.p2Kicks || 0),    p1Pct: Math.round(((s.p1Kicks || 0) / maxK) * 100),    p2Pct: Math.round(((s.p2Kicks || 0) / maxK) * 100) },
      { label: "KNOCKDOWNS", v1: String(s.p1Kds || 0),      v2: String(s.p2Kds || 0),      p1Pct: Math.round(((s.p1Kds || 0) / maxKd) * 100),     p2Pct: Math.round(((s.p2Kds || 0) / maxKd) * 100) },
      { label: "COUNTERS",   v1: String(s.p1Counters || 0), v2: String(s.p2Counters || 0), p1Pct: Math.round(((s.p1Counters || 0) / maxC) * 100), p2Pct: Math.round(((s.p2Counters || 0) / maxC) * 100) },
      { label: "MAX COMBO",  v1: String(s.p1MaxCombo || 0), v2: String(s.p2MaxCombo || 0), p1Pct: Math.round(((s.p1MaxCombo || 0) / maxCb) * 100), p2Pct: Math.round(((s.p2MaxCombo || 0) / maxCb) * 100) }
    ];

    var winnerSide = summary.draw ? "draw" : (summary.won ? "p1" : "p2");
    renderVenueBroadcastCard({
      mode: "postfight",
      venueKey: venueKey,
      theme: theme,
      venueBgUrl: venueBgUrl,
      p1Id: summary.p1Char,
      p2Id: summary.p2Char,
      p1Name: p1Name,
      p2Name: p2Name,
      p1Lines: p1Lines,
      p2Lines: p2Lines,
      p1PortraitUrl: p1PortraitUrl,
      p2PortraitUrl: p2PortraitUrl,
      p1Badge: winnerSide === "p1" ? "W" : (winnerSide === "draw" ? "D" : "L"),
      p2Badge: winnerSide === "p2" ? "W" : (winnerSide === "draw" ? "D" : "L"),
      p1SubLeft: winnerSide === "p1" ? "WINNER" : (winnerSide === "draw" ? "DRAW" : "DEFEATED"),
      p2SubLeft: winnerSide === "p2" ? "WINNER" : (winnerSide === "draw" ? "DRAW" : "DEFEATED"),
      p1SubRight: (s.p1Strikes || 0) + " LANDED",
      p2SubRight: (s.p2Strikes || 0) + " LANDED",
      p1SubColor: winnerSide === "p1" ? "#3ee87a" : "#94a3b8",
      p2SubColor: winnerSide === "p2" ? "#3ee87a" : "#94a3b8",
      towerTitle: "FIGHT STATS",
      towerSub: summary.methodLabel || "FINAL RESULT",
      rows: statRows,
      isBoxingMode: !!summary.isBoxingMode,
      winnerSide: winnerSide,
      canRematch: !!(summary.canRematch && typeof onRematch === "function"),
      method: summary.method || "DECISION",
      judgeCards: summary.judgeCards || [],
      judgeVerdict: summary.judgeVerdict || null,
      p1Name: p1Name,
      p2Name: p2Name,
      koSnapshot: summary.koSnapshot || null,
      hypeBanner: null
    }, overlay, onContinue, onRematch);
  };

  function renderVenueBroadcastCard(d, overlay, onDone, onRematch) {
    var venueKey = d.venueKey;
    var theme = d.theme;
    var rows = d.rows;
    var isPost = (d.mode === "postfight");
    var p1WinCls = (isPost && d.winnerSide === "p1") ? " tot-is-winner" : ((isPost && d.winnerSide === "p2") ? " tot-is-loser" : "");
    var p2WinCls = (isPost && d.winnerSide === "p2") ? " tot-is-winner" : ((isPost && d.winnerSide === "p1") ? " tot-is-loser" : "");
    var p1WinTag = (isPost && d.winnerSide === "p1") ? '<div class="tot-winner-ribbon">&#9733; WINNER &#9733;</div>' : '';
    var p2WinTag = (isPost && d.winnerSide === "p2") ? '<div class="tot-winner-ribbon">&#9733; WINNER &#9733;</div>' : '';

    var fxHtml = "";
    if (venueKey === "streetbeefs") {
      fxHtml = '<div class="tot-fx-vhs-scan"></div><div class="tot-fx-vhs-bar"></div><div class="tot-vhs-rec"><span class="tot-rec-dot"></span>REC 2006</div>';
    } else if (venueKey === "colosseum") {
      fxHtml = '<div class="tot-fx-embers"><span></span><span></span><span></span><span></span><span></span><span></span></div>';
    } else if (venueKey === "pride") {
      fxHtml = '<div class="tot-fx-spot s1"></div><div class="tot-fx-spot s2"></div>';
    } else if (venueKey === "tokyo") {
      fxHtml = '<div class="tot-fx-cyber-scan"></div>';
    }

    var f1Top = d.p1Lines[1] ? d.p1Lines[0] : "RED CORNER";
    var f1Bot = d.p1Lines[1] ? d.p1Lines[1] : d.p1Lines[0];
    var f2Top = d.p2Lines[1] ? d.p2Lines[0] : "BLUE CORNER";
    var f2Bot = d.p2Lines[1] ? d.p2Lines[1] : d.p2Lines[0];
    var progHtml = isPost ? '' : '<div class="tot-prog-track"><div class="tot-prog-fill"></div></div>';
    function pxBtnSpan(label, scale) {
      return '<span class="px-txt" data-font="80" data-scale="' + scale + '" data-text="' + escHtml(label) + '"></span>';
    }
    var hasJudgeCards = !!(isPost && d.method === "DECISION" && Array.isArray(d.judgeCards) && d.judgeCards.length > 0);
    var finishBtnHtml = hasJudgeCards
      ? '<div class="tot-finish-btn-wrap"><button id="tot-judge-btn" class="bsb-btn blue-btn tot-finish-btn" type="button">' + pxBtnSpan("* JUDGE SCORECARDS *", 0.70) + '</button></div>'
      : '';
    var stageBody = "";

    // ==================== 1. WHITE HOUSE — UFC FREEDOM 250 ====================
    if (venueKey === "whitehouse") {
      var f250RowsHtml = rows.map(function (r, idx) {
        return (
          '<div class="tot-f250-row" style="animation-delay:' + (0.20 + idx * 0.10).toFixed(2) + 's;">' +
            '<div class="tot-f250-val">' + escHtml(r.v1) + '</div>' +
            '<div class="tot-f250-lbl"><span>' + escHtml(r.label) + '</span><i></i></div>' +
            '<div class="tot-f250-val">' + escHtml(r.v2) + '</div>' +
          '</div>'
        );
      }).join("");

      stageBody =
        '<div class="tot-f250-layout">' +
          '<div class="tot-f250-col p1-flank' + p1WinCls + '">' +
            p1WinTag +
            '<div class="tot-f250-frame p1-bg">' +
              '<img id="tot-p1-img" class="tot-cutout-img" src="' + d.p1PortraitUrl + '" alt="' + escHtml(d.p1Name) + '" />' +
            '</div>' +
            '<div class="tot-f250-plate">' +
              '<div class="tot-f250-fname"><span class="tot-f250-pip">' + escHtml(d.p1Badge) + '</span><span class="tot-f250-first">' + escHtml(f1Top) + '</span></div>' +
              '<div class="tot-f250-last' + (f1Bot.length > 9 ? ' compact' : '') + '">' + escHtml(f1Bot) + '</div>' +
            '</div>' +
            '<div class="tot-f250-recbar">' +
              '<span class="tot-rec-num">' + escHtml(d.p1SubLeft) + '</span>' +
              '<span class="tot-rec-div">|</span>' +
              '<span class="tot-rec-odds" style="color:' + d.p1SubColor + ';">' + escHtml(d.p1SubRight) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="tot-f250-center">' +
            '<div class="tot-f250-crest-wrap">' +
              '<div class="tot-f250-wings"><span>&#9733; &#9733; &#9733;</span><span>&#9733; &#9733; &#9733;</span></div>' +
              buildFreedom250CrestHtml() +
            '</div>' +
            '<div class="tot-f250-card">' +
              '<div class="tot-f250-head">' +
                '<div class="tot-f250-div">' + escHtml(d.towerTitle) + '</div>' +
                '<div class="tot-f250-sub"><i>&#9733;</i> ' + escHtml(d.towerSub) + ' <i>&#9733;</i></div>' +
              '</div>' +
              '<div class="tot-f250-rows">' + f250RowsHtml + finishBtnHtml + '</div>' +
              '<div class="tot-f250-foot">' +
                '<div class="tot-f250-brand">' + escHtml(theme.bottomBrand) + '</div>' +
                progHtml +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-f250-col p2-flank' + p2WinCls + '">' +
            p2WinTag +
            '<div class="tot-f250-frame p2-bg">' +
              '<img id="tot-p2-img" class="tot-cutout-img" src="' + d.p2PortraitUrl + '" alt="' + escHtml(d.p2Name) + '" />' +
            '</div>' +
            '<div class="tot-f250-plate">' +
              '<div class="tot-f250-fname"><span class="tot-f250-pip">' + escHtml(d.p2Badge) + '</span><span class="tot-f250-first">' + escHtml(f2Top) + '</span></div>' +
              '<div class="tot-f250-last' + (f2Bot.length > 9 ? ' compact' : '') + '">' + escHtml(f2Bot) + '</div>' +
            '</div>' +
            '<div class="tot-f250-recbar">' +
              '<span class="tot-rec-num">' + escHtml(d.p2SubLeft) + '</span>' +
              '<span class="tot-rec-div">|</span>' +
              '<span class="tot-rec-odds" style="color:' + d.p2SubColor + ';">' + escHtml(d.p2SubRight) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>';

    // ==================== 2. PRIDE FC SAITAMA ====================
    } else if (venueKey === "pride") {
      var prideRowsHtml = rows.map(function (r, idx) {
        return (
          '<div class="tot-pride-row" style="animation-delay:' + (0.20 + idx * 0.10).toFixed(2) + 's;">' +
            '<div class="tot-pride-val">' + escHtml(r.v1) + '</div>' +
            '<div class="tot-pride-diamond"><span>' + escHtml(r.label) + '</span></div>' +
            '<div class="tot-pride-val">' + escHtml(r.v2) + '</div>' +
          '</div>'
        );
      }).join("");

      stageBody =
        '<div class="tot-pride-layout">' +
          '<div class="tot-pride-flank left p1-flank' + p1WinCls + '">' +
            p1WinTag +
            '<img id="tot-p1-img" class="tot-ufc-cutout" src="' + d.p1PortraitUrl + '" alt="' + escHtml(d.p1Name) + '" />' +
            '<div class="tot-pride-lower red">' +
              '<div class="tot-pride-corner" style="color:' + d.p1SubColor + ';">' + escHtml(d.p1SubRight) + '</div>' +
              '<div class="tot-pride-plate red">' +
                '<div class="tot-pride-first">' + escHtml(f1Top) + '</div>' +
                '<div class="tot-pride-last">' + escHtml(f1Bot) + '</div>' +
              '</div>' +
              '<div class="tot-pride-rec"><span>' + escHtml(isPost ? d.p1SubLeft : "RECORD") + '</span><i>|</i><span>' + escHtml(isPost ? d.p1SubRight : d.p1SubLeft) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-pride-center">' +
            '<div class="tot-pride-crown"><span class="tot-pride-star">&#9733;</span><div class="tot-pride-logo">PRIDE <span>FC</span></div><span class="tot-pride-star">&#9733;</span></div>' +
            '<div class="tot-pride-monolith">' +
              '<div class="tot-pride-jp left">プライド・ファイティング</div>' +
              '<div class="tot-pride-jp right">さいたまスーパーアリーナ</div>' +
              '<div class="tot-pride-head"><div class="tot-pride-div">' + escHtml(d.towerTitle) + '</div><div class="tot-pride-sub">' + escHtml(d.towerSub) + '</div></div>' +
              '<div class="tot-pride-rows">' + prideRowsHtml + finishBtnHtml + '</div>' +
              '<div class="tot-pride-foot"><div class="tot-pride-brand">' + escHtml(theme.bottomBrand) + '</div>' + progHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-pride-flank right p2-flank' + p2WinCls + '">' +
            p2WinTag +
            '<img id="tot-p2-img" class="tot-ufc-cutout" src="' + d.p2PortraitUrl + '" alt="' + escHtml(d.p2Name) + '" />' +
            '<div class="tot-pride-lower blue">' +
              '<div class="tot-pride-corner" style="color:' + d.p2SubColor + ';">' + escHtml(d.p2SubRight) + '</div>' +
              '<div class="tot-pride-plate blue">' +
                '<div class="tot-pride-first">' + escHtml(f2Top) + '</div>' +
                '<div class="tot-pride-last">' + escHtml(f2Bot) + '</div>' +
              '</div>' +
              '<div class="tot-pride-rec"><span>' + escHtml(isPost ? d.p2SubLeft : "RECORD") + '</span><i>|</i><span>' + escHtml(isPost ? d.p2SubRight : d.p2SubLeft) + '</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';

    // ==================== 3. ROMAN COLOSSEUM ====================
    } else if (venueKey === "colosseum") {
      var colRowsHtml = rows.map(function (r, idx) {
        return (
          '<div class="tot-col-row" style="animation-delay:' + (0.20 + idx * 0.10).toFixed(2) + 's;">' +
            '<div class="tot-col-val">' + escHtml(r.v1) + '</div>' +
            '<div class="tot-col-lbl">&#9670; ' + escHtml(r.label) + ' &#9670;</div>' +
            '<div class="tot-col-val">' + escHtml(r.v2) + '</div>' +
          '</div>'
        );
      }).join("");

      stageBody =
        '<div class="tot-col-layout">' +
          '<div class="tot-col-flank p1-flank' + p1WinCls + '">' +
            p1WinTag +
            '<div class="tot-col-arch"><img id="tot-p1-img" class="tot-cutout-img" src="' + d.p1PortraitUrl + '" alt="' + escHtml(d.p1Name) + '" /></div>' +
            '<div class="tot-col-banner"><div class="tot-col-first">' + escHtml(f1Top) + '</div><div class="tot-col-last">' + escHtml(f1Bot) + '</div></div>' +
            '<div class="tot-col-plaque">' + escHtml(d.p1SubLeft + "  •  " + d.p1SubRight) + '</div>' +
          '</div>' +
          '<div class="tot-col-center">' +
            '<div class="tot-col-pediment"><div class="tot-col-spqr">S·P·Q·R</div></div>' +
            '<div class="tot-col-temple">' +
              '<div class="tot-col-pillar"></div>' +
              '<div class="tot-col-tablet">' +
                '<div class="tot-col-head"><div class="tot-col-div">' + escHtml(d.towerTitle) + '</div><div class="tot-col-sub">' + escHtml(d.towerSub) + '</div></div>' +
                '<div class="tot-col-rows">' + colRowsHtml + finishBtnHtml + '</div>' +
                '<div class="tot-col-foot"><div class="tot-col-brand">' + escHtml(theme.bottomBrand) + '</div>' + progHtml + '</div>' +
              '</div>' +
              '<div class="tot-col-pillar"></div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-col-flank p2-flank' + p2WinCls + '">' +
            p2WinTag +
            '<div class="tot-col-arch"><img id="tot-p2-img" class="tot-cutout-img" src="' + d.p2PortraitUrl + '" alt="' + escHtml(d.p2Name) + '" /></div>' +
            '<div class="tot-col-banner"><div class="tot-col-first">' + escHtml(f2Top) + '</div><div class="tot-col-last">' + escHtml(f2Bot) + '</div></div>' +
            '<div class="tot-col-plaque">' + escHtml(d.p2SubLeft + "  •  " + d.p2SubRight) + '</div>' +
          '</div>' +
        '</div>';

    // ==================== 4. LAS VEGAS ROOFTOP ====================
    } else if (venueKey === "vegas") {
      var vegRowsHtml = rows.map(function (r, idx) {
        return (
          '<div class="tot-veg-row" style="animation-delay:' + (0.20 + idx * 0.10).toFixed(2) + 's;">' +
            '<div class="tot-veg-val pink">' + escHtml(r.v1) + '</div>' +
            '<div class="tot-veg-pill">' + escHtml(r.label) + '</div>' +
            '<div class="tot-veg-val cyan">' + escHtml(r.v2) + '</div>' +
          '</div>'
        );
      }).join("");

      stageBody =
        '<div class="tot-veg-layout">' +
          '<div class="tot-veg-flank p1-flank' + p1WinCls + '">' +
            p1WinTag +
            '<div class="tot-veg-neon-box pink"><img id="tot-p1-img" class="tot-cutout-img" src="' + d.p1PortraitUrl + '" alt="' + escHtml(d.p1Name) + '" /></div>' +
            '<div class="tot-veg-lower pink">' +
              '<div class="tot-veg-first">' + escHtml(f1Top) + '</div><div class="tot-veg-last">' + escHtml(f1Bot) + '</div>' +
              '<div class="tot-veg-chips"><span class="tot-veg-chip">' + escHtml(d.p1SubLeft) + '</span><span class="tot-veg-chip odds" style="color:' + d.p1SubColor + ';">' + escHtml(d.p1SubRight) + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-veg-center">' +
            '<div class="tot-veg-marquee"><div class="tot-veg-m-top">WELCOME TO</div><div class="tot-veg-m-main">LAS VEGAS</div><div class="tot-veg-m-sub">&#9733; STRIP ROOFTOP PPV &#9733;</div></div>' +
            '<div class="tot-veg-glass">' +
              '<div class="tot-veg-tube left"></div><div class="tot-veg-tube right"></div>' +
              '<div class="tot-veg-head"><div class="tot-veg-div">' + escHtml(d.towerTitle) + '</div><div class="tot-veg-sub">' + escHtml(d.towerSub) + '</div></div>' +
              '<div class="tot-veg-rows">' + vegRowsHtml + finishBtnHtml + '</div>' +
              '<div class="tot-veg-foot"><div class="tot-veg-brand">' + escHtml(theme.bottomBrand) + '</div>' + progHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-veg-flank p2-flank' + p2WinCls + '">' +
            p2WinTag +
            '<div class="tot-veg-neon-box cyan"><img id="tot-p2-img" class="tot-cutout-img" src="' + d.p2PortraitUrl + '" alt="' + escHtml(d.p2Name) + '" /></div>' +
            '<div class="tot-veg-lower cyan">' +
              '<div class="tot-veg-first">' + escHtml(f2Top) + '</div><div class="tot-veg-last">' + escHtml(f2Bot) + '</div>' +
              '<div class="tot-veg-chips"><span class="tot-veg-chip">' + escHtml(d.p2SubLeft) + '</span><span class="tot-veg-chip odds" style="color:' + d.p2SubColor + ';">' + escHtml(d.p2SubRight) + '</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';

    // ==================== 5. TOKYO ARENA ====================
    } else if (venueKey === "tokyo") {
      var tokRowsHtml = rows.map(function (r, idx) {
        return (
          '<div class="tot-tok-row" style="animation-delay:' + (0.20 + idx * 0.10).toFixed(2) + 's;">' +
            '<div class="tot-tok-side left"><span class="tot-tok-val">' + escHtml(r.v1) + '</span><div class="tot-tok-bar"><i style="width:' + r.p1Pct + '%"></i></div></div>' +
            '<div class="tot-tok-lbl">[ ' + escHtml(r.label) + ' ]</div>' +
            '<div class="tot-tok-side right"><span class="tot-tok-val">' + escHtml(r.v2) + '</span><div class="tot-tok-bar"><i style="width:' + r.p2Pct + '%"></i></div></div>' +
          '</div>'
        );
      }).join("");

      stageBody =
        '<div class="tot-tok-layout">' +
          '<div class="tot-tok-flank p1-flank' + p1WinCls + '">' +
            p1WinTag +
            '<div class="tot-tok-reticle red"><span class="tot-tok-tag">' + escHtml(d.p1SubRight) + '</span><img id="tot-p1-img" class="tot-cutout-img" src="' + d.p1PortraitUrl + '" alt="' + escHtml(d.p1Name) + '" /></div>' +
            '<div class="tot-tok-card red"><div class="tot-tok-first">' + escHtml(f1Top) + '</div><div class="tot-tok-last">' + escHtml(f1Bot) + '</div><div class="tot-tok-meta">' + escHtml(d.p1SubLeft + " // " + d.p1SubRight) + '</div></div>' +
          '</div>' +
          '<div class="tot-tok-center">' +
            '<div class="tot-tok-hud">' +
              '<div class="tot-tok-topbar"><span>戦 // NEO-TOKYO</span><span>' + (isPost ? 'FINAL DATA' : 'LIVE FEED') + '</span></div>' +
              '<div class="tot-tok-head"><div class="tot-tok-div">' + escHtml(d.towerTitle) + '</div><div class="tot-tok-sub">' + escHtml(d.towerSub) + '</div></div>' +
              '<div class="tot-tok-rows">' + tokRowsHtml + finishBtnHtml + '</div>' +
              '<div class="tot-tok-foot"><div class="tot-tok-brand">' + escHtml(theme.bottomBrand) + '</div>' + progHtml + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-tok-flank p2-flank' + p2WinCls + '">' +
            p2WinTag +
            '<div class="tot-tok-reticle cyan"><span class="tot-tok-tag">' + escHtml(d.p2SubRight) + '</span><img id="tot-p2-img" class="tot-cutout-img" src="' + d.p2PortraitUrl + '" alt="' + escHtml(d.p2Name) + '" /></div>' +
            '<div class="tot-tok-card cyan"><div class="tot-tok-first">' + escHtml(f2Top) + '</div><div class="tot-tok-last">' + escHtml(f2Bot) + '</div><div class="tot-tok-meta">' + escHtml(d.p2SubLeft + " // " + d.p2SubRight) + '</div></div>' +
          '</div>' +
        '</div>';

    // ==================== 6 & 7. STANDARD UFC PPV & STREETBEEFS ====================
    } else {
      var ufcRowsHtml = rows.map(function (r, idx) {
        return (
          '<div class="tot-ufc-row" style="animation-delay:' + (0.20 + idx * 0.10).toFixed(2) + 's;">' +
            '<div class="tot-ufc-val">' + escHtml(r.v1) + '</div>' +
            '<div class="tot-ufc-lbl">' + escHtml(r.label) + '</div>' +
            '<div class="tot-ufc-val">' + escHtml(r.v2) + '</div>' +
          '</div>'
        );
      }).join("");

      stageBody =
        '<div class="tot-ufc-layout">' +
          '<div class="tot-ufc-flank left p1-flank' + p1WinCls + '">' +
            p1WinTag +
            '<img id="tot-p1-img" class="tot-ufc-cutout" src="' + d.p1PortraitUrl + '" alt="' + escHtml(d.p1Name) + '" />' +
            '<div class="tot-ufc-lower left">' +
              '<div class="tot-ufc-n1"><span class="tot-ufc-pip gold">' + escHtml(d.p1Badge) + '</span><span>' + escHtml(d.p1Lines[0]) + '</span></div>' +
              (d.p1Lines[1] ? '<div class="tot-ufc-n2">' + escHtml(d.p1Lines[1]) + '</div>' : '') +
              '<div class="tot-ufc-rule"></div>' +
              '<div class="tot-ufc-recbar">' +
                '<span class="tot-ufc-rec">' + escHtml(d.p1SubLeft) + '</span>' +
                '<span class="tot-ufc-sep">|</span><span class="tot-ufc-odds" style="color:' + d.p1SubColor + ';">' + escHtml(d.p1SubRight) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="tot-ufc-tower-wrap">' +
            '<div class="tot-ufc-rail left"><span>' + escHtml(theme.ticker + theme.ticker) + '</span></div>' +
            '<div class="tot-ufc-tower">' +
              '<div class="tot-ufc-crest"><div class="tot-ufc-crest-top">' + escHtml(d.crestTop || theme.crestTop) + '</div><div class="tot-ufc-crest-line"></div><div class="tot-ufc-crest-sub">' + escHtml(d.crestSub || theme.crestSub) + '</div></div>' +
              '<div class="tot-ufc-head"><div class="tot-ufc-div">' + escHtml(d.towerTitle) + '</div><div class="tot-ufc-sub">' + escHtml(d.towerSub) + '</div></div>' +
              '<div class="tot-ufc-rows">' + ufcRowsHtml + finishBtnHtml + '</div>' +
              '<div class="tot-ufc-foot"><div class="tot-ufc-brand">' + escHtml(theme.bottomBrand) + '</div>' + progHtml + '</div>' +
            '</div>' +
            '<div class="tot-ufc-rail right"><span>' + escHtml(theme.ticker + theme.ticker) + '</span></div>' +
          '</div>' +
          '<div class="tot-ufc-flank right p2-flank' + p2WinCls + '">' +
            p2WinTag +
            '<img id="tot-p2-img" class="tot-ufc-cutout" src="' + d.p2PortraitUrl + '" alt="' + escHtml(d.p2Name) + '" />' +
            '<div class="tot-ufc-lower right">' +
              '<div class="tot-ufc-n1"><span class="tot-ufc-pip silver">' + escHtml(d.p2Badge) + '</span><span>' + escHtml(d.p2Lines[0]) + '</span></div>' +
              (d.p2Lines[1] ? '<div class="tot-ufc-n2">' + escHtml(d.p2Lines[1]) + '</div>' : '') +
              '<div class="tot-ufc-rule"></div>' +
              '<div class="tot-ufc-recbar">' +
                '<span class="tot-ufc-rec">' + escHtml(d.p2SubLeft) + '</span>' +
                '<span class="tot-ufc-sep">|</span><span class="tot-ufc-odds" style="color:' + d.p2SubColor + ';">' + escHtml(d.p2SubRight) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    var rematchLbl = window.__ONLINE_FIGHT_ACTIVE__ ? "REMATCH (0/2)" : "REMATCH";
    var hasVideoReplay = !!(isPost && window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.hasClip === "function" && window.BSMMA_REPLAY.hasClip());
    var actionControlsHtml = isPost
      ? ('<div class="tot-post-actions">' +
           (hasVideoReplay ? '<button id="tot-replay-btn" class="bsb-btn red-btn tot-post-btn" type="button" style="background:linear-gradient(180deg,#e10e2d,#991b1b);border-color:#ff5570;">' + pxBtnSpan("WATCH REPLAY", 0.80) + '</button>' : '') +
           (d.canRematch ? '<button id="tot-rematch-btn" class="bsb-btn blue-btn tot-post-btn" type="button">' + pxBtnSpan(rematchLbl, 0.84) + '</button>' : '') +
           '<button id="tot-continue-btn" class="bsb-btn gold-btn tot-post-btn" type="button">' + pxBtnSpan("CONTINUE >", 0.88) + '</button>' +
         '</div>')
      : '<button id="tot-skip-btn" class="bsb-btn tot-skip-btn" type="button">' + pxBtnSpan("SKIP >", 0.86) + '</button>';

    var hypeBannerHtml = d.hypeBanner
      ? '<div class="tot-hype-banner ' + escHtml(d.hypeBanner.cls || '') + '">' + escHtml(d.hypeBanner.text) + '</div>'
      : '';

    var koModalHtml = '';

    var judgeModalHtml = "";
    if (hasJudgeCards) {
      var jv = d.judgeVerdict || {};
      var jTotals = Array.isArray(jv.judgeTotals) ? jv.judgeTotals : [];
      var judgesTopHtml = jTotals.map(function (jt) {
        var winCls = jt.p1 > jt.p2 ? "p1" : (jt.p2 > jt.p1 ? "p2" : "draw");
        return (
          '<div class="tot-judge-pill ' + winCls + '">' +
            '<div class="tot-judge-name">' + escHtml(jt.name) + '</div>' +
            '<div class="tot-judge-lens">' + escHtml(jt.lens) + ' JUDGE</div>' +
            '<div class="tot-judge-score">' + jt.p1 + ' - ' + jt.p2 + '</div>' +
          '</div>'
        );
      }).join("");
      var roundsHtml = d.judgeCards.map(function (rc) {
        var jCells = (rc.judges || []).map(function (j) {
          var cls = j.p1 > j.p2 ? "p1" : (j.p2 > j.p1 ? "p2" : "draw");
          return '<span class="tot-jr-cell ' + cls + '">' + escHtml(j.short) + ': ' + j.p1 + '-' + j.p2 + '</span>';
        }).join("");
        return (
          '<div class="tot-jr-row">' +
            '<div class="tot-jr-top">' +
              '<span class="tot-jr-num">ROUND ' + rc.round + '</span>' +
              '<div class="tot-jr-scores">' + jCells + '</div>' +
              '<span class="tot-jr-stats">STR ' + rc.p1Strikes + '-' + rc.p2Strikes + ' | KCK ' + rc.p1Kicks + '-' + rc.p2Kicks + ' | KD ' + rc.p1Kds + '-' + rc.p2Kds + '</span>' +
            '</div>' +
            '<div class="tot-jr-why">' + escHtml(rc.explanation || "") + '</div>' +
          '</div>'
        );
      }).join("");
      judgeModalHtml =
        '<div id="tot-judge-modal" class="tot-ko-modal">' +
          '<div class="tot-ko-modal-card tot-judge-modal-card">' +
            '<div class="tot-ko-modal-head">' +
              '<div class="tot-ko-modal-title">&#9733; OFFICIAL 3-JUDGE SCORECARDS</div>' +
              '<div class="tot-ko-modal-sub">' + escHtml((jv.type || "DECISION") + (jv.shortScores ? (" • " + jv.shortScores) : "")) + '</div>' +
            '</div>' +
            '<div class="tot-judge-legend"><span class="p1">' + escHtml(d.p1Name || "PLAYER 1") + ' (RED)</span><span>VS</span><span class="p2">' + escHtml(d.p2Name || "OPPONENT") + ' (BLUE)</span></div>' +
            '<div class="tot-judge-grid">' + judgesTopHtml + '</div>' +
            '<div class="tot-jr-list">' + roundsHtml + '</div>' +
            '<button id="tot-judge-modal-close" class="bsb-btn tot-ko-modal-close" type="button">' + pxBtnSpan("CLOSE", 0.82) + '</button>' +
          '</div>' +
        '</div>';
    }

    overlay.innerHTML =
      '<div class="tot-stage ' + theme.cls + (isPost ? ' tot-postfight-mode' : '') + '">' +
        '<img class="tot-venue-bg" src="' + d.venueBgUrl + '" alt="Arena" />' +
        '<div class="tot-venue-tint"></div>' +
        fxHtml +
        hypeBannerHtml +
        actionControlsHtml +
        stageBody +
        koModalHtml +
        judgeModalHtml +
      '</div>';

    if (typeof window.hydratePixelTexts === "function") {
      window.hydratePixelTexts(overlay);
    }

    overlay.classList.remove("tot-fade-out");
    overlay.style.display = "flex";
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    scaleStageToFit(overlay);

    activeResizeHandler = function () { scaleStageToFit(overlay); };
    window.addEventListener("resize", activeResizeHandler);

    // Use our exact crisp Fight Now face-off fighter renderer for BOTH fighters on Tale of the Tape & Post-Fight!
    (function () {
      var regF = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.fighters) || [];
      function findRegFighter(engineId, isP1) {
        var idNum = Number(engineId);
        if (idNum >= 900 && window.__CUSTOM_FIGHTERS__) {
          var cr = Array.isArray(window.__CUSTOM_FIGHTERS__.custom) ? window.__CUSTOM_FIGHTERS__.custom : (window.__CUSTOM_FIGHTERS__.roster || []);
          for (var c = 0; c < cr.length; c++) {
            if (Number(cr[c].id) === idNum) return cr[c];
          }
        }
        for (var i = 0; i < regF.length; i++) {
          if (isP1 ? regF[i].p1EngineId === idNum : regF[i].p2EngineId === idNum) return regF[i];
        }
        return regF[0] || null;
      }
      var p1El = overlay.querySelector("#tot-p1-img");
      var p2El = overlay.querySelector("#tot-p2-img");
      var f1Obj = findRegFighter(d.p1Id, true);
      var f2Obj = findRegFighter(d.p2Id, false);
      if (window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.renderFighterFaceOff === "function" && f1Obj && f2Obj) {
        if (p1El) { p1El.style.imageRendering = "pixelated"; window.BSMMA_RENDERER.renderFighterFaceOff(p1El, f1Obj, true); }
        if (p2El) { p2El.style.imageRendering = "pixelated"; window.BSMMA_RENDERER.renderFighterFaceOff(p2El, f2Obj, false); }
      } else {
        renderFighterFreezeFrame(p1El, true,  d.p1Id, d.isBoxingMode, d.p1PortraitUrl);
        renderFighterFreezeFrame(p2El, false, d.p2Id, d.isBoxingMode, d.p2PortraitUrl);
      }
    })();

    playSubtleTick(isPost ? 320 : 250, 0.08, 0.055);
    for (var t = 0; t < rows.length; t++) {
      (function (idx) {
        setTimeout(function () {
          if (window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__) {
            playSubtleTick(440 + idx * 55, 0.035, 0.04);
          }
        }, 220 + idx * 100);
      })(t);
    }

    if (isPost) {
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
      var repBtn = document.getElementById("tot-replay-btn");
      if (repBtn && window.BSMMA_REPLAY) {
        repBtn.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          playSubtleTick(520, 0.05, 0.05);
          window.BSMMA_REPLAY.openModal();
        };
      }
      var finBtn = document.getElementById("tot-finish-btn");
      var koModal = document.getElementById("tot-ko-modal");
      var koClose = document.getElementById("tot-ko-modal-close");
      if (finBtn && koModal) {
        finBtn.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          playSubtleTick(520, 0.05, 0.05);
          koModal.classList.add("open");
        };
        koModal.onclick = function (e) {
          if (e.target === koModal) {
            e.preventDefault(); e.stopPropagation();
            koModal.classList.remove("open");
          }
        };
      }
      if (koClose && koModal) {
        koClose.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          playSubtleTick(360, 0.04, 0.04);
          koModal.classList.remove("open");
        };
      }
      var judgeBtn = document.getElementById("tot-judge-btn");
      var judgeModal = document.getElementById("tot-judge-modal");
      var judgeClose = document.getElementById("tot-judge-modal-close");
      if (judgeBtn && judgeModal) {
        judgeBtn.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          playSubtleTick(520, 0.05, 0.05);
          judgeModal.classList.add("open");
        };
        judgeModal.onclick = function (e) {
          if (e.target === judgeModal) {
            e.preventDefault(); e.stopPropagation();
            judgeModal.classList.remove("open");
          }
        };
      }
      if (judgeClose && judgeModal) {
        judgeClose.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          playSubtleTick(360, 0.04, 0.04);
          judgeModal.classList.remove("open");
        };
      }
      var contBtn = document.getElementById("tot-continue-btn");
      if (contBtn) {
        contBtn.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          if (typeof window.BSMMA_ONLINE_CLEAR_REMATCH_VOTE === "function") window.BSMMA_ONLINE_CLEAR_REMATCH_VOTE();
          closePostFightStats(onDone);
        };
      }
      var remBtn = document.getElementById("tot-rematch-btn");
      if (remBtn) {
        remBtn.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          if (window.__ONLINE_FIGHT_ACTIVE__) {
            if (typeof onRematch === "function") onRematch();
            return;
          }
          closePostFightStats(onRematch);
        };
      }
      window.BSMMA_UPDATE_REMATCH_BTN = function (count, myVoted) {
        var rb = document.getElementById("tot-rematch-btn");
        if (!rb) return;
        var lbl = count >= 2 ? "REMATCH (2/2)!" : ("REMATCH (" + count + "/2)");
        rb.innerHTML = pxBtnSpan(lbl, 0.84);
        if (typeof window.hydratePixelTexts === "function") window.hydratePixelTexts(rb);
        rb.classList.toggle("gold-btn", !!myVoted || count >= 2);
        rb.classList.toggle("blue-btn", !myVoted && count < 2);
      };
      window.BSMMA_CLOSE_POST_FIGHT_FOR_REMATCH = function (cb) {
        closePostFightStats(cb);
      };
      if (window.__ONLINE_FIGHT_ACTIVE__ && typeof window.BSMMA_ONLINE_SYNC_REMATCH_BTN === "function") {
        window.BSMMA_ONLINE_SYNC_REMATCH_BTN();
      }
    } else {
      var skipBtn = document.getElementById("tot-skip-btn");
      if (skipBtn) {
        skipBtn.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          finishTape(true);
        };
      }
      // Keep Tale of the Tape open until the theme finishes (with 450ms intro beat); fallback to 4.5s if muted!
      setTapeProgressDuration(34.5);
      activeTimer = setTimeout(function () {
        finishTape(false);
      }, 40000);
      startTaleTheme(
        function () {
          finishTape(false);
        },
        function () {
          setTapeProgressDuration(4.5);
          if (activeTimer) clearTimeout(activeTimer);
          activeTimer = setTimeout(function () {
            finishTape(false);
          }, 4500);
        }
      );
    }
  }

  window.addEventListener("keydown", function (e) {
    var isConfirmKey = (e.key === " " || e.key === "Enter" || e.key === "Escape" ||
                        e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space" ||
                        e.keyCode === 13 || e.keyCode === 32 || e.keyCode === 27);
    if (!isConfirmKey) return;
    if (window.__TALE_OF_TAPE_OPEN__) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      finishTape(true);
      return;
    }
    if (window.__POST_FIGHT_STATS_OPEN__) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      var koMod = document.getElementById("tot-ko-modal");
      if (koMod && koMod.classList.contains("open")) {
        koMod.classList.remove("open");
        return;
      }
      var jMod = document.getElementById("tot-judge-modal");
      if (jMod && jMod.classList.contains("open")) {
        jMod.classList.remove("open");
        return;
      }
      if (typeof window.BSMMA_ONLINE_CLEAR_REMATCH_VOTE === "function") window.BSMMA_ONLINE_CLEAR_REMATCH_VOTE();
      closePostFightStats(activePostContinue);
    }
  }, true);
})();
