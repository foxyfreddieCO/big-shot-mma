/*
 * BIG SHOT MMA — IN-GAME CREATE-A-FIGHTER (CAF) ENGINE & STUDIO
 * - Uses pure-white & grayscale-shaded base limb templates (assets/caf_base_bundle.js / assets/caf_base/)
 *   so every limb tints cleanly to ANY skin tone, shorts, stripe, glove, hair & beard color
 *   with ZERO CORS tainting (works identically on file://, localhost, and Vercel!)
 * - 100% Native Big Shot Arcade UI (bitmap pixel fonts, .bsb-screen, .bsb-panel, .bsb-btn, .bsb-arrow-btn)
 * - Zero edits to any existing game sprites or .pak assets.
 */
(function () {
  "use strict";

  var CAF_STORAGE_KEY = "bsmma_caf_roster_v1";
  var CAF_ID_BASE = 901;
  var MAX_CAFS = 6;
  var BASE_DIR = "./assets/caf_base/";

  var PART_SPECS = [
    { key: "head",                w: 160, h: 142, layers: ["skin", "detail"],               isHead: true },
    { key: "torso",               w: 100, h: 150, layers: ["skin", "shorts", "trim", "detail"] },
    { key: "torso_ko",            w: 100, h: 150, layers: ["skin", "shorts", "trim", "detail"] },
    { key: "front_upper_arm",     w: 120, h: 61,  layers: ["skin", "detail"] },
    { key: "front_forearm",       w: 79,  h: 29,  layers: ["skin", "glove", "trim", "detail"] },
    { key: "front_forearm_punch", w: 79,  h: 29,  layers: ["skin", "glove", "trim", "detail"] },
    { key: "back_upper_arm",      w: 120, h: 66,  layers: ["skin", "detail"] },
    { key: "back_forearm",        w: 79,  h: 29,  layers: ["skin", "glove", "trim", "detail"] },
    { key: "front_thigh",         w: 30,  h: 45,  layers: ["skin", "detail"] },
    { key: "front_shin",          w: 40,  h: 61,  layers: ["skin", "detail"] },
    { key: "back_thigh",          w: 30,  h: 45,  layers: ["skin", "detail"] },
    { key: "back_shin",           w: 40,  h: 61,  layers: ["skin", "detail"] }
  ];

  var HAIR_STYLES = [
    { id: "bald",     label: "BALD" },
    { id: "buzz",     label: "BUZZ FADE" },
    { id: "mohawk",   label: "MOHAWK" },
    { id: "spiky",    label: "SPIKY" },
    { id: "afro",     label: "AFRO" },
    { id: "slick",    label: "SLICK BACK" },
    { id: "headband", label: "HEADBAND" }
  ];

  var BEARD_STYLES = [
    { id: "none",    label: "CLEAN SHAVEN" },
    { id: "goatee",  label: "GOATEE" },
    { id: "stubble", label: "STUBBLE" },
    { id: "full",    label: "FULL BEARD" }
  ];

  var ARCHETYPES = [
    { id: "ko_artist",        label: "KO ARTIST",       color: "#ff4b64", desc: "+18% POWER PUNCHES" },
    { id: "kickboxer",        label: "KICKBOXER",       color: "#38bdf8", desc: "20% FASTER +15% KICKS" },
    { id: "iron_chin",        label: "IRON CHIN",       color: "#ffc92b", desc: "+2 CHIN & 2X ADRENALINE" },
    { id: "counter_striker",  label: "COUNTER STRIKER", color: "#3ee87a", desc: "DEADLY BLOCK COUNTERS" },
    { id: "pressure_brawler", label: "BRAWLER",         color: "#f97316", desc: "RELENTLESS 2-HIT COMBOS" }
  ];

  var SKIN_SWATCHES   = ["#fce0c8", "#f4b98d", "#e39f72", "#c98556", "#a86644", "#8a4d34", "#663724", "#45261a"];
  var SHORTS_SWATCHES = ["#1d2330", "#dc143c", "#1d4ed8", "#16a34a", "#eab308", "#9333ea", "#ea580c", "#e5e7eb"];
  var TRIM_SWATCHES   = ["#facc15", "#ffffff", "#ef4444", "#38bdf8", "#22c55e", "#f97316", "#ec4899", "#111827"];
  var GLOVE_SWATCHES  = ["#222733", "#dc143c", "#2563eb", "#eab308", "#f8fafc", "#16a34a", "#a855f7", "#ea580c"];
  var HAIR_SWATCHES   = ["#1c1c20", "#452815", "#8c5228", "#d9a441", "#e5e7eb", "#b91c1c", "#2563eb", "#22c55e"];

  var baseImgCache = Object.create(null);
  var baseReadyPromise = null;
  var compiledCache = Object.create(null);

  function parseHex(hex) {
    var h = String(hex || "#ffffff").replace("#", "").trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [255, 255, 255];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // Load from inline data-URI bundle FIRST so HTML5 canvas NEVER taints on file:// or HTTP!
  function loadBaseFile(fileName) {
    if (baseImgCache[fileName]) return Promise.resolve(baseImgCache[fileName]);
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { baseImgCache[fileName] = im; resolve(im); };
      im.onerror = function () { resolve(null); };
      var bundle = window.__CAF_BASE_URIS__;
      if (bundle && bundle[fileName]) {
        im.src = bundle[fileName];
      } else {
        im.src = BASE_DIR + fileName + "?v=" + (window.__ASSET_VER__ || "30");
      }
    });
  }

  function ensureBaseLoaded() {
    if (baseReadyPromise) return baseReadyPromise;
    var files = ["portrait_bg.png", "portrait_frame.png"];
    PART_SPECS.forEach(function (p) {
      p.layers.forEach(function (l) { files.push(p.key + "_" + l + ".png"); });
    });
    HAIR_STYLES.forEach(function (h) { files.push("hair_" + h.id + ".png"); });
    BEARD_STYLES.forEach(function (b) { files.push("beard_" + b.id + ".png"); });
    baseReadyPromise = Promise.all(files.map(loadBaseFile)).then(function () { return true; });
    return baseReadyPromise;
  }

  // Pixel-exact multiply tint of a pure-white/grayscale-shaded PNG onto target canvas context!
  function drawTintedLayer(ctx, img, hex, w, h) {
    if (!img) return;
    var rgb = parseHex(hex);
    var tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    var tctx = tmp.getContext("2d");
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(img, 0, 0, w, h);
    try {
      var id = tctx.getImageData(0, 0, w, h);
      var d = id.data;
      var tr = rgb[0], tg = rgb[1], tb = rgb[2];
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 10) continue;
        var lum = d[i];
        if (lum < 34) {
          d[i]     = Math.round((lum / 255) * tr * 0.45);
          d[i + 1] = Math.round((lum / 255) * tg * 0.45);
          d[i + 2] = Math.round((lum / 255) * tb * 0.45);
        } else {
          d[i]     = Math.min(255, Math.round((lum / 255) * tr));
          d[i + 1] = Math.min(255, Math.round((lum / 255) * tg));
          d[i + 2] = Math.min(255, Math.round((lum / 255) * tb));
        }
      }
      tctx.putImageData(id, 0, 0);
    } catch (e) {
      // Fallback multiply composite if canvas ever cannot read pixels
      tctx.globalCompositeOperation = "multiply";
      tctx.fillStyle = hex || "#ffffff";
      tctx.fillRect(0, 0, w, h);
      tctx.globalCompositeOperation = "destination-in";
      tctx.drawImage(img, 0, 0, w, h);
    }
    ctx.drawImage(tmp, 0, 0);
  }

  function flipCanvasHorizontal(src) {
    var c = document.createElement("canvas");
    c.width = src.width;
    c.height = src.height;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.translate(src.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(src, 0, 0);
    return c;
  }

  function buildPartCanvas(spec, cfg) {
    var c = document.createElement("canvas");
    c.width = spec.w;
    c.height = spec.h;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    var getL = function (name) { return baseImgCache[spec.key + "_" + name + ".png"]; };
    drawTintedLayer(ctx, getL("skin"), cfg.skinHex, spec.w, spec.h);
    if (spec.layers.indexOf("shorts") !== -1) {
      drawTintedLayer(ctx, getL("shorts"), cfg.shortsHex, spec.w, spec.h);
    }
    if (spec.layers.indexOf("glove") !== -1) {
      drawTintedLayer(ctx, getL("glove"), cfg.gloveHex, spec.w, spec.h);
    }
    if (spec.layers.indexOf("trim") !== -1) {
      drawTintedLayer(ctx, getL("trim"), cfg.trimHex, spec.w, spec.h);
    }
    var det = getL("detail");
    if (det) ctx.drawImage(det, 0, 0, spec.w, spec.h);

    if (spec.isHead) {
      if (cfg.beardStyle && cfg.beardStyle !== "none") {
        drawTintedLayer(ctx, baseImgCache["beard_" + cfg.beardStyle + ".png"], cfg.hairHex, spec.w, spec.h);
      }
      if (cfg.hairStyle && cfg.hairStyle !== "bald") {
        drawTintedLayer(
          ctx,
          baseImgCache["hair_" + cfg.hairStyle + ".png"],
          cfg.hairStyle === "headband" ? cfg.trimHex : cfg.hairHex,
          spec.w,
          spec.h
        );
      }
    }
    return c;
  }

  // Crisp 88x86 1:1 native Big Shot arcade portrait using official starburst BG & white border frame!
  function buildPortraitDataUrl(parts) {
    var c = document.createElement("canvas");
    c.width = 88;
    c.height = 86;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    var bgImg = baseImgCache["portrait_bg.png"];
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, 88, 86);
    } else {
      ctx.fillStyle = "#1a4282";
      ctx.fillRect(0, 0, 88, 86);
    }

    // 1:1 native pixel bust placement matching official Big Shot portraits (p1_13.png) identically!
    var tx = -19;
    var ty = 23;
    if (parts.torso) {
      ctx.drawImage(parts.torso, tx, ty);
    }
    if (parts.head) {
      ctx.drawImage(parts.head, 0, 0, 80, 71, tx + 21, ty - 34, 80, 71);
    }
    if (parts.front_upper_arm) {
      // Unrotated 1:1 shoulder/bicep alignment (tx + 43 - 57 = tx - 14, ty + 33 - 12 = ty + 21)
      ctx.drawImage(parts.front_upper_arm, tx - 14, ty + 21);
    }

    var frmImg = baseImgCache["portrait_frame.png"];
    if (frmImg) {
      ctx.drawImage(frmImg, 0, 0, 88, 86);
    }
    return c.toDataURL("image/png");
  }

  // Assemble crisp 1:1 160x210 full-body standing pixel preview (zero fractional stretch, seamlessly joined legs!)
  function drawFullPreview(canvas, parts) {
    if (!canvas) return;
    if (canvas.width !== 160 || canvas.height !== 210) {
      canvas.width = 160;
      canvas.height = 210;
    }
    var g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 160, 210);

    var tx = 30;
    var ty = 36;

    function drawRot(part, px, py, ax, ay, deg) {
      if (!part) return;
      g.save();
      g.translate(px, py);
      g.rotate(deg * Math.PI / 180);
      g.drawImage(part, -ax, -ay);
      g.restore();
    }

    // Ground contact shadow
    g.fillStyle = "rgba(0, 0, 0, 0.42)";
    g.beginPath();
    g.ellipse(80, 200, 42, 6, 0, 0, Math.PI * 2);
    g.fill();

    // 1. Unrotated legs cleanly joined at Stencyl hip & knee sockets (zero jagged rotation artifacts!)
    if (parts.back_thigh)  g.drawImage(parts.back_thigh,  tx + 46, ty + 78);
    if (parts.back_shin)   g.drawImage(parts.back_shin,   tx + 48, ty + 104);
    if (parts.front_thigh) g.drawImage(parts.front_thigh, tx + 28, ty + 78);
    if (parts.front_shin)  g.drawImage(parts.front_shin,  tx + 18, ty + 104);

    // 2. Back arm in high guard
    drawRot(parts.back_upper_arm, tx + 66, ty + 32, 56, 12, -16);
    drawRot(parts.back_forearm,   tx + 76, ty + 70, 15, 14, -56);

    // 3. Torso + Fight Shorts (overlaps top of thighs cleanly)
    if (parts.torso) g.drawImage(parts.torso, tx, ty);

    // 4. Head (Frame 0: clean 80x71 top-left cell)
    if (parts.head) g.drawImage(parts.head, 0, 0, 80, 71, tx + 21, ty - 34, 80, 71);

    // 5. Front arm (0-deg crisp shoulder + angled forearm to chin guard)
    if (parts.front_upper_arm) g.drawImage(parts.front_upper_arm, tx - 14, ty + 21);
    drawRot(parts.front_forearm, tx + 41, ty + 74, 15, 14, -38);
  }

  function cafSignature(cfg) {
    return JSON.stringify([
      cfg.skinHex, cfg.shortsHex, cfg.trimHex, cfg.gloveHex,
      cfg.hairStyle, cfg.hairHex, cfg.beardStyle
    ]);
  }

  function compileCaf(cfg) {
    return ensureBaseLoaded().then(function () {
      var sig = cafSignature(cfg);
      if (compiledCache[cfg.id] && compiledCache[cfg.id].sig === sig) {
        return compiledCache[cfg.id];
      }
      var p1Canvases = {};
      var p1Assets = {};
      var p2Assets = {};
      PART_SPECS.forEach(function (spec) {
        var c1 = buildPartCanvas(spec, cfg);
        p1Canvases[spec.key] = c1;
        p1Assets[spec.key] = c1.toDataURL("image/png");
        if (spec.isHead) {
          var h2 = document.createElement("canvas");
          h2.width = spec.w; h2.height = spec.h;
          var hctx = h2.getContext("2d");
          hctx.imageSmoothingEnabled = false;
          var cw = spec.w / 2, ch = spec.h / 2;
          for (var ry = 0; ry < 2; ry++) {
            for (var rx = 0; rx < 2; rx++) {
              hctx.save();
              hctx.translate(rx * cw + cw, ry * ch);
              hctx.scale(-1, 1);
              hctx.drawImage(c1, rx * cw, ry * ch, cw, ch, 0, 0, cw, ch);
              hctx.restore();
            }
          }
          p2Assets[spec.key] = h2.toDataURL("image/png");
        } else {
          p2Assets[spec.key] = flipCanvasHorizontal(c1).toDataURL("image/png");
        }
      });
      var portraitUrl = buildPortraitDataUrl(p1Canvases);
      p1Assets.portrait = portraitUrl;
      p2Assets.portrait = portraitUrl;

      var entry = { sig: sig, canvases: p1Canvases, assets: p1Assets, p2_assets: p2Assets, portrait: portraitUrl };
      compiledCache[cfg.id] = entry;
      return entry;
    });
  }

  function loadCafList() {
    try {
      var raw = window.localStorage && window.localStorage.getItem(CAF_STORAGE_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function saveCafList(list) {
    try {
      if (window.localStorage) window.localStorage.setItem(CAF_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function defaultCaf(nextId) {
    return {
      id: nextId || CAF_ID_BASE,
      name: "CUSTOM FIGHTER",
      archetype: "pressure_brawler",
      skinHex: "#e39f72",
      shortsHex: "#dc143c",
      trimHex: "#facc15",
      gloveHex: "#222733",
      hairStyle: "mohawk",
      hairHex: "#1c1c20",
      beardStyle: "goatee",
      points: { hp: 3, power: 3, chin: 3, speed: 3 }
    };
  }

  function cafToCustomEntry(cfg, compiled) {
    var pts = cfg.points || { hp: 3, power: 3, chin: 3, speed: 3 };
    return {
      id: Number(cfg.id),
      isCAF: true,
      name: String(cfg.name || "CUSTOM FIGHTER").toUpperCase(),
      archetype: cfg.archetype || "pressure_brawler",
      maxHp: 64 + (pts.hp || 3) * 5,
      power: Number((0.86 + (pts.power || 3) * 0.09).toFixed(2)),
      chin: Math.max(2, Math.min(9, 2 + (pts.chin || 3))),
      speed: Math.max(2, Math.min(9, 2 + (pts.speed || 3))),
      kickChance: cfg.archetype === "kickboxer" ? 72 : 45,
      aggressive: (cfg.archetype === "pressure_brawler" || cfg.archetype === "ko_artist"),
      skinHex: cfg.skinHex,
      shortsHex: cfg.shortsHex,
      trimHex: cfg.trimHex,
      assets: compiled.assets,
      p2_assets: compiled.p2_assets
    };
  }

  function syncAllCafsToGame() {
    var list = loadCafList();
    if (!window.__CUSTOM_FIGHTERS__) {
      window.__CUSTOM_FIGHTERS__ = { overrides: { p1: {}, p2: {} }, custom: [] };
    }
    if (!Array.isArray(window.__CUSTOM_FIGHTERS__.custom)) {
      window.__CUSTOM_FIGHTERS__.custom = [];
    }
    var nonCaf = window.__CUSTOM_FIGHTERS__.custom.filter(function (c) {
      return !c.isCAF && Number(c.id) < CAF_ID_BASE;
    });
    if (!list.length) {
      window.__CUSTOM_FIGHTERS__.custom = nonCaf;
      if (typeof window.refreshFightNowRosters === "function") window.refreshFightNowRosters();
      return Promise.resolve([]);
    }
    return Promise.all(list.map(function (cfg) {
      return compileCaf(cfg).then(function (comp) { return cafToCustomEntry(cfg, comp); });
    })).then(function (entries) {
      window.__CUSTOM_FIGHTERS__.custom = nonCaf.concat(entries);
      if (typeof window.clearTotFreezeCache === "function") {
        list.forEach(function (cfg) { window.clearTotFreezeCache(cfg.id); });
      }
      if (typeof window.refreshFightNowRosters === "function") {
        window.refreshFightNowRosters();
      }
      return entries;
    }).catch(function (err) {
      console.error("[CAF] Sync failed:", err);
      return [];
    });
  }

  // ==================== 100% NATIVE ARCADE CREATE-A-FIGHTER STUDIO ====================
  var studioCallback = null;
  var editingCaf = null;
  var activeTab = "look"; // look | stats
  var previewCanvas = null;

  function escAttr(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Native Big Shot Bitmap Pixel Font helper (1:1 identical to Career Mode & Extra Modes!)
  function pxSpan(text, fontId, scale, color, maxW, align) {
    var fid = fontId || "80";
    var sc = Number(scale) || 0.56;
    var attrs = 'class="px-txt" data-font="' + fid + '" data-scale="' + sc.toFixed(2) + '" data-text="' + escAttr(String(text || "").toUpperCase()) + '"';
    if (color) attrs += ' data-color="' + escAttr(color) + '"';
    if (maxW) attrs += ' data-maxw="' + Math.round(maxW) + '"';
    if (align) attrs += ' data-align="' + escAttr(align) + '"';
    return "<span " + attrs + "></span>";
  }

  function hydrate(root) {
    if (typeof window.hydratePixelTexts === "function") {
      window.hydratePixelTexts(root);
    }
  }

  function playUiSound() {
    try {
      var HX = window.__SB_HX__;
      var Script = HX && HX["com.stencyl.behavior.Script"];
      if (Script) Script.playSound(Script.getSound(214));
    } catch (e) {}
  }

  function ensureModal() {
    var m = document.getElementById("caf-studio-modal");
    if (m) return m;
    m = document.createElement("div");
    m.id = "caf-studio-modal";
    m.className = "caf-overlay";
    m.style.display = "none";
    document.body.appendChild(m);
    return m;
  }

  function renderLivePreview() {
    if (!previewCanvas || !editingCaf) return;
    ensureBaseLoaded().then(function () {
      var parts = {};
      PART_SPECS.forEach(function (sp) { parts[sp.key] = buildPartCanvas(sp, editingCaf); });
      drawFullPreview(previewCanvas, parts);
    });
  }

  function renderStudio() {
    var modal = ensureModal();
    var list = loadCafList();
    var cfg = editingCaf;
    var pts = cfg.points || { hp: 3, power: 3, chin: 3, speed: 3 };
    var usedPts = (pts.hp || 1) + (pts.power || 1) + (pts.chin || 1) + (pts.speed || 1);
    var maxTotalPts = 14;
    var remPts = Math.max(0, maxTotalPts - usedPts);
    var curArch = ARCHETYPES.find(function (a) { return a.id === cfg.archetype; }) || ARCHETYPES[0];
    var hairIdx = Math.max(0, HAIR_STYLES.findIndex(function (h) { return h.id === cfg.hairStyle; }));
    var beardIdx = Math.max(0, BEARD_STYLES.findIndex(function (b) { return b.id === cfg.beardStyle; }));
    var isExisting = list.some(function (c) { return Number(c.id) === Number(cfg.id); });

    function swatchRow(label, field, swatches) {
      var cur = String(cfg[field] || "#ffffff").toLowerCase();
      return (
        '<div class="caf-row">' +
          '<div class="caf-row-head">' + pxSpan(label, "80", 0.50, "#ffea52") + '</div>' +
          '<div class="caf-swatches">' +
            swatches.map(function (hex) {
              var act = hex.toLowerCase() === cur ? " active" : "";
              return '<button type="button" class="caf-swatch' + act + '" data-field="' + field + '" data-val="' + hex + '" style="background:' + hex + ';"></button>';
            }).join("") +
            '<label class="caf-picker-wrap" title="Pick ANY custom color">' +
              '<input type="color" class="caf-color-input" data-field="' + field + '" value="' + escAttr(cur) + '" />' +
              pxSpan("ANY", "80", 0.42, "#ffea52") +
            '</label>' +
          '</div>' +
        '</div>'
      );
    }

    var slotsHtml = list.map(function (c) {
      var act = Number(c.id) === Number(cfg.id);
      return '<button type="button" class="career-v-pill' + (act ? ' active' : '') + '" data-loadcaf="' + c.id + '">' +
        pxSpan(c.name, "80", 0.42, act ? "#000000" : "#dbe7ff") +
      '</button>';
    }).join("") + (list.length < MAX_CAFS
      ? '<button type="button" class="career-v-pill" id="caf-new-slot" style="border-color:#4ade80;">' + pxSpan("+ NEW SLOT", "80", 0.42, "#4ade80") + '</button>'
      : '');

    var rightContentHtml = "";
    if (activeTab === "look") {
      rightContentHtml =
        '<div class="caf-look-grid">' +
          swatchRow("SKIN TONE (ANY COLOR)", "skinHex", SKIN_SWATCHES) +
          swatchRow("FIGHT SHORTS", "shortsHex", SHORTS_SWATCHES) +
          swatchRow("SHORTS STRIPE / TRIM", "trimHex", TRIM_SWATCHES) +
          swatchRow("4OZ MMA GLOVES", "gloveHex", GLOVE_SWATCHES) +
          '<div class="caf-dual-pickers">' +
            '<div class="caf-cycle-box">' +
              pxSpan("HAIRSTYLE", "80", 0.48, "#ffea52") +
              '<div class="caf-cycle-ctrl">' +
                '<button type="button" id="caf-hair-prev" class="bsb-arrow-btn left"><img class="px-img" src="./assets/ui_arrow_left.png" alt="Prev"></button>' +
                '<div class="caf-cycle-val">' + pxSpan(HAIR_STYLES[hairIdx].label, "80", 0.48, "#ffffff") + '</div>' +
                '<button type="button" id="caf-hair-next" class="bsb-arrow-btn right"><img class="px-img" src="./assets/ui_arrow_left.png" alt="Next"></button>' +
              '</div>' +
            '</div>' +
            '<div class="caf-cycle-box">' +
              pxSpan("FACIAL HAIR", "80", 0.48, "#ffea52") +
              '<div class="caf-cycle-ctrl">' +
                '<button type="button" id="caf-beard-prev" class="bsb-arrow-btn left"><img class="px-img" src="./assets/ui_arrow_left.png" alt="Prev"></button>' +
                '<div class="caf-cycle-val">' + pxSpan(BEARD_STYLES[beardIdx].label, "80", 0.48, "#ffffff") + '</div>' +
                '<button type="button" id="caf-beard-next" class="bsb-arrow-btn right"><img class="px-img" src="./assets/ui_arrow_left.png" alt="Next"></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          swatchRow("HAIR & BEARD COLOR", "hairHex", HAIR_SWATCHES) +
        '</div>';
    } else {
      var archCardsHtml = ARCHETYPES.map(function (a) {
        var act = a.id === cfg.archetype;
        return (
          '<button type="button" class="career-bg-opt caf-arch-opt' + (act ? ' active' : '') + '" data-field="archetype" data-val="' + a.id + '">' +
            pxSpan(a.label, "80", 0.50, act ? "#ffea52" : a.color) +
            pxSpan(a.desc, "80", 0.40, act ? "#4ade80" : "#9eb7de") +
          '</button>'
        );
      }).join("");

      var statSpecs = [
        { key: "hp",    label: "HEALTH", color: "#22c55e", val: pts.hp,    disp: (64 + pts.hp * 5) + " HP" },
        { key: "power", label: "POWER",  color: "#ff1e42", val: pts.power, disp: Math.round((0.86 + pts.power * 0.09) * 100) + "%" },
        { key: "chin",  label: "CHIN",   color: "#38bdf8", val: pts.chin,  disp: (2 + pts.chin) + "/10" },
        { key: "speed", label: "SPEED",  color: "#f5b82e", val: pts.speed, disp: (2 + pts.speed) + "/10" }
      ];
      var statsHtml = statSpecs.map(function (s) {
        var pips = "";
        for (var i = 1; i <= 6; i++) {
          pips += '<span class="drill-pip' + (i <= s.val ? ' on' : '') + '" style="' + (i <= s.val ? 'background:' + s.color + ';' : '') + '"></span>';
        }
        return (
          '<div class="caf-stat-row">' +
            '<div class="caf-stat-lbl">' + pxSpan(s.label, "80", 0.48, "#ffffff") + '</div>' +
            '<button type="button" class="bsb-btn blue-btn caf-stat-btn" data-stat="' + s.key + '" data-delta="-1" ' + (s.val <= 1 ? 'disabled' : '') + '>' + pxSpan("-", "80", 0.56) + '</button>' +
            '<div class="drill-pips caf-pips">' + pips + '</div>' +
            '<button type="button" class="bsb-btn blue-btn caf-stat-btn" data-stat="' + s.key + '" data-delta="1" ' + (s.val >= 6 || remPts <= 0 ? 'disabled' : '') + '>' + pxSpan("+", "80", 0.56) + '</button>' +
            '<div class="caf-stat-val">' + pxSpan(s.disp, "80", 0.46, "#ffea52") + '</div>' +
          '</div>'
        );
      }).join("");

      rightContentHtml =
        '<div class="caf-style-grid">' +
          '<div class="caf-row-head">' + pxSpan("FIGHTING STYLE ARCHETYPE", "80", 0.52, "#ffea52") + '</div>' +
          '<div class="caf-arch-grid">' + archCardsHtml + '</div>' +
          '<div class="caf-row-head" style="display:flex;justify-content:space-between;margin-top:4px;">' +
            pxSpan("FIGHTER ATTRIBUTES", "80", 0.52, "#ffea52") +
            pxSpan(remPts + " PTS LEFT", "80", 0.50, remPts > 0 ? "#4ade80" : "#9eb7de") +
          '</div>' +
          '<div class="caf-stats-list">' + statsHtml + '</div>' +
        '</div>';
    }

    modal.innerHTML =
      '<div class="bsb-screen caf-screen">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' + pxSpan("CREATE A FIGHTER", "140", 0.27) + '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<button type="button" id="caf-tab-look" class="bsb-btn ' + (activeTab === "look" ? "gold-btn" : "blue-btn") + '" style="min-height:32px;padding:4px 12px;">' + pxSpan("APPEARANCE", "80", 0.52) + '</button>' +
            '<button type="button" id="caf-tab-stats" class="bsb-btn ' + (activeTab === "stats" ? "gold-btn" : "blue-btn") + '" style="min-height:32px;padding:4px 12px;">' + pxSpan("STYLE & STATS", "80", 0.52) + '</button>' +
            '<button type="button" id="caf-close-btn" class="bsb-btn blue-btn" style="min-height:32px;padding:4px 12px;">' + pxSpan("BACK", "80", 0.58) + '</button>' +
          '</div>' +
        '</div>' +

        (slotsHtml ? '<div class="caf-slots-bar">' + slotsHtml + '</div>' : '') +

        '<div class="caf-body">' +
          '<div class="bsb-panel caf-preview-col">' +
            '<div class="caf-stage-box">' +
              '<canvas id="caf-preview-canvas" width="160" height="210"></canvas>' +
            '</div>' +
            '<div class="caf-preview-meta">' +
              pxSpan(curArch.label, "80", 0.46, curArch.color) +
            '</div>' +
            '<input id="caf-name-in" class="career-name-input caf-name-in" type="text" maxlength="18" value="' + escAttr(cfg.name) + '" placeholder="FIGHTER NAME" />' +
          '</div>' +

          '<div class="bsb-panel caf-controls-col">' +
            rightContentHtml +
          '</div>' +
        '</div>' +

        '<div class="bsb-footer caf-footer">' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<button type="button" id="caf-rand-btn" class="bsb-btn blue-btn" style="min-height:36px;padding:5px 14px;">' + pxSpan("RANDOMIZE", "80", 0.54) + '</button>' +
            (isExisting ? '<button type="button" id="caf-del-btn" class="bsb-btn" style="min-height:36px;padding:5px 14px;">' + pxSpan("DELETE", "80", 0.54) + '</button>' : '') +
          '</div>' +
          '<button type="button" id="caf-save-btn" class="bsb-btn gold-btn" style="min-height:40px;padding:7px 26px;">' + pxSpan("SAVE & USE FIGHTER", "140", 0.21) + '</button>' +
        '</div>' +
      '</div>';

    hydrate(modal);
    previewCanvas = document.getElementById("caf-preview-canvas");
    renderLivePreview();

    var nameIn = document.getElementById("caf-name-in");
    if (nameIn) {
      nameIn.oninput = function () {
        cfg.name = (nameIn.value || "").toUpperCase();
      };
    }

    document.getElementById("caf-tab-look").onclick = function () {
      playUiSound(); activeTab = "look"; renderStudio();
    };
    document.getElementById("caf-tab-stats").onclick = function () {
      playUiSound(); activeTab = "stats"; renderStudio();
    };
    document.getElementById("caf-close-btn").onclick = function () {
      playUiSound(); closeStudio();
    };

    var hairPrev = document.getElementById("caf-hair-prev");
    var hairNext = document.getElementById("caf-hair-next");
    if (hairPrev) hairPrev.onclick = function () {
      playUiSound();
      cfg.hairStyle = HAIR_STYLES[(hairIdx - 1 + HAIR_STYLES.length) % HAIR_STYLES.length].id;
      renderStudio();
    };
    if (hairNext) hairNext.onclick = function () {
      playUiSound();
      cfg.hairStyle = HAIR_STYLES[(hairIdx + 1) % HAIR_STYLES.length].id;
      renderStudio();
    };

    var beardPrev = document.getElementById("caf-beard-prev");
    var beardNext = document.getElementById("caf-beard-next");
    if (beardPrev) beardPrev.onclick = function () {
      playUiSound();
      cfg.beardStyle = BEARD_STYLES[(beardIdx - 1 + BEARD_STYLES.length) % BEARD_STYLES.length].id;
      renderStudio();
    };
    if (beardNext) beardNext.onclick = function () {
      playUiSound();
      cfg.beardStyle = BEARD_STYLES[(beardIdx + 1) % BEARD_STYLES.length].id;
      renderStudio();
    };

    modal.querySelectorAll(".caf-swatch, .caf-arch-opt").forEach(function (btn) {
      btn.onclick = function () {
        playUiSound();
        cfg[btn.getAttribute("data-field")] = btn.getAttribute("data-val");
        renderStudio();
      };
    });
    modal.querySelectorAll(".caf-color-input").forEach(function (inp) {
      inp.oninput = function () {
        cfg[inp.getAttribute("data-field")] = inp.value;
        renderLivePreview();
      };
    });
    modal.querySelectorAll(".caf-stat-btn").forEach(function (btn) {
      btn.onclick = function () {
        playUiSound();
        var k = btn.getAttribute("data-stat");
        var d = Number(btn.getAttribute("data-delta"));
        var cur = pts[k] || 1;
        if (d > 0 && remPts > 0 && cur < 6) pts[k] = cur + 1;
        if (d < 0 && cur > 1) pts[k] = cur - 1;
        cfg.points = pts;
        renderStudio();
      };
    });
    modal.querySelectorAll("[data-loadcaf]").forEach(function (btn) {
      btn.onclick = function () {
        playUiSound();
        var id = Number(btn.getAttribute("data-loadcaf"));
        var found = list.find(function (c) { return Number(c.id) === id; });
        if (found) {
          editingCaf = JSON.parse(JSON.stringify(found));
          renderStudio();
        }
      };
    });
    var newBtn = document.getElementById("caf-new-slot");
    if (newBtn) {
      newBtn.onclick = function () {
        playUiSound();
        var maxId = CAF_ID_BASE - 1;
        list.forEach(function (c) { if (Number(c.id) > maxId) maxId = Number(c.id); });
        editingCaf = defaultCaf(maxId + 1);
        renderStudio();
      };
    }
    document.getElementById("caf-rand-btn").onclick = function () {
      playUiSound();
      var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
      cfg.skinHex = pick(SKIN_SWATCHES);
      cfg.shortsHex = pick(SHORTS_SWATCHES);
      cfg.trimHex = pick(TRIM_SWATCHES);
      cfg.gloveHex = pick(GLOVE_SWATCHES);
      cfg.hairStyle = pick(HAIR_STYLES).id;
      cfg.hairHex = pick(HAIR_SWATCHES);
      cfg.beardStyle = pick(BEARD_STYLES).id;
      cfg.archetype = pick(ARCHETYPES).id;
      renderStudio();
    };
    var delBtn = document.getElementById("caf-del-btn");
    if (delBtn) {
      delBtn.onclick = function () {
        if (!window.confirm("Delete " + cfg.name + "?")) return;
        playUiSound();
        var next = list.filter(function (c) { return Number(c.id) !== Number(cfg.id); });
        saveCafList(next);
        syncAllCafsToGame().then(function () {
          if (next.length) editingCaf = JSON.parse(JSON.stringify(next[0]));
          else editingCaf = defaultCaf(CAF_ID_BASE);
          renderStudio();
        });
      };
    }

    var saveBtn = document.getElementById("caf-save-btn");
    if (saveBtn) {
      saveBtn.onclick = function (e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        playUiSound();
        var liveName = nameIn ? nameIn.value : cfg.name;
        cfg.name = String(liveName || "CUSTOM FIGHTER").trim().toUpperCase() || "CUSTOM FIGHTER";
        var savedCopy = JSON.parse(JSON.stringify(cfg));
        var curList = loadCafList();
        var idx = curList.findIndex(function (c) { return Number(c.id) === Number(savedCopy.id); });
        if (idx >= 0) curList[idx] = savedCopy;
        else curList.push(savedCopy);
        saveCafList(curList);
        // Force recompile for edited fighter ID
        delete compiledCache[savedCopy.id];
        var cb = studioCallback;
        syncAllCafsToGame().then(function () {
          closeStudio();
          if (typeof cb === "function") cb(savedCopy);
        }).catch(function (err) {
          console.error("[CAF] Save error:", err);
          closeStudio();
          if (typeof cb === "function") cb(savedCopy);
        });
      };
    }
  }

  function closeStudio() {
    var modal = document.getElementById("caf-studio-modal");
    window.__CAF_STUDIO_OPEN__ = false;
    studioCallback = null;
    if (modal) {
      modal.classList.remove("modal-open");
      setTimeout(function () {
        if (!window.__CAF_STUDIO_OPEN__) modal.style.display = "none";
      }, 160);
    }
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
  }

  function openStudio(opts) {
    opts = opts || {};
    studioCallback = typeof opts.onSave === "function" ? opts.onSave : null;
    activeTab = "look";
    var list = loadCafList();
    if (opts.editId) {
      var found = list.find(function (c) { return Number(c.id) === Number(opts.editId); });
      editingCaf = found ? JSON.parse(JSON.stringify(found)) : defaultCaf(Number(opts.editId));
    } else if (opts.forceNew || !list.length) {
      var maxId = CAF_ID_BASE - 1;
      list.forEach(function (c) { if (Number(c.id) > maxId) maxId = Number(c.id); });
      editingCaf = defaultCaf(maxId + 1);
    } else {
      editingCaf = JSON.parse(JSON.stringify(list[0]));
    }

    var modal = ensureModal();
    window.__CAF_STUDIO_OPEN__ = true;
    modal.style.display = "flex";
    void modal.offsetWidth;
    modal.classList.add("modal-open");
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    ensureBaseLoaded().then(function () {
      renderStudio();
    });
  }

  window.addEventListener("keydown", function (e) {
    if (window.__CAF_STUDIO_OPEN__ && e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeStudio();
    }
  }, true);

  window.CAFEngine = {
    list: loadCafList,
    get: function (id) { return loadCafList().find(function (c) { return Number(c.id) === Number(id); }) || null; },
    sync: syncAllCafsToGame,
    openStudio: openStudio,
    closeStudio: closeStudio
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { syncAllCafsToGame(); });
  } else {
    syncAllCafsToGame();
  }
})();
