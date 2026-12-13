/*
 * BIG SHOT MMA — FULL-SCREEN CREATE-A-FIGHTER (CAF) ENGINE & STUDIO (REBUILT FROM SCRATCH)
 * - Compiles pure-white/grayscale limb templates (assets/caf_base_bundle.js) into:
 *   1. Full in-game Stencyl P1 & P2 limb sprites (data: URIs, zero CORS tainting)
 *   2. Crisp 88x86 arcade portrait card (portrait_bg + portrait_frame)
 *   3. Crisp close-up Fight Now face-off sprite (faceOffP1 & faceOffP2 — identical scale/pose to roster fighters!)
 * - Full-screen edge-to-edge arcade studio UI matching Fight Now & Main Menu (zero boxed frames)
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
    { id: "ko_artist",        label: "KO ARTIST",       color: "#ff4b64", desc: "+18% Power Punches" },
    { id: "kickboxer",        label: "KICKBOXER",       color: "#38bdf8", desc: "20% Faster, +15% Kicks" },
    { id: "iron_chin",        label: "IRON CHIN",       color: "#ffc92b", desc: "+2 Chin & 2x Adrenaline" },
    { id: "counter_striker",  label: "COUNTER STRIKER", color: "#3ee87a", desc: "Deadly Block Counters" },
    { id: "pressure_brawler", label: "BRAWLER",         color: "#f97316", desc: "Relentless 2-Hit Combos" }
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
        im.src = BASE_DIR + fileName;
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
    } catch (e) {}
    ctx.drawImage(tmp, 0, 0);
  }

  function flipCanvasHorizontal(src) {
    var out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height;
    var ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.translate(src.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(src, 0, 0);
    return out;
  }

  function buildPartCanvas(spec, cfg) {
    var c = document.createElement("canvas");
    c.width = spec.w;
    c.height = spec.h;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    var getL = function (name) { return baseImgCache[spec.key + "_" + name + ".png"]; };
    drawTintedLayer(ctx, getL("skin"), cfg.skinHex, spec.w, spec.h);
    if (spec.layers.indexOf("shorts") !== -1) drawTintedLayer(ctx, getL("shorts"), cfg.shortsHex, spec.w, spec.h);
    if (spec.layers.indexOf("glove") !== -1)  drawTintedLayer(ctx, getL("glove"),  cfg.gloveHex,  spec.w, spec.h);
    if (spec.layers.indexOf("trim") !== -1)   drawTintedLayer(ctx, getL("trim"),   cfg.trimHex,   spec.w, spec.h);
    var det = getL("detail");
    if (det) ctx.drawImage(det, 0, 0, spec.w, spec.h);

    if (spec.isHead) {
      if (cfg.beardStyle && cfg.beardStyle !== "none") {
        drawTintedLayer(ctx, baseImgCache["beard_" + cfg.beardStyle + ".png"], cfg.hairHex, spec.w, spec.h);
      }
      if (cfg.hairStyle && cfg.hairStyle !== "bald") {
        drawTintedLayer(ctx, baseImgCache["hair_" + cfg.hairStyle + ".png"], cfg.hairStyle === "headband" ? cfg.trimHex : cfg.hairHex, spec.w, spec.h);
      }
    }
    return c;
  }

  function buildPortraitDataUrl(parts) {
    var c = document.createElement("canvas");
    c.width = 88;
    c.height = 86;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    var bgImg = baseImgCache["portrait_bg.png"];
    if (bgImg) ctx.drawImage(bgImg, 0, 0, 88, 86);
    else { ctx.fillStyle = "#1a4282"; ctx.fillRect(0, 0, 88, 86); }
    var tx = -19, ty = 23;
    if (parts.torso) ctx.drawImage(parts.torso, tx, ty);
    if (parts.head) ctx.drawImage(parts.head, 0, 0, 80, 71, tx + 21, ty - 34, 80, 71);
    if (parts.front_upper_arm) ctx.drawImage(parts.front_upper_arm, tx - 14, ty + 21);
    var frmImg = baseImgCache["portrait_frame.png"];
    if (frmImg) ctx.drawImage(frmImg, 0, 0, 88, 86);
    return c.toDataURL("image/png");
  }

  // Exact same close-up face-off fighter composition as fighter-renderer.js (zero blur, identical scale/guard!)
  function buildFaceOffDataUrl(parts, mirrorLeft) {
    var W = 240, H = 200;
    var c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    var ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    var tx = 42, ty = 52;

    function drawRot(part, pivotX, pivotY, anchorX, anchorY, deg) {
      if (!part) return;
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(deg * Math.PI / 180);
      ctx.drawImage(part, -anchorX, -anchorY);
      ctx.restore();
    }

    if (parts.back_shin)  ctx.drawImage(parts.back_shin,  tx + 48, ty + 100);
    if (parts.front_shin) ctx.drawImage(parts.front_shin, tx + 20, ty + 100);
    drawRot(parts.back_upper_arm, tx + 68, ty + 32, 56, 12, -26);
    drawRot(parts.back_forearm,   tx + 90, ty + 62, 15, 14, -30);
    if (parts.torso) ctx.drawImage(parts.torso, tx, ty);
    if (parts.head)  ctx.drawImage(parts.head, 0, 0, 80, 71, tx + 21, ty - 34, 80, 71);
    drawRot(parts.front_upper_arm, tx + 44, ty + 34, 57, 12, -10);
    drawRot(parts.front_forearm,   tx + 54, ty + 70, 15, 14, -26);

    // Tight crop transparent bounds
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
    var out = c;
    if (maxX > minX && maxY > minY) {
      var pad = 2;
      var x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad);
      var cw = Math.min(W - x0, (maxX - minX + 1) + pad * 2);
      var ch = Math.min(H - y0, (maxY - minY + 1) + pad * 2);
      out = document.createElement("canvas");
      out.width = cw; out.height = ch;
      var octx = out.getContext("2d");
      octx.imageSmoothingEnabled = false;
      octx.drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    }
    if (mirrorLeft) out = flipCanvasHorizontal(out);
    return out.toDataURL("image/png");
  }

  function buildStandingDataUrl(parts) {
    var c = document.createElement("canvas");
    c.width = 160;
    c.height = 210;
    var g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    var tx = 30, ty = 36;
    function drawRot(part, px, py, ax, ay, deg) {
      if (!part) return;
      g.save(); g.translate(px, py); g.rotate(deg * Math.PI / 180); g.drawImage(part, -ax, -ay); g.restore();
    }
    if (parts.back_shin)  g.drawImage(parts.back_shin,  tx + 48, ty + 100);
    if (parts.front_shin) g.drawImage(parts.front_shin, tx + 20, ty + 100);
    drawRot(parts.back_upper_arm, tx + 66, ty + 32, 56, 12, -16);
    drawRot(parts.back_forearm,   tx + 76, ty + 70, 15, 14, -56);
    if (parts.torso) g.drawImage(parts.torso, tx, ty);
    if (parts.head)  g.drawImage(parts.head, 0, 0, 80, 71, tx + 21, ty - 34, 80, 71);
    if (parts.front_upper_arm) g.drawImage(parts.front_upper_arm, tx - 14, ty + 21);
    drawRot(parts.front_forearm, tx + 41, ty + 74, 15, 14, -38);
    return c.toDataURL("image/png");
  }

  function cafSignature(cfg) {
    return JSON.stringify([cfg.skinHex, cfg.shortsHex, cfg.trimHex, cfg.gloveHex, cfg.hairStyle, cfg.hairHex, cfg.beardStyle]);
  }

  function compileCaf(cfg) {
    return ensureBaseLoaded().then(function () {
      var sig = cafSignature(cfg);
      if (compiledCache[cfg.id] && compiledCache[cfg.id].sig === sig) return compiledCache[cfg.id];
      var p1Canvases = {}, p1Assets = {}, p2Assets = {};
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
      var faceOffP1 = buildFaceOffDataUrl(p1Canvases, false);
      var faceOffP2 = buildFaceOffDataUrl(p1Canvases, true);
      p1Assets.portrait = portraitUrl;
      p2Assets.portrait = portraitUrl;
      var entry = {
        sig: sig, canvases: p1Canvases, assets: p1Assets, p2_assets: p2Assets,
        portrait: portraitUrl, faceOffP1: faceOffP1, faceOffP2: faceOffP2
      };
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
    try { if (window.localStorage) window.localStorage.setItem(CAF_STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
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
      portrait: compiled.portrait || "",
      portraitUrl: compiled.portrait || "",
      faceOffP1: compiled.faceOffP1 || "",
      faceOffP2: compiled.faceOffP2 || "",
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
    })).then(function (compiledEntries) {
      var existing = window.__CUSTOM_FIGHTERS__.custom || [];
      window.__CUSTOM_FIGHTERS__.custom = nonCaf.concat(existing.filter(function (c) { return Number(c.id) >= 950; })).concat(compiledEntries);
      if (typeof window.refreshFightNowRosters === "function") window.refreshFightNowRosters();
      return compiledEntries;
    }).catch(function (err) {
      console.error("[CAF] Sync failed:", err);
      return [];
    });
  }

  // ==================== REBUILT FULL-SCREEN CAF STUDIO UI ====================
  var studioCallback = null;
  var studioDeleteCallback = null;
  var editingCaf = null;
  var activeTab = "appearance"; // appearance | gear | style
  var previewMode = "faceoff";  // faceoff | standing

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function scaleCafStage() {
    var st = document.getElementById("caf-stage-el");
    if (!st) return;
    var vw = window.innerWidth || 1280, vh = window.innerHeight || 720;
    var scale, lw, lh;
    if (vw / vh >= 1280 / 720) { scale = vh / 720; lw = Math.ceil(vw / scale); lh = 720; }
    else { scale = vw / 1280; lw = 1280; lh = Math.ceil(vh / scale); }
    st.style.width = lw + "px";
    st.style.height = lh + "px";
    st.style.transform = "scale(" + scale.toFixed(5) + ")";
  }
  window.addEventListener("resize", function () {
    if (window.__CAF_STUDIO_OPEN__) scaleCafStage();
  });

  function ensureModal() {
    var m = document.getElementById("caf-studio-modal");
    if (!m) {
      m = document.createElement("div");
      m.id = "caf-studio-modal";
      document.body.appendChild(m);
    }
    return m;
  }

  function updateHeroPreview() {
    if (!editingCaf) return;
    ensureBaseLoaded().then(function () {
      var parts = {};
      PART_SPECS.forEach(function (sp) { parts[sp.key] = buildPartCanvas(sp, editingCaf); });
      var img = document.getElementById("caf-hero-img");
      if (img) {
        img.src = (previewMode === "standing") ? buildStandingDataUrl(parts) : buildFaceOffDataUrl(parts, false);
      }
    });
  }

  function renderStudio() {
    var modal = ensureModal();
    var list = loadCafList();
    var cfg = editingCaf;
    var pts = cfg.points || { hp: 3, power: 3, chin: 3, speed: 3 };
    var used = (pts.hp || 1) + (pts.power || 1) + (pts.chin || 1) + (pts.speed || 1);
    var rem = Math.max(0, 14 - used);
    var curArch = ARCHETYPES.find(function (a) { return a.id === cfg.archetype; }) || ARCHETYPES[0];
    var hairObj = HAIR_STYLES.find(function (h) { return h.id === cfg.hairStyle; }) || HAIR_STYLES[0];
    var beardObj = BEARD_STYLES.find(function (b) { return b.id === cfg.beardStyle; }) || BEARD_STYLES[0];
    var isExisting = list.some(function (c) { return Number(c.id) === Number(cfg.id); });

    function swatchGroup(label, field, swatches) {
      return '<div class="caf-group"><div class="caf-group-label">' + label + '</div><div class="caf-swatch-row">' +
        swatches.map(function (hex) {
          var act = String(cfg[field] || "").toLowerCase() === hex.toLowerCase();
          return '<button type="button" class="caf-swatch' + (act ? ' active' : '') + '" data-sw-field="' + field + '" data-sw-val="' + hex + '" style="background:' + hex + ';"></button>';
        }).join("") + '</div></div>';
    }

    var bodyHtml = "";
    if (activeTab === "appearance") {
      bodyHtml =
        swatchGroup("SKIN TONE", "skinHex", SKIN_SWATCHES) +
        '<div class="caf-group"><div class="caf-group-label">HAIR STYLE</div><div class="caf-picker-row">' +
          '<button type="button" id="caf-hair-prev" class="sm-arrow-btn left"><img src="./assets/UI/ui_arrow_left.png" alt="Prev"></button>' +
          '<span class="caf-picker-val">' + hairObj.label + '</span>' +
          '<button type="button" id="caf-hair-next" class="sm-arrow-btn right"><img src="./assets/UI/ui_arrow_left.png" alt="Next"></button>' +
        '</div></div>' +
        swatchGroup("HAIR COLOR", "hairHex", HAIR_SWATCHES) +
        '<div class="caf-group"><div class="caf-group-label">FACIAL HAIR</div><div class="caf-picker-row">' +
          '<button type="button" id="caf-beard-prev" class="sm-arrow-btn left"><img src="./assets/UI/ui_arrow_left.png" alt="Prev"></button>' +
          '<span class="caf-picker-val">' + beardObj.label + '</span>' +
          '<button type="button" id="caf-beard-next" class="sm-arrow-btn right"><img src="./assets/UI/ui_arrow_left.png" alt="Next"></button>' +
        '</div></div>';
    } else if (activeTab === "gear") {
      bodyHtml =
        swatchGroup("FIGHT SHORTS COLOR", "shortsHex", SHORTS_SWATCHES) +
        swatchGroup("SHORTS TRIM & HEADBAND", "trimHex", TRIM_SWATCHES) +
        swatchGroup("MMA GLOVES COLOR", "gloveHex", GLOVE_SWATCHES);
    } else {
      var statSpecs = [
        { key: "hp",    label: "HEALTH (" + (64 + pts.hp * 5) + " HP)" },
        { key: "power", label: "POWER (" + (0.86 + pts.power * 0.09).toFixed(2) + "x)" },
        { key: "chin",  label: "CHIN (" + (2 + pts.chin) + "/10)" },
        { key: "speed", label: "SPEED (" + (2 + pts.speed) + "/10)" }
      ];
      bodyHtml =
        '<div class="caf-group"><div class="caf-group-label">FIGHTING STYLE</div><div class="caf-arch-grid">' +
          ARCHETYPES.map(function (a) {
            return '<button type="button" class="caf-arch-item' + (cfg.archetype === a.id ? ' active' : '') + '" data-arch="' + a.id + '">' +
              '<span class="caf-arch-name" style="color:' + (cfg.archetype === a.id ? '#ffee00' : a.color) + ';">' + a.label + '</span>' +
              '<span class="caf-arch-desc">' + a.desc + '</span>' +
            '</button>';
          }).join("") +
        '</div></div>' +
        '<div class="caf-group"><div class="caf-group-label">ATTRIBUTES — ' + rem + ' POINTS LEFT</div>' +
          statSpecs.map(function (s) {
            var val = pts[s.key] || 1;
            var pips = "";
            for (var p = 1; p <= 5; p++) pips += '<span class="caf-pip' + (p <= val ? ' filled' : '') + '"></span>';
            return '<div class="caf-stat-alloc">' +
              '<span style="width:165px;font-size:15px;font-weight:800;">' + s.label + '</span>' +
              '<div class="caf-stat-pips">' + pips + '</div>' +
              '<div style="display:flex;gap:6px;">' +
                '<button type="button" class="fn-pill-btn" data-st-dec="' + s.key + '" style="min-width:34px;"><span class="fn-pill-frame"><span class="fn-pill-inner" style="padding:2px 10px;min-height:24px;color:#ff2442;font-weight:900;font-size:18px;">-</span></span></button>' +
                '<button type="button" class="fn-pill-btn" data-st-inc="' + s.key + '" style="min-width:34px;"><span class="fn-pill-frame"><span class="fn-pill-inner" style="padding:2px 10px;min-height:24px;color:#ffffff;font-weight:900;font-size:18px;">+</span></span></button>' +
              '</div>' +
            '</div>';
          }).join("") +
        '</div>';
    }

    modal.innerHTML =
      '<div id="caf-stage-el" class="caf-stage">' +
        '<div class="sm-vignette-right" aria-hidden="true"></div>' +
        '<div class="sm-topbar">' +
          '<div class="sm-title-block">' +
            '<span id="caf-px-title" class="sm-title-px"></span>' +
            '<div class="sm-title-line"></div>' +
          '</div>' +
          '<button id="caf-back-btn" class="fn-pill-btn fn-back-btn" type="button"><span class="fn-pill-frame"><span class="fn-pill-inner" id="caf-px-back"></span></span></button>' +
        '</div>' +

        '<div class="caf-view-toggle">' +
          '<button id="caf-view-faceoff" class="fn-pill-btn' + (previewMode === "faceoff" ? ' active' : '') + '" type="button"><span class="fn-pill-frame"><span class="fn-pill-inner" id="caf-px-vf"></span></span></button>' +
          '<button id="caf-view-stand" class="fn-pill-btn' + (previewMode === "standing" ? ' active' : '') + '" type="button"><span class="fn-pill-frame"><span class="fn-pill-inner" id="caf-px-vs"></span></span></button>' +
        '</div>' +

        '<div class="caf-hero-wrap' + (previewMode === "standing" ? ' standing' : '') + '">' +
          '<img id="caf-hero-img" class="caf-hero-img" src="" alt="Custom Fighter">' +
        '</div>' +
        '<div class="sm-bottom-fade" aria-hidden="true"></div>' +
        '<div class="caf-hero-plate">' +
          '<div id="caf-live-name" class="caf-hero-name">' + esc(cfg.name) + '</div>' +
          '<div class="caf-hero-meta"><span>' + curArch.label + '</span><span>&bull;</span><span>' + (64 + pts.hp * 5) + ' HP</span><span>&bull;</span><span>' + (0.86 + pts.power * 0.09).toFixed(2) + 'x PWR</span></div>' +
        '</div>' +

        '<div class="caf-controls-col">' +
          '<div class="caf-name-row">' +
            '<input id="caf-name-input" class="caf-name-input" type="text" maxlength="26" value="' + esc(cfg.name) + '" placeholder="FIGHTER NAME">' +
          '</div>' +
          '<div class="caf-tabs-row">' +
            '<button type="button" class="caf-tab-btn' + (activeTab === "appearance" ? ' active' : '') + '" data-caftab="appearance"><span class="caf-tab-pill" id="caf-px-t1"></span></button>' +
            '<button type="button" class="caf-tab-btn' + (activeTab === "gear" ? ' active' : '') + '" data-caftab="gear"><span class="caf-tab-pill" id="caf-px-t2"></span></button>' +
            '<button type="button" class="caf-tab-btn' + (activeTab === "style" ? ' active' : '') + '" data-caftab="style"><span class="caf-tab-pill" id="caf-px-t3"></span></button>' +
          '</div>' +
          '<div class="caf-pane-body">' + bodyHtml + '</div>' +
          '<div class="caf-footer-bar">' +
            '<div style="display:flex;gap:10px;">' +
              '<button id="caf-rand-btn" class="fn-pill-btn" type="button"><span class="fn-pill-frame"><span class="fn-pill-inner" id="caf-px-rand"></span></span></button>' +
              (isExisting ? '<button id="caf-del-btn" class="fn-pill-btn" type="button"><span class="fn-pill-frame"><span class="fn-pill-inner" id="caf-px-del"></span></span></button>' : '') +
            '</div>' +
            '<div class="fn-fight-wrap">' +
              '<button id="caf-save-btn" class="fn-fight-btn" type="button" aria-label="SAVE & USE"></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    scaleCafStage();
    if (window.BSMMA_FONT) {
      window.BSMMA_FONT.render(document.getElementById("caf-px-title"), "CREATE FIGHTER", { color: "#ffffff", scale: 2.2, outline: false, shadow: true, letterSpacing: 2 });
      window.BSMMA_FONT.render(document.getElementById("caf-px-back"), "BACK", { color: "#ff2442", scale: 1, outline: false, shadow: true, letterSpacing: 1 });
      window.BSMMA_FONT.render(document.getElementById("caf-px-vf"), "FACE-OFF", { color: previewMode === "faceoff" ? "#ffffff" : "#ff2442", scale: 0.7, outline: false, shadow: true, letterSpacing: 1 });
      window.BSMMA_FONT.render(document.getElementById("caf-px-vs"), "FULL BODY", { color: previewMode === "standing" ? "#ffffff" : "#ff2442", scale: 0.7, outline: false, shadow: true, letterSpacing: 1 });
      window.BSMMA_FONT.render(document.getElementById("caf-px-t1"), "APPEARANCE", { color: activeTab === "appearance" ? "#000000" : "#ffffff", scale: 0.9, outline: false, shadow: activeTab !== "appearance", letterSpacing: 1 });
      window.BSMMA_FONT.render(document.getElementById("caf-px-t2"), "GEAR", { color: activeTab === "gear" ? "#000000" : "#ffffff", scale: 0.9, outline: false, shadow: activeTab !== "gear", letterSpacing: 1 });
      window.BSMMA_FONT.render(document.getElementById("caf-px-t3"), "STYLE & STATS", { color: activeTab === "style" ? "#000000" : "#ffffff", scale: 0.9, outline: false, shadow: activeTab !== "style", letterSpacing: 1 });
      window.BSMMA_FONT.render(document.getElementById("caf-px-rand"), "RANDOMIZE", { color: "#ff2442", scale: 0.78, outline: false, shadow: true, letterSpacing: 1 });
      var delEl = document.getElementById("caf-px-del");
      if (delEl) window.BSMMA_FONT.render(delEl, "DELETE", { color: "#ff2442", scale: 0.78, outline: false, shadow: true, letterSpacing: 1 });
      window.BSMMA_FONT.render(document.getElementById("caf-save-btn"), "SAVE & USE", { color: "#ffffff", scale: 1.7, outline: false, shadow: true, letterSpacing: 2 });
    }

    updateHeroPreview();

    // Event bindings
    var nameIn = document.getElementById("caf-name-input");
    if (nameIn) {
      nameIn.oninput = function () {
        cfg.name = String(nameIn.value || "CUSTOM FIGHTER").toUpperCase();
        var ln = document.getElementById("caf-live-name");
        if (ln) ln.textContent = cfg.name || "CUSTOM FIGHTER";
      };
    }
    document.getElementById("caf-back-btn").onclick = closeStudio;
    document.getElementById("caf-view-faceoff").onclick = function () { previewMode = "faceoff"; renderStudio(); };
    document.getElementById("caf-view-stand").onclick = function () { previewMode = "standing"; renderStudio(); };

    modal.querySelectorAll("[data-caftab]").forEach(function (b) {
      b.onclick = function () { activeTab = b.getAttribute("data-caftab"); renderStudio(); };
    });
    modal.querySelectorAll("[data-sw-field]").forEach(function (b) {
      b.onclick = function () {
        cfg[b.getAttribute("data-sw-field")] = b.getAttribute("data-sw-val");
        renderStudio();
      };
    });
    var hp = document.getElementById("caf-hair-prev"), hn = document.getElementById("caf-hair-next");
    if (hp) hp.onclick = function () {
      var idx = Math.max(0, HAIR_STYLES.findIndex(function (h) { return h.id === cfg.hairStyle; }));
      cfg.hairStyle = HAIR_STYLES[(idx - 1 + HAIR_STYLES.length) % HAIR_STYLES.length].id;
      renderStudio();
    };
    if (hn) hn.onclick = function () {
      var idx = Math.max(0, HAIR_STYLES.findIndex(function (h) { return h.id === cfg.hairStyle; }));
      cfg.hairStyle = HAIR_STYLES[(idx + 1) % HAIR_STYLES.length].id;
      renderStudio();
    };
    var bp = document.getElementById("caf-beard-prev"), bn = document.getElementById("caf-beard-next");
    if (bp) bp.onclick = function () {
      var idx = Math.max(0, BEARD_STYLES.findIndex(function (b) { return b.id === cfg.beardStyle; }));
      cfg.beardStyle = BEARD_STYLES[(idx - 1 + BEARD_STYLES.length) % BEARD_STYLES.length].id;
      renderStudio();
    };
    if (bn) bn.onclick = function () {
      var idx = Math.max(0, BEARD_STYLES.findIndex(function (b) { return b.id === cfg.beardStyle; }));
      cfg.beardStyle = BEARD_STYLES[(idx + 1) % BEARD_STYLES.length].id;
      renderStudio();
    };
    modal.querySelectorAll("[data-arch]").forEach(function (b) {
      b.onclick = function () { cfg.archetype = b.getAttribute("data-arch"); renderStudio(); };
    });
    modal.querySelectorAll("[data-st-dec]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-st-dec");
        if ((cfg.points[k] || 1) > 1) { cfg.points[k]--; renderStudio(); }
      };
    });
    modal.querySelectorAll("[data-st-inc]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-st-inc");
        var u = cfg.points.hp + cfg.points.power + cfg.points.chin + cfg.points.speed;
        if ((cfg.points[k] || 1) < 5 && u < 14) { cfg.points[k]++; renderStudio(); }
      };
    });

    document.getElementById("caf-rand-btn").onclick = function () {
      var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
      cfg.skinHex = pick(SKIN_SWATCHES);
      cfg.shortsHex = pick(SHORTS_SWATCHES);
      cfg.trimHex = pick(TRIM_SWATCHES);
      cfg.gloveHex = pick(GLOVE_SWATCHES);
      cfg.hairHex = pick(HAIR_SWATCHES);
      cfg.hairStyle = pick(HAIR_STYLES).id;
      cfg.beardStyle = pick(BEARD_STYLES).id;
      cfg.archetype = pick(ARCHETYPES).id;
      renderStudio();
    };

    var delBtn = document.getElementById("caf-del-btn");
    if (delBtn) {
      delBtn.onclick = function () {
        var deletedId = Number(cfg.id);
        var next = loadCafList().filter(function (c) { return Number(c.id) !== deletedId; });
        saveCafList(next);
        delete compiledCache[cfg.id];
        var delCb = studioDeleteCallback;
        syncAllCafsToGame().then(function () {
          closeStudio(function () { if (typeof delCb === "function") delCb(deletedId); });
        }).catch(function () {
          closeStudio(function () { if (typeof delCb === "function") delCb(deletedId); });
        });
      };
    }

    document.getElementById("caf-save-btn").onclick = function () {
      var liveName = nameIn ? nameIn.value : cfg.name;
      cfg.name = String(liveName || "CUSTOM FIGHTER").trim().toUpperCase() || "CUSTOM FIGHTER";
      var savedCopy = JSON.parse(JSON.stringify(cfg));
      var curList = loadCafList();
      var idx = curList.findIndex(function (c) { return Number(c.id) === Number(savedCopy.id); });
      if (idx >= 0) curList[idx] = savedCopy;
      else curList.push(savedCopy);
      saveCafList(curList);
      delete compiledCache[savedCopy.id];
      var cb = studioCallback;
      syncAllCafsToGame().then(function () {
        closeStudio(function () { if (typeof cb === "function") cb(savedCopy); });
      }).catch(function () {
        closeStudio(function () { if (typeof cb === "function") cb(savedCopy); });
      });
    };
  }

  function closeStudio(afterClose) {
    var doClose = function () {
      var modal = document.getElementById("caf-studio-modal");
      window.__CAF_STUDIO_OPEN__ = false;
      studioCallback = null;
      studioDeleteCallback = null;
      if (modal) {
        modal.classList.remove("modal-open");
        modal.style.display = "none";
      }
      if (typeof afterClose === "function") afterClose();
    };
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(doClose);
    } else {
      doClose();
    }
  }

  function openStudio(opts) {
    opts = opts || {};
    var doOpen = function () {
      studioCallback = typeof opts.onSave === "function" ? opts.onSave : null;
      studioDeleteCallback = typeof opts.onDelete === "function" ? opts.onDelete : null;
      activeTab = "appearance";
      previewMode = "faceoff";
      var list = loadCafList();
      if (opts.editId) {
        var found = list.find(function (c) { return Number(c.id) === Number(opts.editId); });
        editingCaf = found ? JSON.parse(JSON.stringify(found)) : defaultCaf(Number(opts.editId));
      } else if (opts.forceNew || !list.length) {
        var maxId = CAF_ID_BASE - 1;
        list.forEach(function (c) { if (Number(c.id) > maxId) maxId = Number(c.id); });
        editingCaf = defaultCaf(Math.min(CAF_ID_BASE + MAX_CAFS - 1, maxId + 1));
      } else {
        editingCaf = JSON.parse(JSON.stringify(list[0]));
      }
      var modal = ensureModal();
      window.__CAF_STUDIO_OPEN__ = true;
      modal.classList.add("modal-open");
      modal.style.display = "flex";
      renderStudio();
    };
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(doOpen);
    } else {
      doOpen();
    }
  }

  function renameCaf(id, newName) {
    var clean = String(newName || "").trim().toUpperCase().slice(0, 26);
    if (!clean) return null;
    var list = loadCafList();
    var target = list.find(function (c) { return Number(c.id) === Number(id); });
    if (!target) return null;
    target.name = clean;
    saveCafList(list);
    // Also update active Story Career name if it uses this CAF
    try {
      var raw = localStorage.getItem("bsmma_story_career_v2");
      if (raw) {
        var st = JSON.parse(raw);
        if (st && Number(st.fighterId) === Number(id)) {
          st.fighterName = clean;
          localStorage.setItem("bsmma_story_career_v2", JSON.stringify(st));
        }
      }
    } catch (e) {}
    return syncAllCafsToGame().then(function () { return target; });
  }

  function registerRemoteCaf(rawCfg, remoteSlotId) {
    if (!rawCfg || typeof rawCfg !== "object") return Promise.resolve(null);
    var slotId = Number(remoteSlotId || 951);
    var cfg = Object.assign(defaultCaf(slotId), rawCfg, { id: slotId });
    return compileCaf(cfg).then(function (comp) {
      var entry = cafToCustomEntry(cfg, comp);
      entry.isRemoteCAF = true;
      if (!window.__CUSTOM_FIGHTERS__) {
        window.__CUSTOM_FIGHTERS__ = { overrides: { p1: {}, p2: {} }, custom: [] };
      }
      if (!Array.isArray(window.__CUSTOM_FIGHTERS__.custom)) {
        window.__CUSTOM_FIGHTERS__.custom = [];
      }
      window.__CUSTOM_FIGHTERS__.custom = window.__CUSTOM_FIGHTERS__.custom.filter(function (c) {
        return Number(c.id) !== slotId;
      });
      window.__CUSTOM_FIGHTERS__.custom.push(entry);
      return entry;
    }).catch(function () { return null; });
  }

  function getCafConfigById(id) {
    var list = loadCafList();
    return list.find(function (c) { return Number(c.id) === Number(id); }) || null;
  }

  window.openCafStudio = openStudio;
  window.closeCafStudio = closeStudio;
  window.syncAllCafsToGame = syncAllCafsToGame;
  window.getCafRoster = loadCafList;
  window.CAF_ENGINE = {
    openStudio: openStudio,
    closeStudio: closeStudio,
    syncAll: syncAllCafsToGame,
    getList: loadCafList,
    getConfigById: getCafConfigById,
    renameCaf: renameCaf,
    registerRemoteCaf: registerRemoteCaf
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { syncAllCafsToGame(); });
  } else {
    syncAllCafsToGame();
  }
})();
