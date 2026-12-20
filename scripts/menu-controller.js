/*
 * Big Shot MMA — Menu Controller
 * Manages Main Menu, Fight Now (Face-Off + Star Ratings + 8x2 Scrollable Grids),
 * Modes stub, Settings, and Post-Fight Summary using window.BSMMA_REGISTRY.
 */
(function () {
  "use strict";

  var registry = window.BSMMA_REGISTRY || { fighters: [], venues: [] };
  var fighters = Array.isArray(registry.fighters) ? registry.fighters : [];
  var venues = Array.isArray(registry.venues) ? registry.venues : [];

  // Default to Ilia Topuria vs Dustin Poirier if present, else indices 0 & 1
  function findFighterIdxByName(substr, fallback) {
    var up = String(substr || "").toUpperCase();
    for (var i = 0; i < fighters.length; i++) {
      if (String(fighters[i].name || "").toUpperCase().indexOf(up) !== -1) return i;
    }
    return fallback;
  }

  var uiState = {
    activeScreen: "main", // "main" | "fight_now" | "modes" | "grand_prix" | "tale_of_tape" | "settings" | "post_fight" | "in_fight"
    mainMenuIndex: 0,     // 0=FIGHT NOW, 1=STORY MODE, 2=EXTRA MODES, 3=SETTINGS
    modesIndex: 0,        // 0=GRAND PRIX, 1=CLASSIC BOXING, 2=TRAINING LAB
    settingsIndex: 0,     // 0=AUDIO, 1=CONTROLS, 2=DISPLAY
    activeMode: "fight_now", // "fight_now" | "classic_boxing" | "sparring"
    twoPlayer: false,
    p1Index: findFighterIdxByName("TOPURIA", 0),
    p2Index: findFighterIdxByName("POIRIER", fighters.length > 1 ? 1 : 0),
    selectStep: 0,        // 0=picking P1 (SELECT), 1=picking P2 (SELECT), 2=both locked (FIGHT)
    difficulty: 2,        // 1=Easy, 2=Pro, 3=Champ
    venueIndex: 0,
    muted: false,
    inFight: false,
    postSummary: null,
    postContinueCb: null,
    postRematchCb: null,
    gp: {
      phase: "select",    // "select" | "bracket" | "champion"
      fighterIndex: findFighterIdxByName("TOPURIA", 0),
      difficulty: 2,
      round: 0,           // 0=QF, 1=SF, 2=Final
      eliminated: false,
      qf: [],
      sf: [],
      finalMatch: null
    },
    pendingFight: null
  };

  function el(id) { return document.getElementById(id); }

  function scaleStageEl(stageId) {
    var stage = el(stageId);
    if (!stage) return;
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    var scale, logicalW, logicalH;
    if (vw / vh >= 1280 / 720) {
      // Wider than 16:9: fill 100% width & height uniformly with zero seams or side bars!
      scale = vh / 720;
      logicalW = Math.ceil(vw / scale);
      logicalH = 720;
    } else {
      // Taller than 16:9: fill 100% width & height uniformly with zero seams or top/bottom bars!
      scale = vw / 1280;
      logicalW = 1280;
      logicalH = Math.ceil(vh / scale);
    }
    stage.style.width = logicalW + "px";
    stage.style.height = logicalH + "px";
    stage.style.transform = "scale(" + scale.toFixed(5) + ")";
  }
  function scaleTitleSplashStage() { scaleStageEl("ts-stage"); }
  function scaleFightNowStage() { scaleStageEl("fn-stage"); }
  function scaleMainMenuStage() { scaleStageEl("mm-stage"); }
  function scaleSettingsStage() { scaleStageEl("set-stage"); }
  function scaleModesStage() { scaleStageEl("modes-stage"); }
  function scaleGrandPrixStage() { scaleStageEl("gp-stage"); }
  function scaleTaleOfTapeStage() { scaleStageEl("tot-stage"); }

  window.addEventListener("resize", function () {
    if (uiState.activeScreen === "title_splash") scaleTitleSplashStage();
    if (uiState.activeScreen === "fight_now") scaleFightNowStage();
    if (uiState.activeScreen === "main") scaleMainMenuStage();
    if (uiState.activeScreen === "settings") scaleSettingsStage();
    if (uiState.activeScreen === "modes") scaleModesStage();
    if (uiState.activeScreen === "grand_prix") scaleGrandPrixStage();
    if (uiState.activeScreen === "tale_of_tape") scaleTaleOfTapeStage();
  });

  // Inject live sweeping arena spotlight beams & subtle rising dust embers into menu stages
  function injectArenaAtmosphere() {
    var stageIds = ["ts-stage", "mm-stage", "fn-stage", "modes-stage", "set-stage", "ol-hub-stage", "ol-room-stage"];
    var emberConfigs = [
      { left: "12%", dur: "11s", del: "-2s",  drift: "28px",  op: "0.48", red: false },
      { left: "24%", dur: "14s", del: "-7s",  drift: "-24px", op: "0.42", red: true  },
      { left: "36%", dur: "10s", del: "-4s",  drift: "34px",  op: "0.45", red: false },
      { left: "48%", dur: "15s", del: "-9s",  drift: "-18px", op: "0.38", red: true  },
      { left: "58%", dur: "12s", del: "-1s",  drift: "22px",  op: "0.50", red: false },
      { left: "69%", dur: "13s", del: "-6s",  drift: "-30px", op: "0.44", red: true  },
      { left: "78%", dur: "9.5s",del: "-3s",  drift: "20px",  op: "0.46", red: false },
      { left: "86%", dur: "14s", del: "-10s", drift: "-26px", op: "0.40", red: true  },
      { left: "92%", dur: "11.5s",del:"-5s",  drift: "-16px", op: "0.45", red: false }
    ];
    stageIds.forEach(function (sid) {
      var stage = el(sid);
      if (!stage || stage.querySelector(".arena-spotlights")) return;
      var spots = document.createElement("div");
      spots.className = "arena-spotlights";
      spots.setAttribute("aria-hidden", "true");
      spots.innerHTML = '<div class="arena-beam left"></div><div class="arena-beam center"></div><div class="arena-beam right"></div>';
      var embers = document.createElement("div");
      embers.className = "arena-embers";
      embers.setAttribute("aria-hidden", "true");
      embers.innerHTML = emberConfigs.map(function (c) {
        return '<span class="arena-ember' + (c.red ? ' red' : '') + '" style="left:' + c.left + ';--dur:' + c.dur + ';--del:' + c.del + ';--drift:' + c.drift + ';--op:' + c.op + ';"></span>';
      }).join("");
      stage.insertBefore(embers, stage.firstChild ? stage.firstChild.nextSibling : null);
      stage.insertBefore(spots, stage.firstChild ? stage.firstChild.nextSibling : null);
    });
  }

  function renderMainMenuProfileCard() {
    var card = el("mm-profile-card");
    if (!card) return;
    var life = (typeof window.getLifetimeStats === "function") ? window.getLifetimeStats() : { fights: 0, wins: 0, kos: 0 };
    var story = null;
    try {
      var raw = localStorage.getItem("bsmma_story_career_v2");
      if (raw) story = JSON.parse(raw);
    } catch (e) {}
    var losses = Math.max(0, (life.fights || 0) - (life.wins || 0));
    var recStr = (life.wins || 0) + "-" + losses;
    var totalKos = life.kos || (story ? (story.kos || 0) : 0);
    var storyAct = story ? ("ACT " + Math.min(6, Math.floor((story.boutIndex || 0) / 3) + 1)) : "NEW";
    var trophies = story && Array.isArray(story.trophies) ? story.trophies.length : 0;
    var badgeTxt = "CONTENDER";
    var badgeCls = "";
    if (story && story.isGoat) { badgeTxt = "G.O.A.T."; badgeCls = " champ"; }
    else if (story && story.isChampion) { badgeTxt = "UFC CHAMP"; badgeCls = " champ"; }
    else if (story && story.rank) { badgeTxt = "RANK #" + story.rank; }
    var fighterLine = story && story.fighterName ? ("CAREER: " + story.fighterName) : "START STORY MODE TO BUILD YOUR LEGACY";

    card.innerHTML =
      '<div class="mm-prof-head">' +
        '<span id="mm-prof-title" class="mm-prof-title"></span>' +
        '<span class="mm-prof-badge' + badgeCls + '">' + badgeTxt + '</span>' +
      '</div>' +
      '<div class="mm-prof-grid">' +
        '<div class="mm-prof-stat"><span class="mm-prof-val">' + recStr + '</span><span class="mm-prof-lbl">RECORD</span></div>' +
        '<div class="mm-prof-stat"><span class="mm-prof-val red">' + totalKos + '</span><span class="mm-prof-lbl">KOs</span></div>' +
        '<div class="mm-prof-stat"><span class="mm-prof-val gold">' + storyAct + '</span><span class="mm-prof-lbl">STORY</span></div>' +
        '<div class="mm-prof-stat"><span class="mm-prof-val gold">' + trophies + '</span><span class="mm-prof-lbl">TROPHIES</span></div>' +
      '</div>' +
      '<div class="mm-prof-foot"><span>' + fighterLine.replace(/</g, "&lt;") + '</span><span style="color:#ffee00;">' + (story ? (story.wins + "-" + story.losses) : "") + '</span></div>';

    var tEl = card.querySelector("#mm-prof-title");
    if (tEl && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
      window.BSMMA_FONT.render(tEl, "FIGHTER PROFILE", { color: "#ffffff", scale: 0.92, outline: false, shadow: true, letterSpacing: 1 });
    }
  }

  function renderTitleSplash() {
    var pill = el("ts-prompt-pill");
    if (pill && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
      window.BSMMA_FONT.render(pill, "PRESS ANY KEY OR CLICK TO START", {
        color: "#000000",
        scale: 1.25,
        outline: false,
        shadow: false,
        letterSpacing: 1
      });
    }
    scaleTitleSplashStage();
  }

  var splashDismissed = false;
  function dismissTitleSplash() {
    if (splashDismissed || uiState.activeScreen !== "title_splash") return;
    splashDismissed = true;
    if (window.BSMMA_SFX && typeof window.BSMMA_SFX.playFightStart === "function") {
      window.BSMMA_SFX.playFightStart();
    }
    // Unlock & immediately start Menu Soundtrack synchronously inside the user's start gesture!
    if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.startNow === "function") {
      window.BSMMA_MUSIC.startNow();
    }
    fadeWithAction(function () {
      showScreen("main");
      if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.sync === "function") {
        window.BSMMA_MUSIC.sync();
      }
    });
  }

  var MAIN_MENU_IDS = ["btn-nav-fight-now", "btn-nav-online", "btn-nav-story", "btn-nav-modes", "btn-nav-settings"];

  function renderMainMenu() {
    MAIN_MENU_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      var isSel = (idx === uiState.mainMenuIndex);
      btn.classList.toggle("selected", isSel);
      var pill = btn.querySelector(".mm-title-pill");
      var title = btn.getAttribute("data-mm-title") || "";
      if (pill && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(pill, title, {
          color: isSel ? "#000000" : "#ffffff",
          scale: 2.1,
          outline: false,
          shadow: !isSel,
          letterSpacing: 1
        });
      }
    });
    renderMainMenuProfileCard();
  }

  var isScreenTransitioning = false;
  var lastFadeStartMs = 0;

  function retriggerAnim(node, cls) {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  function fadeWithAction(midAction) {
    var now = Date.now();
    if (isScreenTransitioning || (now - lastFadeStartMs) < 260) {
      if (typeof midAction === "function") midAction();
      return;
    }
    lastFadeStartMs = now;
    var fade = el("bsmma-screen-wipe");
    if (!fade) {
      if (typeof midAction === "function") midAction();
      return;
    }
    isScreenTransitioning = true;
    fade.classList.add("active");
    setTimeout(function () {
      if (typeof midAction === "function") midAction();
      requestAnimationFrame(function () {
        fade.classList.remove("active");
      });
    }, 180);
    setTimeout(function () {
      isScreenTransitioning = false;
    }, 360);
  }

  function transitionToScreen(targetName) {
    if (uiState.activeScreen === targetName) return;
    fadeWithAction(function () { showScreen(targetName); });
  }

  function activateMainMenuItem(idx) {
    if (idx === 0) {
      uiState.activeMode = "fight_now";
      transitionToScreen("fight_now");
    } else if (idx === 1) {
      fadeWithAction(function () {
        showScreen("online");
        if (window.BSMMA_ONLINE_UI && typeof window.BSMMA_ONLINE_UI.openHub === "function") {
          window.BSMMA_ONLINE_UI.openHub();
        }
      });
    } else if (idx === 2) {
      fadeWithAction(function () {
        if (typeof window.openCareerMode === "function") window.openCareerMode(true);
      });
    } else if (idx === 3) {
      transitionToScreen("modes");
    } else if (idx === 4) {
      transitionToScreen("settings");
    }
  }

  function splitFighterName(fullName) {
    var parts = String(fullName || "FIGHTER").trim().split(/\s+/);
    if (parts.length <= 1) return { first: parts[0] || "", last: "" };
    return { first: parts[0], last: parts.slice(1).join(" ") };
  }

  // Compute authentic EA Sports UFC-style 5-star rating (uses real-life rating when defined)
  function computeStarRating(fighter) {
    if (fighter && typeof fighter.rating === "number" && fighter.rating > 0) {
      return Math.max(1.0, Math.min(5.0, Math.round(fighter.rating * 2) / 2));
    }
    var s = (fighter && fighter.stats) ? fighter.stats : {};
    var hp = Number(s.maxHp || 75);
    var pwr = Number(s.power || 1.0);
    var chin = Number(s.chin || 5);
    var spd = Number(s.speed || 5);
    // Weighted overall score calibrated so elite champions hit 4.5-5.0 and standard roster sits 3.5-4.0
    var score = ((hp - 55) / 65) * 0.25 + ((pwr - 0.7) / 1.05) * 0.35 + ((chin - 3) / 6) * 0.20 + ((spd - 4) / 5) * 0.20;
    var raw = 3.2 + Math.max(0, Math.min(1, score)) * 1.8;
    var halfSteps = Math.round(raw * 2) / 2;
    return Math.max(3.0, Math.min(5.0, halfSteps));
  }

  function renderStarsSvg(rating, side) {
    var out = "";
    // True geometric 5-point star polygon silhouette (straight horizontal top bar, zero internal lines)
    var starPath = "M12 1.5 L14.55 9.2 L22.6 9.2 L16.1 13.95 L18.55 21.6 L12 16.9 L5.45 21.6 L7.9 13.95 L1.4 9.2 L9.45 9.2 Z";
    for (var i = 1; i <= 5; i++) {
      if (rating >= i) {
        out += '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + starPath + '" fill="#ffee00"/></svg>';
      } else if (rating >= i - 0.5) {
        var gid = "hs_" + (side || "x") + "_" + i + "_" + Math.round(rating * 10);
        out += '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="' + gid + '"><stop offset="50%" stop-color="#ffee00" stop-opacity="1"/><stop offset="50%" stop-color="#ffee00" stop-opacity="0"/></linearGradient></defs><path d="' + starPath + '" fill="url(#' + gid + ')" stroke="#ffee00" stroke-width="1.35" stroke-linejoin="miter"/></svg>';
      } else {
        out += '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + starPath + '" fill="none" stroke="#ffee00" stroke-width="1.35" stroke-linejoin="miter" opacity="0.72"/></svg>';
      }
    }
    return out;
  }

  function syncGlobalFlags() {
    window.__TITLE_SPLASH_OPEN__ = (uiState.activeScreen === "title_splash");
    window.__FIGHT_NOW_OPEN__ = (uiState.activeScreen === "fight_now");
    window.__MODES_HUB_OPEN__ = (uiState.activeScreen === "modes");
    window.__POST_FIGHT_STATS_OPEN__ = (uiState.activeScreen === "post_fight");
    window.__STORY_CAREER_OPEN__ = false;
    window.__GRAND_PRIX_OPEN__ = (uiState.activeScreen === "grand_prix");
    window.__CAF_STUDIO_OPEN__ = false;
    window.__TALE_OF_TAPE_OPEN__ = (uiState.activeScreen === "tale_of_tape");
  }

  function showScreen(name) {
    uiState.activeScreen = name;
    syncGlobalFlags();

    var screens = {
      title_splash: el("screen-title-splash"),
      main: el("screen-main-menu"),
      fight_now: el("screen-fight-now"),
      modes: el("screen-modes"),
      grand_prix: el("screen-grand-prix"),
      tale_of_tape: el("screen-tale-of-tape"),
      settings: el("screen-settings"),
      post_fight: el("screen-post-fight")
    };
    Object.keys(screens).forEach(function (k) {
      if (screens[k]) screens[k].hidden = (k !== name);
    });

    if (name !== "in_fight") {
      if (typeof window.stopAllFightAudio === "function") window.stopAllFightAudio();
      if (window.__BSMMA_VICTORY_ROAR__) {
        try { window.__BSMMA_VICTORY_ROAR__.pause(); window.__BSMMA_VICTORY_ROAR__.currentTime = 0; } catch (e) {}
        window.__BSMMA_VICTORY_ROAR__ = null;
      }
      if (name !== "title_splash" && name !== "tale_of_tape" && window.BSMMA_MUSIC) {
        if (typeof window.BSMMA_MUSIC.setFightSuppressed === "function") window.BSMMA_MUSIC.setFightSuppressed(false);
        if (typeof window.BSMMA_MUSIC.sync === "function") window.BSMMA_MUSIC.sync();
      }
    }
    if (name === "title_splash") {
      renderTitleSplash();
    }
    if (name === "main") {
      renderMainMenu();
      scaleMainMenuStage();
    }
    if (name === "fight_now") {
      uiState.selectStep = 0;
      renderFightNow(false);
      scaleFightNowStage();
      var g1 = el("p1-list"), g2 = el("p2-list");
      if (g1) g1.scrollTop = 0;
      if (g2) g2.scrollTop = 0;
    }
    if (name === "modes") {
      renderExtraModes();
      scaleModesStage();
    }
    if (name === "grand_prix") {
      renderGrandPrix();
      scaleGrandPrixStage();
    }
    if (name === "tale_of_tape") {
      scaleTaleOfTapeStage();
    }
    if (name === "settings") {
      if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.sync === "function") {
      window.BSMMA_MUSIC.sync();
    }
    renderSettings();
      scaleSettingsStage();
    }
    if (name === "post_fight") {
      if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.setFightSuppressed === "function") {
        window.BSMMA_MUSIC.setFightSuppressed(false);
        if (typeof window.BSMMA_MUSIC.sync === "function") window.BSMMA_MUSIC.sync();
      }
      renderPostFight();
    }
  }

  var gridsBuilt = false;

  function getFightNowFighters() {
    var list = fighters.slice();
    var customs = (window.__CUSTOM_FIGHTERS__ && Array.isArray(window.__CUSTOM_FIGHTERS__.custom))
      ? window.__CUSTOM_FIGHTERS__.custom
      : [];
    customs.forEach(function (c) {
      if (!c || !c.id || Number(c.id) >= 950) return;
      var pUri = c.portraitUrl || c.portrait || (c.assets && c.assets.portrait) || "";
      list.push({
        id: "caf_" + c.id,
        name: String(c.name || "CUSTOM FIGHTER").toUpperCase(),
        p1EngineId: Number(c.id),
        p2EngineId: Number(c.id),
        portrait: pUri,
        faceOffP1: c.faceOffP1 || "",
        faceOffP2: c.faceOffP2 || "",
        isCAF: true,
        stats: {
          maxHp: c.maxHp || 80,
          power: c.power || 1.15,
          chin: c.chin || 5,
          speed: c.speed || 5
        }
      });
    });
    return list;
  }

  function resolvePortraitSrc(p) {
    if (!p) return "";
    if (p.indexOf("data:") === 0 || p.indexOf("http") === 0 || p.indexOf("./") === 0) return p;
    return "./" + p;
  }

  function buildPortraitGrids() {
    if (gridsBuilt) return;
    gridsBuilt = true;
    var fnList = getFightNowFighters();

    ["p1", "p2"].forEach(function (side) {
      var listEl = el(side + "-list");
      if (!listEl) return;
      listEl.innerHTML = "";
      fnList.forEach(function (item, idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fn-portrait-tile" + (item.isCAF ? " is-caf-tile" : "");
        btn.title = item.name + (item.isCAF ? " [CAF]" : "") + " (" + computeStarRating(item).toFixed(1) + "★)";
        btn.setAttribute("data-idx", String(idx));
        var img = document.createElement("img");
        img.className = "px-img";
        img.src = resolvePortraitSrc(item.portrait);
        img.alt = item.name;
        btn.appendChild(img);
        btn.onclick = function () {
          if (side === "p1") uiState.p1Index = idx;
          else uiState.p2Index = idx;
          renderFightNow(false);
        };
        listEl.appendChild(btn);
      });
    });
  }

  var lastRenderedFighter = { p1: -1, p2: -1 };

  function renderFighterSide(side, fighterIndex, isP1, scrollSelectedIntoView) {
    var fnList = getFightNowFighters();
    var f = fnList[fighterIndex] || fnList[0];
    if (!f) return;

    var changed = (lastRenderedFighter[side] !== -1 && lastRenderedFighter[side] !== fighterIndex);
    lastRenderedFighter[side] = fighterIndex;

    var split = splitFighterName(f.name);
    el(side + "-first-name").textContent = split.first;
    el(side + "-last-name").textContent = split.last || "";
    var stars = computeStarRating(f);
    var starsEl = el(side + "-stars");
    starsEl.innerHTML = renderStarsSvg(stars, side);
    starsEl.title = stars.toFixed(1) + " / 5.0 Stars";

    var faceImg = el(side + "-faceoff-img");
    var swapCls = isP1 ? "fn-anim-swap-p1" : "fn-anim-swap-p2";
    var triggerFaceSwap = function () {
      if (!faceImg) return;
      faceImg.style.visibility = "";
      if (changed) {
        faceImg.classList.remove("fn-anim-lock");
        retriggerAnim(faceImg, swapCls);
      }
    };

    if (faceImg) {
      if (f.isCAF && (isP1 ? f.faceOffP1 : f.faceOffP2)) {
        faceImg.__bsmmaRenderReq = (faceImg.__bsmmaRenderReq || 0) + 1;
        faceImg.src = isP1 ? f.faceOffP1 : f.faceOffP2;
        triggerFaceSwap();
      } else if (window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.renderFighterFaceOff === "function") {
        var syncDone = false;
        window.BSMMA_RENDERER.renderFighterFaceOff(faceImg, f, isP1, function () {
          syncDone = true;
          triggerFaceSwap();
        });
        // If loading asynchronously (first time picking this fighter), hide the old sprite
        // so it NEVER slides in before the new fighter sprite is ready!
        if (!syncDone && changed) {
          faceImg.classList.remove("fn-anim-lock");
          faceImg.classList.remove(swapCls);
          faceImg.style.visibility = "hidden";
        }
      } else {
        triggerFaceSwap();
      }
    }

    if (changed) {
      var nameplate = el(side + "-first-name") && el(side + "-first-name").closest(".fn-nameplate");
      if (nameplate) retriggerAnim(nameplate, "fn-anim-name");
      if (starsEl) retriggerAnim(starsEl, "fn-anim-stars");
    }

    if (window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.prewarmFighters === "function") {
      window.BSMMA_RENDERER.prewarmFighters(fighters);
    }

    var listEl = el(side + "-list");
    if (listEl) {
      var tiles = listEl.querySelectorAll(".fn-portrait-tile");
      tiles.forEach(function (t, idx) {
        var sel = (idx === fighterIndex);
        t.classList.toggle("selected", sel);
        if (sel && scrollSelectedIntoView && typeof t.scrollIntoView === "function") {
          t.scrollIntoView({ block: "nearest", behavior: "auto" });
        }
      });
    }
  }

  function renderPixelButtons() {
    if (!window.BSMMA_FONT || typeof window.BSMMA_FONT.render !== "function") return;
    // Bottom primary button: "SELECT" while picking P1/P2, "FIGHT" once both are locked in!
    // Drop shadow only — NO black stroke on button text!
    var fightBtn = el("btn-start-fight");
    if (fightBtn) {
      var actionLabel = uiState.selectStep >= 2 ? "FIGHT" : "SELECT";
      fightBtn.setAttribute("aria-label", actionLabel);
      window.BSMMA_FONT.render(fightBtn, actionLabel, { color: "#ffffff", scale: 2, outline: false, shadow: true, letterSpacing: 2 });
    }
    // BACK button (crisp red native 16-bit font-80.png, drop shadow only)
    var backBtn = el("btn-fn-back");
    if (backBtn) {
      var backInner = backBtn.querySelector(".fn-pill-inner");
      if (backInner) window.BSMMA_FONT.render(backInner, "BACK", { color: "#ff2442", scale: 1, outline: false, shadow: true, letterSpacing: 1 });
    }
    // Top-left utility buttons (white when active, crimson red when inactive, drop shadow only)
    ["btn-mode-1p", "btn-mode-2p", "btn-diff-1", "btn-diff-2", "btn-diff-3", "btn-random", "btn-fn-caf", "btn-fn-rename-caf"].forEach(function (id) {
      var b = el(id);
      if (!b) return;
      var inner = b.querySelector(".fn-pill-inner");
      if (!inner) return;
      var label = inner.getAttribute("data-px-label") || b.getAttribute("aria-label") || "";
      var isActive = b.classList.contains("active");
      window.BSMMA_FONT.render(inner, label, {
        color: isActive ? "#ffffff" : "#ff2442",
        scale: 0.72,
        outline: false,
        shadow: true,
        letterSpacing: 1
      });
    });
  }

  function renderFightNow(scrollIntoView) {
    uiState.inFight = false;
    buildPortraitGrids();
    renderFighterSide("p1", uiState.p1Index, true, scrollIntoView === "p1" || scrollIntoView === true);
    renderFighterSide("p2", uiState.p2Index, false, scrollIntoView === "p2" || scrollIntoView === true);

    var g1 = el("p1-list"), g2 = el("p2-list");
    if (g1) {
      g1.classList.toggle("picking-active", uiState.selectStep === 0);
      g1.classList.toggle("picking-inactive", uiState.selectStep === 1);
    }
    if (g2) {
      g2.classList.toggle("picking-active", uiState.selectStep === 1);
      g2.classList.toggle("picking-inactive", uiState.selectStep === 0);
    }

    el("btn-mode-1p").classList.toggle("active", !uiState.twoPlayer);
    el("btn-mode-2p").classList.toggle("active", uiState.twoPlayer);

    var diffSec = el("diff-section");
    var diffSep = el("diff-sep");
    if (diffSec) diffSec.style.display = uiState.twoPlayer ? "none" : "flex";
    if (diffSep) diffSep.style.display = uiState.twoPlayer ? "none" : "inline-block";
    [1, 2, 3].forEach(function (d) {
      var b = el("btn-diff-" + d);
      if (b) b.classList.toggle("active", uiState.difficulty === d);
    });

    var fnListNow = getFightNowFighters();
    var p1Cur = fnListNow[uiState.p1Index];
    var p2Cur = fnListNow[uiState.p2Index];
    var renBtn = el("btn-fn-rename-caf");
    if (renBtn) {
      var activeCaf = (uiState.selectStep === 1 && p2Cur && p2Cur.isCAF) ? p2Cur
                    : (p1Cur && p1Cur.isCAF) ? p1Cur
                    : (p2Cur && p2Cur.isCAF) ? p2Cur : null;
      renBtn.hidden = !activeCaf;
      renBtn.setAttribute("data-caf-id", activeCaf ? String(activeCaf.p1EngineId) : "");
      renBtn.setAttribute("data-caf-name", activeCaf ? activeCaf.name : "");
    }
    renderPixelButtons();

    var modeBanner = el("fn-mode-banner");
    if (modeBanner) {
      if (uiState.activeMode === "classic_boxing" || uiState.activeMode === "sparring" || uiState.activeMode === "kickboxing") {
        modeBanner.hidden = false;
        var mText = uiState.activeMode === "classic_boxing"
          ? "CLASSIC BOXING"
          : (uiState.activeMode === "kickboxing" ? "KICKBOXING" : "TRAINING LAB");
        if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
          window.BSMMA_FONT.render(modeBanner, mText, { color: "#ffee00", scale: 0.72, outline: false, shadow: true, letterSpacing: 1 });
        } else {
          modeBanner.textContent = mText;
        }
      } else {
        modeBanner.hidden = true;
      }
    }

    var v = venues[uiState.venueIndex] || venues[0];
    if (v) {
      el("venue-preview").src = "./" + v.preview;
      el("venue-preview").alt = v.name;
      if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(el("venue-count"), (uiState.venueIndex + 1) + "/" + venues.length, { color: "#ffffff", scale: 0.62, shadow: true, letterSpacing: 1 });
        window.BSMMA_FONT.render(el("venue-name"), v.name, { color: "#ffffff", scale: 0.72, shadow: true, letterSpacing: 1 });
      } else {
        el("venue-count").textContent = (uiState.venueIndex + 1) + "/" + venues.length;
        el("venue-name").textContent = v.name;
      }
    }
  }

  function applyMute(muted) {
    uiState.muted = !!muted;
    window.__BSMMA_MUTED__ = uiState.muted;
    try {
      if (window.Howler && typeof window.Howler.mute === "function") {
        window.Howler.mute(uiState.muted);
      }
      var HX = window.__SB_HX__;
      var Eng = HX && HX["com.stencyl.Engine"];
      var Script = HX && HX["com.stencyl.behavior.Script"];
      if (Eng && Eng.engine && Eng.engine.gameAttributes && Eng.engine.gameAttributes.h) {
        Eng.engine.gameAttributes.h.Mute = uiState.muted;
      }
      if (Script && typeof Script.setVolumeForAllSounds === "function") {
        Script.setVolumeForAllSounds(uiState.muted ? 0 : 1);
      }
    } catch (e) {}
    if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.sync === "function") {
      window.BSMMA_MUSIC.sync();
    }
    renderSettings();
  }

  var SETTINGS_IDS = ["btn-set-audio", "btn-set-controls", "btn-set-display"];

  function isFullscreenActive() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function toggleFullscreen() {
    try {
      if (isFullscreenActive()) {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        var root = document.documentElement;
        if (root.requestFullscreen) root.requestFullscreen();
        else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      }
    } catch (e) {}
    setTimeout(renderSettings, 120);
  }

  function renderSettings() {
    if (uiState.settingsIndex >= SETTINGS_IDS.length) uiState.settingsIndex = 0;

    if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
      var hdr = el("set-header-title");
      if (hdr) window.BSMMA_FONT.render(hdr, "SETTINGS", { color: "#ffffff", scale: 2.5, outline: false, shadow: true, letterSpacing: 2 });
      var backBtn = el("btn-settings-back");
      if (backBtn) {
        var backInner = backBtn.querySelector(".fn-pill-inner");
        if (backInner) window.BSMMA_FONT.render(backInner, "BACK", { color: "#ff2442", scale: 1, outline: false, shadow: true, letterSpacing: 1 });
      }
      // Render all right-panel headings using the same 16-bit title font
      [
        { id: "set-pane-title-0", text: "AUDIO", color: "#ffffff", scale: 1.6 },
        { id: "set-pane-title-1", text: "CONTROLS", color: "#ffffff", scale: 1.6 },
        { id: "set-pane-title-2", text: "DISPLAY", color: "#ffffff", scale: 1.6 },
        { id: "set-ctrl-head-1p", text: "1P VS CPU", color: "#ff425c", scale: 0.95 },
        { id: "set-ctrl-head-2p", text: "2P LOCAL", color: "#60a5fa", scale: 0.95 }
      ].forEach(function (h) {
        var node = el(h.id);
        if (node) window.BSMMA_FONT.render(node, h.text, { color: h.color, scale: h.scale, outline: false, shadow: true, letterSpacing: 1 });
      });
    }

    SETTINGS_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      var isSel = (idx === uiState.settingsIndex);
      btn.classList.toggle("selected", isSel);
      var pill = btn.querySelector(".mm-title-pill");
      var title = btn.getAttribute("data-set-title") || "";
      if (pill && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(pill, title, {
          color: isSel ? "#000000" : "#ffffff",
          scale: 2.0,
          outline: false,
          shadow: !isSel,
          letterSpacing: 1
        });
      }
      var pane = el("set-pane-" + idx);
      if (pane) pane.hidden = !isSel;
    });

    var muteBtn = el("btn-toggle-mute");
    if (muteBtn) {
      muteBtn.classList.toggle("active", !uiState.muted);
      var muteInner = muteBtn.querySelector(".fn-pill-inner");
      if (muteInner && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(muteInner, uiState.muted ? "MUTED" : "ON", {
          color: uiState.muted ? "#ff2442" : "#ffffff",
          scale: 0.9,
          outline: false,
          shadow: true,
          letterSpacing: 1
        });
      }
    }

    var fsOn = isFullscreenActive();
    var musicBtn = el("btn-toggle-music");
    if (musicBtn && window.BSMMA_MUSIC) {
      var mOn = window.BSMMA_MUSIC.isEnabled();
      musicBtn.classList.toggle("active", mOn);
      var musicInner = musicBtn.querySelector(".fn-pill-inner");
      if (musicInner && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(musicInner, mOn ? "ON" : "OFF", {
          color: mOn ? "#ffffff" : "#ff2442",
          scale: 0.9,
          outline: false,
          shadow: true,
          letterSpacing: 1
        });
      }
    }

    var touchBtn = el("btn-toggle-touch");
    if (touchBtn) {
      var tMode = (localStorage.getItem("bsmma_touch_mode") || "auto").toUpperCase();
      touchBtn.classList.toggle("active", tMode !== "OFF");
      var touchInner = touchBtn.querySelector(".fn-pill-inner");
      if (touchInner && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(touchInner, tMode, {
          color: tMode === "OFF" ? "#ff2442" : "#ffffff",
          scale: 0.9,
          outline: false,
          shadow: true,
          letterSpacing: 1
        });
      }
    }

    var fsBtn = el("btn-toggle-fullscreen");
    if (fsBtn) {
      fsBtn.classList.toggle("active", fsOn);
      var fsInner = fsBtn.querySelector(".fn-pill-inner");
      if (fsInner && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(fsInner, fsOn ? "ON" : "OFF", {
          color: fsOn ? "#ffffff" : "#ff2442",
          scale: 0.9,
          outline: false,
          shadow: true,
          letterSpacing: 1
        });
      }
    }
  }

  function renderPostFight() {
    var s = uiState.postSummary;
    if (!s) return;
    var winnerTxt = s.draw ? "DRAW" : (s.won ? (s.p1Name + " WINS") : (s.p2Name + " WINS"));
    el("post-title").textContent = winnerTxt;
    el("post-method").textContent = s.methodLabel || s.method || "";
    var st = s.stats || {};
    el("post-stats").textContent =
      s.p1Name + " vs " + s.p2Name + "\n" +
      "Strikes: " + (st.p1Strikes || 0) + " - " + (st.p2Strikes || 0) + "\n" +
      "Kicks: " + (st.p1Kicks || 0) + " - " + (st.p2Kicks || 0) + "\n" +
      "Knockdowns: " + (st.p1Kds || 0) + " - " + (st.p2Kds || 0) + "\n" +
      "Counters: " + (st.p1Counters || 0) + " - " + (st.p2Counters || 0) + "\n" +
      "Max Combo: " + (st.p1MaxCombo || 0) + " - " + (st.p2MaxCombo || 0);

    var judgeEl = el("post-judges");
    if (judgeEl) {
      if (s.method === "DECISION" && Array.isArray(s.judgeCards) && s.judgeCards.length) {
        judgeEl.hidden = false;
        judgeEl.textContent = s.judgeCards.map(function (r) {
          var sc = (r.judges || []).map(function (j) { return j.short + ":" + j.p1 + "-" + j.p2; }).join(" ");
          return "RD " + r.round + " [" + sc + "] — " + (r.explanation || "");
        }).join("\n");
      } else {
        judgeEl.hidden = true;
        judgeEl.textContent = "";
      }
    }
  }

  // ==================== EXTRA MODES HUB ====================
  var EXTRA_MODE_IDS = ["btn-mode-gp", "btn-mode-tuf", "btn-mode-boxing", "btn-mode-training", "btn-mode-kickboxing"];

  function renderExtraModes() {
    if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
      var hdr = el("modes-header-title");
      if (hdr) window.BSMMA_FONT.render(hdr, "EXTRA MODES", { color: "#ffffff", scale: 2.5, outline: false, shadow: true, letterSpacing: 2 });
      var backBtn = el("btn-modes-back");
      if (backBtn) {
        var backInner = backBtn.querySelector(".fn-pill-inner");
        if (backInner) window.BSMMA_FONT.render(backInner, "BACK", { color: "#ff2442", scale: 1, outline: false, shadow: true, letterSpacing: 1 });
      }
      [
        { id: "em-pane-title-0", text: "PRIDE GRAND PRIX" },
        { id: "em-pane-title-1", text: "THE ULTIMATE FIGHTER" },
        { id: "em-pane-title-2", text: "CLASSIC BOXING" },
        { id: "em-pane-title-3", text: "TRAINING LAB" },
        { id: "em-pane-title-4", text: "KICKBOXING" }
      ].forEach(function (h) {
        var n = el(h.id);
        if (n) window.BSMMA_FONT.render(n, h.text, { color: "#ffffff", scale: 1.4, outline: false, shadow: true, letterSpacing: 1 });
      });
      ["btn-em-play-0", "btn-em-play-1", "btn-em-play-2", "btn-em-play-3", "btn-em-play-4"].forEach(function (pid) {
        var pb = el(pid);
        if (pb) window.BSMMA_FONT.render(pb, "PLAY", { color: "#ffffff", scale: 2, outline: false, shadow: true, letterSpacing: 2 });
      });
    }

    EXTRA_MODE_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      var isSel = (idx === uiState.modesIndex);
      btn.classList.toggle("selected", isSel);
      var pill = btn.querySelector(".mm-title-pill");
      var title = btn.getAttribute("data-em-title") || "";
      if (pill && window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
        window.BSMMA_FONT.render(pill, title, {
          color: isSel ? "#000000" : "#ffffff",
          scale: title.length > 16 ? 1.45 : 1.75,
          outline: false,
          shadow: !isSel,
          letterSpacing: 1
        });
      }
      var pane = el("em-pane-" + idx);
      if (pane) pane.hidden = !isSel;
    });
  }

  function launchExtraMode(idx) {
    if (idx === 0) {
      // Real PRIDE Grand Prix (Spinning Wheel) ported from streetbeefs
      fadeWithAction(function () {
        if (typeof window.openGrandPrixMode === "function") window.openGrandPrixMode();
      });
    } else if (idx === 1) {
      // The Ultimate Fighter (TUF 8-Fighter Bracket: TUF APEX -> UFC Octagon Final)
      uiState.gp.phase = "select";
      uiState.gp.eliminated = false;
      transitionToScreen("grand_prix");
    } else if (idx === 2) {
      uiState.activeMode = "classic_boxing";
      transitionToScreen("fight_now");
    } else if (idx === 3) {
      uiState.activeMode = "sparring";
      transitionToScreen("fight_now");
    } else if (idx === 4) {
      uiState.activeMode = "kickboxing";
      transitionToScreen("fight_now");
    }
  }

  // ==================== GRAND PRIX TOURNAMENT ====================
  var gpGridBuilt = false;

  function buildGpGrid() {
    if (gpGridBuilt) return;
    gpGridBuilt = true;
    var grid = el("gp-roster-grid");
    if (!grid) return;
    grid.innerHTML = "";
    fighters.forEach(function (item, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fn-portrait-tile";
      btn.title = item.name;
      var img = document.createElement("img");
      img.className = "px-img";
      img.src = "./" + item.portrait;
      img.alt = item.name;
      btn.appendChild(img);
      btn.onclick = function () {
        uiState.gp.fighterIndex = idx;
        renderGrandPrix();
      };
      grid.appendChild(btn);
    });
  }

  function initGpBracket() {
    var pool = [];
    for (var i = 0; i < fighters.length; i++) {
      if (i !== uiState.gp.fighterIndex) pool.push(i);
    }
    for (var j = pool.length - 1; j > 0; j--) {
      var r = Math.floor(Math.random() * (j + 1));
      var tmp = pool[j]; pool[j] = pool[r]; pool[r] = tmp;
    }
    var opps = pool.slice(0, 7);
    uiState.gp.round = 0;
    uiState.gp.eliminated = false;
    uiState.gp.qf = [
      { a: uiState.gp.fighterIndex, b: opps[0], winner: -1 },
      { a: opps[1], b: opps[2], winner: -1 },
      { a: opps[3], b: opps[4], winner: -1 },
      { a: opps[5], b: opps[6], winner: -1 }
    ];
    uiState.gp.sf = [
      { a: -1, b: -1, winner: -1 },
      { a: -1, b: -1, winner: -1 }
    ];
    uiState.gp.finalMatch = { a: -1, b: -1, winner: -1 };
    uiState.gp.phase = "bracket";
  }

  function advanceGpAfterMatch(playerWon) {
    var gp = uiState.gp;
    if (!playerWon) {
      gp.eliminated = true;
      gp.phase = "bracket";
      return;
    }
    function pickRandomWinner(m) {
      return Math.random() < 0.5 ? m.a : m.b;
    }
    if (gp.round === 0) {
      gp.qf[0].winner = gp.fighterIndex;
      gp.qf[1].winner = pickRandomWinner(gp.qf[1]);
      gp.qf[2].winner = pickRandomWinner(gp.qf[2]);
      gp.qf[3].winner = pickRandomWinner(gp.qf[3]);
      gp.sf[0] = { a: gp.qf[0].winner, b: gp.qf[1].winner, winner: -1 };
      gp.sf[1] = { a: gp.qf[2].winner, b: gp.qf[3].winner, winner: -1 };
      gp.round = 1;
      gp.phase = "bracket";
    } else if (gp.round === 1) {
      gp.sf[0].winner = gp.fighterIndex;
      gp.sf[1].winner = pickRandomWinner(gp.sf[1]);
      gp.finalMatch = { a: gp.sf[0].winner, b: gp.sf[1].winner, winner: -1 };
      gp.round = 2;
      gp.phase = "bracket";
    } else {
      gp.finalMatch.winner = gp.fighterIndex;
      gp.phase = "champion";
    }
  }

  function getCurrentGpOpponentIndex() {
    var gp = uiState.gp;
    if (gp.round === 0 && gp.qf[0]) return gp.qf[0].b;
    if (gp.round === 1 && gp.sf[0]) return gp.sf[0].b;
    if (gp.round === 2 && gp.finalMatch) return gp.finalMatch.b;
    return (gp.fighterIndex + 1) % fighters.length;
  }

  function renderGrandPrix() {
    buildGpGrid();
    var gp = uiState.gp;

    if (window.BSMMA_FONT && typeof window.BSMMA_FONT.render === "function") {
      var hdr = el("gp-header-title");
      if (hdr) window.BSMMA_FONT.render(hdr, "THE ULTIMATE FIGHTER", { color: "#ffffff", scale: 2.15, outline: false, shadow: true, letterSpacing: 2 });
      var backBtn = el("btn-gp-back");
      if (backBtn) {
        var bi = backBtn.querySelector(".fn-pill-inner");
        if (bi) window.BSMMA_FONT.render(bi, "BACK", { color: "#ff2442", scale: 1, outline: false, shadow: true, letterSpacing: 1 });
      }
      var enterBtn = el("btn-gp-enter");
      if (enterBtn) window.BSMMA_FONT.render(enterBtn, "START", { color: "#ffffff", scale: 2, outline: false, shadow: true, letterSpacing: 2 });
      var nextBtn = el("btn-gp-next-fight");
      if (nextBtn) window.BSMMA_FONT.render(nextBtn, gp.eliminated ? "NEW SEASON" : "NEXT FIGHT", { color: "#ffffff", scale: 1.85, outline: false, shadow: true, letterSpacing: 2 });
      var newBtn = el("btn-gp-new");
      if (newBtn) window.BSMMA_FONT.render(newBtn, "NEW SEASON", { color: "#ffffff", scale: 1.75, outline: false, shadow: true, letterSpacing: 2 });
      var champTitle = el("gp-champ-title");
      if (champTitle) window.BSMMA_FONT.render(champTitle, "TUF CHAMPION", { color: "#ffee00", scale: 2.3, outline: false, shadow: true, letterSpacing: 2 });
    }

    el("gp-phase-select").hidden = (gp.phase !== "select");
    el("gp-phase-bracket").hidden = (gp.phase !== "bracket");
    el("gp-phase-champion").hidden = (gp.phase !== "champion");

    if (gp.phase === "select") {
      var f = fighters[gp.fighterIndex] || fighters[0];
      if (f) {
        var sp = splitFighterName(f.name);
        el("gp-first-name").textContent = sp.first;
        el("gp-last-name").textContent = sp.last || "";
        el("gp-stars").innerHTML = renderStarsSvg(computeStarRating(f), "gp");
        var img = el("gp-faceoff-img");
        if (img && window.BSMMA_RENDERER) window.BSMMA_RENDERER.renderFighterFaceOff(img, f, true);
      }
      [1, 2, 3].forEach(function (d) {
        var b = el("btn-gp-diff-" + d);
        if (!b) return;
        b.classList.toggle("active", gp.difficulty === d);
        var inner = b.querySelector(".fn-pill-inner");
        var lbl = inner && inner.getAttribute("data-px-label");
        if (inner && lbl && window.BSMMA_FONT) {
          window.BSMMA_FONT.render(inner, lbl, { color: gp.difficulty === d ? "#ffffff" : "#ff2442", scale: 0.72, outline: false, shadow: true, letterSpacing: 1 });
        }
      });
      var tiles = el("gp-roster-grid") ? el("gp-roster-grid").querySelectorAll(".fn-portrait-tile") : [];
      tiles.forEach(function (t, i) { t.classList.toggle("selected", i === gp.fighterIndex); });
    } else if (gp.phase === "bracket") {
      var cols = el("gp-bracket-cols");
      if (cols) {
        function slotHtml(fIdx, winnerIdx) {
          if (fIdx < 0 || !fighters[fIdx]) {
            return '<div class="gp-slot"><span>TBD</span></div>';
          }
          var ft = fighters[fIdx];
          var isP = (fIdx === gp.fighterIndex);
          var elim = (winnerIdx >= 0 && winnerIdx !== fIdx) || (isP && gp.eliminated);
          return '<div class="gp-slot' + (isP ? ' is-player' : '') + (elim ? ' eliminated' : '') + '">' +
            '<img src="./' + ft.portrait + '" alt=""><span>' + ft.name + '</span></div>';
        }
        function matchHtml(m, isActive) {
          return '<div class="gp-match-card' + (isActive ? ' active-match' : '') + '">' +
            slotHtml(m.a, m.winner) + slotHtml(m.b, m.winner) + '</div>';
        }
        cols.innerHTML =
          '<div class="gp-round-col"><div id="gp-rh-0" class="gp-round-heading"></div><div class="gp-round-matches">' +
            gp.qf.map(function (m, i) { return matchHtml(m, !gp.eliminated && gp.round === 0 && i === 0); }).join("") +
          '</div></div>' +
          '<div class="gp-round-col"><div id="gp-rh-1" class="gp-round-heading"></div><div class="gp-round-matches">' +
            gp.sf.map(function (m, i) { return matchHtml(m, !gp.eliminated && gp.round === 1 && i === 0); }).join("") +
          '</div></div>' +
          '<div class="gp-round-col"><div id="gp-rh-2" class="gp-round-heading"></div><div class="gp-round-matches">' +
            matchHtml(gp.finalMatch, !gp.eliminated && gp.round === 2) +
          '</div></div>';
        if (window.BSMMA_FONT) {
          window.BSMMA_FONT.render(el("gp-rh-0"), "QUARTERFINALS", { color: "#ffee00", scale: 0.9, outline: false, shadow: true, letterSpacing: 1 });
          window.BSMMA_FONT.render(el("gp-rh-1"), "SEMIFINALS",    { color: "#ffee00", scale: 0.9, outline: false, shadow: true, letterSpacing: 1 });
          window.BSMMA_FONT.render(el("gp-rh-2"), "FINAL",         { color: "#ffee00", scale: 0.9, outline: false, shadow: true, letterSpacing: 1 });
        }
      }
    } else if (gp.phase === "champion") {
      var cf = fighters[gp.fighterIndex] || fighters[0];
      var sub = el("gp-champ-sub");
      if (sub && cf) sub.textContent = cf.name + " — UNDEFEATED ULTIMATE FIGHTER CHAMPION";
    }
  }

  // ==================== TALE OF THE TAPE & SMOOTH FADE INTO FIGHT ====================
  var totAudio = null;
  var totDelayTimer = null;

  function stopTaleOfTapeAudio() {
    if (totDelayTimer) { clearTimeout(totDelayTimer); totDelayTimer = null; }
    if (totAudio) {
      try { totAudio.pause(); totAudio.currentTime = 0; } catch (e) {}
      totAudio = null;
    }
  }

  function openTaleOfTape(cfg) {
    uiState.pendingFight = cfg;
    fadeWithAction(function () {
      showScreen("tale_of_tape");
      var f1 = cfg.f1, f2 = cfg.f2, v = cfg.venue;

      var stage = el("tot-stage");
      if (stage && v) {
        var bgPath = v.background || v.preview;
        var resolvedBg = (window.BSMMA_RESOLVE_ASSET && bgPath) ? window.BSMMA_RESOLVE_ASSET("./" + bgPath) : ("./" + bgPath);
        stage.style.backgroundImage = "url('" + resolvedBg + "')";
      }

      if (window.BSMMA_RENDERER) {
        window.BSMMA_RENDERER.renderFighterFaceOff(el("tot-p1-img"), f1, true);
        window.BSMMA_RENDERER.renderFighterFaceOff(el("tot-p2-img"), f2, false);
      }

      if (window.BSMMA_FONT) {
        window.BSMMA_FONT.render(el("tot-header-title"), "TALE OF THE TAPE", { color: "#ffffff", scale: 1.45, outline: false, shadow: true, letterSpacing: 1 });
        window.BSMMA_FONT.render(el("btn-tot-continue"), "CONTINUE", { color: "#ffffff", scale: 1.85, outline: false, shadow: true, letterSpacing: 2 });
      }

      var subTxt = (cfg.subtitle ? (cfg.subtitle + "  •  ") : "") + (v ? v.name : "UFC OCTAGON");
      el("tot-venue-sub").textContent = subTxt;
      el("tot-p1-name").textContent = f1.name;
      el("tot-p2-name").textContent = f2.name;

      var s1 = f1.stats || {}, s2 = f2.stats || {};
      var rows = [
        { label: "RATING", v1: computeStarRating(f1).toFixed(1) + "★", v2: computeStarRating(f2).toFixed(1) + "★", p1: computeStarRating(f1) / 5, p2: computeStarRating(f2) / 5 },
        { label: "MAX HP", v1: String(Math.round(s1.maxHp || 75)), v2: String(Math.round(s2.maxHp || 75)), p1: (s1.maxHp || 75) / 130, p2: (s2.maxHp || 75) / 130 },
        { label: "POWER",  v1: Math.round((s1.power || 1) * 100), v2: Math.round((s2.power || 1) * 100), p1: (s1.power || 1) / 1.8, p2: (s2.power || 1) / 1.8 },
        { label: "CHIN",   v1: String(s1.chin || 5),  v2: String(s2.chin || 5),  p1: (s1.chin || 5) / 10, p2: (s2.chin || 5) / 10 },
        { label: "SPEED",  v1: String(s1.speed || 5), v2: String(s2.speed || 5), p1: (s1.speed || 5) / 10, p2: (s2.speed || 5) / 10 }
      ];
      el("tot-stats-rows").innerHTML = rows.map(function (r) {
        var w1 = Math.max(12, Math.min(100, Math.round(r.p1 * 100)));
        var w2 = Math.max(12, Math.min(100, Math.round(r.p2 * 100)));
        return '<div class="tot-stat-row">' +
          '<div class="tot-stat-vals"><span class="p1-val">' + r.v1 + '</span><span class="stat-lbl">' + r.label + '</span><span class="p2-val">' + r.v2 + '</span></div>' +
          '<div class="tot-bar-track"><div class="tot-bar-half p1"><div class="tot-bar-fill p1" style="width:' + w1 + '%"></div></div><div class="tot-bar-half p2"><div class="tot-bar-fill p2" style="width:' + w2 + '%"></div></div></div>' +
        '</div>';
      }).join("");

      stopTaleOfTapeAudio();
      if (!uiState.muted) {
        totDelayTimer = setTimeout(function () {
          if (uiState.activeScreen !== "tale_of_tape") return;
          try {
            var a = new Audio("./assets/audio/tale_of_the_tape.mp3");
            a.volume = 0.85;
            a.onended = function () {
              if (uiState.activeScreen === "tale_of_tape") proceedFromTaleOfTape();
            };
            totAudio = a;
            a.play().catch(function () {});
          } catch (e) {}
        }, 350);
      }
    });
  }

  function proceedFromTaleOfTape() {
    var cfg = uiState.pendingFight;
    if (!cfg) return;
    uiState.pendingFight = null;
    stopTaleOfTapeAudio();

    fadeWithAction(function () {
      window.__EXTRA_MODE_FIGHT__ = cfg.extraMode || null;
      window.__GRAND_PRIX_FIGHT__ = cfg.gpFight || null;

      uiState.inFight = true;
      showScreen("in_fight");

      if (typeof window.startCustomFight === "function") {
        window.startCustomFight(cfg.f1.p1EngineId, cfg.f2.p2EngineId, cfg.difficulty, cfg.venue ? cfg.venue.id : "ufc", !!cfg.twoPlayer, {
          _skipTape: true
        });
      }
      if (typeof window.focusGameCanvas === "function") {
        window.focusGameCanvas();
      }
    });
  }

  var itsTimeAudio = null;
  var itsTimePending = false;

  function stopItsTimeAudio() {
    itsTimePending = false;
    if (itsTimeAudio) {
      try { itsTimeAudio.pause(); itsTimeAudio.currentTime = 0; } catch (e) {}
      itsTimeAudio = null;
    }
  }

  function launchFight() {
    if (uiState.inFight || itsTimePending) return;
    var fnList = getFightNowFighters();
    var f1 = fnList[uiState.p1Index] || fnList[0];
    var f2 = fnList[uiState.p2Index] || fnList[1] || fnList[0];
    var v = venues[uiState.venueIndex] || venues[0];
    if (!f1 || !f2) return;

    var extraMode = null;
    if (uiState.activeMode === "classic_boxing") {
      extraMode = { mode: "classic_boxing", boxingMode: true, oppName: f2.name };
    } else if (uiState.activeMode === "sparring") {
      extraMode = { mode: "sparring", sparring: true, oppName: f2.name };
    } else if (uiState.activeMode === "kickboxing") {
      extraMode = { mode: "kickboxing", kickboxingMode: true, boxingGloves: true, noGrappling: true, oppName: f2.name };
    }

    stopItsTimeAudio();
    uiState.inFight = true;

    // Start Bruce Buffer "IT'S TIME!" synchronously on the click gesture so mobile/desktop never block it,
    // and hand it off to the cinematic Event Poster zoom-to-white intro -> Tale of the Tape!
    var introAudio = null;
    if (!(uiState.muted || window.__BSMMA_MUTED__)) {
      if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.setFightSuppressed === "function") {
        window.BSMMA_MUSIC.setFightSuppressed(true);
      }
      try {
        var src = (window.__FILE_ASSETS__ && window.__FILE_ASSETS__["assets/audio/its_time.mp3"])
          ? window.__FILE_ASSETS__["assets/audio/its_time.mp3"]
          : "./assets/audio/its_time.mp3";
        var a = new Audio(src);
        a.volume = 0.95;
        itsTimeAudio = a;
        introAudio = a;
        var p = a.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {});
        }
      } catch (e) {
        introAudio = null;
      }
    }

    if (typeof window.startCustomFight === "function") {
      window.startCustomFight(f1.p1EngineId, f2.p2EngineId, uiState.difficulty, v ? v.id : "ufc", uiState.twoPlayer, {
        extraMode: extraMode,
        showEventPoster: true,
        itsTimeAudio: introAudio,
        p1NameOverride: f1.name,
        p2NameOverride: f2.name
      });
    }
  }

  function launchGpFight() {
    var gp = uiState.gp;
    if (gp.eliminated) {
      gp.phase = "select";
      gp.eliminated = false;
      renderGrandPrix();
      return;
    }
    var f1 = fighters[gp.fighterIndex] || fighters[0];
    var oppIdx = getCurrentGpOpponentIndex();
    var f2 = fighters[oppIdx] || fighters[1] || fighters[0];
    // TUF: Quarterfinals & Semifinals fight in TUF APEX, Final fights in UFC Octagon!
    var venueId = (gp.round === 2) ? "ufc" : "tuf";
    var roundNames = ["TUF QUARTERFINAL", "TUF SEMIFINAL", "TUF CHAMPIONSHIP FINAL"];

    uiState.inFight = true;
    if (typeof window.startCustomFight === "function") {
      window.startCustomFight(f1.p1EngineId, f2.p2EngineId, Math.min(3, gp.difficulty + (gp.round === 2 ? 1 : 0)), venueId, false, {
        extraMode: {
          mode: "tuf",
          tufBracket: true,
          round: gp.round + 1,
          oppName: f2.name,
          subtitle: roundNames[gp.round] || "TUF BOUT"
        }
      });
    }
  }

  function cycleVenue(dir) {
    uiState.venueIndex = (uiState.venueIndex + dir + venues.length) % venues.length;
    renderFightNow(false);
  }

  function bindEvents() {
    MAIN_MENU_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      btn.addEventListener("mouseenter", function () {
        if (uiState.mainMenuIndex !== idx) {
          uiState.mainMenuIndex = idx;
          renderMainMenu();
        }
      });
      btn.onclick = function () {
        uiState.mainMenuIndex = idx;
        renderMainMenu();
        activateMainMenuItem(idx);
      };
    });

    el("btn-fn-back").onclick = function () {
      stopItsTimeAudio();
      if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.setFightSuppressed === "function") {
        window.BSMMA_MUSIC.setFightSuppressed(false);
      }
      transitionToScreen(uiState.activeMode === "fight_now" ? "main" : "modes");
    };
    el("btn-modes-back").onclick = function () { transitionToScreen("main"); };
    el("btn-settings-back").onclick = function () { transitionToScreen("main"); };
    el("btn-gp-back").onclick = function () { transitionToScreen("modes"); };

    EXTRA_MODE_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      btn.addEventListener("mouseenter", function () {
        if (uiState.modesIndex !== idx) {
          uiState.modesIndex = idx;
          renderExtraModes();
        }
      });
      btn.onclick = function () {
        uiState.modesIndex = idx;
        renderExtraModes();
        launchExtraMode(idx);
      };
    });
    ["btn-em-play-0", "btn-em-play-1", "btn-em-play-2", "btn-em-play-3", "btn-em-play-4"].forEach(function (pid, idx) {
      var pb = el(pid);
      if (pb) pb.onclick = function () { launchExtraMode(idx); };
    });

    [1, 2, 3].forEach(function (d) {
      var b = el("btn-gp-diff-" + d);
      if (b) b.onclick = function () { uiState.gp.difficulty = d; renderGrandPrix(); };
    });
    var gpEnter = el("btn-gp-enter");
    if (gpEnter) gpEnter.onclick = function () { fadeWithAction(function () { initGpBracket(); renderGrandPrix(); }); };
    var gpNext = el("btn-gp-next-fight");
    if (gpNext) gpNext.onclick = launchGpFight;
    var gpNew = el("btn-gp-new");
    if (gpNew) gpNew.onclick = function () { uiState.gp.phase = "select"; uiState.gp.eliminated = false; renderGrandPrix(); };

    var totCont = el("btn-tot-continue");
    if (totCont) totCont.onclick = proceedFromTaleOfTape;

    el("btn-mode-1p").onclick = function () { uiState.twoPlayer = false; renderFightNow(false); };
    el("btn-mode-2p").onclick = function () { uiState.twoPlayer = true; renderFightNow(false); };

    [1, 2, 3].forEach(function (d) {
      el("btn-diff-" + d).onclick = function () { uiState.difficulty = d; renderFightNow(false); };
    });

    el("btn-venue-prev").onclick = function () { this.blur(); cycleVenue(-1); };
    el("btn-venue-next").onclick = function () { this.blur(); cycleVenue(1); };
    var vCard = el("fn-venue-card");
    if (vCard) vCard.onclick = function () { cycleVenue(1); };

    el("btn-random").onclick = function () {
      var fnList = getFightNowFighters();
      uiState.p1Index = Math.floor(Math.random() * fnList.length);
      uiState.p2Index = Math.floor(Math.random() * fnList.length);
      if (fnList.length > 1 && uiState.p2Index === uiState.p1Index) {
        uiState.p2Index = (uiState.p2Index + 1) % fnList.length;
      }
      uiState.venueIndex = Math.floor(Math.random() * venues.length);
      uiState.selectStep = 2;
      renderFightNow(true);
    };

    var fnCafBtn = el("btn-fn-caf");
    if (fnCafBtn) {
      fnCafBtn.onclick = function () {
        if (typeof window.openCafStudio !== "function") return;
        var fnList = getFightNowFighters();
        var p1Cur = fnList[uiState.p1Index];
        var p2Cur = fnList[uiState.p2Index];
        var activeCaf = (uiState.selectStep === 1 && p2Cur && p2Cur.isCAF) ? p2Cur
                      : (p1Cur && p1Cur.isCAF) ? p1Cur : null;
        window.openCafStudio({
          editId: activeCaf ? activeCaf.p1EngineId : null,
          forceNew: !activeCaf,
          onSave: function () {
            if (typeof window.refreshFightNowRosters === "function") window.refreshFightNowRosters();
          },
          onDelete: function () {
            if (typeof window.refreshFightNowRosters === "function") window.refreshFightNowRosters();
          }
        });
      };
    }

    var fnRenameBtn = el("btn-fn-rename-caf");
    if (fnRenameBtn) {
      fnRenameBtn.onclick = function () {
        var cid = Number(fnRenameBtn.getAttribute("data-caf-id") || 0);
        var curName = fnRenameBtn.getAttribute("data-caf-name") || "CUSTOM FIGHTER";
        if (!cid || !window.CAF_ENGINE || typeof window.CAF_ENGINE.renameCaf !== "function") return;
        var next = window.prompt("Rename Custom Fighter (max 26 chars):", curName);
        if (next && next.trim()) {
          window.CAF_ENGINE.renameCaf(cid, next.trim());
        }
      };
    }

    function handlePrimaryFightAction() {
      if (uiState.selectStep === 0) {
        uiState.selectStep = 1;
        renderFightNow("p2");
        var p1Img = el("p1-faceoff-img");
        if (p1Img) {
          p1Img.classList.remove("fn-anim-swap-p1");
          retriggerAnim(p1Img, "fn-anim-lock");
        }
      } else if (uiState.selectStep === 1) {
        uiState.selectStep = 2;
        renderFightNow(false);
        var p2Img = el("p2-faceoff-img");
        if (p2Img) {
          p2Img.classList.remove("fn-anim-swap-p2");
          retriggerAnim(p2Img, "fn-anim-lock");
        }
        var fightWrap = el("btn-start-fight") && el("btn-start-fight").closest(".fn-fight-wrap");
        if (fightWrap) retriggerAnim(fightWrap, "fn-anim-ready");
      } else {
        launchFight();
      }
    }

    el("btn-start-fight").onclick = handlePrimaryFightAction;
    el("btn-toggle-mute").onclick = function () { applyMute(!uiState.muted); };
    var musicBtnEl = el("btn-toggle-music");
    if (musicBtnEl) {
      musicBtnEl.onclick = function () {
        if (window.BSMMA_MUSIC) {
          window.BSMMA_MUSIC.setEnabled(!window.BSMMA_MUSIC.isEnabled());
          renderSettings();
        }
      };
    }
    var touchBtnEl = el("btn-toggle-touch");
    if (touchBtnEl) {
      touchBtnEl.onclick = function () {
        var cur = localStorage.getItem("bsmma_touch_mode") || "auto";
        var next = cur === "auto" ? "on" : (cur === "on" ? "off" : "auto");
        try { localStorage.setItem("bsmma_touch_mode", next); } catch (e) {}
        window.__SHOW_MOBILE_CONTROLS__ = (next === "on");
        window.__HIDE_MOBILE_CONTROLS__ = (next === "off");
        try {
          var HX = window.__SB_HX__;
          var Eng = HX && HX["com.stencyl.Engine"];
          if (Eng && Eng.engine && Eng.engine.gameAttributes && Eng.engine.gameAttributes.h) {
            if (next === "on") Eng.engine.gameAttributes.h.RunningOnMobile = true;
            else if (next === "off") Eng.engine.gameAttributes.h.RunningOnMobile = false;
          }
        } catch (e) {}
        if (typeof window.syncMobileKickControls === "function") window.syncMobileKickControls();
        renderSettings();
      };
    }

    // Bind zero-latency touch handlers for HI KICK / LO KICK PNG buttons (exact normal <-> pressed sprite swap!)
    function bindKickTouch(id, kind, normalSrc, pressedSrc) {
      var b = el(id);
      if (!b) return;
      var img = b.querySelector("img");
      // Preload pressed sprite so swap has 0ms latency
      var pre = new Image();
      pre.src = pressedSrc;
      var setPressed = function (down) {
        if (img) img.src = down ? pressedSrc : normalSrc;
      };
      b.addEventListener("pointerdown", function (ev) {
        if (ev && ev.cancelable) ev.preventDefault();
        setPressed(true);
        if (typeof window.performMobileKick === "function") window.performMobileKick(kind);
      }, { passive: false });
      b.addEventListener("pointerup", function () { setPressed(false); });
      b.addEventListener("pointerleave", function () { setPressed(false); });
      b.addEventListener("pointercancel", function () { setPressed(false); });
    }
    bindKickTouch("btn-mobile-hi-kick", "high", "./assets/UI/mobile_btn_hikick.png", "./assets/UI/mobile_btn_hikick_pressed.png");
    bindKickTouch("btn-mobile-lo-kick", "low", "./assets/UI/mobile_btn_lokick.png", "./assets/UI/mobile_btn_lokick_pressed.png");

    var mrDismiss = el("btn-mr-dismiss");
    if (mrDismiss) {
      mrDismiss.onclick = function () {
        var ov = el("mobile-rotate-overlay");
        if (ov) ov.classList.add("dismissed");
      };
    }

    // Apply persisted Touch Controls mode & re-scale on device orientation change
    try {
      var savedTouch = localStorage.getItem("bsmma_touch_mode") || "auto";
      window.__SHOW_MOBILE_CONTROLS__ = (savedTouch === "on");
      window.__HIDE_MOBILE_CONTROLS__ = (savedTouch === "off");
    } catch (e) {}
    window.addEventListener("orientationchange", function () {
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 160);
    });

    var fsBtnEl = el("btn-toggle-fullscreen");
    if (fsBtnEl) fsBtnEl.onclick = toggleFullscreen;
    document.addEventListener("fullscreenchange", function () {
      if (uiState.activeScreen === "settings") renderSettings();
    });

    SETTINGS_IDS.forEach(function (id, idx) {
      var btn = el(id);
      if (!btn) return;
      btn.addEventListener("mouseenter", function () {
        if (uiState.settingsIndex !== idx) {
          uiState.settingsIndex = idx;
          if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.sync === "function") {
      window.BSMMA_MUSIC.sync();
    }
    renderSettings();
        }
      });
      btn.onclick = function () {
        uiState.settingsIndex = idx;
        if (idx === 0) applyMute(!uiState.muted);
        else if (idx === 2) toggleFullscreen();
        else renderSettings();
      };
    });

    el("btn-post-rematch").onclick = function () {
      var cb = uiState.postRematchCb;
      uiState.postSummary = null;
      uiState.postContinueCb = null;
      uiState.postRematchCb = null;
      showScreen("in_fight");
      if (typeof cb === "function") cb();
    };
    el("btn-post-continue").onclick = function () {
      var cb = uiState.postContinueCb;
      var wasGp = !!window.__GRAND_PRIX_FIGHT__;
      var won = !!(uiState.postSummary && uiState.postSummary.won);
      window.__EXTRA_MODE_FIGHT__ = null;
      window.__GRAND_PRIX_FIGHT__ = null;
      uiState.postSummary = null;
      uiState.postContinueCb = null;
      uiState.postRematchCb = null;
      if (wasGp) {
        advanceGpAfterMatch(won);
        transitionToScreen("grand_prix");
      } else {
        transitionToScreen("main");
      }
      if (typeof cb === "function") cb();
    };

    function moveSelectionGrid(delta) {
      var len = getFightNowFighters().length;
      if (!len) return;
      if (uiState.selectStep >= 2) uiState.selectStep = 1;
      var key = uiState.selectStep === 0 ? "p1Index" : "p2Index";
      var side = uiState.selectStep === 0 ? "p1" : "p2";
      var cur = uiState[key];
      var next;
      if (delta === 1 || delta === -1) {
        next = (cur + delta + len) % len;
      } else if (delta === 8) {
        next = cur + 8;
        if (next >= len) next = cur % 8;
      } else if (delta === -8) {
        next = cur - 8;
        if (next < 0) {
          var col = cur % 8;
          var lastRowStart = Math.floor((len - 1) / 8) * 8;
          next = lastRowStart + col;
          if (next >= len) next -= 8;
          if (next < 0) next = col;
        }
      } else {
        next = (cur + delta + len) % len;
      }
      if (next !== cur) {
        uiState[key] = next;
        renderFightNow(side);
      }
    }

    var splashEl = el("screen-title-splash");
    if (splashEl) {
      splashEl.addEventListener("pointerdown", function (ev) {
        if (ev && ev.cancelable) ev.preventDefault();
        dismissTitleSplash();
      });
    }

    window.addEventListener("keydown", function (e) {
      if (uiState.activeScreen === "title_splash") {
        e.preventDefault();
        dismissTitleSplash();
        return;
      }
      if (uiState.activeScreen === "main") {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          uiState.mainMenuIndex = (uiState.mainMenuIndex - 1 + MAIN_MENU_IDS.length) % MAIN_MENU_IDS.length;
          renderMainMenu();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          uiState.mainMenuIndex = (uiState.mainMenuIndex + 1) % MAIN_MENU_IDS.length;
          renderMainMenu();
        } else if (e.key === "Enter") {
          e.preventDefault();
          activateMainMenuItem(uiState.mainMenuIndex);
        }
        return;
      }

      if (uiState.activeScreen === "fight_now") {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          moveSelectionGrid(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          moveSelectionGrid(1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          moveSelectionGrid(-8);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          moveSelectionGrid(8);
        } else if (e.key === "Enter") {
          e.preventDefault();
          handlePrimaryFightAction();
        } else if (e.key === "Backspace" || e.key === "Escape") {
          e.preventDefault();
          if (uiState.selectStep > 0) {
            uiState.selectStep--;
            renderFightNow(uiState.selectStep === 0 ? "p1" : "p2");
          } else {
            transitionToScreen("main");
          }
        }
        return;
      }

      if (uiState.activeScreen === "settings") {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          uiState.settingsIndex = (uiState.settingsIndex - 1 + SETTINGS_IDS.length) % SETTINGS_IDS.length;
          if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.sync === "function") {
      window.BSMMA_MUSIC.sync();
    }
    renderSettings();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          uiState.settingsIndex = (uiState.settingsIndex + 1) % SETTINGS_IDS.length;
          if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.sync === "function") {
      window.BSMMA_MUSIC.sync();
    }
    renderSettings();
        } else if (e.key === "Enter" || e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          if (uiState.settingsIndex === 0) applyMute(!uiState.muted);
          else if (uiState.settingsIndex === 2) toggleFullscreen();
        } else if (e.key === "Escape" || e.key === "Backspace") {
          e.preventDefault();
          transitionToScreen("main");
        }
        return;
      }

      if (uiState.activeScreen === "modes") {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          uiState.modesIndex = (uiState.modesIndex - 1 + EXTRA_MODE_IDS.length) % EXTRA_MODE_IDS.length;
          renderExtraModes();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          uiState.modesIndex = (uiState.modesIndex + 1) % EXTRA_MODE_IDS.length;
          renderExtraModes();
        } else if (e.key === "Enter") {
          e.preventDefault();
          launchExtraMode(uiState.modesIndex);
        } else if (e.key === "Escape" || e.key === "Backspace") {
          e.preventDefault();
          transitionToScreen("main");
        }
        return;
      }

      if (uiState.activeScreen === "grand_prix") {
        if (uiState.gp.phase === "select") {
          var len = fighters.length;
          if (e.key === "ArrowLeft") { e.preventDefault(); uiState.gp.fighterIndex = (uiState.gp.fighterIndex - 1 + len) % len; renderGrandPrix(); }
          else if (e.key === "ArrowRight") { e.preventDefault(); uiState.gp.fighterIndex = (uiState.gp.fighterIndex + 1) % len; renderGrandPrix(); }
          else if (e.key === "ArrowUp") { e.preventDefault(); uiState.gp.fighterIndex = (uiState.gp.fighterIndex - 5 + len) % len; renderGrandPrix(); }
          else if (e.key === "ArrowDown") { e.preventDefault(); uiState.gp.fighterIndex = (uiState.gp.fighterIndex + 5) % len; renderGrandPrix(); }
          else if (e.key === "Enter") { e.preventDefault(); fadeWithAction(function () { initGpBracket(); renderGrandPrix(); }); }
          else if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); transitionToScreen("modes"); }
        } else if (uiState.gp.phase === "bracket") {
          if (e.key === "Enter") { e.preventDefault(); launchGpFight(); }
          else if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); transitionToScreen("modes"); }
        } else if (e.key === "Escape" || e.key === "Backspace") {
          e.preventDefault();
          transitionToScreen("modes");
        }
        return;
      }

      if (uiState.activeScreen === "tale_of_tape") {
        if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
          e.preventDefault();
          proceedFromTaleOfTape();
        }
        return;
      }

      if (e.key === "Escape") {
        if (uiState.activeScreen === "modes") {
          e.preventDefault();
          transitionToScreen("main");
        }
      } else if (e.key === "Enter" && uiState.activeScreen === "post_fight") {
        e.preventDefault();
        el("btn-post-continue").click();
      }
    });
  }

  window.onExtraModeFightComplete = function (result) {
    uiState.inFight = false;
    var isTuf = !!(result && result.extraMode && result.extraMode.tufBracket);
    if (isTuf) {
      advanceGpAfterMatch(!!(result && result.won));
      transitionToScreen("grand_prix");
    } else {
      transitionToScreen("main");
    }
  };

  window.BSMMA_MENU = {
    openFightNow: function () { uiState.activeMode = "fight_now"; transitionToScreen("fight_now"); },
    openModes: function () { transitionToScreen("modes"); },
    openSettings: function () { transitionToScreen("settings"); },
    returnToMain: function () {
      uiState.inFight = false;
      transitionToScreen("main");
    },
    startOnlineHostFight: function (cfg) {
      if (!cfg || !cfg.f1 || !cfg.f2) return;
      fadeWithAction(function () {
        window.__EXTRA_MODE_FIGHT__ = cfg.extraMode || null;
        window.__GRAND_PRIX_FIGHT__ = null;
        uiState.inFight = true;
        showScreen("in_fight");
        if (typeof window.startCustomFight === "function") {
          window.startCustomFight(cfg.f1.p1EngineId, cfg.f2.p2EngineId, 2, cfg.venue ? cfg.venue.id : "ufc", true, {
            _skipTape: true,
            extraMode: cfg.extraMode || null
          });
        }
        if (typeof window.focusGameCanvas === "function") {
          window.focusGameCanvas();
        }
      });
    },
    fadeWithAction: fadeWithAction,
    hideAllMenusForFight: function () {
      uiState.inFight = true;
      window.__FIGHT_LAUNCH_GRACE_UNTIL__ = Date.now() + 6000;
      showScreen("in_fight");
      var sm = document.getElementById("story-career-modal");
      if (sm && !window.__STORY_CAREER_OPEN__) {
        sm.classList.remove("modal-open");
        sm.style.display = "none";
      }
    },
    showMainMenuImmediate: function () {
      uiState.inFight = false;
      showScreen("main");
    },
    setMainMenuVisible: function (visible) {
      if (Date.now() < (window.__FIGHT_LAUNCH_GRACE_UNTIL__ || 0)) return;
      if (typeof window.BSMMA_IS_IN_FIGHT_SCENE === "function" && window.BSMMA_IS_IN_FIGHT_SCENE()) return;
      var posterEl = document.getElementById("bsmma-event-poster-overlay");
      if (window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || window.__PRIDE_WHEEL_OPEN__ || window.__GRAND_PRIX_OPEN__ || (posterEl && posterEl.classList.contains("visible"))) return;
      if (visible && uiState.activeScreen === "in_fight" && !window.__STORY_CAREER_OPEN__ && !window.__PRIDE_WHEEL_OPEN__ && !window.__GRAND_PRIX_OPEN__) {
        uiState.inFight = false;
        if (window.__ONLINE_FIGHT_ACTIVE__ && window.BSMMA_ONLINE_UI) {
          window.BSMMA_ONLINE_UI.exitOnlineFightToRoom();
        } else {
          transitionToScreen("main");
        }
      }
    },
    syncCanvasState: function (isInFight) {
      if (Date.now() < (window.__FIGHT_LAUNCH_GRACE_UNTIL__ || 0)) return;
      if (typeof window.BSMMA_IS_IN_FIGHT_SCENE === "function" && window.BSMMA_IS_IN_FIGHT_SCENE()) return;
      var posterEl = document.getElementById("bsmma-event-poster-overlay");
      if (window.__TALE_OF_TAPE_OPEN__ || window.__POST_FIGHT_STATS_OPEN__ || (posterEl && posterEl.classList.contains("visible"))) return;
      if (!isInFight && uiState.inFight && uiState.activeScreen === "in_fight" && !window.__STORY_CAREER_OPEN__) {
        uiState.inFight = false;
        if (window.__ONLINE_FIGHT_ACTIVE__ && window.BSMMA_ONLINE_UI) {
          window.BSMMA_ONLINE_UI.exitOnlineFightToRoom();
        } else {
          transitionToScreen("main");
        }
      }
    },
    syncMainMenu: function () {},
    showPostFightSummary: function (summary, onContinue, onRematch) {
      uiState.postSummary = summary;
      uiState.postContinueCb = onContinue;
      uiState.postRematchCb = onRematch;
      showScreen("post_fight");
    }
  };

  function buildMergedRoster(isP1) {
    var base = fighters.map(function (f) {
      return { id: isP1 ? f.p1EngineId : f.p2EngineId, name: f.name, stdId: f.id, portrait: f.portrait, portraitUrl: "./" + f.portrait };
    });
    var customs = (window.__CUSTOM_FIGHTERS__ && Array.isArray(window.__CUSTOM_FIGHTERS__.custom)) ? window.__CUSTOM_FIGHTERS__.custom : [];
    customs.forEach(function (c) {
      if (!c || !c.id) return;
      var pUri = c.portraitUrl || c.portrait || (c.assets && c.assets.portrait) || "";
      base.push({
        id: Number(c.id),
        name: String(c.name || "CUSTOM FIGHTER").toUpperCase(),
        stdId: "caf_" + c.id,
        portrait: pUri,
        portraitUrl: pUri,
        faceOffP1: c.faceOffP1 || "",
        faceOffP2: c.faceOffP2 || "",
        isCAF: true
      });
    });
    return base;
  }

  window.openFightNowMenu = window.BSMMA_MENU.openFightNow;
  window.getP1Roster = function () { return buildMergedRoster(true); };
  window.getP2Roster = function () { return buildMergedRoster(false); };
  window.refreshFightNowRosters = function () {
    window.__P1_ROSTER__ = buildMergedRoster(true);
    window.__P2_ROSTER__ = buildMergedRoster(false);
    gridsBuilt = false;
    var fnList = getFightNowFighters();
    if (uiState.p1Index >= fnList.length) uiState.p1Index = 0;
    if (uiState.p2Index >= fnList.length) uiState.p2Index = Math.min(1, fnList.length - 1);
    if (uiState.activeScreen === "fight_now") {
      renderFightNow(false);
    }
    if (window.BSMMA_ONLINE_UI && typeof window.BSMMA_ONLINE_UI.refreshRosters === "function") {
      window.BSMMA_ONLINE_UI.refreshRosters();
    }
  };
  window.refreshFightNowRosters();

  document.addEventListener("DOMContentLoaded", function () {
    injectArenaAtmosphere();
    bindEvents();
    showScreen("title_splash");
    // Pre-build Fight Now portraits & initial 2 fighter face-offs while on Title Splash so Fight Now opens 100% instantly!
    setTimeout(function () {
      try {
        buildPortraitGrids();
        renderFighterSide("p1", uiState.p1Index, true, false);
        renderFighterSide("p2", uiState.p2Index, false, false);
      } catch (e) {}
    }, 350);
  });
})();
