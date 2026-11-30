/*
 * BIG SHOT MMA (v7) — Original Fighters w/ Bare Feet & 4oz MMA Gloves,
 * Balanced Kicks & Cooldowns, Blockable Leg Kicks, Block-While-Rocked Guard,
 * Rock-Solid Spacebar Get-Up & Fair KO Rules, Native-Depth 5-Venue Engine
 * (Streetbeefs, UFC Octagon, White House UFC Freedom 250, Tokyo Arena, Vegas Rooftop),
 * Referee Visibility Fix & Career Champion Venue Selector
 */
(function () {
  "use strict";

  var installed = false;

  var P1_PALETTES = [[152, 86, 77, 255, 12, 55], [244, 169, 114, 163, 57, 243], [152, 86, 77, 163, 57, 243], [201, 138, 87, 51, 63, 75], [108, 58, 37, 51, 63, 75], [244, 169, 114, 51, 63, 75], [108, 58, 37, 255, 12, 55], [227, 127, 96, 255, 12, 55], [69, 51, 39, 51, 63, 75], [227, 127, 96, 229, 229, 229], [226, 144, 94, 34, 227, 128], [108, 58, 37, 51, 63, 75], [152, 86, 77, 51, 63, 75], [208, 163, 139, 229, 229, 229], [108, 58, 37, 19, 136, 205], [201, 138, 87, 255, 12, 55], [208, 163, 139, 19, 136, 205], [201, 138, 87, 51, 63, 75], [152, 86, 77, 110, 23, 34], [201, 138, 87, 255, 12, 55], [108, 58, 37, 255, 12, 55], [208, 163, 139, 91, 182, 227]];
  var P2_PALETTES = [[200, 138, 91, 31, 137, 202], [201, 138, 87, 51, 63, 75], [152, 86, 77, 163, 57, 243], [201, 138, 87, 51, 63, 75], [108, 58, 37, 51, 63, 75], [244, 169, 114, 51, 63, 75], [227, 127, 96, 229, 229, 229], [244, 169, 114, 34, 227, 128], [108, 58, 37, 255, 12, 55], [208, 163, 139, 34, 227, 128], [244, 169, 114, 163, 57, 243], [201, 138, 87, 253, 186, 49], [227, 127, 96, 255, 12, 55], [69, 51, 39, 51, 63, 75], [227, 127, 96, 229, 229, 229], [226, 144, 94, 34, 227, 128], [108, 58, 37, 51, 63, 75], [152, 86, 77, 51, 63, 75], [152, 86, 77, 255, 12, 55], [108, 58, 37, 19, 136, 205], [201, 138, 87, 229, 229, 229], [108, 58, 37, 51, 63, 75], [208, 163, 139, 229, 229, 229], [208, 163, 139, 19, 136, 205], [201, 138, 87, 255, 12, 55], [108, 58, 37, 255, 12, 55], [201, 138, 87, 51, 63, 75], [201, 138, 87, 255, 12, 55], [152, 86, 77, 110, 23, 34], [108, 58, 37, 255, 12, 55]];

  var CUSTOM_SHORTS_RGB = [
    null, [24,26,32], [26,28,34], [18,138,72], [26,28,34],
    [250,88,182], [28,82,198], [248,206,32], [248,212,42],
    [168,26,38], [178,22,34], [58,192,238], [26,28,34],
    [22,92,58], [28,30,36], [236,240,246], [242,118,28],
    [24,134,68], [26,28,34], [32,32,38], [48,178,212],
    [22,22,28], [52,188,64], [24,25,30]
  ];

  // Keep 100% original Big Shot Boxing fighter names!
  var FIGHTER_NAME_MAP = [];

  var EXACT_LINE_MAP = {
    "Boots":                          " ",
    "Boots:":                         " ",
    "BOOT":                           " ",
    "BOOTS":                          " ",
    "Welcome to the pro ranks":       "Welcome to Streetbeefs",
    "kid. My name is Terry Earns":    "kid! Start in the backyard,",
    "and i'm your manager. I'm":      "go viral, win the Backyard",
    "looking forward to Seeing":      "Belt, and earn your shot",
    "you in action. Go and speak":    "at the UFC! Go speak",
    "with dynamite in his gloves!":   "with lethal hands and kicks!",
    "I watched you father box":       "I saw your backyard scraps",
    "You have a solid amatuer":       "You ruled the backyard",
    "to the professional ranks":      "to the UFC Octagon",
    "You have quite the":             "Your highlight KOs in",
    "reputation as a puncher":        "Streetbeefs went viral",
    "Five wins in a row kid":         "5 backyard wins in a row!",
    "real prospect!":                 "future UFC star!",
    "Ten wins in a row champ!":       "10 straight! Dana's calling!",
    "the champion of the World!":     "the UFC World Champion!",
    "world champion I may":           "UFC World Champ I may",
    "Retired Boxers Careers":         "Hall of Fame MMA Careers",
    "A boxing legend.":               "An MMA Octagon legend.",
    "A good technical Boxer":         "A slick technical striker",
    "A balanced boxer with":          "A well-rounded MMA pro",
    "A boxer with a high":            "A cardio-machine fighter",
    "He's a brawler with":            "A lethal brawler with",
    "good stamina and a very":        "granite chin and explosive",
    "fast punch speed.":              "flying strikes.",
    "good combinations.":             "devastating kicks.",
    "good power and accuracy.":       "lethal KO power.",
    "Boxer":                          "Fighter",
    "boxer":                          "fighter",
    "Boxing":                         "MMA",
    "boxing":                         "MMA",
    "BOXING":                         "MMA",
    "BIG SHOT BOXING":                "BIG SHOT MMA"
  };

  var WORD_SUBS = [
    ["BIG SHOT BOXING", "BIG SHOT MMA"],
    ["Big Shot Boxing", "Big Shot MMA"],
    ["BOXING",          "MMA"],
    ["Boxing",          "MMA"],
    ["boxing",          "MMA"],
    ["BOXER",           "FIGHTER"],
    ["Boxer",           "Fighter"],
    ["boxer",           "fighter"],
    ["RING",            "OCTAGON"],
    ["Ring",            "Octagon"],
    ["ring",            "octagon"],
    ["Boots",           " "],
    ["BOOTS",           " "],
    ["Boot",            " "],
    ["BOOT",            " "]
  ];

  var textMapCache = Object.create(null);

  function translateGameText(str) {
    if (!str || typeof str !== "string") return str;
    if (textMapCache[str] !== undefined) return textMapCache[str];

    var out = str;
    if (EXACT_LINE_MAP[out] !== undefined) {
      out = EXACT_LINE_MAP[out];
    } else {
      for (var i = 0; i < FIGHTER_NAME_MAP.length; i++) {
        var pair = FIGHTER_NAME_MAP[i];
        if (out.indexOf(pair[0]) !== -1) out = out.split(pair[0]).join(pair[1]);
      }
      for (var j = 0; j < WORD_SUBS.length; j++) {
        var w = WORD_SUBS[j];
        if (out.indexOf(w[0]) !== -1) out = out.split(w[0]).join(w[1]);
      }
    }
    textMapCache[str] = out;
    return out;
  }

  // ==================== 5-VENUE & CAREER CHAMPION LOGIC ====================
  var VALID_VENUES = { streetbeefs: 1, ufc: 1, whitehouse: 1, tokyo: 1, vegas: 1 };

  function readSavedChampVenue() {
    try {
      var v = window.localStorage && window.localStorage.getItem("bsmma_champ_venue");
      if (v && VALID_VENUES[v]) return v;
    } catch (e) {}
    return "ufc";
  }

  function saveChampVenue(venueId) {
    if (!VALID_VENUES[venueId]) return;
    try {
      if (window.localStorage) window.localStorage.setItem("bsmma_champ_venue", venueId);
    } catch (e) {}
  }

  function isCareerChamp(Engine) {
    try {
      var ga = Engine.engine;
      var rt = ga.getGameAttribute("RankingTable");
      if (rt && rt.length > 18 && rt[18] === "Player") return true;
      var td = ga.getGameAttribute("TitleDefenses");
      if (typeof td === "number" && td >= 0) return true;
      if (ga.getGameAttribute("Protitlewon") || ga.getGameAttribute("NoviceTitleWon")) return true;
    } catch (e) {}
    return false;
  }

  function getChampVenue(Engine) {
    try {
      var ga = Engine.engine;
      var v = ga.getGameAttribute("CareerChampVenue");
      if (v && VALID_VENUES[v]) return v;
    } catch (e) {}
    return readSavedChampVenue();
  }

  function getActiveVenue(Engine, Script) {
    try {
      var scene = Script.getCurrentSceneName();
      if (scene === "Tutorial") return "streetbeefs";

      var ga = Engine.engine;
      if (ga.getGameAttribute("Exhibition")) {
        var sel = ga.getGameAttribute("SelectedVenue");
        if (sel && VALID_VENUES[sel]) return sel;
        return "streetbeefs";
      }

      if (ga.getGameAttribute("Career")) {
        if (isCareerChamp(Engine)) {
          return getChampVenue(Engine);
        }
        var rt = ga.getGameAttribute("RankingTable");
        if (rt && rt.length) {
          for (var i = 0; i < rt.length; i++) {
            if (rt[i] === "Player") {
              return i >= 10 ? "ufc" : "streetbeefs";
            }
          }
        }
        return "streetbeefs";
      }

      var fallback = ga.getGameAttribute("SelectedVenue");
      if (fallback && VALID_VENUES[fallback]) return fallback;
      var p2c = Number(ga.getGameAttribute("player2Character") || 1);
      return (p2c === 22 || p2c === 23 || p2c <= 9) ? "streetbeefs" : "ufc";
    } catch (e) {
      return "streetbeefs";
    }
  }

  // ==================== DYNAMIC VENUE BITMAPDATA LOADER & NATIVE DEPTH SWAP ====================
  var venueBitmaps = Object.create(null);
  var origAnimFrames = Object.create(null);
  var pendingSwaps = [];

  function argb(a, r, g, b) {
    return ((a & 255) << 24) | ((Math.max(0, Math.min(255, r | 0))) << 16) |
           ((Math.max(0, Math.min(255, g | 0))) << 8) | (Math.max(0, Math.min(255, b | 0)));
  }

  function loadPngBitmap(BitmapData, key, url, w, h) {
    if (venueBitmaps[key]) return;
    try {
      if (typeof Image === "undefined" || typeof document === "undefined") return;
      var img = new Image();
      img.onload = function () {
        try {
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          var idata = ctx.getImageData(0, 0, w, h);
          var data = idata.data;
          var bmp = new BitmapData(w, h, true, 0x00000000);
          for (var y = 0; y < h; y++) {
            var row = y * w;
            for (var x = 0; x < w; x++) {
              var idx = (row + x) << 2;
              var alpha = data[idx + 3];
              if (alpha > 0) {
                bmp.setPixel32(x, y, argb(alpha, data[idx], data[idx + 1], data[idx + 2]));
              }
            }
          }
          venueBitmaps[key] = bmp;
          flushPendingSwaps(key);
        } catch (e) {}
      };
      var dataUri = window.__OFFLINE_DATA_URIS__ && window.__OFFLINE_DATA_URIS__[url];
      img.src = dataUri ? dataUri : (url + "?v=7");
    } catch (e) {}
  }

  function preloadAllVenueBitmaps(BitmapData) {
    loadPngBitmap(BitmapData, "ref:ufc",         "./assets/ufc_ref_bg.png",      600, 400);
    loadPngBitmap(BitmapData, "ref:sb",          "./assets/sb_ref_bg.png",       600, 400);
    loadPngBitmap(BitmapData, "bg:whitehouse",   "./assets/bg_whitehouse.png",   600, 256);
    loadPngBitmap(BitmapData, "ring:whitehouse", "./assets/ring_whitehouse.png", 600, 194);
    loadPngBitmap(BitmapData, "bg:tokyo",        "./assets/bg_tokyo.png",        600, 256);
    loadPngBitmap(BitmapData, "ring:tokyo",      "./assets/ring_tokyo.png",      600, 194);
    loadPngBitmap(BitmapData, "bg:vegas",        "./assets/bg_vegas.png",        600, 256);
    loadPngBitmap(BitmapData, "ring:vegas",      "./assets/ring_vegas.png",      600, 194);
  }

  function applyBitmapToActor(actor, bmp, cacheKey) {
    if (!actor || actor.dead || actor.recycled) return false;
    var anim = actor.currAnimation;
    if (!anim || !anim.model || !anim.model.frames || !anim.model.frames.length) return false;

    if (!origAnimFrames[cacheKey]) {
      origAnimFrames[cacheKey] = anim.model.frames[0];
    }
    var targetBmp = bmp || origAnimFrames[cacheKey];
    if (!targetBmp) return false;

    anim.model.frames[0] = targetBmp;
    if (anim.frames && anim.frames.length) {
      anim.frames[0] = targetBmp;
    }
    if (typeof anim.set_bitmapData === "function") {
      anim.set_bitmapData(targetBmp);
    }
    return true;
  }

  function swapActorToKeyOrRestore(actor, bitmapKey, cacheKey) {
    if (!bitmapKey) {
      applyBitmapToActor(actor, null, cacheKey);
      return;
    }
    var bmp = venueBitmaps[bitmapKey];
    if (bmp) {
      applyBitmapToActor(actor, bmp, cacheKey);
    } else {
      pendingSwaps.push({ actor: actor, bitmapKey: bitmapKey, cacheKey: cacheKey });
    }
  }

  function flushPendingSwaps(loadedKey) {
    if (!pendingSwaps.length) return;
    var remaining = [];
    for (var i = 0; i < pendingSwaps.length; i++) {
      var item = pendingSwaps[i];
      if (!item.actor || item.actor.dead || item.actor.recycled) continue;
      if (item.bitmapKey === loadedKey) {
        applyBitmapToActor(item.actor, venueBitmaps[loadedKey], item.cacheKey);
      } else {
        remaining.push(item);
      }
    }
    pendingSwaps = remaining;
  }

  // ==================== PROCEDURAL 16-BIT PIXEL-ART KICK SPRITES ====================
  var USE_PROCEDURAL_KICK_OVERLAY = true;
  var kickSpriteCache = Object.create(null);

  function drawThickSegment(grid, W, H, x0, y0, x1, y1, r0, r1, fillHi, fillMid, fillLo, facingRight) {
    var dx = x1 - x0, dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var steps = Math.ceil(len * 2.2);
    var nx = -dy / len, ny = dx / len;
    for (var s = 0; s <= steps; s++) {
      var t = s / steps;
      var cx = x0 + dx * t, cy = y0 + dy * t;
      var rad = r0 + (r1 - r0) * t;
      var span = Math.ceil(rad + 1.6);
      for (var oy = -span; oy <= span; oy++) {
        for (var ox = -span; ox <= span; ox++) {
          var px = Math.round(cx + ox), py = Math.round(cy + oy);
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          var dist = Math.sqrt(ox * ox + oy * oy);
          if (dist <= rad + 1.25) {
            var idx = py * W + px;
            if (dist >= rad - 0.35) {
              if (grid[idx] === 0) grid[idx] = 0xFF0C0C10;
            } else {
              var side = (ox * nx + oy * ny) / Math.max(1, rad);
              if (!facingRight) side = -side;
              grid[idx] = side < -0.2 ? fillHi : (side < 0.38 ? fillMid : fillLo);
            }
          }
        }
      }
    }
  }

  function drawSlashArc(bmp, W, H, cx, cy, radius, degStart, degEnd, facingRight, isHigh) {
    var cOuter = isHigh ? argb(200, 255, 238, 125) : argb(185, 255, 255, 255);
    var cInner = isHigh ? argb(140, 255, 110, 45)  : argb(125, 210, 235, 255);
    var dir = facingRight ? 1 : -1;
    for (var i = 0; i <= 40; i++) {
      var rad = (degStart + (degEnd - degStart) * (i / 40)) * Math.PI / 180;
      for (var dr = -2; dr <= 1; dr++) {
        var r = radius + dr;
        var px = Math.round(cx + dir * Math.cos(rad) * r);
        var py = Math.round(cy + Math.sin(rad) * r);
        if (px >= 0 && px < W && py >= 0 && py < H) {
          bmp.setPixel32(px, py, dr >= 0 ? cOuter : cInner);
        }
      }
    }
  }

  function getKickFrameBitmap(BitmapData, isP1, charIdx, customShortsIdx, kind, frameIdx) {
    var sKey = isP1 ? (customShortsIdx | 0) : 0;
    var key = (isP1 ? "P1:" : "P2:") + charIdx + ":" + sKey + ":" + kind + ":" + frameIdx;
    if (kickSpriteCache[key]) return kickSpriteCache[key];

    var palList = isP1 ? P1_PALETTES : P2_PALETTES;
    var pal = palList[Math.max(0, Math.min(palList.length - 1, (charIdx | 0) - 1))] || [204,142,98,26,28,34];

    var sr = pal[0], sg = pal[1], sb = pal[2];
    var tr = pal[3], tg = pal[4], tb = pal[5];
    if (isP1 && sKey > 0 && CUSTOM_SHORTS_RGB[sKey % CUSTOM_SHORTS_RGB.length]) {
      var cs = CUSTOM_SHORTS_RGB[sKey % CUSTOM_SHORTS_RGB.length];
      tr = cs[0]; tg = cs[1]; tb = cs[2];
    }

    var skinHi   = argb(255, sr * 1.10, sg * 1.10, sb * 1.10);
    var skinMid  = argb(255, sr * 0.96, sg * 0.96, sb * 0.96);
    var skinLo   = argb(255, sr * 0.72, sg * 0.70, sb * 0.70);
    var shortHi  = argb(255, Math.min(255, tr * 1.15 + 14), Math.min(255, tg * 1.15 + 14), Math.min(255, tb * 1.15 + 14));
    var shortMid = argb(255, tr, tg, tb);
    var shortLo  = argb(255, tr * 0.65, tg * 0.65, tb * 0.65);

    var W = 176, H = 170;
    var bmp = new BitmapData(W, H, true, 0x00000000);
    var grid = new Int32Array(W * H);

    var facingRight = isP1;
    var hipX = facingRight ? 48 : 128;
    var hipY = 82;

    var kneeX, kneeY, footX, footY;
    if (kind === "low") {
      if (frameIdx === 0) {
        kneeX = facingRight ? hipX + 16 : hipX - 16; kneeY = hipY + 12;
        footX = facingRight ? hipX + 6  : hipX - 6;  footY = hipY + 34;
      } else if (frameIdx === 1) {
        kneeX = facingRight ? hipX + 34 : hipX - 34; kneeY = hipY + 15;
        footX = facingRight ? hipX + 22 : hipX - 22; footY = hipY + 40;
      } else if (frameIdx === 2) {
        kneeX = facingRight ? hipX + 48 : hipX - 48; kneeY = hipY + 14;
        footX = facingRight ? hipX + 78 : hipX - 78; footY = hipY + 36;
      } else {
        kneeX = facingRight ? hipX + 24 : hipX - 24; kneeY = hipY + 16;
        footX = facingRight ? hipX + 14 : hipX - 14; footY = hipY + 42;
      }
    } else {
      if (frameIdx === 0) {
        kneeX = facingRight ? hipX + 20 : hipX - 20; kneeY = hipY - 14;
        footX = facingRight ? hipX + 6  : hipX - 6;  footY = hipY + 14;
      } else if (frameIdx === 1) {
        kneeX = facingRight ? hipX + 40 : hipX - 40; kneeY = hipY - 24;
        footX = facingRight ? hipX + 24 : hipX - 24; footY = hipY - 6;
      } else if (frameIdx === 2) {
        kneeX = facingRight ? hipX + 54 : hipX - 54; kneeY = hipY - 32;
        footX = facingRight ? hipX + 88 : hipX - 88; footY = hipY - 42;
      } else {
        kneeX = facingRight ? hipX + 30 : hipX - 30; kneeY = hipY - 16;
        footX = facingRight ? hipX + 18 : hipX - 18; footY = hipY + 6;
      }
    }

    drawThickSegment(grid, W, H, hipX, hipY, kneeX, kneeY, 9.0, 7.0, shortHi, shortMid, shortLo, facingRight);
    drawThickSegment(grid, W, H, kneeX, kneeY, footX, footY, 6.2, 4.4, skinHi, skinMid, skinLo, facingRight);

    var tox = facingRight ? 9 : -9, toy = (kind === "high") ? -4 : 2;
    drawThickSegment(grid, W, H, footX, footY, footX + tox, footY + toy, 4.4, 2.6, skinHi, skinMid, skinLo, facingRight);

    for (var y = 0; y < H; y++) {
      var row = y * W;
      for (var x = 0; x < W; x++) {
        var c = grid[row + x];
        if (c !== 0) bmp.setPixel32(x, y, c);
      }
    }

    if (frameIdx === 2) {
      if (kind === "high") {
        drawSlashArc(bmp, W, H, kneeX, kneeY, 44, -65, -15, facingRight, true);
      } else {
        drawSlashArc(bmp, W, H, kneeX, kneeY, 40, 10, 55, facingRight, false);
      }
    }

    kickSpriteCache[key] = bmp;
    return bmp;
  }

  // ==================== STATE MANAGEMENT ====================
  var state = {
    p1Body: null,
    p2Body: null,
    p1HeadBeh: null,
    p2HeadBeh: null,
    p1Kick: null,
    p2Kick: null,
    p1LegChopsOnP2: 0,
    p2LegChopsOnP1: 0,
    p1LowKickSpam: 0,
    p1HighKickSpam: 0,
    p1KickReadyAt: 0,
    p2KickReadyAt: 0,
    p2LastAiKickTime: 0,
    p1WasStunned: false,
    p2WasStunned: false,
    p1StunGraceUntil: 0,
    p2StunGraceUntil: 0,
    p1BlockHeld2P: false,
    p2BlockHeld2P: false,
    lastDropKind: "punch",
    activeRefCount: null,
    lastSpaceTapMs: 0,
    lastEnterTapMs: 0,
    tutorialStep: 0
  };

  function actorAlive(act) {
    return act && !act.dead && !act.recycled;
  }

  function getFirstActor(Script, typeId) {
    try {
      var list = Script.getActorsOfType(Script.getActorType(typeId));
      if (list && list.length) {
        for (var i = 0; i < list.length; i++) {
          if (actorAlive(list[i])) return list[i];
        }
      }
    } catch (e) {}
    return null;
  }

  function isFightScene(Script) {
    try {
      var name = Script.getCurrentSceneName();
      return name === "ring" || name === "Exhibition" || name === "Tutorial";
    } catch (e) {
      return false;
    }
  }

  function setLegActorsVisible(Script, isP1, visible) {
    if (!USE_PROCEDURAL_KICK_OVERLAY) return;
    // Hide only the kicking front leg (thigh + shin) while keeping the standing back leg planted!
    var legIds = isP1 ? [18, 20] : [24, 26];
    for (var i = 0; i < legIds.length; i++) {
      try {
        var list = Script.getActorsOfType(Script.getActorType(legIds[i]));
        if (list && list.length) {
          for (var j = 0; j < list.length; j++) {
            var act = list[j];
            if (actorAlive(act) && typeof act.set_alpha === "function") {
              act.set_alpha(visible ? 1 : 0);
            }
          }
        }
      } catch (e) {}
    }
  }

  function spawnHitParticles(Script, partTypeId, x, y, count, angMin, angMax) {
    for (var i = 0; i < count; i++) {
      try {
        Script.createRecycledActor(Script.getActorType(partTypeId), x, y, 0);
        var part = Script.getLastCreatedActor();
        if (part) {
          var ang = Script.randomInt(angMin, angMax);
          part.applyImpulseInDirection(ang, Script.randomInt(18, 38));
          part.setAngularVelocity(Script.randomInt(-24, 24));
        }
      } catch (e) {}
    }
  }

  function spawnStunStars(Script, targetActor) {
    try {
      Script.createRecycledActor(Script.getActorType(30), 0, 0, 0);
      var stars = Script.getLastCreatedActor();
      if (stars && targetActor) {
        stars.setX(targetActor.getXCenter() - stars.getWidth() / 2);
        stars.setY(targetActor.getY() - 14);
      }
    } catch (e) {}
  }

  function dropFighterP2(Script, Engine, p2Head, dropKind) {
    var ga = Engine.engine;
    if (ga.getGameAttribute("p2out")) return;
    state.lastDropKind = dropKind || "punch";
    ga.gameAttributes.h.P2HP = 0;
    ga.gameAttributes.h.p2out = true;
    ga.gameAttributes.h.P2Stuned = false;
    Script.createRecycledActor(Script.getActorType(175), 0, 0, 0);
    Script.startShakingScreen(0.007, 0.55);
    Script.playSoundOnChannel(Script.getSound(107), 1);
    if (p2Head && actorAlive(p2Head.actor)) {
      p2Head.actor.setAngularVelocity(45);
      p2Head.actor.setXVelocity(34);
    }
    Script.runLater(3000, function () { ga.gameAttributes.h.fightOver = true; }, state.p2Body ? state.p2Body.actor : null);
  }

  function dropFighterP1(Script, Engine, p1Head) {
    var ga = Engine.engine;
    if (ga.getGameAttribute("P1out")) return;
    ga.gameAttributes.h.P1HP = 0;
    ga.gameAttributes.h.P1out = true;
    ga.gameAttributes.h.P1Stun = false;
    Script.createRecycledActor(Script.getActorType(175), 0, 0, 0);
    Script.startShakingScreen(0.007, 0.55);
    Script.playSoundOnChannel(Script.getSound(107), 1);
    if (p1Head && actorAlive(p1Head.actor)) {
      p1Head.actor.setAngularVelocity(-45);
      p1Head.actor.setXVelocity(-34);
    }
    Script.runLater(3000, function () { ga.gameAttributes.h.fightOver = true; }, state.p1Body ? state.p1Body.actor : null);
  }

  // Helper: raise P1's guard arms physically (identical to vanilla blocking physics)
  function holdP1GuardUp(bodyBeh, Script, Engine) {
    if (!bodyBeh || !actorAlive(bodyBeh.actor)) return;
    bodyBeh._SholBackHi = 0.8;
    bodyBeh._SholderFrontHigh = 0.8;
    bodyBeh._punch = true;
    bodyBeh._punch2 = true;
    bodyBeh._Block = true;
    Engine.engine.gameAttributes.h.canPunch = false;
    try {
      if (bodyBeh._armjoint && typeof bodyBeh._armjoint.setLimits === "function") {
        bodyBeh._armjoint.setLimits(bodyBeh._SholderFrontL, 0.8);
      }
      if (bodyBeh._BackArm && typeof bodyBeh._BackArm.setLimits === "function") {
        bodyBeh._BackArm.setLimits(bodyBeh._SholBackLow, 0.8);
      }
      var turnRad = 0.01745329251994278 * (bodyBeh._TurningSpeed || -2500);
      if (bodyBeh._arm && actorAlive(bodyBeh._arm)) bodyBeh._arm.setAngularVelocity(turnRad);
      if (bodyBeh._arm2 && actorAlive(bodyBeh._arm2)) bodyBeh._arm2.setAngularVelocity(turnRad);
      var fIds = [14, 76];
      for (var k = 0; k < fIds.length; k++) {
        var list = Script.getActorsOfType(Script.getActorType(fIds[k]));
        if (list) {
          for (var i = 0; i < list.length; i++) {
            if (actorAlive(list[i])) list[i].setAngularVelocity(-17.453292519942778);
          }
        }
      }
    } catch (e) {}
  }

  function releaseP1Guard(bodyBeh, Engine) {
    if (!bodyBeh) return;
    bodyBeh._SholBackHi = 2;
    bodyBeh._SholderFrontHigh = 2;
    bodyBeh._punch = false;
    bodyBeh._punch2 = false;
    bodyBeh._Block = false;
    if (Engine && Engine.engine && !Engine.engine.getGameAttribute("P1Stun")) {
      Engine.engine.gameAttributes.h.canPunch = true;
    }
  }

  // Helper: raise P2's guard arms physically (mirror of P1 for 2-Player mode!)
  function holdP2GuardUp(bodyBeh, Script, Engine) {
    if (!bodyBeh || !actorAlive(bodyBeh.actor)) return;
    bodyBeh._SholBackLow = -0.8;
    bodyBeh._SholderFrontL = -0.8;
    bodyBeh._punch = true;
    bodyBeh._punch2 = true;
    bodyBeh._Block = true;
    Engine.engine.gameAttributes.h.canPunch2 = false;
    try {
      if (bodyBeh._armjoint && typeof bodyBeh._armjoint.setLimits === "function") {
        bodyBeh._armjoint.setLimits(-0.8, bodyBeh._SholderFrontHigh);
      }
      if (bodyBeh._BackArmjoint && typeof bodyBeh._BackArmjoint.setLimits === "function") {
        bodyBeh._BackArmjoint.setLimits(-0.8, bodyBeh._SholBackHi);
      }
      var turnRad = 0.01745329251994278 * (bodyBeh._TurningSpeed || 2500);
      if (bodyBeh._arm && actorAlive(bodyBeh._arm)) bodyBeh._arm.setAngularVelocity(turnRad);
      if (bodyBeh._arm2 && actorAlive(bodyBeh._arm2)) bodyBeh._arm2.setAngularVelocity(turnRad);
      var fIds = [16, 81];
      for (var k = 0; k < fIds.length; k++) {
        var list = Script.getActorsOfType(Script.getActorType(fIds[k]));
        if (list) {
          for (var i = 0; i < list.length; i++) {
            if (actorAlive(list[i])) list[i].setAngularVelocity(17.453292519942778);
          }
        }
      }
    } catch (e) {}
  }

  function releaseP2Guard(bodyBeh, Engine) {
    if (!bodyBeh) return;
    bodyBeh._SholderFrontL = -2;
    bodyBeh._SholBackLow = -2;
    bodyBeh._punch = false;
    bodyBeh._punch2 = false;
    bodyBeh._Block = false;
    if (Engine && Engine.engine && !Engine.engine.getGameAttribute("P2Stuned")) {
      Engine.engine.gameAttributes.h.canPunch2 = true;
    }
  }

  // ==================== P1 KICK EXECUTION (BALANCED + LONGER COOLDOWN) ====================
  function performP1Kick(kind, Script, Engine) {
    var ga = Engine.engine;
    var now = Date.now();
    if (!isFightScene(Script) || state.p1Kick) return;
    if (ga.getGameAttribute("RoundOver") || ga.getGameAttribute("fightOver") ||
        ga.getGameAttribute("P1out") || ga.getGameAttribute("P1Stun")) {
      return;
    }
    if (now < state.p1KickReadyAt) return;

    var p1 = state.p1Body;
    var p2 = state.p2Body;
    if (!p1 || !actorAlive(p1.actor)) return;

    var canPunch = ga.getGameAttribute("canPunch");
    if (canPunch === false || canPunch === 0) return;

    var isHigh = (kind === "high");
    // Longer cooldown on kicks so they feel weighty & cannot be spammed!
    var cooldownMs = isHigh ? 1050 : 720;
    state.p1KickReadyAt = now + cooldownMs;

    if (isHigh) {
      state.p1HighKickSpam = Math.min(8, state.p1HighKickSpam + 1);
      state.p1LowKickSpam = Math.max(0, state.p1LowKickSpam - 1);
    } else {
      state.p1LowKickSpam = Math.min(8, state.p1LowKickSpam + 1);
      state.p1HighKickSpam = Math.max(0, state.p1HighKickSpam - 1);
    }

    // Briefly lock punches while kicking so player commits to the kick
    ga.gameAttributes.h.canPunch = false;
    state.p1Kick = { kind: kind, frame: 0 };
    setLegActorsVisible(Script, true, false);

    // Measured step-in
    var dx = p2 && actorAlive(p2.actor) ? (p2.actor.getXCenter() - p1.actor.getXCenter()) : 90;
    var stepVel = (dx > 115) ? (isHigh ? 14 : 12) : (isHigh ? 8 : 6);
    p1.actor.setXVelocity(stepVel);

    // AI Guard reaction (ONLY vs CPU, never auto-block in 2-Player mode!)
    if (!ga.getGameAttribute("2player") && p2 && p2._Block === false && !ga.getGameAttribute("P2Stuned")) {
      var diff = Number(ga.getGameAttribute("DifficultyLevel") || 2);
      var blockProb = isHigh
        ? (0.18 + 0.07 * diff + (state.p1HighKickSpam >= 3 ? 0.22 : 0))
        : (0.14 + 0.06 * diff + (state.p1LowKickSpam >= 3 ? 0.25 : 0));
      if (Math.random() < blockProb) {
        p2._Block = true;
        Script.runLater(460, function () { if (p2) p2._Block = false; }, p2.actor);
      }
    }

    var tWindup = isHigh ? 85  : 65;
    var tImpact = isHigh ? 185 : 140;
    var tHold   = isHigh ? 290 : 225;
    var tEnd    = isHigh ? 390 : 300;
    var tUnlock = isHigh ? 460 : 360;

    Script.playSoundOnChannel(Script.getSound(isHigh ? 109 : 105), 1);

    Script.runLater(tWindup, function () {
      if (!state.p1Kick || ga.getGameAttribute("P1out") || ga.getGameAttribute("P1Stun")) {
        endP1Kick(Script, Engine); return;
      }
      state.p1Kick.frame = 1;
    }, p1.actor);

    Script.runLater(tImpact, function () {
      if (!state.p1Kick || ga.getGameAttribute("P1out") || ga.getGameAttribute("P1Stun")) {
        endP1Kick(Script, Engine); return;
      }
      state.p1Kick.frame = 2;
      resolveP1KickHit(isHigh, Script, Engine);
    }, p1.actor);

    Script.runLater(tHold, function () {
      if (state.p1Kick) state.p1Kick.frame = 3;
    }, p1.actor);

    Script.runLater(tEnd, function () {
      endP1Kick(Script, Engine);
    }, p1.actor);

    Script.runLater(tUnlock, function () {
      var holdingBlk = ga.getGameAttribute("2player") ? state.p1BlockHeld2P : Script.isKeyDown("action1");
      if (!holdingBlk && !ga.getGameAttribute("P1Stun") && !ga.getGameAttribute("P1out")) {
        ga.gameAttributes.h.canPunch = true;
      }
    }, p1.actor);
  }

  function endP1Kick(Script, Engine) {
    state.p1Kick = null;
    setLegActorsVisible(Script, true, true);
    if (Engine && Engine.engine) {
      var ga = Engine.engine;
      var holdingBlk = ga.getGameAttribute("2player") ? state.p1BlockHeld2P : Script.isKeyDown("action1");
      if (!holdingBlk && !ga.getGameAttribute("P1Stun") && !ga.getGameAttribute("P1out")) {
        ga.gameAttributes.h.canPunch = true;
      }
    }
  }

  function resolveP1KickHit(isHigh, Script, Engine) {
    var ga = Engine.engine;
    if (ga.getGameAttribute("RoundOver") || ga.getGameAttribute("fightOver") ||
        ga.getGameAttribute("p2out") || ga.getGameAttribute("P1out")) {
      return;
    }
    var p1 = state.p1Body, p2 = state.p2Body;
    if (!p1 || !actorAlive(p1.actor) || !p2 || !actorAlive(p2.actor)) return;

    var dx = p2.actor.getXCenter() - p1.actor.getXCenter();
    var inTutorial = (Script.getCurrentSceneName() === "Tutorial");
    var p2Head = state.p2HeadBeh;
    var p2Blocking = !!(p2._Block) || (!!ga.getGameAttribute("2player") && state.p2BlockHeld2P);
    var p1Power = Number(ga.getGameAttribute("P1Power") || 0);
    var isCareer = !!ga.getGameAttribute("Career");

    if (!isHigh) {
      // ===== LOW KICK (balanced, blockable, cannot spam-drop!) =====
      if (dx < 24 || dx > 164) {
        state.p1LegChopsOnP2 = Math.max(0, state.p1LegChopsOnP2 - 1);
        return;
      }

      if (inTutorial) {
        if (state.tutorialStep === 4) {
          state.tutorialStep = 5;
        }
        Script.playSoundOnChannel(Script.getSound(106), 2);
        Script.startShakingScreen(0.002, 0.12);
        p2.actor.setXVelocity(18);
        ga.gameAttributes.h.Jab = true;
        setTimeout(function () { ga.gameAttributes.h.Jab = false; }, 200);
        return;
      }

      // Blocking now blocks LEG KICKS too!
      if (p2Blocking) {
        Script.playSoundOnChannel(Script.getSound(108), 2);
        p2.actor.setXVelocity(10);
        p1.actor.setXVelocity(-8);
        state.p1LegChopsOnP2 = Math.max(0, state.p1LegChopsOnP2 - 1);
        return;
      }

      var lowDmg = isCareer ? (p1Power >= 5 ? 3 : 2) : 2;
      if (state.p1LowKickSpam >= 4) lowDmg = 1;
      ga.gameAttributes.h.P2HP = Math.max(0, (ga.getGameAttribute("P2HP") || 0) - lowDmg);
      ga.gameAttributes.h.P1Score = (ga.getGameAttribute("P1Score") || 0) + 1;
      ga.gameAttributes.h.P2PunchAccum = (ga.getGameAttribute("P2PunchAccum") || 0) + 5;

      Script.playSoundOnChannel(Script.getSound(106), 2);
      Script.startShakingScreen(0.0014, 0.09);
      p2.actor.setXVelocity(12);

      var p2Leg = getFirstActor(Script, 26) || p2.actor;
      spawnHitParticles(Script, 154, p2.actor.getXCenter() - 10, p2Leg.getYCenter(), 4, -175, -35);

      // Leg kicks only wobble after 7 clean unblocked chops (no 4-kick stun/KD spam!)
      state.p1LegChopsOnP2 += 1;
      if (state.p1LegChopsOnP2 >= 7 && p2Head && !ga.getGameAttribute("P2Stuned")) {
        state.p1LegChopsOnP2 = 0;
        p2Head._stunCount = 1.6;
        ga.gameAttributes.h.P2Stuned = true;
        state.p2WasStunned = true;
        state.p2StunGraceUntil = Date.now() + 300;
        spawnStunStars(Script, p2Head.actor);
      }

      // Low kick only drops P2 if their HP hits 0 (and NEVER causes an instant ungettable KO!)
      if ((ga.getGameAttribute("P2HP") || 0) <= 0) {
        dropFighterP2(Script, Engine, p2Head, "low");
      }
    } else {
      // ===== HIGH KICK (impactful, blockable, fair stun) =====
      if (dx > 168 || dx < 26) return;

      if (inTutorial) {
        if (state.tutorialStep >= 5) {
          state.tutorialStep = 6;
          setTimeout(function () {
            try { Script.createRecycledActor(Script.getActorType(42), 0, 0, 0); } catch (e) {}
          }, 350);
        }
        Script.playSoundOnChannel(Script.getSound(107), 2);
        Script.startShakingScreen(0.0035, 0.25);
        p2.actor.setXVelocity(24);
        ga.gameAttributes.h.Jab = true;
        setTimeout(function () { ga.gameAttributes.h.Jab = false; }, 200);
        return;
      }

      if (p2Blocking) {
        Script.playSoundOnChannel(Script.getSound(108), 2);
        p2.actor.setXVelocity(16);
        p1.actor.setXVelocity(-10);
        return;
      }

      var headActor = (p2Head && actorAlive(p2Head.actor)) ? p2Head.actor : p2.actor;
      Script.playSoundOnChannel(Script.getSound(107), 2);
      Script.startShakingScreen(0.0028, 0.20);
      p2.actor.setXVelocity(20);
      headActor.setAngularVelocity(14);
      spawnHitParticles(Script, 154, headActor.getXCenter(), headActor.getYCenter(), 7, -180, -30);

      // Mobile Stun Rule: Catching an unblocked stunned opponent cleanly with a High Kick drops them
      if (ga.getGameAttribute("P2Stuned") && Date.now() >= state.p2StunGraceUntil) {
        dropFighterP2(Script, Engine, p2Head, "high");
        return;
      }

      var isClinch = dx < 48;
      var headDmg = isClinch ? 3 : (isCareer ? (4 + (p1Power >= 4 ? 1 : 0) + (p1Power >= 7 ? 1 : 0)) : 4);
      if (state.p1HighKickSpam >= 3 && headDmg > 3) headDmg = 3;

      ga.gameAttributes.h.P2HP = Math.max(0, (ga.getGameAttribute("P2HP") || 0) - headDmg);
      ga.gameAttributes.h.P1Score = (ga.getGameAttribute("P1Score") || 0) + 2;
      ga.gameAttributes.h.P2PunchAccum = (ga.getGameAttribute("P2PunchAccum") || 0) + 14;

      var hpLeft = ga.getGameAttribute("P2HP") || 0;
      var stunChance = isClinch ? 0.06 : Math.max(0.04, 0.14 - 0.03 * Math.max(0, state.p1HighKickSpam - 1));
      if (hpLeft <= 0) {
        dropFighterP2(Script, Engine, p2Head, "high");
      } else if (Math.random() < stunChance && p2Head) {
        p2Head._stunCount = 2.2;
        ga.gameAttributes.h.P2Stuned = true;
        state.p2WasStunned = true;
        state.p2StunGraceUntil = Date.now() + 280;
        spawnStunStars(Script, headActor);
      }
    }
  }

  // ==================== P2 (AI & 2-PLAYER) KICK EXECUTION ====================
  function performP2Kick(kind, Script, Engine) {
    var ga = Engine.engine;
    var now = Date.now();
    if (!isFightScene(Script) || state.p2Kick) return;
    if (Script.getCurrentSceneName() === "Tutorial" || ga.getGameAttribute("RoundOver") ||
        ga.getGameAttribute("fightOver") || ga.getGameAttribute("p2out") ||
        ga.getGameAttribute("P2Stuned")) {
      return;
    }
    var is2P = !!ga.getGameAttribute("2player");
    if (is2P && now < state.p2KickReadyAt) return;

    var p2 = state.p2Body;
    if (!p2 || !actorAlive(p2.actor)) return;

    if (is2P) {
      var canPunch2 = ga.getGameAttribute("canPunch2");
      if (canPunch2 === false || canPunch2 === 0) return;
    }

    var isHigh = (kind === "high");
    if (is2P) {
      state.p2KickReadyAt = now + (isHigh ? 1050 : 720);
      ga.gameAttributes.h.canPunch2 = false;
    }
    state.p2Kick = { kind: kind, frame: 0 };
    setLegActorsVisible(Script, false, false);

    p2.actor.setXVelocity(isHigh ? -11 : -8);

    var diff = Number(ga.getGameAttribute("DifficultyLevel") || 2);
    var tWindup = is2P ? (isHigh ? 85 : 65) : (isHigh ? Math.max(75, 115 - diff * 10) : Math.max(55, 85 - diff * 8));
    var tImpact = is2P ? (isHigh ? 185 : 140) : (isHigh ? Math.max(160, 220 - diff * 15) : Math.max(125, 170 - diff * 12));
    var tHold   = isHigh ? 290 : 230;
    var tEnd    = isHigh ? 390 : 300;
    var tUnlock = isHigh ? 460 : 360;

    Script.playSoundOnChannel(Script.getSound(isHigh ? 109 : 105), 2);

    Script.runLater(tWindup, function () {
      if (!state.p2Kick || ga.getGameAttribute("p2out") || ga.getGameAttribute("P2Stuned")) {
        endP2Kick(Script, Engine); return;
      }
      state.p2Kick.frame = 1;
    }, p2.actor);

    Script.runLater(tImpact, function () {
      if (!state.p2Kick || ga.getGameAttribute("p2out") || ga.getGameAttribute("P2Stuned")) {
        endP2Kick(Script, Engine); return;
      }
      state.p2Kick.frame = 2;
      resolveP2KickHit(isHigh, Script, Engine);
    }, p2.actor);

    Script.runLater(tHold, function () {
      if (state.p2Kick) state.p2Kick.frame = 3;
    }, p2.actor);

    Script.runLater(tEnd, function () { endP2Kick(Script, Engine); }, p2.actor);

    if (is2P) {
      Script.runLater(tUnlock, function () {
        if (!state.p2BlockHeld2P && !ga.getGameAttribute("P2Stuned") && !ga.getGameAttribute("p2out")) {
          ga.gameAttributes.h.canPunch2 = true;
        }
      }, p2.actor);
    }
  }

  function endP2Kick(Script, Engine) {
    state.p2Kick = null;
    setLegActorsVisible(Script, false, true);
    if (Engine && Engine.engine && Engine.engine.getGameAttribute("2player") &&
        !state.p2BlockHeld2P && !Engine.engine.getGameAttribute("P2Stuned") && !Engine.engine.getGameAttribute("p2out")) {
      Engine.engine.gameAttributes.h.canPunch2 = true;
    }
  }

  function resolveP2KickHit(isHigh, Script, Engine) {
    var ga = Engine.engine;
    if (Script.getCurrentSceneName() === "Tutorial" || ga.getGameAttribute("RoundOver") ||
        ga.getGameAttribute("fightOver") || ga.getGameAttribute("p2out") || ga.getGameAttribute("P1out")) {
      return;
    }
    var p1 = state.p1Body, p2 = state.p2Body;
    if (!p1 || !actorAlive(p1.actor) || !p2 || !actorAlive(p2.actor)) return;

    var dx = p2.actor.getXCenter() - p1.actor.getXCenter();
    var p1Head = state.p1HeadBeh;
    var is2P = !!ga.getGameAttribute("2player");
    var isCareer = !!ga.getGameAttribute("Career");
    // Holding Block (Z in 1P / A in 2P) keeps P1's guard up EVEN WHILE ROCKED!
    var p1Blocking = !!(p1._Block) || (is2P ? state.p1BlockHeld2P : Script.isKeyDown("action1"));

    if (!isHigh) {
      if (dx < 26 || dx > 164) return;

      // Blocking blocks P2/AI leg kicks too!
      if (p1Blocking) {
        Script.playSoundOnChannel(Script.getSound(108), 1);
        p1.actor.setXVelocity(-10);
        p2.actor.setXVelocity(8);
        return;
      }

      var lowDmg = isCareer ? 3 : 2;
      ga.gameAttributes.h.P1HP = Math.max(0, (ga.getGameAttribute("P1HP") || 0) - lowDmg);
      ga.gameAttributes.h.P2Score = (ga.getGameAttribute("P2Score") || 0) + 1;
      Script.playSoundOnChannel(Script.getSound(106), 1);
      Script.startShakingScreen(0.0014, 0.09);
      p1.actor.setXVelocity(-12);

      var p1Leg = getFirstActor(Script, 20) || p1.actor;
      spawnHitParticles(Script, 30, p1.actor.getXCenter() + 10, p1Leg.getYCenter(), 4, -145, -15);

      state.p2LegChopsOnP1 += 1;
      if (state.p2LegChopsOnP1 >= 7 && p1Head && !ga.getGameAttribute("P1Stun")) {
        state.p2LegChopsOnP1 = 0;
        p1Head._stunCount = 1.8;
        ga.gameAttributes.h.P1Stun = true;
        state.p1WasStunned = true;
        state.p1StunGraceUntil = Date.now() + 300;
        spawnStunStars(Script, p1Head.actor);
      }

      if ((ga.getGameAttribute("P1HP") || 0) <= 0) dropFighterP1(Script, Engine, p1Head);
    } else {
      if (dx > 168 || dx < 26) return;
      if (p1Blocking) {
        Script.playSoundOnChannel(Script.getSound(108), 1);
        p1.actor.setXVelocity(-14);
        return;
      }

      var headActor = (p1Head && actorAlive(p1Head.actor)) ? p1Head.actor : p1.actor;
      Script.playSoundOnChannel(Script.getSound(107), 3);
      Script.startShakingScreen(0.0028, 0.20);
      p1.actor.setXVelocity(-20);
      headActor.setAngularVelocity(-15);
      spawnHitParticles(Script, 30, headActor.getXCenter(), headActor.getYCenter(), 7, -150, -20);

      // Caught UNBLOCKED while rocked -> dropped!
      if (ga.getGameAttribute("P1Stun") && Date.now() >= state.p1StunGraceUntil) {
        dropFighterP1(Script, Engine, p1Head);
        return;
      }

      var headDmg = (dx < 48) ? 3 : (isCareer ? 5 : 4);
      ga.gameAttributes.h.P1HP = Math.max(0, (ga.getGameAttribute("P1HP") || 0) - headDmg);
      ga.gameAttributes.h.P2Score = (ga.getGameAttribute("P2Score") || 0) + 2;

      var hpLeft = ga.getGameAttribute("P1HP") || 0;
      if (hpLeft <= 0) {
        dropFighterP1(Script, Engine, p1Head);
      } else if (Math.random() < 0.14 && p1Head && !ga.getGameAttribute("P1Stun")) {
        p1Head._stunCount = 2.2;
        ga.gameAttributes.h.P1Stun = true;
        state.p1WasStunned = true;
        state.p1StunGraceUntil = Date.now() + 280;
        spawnStunStars(Script, headActor);
      }
    }
  }

  // ==================== SPACEBAR / ENTER GET-UP TRIGGER HELPERS ====================
  function triggerP1GetUpTap(refBeh, Script, Engine) {
    if (!refBeh || !refBeh.wrapper || !refBeh.wrapper.enabled) return false;
    var ga = Engine.engine;
    if (!ga.getGameAttribute("P1out")) return false;
    if (refBeh._StoppingIt || refBeh._UP) return false;
    if (refBeh._Count < 1) return false;

    var now = Date.now();
    if (now - state.lastSpaceTapMs < 40) return true;
    state.lastSpaceTapMs = now;

    var gain = Number(refBeh._GetUpChance);
    if (!gain || gain < 5) gain = 12;
    if (typeof refBeh._GetUpBar !== "number" || isNaN(refBeh._GetUpBar)) refBeh._GetUpBar = 0;

    if (refBeh._GetUpBar < 200) {
      try { Script.playSound(Script.getSound(108)); } catch (e) {}
      refBeh._GetUpBar = Math.min(200, refBeh._GetUpBar + gain);
    }

    if (!refBeh._UP && refBeh._GetUpBar >= 200) {
      refBeh._UP = true;
      var curHp = Number(ga.getGameAttribute("P1HP") || 0);
      if (curHp <= 12) {
        ga.gameAttributes.h.P1HP = curHp + 14;
      }
      try { Script.stopSoundOnChannel(15); } catch (e) {}
      var fadeOut = Script.createFadeOut(0.2, 0);
      var fadeIn  = Script.createFadeIn(0.2, 0);
      Script.reloadCurrentScene(fadeOut, fadeIn);
    }
    return true;
  }

  function triggerP2GetUpTap(refBeh, Script, Engine) {
    if (!refBeh || !refBeh.wrapper || !refBeh.wrapper.enabled) return false;
    var ga = Engine.engine;
    if (!ga.getGameAttribute("2player") || !ga.getGameAttribute("p2out") || ga.getGameAttribute("P1out")) return false;
    if (refBeh._StoppingIt || refBeh._UP) return false;
    if (refBeh._Count < 1) return false;

    var now = Date.now();
    if (now - state.lastEnterTapMs < 40) return true;
    state.lastEnterTapMs = now;

    var gain = Number(refBeh._GetUpChance);
    if (!gain || gain < 5) gain = 12;
    if (typeof refBeh._GetUpBar !== "number" || isNaN(refBeh._GetUpBar)) refBeh._GetUpBar = 0;

    if (refBeh._GetUpBar < 200) {
      try { Script.playSound(Script.getSound(108)); } catch (e) {}
      refBeh._GetUpBar = Math.min(200, refBeh._GetUpBar + gain);
    }

    if (!refBeh._UP && refBeh._GetUpBar >= 200) {
      refBeh._UP = true;
      var curHp = Number(ga.getGameAttribute("P2HP") || 0);
      if (curHp <= 12) {
        ga.gameAttributes.h.P2HP = curHp + 14;
      }
      try { Script.stopSoundOnChannel(15); } catch (e) {}
      var fadeOut = Script.createFadeOut(0.2, 0);
      var fadeIn  = Script.createFadeIn(0.2, 0);
      Script.reloadCurrentScene(fadeOut, fadeIn);
    }
    return true;
  }

  // ==================== INSTALL HOOKS ====================
  function installMod() {
    if (installed) return;
    var HX = window.__SB_HX__;
    if (!HX) return;

    var Script     = HX["com.stencyl.behavior.Script"];
    var Engine     = HX["com.stencyl.Engine"];
    var BitmapFont = HX["com.stencyl.graphics.fonts.BitmapFont"];
    var BitmapData = HX["openfl.display.BitmapData"];

    var AE0      = HX["scripts.ActorEvents_0"];   // P1 torso
    var AE4      = HX["scripts.ActorEvents_4"];   // Ring / Octagon
    var AE6      = HX["scripts.ActorEvents_6"];   // P1 head
    var AE8      = HX["scripts.ActorEvents_8"];   // P2 torso / AI
    var AE12     = HX["scripts.ActorEvents_12"];  // P2 head
    var AE92     = HX["scripts.ActorEvents_92"];  // Crowd backdrop
    var AE94     = HX["scripts.ActorEvents_94"];  // Referee countdown backdrop
    var AE138    = HX["scripts.ActorEvents_138"]; // Referee sprite
    var AE192    = HX["scripts.ActorEvents_192"]; // In-game Fight Now button on main menu
    var RefCount = HX["scripts.Design_77_77_refCount"]; // Knockdown count & get-up meter logic
    var SE0      = HX["scripts.SceneEvents_0"];   // Career ring scene
    var SE1      = HX["scripts.SceneEvents_1"];   // Career rankings table
    var SE3      = HX["scripts.SceneEvents_3"];   // Main menu scene
    var SE4      = HX["scripts.SceneEvents_4"];   // Career training scene
    var SE8      = HX["scripts.SceneEvents_8"];   // Career tutorial scene
    var SE10     = HX["scripts.SceneEvents_10"];  // Career manager scene
    var SE11     = HX["scripts.SceneEvents_11"];  // Exhibition ring scene
    var AE230    = HX["scripts.ActorEvents_230"]; // P1 boot overlay R (disabled)
    var AE232    = HX["scripts.ActorEvents_232"]; // P1 boot overlay L (disabled)
    var AE238    = HX["scripts.ActorEvents_238"]; // Customize Boots Left Arrow (removed)
    var AE240    = HX["scripts.ActorEvents_240"]; // Customize Boots Right Arrow (removed)

    if (!Script || !Engine || !AE0 || !AE8 || !BitmapData) return;
    installed = true;

    // Preload all 5-venue backdrops, octagon rings, and ref backgrounds
    preloadAllVenueBitmaps(BitmapData);

    function syncChampHud(isCareerHub) {
      if (typeof window.setChampVenueHud !== "function") return;
      if (isCareerHub) {
        var champ = isCareerChamp(Engine);
        var venue = getChampVenue(Engine);
        window.setChampVenueHud(champ, venue);
      } else {
        window.setChampVenueHud(false);
      }
    }

    // 1. Global Text & Fighter Name Translation
    if (BitmapFont && BitmapFont.prototype) {
      var origWidth = BitmapFont.prototype.getTextWidth;
      BitmapFont.prototype.getTextWidth = function (text, scale) {
        return origWidth.call(this, translateGameText(text), scale);
      };
      var origRender = BitmapFont.prototype.renderToImg;
      BitmapFont.prototype.renderToImg = function (img, text, c, e, f, d, h, g, k) {
        return origRender.call(this, img, translateGameText(text), c, e, f, d, h, g, k);
      };
    }

    // 2. Remove Boots Overlays AND Remove Boots Slider Arrows from Customize Scene
    [AE230, AE232, AE238, AE240].forEach(function (Cls) {
      if (Cls && Cls.prototype) {
        Cls.prototype.init = function () {
          if (this.actor && typeof this.actor.set_alpha === "function") {
            this.actor.set_alpha(0);
          }
          try { Script.recycleActor(this.actor); } catch (e) {}
        };
      }
    });

    // 3. 5-Venue Crisp Crowd Backdrop (Native Actor Sprite Layer — ZERO blur, ZERO flicker!)
    if (AE92 && AE92.prototype) {
      AE92.prototype.init = function () {
        var venue = getActiveVenue(Engine, Script);
        if (venue === "streetbeefs") {
          this.actor.setAnimation("ani1");
          swapActorToKeyOrRestore(this.actor, null, "bg:ani1");
        } else if (venue === "ufc") {
          this.actor.setAnimation("ani2");
          swapActorToKeyOrRestore(this.actor, null, "bg:ani2");
        } else {
          // whitehouse, tokyo, vegas -> swap onto ani2 cleanly at native depth
          this.actor.setAnimation("ani2");
          swapActorToKeyOrRestore(this.actor, "bg:" + venue, "bg:ani2");
        }
        this.actor.setX(0);
        this.actor.setY(0);
        this.actor.realScaleX = 1;
        this.actor.realScaleY = 1;
        if (typeof this.actor.updateBodyScale === "function") this.actor.updateBodyScale();
      };
      AE92.prototype._event_EveryNsecs = function () {};
      AE92.prototype._event_EveryNsecs2 = function () {};
    }

    // 4. Referee Countdown Backdrop — Native Sprite Swap (NEVER covers Referee ActorEvents_138!)
    if (AE94 && AE94.prototype) {
      var origRefInit = AE94.prototype.init;
      AE94.prototype.init = function () {
        var res = origRefInit.apply(this, arguments);
        var venue = getActiveVenue(Engine, Script);
        var isOutdoor = (venue === "streetbeefs" || venue === "whitehouse");
        // Swap the actor's own BitmapData (NOT whenDrawing!) so Referee (ActorEvents_138) stays on top!
        swapActorToKeyOrRestore(this.actor, isOutdoor ? "ref:sb" : "ref:ufc", "ref:ani1");
        return res;
      };
    }

    // Ensure Referee stays strictly on top on the knockdown screen
    if (AE138 && AE138.prototype) {
      var origRefActorInit = AE138.prototype.init;
      AE138.prototype.init = function () {
        var res = origRefActorInit.apply(this, arguments);
        try { if (this.actor && this.actor.moveToTop) this.actor.moveToTop(); } catch (e) {}
        return res;
      };
    }

    // 5. 5-Venue Dynamic Octagon Ring (Native Actor Sprite Layer!)
    if (AE4 && AE4.prototype) {
      var origRingInit = AE4.prototype.init;
      AE4.prototype.init = function () {
        var res = origRingInit.apply(this, arguments);
        var venue = getActiveVenue(Engine, Script);
        if (venue === "streetbeefs") {
          var blood = (Engine.engine.getGameAttribute("P1PunchAccum") || 0) +
                      (Engine.engine.getGameAttribute("P2PunchAccum") || 0);
          var animName = blood > 95 ? "ani2" : "ani1";
          this.actor.setAnimation(animName);
          swapActorToKeyOrRestore(this.actor, null, "ring:" + animName);
        } else if (venue === "ufc") {
          this.actor.setAnimation("ani3");
          swapActorToKeyOrRestore(this.actor, null, "ring:ani3");
        } else {
          // whitehouse, tokyo, vegas -> swap onto ani3 cleanly
          this.actor.setAnimation("ani3");
          swapActorToKeyOrRestore(this.actor, "ring:" + venue, "ring:ani3");
        }
        return res;
      };
    }

    // 5b. Rock-Solid Knockdown Count, Spacebar Get-Up & Fair KO Rules (Design_77_77_refCount)
    if (RefCount && RefCount.prototype) {
      RefCount.prototype._event_Keyboard = function (pressed, released) {
        if (pressed) {
          triggerP1GetUpTap(this, Script, Engine);
        }
      };

      RefCount.prototype.init = function () {
        var self = this;
        var ga = Engine.engine;
        state.activeRefCount = this;

        this._Count = 1;
        this._GetUpBar = 0;
        this._UP = false;
        this._StoppingIt = false;
        this._Koed = 0;

        var p1Out = !!ga.getGameAttribute("P1out");
        var p2Out = !!ga.getGameAttribute("p2out");
        var diff  = Number(ga.getGameAttribute("DifficultyLevel") || 2);
        var round = Number(ga.getGameAttribute("Round") || 1);

        if (p1Out) {
          ga.gameAttributes.h.P1PunchAccum = Number(ga.getGameAttribute("P1PunchAccum") || 0) + 50;
        }
        if (p2Out) {
          ga.gameAttributes.h.P2PunchAccum = Number(ga.getGameAttribute("P2PunchAccum") || 0) + 50;
        }

        // ---- CASE 1: Player 1 knocked down (Spacebar get-up ALWAYS works on all difficulties!) ----
        if (p1Out && !p2Out) {
          var p1KdsTotal = Math.max(1, Number(ga.getGameAttribute("P1TotalKnockedDown") || 1));
          var p1KdsRound = Number(ga.getGameAttribute("P2Knockdowns") || 0);
          var p1Accum    = Number(ga.getGameAttribute("P1PunchAccum") || 0);

          if (p1KdsRound >= 3 && p1Accum > 450) {
            // 3rd knockdown in one round with heavy damage -> Ref waves it off
            this._StoppingIt = true;
            Script.runLater(1000, function () {
              try { Script.playSoundOnChannel(Script.getSound(250), 15); } catch (e) {}
            }, this.actor);
            Script.runLater(3500, function () {
              ga.gameAttributes.h.KockoutWin = true;
              ga.gameAttributes.h.Timer = 0;
              try { Script.recycleActor(self.actor); } catch (e) {}
            }, this.actor);
          } else {
            // Reliable, responsive Spacebar get-up gain across Easy(1), Pro(2), and Champ(3)!
            var baseGain = (p1KdsTotal === 1) ? 16 :
                           (p1KdsTotal === 2) ? 13 :
                           (p1KdsTotal === 3) ? 10 : 8;
            if (diff === 3) baseGain = Math.max(7, baseGain - 1);
            this._GetUpChance = baseGain;
          }
        }

        // ---- CASE 2: Opponent / P2 knocked down ----
        if (!p1Out && p2Out) {
          var p2KdsTotal = Math.max(1, Number(ga.getGameAttribute("P2TotalKnockedDown") || 1));
          var p2KdsRound = Number(ga.getGameAttribute("P1Knockdowns") || 0);
          var p2Accum    = Number(ga.getGameAttribute("P2PunchAccum") || 0);
          var dropKind   = state.lastDropKind || "punch";
          var is2P       = !!ga.getGameAttribute("2player");

          if (is2P) {
            // In 2-Player mode, Player 2 mashes ENTER to get back up (same fair bar as P1!)
            if (p2KdsRound >= 3 && p2Accum > 450) {
              this._StoppingIt = true;
              Script.runLater(1000, function () {
                try { Script.playSoundOnChannel(Script.getSound(250), 15); } catch (e) {}
              }, this.actor);
              Script.runLater(3500, function () {
                ga.gameAttributes.h.KockoutWin = true;
                ga.gameAttributes.h.Timer = 0;
                try { Script.recycleActor(self.actor); } catch (e) {}
              }, this.actor);
            } else {
              var p2Gain = (p2KdsTotal === 1) ? 16 :
                           (p2KdsTotal === 2) ? 13 :
                           (p2KdsTotal === 3) ? 10 : 8;
              this._GetUpChance = p2Gain;
            }
          } else {
            var isRefWaveOff = false;
            var willStayDown = false;

            if (p2KdsRound >= 3) {
              // 3 knockdowns in the SAME round -> Ref waves off TKO!
              isRefWaveOff = true;
            } else if (dropKind === "low") {
              // Leg kicks NEVER cause an instant ungettable KO (unless 5th+ total KD & very damaged)
              if (p2KdsTotal >= 5 && p2Accum >= 380) {
                willStayDown = (Math.random() < 0.40);
              } else {
                willStayDown = false;
              }
            } else if (dropKind === "high") {
              // Head kicks cannot instant-KO early; only when opponent is damaged or later in the fight!
              var lateOrDamaged = (p2KdsTotal >= 3) || (p2KdsTotal >= 2 && (p2Accum >= 180 || round >= 2));
              if (lateOrDamaged) {
                var hkKoProb = (p2KdsTotal >= 4) ? 0.72 : (p2KdsTotal >= 3 ? 0.48 : 0.28);
                willStayDown = (Math.random() < hkKoProb);
              } else {
                willStayDown = false;
              }
            } else {
              // Normal punch knockdowns: fair progression across all difficulties (including diff=2!)
              if (p2KdsTotal <= 1 && p2Accum < 200 && round < 2) {
                willStayDown = false;
              } else if (p2KdsTotal === 2 && p2Accum >= 420 && p2KdsRound >= 2) {
                isRefWaveOff = true;
              } else {
                var koProb = (p2KdsTotal <= 1) ? 0.12 :
                             (p2KdsTotal === 2) ? (round >= 2 || p2Accum >= 180 ? 0.28 : 0.10) :
                             (p2KdsTotal === 3) ? 0.52 : 0.78;
                willStayDown = (Math.random() < koProb);
              }
            }

            if (isRefWaveOff) {
              this._StoppingIt = true;
              Script.runLater(1000, function () {
                try { Script.playSoundOnChannel(Script.getSound(250), 15); } catch (e) {}
              }, this.actor);
              Script.runLater(3500, function () {
                ga.gameAttributes.h.KockoutWin = true;
                ga.gameAttributes.h.Timer = 0;
                try { Script.recycleActor(self.actor); } catch (e) {}
              }, this.actor);
            } else if (willStayDown) {
              // Counted out for a proper 10-count KO!
              Script.runLater(8000, function () {
                ga.gameAttributes.h.KockoutWin = true;
                ga.gameAttributes.h.Timer = 0;
                try { Script.recycleActor(self.actor); } catch (e) {}
              }, this.actor);
            } else {
              // Opponent gets back up after 3 to 5.5 seconds!
              var getUpMs = Script.randomInt(3000, 5500);
              Script.runLater(getUpMs, function () {
                var curHp = Number(ga.getGameAttribute("P2HP") || 0);
                if (curHp <= 14) {
                  ga.gameAttributes.h.P2HP = curHp + 14;
                }
                var fadeOut = Script.createFadeOut(0.2, 0);
                var fadeIn  = Script.createFadeIn(0.2, 0);
                Script.reloadCurrentScene(fadeOut, fadeIn);
              }, this.actor);
            }
          }
        }

        // ---- CASE 3: Double knockdown ----
        if (p1Out && p2Out) {
          Script.runLater(Script.randomInt(3000, 5000), function () {
            if (Number(ga.getGameAttribute("P2HP") || 0) <= 12) ga.gameAttributes.h.P2HP = 16;
            if (Number(ga.getGameAttribute("P1HP") || 0) <= 12) ga.gameAttributes.h.P1HP = 16;
            Script.reloadCurrentScene(Script.createFadeOut(0.2, 0), Script.createFadeIn(0.2, 0));
          }, this.actor);
        }

        if (!this._StoppingIt) {
          Script.runLater(800, function () {
            try { Script.playSoundOnChannel(Script.getSound(211), 15); } catch (e) {}
          }, this.actor);
        }

        Script.runPeriodically(800, function () { self._event_EveryNsecs(); }, this.actor);
        var engRef = Engine.engine || Script.engine;
        if (engRef && engRef.whenKeyPressedEvents) {
          this.addListener(engRef.whenKeyPressedEvents.getOrCreateEvent("Space"), function (a, c) {
            self._event_Keyboard(a, c);
          });
        }
        this.addListener(this.actor.whenUpdated, function (a) {
          self._event_Updating(a);
        });
      };
    }

    // 6. P1 Torso + Kick Renderer + Block-While-Rocked Guard + Mobile Stun Backpedal
    var origP1Init = AE0.prototype.init;
    AE0.prototype.init = function () {
      state.p1Body = this;
      state.p1Kick = null;
      state.p1LegChopsOnP2 = 0;
      state.p1LowKickSpam = 0;
      state.p1HighKickSpam = 0;
      state.p1KickReadyAt = 0;
      state.p1WasStunned = false;
      state.p1BlockHeld2P = false;
      state.lastDropKind = "punch";
      state.activeRefCount = null;
      var res = origP1Init.apply(this, arguments);
      var self = this;
      this.addListener(this.actor.whenDrawing, function (g) {
        if (!USE_PROCEDURAL_KICK_OVERLAY || !state.p1Kick || !actorAlive(self.actor) || Engine.engine.getGameAttribute("P1out")) return;
        var p1Char = Number(Engine.engine.getGameAttribute("Player1Character") || 1);
        var shortsIdx = Number(Engine.engine.getGameAttribute("Shorts") || 0);
        var bmp = getKickFrameBitmap(BitmapData, true, p1Char, shortsIdx, state.p1Kick.kind, state.p1Kick.frame);
        g.alpha = 1;
        g.drawImage(bmp, 20, -12, 0);
      });
      return res;
    };

    var origP1Upd = AE0.prototype._event_Updated;
    AE0.prototype._event_Updated = function () {
      var res = origP1Upd.apply(this, arguments);
      var ga = Engine.engine;
      if (actorAlive(this.actor) && !ga.getGameAttribute("P1out")) {
        if (state.p1Kick) {
          this.actor.setAngle(state.p1Kick.kind === "high"
            ? (state.p1Kick.frame === 2 ? -0.22 : -0.12)
            : (state.p1Kick.frame === 2 ? 0.08 : 0.03));
        }

        // Holding Block (Z in 1P / A in 2P) keeps guard UP even while rocked!
        var is2P = !!ga.getGameAttribute("2player");
        var isStun = !!ga.getGameAttribute("P1Stun");
        var holdingBlk = is2P ? state.p1BlockHeld2P : Script.isKeyDown("action1");
        if (isStun) {
          if (!state.p1WasStunned) {
            state.p1WasStunned = true;
            state.p1StunGraceUntil = Date.now() + 260;
          }
          if (holdingBlk) {
            holdP1GuardUp(this, Script, Engine);
          } else {
            releaseP1Guard(this, Engine);
          }
        } else {
          if (state.p1WasStunned) {
            state.p1WasStunned = false;
            if (!holdingBlk) {
              releaseP1Guard(this, Engine);
            }
          } else if (is2P) {
            if (holdingBlk) {
              holdP1GuardUp(this, Script, Engine);
            } else if (this._Block) {
              releaseP1Guard(this, Engine);
            }
          }
        }
      }
      return res;
    };

    // 7. P1 Head Tracker + Career Mode Strike Damage Scaling + Block-While-Rocked Guard
    if (AE6 && AE6.prototype) {
      var origP1HeadInit = AE6.prototype.init;
      AE6.prototype.init = function () {
        state.p1HeadBeh = this;
        var res = origP1HeadInit.apply(this, arguments);
        var ga = Engine.engine;
        var p1hp = Number(ga.getGameAttribute("P1HP")) || 75;
        if (!this._Barend || this._Barend < p1hp) {
          this._Barend = p1hp;
        }
        // Boost Career Mode opponent strike damage so fights are intense & knockdowns happen cleanly!
        if (ga.getGameAttribute("Career")) {
          if (typeof this._CrossDamage === "number")  this._CrossDamage  = Math.max(4, Math.round(this._CrossDamage * 1.75));
          if (typeof this._LupperDamage === "number") this._LupperDamage = Math.max(6, Math.round(this._LupperDamage * 1.65));
          if (typeof this._RUpperDamage === "number") this._RUpperDamage = Math.max(8, Math.round(this._RUpperDamage * 1.65));
        }
        return res;
      };
      var origP1HeadHit = AE6.prototype._event_GroupGroup;
      if (origP1HeadHit) {
        AE6.prototype._event_GroupGroup = function () {
          var ga = Engine.engine;
          var is2P = !!ga.getGameAttribute("2player");
          var wasStun = !!ga.getGameAttribute("P1Stun") && Date.now() >= state.p1StunGraceUntil;
          var p1Blocking = !!(state.p1Body && state.p1Body._Block) || (is2P ? state.p1BlockHeld2P : Script.isKeyDown("action1"));
          var prevHit = this._hit;
          var res = origP1HeadHit.apply(this, arguments);
          if (!prevHit && this._hit && !ga.getGameAttribute("P1out") &&
              !ga.getGameAttribute("RoundOver") && Script.getCurrentSceneName() !== "Tutorial") {
            // Career Mode clean strike bonus so sustained punching visibly chunks HP!
            if (ga.getGameAttribute("Career") && !p1Blocking) {
              var hpNow = Number(ga.getGameAttribute("P1HP") || 0) - 2;
              ga.gameAttributes.h.P1HP = Math.max(0, hpNow);
              if (hpNow <= 0) {
                dropFighterP1(Script, Engine, this);
                return res;
              }
            }
            if (wasStun && !p1Blocking) {
              dropFighterP1(Script, Engine, this);
            }
          }
          return res;
        };
      }
    }

    // 8. P2 Torso / AI + Kick Renderer + AI Kicks (FIXED: _event_Updating!) + 2P Controls
    var origP2Init = AE8.prototype.init;
    AE8.prototype.init = function () {
      state.p2Body = this;
      state.p2Kick = null;
      state.p2KickReadyAt = 0;
      state.p2LegChopsOnP1 = 0;
      state.p2WasStunned = false;
      state.p2BlockHeld2P = false;
      state.p2LastAiKickTime = Date.now() + 1400;
      var res = origP2Init.apply(this, arguments);
      var self = this;
      this.addListener(this.actor.whenDrawing, function (g) {
        if (!USE_PROCEDURAL_KICK_OVERLAY || !state.p2Kick || !actorAlive(self.actor) || Engine.engine.getGameAttribute("p2out")) return;
        var p2Char = Number(Engine.engine.getGameAttribute("player2Character") || 1);
        var bmp = getKickFrameBitmap(BitmapData, false, p2Char, 0, state.p2Kick.kind, state.p2Kick.frame);
        g.alpha = 1;
        // Exact horizontal mirror of P1's (20, -12): torsoW(100) - kickW(176) - 20 = -96
        g.drawImage(bmp, -96, -12, 0);
      });
      return res;
    };

    // IMPORTANT: ActorEvents_8 uses `_event_Updating` (NOT `_event_Updated`!)
    var origP2Upd = AE8.prototype._event_Updating || AE8.prototype._event_Updated;
    var p2UpdKey = AE8.prototype._event_Updating ? "_event_Updating" : "_event_Updated";
    AE8.prototype[p2UpdKey] = function () {
      var res = origP2Upd ? origP2Upd.apply(this, arguments) : undefined;
      var ga = Engine.engine;
      if (actorAlive(this.actor) && !ga.getGameAttribute("p2out")) {
        if (state.p2Kick) {
          this.actor.setAngle(state.p2Kick.kind === "high"
            ? (state.p2Kick.frame === 2 ? 0.22 : 0.12)
            : (state.p2Kick.frame === 2 ? -0.08 : -0.03));
        }

        var is2P = !!ga.getGameAttribute("2player");
        var isStun = !!ga.getGameAttribute("P2Stuned");
        if (isStun) {
          if (!state.p2WasStunned) {
            state.p2WasStunned = true;
            state.p2StunGraceUntil = Date.now() + 260;
          }
          if (is2P) {
            if (state.p2BlockHeld2P) {
              holdP2GuardUp(this, Script, Engine);
            } else {
              releaseP2Guard(this, Engine);
            }
          } else {
            this.actor.setXVelocity(8); // AI backpedal while stunned
          }
        } else {
          if (state.p2WasStunned) {
            state.p2WasStunned = false;
            if (is2P && !state.p2BlockHeld2P) {
              releaseP2Guard(this, Engine);
            }
          } else if (is2P) {
            if (state.p2BlockHeld2P) {
              holdP2GuardUp(this, Script, Engine);
            } else if (this._Block) {
              releaseP2Guard(this, Engine);
            }
          }
        }

        // AI MMA Kick Decision Logic (Active in Career & 1P Fight Now, disabled in Tutorial & 2P!)
        if (!is2P && isFightScene(Script) && Script.getCurrentSceneName() !== "Tutorial" &&
            !isStun && !state.p2Kick && !state.p1Kick &&
            !ga.getGameAttribute("RoundOver") && !ga.getGameAttribute("fightOver") &&
            !ga.getGameAttribute("P1out") && state.p1Body && actorAlive(state.p1Body.actor)) {
          var now = Date.now();
          var diff = Number(ga.getGameAttribute("DifficultyLevel") || 2);
          var interval = 2000 - diff * 250; // Easy: 1750ms, Pro: 1500ms, Champ: 1250ms
          if (now - state.p2LastAiKickTime > interval && !this._punch && !this._punch2 && !this._Block) {
            var dx = this.actor.getXCenter() - state.p1Body.actor.getXCenter();
            if (dx >= 38 && dx <= 162) {
              var kProb = 0.42 + 0.12 * diff;
              if (Math.random() < kProb) {
                state.p2LastAiKickTime = now;
                var kType = Math.random() < 0.44 ? "high" : "low";
                performP2Kick(kType, Script, Engine);
              } else {
                // Retry smoothly in ~450ms instead of rolling every single frame
                state.p2LastAiKickTime = now - interval + 450;
              }
            }
          }
        }
      }
      return res;
    };

    // 9. P2 Head Tracker + Career Mode Strike Damage Scaling + Crisp Health Bar Border + Stun Drop
    if (AE12 && AE12.prototype) {
      var origP2HeadInit = AE12.prototype.init;
      AE12.prototype.init = function () {
        state.p2HeadBeh = this;
        var res = origP2HeadInit.apply(this, arguments);
        var ga = Engine.engine;
        var p2hp = Number(ga.getGameAttribute("P2HP")) || 80;
        if (ga.getGameAttribute("Exhibition")) {
          this._Barend = p2hp;
        } else if (!this._Barend || this._Barend < p2hp) {
          this._Barend = p2hp;
        }
        // Boost Career Mode player strike damage so punches visibly drain HP & can score knockdowns!
        if (ga.getGameAttribute("Career")) {
          if (typeof this._CrossDamage === "number")  this._CrossDamage  = Math.max(4, Math.round(this._CrossDamage * 1.75));
          if (typeof this._LupperDamage === "number") this._LupperDamage = Math.max(6, Math.round(this._LupperDamage * 1.65));
          if (typeof this._RUpperDamage === "number") this._RUpperDamage = Math.max(8, Math.round(this._RUpperDamage * 1.65));
        }
        return res;
      };
      var origP2HeadHit = AE12.prototype._event_GroupGroup;
      if (origP2HeadHit) {
        AE12.prototype._event_GroupGroup = function () {
          var ga = Engine.engine;
          var is2P = !!ga.getGameAttribute("2player");
          var wasStun = !!ga.getGameAttribute("P2Stuned") && Date.now() >= state.p2StunGraceUntil;
          var p2Blocking = !!(state.p2Body && state.p2Body._Block) || (is2P && state.p2BlockHeld2P);
          var prevHit = this._hit;
          var res = origP2HeadHit.apply(this, arguments);
          if (!prevHit && this._hit && !ga.getGameAttribute("p2out") &&
              !ga.getGameAttribute("RoundOver") && Script.getCurrentSceneName() !== "Tutorial") {
            state.lastDropKind = "punch";
            // Career Mode clean strike bonus so sustained punching visibly chunks HP!
            if (ga.getGameAttribute("Career") && !p2Blocking) {
              var hpNow = Number(ga.getGameAttribute("P2HP") || 0) - 2;
              ga.gameAttributes.h.P2HP = Math.max(0, hpNow);
              if (hpNow <= 0) {
                dropFighterP2(Script, Engine, this, "punch");
                return res;
              }
            }
            if (wasStun && !p2Blocking) {
              dropFighterP2(Script, Engine, this, "punch");
            }
          }
          return res;
        };
      }
      var origP2HeadDraw = AE12.prototype._event_Drawing;
      if (origP2HeadDraw) {
        AE12.prototype._event_Drawing = function () {
          var p2hp = Number(Engine.engine.getGameAttribute("P2HP")) || 0;
          if (!this._Barend || this._Barend < p2hp) {
            this._Barend = Math.max(60, p2hp);
          }
          if (p2hp < 0) Engine.engine.gameAttributes.h.P2HP = 0;
          return origP2HeadDraw.apply(this, arguments);
        };
      }
    }

    function layoutMainMenu() {
      var sw = Script.getScreenWidth();
      var sh = Script.getScreenHeight();
      var cBtn = Script.getActor(1);
      var fnBtn = Script.getActor(7);
      var setBtn = Script.getActor(8);
      if (cBtn && actorAlive(cBtn)) {
        cBtn.setX(sw / 2 - cBtn.getWidth() / 2);
        cBtn.setY(210);
      }
      if (fnBtn && actorAlive(fnBtn)) {
        fnBtn.setX(sw / 2 - fnBtn.getWidth() / 2);
        fnBtn.setY(254);
      }
      if (setBtn && actorAlive(setBtn)) {
        setBtn.setX(0);
        setBtn.setY(sh - setBtn.getHeight());
      }
    }

    window.resetFightNowButton = function () {
      try {
        var fnBtn = Script.getActor(7);
        if (fnBtn && actorAlive(fnBtn)) {
          fnBtn.setAnimation("ani1");
        }
      } catch (e) {}
    };

    // 10. Fight Now Button on Main Menu (ActorEvents_192)
    if (AE192 && AE192.prototype) {
      var origAE192Init = AE192.prototype.init;
      AE192.prototype.init = function () {
        var res = origAE192Init.apply(this, arguments);
        layoutMainMenu();
        Script.runLater(10, layoutMainMenu, this.actor);
        return res;
      };

      AE192.prototype._customEvent_onActor = function () {
        if (window.__FIGHT_NOW_OPEN__) return;
        this.actor.setAnimation("ani2");
        try { Script.playSound(Script.getSound(214)); } catch (e) {}
        if (typeof window.openFightNowMenu === "function") {
          window.openFightNowMenu();
        }
      };
    }

    // 11. Main Menu Layout Preservation & Input Guard (SceneEvents_3)
    if (SE3 && SE3.prototype) {
      var origSE3Init = SE3.prototype.init;
      SE3.prototype.init = function () {
        Engine.engine.gameAttributes.h["2player"] = false;
        syncChampHud(false);
        var res = origSE3Init.apply(this, arguments);
        var cBtn = Script.getActor(1);
        var fnBtn = Script.getActor(7);
        var setBtn = Script.getActor(8);
        if (fnBtn && actorAlive(fnBtn)) {
          this._actorsList = [cBtn, fnBtn, setBtn].filter(Boolean);
        }
        layoutMainMenu();
        Script.runLater(10, layoutMainMenu, null);
        return res;
      };

      ["_event_Click", "_event_Space", "_event_Up", "_event_Down", "_event_Moved"].forEach(function (evName) {
        var origEv = SE3.prototype[evName];
        if (origEv) {
          SE3.prototype[evName] = function () {
            if (window.__FIGHT_NOW_OPEN__ || window.__CHAMP_VENUE_OPEN__) return;
            return origEv.apply(this, arguments);
          };
        }
      });
    }

    // 11b. Career Hub Scenes -> Show Champion Venue Picker button when player is Champ!
    [SE1, SE10, SE4].forEach(function (HubCls) {
      if (HubCls && HubCls.prototype && HubCls.prototype.init) {
        var origHubInit = HubCls.prototype.init;
        HubCls.prototype.init = function () {
          // Clear Exhibition & 2player flags when returning to Career hub
          Engine.engine.gameAttributes.h.Exhibition = false;
          Engine.engine.gameAttributes.h["2player"] = false;
          var res = origHubInit.apply(this, arguments);
          syncChampHud(true);
          Script.runLater(50, function () { syncChampHud(true); }, null);
          return res;
        };
      }
    });

    // Hide Champion Venue HUD when entering any fight scene + Native Font 2P Controls & P2 Get-Up Bar!
    if (SE0 && SE0.prototype && SE0.prototype.init) {
      var origSE0Init = SE0.prototype.init;
      SE0.prototype.init = function () {
        // Scene 0 is Ring (Native 2-Player mode). Preserve 2player attribute!
        syncChampHud(false);
        return origSE0Init.apply(this, arguments);
      };
    }

    if (SE11 && SE11.prototype && SE11.prototype.init) {
      var origSE11Init = SE11.prototype.init;
      SE11.prototype.init = function () {
        syncChampHud(false);
        return origSE11Init.apply(this, arguments);
      };
    }

    // Attach native-font 2P controls and P2 Get-Up bar to BOTH SceneEvents_0 (ring) and SceneEvents_11 (Exhibition)
    function attachFightDrawingHooks(targetClass) {
      if (!targetClass || !targetClass.prototype) return;
      var origDraw = targetClass.prototype._event_Drawing;
      targetClass.prototype._event_Drawing = function (g) {
        var res = origDraw ? origDraw.apply(this, arguments) : null;
        var ga = Engine.engine;
        if (ga && ga.getGameAttribute("2player") && g) {
          try {
            var font80 = Script.getFont(80);
            if (font80) g.setFont(font80);
            var p1Out = !!ga.getGameAttribute("P1out");
            var p2Out = !!ga.getGameAttribute("p2out");
            if (!p1Out && !p2Out && !ga.getGameAttribute("fightOver")) {
              // Unobtrusive native-font 2P controls tucked along the very bottom of the canvas
              g.alpha = 0.85;
              g.drawString("P1: D-JAB E-CRS Q-UP A-BLK W/S-KICK", 6, 322);
              g.drawString("P2: J-JAB U-CRS O-UP L-BLK I/K-KICK", 306, 322);
              g.alpha = 1;
            } else if (p2Out && !p1Out && state.activeRefCount && actorAlive(state.activeRefCount.actor) && !state.activeRefCount._StoppingIt) {
              // Draw native-style Get-Up Bar for Player 2 when knocked down in 2P mode!
              var barVal = Math.max(0, Math.min(200, Number(state.activeRefCount._GetUpBar || 0)));
              var bx = Script.getScreenWidth() / 2 - 100;
              var by = Script.getScreenHeight() - 45;
              g.alpha = 1;
              g.fillColor = 0x121824;
              g.fillRect(bx - 2, by - 2, 204, 20);
              g.fillColor = 0xff0c37;
              if (barVal > 0) g.fillRect(bx, by, barVal, 16);
              g.strokeColor = 0xffffff;
              g.strokeSize = 2;
              g.drawRect(bx - 2, by - 2, 204, 20);
              g.drawString("P2 MASH ENTER TO GET UP!", bx + 6, by - 16);
            } else if (p1Out && !p2Out && state.activeRefCount && actorAlive(state.activeRefCount.actor) && !state.activeRefCount._StoppingIt) {
              var bx1 = Script.getScreenWidth() / 2 - 100;
              var by1 = Script.getScreenHeight() - 45;
              g.alpha = 1;
              g.drawString("P1 MASH SPACE TO GET UP!", bx1 + 6, by1 - 16);
            }
          } catch (e) {}
        }
        return res;
      };
    }
    attachFightDrawingHooks(SE0);
    attachFightDrawingHooks(SE11);

    // 12. Career Tutorial Progression (SceneEvents_8)
    // Cleanly introduces Low Kick and High Kick after Punch & Block steps, with NO ugly black box over characters!
    if (SE8 && SE8.prototype) {
      var origSE8Init = SE8.prototype.init;
      SE8.prototype.init = function () {
        Engine.engine.gameAttributes.h["2player"] = false;
        syncChampHud(false);
        state.tutorialStep = 0;
        var res = origSE8Init.apply(this, arguments);

        // Render clean, authentic dialogue prompt card for Kicks at top-center of screen
        this.addListener(Engine.engine.whenDrawing, function (g) {
          if (Script.getCurrentSceneName() !== "Tutorial") return;
          var step = state.tutorialStep || 0;
          if (step >= 4) {
            try {
              var a9 = Script.getActor(9);
              if (a9 && a9.drawingEnabled) a9.disableActorDrawing();
              var a13 = Script.getActor(13);
              if (a13 && a13.drawingEnabled) a13.disableActorDrawing();
            } catch (e) {}

            var isMobile = !!Engine.engine.getGameAttribute("RunningOnMobile") ||
                           ("ontouchstart" in window) ||
                           (navigator.maxTouchPoints > 0) ||
                           (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

            var title = (step === 4) ? "NOW THROW A LOW KICK!" :
                        (step === 5) ? "NOW THROW A HIGH KICK!" :
                                       "TUTORIAL COMPLETE!";
            var sub = (step === 4) ? (isMobile ? "TAP [ LO KICK ] BUTTON" : "PRESS [ A ] OR [ DOWN ARROW ]") :
                      (step === 5) ? (isMobile ? "TAP [ HI KICK ] BUTTON" : "PRESS [ S ] OR [ UP ARROW ]") :
                                     (isMobile ? "TAP SCREEN TO CONTINUE" : "PRESS [ SPACE ] TO CONTINUE");

            var w = 270;
            var h = 50;
            var x = (Script.getScreenWidth() - w) / 2;
            var y = 14;

            g.alpha = 0.94;
            g.fillColor = 0x0c1c2e; // Deep authentic arcade navy
            g.fillRect(x, y, w, h);
            g.strokeColor = (step === 6) ? 0x2ecc71 : 0x00fefd; // Green complete, cyan instructions
            g.strokeSize = 2;
            g.drawRect(x, y, w, h);

            try {
              var font = Script.getFont(80);
              if (font) g.setFont(font);
            } catch (e) {}

            g.alpha = 1;
            var tw1 = (font && typeof font.getTextWidth === "function") ? font.getTextWidth(title) : 160;
            var tw2 = (font && typeof font.getTextWidth === "function") ? font.getTextWidth(sub) : 180;
            g.drawString(title, x + Math.max(6, (w - tw1) / 2), y + 8);
            g.drawString(sub, x + Math.max(6, (w - tw2) / 2), y + 27);
          }
        });

        return res;
      };

      var origK1 = SE8.prototype._event_Keyboard;
      SE8.prototype._event_Keyboard = function () {
        if (state.tutorialStep === 0) state.tutorialStep = 1;
        return origK1.apply(this, arguments);
      };
      var origK2 = SE8.prototype._event_KeyboardCopy;
      SE8.prototype._event_KeyboardCopy = function () {
        if (state.tutorialStep === 1) state.tutorialStep = 2;
        return origK2.apply(this, arguments);
      };
      var origK3 = SE8.prototype._event_Keyboard2;
      SE8.prototype._event_Keyboard2 = function () {
        if (state.tutorialStep === 2) state.tutorialStep = 3;
        return origK3.apply(this, arguments);
      };
      var origK4 = SE8.prototype._event_Keyboard3;
      SE8.prototype._event_Keyboard3 = function () {
        if (state.tutorialStep === 3) state.tutorialStep = 4;
        return origK4.apply(this, arguments);
      };
      SE8.prototype._event_KeyboardCopy2 = function (a, b) {
        if (state.tutorialStep === 3) {
          state.tutorialStep = 4;
          try {
            var a9 = Script.getActor(9);
            if (a9) a9.disableActorDrawing();
            var a13 = Script.getActor(13);
            if (a13) a13.disableActorDrawing();
          } catch (e) {}
        }
        if (state.tutorialStep >= 6) {
          try { Script.createRecycledActor(Script.getActorType(42), 0, 0, 0); } catch (e) {}
        }
      };
    }

    // 13. Keyboard Controls:
    //     1P Mode: Left/Right=Cross/Jab, X=Uppercut, Z=Block, A/Down=Low Kick, S/Up=High Kick, Space=Get Up
    //     2P Mode (comfortable symmetric single-keyboard layout):
    //       P1: D=Jab, E=Cross, Q=Uppercut, A=Block/Retreat, W=High Kick, S=Low Kick, Space=Get Up
    //       P2: J=Jab, U=Cross, O=Uppercut, L=Block/Retreat, I=High Kick, K=Low Kick, Enter=Get Up
    window.addEventListener("keydown", function (e) {
      if (!installed || window.__FIGHT_NOW_OPEN__ || window.__CHAMP_VENUE_OPEN__ || !isFightScene(Script)) return;
      var code = e.keyCode || e.which;
      var ga = Engine.engine;
      var is2P = !!ga.getGameAttribute("2player");

      // Knockdown Get-Up taps (Space for P1, Enter for P2 in 2P mode!)
      if (code === 32 && !e.repeat && ga.getGameAttribute("P1out")) {
        if (state.activeRefCount && actorAlive(state.activeRefCount.actor)) {
          e.preventDefault();
          triggerP1GetUpTap(state.activeRefCount, Script, Engine);
          return;
        }
      }
      if (is2P && code === 13 && !e.repeat && ga.getGameAttribute("p2out") && !ga.getGameAttribute("P1out")) {
        if (state.activeRefCount && actorAlive(state.activeRefCount.actor)) {
          e.preventDefault();
          triggerP2GetUpTap(state.activeRefCount, Script, Engine);
          return;
        }
      }

      if (is2P) {
        var p1 = state.p1Body;
        var p2 = state.p2Body;
        // ---- PLAYER 1 (Left Hand: D/E/Q/A/W/S) ----
        if (code === 68) { // D -> P1 Jab
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat && p1 && p1._event_Jab) p1._event_Jab(true, false);
        } else if (code === 69) { // E -> P1 Cross
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat && p1 && p1._event_Cross) p1._event_Cross(true, false);
        } else if (code === 81) { // Q -> P1 Uppercut
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat && p1 && p1._event_Uppercut) p1._event_Uppercut(true, false);
        } else if (code === 65) { // A -> P1 Block / Retreat
          e.preventDefault(); e.stopImmediatePropagation();
          state.p1BlockHeld2P = true;
          if (!e.repeat && p1 && actorAlive(p1.actor)) {
            if (ga.getGameAttribute("P1Stun") && !ga.getGameAttribute("P1out") && !ga.getGameAttribute("RoundOver")) {
              holdP1GuardUp(p1, Script, Engine);
              p1.actor.setXVelocity(-22);
              var curX1 = p1.actor.getX();
              if (curX1 > 48) p1.actor.setX(curX1 - 7);
            } else if (p1._event_Keyboard) {
              p1._event_Keyboard(true, false);
              holdP1GuardUp(p1, Script, Engine);
            }
          }
        } else if (code === 87) { // W -> P1 High Kick
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) performP1Kick("high", Script, Engine);
        } else if (code === 83) { // S -> P1 Low Kick
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) performP1Kick("low", Script, Engine);
        }
        // ---- PLAYER 2 (Right Hand: J/U/O/L/I/K) ----
        else if (code === 74) { // J -> P2 Jab
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat && p2 && p2._event_Jab) p2._event_Jab(true, false);
        } else if (code === 85) { // U -> P2 Cross (intercepted so vanilla U-block never fires!)
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat && p2 && p2._event_Cross) p2._event_Cross(true, false);
        } else if (code === 79) { // O -> P2 Uppercut
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat && p2 && p2._event_UpperCuts) p2._event_UpperCuts(true, false);
        } else if (code === 76) { // L -> P2 Block / Retreat
          e.preventDefault(); e.stopImmediatePropagation();
          state.p2BlockHeld2P = true;
          if (!e.repeat && p2 && actorAlive(p2.actor)) {
            if (ga.getGameAttribute("P2Stuned") && !ga.getGameAttribute("p2out") && !ga.getGameAttribute("RoundOver")) {
              holdP2GuardUp(p2, Script, Engine);
              p2.actor.setXVelocity(22);
              var curX2 = p2.actor.getX();
              if (curX2 < 470) p2.actor.setX(curX2 + 7);
            } else if (p2._event_Keyboard) {
              p2._event_Keyboard(true, false);
              holdP2GuardUp(p2, Script, Engine);
            }
          }
        } else if (code === 73) { // I -> P2 High Kick
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) performP2Kick("high", Script, Engine);
        } else if (code === 75) { // K -> P2 Low Kick
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) performP2Kick("low", Script, Engine);
        }
        return;
      }

      // ---- 1-PLAYER MODE CONTROLS (unchanged!) ----
      if (code === 65 || code === 40) { // 'A' or Down Arrow -> Low Kick
        e.preventDefault();
        performP1Kick("low", Script, Engine);
      } else if (code === 83 || code === 38) { // 'S' or Up Arrow -> High Kick
        e.preventDefault();
        performP1Kick("high", Script, Engine);
      } else if (code === 90 && !e.repeat) { // Tap/Spam Block ('Z') while stunned -> scoot backwards while keeping guard up!
        if (ga.getGameAttribute("P1Stun") && !ga.getGameAttribute("P1out") &&
            !ga.getGameAttribute("RoundOver") && state.p1Body && actorAlive(state.p1Body.actor)) {
          holdP1GuardUp(state.p1Body, Script, Engine);
          state.p1Body.actor.setXVelocity(-22);
          var curX = state.p1Body.actor.getX();
          if (curX > 48) {
            state.p1Body.actor.setX(curX - 7);
          }
        }
      }
    }, true);

    window.addEventListener("keyup", function (e) {
      if (!installed || !isFightScene(Script)) return;
      var ga = Engine.engine;
      if (!ga.getGameAttribute("2player")) return;
      var code = e.keyCode || e.which;
      if (code === 65) { // A released -> release P1 block
        e.stopImmediatePropagation();
        state.p1BlockHeld2P = false;
        if (state.p1Body) {
          releaseP1Guard(state.p1Body, Engine);
          if (state.p1Body._event_Keyboard2) state.p1Body._event_Keyboard2(false, true);
        }
      } else if (code === 76) { // L released -> release P2 block
        e.stopImmediatePropagation();
        state.p2BlockHeld2P = false;
        if (state.p2Body) {
          releaseP2Guard(state.p2Body, Engine);
          if (state.p2Body._event_Keyboard2) state.p2Body._event_Keyboard2(false, true);
        }
      } else if (code === 85) { // U released -> block vanilla U release handler
        e.stopImmediatePropagation();
      }
    }, true);

    console.log("[BIG SHOT MMA v8] Ready! AI Kicks Fixed, Career Damage Boosted, 2-Player Versus Mode & 5 Venues!");
  }

  // Expose Career Champion Venue setter
  window.setCareerChampVenue = function (venueId) {
    if (!VALID_VENUES[venueId]) return;
    saveChampVenue(venueId);
    try {
      var HX = window.__SB_HX__;
      var Engine = HX && HX["com.stencyl.Engine"];
      if (Engine && Engine.engine && Engine.engine.gameAttributes && Engine.engine.gameAttributes.h) {
        Engine.engine.gameAttributes.h.CareerChampVenue = venueId;
      }
    } catch (e) {}
  };

  // Expose synchronous pre-boot hook called directly inside lime.embed before the engine starts!
  window.__SB_INSTALL_MOD__ = installMod;

  if (window.__SB_HX__) {
    installMod();
  }
  var timer = setInterval(function () {
    if (window.__SB_HX__) {
      installMod();
      if (installed) clearInterval(timer);
    }
  }, 15);

  // ==================== FIGHT NOW EXHIBITION RUNNER (1P VS CPU & 2P VERSUS) ====================
  window.startCustomFight = function (p1Char, p2Char, difficulty, venue, twoPlayer) {
    var HX = window.__SB_HX__;
    if (!HX) return;
    if (!installed) installMod();
    var Engine    = HX["com.stencyl.Engine"];
    var Script    = HX["com.stencyl.behavior.Script"];
    var GameModel = HX["com.stencyl.models.GameModel"];
    if (!Engine || !Script) return;

    var is2P = !!twoPlayer;
    var diff = Number(difficulty) || 2;
    var p2MaxHp = is2P ? 75 : ((diff === 1) ? 70 : (diff === 3 ? 90 : 80));

    var ga = Engine.engine;
    ga.gameAttributes.h.Exhibition = !is2P;
    ga.gameAttributes.h.Career = false;
    ga.gameAttributes.h["2player"] = is2P;
    ga.gameAttributes.h.TableTurorialDone = true;
    if (!ga.gameAttributes.h.RankingTable) ga.gameAttributes.h.RankingTable = [];
    if (!ga.gameAttributes.h.RandomEvents) ga.gameAttributes.h.RandomEvents = [0, 0, 0, 0, 0];
    ga.gameAttributes.h.P1out = false;
    ga.gameAttributes.h.p2out = false;
    ga.gameAttributes.h.P1Stun = false;
    ga.gameAttributes.h.P2Stuned = false;
    ga.gameAttributes.h.fightOver = false;
    ga.gameAttributes.h.RoundOver = false;
    ga.gameAttributes.h.KockoutWin = false;
    ga.gameAttributes.h.canPunch = true;
    ga.gameAttributes.h.canPunch2 = true;
    ga.gameAttributes.h.Jab = false;
    ga.gameAttributes.h.Cross = false;
    ga.gameAttributes.h.UpperCutL = false;
    ga.gameAttributes.h.UppercutR = false;
    ga.gameAttributes.h.Jab2 = false;
    ga.gameAttributes.h.Cross2 = false;
    ga.gameAttributes.h.UppercutL2 = false;
    ga.gameAttributes.h.UppercutR2 = false;
    ga.gameAttributes.h.P1PunchAccum = 0;
    ga.gameAttributes.h.P2PunchAccum = 0;
    ga.gameAttributes.h.P1RoundScores = [];
    ga.gameAttributes.h.P2RoundScores = [];
    ga.gameAttributes.h.P1Score = 0;
    ga.gameAttributes.h.P2Score = 0;
    ga.gameAttributes.h.P1TotalKnockedDown = 0;
    ga.gameAttributes.h.P2TotalKnockedDown = 0;
    ga.gameAttributes.h.DontMoveUp = false;
    ga.gameAttributes.h.DontMoveDown = false;
    ga.gameAttributes.h.P1Knockdowns = 0;
    ga.gameAttributes.h.P2Knockdowns = 0;
    ga.gameAttributes.h.Round = 1;
    ga.gameAttributes.h.Timer = 60;
    ga.gameAttributes.h.Player1Character = Number(p1Char) || 1;
    ga.gameAttributes.h.player2Character = Number(p2Char) || 1;
    ga.gameAttributes.h.DifficultyLevel = diff;
    ga.gameAttributes.h.SelectedVenue = VALID_VENUES[venue] ? venue : "streetbeefs";
    ga.gameAttributes.h.P1HP = 75;
    ga.gameAttributes.h.P2HP = p2MaxHp;

    state.p1Kick = null;
    state.p2Kick = null;
    state.p1BlockHeld2P = false;
    state.p2BlockHeld2P = false;
    state.lastDropKind = "punch";
    state.activeRefCount = null;

    if (typeof window.setChampVenueHud === "function") {
      window.setChampVenueHud(false);
    }

    try { Script.playSound(Script.getSound(214)); } catch (e) {}

    try {
      var gm = (GameModel && GameModel.get) ? GameModel.get() : null;
      var targetScene = is2P ? (gm && gm.scenes && gm.scenes.h ? (gm.scenes.h[0] || gm.scenes.h[11]) : null)
                             : (gm && gm.scenes && gm.scenes.h ? (gm.scenes.h[11] || gm.scenes.h[0]) : null);
      if (targetScene) {
        var sceneId = targetScene.getID();
        var fadeOut = Script.createFadeOut(0.2, 0);
        var fadeIn  = Script.createFadeIn(0.2, 0);
        Script.switchScene(sceneId, fadeOut, fadeIn);
      }
    } catch (e) {
      console.error("Error switching to fight scene:", e);
    }
  };

  // Expose mobile kick trigger
  window.performMobileKick = function (kind) {
    var Script = HX ? HX["com.stencyl.behavior.Script"] : null;
    var Engine = HX ? HX["com.stencyl.Engine"] : null;
    if (!Script || !Engine) return;
    performP1Kick(kind, Script, Engine);
  };

  // Sync on-screen mobile kick buttons with fight state
  window.syncMobileKickControls = function (force) {
    var el = document.getElementById("mobile-kick-container");
    if (!el) return;
    var Script = HX ? HX["com.stencyl.behavior.Script"] : null;
    var Engine = HX ? HX["com.stencyl.Engine"] : null;
    var ga = Engine ? Engine.engine : null;

    var isFight = !!(Script && isFightScene(Script));
    var fightOver = !!(ga && ga.getGameAttribute("fightOver"));
    var modalOpen = !!(window.__FIGHT_NOW_OPEN__ || window.__CHAMP_VENUE_OPEN__);

    var isTouch = ("ontouchstart" in window) ||
                  (navigator.maxTouchPoints > 0) ||
                  (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
                  (ga && !!ga.getGameAttribute("RunningOnMobile")) ||
                  !!window.__SHOW_MOBILE_CONTROLS__;

    var show = !modalOpen && isFight && !fightOver && (force !== undefined ? !!force : isTouch);
    el.style.display = show ? "block" : "none";
  };

  // Keep mobile kick overlay in sync every 250ms during gameplay
  setInterval(function () {
    try {
      if (typeof window.syncMobileKickControls === "function") {
        window.syncMobileKickControls();
      }
    } catch (e) {}
  }, 250);

})();
