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

  // CRITICAL: Register Online Mode keyboard capture SYNCHRONOUSLY AT SCRIPT LOAD (BEFORE lime.embed()!).
  // Because this fires BEFORE OpenFL/Lime's own window keydown/keyup listeners, stopImmediatePropagation()
  // guarantees Lime NEVER sees Guest's raw arrow/X/Z keys and NEVER accidentally moves Player 1 on Guest's screen!
  var ONLINE_CAPTURE_KEYS = { 37: 1, 38: 1, 39: 1, 40: 1, 32: 1, 13: 1, 65: 1, 67: 1, 68: 1, 69: 1, 71: 1, 81: 1, 83: 1, 87: 1, 88: 1, 90: 1, 74: 1, 75: 1, 76: 1, 73: 1, 79: 1, 85: 1 };
  window.addEventListener("keydown", function (e) {
    if (!window.__ONLINE_FIGHT_ACTIVE__ || window.__ONLINE_HUB_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__TALE_OF_TAPE_OPEN__) return;
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    var code = e.keyCode || e.which;
    if (!ONLINE_CAPTURE_KEYS[code]) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (typeof window.BSMMA_ONLINE_LOCAL_KEY === "function") {
      window.BSMMA_ONLINE_LOCAL_KEY(code, true, !!e.repeat);
    }
  }, true);
  window.addEventListener("keyup", function (e) {
    if (!window.__ONLINE_FIGHT_ACTIVE__ || window.__ONLINE_HUB_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__TALE_OF_TAPE_OPEN__) return;
    var code = e.keyCode || e.which;
    if (!ONLINE_CAPTURE_KEYS[code]) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (typeof window.BSMMA_ONLINE_LOCAL_KEY === "function") {
      window.BSMMA_ONLINE_LOCAL_KEY(code, false, false);
    }
  }, true);

  // Dynamically populated from Big Shot MMA Studio character name edits (window.__CUSTOM_FIGHTERS__.overrides)
  var DEFAULT_P1_NAMES = {
    1: ["Jesus Sanchez"], 2: ["Francois Sanders"], 3: ["Clubber Payne"], 4: ["Marcel Leonet"],
    5: ["Jose Ramos"], 6: ["Arthur Doberstein", "Artur Doberstein"], 7: ["Carl Lewison"],
    8: ["Mikkel Nielsen"], 9: ["Joseph Kotey", "Josef Kotey"], 10: ["Roddy Savage"],
    11: ["Benny O'Connor"], 12: ["Gerard Steele"], 13: ["Ray Roberts Jr"], 14: ["Tich Wighton"],
    15: ["Frankie Herring"], 16: ["Zhang Qing"], 17: ["Ivan Senchenko"], 18: ["Akira Harada"],
    19: ["Jermain Carlo"], 20: ["Angel Sotto"], 21: ["Earnie Young"], 22: ["Ricky Cooper"]
  };
  var DEFAULT_P2_NAMES = {
    1: ["Pavol Kovac"], 2: ["Ricardo Monzon"], 3: ["Clubber Payne"], 4: ["Marcel Leonet"],
    5: ["Jose Ramos"], 6: ["Artur Doberstein", "Arthur Doberstein"], 7: ["Tony Ardizzone", "Tony Adrizzone"],
    8: ["Igor Valinsky"], 9: ["Carl Lewison"], 10: ["Billy Webber"], 11: ["Francois Sanders"],
    12: ["Kim Yo-Soo"], 13: ["Mikkel Nielsen"], 14: ["Joseph Kotey", "Josef Kotey"],
    15: ["Roddy Savage"], 16: ["Benny O'Connor"], 17: ["Gerard Steele"], 18: ["Ray Roberts Jr"],
    19: ["Jesus Sanchez"], 20: ["Frankie Herring"], 21: ["Huberto Rios"], 22: ["Darnell Toney"],
    23: ["Tich Wighton"], 24: ["Ivan Senchenko"], 25: ["Zhang Qing"], 26: ["Howard Mason"],
    27: ["Akira Harada"], 28: ["Angel Sotto"], 29: ["Jermain Carlo"], 30: ["Earnie Young"]
  };
  var FIGHTER_NAME_MAP = [];
  (function initFighterNameMap() {
    var cf = window.__CUSTOM_FIGHTERS__;
    if (!cf || !cf.overrides) return;
    var seen = Object.create(null);
    function addOverrides(sideKey, defaults) {
      var ov = cf.overrides[sideKey];
      if (!ov) return;
      Object.keys(ov).forEach(function (idKey) {
        var entry = ov[idKey];
        if (!entry || !entry.name) return;
        var newName = String(entry.name).trim();
        var origList = defaults[Number(idKey)];
        if (!newName || !origList) return;
        for (var i = 0; i < origList.length; i++) {
          var orig = origList[i];
          if (orig.toLowerCase() === newName.toLowerCase()) continue;
          var key = orig.toLowerCase();
          if (seen[key]) continue;
          seen[key] = true;
          FIGHTER_NAME_MAP.push([orig, newName]);
          FIGHTER_NAME_MAP.push([orig.toUpperCase(), newName.toUpperCase()]);
        }
      });
    }
    addOverrides("p1", DEFAULT_P1_NAMES);
    addOverrides("p2", DEFAULT_P2_NAMES);
  })();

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
    [/\bBIG SHOT BOXING\b/g, "BIG SHOT MMA"],
    [/\bBig Shot Boxing\b/g, "Big Shot MMA"],
    [/\bBOXING\b/g,          "MMA"],
    [/\bBoxing\b/g,          "MMA"],
    [/\bboxing\b/g,          "MMA"],
    [/\bBOXER\b/g,           "FIGHTER"],
    [/\bBoxer\b/g,           "Fighter"],
    [/\bboxer\b/g,           "fighter"],
    [/\bRING\b/g,            "OCTAGON"],
    [/\bRing\b/g,            "Octagon"],
    [/\bring\b/g,            "octagon"],
    [/\bBoots\b/g,           " "],
    [/\bBOOTS\b/g,           " "],
    [/\bBoot\b/g,            " "],
    [/\bBOOT\b/g,            " "]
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
        out = out.replace(w[0], w[1]);
      }
    }
    // Apply custom in-game text overrides created in Big Shot MMA Studio!
    var mo = window.__MOD_OVERRIDES__;
    if (mo && Array.isArray(mo.textSubs)) {
      for (var k = 0; k < mo.textSubs.length; k++) {
        var sub = mo.textSubs[k];
        if (sub && sub.find && typeof sub.replace === "string") {
          if (out.indexOf(sub.find) !== -1) {
            out = out.split(sub.find).join(sub.replace);
          }
        }
      }
    }
    textMapCache[str] = out;
    return out;
  }

  // ==================== 8-VENUE & CAREER CHAMPION LOGIC ====================
  var VALID_VENUES = { streetbeefs: 1, ufc: 1, whitehouse: 1, tokyo: 1, vegas: 1, pride: 1, colosseum: 1, tuf: 1 };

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
      img.src = dataUri ? dataUri : (url + "?v=11");
    } catch (e) {}
  }

  function preloadAllVenueBitmaps(BitmapData) {
    var reg = window.BSMMA_REGISTRY || {};
    var venues = reg.venues || [];
    for (var i = 0; i < venues.length; i++) {
      var v = venues[i];
      if (!v || !v.id) continue;
      if (v.refBackground) {
        var refKey = (v.id === "streetbeefs") ? "ref:sb" : ("ref:" + v.id);
        loadPngBitmap(BitmapData, refKey, "./" + v.refBackground, 600, 400);
      }
      if (v.background && v.id !== "ufc" && v.id !== "streetbeefs") {
        loadPngBitmap(BitmapData, "bg:" + v.id, "./" + v.background, 600, 256);
      }
      if (v.ring && v.id !== "ufc" && v.id !== "streetbeefs") {
        loadPngBitmap(BitmapData, "ring:" + v.id, "./" + v.ring, 600, 194);
      }
    }
    // Classic Boxing ring & glove overlays
    loadPngBitmap(BitmapData, "ring:boxing",    "./assets/venues/boxing/ring.png",             600, 194);
    loadPngBitmap(BitmapData, "glove:p1_front", "./assets/effects/boxing_glove_p1_front.png",   79,  29);
    loadPngBitmap(BitmapData, "glove:p1_back",  "./assets/effects/boxing_glove_p1_back.png",    79,  29);
    loadPngBitmap(BitmapData, "glove:p2_front", "./assets/effects/boxing_glove_p2_front.png",   79,  29);
    loadPngBitmap(BitmapData, "glove:p2_back",  "./assets/effects/boxing_glove_p2_back.png",    79,  29);
    var fx = reg.effects || {};
    var sizes = {
      "callout:headkick": [124, 50],
      "callout:lowkick": [120, 50],
      "callout:legchop": [120, 50],
      "callout:leghurt": [121, 50],
      "callout:rocked": [104, 50],
      "callout:checked": [112, 50],
      "callout:blocked": [112, 50],
      "callout:down": [100, 50],
      "callout:counter": [116, 50],
      "callout:guardbroken": [138, 50],
      "callout:takedown": [110, 50],
      "callout:sprawl": [111, 50],
      "callout:submission": [112, 50],
      "callout:scramble": [113, 50],
      "callout:tko": [98, 50],
      "callout:kicksonly": [143, 50],
      "callout:denied": [116, 50]
    };
    Object.keys(fx).forEach(function (k) {
      var sz = sizes[k] || [116, 50];
      loadPngBitmap(BitmapData, k, "./" + fx[k], sz[0], sz[1]);
    });
    // Ensure all arcadey 16-bit callouts are loaded even if registry is cached
    loadPngBitmap(BitmapData, "callout:takedown",   "./assets/effects/callout_takedown.png",   110, 50);
    loadPngBitmap(BitmapData, "callout:sprawl",     "./assets/effects/callout_sprawl.png",     111, 50);
    loadPngBitmap(BitmapData, "callout:submission", "./assets/effects/callout_submission.png", 112, 50);
    loadPngBitmap(BitmapData, "callout:scramble",   "./assets/effects/callout_scramble.png",   113, 50);
    loadPngBitmap(BitmapData, "callout:tko",        "./assets/effects/callout_tko.png",         98, 50);
    loadPngBitmap(BitmapData, "callout:kicksonly",  "./assets/effects/callout_kicksonly.png",  143, 50);
    loadPngBitmap(BitmapData, "callout:leghurt",    "./assets/effects/callout_leghurt.png",    121, 50);
    loadPngBitmap(BitmapData, "callout:denied",     "./assets/effects/callout_denied.png",     116, 50);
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
        if (typeof item.cb === "function") {
          try { item.cb(); } catch (e) {}
        } else if (venueBitmaps[loadedKey]) {
          applyBitmapToActor(item.actor, venueBitmaps[loadedKey], item.cacheKey);
        }
      } else {
        remaining.push(item);
      }
    }
    pendingSwaps = remaining;
  }

  // ==================== CUSTOM FIGHTERS & STAT OVERRIDES ENGINE ====================
  var customImageCache = Object.create(null);
  var customFrameSetCache = Object.create(null);
  var origMultiFrames = Object.create(null);

  function hexToRgb(hex) {
    if (!hex || typeof hex !== "string") return null;
    var h = hex.replace("#", "").trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return null;
    var n = parseInt(h, 16);
    if (isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function findCustomFighterById(cid) {
    var cf = window.__CUSTOM_FIGHTERS__;
    if (!cf || !Array.isArray(cf.custom)) return null;
    var idNum = Number(cid);
    for (var i = 0; i < cf.custom.length; i++) {
      if (Number(cf.custom[i].id) === idNum) return cf.custom[i];
    }
    return null;
  }

  // Canonical P2 -> P1 character identity map so renaming a fighter on P1 also renames their P2 counterpart
  var P2_TO_P1_ID = {
    3: 3, 4: 4, 5: 5, 6: 6, 9: 7, 11: 2, 13: 8, 14: 9, 15: 10, 16: 11,
    17: 12, 18: 13, 19: 1, 20: 15, 23: 14, 24: 17, 27: 18, 28: 20, 29: 19, 30: 21
  };

  function getFighterConfig(isP1, Engine) {
    try {
      var cf = window.__CUSTOM_FIGHTERS__;
      if (!cf || !Engine || !Engine.engine) return null;
      var ga = Engine.engine;
      var customId = Number(ga.getGameAttribute(isP1 ? "CustomP1Id" : "CustomP2Id") || 0);
      if (customId >= 100) {
        var c = findCustomFighterById(customId);
        if (c) return c;
      }
      var charId = Number(ga.getGameAttribute(isP1 ? "Player1Character" : "player2Character") || 1);
      var ov = cf.overrides && cf.overrides[isP1 ? "p1" : "p2"];
      if (ov && ov[String(charId)]) return ov[String(charId)];
      if (!isP1 && P2_TO_P1_ID[charId] && cf.overrides && cf.overrides.p1) {
        var linked = cf.overrides.p1[String(P2_TO_P1_ID[charId])];
        if (linked && linked.name) return { name: linked.name };
      }
    } catch (e) {}
    return null;
  }

  function loadCustomImage(url, onReady) {
    if (!url) return;
    var isData = url.indexOf("data:") === 0;
    var rel = isData ? url : (url.indexOf("./") === 0 ? url : ("./" + url.replace(/^\/+/, "")));
    var entry = customImageCache[rel];
    if (entry && entry.loaded) {
      onReady(entry.img);
      return;
    }
    if (entry) {
      entry.cbs.push(onReady);
      return;
    }
    entry = { loaded: false, img: null, cbs: [onReady] };
    customImageCache[rel] = entry;
    var img = new Image();
    img.onload = function () {
      entry.loaded = true;
      entry.img = img;
      var cbs = entry.cbs.slice();
      entry.cbs = [];
      for (var i = 0; i < cbs.length; i++) {
        try { cbs[i](img); } catch (e) {}
      }
    };
    img.onerror = function () {
      delete customImageCache[rel];
    };
    if (isData) {
      img.src = url;
    } else {
      var dataUri = window.__OFFLINE_DATA_URIS__ && window.__OFFLINE_DATA_URIS__[rel];
      img.src = dataUri ? dataUri : (rel + "?v=" + Date.now());
    }
  }

  function buildCustomFrames(BitmapData, img, numFrames, fw, fh) {
    var srcStr = img.src || "img";
    var cacheKey = (srcStr.length > 160 ? (srcStr.slice(0, 64) + ":" + srcStr.length + ":" + srcStr.slice(-96)) : srcStr) + "|" + numFrames + "|" + fw + "x" + fh;
    if (customFrameSetCache[cacheKey]) return customFrameSetCache[cacheKey];

    var frames = [];
    var iw = img.naturalWidth || img.width || fw;
    var ih = img.naturalHeight || img.height || fh;
    var canvas = document.createElement("canvas");
    canvas.width = fw;
    canvas.height = fh;
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // Detect if the uploaded PNG is already a multi-frame sprite sheet (horizontal strip or 2x2 grid)
    var cols = 1, rows = 1;
    if (numFrames > 1) {
      var targetRatio = fw / Math.max(1, fh);
      var imgRatio = iw / Math.max(1, ih);
      if (Math.abs((imgRatio / numFrames) - targetRatio) < 0.28) {
        cols = numFrames; rows = 1;
      } else if (numFrames === 4 && Math.abs(imgRatio - targetRatio) < 0.28 && iw >= fw * 1.5 && ih >= fh * 1.5) {
        cols = 2; rows = 2;
      } else if (iw >= fw * numFrames * 0.85) {
        cols = numFrames; rows = 1;
      }
    }

    var cellW = iw / cols;
    var cellH = ih / rows;
    var count = (cols * rows >= numFrames) ? numFrames : 1;

    for (var f = 0; f < count; f++) {
      ctx.clearRect(0, 0, fw, fh);
      var sx = (f % cols) * cellW;
      var sy = Math.floor(f / cols) * cellH;
      ctx.drawImage(img, sx, sy, cellW, cellH, 0, 0, fw, fh);
      var idata = ctx.getImageData(0, 0, fw, fh);
      var data = idata.data;
      var bmp = new BitmapData(fw, fh, true, 0x00000000);
      for (var y = 0; y < fh; y++) {
        var rOff = y * fw;
        for (var x = 0; x < fw; x++) {
          var idx = (rOff + x) << 2;
          var a = data[idx + 3];
          if (a > 0) bmp.setPixel32(x, y, argb(a, data[idx], data[idx + 1], data[idx + 2]));
        }
      }
      frames.push(bmp);
    }

    while (frames.length < numFrames) {
      frames.push(frames[0]);
    }
    customFrameSetCache[cacheKey] = frames;
    return frames;
  }

  var boxingCompositeCache = new WeakMap();

  function compositeGloveOntoFrame(BitmapData, baseBmp, gloveBmp, isP1) {
    if (!baseBmp || !gloveBmp) return baseBmp;
    var fw = baseBmp.width || 79;
    var fh = baseBmp.height || 29;
    var gw = gloveBmp.width || 79;
    var gh = gloveBmp.height || 29;
    var out = new BitmapData(fw, fh, true, 0x00000000);
    // Keep 100% of the fighter's real forearm (skin tone, tattoos, custom art) while clearing the old 4oz MMA fingers at the hand tip
    var clearStartX = isP1 ? Math.round(fw * 0.56) : 0;
    var clearEndX   = isP1 ? fw : Math.round(fw * 0.44);
    for (var y = 0; y < fh; y++) {
      var gy = Math.min(gh - 1, Math.floor(y * gh / fh));
      for (var x = 0; x < fw; x++) {
        var gx = Math.min(gw - 1, Math.floor(x * gw / fw));
        var gp = gloveBmp.getPixel32(gx, gy);
        var ga = (gp >>> 24) & 255;
        if (ga > 20) {
          out.setPixel32(x, y, gp);
        } else if (x < clearStartX || x >= clearEndX) {
          var bp = baseBmp.getPixel32(x, y);
          if (((bp >>> 24) & 255) > 0) out.setPixel32(x, y, bp);
        }
      }
    }
    return out;
  }

  function applyBoxingGloveOverlay(BitmapData, actor, gloveKey, isP1, baseFramesOverride) {
    if (!actor || actor.dead || actor.recycled) return;
    var anim = actor.currAnimation;
    if (!anim || !anim.model || !anim.model.frames || !anim.model.frames.length) return;
    var gloveBmp = venueBitmaps[gloveKey];
    if (!gloveBmp) {
      pendingSwaps.push({
        actor: actor,
        bitmapKey: gloveKey,
        cb: function () { applyBoxingGloveOverlay(BitmapData, actor, gloveKey, isP1, baseFramesOverride); }
      });
      return;
    }
    var targetModel = anim.model;
    var tag = "boxing:" + gloveKey + (baseFramesOverride ? ":custom" : "");
    if (targetModel.__sbCustomDirty && targetModel.__sbCustomUrl === tag) return;
    if (!targetModel.__sbOrigFrames) {
      targetModel.__sbOrigFrames = targetModel.frames.slice();
    }
    var srcFrames = baseFramesOverride || targetModel.__sbOrigFrames || targetModel.frames;
    var compFrames = [];
    for (var i = 0; i < srcFrames.length; i++) {
      var bf = srcFrames[i];
      var cMap = boxingCompositeCache.get(bf);
      if (!cMap) {
        cMap = Object.create(null);
        boxingCompositeCache.set(bf, cMap);
      }
      if (!cMap[gloveKey]) {
        cMap[gloveKey] = compositeGloveOntoFrame(BitmapData, bf, gloveBmp, isP1);
      }
      compFrames.push(cMap[gloveKey]);
    }
    targetModel.__sbCustomDirty = true;
    targetModel.__sbCustomUrl = tag;
    for (var j = 0; j < compFrames.length && j < targetModel.frames.length; j++) {
      targetModel.frames[j] = compFrames[j];
      if (anim.frames && j < anim.frames.length) anim.frames[j] = compFrames[j];
    }
    var curIdx = Math.max(0, Math.min(compFrames.length - 1, anim.currFrame | 0));
    if (typeof anim.set_bitmapData === "function" && compFrames[curIdx]) {
      anim.set_bitmapData(compFrames[curIdx]);
    }
  }

  function applyCustomPartToActor(BitmapData, actor, url, verifyCustomFn, onAppliedFn) {
    if (!actor || actor.dead || actor.recycled) return;
    var anim = actor.currAnimation;
    if (!anim || !anim.model || !anim.model.frames || !anim.model.frames.length) return;
    var targetModel = anim.model;

    if (!url) {
      // ONLY restore if this exact animation model was previously mutated by a custom fighter!
      if (targetModel.__sbCustomDirty && targetModel.__sbOrigFrames) {
        var orig = targetModel.__sbOrigFrames;
        for (var r = 0; r < orig.length && r < targetModel.frames.length; r++) {
          targetModel.frames[r] = orig[r];
          if (anim.frames && r < anim.frames.length) anim.frames[r] = orig[r];
        }
        var fIdx0 = Math.max(0, Math.min(orig.length - 1, anim.currFrame | 0));
        if (typeof anim.set_bitmapData === "function" && orig[fIdx0]) anim.set_bitmapData(orig[fIdx0]);
        targetModel.__sbCustomDirty = false;
        targetModel.__sbCustomUrl = null;
      }
      return;
    }

    // Short-circuit: avoid re-applying 60fps when already swapped to this exact custom URL!
    if (targetModel.__sbCustomDirty && targetModel.__sbCustomUrl === url) return;

    if (!targetModel.__sbOrigFrames) {
      targetModel.__sbOrigFrames = targetModel.frames.slice();
    }

    var orig0 = targetModel.__sbOrigFrames[0];
    var fw = orig0 ? orig0.width : 64;
    var fh = orig0 ? orig0.height : 64;
    var numFrames = targetModel.__sbOrigFrames.length;

    loadCustomImage(url, function (img) {
      if (!actor || actor.dead || actor.recycled) return;
      if (verifyCustomFn && !verifyCustomFn()) return;
      var curAnim = actor.currAnimation;
      if (!curAnim || curAnim.model !== targetModel || !curAnim.model.frames) return;
      var frames = buildCustomFrames(BitmapData, img, numFrames, fw, fh);
      targetModel.__sbCustomDirty = true;
      targetModel.__sbCustomUrl = url;
      for (var i = 0; i < frames.length && i < targetModel.frames.length; i++) {
        targetModel.frames[i] = frames[i];
        if (curAnim.frames && i < curAnim.frames.length) curAnim.frames[i] = frames[i];
      }
      var curIdx = Math.max(0, Math.min(frames.length - 1, curAnim.currFrame | 0));
      if (typeof curAnim.set_bitmapData === "function" && frames[curIdx]) {
        curAnim.set_bitmapData(frames[curIdx]);
      }
      if (typeof onAppliedFn === "function") {
        try { onAppliedFn(frames); } catch (e) {}
      }
    });
  }

  // ==================== ENGINE v2 AUTHENTIC-LEG KICK RENDERER (UNDER SHORTS!) ====================
  var USE_PROCEDURAL_KICK_OVERLAY = true;
  var v2KickLimbsCache = Object.create(null);
  var v2KickBmpCache = Object.create(null);
  var v2KickCanvas = null, v2KickCtx = null;
  var V2_KICK_W = 280, V2_KICK_H = 260;

  function findRegistryFighterByChar(isP1, charIdx) {
    var list = (window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.fighters)) ? window.BSMMA_REGISTRY.fighters : [];
    var num = Number(charIdx);
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (isP1 && Number(f.p1EngineId) === num) return f;
      if (!isP1 && Number(f.p2EngineId) === num) return f;
    }
    return list[0] || null;
  }

  function ensureV2KickLimbs(isP1, charIdx) {
    var key = (isP1 ? "P1:" : "P2:") + charIdx;
    var entry = v2KickLimbsCache[key];
    if (entry) return entry.limbs;
    entry = { loading: true, limbs: null };
    v2KickLimbsCache[key] = entry;
    var f = findRegistryFighterByChar(isP1, charIdx);
    if (f && window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.loadFighterLimbs === "function") {
      window.BSMMA_RENDERER.loadFighterLimbs(f, isP1, function (limbs) {
        entry.loading = false;
        entry.limbs = limbs;
      });
    }
    return null;
  }

  function sampleV2KickPose(kind, kick) {
    var E = window.BSMMA_ENGINE;
    if (!E || !E.animator || !E.animations) return null;
    var clipId = (kind === "high") ? "high_kick" : "low_kick";
    var clip = E.animations.clips[clipId];
    if (!clip) return null;
    var dur = (kick && kick.durMs) ? kick.durMs : (kind === "high" ? 365 : 285);
    var elapsed = (kick && kick.startMs) ? Math.max(0, Date.now() - kick.startMs) : 0;
    var prog = Math.max(0, Math.min(1, elapsed / Math.max(1, dur)));
    var t = prog * clip.frames;
    return { pose: E.animator.sampleClip(clipId, t), prog: prog, step: Math.min(11, Math.floor(prog * 12)) };
  }

  function getV2KickFrameBitmap(BitmapData, isP1, charIdx, kind, kick) {
    var limbs = ensureV2KickLimbs(isP1, charIdx);
    if (!limbs || !limbs.torso || !limbs.back_shin) return null;
    var E = window.BSMMA_ENGINE;
    if (!E || !E.rig || !E.animator) return null;

    var sampled = sampleV2KickPose(kind, kick);
    if (!sampled) return null;
    var step = sampled.step;
    var cacheKey = (isP1 ? "P1:" : "P2:") + charIdx + ":" + kind + ":" + step;
    if (v2KickBmpCache[cacheKey]) return v2KickBmpCache[cacheKey];

    if (!v2KickCanvas) {
      v2KickCanvas = document.createElement("canvas");
      v2KickCanvas.width = V2_KICK_W;
      v2KickCanvas.height = V2_KICK_H;
      v2KickCtx = v2KickCanvas.getContext("2d");
    }
    var ctx = v2KickCtx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, V2_KICK_W, V2_KICK_H);

    var ox = 90;
    var oy = 78;
    var dir = isP1 ? 1 : -1;
    var layout = isP1 ? E.rig.layout.right : E.rig.layout.left;
    var stance = E.rig.stances.orthodox;
    var pose = sampled.pose;
    var offs = limbs.offs || {};
    var clipDef = E.animations && E.animations.clips && E.animations.clips[(kind === "high") ? "high_kick" : "low_kick"];
    var order = (clipDef && Array.isArray(clipDef.drawOrder) && clipDef.drawOrder.length) ? clipDef.drawOrder : E.rig.drawOrder;

    function getOff(k) {
      var o = offs[k] || {};
      return { dx: (Number(o.dx) || 0) * dir, dy: Number(o.dy) || 0, sc: Math.max(0.5, Math.min(1.6, Number(o.scale || 1))) };
    }
    function isOk(im) {
      if (!im) return false;
      var lw = im.naturalWidth || im.width || 0, lh = im.naturalHeight || im.height || 0;
      if (!lw || !lh) return false;
      if (im.tagName === "IMG" && !im.complete) return false;
      return true;
    }
    function drawL(im, px, py, ax, ay, deg, scX, scY) {
      if (!isOk(im)) return;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((deg || 0) * Math.PI / 180);
      if ((scX && scX !== 1) || (scY && scY !== 1)) ctx.scale(scX || 1, scY || 1);
      ctx.drawImage(im, -ax, -ay);
      ctx.restore();
    }

    var tw = limbs.torso.naturalWidth || limbs.torso.width || 100;
    var th = limbs.torso.naturalHeight || limbs.torso.height || 150;
    var hipX = ox + tw * 0.5 + (pose["root.x"] || 0) * dir;
    var hipY = oy + th * 0.78 + (pose["root.y"] || 0);
    var tx = -tw * 0.5, ty = -th * 0.78;
    var bSx = Math.max(0.75, Math.min(1.35, Number((limbs.bScale && limbs.bScale.x) || 1)));
    var bSy = Math.max(0.75, Math.min(1.35, Number((limbs.bScale && limbs.bScale.y) || 1)));

    // Match Big Shot MMA Studio 1:1: body lean applies torso at 0.35x (exact same formula as studio_ui.html!)
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.scale(bSx, bSy);
    ctx.rotate(((pose["root.rot"] || 0) + (pose.torso || 0) * 0.35) * dir * Math.PI / 180);

    for (var oi = 0; oi < order.length; oi++) {
      var part = order[oi];
      if (part === "rear_leg" || part === "lead_leg") {
        var L = layout[part], setL = stance[part], sKey = setL + "_shin", lo = getOff(sKey);
        drawL(limbs[sKey], tx + L.pivot[0] + lo.dx + (pose[part + ".x"] || 0) * dir, ty + L.pivot[1] + lo.dy + (pose[part + ".y"] || 0),
          L.anchor[0], L.anchor[1], (pose[part + ".rot"] || 0) * dir, lo.sc, lo.sc * (L.baseLen || 1) * (pose[part + ".len"] || 1));
      } else if (part === "lead_arm" || part === "rear_arm") {
        var LA = layout[part], setA = stance[part], uKey = setA + "_upper_arm", fKey = setA + "_forearm";
        var uo = getOff(uKey), fo = getOff(fKey);
        var dUp = (pose[part + ".up"] || 0) * dir, dFo = (pose[part + ".fo"] || 0) * dir;
        var rad = (dUp * Math.PI) / 180;
        var shX = tx + LA.shoulder[0] + uo.dx, shY = ty + LA.shoulder[1] + uo.dy;
        var elbX = shX + (LA.elbow[0] * Math.cos(rad) - LA.elbow[1] * Math.sin(rad));
        var elbY = shY + (LA.elbow[0] * Math.sin(rad) + LA.elbow[1] * Math.cos(rad));
        drawL(limbs[uKey], shX, shY, LA.upAnchor[0], LA.upAnchor[1], LA.upRest + dUp, uo.sc, uo.sc);
        drawL(limbs[fKey], elbX, elbY, LA.foAnchor[0], LA.foAnchor[1], LA.foRest + dUp + dFo, fo.sc, fo.sc);
      } else if (part === "torso") {
        var to = getOff("torso");
        ctx.drawImage(limbs.torso, tx + to.dx, ty + to.dy);
      } else if (part === "head") {
        var hImg = limbs.headClean || limbs.head;
        if (isOk(hImg)) {
          var hw = hImg.naturalWidth || hImg.width || 48, hh = hImg.naturalHeight || hImg.height || 48;
          var ho = getOff("head"), HB = layout.head;
          drawL(hImg, tx + HB.base[0] + hw * HB.anchorFrac[0] + ho.dx, ty + HB.base[1] + hh * HB.anchorFrac[1] + ho.dy,
            hw * HB.anchorFrac[0], hh * HB.anchorFrac[1], (pose.head || 0) * dir, ho.sc, ho.sc);
        }
      }
    }
    ctx.restore();

    var idata = ctx.getImageData(0, 0, V2_KICK_W, V2_KICK_H).data;
    var u32 = new Uint32Array(idata.buffer);
    var bmp = new BitmapData(V2_KICK_W, V2_KICK_H, true, 0x00000000);
    for (var y = 0; y < V2_KICK_H; y++) {
      var rOff = y * V2_KICK_W;
      for (var x = 0; x < V2_KICK_W; x++) {
        var pxIdx = rOff + x;
        if (u32[pxIdx] === 0) continue;
        var idx = pxIdx << 2;
        var a = idata[idx + 3];
        if (a > 0) bmp.setPixel32(x, y, argb(a, idata[idx], idata[idx + 1], idata[idx + 2]));
      }
    }
    var out = { bmp: bmp, ox: ox, oy: oy };
    v2KickBmpCache[cacheKey] = out;
    return out;
  }

  // ==================== 16-BIT PIXEL-ART UFC 5 BROADCAST HUD RENDERER ====================
  var HUD_FONT_5X7 = {
    "A": ["01110","10001","10001","11111","10001","10001","10001"],
    "B": ["11110","10001","10001","11110","10001","10001","11110"],
    "C": ["01111","10000","10000","10000","10000","10000","01111"],
    "D": ["11110","10001","10001","10001","10001","10001","11110"],
    "E": ["11111","10000","10000","11110","10000","10000","11111"],
    "F": ["11111","10000","10000","11110","10000","10000","10000"],
    "G": ["01111","10000","10000","10111","10001","10001","01110"],
    "H": ["10001","10001","10001","11111","10001","10001","10001"],
    "I": ["11111","00100","00100","00100","00100","00100","11111"],
    "J": ["00111","00010","00010","00010","10010","10010","01100"],
    "K": ["10001","10010","10100","11000","10100","10010","10001"],
    "L": ["10000","10000","10000","10000","10000","10000","11111"],
    "M": ["10001","11011","10101","10101","10001","10001","10001"],
    "N": ["10001","11001","10101","10011","10001","10001","10001"],
    "O": ["01110","10001","10001","10001","10001","10001","01110"],
    "P": ["11110","10001","10001","11110","10000","10000","10000"],
    "Q": ["01110","10001","10001","10001","10101","10010","01101"],
    "R": ["11110","10001","10001","11110","10100","10010","10001"],
    "S": ["01111","10000","10000","01110","00001","00001","11110"],
    "T": ["11111","00100","00100","00100","00100","00100","00100"],
    "U": ["10001","10001","10001","10001","10001","10001","01110"],
    "V": ["10001","10001","10001","10001","10001","01010","00100"],
    "W": ["10001","10001","10001","10101","10101","11011","10001"],
    "X": ["10001","10001","01010","00100","01010","10001","10001"],
    "Y": ["10001","10001","01010","00100","00100","00100","00100"],
    "Z": ["11111","00001","00010","00100","01000","10000","11111"],
    "0": ["01110","10011","10101","10101","11001","10001","01110"],
    "1": ["00100","01100","00100","00100","00100","00100","01110"],
    "2": ["01110","10001","00001","00110","01000","10000","11111"],
    "3": ["11110","00001","00001","01110","00001","00001","11110"],
    "4": ["00010","00110","01010","10010","11111","00010","00010"],
    "5": ["11111","10000","11110","00001","00001","10001","01110"],
    "6": ["01110","10000","11110","10001","10001","10001","01110"],
    "7": ["11111","00001","00010","00100","01000","01000","01000"],
    "8": ["01110","10001","10001","01110","10001","10001","01110"],
    "9": ["01110","10001","10001","01111","00001","00010","01100"],
    ":": ["00","00","11","00","11","00","00"],
    "/": ["00001","00010","00010","00100","01000","01000","10000"],
    "-": ["0000","0000","0000","1111","0000","0000","0000"],
    ".": ["00","00","00","00","00","11","11"],
    "'": ["11","11","00","00","00","00","00"],
    "!": ["11","11","11","11","11","00","11"],
    " ": ["000","000","000","000","000","000","000"]
  };

  var hudTextCache = Object.create(null);
  var hudTextCacheCount = 0;

  function getHudTextBitmap(BitmapData, text, rgbHex, scale, outlineHex) {
    var str = String(text || "").toUpperCase();
    var sc = Math.max(1, scale | 0);
    var outHex = (outlineHex === undefined) ? 0x000000 : outlineHex;
    var key = str + "|" + rgbHex + "|" + sc + "|" + outHex;
    if (hudTextCache[key]) return hudTextCache[key];
    if (hudTextCacheCount > 180) {
      hudTextCache = Object.create(null);
      hudTextCacheCount = 0;
    }

    var spacing = 1;
    var rawW = 0;
    for (var i = 0; i < str.length; i++) {
      var gl = HUD_FONT_5X7[str[i]] || HUD_FONT_5X7[" "];
      rawW += gl[0].length + (i < str.length - 1 ? spacing : 0);
    }
    var pad = (outHex !== null) ? 1 : 0;
    var W = Math.max(1, rawW * sc + pad * 2);
    var H = 7 * sc + pad * 2;
    var bmp = new BitmapData(W, H, true, 0);

    var fgCol = argb(255, (rgbHex >> 16) & 255, (rgbHex >> 8) & 255, rgbHex & 255);
    var olCol = (outHex !== null) ? argb(255, (outHex >> 16) & 255, (outHex >> 8) & 255, outHex & 255) : 0;

    // Pass 1: 1px crisp pixel outline (4-way + bottom-right drop shadow)
    if (outHex !== null) {
      var cx1 = 0;
      for (var i1 = 0; i1 < str.length; i1++) {
        var g1 = HUD_FONT_5X7[str[i1]] || HUD_FONT_5X7[" "];
        for (var gy = 0; gy < 7; gy++) {
          var row = g1[gy];
          for (var gx = 0; gx < row.length; gx++) {
            if (row[gx] === "1") {
              var bx = pad + (cx1 + gx) * sc;
              var by = pad + gy * sc;
              for (var sy = 0; sy < sc; sy++) {
                for (var sx = 0; sx < sc; sx++) {
                  var px = bx + sx, py = by + sy;
                  if (px - 1 >= 0) bmp.setPixel32(px - 1, py, olCol);
                  if (px + 1 < W)  bmp.setPixel32(px + 1, py, olCol);
                  if (py - 1 >= 0) bmp.setPixel32(px, py - 1, olCol);
                  if (py + 1 < H)  bmp.setPixel32(px, py + 1, olCol);
                  if (px + 1 < W && py + 1 < H) bmp.setPixel32(px + 1, py + 1, olCol);
                }
              }
            }
          }
        }
        cx1 += g1[0].length + spacing;
      }
    }

    // Pass 2: crisp foreground glyph pixels
    var cx2 = 0;
    for (var i2 = 0; i2 < str.length; i2++) {
      var g2 = HUD_FONT_5X7[str[i2]] || HUD_FONT_5X7[" "];
      for (var gy2 = 0; gy2 < 7; gy2++) {
        var row2 = g2[gy2];
        for (var gx2 = 0; gx2 < row2.length; gx2++) {
          if (row2[gx2] === "1") {
            var bx2 = pad + (cx2 + gx2) * sc;
            var by2 = pad + gy2 * sc;
            for (var sy2 = 0; sy2 < sc; sy2++) {
              for (var sx2 = 0; sx2 < sc; sx2++) {
                bmp.setPixel32(bx2 + sx2, by2 + sy2, fgCol);
              }
            }
          }
        }
      }
      cx2 += g2[0].length + spacing;
    }

    hudTextCache[key] = bmp;
    hudTextCacheCount++;
    return bmp;
  }

  function getPillRowInset(rowIdx, h, r) {
    var d = Math.min(rowIdx, h - 1 - rowIdx);
    if (r >= 5) {
      if (d === 0) return 4;
      if (d === 1) return 2;
      if (d === 2) return 1;
      if (d === 3) return 1;
      return 0;
    }
    if (r >= 3) {
      if (d === 0) return 2;
      if (d === 1) return 1;
      return 0;
    }
    if (r >= 2) {
      return d === 0 ? 1 : 0;
    }
    return 0;
  }

  // Live camera shake offset applied when drawing on Stencyl's non-shaking hudLayer (SE0/SE11)
  // so Clock, Kick Stamina, Guard Bar, Combo Pill, 10s Badge & Chyron shake in 1:1 lockstep with Health Bars!
  var hudShakeX = 0;
  var hudShakeY = 0;

  // Draws a true 16-bit integer-stepped rounded pill with 1px black border, inner bevel rim, and dark trough
  function drawPixelPillShell(g, x, y, w, h, r, bgCol, borderCol, rimCol) {
    g.drawActor = false;
    g.actor = null;
    g.x = hudShakeX;
    g.y = hudShakeY;
    g.alpha = 1;
    g.strokeSize = 0;

    // Outer 1px black pixel silhouette
    g.fillColor = borderCol;
    for (var row = 0; row < h; row++) {
      var ins = getPillRowInset(row, h, r);
      g.fillRect(x + ins, y + row, Math.max(0, w - ins * 2), 1);
    }

    // Inner 1px metallic rim (inset by 1px vertically & horizontally)
    if (rimCol !== null && h > 4 && w > 4) {
      g.fillColor = rimCol;
      var ih = h - 2;
      var ir = Math.max(1, r - 1);
      for (var r2 = 0; r2 < ih; r2++) {
        var ins2 = getPillRowInset(r2, ih, ir);
        g.fillRect(x + 1 + ins2, y + 1 + r2, Math.max(0, w - 2 - ins2 * 2), 1);
      }
    }

    // Deep obsidian trough (inset by 2px)
    var pad = (rimCol !== null) ? 2 : 1;
    if (h > pad * 2 && w > pad * 2) {
      g.fillColor = bgCol;
      var th = h - pad * 2;
      var tr = Math.max(1, r - pad);
      for (var r3 = 0; r3 < th; r3++) {
        var ins3 = getPillRowInset(r3, th, tr);
        g.fillRect(x + pad + ins3, y + pad + r3, Math.max(0, w - pad * 2 - ins3 * 2), 1);
      }
    }
  }

  // Draws a rounded health fill strictly clipped to the pill's stepped interior rows!
  function drawPixelPillFill(g, x, y, w, h, r, pad, fillLeft, fillRight, hiCol, midCol, loCol) {
    var th = h - pad * 2;
    var tr = Math.max(1, r - pad);
    var minX = x + pad;
    var maxX = x + w - pad;
    var fl = Math.max(minX, Math.round(fillLeft));
    var fr = Math.min(maxX, Math.round(fillRight));
    if (fr <= fl) return;

    g.drawActor = false;
    g.actor = null;
    g.x = hudShakeX;
    g.y = hudShakeY;
    g.alpha = 1;
    g.strokeSize = 0;

    for (var row = 0; row < th; row++) {
      var ins = getPillRowInset(row, th, tr);
      var rowL = Math.max(fl, minX + ins);
      var rowR = Math.min(fr, maxX - ins);
      if (rowR <= rowL) continue;
      if (row <= 1) g.fillColor = hiCol;
      else if (row >= th - 2) g.fillColor = loCol;
      else g.fillColor = midCol;
      g.fillRect(rowL, y + pad + row, rowR - rowL, 1);
    }
  }

  function getDisplayFighterName(isP1, Engine) {
    try {
      if (!isP1) {
        if (window.__GRAND_PRIX_FIGHT__ && window.__GRAND_PRIX_FIGHT__.oppName) {
          return String(window.__GRAND_PRIX_FIGHT__.oppName).toUpperCase();
        }
        if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.oppName) {
          return String(window.__EXTRA_MODE_FIGHT__.oppName).toUpperCase();
        }
        if (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.bout && window.__STORY_FIGHT_ACTIVE__.bout.oppName) {
          return String(window.__STORY_FIGHT_ACTIVE__.bout.oppName).toUpperCase();
        }
      }
      var ga = Engine && Engine.engine;
      var customId = ga ? Number(ga.getGameAttribute(isP1 ? "CustomP1Id" : "CustomP2Id") || 0) : 0;
      if (customId >= 900) {
        var cafCfg = getFighterConfig(isP1, Engine);
        if (cafCfg && cafCfg.name) return String(cafCfg.name).toUpperCase();
      }
      // Always read live fighter names from window.BSMMA_REGISTRY.fighters (updated by Big Shot MMA Studio!)
      if (ga && window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.fighters)) {
        var regCid = Number(ga.getGameAttribute(isP1 ? "Player1Character" : "player2Character") || 1);
        var regList = window.BSMMA_REGISTRY.fighters;
        for (var ri = 0; ri < regList.length; ri++) {
          var rf = regList[ri];
          if (rf && (isP1 ? Number(rf.p1EngineId) === regCid : Number(rf.p2EngineId) === regCid)) {
            if (rf.name) return String(rf.name).toUpperCase();
          }
        }
      }
      var cfg = getFighterConfig(isP1, Engine);
      if (cfg && cfg.name) return String(cfg.name).toUpperCase();
      if (ga) {
        var cid = Number(ga.getGameAttribute(isP1 ? "Player1Character" : "player2Character") || 1);
        var table = isP1 ? DEFAULT_P1_NAMES : DEFAULT_P2_NAMES;
        if (table[cid] && table[cid][0]) return String(table[cid][0]).toUpperCase();
      }
    } catch (e) {}
    return isP1 ? "PLAYER 1" : "OPPONENT";
  }

  function drawUfcHealthBar(g, BitmapData, opts) {
    var x = opts.x, y = opts.y, w = opts.w, h = opts.h;
    var alignRight = !!opts.alignRight;
    var pct = Math.max(0, Math.min(1, opts.pct));
    var capPct = (typeof opts.capPct === "number") ? Math.max(0, Math.min(1, opts.capPct)) : 1;
    var cornerCol = alignRight ? 0x2563eb : 0xe11d38; // Red Corner (P1) vs Blue Corner (P2)
    var cornerHi  = alignRight ? 0x60a5fa : 0xff4d6d;
    var cornerLo  = alignRight ? 0x1d4ed8 : 0x9f1239;

    // 1. 16-bit rounded broadcast capsule
    drawPixelPillShell(g, x, y, w, h, 5, 0x0b101a, 0x000000, 0x5b677a);

    // 2. Inner bar region (leaving a crisp 7px UFC corner tape pip on the outer edge!)
    var pad = 2;
    var pipW = 7;
    var innerL = alignRight ? (x + pad) : (x + pad + pipW + 1);
    var innerR = alignRight ? (x + w - pad - pipW - 1) : (x + w - pad);
    var innerW = Math.max(1, innerR - innerL);

    // Corner tape pip (Red for P1 left, Blue for P2 right)
    if (!alignRight) {
      drawPixelPillFill(g, x, y, w, h, 5, pad, x + pad, x + pad + pipW, cornerHi, cornerCol, cornerLo);
    } else {
      drawPixelPillFill(g, x, y, w, h, 5, pad, x + w - pad - pipW, x + w - pad, cornerHi, cornerCol, cornerLo);
    }

    // 3. Health fill with UFC 5 dynamic color states (Green -> Amber -> Critical Pulsing Red)
    var hiCol, midCol, loCol;
    if (pct > 0.50) {
      hiCol = 0x5eead4; midCol = 0x22c55e; loCol = 0x15803d;
    } else if (pct > 0.25) {
      hiCol = 0xfef08a; midCol = 0xf59e0b; loCol = 0xb45309;
    } else {
      var pulse = (Math.floor(Date.now() / 160) % 2 === 0);
      hiCol = pulse ? 0xfca5a5 : 0xf87171;
      midCol = pulse ? 0xff2947 : 0xdc2626;
      loCol = 0x7f1d1d;
    }

    var fillW = Math.round(innerW * pct);
    // Smooth UFC 5 trailing damage ghost bar (white/crimson drain behind current HP!)
    var trailPct = (typeof opts.trailPct === "number") ? Math.max(pct, Math.min(1, opts.trailPct)) : pct;
    var trailW = Math.round(innerW * trailPct);
    if (trailW > fillW + 1) {
      if (!alignRight) {
        drawPixelPillFill(g, x, y, w, h, 5, pad, innerL + fillW, innerL + trailW, 0xffffff, 0xfca5a5, 0xef4444);
      } else {
        drawPixelPillFill(g, x, y, w, h, 5, pad, innerR - trailW, innerR - fillW, 0xffffff, 0xfca5a5, 0xef4444);
      }
    }
    if (fillW > 0) {
      if (!alignRight) {
        drawPixelPillFill(g, x, y, w, h, 5, pad, innerL, innerL + fillW, hiCol, midCol, loCol);
      } else {
        drawPixelPillFill(g, x, y, w, h, 5, pad, innerR - fillW, innerR, hiCol, midCol, loCol);
      }
    }

    // 4. Grand Prix fatigue wear-cap locked zone (if P1 max HP is reduced below base max)
    if (!alignRight && capPct < 0.999) {
      var capX = innerL + Math.round(innerW * capPct);
      drawPixelPillFill(g, x, y, w, h, 5, pad, capX, innerR, 0x5a1020, 0x3b0814, 0x24040c);
      g.fillColor = 0xff2947;
      g.fillRect(capX, y + pad + 1, 2, h - pad * 2 - 2);
    }

    // 5. Fighter Name INSIDE the rounded health bar (crisp 16-bit outlined pixel text!)
    if (BitmapData && opts.name) {
      var nm = String(opts.name).trim();
      if (nm.length > 26) nm = nm.slice(0, 26);
      var txtBmp = getHudTextBitmap(BitmapData, nm, 0xffffff, 1, 0x000000);
      if (txtBmp) {
        var tx = alignRight ? (innerR - txtBmp.width - 5) : (innerL + 5);
        var ty = Math.round(y + (h - txtBmp.height) / 2);
        g.alpha = 1;
        g.drawImage(txtBmp, tx, ty, 0);
      }
    }
  }

  function drawUfcMiniPill(g, BitmapData, x, y, w, h, pct, alignRight, hiCol, midCol, loCol, labelText, labelCol) {
    drawPixelPillShell(g, x, y, w, h, 3, 0x0b101a, 0x000000, 0x475569);
    var pad = 2;
    var innerW = Math.max(1, w - pad * 2);
    var fillW = Math.round(innerW * Math.max(0, Math.min(1, pct)));
    if (fillW > 0) {
      if (!alignRight) {
        drawPixelPillFill(g, x, y, w, h, 3, pad, x + pad, x + pad + fillW, hiCol, midCol, loCol);
      } else {
        drawPixelPillFill(g, x, y, w, h, 3, pad, x + w - pad - fillW, x + w - pad, hiCol, midCol, loCol);
      }
    }
    if (BitmapData && labelText) {
      var lb = getHudTextBitmap(BitmapData, labelText, labelCol || 0xffffff, 1, 0x000000);
      if (lb) {
        g.alpha = 1;
        g.drawImage(lb, Math.round(x + (w - lb.width) / 2), Math.round(y + (h - lb.height) / 2), 0);
      }
    }
  }

  // Cached 100%-opaque, 3px black-stroked Knockdown Counter bitmap using native Font(140)!
  var refCountBmpCache = Object.create(null);
  function getOutlinedRefCountBitmap(BitmapData, Script, countStr) {
    var key = String(countStr || "");
    if (refCountBmpCache[key]) return refCountBmpCache[key];
    try {
      var fObj = Script.getFont(140);
      if (fObj && fObj.font && typeof fObj.font.renderToImg === "function") {
        var tw = Math.ceil(fObj.font.getTextWidth(key, 1) || 0);
        var th = Math.ceil(fObj.font.getFontHeight() || 0);
        if (tw > 0 && th > 0) {
          var tmp = new BitmapData(tw, th, true, 0x00000000);
          fObj.font.renderToImg(tmp, key, 0, 1.0, 0, 0, 1, 0, false);
          var pad = 3;
          var ow = tw + pad * 2;
          var oh = th + pad * 2;
          var out = new BitmapData(ow, oh, true, 0x00000000);
          // Pass 1: crisp 3px solid black pixel stroke
          for (var y = 0; y < th; y++) {
            for (var x = 0; x < tw; x++) {
              var p = tmp.getPixel32(x, y);
              if (((p >>> 24) & 255) > 35) {
                for (var dy = -pad; dy <= pad; dy++) {
                  for (var dx = -pad; dx <= pad; dx++) {
                    if (dx * dx + dy * dy <= pad * pad + 1) {
                      out.setPixel32(x + pad + dx, y + pad + dy, 0xff000000);
                    }
                  }
                }
              }
            }
          }
          // Pass 2: 100% solid opaque glyph fill on top (zero transparency!)
          for (var y2 = 0; y2 < th; y2++) {
            for (var x2 = 0; x2 < tw; x2++) {
              var p2 = tmp.getPixel32(x2, y2);
              if (((p2 >>> 24) & 255) > 35) {
                out.setPixel32(x2 + pad, y2 + pad, (0xff000000 | (p2 & 0x00ffffff)) >>> 0);
              }
            }
          }
          refCountBmpCache[key] = out;
          return out;
        }
      }
    } catch (e) {}
    return getHudTextBitmap(BitmapData, key, 0xffffff, 5, 0x000000);
  }

  function drawUfcCapsuleBar(g, BitmapData, sw, sh, pct, isP2, promptStr) {
    if (!BitmapData) return;
    pct = Math.max(0, Math.min(1, Number(pct) || 0));
    var w = 248;
    var h = 23;
    var x = Math.round((sw - w) / 2);
    var y = sh - 46;
    var cornerCol = isP2 ? 0x2563eb : 0xe11d38;
    var cornerHi  = isP2 ? 0x60a5fa : 0xff4d6d;
    var cornerLo  = isP2 ? 0x1d4ed8 : 0x9f1239;

    // 1. Exact same 16-bit rounded dark broadcast capsule as Health Bars!
    drawPixelPillShell(g, x, y, w, h, 5, 0x0b101a, 0x000000, 0x5b677a);

    var pad = 2;
    var pipW = 8;
    var innerL = x + pad + pipW + 1;
    var innerR = x + w - pad;
    var innerW = Math.max(1, innerR - innerL);

    // Corner tape pip (Red for P1, Blue for P2)
    drawPixelPillFill(g, x, y, w, h, 5, pad, x + pad, x + pad + pipW, cornerHi, cornerCol, cornerLo);

    // 2. Dynamic progress fill (Pulsing Crimson -> Amber -> Bright Emerald as you near 100%!)
    var hiCol, midCol, loCol;
    if (pct >= 0.70) {
      hiCol = 0x5eead4; midCol = 0x22c55e; loCol = 0x15803d;
    } else if (pct >= 0.35) {
      hiCol = 0xfef08a; midCol = 0xf59e0b; loCol = 0xb45309;
    } else {
      var pulse = (Math.floor(Date.now() / 150) % 2 === 0);
      hiCol = pulse ? 0xfca5a5 : 0xf87171;
      midCol = pulse ? 0xff2947 : 0xdc2626;
      loCol = 0x7f1d1d;
    }
    var fillW = Math.round(innerW * pct);
    if (fillW > 0) {
      drawPixelPillFill(g, x, y, w, h, 5, pad, innerL, innerL + fillW, hiCol, midCol, loCol);
    }

    // 3. Crisp 16-bit outlined prompt text INSIDE the capsule bar + live percentage!
    var txtBmp = getHudTextBitmap(BitmapData, promptStr, 0xffffff, 1, 0x000000);
    if (txtBmp) {
      g.alpha = 1;
      g.drawImage(txtBmp, innerL + 6, Math.round(y + (h - txtBmp.height) / 2), 0);
    }
    var pctBmp = getHudTextBitmap(BitmapData, Math.round(pct * 100) + "%", 0xfef08a, 1, 0x000000);
    if (pctBmp) {
      g.alpha = 1;
      g.drawImage(pctBmp, innerR - pctBmp.width - 5, Math.round(y + (h - pctBmp.height) / 2), 0);
    }
  }

  // Redesigned 16-bit UFC 5 Knockdown Get-Up Capsule Bar (matches Health & Stamina Bars 1:1!)
  function drawUfcGetUpBar(g, BitmapData, sw, sh, barVal, isP2, isMobile) {
    var pct = Math.max(0, Math.min(1, Number(barVal || 0) / 200));
    var gpOn = !!(window.BSMMA_GAMEPAD && typeof window.BSMMA_GAMEPAD.isActive === "function" && window.BSMMA_GAMEPAD.isActive());
    var gpBtn = gpOn ? window.BSMMA_GAMEPAD.btnLabel("confirm") : null;
    var gpCount = gpOn ? window.BSMMA_GAMEPAD.getConnectedCount() : 0;
    var promptStr;
    if (window.__ONLINE_FIGHT_ACTIVE__) {
      var isMyFighterDown = (window.__ONLINE_ROLE__ === "host") ? !isP2 : isP2;
      promptStr = isMyFighterDown
        ? (gpOn ? ("MASH " + gpBtn + " TO GET UP!") : (isMobile ? "TAP SCREEN TO GET UP!" : "MASH SPACE TO GET UP!"))
        : "OPPONENT GETTING UP...";
    } else {
      promptStr = isP2
        ? (gpOn && gpCount >= 2 ? ("P2 MASH " + gpBtn + " TO GET UP!") : "P2 MASH ENTER TO GET UP!")
        : (gpOn ? ("MASH " + gpBtn + " TO GET UP!") : (isMobile ? "TAP SCREEN TO GET UP!" : "MASH SPACE TO GET UP!"));
    }
    drawUfcCapsuleBar(g, BitmapData, sw, sh, pct, isP2, promptStr);
  }

  function drawUfcBroadcastClock(g, BitmapData, sw, roundNum, timerSec, venue, gpHud, extraHud) {
    var w = 114;
    var h = 35;
    var x = Math.round((sw - w) / 2);
    var y = 1;

    // 1. Dark UFC Broadcast Scoreboard Plate (covers vanilla red box completely!)
    drawPixelPillShell(g, x, y, w, h, 5, 0x0d121c, 0x000000, 0x64748b);

    // Subtle dark-slate top header strip inside plate
    g.strokeSize = 0;
    g.fillColor = 0x161f30;
    g.fillRect(x + 4, y + 2, w - 8, 12);

    // UFC signature crimson bottom accent stripe
    g.fillColor = 0xd20a0a;
    g.fillRect(x + 6, y + h - 4, w - 12, 2);

    // 2. Top-left Crimson Round Pill ("R1", "R2", "R3", "R4")
    var rNum = Math.max(1, Math.round(Number(roundNum) || 1));
    drawPixelPillShell(g, x + 6, y + 3, 26, 11, 2, 0xd20a0a, 0x000000, null);
    if (BitmapData) {
      var rBmp = getHudTextBitmap(BitmapData, "R" + rNum, 0xffffff, 1, 0x000000);
      if (rBmp) g.drawImage(rBmp, x + 6 + Math.round((26 - rBmp.width) / 2), y + 4, 0);
    }

    // 3. Top-right Broadcast Promotion Tag ("GP 2/4" / "1-KO" / "KICK" / "B3/5" / "PRIDE" / "UFC")
    var tag = gpHud ? ("GP " + gpHud.boutNumber + "/4")
            : (extraHud && extraHud.hudTag) ? extraHud.hudTag
            : (venue === "pride") ? "PRIDE"
            : (venue === "colosseum") ? "ROME"
            : (venue === "streetbeefs") ? "BEEFS"
            : "UFC";
    var tagCol = gpHud ? 0xffc92b
               : (extraHud && extraHud.oneShot) ? 0xff4b64
               : (extraHud && extraHud.kicksOnly) ? 0x38bdf8
               : extraHud ? 0xffc92b
               : (venue === "pride" ? 0x60a5fa : 0xe2e8f0);
    if (BitmapData) {
      var tBmp = getHudTextBitmap(BitmapData, tag, tagCol, 1, 0x000000);
      if (tBmp) g.drawImage(tBmp, x + w - tBmp.width - 7, y + 4, 0);
    }

    // 4. Bold 16-bit UFC Broadcast Fight Clock ("1:00", "0:48", "0:09" — flashes red <= 10s!)
    var sec = Math.max(0, Math.ceil(Number(timerSec) || 0));
    var mins = Math.floor(sec / 60);
    var rem = sec % 60;
    var clockStr = mins + ":" + (rem < 10 ? "0" + rem : String(rem));
    var lowTime = (sec <= 10 && sec > 0);
    var clkCol = lowTime ? ((Math.floor(Date.now() / 220) % 2 === 0) ? 0xff3048 : 0xffffff) : 0xffffff;
    if (BitmapData) {
      var cBmp = getHudTextBitmap(BitmapData, clockStr, clkCol, 2, 0x000000);
      if (cBmp) {
        g.alpha = 1;
        g.drawImage(cBmp, Math.round(x + (w - cBmp.width) / 2), y + 15, 0);
      }
    }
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
    tutorialStep: 0,
    gpFinishQueued: false,
    extraFinishQueued: false,
    gpLastP1Hp: null,
    gpMenuSelected: false,
    p1TrailHp: null,
    p2TrailHp: null,
    p1ComboCount: 0,
    p1ComboExpires: 0,
    p2ComboCount: 0,
    p2ComboExpires: 0,
    p1LastBlockMs: 0,
    koFlashUntil: 0,
    koSlowMoUntil: 0,
    koBwTimer: null,
    koSnapshotUrl: null,
    p1Guard: 100,
    p2Guard: 100,
    p1GuardBrokenUntil: 0,
    p2GuardBrokenUntil: 0,
    p1LastGuardHitMs: 0,
    p2LastGuardHitMs: 0,
    clapperPlayedRound: -1,
    clapperBannerUntil: 0,
    finalTenUrgency: false,
    p2CounterDueAt: 0,
    p2NextStyleActMs: 0,
    prevP1Out: false,
    prevP2Out: false,
    lastRoundNum: 1,
    cornerAdviceRound: -1,
    cornerAdviceLines: null,
    lastFightCfg: null,
    postFightShown: false,
    sparringP1LastHitMs: 0,
    sparringP2LastHitMs: 0,
    fightStats: {
      p1Strikes: 0, p2Strikes: 0,
      p1Kicks: 0,   p2Kicks: 0,
      p1HeadKicks: 0, p1LowKicks: 0,
      p2HeadKicks: 0, p2LowKicks: 0,
      p1Counters: 0, p2Counters: 0,
      p1MaxCombo: 0, p2MaxCombo: 0,
      p1LastDmg: 0
    },
    roundStats: {
      p1Strikes: 0, p2Strikes: 0,
      p1Kicks: 0,   p2Kicks: 0,
      p1HeadKicks: 0, p1LowKicks: 0,
      p2HeadKicks: 0, p2LowKicks: 0,
      p1Counters: 0,
      p1MaxCombo: 0,
      p1Kds: 0, p2Kds: 0,
      p1Dmg: 0, p2Dmg: 0
    }
  };

  var MMA_JUDGES = [
    { name: "SAL D'AMATO",  short: "J1", lens: "VOLUME" },
    { name: "DEREK CLEARY", short: "J2", lens: "IMPACT" },
    { name: "CHRIS LEE",    short: "J3", lens: "CONTROL" }
  ];

  function resetRoundStats(ga) {
    state.roundStats = {
      p1Strikes: 0, p2Strikes: 0,
      p1Kicks: 0,   p2Kicks: 0,
      p1HeadKicks: 0, p1LowKicks: 0,
      p2HeadKicks: 0, p2LowKicks: 0,
      p1Counters: 0,
      p1MaxCombo: 0,
      p1Kds: 0, p2Kds: 0,
      p1Dmg: 0, p2Dmg: 0,
      startP1Hp: ga ? Number(ga.getGameAttribute("P1HP") || 75) : null,
      startP2Hp: ga ? Number(ga.getGameAttribute("P2HP") || 80) : null
    };
  }

  function scoreRoundWithThreeJudges(roundNum, ga, p1Name, p2Name) {
    var rNum = Math.max(1, Number(roundNum) || 1);
    if (!Array.isArray(state.judgeCards)) state.judgeCards = [];
    for (var ei = 0; ei < state.judgeCards.length; ei++) {
      if (state.judgeCards[ei].round === rNum) return state.judgeCards[ei];
    }
    var rs = state.roundStats || {};
    var p1S = rs.p1Strikes || 0;
    var p2S = rs.p2Strikes || 0;
    var p1HK = rs.p1HeadKicks || 0;
    var p2HK = rs.p2HeadKicks || 0;
    var p1LK = rs.p1LowKicks || 0;
    var p2LK = rs.p2LowKicks || 0;
    var p1C = rs.p1Counters || 0;
    // rs.p2Kds = knockdowns SCORED by P1; rs.p1Kds = knockdowns SCORED by P2
    var p1ScoredKds = Math.max(rs.p2Kds || 0, Number(ga ? (ga.getGameAttribute("P2Knockdowns") || 0) : 0));
    var p2ScoredKds = Math.max(rs.p1Kds || 0, Number(ga ? (ga.getGameAttribute("P1Knockdowns") || 0) : 0));

    // Measure TRUE HP damage dealt this round (actual HP bar lost + tracked strike damage + KD bonus)
    var curP1Hp = ga ? Number(ga.getGameAttribute("P1HP") || 0) : 0;
    var curP2Hp = ga ? Number(ga.getGameAttribute("P2HP") || 0) : 0;
    var maxP1Hp = ga ? Math.max(1, Number(ga.getGameAttribute("P1MaxHP") || (state.p1HeadBeh && state.p1HeadBeh._Barend) || 75)) : 75;
    var maxP2Hp = ga ? Math.max(1, Number(ga.getGameAttribute("P2MaxHP") || (state.p2HeadBeh && state.p2HeadBeh._Barend) || 80)) : 80;
    var startP1 = (typeof rs.startP1Hp === "number") ? rs.startP1Hp : maxP1Hp;
    var startP2 = (typeof rs.startP2Hp === "number") ? rs.startP2Hp : maxP2Hp;
    var hpLostByP2 = Math.max(0, startP2 - curP2Hp) + p1ScoredKds * Math.round(maxP2Hp * 0.45);
    var hpLostByP1 = Math.max(0, startP1 - curP1Hp) + p2ScoredKds * Math.round(maxP1Hp * 0.45);
    // Percentage of opponent's health bar taken this round (fair even when max HP differs!)
    var p1HpPctDealt = (hpLostByP2 / maxP2Hp) * 100;
    var p2HpPctDealt = (hpLostByP1 / maxP1Hp) * 100;
    var p1Dmg = Math.max(rs.p1Dmg || 0, Math.round(hpLostByP2));
    var p2Dmg = Math.max(rs.p2Dmg || 0, Math.round(hpLostByP1));
    var p1RawScore = Number(ga ? (ga.getGameAttribute("P1Score") || 0) : 0);
    var p2RawScore = Number(ga ? (ga.getGameAttribute("P2Score") || 0) : 0);
    var kdDiff = p1ScoredKds - p2ScoredKds;

    // Clear-winner sanity check: if one fighter clearly won BOTH volume AND actual HP damage (without losing KDs),
    // all 3 judges MUST agree on the winner! Judges only split on genuinely close/contrasting rounds.
    var p1ClearDom = (kdDiff > 0) || (kdDiff === 0 && p1S >= p2S && p1HpPctDealt > p2HpPctDealt + 4);
    var p2ClearDom = (kdDiff < 0) || (kdDiff === 0 && p2S >= p1S && p2HpPctDealt > p1HpPctDealt + 4);

    // 3 distinct judge scoring lenses using TRUE HP damage, strikes, kicks, counters & KDs
    var judgeMetrics = [
      // J1: Volume & clean strikes
      {
        p1: p1S * 1.5 + p1RawScore * 0.4 + p1HpPctDealt * 0.35 + p1C * 1.5 + p1ScoredKds * 28,
        p2: p2S * 1.5 + p2RawScore * 0.4 + p2HpPctDealt * 0.35 + p2ScoredKds * 28
      },
      // J2: Impact (TRUE HP% taken + head kicks + knockdowns)
      {
        p1: p1HpPctDealt * 1.35 + p1HK * 4.0 + p1S * 0.55 + p1ScoredKds * 32,
        p2: p2HpPctDealt * 1.35 + p2HK * 4.0 + p2S * 0.55 + p2ScoredKds * 32
      },
      // J3: Control & Precision (counters + kicks + balanced damage & volume)
      {
        p1: p1S * 1.0 + p1HpPctDealt * 0.8 + p1C * 4.5 + (p1HK + p1LK) * 1.8 + p1ScoredKds * 30,
        p2: p2S * 1.0 + p2HpPctDealt * 0.8 + (p2HK + p2LK) * 1.8 + p2ScoredKds * 30
      }
    ];

    var judgeScores = judgeMetrics.map(function (m, idx) {
      var p1WinsRound;
      if (p1ClearDom) p1WinsRound = true;
      else if (p2ClearDom) p1WinsRound = false;
      else if (Math.abs(m.p1 - m.p2) < 0.8) {
        p1WinsRound = (p1HpPctDealt >= p2HpPctDealt);
      } else {
        p1WinsRound = (m.p1 > m.p2);
      }

      // STRICT 10-Point Must: 10-8 ONLY with a knockdown OR an overwhelming 3x blowout!
      var s1 = 10, s2 = 9;
      if (p1WinsRound) {
        s1 = 10;
        var blowoutP1 = (p1HpPctDealt >= Math.max(38, p2HpPctDealt * 3 + 22)) && (p1S >= p2S * 2.5 + 8);
        if (kdDiff >= 2) s2 = 7;
        else if (kdDiff >= 1 || blowoutP1) s2 = 8;
        else s2 = 9;
      } else {
        s2 = 10;
        var blowoutP2 = (p2HpPctDealt >= Math.max(38, p1HpPctDealt * 3 + 22)) && (p2S >= p1S * 2.5 + 8);
        if (kdDiff <= -2) s1 = 7;
        else if (kdDiff <= -1 || blowoutP2) s1 = 8;
        else s1 = 9;
      }
      return { judge: MMA_JUDGES[idx].name, short: MMA_JUDGES[idx].short, lens: MMA_JUDGES[idx].lens, p1: s1, p2: s2 };
    });

    var p1Votes = 0, p2Votes = 0;
    for (var vi = 0; vi < judgeScores.length; vi++) {
      if (judgeScores[vi].p1 > judgeScores[vi].p2) p1Votes++;
      else if (judgeScores[vi].p2 > judgeScores[vi].p1) p2Votes++;
    }
    var n1 = String(p1Name || "P1").toUpperCase();
    var n2 = String(p2Name || "P2").toUpperCase();
    var winnerName = p1Votes >= p2Votes ? n1 : n2;
    var reasons = [];
    if (p1ScoredKds > p2ScoredKds) {
      reasons.push(n1 + " SCORED " + p1ScoredKds + " KNOCKDOWN" + (p1ScoredKds > 1 ? "S" : ""));
    } else if (p2ScoredKds > p1ScoredKds) {
      reasons.push(n2 + " SCORED " + p2ScoredKds + " KNOCKDOWN" + (p2ScoredKds > 1 ? "S" : ""));
    }
    if (p1S !== p2S) {
      var hiN = p1S > p2S ? n1 : n2;
      reasons.push(hiN + " LED STRIKES " + Math.max(p1S, p2S) + "-" + Math.min(p1S, p2S));
    } else {
      reasons.push("EVEN STRIKES (" + p1S + "-" + p2S + ")");
    }
    if (Math.abs(p1HpPctDealt - p2HpPctDealt) >= 5) {
      var dmgN = p1HpPctDealt > p2HpPctDealt ? n1 : n2;
      reasons.push(dmgN + " DEALT MORE DAMAGE (" + Math.round(Math.max(p1HpPctDealt, p2HpPctDealt)) + "% VS " + Math.round(Math.min(p1HpPctDealt, p2HpPctDealt)) + "% HP)");
    }
    if (p1HK > 0 && p1Votes >= p2Votes) reasons.push(p1HK + " HEAD KICK" + (p1HK > 1 ? "S" : ""));
    else if (p2HK > 0 && p2Votes > p1Votes) reasons.push(p2HK + " HEAD KICK" + (p2HK > 1 ? "S" : ""));
    if (p1C > 0 && p1Votes >= p2Votes) reasons.push(p1C + " COUNTER" + (p1C > 1 ? "S" : ""));
    var splitNote = (p1Votes === 2 || p2Votes === 2) ? " (2-1 SPLIT)" : "";
    var explanation = winnerName + " WON RD " + rNum + ": " + reasons.join(" • ") + splitNote;

    var entry = {
      round: rNum,
      judges: judgeScores,
      p1Strikes: p1S, p2Strikes: p2S,
      p1Kicks: p1HK + p1LK, p2Kicks: p2HK + p2LK,
      p1HeadKicks: p1HK, p2HeadKicks: p2HK,
      p1Counters: p1C,
      p1Kds: p1ScoredKds, p2Kds: p2ScoredKds,
      p1Dmg: Math.round(p1Dmg), p2Dmg: Math.round(p2Dmg),
      winnerSide: p1Votes > p2Votes ? "p1" : (p2Votes > p1Votes ? "p2" : "draw"),
      explanation: explanation
    };
    state.judgeCards.push(entry);
    state.lastScoredRound = rNum;
    if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
      window.BSMMA_ONLINE.sendData({
        t: "fight_stats",
        stats: state.fightStats ? Object.assign({}, state.fightStats) : null,
        judgeCards: state.judgeCards.slice(),
        lastScoredRound: state.lastScoredRound
      });
    }
    return entry;
  }

  function summarizeThreeJudgeVerdict(cards) {
    var list = Array.isArray(cards) ? cards : [];
    var totals = MMA_JUDGES.map(function (j) {
      return { name: j.name, short: j.short, lens: j.lens, p1: 0, p2: 0 };
    });
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || !Array.isArray(r.judges)) continue;
      for (var ji = 0; ji < 3; ji++) {
        if (r.judges[ji]) {
          totals[ji].p1 += r.judges[ji].p1;
          totals[ji].p2 += r.judges[ji].p2;
        }
      }
    }
    var p1Cards = 0, p2Cards = 0, drawCards = 0;
    for (var ti = 0; ti < 3; ti++) {
      if (totals[ti].p1 > totals[ti].p2) p1Cards++;
      else if (totals[ti].p2 > totals[ti].p1) p2Cards++;
      else drawCards++;
    }
    var won = p1Cards > p2Cards;
    var draw = p1Cards === p2Cards;
    var type = "UNANIMOUS DECISION";
    if (draw) {
      type = drawCards >= 2 ? "MAJORITY DRAW" : "SPLIT DRAW";
    } else if (p1Cards === 3 || p2Cards === 3) {
      type = "UNANIMOUS DECISION";
    } else if (drawCards === 1) {
      type = "MAJORITY DECISION";
    } else {
      type = "SPLIT DECISION";
    }
    var shortScores = totals.map(function (t) { return t.p1 + "-" + t.p2; }).join(", ");
    var avgP1 = Math.round((totals[0].p1 + totals[1].p1 + totals[2].p1) / 3);
    var avgP2 = Math.round((totals[0].p2 + totals[1].p2 + totals[2].p2) / 3);
    return {
      type: type,
      won: won,
      draw: draw,
      p1Cards: p1Cards,
      p2Cards: p2Cards,
      p1Total: avgP1,
      p2Total: avgP2,
      judgeTotals: totals,
      shortScores: shortScores
    };
  }

  function resetFightStats() {
    state.fightStats = {
      p1Strikes: 0, p2Strikes: 0,
      p1Kicks: 0,   p2Kicks: 0,
      p1HeadKicks: 0, p1LowKicks: 0,
      p2HeadKicks: 0, p2LowKicks: 0,
      p1Counters: 0, p2Counters: 0,
      p1MaxCombo: 0, p2MaxCombo: 0,
      p1LastDmg: 0
    };
    resetRoundStats();
    state.judgeCards = [];
    state.lastScoredRound = 0;
    state.p1RecentPunches = [];
    state.p1UpperSpam = 0;
    state.p1LastUpperMs = 0;
    state.lastRoundNum = 1;
    state.cornerAdviceRound = -1;
    state.cornerAdviceLines = null;
    state.postFightShown = false;
    state.prevP1Out = false;
    state.prevP2Out = false;
    state.koSnapshotUrl = null;
    state.p1Guard = 100;
    state.p2Guard = 100;
    state.p1GuardBrokenUntil = 0;
    state.p2GuardBrokenUntil = 0;
    state.p1LastGuardHitMs = 0;
    state.p2LastGuardHitMs = 0;
    state.clapperPlayedRound = -1;
    state.clapperBannerUntil = 0;
    state.finalTenUrgency = false;
    state.p2CounterDueAt = 0;
    state.p2NextStyleActMs = 0;
    state.careerLowerThirdShown = false;
    state.careerLowerThirdUntil = 0;
    state.hitStopUntil = 0;
    state.koSlowMoStart = 0;
    state.koSlowMoUntil = 0;
    state._lastSlowAcc = 0;
    state.shockwaves = [];
    state.aiLastFeintMs = 0;
    state.p1BlockHoldStartMs = 0;
  }

  // ==================== SIGNATURE FIGHTER ARCHETYPES ====================
  var ARCHETYPE_DEFS = {
    ko_artist:        { id: "ko_artist",        name: "KO ARTIST",       short: "KO ARTIST", color: "#ff4b64", perk: "+18% POWER PUNCHES" },
    kickboxer:        { id: "kickboxer",        name: "KICKBOXER",       short: "KICKBOXER", color: "#38bdf8", perk: "20% FASTER KICKS +15% DMG" },
    iron_chin:        { id: "iron_chin",        name: "IRON CHIN",       short: "IRON CHIN", color: "#ffc92b", perk: "+2 CHIN & 2X ADRENALINE" },
    counter_striker:  { id: "counter_striker",  name: "COUNTER STRIKER", short: "COUNTER",   color: "#3ee87a", perk: "WIDER COUNTER & +3 DMG" },
    pressure_brawler: { id: "pressure_brawler", name: "BRAWLER",         short: "BRAWLER",   color: "#f97316", perk: "2-HIT COMBOS & LONGER CHAIN" }
  };
  var ARCHETYPE_ORDER = ["ko_artist", "kickboxer", "iron_chin", "counter_striker", "pressure_brawler"];
  window.FIGHTER_ARCHETYPES = ARCHETYPE_DEFS;

  window.getFighterArchetype = function (isP1, fighterId) {
    var fid = Number(fighterId) || 1;
    try {
      var cf = window.__CUSTOM_FIGHTERS__;
      var ov = null;
      if (cf) {
        if (fid >= 100 && Array.isArray(cf.custom)) {
          ov = cf.custom.find(function (c) { return Number(c.id) === fid; });
        } else if (cf.overrides && cf.overrides[isP1 ? "p1" : "p2"]) {
          ov = cf.overrides[isP1 ? "p1" : "p2"][String(fid)];
        }
      }
      if (ov) {
        if (ov.archetype && ARCHETYPE_DEFS[ov.archetype]) return ARCHETYPE_DEFS[ov.archetype];
        if (typeof ov.power === "number" && ov.power >= 1.40) return ARCHETYPE_DEFS.ko_artist;
        if (typeof ov.chin === "number" && ov.chin >= 7) return ARCHETYPE_DEFS.iron_chin;
        if (typeof ov.kickChance === "number" && ov.kickChance >= 55) return ARCHETYPE_DEFS.kickboxer;
        if (typeof ov.speed === "number" && ov.speed >= 7 && typeof ov.power === "number" && ov.power >= 1.1) return ARCHETYPE_DEFS.counter_striker;
      }
    } catch (e) {}
    var mappedId = (!isP1 && P2_TO_P1_ID[fid]) ? P2_TO_P1_ID[fid] : fid;
    return ARCHETYPE_DEFS[ARCHETYPE_ORDER[Math.abs(mappedId - 1) % ARCHETYPE_ORDER.length]];
  };

  function getActiveArchetype(isP1, Engine) {
    try {
      var ga = Engine && Engine.engine ? Engine.engine : null;
      if (!ga) return ARCHETYPE_DEFS.pressure_brawler;
      var cid = Number(ga.getGameAttribute(isP1 ? "CustomP1Id" : "CustomP2Id") || 0);
      var fid = cid >= 100 ? cid : Number(ga.getGameAttribute(isP1 ? "Player1Character" : "player2Character") || 1);
      return window.getFighterArchetype(isP1, fid);
    } catch (e) {
      return ARCHETYPE_DEFS.pressure_brawler;
    }
  }

  // ==================== STENCYL TRANSITION ALPHA SYNC (EXACT BUTTON & HUD PARITY) ====================
  function getStencylFadeAlpha(Engine) {
    try {
      var eng = Engine && Engine.engine ? Engine.engine : null;
      if (!eng) return 1;
      var leaving = !!(eng.leave && (typeof eng.leave.isActive === "function" ? eng.leave.isActive() : eng.leave.active));
      if (leaving) return 0;
      var entering = !!(eng.enter && (typeof eng.enter.isActive === "function" ? eng.enter.isActive() : eng.enter.active));
      if (!entering) return 1;
      var tr = eng.enter;
      if (tr && tr.rect) {
        var ra = (typeof tr.rect.get_alpha === "function") ? tr.rect.get_alpha() : (typeof tr.rect.__alpha === "number" ? tr.rect.__alpha : 0);
        if (!isNaN(ra)) return Math.max(0, Math.min(1, 1 - ra));
      }
      if (tr && typeof tr.elapsedTime === "number" && typeof tr.duration === "number" && tr.duration > 0) {
        return Math.max(0, Math.min(1, tr.elapsedTime / tr.duration));
      }
      return 0;
    } catch (e) {
      return 1;
    }
  }

  var modAudioCtx = null;
  function getModAudioCtx() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!modAudioCtx) modAudioCtx = new AC();
      if (modAudioCtx.state === "suspended" || modAudioCtx.state === "interrupted") {
        modAudioCtx.resume().catch(function () {});
      }
      return modAudioCtx;
    } catch (e) { return null; }
  }

  // ==================== UNIVERSAL iOS / iPadOS PWA STANDALONE AUDIO UNLOCKER ====================
  // Fixes iPadOS Home Screen Web App (standalone mode) silent audio bug:
  // Apple strips both "iPad" and "Safari" from navigator.userAgent on iPadOS PWAs, causing
  // bundled Howler.js's UA regex to skip _unlockAudio() so WebAudio stays permanently suspended!
  function unlockAudioContextNow(ctx) {
    if (!ctx) return;
    try {
      if (ctx.state === "suspended" || ctx.state === "interrupted") {
        ctx.resume().catch(function () {});
      }
      // Play a 1-sample silent buffer synchronously inside user gesture to force iOS WebAudio open
      if (typeof ctx.createBuffer === "function" && typeof ctx.createBufferSource === "function") {
        var b = ctx.createBuffer(1, 1, 22050);
        var s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        if (typeof s.start === "function") s.start(0);
        else if (typeof s.noteOn === "function") s.noteOn(0);
        s.onended = function () { try { s.disconnect(); } catch (e) {} };
      }
    } catch (e) {}
  }

  function unlockAllGameAudio() {
    // 0. iOS/iPadOS 17+ Safari & Home Screen PWA: set playback audio session so audio plays reliably like a native game!
    try {
      if (navigator && navigator.audioSession && navigator.audioSession.type !== "playback") {
        navigator.audioSession.type = "playback";
      }
    } catch (e) {}

    // 1. Unlock our Mod AudioContext (10-second clapper, guard break SFX)
    unlockAudioContextNow(getModAudioCtx());

    // 2. Unlock bundled Howler.js (used by OpenFL/Lime for all game SFX!)
    try {
      var H = window.Howler;
      if (H) {
        if (!H.ctx && typeof H._setupAudioContext === "function") {
          try { H._setupAudioContext(); } catch (e) {}
        }
        if (H.ctx) {
          unlockAudioContextNow(H.ctx);
        }
        if (typeof H._autoResume === "function") {
          try { H._autoResume(); } catch (e) {}
        }
        if (!H._audioUnlocked) {
          H._audioUnlocked = true;
          if (Array.isArray(H._howls)) {
            for (var i = 0; i < H._howls.length; i++) {
              try {
                if (typeof H._howls[i]._emit === "function") H._howls[i]._emit("unlock");
              } catch (e) {}
            }
          }
        }
        // Also unlock HTML5 audio pool nodes if any sound uses HTML5 mode on iOS
        if (Array.isArray(H._html5AudioPool)) {
          for (var j = 0; j < H._html5AudioPool.length; j++) {
            var nd = H._html5AudioPool[j];
            if (nd && !nd._unlocked) {
              nd._unlocked = true;
              try { nd.load(); } catch (e) {}
            }
          }
        }
      }
    } catch (e) {}

    // 3. Unlock Lime's own AudioManager WebAudio context
    try {
      var HX = window.__SB_HX__;
      var AM = HX && HX["lime.media.AudioManager"];
      if (AM && AM.context && AM.context.web) {
        unlockAudioContextNow(AM.context.web);
      }
    } catch (e) {}
  }

  // Bind synchronously on capture phase for ALL gesture types so iPadOS PWA unlocks on the very first tap!
  ["touchstart", "touchend", "pointerdown", "mousedown", "click", "keydown"].forEach(function (evName) {
    window.addEventListener(evName, unlockAllGameAudio, { capture: true, passive: true });
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) unlockAllGameAudio();
  });
  window.addEventListener("pageshow", unlockAllGameAudio);
  window.addEventListener("focus", unlockAllGameAudio);

  // Loud, unmistakable UFC/PRIDE 10-Second Wooden Clapper SFX (3 sharp hardwood clacks: CLACK-CLACK-CLACK!)
  function playClapperSfx() {
    var ctx = getModAudioCtx();
    var playedWeb = false;
    if (ctx && ctx.state === "running") {
      playedWeb = true;
      [0, 0.11, 0.22].forEach(function (offset) {
        try {
          var t0 = ctx.currentTime + offset;
          // 1. Sharp hardwood slap transient (bandpass noise burst)
          var len = Math.floor(ctx.sampleRate * 0.08);
          var buf = ctx.createBuffer(1, len, ctx.sampleRate);
          var ch = buf.getChannelData(0);
          for (var i = 0; i < len; i++) {
            ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
          }
          var src = ctx.createBufferSource();
          src.buffer = buf;
          var bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.setValueAtTime(1450, t0);
          bp.Q.setValueAtTime(1.6, t0);
          var gain = ctx.createGain();
          gain.gain.setValueAtTime(0.95, t0);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
          src.connect(bp);
          bp.connect(gain);
          gain.connect(ctx.destination);
          src.start(t0);

          // 2. Resonant wooden block knock body (dual pitch drop 1350Hz -> 620Hz + 2450Hz -> 1100Hz)
          [1350, 2450].forEach(function (freq, idx) {
            var osc = ctx.createOscillator();
            var og = ctx.createGain();
            osc.type = idx === 0 ? "triangle" : "square";
            osc.frequency.setValueAtTime(freq, t0);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t0 + 0.045);
            og.gain.setValueAtTime(idx === 0 ? 0.55 : 0.22, t0);
            og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
            osc.connect(og);
            og.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + 0.055);
          });
        } catch (e) {}
      });
    }
    // Native Stencyl fallback (also plays crisp double wood-block tap if WebAudio was ever muted/blocked)
    if (!playedWeb) {
      try {
        var HX = window.__SB_HX__;
        var Script = HX && HX["com.stencyl.behavior.Script"];
        if (Script) {
          Script.playSoundOnChannel(Script.getSound(214), 14);
          setTimeout(function () { try { Script.playSoundOnChannel(Script.getSound(214), 14); } catch (e) {} }, 110);
          setTimeout(function () { try { Script.playSoundOnChannel(Script.getSound(214), 14); } catch (e) {} }, 220);
        }
      } catch (e) {}
    }
  }

  // Crisp Shield-Crack / Guard Shatter SFX
  function playGuardBreakSfx() {
    var ctx = getModAudioCtx();
    if (!ctx) return;
    try {
      var t0 = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(240, t0);
      osc.frequency.exponentialRampToValueAtTime(55, t0 + 0.18);
      g.gain.setValueAtTime(0.24, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.19);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.20);

      var len = Math.floor(ctx.sampleRate * 0.12);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.0);
      }
      var nSrc = ctx.createBufferSource();
      nSrc.buffer = buf;
      var hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(900, t0);
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32, t0);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
      nSrc.connect(hp);
      hp.connect(ng);
      ng.connect(ctx.destination);
      nSrc.start(t0);
    } catch (e) {}
  }

  // Capture crisp live frame of the KO / knockdown blow for the Post-Fight Stats "FINISH MOMENT" modal!
  function captureKoSnapshot() {
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) return;
    try {
      var canvas = document.querySelector("#noncontent canvas");
      if (!canvas || !canvas.width || !canvas.height) return;
      var snap = document.createElement("canvas");
      snap.width = 600;
      snap.height = 337;
      var sctx = snap.getContext("2d");
      sctx.imageSmoothingEnabled = false;
      sctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, snap.width, snap.height);
      // Verify the captured frame is NOT solid black before overwriting any previous valid KO frame!
      var sample = sctx.getImageData(120, 80, 360, 180).data;
      var nonDark = 0;
      for (var i = 0; i < sample.length; i += 48) {
        if (sample[i] > 14 || sample[i + 1] > 14 || sample[i + 2] > 14) nonDark++;
      }
      if (nonDark > 8) {
        state.koSnapshotUrl = snap.toDataURL("image/png");
      }
    } catch (e) {}
  }

  // Procedural arena crowd roar (filtered noise swell) for KOs, knockdowns & big combos
  var lastCrowdRoarMs = 0;
  function playCrowdRoarSfx(intensity) {
    var now = Date.now();
    if (now - lastCrowdRoarMs < 900) return;
    var ctx = getModAudioCtx();
    if (!ctx || ctx.state !== "running") return;
    lastCrowdRoarMs = now;
    try {
      var k = Math.max(0.2, Math.min(1, intensity || 0.5));
      var dur = 0.7 + k * 1.1;
      var t0 = ctx.currentTime;
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource();
      src.buffer = buf;
      var bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(700, t0);
      bp.frequency.linearRampToValueAtTime(1100 + k * 500, t0 + dur * 0.35);
      bp.frequency.linearRampToValueAtTime(600, t0 + dur);
      bp.Q.setValueAtTime(0.7, t0);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.10 + k * 0.16, t0 + dur * 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + dur);
    } catch (e) {}
  }

  function triggerHitStop(ms) {
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) return;
    // Snappy 1-3 frame impact pop (18-55ms) so back-and-forth exchanges stay fluid and never feel sticky!
    var dur = Math.max(18, Math.min(55, Math.round((Number(ms) || 34) * 0.72)));
    var until = Date.now() + dur;
    if (until > (state.hitStopUntil || 0)) {
      state.hitStopUntil = until;
    }
  }

  function spawnShockwave(x, y, color, maxR) {
    if (!state.shockwaves) state.shockwaves = [];
    state.shockwaves.push({
      x: Math.round(x || 300),
      y: Math.round(y || 170),
      born: Date.now(),
      dur: 260,
      color: color || 0xfacc15,
      maxR: maxR || 44
    });
    if (state.shockwaves.length > 5) state.shockwaves.shift();
  }

  function clearKoSlowMo() {
    state.hitStopUntil = 0;
    state.koSlowMoStart = 0;
    state.koSlowMoUntil = 0;
    state._lastSlowAcc = 0;
    state.shockwaves = [];
  }

  function triggerKoSlowMo() {
    var exM = window.__EXTRA_MODE_FIGHT__;
    if (window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.freezeFinish === "function") {
      window.BSMMA_REPLAY.freezeFinish("KNOCKOUT REPLAY", 420);
    }
    if (exM && exM.sparring) return;
    // In MMA mode, knockdowns jump straight into Full Mount (no boxing white flash or slow-mo!)
    if (!(exM && (exM.boxingMode || exM.kickboxingMode || exM.noGrappling))) return;
    var now = Date.now();
    playCrowdRoarSfx(1);
    // Grab the exact clean impact frame FIRST before the brief white flash overlays it!
    captureKoSnapshot();
    state.koFlashUntil = now + 180;
    // Crisp 85ms impact hit-stop freeze -> 720ms genuine 0.26x eased bullet-time slow-motion!
    triggerHitStop(85);
    state.koSlowMoStart = now + 85;
    state.koSlowMoUntil = now + 805;
    // Also grab the crisp knockdown follow-through right after the white flash clears (240ms) before Ref Count appears!
    setTimeout(function () {
      try {
        var HX = window.__SB_HX__;
        var Script = HX && HX["com.stencyl.behavior.Script"];
        if (Script && !getFirstActor(Script, 94)) captureKoSnapshot();
      } catch (e) {}
    }, 240);
  }

  function isGuardBroken(isP1) {
    var until = isP1 ? (state.p1GuardBrokenUntil || 0) : (state.p2GuardBrokenUntil || 0);
    return Date.now() < until;
  }

  function applyGuardDrain(isP1Defender, baseDrain, Script, Engine) {
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) return false;
    var now = Date.now();
    if (isGuardBroken(isP1Defender)) return true;

    var defArch = getActiveArchetype(isP1Defender, Engine);
    var atkArch = getActiveArchetype(!isP1Defender, Engine);
    var mult = 1.0;
    if (defArch && defArch.id === "iron_chin") mult *= 0.78;
    if (atkArch && atkArch.id === "ko_artist") mult *= 1.22;
    if (isP1Defender && window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats) {
      var gLv = Number(window.__STORY_FIGHT_ACTIVE__.p1Stats.guard || 1);
      mult *= Math.max(0.60, 1 - (gLv - 1) * 0.04);
    }

    var drain = Math.max(6, Math.round(baseDrain * mult));
    if (isP1Defender) {
      state.p1LastGuardHitMs = now;
      state.p1Guard = Math.max(0, (typeof state.p1Guard === "number" ? state.p1Guard : 100) - drain);
      if (state.p1Guard <= 0) {
        state.p1GuardBrokenUntil = now + 1150;
        state.p1BlockHeld2P = false;
        try { Script.simulateKeyRelease("action1"); } catch (e) {}
        if (state.p1Body) {
          releaseP1Guard(state.p1Body, Engine);
          if (actorAlive(state.p1Body.actor)) {
            state.p1Body.actor.setXVelocity(-22);
            pushCallout("GUARD BROKEN!", state.p1Body.actor.getXCenter() - 48, state.p1Body.actor.getY() - 28);
            spawnShockwave(state.p1Body.actor.getXCenter(), state.p1Body.actor.getYCenter() - 10, 0x38bdf8, 52);
          }
        }
        playGuardBreakSfx();
        playCrowdRoarSfx(0.65);
        triggerHitStop(68);
        try { Script.startShakingScreen(0.004, 0.22); } catch (e) {}
        if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
          window.BSMMA_ONLINE.sendData({ t: "guard", side: "p1", val: 0, broken: true });
        }
        return true;
      }
      if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
        window.BSMMA_ONLINE.sendData({ t: "guard", side: "p1", val: Math.round(state.p1Guard), broken: false });
      }
    } else {
      state.p2LastGuardHitMs = now;
      state.p2Guard = Math.max(0, (typeof state.p2Guard === "number" ? state.p2Guard : 100) - drain);
      if (state.p2Guard <= 0) {
        state.p2GuardBrokenUntil = now + 1150;
        state.p2AiBlockUntil = 0;
        state.p2BlockHeld2P = false;
        try { Script.simulateKeyRelease("U"); } catch (e) {}
        if (state.p2Body) {
          releaseP2Guard(state.p2Body, Engine);
          if (actorAlive(state.p2Body.actor)) {
            state.p2Body.actor.setXVelocity(22);
            pushCallout("GUARD BROKEN!", state.p2Body.actor.getXCenter() - 48, state.p2Body.actor.getY() - 28);
            spawnShockwave(state.p2Body.actor.getXCenter(), state.p2Body.actor.getYCenter() - 10, 0x38bdf8, 52);
          }
        }
        playGuardBreakSfx();
        playCrowdRoarSfx(0.65);
        triggerHitStop(68);
        try { Script.startShakingScreen(0.004, 0.22); } catch (e) {}
        if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
          window.BSMMA_ONLINE.sendData({ t: "guard", side: "p2", val: 0, broken: true });
        }
        return true;
      }
      if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
        window.BSMMA_ONLINE.sendData({ t: "guard", side: "p2", val: Math.round(state.p2Guard), broken: false });
      }
    }
    return false;
  }

  // ==================== LIFETIME FIGHTER STATS TRACKER ====================
  var LIFETIME_STATS_KEY = "bsmma_lifetime_stats_v1";
  window.getLifetimeStats = function () {
    var def = { fights: 0, wins: 0, kos: 0, headKickKos: 0, counters: 0, bestCombo: 0 };
    try {
      var raw = window.localStorage && window.localStorage.getItem(LIFETIME_STATS_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") return Object.assign(def, d);
      }
    } catch (e) {}
    return def;
  };
  window.recordLifetimeStat = function (patch) {
    if (!patch || typeof patch !== "object") return;
    var cur = window.getLifetimeStats();
    if (patch.fights) cur.fights += patch.fights;
    if (patch.wins) cur.wins += patch.wins;
    if (patch.kos) cur.kos += patch.kos;
    if (patch.headKickKos) cur.headKickKos += patch.headKickKos;
    if (patch.counters) cur.counters += patch.counters;
    if (patch.bestCombo && patch.bestCombo > cur.bestCombo) cur.bestCombo = patch.bestCombo;
    try {
      if (window.localStorage) window.localStorage.setItem(LIFETIME_STATS_KEY, JSON.stringify(cur));
    } catch (e) {}
    return cur;
  };

  function registerP1CleanHit(Engine, p2Actor, hitKind, hitDmg) {
    var now = Date.now();
    var arch = getActiveArchetype(true, Engine);
    var comboWinMs = (arch && arch.id === "pressure_brawler") ? 2800 : 2300;
    if (now <= state.p1ComboExpires) {
      state.p1ComboCount = Math.min(25, (state.p1ComboCount || 0) + 1);
    } else {
      state.p1ComboCount = 1;
    }
    state.p1ComboExpires = now + comboWinMs;
    if (state.p1ComboCount === 4) playCrowdRoarSfx(0.45);
    else if (state.p1ComboCount === 7) playCrowdRoarSfx(0.8);
    state.p2ComboCount = 0;
    state.sparringP2LastHitMs = now;
    if (state.fightStats) {
      state.fightStats.p1Strikes++;
      if (state.p1ComboCount > state.fightStats.p1MaxCombo) state.fightStats.p1MaxCombo = state.p1ComboCount;
      if (typeof hitDmg === "number" && hitDmg > 0) state.fightStats.p1LastDmg = Math.round(hitDmg);
    }
    if (state.roundStats) {
      state.roundStats.p1Strikes++;
      if (typeof hitDmg === "number" && hitDmg > 0) state.roundStats.p1Dmg = (state.roundStats.p1Dmg || 0) + Math.round(hitDmg);
      if (state.p1ComboCount > state.roundStats.p1MaxCombo) state.roundStats.p1MaxCombo = state.p1ComboCount;
    }
    if (hitKind === "high_kick" || hitKind === "low_kick") {
      if (state.fightStats) {
        state.fightStats.p1Kicks++;
        if (hitKind === "high_kick") state.fightStats.p1HeadKicks++;
        else state.fightStats.p1LowKicks++;
      }
      if (state.roundStats) {
        state.roundStats.p1Kicks++;
        if (hitKind === "high_kick") state.roundStats.p1HeadKicks++;
        else state.roundStats.p1LowKicks++;
      }
    }
    if (state.p1ComboCount >= 2) {
      window.recordLifetimeStat({ bestCombo: state.p1ComboCount });
    }
    var ga = Engine && Engine.engine ? Engine.engine : null;
    if (ga) {
      var minComboForBonus = (arch && arch.id === "pressure_brawler") ? 2 : 3;
      if (state.p1ComboCount >= minComboForBonus) {
        var comboBonus = state.p1ComboCount >= 5 ? 2 : 1;
        ga.gameAttributes.h.P2HP = Math.max(0, Number(ga.getGameAttribute("P2HP") || 0) - comboBonus);
      }
      // Last-Stand Adrenaline: Iron Chin triggers at <=30% HP for +2 dmg; others at <=25% HP for +1 dmg!
      var p1Now = Number(ga.getGameAttribute("P1HP") || 0);
      var p1Max = Math.max(1, Number(ga.getGameAttribute("P1MaxHP") || 75));
      var adrThresh = (arch && arch.id === "iron_chin") ? 0.30 : 0.25;
      if (p1Now > 0 && (p1Now / p1Max) <= adrThresh) {
        var adrBonus = (arch && arch.id === "iron_chin") ? 2 : 1;
        ga.gameAttributes.h.P2HP = Math.max(0, Number(ga.getGameAttribute("P2HP") || 0) - adrBonus);
      }
    }
    // Counter-Strike window: Counter Striker gets 850ms window & +3 dmg (others 650ms & +2 dmg)!
    var counterWinMs = (arch && arch.id === "counter_striker") ? 850 : 650;
    var counterDmg = (arch && arch.id === "counter_striker") ? 3 : 2;
    if (state.p1LastBlockMs && (now - state.p1LastBlockMs) <= counterWinMs && ga) {
      state.p1LastBlockMs = 0;
      ga.gameAttributes.h.P2HP = Math.max(0, Number(ga.getGameAttribute("P2HP") || 0) - counterDmg);
      if (state.fightStats) state.fightStats.p1Counters++;
      if (state.roundStats) state.roundStats.p1Counters++;
      window.recordLifetimeStat({ counters: 1 });
      if (p2Actor && actorAlive(p2Actor)) {
        pushCallout("COUNTER!", p2Actor.getXCenter() - 30, p2Actor.getY() - 36);
        spawnShockwave(p2Actor.getXCenter(), p2Actor.getYCenter() - 8, 0xfacc15, 42);
      }
      triggerHitStop(48);
      playCrowdRoarSfx(0.45);
      if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE && ga) {
        window.BSMMA_ONLINE.sendData({ t: "dmg", side: "p2", hp: Math.max(0, Math.round(Number(ga.getGameAttribute("P2HP") || 0))) });
      }
      return true;
    }
    if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE && ga) {
      window.BSMMA_ONLINE.sendData({ t: "dmg", side: "p2", hp: Math.max(0, Math.round(Number(ga.getGameAttribute("P2HP") || 0))) });
    }
    return false;
  }

  function registerP2CleanHit(hitKind, hitDmg) {
    var now = Date.now();
    var comboWinMs = 2300;
    if (now <= (state.p2ComboExpires || 0)) {
      state.p2ComboCount = Math.min(25, (state.p2ComboCount || 0) + 1);
    } else {
      state.p2ComboCount = 1;
    }
    state.p2ComboExpires = now + comboWinMs;
    if (state.p2ComboCount === 4) playCrowdRoarSfx(0.45);
    else if (state.p2ComboCount === 7) playCrowdRoarSfx(0.8);
    state.sparringP1LastHitMs = now;
    if (state.fightStats) {
      state.fightStats.p2Strikes++;
      if (state.p2ComboCount > (state.fightStats.p2MaxCombo || 0)) state.fightStats.p2MaxCombo = state.p2ComboCount;
      if (hitKind === "high_kick" || hitKind === "low_kick") {
        state.fightStats.p2Kicks++;
        if (hitKind === "high_kick") state.fightStats.p2HeadKicks++;
        else state.fightStats.p2LowKicks++;
      }
    }
    if (state.roundStats) {
      state.roundStats.p2Strikes++;
      state.roundStats.p2Dmg = (state.roundStats.p2Dmg || 0) + Math.max(1, Math.round(hitDmg || 3));
      if (hitKind === "high_kick" || hitKind === "low_kick") {
        state.roundStats.p2Kicks++;
        if (hitKind === "high_kick") state.roundStats.p2HeadKicks++;
        else state.roundStats.p2LowKicks++;
      }
    }
    if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
      var HX2 = window.__SB_HX__;
      var Eng2 = HX2 && HX2["com.stencyl.Engine"];
      var ga2 = Eng2 && Eng2.engine ? Eng2.engine : null;
      if (ga2) {
        window.BSMMA_ONLINE.sendData({ t: "dmg", side: "p1", hp: Math.max(0, Math.round(Number(ga2.getGameAttribute("P1HP") || 0))) });
      }
    }
  }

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
    // Hide all standing limb actors (+ custom shorts actor 174 on P1) while full-body Engine v2 kick renders!
    var limbIds = isP1 ? [6, 2, 14, 64, 76, 18, 20, 74, 72, 174] : [12, 10, 16, 66, 81, 24, 85, 83, 26];
    for (var i = 0; i < limbIds.length; i++) {
      try {
        var list = Script.getActorsOfType(Script.getActorType(limbIds[i]));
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
    // Use Stencyl's disableActorDrawing/enableActorDrawing to hide ONLY the torso's own sprite while keeping whenDrawing visible!
    try {
      var torsoAct = getFirstActor(Script, isP1 ? 0 : 8);
      if (torsoAct) {
        if (visible) {
          if (typeof torsoAct.enableActorDrawing === "function") torsoAct.enableActorDrawing();
        } else {
          if (typeof torsoAct.disableActorDrawing === "function") torsoAct.disableActorDrawing();
        }
      }
    } catch (e) {}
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

  var CALLOUT_SPRITE_MAP = {
    "HEAD KICK!":    "callout:headkick",
    "HEAD KICK KD!": "callout:headkick",
    "LOW KICK!":     "callout:lowkick",
    "LEG CHOP!":     "callout:legchop",
    "LEG HURT!":     "callout:leghurt",
    "ROCKED!":       "callout:rocked",
    "CHECKED!":      "callout:checked",
    "BLOCKED!":      "callout:blocked",
    "DOWN!":         "callout:down",
    "COUNTER!":      "callout:counter",
    "GUARD BROKEN!": "callout:guardbroken",
    "TAKEDOWN!":     "callout:takedown",
    "SPRAWL!":       "callout:sprawl",
    "SUBMISSION!":   "callout:submission",
    "SCRAMBLE!":     "callout:scramble",
    "TKO!":          "callout:tko",
    "G&P TKO!":      "callout:tko",
    "KICKS ONLY!":   "callout:kicksonly",
    "DENIED!":       "callout:denied"
  };

  function pushCallout(text, x, y) {
    if (!state.callouts) state.callouts = [];
    var label = String(text || "").toUpperCase();
    var spriteKey = CALLOUT_SPRITE_MAP[label] || null;
    state.callouts.push({ text: label, spriteKey: spriteKey, x: x, y: y, born: Date.now(), dur: 1150 });
    if (state.callouts.length > 6) state.callouts.shift();
  }

  var allowHostDrop = false;

  function tryMmaKnockdownJumpMount(Script, Engine, downedSide) {
    var exM = window.__EXTRA_MODE_FIGHT__;
    if (exM && (exM.boxingMode || exM.kickboxingMode || exM.noGrappling || exM.sparring)) return false;
    if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest") return false;
    if (Script && typeof Script.getCurrentSceneName === "function" && Script.getCurrentSceneName() === "Tutorial") return false;
    if (!window.BSMMA_GRAPPLING || typeof window.BSMMA_GRAPPLING.enterKnockdownMount !== "function") return false;
    if (window.BSMMA_GRAPPLING.isGrapplingActive()) return true;

    var ga = Engine.engine;
    if (!ga || ga.getGameAttribute("RoundOver") || ga.getGameAttribute("fightOver")) return false;
    if (state.p1Kick) endP1Kick(Script, Engine);
    if (state.p2Kick) endP2Kick(Script, Engine);
    if (state.roundStats) {
      if (downedSide === 2) state.roundStats.p2Kds++;
      else state.roundStats.p1Kds++;
    }

    // Restore hurt-but-alive HP buffer so the dropped fighter can defend G&P or scramble out
    if (downedSide === 2) {
      var m2 = Math.max(75, Number(ga.getGameAttribute("P2MaxHP") || 80));
      ga.gameAttributes.h.P2HP = Math.max(20, Math.round(m2 * 0.28));
      ga.gameAttributes.h.p2out = false;
      ga.gameAttributes.h.P2Stuned = false;
    } else {
      var m1 = Math.max(75, Number(ga.getGameAttribute("P1MaxHP") || 75));
      ga.gameAttributes.h.P1HP = Math.max(20, Math.round(m1 * 0.28));
      ga.gameAttributes.h.P1out = false;
      ga.gameAttributes.h.P1Stun = false;
    }
    ga.gameAttributes.h.fightOver = false;

    // Cancel any KO white flash / slow-mo and zero out Box2D ragdoll impulse so nobody flies in midair!
    state.koSlowUntil = 0;
    state.koFlashUntil = 0;
    state.activeRefCount = null;
    [state.p1Body, state.p2Body].forEach(function (b) {
      if (b && actorAlive(b.actor)) {
        try {
          b.actor.setXVelocity(0);
          b.actor.setYVelocity(0);
          b.actor.setAngularVelocity(0);
          b.actor.setAngle(0);
        } catch (e) {}
      }
    });
    try {
      var refs = Script.getActorsOfType(Script.getActorType(175));
      if (refs && refs.length) {
        for (var r = 0; r < refs.length; r++) {
          if (actorAlive(refs[r])) Script.recycleActor(refs[r]);
        }
      }
    } catch (e) {}

    try {
      playCrowdRoarSfx(1.0);
      Script.playSoundOnChannel(Script.getSound(107), 1);
    } catch (e) {}

    return !!window.BSMMA_GRAPPLING.enterKnockdownMount(downedSide === 2 ? 1 : 2);
  }

  function dropFighterP2(Script, Engine, p2Head, dropKind) {
    if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest" && !allowHostDrop) return;
    var ga = Engine.engine;
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) {
      ga.gameAttributes.h.P2HP = Math.max(15, Number(ga.getGameAttribute("P2HP") || 15));
      return;
    }
    if (ga.getGameAttribute("p2out")) return;
    state.lastDropKind = dropKind || "punch";
    state.lastKoWasKick = (dropKind === "high" || dropKind === "low");
    if (p2Head) p2Head._stunCount = 0;
    if (tryMmaKnockdownJumpMount(Script, Engine, 2)) return;
    if (state.roundStats) state.roundStats.p2Kds++;
    if (state.p2Kick) endP2Kick(Script, Engine);
    ga.gameAttributes.h.P2HP = 0;
    ga.gameAttributes.h.p2out = true;
    ga.gameAttributes.h.P2Stuned = false;
    Script.createRecycledActor(Script.getActorType(175), 0, 0, 0);
    Script.startShakingScreen(0.009, 0.62);
    triggerKoSlowMo();
    Script.playSoundOnChannel(Script.getSound(107), 1);
    if (p2Head && actorAlive(p2Head.actor)) {
      pushCallout(dropKind === "high" ? "HEAD KICK KD!" : "DOWN!", p2Head.actor.getXCenter() - 36, p2Head.actor.getY() - 26);
      p2Head.actor.setAngularVelocity(45);
      p2Head.actor.setXVelocity(34);
    }
    Script.runLater(3000, function () { ga.gameAttributes.h.fightOver = true; }, state.p2Body ? state.p2Body.actor : null);
  }

  function dropFighterP1(Script, Engine, p1Head) {
    if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest" && !allowHostDrop) return;
    var ga = Engine.engine;
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) {
      ga.gameAttributes.h.P1HP = Math.max(15, Number(ga.getGameAttribute("P1HP") || 15));
      return;
    }
    if (ga.getGameAttribute("P1out")) return;
    if (p1Head) p1Head._stunCount = 0;
    if (tryMmaKnockdownJumpMount(Script, Engine, 1)) return;
    if (state.roundStats) state.roundStats.p1Kds++;
    if (state.p1Kick) endP1Kick(Script, Engine);
    ga.gameAttributes.h.P1HP = 0;
    ga.gameAttributes.h.P1out = true;
    ga.gameAttributes.h.P1Stun = false;
    Script.createRecycledActor(Script.getActorType(175), 0, 0, 0);
    Script.startShakingScreen(0.009, 0.62);
    triggerKoSlowMo();
    Script.playSoundOnChannel(Script.getSound(107), 1);
    if (p1Head && actorAlive(p1Head.actor)) {
      pushCallout("DOWN!", p1Head.actor.getXCenter() - 24, p1Head.actor.getY() - 26);
      p1Head.actor.setAngularVelocity(-45);
      p1Head.actor.setXVelocity(-34);
    }
    Script.runLater(3000, function () { ga.gameAttributes.h.fightOver = true; }, state.p1Body ? state.p1Body.actor : null);
  }

  // Helper: raise P1's guard arms physically (identical to vanilla blocking physics)
  function holdP1GuardUp(bodyBeh, Script, Engine) {
    if (!bodyBeh || !actorAlive(bodyBeh.actor)) return;
    if (isGuardBroken(true)) {
      releaseP1Guard(bodyBeh, Engine);
      return;
    }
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
    if (Engine && Engine.engine && !Engine.engine.getGameAttribute("P1Stun") && !state.p1Kick) {
      Engine.engine.gameAttributes.h.canPunch = true;
    }
  }

  // Helper: raise P2's guard arms physically (mirror of P1 for 2-Player mode!)
  function holdP2GuardUp(bodyBeh, Script, Engine) {
    if (!bodyBeh || !actorAlive(bodyBeh.actor)) return;
    if (isGuardBroken(false)) {
      releaseP2Guard(bodyBeh, Engine);
      return;
    }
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
    if (Engine && Engine.engine && !Engine.engine.getGameAttribute("P2Stuned") && !state.p2Kick) {
      Engine.engine.gameAttributes.h.canPunch2 = true;
    }
  }

  // ==================== P1 KICK EXECUTION (TOKEN-GUARDED + INPUT BUFFER + STORY SCALING) ====================
  function performP1Kick(kind, Script, Engine, fromBuffer) {
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.boxingMode) return;
    if (window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) return;
    var ga = Engine.engine;
    var now = Date.now();
    if (!isFightScene(Script)) return;
    if (ga.getGameAttribute("RoundOver") || ga.getGameAttribute("fightOver") ||
        ga.getGameAttribute("P1out") || ga.getGameAttribute("P1Stun")) {
      state.p1BufferedKick = null;
      return;
    }

    var p1 = state.p1Body;
    var p2 = state.p2Body;
    if (!p1 || !actorAlive(p1.actor)) return;

    var canPunch = ga.getGameAttribute("canPunch");
    // 210ms Kick Input Buffer for butter-smooth punch-to-kick combos!
    if (state.p1Kick || now < state.p1KickReadyAt || canPunch === false || canPunch === 0) {
      if (!fromBuffer) {
        state.p1BufferedKick = { kind: kind, expires: now + 210 };
      }
      return;
    }
    state.p1BufferedKick = null;

    var isHigh = (kind === "high");
    var storyBonusCd = (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats)
      ? (window.__STORY_FIGHT_ACTIVE__.p1Stats.kickCdBonus || 0) : 0;
    var gpCdMult = (window.__GRAND_PRIX_FIGHT__ && typeof window.__GRAND_PRIX_FIGHT__.kickCdMult === "number")
      ? window.__GRAND_PRIX_FIGHT__.kickCdMult : 1.0;
    var emCdMult = (window.__EXTRA_MODE_FIGHT__ && typeof window.__EXTRA_MODE_FIGHT__.kickCdMult === "number")
      ? window.__EXTRA_MODE_FIGHT__.kickCdMult : 1.0;
    var p1ArchCd = getActiveArchetype(true, Engine);
    var archCdMult = (p1ArchCd && p1ArchCd.id === "kickboxer") ? 0.80 : 1.0;
    var cooldownMs = Math.max(250, Math.round(((isHigh ? 1020 : 690) - storyBonusCd) * gpCdMult * emCdMult * archCdMult));
    state.p1KickReadyAt = now + cooldownMs;
    state.p1KickCooldownTotal = cooldownMs;

    if (isHigh) {
      state.p1HighKickSpam = Math.min(8, state.p1HighKickSpam + 1);
      state.p1LowKickSpam = Math.max(0, state.p1LowKickSpam - 1);
    } else {
      state.p1LowKickSpam = Math.min(8, state.p1LowKickSpam + 1);
      state.p1HighKickSpam = Math.max(0, state.p1HighKickSpam - 1);
    }

    // Briefly lock punches while kicking so player commits to the kick
    ga.gameAttributes.h.canPunch = false;
    var kick = { kind: kind, frame: 0, startMs: now, durMs: isHigh ? 365 : 285 };
    state.p1Kick = kick;
    setLegActorsVisible(Script, true, false);

    // Measured step-in
    var dx = p2 && actorAlive(p2.actor) ? (p2.actor.getXCenter() - p1.actor.getXCenter()) : 90;
    var stepVel = (dx > 115) ? (isHigh ? 14 : 12) : (isHigh ? 8 : 6);
    p1.actor.setXVelocity(stepVel);

    // AI Guard reaction (persisted via state.p2AiBlockUntil so vanilla Updating doesn't wipe it out!)
    if (!ga.getGameAttribute("2player") && p2 && p2._Block === false && !ga.getGameAttribute("P2Stuned") && !isGuardBroken(false)) {
      var diff = Number(ga.getGameAttribute("DifficultyLevel") || 2);
      var p2ArchBlk = getActiveArchetype(false, Engine);
      var archBlkBonus = (p2ArchBlk && (p2ArchBlk.id === "kickboxer" || p2ArchBlk.id === "counter_striker")) ? 0.14
                       : (p2ArchBlk && p2ArchBlk.id === "pressure_brawler") ? -0.08 : 0;
      var blockProb = (isHigh
        ? (0.18 + 0.07 * diff + (state.p1HighKickSpam >= 3 ? 0.22 : 0))
        : (0.14 + 0.06 * diff + (state.p1LowKickSpam >= 3 ? 0.25 : 0))) + archBlkBonus;
      if (Math.random() < blockProb) {
        state.p2AiBlockUntil = now + 440;
        holdP2GuardUp(p2, Script, Engine);
      }
    }

    var tWindup = isHigh ? 80  : 60;
    var tImpact = isHigh ? 175 : 135;
    var tHold   = isHigh ? 275 : 215;
    var tEnd    = isHigh ? 365 : 285;

    Script.playSoundOnChannel(Script.getSound(isHigh ? 109 : 105), 1);

    Script.runLater(tWindup, function () {
      if (state.p1Kick !== kick) return;
      if (ga.getGameAttribute("P1out") || ga.getGameAttribute("P1Stun") || ga.getGameAttribute("RoundOver")) {
        endP1Kick(Script, Engine); return;
      }
      kick.frame = 1;
    }, p1.actor);

    Script.runLater(tImpact, function () {
      if (state.p1Kick !== kick) return;
      if (ga.getGameAttribute("P1out") || ga.getGameAttribute("P1Stun") || ga.getGameAttribute("RoundOver")) {
        endP1Kick(Script, Engine); return;
      }
      kick.frame = 2;
      resolveP1KickHit(isHigh, Script, Engine);
    }, p1.actor);

    Script.runLater(tHold, function () {
      if (state.p1Kick !== kick) return;
      kick.frame = 3;
    }, p1.actor);

    Script.runLater(tEnd, function () {
      if (state.p1Kick !== kick) return;
      endP1Kick(Script, Engine);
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
    var p2Blocking = !isGuardBroken(false) && (!!(p2._Block) || (!!ga.getGameAttribute("2player") && state.p2BlockHeld2P) || (Date.now() < (state.p2AiBlockUntil || 0)));
    var p1Power = Number(ga.getGameAttribute("P1Power") || 0);
    var isCareer = !!ga.getGameAttribute("Career");
    var p1Cfg = getFighterConfig(true, Engine);
    var kickScale = (p1Cfg && typeof p1Cfg.power === "number" && p1Cfg.power > 0) ? p1Cfg.power : 1.0;
    var p1ArchK = getActiveArchetype(true, Engine);
    if (p1ArchK && p1ArchK.id === "kickboxer") kickScale *= 1.15;
    if (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats) {
      kickScale *= (window.__STORY_FIGHT_ACTIVE__.p1Stats.kickMult || 1.0);
    }
    if (window.__GRAND_PRIX_FIGHT__ && typeof window.__GRAND_PRIX_FIGHT__.powerScale === "number") {
      kickScale *= window.__GRAND_PRIX_FIGHT__.powerScale;
    }
    if (window.__EXTRA_MODE_FIGHT__) {
      if (typeof window.__EXTRA_MODE_FIGHT__.powerScale === "number") kickScale *= window.__EXTRA_MODE_FIGHT__.powerScale;
      if (typeof window.__EXTRA_MODE_FIGHT__.kickPowerBonus === "number") kickScale *= window.__EXTRA_MODE_FIGHT__.kickPowerBonus;
    }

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
        pushCallout("LOW KICK!", p2.actor.getXCenter() - 28, p2.actor.getY() - 18);
        ga.gameAttributes.h.Jab = true;
        Script.runLater(200, function () { ga.gameAttributes.h.Jab = false; }, p1.actor);
        return;
      }

      // Blocking now blocks LEG KICKS too! (Drains guard & can shatter guard!)
      if (p2Blocking) {
        Script.playSoundOnChannel(Script.getSound(108), 2);
        p2.actor.setXVelocity(10);
        p1.actor.setXVelocity(-8);
        var brokeLow = applyGuardDrain(false, 16, Script, Engine);
        if (!brokeLow) {
          pushCallout("CHECKED!", p2.actor.getXCenter() - 26, p2.actor.getY() - 14);
          var p2ArchLC = getActiveArchetype(false, Engine);
          if (!ga.getGameAttribute("2player") && p2ArchLC && p2ArchLC.id === "counter_striker") {
            state.p2CounterDueAt = Date.now() + 170;
          }
        }
        state.p1LegChopsOnP2 = Math.max(0, state.p1LegChopsOnP2 - 1);
        return;
      }

      var baseLow = isCareer ? (p1Power >= 5 ? 3 : 2) : 2;
      var lowDmg = Math.max(1, Math.round(baseLow * kickScale));
      if (state.p1LowKickSpam >= 4) lowDmg = 1;
      ga.gameAttributes.h.P2HP = Math.max(0, (ga.getGameAttribute("P2HP") || 0) - lowDmg);
      ga.gameAttributes.h.P1Score = (ga.getGameAttribute("P1Score") || 0) + 1;
      ga.gameAttributes.h.P2PunchAccum = (ga.getGameAttribute("P2PunchAccum") || 0) + 5;
      registerP1CleanHit(Engine, p2.actor, "low_kick", lowDmg);

      Script.playSoundOnChannel(Script.getSound(106), 2);
      Script.startShakingScreen(0.0014, 0.09);
      p2.actor.setXVelocity(12);
      pushCallout("LEG CHOP!", p2.actor.getXCenter() - 28, p2.actor.getY() + 18);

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
        pushCallout("LEG HURT!", p2Head.actor.getXCenter() - 30, p2Head.actor.getY() - 24);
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
          Script.runLater(350, function () {
            if (Script.getCurrentSceneName() !== "Tutorial") return;
            if (!getFirstActor(Script, 42)) {
              try { Script.createRecycledActor(Script.getActorType(42), 0, 0, 0); } catch (e) {}
            }
          }, p1.actor);
        }
        Script.playSoundOnChannel(Script.getSound(107), 2);
        Script.startShakingScreen(0.0035, 0.25);
        p2.actor.setXVelocity(24);
        pushCallout("HEAD KICK!", p2.actor.getXCenter() - 32, p2.actor.getY() - 24);
        ga.gameAttributes.h.Jab = true;
        Script.runLater(200, function () { ga.gameAttributes.h.Jab = false; }, p1.actor);
        return;
      }

      if (p2Blocking) {
        Script.playSoundOnChannel(Script.getSound(108), 2);
        p2.actor.setXVelocity(16);
        p1.actor.setXVelocity(-10);
        var brokeHigh = applyGuardDrain(false, 26, Script, Engine);
        if (!brokeHigh) {
          pushCallout("BLOCKED!", p2.actor.getXCenter() - 28, p2.actor.getY() - 20);
          var p2ArchHC = getActiveArchetype(false, Engine);
          if (!ga.getGameAttribute("2player") && p2ArchHC && p2ArchHC.id === "counter_striker") {
            state.p2CounterDueAt = Date.now() + 165;
          }
        }
        return;
      }

      var headActor = (p2Head && actorAlive(p2Head.actor)) ? p2Head.actor : p2.actor;
      Script.playSoundOnChannel(Script.getSound(107), 2);
      Script.startShakingScreen(0.0028, 0.20);
      triggerHitStop(52);
      spawnShockwave(headActor.getXCenter(), headActor.getYCenter(), 0xff2947, 46);
      playCrowdRoarSfx(0.55);
      p2.actor.setXVelocity(20);
      headActor.setAngularVelocity(14);
      spawnHitParticles(Script, 154, headActor.getXCenter(), headActor.getYCenter(), 7, -180, -30);

      var isClinch = dx < 48;
      var baseHead = isClinch ? 2 : (isCareer ? (3 + (p1Power >= 6 ? 1 : 0)) : 3);
      var headDmg = Math.max(1, Math.round(baseHead * kickScale));
      if (state.p1HighKickSpam >= 2 && headDmg > 2) headDmg = 2;

      // One-Shot KO Mode OR stunned below 50% HP: clean unblocked High Kick drops opponent!
      var p2MaxKick = Math.max(1, Number(ga.getGameAttribute("P2MaxHP") || (p2Head && p2Head._Barend) || 80));
      var p2CurKick = Number(ga.getGameAttribute("P2HP") || 0);
      registerP1CleanHit(Engine, headActor, "high_kick", headDmg);
      if ((window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.oneShot) ||
          (ga.getGameAttribute("P2Stuned") && Date.now() >= state.p2StunGraceUntil && (p2CurKick / p2MaxKick) <= 0.50)) {
        state.koFlashUntil = Date.now() + 95;
        dropFighterP2(Script, Engine, p2Head, "high");
        return;
      }

      ga.gameAttributes.h.P2HP = Math.max(0, (ga.getGameAttribute("P2HP") || 0) - headDmg);
      ga.gameAttributes.h.P1Score = (ga.getGameAttribute("P1Score") || 0) + 2;
      ga.gameAttributes.h.P2PunchAccum = (ga.getGameAttribute("P2PunchAccum") || 0) + 10;
      pushCallout("HEAD KICK!", headActor.getXCenter() - 32, headActor.getY() - 24);

      var hpLeft = ga.getGameAttribute("P2HP") || 0;
      var clutchBonus = (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats)
        ? (window.__STORY_FIGHT_ACTIVE__.p1Stats.clutchBonus || 0) * 0.5 : 0;
      var stunChance = (isClinch ? 0.03 : Math.max(0.02, 0.075 - 0.025 * Math.max(0, state.p1HighKickSpam - 1))) + clutchBonus;
      if (hpLeft <= 0) {
        dropFighterP2(Script, Engine, p2Head, "high");
      } else if (Math.random() < stunChance && p2Head) {
        p2Head._stunCount = 2.2;
        ga.gameAttributes.h.P2Stuned = true;
        state.p2WasStunned = true;
        state.p2StunGraceUntil = Date.now() + 280;
        pushCallout("ROCKED!", headActor.getXCenter() - 24, headActor.getY() - 38);
        spawnStunStars(Script, headActor);
      }
    }
  }

  // ==================== P2 (AI & 2-PLAYER) KICK EXECUTION ====================
  function performP2Kick(kind, Script, Engine) {
    if (window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) return;
    if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.boxingMode) return;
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
      var cd2 = isHigh ? 1020 : 690;
      state.p2KickReadyAt = now + cd2;
      state.p2KickCooldownTotal = cd2;
      ga.gameAttributes.h.canPunch2 = false;
    }
    var kick2 = { kind: kind, frame: 0, startMs: now, durMs: isHigh ? 365 : 285 };
    state.p2Kick = kick2;
    setLegActorsVisible(Script, false, false);

    p2.actor.setXVelocity(isHigh ? -11 : -8);

    var diff = Number(ga.getGameAttribute("DifficultyLevel") || 2);
    var tWindup = is2P ? (isHigh ? 80 : 60) : (isHigh ? Math.max(75, 115 - diff * 10) : Math.max(55, 85 - diff * 8));
    var tImpact = is2P ? (isHigh ? 175 : 135) : (isHigh ? Math.max(160, 220 - diff * 15) : Math.max(125, 170 - diff * 12));
    var tHold   = isHigh ? 275 : 215;
    var tEnd    = isHigh ? 365 : 285;

    Script.playSoundOnChannel(Script.getSound(isHigh ? 109 : 105), 2);

    Script.runLater(tWindup, function () {
      if (state.p2Kick !== kick2) return;
      if (ga.getGameAttribute("p2out") || ga.getGameAttribute("P2Stuned") || ga.getGameAttribute("RoundOver")) {
        endP2Kick(Script, Engine); return;
      }
      kick2.frame = 1;
    }, p2.actor);

    Script.runLater(tImpact, function () {
      if (state.p2Kick !== kick2) return;
      if (ga.getGameAttribute("p2out") || ga.getGameAttribute("P2Stuned") || ga.getGameAttribute("RoundOver")) {
        endP2Kick(Script, Engine); return;
      }
      kick2.frame = 2;
      resolveP2KickHit(isHigh, Script, Engine);
    }, p2.actor);

    Script.runLater(tHold, function () {
      if (state.p2Kick !== kick2) return;
      kick2.frame = 3;
    }, p2.actor);

    Script.runLater(tEnd, function () {
      if (state.p2Kick !== kick2) return;
      endP2Kick(Script, Engine);
    }, p2.actor);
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
    // Holding Block (Z in 1P / A in 2P) keeps P1's guard up EVEN WHILE ROCKED (unless guard is broken!)
    var p1Blocking = !isGuardBroken(true) && (!!(p1._Block) || (is2P ? state.p1BlockHeld2P : Script.isKeyDown("action1")));

    if (!isHigh) {
      if (dx < 26 || dx > 164) return;

      // Blocking blocks P2/AI leg kicks too!
      if (p1Blocking) {
        state.p1LastBlockMs = Date.now();
        Script.playSoundOnChannel(Script.getSound(108), 1);
        p1.actor.setXVelocity(-10);
        p2.actor.setXVelocity(8);
        applyGuardDrain(true, 16, Script, Engine);
        return;
      }

      var p2CfgK = getFighterConfig(false, Engine);
      var p2KScale = (p2CfgK && typeof p2CfgK.power === "number" && p2CfgK.power > 0) ? p2CfgK.power : 1.0;
      var guardReduce = (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats)
        ? (window.__STORY_FIGHT_ACTIVE__.p1Stats.guardReduce || 0) : 0;
      var lowDmg = Math.max(1, Math.round((isCareer ? 3 : 2) * p2KScale * (1 - guardReduce * 0.5)));
      ga.gameAttributes.h.P1HP = Math.max(0, (ga.getGameAttribute("P1HP") || 0) - lowDmg);
      ga.gameAttributes.h.P2Score = (ga.getGameAttribute("P2Score") || 0) + 1;
      ga.gameAttributes.h.P1PunchAccum = Number(ga.getGameAttribute("P1PunchAccum") || 0) + 5;
      registerP2CleanHit("low_kick");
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
        state.p1LastBlockMs = Date.now();
        Script.playSoundOnChannel(Script.getSound(108), 1);
        var brokeP1H = applyGuardDrain(true, 26, Script, Engine);
        var gLvl = (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats)
          ? (window.__STORY_FIGHT_ACTIVE__.p1Stats.guard || 1) : 1;
        p1.actor.setXVelocity(-Math.max(4, 15 - gLvl));
        if (!brokeP1H && gLvl >= 5) {
          p2.actor.setXVelocity(10 + gLvl);
          pushCallout("BLOCKED!", p1.actor.getXCenter() - 26, p1.actor.getY() - 20);
        }
        return;
      }

      var headActor = (p1Head && actorAlive(p1Head.actor)) ? p1Head.actor : p1.actor;
      registerP2CleanHit("high_kick");
      Script.playSoundOnChannel(Script.getSound(107), 3);
      Script.startShakingScreen(0.0028, 0.20);
      p1.actor.setXVelocity(-20);
      headActor.setAngularVelocity(-15);
      spawnHitParticles(Script, 30, headActor.getXCenter(), headActor.getYCenter(), 7, -150, -20);

      // Caught UNBLOCKED while rocked OR One-Shot KO Mode -> dropped!
      if ((window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.oneShot) ||
          (ga.getGameAttribute("P1Stun") && Date.now() >= state.p1StunGraceUntil)) {
        state.koFlashUntil = Date.now() + 95;
        dropFighterP1(Script, Engine, p1Head);
        return;
      }

      var p2CfgH = getFighterConfig(false, Engine);
      var p2HScale = (p2CfgH && typeof p2CfgH.power === "number" && p2CfgH.power > 0) ? p2CfgH.power : 1.0;
      var headDmg = Math.max(2, Math.round(((dx < 48) ? 3 : (isCareer ? 5 : 4)) * p2HScale));
      ga.gameAttributes.h.P1HP = Math.max(0, (ga.getGameAttribute("P1HP") || 0) - headDmg);
      ga.gameAttributes.h.P2Score = (ga.getGameAttribute("P2Score") || 0) + 2;
      ga.gameAttributes.h.P1PunchAccum = Number(ga.getGameAttribute("P1PunchAccum") || 0) + 14;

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
    if (!ga.getGameAttribute("P1out") || ga.getGameAttribute("p2out")) return false;
    if (refBeh._StoppingIt || refBeh._UP) return false;
    if (refBeh._Count < 1) return false;

    var now = Date.now();
    if (now - state.lastSpaceTapMs < 40) return true;
    state.lastSpaceTapMs = now;

    var gain = Number(refBeh._GetUpChance);
    if (!gain || gain < 5) gain = 12;
    var heartLvl = 1;
    if (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats) {
      heartLvl = window.__STORY_FIGHT_ACTIVE__.p1Stats.heart || 1;
      gain += Math.floor((window.__STORY_FIGHT_ACTIVE__.p1Stats.chin || 1) / 4) + Math.floor(heartLvl * 0.75);
    }
    if (typeof refBeh._GetUpBar !== "number" || isNaN(refBeh._GetUpBar)) refBeh._GetUpBar = 0;

    if (refBeh._GetUpBar < 200) {
      try { Script.playSound(Script.getSound(108)); } catch (e) {}
      refBeh._GetUpBar = Math.min(200, refBeh._GetUpBar + gain);
    }

    if (!refBeh._UP && refBeh._GetUpBar >= 200) {
      refBeh._UP = true;
      var curHp = Number(ga.getGameAttribute("P1HP") || 0);
      var wakeHeal = 14 + Math.min(18, (heartLvl - 1) * 2);
      if (curHp <= 12) {
        ga.gameAttributes.h.P1HP = curHp + wakeHeal;
      }
      if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
        window.BSMMA_ONLINE.sendData({ t: "getup_bar", side: "p1", bar: 200, up: true, hp: ga.gameAttributes.h.P1HP });
      }
      try { Script.stopSoundOnChannel(15); } catch (e) {}
      var fadeOut = Script.createFadeOut(0.2, 0);
      var fadeIn  = Script.createFadeIn(0.2, 0);
      Script.reloadCurrentScene(fadeOut, fadeIn);
    } else if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
      window.BSMMA_ONLINE.sendData({ t: "getup_bar", side: "p1", bar: Math.round(refBeh._GetUpBar), up: false });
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
      if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
        window.BSMMA_ONLINE.sendData({ t: "getup_bar", side: "p2", bar: 200, up: true, hp: ga.gameAttributes.h.P2HP });
      }
      try { Script.stopSoundOnChannel(15); } catch (e) {}
      var fadeOut = Script.createFadeOut(0.2, 0);
      var fadeIn  = Script.createFadeIn(0.2, 0);
      Script.reloadCurrentScene(fadeOut, fadeIn);
    } else if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
      window.BSMMA_ONLINE.sendData({ t: "getup_bar", side: "p2", bar: Math.round(refBeh._GetUpBar), up: false });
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
    var AE146    = HX["scripts.ActorEvents_146"]; // In-fight Home button
    var AE188    = HX["scripts.ActorEvents_188"]; // In-fight Pause button
    var AE173    = HX["scripts.ActorEvents_173"]; // P1 custom shorts overlay
    var AE192    = HX["scripts.ActorEvents_192"]; // In-game Fight Now button on main menu
    var AE52     = HX["scripts.ActorEvents_52"];  // In-game Career button on main menu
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
    var AE242    = HX["scripts.ActorEvents_242"]; // P1 front glove overlay
    var AE244    = HX["scripts.ActorEvents_244"]; // P1 back glove overlay

    if (!Script || !Engine || !AE0 || !AE8 || !BitmapData) return;
    installed = true;

    // Preload all 5-venue backdrops, octagon rings, and ref backgrounds
    preloadAllVenueBitmaps(BitmapData);

    // Direct Web Audio API Fight Sound Engine (bypasses Stencyl/Howler's broken preload:false pipeline!)
    // Plays all 18 active assets/audio/sound-*.mp3 files natively on BOTH http:// and double-click file://
    if (!Script.__bsmmaDirectAudio) {
      Script.__bsmmaDirectAudio = true;
      var FIGHT_SOUND_IDS = [105, 106, 107, 108, 109, 110, 183, 184, 185, 186, 208, 210, 211, 212, 213, 214, 217, 250];
      var decodedBuffers = Object.create(null);
      var loadingBuffers = Object.create(null);
      var activeChannels = Object.create(null);
      var masterFightVol = 1.0;

      var isMutedSnd209 = function (snd) {
        if (!snd) return false;
        if (snd.ID === 209 || snd.id === 209) return true;
        try {
          var s209 = Script.getSound(209);
          if (s209 && snd === s209) return true;
        } catch (e) {}
        return false;
      };

      var getSoundUrl = function (sid) {
        var rel = "assets/audio/sound-" + sid + ".mp3";
        if (window.__FILE_ASSETS__ && window.__FILE_ASSETS__[rel]) {
          return window.__FILE_ASSETS__[rel];
        }
        return "./" + rel;
      };

      var decodeBase64DataUriToArrayBuffer = function (uri) {
        var comma = uri.indexOf(",");
        var b64 = comma >= 0 ? uri.slice(comma + 1) : uri;
        var bin = atob(b64);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes.buffer;
      };

      var loadFightSoundBuffer = function (sid) {
        if (!sid || sid === 209 || decodedBuffers[sid] || loadingBuffers[sid]) return;
        var ctx = getModAudioCtx();
        if (!ctx) return;
        loadingBuffers[sid] = true;
        var rel = "assets/audio/sound-" + sid + ".mp3";
        var finishDecode = function (arrBuf) {
          try {
            ctx.decodeAudioData(arrBuf.slice(0), function (buf) {
              decodedBuffers[sid] = buf;
              delete loadingBuffers[sid];
            }, function () {
              delete loadingBuffers[sid];
            });
          } catch (e) {
            delete loadingBuffers[sid];
          }
        };
        if (window.__FILE_ASSETS__ && window.__FILE_ASSETS__[rel]) {
          try {
            finishDecode(decodeBase64DataUriToArrayBuffer(window.__FILE_ASSETS__[rel]));
          } catch (e) {
            delete loadingBuffers[sid];
          }
          return;
        }
        if (typeof window.fetch === "function") {
          window.fetch("./" + rel).then(function (r) { return r.arrayBuffer(); }).then(finishDecode).catch(function () {
            delete loadingBuffers[sid];
          });
        } else {
          delete loadingBuffers[sid];
        }
      };

      var preloadAllFightSounds = function () {
        for (var i = 0; i < FIGHT_SOUND_IDS.length; i++) {
          loadFightSoundBuffer(FIGHT_SOUND_IDS[i]);
        }
      };

      // Preload on first interaction & immediately if context is already running
      preloadAllFightSounds();
      ["pointerdown", "keydown", "touchstart"].forEach(function (evName) {
        window.addEventListener(evName, function () { preloadAllFightSounds(); }, { passive: true });
      });

      var stopFightChannel = function (ch) {
        var entry = activeChannels[ch];
        if (!entry) return;
        try {
          if (entry.source && typeof entry.source.stop === "function") entry.source.stop();
          if (entry.audio && typeof entry.audio.pause === "function") { entry.audio.pause(); entry.audio.currentTime = 0; }
        } catch (e) {}
        delete activeChannels[ch];
      };

      var playDirectFightSound = function (snd, ch, loop) {
        if (!snd || isMutedSnd209(snd) || window.__BSMMA_MUTED__ || masterFightVol <= 0.001) return;
        var sid = Number(snd.ID || snd.id || 0);
        if (!sid || sid === 209) return;

        var vol = (typeof snd.volume === "number" && snd.volume > 0 ? Math.min(1, snd.volume) : 0.92) * masterFightVol;
        // Keep looping background music slightly softer so punches/kicks/bells cut through cleanly
        if (loop || sid === 186) vol *= 0.45;

        if (ch !== null && ch !== undefined) stopFightChannel(ch);

        var ctx = getModAudioCtx();
        var buf = decodedBuffers[sid];
        if (ctx && buf) {
          try {
            if (ctx.state === "suspended") ctx.resume().catch(function () {});
            var src = ctx.createBufferSource();
            var gain = ctx.createGain();
            src.buffer = buf;
            src.loop = !!loop;
            gain.gain.setValueAtTime(Math.max(0.01, Math.min(1, vol)), ctx.currentTime);
            src.connect(gain);
            gain.connect(ctx.destination);
            if (typeof ctx.createMediaStreamDestination === "function") {
              if (!window.__BSMMA_ONLINE_AUDIO_DEST__) {
                try {
                  window.__BSMMA_ONLINE_AUDIO_DEST__ = ctx.createMediaStreamDestination();
                  window.__BSMMA_ONLINE_AUDIO_STREAM__ = window.__BSMMA_ONLINE_AUDIO_DEST__.stream;
                } catch (e) {}
              }
              if (window.__BSMMA_ONLINE_AUDIO_DEST__) {
                try { gain.connect(window.__BSMMA_ONLINE_AUDIO_DEST__); } catch (e) {}
              }
            }
            src.start(0);
            if (ch !== null && ch !== undefined) {
              activeChannels[ch] = { source: src, gain: gain };
              src.onended = function () {
                if (activeChannels[ch] && activeChannels[ch].source === src) delete activeChannels[ch];
              };
            }
            return;
          } catch (e) {}
        }

        // Kick off buffer decode for future instant zero-latency plays, and play HTML5 Audio immediately now!
        loadFightSoundBuffer(sid);
        try {
          var a = new Audio(getSoundUrl(sid));
          a.volume = Math.max(0.05, Math.min(1, vol));
          a.loop = !!loop;
          a.play().catch(function () {});
          if (ch !== null && ch !== undefined) {
            activeChannels[ch] = { audio: a };
            a.onended = function () {
              if (activeChannels[ch] && activeChannels[ch].audio === a) delete activeChannels[ch];
            };
          }
        } catch (e) {}
      };

      var origGetSound = typeof Script.getSound === "function" ? Script.getSound : null;
      if (origGetSound) {
        Script.getSound = function (id) {
          var res = origGetSound.apply(this, arguments);
          if (res) return res;
          if (typeof id === "number" && id > 0) return { ID: id, volume: 1 };
          return null;
        };
      }
      Script.playSound = function (snd) {
        playDirectFightSound(snd, null, false);
      };
      Script.playSoundOnChannel = function (snd, ch) {
        playDirectFightSound(snd, ch, false);
      };
      Script.loopSound = function (snd) {
        playDirectFightSound(snd, "loop_" + (snd ? snd.ID : 0), true);
      };
      Script.loopSoundOnChannel = function (snd, ch) {
        playDirectFightSound(snd, ch, true);
      };
      Script.stopSoundOnChannel = function (ch) {
        stopFightChannel(ch);
      };
      var stopAllFightChannels = function () {
        Object.keys(activeChannels).forEach(stopFightChannel);
      };
      window.stopAllFightAudio = stopAllFightChannels;

      Script.setVolumeForAllSounds = function (v) {
        masterFightVol = Math.max(0, Math.min(1, Number(v)));
        if (masterFightVol <= 0.001) {
          stopAllFightChannels();
        }
      };
    }

    // Allow mouse clicks on native OnScreenButton actors (BLOCK, UPPERCUT, CROSS, JAB) when Touch Controls are forced ON
    // AND give all 4 buttons the exact same crisp flat-drop press animation as HI KICK & LO KICK!
    // CRITICAL FOR ONLINE MODE: Suppress Stencyl's raw simulateKeyPress/Release inside OnScreenButton during Online Fights
    // BEFORE origM runs, so tapping UPPERCUT/CROSS/JAB/BLOCK on Guest's phone NEVER triggers Player 1!
    var suppressOsbSim = false;
    if (typeof Script.simulateKeyPress === "function" && !Script.__bsmmaOsbSimPatched) {
      Script.__bsmmaOsbSimPatched = true;
      var origSimPress = Script.simulateKeyPress;
      var origSimRel = Script.simulateKeyRelease;
      Script.simulateKeyPress = function () {
        if (suppressOsbSim) return;
        return origSimPress.apply(this, arguments);
      };
      Script.simulateKeyRelease = function () {
        if (suppressOsbSim) return;
        return origSimRel.apply(this, arguments);
      };
    }

    var OnScreenBtn = HX["scripts.Design_26_26_OnScreenButton"];
    if (OnScreenBtn && OnScreenBtn.prototype && typeof OnScreenBtn.prototype.init === "function" && !OnScreenBtn.prototype.__bsmmaClickPatched) {
      OnScreenBtn.prototype.__bsmmaClickPatched = true;
      var applyOsbPressVisual = function (beh) {
        try {
          var act = beh && beh.actor;
          if (!act) return;
          var down = !!(beh._Down || (beh._TouchingIDs && beh._TouchingIDs.length > 0));
          if (typeof act.__bsmmaBtnOrigY !== "number" && typeof act.getY === "function") {
            act.__bsmmaBtnOrigY = act.getY();
          }
          if (typeof act.__bsmmaBtnOrigY === "number" && typeof act.setY === "function") {
            act.setY(act.__bsmmaBtnOrigY + (down ? 3 : 0));
          }
          if (typeof act.set_alpha === "function") {
            act.set_alpha(down ? 0.80 : 1.0);
          }
        } catch (e) {}
      };
      var origOsbInit = OnScreenBtn.prototype.init;
      OnScreenBtn.prototype.init = function () {
        if (window.__SHOW_MOBILE_CONTROLS__ && !("ontouchstart" in window)) {
          this._EnableMultiTouch = false;
        }
        var rInit = origOsbInit.apply(this, arguments);
        if (this.actor) {
          if (!Array.isArray(state.osbActors)) state.osbActors = [];
          if (state.osbActors.indexOf(this.actor) === -1) state.osbActors.push(this.actor);
        }
        return rInit;
      };
      var OSB_CTRL_TO_ACTION = { right: "jab", left: "cross", action2: "uppercut", action1: "block" };
      ["_event_OnActor", "_event_OnActor2", "_event_OnActor3", "_event_OnActor4", "_event_MultiTouch", "_event_MultiTouch2", "_event_MultiTouch3"].forEach(function (mName) {
        if (typeof OnScreenBtn.prototype[mName] === "function") {
          var origM = OnScreenBtn.prototype[mName];
          OnScreenBtn.prototype[mName] = function () {
            // Never let standing mobile buttons steal touches while grappling is active!
            if (window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) return;
            var wasDown = !!(this._Down || (this._TouchingIDs && this._TouchingIDs.length > 0));
            var inOnline = !!window.__ONLINE_FIGHT_ACTIVE__;
            var res;
            if (inOnline) {
              suppressOsbSim = true;
              try {
                res = origM.apply(this, arguments);
              } finally {
                suppressOsbSim = false;
              }
            } else {
              res = origM.apply(this, arguments);
            }
            applyOsbPressVisual(this);
            if (inOnline) {
              var isNowDown = !!(this._Down || (this._TouchingIDs && this._TouchingIDs.length > 0));
              var actName = OSB_CTRL_TO_ACTION[this._Control];
              if (actName && isNowDown !== wasDown) {
                if (window.__ONLINE_ROLE__ === "guest") {
                  if (typeof window.BSMMA_ONLINE_INJECT_P2 === "function") {
                    window.BSMMA_ONLINE_INJECT_P2(actName, isNowDown);
                  }
                  if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput(actName, isNowDown);
                } else if (window.__ONLINE_ROLE__ === "host") {
                  if (typeof window.BSMMA_ONLINE_INJECT_P1 === "function") {
                    window.BSMMA_ONLINE_INJECT_P1(actName, isNowDown);
                  }
                  if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput(actName, isNowDown);
                }
              }
            }
            return res;
          };
        }
      });
    }

    // Lock out Home (AE146) & Pause (AE188) buttons during any Knockdown / Ref Countdown OR Online Fight!
    var isKnockdownLocked = function () {
      try {
        if (!isFightScene(Script)) return false;
        if (window.__ONLINE_FIGHT_ACTIVE__) return true;
        var gaK = Engine && Engine.engine ? Engine.engine : null;
        if (!gaK) return false;
        return !!(getFirstActor(Script, 94) || gaK.getGameAttribute("P1out") || gaK.getGameAttribute("p2out"));
      } catch (e) { return false; }
    };

    window.BSMMA_IS_IN_FIGHT_SCENE = function () {
      return !!(Script && isFightScene(Script));
    };

    // Cleanly abort an active Stencyl fight scene back to the idle menu scene (stops all fight SFX & physics)
    function stopVictoryRoarAudio() {
      if (window.__BSMMA_VICTORY_ROAR__) {
        try {
          window.__BSMMA_VICTORY_ROAR__.pause();
          window.__BSMMA_VICTORY_ROAR__.currentTime = 0;
        } catch (e) {}
        window.__BSMMA_VICTORY_ROAR__ = null;
      }
    }

    window.exitFightToMenuScene = function () {
      try {
        stopVictoryRoarAudio();
        if (window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.stopRecording === "function") window.BSMMA_REPLAY.stopRecording();
        if (state.subFinishTimer) { clearTimeout(state.subFinishTimer); state.subFinishTimer = null; }
        if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.cleanup === "function") window.BSMMA_GRAPPLING.cleanup();
        if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
        if (Engine && Engine.engine) {
          if (typeof Engine.engine.unpause === "function") {
            try { Engine.engine.unpause(); } catch (e) {}
          }
          if (isFightScene(Script)) {
            var sId = Script.getIDForScene("menu");
            if (typeof sId === "number" && sId >= 0) {
              Script.switchScene(sId, null, null);
            }
          }
        }
      } catch (e) {}
    };

    // Bridge for Grappling Lab (Test Mode) — safe alpha hide/show & exact fighter IDs (ZERO Box2D joint fighting!)
    var hiddenGrappleActors = [];
    function collectFighterActors(rootActor, outSet) {
      if (!rootActor || !actorAlive(rootActor)) return;
      var visitedBodies = [];
      var queue = [];
      if (rootActor.body) {
        visitedBodies.push(rootActor.body);
        queue.push(rootActor.body);
      }
      if (outSet.indexOf(rootActor) === -1) outSet.push(rootActor);
      var guard = 0;
      while (queue.length && guard++ < 64) {
        var b = queue.shift();
        try {
          var je = b.getJointList ? b.getJointList() : b.m_jointList;
          while (je) {
            var other = je.other;
            if (other && visitedBodies.indexOf(other) === -1) {
              visitedBodies.push(other);
              queue.push(other);
              var u = other.getUserData ? other.getUserData() : other.m_userData;
              if (u && actorAlive(u) && outSet.indexOf(u) === -1) outSet.push(u);
            }
            je = je.next;
          }
        } catch (e) {}
      }
    }

    window.__BSMMA_GRAPPLE_BRIDGE__ = {
      getVenue: function () {
        try { return getActiveVenue(Engine, Script); } catch (e) { return "ufc"; }
      },
      getP1Char: function () {
        if (state.lastFightCfg && state.lastFightCfg.p1Char != null) return Number(state.lastFightCfg.p1Char);
        var ga = Engine && Engine.engine;
        return ga ? Number(ga.getGameAttribute("Player1Character") || 1) : 1;
      },
      getP2Char: function () {
        if (state.lastFightCfg && state.lastFightCfg.p2Char != null) return Number(state.lastFightCfg.p2Char);
        var ga = Engine && Engine.engine;
        return ga ? Number(ga.getGameAttribute("player2Character") || 2) : 2;
      },
      getDistance: function () {
        var b1 = state.p1Body && actorAlive(state.p1Body.actor) ? state.p1Body.actor : null;
        var b2 = state.p2Body && actorAlive(state.p2Body.actor) ? state.p2Body.actor : null;
        if (!b1 || !b2) return 120;
        return Math.abs(b2.getXCenter() - b1.getXCenter());
      },
      getFighterMidPct: function () {
        var b1 = state.p1Body && actorAlive(state.p1Body.actor) ? state.p1Body.actor : null;
        var b2 = state.p2Body && actorAlive(state.p2Body.actor) ? state.p2Body.actor : null;
        if (!b1 || !b2) return 0.5;
        var mid = (b1.getXCenter() + b2.getXCenter()) * 0.5;
        var sceneW = (Engine && Engine.engine && Engine.engine.sceneWidth) ? Engine.engine.sceneWidth : 640;
        return Math.max(0.28, Math.min(0.72, mid / Math.max(320, sceneW)));
      },
      setFightersVisible: function (vis) {
        try {
          if (!vis) {
            if (state.p1Kick) endP1Kick(Script, Engine);
            if (state.p2Kick) endP2Kick(Script, Engine);
            hiddenGrappleActors = [];
            if (state.p1Body && state.p1Body.actor) collectFighterActors(state.p1Body.actor, hiddenGrappleActors);
            if (state.p2Body && state.p2Body.actor) collectFighterActors(state.p2Body.actor, hiddenGrappleActors);
            if (state.p1HeadBeh && state.p1HeadBeh.actor) collectFighterActors(state.p1HeadBeh.actor, hiddenGrappleActors);
            if (state.p2HeadBeh && state.p2HeadBeh.actor) collectFighterActors(state.p2HeadBeh.actor, hiddenGrappleActors);
            var extraLimbIds = [18, 20, 83, 26, 14, 76, 16, 81];
            for (var li = 0; li < extraLimbIds.length; li++) {
              try {
                var elist = Script.getActorsOfType(Script.getActorType(extraLimbIds[li]));
                if (elist) {
                  for (var ej = 0; ej < elist.length; ej++) {
                    if (actorAlive(elist[ej]) && hiddenGrappleActors.indexOf(elist[ej]) === -1) {
                      hiddenGrappleActors.push(elist[ej]);
                    }
                  }
                }
              } catch (e) {}
            }
            for (var i = 0; i < hiddenGrappleActors.length; i++) {
              var a = hiddenGrappleActors[i];
              if (actorAlive(a) && typeof a.set_alpha === "function") a.set_alpha(0);
            }
            // Also hide the 4 native standing mobile pads so morphed grappling pads NEVER overlap them!
            if (Array.isArray(state.osbActors)) {
              for (var oi = 0; oi < state.osbActors.length; oi++) {
                var oa = state.osbActors[oi];
                if (actorAlive(oa) && typeof oa.set_alpha === "function") oa.set_alpha(0);
              }
            }
          } else {
            for (var j = 0; j < hiddenGrappleActors.length; j++) {
              var a2 = hiddenGrappleActors[j];
              if (actorAlive(a2) && typeof a2.set_alpha === "function") a2.set_alpha(1);
            }
            hiddenGrappleActors = [];
            if (Array.isArray(state.osbActors)) {
              for (var oj = 0; oj < state.osbActors.length; oj++) {
                var oa2 = state.osbActors[oj];
                if (actorAlive(oa2) && typeof oa2.set_alpha === "function") oa2.set_alpha(1);
              }
            }
          }
        } catch (e) {}
      },
      callout: function (text, x, y) {
        try { pushCallout(text, x, y); } catch (e) {}
      },
      shockwave: function (x, y, color, radius) {
        try { spawnShockwave(x, y, color || 0xfacc15, radius || 46); } catch (e) {}
      },
      shake: function (mag, dur) {
        try { Script.startShakingScreen(mag || 0.007, dur || 0.22); } catch (e) {}
      },
      crowdRoar: function (intensity) {
        try { playCrowdRoarSfx(typeof intensity === "number" ? intensity : 0.72); } catch (e) {}
      },
      playFinishSfx: function () {
        try {
          playCrowdRoarSfx(1.0);
          Script.playSoundOnChannel(Script.getSound(107), 1);
          // Play the real arena victory crowd roar (sound-185.mp3) so it roars cleanly through wave-off & Post-Fight Stats!
          if (!window.__BSMMA_MUTED__) {
            try {
              if (window.__BSMMA_VICTORY_ROAR__) {
                window.__BSMMA_VICTORY_ROAR__.pause();
                window.__BSMMA_VICTORY_ROAR__.currentTime = 0;
              }
              var roarSrc = (window.__FILE_ASSETS__ && window.__FILE_ASSETS__["assets/audio/sound-185.mp3"])
                ? window.__FILE_ASSETS__["assets/audio/sound-185.mp3"]
                : "./assets/audio/sound-185.mp3";
              var ra = new Audio(roarSrc);
              ra.volume = 0.85;
              window.__BSMMA_VICTORY_ROAR__ = ra;
              var rp = ra.play();
              if (rp && typeof rp.catch === "function") rp.catch(function () {});
            } catch (e2) {}
          }
          // Punchy Web Audio finish boom so G&P TKO & Submissions always hit HARD!
          var ctx = getModAudioCtx();
          if (ctx && !window.__BSMMA_MUTED__) {
            var t0 = ctx.currentTime;
            var osc = ctx.createOscillator();
            var gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(140, t0);
            osc.frequency.exponentialRampToValueAtTime(36, t0 + 0.32);
            gain.gain.setValueAtTime(0.42, t0);
            gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + 0.38);
          }
        } catch (e) {}
      },
      recordStrike: function (attackerSide) {
        if (attackerSide === 1) {
          if (state.fightStats) state.fightStats.p1Strikes = (state.fightStats.p1Strikes || 0) + 1;
          if (state.roundStats) state.roundStats.p1Strikes = (state.roundStats.p1Strikes || 0) + 1;
        } else {
          if (state.fightStats) state.fightStats.p2Strikes = (state.fightStats.p2Strikes || 0) + 1;
          if (state.roundStats) state.roundStats.p2Strikes = (state.roundStats.p2Strikes || 0) + 1;
        }
      },
      finishFight: function (loserSide, methodLabel, keepHidden, isSubmission, subName) {
        if (!keepHidden) this.setFightersVisible(true);
        var ga = Engine && Engine.engine;
        if (ga && ga.gameAttributes && ga.gameAttributes.h) {
          // Instant Referee Wave-Off for Submission & G&P TKO:
          // Never set RoundOver or p2out/P1out so Stencyl NEVER spawns a 10-count, Coach Advice, or bell round-cycling!
          state.lastDropKind = isSubmission ? "submission" : "gnp";
          state.lastSubName = isSubmission ? String(subName || "SUBMISSION").toUpperCase() : null;
          state.submissionWinner = (loserSide === 2 ? 1 : 2);
          state.lastKoWasKick = false;
          if (state.p1Kick) endP1Kick(Script, Engine);
          if (state.p2Kick) endP2Kick(Script, Engine);
          ga.gameAttributes.h.RoundOver = false;
          ga.gameAttributes.h.Timer = Math.max(5, Number(ga.gameAttributes.h.Timer || 30));
          if (loserSide === 2) {
            ga.gameAttributes.h.P2HP = 0;
            ga.gameAttributes.h.P2Stuned = false;
            ga.gameAttributes.h.p2out = false;
          } else {
            ga.gameAttributes.h.P1HP = 0;
            ga.gameAttributes.h.P1Stun = false;
            ga.gameAttributes.h.P1out = false;
          }
          Script.startShakingScreen(0.009, 0.48);
          if (window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.freezeFinish === "function") {
            window.BSMMA_REPLAY.freezeFinish(methodLabel || (isSubmission ? "SUBMISSION REPLAY" : "TKO REPLAY"), 420);
          }
          triggerKoSlowMo();
          this.playFinishSfx();
          if (state.subFinishTimer) { clearTimeout(state.subFinishTimer); state.subFinishTimer = null; }
          state.subFinishTimer = setTimeout(function () {
            state.subFinishTimer = null;
            try {
              if (!isFightScene(Script)) return;
              if (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
                window.BSMMA_ONLINE.sendData({
                  t: "fight_stats",
                  stats: state.fightStats || {},
                  judgeCards: state.judgeCards || [],
                  lastScoredRound: state.lastScoredRound || 0
                });
              }
              if (window.__ONLINE_FIGHT_ACTIVE__ && typeof window.BSMMA_ONLINE_ON_MATCH_END === "function") {
                window.BSMMA_ONLINE_ON_MATCH_END(loserSide === 2 ? "host" : "guest");
              }
              // Clean up grappling canvas FIRST so the 2 grappling fighters NEVER overlay Post-Fight Stats!
              if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.cleanup === "function") {
                window.BSMMA_GRAPPLING.cleanup();
              }
              // Pause Stencyl & stop ALL fight + crowd roar audio cleanly when Post-Fight Stats opens!
              stopVictoryRoarAudio();
        if (window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.stopRecording === "function") window.BSMMA_REPLAY.stopRecording();
              if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
              if (Engine && Engine.engine && typeof Engine.engine.pause === "function") {
                Engine.engine.pause();
              }
              if (typeof state.triggerSubmissionPostFight === "function") {
                state.triggerSubmissionPostFight();
              }
            } catch (e) {}
          }, 3000);
          return;
        }
      }
    };
    if (AE146 && AE146.prototype && !AE146.prototype.__bsmmaKdGuard) {
      AE146.prototype.__bsmmaKdGuard = true;
      if (typeof AE146.prototype._customEvent_onActor === "function") {
        var origHomeClick = AE146.prototype._customEvent_onActor;
        AE146.prototype._customEvent_onActor = function () {
          if (isKnockdownLocked()) return;
          return origHomeClick.apply(this, arguments);
        };
      }
      if (typeof AE146.prototype._event_OnActor === "function") {
        var origHomeEv = AE146.prototype._event_OnActor;
        AE146.prototype._event_OnActor = function () {
          if (isKnockdownLocked()) return;
          return origHomeEv.apply(this, arguments);
        };
      }
    }
    if (AE188 && AE188.prototype && !AE188.prototype.__bsmmaKdGuard) {
      AE188.prototype.__bsmmaKdGuard = true;
      if (typeof AE188.prototype._customEvent_pause === "function") {
        var origPauseFn = AE188.prototype._customEvent_pause;
        AE188.prototype._customEvent_pause = function () {
          if (isKnockdownLocked()) return;
          return origPauseFn.apply(this, arguments);
        };
      }
      if (typeof AE188.prototype._event_Esc === "function") {
        var origPauseEsc = AE188.prototype._event_Esc;
        AE188.prototype._event_Esc = function () {
          if (isKnockdownLocked()) return;
          return origPauseEsc.apply(this, arguments);
        };
      }
    }

    // Real Arcade Hit-Stop (Freeze-Frame) & Genuine Eased 0.26x KO Bullet-Time Slow-Motion
    if (Engine.prototype && typeof Engine.prototype.postUpdate === "function" && !Engine.prototype.__bsmmaTimePatched) {
      Engine.prototype.__bsmmaTimePatched = true;
      var origPostUpdate = Engine.prototype.postUpdate;
      var P1_LIMB_ACTOR_MAP = [[0,"torso"],[6,"head"],[2,"front_upper_arm"],[14,"front_forearm"],[64,"back_upper_arm"],[76,"back_forearm"],[18,"front_thigh"],[20,"front_shin"],[74,"back_thigh"],[72,"back_shin"]];
      var P2_LIMB_ACTOR_MAP = [[8,"torso"],[12,"head"],[10,"front_upper_arm"],[16,"front_forearm"],[66,"back_upper_arm"],[81,"back_forearm"],[24,"front_thigh"],[85,"front_shin"],[83,"back_thigh"],[26,"back_shin"]];
      var _limbCacheP1Id = -1, _limbCacheP2Id = -1, _limbCacheF1 = null, _limbCacheF2 = null, _limbTick = 0;
      function applySideLimbsCached(fReg, isP1Side, fighterKey) {
        if (!fReg || (!fReg.limbOffsets && !fReg.bodyScale)) return;
        var offs = fReg.limbOffsets || {};
        var bs = fReg.bodyScale || { x: 1, y: 1 };
        var bx = Math.max(0.65, Math.min(1.45, Number(bs.x || 1)));
        var by = Math.max(0.75, Math.min(1.35, Number(bs.y || 1)));
        var dir = isP1Side ? 1 : -1;
        var map = isP1Side ? P1_LIMB_ACTOR_MAP : P2_LIMB_ACTOR_MAP;
        for (var mi = 0; mi < map.length; mi++) {
          var act = getFirstActor(Script, map[mi][0]);
          if (!act || !act.currSprite) continue;
          var sp = act.currSprite;
          if (sp.__bsmmaLimbKey === fighterKey) continue;
          sp.__bsmmaLimbKey = fighterKey;
          var o = offs[map[mi][1]] || {};
          var dx = (Number(o.dx) || 0) * dir;
          var dy = Number(o.dy) || 0;
          var sc = Math.max(0.5, Math.min(1.6, Number(o.scale || 1)));
          if (typeof sp.set_scaleX === "function") sp.set_scaleX(bx * sc);
          else sp.scaleX = bx * sc;
          if (typeof sp.set_scaleY === "function") sp.set_scaleY(by * sc);
          else sp.scaleY = by * sc;
          if (typeof sp.__bsmmaBaseX !== "number") sp.__bsmmaBaseX = typeof sp.get_x === "function" ? sp.get_x() : (sp.x || 0);
          if (typeof sp.__bsmmaBaseY !== "number") sp.__bsmmaBaseY = typeof sp.get_y === "function" ? sp.get_y() : (sp.y || 0);
          if (typeof sp.set_x === "function") sp.set_x(sp.__bsmmaBaseX + dx);
          else sp.x = sp.__bsmmaBaseX + dx;
          if (typeof sp.set_y === "function") sp.set_y(sp.__bsmmaBaseY + dy);
          else sp.y = sp.__bsmmaBaseY + dy;
        }
      }
      Engine.prototype.postUpdate = function (a) {
        var now = Date.now();
        var inFight = false;
        try { inFight = isFightScene(Script); } catch (e) {}
        if (inFight) {
          state._wasInFightAudio = true;
          // Apply per-fighter custom limb offsets & body build scale (cached per fighter & sprite)
          try {
            var gaL = Engine && Engine.engine ? Engine.engine : null;
            var regFs = (window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.fighters)) ? window.BSMMA_REGISTRY.fighters : null;
            if (gaL && regFs && regFs.length) {
              var p1EId = Number(gaL.getGameAttribute("Player1Character") || 0);
              var p2EId = Number(gaL.getGameAttribute("player2Character") || 0);
              var changed = (p1EId !== _limbCacheP1Id || p2EId !== _limbCacheP2Id);
              if (changed) {
                _limbCacheP1Id = p1EId;
                _limbCacheP2Id = p2EId;
                _limbCacheF1 = regFs.find(function (f) { return Number(f.p1EngineId) === p1EId; }) || null;
                _limbCacheF2 = regFs.find(function (f) { return Number(f.p2EngineId) === p2EId; }) || null;
              }
              if (changed || (++_limbTick & 7) === 0) {
                if (_limbCacheF1) applySideLimbsCached(_limbCacheF1, true, "p1:" + p1EId);
                if (_limbCacheF2) applySideLimbsCached(_limbCacheF2, false, "p2:" + p2EId);
              }
            }
          } catch (e) {}

          var kdLocked = isKnockdownLocked();
          if (state._lastKdBtnHidden !== kdLocked) {
            state._lastKdBtnHidden = kdLocked;
            [146, 188].forEach(function (btnTypeId) {
              try {
                var btnList = Script.getActorsOfType(Script.getActorType(btnTypeId));
                if (btnList && btnList.length) {
                  for (var bi = 0; bi < btnList.length; bi++) {
                    var bAct = btnList[bi];
                    if (actorAlive(bAct) && typeof bAct.set_alpha === "function") {
                      bAct.set_alpha(kdLocked ? 0 : 1);
                    }
                  }
                }
              } catch (e) {}
            });
          }
        } else {
          state._lastKdBtnHidden = null;
          if (state._wasInFightAudio) {
            state._wasInFightAudio = false;
            window.__FIGHT_LAUNCH_GRACE_UNTIL__ = 0;
            stopVictoryRoarAudio();
        if (window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.stopRecording === "function") window.BSMMA_REPLAY.stopRecording();
            if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.cleanup === "function") {
              window.BSMMA_GRAPPLING.cleanup();
            }
            if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
            if (Engine && Engine.engine && typeof Engine.engine.unpause === "function") {
              try { Engine.engine.unpause(); } catch (e) {}
            }
            // Leaving a fight early (e.g. Pause -> Home) must IMMEDIATELY open the modern Main Menu
            // so the legacy Stencyl Title screen is NEVER shown or stuck!
            var posterElEx = document.getElementById("bsmma-event-poster-overlay");
            var anyUiOpen = !!(window.__POST_FIGHT_STATS_OPEN__ || window.__TALE_OF_TAPE_OPEN__ ||
              window.__STORY_CAREER_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ ||
              window.__ONLINE_HUB_OPEN__ || (posterElEx && posterElEx.classList.contains("visible")));
            if (!anyUiOpen) {
              if (window.__ONLINE_FIGHT_ACTIVE__ && window.BSMMA_ONLINE_UI) {
                window.BSMMA_ONLINE_UI.exitOnlineFightToRoom();
              } else if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
                window.BSMMA_MENU.showMainMenuImmediate();
              }
            }
          }
        }
        var modalOpen = !!(window.__MODES_HUB_OPEN__ || window.__STORY_CAREER_OPEN__ ||
                           window.__GRAND_PRIX_OPEN__ || window.__TALE_OF_TAPE_OPEN__ ||
                           window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__);
        if (!inFight || this.paused || modalOpen) {
          state.hitStopUntil = 0;
          state.koSlowMoUntil = 0;
          state._lastSlowAcc = this.acc || 0;
          var rNormal = origPostUpdate.apply(this, arguments);
          // Frame-exact 60fps sync for Main Menu MODES button (matches CAREER/FIGHT NOW/SETTINGS fade 1:1!)
          if (!inFight && typeof window.syncGrandPrixMainMenuButton === "function") {
            window.syncGrandPrixMainMenuButton();
          }
          return rNormal;
        }
        // 1. Crisp Impact Hit-Stop: pause simulation steps while still drawing 60fps effects/flash/shake!
        if (state.hitStopUntil && now < state.hitStopUntil) {
          this.acc = 0;
          state._lastSlowAcc = 0;
          return origPostUpdate.call(this, a);
        }
        // 2. Genuine Eased KO Slow-Motion (0.26x -> 1.0x over 720ms)
        if (state.koSlowMoUntil && now < state.koSlowMoUntil && now >= (state.koSlowMoStart || 0)) {
          var totalDur = Math.max(1, state.koSlowMoUntil - (state.koSlowMoStart || now));
          var prog = Math.max(0, Math.min(1, (now - (state.koSlowMoStart || now)) / totalDur));
          var ts = 0.26 + 0.74 * (prog * prog);
          var prevAcc = state._lastSlowAcc || 0;
          var rawDelta = Math.max(0, (this.acc || 0) - prevAcc);
          this.acc = prevAcc + rawDelta * ts;
          var resSlow = origPostUpdate.call(this, a);
          state._lastSlowAcc = this.acc || 0;
          return resSlow;
        }
        state._lastSlowAcc = 0;
        return origPostUpdate.apply(this, arguments);
      };
    }

    // 0. True Physics Slow-Motion KO Camera + Vanilla KO Detector + Sparring Lab Regen/Infinite Timer!
    if (Engine && Engine.prototype && Engine.prototype.onUpdate && !Engine.prototype.__sbSlowMoHooked) {
      Engine.prototype.__sbSlowMoHooked = true;
      var origEngineOnUpdate = Engine.prototype.onUpdate;
      Engine.prototype.onUpdate = function (a) {
        var grapplingNow = false;
        if (window.BSMMA_GRAPPLING) {
          if (isFightScene(Script) && Script.getCurrentSceneName() !== "Tutorial") {
            window.BSMMA_GRAPPLING.tick(Engine, Script);
            grapplingNow = !!(window.BSMMA_GRAPPLING.isGrapplingActive && window.BSMMA_GRAPPLING.isGrapplingActive());
          } else if (document.getElementById("bsmma-grapple-hud") || document.getElementById("grp-mobile-overlay")) {
            window.BSMMA_GRAPPLING.cleanup();
          }
        }
        var now = Date.now();
        var ga = Engine.engine;
        // Detect vanilla punch KOs (P1out / p2out flipping false -> true) so EVERY KO triggers B&W slow-mo!
        if (ga && ga.gameAttributes && ga.gameAttributes.h) {
          var h = ga.gameAttributes.h;
          var inSparring = !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring);
          if (inSparring && !h.RoundOver && !h.fightOver) {
            // Sparring Lab: infinite clock + floor HP at 15 + smooth auto-regen after 1.5s without hits!
            h.Timer = 60;
            h.P1out = false;
            h.p2out = false;
            var p1MaxS = Math.max(75, Number(h.P1MaxHP || 75));
            var p2MaxS = Math.max(75, Number(h.P2MaxHP || 80));
            if (Number(h.P1HP || 0) < 15) h.P1HP = 15;
            if (Number(h.P2HP || 0) < 15) h.P2HP = 15;
            if (now - (state.sparringP1LastHitMs || 0) > 1500 && Number(h.P1HP || 0) < p1MaxS) {
              h.P1HP = Math.min(p1MaxS, Number(h.P1HP || 0) + 0.45);
            }
            if (now - (state.sparringP2LastHitMs || 0) > 1500 && Number(h.P2HP || 0) < p2MaxS) {
              h.P2HP = Math.min(p2MaxS, Number(h.P2HP || 0) + 0.55);
            }
          } else {
            var curP1Out = !!h.P1out;
            var curP2Out = !!h.p2out;
            if ((!state.prevP1Out && curP1Out) || (!state.prevP2Out && curP2Out)) {
              if (!state.prevP1Out && curP1Out && state.roundStats) state.roundStats.p1Kds++;
              if (!state.prevP2Out && curP2Out && state.roundStats) state.roundStats.p2Kds++;
              triggerKoSlowMo();
            }
            state.prevP1Out = curP1Out;
            state.prevP2Out = curP2Out;
          }
          // Track round transitions so per-round stats reset cleanly for the next round's corner advice!
          var curRound = Number(h.Round || 1);
          if (curRound > state.lastRoundNum && !h.RoundOver) {
            state.lastRoundNum = curRound;
            resetRoundStats(ga);
            state.cornerAdviceRound = -1;
            state.cornerAdviceLines = null;
            state.p1Guard = 100;
            state.p2Guard = 100;
            state.p1GuardBrokenUntil = 0;
            state.p2GuardBrokenUntil = 0;
            state.finalTenUrgency = false;
          }
          // 10-Second MMA Clapper & Final-10 AI Urgency!
          var timerVal = Number(h.Timer || 0);
          if (!inSparring && !h.RoundOver && !h.fightOver && !h.P1out && !h.p2out &&
              isFightScene(Script) && Script.getCurrentSceneName() !== "Tutorial") {
            if (timerVal > 0 && timerVal <= 10) {
              state.finalTenUrgency = true;
              if (state.clapperPlayedRound !== curRound) {
                state.clapperPlayedRound = curRound;
                state.clapperBannerUntil = now + 2100;
                playClapperSfx();
              }
            } else {
              state.finalTenUrgency = false;
            }
          } else {
            state.finalTenUrgency = false;
          }
          // Smooth Guard Integrity regeneration & break recovery
          if (state.p1GuardBrokenUntil && now >= state.p1GuardBrokenUntil) {
            state.p1GuardBrokenUntil = 0;
            state.p1Guard = 65;
          } else if (!state.p1GuardBrokenUntil && state.p1Guard < 100 && now - (state.p1LastGuardHitMs || 0) > 650) {
            var p1BlkNow = !!(state.p1Body && state.p1Body._Block);
            state.p1Guard = Math.min(100, state.p1Guard + (p1BlkNow ? 0.14 : 0.42));
          }
          if (state.p2GuardBrokenUntil && now >= state.p2GuardBrokenUntil) {
            state.p2GuardBrokenUntil = 0;
            state.p2Guard = 65;
          } else if (!state.p2GuardBrokenUntil && state.p2Guard < 100 && now - (state.p2LastGuardHitMs || 0) > 650) {
            var p2BlkNow = !!(state.p2Body && state.p2Body._Block);
            state.p2Guard = Math.min(100, state.p2Guard + (p2BlkNow ? 0.14 : 0.42));
          }
        }
        // Frame-exact fade-in / fade-out parity for DOM buttons & mobile HUD every engine tick!
        try {
          if (typeof window.syncGrandPrixMainMenuButton === "function") window.syncGrandPrixMainMenuButton();
          if (typeof window.syncMobileKickControls === "function") window.syncMobileKickControls();
        } catch (e) {}
        return origEngineOnUpdate.apply(this, arguments);
      };
    }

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

    // 2. Remove Boots Overlays, Boots Slider Arrows, AND legacy Tap-Space prompt sprite (replaced by redesigned UFC Get-Up bar!)
    var AE152 = HX["scripts.ActorEvents_152"];
    [AE230, AE232, AE238, AE240, AE152].forEach(function (Cls) {
      if (Cls && Cls.prototype) {
        Cls.prototype.init = function () {
          if (this.actor && typeof this.actor.set_alpha === "function") {
            this.actor.set_alpha(0);
          }
          try { Script.recycleActor(this.actor); } catch (e) {}
        };
      }
    });

    // 2b. Hide P1 Custom Shorts (AE173) & Glove Overlays (AE242/AE244) in Fight Now / Story / Custom P1
    //     WITHOUT mutating the player's Career save attributes!
    if (AE173 && AE173.prototype && AE173.prototype.init) {
      var origSInit = AE173.prototype.init;
      AE173.prototype.init = function () {
        var ga = Engine.engine;
        var isCustomP1 = Number(ga.getGameAttribute("CustomP1Id") || 0) >= 100;
        var storyShorts = (window.__STORY_FIGHT_ACTIVE__ && Number(window.__STORY_FIGHT_ACTIVE__.shortsStyle || 0)) || 0;
        if (storyShorts > 0 && !isCustomP1) {
          ga.gameAttributes.h.Shorts = storyShorts;
          return origSInit.apply(this, arguments);
        }
        if (ga.getGameAttribute("Exhibition") || isCustomP1) {
          if (this.actor && typeof this.actor.set_alpha === "function") this.actor.set_alpha(0);
          try { Script.recycleActor(this.actor); } catch (e) {}
          return;
        }
        return origSInit.apply(this, arguments);
      };
    }
    [AE242, AE244].forEach(function (Cls) {
      if (Cls && Cls.prototype && Cls.prototype.init) {
        var origGInit = Cls.prototype.init;
        Cls.prototype.init = function () {
          var ga = Engine.engine;
          var storyGloves = (window.__STORY_FIGHT_ACTIVE__ && Number(window.__STORY_FIGHT_ACTIVE__.glovesStyle || 0)) || 0;
          var isCustomP1 = Number(ga.getGameAttribute("CustomP1Id") || 0) >= 100;
          if (storyGloves > 0 && !isCustomP1) {
            // sprite-243-2.png was removed in Stencyl, so sprite-243-N (N >= 3) maps to ani(N - 1)!
            var gloveAniIdx = storyGloves >= 3 ? (storyGloves - 1) : storyGloves;
            ga.gameAttributes.h.Gloves = gloveAniIdx;
            return origGInit.apply(this, arguments);
          }
          var glovesIdx = Number(ga.getGameAttribute("Gloves") || 0);
          if (glovesIdx <= 0 || ga.getGameAttribute("Exhibition") || isCustomP1) {
            if (this.actor && typeof this.actor.set_alpha === "function") {
              this.actor.set_alpha(0);
            }
            try { Script.recycleActor(this.actor); } catch (e) {}
            return;
          }
          return origGInit.apply(this, arguments);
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
          // whitehouse, tokyo, vegas, pride, colosseum -> swap onto ani2 cleanly at native depth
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
        var refKey = (venue === "streetbeefs") ? "ref:sb" :
                     (venue === "whitehouse")  ? "ref:whitehouse" :
                     (venue === "vegas")       ? "ref:vegas" :
                     (venue === "colosseum")   ? "ref:colosseum" : "ref:ufc";
        // Swap the actor's own BitmapData (NOT whenDrawing!) so Referee (ActorEvents_138) stays on top!
        swapActorToKeyOrRestore(this.actor, refKey, "ref:ani1");
        if (typeof window.syncMobileKickControls === "function") {
          window.syncMobileKickControls();
        }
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
        if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.boxingMode) {
          // Classic Boxing Mode: replace ANY venue's octagon with our Red/White/Blue Boxing Ring!
          this.actor.setAnimation("ani3");
          swapActorToKeyOrRestore(this.actor, "ring:boxing", "ring:ani3");
        } else if (venue === "streetbeefs") {
          var blood = (Engine.engine.getGameAttribute("P1PunchAccum") || 0) +
                      (Engine.engine.getGameAttribute("P2PunchAccum") || 0);
          var animName = blood > 95 ? "ani2" : "ani1";
          this.actor.setAnimation(animName);
          swapActorToKeyOrRestore(this.actor, null, "ring:" + animName);
        } else if (venue === "ufc" || venue === "tuf") {
          this.actor.setAnimation("ani3");
          swapActorToKeyOrRestore(this.actor, null, "ring:ani3");
        } else {
          // whitehouse, tokyo, vegas, pride, colosseum -> swap onto ani3 cleanly
          this.actor.setAnimation("ani3");
          swapActorToKeyOrRestore(this.actor, "ring:" + venue, "ring:ani3");
        }
        return res;
      };
    }

    // 5b. Rock-Solid Knockdown Count, Spacebar Get-Up & Fair KO Rules (Design_77_77_refCount)
    if (RefCount && RefCount.prototype) {
      RefCount.prototype._event_Keyboard = function (pressed, released) {
        if (window.__ONLINE_FIGHT_ACTIVE__) return;
        if (pressed) {
          triggerP1GetUpTap(this, Script, Engine);
        }
      };

      RefCount.prototype.init = function () {
        var self = this;
        var ga = Engine.engine;
        // Never allow RefCount to run during/after a grappling finish (G&P TKO / Submission) or Post-Fight Stats!
        if ((window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) || state.subFinishTimer || window.__POST_FIGHT_STATS_OPEN__) {
          state.activeRefCount = null;
          try { Script.recycleActor(self.actor); } catch (e) {}
          return;
        }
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

        // MMA Mode: Knockdown skips the 10-count and leaps the attacker directly into Full Mount (G&P)!
        // Keep the classic 10-count for Boxing & Kickboxing modes!
        if ((p1Out !== p2Out) && tryMmaKnockdownJumpMount(Script, Engine, p2Out ? 2 : 1)) {
          try { Script.recycleActor(self.actor); } catch (e) {}
          return;
        }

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
            if (window.__GRAND_PRIX_FIGHT__ && typeof window.__GRAND_PRIX_FIGHT__.getUpPenalty === "number") {
              baseGain = Math.max(6, baseGain + window.__GRAND_PRIX_FIGHT__.getUpPenalty);
            }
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
      try { ensureV2KickLimbs(true, Number(Engine.engine.getGameAttribute("Player1Character") || 1)); } catch (e) {}
      this.addListener(this.actor.whenDrawing, function (g) {
        if (!USE_PROCEDURAL_KICK_OVERLAY || !state.p1Kick || !actorAlive(self.actor) || Engine.engine.getGameAttribute("P1out")) return;
        var p1Char = Number(Engine.engine.getGameAttribute("Player1Character") || 1);
        var v2 = getV2KickFrameBitmap(BitmapData, true, p1Char, state.p1Kick.kind, state.p1Kick);
        if (v2 && v2.bmp) {
          g.alpha = 1;
          g.drawImage(v2.bmp, -v2.ox, -v2.oy, 0);
        }
      });
      return res;
    };

    var origP1Upd = AE0.prototype._event_Updated;
    AE0.prototype._event_Updated = function () {
      if (window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) return;
      var gaPre = Engine.engine;
      if (gaPre && (gaPre.getGameAttribute("P1out") || gaPre.getGameAttribute("p2out"))) {
        if (tryMmaKnockdownJumpMount(Script, Engine, gaPre.getGameAttribute("p2out") ? 2 : 1)) return;
      }
      var res = origP1Upd.apply(this, arguments);
      var ga = Engine.engine;
      var p1Out = !!ga.getGameAttribute("P1out");
      var p2OutNow = !!ga.getGameAttribute("p2out");
      if (p1Out || p2OutNow) {
        if (tryMmaKnockdownJumpMount(Script, Engine, p2OutNow ? 2 : 1)) return;
      }
      var isStun = !!ga.getGameAttribute("P1Stun");
      var roundOver = !!ga.getGameAttribute("RoundOver");

      // Cancel active kick immediately on knockdown/stun/round-over so legs NEVER stay invisible!
      if (state.p1Kick && (p1Out || isStun || roundOver)) {
        endP1Kick(Script, Engine);
      }

      if (actorAlive(this.actor) && !p1Out) {
        if (state.p1Kick) {
          // Full-body Engine v2 kick already bakes torso lean/rotation; keep Box2D torso actor upright so it doesn't double-rotate!
          this.actor.setAngle(0);
        } else if (state.p1BufferedKick) {
          // Execute buffered kick on first available frame for ultra-smooth combos!
          var nowB = Date.now();
          if (nowB > state.p1BufferedKick.expires) {
            state.p1BufferedKick = null;
          } else if (nowB >= state.p1KickReadyAt && ga.getGameAttribute("canPunch") && !isStun && !roundOver) {
            var bk = state.p1BufferedKick.kind;
            state.p1BufferedKick = null;
            performP1Kick(bk, Script, Engine, true);
          }
        }

        // Grand Prix Mode: gentle progressive footwork fatigue on bouts 2-4
        if (window.__GRAND_PRIX_FIGHT__ && window.__GRAND_PRIX_FIGHT__.speedScale < 0.99 && !state.p1Kick) {
          try {
            var vxNow = this.actor.getXVelocity();
            if (Math.abs(vxNow) > 4) {
              var gpSpd = window.__GRAND_PRIX_FIGHT__.speedScale;
              // Gently damp high-speed forward/back lunge slightly to reflect leg fatigue
              this.actor.setXVelocity(vxNow * (0.94 + gpSpd * 0.06));
            }
          } catch (e) {}
        }

        // Holding Block (Z in 1P / A in 2P) keeps guard UP even while rocked (unless Guard Broken!)
        var is2P = !!ga.getGameAttribute("2player");
        var holdingBlk = !isGuardBroken(true) && (is2P ? state.p1BlockHeld2P : Script.isKeyDown("action1"));
        if (isGuardBroken(true) && this._Block) {
          releaseP1Guard(this, Engine);
          try { Script.simulateKeyRelease("action1"); } catch (e) {}
        }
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

    // 7. P1 Head Tracker + Career/Custom Stat Scaling + Full Health Bar Width + Fast Follow-up Detection
    if (AE6 && AE6.prototype) {
      var origP1HeadInit = AE6.prototype.init;
      AE6.prototype.init = function () {
        state.p1HeadBeh = this;
        var res = origP1HeadInit.apply(this, arguments);
        var ga = Engine.engine;
        var gpF = window.__GRAND_PRIX_FIGHT__;
        var p1hp = Number(ga.getGameAttribute("P1HP")) || 75;
        var p1Max = Number(ga.getGameAttribute("P1MaxHP")) || 0;
        if (gpF && typeof gpF.baseMaxHp === "number") {
          // Keep full original bar frame width so the player VISUALLY sees their reduced starting HP!
          this._Barend = Math.max(gpF.baseMaxHp, p1hp);
          state.gpLastP1Hp = p1hp;
        } else if (ga.getGameAttribute("Exhibition") && p1Max >= 40) {
          this._Barend = Math.max(p1Max, p1hp);
        } else if (!this._Barend || this._Barend < p1hp) {
          this._Barend = p1hp;
        }
        // Balanced global damage & stun tuning (multi-round tactical fights — no 4-uppercut R1 blowouts!)
        var p1CfgStats = getFighterConfig(true, Engine);
        var p2CfgStats = getFighterConfig(false, Engine);
        var p2Mult = ((p2CfgStats && typeof p2CfgStats.power === "number" && p2CfgStats.power > 0) ? p2CfgStats.power : 1.0) * 0.68;
        if (ga.getGameAttribute("Career")) p2Mult *= 1.08;
        var p2ArchInit = getActiveArchetype(false, Engine);
        if (p2ArchInit && p2ArchInit.id === "ko_artist") p2Mult *= 1.14;
        if (window.__EXTRA_MODE_FIGHT__ && typeof window.__EXTRA_MODE_FIGHT__.p2PowerScale === "number") {
          p2Mult *= window.__EXTRA_MODE_FIGHT__.p2PowerScale;
        }
        // Career Mode Grudge Match Risk: Enraged rival hits +15% harder!
        if (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.bout && window.__STORY_FIGHT_ACTIVE__.bout.isRival) {
          p2Mult *= 1.15;
        }
        p2Mult = Math.max(0.4, Math.min(2.4, p2Mult));
        if (typeof this._CrossDamage === "number")  this._CrossDamage  = Math.max(1, Math.round(this._CrossDamage * p2Mult));
        if (typeof this._LupperDamage === "number") this._LupperDamage = Math.max(2, Math.round(this._LupperDamage * p2Mult));
        if (typeof this._RUpperDamage === "number") this._RUpperDamage = Math.max(2, Math.round(this._RUpperDamage * p2Mult));
        var p1Chin = (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats)
          ? window.__STORY_FIGHT_ACTIVE__.p1Stats.chin
          : (p1CfgStats && typeof p1CfgStats.chin === "number" ? p1CfgStats.chin : null);
        if (typeof p1Chin === "number") {
          this._Chin = Math.max(1, Math.min(12, Math.round(p1Chin)));
        }
        var p1ArchInit = getActiveArchetype(true, Engine);
        if (p1ArchInit && p1ArchInit.id === "iron_chin") {
          this._Chin = Math.min(14, (typeof this._Chin === "number" ? this._Chin : 5) + 2);
        }
        if (typeof this._Chin === "number" && typeof this._StunChance === "number") {
          this._StunChance = Math.max(18, Math.round(20 + this._Chin * 2.2));
        }
        // Grand Prix Mode OR Extra Mode (Survival): chin perks/wear & carried-over 4-stage facial damage!
        var carryMode = gpF || (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.mode === "survival" ? window.__EXTRA_MODE_FIGHT__ : null);
        if (window.__EXTRA_MODE_FIGHT__ && typeof window.__EXTRA_MODE_FIGHT__.chinDelta === "number" && window.__EXTRA_MODE_FIGHT__.chinDelta !== 0) {
          this._Chin = Math.max(-8, (typeof this._Chin === "number" ? this._Chin : 5) + window.__EXTRA_MODE_FIGHT__.chinDelta);
        }
        if (carryMode) {
          if (gpF && typeof gpF.chinDelta === "number" && gpF.chinDelta !== 0) {
            this._Chin = Math.max(-8, (typeof this._Chin === "number" ? this._Chin : 5) + gpF.chinDelta);
          }
          if (gpF && typeof gpF.flashDelta === "number" && gpF.flashDelta !== 0) {
            this._FlashReducer = Math.max(1, (typeof this._FlashReducer === "number" ? this._FlashReducer : 15) + gpF.flashDelta);
          }
          var selfHead = this;
          var syncCarriedHeadFrame = function () {
            try {
              if (!selfHead || !actorAlive(selfHead.actor)) return;
              var acc = Number(Engine.engine.getGameAttribute("P1PunchAccum") || 0);
              var frm = acc >= 300 ? 3 : (acc >= 200 ? 2 : (acc >= 60 ? 1 : 0));
              if (frm > 0 && typeof selfHead.actor.setCurrentFrame === "function") {
                selfHead.actor.setCurrentFrame(frm);
              }
            } catch (e) {}
          };
          syncCarriedHeadFrame();
          Script.runLater(50, syncCarriedHeadFrame, this.actor);
        }
        return res;
      };
      var origP1HeadUpd = AE6.prototype._event_Updated;
      if (origP1HeadUpd) {
        AE6.prototype._event_Updated = function () {
          var ga = Engine.engine;
          var gpF = window.__GRAND_PRIX_FIGHT__;
          var emF = window.__EXTRA_MODE_FIGHT__;
          var trackObj = gpF || (emF && emF.mode === "survival" ? emF : null);
          if (trackObj && ga) {
            var hpNow = Number(ga.getGameAttribute("P1HP") || 0);
            if (gpF && typeof gpF.p1MaxHp === "number" && hpNow > gpF.p1MaxHp) {
              ga.gameAttributes.h.P1HP = gpF.p1MaxHp;
              hpNow = gpF.p1MaxHp;
            }
            if (typeof state.gpLastP1Hp === "number" && hpNow < state.gpLastP1Hp && !ga.getGameAttribute("RoundOver")) {
              var lost = state.gpLastP1Hp - hpNow;
              if (lost > 0 && lost <= 35) {
                ga.gameAttributes.h.P1PunchAccum = Number(ga.getGameAttribute("P1PunchAccum") || 0) + Math.round(lost * 2.2);
              }
            }
            state.gpLastP1Hp = hpNow;
            var accNow = Number(ga.getGameAttribute("P1PunchAccum") || 0);
            if (accNow < (trackObj.p1PunchAccum || 0)) {
              ga.gameAttributes.h.P1PunchAccum = trackObj.p1PunchAccum;
              accNow = trackObj.p1PunchAccum;
            }
            trackObj.liveP1PunchAccum = Math.max(trackObj.liveP1PunchAccum || 0, accNow);
          }
          return origP1HeadUpd.apply(this, arguments);
        };
      }
      var origP1HeadHit = AE6.prototype._event_GroupGroup;
      if (origP1HeadHit) {
        AE6.prototype._event_GroupGroup = function () {
          if (window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) return;
          var ga = Engine.engine;
          var is2P = !!ga.getGameAttribute("2player");
          var wasStun = !!ga.getGameAttribute("P1Stun") && Date.now() >= state.p1StunGraceUntil;
          var p1Blocking = !isGuardBroken(true) && (!!(state.p1Body && state.p1Body._Block) || (is2P ? state.p1BlockHeld2P : Script.isKeyDown("action1")));
          var emF = window.__EXTRA_MODE_FIGHT__;
          var hpBefore = Number(ga.getGameAttribute("P1HP") || 0);
          var wasPowerPunch = !!(ga.getGameAttribute("Cross2") || ga.getGameAttribute("UppercutL2") || ga.getGameAttribute("UppercutR2"));
          var prevCol = this._collision;
          // On Online Guest OR MMA Mode (where knockdowns jump to mount instead of boxing 10-count),
          // pad HP by +50 during origP1HeadHit so Stencyl NEVER runs its native ragdoll/slow-mo/broken-leg-joint KO!
          var guestPad1 = (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest" && !allowHostDrop && !ga.getGameAttribute("P1out"));
          var mmaPad1 = !(emF && (emF.boxingMode || emF.kickboxingMode || emF.noGrappling || emF.sparring)) && !ga.getGameAttribute("P1out") && Script.getCurrentSceneName() !== "Tutorial";
          var doPad1 = guestPad1 || mmaPad1;
          if (doPad1) ga.gameAttributes.h.P1HP = Number(ga.getGameAttribute("P1HP") || 1) + 50;
          var res = origP1HeadHit.apply(this, arguments);
          if (doPad1) {
            ga.gameAttributes.h.P1HP = Math.max(guestPad1 ? 1 : 0, Number(ga.getGameAttribute("P1HP") || 51) - 50);
            this._RandomShockKO = 999;
          }
          if (!prevCol && this._collision && !ga.getGameAttribute("P1out") &&
              !ga.getGameAttribute("RoundOver") && Script.getCurrentSceneName() !== "Tutorial") {
            if (p1Blocking) {
              state.p1LastBlockMs = Date.now();
              // Clean block resets kick readiness for instant counter-kick / counter-punch exchanges!
              state.p1KickReadyAt = 0;
              var drainP1 = (ga.getGameAttribute("UppercutL2") || ga.getGameAttribute("UppercutR2")) ? 28
                          : (ga.getGameAttribute("Cross2") ? 20 : 14);
              applyGuardDrain(true, drainP1, Script, Engine);
            } else {
              // Getting tagged cleanly resets P1's combo streak & records P2 strike
              state.p1ComboCount = 0;
              registerP2CleanHit("punch");
            }
            if (emF && emF.sparring) {
              if (Number(ga.getGameAttribute("P1HP") || 0) < 15) ga.gameAttributes.h.P1HP = 15;
              return res;
            }
            // Kicks Only Mode: punches deal ZERO damage!
            if (emF && emF.kicksOnly) {
              ga.gameAttributes.h.P1HP = hpBefore;
              return res;
            }
            // One-Shot KO Mode: any clean unblocked power punch drops P1 instantly!
            if (emF && emF.oneShot && !p1Blocking && wasPowerPunch) {
              state.koFlashUntil = Date.now() + 95;
              dropFighterP1(Script, Engine, this);
              return res;
            }
            // Online Mode: balanced fair P2 punch damage matching P1 (Jab=2, Power=4) & sync exact HP to Guest!
            if (window.__ONLINE_FIGHT_ACTIVE__ && !p1Blocking) {
              var hpAfterOnline = Number(ga.getGameAttribute("P1HP") || 0);
              if (hpAfterOnline >= hpBefore - 1) {
                var onlineDmg = wasPowerPunch ? 4 : 2;
                var nextHp = Math.max(window.__ONLINE_ROLE__ === "guest" ? 1 : 0, hpBefore - onlineDmg);
                ga.gameAttributes.h.P1HP = nextHp;
                hpAfterOnline = nextHp;
              }
              if (window.__ONLINE_ROLE__ === "host" && window.BSMMA_ONLINE) {
                window.BSMMA_ONLINE.sendData({ t: "dmg", side: "p1", hp: Math.max(0, Math.round(hpAfterOnline)) });
              }
              if (hpAfterOnline <= 0 && window.__ONLINE_ROLE__ === "host") {
                dropFighterP1(Script, Engine, this);
                return res;
              }
            }
            // Career Mode clean strike bonus so sustained punching visibly chunks HP!
            if (ga.getGameAttribute("Career") && !p1Blocking) {
              var hpNow = Number(ga.getGameAttribute("P1HP") || 0) - 2;
              ga.gameAttributes.h.P1HP = Math.max(0, hpNow);
              if (hpNow <= 0) {
                dropFighterP1(Script, Engine, this);
                return res;
              }
            }
            if ((Number(ga.getGameAttribute("P1HP") || 0) <= 0 && !guestPad1) || (wasStun && !p1Blocking)) {
              dropFighterP1(Script, Engine, this);
            }
          }
          return res;
        };
      }
      var origP1HeadDraw = AE6.prototype._event_Drawing;
      if (origP1HeadDraw) {
        AE6.prototype._event_Drawing = function (g) {
          var ga = Engine.engine;
          var sn = Script.getCurrentSceneName();
          var refUp = !!getFirstActor(Script, 94);
          var showBars = this.wrapper && this.wrapper.enabled && (sn === "ring" || sn === "Exhibition") && !ga.getGameAttribute("RoundOver") && !refUp && g;
          if (!showBars) return;
          try {
            var p1hp = Math.max(0, Number(ga.getGameAttribute("P1HP")) || 0);
            var gpBar = window.__GRAND_PRIX_FIGHT__;
            var fullMax = (gpBar && Number(gpBar.baseMaxHp) > 0) ? Math.max(1, Number(gpBar.baseMaxHp)) : Math.max(1, Number(ga.getGameAttribute("P1MaxHP")) || this._Barend || 75);
            var capPct = (gpBar && Number(gpBar.p1MaxHp) > 0) ? Math.min(1, Number(gpBar.p1MaxHp) / fullMax) : 1;
            if (typeof state.p1TrailHp !== "number" || state.p1TrailHp < p1hp) {
              state.p1TrailHp = p1hp;
            } else if (state.p1TrailHp > p1hp) {
              state.p1TrailHp = Math.max(p1hp, state.p1TrailHp - Math.max(0.18, (state.p1TrailHp - p1hp) * 0.08));
            }
            drawUfcHealthBar(g, BitmapData, {
              x: 6, y: 5, w: 228, h: 21,
              alignRight: false,
              pct: p1hp / fullMax,
              trailPct: state.p1TrailHp / fullMax,
              capPct: capPct,
              name: getDisplayFighterName(true, Engine)
            });
            // Rounded 16-bit ROCKED / Stun Pill OR Low-HP ADRENALINE Pill neatly below Kick Cooldown (y=38)
            if (this._stunCount > 0) {
              var sPct = Math.min(1, this._stunCount / 3.5);
              var sFlash = (Math.floor(Date.now() / 140) % 2 === 0);
              drawUfcMiniPill(g, BitmapData, 10, 38, 86, 11, sPct, false,
                0xfef08a, sFlash ? 0xfacc15 : 0xf59e0b, 0xb45309,
                "ROCKED!", 0xffffff);
            } else if (p1hp > 0 && (p1hp / fullMax) <= 0.25) {
              var aFlash = (Math.floor(Date.now() / 220) % 2 === 0);
              drawUfcMiniPill(g, BitmapData, 10, 38, 96, 11, 1, false,
                0xfca5a5, aFlash ? 0xef4444 : 0xb91c1c, 0x7f1d1d,
                "ADRENALINE!", 0xfef08a);
            }
          } catch (e) {}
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

      // CRITICAL FIX for Vanilla 2-Player Black Screen Bug:
      // Vanilla ActorEvents_8.init skips creating `this._AttackRegion` when `2player === true`,
      // then immediately crashes on `this.addListener(this._AttackRegion.whenActorEntered, ...)`,
      // aborting Engine.loadScene() after SFX start and freezing on a black screen!
      // Temporarily set 2player=false ONLY during origP2Init so _AttackRegion is created safely,
      // then immediately restore 2player=true (and disable all AI listeners below in 2P mode).
      var ga = Engine.engine;
      var was2P = !!ga.getGameAttribute("2player");
      if (was2P) ga.gameAttributes.h["2player"] = false;
      var res;
      try {
        res = origP2Init.apply(this, arguments);
      } finally {
        if (was2P) ga.gameAttributes.h["2player"] = true;
      }

      // Apply Fighter Stat Overrides + Signature Archetype AI Personality!
      var p2Cfg = getFighterConfig(false, Engine);
      var p2ArchAI = getActiveArchetype(false, Engine);
      if (p2ArchAI && !was2P) {
        if (p2ArchAI.id === "pressure_brawler") {
          this._Agressive = true;
          if (typeof this._reactionTime === "number") this._reactionTime = Math.max(0.16, this._reactionTime * 0.86);
        } else if (p2ArchAI.id === "counter_striker") {
          this._Agressive = false;
          if (typeof this._reactionTime === "number") this._reactionTime = Math.max(0.18, this._reactionTime * 0.90);
        } else if (p2ArchAI.id === "ko_artist") {
          this._Agressive = true;
          if (typeof this._UpperCutRange === "number") this._UpperCutRange = Math.min(200, this._UpperCutRange + 26);
        } else if (p2ArchAI.id === "kickboxer") {
          this._Agressive = false;
        } else if (p2ArchAI.id === "iron_chin") {
          this._Agressive = true;
          this._StunBackup = false;
        }
      }
      if (p2Cfg) {
        if (typeof p2Cfg.aggressive === "boolean") this._Agressive = p2Cfg.aggressive;
        if (typeof p2Cfg.speed === "number" && p2Cfg.speed > 0) {
          var spdFactor = Math.max(0.45, Math.min(1.8, 1.35 - (p2Cfg.speed * 0.08)));
          if (typeof this._reactionTime === "number" && this._reactionTime > 0) {
            this._reactionTime = Math.max(0.18, this._reactionTime * spdFactor);
          }
        }
      }

      var self = this;
      try { ensureV2KickLimbs(false, Number(Engine.engine.getGameAttribute("player2Character") || 1)); } catch (e) {}
      this.addListener(this.actor.whenDrawing, function (g) {
        if (!USE_PROCEDURAL_KICK_OVERLAY || !state.p2Kick || !actorAlive(self.actor) || Engine.engine.getGameAttribute("p2out")) return;
        var p2Char = Number(Engine.engine.getGameAttribute("player2Character") || 1);
        var v2 = getV2KickFrameBitmap(BitmapData, false, p2Char, state.p2Kick.kind, state.p2Kick);
        if (v2 && v2.bmp) {
          g.alpha = 1;
          g.drawImage(v2.bmp, -v2.ox, -v2.oy, 0);
        }
      });
      return res;
    };

    // Disable all vanilla AI reaction/attack handlers when in 2-Player mode so P2 is 100% human-controlled!
    ["_event_new", "_event_NotAgressive", "_event_Agressive", "_event_newInRange"].forEach(function (aiMethod) {
      if (typeof AE8.prototype[aiMethod] === "function") {
        var origAiFn = AE8.prototype[aiMethod];
        AE8.prototype[aiMethod] = function () {
          if (Engine.engine && Engine.engine.getGameAttribute("2player")) return;
          if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) {
            var pm = window.__PRACTICE_CPU_MODE__ || "free";
            if (pm === "idle" || pm === "block") return;
          }
          return origAiFn.apply(this, arguments);
        };
      }
    });

    // IMPORTANT: ActorEvents_8 uses `_event_Updating` (NOT `_event_Updated`!)
    var origP2Upd = AE8.prototype._event_Updating || AE8.prototype._event_Updated;
    var p2UpdKey = AE8.prototype._event_Updating ? "_event_Updating" : "_event_Updated";
    AE8.prototype[p2UpdKey] = function () {
      if (window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) return;
      var gaPre2 = Engine.engine;
      if (gaPre2 && (gaPre2.getGameAttribute("p2out") || gaPre2.getGameAttribute("P1out"))) {
        if (tryMmaKnockdownJumpMount(Script, Engine, gaPre2.getGameAttribute("p2out") ? 2 : 1)) return;
      }
      var res = origP2Upd ? origP2Upd.apply(this, arguments) : undefined;
      var ga = Engine.engine;
      var p2Out = !!ga.getGameAttribute("p2out");
      var p1OutNow2 = !!ga.getGameAttribute("P1out");
      if (p2Out || p1OutNow2) {
        if (tryMmaKnockdownJumpMount(Script, Engine, p2Out ? 2 : 1)) return;
      }
      var isStun = !!ga.getGameAttribute("P2Stuned");
      var roundOver = !!ga.getGameAttribute("RoundOver");

      // Cancel active kick immediately on knockdown/stun/round-over so legs NEVER stay invisible!
      if (state.p2Kick && (p2Out || isStun || roundOver)) {
        endP2Kick(Script, Engine);
      }

      if (actorAlive(this.actor) && !p2Out) {
        if (state.p2Kick) {
          // Full-body Engine v2 kick already bakes torso lean/rotation; keep Box2D torso actor upright so it doesn't double-rotate!
          this.actor.setAngle(0);
        }

        var is2P = !!ga.getGameAttribute("2player");
        var now = Date.now();
        var p2ArchLive = !is2P ? getActiveArchetype(false, Engine) : null;
        if (isGuardBroken(false) && this._Block) {
          state.p2AiBlockUntil = 0;
          releaseP2Guard(this, Engine);
          try { Script.simulateKeyRelease("U"); } catch (e) {}
        }
        if (isStun) {
          state.p2AiBlockUntil = 0;
          if (!state.p2WasStunned) {
            state.p2WasStunned = true;
            state.p2StunGraceUntil = now + 260;
          }
          if (is2P) {
            if (state.p2BlockHeld2P && !isGuardBroken(false)) {
              holdP2GuardUp(this, Script, Engine);
            } else {
              releaseP2Guard(this, Engine);
            }
          } else {
            // Iron Chin fighters stand their ground even while rocked; others backpedal!
            if (p2ArchLive && p2ArchLive.id === "iron_chin") {
              this._StunBackup = false;
              this.actor.setXVelocity(2);
            } else {
              this.actor.setXVelocity(8);
            }
          }
        } else {
          if (state.p2WasStunned) {
            state.p2WasStunned = false;
            if (is2P && !state.p2BlockHeld2P) {
              releaseP2Guard(this, Engine);
            }
          } else if (is2P) {
            if (state.p2BlockHeld2P && !isGuardBroken(false)) {
              holdP2GuardUp(this, Script, Engine);
            } else if (this._Block) {
              releaseP2Guard(this, Engine);
            }
          } else if (state.p2AiBlockUntil) {
            // Maintain AI kick-block guard visually & mechanically until timer expires (unless Guard Broken!)
            if (now < state.p2AiBlockUntil && !isGuardBroken(false)) {
              holdP2GuardUp(this, Script, Engine);
            } else {
              state.p2AiBlockUntil = 0;
              releaseP2Guard(this, Engine);
            }
          }
        }

        // Helper for AI punch triggers (clean tap + release)
        var selfP2 = this;
        var aiTapPunch = function (keyName, holdMs) {
          try {
            Script.simulateKeyPress(keyName);
            Script.runLater(holdMs || 180, function () {
              try { Script.simulateKeyRelease(keyName); } catch (e) {}
            }, selfP2.actor);
          } catch (e) {}
        };

        // Archetype AI Personalities + Final-10 Clapper Urgency (1P AI only)
        if (!is2P && isFightScene(Script) && Script.getCurrentSceneName() !== "Tutorial" &&
            !isStun && !state.p2Kick && !ga.getGameAttribute("RoundOver") &&
            !ga.getGameAttribute("fightOver") && !ga.getGameAttribute("P1out") &&
            state.p1Body && actorAlive(state.p1Body.actor)) {
          var dxAI = this.actor.getXCenter() - state.p1Body.actor.getXCenter();
          var diffAI = Number(ga.getGameAttribute("DifficultyLevel") || 2);
          var urgent = !!state.finalTenUrgency;

          // Training Lab Practice CPU Behavior Overrides
          var pracMode = (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring)
            ? (window.__PRACTICE_CPU_MODE__ || "free") : null;
          if (pracMode === "idle") {
            this._Agressive = false;
            if (this._Block) releaseP2Guard(this, Engine);
            state.p2AiBlockUntil = 0;
            state.p2CounterDueAt = 0;
            return res;
          }
          if (pracMode === "block") {
            this._Agressive = false;
            if (!isGuardBroken(false)) {
              state.p2AiBlockUntil = now + 400;
              holdP2GuardUp(this, Script, Engine);
            }
            return res;
          }
          if (pracMode === "counter") {
            if (!isGuardBroken(false) && !state.p2CounterDueAt) {
              state.p2AiBlockUntil = now + 300;
              holdP2GuardUp(this, Script, Engine);
            }
          }

          // Final-10 Clapper Urgency: push forward & hunt the round-steal / finish!
          if (urgent) {
            this._Agressive = true;
          }

          // Adaptive AI: Track P1 turtling behind block so Pro/Champ AI cracks guard instead of looping!
          var p1HoldingBlock = !!(state.p1Body && state.p1Body._Block);
          if (p1HoldingBlock) {
            if (!state.p1BlockHoldStartMs) state.p1BlockHoldStartMs = now;
          } else {
            state.p1BlockHoldStartMs = 0;
          }
          var p1TurtleMs = state.p1BlockHoldStartMs ? (now - state.p1BlockHoldStartMs) : 0;

          // Adaptive AI: Active Anti-Spam & Pocket Defense (stops uppercut/punch spam cold!)
          var p1SwingingPower = !!(ga.getGameAttribute("Cross") || ga.getGameAttribute("UpperCutL") || ga.getGameAttribute("UppercutR"));
          var p1SwingingAny = p1SwingingPower || !!ga.getGameAttribute("Jab");
          var recentPunches = Array.isArray(state.p1RecentPunches)
            ? state.p1RecentPunches.filter(function (ts) { return (now - ts) < 3200; }).length : 0;
          var p1IsSpamming = (state.p1UpperSpam >= 2) || (recentPunches >= 3);
          if (p1SwingingAny && !this._Block && !this._punch && !this._punch2 && !isGuardBroken(false) &&
              dxAI <= 138 && now >= (state.p2NextReactMs || 0)) {
            var baseDef = diffAI >= 3 ? (p1SwingingPower ? 0.46 : 0.28)
                        : diffAI === 2 ? (p1SwingingPower ? 0.30 : 0.16)
                        : 0.10;
            if (p1IsSpamming) baseDef = diffAI >= 3 ? 0.86 : (diffAI === 2 ? 0.68 : 0.34);
            state.p2NextReactMs = now + 260;
            if (Math.random() < baseDef) {
              if (p1IsSpamming && !this._inCorner && Math.random() < 0.42) {
                // Slip/back-step out of pocket to make spammed uppercut whiff, then counter!
                this.actor.setXVelocity(25);
                state.p2CounterDueAt = now + 220;
              } else {
                state.p2AiBlockUntil = now + (p1IsSpamming ? 320 : 240);
                holdP2GuardUp(this, Script, Engine);
                if (diffAI >= 2 || p1IsSpamming) {
                  state.p2CounterDueAt = now + (diffAI >= 3 ? 130 : 165);
                }
              }
            }
          }

          // Adaptive AI: Close distance actively when outside pocket on Pro/Champ
          if (diffAI >= 2 && dxAI > 162 && !this._Block && !this._punch && !this._punch2 &&
              now >= (state.p2NextStyleActMs || 0) && Math.random() < (diffAI >= 3 ? 0.08 : 0.05)) {
            this.actor.setXVelocity(-18);
          }

          // Adaptive AI: Punish repeated low/high kick spam with faster check/counter readiness
          if (diffAI >= 2 && (state.p1LowKickSpam >= 2 || state.p1HighKickSpam >= 2) &&
              state.p1Kick && !this._Block && !isGuardBroken(false) && dxAI <= 170) {
            var adaptChance = diffAI >= 3 ? 0.68 : 0.45;
            if (Math.random() < adaptChance) {
              state.p2AiBlockUntil = now + 380;
              holdP2GuardUp(this, Script, Engine);
              state.p2CounterDueAt = now + 200;
            }
          }

          // Adaptive AI: Mid-range Step-In Feint & Bait (Pro/Champ) to draw a whiff & counter!
          if (diffAI >= 2 && !this._punch && !this._punch2 && !this._Block &&
              dxAI >= 118 && dxAI <= 205 && now >= (state.aiLastFeintMs || 0) &&
              now >= (state.p2NextStyleActMs || 0) && Math.random() < (diffAI >= 3 ? 0.032 : 0.018)) {
            state.aiLastFeintMs = now + (diffAI >= 3 ? 3600 : 5200);
            state.p2NextStyleActMs = now + 520;
            this.actor.setXVelocity(-22);
            Script.runLater(125, function () {
              try {
                if (!actorAlive(selfP2.actor) || ga.getGameAttribute("P2Stuned") || ga.getGameAttribute("p2out")) return;
                selfP2.actor.setXVelocity(18);
                if (!isGuardBroken(false)) {
                  state.p2AiBlockUntil = Date.now() + 240;
                  holdP2GuardUp(selfP2, Script, Engine);
                }
              } catch (e) {}
            }, selfP2.actor);
          }

          // Adaptive AI: Crack P1's guard when P1 turtles continuously (> 1.25s) at close range!
          if (diffAI >= 2 && p1TurtleMs >= 1250 && dxAI <= 128 &&
              now >= (state.p2NextStyleActMs || 0) && !this._punch && !this._punch2 && !this._Block &&
              ga.getGameAttribute("canPunch2")) {
            state.p2NextStyleActMs = now + (diffAI >= 3 ? 880 : 1200);
            state.p1BlockHoldStartMs = now - 400;
            aiTapPunch(dxAI < 96 ? "Y" : "M", 190);
          }

          // Finish-hunting & MMA 2-piece mixups for ALL archetypes on Pro/Champ!
          if (diffAI >= 2 && dxAI <= 140 && (ga.getGameAttribute("P1Stun") || isGuardBroken(true)) &&
              now >= (state.p2NextStyleActMs || 0) && !this._punch && !this._punch2 && !this._Block &&
              ga.getGameAttribute("canPunch2")) {
            state.p2NextStyleActMs = now + 760;
            aiTapPunch("M", 170);
            Script.runLater(210, function () {
              if (!ga.getGameAttribute("p2out") && !ga.getGameAttribute("P2Stuned") && !ga.getGameAttribute("RoundOver")) {
                aiTapPunch("Y", 180);
              }
            }, this.actor);
          }

          // Counter Striker / Anti-Spam immediate back-and-forth punish after blocking P1's punch or kick!
          if (state.p2CounterDueAt && now >= state.p2CounterDueAt) {
            state.p2CounterDueAt = 0;
            state.p2AiBlockUntil = 0;
            releaseP2Guard(this, Engine);
            if (dxAI >= 26 && dxAI <= 155 && ga.getGameAttribute("canPunch2")) {
              aiTapPunch(dxAI < 95 ? "Y" : "M", 165);
              // On Pro/Champ, follow up 40% of counters with a crisp 2-piece combo, then reset angle!
              if (diffAI >= 2 && Math.random() < (diffAI >= 3 ? 0.45 : 0.30)) {
                Script.runLater(195, function () {
                  try {
                    if (!actorAlive(selfP2.actor) || ga.getGameAttribute("p2out") || ga.getGameAttribute("P2Stuned") || ga.getGameAttribute("RoundOver")) return;
                    aiTapPunch(dxAI < 95 ? "M" : "Y", 165);
                    if (!selfP2._inCorner && Math.random() < 0.45) {
                      Script.runLater(180, function () {
                        try { if (actorAlive(selfP2.actor) && !ga.getGameAttribute("P2Stuned")) selfP2.actor.setXVelocity(15); } catch (e) {}
                      }, selfP2.actor);
                    }
                  } catch (e) {}
                }, this.actor);
              }
              state.p2NextStyleActMs = now + (diffAI >= 3 ? 480 : 560);
            }
          }

          // Archetype-specific spacing & offensive bursts
          if (now >= (state.p2NextStyleActMs || 0) && !this._punch && !this._punch2 && !this._Block && ga.getGameAttribute("canPunch2")) {
            var isKicksOnlyAI = !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.kicksOnly);
            if (!isKicksOnlyAI) {
              if (p2ArchLive && p2ArchLive.id === "kickboxer" && dxAI < 66 && !this._inCorner && !urgent && !isGuardBroken(false)) {
                // Kickboxer resets to kicking range when crowded!
                state.p2NextStyleActMs = now + 1150;
                this.actor.setXVelocity(18);
              } else if ((p2ArchLive && p2ArchLive.id === "ko_artist") && dxAI <= 135 && (ga.getGameAttribute("P1Stun") || isGuardBroken(true) || Math.random() < (urgent ? 0.55 : 0.34))) {
                // KO Artist hunts crushing uppercuts & heavy crosses!
                state.p2NextStyleActMs = now + (urgent ? 780 : 1220 - diffAI * 120);
                aiTapPunch(dxAI < 110 ? "Y" : "M", 190);
              } else if ((p2ArchLive && p2ArchLive.id === "pressure_brawler") && dxAI <= 150) {
                // Pressure Brawler chains forward jab -> cross pressure flurries!
                this._Agressive = true;
                state.p2NextStyleActMs = now + (urgent ? 760 : 1180 - diffAI * 120);
                aiTapPunch("N", 160);
                Script.runLater(210, function () {
                  if (!ga.getGameAttribute("p2out") && !ga.getGameAttribute("P2Stuned") && !ga.getGameAttribute("RoundOver")) {
                    aiTapPunch("M", 180);
                  }
                }, this.actor);
              } else if (urgent && dxAI <= 155) {
                // Any archetype turns up the heat during the final 10 seconds!
                state.p2NextStyleActMs = now + 820;
                aiTapPunch(Math.random() < 0.45 ? "Y" : "M", 180);
              } else {
                state.p2NextStyleActMs = now + 520;
              }
            }
          }
        }

        // AI MMA Kick Decision Logic (Archetype-aware + Final-10 Urgency!)
        var inBoxing = !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.boxingMode);
        if (!is2P && !inBoxing && isFightScene(Script) && Script.getCurrentSceneName() !== "Tutorial" &&
            !isStun && !state.p2Kick && !state.p1Kick &&
            !ga.getGameAttribute("RoundOver") && !ga.getGameAttribute("fightOver") &&
            !ga.getGameAttribute("P1out") && state.p1Body && actorAlive(state.p1Body.actor)) {
          var nowK = Date.now();
          var diff = Number(ga.getGameAttribute("DifficultyLevel") || 2);
          var isKicksOnly = !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.kicksOnly);
          var interval = isKicksOnly ? 720 : (2000 - diff * 250);
          if (p2ArchLive && p2ArchLive.id === "kickboxer" && !isKicksOnly) interval = Math.round(interval * 0.62);
          if (p2ArchLive && p2ArchLive.id === "ko_artist" && !isKicksOnly) interval = Math.round(interval * 1.25);
          if (state.finalTenUrgency) interval = Math.round(interval * 0.72);
          if (nowK - state.p2LastAiKickTime > interval && !this._punch && !this._punch2 && !this._Block) {
            var dx = this.actor.getXCenter() - state.p1Body.actor.getXCenter();
            if (dx >= 38 && dx <= 162) {
              var p2CfgK = getFighterConfig(false, Engine);
              var kProb = isKicksOnly ? 0.88
                : ((p2CfgK && typeof p2CfgK.kickChance === "number")
                  ? Math.max(0, Math.min(1, p2CfgK.kickChance / 100))
                  : (0.42 + 0.12 * diff));
              if (p2ArchLive && p2ArchLive.id === "kickboxer") kProb = Math.min(0.95, kProb + 0.28);
              if (state.finalTenUrgency) kProb = Math.min(0.95, kProb + 0.14);
              if (Math.random() < kProb) {
                state.p2LastAiKickTime = nowK;
                var highBias = (p2ArchLive && p2ArchLive.id === "kickboxer") ? 0.50 : 0.44;
                if (state.finalTenUrgency) highBias += 0.12;
                var kType = Math.random() < highBias ? "high" : "low";
                performP2Kick(kType, Script, Engine);
              } else {
                // Retry smoothly in ~450ms instead of rolling every single frame
                state.p2LastAiKickTime = nowK - interval + 450;
              }
            }
          }
        }
      }
      return res;
    };

    // 9. P2 Head Tracker + Career/Story Strike Damage Scaling + Crisp Health Bar Border + Stun Drop
    if (AE12 && AE12.prototype) {
      var origP2HeadInit = AE12.prototype.init;
      AE12.prototype.init = function () {
        state.p2HeadBeh = this;
        var res = origP2HeadInit.apply(this, arguments);
        var ga = Engine.engine;
        var p2hp = Number(ga.getGameAttribute("P2HP")) || 80;
        var p2Max = Number(ga.getGameAttribute("P2MaxHP")) || 0;
        if (ga.getGameAttribute("Exhibition")) {
          this._Barend = Math.max(p2Max || 60, p2hp);
        } else if (!this._Barend || this._Barend < p2hp) {
          this._Barend = p2hp;
        }
        // Balanced global damage & stun tuning (longer tactical bouts — uppercuts can't end Round 1 in 4 hits!)
        var p1CfgStats = getFighterConfig(true, Engine);
        var p2CfgStats = getFighterConfig(false, Engine);
        var pMult = ((p1CfgStats && typeof p1CfgStats.power === "number" && p1CfgStats.power > 0) ? p1CfgStats.power : 1.0) * 0.65;
        if (ga.getGameAttribute("Career")) pMult *= 1.05;
        var p1ArchP = getActiveArchetype(true, Engine);
        if (p1ArchP && p1ArchP.id === "ko_artist") pMult *= 1.14;
        if (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.p1Stats) {
          pMult *= (window.__STORY_FIGHT_ACTIVE__.p1Stats.powerMult || 1.0);
        }
        if (window.__GRAND_PRIX_FIGHT__ && typeof window.__GRAND_PRIX_FIGHT__.powerScale === "number") {
          pMult *= window.__GRAND_PRIX_FIGHT__.powerScale;
        }
        if (window.__EXTRA_MODE_FIGHT__ && typeof window.__EXTRA_MODE_FIGHT__.powerScale === "number") {
          pMult *= window.__EXTRA_MODE_FIGHT__.powerScale;
        }
        pMult = Math.max(0.4, Math.min(2.2, pMult));
        if (typeof this._CrossDamage === "number")  this._CrossDamage  = Math.max(1, Math.round(this._CrossDamage * pMult));
        if (typeof this._LupperDamage === "number") this._LupperDamage = Math.max(2, Math.round(this._LupperDamage * pMult));
        if (typeof this._RUpperDamage === "number") this._RUpperDamage = Math.max(2, Math.round(this._RUpperDamage * pMult));
        if (p2CfgStats && typeof p2CfgStats.chin === "number") {
          this._Chin = Math.max(1, Math.min(12, Math.round(p2CfgStats.chin)));
        }
        var p2ArchC = getActiveArchetype(false, Engine);
        if (p2ArchC && p2ArchC.id === "iron_chin") {
          this._Chin = Math.min(14, (typeof this._Chin === "number" ? this._Chin : 5) + 2);
        }
        if (window.__EXTRA_MODE_FIGHT__ && typeof window.__EXTRA_MODE_FIGHT__.p2ChinDelta === "number" && window.__EXTRA_MODE_FIGHT__.p2ChinDelta !== 0) {
          this._Chin = Math.max(1, Math.min(14, (typeof this._Chin === "number" ? this._Chin : 5) + window.__EXTRA_MODE_FIGHT__.p2ChinDelta));
        }
        if (typeof this._Chin === "number" && typeof this._StunChance === "number") {
          this._StunChance = Math.max(18, Math.round(20 + this._Chin * 2.2));
        }
        // Grand Prix Mode: fatigued P1 punches have slightly lower stun rate against fresh opponents
        if (window.__GRAND_PRIX_FIGHT__ && typeof window.__GRAND_PRIX_FIGHT__.powerScale === "number" && window.__GRAND_PRIX_FIGHT__.powerScale < 0.99) {
          if (typeof this._StunChance === "number") {
            this._StunChance += Math.round((1 - window.__GRAND_PRIX_FIGHT__.powerScale) * 14);
          }
        }
        return res;
      };
      var origP2HeadHit = AE12.prototype._event_GroupGroup;
      if (origP2HeadHit) {
        AE12.prototype._event_GroupGroup = function () {
          if (window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive()) return;
          var ga = Engine.engine;
          var is2P = !!ga.getGameAttribute("2player");
          var wasStun = !!ga.getGameAttribute("P2Stuned") && Date.now() >= state.p2StunGraceUntil;
          var p2Blocking = !isGuardBroken(false) && (!!(state.p2Body && state.p2Body._Block) || (is2P && state.p2BlockHeld2P));
          var emF = window.__EXTRA_MODE_FIGHT__;
          var hpBefore = Number(ga.getGameAttribute("P2HP") || 0);
          var wasPowerPunch = !!(ga.getGameAttribute("Cross") || ga.getGameAttribute("UpperCutL") || ga.getGameAttribute("UppercutR"));
          var prevCol = this._collision;
          // On Online Guest OR MMA Mode (where knockdowns jump to mount instead of boxing 10-count),
          // pad HP by +50 during origP2HeadHit so Stencyl NEVER runs its native ragdoll/slow-mo/broken-leg-joint KO!
          var guestPad2 = (window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest" && !allowHostDrop && !ga.getGameAttribute("p2out"));
          var mmaPad2 = !(emF && (emF.boxingMode || emF.kickboxingMode || emF.noGrappling || emF.sparring)) && !ga.getGameAttribute("p2out") && Script.getCurrentSceneName() !== "Tutorial";
          var doPad2 = guestPad2 || mmaPad2;
          if (doPad2) ga.gameAttributes.h.P2HP = Number(ga.getGameAttribute("P2HP") || 1) + 50;
          var res = origP2HeadHit.apply(this, arguments);
          if (doPad2) {
            ga.gameAttributes.h.P2HP = Math.max(guestPad2 ? 1 : 0, Number(ga.getGameAttribute("P2HP") || 51) - 50);
            this._RandomShockKO = 999;
          }
          if (!prevCol && this._collision && !ga.getGameAttribute("p2out") &&
              !ga.getGameAttribute("RoundOver") && Script.getCurrentSceneName() !== "Tutorial") {
            state.lastDropKind = "punch";
            state.lastKoWasKick = false;
            // Guard Break drain on blocked punches + Counter Striker AI counter trigger!
            if (p2Blocking) {
              var drainP2 = (ga.getGameAttribute("UpperCutL") || ga.getGameAttribute("UppercutR")) ? 28
                          : (ga.getGameAttribute("Cross") ? 20 : 14);
              var brokeP2P = applyGuardDrain(false, drainP2, Script, Engine);
              if (!brokeP2P && !is2P) {
                var p2ArchBlkP = getActiveArchetype(false, Engine);
                var isPracCounter = !!(emF && emF.sparring && window.__PRACTICE_CPU_MODE__ === "counter");
                if (isPracCounter || (p2ArchBlkP && p2ArchBlkP.id === "counter_striker")) {
                  state.p2CounterDueAt = Date.now() + 155;
                }
              }
            }
            if (window.BSMMA_PRACTICE && typeof window.BSMMA_PRACTICE.recordHit === "function") {
              var dealtP = Math.max(0, hpBefore - Number(ga.getGameAttribute("P2HP") || 0));
              var mvP = (ga.getGameAttribute("UpperCutL") || ga.getGameAttribute("UppercutR")) ? "UPPERCUT"
                      : (ga.getGameAttribute("Cross") ? "CROSS" : "JAB");
              window.BSMMA_PRACTICE.recordHit(p2Blocking ? (mvP + " (BLK)") : mvP, dealtP);
            }
            // Kicks Only Mode: punches deal ZERO damage!
            if (emF && emF.kicksOnly) {
              ga.gameAttributes.h.P2HP = hpBefore;
              if (!p2Blocking && actorAlive(this.actor)) {
                pushCallout("KICKS ONLY!", this.actor.getXCenter() - 36, this.actor.getY() - 28);
              }
              return res;
            }
            if (!p2Blocking) {
              var nowHitP = Date.now();
              var isUpperNow = !!(ga.getGameAttribute("UpperCutL") || ga.getGameAttribute("UppercutR"));
              if (!Array.isArray(state.p1RecentPunches)) state.p1RecentPunches = [];
              state.p1RecentPunches = state.p1RecentPunches.filter(function (ts) { return (nowHitP - ts) < 3200; });
              state.p1RecentPunches.push(nowHitP);
              if (isUpperNow) {
                state.p1UpperSpam = ((nowHitP - (state.p1LastUpperMs || 0)) < 2600) ? ((state.p1UpperSpam || 0) + 1) : 1;
                state.p1LastUpperMs = nowHitP;
              } else {
                state.p1UpperSpam = Math.max(0, (state.p1UpperSpam || 0) - 1);
              }
              var rawHpAfter = Number(ga.getGameAttribute("P2HP") || 0);
              var dealtDmg = Math.max(1, Math.round(hpBefore - rawHpAfter));
              // Uppercut spam diminishing returns: repeated naked uppercuts lose pop & get read by the AI!
              if (isUpperNow && state.p1UpperSpam >= 3 && dealtDmg > 2) {
                var refund = Math.ceil(dealtDmg * 0.45);
                ga.gameAttributes.h.P2HP = Math.min(hpBefore - 1, rawHpAfter + refund);
                dealtDmg = Math.max(1, dealtDmg - refund);
              }
              registerP1CleanHit(Engine, this.actor, "punch", dealtDmg);
              if (emF && emF.sparring) {
                if (Number(ga.getGameAttribute("P2HP") || 0) < 15) ga.gameAttributes.h.P2HP = 15;
                return res;
              }
              // One-Shot KO Mode: any clean unblocked power punch drops P2 instantly!
              if (emF && emF.oneShot && wasPowerPunch) {
                state.koFlashUntil = Date.now() + 95;
                dropFighterP2(Script, Engine, this, "punch");
                return res;
              }
            }
            // Only instant-drop a stunned opponent if HP is below 48% (prevents cheap 12-second R1 knockouts!)
            var p2MaxNow = Math.max(1, Number(ga.getGameAttribute("P2MaxHP") || this._Barend || 80));
            var p2HpNow = Number(ga.getGameAttribute("P2HP") || 0);
            if (p2HpNow <= 0 || (wasStun && !p2Blocking && wasPowerPunch && (p2HpNow / p2MaxNow) <= 0.48)) {
              dropFighterP2(Script, Engine, this, "punch");
            }
          }
          return res;
        };
      }
      var origP2HeadDraw = AE12.prototype._event_Drawing;
      if (origP2HeadDraw) {
        AE12.prototype._event_Drawing = function (g) {
          var ga = Engine.engine;
          var p2hp = Number(ga.getGameAttribute("P2HP")) || 0;
          var p2Max = Number(ga.getGameAttribute("P2MaxHP")) || 0;
          var targetBar = Math.max(60, p2Max, p2hp);
          if (!this._Barend || this._Barend < targetBar) {
            this._Barend = targetBar;
          }
          if (p2hp < 0) {
            ga.gameAttributes.h.P2HP = 0;
            p2hp = 0;
          }
          var refUp = !!getFirstActor(Script, 94);
          var showBars = this.wrapper && this.wrapper.enabled && !ga.getGameAttribute("RoundOver") && !refUp && g && Script.getCurrentSceneName() !== "Tutorial";
          if (!showBars) return;
          var sw = Script.getScreenWidth() || 600;
          try {
            var fullMax = Math.max(1, Number(ga.getGameAttribute("P2MaxHP")) || this._Barend || 75);
            if (typeof state.p2TrailHp !== "number" || state.p2TrailHp < p2hp) {
              state.p2TrailHp = p2hp;
            } else if (state.p2TrailHp > p2hp) {
              state.p2TrailHp = Math.max(p2hp, state.p2TrailHp - Math.max(0.18, (state.p2TrailHp - p2hp) * 0.08));
            }
            drawUfcHealthBar(g, BitmapData, {
              x: sw - 234, y: 5, w: 228, h: 21,
              alignRight: true,
              pct: p2hp / fullMax,
              trailPct: state.p2TrailHp / fullMax,
              capPct: 1,
              name: getDisplayFighterName(false, Engine)
            });
            if (this._stunCount > 0) {
              // Always sit cleanly on Row 3 (y=39) below the Guard Integrity Bar (y=28) so they NEVER overlap!
              var stunY = 39;
              var sPct = Math.min(1, this._stunCount / 3.5);
              var sFlash = (Math.floor(Date.now() / 140) % 2 === 0);
              drawUfcMiniPill(g, BitmapData, sw - 96, stunY, 86, 11, sPct, true,
                0xfef08a, sFlash ? 0xfacc15 : 0xf59e0b, 0xb45309,
                "ROCKED!", 0xffffff);
            }
          } catch (e) {}
        };
      }
    }

    function layoutMainMenu() {
      // Legacy Stencyl Title scene should NEVER be visible — hide its actors & immediately show the modern Main Menu!
      [1, 7, 8].forEach(function (aid) {
        try {
          var a = Script.getActor(aid);
          if (a && actorAlive(a)) { a.setX(-9999); a.setY(-9999); }
        } catch (e) {}
      });
      var posterElM = document.getElementById("bsmma-event-poster-overlay");
      var busyOverlay = !!(window.__TITLE_SPLASH_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__TALE_OF_TAPE_OPEN__ ||
        window.__STORY_CAREER_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__PRIDE_WHEEL_OPEN__ || window.__MODES_HUB_OPEN__ ||
        window.__ONLINE_HUB_OPEN__ || (Date.now() < (state.gpSuppressAbortUntil || 0)) ||
        (posterElM && posterElM.classList.contains("visible")));
      if (!busyOverlay && Date.now() >= (window.__FIGHT_LAUNCH_GRACE_UNTIL__ || 0)) {
        if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
          window.BSMMA_MENU.showMainMenuImmediate();
        }
      } else if (!busyOverlay && !window.__TITLE_SPLASH_OPEN__ && window.BSMMA_MENU && typeof window.BSMMA_MENU.setMainMenuVisible === "function") {
        window.BSMMA_MENU.setMainMenuVisible(true);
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

    window.resetCareerButton = function () {
      try {
        var cBtn = Script.getActor(1);
        if (cBtn && actorAlive(cBtn)) {
          cBtn.setAnimation("ani1");
        }
        if (state.se3Beh) state.se3Beh._lockedMenu = false;
      } catch (e) {}
    };

    window.resetGrandPrixButton = function () {
      try {
        state.gpMenuSelected = false;
        var gpBtn = document.getElementById("main-gp-btn");
        if (gpBtn) {
          gpBtn.classList.remove("gp-pressed", "gp-kb-selected");
        }
        if (state.se3Beh) state.se3Beh._lockedMenu = false;
        if (typeof window.syncGrandPrixMainMenuButton === "function") {
          window.syncGrandPrixMainMenuButton();
        }
      } catch (e) {}
    };

    // 10. Fight Now Button (ActorEvents_192) & Revamped Story Career Button (ActorEvents_52) on Main Menu
    if (AE192 && AE192.prototype) {
      var origAE192Init = AE192.prototype.init;
      AE192.prototype.init = function () {
        var res = origAE192Init.apply(this, arguments);
        layoutMainMenu();
        Script.runLater(10, layoutMainMenu, this.actor);
        return res;
      };

      AE192.prototype._customEvent_onActor = function () {
        if (window.__FIGHT_NOW_OPEN__ || window.__STORY_CAREER_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ || window.__CAF_STUDIO_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__) return;
        this.actor.setAnimation("ani2");
        try { Script.playSound(Script.getSound(214)); } catch (e) {}
        if (typeof window.openFightNowMenu === "function") {
          window.openFightNowMenu();
        }
      };
    }

    if (AE52 && AE52.prototype) {
      AE52.prototype._customEvent_onActor = function () {
        // Story / Career Mode removed in clean dev build
      };
    }

    // 11. Main Menu Layout Preservation & Input Guard + MODES 3rd Button (SceneEvents_3)
    if (SE3 && SE3.prototype) {
      var origSE3Init = SE3.prototype.init;
      SE3.prototype.init = function () {
        state.se3Beh = this;
        state.gpMenuSelected = false;
        var ga = Engine.engine;
        ga.gameAttributes.h["2player"] = false;
        ga.gameAttributes.h.Exhibition = false;
        ga.gameAttributes.h.CustomP1Id = 0;
        ga.gameAttributes.h.CustomP2Id = 0;
        if (typeof state.savedCareerDiff === "number") {
          ga.gameAttributes.h.DifficultyLevel = state.savedCareerDiff;
          state.savedCareerDiff = null;
        }
        if (!state.storyFinishQueued) {
          window.__STORY_FIGHT_ACTIVE__ = null;
        }
        if (!state.gpFinishQueued && Date.now() >= (state.gpSuppressAbortUntil || 0) && !window.__GRAND_PRIX_OPEN__ && !window.__PRIDE_WHEEL_OPEN__) {
          window.__GRAND_PRIX_FIGHT__ = null;
          // Anti-cheat: quitting a Grand Prix fight via Pause -> Home forfeits & resets the run!
          if (typeof window.abortGrandPrixRun === "function") {
            window.abortGrandPrixRun();
          }
        }
        if (!state.extraFinishQueued) {
          window.__EXTRA_MODE_FIGHT__ = null;
          if (typeof window.abortExtraModeRun === "function") {
            window.abortExtraModeRun();
          }
        }
        syncChampHud(false);
        clearKoSlowMo();
        // Prevent startup title voice SFX (sound 209) and title screen music (sound 186 on channel 13)
        // from auto-playing the moment the game opens (in-fight SFX remain 100% intact!).
        ga.gameAttributes.h.SayTitle = true;
        var origLoopCh = Script.loopSoundOnChannel;
        Script.loopSoundOnChannel = function (snd, ch) {
          if (ch === 13) return;
          return origLoopCh.apply(this, arguments);
        };
        var res;
        try {
          res = origSE3Init.apply(this, arguments);
        } finally {
          Script.loopSoundOnChannel = origLoopCh;
        }
        try { Script.stopSoundOnChannel(13); } catch (e) {}
        var cBtn = Script.getActor(1);
        var fnBtn = Script.getActor(7);
        var setBtn = Script.getActor(8);
        if (fnBtn && actorAlive(fnBtn)) {
          this._actorsList = [cBtn, fnBtn, setBtn].filter(Boolean);
        }
        layoutMainMenu();
        Script.runLater(10, layoutMainMenu, null);
        if (typeof window.hideBsmmaLoadingScreen === "function") {
          window.hideBsmmaLoadingScreen();
        }
        return res;
      };

      // Keyboard Up/Down/Space seamlessly cycles CAREER (0) -> FIGHT NOW (1) -> GRAND PRIX (gpMenuSelected) -> SETTINGS (2)
      var origSE3Down = SE3.prototype._event_Down;
      if (origSE3Down) {
        SE3.prototype._event_Down = function (pressed) {
          if (window.__FIGHT_NOW_OPEN__ || window.__STORY_CAREER_OPEN__ || window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__) return;
          if (this.wrapper && this.wrapper.enabled && pressed && this._actorsList && this._actorsList.length >= 3) {
            if (!state.gpMenuSelected && this._selectedIndex === 1) {
              state.gpMenuSelected = true;
              if (typeof window.syncGrandPrixMainMenuButton === "function") window.syncGrandPrixMainMenuButton();
              return;
            }
            if (state.gpMenuSelected) {
              state.gpMenuSelected = false;
              this._selectedIndex = 2;
              if (typeof window.syncGrandPrixMainMenuButton === "function") window.syncGrandPrixMainMenuButton();
              return;
            }
          }
          return origSE3Down.apply(this, arguments);
        };
      }

      var origSE3Up = SE3.prototype._event_Up;
      if (origSE3Up) {
        SE3.prototype._event_Up = function (pressed) {
          if (window.__FIGHT_NOW_OPEN__ || window.__STORY_CAREER_OPEN__ || window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__) return;
          if (this.wrapper && this.wrapper.enabled && pressed && this._actorsList && this._actorsList.length >= 3) {
            if (!state.gpMenuSelected && this._selectedIndex === 2) {
              state.gpMenuSelected = true;
              if (typeof window.syncGrandPrixMainMenuButton === "function") window.syncGrandPrixMainMenuButton();
              return;
            }
            if (state.gpMenuSelected) {
              state.gpMenuSelected = false;
              this._selectedIndex = 1;
              if (typeof window.syncGrandPrixMainMenuButton === "function") window.syncGrandPrixMainMenuButton();
              return;
            }
          }
          return origSE3Up.apply(this, arguments);
        };
      }

      var origSE3Space = SE3.prototype._event_Space;
      if (origSE3Space) {
        SE3.prototype._event_Space = function (pressed) {
          if (window.__FIGHT_NOW_OPEN__ || window.__STORY_CAREER_OPEN__ || window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__) return;
          if (this.wrapper && this.wrapper.enabled && pressed && state.gpMenuSelected) {
            try { Script.playSound(Script.getSound(214)); } catch (e) {}
            if (typeof window.openModesHub === "function") window.openModesHub();
            else if (typeof window.openGrandPrixMode === "function") window.openGrandPrixMode();
            return;
          }
          return origSE3Space.apply(this, arguments);
        };
      }

      var origSE3Upd = SE3.prototype._event_Updating;
      if (origSE3Upd) {
        SE3.prototype._event_Updating = function () {
          if (state.gpMenuSelected && this._actorsList) {
            for (var i = 0; i < this._actorsList.length; i++) {
              try { this._actorsList[i].say("buttonEffect", "_customEvent_removeEffect"); } catch (e) {}
            }
            return;
          }
          return origSE3Upd.apply(this, arguments);
        };
      }

      ["_event_Click", "_event_Moved"].forEach(function (evName) {
        var origEv = SE3.prototype[evName];
        if (origEv) {
          SE3.prototype[evName] = function () {
            if (window.__FIGHT_NOW_OPEN__ || window.__STORY_CAREER_OPEN__ || window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__) return;
            if (evName === "_event_Moved" && this._actorsList) {
              for (var i = 0; i < this._actorsList.length; i++) {
                var act = this._actorsList[i];
                if (act && actorAlive(act) && act.isMouseOver()) {
                  if (state.gpMenuSelected) {
                    state.gpMenuSelected = false;
                    if (typeof window.syncGrandPrixMainMenuButton === "function") window.syncGrandPrixMainMenuButton();
                  }
                  break;
                }
              }
            }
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
          Engine.engine.gameAttributes.h.CustomP1Id = 0;
          Engine.engine.gameAttributes.h.CustomP2Id = 0;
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
        Engine.engine.gameAttributes.h.Exhibition = false;
        Engine.engine.gameAttributes.h.CustomP1Id = 0;
        Engine.engine.gameAttributes.h.CustomP2Id = 0;
        syncChampHud(false);
        clearKoSlowMo();
        var res = origSE0Init.apply(this, arguments);
        var p2c = getFighterConfig(false, Engine);
        if (p2c && p2c.name) this._CharacteName = String(p2c.name);
        return res;
      };
    }

    if (SE11 && SE11.prototype) {
      if (SE11.prototype.init) {
        var origSE11Init = SE11.prototype.init;
        SE11.prototype.init = function () {
          state.activeSE11 = this;
          state.submissionWinner = 0;
          clearKoSlowMo();
          syncChampHud(false);
        clearKoSlowMo();
          if (window.BSMMA_MENU && typeof window.BSMMA_MENU.syncCanvasState === "function") {
            window.BSMMA_MENU.syncCanvasState(isFightScene(Script));
          }
          var res = origSE11Init.apply(this, arguments);
          if (typeof window.hideSceneCurtain === "function") {
            window.hideSceneCurtain(110);
          }
          // Trigger sleek 3.8s PPV Broadcast Lower-Third ONCE at the real opening of Round 1 (NEVER after knockdown get-ups!)
          if (window.__STORY_FIGHT_ACTIVE__ && !state.careerLowerThirdShown &&
              Number(Engine.engine.getGameAttribute("Round") || 1) === 1 &&
              Number(Engine.engine.getGameAttribute("P1TotalKnockedDown") || 0) === 0 &&
              Number(Engine.engine.getGameAttribute("P2TotalKnockedDown") || 0) === 0) {
            state.careerLowerThirdShown = true;
            state.careerLowerThirdUntil = Date.now() + 3800;
          } else {
            state.careerLowerThirdUntil = 0;
          }
          var p2c = getFighterConfig(false, Engine);
          var p2Id = Number(Engine.engine.getGameAttribute("player2Character") || 1);
          if (window.__GRAND_PRIX_FIGHT__ && window.__GRAND_PRIX_FIGHT__.oppName) {
            this._CharacteName = String(window.__GRAND_PRIX_FIGHT__.oppName);
          } else if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.oppName) {
            this._CharacteName = String(window.__EXTRA_MODE_FIGHT__.oppName);
          } else if (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.bout && window.__STORY_FIGHT_ACTIVE__.bout.oppName) {
            this._CharacteName = String(window.__STORY_FIGHT_ACTIVE__.bout.oppName);
          } else if (p2c && p2c.name) {
            this._CharacteName = String(p2c.name);
          } else if (!this._CharacteName && DEFAULT_P2_NAMES[p2Id]) {
            this._CharacteName = DEFAULT_P2_NAMES[p2Id][0];
          }
          return res;
        };
      }

      function buildPostFightResult(se11Beh) {
        var ga = Engine.engine;
        var p1Out = !!ga.getGameAttribute("P1out");
        var p2Out = !!ga.getGameAttribute("p2out");
        var isWaveOff = ((state.lastDropKind === "submission" || state.lastDropKind === "gnp") && (state.submissionWinner === 1 || state.submissionWinner === 2));
        var isKo = isWaveOff || !!ga.getGameAttribute("KockoutWin") || p1Out || p2Out;
        var won = false;
        var draw = false;
        if (isWaveOff) {
          won = (state.submissionWinner === 1);
          draw = false;
        } else if (isKo) {
          won = p2Out && !p1Out;
          draw = p1Out && p2Out;
        } else {
          // Ensure final round is scored by all 3 Judges before deciding!
          var curRFinal = Math.max(1, Number(ga.getGameAttribute("Round") || 1));
          if (state.lastScoredRound < curRFinal) {
            scoreRoundWithThreeJudges(curRFinal, ga, getDisplayFighterName(true, Engine), getDisplayFighterName(false, Engine));
          }
          var v3 = summarizeThreeJudgeVerdict(state.judgeCards);
          if (state.judgeCards && state.judgeCards.length > 0) {
            won = v3.won;
            draw = v3.draw;
            se11Beh._P1FinalScore = v3.p1Total;
            se11Beh._P2FinalScore = v3.p2Total;
          } else {
            var s1 = Number(se11Beh._P1FinalScore || 0);
            var s2 = Number(se11Beh._P2FinalScore || 0);
            won = s1 > s2;
            draw = s1 === s2;
          }
        }
        var verdict3 = (!isKo && state.judgeCards && state.judgeCards.length) ? summarizeThreeJudgeVerdict(state.judgeCards) : null;
        var gpF = window.__GRAND_PRIX_FIGHT__;
        var emF = window.__EXTRA_MODE_FIGHT__;
        var p1AccumFinal = Math.max(
          Number(ga.getGameAttribute("P1PunchAccum") || 0),
          gpF ? Number(gpF.liveP1PunchAccum || gpF.p1PunchAccum || 0) : 0,
          emF ? Number(emF.liveP1PunchAccum || emF.p1PunchAccum || 0) : 0
        );
        var resObj = {
          won: won,
          draw: draw,
          method: isKo ? (state.lastDropKind === "submission" ? "SUBMISSION" : "KO") : "DECISION",
          subName: (isKo && state.lastDropKind === "submission") ? (state.lastSubName || "SUBMISSION") : null,
          gnpTko: isKo && state.lastDropKind === "gnp",
          round: Number(ga.getGameAttribute("Round") || 1),
          kickFinish: isKo && !!state.lastKoWasKick,
          koKickKind: (isKo && state.lastKoWasKick) ? state.lastDropKind : null,
          p1Knockdowns: Number(ga.getGameAttribute("P1TotalKnockedDown") || 0),
          p2Knockdowns: Number(ga.getGameAttribute("P2TotalKnockedDown") || 0),
          p1Score: Number(se11Beh._P1FinalScore || 0),
          p2Score: Number(se11Beh._P2FinalScore || 0),
          judgeCards: (state.judgeCards || []).slice(),
          judgeVerdict: verdict3,
          p1PunchAccum: p1AccumFinal,
          p1RemainingHp: Number(ga.getGameAttribute("P1HP") || 0)
        };
        window.recordLifetimeStat({
          fights: 1,
          wins: won ? 1 : 0,
          kos: (won && isKo) ? 1 : 0,
          headKickKos: (won && isKo && resObj.koKickKind === "high") ? 1 : 0
        });
        return resObj;
      }

      function buildPostFightStatsSummary(se11Beh, resObj) {
        var ga = Engine.engine;
        var fs = state.fightStats || {};
        var lastCfg = state.lastFightCfg || {};
        var p1Cid = Number(ga.getGameAttribute("CustomP1Id") || 0);
        var p2Cid = Number(ga.getGameAttribute("CustomP2Id") || 0);
        var p1Id = p1Cid >= 100 ? p1Cid : Number(ga.getGameAttribute("Player1Character") || lastCfg.p1Char || 1);
        var p2Id = p2Cid >= 100 ? p2Cid : Number(ga.getGameAttribute("player2Character") || lastCfg.p2Char || 1);
        var venueKey = getActiveVenue(Engine, Script) || lastCfg.venue || "ufc";
        var jv = resObj.judgeVerdict;
        var methodLabel = resObj.draw ? (jv ? jv.type : "MAJORITY DRAW")
          : (resObj.method === "SUBMISSION"
              ? ("SUBMISSION (" + (resObj.subName || "TAP OUT") + ") • R" + resObj.round)
              : (resObj.method === "KO"
                  ? (resObj.gnpTko ? ("GROUND & POUND TKO • R" + resObj.round)
                     : resObj.koKickKind === "high" ? ("HEAD KICK KO • R" + resObj.round)
                     : resObj.koKickKind === "low" ? ("LEG KICK TKO • R" + resObj.round)
                     : ("KNOCKOUT • ROUND " + resObj.round))
                  : (jv ? (jv.type + " (" + jv.shortScores + ")") : ("DECISION (" + resObj.p1Score + "-" + resObj.p2Score + ")"))));
        return {
          venue: venueKey,
          p1Char: p1Id,
          p2Char: p2Id,
          p1Name: getDisplayFighterName(true, Engine),
          p2Name: getDisplayFighterName(false, Engine),
          won: !!resObj.won,
          draw: !!resObj.draw,
          method: resObj.method || "DECISION",
          methodLabel: methodLabel,
          judgeCards: resObj.judgeCards || [],
          judgeVerdict: jv || null,
          koSnapshot: null,
          isBoxingMode: !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.boxingMode),
          canRematch: !!(lastCfg && lastCfg.p1Char && !window.__GRAND_PRIX_FIGHT__ && !window.__STORY_FIGHT_ACTIVE__ && (!window.__EXTRA_MODE_FIGHT__ || !!window.__ONLINE_FIGHT_ACTIVE__)),
          stats: {
            p1Strikes: fs.p1Strikes || 0,
            p2Strikes: fs.p2Strikes || 0,
            p1Kicks:   fs.p1Kicks || 0,
            p2Kicks:   fs.p2Kicks || 0,
            p1Kds:     resObj.p2Knockdowns || 0,
            p2Kds:     resObj.p1Knockdowns || 0,
            p1Counters: fs.p1Counters || 0,
            p2Counters: fs.p2Counters || 0,
            p1MaxCombo: fs.p1MaxCombo || 0,
            p2MaxCombo: fs.p2MaxCombo || 0
          }
        };
      }

      function launchPostFightStatsThen(se11Beh, resObj, onContinueCb) {
        if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring) {
          onContinueCb();
          return;
        }
        if (typeof window.showPostFightStats === "function" && !state.postFightShown) {
          state.postFightShown = true;
          if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.cleanup === "function") window.BSMMA_GRAPPLING.cleanup();
          if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
          var summary = buildPostFightStatsSummary(se11Beh, resObj);
          var onRematch = summary.canRematch ? function () {
            if (window.__ONLINE_FIGHT_ACTIVE__ && typeof window.BSMMA_ONLINE_VOTE_REMATCH === "function") {
              window.BSMMA_ONLINE_VOTE_REMATCH();
              return;
            }
            var c = state.lastFightCfg;
            if (c && typeof window.startCustomFight === "function") {
              window.startCustomFight(c.p1Char, c.p2Char, c.difficulty, c.venue, c.twoPlayer, Object.assign({}, c.opts || {}, { _skipTape: false }));
            }
          } : null;
          if (typeof window.showPostFightStats === "function") {
            window.showPostFightStats(summary, onContinueCb, onRematch);
          } else if (window.BSMMA_MENU && window.BSMMA_MENU.showPostFightSummary) {
            window.BSMMA_MENU.showPostFightSummary(summary, onContinueCb, onRematch);
          } else if (onContinueCb) {
            onContinueCb();
          }
          return;
        }
        onContinueCb();
      }

      function maybeDispatchModeComplete(se11Beh) {
        if (window.__POST_FIGHT_STATS_OPEN__) return true;
        if (window.__ONLINE_FIGHT_ACTIVE__) return false;
        if (window.__GRAND_PRIX_FIGHT__ && !state.gpFinishQueued) {
          state.gpFinishQueued = true;
          var gpResult = buildPostFightResult(se11Beh);
          launchPostFightStatsThen(se11Beh, gpResult, function () {
            // Suppress SE3's Pause->Home anti-cheat abort while returning to the PRIDE Grand Prix wheel!
            state.gpSuppressAbortUntil = Date.now() + 2500;
            window.__PRIDE_WHEEL_OPEN__ = true;
            window.__GRAND_PRIX_OPEN__ = true;
            state.gpFinishQueued = false;
            window.__GRAND_PRIX_FIGHT__ = null;
            if (typeof window.exitFightToMenuScene === "function") window.exitFightToMenuScene();
            if (typeof window.onGrandPrixFightComplete === "function") {
              window.onGrandPrixFightComplete(gpResult);
            }
          });
          return true;
        }
        if (window.__EXTRA_MODE_FIGHT__ && !state.extraFinishQueued) {
          state.extraFinishQueued = true;
          var emSnap = window.__EXTRA_MODE_FIGHT__;
          var emResult = buildPostFightResult(se11Beh);
          emResult.extraMode = emSnap;
          launchPostFightStatsThen(se11Beh, emResult, function () {
            state.extraFinishQueued = false;
            window.__EXTRA_MODE_FIGHT__ = null;
            if (typeof window.exitFightToMenuScene === "function") window.exitFightToMenuScene();
            if (typeof window.onExtraModeFightComplete === "function") {
              window.onExtraModeFightComplete(emResult);
            }
          });
          return true;
        }
        if (window.__STORY_FIGHT_ACTIVE__ && !state.storyFinishQueued) {
          state.storyFinishQueued = true;
          var storyResult = buildPostFightResult(se11Beh);
          launchPostFightStatsThen(se11Beh, storyResult, function () {
            state.storyFinishQueued = false;
            if (typeof window.exitFightToMenuScene === "function") window.exitFightToMenuScene();
            if (typeof window.onStoryFightComplete === "function") {
              window.onStoryFightComplete(storyResult);
            }
          });
          return true;
        }
        return false;
      }

      state.triggerSubmissionPostFight = function () {
        if (!state.activeSE11) return;
        if (maybeDispatchModeComplete(state.activeSE11)) return;
        handleQuickFightContinue(state.activeSE11, function () {}, []);
      };

      function handleQuickFightContinue(se11Beh, origFn, args) {
        if (window.__POST_FIGHT_STATS_OPEN__) return;
        if (!state.postFightShown && typeof window.showPostFightStats === "function") {
          var qRes = buildPostFightResult(se11Beh);
          launchPostFightStatsThen(se11Beh, qRes, function () {
            if (typeof window.showSceneCurtain === "function") window.showSceneCurtain(true);
            if (Engine && Engine.engine && typeof Engine.engine.unpause === "function") {
              try { Engine.engine.unpause(); } catch (e) {}
            }
            try {
              var gm = HX["com.stencyl.models.GameModel"] && HX["com.stencyl.models.GameModel"].get();
              var menuSc = gm && gm.scenes && gm.scenes.h ? gm.scenes.h[3] : null;
              if (menuSc) {
                Script.switchScene(menuSc.getID(), Script.createFadeOut(0.05, 0), Script.createFadeIn(0.05, 0));
                if (typeof window.hideSceneCurtain === "function") window.hideSceneCurtain(160);
                return;
              }
            } catch (e) {}
            origFn.apply(se11Beh, args);
          });
          return;
        }
        return origFn.apply(se11Beh, args);
      }

      if (SE11.prototype._event_Keyboard) {
        var origSE11Key = SE11.prototype._event_Keyboard;
        SE11.prototype._event_Keyboard = function (pressed) {
          if (window.__POST_FIGHT_STATS_OPEN__) return;
          if (this.wrapper && this.wrapper.enabled && pressed && getFirstActor(Script, 42)) {
            if (!window.__ONLINE_FIGHT_ACTIVE__ && (window.__GRAND_PRIX_FIGHT__ || window.__EXTRA_MODE_FIGHT__ || window.__STORY_FIGHT_ACTIVE__)) {
              maybeDispatchModeComplete(this);
              return;
            }
            return handleQuickFightContinue(this, origSE11Key, arguments);
          }
          return origSE11Key.apply(this, arguments);
        };
      }
      if (SE11.prototype._event_Click) {
        var origSE11Click = SE11.prototype._event_Click;
        SE11.prototype._event_Click = function () {
          if (window.__POST_FIGHT_STATS_OPEN__) return;
          if (this.wrapper && this.wrapper.enabled) {
            var contBtn = getFirstActor(Script, 42);
            if (contBtn && typeof contBtn.isMousePressed === "function" && contBtn.isMousePressed()) {
              if (window.__GRAND_PRIX_FIGHT__ || window.__EXTRA_MODE_FIGHT__ || window.__STORY_FIGHT_ACTIVE__) {
                maybeDispatchModeComplete(this);
                return;
              }
              return handleQuickFightContinue(this, origSE11Click, arguments);
            }
          }
          return origSE11Click.apply(this, arguments);
        };
      }
    }

    // 11c. Custom Fighter Limb Sprite Swapper (supports brand-new characters created in Big Shot MMA Studio!)
    // STRICT RULE: Never touches or mutates any vanilla animation unless a Custom Fighter (id >= 100) is active!
    function installCustomLimbHooks() {
      var p1LimbMap = [
        ["scripts.ActorEvents_0",  "torso",          "torso_ko"],
        ["scripts.ActorEvents_6",  "head",           null],
        ["scripts.ActorEvents_2",  "front_upper_arm",null],
        ["scripts.ActorEvents_14", "front_forearm",  "front_forearm_punch"],
        ["scripts.ActorEvents_64", "back_upper_arm", null],
        ["scripts.ActorEvents_76", "back_forearm",   null],
        ["scripts.ActorEvents_18", "front_thigh",    null],
        ["scripts.ActorEvents_20", "front_shin",     null],
        ["scripts.ActorEvents_74", "back_thigh",     null],
        ["scripts.ActorEvents_72", "back_shin",      null]
      ];
      var p2LimbMap = [
        ["scripts.ActorEvents_8",  "torso",          "torso_ko"],
        ["scripts.ActorEvents_12", "head",           null],
        ["scripts.ActorEvents_10", "front_upper_arm",null],
        ["scripts.ActorEvents_16", "front_forearm",  "front_forearm_punch"],
        ["scripts.ActorEvents_66", "back_upper_arm", null],
        ["scripts.ActorEvents_81", "back_forearm",   null],
        ["scripts.ActorEvents_24", "front_thigh",    null],
        ["scripts.ActorEvents_85", "front_shin",     null],
        ["scripts.ActorEvents_83", "back_thigh",     null],
        ["scripts.ActorEvents_26", "back_shin",      null]
      ];

      var boxingGloveKeyMap = {
        "scripts.ActorEvents_14": "glove:p1_front",
        "scripts.ActorEvents_76": "glove:p1_back",
        "scripts.ActorEvents_16": "glove:p2_front",
        "scripts.ActorEvents_81": "glove:p2_back"
      };

      function hookSide(limbMap, isP1) {
        limbMap.forEach(function (spec) {
          var clsName = spec[0], partPrimary = spec[1], partAlt = spec[2];
          var boxingGloveKey = boxingGloveKeyMap[clsName] || null;
          var Cls = HX[clsName];
          if (!Cls || !Cls.prototype || !Cls.prototype.init) return;
          var origInit = Cls.prototype.init;
          Cls.prototype.init = function () {
            var res = origInit.apply(this, arguments);
            var selfActor = this.actor;
            var attrKey = isP1 ? "CustomP1Id" : "CustomP2Id";
            var applyNow = function (useAlt) {
              if (!selfActor || selfActor.dead || selfActor.recycled) return;
              var ga = Engine.engine;
              var cid = Number(ga.getGameAttribute(attrKey) || 0);
              var cfg = (cid >= 100) ? findCustomFighterById(cid) : null;
              var wantBoxingGlove = !!(boxingGloveKey && window.__EXTRA_MODE_FIGHT__ && (window.__EXTRA_MODE_FIGHT__.boxingMode || window.__EXTRA_MODE_FIGHT__.kickboxingMode));
              if (!cfg) {
                if (wantBoxingGlove) {
                  applyBoxingGloveOverlay(BitmapData, selfActor, boxingGloveKey, isP1, null);
                  return;
                }
                // Only restores if this exact anim.model was previously dirtied by a custom fighter or boxing glove; otherwise no-op!
                applyCustomPartToActor(BitmapData, selfActor, null, null);
                return;
              }
              var assetBag = (!isP1 && cfg.p2_assets) ? cfg.p2_assets : (cfg.assets || {});
              var url = (useAlt && partAlt && assetBag[partAlt]) ? assetBag[partAlt] : assetBag[partPrimary];
              if (url) {
                applyCustomPartToActor(BitmapData, selfActor, url, function () {
                  return Number(Engine.engine.getGameAttribute(attrKey) || 0) === cid;
                }, function (customFrames) {
                  // Works on Custom Fighters too: overlay the boxing glove right on top of their custom forearm!
                  if (boxingGloveKey && window.__EXTRA_MODE_FIGHT__ && (window.__EXTRA_MODE_FIGHT__.boxingMode || window.__EXTRA_MODE_FIGHT__.kickboxingMode)) {
                    applyBoxingGloveOverlay(BitmapData, selfActor, boxingGloveKey, isP1, customFrames);
                  }
                });
              } else if (wantBoxingGlove) {
                applyBoxingGloveOverlay(BitmapData, selfActor, boxingGloveKey, isP1, null);
              }
            };
            if (selfActor && typeof selfActor.setAnimation === "function" && !selfActor.__sbCustomHooked) {
              selfActor.__sbCustomHooked = true;
              var origSetAnim = selfActor.setAnimation;
              selfActor.setAnimation = function (animName) {
                var r = origSetAnim.apply(this, arguments);
                var isAlt = (animName === "ani2" || (typeof animName === "string" && animName.indexOf("ani2") !== -1));
                applyNow(isAlt);
                return r;
              };
            }
            applyNow(false);
            Script.runLater(35, function () { applyNow(false); }, selfActor);
            Script.runLater(140, function () { applyNow(false); }, selfActor);
            Script.runLater(320, function () { applyNow(false); }, selfActor);
            return res;
          };
        });
      }
      hookSide(p1LimbMap, true);
      hookSide(p2LimbMap, false);
    }
    installCustomLimbHooks();

    // ==================== REWORKED DYNAMIC CORNERMAN ADVICE ENGINE ====================
    function pickCornerVariant(list, seed) {
      if (!list || !list.length) return ["Stay sharp and keep", "your hands high.", "Work behind the jab", "and control the pace!"];
      return list[Math.abs(seed) % list.length];
    }

    function getDynamicCornerLines(Engine) {
      var ga = Engine.engine;
      var round = Number(ga.getGameAttribute("Round") || 1);
      if (state.cornerAdviceRound === round && state.cornerAdviceLines) {
        return state.cornerAdviceLines;
      }
      var rs = state.roundStats || {};
      var p1Hp = Number(ga.getGameAttribute("P1HP") || 0);
      var p1Max = Math.max(1, Number(ga.getGameAttribute("P1MaxHP") || 75));
      var p2Hp = Number(ga.getGameAttribute("P2HP") || 0);
      var p2Max = Math.max(1, Number(ga.getGameAttribute("P2MaxHP") || 80));
      var p1Pct = p1Hp / p1Max;
      var p2Pct = p2Hp / p2Max;
      var emF = window.__EXTRA_MODE_FIGHT__;
      var p2Arch = getActiveArchetype(false, Engine);
      var seed = round * 17 + (rs.p1Strikes || 0) * 7 + (rs.p2Strikes || 0) * 11 + Math.floor(Math.random() * 97);

      var lines = null;

      // 1. Mode-specific tactical coaching
      if (emF && emF.boxingMode) {
        if (rs.p2Kds > 0 && rs.p1Kds === 0) {
          lines = pickCornerVariant([
            ["Beautiful knockdown!", "Your hands are way too", "fast for him. Stay calm", "and finish this fight!"],
            ["You cracked his chin!", "Keep that guard tight", "and rip the uppercut", "when he steps inside!"],
            ["He felt that power!", "Don't rush in wild—", "double the jab and put", "him away clean!"]
          ], seed);
        } else if (rs.p1Kds > 0) {
          lines = pickCornerVariant([
            ["Shake it off, breathe!", "Keep your hands glued", "to your chin and block", "before you fire back!"],
            ["You got caught clean.", "No more trading wild—", "block his combo, then", "crack him with a counter!"],
            ["Deep breaths in the", "corner! Reset your guard", "and make him pay every", "time he lunges in!"]
          ], seed);
        } else if (rs.p1Counters >= 2) {
          lines = pickCornerVariant([
            ["Clinic on the counters!", "You're timing his hands", "every single time. Keep", "baiting and countering!"],
            ["Pure sweet science!", "Block, slip, fire back!", "He has zero answers for", "your counter-punching!"]
          ], seed);
        } else {
          lines = pickCornerVariant([
            ["Crisp boxing out there!", "Work behind the jab,", "block his hooks, then", "rip body-head combos!"],
            ["Stay sharp in the ring!", "Use your guard to set", "up counter crosses and", "own the center canvas!"]
          ], seed);
        }
      } else if (emF && emF.kicksOnly) {
        lines = pickCornerVariant([
          ["Your kicks are snapping!", "Chop that lead leg low,", "then go upstairs with", "the head kick KO!"],
          ["Check his low kicks", "and fire right back!", "Keep your distance and", "snap that shin high!"],
          ["Pure kickboxing war!", "Mix low chops with high", "kicks so he never knows", "where to block!"]
        ], seed);
      } else if (rs.p1Kds > 0 && rs.p2Kds > 0) {
        // 2. Wild double-knockdown war!
        lines = pickCornerVariant([
          ["WHAT A WILD ROUND!!", "Both of you hit the", "canvas! Tighten your", "guard and finish him!"],
          ["Fight of the Night war!", "You dropped him too—", "protect your chin first", "and take his head off!"],
          ["Absolute barnburner!", "Slow your breathing,", "block his first shot,", "and counter for the KO!"]
        ], seed);
      } else if (rs.p2Kds > 0) {
        // 3. You dropped him!
        lines = pickCornerVariant([
          ["You sat him down hard!", "His legs are still", "shaky—stay composed", "and find the finish!"],
          ["HUGE knockdown that", "round! Don't get reckless,", "mix a low kick with", "a heavy uppercut!"],
          ["He didn't like your", "power at all! Keep the", "pressure smart and put", "him out this round!"]
        ], seed);
      } else if (rs.p1Kds > 0) {
        // 4. You got dropped!
        lines = pickCornerVariant([
          ["Clear your head, champ!", "You survived the storm.", "Block his rush, then", "steal it with a counter!"],
          ["Keep that chin tucked!", "You got clipped clean.", "Control range with low", "kicks and reset the pace!"],
          ["Shake off that knockdown!", "Hands up, breathe deep.", "Wait for him to over-", "commit and fire back!"]
        ], seed);
      } else if (p2Pct <= 0.30) {
        // 5. Opponent is badly hurt!
        lines = pickCornerVariant([
          ["He's running on fumes!", "One clean head kick or", "uppercut ends this", "right now. Go finish!"],
          ["Look at him—he's hurt!", "Don't let him recover!", "Touch him with a jab", "and unleash a combo!"],
          ["He's one clean shot away", "from sleeping! Stay", "sharp and close the", "show right here!"]
        ], seed);
      } else if (p1Pct <= 0.30) {
        // 6. You are in low-HP Adrenaline danger!
        lines = pickCornerVariant([
          ["You're hurt—fight smart!", "Your ADRENALINE boost", "is live! Block first,", "then land a huge counter!"],
          ["Protect that chin now!", "You can't eat another", "clean bomb. Use your", "guard and counter-strike!"],
          ["Dig deep, warrior! Keep", "your hands high, check", "his kicks, and turn this", "around with one shot!"]
        ], seed);
      } else if ((rs.p1HeadKicks || 0) >= 2) {
        // 7. Landing head kicks!
        lines = pickCornerVariant([
          ["That head kick is", "MONEY! He's dropping his", "hands—set it up low and", "kick his lights out!"],
          ["Sniping him upstairs!", "Those head kicks are", "rocking him bad. One", "more clean one ends it!"],
          ["Shin right to the dome!", "Keep disguising that", "high kick behind your", "jab and finish him!"]
        ], seed);
      } else if ((rs.p1LowKicks || 0) >= 3) {
        // 8. Chopping his lead leg!
        lines = pickCornerVariant([
          ["His lead leg is chewed", "up! Keep chopping low—", "when he drops his hands", "go high for the KO!"],
          ["Nasty calf kicks that", "round! A couple more", "chops and his leg is", "gonna buckle completely!"],
          ["You're wrecking his", "base with low kicks!", "Mix a heavy cross over", "the top right behind it!"]
        ], seed);
      } else if ((rs.p2Kicks || 0) >= 3) {
        // 9. Eating too many CPU kicks!
        lines = pickCornerVariant([
          ["He's kicking too free!", "Hold block to CHECK his", "kicks and immediately", "counter with your hands!"],
          ["Watch those kicks! Don't", "stand flat-footed—block", "the shin and crack him", "right down the pipe!"],
          ["Time his kicking rhythm!", "Guard up when he loads", "the leg, then rush in", "with a 3-hit combo!"]
        ], seed);
      } else if ((rs.p1Counters || 0) >= 2) {
        // 10. Counter-striking masterclass!
        lines = pickCornerVariant([
          ["Masterclass counters!", "Every time he swings,", "you make him pay! Keep", "blocking and ripping!"],
          ["Your timing is dialed", "in! Keep letting him", "hit your guard, then", "unload the counter!"],
          ["He's terrified to throw", "now! Keep baiting his", "shots and punish him", "with clean counters!"]
        ], seed);
      } else if ((rs.p1MaxCombo || 0) >= 4) {
        // 11. Landing huge combos!
        lines = pickCornerVariant([
          ["Relentless combos!!", "You're overwhelming him", "in the pocket! Chain", "punches into a head kick!"],
          ["Your combinations are", "tearing him apart! Keep", "touching him in bunches", "and break his will!"],
          ["Non-stop pressure! That", "combo damage is piling", "up fast—keep pouring", "it on smart!"]
        ], seed);
      } else if ((rs.p1Strikes || 0) > (rs.p2Strikes || 0) + 4) {
        // 12. Dominant round on output!
        lines = pickCornerVariant([
          ["Dominant round! You", "outlanded him clean.", "Stay sharp—watch his", (p2Arch ? p2Arch.name : "counter") + " power!"],
          ["You're controlling the", "entire octagon! Keep", "mixing jabs, uppercuts,", "and low kicks!"],
          ["10-9 easily in the bank!", "Don't coast—press the", "action and look for a", "clean highlight KO!"]
        ], seed);
      } else if ((rs.p2Strikes || 0) > (rs.p1Strikes || 0) + 4) {
        // 13. Lost the round on output!
        lines = pickCornerVariant([
          ["He outworked you there.", "Step up your volume—", "chain 3-hit combos and", "chop his lead leg!"],
          ["You're giving him too", "much respect! Block his", "first shot, counter,", "and take the center!"],
          ["We need to pick up the", "pace this round! Mix", "head kicks and crosses", "to steal momentum!"]
        ], seed);
      } else {
        // 14. Close tactical chess match / Archetype read!
        lines = pickCornerVariant([
          ["Razor-close round! He's", "a " + (p2Arch ? p2Arch.name : "tough fighter") + "—", "use block counters and", "combos to pull ahead!"],
          ["Even chess match so far!", "Start chopping his leg", "to open up the head", "kick and uppercut!"],
          ["Tight fight! Whoever", "lands the cleaner combos", "takes this round. Stay", "sharp and let it fly!"]
        ], seed);
      }

      state.cornerAdviceRound = round;
      state.cornerAdviceLines = lines;
      return lines;
    }

    // Attach native-font 2P controls, P2 Get-Up bar, Kick Ready Meter, Dynamic Corner Advice & Floating Impact Callouts!
    function attachFightDrawingHooks(targetClass) {
      if (!targetClass || !targetClass.prototype) return;
      var origDraw = targetClass.prototype._event_Drawing;
      targetClass.prototype._event_Drawing = function (g) {
        var ga = Engine.engine;
        var refActorLive = getFirstActor(Script, 94);
        // Suppress 100% of old hardcoded boxing corner advice during origDraw (leaving coach & speech bubble intact!)
        var savedCoachAttr = null;
        if (ga && ga.gameAttributes && ga.gameAttributes.h && ga.gameAttributes.h.RoundOver && ga.gameAttributes.h.coach) {
          savedCoachAttr = ga.gameAttributes.h.coach;
          ga.gameAttributes.h.coach = 0;
        }
        var res = null;
        // When Ref Count screen (ActorType 94) is active, skip vanilla semi-transparent count & ugly red box
        // so we draw our 100%-opaque black-stroked counter + UFC 5 Get-Up Capsule Bar cleanly below!
        if (!refActorLive) {
          try {
            res = origDraw ? origDraw.apply(this, arguments) : null;
          } finally {
            if (savedCoachAttr !== null && ga && ga.gameAttributes && ga.gameAttributes.h) {
              ga.gameAttributes.h.coach = savedCoachAttr;
            }
          }
        } else if (savedCoachAttr !== null && ga && ga.gameAttributes && ga.gameAttributes.h) {
          ga.gameAttributes.h.coach = savedCoachAttr;
        }
        if (typeof window.syncMobileKickControls === "function") {
          window.syncMobileKickControls();
        }
        if (!ga || !g) return res;
        var p1Out = !!ga.getGameAttribute("P1out");
        var p2Out = !!ga.getGameAttribute("p2out");
        var fightOver = !!ga.getGameAttribute("fightOver");
        var is2P = !!ga.getGameAttribute("2player");

        try {
          var font80 = Script.getFont(80);
          if (font80) g.setFont(font80);
          var refUpHud = !!getFirstActor(Script, 94);
          var roundOverHud = !!ga.getGameAttribute("RoundOver");

          // 0-ref. Redesigned Knockdown Counter (100% opaque + crisp 3px black stroke) & UFC 5 Get-Up Capsule Bar!
          if (refUpHud && refActorLive) {
            hudShakeX = 0;
            hudShakeY = 0;
            g.drawActor = false;
            g.actor = null;
            g.x = 0;
            g.y = 0;
            g.alpha = 1;
            var rcBeh = state.activeRefCount;
            var countVal = rcBeh ? Number(rcBeh._Count || 0) : Number(refActorLive.getValue("refCount", "Count") || 0);
            var stoppingVal = rcBeh ? !!rcBeh._StoppingIt : !!refActorLive.getValue("refCount", "StoppingIt");
            var getUpVal = rcBeh ? Number(rcBeh._GetUpBar || 0) : Number(refActorLive.getValue("refCount", "GetUpBar") || 0);
            var swRef = Script.getScreenWidth() || 600;
            var shRef = Script.getScreenHeight() || 338;
            if (countVal >= 2 && !stoppingVal) {
              var cntBmp = getOutlinedRefCountBitmap(BitmapData, Script, String(Math.floor(countVal)));
              if (cntBmp) {
                g.alpha = 1;
                g.drawImage(cntBmp, 47, 62, 0);
              }
              var isMobRef = !!ga.getGameAttribute("RunningOnMobile") || ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
              if (p1Out && !p2Out) {
                drawUfcGetUpBar(g, BitmapData, swRef, shRef, getUpVal, false, isMobRef);
              } else if (is2P && p2Out && !p1Out) {
                drawUfcGetUpBar(g, BitmapData, swRef, shRef, getUpVal, true, false);
              }
            }
          }

          // 0-corner. Draw our completely reworked, round-accurate Dynamic Cornerman Advice inside Bubble Actor 141!
          if (roundOverHud && !fightOver && savedCoachAttr) {
            var bubbleAct = getFirstActor(Script, 141);
            if (bubbleAct && actorAlive(bubbleAct)) {
              var fontCoach = Script.getFont(137);
              if (fontCoach) g.setFont(fontCoach);
              var cLines = getDynamicCornerLines(Engine);
              g.alpha = 1;
              var bx = bubbleAct.getX() + 96;
              var by = bubbleAct.getY() + 36;
              for (var cl = 0; cl < cLines.length; cl++) {
                g.drawString(cLines[cl], bx, by + cl * 15);
              }
              if (font80) g.setFont(font80);
            }
          }

          // 0-scorecard. Redesigned 16-Bit UFC Broadcast 3-Judge Scorecard UI (covers vanilla bright-red box on BOTH between-rounds AND KO!)
          if (roundOverHud) {
            var curRSc = Math.max(1, Number(ga.getGameAttribute("Round") || 1));
            var p1ScName = getDisplayFighterName(true, Engine);
            var p2ScName = getDisplayFighterName(false, Engine);
            if (state.lastScoredRound < curRSc) {
              scoreRoundWithThreeJudges(curRSc, ga, p1ScName, p2ScName);
            }
            var swSc = Script.getScreenWidth() || 600;
            var scW = 256, scH = 148;
            var scX = Math.round(swSc / 2 - scW / 2);
            var scY = 68;
            hudShakeX = 0;
            hudShakeY = 0;
            g.drawActor = false;
            g.actor = null;
            g.x = 0;
            g.y = 0;
            g.alpha = 1;
            // Main dark UFC broadcast plate matching Health Bars, Clock & Guard Bars
            drawPixelPillShell(g, scX, scY, scW, scH, 4, 0x0b101a, 0x000000, 0xfacc15);
            // Header bar
            g.strokeSize = 0;
            g.fillColor = 0x162238;
            g.fillRect(scX + 3, scY + 3, scW - 6, 17);
            g.fillColor = 0xfacc15;
            g.fillRect(scX + 3, scY + 20, scW - 6, 1);
            var hdrBmp = getHudTextBitmap(BitmapData, "OFFICIAL 3-JUDGE SCORECARDS", 0xfacc15, 1, 0x000000);
            if (hdrBmp) g.drawImage(hdrBmp, Math.round(scX + (scW - hdrBmp.width) / 2), scY + 7, 0);

            // Fighter corner legend (Red = P1 vs Blue = P2)
            var p1Short = p1ScName.slice(0, 10);
            var p2Short = p2ScName.slice(0, 10);
            var leg1 = getHudTextBitmap(BitmapData, p1Short, 0xff4b64, 1, 0x000000);
            var legVs = getHudTextBitmap(BitmapData, "VS", 0x94a3b8, 1, 0x000000);
            var leg2 = getHudTextBitmap(BitmapData, p2Short, 0x38bdf8, 1, 0x000000);
            if (leg1) g.drawImage(leg1, scX + 10, scY + 25, 0);
            if (legVs) g.drawImage(legVs, Math.round(scX + scW / 2 - legVs.width / 2), scY + 25, 0);
            if (leg2) g.drawImage(leg2, scX + scW - leg2.width - 10, scY + 25, 0);

            // Column headers: JUDGE | R1 | R2 | R3 | R4 | TOT
            var colY = scY + 38;
            g.fillColor = 0x111a2b;
            g.fillRect(scX + 5, colY - 2, scW - 10, 13);
            var cols = [
              { lbl: "JUDGE", x: scX + 9,   col: 0x94a3b8 },
              { lbl: "R1",    x: scX + 86,  col: 0x94a3b8 },
              { lbl: "R2",    x: scX + 118, col: 0x94a3b8 },
              { lbl: "R3",    x: scX + 150, col: 0x94a3b8 },
              { lbl: "R4",    x: scX + 182, col: 0x94a3b8 },
              { lbl: "TOT",   x: scX + 216, col: 0xfacc15 }
            ];
            for (var ciS = 0; ciS < cols.length; ciS++) {
              var cbmp = getHudTextBitmap(BitmapData, cols[ciS].lbl, cols[ciS].col, 1, 0x000000);
              if (cbmp) g.drawImage(cbmp, cols[ciS].x, colY, 0);
            }

            // Render all 3 Judges' live tallies
            var cards = state.judgeCards || [];
            var vLive = summarizeThreeJudgeVerdict(cards);
            for (var ji = 0; ji < 3; ji++) {
              var rowY = scY + 55 + ji * 26;
              g.fillColor = (ji % 2 === 0) ? 0x0f1828 : 0x132036;
              g.fillRect(scX + 5, rowY - 3, scW - 10, 22);
              g.fillColor = 0x1e3252;
              g.fillRect(scX + 5, rowY + 18, scW - 10, 1);

              var jLbl = MMA_JUDGES[ji].short + " " + MMA_JUDGES[ji].lens;
              var jBmp = getHudTextBitmap(BitmapData, jLbl, 0xe2e8f0, 1, 0x000000);
              if (jBmp) g.drawImage(jBmp, scX + 8, rowY + 3, 0);

              for (var rIdx = 0; rIdx < 4; rIdx++) {
                var rCard = null;
                for (var ck = 0; ck < cards.length; ck++) {
                  if (cards[ck].round === rIdx + 1) { rCard = cards[ck]; break; }
                }
                var cellX = scX + 82 + rIdx * 32;
                if (rCard && rCard.judges && rCard.judges[ji]) {
                  var js = rCard.judges[ji];
                  var cellCol = js.p1 > js.p2 ? 0xff6b81 : (js.p2 > js.p1 ? 0x38bdf8 : 0xfacc15);
                  var sBmp = getHudTextBitmap(BitmapData, js.p1 + "-" + js.p2, cellCol, 1, 0x000000);
                  if (sBmp) g.drawImage(sBmp, cellX, rowY + 3, 0);
                } else {
                  var dBmp = getHudTextBitmap(BitmapData, "--", 0x475569, 1, 0x000000);
                  if (dBmp) g.drawImage(dBmp, cellX + 6, rowY + 3, 0);
                }
              }

              var jt = vLive.judgeTotals[ji];
              var tCol = jt.p1 > jt.p2 ? 0x4ade80 : (jt.p2 > jt.p1 ? 0xff4b64 : 0xfacc15);
              var tBmp = getHudTextBitmap(BitmapData, jt.p1 + "-" + jt.p2, tCol, 1, 0x000000);
              if (tBmp) g.drawImage(tBmp, scX + 212, rowY + 3, 0);
            }

            // Bottom live verdict strip
            var leadTxt = vLive.draw ? "SCORECARDS DEAD EVEN!"
              : ((vLive.won ? p1Short : p2Short) + " LEADS " + Math.max(vLive.p1Cards, vLive.p2Cards) + "-" + Math.min(vLive.p1Cards, vLive.p2Cards) + " ON JUDGES' CARDS");
            var leadCol = vLive.draw ? 0xfacc15 : (vLive.won ? 0x4ade80 : 0xff6b81);
            var lBmp = getHudTextBitmap(BitmapData, leadTxt.slice(0, 38), leadCol, 1, 0x000000);
            if (lBmp) g.drawImage(lBmp, Math.round(scX + (scW - lBmp.width) / 2), scY + scH - 13, 0);
          }

          // 0a-flash. Dramatic KO / Knockdown impact flash + subtle KO slow-mo letterbox + 16-bit impact shockwaves!
          var nowFlash = Date.now();
          if (state.koFlashUntil && nowFlash < state.koFlashUntil) {
            var fAlpha = Math.max(0, Math.min(0.42, ((state.koFlashUntil - nowFlash) / 210) * 0.42));
            g.drawActor = false;
            g.actor = null;
            g.x = 0;
            g.y = 0;
            g.strokeSize = 0;
            g.alpha = fAlpha;
            g.fillColor = 0xffffff;
            g.fillRect(0, 0, Script.getScreenWidth() || 600, Script.getScreenHeight() || 338);
            g.alpha = 1;
          }
          if (state.koSlowMoUntil && nowFlash < state.koSlowMoUntil && !refUpHud && !fightOver) {
            var smRem = Math.max(0, state.koSlowMoUntil - nowFlash);
            var smAlpha = Math.min(0.55, (smRem / 320) * 0.55);
            var swSm = Script.getScreenWidth() || 600;
            var shSm = Script.getScreenHeight() || 338;
            g.drawActor = false;
            g.actor = null;
            g.x = 0;
            g.y = 0;
            g.strokeSize = 0;
            g.fillColor = 0x000000;
            g.alpha = smAlpha;
            g.fillRect(0, 0, swSm, 14);
            g.fillRect(0, shSm - 14, swSm, 14);
            g.alpha = 1;
          }
          if (state.shockwaves && state.shockwaves.length) {
            g.drawActor = false;
            g.actor = null;
            g.x = 0;
            g.y = 0;
            g.strokeSize = 0;
            var keepSw = [];
            for (var swi = 0; swi < state.shockwaves.length; swi++) {
              var swObj = state.shockwaves[swi];
              var swAge = nowFlash - swObj.born;
              if (swAge < 0 || swAge > swObj.dur) continue;
              keepSw.push(swObj);
              var swT = swAge / swObj.dur;
              var swEase = 1 - Math.pow(1 - swT, 3);
              var rad = 6 + swEase * swObj.maxR;
              var al = Math.max(0, (1 - swT) * 0.92);
              var pxSz = swT < 0.45 ? 4 : 3;
              g.alpha = al;
              g.fillColor = swObj.color;
              for (var angI = 0; angI < 12; angI++) {
                var ang = (angI / 12) * Math.PI * 2 + swT * 0.35;
                var rx = Math.round(swObj.x + Math.cos(ang) * rad - pxSz / 2);
                var ry = Math.round(swObj.y + Math.sin(ang) * rad - pxSz / 2);
                g.fillRect(rx, ry, pxSz, pxSz);
              }
              if (swT < 0.35) {
                g.fillColor = 0xffffff;
                g.alpha = (1 - swT / 0.35) * 0.85;
                g.fillRect(swObj.x - 5, swObj.y - 2, 10, 4);
                g.fillRect(swObj.x - 2, swObj.y - 5, 4, 10);
              }
            }
            g.alpha = 1;
            state.shockwaves = keepSw;
          }

          // Compute live camera shake offset from Engine.master so ALL fight HUD elements
          // (Clock, Kick Stamina, Guard Bar, Combo Pill, 10s Badge, Chyron, Callouts) shake
          // identically with the P1 & P2 Health Bars — while Pause & Home buttons stay steady!
          var shX = (ga && ga.master) ? (typeof ga.master.get_x === "function" ? ga.master.get_x() : (ga.master.__x || 0)) : 0;
          var shY = (ga && ga.master) ? (typeof ga.master.get_y === "function" ? ga.master.get_y() : (ga.master.__y || 0)) : 0;
          if (isNaN(shX)) shX = 0;
          if (isNaN(shY)) shY = 0;
          hudShakeX = shX;
          hudShakeY = shY;
          g.drawActor = false;
          g.actor = null;
          g.x = shX;
          g.y = shY;

          // 0a. 16-Bit Pixel-Art UFC Broadcast Fight Clock (top-center, cleanly replaces vanilla red box!)
          if (!roundOverHud && !refUpHud && Script.getCurrentSceneName() !== "Tutorial") {
            drawUfcBroadcastClock(
              g, BitmapData,
              Script.getScreenWidth() || 600,
              ga.getGameAttribute("Round"),
              ga.getGameAttribute("Timer"),
              getActiveVenue(Engine, Script),
              window.__GRAND_PRIX_FIGHT__,
              window.__EXTRA_MODE_FIGHT__
            );
            // Grappling Lab: Render Drive / Sprawl / Escape using the EXACT same 16-bit Knockdown Get-Up Bar!
            if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.getHudBarState === "function") {
              var grpBar = window.BSMMA_GRAPPLING.getHudBarState();
              if (grpBar) {
                drawUfcCapsuleBar(
                  g, BitmapData,
                  Script.getScreenWidth() || 600,
                  Script.getScreenHeight() || 338,
                  grpBar.pct,
                  grpBar.isP2,
                  grpBar.prompt
                );
              }
            }
          }

          // 0b. Mode Broadcast Chyron Badge OR Sparring Lab Live Telemetry Bar (anchored bottom-LEFT so Pause button stays 100% clear!)
          var inSparringHud = !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.sparring);
          if (inSparringHud && !fightOver && !roundOverHud && !refUpHud) {
            var fsLab = state.fightStats || {};
            var shLab = Script.getScreenHeight() || 338;
            var labTxt = "LAB | DMG:" + (fsLab.p1LastDmg || 0) + " | MAX:" + (fsLab.p1MaxCombo || 0) + " | CTR:" + (fsLab.p1Counters || 0) + " | KCK:" + (fsLab.p1Kicks || 0);
            var labBmp = getHudTextBitmap(BitmapData, labTxt, 0x2dd4bf, 1, 0x000000);
            if (labBmp) {
              var lw = Math.min(266, labBmp.width + 14);
              var lh = 15;
              var lx = 6;
              var ly = shLab - lh - 4;
              drawPixelPillShell(g, lx, ly, lw, lh, 3, 0x061922, 0x000000, 0x14b8a6);
              g.alpha = 1;
              g.drawImage(labBmp, lx + 7, Math.round(ly + (lh - labBmp.height) / 2), 0);
            }
          } else {
            var activeChyron = null;
            var chyronColor = 0xffc92b;
            if (window.__GRAND_PRIX_FIGHT__) {
              activeChyron = "GRAND PRIX - BOUT " + window.__GRAND_PRIX_FIGHT__.boutNumber + "/4";
              chyronColor = 0xffc92b;
            } else if (window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.chyronText) {
              activeChyron = window.__EXTRA_MODE_FIGHT__.chyronText;
              chyronColor = window.__EXTRA_MODE_FIGHT__.oneShot ? 0xff4b64
                          : window.__EXTRA_MODE_FIGHT__.kicksOnly ? 0x38bdf8
                          : window.__EXTRA_MODE_FIGHT__.ironman ? 0x94a3b8
                          : window.__EXTRA_MODE_FIGHT__.turbo ? 0xa855f7
                          : 0xffc92b;
            } else if (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.bout) {
              var sbB = window.__STORY_FIGHT_ACTIVE__.bout;
              if (sbB.isSuperfight) {
                activeChyron = "DOUBLE-CHAMP SUPERFIGHT";
                chyronColor = 0xffc92b;
              } else if (sbB.isRival) {
                activeChyron = "GRUDGE MATCH - RIVALRY";
                chyronColor = 0xff3b5c;
              }
            }
            if (activeChyron && !fightOver && !roundOverHud && !refUpHud) {
              var shGp = Script.getScreenHeight() || 338;
              var gpBmp = getHudTextBitmap(BitmapData, String(activeChyron).slice(0, 32), chyronColor, 1, 0x000000);
              if (gpBmp) {
                var boxW = Math.min(258, gpBmp.width + 16);
                var boxH = 15;
                var boxX = 6;
                var boxY = shGp - boxH - 4;
                drawPixelPillShell(g, boxX, boxY, boxW, boxH, 3, 0x0d121c, 0x000000, chyronColor);
                g.alpha = 1;
                g.drawImage(gpBmp, boxX + 8, Math.round(boxY + (boxH - gpBmp.height) / 2), 0);
              }
            }

            // 0b2. Opening-Round Career PPV Broadcast Lower-Third (bottom-LEFT, ONCE at Round 1 start, never covers Pause!)
            var nowLt = Date.now();
            if (window.__STORY_FIGHT_ACTIVE__ && state.careerLowerThirdUntil && nowLt < state.careerLowerThirdUntil &&
                !fightOver && !roundOverHud && !refUpHud && Number(ga.getGameAttribute("Round") || 1) === 1) {
              var ltRem = state.careerLowerThirdUntil - nowLt;
              var ltAlpha = ltRem < 550 ? Math.max(0.05, ltRem / 550) : 1;
              var shLt = Script.getScreenHeight() || 338;
              var sfA = window.__STORY_FIGHT_ACTIVE__;
              var sfB = sfA.bout || {};
              var sfS = sfA.p1Stats || {};
              var topLine = sfB.isSuperfight ? "DOUBLE-CHAMP SUPERFIGHT"
                          : sfB.isRival ? "GRUDGE MATCH - RIVALRY"
                          : sfB.isTitle ? "UNDISPUTED TITLE FIGHT"
                          : String(sfB.title || "CAREER BOUT").toUpperCase();
              var p1DispLt = getDisplayFighterName(true, Engine) + (sfS.record ? (" (" + sfS.record + ")") : "");
              var p2DispLt = getDisplayFighterName(false, Engine) + (sfS.oppRecord ? (" (" + sfS.oppRecord + ")") : "");
              var botLine = p1DispLt + " VS " + p2DispLt;
              var topAccent = sfB.isSuperfight || sfB.isTitle ? 0xfacc15 : (sfB.isRival ? 0xff2947 : 0x38bdf8);
              var topBmp = getHudTextBitmap(BitmapData, topLine.slice(0, 34), topAccent, 1, 0x000000);
              var botBmp = getHudTextBitmap(BitmapData, botLine.slice(0, 38), 0xffffff, 1, 0x000000);
              if (topBmp && botBmp) {
                var ltW = Math.min(264, Math.max(topBmp.width, botBmp.width) + 18);
                var ltH = 29;
                var ltX = 6;
                var ltY = shLt - ltH - (activeChyron ? 22 : 4);
                drawPixelPillShell(g, ltX, ltY, ltW, ltH, 4, 0x0b101a, 0x000000, topAccent);
                g.alpha = ltAlpha;
                g.drawImage(topBmp, ltX + 9, ltY + 4, 0);
                g.drawImage(botBmp, ltX + 9, ltY + 16, 0);
                g.alpha = 1;
              }
            }
          }

          // 0c. Live 16-Bit Combo Counter Pill (under P1 stamina/stun area when landing 2+ clean hits!)
          var nowCombo = Date.now();
          if (state.p1ComboCount >= 2 && nowCombo <= state.p1ComboExpires && !fightOver && !roundOverHud && !refUpHud) {
            var comboTxt = state.p1ComboCount >= 5 ? (state.p1ComboCount + " HIT UNSTOPPABLE!")
                         : state.p1ComboCount >= 4 ? (state.p1ComboCount + " HIT FURY!")
                         : (state.p1ComboCount + " HIT COMBO!");
            var comboCol = state.p1ComboCount >= 5 ? 0xff2947 : (state.p1ComboCount >= 4 ? 0xf97316 : 0xffc92b);
            var cBmp = getHudTextBitmap(BitmapData, comboTxt, comboCol, 1, 0x000000);
            if (cBmp) {
              var p1HpC = Math.max(0, Number(ga.getGameAttribute("P1HP")) || 0);
              var p1MaxC = Math.max(1, Number(ga.getGameAttribute("P1MaxHP")) || 75);
              var hasMidPill = (state.p1HeadBeh && state.p1HeadBeh._stunCount > 0) || (p1HpC > 0 && (p1HpC / p1MaxC) <= 0.25);
              var cY = hasMidPill ? 52 : 39;
              var cW = cBmp.width + 14;
              drawPixelPillShell(g, 10, cY, cW, 13, 3, 0x0b101a, 0x000000, comboCol);
              g.alpha = 1;
              g.drawImage(cBmp, 17, cY + 2, 0);
            }
          }

          // 0d. Live 16-Bit P2 Combo Counter Pill (mirrored on Blue Corner right side for 2P & Online!)
          if (ga.getGameAttribute("2player") && state.p2ComboCount >= 2 && nowCombo <= (state.p2ComboExpires || 0) && !fightOver && !roundOverHud && !refUpHud) {
            var comboTxt2 = state.p2ComboCount >= 5 ? (state.p2ComboCount + " HIT UNSTOPPABLE!")
                          : state.p2ComboCount >= 4 ? (state.p2ComboCount + " HIT FURY!")
                          : (state.p2ComboCount + " HIT COMBO!");
            var comboCol2 = state.p2ComboCount >= 5 ? 0xff2947 : (state.p2ComboCount >= 4 ? 0xf97316 : 0x38bdf8);
            var cBmp2 = getHudTextBitmap(BitmapData, comboTxt2, comboCol2, 1, 0x000000);
            if (cBmp2) {
              var hasMidPill2 = (state.p2HeadBeh && state.p2HeadBeh._stunCount > 0);
              var cY2 = hasMidPill2 ? 52 : 39;
              var cW2 = cBmp2.width + 14;
              var swC = Script.getScreenWidth() || 600;
              var cX2 = swC - 10 - cW2;
              drawPixelPillShell(g, cX2, cY2, cW2, 13, 3, 0x0b101a, 0x000000, comboCol2);
              g.alpha = 1;
              g.drawImage(cBmp2, cX2 + 7, cY2 + 2, 0);
            }
          }

          // 1. STUN!-Style Floating Pixel-Art Impact Callouts (exact -5 velocity upward float!)
          if (state.callouts && state.callouts.length && !fightOver) {
            var nowC = Date.now();
            var keep = [];
            g.drawActor = false;
            g.actor = null;
            g.x = shX;
            g.y = shY;
            for (var ci = 0; ci < state.callouts.length; ci++) {
              var c = state.callouts[ci];
              var age = nowC - c.born;
              if (age < c.dur) {
                keep.push(c);
                var prog = age / c.dur;
                // Match vanilla ActorEvents_62 (STUN!) straight-up velocity (-5 => ~50 px/sec)
                var floatY = c.y - (age / 1000) * 50;
                g.alpha = (prog < 0.72) ? 1 : Math.max(0.05, 1 - (prog - 0.72) / 0.28);
                var cbmp = c.spriteKey ? venueBitmaps[c.spriteKey] : null;
                if (cbmp) {
                  var cx = Math.max(4, Math.min(Script.getScreenWidth() - cbmp.width - 4, Math.round(c.x - cbmp.width / 2 + 28)));
                  var cy = Math.max(6, Math.round(floatY - cbmp.height / 2 + 8));
                  g.drawImage(cbmp, cx, cy, 0);
                }
              }
            }
            state.callouts = keep;
            g.alpha = 1;
          }

          // 2. Sleek 16-bit UFC 5 Rounded Kick Stamina Pill & Guard Integrity Bar (y=28)
          var isBoxingHud = !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.boxingMode);
          if (!p1Out && !p2Out && !fightOver && !roundOverHud && !refUpHud) {
            var nowM = Date.now();
            var swHud = Script.getScreenWidth() || 600;
            if (!isBoxingHud) {
              var rem1 = Math.max(0, (state.p1KickReadyAt || 0) - nowM);
              var tot1 = state.p1KickCooldownTotal || 700;
              var pct1 = rem1 <= 0 ? 1 : Math.max(0, 1 - rem1 / tot1);
              var rdy1 = (pct1 >= 1);
              drawUfcMiniPill(g, BitmapData, 10, 28, 86, 8, pct1, false,
                rdy1 ? 0x67e8f9 : 0xfef08a,
                rdy1 ? 0x06b6d4 : 0xf59e0b,
                rdy1 ? 0x0e7490 : 0xb45309,
                null, null);

              if (is2P) {
                var rem2 = Math.max(0, (state.p2KickReadyAt || 0) - nowM);
                var tot2 = state.p2KickCooldownTotal || 700;
                var pct2 = rem2 <= 0 ? 1 : Math.max(0, 1 - rem2 / tot2);
                var rdy2 = (pct2 >= 1);
                drawUfcMiniPill(g, BitmapData, swHud - 96, 28, 86, 8, pct2, true,
                  rdy2 ? 0x67e8f9 : 0xfef08a,
                  rdy2 ? 0x06b6d4 : 0xf59e0b,
                  rdy2 ? 0x0e7490 : 0xb45309,
                  null, null);
              }
            }

            // P1 Guard Integrity Bar / GUARD BROKEN! Pill
            var p1Broken = isGuardBroken(true);
            var p1G = Math.max(0, Math.min(100, typeof state.p1Guard === "number" ? state.p1Guard : 100));
            if (p1Broken) {
              var gbFlash1 = (Math.floor(nowM / 130) % 2 === 0);
              drawUfcMiniPill(g, BitmapData, isBoxingHud ? 10 : 100, 28, 92, 10, 1, false,
                0xfca5a5, gbFlash1 ? 0xff2947 : 0x991b1b, 0x450a0a,
                "GUARD BROKEN", 0xffffff);
            } else if (p1G < 96) {
              var gLow1 = p1G <= 35;
              drawUfcMiniPill(g, BitmapData, isBoxingHud ? 10 : 100, 28, 56, 8, p1G / 100, false,
                gLow1 ? 0xfca5a5 : 0xe2e8f0,
                gLow1 ? 0xef4444 : 0x94a3b8,
                gLow1 ? 0x991b1b : 0x475569,
                null, null);
            }

            // P2 Guard Integrity Bar / GUARD BROKEN! Pill
            var p2Broken = isGuardBroken(false);
            var p2G = Math.max(0, Math.min(100, typeof state.p2Guard === "number" ? state.p2Guard : 100));
            var p2Gx = (is2P && !isBoxingHud) ? (swHud - 156) : (swHud - 66);
            if (p2Broken) {
              var gbFlash2 = (Math.floor(nowM / 130) % 2 === 0);
              drawUfcMiniPill(g, BitmapData, (is2P && !isBoxingHud) ? (swHud - 192) : (swHud - 102), 28, 92, 10, 1, true,
                0xfca5a5, gbFlash2 ? 0xff2947 : 0x991b1b, 0x450a0a,
                "GUARD BROKEN", 0xffffff);
            } else if (p2G < 96) {
              var gLow2 = p2G <= 35;
              drawUfcMiniPill(g, BitmapData, p2Gx, 28, 56, 8, p2G / 100, true,
                gLow2 ? 0xfca5a5 : 0xe2e8f0,
                gLow2 ? 0xef4444 : 0x94a3b8,
                gLow2 ? 0x991b1b : 0x475569,
                null, null);
            }

            // 10-Second Clapper Broadcast Badge right below the UFC Clock!
            if (state.clapperBannerUntil && nowM < state.clapperBannerUntil) {
              var clFlash = (Math.floor(nowM / 150) % 2 === 0);
              drawUfcMiniPill(g, BitmapData, Math.round((swHud - 86) / 2), 38, 86, 11, 1, false,
                0xfef08a, clFlash ? 0xd20a0a : 0x991b1b, 0x450a0a,
                "10 SECONDS!", 0xfef08a);
            }
            g.alpha = 1;
          }

          // 3. 2-Player Local Controls Legend (hidden in Online Mode where each player uses standard 1P controls!)
          if (is2P && !window.__ONLINE_FIGHT_ACTIVE__ && !p1Out && !p2Out && !fightOver && !refUpHud) {
            g.alpha = 0.85;
            g.drawString("P1: D-JAB E-CRS Q-UP A-BLK W/S-KICK", 6, 322);
            g.drawString("P2: J-JAB U-CRS O-UP L-BLK I/K-KICK", 306, 322);
            g.alpha = 1;
          }
          // Restore hudLayer graphics origin after shake-synced HUD rendering
          hudShakeX = 0;
          hudShakeY = 0;
          g.x = 0;
          g.y = 0;
        } catch (e) {
          hudShakeX = 0;
          hudShakeY = 0;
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
        var ga = Engine.engine;
        ga.gameAttributes.h["2player"] = false;
        ga.gameAttributes.h.Exhibition = false;
        if (!state.tutorialFromStory) {
          ga.gameAttributes.h.CustomP1Id = 0;
        }
        ga.gameAttributes.h.CustomP2Id = 0;
        syncChampHud(false);
        clearKoSlowMo();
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
            var gpTut = !!(window.BSMMA_GAMEPAD && typeof window.BSMMA_GAMEPAD.isActive === "function" && window.BSMMA_GAMEPAD.isActive());
            var sub = (step === 4) ? (gpTut ? ("PRESS [ " + window.BSMMA_GAMEPAD.btnLabel("lk") + " ]") : (isMobile ? "TAP [ LO KICK ] BUTTON" : "PRESS [ A ] OR [ DOWN ARROW ]")) :
                      (step === 5) ? (gpTut ? ("PRESS [ " + window.BSMMA_GAMEPAD.btnLabel("hk") + " ]") : (isMobile ? "TAP [ HI KICK ] BUTTON" : "PRESS [ S ] OR [ UP ARROW ]")) :
                                     (gpTut ? ("PRESS [ " + window.BSMMA_GAMEPAD.btnLabel("confirm") + " ] TO CONTINUE") : (isMobile ? "TAP SCREEN TO CONTINUE" : "PRESS [ SPACE ] TO CONTINUE"));

            var font = null;
            try {
              font = Script.getFont(80);
              if (font) g.setFont(font);
            } catch (e) {}

            function measureFontW(s) {
              try {
                if (font && font.font && typeof font.font.getTextWidth === "function") {
                  return font.font.getTextWidth(s, font.fontScale || 1);
                }
                if (font && typeof font.getTextWidth === "function") {
                  return font.getTextWidth(s);
                }
              } catch (e) {}
              return s.length * 13;
            }

            var tw1 = measureFontW(title);
            var tw2 = measureFontW(sub);
            var sw = Script.getScreenWidth();
            var w = Math.min(sw - 20, Math.max(320, Math.ceil(Math.max(tw1, tw2)) + 36));
            var h = 62;
            var x = Math.round((sw - w) / 2);
            var y = 12;

            g.alpha = 0.96;
            g.strokeSize = 0;
            g.fillColor = 0x000000;
            g.fillRect(x - 3, y - 3, w + 6, h + 6);
            g.fillColor = 0x0c1c2e; // Deep authentic arcade navy
            g.fillRect(x, y, w, h);
            g.strokeColor = (step === 6) ? 0x2ecc71 : 0x00fefd; // Green complete, cyan instructions
            g.strokeSize = 2;
            g.drawRect(x, y, w, h);

            g.alpha = 1;
            g.drawString(title, x + Math.max(10, Math.round((w - tw1) / 2)), y + 9);
            g.drawString(sub, x + Math.max(10, Math.round((w - tw2) / 2)), y + 34);
          }
        });

        return res;
      };

      var origK1 = SE8.prototype._event_Keyboard;
      SE8.prototype._event_Keyboard = function (pressed) {
        if (this.wrapper && this.wrapper.enabled && pressed && state.tutorialStep === 0) state.tutorialStep = 1;
        return origK1.apply(this, arguments);
      };
      var origK2 = SE8.prototype._event_KeyboardCopy;
      SE8.prototype._event_KeyboardCopy = function (pressed) {
        if (this.wrapper && this.wrapper.enabled && pressed && state.tutorialStep === 1) state.tutorialStep = 2;
        return origK2.apply(this, arguments);
      };
      var origK3 = SE8.prototype._event_Keyboard2;
      SE8.prototype._event_Keyboard2 = function (pressed) {
        if (this.wrapper && this.wrapper.enabled && pressed && state.tutorialStep === 2) state.tutorialStep = 3;
        return origK3.apply(this, arguments);
      };
      var origK4 = SE8.prototype._event_Keyboard3;
      SE8.prototype._event_Keyboard3 = function (pressed) {
        if (this.wrapper && this.wrapper.enabled && pressed && state.tutorialStep === 3) state.tutorialStep = 4;
        return origK4.apply(this, arguments);
      };
      SE8.prototype._event_KeyboardCopy2 = function (a, b) {
        if (!this.wrapper || !this.wrapper.enabled || !b) return;
        if (state.tutorialStep === 3) {
          state.tutorialStep = 4;
          try {
            var a9 = Script.getActor(9);
            if (a9) a9.disableActorDrawing();
            var a13 = Script.getActor(13);
            if (a13) a13.disableActorDrawing();
          } catch (e) {}
        }
        if (state.tutorialStep >= 6 && !getFirstActor(Script, 42)) {
          try { Script.createRecycledActor(Script.getActorType(42), 0, 0, 0); } catch (e) {}
        }
      };
      if (SE8.prototype._event_Space) {
        var origSE8Space = SE8.prototype._event_Space;
        SE8.prototype._event_Space = function (pressed) {
          if (this.wrapper && this.wrapper.enabled && pressed && state.tutorialFromStory && getFirstActor(Script, 42)) {
            state.tutorialFromStory = false;
            try {
              var GameModel = HX["com.stencyl.models.GameModel"];
              var gm = (GameModel && GameModel.get) ? GameModel.get() : null;
              var menuScene = (gm && gm.scenes && gm.scenes.h) ? gm.scenes.h[3] : null;
              if (menuScene) {
                Script.switchScene(menuScene.getID(), Script.createFadeOut(0.2, 0), Script.createFadeIn(0.2, 0));
                setTimeout(function () {
                  if (typeof window.openCareerMode === "function") window.openCareerMode();
                }, 260);
                return;
              }
            } catch (e) {}
          }
          return origSE8Space.apply(this, arguments);
        };
      }
    }

    // 13. Keyboard Controls:
    //     1P Mode: Left/Right=Cross/Jab, X=Uppercut, Z=Block, A/Down=Low Kick, S/Up=High Kick, Space=Get Up
    //     2P Mode (comfortable symmetric single-keyboard layout):
    //       P1: D=Jab, E=Cross, Q=Uppercut, A=Block/Retreat, W=High Kick, S=Low Kick, Space=Get Up
    //       P2: J=Jab, U=Cross, O=Uppercut, L=Block/Retreat, I=High Kick, K=Low Kick, Enter=Get Up
    var tapTimers = Object.create(null);
    function tapControl(ctrl) {
      try {
        if (tapTimers[ctrl]) {
          clearTimeout(tapTimers[ctrl]);
          try { Script.simulateKeyRelease(ctrl); } catch (err) {}
        }
        Script.simulateKeyPress(ctrl);
        tapTimers[ctrl] = setTimeout(function () {
          tapTimers[ctrl] = null;
          try { Script.simulateKeyRelease(ctrl); } catch (err) {}
        }, 90);
      } catch (err) {}
    }

    function releaseAllHeldControls() {
      var keys = Object.keys(tapTimers);
      for (var ti = 0; ti < keys.length; ti++) {
        if (tapTimers[keys[ti]]) {
          clearTimeout(tapTimers[keys[ti]]);
          tapTimers[keys[ti]] = null;
          try { Script.simulateKeyRelease(keys[ti]); } catch (err) {}
        }
      }
      if (state.p1BlockHeld2P) {
        state.p1BlockHeld2P = false;
        try { Script.simulateKeyRelease("action1"); } catch (err) {}
        if (state.p1Body) releaseP1Guard(state.p1Body, Engine);
      }
      if (state.p2BlockHeld2P) {
        state.p2BlockHeld2P = false;
        try { Script.simulateKeyRelease("U"); } catch (err) {}
        if (state.p2Body) releaseP2Guard(state.p2Body, Engine);
      }
      if (onlineLocalBlockHeld) {
        onlineLocalBlockHeld = false;
        if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput("block", false);
      }
    }

    window.addEventListener("blur", releaseAllHeldControls);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        releaseAllHeldControls();
        try {
          var ctx = getModAudioCtx();
          if (ctx && ctx.state === "running") ctx.suspend().catch(function () {});
        } catch (e) {}
      } else {
        try {
          var ctx2 = getModAudioCtx();
          if (ctx2 && ctx2.state === "suspended" && !window.__BSMMA_MUTED__) ctx2.resume().catch(function () {});
        } catch (e) {}
      }
    });
    window.addEventListener("pagehide", function () {
      try {
        var ctx = getModAudioCtx();
        if (ctx && ctx.state === "running") ctx.suspend().catch(function () {});
      } catch (e) {}
    });

    // Remote Host (P1) input injector for Online Mode (called on Guest so both render natively at 60fps!)
    window.BSMMA_ONLINE_INJECT_P1 = function (action, pressed) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      var p1 = state.p1Body;
      if (action === "jab" && pressed) {
        tapControl("right");
      } else if (action === "cross" && pressed) {
        tapControl("left");
      } else if (action === "uppercut" && pressed) {
        tapControl("action2");
      } else if (action === "block") {
        if (pressed) {
          state.p1BlockHeld2P = true;
          if (p1 && actorAlive(p1.actor)) {
            if (ga.getGameAttribute("P1Stun") && !ga.getGameAttribute("P1out") && !ga.getGameAttribute("RoundOver")) {
              holdP1GuardUp(p1, Script, Engine);
              p1.actor.setXVelocity(-22);
              var curX1 = p1.actor.getX();
              if (curX1 > 48) p1.actor.setX(curX1 - 7);
            } else {
              try { Script.simulateKeyPress("action1"); } catch (err) {}
              holdP1GuardUp(p1, Script, Engine);
            }
          }
        } else {
          state.p1BlockHeld2P = false;
          try { Script.simulateKeyRelease("action1"); } catch (err) {}
          if (p1) releaseP1Guard(p1, Engine);
        }
      } else if (action === "high_kick" && pressed) {
        performP1Kick("high", Script, Engine);
      } else if (action === "low_kick" && pressed) {
        performP1Kick("low", Script, Engine);
      } else if (action === "getup" && pressed) {
        if (ga.getGameAttribute("P1out") && state.activeRefCount && actorAlive(state.activeRefCount.actor)) {
          triggerP1GetUpTap(state.activeRefCount, Script, Engine);
        }
      }
    };

    // Remote Guest (P2) input injector for Online Mode (called on Host & locally on Guest!)
    window.BSMMA_ONLINE_INJECT_P2 = function (action, pressed) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      var p2 = state.p2Body;
      if (action === "jab" && pressed) {
        tapControl("N");
      } else if (action === "cross" && pressed) {
        tapControl("M");
      } else if (action === "uppercut" && pressed) {
        tapControl("Y");
      } else if (action === "block") {
        if (pressed) {
          state.p2BlockHeld2P = true;
          if (p2 && actorAlive(p2.actor)) {
            if (ga.getGameAttribute("P2Stuned") && !ga.getGameAttribute("p2out") && !ga.getGameAttribute("RoundOver")) {
              holdP2GuardUp(p2, Script, Engine);
              p2.actor.setXVelocity(22);
              var curX2 = p2.actor.getX();
              if (curX2 < 470) p2.actor.setX(curX2 + 7);
            } else {
              try { Script.simulateKeyPress("U"); } catch (err) {}
              holdP2GuardUp(p2, Script, Engine);
            }
          }
        } else {
          state.p2BlockHeld2P = false;
          try { Script.simulateKeyRelease("U"); } catch (err) {}
          if (p2) releaseP2Guard(p2, Engine);
        }
      } else if (action === "high_kick" && pressed) {
        performP2Kick("high", Script, Engine);
      } else if (action === "low_kick" && pressed) {
        performP2Kick("low", Script, Engine);
      } else if (action === "getup" && pressed) {
        if (ga.getGameAttribute("p2out") && !ga.getGameAttribute("P1out") && state.activeRefCount && actorAlive(state.activeRefCount.actor)) {
          triggerP2GetUpTap(state.activeRefCount, Script, Engine);
        }
      }
    };

    var hostPrevStun1 = false, hostPrevStun2 = false, hostPrevOut1 = false, hostPrevOut2 = false;
    var hostPrevHp1 = -1, hostPrevHp2 = -1, hostPrevRoundOver = false, hostPrevFightOver = false;

    // Host-Authoritative Complete Edge-Triggered Sync (HP, Stun On/Off, Drop, Round/Fight Over, Timer)
    window.BSMMA_ONLINE_GET_SNAPSHOT = function () {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return null;
      var ga = Engine.engine;
      var p1Stun = !!ga.getGameAttribute("P1Stun");
      var p2Stun = !!ga.getGameAttribute("P2Stuned");
      var p1Out = !!ga.getGameAttribute("P1out");
      var p2Out = !!ga.getGameAttribute("p2out");
      var rOver = !!ga.getGameAttribute("RoundOver");
      var fOver = !!ga.getGameAttribute("fightOver");
      var hp1 = Math.max(0, Math.round(Number(ga.getGameAttribute("P1HP") || 0)));
      var hp2 = Math.max(0, Math.round(Number(ga.getGameAttribute("P2HP") || 0)));

      if (window.BSMMA_ONLINE) {
        // 1. Stun On & Off sync
        if (p1Stun !== hostPrevStun1 && !p1Out) window.BSMMA_ONLINE.sendData({ t: "stun", side: "p1", active: p1Stun });
        if (p2Stun !== hostPrevStun2 && !p2Out) window.BSMMA_ONLINE.sendData({ t: "stun", side: "p2", active: p2Stun });
        // 2. Knockdown edge sync + Stand-up sync (catches BOTH mash stand-up AND native Stencyl stand-up!)
        if (p1Out && !hostPrevOut1) window.BSMMA_ONLINE.sendData({ t: "drop", side: "p1", kind: "punch" });
        if (p2Out && !hostPrevOut2) window.BSMMA_ONLINE.sendData({ t: "drop", side: "p2", kind: "punch" });
        if (!p1Out && hostPrevOut1 && !rOver && !fOver) {
          window.BSMMA_ONLINE.sendData({ t: "getup_bar", side: "p1", bar: 200, up: true, hp: hp1 });
        }
        if (!p2Out && hostPrevOut2 && !rOver && !fOver) {
          window.BSMMA_ONLINE.sendData({ t: "getup_bar", side: "p2", bar: 200, up: true, hp: hp2 });
        }
        // Keep Guest's get-up progress bar synced continuously during any active knockdown so it never stalls at ~95%!
        if ((p1Out || p2Out) && state.activeRefCount && actorAlive(state.activeRefCount.actor)) {
          var rb = state.activeRefCount;
          window.BSMMA_ONLINE.sendData({
            t: "getup_bar",
            side: p1Out ? "p1" : "p2",
            bar: Math.round(rb._GetUpBar || 0),
            up: !!(rb._UP || (rb._GetUpBar >= 200)),
            hp: p1Out ? hp1 : hp2
          });
        }
        // 3. Standing HP sync (fires only when HP actually changes & neither fighter is knocked down)
        if (!p1Out && !p2Out && !rOver && (hp1 !== hostPrevHp1 || hp2 !== hostPrevHp2)) {
          if (hp1 > 0 && hp2 > 0) {
            window.BSMMA_ONLINE.sendData({ t: "hp", p1: hp1, p2: hp2 });
          }
        }
        // 4. Round Over & Fight Over + Post-Fight Stats & Winner Result sync
        if (rOver && !hostPrevRoundOver) window.BSMMA_ONLINE.sendData({ t: "round_over", round: ga.getGameAttribute("Round") });
        if (fOver && !hostPrevFightOver) {
          var hostWon = !p1Out && (p2Out || (hp1 >= hp2));
          window.BSMMA_ONLINE.sendData({
            t: "fight_stats",
            stats: state.fightStats ? Object.assign({}, state.fightStats) : null,
            judgeCards: Array.isArray(state.judgeCards) ? state.judgeCards.slice() : [],
            lastScoredRound: state.lastScoredRound || 0
          });
          window.BSMMA_ONLINE.sendData({ t: "fight_over", winner: hostWon ? "host" : "guest" });
          if (typeof window.BSMMA_ONLINE_ON_MATCH_END === "function") {
            window.BSMMA_ONLINE_ON_MATCH_END(hostWon ? "host" : "guest");
          }
        }
      }
      hostPrevStun1 = p1Stun;
      hostPrevStun2 = p2Stun;
      hostPrevOut1 = p1Out;
      hostPrevOut2 = p2Out;
      hostPrevHp1 = hp1;
      hostPrevHp2 = hp2;
      hostPrevRoundOver = rOver;
      hostPrevFightOver = fOver;
      var p1aS = (state.p1Body && actorAlive(state.p1Body.actor)) ? state.p1Body.actor : null;
      var p2aS = (state.p2Body && actorAlive(state.p2Body.actor)) ? state.p2Body.actor : null;
      return {
        round: ga.getGameAttribute("Round"),
        timer: ga.getGameAttribute("Timer"),
        p1Stun: p1Stun,
        p2Stun: p2Stun,
        p1X: p1aS ? Math.round(p1aS.getX()) : null,
        p2X: p2aS ? Math.round(p2aS.getX()) : null
      };
    };

    window.BSMMA_ONLINE_APPLY_HP = function (p1, p2) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      var h = ga.gameAttributes && ga.gameAttributes.h;
      if (!h || h.P1out || h.p2out || h.RoundOver) return;
      if (typeof p1 === "number" && p1 > 0) h.P1HP = p1;
      if (typeof p2 === "number" && p2 > 0) h.P2HP = p2;
    };

    window.BSMMA_ONLINE_APPLY_GUARD = function (side, val, broken) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var now = Date.now();
      if (side === "p1") {
        state.p1Guard = Math.max(0, Math.min(100, Number(val || 0)));
        state.p1LastGuardHitMs = now;
        if (broken && !isGuardBroken(true)) {
          state.p1GuardBrokenUntil = now + 1150;
          state.p1BlockHeld2P = false;
          try { Script.simulateKeyRelease("action1"); } catch (e) {}
          if (state.p1Body) {
            releaseP1Guard(state.p1Body, Engine);
            if (actorAlive(state.p1Body.actor)) {
              state.p1Body.actor.setXVelocity(-22);
              pushCallout("GUARD BROKEN!", state.p1Body.actor.getXCenter() - 48, state.p1Body.actor.getY() - 28);
              spawnShockwave(state.p1Body.actor.getXCenter(), state.p1Body.actor.getYCenter() - 10, 0x38bdf8, 52);
            }
          }
          playGuardBreakSfx();
          playCrowdRoarSfx(0.65);
          triggerHitStop(68);
        }
      } else if (side === "p2") {
        state.p2Guard = Math.max(0, Math.min(100, Number(val || 0)));
        state.p2LastGuardHitMs = now;
        if (broken && !isGuardBroken(false)) {
          state.p2GuardBrokenUntil = now + 1150;
          state.p2BlockHeld2P = false;
          try { Script.simulateKeyRelease("U"); } catch (e) {}
          if (state.p2Body) {
            releaseP2Guard(state.p2Body, Engine);
            if (actorAlive(state.p2Body.actor)) {
              state.p2Body.actor.setXVelocity(22);
              pushCallout("GUARD BROKEN!", state.p2Body.actor.getXCenter() - 48, state.p2Body.actor.getY() - 28);
              spawnShockwave(state.p2Body.actor.getXCenter(), state.p2Body.actor.getYCenter() - 10, 0x38bdf8, 52);
            }
          }
          playGuardBreakSfx();
          playCrowdRoarSfx(0.65);
          triggerHitStop(68);
        }
      }
    };

    window.BSMMA_ONLINE_APPLY_GETUP = function (side, bar, up, hp) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      var h = ga.gameAttributes && ga.gameAttributes.h;
      var refBeh = state.activeRefCount;
      if (refBeh && refBeh.wrapper && refBeh.wrapper.enabled) {
        if (typeof bar === "number") refBeh._GetUpBar = Math.max(refBeh._GetUpBar || 0, bar);
        if (up && !refBeh._UP) {
          refBeh._UP = true;
          refBeh._GetUpBar = 200;
          if (h && typeof hp === "number" && hp > 0) {
            if (side === "p1") h.P1HP = hp;
            else h.P2HP = hp;
          }
          try { Script.stopSoundOnChannel(15); } catch (e) {}
          var fadeOut = Script.createFadeOut(0.2, 0);
          var fadeIn  = Script.createFadeIn(0.2, 0);
          Script.reloadCurrentScene(fadeOut, fadeIn);
        }
      } else if (up && h && (h.P1out || h.p2out) && !h.RoundOver && !h.fightOver) {
        // Fallback if Host stood up before Guest's refBeh reference attached: cleanly reload round standing!
        h.P1out = false;
        h.p2out = false;
        if (typeof hp === "number" && hp > 0) {
          if (side === "p1") h.P1HP = hp;
          else h.P2HP = hp;
        }
        try { Script.stopSoundOnChannel(15); } catch (e) {}
        var fO = Script.createFadeOut(0.2, 0);
        var fI = Script.createFadeIn(0.2, 0);
        Script.reloadCurrentScene(fO, fI);
      }
    };

    window.BSMMA_ONLINE_APPLY_STUN = function (side, active) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      var isOn = (active !== false);
      if (side === "p1" && !ga.getGameAttribute("P1out") && !ga.getGameAttribute("RoundOver")) {
        var wasOn1 = !!ga.getGameAttribute("P1Stun") || (state.p1HeadBeh && (state.p1HeadBeh._stunCount || 0) > 0);
        if (state.p1HeadBeh) state.p1HeadBeh._stunCount = isOn ? Math.max(2, state.p1HeadBeh._stunCount || 3) : 0;
        ga.gameAttributes.h.P1Stun = isOn;
        if (isOn && !wasOn1 && state.p1HeadBeh && actorAlive(state.p1HeadBeh.actor)) {
          try { Script.createRecycledActor(Script.getActorType(62), state.p1HeadBeh.actor.getX(), state.p1HeadBeh.actor.getY(), 0); } catch (e) {}
        }
      } else if (side === "p2" && !ga.getGameAttribute("p2out") && !ga.getGameAttribute("RoundOver")) {
        var wasOn2 = !!ga.getGameAttribute("P2Stuned") || (state.p2HeadBeh && (state.p2HeadBeh._stunCount || 0) > 0);
        if (state.p2HeadBeh) state.p2HeadBeh._stunCount = isOn ? Math.max(2, state.p2HeadBeh._stunCount || 3) : 0;
        ga.gameAttributes.h.P2Stuned = isOn;
        if (isOn && !wasOn2 && state.p2HeadBeh && actorAlive(state.p2HeadBeh.actor)) {
          try { Script.createRecycledActor(Script.getActorType(62), state.p2HeadBeh.actor.getX(), state.p2HeadBeh.actor.getY(), 0); } catch (e) {}
        }
      }
    };

    window.BSMMA_ONLINE_APPLY_DROP = function (side, kind) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      allowHostDrop = true;
      try {
        if (side === "p1" && !ga.getGameAttribute("P1out") && !ga.getGameAttribute("RoundOver")) {
          dropFighterP1(Script, Engine, state.p1HeadBeh);
        } else if (side === "p2" && !ga.getGameAttribute("p2out") && !ga.getGameAttribute("RoundOver")) {
          dropFighterP2(Script, Engine, state.p2HeadBeh, kind || "punch");
        }
      } finally {
        allowHostDrop = false;
      }
    };

    window.BSMMA_ONLINE_APPLY_STATS = function (stats, judgeCards, lastScoredRound) {
      if (stats && typeof stats === "object") {
        if (!state.fightStats) state.fightStats = {};
        Object.assign(state.fightStats, stats);
      }
      if (Array.isArray(judgeCards) && judgeCards.length) {
        state.judgeCards = judgeCards.slice();
        if (typeof lastScoredRound === "number" && lastScoredRound > 0) {
          state.lastScoredRound = lastScoredRound;
        }
      }
    };

    window.BSMMA_ONLINE_APPLY_PHASE = function (type, winner) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var h = Engine.engine.gameAttributes && Engine.engine.gameAttributes.h;
      if (!h) return;
      if (type === "round_over" && !h.RoundOver) h.RoundOver = true;
      if (type === "fight_over") {
        if (!h.fightOver) h.fightOver = true;
        if (winner && typeof window.BSMMA_ONLINE_ON_MATCH_END === "function") {
          window.BSMMA_ONLINE_ON_MATCH_END(winner);
        }
      }
    };

    // Event-based authoritative damage sync from Host -> Guest (only fires on actual hits, never during KD recovery!)
    window.BSMMA_ONLINE_APPLY_DMG = function (side, hp) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      var h = ga.gameAttributes && ga.gameAttributes.h;
      if (!h) return;
      if (side === "p1" && !h.P1out && !h.RoundOver) {
        h.P1HP = Math.max(0, hp);
        if (h.P1HP <= 0 && state.p1HeadBeh) {
          allowHostDrop = true;
          try { dropFighterP1(Script, Engine, state.p1HeadBeh); } finally { allowHostDrop = false; }
        }
      } else if (side === "p2" && !h.p2out && !h.RoundOver) {
        h.P2HP = Math.max(0, hp);
        if (h.P2HP <= 0 && state.p2HeadBeh) {
          allowHostDrop = true;
          try { dropFighterP2(Script, Engine, state.p2HeadBeh, "punch"); } finally { allowHostDrop = false; }
        }
      }
    };

    window.BSMMA_ONLINE_APPLY_SNAPSHOT = function (s) {
      if (!s || !installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      var h = ga.gameAttributes && ga.gameAttributes.h;
      var inKnockdown = !!(h && (h.P1out || h.p2out || h.RoundOver));
      if (!h || inKnockdown) return;
      // Only sync Timer when BOTH Host and Guest are on the SAME round, AND never let a stale 0-2s timer
      // overwrite a freshly-started round (>= 45s) — prevents 1-second phantom rounds after a late knockdown!
      var sameRound = (typeof s.round !== "number" || typeof h.Round !== "number" || s.round === h.Round);
      if (sameRound && typeof s.timer === "number" && typeof h.Timer === "number" && Math.abs(h.Timer - s.timer) >= 2) {
        if (!(h.Timer >= 45 && s.timer <= 5)) {
          h.Timer = s.timer;
        }
      }
      // Continuously enforce Host's exact ROCKED/stun state so Guest can never have a stray local stun or miss Host's stun!
      if (typeof s.p1Stun === "boolean") {
        var curS1 = !!h.P1Stun || (state.p1HeadBeh && (state.p1HeadBeh._stunCount || 0) > 0);
        if (curS1 !== s.p1Stun) window.BSMMA_ONLINE_APPLY_STUN("p1", s.p1Stun);
      }
      if (typeof s.p2Stun === "boolean") {
        var curS2 = !!h.P2Stuned || (state.p2HeadBeh && (state.p2HeadBeh._stunCount || 0) > 0);
        if (curS2 !== s.p2Stun) window.BSMMA_ONLINE_APPLY_STUN("p2", s.p2Stun);
      }
      // Gentle bounded spacing nudge when standing so both fighters stay in exact punch range across internet latency
      if (!state.p1Kick && !state.p2Kick) {
        var p1a = (state.p1Body && actorAlive(state.p1Body.actor)) ? state.p1Body.actor : null;
        var p2a = (state.p2Body && actorAlive(state.p2Body.actor)) ? state.p2Body.actor : null;
        if (p1a && typeof s.p1X === "number") {
          var d1 = s.p1X - p1a.getX();
          if (Math.abs(d1) > 28) p1a.setXVelocity(Math.max(-14, Math.min(14, d1 * 0.28)));
        }
        if (p2a && typeof s.p2X === "number") {
          var d2 = s.p2X - p2a.getX();
          if (Math.abs(d2) > 28) p2a.setXVelocity(Math.max(-14, Math.min(14, d2 * 0.28)));
        }
      }
    };

    var onlineLocalBlockHeld = false;

    // Called directly from the Pre-Lime top-level keydown/keyup capture listener (BEFORE OpenFL/Lime sees the key!)
    window.BSMMA_ONLINE_LOCAL_KEY = function (code, pressed, isRepeat) {
      if (!installed || !Engine || !Engine.engine || !isFightScene(Script)) return;
      var isOnlineHost = !!(window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host");
      var isOnlineGuest = !!(window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest");
      if (!isOnlineHost && !isOnlineGuest) return;

      if (window.BSMMA_GRAPPLING && typeof window.BSMMA_GRAPPLING.handleOnlineKey === "function") {
        if (window.BSMMA_GRAPPLING.handleOnlineKey(code, pressed, isRepeat)) return;
      }

      var olAct = null;
      if (code === 39 || code === 68) olAct = "jab";
      else if (code === 37 || code === 69) olAct = "cross";
      else if (code === 88 || code === 81) olAct = "uppercut";
      else if (code === 90) olAct = "block";
      else if (code === 38 || code === 83 || code === 87) olAct = "high_kick";
      else if (code === 40 || code === 65) olAct = "low_kick";
      else if (code === 32 || code === 13) olAct = "getup";
      if (!olAct) return;

      if (olAct === "block") {
        if (pressed && !onlineLocalBlockHeld) {
          onlineLocalBlockHeld = true;
          if (isOnlineHost) window.BSMMA_ONLINE_INJECT_P1("block", true);
          else window.BSMMA_ONLINE_INJECT_P2("block", true);
          if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput("block", true);
        } else if (!pressed && onlineLocalBlockHeld) {
          onlineLocalBlockHeld = false;
          if (isOnlineHost) window.BSMMA_ONLINE_INJECT_P1("block", false);
          else window.BSMMA_ONLINE_INJECT_P2("block", false);
          if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput("block", false);
        }
      } else if (pressed && !isRepeat) {
        if (isOnlineHost) window.BSMMA_ONLINE_INJECT_P1(olAct, true);
        else window.BSMMA_ONLINE_INJECT_P2(olAct, true);
        if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput(olAct, true);
      }
    };

    // Mobile/tablet tap-screen-to-get-up during Online knockdowns (routes cleanly to P1 on Host, P2 on Guest!)
    window.addEventListener("pointerdown", function (e) {
      if (!installed || !window.__ONLINE_FIGHT_ACTIVE__ || window.__ONLINE_HUB_OPEN__) return;
      if (!Engine || !Engine.engine || !isFightScene(Script)) return;
      var ga = Engine.engine;
      if (!state.activeRefCount || !actorAlive(state.activeRefCount.actor)) return;
      if (window.__ONLINE_ROLE__ === "host" && ga.getGameAttribute("P1out")) {
        window.BSMMA_ONLINE_INJECT_P1("getup", true);
        if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput("getup", true);
      } else if (window.__ONLINE_ROLE__ === "guest" && ga.getGameAttribute("p2out")) {
        window.BSMMA_ONLINE_INJECT_P2("getup", true);
        if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput("getup", true);
      }
    }, { passive: true });

    window.addEventListener("keydown", function (e) {
      if (!installed || window.__FIGHT_NOW_OPEN__ || window.__ONLINE_HUB_OPEN__ || window.__ONLINE_FIGHT_ACTIVE__ || window.__STORY_CAREER_OPEN__ || window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__ || !isFightScene(Script)) return;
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
        if (code === 68) { // D -> P1 Jab ("right")
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) tapControl("right");
        } else if (code === 69) { // E -> P1 Cross ("left")
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) tapControl("left");
        } else if (code === 81) { // Q -> P1 Uppercut ("action2")
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) tapControl("action2");
        } else if (code === 65) { // A -> P1 Block / Retreat ("action1")
          e.preventDefault(); e.stopImmediatePropagation();
          state.p1BlockHeld2P = true;
          if (!e.repeat && p1 && actorAlive(p1.actor)) {
            if (ga.getGameAttribute("P1Stun") && !ga.getGameAttribute("P1out") && !ga.getGameAttribute("RoundOver")) {
              holdP1GuardUp(p1, Script, Engine);
              p1.actor.setXVelocity(-22);
              var curX1 = p1.actor.getX();
              if (curX1 > 48) p1.actor.setX(curX1 - 7);
            } else {
              try { Script.simulateKeyPress("action1"); } catch (err) {}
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
        else if (code === 74) { // J -> P2 Jab ("N")
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) tapControl("N");
        } else if (code === 85) { // U -> P2 Cross ("M") — intercepted so vanilla U-block never fires!
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) tapControl("M");
        } else if (code === 79) { // O -> P2 Uppercut ("Y")
          e.preventDefault(); e.stopImmediatePropagation();
          if (!e.repeat) tapControl("Y");
        } else if (code === 76) { // L -> P2 Block / Retreat ("U")
          e.preventDefault(); e.stopImmediatePropagation();
          state.p2BlockHeld2P = true;
          if (!e.repeat && p2 && actorAlive(p2.actor)) {
            if (ga.getGameAttribute("P2Stuned") && !ga.getGameAttribute("p2out") && !ga.getGameAttribute("RoundOver")) {
              holdP2GuardUp(p2, Script, Engine);
              p2.actor.setXVelocity(22);
              var curX2 = p2.actor.getX();
              if (curX2 < 470) p2.actor.setX(curX2 + 7);
            } else {
              try { Script.simulateKeyPress("U"); } catch (err) {}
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
        if (!e.repeat) performP1Kick("low", Script, Engine);
      } else if (code === 83 || code === 38) { // 'S' or Up Arrow -> High Kick
        e.preventDefault();
        if (!e.repeat) performP1Kick("high", Script, Engine);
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
      if (!installed) return;
      var ga = Engine.engine;
      var code = e.keyCode || e.which;
      var isOnlineHostUp = !!(window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "host");
      var isOnlineGuestUp = !!(window.__ONLINE_FIGHT_ACTIVE__ && window.__ONLINE_ROLE__ === "guest");
      if ((isOnlineHostUp || isOnlineGuestUp) && code === 90 && onlineLocalBlockHeld) {
        e.stopImmediatePropagation();
        onlineLocalBlockHeld = false;
        if (isOnlineHostUp) window.BSMMA_ONLINE_INJECT_P1("block", false);
        else window.BSMMA_ONLINE_INJECT_P2("block", false);
        if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput("block", false);
        return;
      }
      if (!isOnlineHostUp && !isOnlineGuestUp && code === 65 && (state.p1BlockHeld2P || (ga && ga.getGameAttribute("2player")))) { // A released -> release P1 block
        e.stopImmediatePropagation();
        state.p1BlockHeld2P = false;
        try { Script.simulateKeyRelease("action1"); } catch (err) {}
        if (state.p1Body) {
          releaseP1Guard(state.p1Body, Engine);
        }
      } else if (code === 76 && (state.p2BlockHeld2P || (ga && ga.getGameAttribute("2player")))) { // L released -> release P2 block
        e.stopImmediatePropagation();
        state.p2BlockHeld2P = false;
        try { Script.simulateKeyRelease("U"); } catch (err) {}
        if (state.p2Body) {
          releaseP2Guard(state.p2Body, Engine);
        }
      } else if (code === 85 && ga && ga.getGameAttribute("2player")) { // U released -> block vanilla U release handler
        e.stopImmediatePropagation();
      }
    }, true);

    console.log("[BIG SHOT MMA v9] Ready! Story Career Mode, 22 Bugs Patched, Buffered Kicks, Callouts & 5 Venues!");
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

  // ==================== FIGHT NOW & STORY CAREER RUNNER (1P VS CPU & 2P VERSUS) ====================
  window.startCustomFight = function (p1Char, p2Char, difficulty, venue, twoPlayer, opts) {
    opts = opts || {};
    if (window.__BSMMA_VICTORY_ROAR__) {
      try {
        window.__BSMMA_VICTORY_ROAR__.pause();
        window.__BSMMA_VICTORY_ROAR__.currentTime = 0;
      } catch (e) {}
      window.__BSMMA_VICTORY_ROAR__ = null;
    }
    if (!opts._skipTape && typeof window.showTaleOfTheTape === "function") {
      var runTape = function () {
        if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") {
          window.BSMMA_MENU.hideAllMenusForFight();
        }
        window.showTaleOfTheTape({
          p1Char: p1Char,
          p2Char: p2Char,
          difficulty: difficulty,
          venue: venue,
          twoPlayer: twoPlayer,
          opts: opts
        }, function () {
          var nextOpts = Object.assign({}, opts, { _skipTape: true });
          if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
            window.BSMMA_MENU.fadeWithAction(function () {
              window.startCustomFight(p1Char, p2Char, difficulty, venue, twoPlayer, nextOpts);
            });
          } else {
            window.startCustomFight(p1Char, p2Char, difficulty, venue, twoPlayer, nextOpts);
          }
        });
      };

      // Cinematic Fight Event Poster Intro (zooms in -> full-screen white flash -> fades into Tale of the Tape!)
      if ((opts.storyMode || opts.showEventPoster) && typeof window.showFightEventPoster === "function") {
        var sb = (window.__STORY_FIGHT_ACTIVE__ && window.__STORY_FIGHT_ACTIVE__.bout) || {};
        var openPoster = function () {
          if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") {
            window.BSMMA_MENU.hideAllMenusForFight();
          }
          var extraBoutTitle = null;
          if (opts.extraMode && opts.extraMode.boxingMode) extraBoutTitle = "CLASSIC BOXING MAIN EVENT";
          else if (opts.extraMode && opts.extraMode.kickboxingMode) extraBoutTitle = "KICKBOXING MAIN EVENT";
          else if (opts.extraMode && opts.extraMode.sparring) extraBoutTitle = "SPARRING SESSION";
          var posterItsTime = opts.itsTimeAudio || null;
          if ((!posterItsTime || posterItsTime.ended) && !window.__BSMMA_MUTED__) {
            try {
              if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.setFightSuppressed === "function") {
                window.BSMMA_MUSIC.setFightSuppressed(true);
              }
              var itSrc = (window.__FILE_ASSETS__ && window.__FILE_ASSETS__["assets/audio/its_time.mp3"])
                ? window.__FILE_ASSETS__["assets/audio/its_time.mp3"]
                : "./assets/audio/its_time.mp3";
              posterItsTime = new Audio(itSrc);
              posterItsTime.volume = 0.92;
              var itp = posterItsTime.play();
              if (itp && typeof itp.catch === "function") itp.catch(function () {});
            } catch (e) { posterItsTime = null; }
          }
          window.showFightEventPoster({
            p1Char: p1Char,
            p2Char: p2Char,
            p1Name: opts.p1NameOverride || null,
            p2Name: opts.p2NameOverride || sb.oppName || null,
            venue: venue,
            actName: sb.actName || null,
            boutTitle: sb.title || extraBoutTitle || null,
            isTitle: !!sb.isTitle,
            isGoat: !!sb.isGoat,
            isRival: !!sb.isRival,
            itsTimeAudio: posterItsTime
          }, function () {
            // Mounted right behind solid full-screen white -> white fades away smoothly to reveal Tale of the Tape!
            runTape();
          });
        };
        if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
          window.BSMMA_MENU.fadeWithAction(openPoster);
        } else {
          openPoster();
        }
        return;
      }

      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
        window.BSMMA_MENU.fadeWithAction(runTape);
      } else {
        runTape();
      }
      return;
    }
    var HX = window.__SB_HX__;
    if (!HX) return;
    if (!installed) installMod();
    var Engine    = HX["com.stencyl.Engine"];
    var Script    = HX["com.stencyl.behavior.Script"];
    var GameModel = HX["com.stencyl.models.GameModel"];
    if (!Engine || !Script) return;
    if (Engine.engine && typeof Engine.engine.unpause === "function") {
      try { Engine.engine.unpause(); } catch (e) {}
    }
    window.__FIGHT_LAUNCH_GRACE_UNTIL__ = Date.now() + 6000;
    state.osbActors = [];
    if (state.subFinishTimer) { clearTimeout(state.subFinishTimer); state.subFinishTimer = null; }
    if (window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.startRecording === "function") {
      window.BSMMA_REPLAY.startRecording();
    }

    // Sync full-bleed ambient arena backdrop behind the 16:9 fight canvas (eliminates black sidebars!)
    try {
      var ambEl = document.getElementById("fight-ambient-bg");
      if (ambEl) {
        var vId = String(venue || "ufc").toLowerCase();
        var regVs = (window.BSMMA_REGISTRY && Array.isArray(window.BSMMA_REGISTRY.venues)) ? window.BSMMA_REGISTRY.venues : [];
        var vObj = regVs.find(function (v) { return v.id === vId; });
        var bgPath = (vObj && (vObj.background || vObj.preview)) ? ("./" + (vObj.background || vObj.preview)) : "./assets/venues/venue_ufc.png";
        ambEl.style.backgroundImage = 'url("' + bgPath + '")';
      }
    } catch (e) {}

    if (!opts.storyMode) {
      window.__STORY_FIGHT_ACTIVE__ = null;
    }
    window.__GRAND_PRIX_FIGHT__ = opts.grandPrix || null;
    window.__EXTRA_MODE_FIGHT__ = opts.extraMode || null;

    var is2P = !!twoPlayer;
    var diff = Number(difficulty) || 2;
    var p2MaxHp = is2P ? 75 : ((diff === 1) ? 70 : (diff === 3 ? 90 : 80));

    var ga = Engine.engine;
    if (typeof state.savedCareerDiff !== "number" && typeof ga.gameAttributes.h.DifficultyLevel === "number") {
      state.savedCareerDiff = ga.gameAttributes.h.DifficultyLevel;
    }
    ga.gameAttributes.h.Exhibition = true;
    ga.gameAttributes.h.Career = false;
    ga.gameAttributes.h.Tutorial = false;
    ga.gameAttributes.h["2player"] = is2P;
    if (window.__SHOW_MOBILE_CONTROLS__) {
      ga.gameAttributes.h.RunningOnMobile = true;
    } else if (window.__HIDE_MOBILE_CONTROLS__) {
      ga.gameAttributes.h.RunningOnMobile = false;
    }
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
    var initAccum = 0;
    if (opts.grandPrix && typeof opts.grandPrix.p1PunchAccum === "number") initAccum = opts.grandPrix.p1PunchAccum;
    else if (opts.extraMode && typeof opts.extraMode.p1PunchAccum === "number") initAccum = opts.extraMode.p1PunchAccum;
    ga.gameAttributes.h.P1PunchAccum = Math.max(0, Math.round(initAccum));
    ga.gameAttributes.h.P2PunchAccum = 0;
    ga.gameAttributes.h.P1RoundScores = [0, 0, 0, 0, 0];
    ga.gameAttributes.h.P2RoundScores = [0, 0, 0, 0, 0];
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
    var rawP1 = Number(p1Char) || 1;
    var rawP2 = Number(p2Char) || 1;
    ga.gameAttributes.h.CustomP1Id = (rawP1 >= 100) ? rawP1 : 0;
    ga.gameAttributes.h.CustomP2Id = (rawP2 >= 100) ? rawP2 : 0;
    ga.gameAttributes.h.Player1Character = (rawP1 >= 100) ? 1 : rawP1;
    ga.gameAttributes.h.player2Character = (rawP2 >= 100) ? 1 : rawP2;
    ga.gameAttributes.h.DifficultyLevel = diff;
    if (is2P) {
      ga.gameAttributes.h.P1Power = 4;
      ga.gameAttributes.h.P2Power = 4;
    }
    ga.gameAttributes.h.SelectedVenue = VALID_VENUES[venue] ? venue : "ufc";

    var p1CfgHp = getFighterConfig(true, Engine);
    var p2CfgHp = getFighterConfig(false, Engine);
    var p1BaseHp = (typeof opts.p1MaxHp === "number" && opts.p1MaxHp >= 30)
      ? Math.round(opts.p1MaxHp)
      : ((p1CfgHp && typeof p1CfgHp.maxHp === "number" && p1CfgHp.maxHp >= 30) ? Math.round(p1CfgHp.maxHp) : 75);
    var p1StartHp = (opts.extraMode && typeof opts.extraMode.p1StartHp === "number" && opts.extraMode.p1StartHp >= 10)
      ? Math.min(p1BaseHp, Math.round(opts.extraMode.p1StartHp))
      : p1BaseHp;
    var p2StartHp = (typeof opts.p2MaxHp === "number" && opts.p2MaxHp >= 30)
      ? Math.round(opts.p2MaxHp)
      : ((p2CfgHp && typeof p2CfgHp.maxHp === "number" && p2CfgHp.maxHp >= 30) ? Math.round(p2CfgHp.maxHp) : p2MaxHp);
    ga.gameAttributes.h.P1HP = p1StartHp;
    ga.gameAttributes.h.P2HP = p2StartHp;
    ga.gameAttributes.h.P1MaxHP = p1BaseHp;
    ga.gameAttributes.h.P2MaxHP = p2StartHp;

    state.p1Kick = null;
    state.p2Kick = null;
    state.p1BufferedKick = null;
    state.p2AiBlockUntil = 0;
    state.p1BlockHeld2P = false;
    state.p2BlockHeld2P = false;
    state.lastDropKind = "punch";
    state.lastKoWasKick = false;
    state.storyFinishQueued = false;
    state.gpFinishQueued = false;
    state.extraFinishQueued = false;
    state.gpLastP1Hp = p1StartHp;
    state.p1TrailHp = p1StartHp;
    state.p2TrailHp = p2StartHp;
    state.p1ComboCount = 0;
    state.p1ComboExpires = 0;
    state.p2ComboCount = 0;
    state.p2ComboExpires = 0;
    state.p1LastBlockMs = 0;
    state.koFlashUntil = 0;
    clearKoSlowMo();
    resetFightStats();
    state.lastFightCfg = { p1Char: p1Char, p2Char: p2Char, difficulty: difficulty, venue: venue, twoPlayer: twoPlayer, opts: opts };
    state.callouts = [];
    state.activeRefCount = null;

    if (typeof window.setChampVenueHud === "function") {
      window.setChampVenueHud(false);
    }
    if (typeof window.focusGameCanvas === "function") {
      window.focusGameCanvas();
    }

    if (typeof window.showSceneCurtain === "function") {
      window.showSceneCurtain(true);
    }

    try { Script.playSound(Script.getSound(214)); } catch (e) {}

    try {
      var gm = (GameModel && GameModel.get) ? GameModel.get() : null;
      var targetScene = (gm && gm.scenes && gm.scenes.h) ? (gm.scenes.h[11] || gm.scenes.h[0]) : null;
      if (targetScene) {
        var sceneId = targetScene.getID();
        var fadeOut = Script.createFadeOut(0.04, 0);
        var fadeIn  = Script.createFadeIn(0.04, 0);
        Script.switchScene(sceneId, fadeOut, fadeIn);
      }
    } catch (e) {
      console.error("Error switching to fight scene:", e);
      if (typeof window.hideSceneCurtain === "function") window.hideSceneCurtain(0);
    }
  };

  // ==================== STORY CAREER TUTORIAL LAUNCHER ====================
  window.startTutorialScene = function (fighterId) {
    var HX = window.__SB_HX__;
    if (!HX) return;
    if (!installed) installMod();
    var Engine    = HX["com.stencyl.Engine"];
    var Script    = HX["com.stencyl.behavior.Script"];
    var GameModel = HX["com.stencyl.models.GameModel"];
    if (!Engine || !Script) return;
    if (Engine.engine && typeof Engine.engine.unpause === "function") {
      try { Engine.engine.unpause(); } catch (e) {}
    }
    window.__FIGHT_LAUNCH_GRACE_UNTIL__ = Date.now() + 6000;
    state.osbActors = [];
    if (state.subFinishTimer) { clearTimeout(state.subFinishTimer); state.subFinishTimer = null; }
    if (window.BSMMA_REPLAY && typeof window.BSMMA_REPLAY.startRecording === "function") {
      window.BSMMA_REPLAY.startRecording();
    }

    var ga = Engine.engine;
    var rawP1 = Number(fighterId) || 1;
    state.tutorialFromStory = true;
    window.__STORY_FIGHT_ACTIVE__ = null;
    ga.gameAttributes.h.Exhibition = false;
    ga.gameAttributes.h["2player"] = false;
    ga.gameAttributes.h.CustomP1Id = (rawP1 >= 100) ? rawP1 : 0;
    ga.gameAttributes.h.CustomP2Id = 0;
    ga.gameAttributes.h.Player1Character = (rawP1 >= 100) ? 1 : rawP1;
    ga.gameAttributes.h.SelectedVenue = "streetbeefs";
    ga.gameAttributes.h.P1HP = 75;
    ga.gameAttributes.h.P2HP = 75;
    ga.gameAttributes.h.P1MaxHP = 75;
    ga.gameAttributes.h.P2MaxHP = 75;
    ga.gameAttributes.h.P1out = false;
    ga.gameAttributes.h.p2out = false;
    ga.gameAttributes.h.fightOver = false;
    ga.gameAttributes.h.RoundOver = false;

    state.p1Kick = null;
    state.p2Kick = null;
    state.p1BufferedKick = null;
    state.callouts = [];

    var runTut = function () {
      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") {
        window.BSMMA_MENU.hideAllMenusForFight();
      }
      if (typeof window.focusGameCanvas === "function") {
        window.focusGameCanvas();
      }
      try { Script.playSound(Script.getSound(214)); } catch (e) {}
      try {
        var gm = (GameModel && GameModel.get) ? GameModel.get() : null;
        var tutScene = (gm && gm.scenes && gm.scenes.h) ? gm.scenes.h[8] : null;
        if (tutScene) {
          Script.switchScene(tutScene.getID(), Script.createFadeOut(0.1, 0), Script.createFadeIn(0.1, 0));
        }
      } catch (e) {
        console.error("Error switching to tutorial scene:", e);
      }
    };
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(runTut);
    } else {
      runTut();
    }
  };

  // Expose mobile kick trigger (supports 1P AND Online Host/Guest!)
  window.performMobileKick = function (kind) {
    var HX = window.__SB_HX__;
    var Script = HX ? HX["com.stencyl.behavior.Script"] : null;
    var Engine = HX ? HX["com.stencyl.Engine"] : null;
    if (!Script || !Engine) return;
    if (window.__ONLINE_FIGHT_ACTIVE__) {
      var act = (kind === "high") ? "high_kick" : "low_kick";
      if (window.__ONLINE_ROLE__ === "guest") {
        if (typeof window.BSMMA_ONLINE_INJECT_P2 === "function") window.BSMMA_ONLINE_INJECT_P2(act, true);
      } else {
        if (typeof window.BSMMA_ONLINE_INJECT_P1 === "function") window.BSMMA_ONLINE_INJECT_P1(act, true);
      }
      if (window.BSMMA_ONLINE) window.BSMMA_ONLINE.sendOnlineInput(act, true);
      return;
    }
    performP1Kick(kind, Script, Engine);
  };

  // Sync on-screen mobile kick buttons frame-for-frame with native CROSS & JAB mobile buttons!
  var lastMobileKickShow = null;
  window.syncMobileKickControls = function (force) {
    var el = document.getElementById("mobile-kick-container");
    if (!el) return;
    var HX = window.__SB_HX__;
    var Script = HX ? HX["com.stencyl.behavior.Script"] : null;
    var Engine = HX ? HX["com.stencyl.Engine"] : null;
    var ga = Engine ? Engine.engine : null;

    var isFight = !!(Script && isFightScene(Script));
    var is2P = !!(ga && ga.getGameAttribute("2player"));
    var roundOver = !!(ga && ga.getGameAttribute("RoundOver"));
    var isPaused = !!(ga && typeof ga.isPaused === "function" && ga.isPaused());
    var modalOpen = !!(window.__FIGHT_NOW_OPEN__ || window.__STORY_CAREER_OPEN__ || window.__CHAMP_VENUE_OPEN__ || window.__GRAND_PRIX_OPEN__ || window.__MODES_HUB_OPEN__ || window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__CAF_STUDIO_OPEN__);

    // Match native CROSS / JAB buttons 1:1: stay visible during knockdown fall until the Ref Count
    // screen (ActorType 94) actually appears, and hide on post-fight Continue (ActorType 42) or pause!
    var refScreenUp = isFight && !!getFirstActor(Script, 94);
    var continueUp = isFight && !!getFirstActor(Script, 42);
    var inBoxingMode = !!(window.__EXTRA_MODE_FIGHT__ && window.__EXTRA_MODE_FIGHT__.boxingMode);

    var isTouch = !window.__HIDE_MOBILE_CONTROLS__ && (
                  ("ontouchstart" in window) ||
                  (navigator.maxTouchPoints > 0) ||
                  (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
                  (ga && !!ga.getGameAttribute("RunningOnMobile")) ||
                  !!window.__SHOW_MOBILE_CONTROLS__);

    // Stay visible on Pause just like native BLOCK / UPPERCUT / CROSS / JAB buttons!
    // Also show in Online Mode on mobile/tablet so players on phones can throw kicks!
    var inGrappleActive = !!(window.BSMMA_GRAPPLING && window.BSMMA_GRAPPLING.isGrapplingActive());
    var show = !modalOpen && !inBoxingMode && !inGrappleActive && isFight && (!is2P || !!window.__ONLINE_FIGHT_ACTIVE__) && !roundOver && !refScreenUp && !continueUp && (force !== undefined ? !!force : isTouch);
    var fadeA = show ? getStencylFadeAlpha(Engine) : 0;
    if (show !== lastMobileKickShow) {
      lastMobileKickShow = show;
      el.style.display = show ? "block" : "none";
    }
    if (show) {
      el.style.opacity = fadeA.toFixed(3);
      el.style.pointerEvents = fadeA > 0.85 ? "auto" : "none";
    }
  };

  // Smooth Black Scene Transition Curtain (completely eliminates Main Menu flash & lingering MODES button!)
  var curtainSafetyTimer = null;
  var curtainHideTimer = null;
  window.showSceneCurtain = function (instant) {
    window.__SCENE_TRANSITIONING__ = true;
    var btn = document.getElementById("main-gp-btn");
    if (btn) btn.style.display = "none";
    var c = document.getElementById("mma-scene-curtain");
    if (c) {
      if (curtainHideTimer) { clearTimeout(curtainHideTimer); curtainHideTimer = null; }
      if (instant) {
        c.classList.add("instant");
        c.classList.add("active");
        void c.offsetWidth;
        c.classList.remove("instant");
      } else {
        c.classList.remove("instant");
        c.classList.add("active");
      }
    }
    if (curtainSafetyTimer) clearTimeout(curtainSafetyTimer);
    curtainSafetyTimer = setTimeout(function () {
      window.hideSceneCurtain(0);
    }, 1800);
  };
  window.hideSceneCurtain = function (delayMs) {
    if (curtainSafetyTimer) { clearTimeout(curtainSafetyTimer); curtainSafetyTimer = null; }
    if (curtainHideTimer) { clearTimeout(curtainHideTimer); curtainHideTimer = null; }
    var doHide = function () {
      var c = document.getElementById("mma-scene-curtain");
      if (c) c.classList.remove("active");
      setTimeout(function () {
        window.__SCENE_TRANSITIONING__ = false;
        if (typeof window.syncGrandPrixMainMenuButton === "function") {
          window.syncGrandPrixMainMenuButton();
        }
      }, 220);
    };
    if (delayMs && delayMs > 0) {
      curtainHideTimer = setTimeout(doHide, delayMs);
    } else {
      doHide();
    }
  };

  window.syncGrandPrixMainMenuButton = function () {
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.syncMainMenu === "function") {
      window.BSMMA_MENU.syncMainMenu();
    }
  };
  window.resetGrandPrixButton = function () {};
  window.selectGrandPrixMenuHover = function () {};
})();
