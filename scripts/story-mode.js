/* =========================================================================
   BIG SHOT MMA — FULL-SCREEN STORY MODE (REBUILT FROM SCRATCH)
   100% Native Edge-to-Edge Arcade Layout (Matches Main Menu & Fight Now 1:1)
   - Strict 2-font system (16-bit font-80.png bitmap + Calibri/Segoe UI body)
   - Zero boxed frames; huge Fight-Now-scale face-offs for CAF & all 20 fighters
   - Full 6-Act / 18-Bout Career, Backgrounds, Training Camp, Rivalries,
     Living Top-15 Rankings, Split-Tab CageGram Feed, Cutscenes & Sandbox
   ========================================================================= */
(function () {
  "use strict";

  var SAVE_KEY_PREFIX = "bsmma_story_career_slot_";
  var LEGACY_SAVE_KEY = "bsmma_story_career_v2";
  var ACTIVE_SLOT_KEY = "bsmma_story_active_slot";
  var activeSlot = 1;
  try {
    var svSlot = Number(localStorage.getItem(ACTIVE_SLOT_KEY) || 1);
    if (svSlot >= 1 && svSlot <= 3) activeSlot = svSlot;
  } catch (e) {}
  function getSlotKey(slotNum) { return SAVE_KEY_PREFIX + (slotNum || activeSlot); }

  var GYMS = [
    { id: "none",      name: "INDEPENDENT",      bonus: "Standard drill costs",                    discountStats: [] },
    { id: "striking",  name: "STRIKING LAB",     bonus: "-25% Power & Kick drills",                discountStats: ["power", "kick"] },
    { id: "wrestling", name: "WRESTLING ACAD.",  bonus: "-25% Wrestling & Chin drills",            discountStats: ["wrestling", "chin"] },
    { id: "bjj",       name: "GRACIE BJJ DOJO",  bonus: "-25% BJJ & Guard drills",                 discountStats: ["jiujitsu", "guard"] }
  ];

  var PERKS = [
    { id: "none",            name: "NONE",            unlockText: "Always unlocked",    check: function () { return true; } },
    { id: "ko_artist",       name: "KO ARTIST",       unlockText: "Unlock: 3 KOs",      check: function (s) { return (s.kos || 0) >= 3; } },
    { id: "iron_chin",       name: "IRON CHIN",       unlockText: "Unlock: 3 Wins",     check: function (s) { return (s.wins || 0) >= 3; } },
    { id: "counter_striker", name: "COUNTER STRIKER", unlockText: "Unlock: 5 Wins",     check: function (s) { return (s.wins || 0) >= 5; } },
    { id: "sub_ace",         name: "SUBMISSION ACE",  unlockText: "Unlock: 6 Wins",     check: function (s) { return (s.wins || 0) >= 6; } }
  ];

  var BACKGROUNDS = [
    {
      id: "streetbrawler",
      label: "STREETBRAWLER",
      desc: "Forged in backyard scraps. Heavy hands and granite jaw.",
      bonusText: "+2 Power, +2 Chin, +$500",
      bonuses: { power: 2, chin: 2, kick: 0, guard: 0, heart: 1, hp: 6, cash: 500 }
    },
    {
      id: "kickboxer",
      label: "KICKBOXER",
      desc: "Dutch-style shin slicer with lightning-fast head kicks.",
      bonusText: "+3 Kick, +1 Power, +1 Heart",
      bonuses: { power: 1, chin: 0, kick: 3, guard: 0, heart: 1, hp: 4, cash: 250 }
    },
    {
      id: "boxer",
      label: "BOXING PURIST",
      desc: "Crisp pocket counters and impenetrable high guard.",
      bonusText: "+2 Power, +2 Guard, +1 Chin",
      bonuses: { power: 2, chin: 1, kick: 0, guard: 2, heart: 0, hp: 5, cash: 250 }
    },
    {
      id: "wrestler",
      label: "WRESTLING MACHINE",
      desc: "Relentless pace, huge gas tank, and iron durability.",
      bonusText: "+3 Heart, +10 Max HP, +1 Guard",
      bonuses: { power: 0, chin: 1, kick: 0, guard: 1, heart: 3, hp: 10, cash: 250 }
    }
  ];

  var ACTS = [
    { id: 1, name: "ACT I: THE BACKYARD",       color: "#f97316", bg: "./assets/story/story_locker.png", intro: "No cameras. No rankings. Just dirt, pride, and a backyard ring at Streetbeefs. Prove you belong before anybody knows your name." },
    { id: 2, name: "ACT II: PRO CIRCUIT",       color: "#38bdf8", bg: "./assets/story/story_gym.png",    intro: "Your highlight reel went viral. Promoters are flying you from Vegas rooftops to Tokyo arenas — every opponent hits harder from here." },
    { id: 3, name: "ACT III: TUF APEX",         color: "#ef4444", bg: "./assets/story/story_gym.png",    intro: "Welcome to The Ultimate Fighter house at UFC APEX. Win your way through killers to earn a six-figure UFC contract." },
    { id: 4, name: "ACT IV: UFC CONTENDER",     color: "#eab308", bg: "./assets/story/story_press.png",  intro: "Under the bright lights of the UFC Octagon. Ranked killers stand between you and a championship shot." },
    { id: 5, name: "ACT V: TITLE RUN",          color: "#a855f7", bg: "./assets/story/story_press.png",  intro: "Main event spotlights. Five-round wars. One more push and UFC gold wraps around your waist." },
    { id: 6, name: "ACT VI: CHAMP ERA",         color: "#facc15", bg: "./assets/story/story_belt.png",   intro: "Heavy lies the crown. Defend the belt against legends in PRIDE, the Colosseum, and the biggest superfights on earth." }
  ];

  // 18-Bout Campaign: Procedural CAF fighters for early regional/TUF bouts + curated Big-Name placement!
  var STORY_BOUTS = [
    // Act I: Streetbeefs Backyard (2 procedural Backyard CAFs -> Death Sentence Final Boss!)
    { num: 1,  act: 1, useProcCaf: true, cafSeed: 101, oppSlug: "jesus_sanchez",  venue: "streetbeefs", diff: 1, hpBonus: -8, title: "BACKYARD DEBUT",         purse: 1200,  rankAfter: null },
    { num: 2,  act: 1, useProcCaf: true, cafSeed: 102, oppSlug: "clubber_payne",  venue: "streetbeefs", diff: 1, hpBonus: -4, title: "SATAN'S BACKYARD BRAWL", purse: 1800,  rankAfter: null },
    { num: 3,  act: 1, oppSlug: "death_sentence",      venue: "streetbeefs",      diff: 1, hpBonus: 2,  title: "STREETBEEFS FINAL BOSS", purse: 3200,  rankAfter: null, hasPresser: true },
    // Act II: Regional & Global Pro Circuit (2 procedural Pro CAFs -> Joshua Van Finale!)
    { num: 4,  act: 2, useProcCaf: true, cafSeed: 201, oppSlug: "joseph_kotey",   venue: "vegas",       diff: 1, hpBonus: 4,  title: "VEGAS ROOFTOP PRO DEBUT", purse: 4500,  rankAfter: 15 },
    { num: 5,  act: 2, useProcCaf: true, cafSeed: 202, oppSlug: "akira_harada",   venue: "tokyo",       diff: 2, hpBonus: 5,  title: "TOKYO UNDERCARD CLASH",   purse: 5800,  rankAfter: 14 },
    { num: 6,  act: 2, oppSlug: "marcel_leonet",       venue: "vegas",            diff: 2, hpBonus: 7,  title: "PRO CIRCUIT FINALE",      purse: 8000,  rankAfter: 13, hasPresser: true },
    // Act III: TUF APEX (2 procedural TUF House CAFs -> Sean O'Malley TUF Finale!)
    { num: 7,  act: 3, useProcCaf: true, cafSeed: 301, oppSlug: "frankie_herring",venue: "tuf",         diff: 2, hpBonus: 7,  title: "TUF QUARTERFINAL",        purse: 9500,  rankAfter: 12 },
    { num: 8,  act: 3, useProcCaf: true, cafSeed: 302, oppSlug: "roddy_savage",   venue: "tuf",         diff: 2, hpBonus: 9,  title: "TUF SEMIFINAL",           purse: 12000, rankAfter: 11 },
    { num: 9,  act: 3, oppSlug: "sean_o_malley",       venue: "ufc",              diff: 2, hpBonus: 11, title: "TUF FINALE CONTRACT",     purse: 18000, rankAfter: 10, hasPresser: true },
    // Act IV: UFC Contender (Big-Name UFC Stars -> Max Holloway Top 5!)
    { num: 10, act: 4, oppSlug: "conor_mcgregor",      venue: "ufc",              diff: 2, hpBonus: 12, title: "UFC MAIN CARD DEBUT",     purse: 28000, rankAfter: 8,  hasPresser: true },
    { num: 11, act: 4, oppSlug: "dustin_poirier",      venue: "ufc",              diff: 2, hpBonus: 14, title: "DIAMOND WAR",             purse: 40000, rankAfter: 6,  hasPresser: true },
    { num: 12, act: 4, oppSlug: "max_holloway",        venue: "ufc",              diff: 3, hpBonus: 15, title: "TOP 5 SHOWDOWN",          purse: 55000, rankAfter: 4,  hasPresser: true },
    // Act V: Title Run (Volkanovski -> Topuria -> Islam Makhachev for the UFC Belt!)
    { num: 13, act: 5, oppSlug: "alexander_volkanovski",venue: "ufc",             diff: 3, hpBonus: 16, title: "#1 CONTENDER ELIMINATOR", purse: 72000, rankAfter: 2,  hasPresser: true },
    { num: 14, act: 5, oppSlug: "ilia_topuria",        venue: "ufc",              diff: 3, hpBonus: 18, title: "INTERIM TITLE WAR",       purse: 95000, rankAfter: 1,  hasPresser: true },
    { num: 15, act: 5, oppSlug: "islam_makhachev",     venue: "ufc",              diff: 3, hpBonus: 20, title: "UFC CHAMPIONSHIP BELT",   purse: 140000,rankAfter: 0,  isTitle: true, hasPresser: true },
    // Act VI: Champion Era & Superfights (Adesanya -> Pereira PRIDE Rules -> Jon Jones Colosseum GOAT!)
    { num: 16, act: 6, oppSlug: "carl_lewison",        venue: "whitehouse",       diff: 3, hpBonus: 22, title: "WHITE HOUSE TITLE DEFENSE",purse: 200000,rankAfter: 0, isTitle: true, hasPresser: true },
    { num: 17, act: 6, oppSlug: "alex_pereira",        venue: "pride",            diff: 3, hpBonus: 24, title: "PRIDE JAPAN SUPERFIGHT",  purse: 280000,rankAfter: 0,  isTitle: true, hasPresser: true },
    { num: 18, act: 6, oppSlug: "earnie_young",        venue: "colosseum",        diff: 3, hpBonus: 28, title: "COLOSSEUM GOAT FINALE",   purse: 450000,rankAfter: 0,  isTitle: true, isGoat: true, hasPresser: true }
  ];

  // Exact steep escalating upgrade cost table from the original build (Lv 1 -> 10)
  var UPGRADE_COSTS = [0, 2000, 4500, 9500, 18000, 34000, 62000, 110000, 195000, 340000];
  function getDrillCost(drill, curVal) {
    var base;
    if (drill.stat === "hype") {
      base = 1500 + Math.floor((curVal || 0) / 10) * 1000;
    } else {
      var idx = Math.max(1, Math.min(9, Number(curVal) || 1));
      base = UPGRADE_COSTS[idx] || 340000;
    }
    var gymObj = state && GYMS.find(function (g) { return g.id === state.gym; });
    if (gymObj && gymObj.discountStats.indexOf(drill.stat) !== -1) {
      base = Math.round(base * 0.75);
    }
    return base;
  }

  // Native Stencyl Shorts (0 = Default, 1, 3..23 — blank #2 removed!) & Gloves (0 = Default, 1, 3..18)
  var SHORTS_OPTIONS = [0,1,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23];
  var GLOVES_OPTIONS = [0,1,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18];

  var TRAINING_DRILLS = [
    { id: "power", name: "HEAVY BAG POWER",   stat: "power", color: "#ff2442", desc: "Increases punch damage & stun force (+1 POWER).",       max: 10 },
    { id: "kick",  name: "THAI PADS KICK",    stat: "kick",  color: "#38bdf8", desc: "Boosts kick power & faster kick cooldown (+1 KICK).",   max: 10 },
    { id: "chin",  name: "IRON CHIN SPARRING",stat: "chin",  color: "#ffee00", desc: "Stronger knockdown resistance & recovery (+1 CHIN).",   max: 10 },
    { id: "guard",     name: "HIGH GUARD DRILLS",  stat: "guard",     color: "#a855f7", desc: "Less chip damage & tougher block meter (+1 GUARD).",                 max: 10 },
    { id: "heart",     name: "CHAMPION CARDIO",    stat: "heart",     color: "#22c55e", desc: "Faster health recovery & +5 Max HP (+1 HEART).",                     max: 10 },
    { id: "wrestling", name: "WRESTLING GRIND",    stat: "wrestling", color: "#ef4444", desc: "Stronger takedowns, sprawl defense & ground control (+1 WRESTLING).", max: 10 },
    { id: "jiujitsu",  name: "BJJ MAT SESSIONS",   stat: "jiujitsu",  color: "#14b8a6", desc: "Deadlier submissions, wider choke zone & faster escapes (+1 BJJ).",  max: 10 },
    { id: "hype",      name: "MEDIA PROMO TOUR",   stat: "hype",      color: "#f97316", desc: "Grow your fanbase (+12 HYPE) & boost fight purses.",                 max: 100 }
  ];

  var FIGHT_WEEK_TWISTS = [
    { id: "short_notice", title: "SHORT NOTICE ENERGY", desc: "Opponent cut weight hard — +10% Purse bonus on win!", purseMult: 1.10 },
    { id: "viral_staredown", title: "VIRAL FACE-OFF", desc: "Weigh-in clip hit 5M views! +15% Hype & Cash on win!", purseMult: 1.15 },
    { id: "hostile_crowd", title: "HOSTILE CROWD", desc: "Enemy territory! Win to earn +20% Hype & bonus purse!", purseMult: 1.20 }
  ];

  var TROPHIES_DEF = [
    { id: "first_win",     name: "FIRST BLOOD",       desc: "Win your debut career fight." },
    { id: "first_ko",      name: "LIGHTS OUT",        desc: "Score a knockout victory in Story Mode." },
    { id: "streak_3",      name: "ON FIRE",           desc: "Win 3 career fights in a row." },
    { id: "tuf_grad",      name: "ULTIMATE FIGHTER",  desc: "Win the TUF Finale UFC Contract." },
    { id: "top_5",         name: "TOP 5 CONTENDER",   desc: "Break into the UFC Top 5 rankings." },
    { id: "rival_slayer",  name: "GRUDGE SETTLED",    desc: "Defeat an opponent in a high-stakes Rivalry Bout." },
    { id: "ufc_champ",     name: "UNDISPUTED CHAMP",  desc: "Capture the UFC Championship belt." },
    { id: "goat_crown",    name: "G.O.A.T. IMMORTAL", desc: "Conquer the Colosseum Finale & complete all 18 bouts." }
  ];

  var state = null;
  var activeTab = "fight";       // "fight" | "camp" | "ranks" | "feed" | "trophies"
  var feedSubTab = "pending";    // "pending" | "recent"
  var setupPickIdx = 0;
  var setupBgIdx = 0;
  var setupNameDraft = "";
  var cutsceneState = null;      // { title, speaker, text, bg, onDone }
  var confirmResetArmed = false;
  var sandboxOppIdx = 7;         // Ilia Topuria default in sandbox
  var sandboxVenueIdx = 0;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getRegistryFighters() {
    var r = window.BSMMA_REGISTRY;
    return (r && Array.isArray(r.fighters)) ? r.fighters : [];
  }

  function getRegistryVenues() {
    var r = window.BSMMA_REGISTRY;
    return (r && Array.isArray(r.venues)) ? r.venues : [];
  }

  function getCustomFighters() {
    var cf = window.__CUSTOM_FIGHTERS__;
    if (!cf) return [];
    if (Array.isArray(cf.custom)) return cf.custom.filter(function (c) { return c && (c.isCAF || Number(c.id) >= 900); });
    if (Array.isArray(cf.roster)) return cf.roster;
    return [];
  }

  function getSelectableFighters() {
    var list = [];
    // Put saved CAFs FIRST so newly created fighters are front-and-center!
    getCustomFighters().forEach(function (c) {
      list.push({
        isCaf: true,
        id: Number(c.id),
        p1EngineId: Number(c.id),
        p2EngineId: Number(c.id),
        name: String(c.name || "CUSTOM FIGHTER").toUpperCase(),
        portrait: c.portraitUrl || c.portrait || (c.assets && c.assets.portrait) || "",
        faceOffP1: c.faceOffP1 || (c.assets && c.assets.faceOffP1) || "",
        faceOffP2: c.faceOffP2 || (c.assets && c.assets.faceOffP2) || "",
        rating: 4.0,
        record: "0-0",
        raw: c
      });
    });
    getRegistryFighters().forEach(function (f) {
      list.push({
        isCaf: false,
        id: f.id,
        slug: f.slug,
        p1EngineId: f.p1EngineId,
        p2EngineId: f.p2EngineId,
        name: String(f.name || "FIGHTER").toUpperCase(),
        portrait: "./" + f.portrait,
        sprites: f.sprites,
        rating: Number(f.rating || 3.5),
        record: f.record || "10-3",
        raw: f
      });
    });
    return list;
  }

  function findFighterBySlug(slug) {
    var all = getRegistryFighters();
    for (var i = 0; i < all.length; i++) {
      if (all[i].slug === slug) return all[i];
    }
    return all[0] || null;
  }

  function findPlayerEntry(fighterId) {
    var list = getSelectableFighters();
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].p1EngineId) === Number(fighterId)) return list[i];
    }
    return list[0] || null;
  }

  function findVenueById(venueId) {
    var vs = getRegistryVenues();
    for (var i = 0; i < vs.length; i++) {
      if (vs[i].id === venueId) return vs[i];
    }
    return vs[0] || { id: "ufc", name: "UFC OCTAGON", preview: "assets/venues/venue_ufc.png" };
  }

  function renderPx(el, text, opts) {
    if (!el || !window.BSMMA_FONT || typeof window.BSMMA_FONT.render !== "function") return;
    window.BSMMA_FONT.render(el, String(text || ""), opts || {});
  }

  function splitName(full) {
    var parts = String(full || "FIGHTER").trim().split(/\s+/);
    if (parts.length <= 1) return { first: parts[0] || "FIGHTER", last: "" };
    return { first: parts[0], last: parts.slice(1).join(" ") };
  }

  function renderStarsSvg(rating, idPrefix) {
    var full = Math.floor(rating);
    var half = (rating - full) >= 0.4 ? 1 : 0;
    var out = "";
    var pts = "12,1.6 14.9,8.4 22.3,9.0 16.6,13.9 18.4,21.2 12,17.3 5.6,21.2 7.4,13.9 1.7,9.0 9.1,8.4";
    for (var i = 0; i < 5; i++) {
      if (i < full) {
        out += '<svg viewBox="0 0 24 24"><polygon points="' + pts + '" fill="#ffee00"/></svg>';
      } else if (i === full && half) {
        var cid = "smstar-" + idPrefix + "-" + i;
        out += '<svg viewBox="0 0 24 24"><defs><clipPath id="' + cid + '"><rect x="0" y="0" width="12" height="24"/></clipPath></defs>' +
          '<polygon points="' + pts + '" fill="none" stroke="#ffee00" stroke-width="1.6" stroke-linejoin="miter"/>' +
          '<polygon points="' + pts + '" fill="#ffee00" clip-path="url(#' + cid + ')"/></svg>';
      } else {
        out += '<svg viewBox="0 0 24 24"><polygon points="' + pts + '" fill="none" stroke="#ffee00" stroke-width="1.6" stroke-linejoin="miter" opacity="0.55"/></svg>';
      }
    }
    return out;
  }

  function applyFaceOffSprite(imgEl, fighterObj, isP1) {
    if (!imgEl || !fighterObj) return;
    imgEl.style.imageRendering = "pixelated";
    if (fighterObj.isCaf) {
      var src = isP1 ? (fighterObj.faceOffP1 || fighterObj.faceOffP2) : (fighterObj.faceOffP2 || fighterObj.faceOffP1);
      if (src) {
        imgEl.src = src;
        return;
      }
    }
    if (window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.renderFighterFaceOff === "function") {
      window.BSMMA_RENDERER.renderFighterFaceOff(imgEl, fighterObj.raw || fighterObj, isP1);
    } else if (fighterObj.portrait) {
      imgEl.src = fighterObj.portrait;
    }
  }

  // ---- 3-Slot Save / Load (auto-migrates legacy save into Slot 1) ----
  function loadSave(slotNum) {
    var sl = slotNum || activeSlot;
    try {
      var raw = localStorage.getItem(getSlotKey(sl));
      if (!raw && sl === 1) {
        raw = localStorage.getItem(LEGACY_SAVE_KEY);
        if (raw) {
          try { localStorage.setItem(getSlotKey(1), raw); } catch (e2) {}
        }
      }
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.fighterName) {
          var reg = getRegistryFighters();
          for (var i = 0; i < reg.length; i++) {
            var fullUp = String(reg[i].name || "").toUpperCase();
            if (Number(reg[i].p1EngineId) === Number(parsed.fighterId) && fullUp.length > 18 && parsed.fighterName === fullUp.slice(0, 18)) {
              parsed.fighterName = fullUp;
              break;
            }
          }
          if (!parsed.gym) parsed.gym = "none";
          if (!parsed.perk) parsed.perk = "none";
          if (!parsed.campIntensity) parsed.campIntensity = "normal";
          if (typeof parsed.titleDefenses !== "number") parsed.titleDefenses = 0;
          var curNum = parsed.boutIndex < STORY_BOUTS.length ? STORY_BOUTS[parsed.boutIndex].num : (parsed.wins + parsed.losses + 1);
          if (Array.isArray(parsed.pendingFeed)) {
            parsed.pendingFeed = parsed.pendingFeed.filter(function (p) {
              return !p.boutNum || p.boutNum === curNum;
            });
          }
          return parsed;
        }
      }
    } catch (e) {}
    return null;
  }

  function fadeSwap(fn) {
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(fn);
    } else if (typeof fn === "function") {
      fn();
    }
  }

  function saveState() {
    if (!state) return;
    try {
      localStorage.setItem(getSlotKey(activeSlot), JSON.stringify(state));
      localStorage.setItem(ACTIVE_SLOT_KEY, String(activeSlot));
    } catch (e) {}
  }

  function clearSave() {
    state = null;
    try { localStorage.removeItem(getSlotKey(activeSlot)); } catch (e) {}
  }

  function switchSaveSlot(slotNum) {
    activeSlot = Math.max(1, Math.min(3, Number(slotNum) || 1));
    try { localStorage.setItem(ACTIVE_SLOT_KEY, String(activeSlot)); } catch (e) {}
    state = loadSave(activeSlot);
    activeTab = "fight";
    renderCurrentView();
  }

  function createNewCareer(fighterEntry, customName, bg) {
    var b = bg.bonuses;
    var s = {
      fighterId: Number(fighterEntry.p1EngineId),
      fighterName: String(customName || fighterEntry.name || "PROSPECT").trim().toUpperCase().slice(0, 26),
      background: bg.id,
      boutIndex: 0,
      wins: 0,
      losses: 0,
      kos: 0,
      streak: 0,
      cash: 1500 + (b.cash || 0),
      hype: 15,
      rank: null,
      isChampion: false,
      isGoat: false,
      freeCamps: 2,
      rivalryArmed: false,
      gym: "none",
      perk: "none",
      campIntensity: "normal",
      titleDefenses: 0,
      presserDoneForBout: -1,
      presserPurseMult: 1.0,
      seenActs: { "1": true },
      stats: {
        hp: 76 + (b.hp || 0),
        power: 2 + (b.power || 0),
        kick: 2 + (b.kick || 0),
        chin: 2 + (b.chin || 0),
        guard: 2 + (b.guard || 0),
        heart: 2 + (b.heart || 0),
        wrestling: 2 + (b.wrestling || 0),
        jiujitsu: 2 + (b.jiujitsu || 0)
      },
      twist: FIGHT_WEEK_TWISTS[0],
      trophies: [],
      pendingFeed: [
        {
          id: "intro_" + Date.now(),
          boutNum: 1,
          author: "@STREETBEEFS_OFFICIAL",
          body: "Fresh meat in the yard! Word is " + String(customName || fighterEntry.name).toUpperCase() + " wants all the smoke tonight. What do you have to say?",
          choices: [
            { label: "RESPECT THE YARD (+10 HYPE)", hype: 10, cash: 250, reply: "Respect to everyone who steps in. Let's put on a show." },
            { label: "TALK TRASH (+18 HYPE, +$400)", hype: 18, cash: 400, reply: "Nobody in this backyard can survive Round 1 with me." }
          ]
        }
      ],
      recentFeed: []
    };
    return s;
  }

  function generateFightWeekFeed(bout, oppName) {
    var posts = [
      {
        id: "pre_" + bout.num + "_" + Date.now(),
        boutNum: bout.num,
        author: "@" + oppName.replace(/[^A-Z0-9]/gi, "").toUpperCase(),
        body: "They really put me in there with " + state.fighterName + " for " + bout.title + "? Easy paycheck. Don't blink.",
        choices: [
          { label: "STAY HUMBLE (+8 HYPE)", hype: 8, cash: 300, reply: "See you in the cage. I do my talking with my hands." },
          { label: "IGNITE RIVALRY (+16 HYPE, RIVALRY ON)", hype: 16, cash: 600, rival: true, reply: "Sign the bout agreement and bring an ambulance." }
        ]
      }
    ];
    if (bout.num >= 4) {
      posts.push({
        id: "spon_" + bout.num + "_" + Date.now(),
        boutNum: bout.num,
        author: "@OCTAGON_MEDIA",
        body: "Fight week press conference is LIVE! Fans are asking if your camp is ready for " + oppName + ".",
        choices: [
          { label: "SHOUT OUT SPONSORS (+$900)", hype: 5, cash: 900, reply: "Best camp of my life — shoutout to the whole team backing me!" },
          { label: "PREDICT R1 KO (+14 HYPE)", hype: 14, cash: 400, reply: "First-round knockout. Guarantee it." }
        ]
      });
    }
    return posts;
  }

  // ---- Modal & Full-Screen Dynamic Scaling ----
  function ensureModal() {
    var m = document.getElementById("story-career-modal");
    if (!m) {
      m = document.createElement("div");
      m.id = "story-career-modal";
      document.body.appendChild(m);
    }
    return m;
  }

  function scaleStoryStage() {
    var stage = document.getElementById("sm-stage");
    if (!stage) return;
    var vw = window.innerWidth || 1280;
    var vh = window.innerHeight || 720;
    var scale, logicalW, logicalH;
    if (vw / vh >= 1280 / 720) {
      scale = vh / 720;
      logicalW = Math.ceil(vw / scale);
      logicalH = 720;
    } else {
      scale = vw / 1280;
      logicalW = 1280;
      logicalH = Math.ceil(vh / scale);
    }
    stage.style.width = logicalW + "px";
    stage.style.height = logicalH + "px";
    stage.style.transform = "scale(" + scale.toFixed(5) + ")";
  }

  window.addEventListener("resize", function () {
    if (window.__STORY_CAREER_OPEN__) scaleStoryStage();
  });

  function makePillBtnHtml(id, extraCls) {
    return '<button id="' + id + '" class="fn-pill-btn ' + (extraCls || "") + '" type="button"><span class="fn-pill-frame"><span class="fn-pill-inner"></span></span></button>';
  }

  function hydratePillBtn(container, id, label, color, scale) {
    var btn = container.querySelector("#" + id);
    if (!btn) return null;
    var inner = btn.querySelector(".fn-pill-inner");
    renderPx(inner, label, { color: color || "#ffffff", scale: scale || 1, outline: false, shadow: true, letterSpacing: 1 });
    return btn;
  }

  // =========================================================================
  // RENDER: SETUP SCREEN (FULL-SCREEN FIGHTER ON LEFT + MAGMA BACKGROUNDS RIGHT)
  // =========================================================================
  function renderSetup(modal) {
    var list = getSelectableFighters();
    if (!list.length) return;
    setupPickIdx = ((setupPickIdx % list.length) + list.length) % list.length;
    var pick = list[setupPickIdx];
    if (!setupNameDraft) setupNameDraft = pick.name;

    var bgHtml = BACKGROUNDS.map(function (bg, idx) {
      var act = idx === setupBgIdx;
      return (
        '<button type="button" class="sm-magma-bar expandable' + (act ? ' active' : '') + '" data-bg-idx="' + idx + '" style="width:' + (act ? '540px' : '460px') + ';">' +
          '<span class="sm-magma-bg"></span>' +
          '<span class="sm-magma-content">' +
            '<span class="sm-magma-pill" data-px-bg="' + idx + '"></span>' +
            '<span class="sm-magma-desc">' + esc(bg.desc) + ' <strong style="color:#ffee00;">(' + esc(bg.bonusText) + ')</strong></span>' +
          '</span>' +
        '</button>'
      );
    }).join("");

    modal.innerHTML =
      '<div id="sm-stage" class="sm-stage bg-fightnow">' +
        '<div class="sm-vignette-right"></div>' +
        '<div class="sm-bottom-fade"></div>' +

        // Top Bar
        '<div class="sm-topbar">' +
          '<div class="sm-title-block">' +
            '<span id="sm-setup-title" class="sm-title-px"></span>' +
            '<span class="sm-title-line"></span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            [1, 2, 3].map(function (sl) {
              var sv = loadSave(sl);
              var lbl = sv ? ("SLOT " + sl + ": " + sv.fighterName.slice(0, 9)) : ("SLOT " + sl + " (NEW)");
              return '<button type="button" data-story-slot="' + sl + '" style="appearance:none;background:' + (sl === activeSlot ? '#e10e2d' : 'rgba(15,18,28,0.85)') + ';color:#fff;border:1px solid ' + (sl === activeSlot ? '#ffee00' : 'rgba(255,255,255,0.25)') + ';padding:5px 10px;font-size:12px;font-weight:800;letter-spacing:0.05em;cursor:pointer;border-radius:3px;">' + esc(lbl) + '</button>';
            }).join("") +
            makePillBtnHtml("sm-btn-tutorial", "") +
            makePillBtnHtml("sm-btn-back", "fn-back-btn") +
          '</div>' +
        '</div>' +

        // Left: HUGE Close-Up Fighter Showcase (NO box, exact Fight Now / CAF Studio scale!)
        '<div class="caf-hero-wrap">' +
          '<img id="sm-setup-hero" class="caf-hero-img" alt="Selected Fighter">' +
        '</div>' +

        // Bottom-Left Floating Fighter Picker & Name Input
        '<div class="sm-setup-pick-bar">' +
          '<div class="sm-setup-fighter-row">' +
            '<button id="sm-pick-prev" class="sm-arrow-btn" type="button" aria-label="Previous Fighter"><img src="./assets/UI/ui_arrow_left.png" alt="<"></button>' +
            '<div style="flex:1;min-width:0;">' +
              '<div class="caf-hero-name" style="font-size:38px;">' + esc(pick.name) + '</div>' +
              '<div class="caf-hero-meta">' + (pick.isCaf ? "CUSTOM FIGHTER" : "PRO ROSTER • " + esc(pick.record)) + ' &nbsp;(' + (setupPickIdx + 1) + '/' + list.length + ')</div>' +
            '</div>' +
            '<button id="sm-pick-next" class="sm-arrow-btn right" type="button" aria-label="Next Fighter"><img src="./assets/UI/ui_arrow_left.png" alt=">"></button>' +
          '</div>' +
          '<div style="display:flex;gap:10px;align-items:center;">' +
            '<input id="sm-name-input" class="caf-name-input" maxlength="26" value="' + esc(setupNameDraft) + '" placeholder="CAREER FIGHTER NAME">' +
            (pick.isCaf ? makePillBtnHtml("sm-btn-edit-setup-caf", "") : "") +
            makePillBtnHtml("sm-btn-create-caf", "active") +
          '</div>' +
        '</div>' +

        // Right: Fighting Background Expanding Magma Bars + BEGIN CAREER
        '<div class="sm-setup-right">' +
          '<div class="caf-group-label" style="font-size:16px;">SELECT YOUR FIGHTING BACKGROUND</div>' +
          '<div style="display:flex;flex-direction:column;gap:12px;">' + bgHtml + '</div>' +
          '<div style="margin-top:auto;display:flex;justify-content:flex-end;align-items:center;gap:16px;">' +
            '<div class="fn-fight-wrap">' +
              '<button id="sm-btn-begin" class="fn-fight-btn" type="button"></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    scaleStoryStage();

    // Hydrate 16-bit Pixel Fonts
    renderPx(modal.querySelector("#sm-setup-title"), "STORY MODE", { color: "#ffffff", scale: 2.2, outline: false, shadow: true, letterSpacing: 2 });
    hydratePillBtn(modal, "sm-btn-tutorial", "TUTORIAL", "#ffffff", 1);
    hydratePillBtn(modal, "sm-btn-back", "BACK", "#ff2442", 1);
    hydratePillBtn(modal, "sm-btn-create-caf", "+ CREATE FIGHTER", "#ffffff", 1);
    if (pick.isCaf) {
      hydratePillBtn(modal, "sm-btn-edit-setup-caf", "EDIT / DELETE", "#ffee00", 1);
    }
    renderPx(modal.querySelector("#sm-btn-begin"), "BEGIN CAREER", { color: "#ffffff", scale: 1.65, outline: false, shadow: true, letterSpacing: 2 });

    BACKGROUNDS.forEach(function (bg, idx) {
      var act = idx === setupBgIdx;
      renderPx(modal.querySelector('[data-px-bg="' + idx + '"]'), bg.label, {
        color: act ? "#000000" : "#ffffff",
        scale: 1.45,
        outline: false,
        shadow: !act,
        letterSpacing: 1
      });
    });

    // Render HUGE full-size fighter sprite (CAF faceOffP1 OR roster renderFighterFaceOff!)
    applyFaceOffSprite(modal.querySelector("#sm-setup-hero"), pick, true);

    // Bind events
    modal.querySelectorAll("[data-story-slot]").forEach(function (sb) {
      sb.onclick = function () { switchSaveSlot(sb.getAttribute("data-story-slot")); };
    });
    modal.querySelector("#sm-btn-back").onclick = function () { closeCareerMode(); };
    modal.querySelector("#sm-btn-tutorial").onclick = function () {
      launchTutorial(pick.p1EngineId);
    };
    modal.querySelector("#sm-pick-prev").onclick = function () {
      setupPickIdx = (setupPickIdx - 1 + list.length) % list.length;
      setupNameDraft = list[setupPickIdx].name;
      renderSetup(modal);
    };
    modal.querySelector("#sm-pick-next").onclick = function () {
      setupPickIdx = (setupPickIdx + 1) % list.length;
      setupNameDraft = list[setupPickIdx].name;
      renderSetup(modal);
    };
    var nameInp = modal.querySelector("#sm-name-input");
    if (nameInp) {
      nameInp.oninput = function () { setupNameDraft = nameInp.value.toUpperCase(); };
    }
    var editSetupBtn = modal.querySelector("#sm-btn-edit-setup-caf");
    if (editSetupBtn && pick.isCaf) {
      editSetupBtn.onclick = function () {
        if (typeof window.openCafStudio === "function") {
          window.openCafStudio({
            editId: pick.p1EngineId,
            onSave: function (savedCaf) {
              var updated = getSelectableFighters();
              var idx = updated.findIndex(function (e) { return Number(e.p1EngineId) === Number(savedCaf.id); });
              setupPickIdx = idx >= 0 ? idx : 0;
              setupNameDraft = String(savedCaf.name || "CUSTOM FIGHTER").toUpperCase();
              renderCurrentView();
            },
            onDelete: function () {
              var updated = getSelectableFighters();
              setupPickIdx = 0;
              setupNameDraft = updated.length ? updated[0].name : "";
              renderCurrentView();
            }
          });
        }
      };
    }
    modal.querySelector("#sm-btn-create-caf").onclick = function () {
      if (typeof window.openCafStudio === "function") {
        window.openCafStudio({
          forceNew: true,
          onSave: function (savedCaf) {
            var updated = getSelectableFighters();
            var idx = updated.findIndex(function (e) { return Number(e.p1EngineId) === Number(savedCaf.id); });
            setupPickIdx = idx >= 0 ? idx : 0;
            setupNameDraft = String(savedCaf.name || "CUSTOM FIGHTER").toUpperCase();
            renderCurrentView();
          }
        });
      }
    };
    modal.querySelectorAll("[data-bg-idx]").forEach(function (btn) {
      btn.onclick = function () {
        setupBgIdx = Number(btn.getAttribute("data-bg-idx")) || 0;
        renderSetup(modal);
      };
    });
    modal.querySelector("#sm-btn-begin").onclick = function () {
      var bg = BACKGROUNDS[setupBgIdx] || BACKGROUNDS[0];
      var chosenName = (setupNameDraft || pick.name).trim() || pick.name;
      fadeSwap(function () {
        state = createNewCareer(pick, chosenName, bg);
        saveState();
        activeTab = "fight";
        var act1 = ACTS[0];
        cutsceneState = {
          title: act1.name,
          speaker: "CAREER PROLOGUE",
          text: act1.intro,
          bg: act1.bg,
          onDone: function () { cutsceneState = null; renderCurrentView(); }
        };
        renderCurrentView();
      });
    };
  }

  // =========================================================================
  // RENDER: HUB TOP HUD STRIP (SHARED ACROSS FIGHT & SUB-TABS)
  // =========================================================================
  function buildTopHudHtml(p1Entry, actObj) {
    var rankTxt = state.isChampion ? "CHAMPION" : (state.rank ? ("#" + state.rank + " UFC") : "UNRANKED");
    return (
      '<div class="sm-hub-hud">' +
        '<div class="sm-hub-id">' +
          '<img class="sm-hub-ava" src="' + esc(p1Entry.portrait || "") + '" alt="Fighter">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:10px;">' +
              '<span class="sm-hub-name">' + esc(state.fighterName) + '</span>' +
              '<span class="sm-act-tag" style="background:' + actObj.color + ';">' + esc(rankTxt) + '</span>' +
            '</div>' +
            '<div class="sm-hub-stats">' +
              '<span>REC <strong style="color:#fff;">' + state.wins + '-' + state.losses + ' (' + state.kos + ' KO)</strong></span>' +
              '<span>CASH <strong style="color:#4ade80;">$' + Number(state.cash || 0).toLocaleString() + '</strong></span>' +
              '<span>HYPE <strong style="color:#ffee00;">' + Number(state.hype || 0) + '%</strong></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:10px;align-items:center;">' +
          (p1Entry.isCaf ? makePillBtnHtml("sm-btn-edit-caf", "") : "") +
          makePillBtnHtml("sm-btn-hub-tut", "") +
          makePillBtnHtml("sm-btn-hub-back", "fn-back-btn") +
        '</div>' +
      '</div>'
    );
  }

  function bindTopHud(modal, p1Entry) {
    if (p1Entry.isCaf) {
      var editBtn = hydratePillBtn(modal, "sm-btn-edit-caf", "EDIT LOOK", "#ffee00", 1);
      if (editBtn) {
        editBtn.onclick = function () {
          if (typeof window.openCafStudio === "function") {
            window.openCafStudio({
              editId: p1Entry.p1EngineId,
              onSave: function (saved) {
                if (saved && saved.name) { state.fighterName = String(saved.name).toUpperCase(); saveState(); }
                renderCurrentView();
              }
            });
          }
        };
      }
    }
    var tutBtn = hydratePillBtn(modal, "sm-btn-hub-tut", "TUTORIAL", "#ffffff", 1);
    if (tutBtn) tutBtn.onclick = function () { launchTutorial(p1Entry.p1EngineId); };
    var backBtn = hydratePillBtn(modal, "sm-btn-hub-back", "BACK", "#ff2442", 1);
    if (backBtn) backBtn.onclick = function () { closeCareerMode(); };
  }

  // =========================================================================
  // RENDER: HUB — FULL-SCREEN FIGHT TAB (EXACT FIGHT NOW FACE-OFF LAYOUT!)
  // =========================================================================
  function getCurrentBout() {
    if (state.boutIndex < STORY_BOUTS.length) {
      return STORY_BOUTS[state.boutIndex];
    }
    // Post-Game Champion Sandbox!
    var reg = getRegistryFighters();
    var vs = getRegistryVenues();
    var opp = reg[sandboxOppIdx % reg.length] || reg[0];
    var v = vs[sandboxVenueIdx % vs.length] || vs[0];
    return {
      num: state.wins + state.losses + 1,
      act: 6,
      oppSlug: opp.slug,
      venue: v.id,
      diff: 3,
      hpBonus: 22,
      title: "TITLE DEFENSE SANDBOX",
      purse: 250000,
      isTitle: true,
      isSandbox: true
    };
  }

  var cachedProcOppKey = "";
  var cachedProcOppEntry = null;

  function renderHubFight(modal) {
    var p1Entry = findPlayerEntry(state.fighterId);
    var bout = getCurrentBout();
    var oppReg = findFighterBySlug(bout.oppSlug);
    // Procedural CAF opponent for early Backyard / Pro Circuit / TUF bouts!
    if (bout.useProcCaf && !bout.isSandbox && window.BSMMA_STORY_SCENES && typeof window.BSMMA_STORY_SCENES.ensureProceduralOpp === "function") {
      var pKey = bout.num + ":" + (bout.cafSeed || 0);
      if (cachedProcOppKey === pKey && cachedProcOppEntry) {
        oppReg = cachedProcOppEntry;
      } else {
        var previewCfg = window.BSMMA_STORY_SCENES.buildProceduralCafConfig(bout);
        oppReg = Object.assign({}, oppReg, {
          name: previewCfg.name,
          nickname: previewCfg.nickname,
          record: previewCfg.record,
          p2EngineId: 960,
          isProcCaf: true
        });
        window.BSMMA_STORY_SCENES.ensureProceduralOpp(bout).then(function (res) {
          if (res && res.entry) {
            cachedProcOppKey = pKey;
            cachedProcOppEntry = res.entry;
            if (window.__STORY_CAREER_OPEN__ && activeTab === "fight") {
              var p2Img = document.getElementById("sm-p2-faceoff");
              if (p2Img) applyFaceOffSprite(p2Img, { isCaf: true, raw: res.entry, faceOffP2: res.entry.faceOffP2 }, false);
            }
          }
        });
      }
    }
    var venue = findVenueById(bout.venue);
    var actObj = ACTS[Math.max(0, Math.min(ACTS.length - 1, (bout.act || 1) - 1))];

    var p1Split = splitName(state.fighterName);
    var p2Split = splitName(oppReg.name);
    var p1Rating = Math.min(5, 3.0 + ((state.stats.power + state.stats.kick + state.stats.chin + state.stats.guard + state.stats.heart) / 24));
    var p2Rating = Number(oppReg.rating || 4.0);
    var totalPurse = Math.round(bout.purse * (state.rivalryArmed ? 2.0 : 1.0) * ((state.twist && state.twist.purseMult) || 1.0) * (state.presserPurseMult || 1.0));
    var pendingCount = (state.pendingFeed || []).length;
    var freeCamps = Number(state.freeCamps || 0);

    var navDefs = [
      { id: "fight",    label: "FIGHT" },
      { id: "camp",     label: "CAMP",     badge: freeCamps > 0 ? freeCamps : 0, badgeCls: "camp" },
      { id: "gear",     label: "GEAR" },
      { id: "ranks",    label: "RANKS" },
      { id: "feed",     label: "FEED",     badge: pendingCount > 0 ? pendingCount : 0, badgeCls: "" },
      { id: "trophies", label: "TROPHIES" }
    ];

    var leftTabs = navDefs.slice(0, 3);
    var rightTabs = navDefs.slice(3);
    function renderMiniTab(t) {
      var act = t.id === activeTab;
      return (
        '<button type="button" class="sm-mini-tab' + (act ? ' active' : '') + '" data-tab="' + t.id + '">' +
          '<span class="sm-mini-pill" data-mini-px="' + t.id + '"></span>' +
          (t.badge ? '<span class="sm-badge-count ' + (t.badgeCls || '') + '">' + t.badge + '</span>' : '') +
        '</button>'
      );
    }
    var leftMiniHtml = leftTabs.map(renderMiniTab).join("");
    var rightMiniHtml = rightTabs.map(renderMiniTab).join("");

    modal.innerHTML =
      '<div id="sm-stage" class="sm-stage bg-fightnow">' +
        // Top HUD
        buildTopHudHtml(p1Entry, actObj) +

        // Top-Center Event Banner
        '<div class="sm-fight-event-strip">' +
          '<div class="sm-event-act">' + esc(actObj.name) + (bout.isSandbox ? " • OPEN DEFENSE" : (" • BOUT " + bout.num + " / " + STORY_BOUTS.length)) + '</div>' +
          '<div class="sm-event-title">' + esc(bout.title) + '</div>' +
          '<div class="sm-event-alerts">' +
            makePillBtnHtml("sm-btn-rivalry", state.rivalryArmed ? "active" : "") +
            makePillBtnHtml("sm-btn-presser", state.presserDoneForBout === bout.num ? "" : "active") +
            (state.twist ? '<span style="padding:4px 10px;background:rgba(10,6,14,0.86);border:1px solid #ffee00;font-size:13px;font-weight:700;color:#ffee00;">★ ' + esc(state.twist.title) + '</span>' : '') +
            (state.isChampion && state.titleDefenses > 0 ? '<span style="padding:4px 10px;background:rgba(250,204,21,0.18);border:1px solid #facc15;font-size:13px;font-weight:900;color:#ffee00;">🏆 ' + state.titleDefenses + ' DEFENSES</span>' : '') +
          '</div>' +
        '</div>' +

        // HUGE Full-Screen Face-Off Layer (1:1 Identical Scale & Position to Fight Now!)
        '<div class="fn-faceoff-layer">' +
          '<div class="fn-fighter-wrap p1"><img id="sm-p1-faceoff" class="fn-fighter-sprite" alt="Player"></div>' +
          '<div class="fn-fighter-wrap p2"><img id="sm-p2-faceoff" class="fn-fighter-sprite" alt="Opponent"></div>' +
        '</div>' +

        // Bottom Fade OVER fighter legs, UNDER nameplates & dock
        '<div class="sm-bottom-fade"></div>' +

        // Mid-Lower Nameplates + Center VS & Gold-Trimmed Venue Card
        '<div class="fn-mid-band" style="bottom:118px;">' +
          '<div class="fn-nameplate p1">' +
            '<div class="fn-name-top-row">' +
              '<span class="fn-first-name">' + esc(p1Split.first) + '</span>' +
              '<span class="fn-stars">' + renderStarsSvg(p1Rating, "p1") + '</span>' +
            '</div>' +
            '<span class="fn-last-name">' + esc(p1Split.last || state.fighterName) + '</span>' +
            '<div style="font-size:16px;font-weight:700;color:#cbd5e1;margin-top:4px;">HP ' + state.stats.hp + ' • PWR ' + state.stats.power + ' • KCK ' + state.stats.kick + ' • CHN ' + state.stats.chin + '</div>' +
          '</div>' +

          '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:auto;">' +
            '<img class="fn-vs-img" style="width:94px;height:94px;" src="./assets/UI/vs_badge.png" alt="VS">' +
            '<div class="fn-venue-picker">' +
              (bout.isSandbox ? '<button id="sm-sb-vprev" class="fn-venue-arrow" type="button">◀</button>' : '') +
              '<div class="fn-venue-frame-wrap">' +
                '<div class="fn-venue-frame">' +
                  '<div class="fn-venue-card">' +
                    '<img id="venue-preview" src="./' + esc(venue.preview) + '" alt="' + esc(venue.name) + '">' +
                    '<div class="fn-venue-bar"><span id="sm-venue-title" class="fn-venue-title"></span></div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              (bout.isSandbox ? '<button id="sm-sb-vnext" class="fn-venue-arrow" type="button">▶</button>' : '') +
            '</div>' +
            '<div style="font-size:15px;font-weight:800;color:#4ade80;text-shadow:0 2px 6px #000;">PURSE: $' + totalPurse.toLocaleString() + (state.rivalryArmed ? ' <span style="color:#ff4b64;">(2X RIVALRY!)</span>' : '') + '</div>' +
          '</div>' +

          '<div class="fn-nameplate p2">' +
            '<div class="fn-name-top-row">' +
              '<span class="fn-stars">' + renderStarsSvg(p2Rating, "p2") + '</span>' +
              '<span class="fn-first-name">' + esc(p2Split.first) + '</span>' +
            '</div>' +
            '<span class="fn-last-name">' + esc(p2Split.last || oppReg.name) + '</span>' +
            '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;pointer-events:auto;">' +
              (bout.isSandbox ? '<button id="sm-sb-oprev" class="sm-arrow-btn" type="button"><img src="./assets/UI/ui_arrow_left.png" style="width:22px;height:20px;"></button>' : '') +
              '<span style="font-size:16px;font-weight:700;color:#cbd5e1;">REC ' + esc(oppReg.record || "15-3") + ' • ' + (bout.diff === 3 ? "CHAMP AI" : (bout.diff === 2 ? "PRO AI" : "ROOKIE AI")) + '</span>' +
              (bout.isSandbox ? '<button id="sm-sb-onext" class="sm-arrow-btn right" type="button"><img src="./assets/UI/ui_arrow_left.png" style="width:22px;height:20px;"></button>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        // Bottom Dock: Balanced 3-Col (FIGHT/CAMP/RANKS Left | Huge Crimson FIGHT Center | FEED/TROPHIES Right)
        '<div class="sm-bottom-nav-dock">' +
          '<div class="sm-mini-tabs">' + leftMiniHtml + '</div>' +
          '<div class="fn-fight-wrap">' +
            '<button id="sm-btn-launch-fight" class="fn-fight-btn" type="button"></button>' +
          '</div>' +
          '<div class="sm-mini-tabs right">' + rightMiniHtml + '</div>' +
        '</div>' +
      '</div>';

    scaleStoryStage();
    bindTopHud(modal, p1Entry);

    // Hydrate 16-bit Pixel Texts
    hydratePillBtn(modal, "sm-btn-rivalry", state.rivalryArmed ? "RIVALRY ACTIVE (2X)" : "CALL OUT RIVAL", state.rivalryArmed ? "#ffee00" : "#ff4b64", 0.85);
    hydratePillBtn(modal, "sm-btn-presser", state.presserDoneForBout === bout.num ? "PRESSER DONE" : "PRESS CONFERENCE", "#38bdf8", 0.85);
    renderPx(modal.querySelector("#sm-venue-title"), venue.name, { color: "#ffffff", scale: 0.72, outline: false, shadow: true, letterSpacing: 1 });
    renderPx(modal.querySelector("#sm-btn-launch-fight"), "FIGHT", { color: "#ffffff", scale: 2, outline: false, shadow: true, letterSpacing: 2 });

    navDefs.forEach(function (t) {
      var act = t.id === activeTab;
      renderPx(modal.querySelector('[data-mini-px="' + t.id + '"]'), t.label, {
        color: act ? "#000000" : "#ffffff",
        scale: 0.95,
        outline: false,
        shadow: !act,
        letterSpacing: 1
      });
    });

    // Render BOTH fighters HUGE & FULL-SIZE!
    applyFaceOffSprite(modal.querySelector("#sm-p1-faceoff"), p1Entry, true);
    if (oppReg && oppReg.isProcCaf && oppReg.faceOffP2) {
      applyFaceOffSprite(modal.querySelector("#sm-p2-faceoff"), { isCaf: true, raw: oppReg, faceOffP2: oppReg.faceOffP2 }, false);
    } else {
      applyFaceOffSprite(modal.querySelector("#sm-p2-faceoff"), { isCaf: false, raw: oppReg, portrait: "./" + (oppReg.portrait || "") }, false);
    }

    function runPresserThen(afterFn) {
      if (!window.BSMMA_STORY_SCENES || typeof window.BSMMA_STORY_SCENES.openPressConference !== "function") {
        if (typeof afterFn === "function") afterFn();
        return;
      }
      window.BSMMA_STORY_SCENES.openPressConference({
        p1Fighter: p1Entry.raw || p1Entry,
        p2Fighter: oppReg,
        p1Name: state.fighterName,
        p2Name: oppReg.name,
        boutTitle: bout.title
      }, function (res) {
        state.presserDoneForBout = bout.num;
        if (res) {
          state.hype = Math.min(100, (state.hype || 0) + (res.hypeBonus || 0));
          state.presserPurseMult = Math.max(state.presserPurseMult || 1.0, res.purseMult || 1.0);
          if (res.freeCampBonus) state.freeCamps = (state.freeCamps || 0) + res.freeCampBonus;
          if (res.armRivalry) state.rivalryArmed = true;
        }
        saveState();
        if (typeof afterFn === "function") afterFn();
        else renderCurrentView();
      });
    }

    // Bind Fight Tab Actions
    modal.querySelector("#sm-btn-rivalry").onclick = function () {
      state.rivalryArmed = !state.rivalryArmed;
      saveState();
      renderCurrentView();
    };
    var presserBtn = modal.querySelector("#sm-btn-presser");
    if (presserBtn) {
      presserBtn.onclick = function () { runPresserThen(); };
    }
    modal.querySelector("#sm-btn-launch-fight").onclick = function () {
      var startNow = function () {
        if (bout.useProcCaf && !bout.isSandbox && window.BSMMA_STORY_SCENES) {
          window.BSMMA_STORY_SCENES.ensureProceduralOpp(bout).then(function (r) {
            launchStoryBout(p1Entry, (r && r.entry) ? r.entry : oppReg, bout, venue);
          });
        } else {
          launchStoryBout(p1Entry, oppReg, bout, venue);
        }
      };
      if (bout.hasPresser && state.presserDoneForBout !== bout.num && window.BSMMA_STORY_SCENES) {
        runPresserThen(startNow);
      } else {
        startNow();
      }
    };
    modal.querySelectorAll("[data-tab]").forEach(function (b) {
      b.onclick = function () {
        var nextTab = b.getAttribute("data-tab") || "fight";
        if (nextTab === activeTab) return;
        // Smooth black fade when leaving the full-screen Fight Arena into Training/Ranks/Feed/Trophies!
        fadeSwap(function () {
          activeTab = nextTab;
          renderCurrentView();
        });
      };
    });
    if (bout.isSandbox) {
      var reg = getRegistryFighters();
      var vs = getRegistryVenues();
      modal.querySelector("#sm-sb-oprev").onclick = function () { sandboxOppIdx = (sandboxOppIdx - 1 + reg.length) % reg.length; renderCurrentView(); };
      modal.querySelector("#sm-sb-onext").onclick = function () { sandboxOppIdx = (sandboxOppIdx + 1) % reg.length; renderCurrentView(); };
      modal.querySelector("#sm-sb-vprev").onclick = function () { sandboxVenueIdx = (sandboxVenueIdx - 1 + vs.length) % vs.length; renderCurrentView(); };
      modal.querySelector("#sm-sb-vnext").onclick = function () { sandboxVenueIdx = (sandboxVenueIdx + 1) % vs.length; renderCurrentView(); };
    }
  }

  // =========================================================================
  // RENDER: HUB — SUB-TABS (CAMP, RANKS, FEED, TROPHIES — EXACT MAIN MENU STYLE!)
  // =========================================================================
  function renderHubSubTab(modal) {
    var p1Entry = findPlayerEntry(state.fighterId);
    var bout = getCurrentBout();
    var actObj = ACTS[Math.max(0, Math.min(ACTS.length - 1, (bout.act || 1) - 1))];
    var pendingCount = (state.pendingFeed || []).length;
    var freeCamps = Number(state.freeCamps || 0);

    var navDefs = [
      { id: "fight",    label: "FIGHT CARD",  desc: "Return to the full-screen bout face-off & start your fight." },
      { id: "camp",     label: "TRAINING",    desc: "Upgrade striking, chin, guard, cardio & build fight hype.", badge: freeCamps > 0 ? freeCamps : 0, badgeCls: "camp" },
      { id: "gear",     label: "FIGHT GEAR",  desc: "Customize your fight shorts and MMA gloves for the cage." },
      { id: "ranks",    label: "RANKINGS",    desc: "Track your climb through the UFC Top 15 division." },
      { id: "feed",     label: "CAGEGRAM",    desc: "Respond to callouts, sponsors & press week drama.", badge: pendingCount > 0 ? pendingCount : 0, badgeCls: "" },
      { id: "trophies", label: "TROPHIES",    desc: "View career accolades or start a fresh Story Mode run." }
    ];

    var leftNavHtml = navDefs.map(function (t) {
      var act = t.id === activeTab;
      return (
        '<button type="button" class="sm-magma-bar expandable' + (act ? ' active' : '') + '" data-tab="' + t.id + '">' +
          '<span class="sm-magma-bg"></span>' +
          '<span class="sm-magma-content">' +
            '<span class="sm-magma-row">' +
              '<span class="sm-magma-pill" data-nav-px="' + t.id + '"></span>' +
              (t.badge ? '<span class="sm-badge-count ' + (t.badgeCls || '') + '">' + t.badge + '</span>' : '') +
            '</span>' +
            '<span class="sm-magma-desc">' + esc(t.desc) + '</span>' +
          '</span>' +
        '</button>'
      );
    }).join("");

    var rightContentHtml = "";
    if (activeTab === "camp") {
      rightContentHtml = buildCampContentHtml(freeCamps);
    } else if (activeTab === "gear") {
      rightContentHtml = buildGearContentHtml();
    } else if (activeTab === "ranks") {
      rightContentHtml = buildRanksContentHtml(p1Entry);
    } else if (activeTab === "feed") {
      rightContentHtml = buildFeedContentHtml();
    } else if (activeTab === "trophies") {
      rightContentHtml = buildTrophiesContentHtml();
    }

    modal.innerHTML =
      '<div id="sm-stage" class="sm-stage bg-arena">' +
        '<div class="sm-vignette-left"></div>' +
        buildTopHudHtml(p1Entry, actObj) +
        '<div class="sm-subtab-layout">' +
          '<div class="sm-left-nav-col">' + leftNavHtml + '</div>' +
          '<div class="sm-open-content">' + rightContentHtml + '</div>' +
        '</div>' +
      '</div>';

    scaleStoryStage();
    bindTopHud(modal, p1Entry);

    navDefs.forEach(function (t) {
      var act = t.id === activeTab;
      renderPx(modal.querySelector('[data-nav-px="' + t.id + '"]'), t.label, {
        color: act ? "#000000" : "#ffffff",
        scale: 1.45,
        outline: false,
        shadow: !act,
        letterSpacing: 1
      });
    });

    modal.querySelectorAll("[data-tab]").forEach(function (b) {
      b.onclick = function () {
        var nextTab = b.getAttribute("data-tab") || "fight";
        if (nextTab === activeTab) return;
        confirmResetArmed = false;
        // Smooth black fade when returning to the full-screen Fight Arena!
        if (nextTab === "fight") {
          fadeSwap(function () {
            activeTab = nextTab;
            renderCurrentView();
          });
        } else {
          activeTab = nextTab;
          renderCurrentView();
        }
      };
    });

    // Hydrate section header & sub-tab controls
    if (activeTab === "camp") bindCampHandlers(modal, freeCamps);
    if (activeTab === "gear") bindGearHandlers(modal);
    if (activeTab === "ranks") {
      renderPx(modal.querySelector("#sm-sub-title"), "DIVISIONAL RANKINGS", { color: "#ffffff", scale: 1.5, outline: false, shadow: true, letterSpacing: 1 });
    }
    if (activeTab === "feed") bindFeedHandlers(modal);
    if (activeTab === "trophies") bindTrophiesHandlers(modal);
  }

  function buildCampContentHtml(freeCamps) {
    var st = state.stats;
    var cards = TRAINING_DRILLS.map(function (d) {
      var cur = d.stat === "hype" ? state.hype : (st[d.stat] || 1);
      var maxed = cur >= d.max;
      var cost = getDrillCost(d, cur);
      var isFree = freeCamps > 0 && !maxed;
      var canAfford = isFree || state.cash >= cost;
      var btnLabel = maxed ? "MAXED" : (isFree ? "FREE CAMP" : ("$" + cost.toLocaleString()));
      var pipsHtml = "";
      if (d.stat !== "hype") {
        pipsHtml = '<div style="display:flex;gap:4px;margin:2px 0;">';
        for (var pi = 1; pi <= d.max; pi++) {
          pipsHtml += '<span style="flex:1;height:6px;background:' + (pi <= cur ? d.color : 'rgba(255,255,255,0.12)') + ';"></span>';
        }
        pipsHtml += '</div>';
      }
      return (
        '<div class="sm-action-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<span class="sm-card-title">' + esc(d.name) + '</span>' +
            '<span style="font-size:16px;font-weight:800;color:#ffee00;">' + (d.stat === "hype" ? (cur + "%") : ("LV " + cur + " / " + d.max)) + '</span>' +
          '</div>' +
          pipsHtml +
          '<div class="sm-card-desc">' + esc(d.desc) + '</div>' +
          '<div style="margin-top:auto;padding-top:6px;display:flex;justify-content:space-between;align-items:center;">' +
            '<span style="font-size:13px;font-weight:700;color:#94a3b8;">' + (maxed ? 'MAX LEVEL' : ('NEXT: $' + cost.toLocaleString())) + '</span>' +
            '<button type="button" class="fn-pill-btn ' + (isFree ? 'active' : '') + '" data-drill="' + d.id + '" ' + ((maxed || !canAfford) ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : '') + '>' +
              '<span class="fn-pill-frame"><span class="fn-pill-inner" data-drill-px="' + d.id + '" data-drill-lbl="' + btnLabel + '"></span></span>' +
            '</button>' +
          '</div>' +
        '</div>'
      );
    }).join("");

    var gymHtml = GYMS.map(function (g) {
      var act = (state.gym || "none") === g.id;
      return '<button type="button" data-story-gym="' + g.id + '" style="appearance:none;background:' + (act ? '#e10e2d' : '#121624') + ';color:#fff;border:1px solid ' + (act ? '#ffee00' : 'rgba(255,255,255,0.2)') + ';border-radius:4px;padding:4px 9px;font-size:12px;font-weight:800;cursor:pointer;" title="' + esc(g.bonus) + '">' + esc(g.name) + '</button>';
    }).join("");
    var perkHtml = PERKS.map(function (p) {
      var unlocked = p.check(state);
      var act = (state.perk || "none") === p.id;
      return '<button type="button" data-story-perk="' + p.id + '" ' + (unlocked ? '' : 'disabled') + ' style="appearance:none;background:' + (act ? '#facc15' : '#121624') + ';color:' + (act ? '#000' : '#fff') + ';opacity:' + (unlocked ? '1' : '0.4') + ';border:1px solid ' + (act ? '#ffee00' : 'rgba(255,255,255,0.2)') + ';border-radius:4px;padding:4px 9px;font-size:12px;font-weight:800;cursor:' + (unlocked ? 'pointer' : 'not-allowed') + ';" title="' + esc(p.unlockText) + '">' + esc(p.name) + (unlocked ? '' : ' 🔒') + '</button>';
    }).join("");
    var intHtml = ["light", "normal", "hard"].map(function (lvl) {
      var act = (state.campIntensity || "normal") === lvl;
      var lbl = lvl === "hard" ? "HARD (+1 CAMP, -10% HP)" : (lvl === "light" ? "LIGHT (FRESH)" : "NORMAL");
      return '<button type="button" data-story-int="' + lvl + '" style="appearance:none;background:' + (act ? '#38bdf8' : '#121624') + ';color:' + (act ? '#000' : '#fff') + ';border:1px solid ' + (act ? '#7dd3fc' : 'rgba(255,255,255,0.2)') + ';border-radius:4px;padding:4px 9px;font-size:12px;font-weight:800;cursor:pointer;">' + lbl + '</button>';
    }).join("");

    return (
      '<div class="sm-section-head">' +
        '<span id="sm-sub-title"></span>' +
        '<span style="font-size:17px;font-weight:800;color:' + (freeCamps > 0 ? '#86efac' : '#cbd5e1') + ';">' +
          (freeCamps > 0 ? ('★ ' + freeCamps + ' FREE SESSION' + (freeCamps > 1 ? 'S' : '') + ' AVAILABLE') : 'PAID CAMP SESSIONS') +
        '</span>' +
      '</div>' +
      '<div style="display:flex;gap:14px;flex-wrap:wrap;padding:8px 14px;background:rgba(10,6,14,0.82);border-left:4px solid #38bdf8;font-size:13px;font-weight:800;align-items:center;">' +
        '<span style="color:#94a3b8;">GYM:</span>' + gymHtml +
        '<span style="color:#94a3b8;margin-left:8px;">PERK:</span>' + perkHtml +
        '<span style="color:#94a3b8;margin-left:8px;">CAMP:</span>' + intHtml +
      '</div>' +
      '<div style="display:flex;gap:14px;flex-wrap:wrap;padding:10px 14px;background:rgba(10,6,14,0.78);border-left:4px solid #ffee00;font-size:16px;font-weight:800;">' +
        '<span>MAX HP <strong style="color:#4ade80;">' + st.hp + '</strong></span>' +
        '<span>POWER <strong style="color:#ff4b64;">' + st.power + '/10</strong></span>' +
        '<span>KICK <strong style="color:#38bdf8;">' + st.kick + '/10</strong></span>' +
        '<span>CHIN <strong style="color:#ffee00;">' + st.chin + '/10</strong></span>' +
        '<span>GUARD <strong style="color:#a78bfa;">' + st.guard + '/10</strong></span>' +
        '<span>HEART <strong style="color:#fb923c;">' + st.heart + '/10</strong></span>' +
        '<span>WRESTLING <strong style="color:#f87171;">' + (st.wrestling || 2) + '/10</strong></span>' +
        '<span>BJJ <strong style="color:#2dd4bf;">' + (st.jiujitsu || 2) + '/10</strong></span>' +
      '</div>' +
      '<div class="sm-card-grid">' + cards + '</div>'
    );
  }

  function bindCampHandlers(modal, freeCamps) {
    renderPx(modal.querySelector("#sm-sub-title"), "TRAINING CAMP", { color: "#ffffff", scale: 1.5, outline: false, shadow: true, letterSpacing: 1 });
    modal.querySelectorAll("[data-story-gym]").forEach(function (b) {
      b.onclick = function () { state.gym = b.getAttribute("data-story-gym"); saveState(); renderCurrentView(); };
    });
    modal.querySelectorAll("[data-story-perk]").forEach(function (b) {
      b.onclick = function () { state.perk = b.getAttribute("data-story-perk"); saveState(); renderCurrentView(); };
    });
    modal.querySelectorAll("[data-story-int]").forEach(function (b) {
      b.onclick = function () {
        var nextI = b.getAttribute("data-story-int");
        if (nextI === "hard" && state.campIntensity !== "hard") state.freeCamps = (state.freeCamps || 0) + 1;
        else if (nextI !== "hard" && state.campIntensity === "hard") state.freeCamps = Math.max(0, (state.freeCamps || 0) - 1);
        state.campIntensity = nextI;
        saveState();
        renderCurrentView();
      };
    });
    modal.querySelectorAll("[data-drill-px]").forEach(function (el) {
      renderPx(el, el.getAttribute("data-drill-lbl"), { color: "#ffffff", scale: 0.9, outline: false, shadow: true, letterSpacing: 1 });
    });
    modal.querySelectorAll("[data-drill]").forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute("data-drill");
        var d = TRAINING_DRILLS.find(function (x) { return x.id === id; });
        if (!d) return;
        var cur = d.stat === "hype" ? state.hype : (state.stats[d.stat] || 1);
        if (cur >= d.max) return;
        var cost = getDrillCost(d, cur);
        if (state.freeCamps > 0) {
          state.freeCamps--;
        } else if (state.cash >= cost) {
          state.cash -= cost;
        } else {
          return;
        }
        if (d.stat === "hype") {
          state.hype = Math.min(100, state.hype + 12);
        } else {
          state.stats[d.stat] = Math.min(d.max, (state.stats[d.stat] || 1) + 1);
          if (d.stat === "heart") state.stats.hp += 5;
        }
        saveState();
        renderCurrentView();
      };
    });
  }

  function buildGearContentHtml() {
    var sStyle = Number(state.shortsStyle || 0);
    if (SHORTS_OPTIONS.indexOf(sStyle) === -1) sStyle = 0;
    var gStyle = Number(state.glovesStyle || 0);
    if (GLOVES_OPTIONS.indexOf(gStyle) === -1) gStyle = 0;
    var sIdx = SHORTS_OPTIONS.indexOf(sStyle);
    var gIdx = GLOVES_OPTIONS.indexOf(gStyle);
    var sImg = sStyle > 0 ? ('./assets/UI/sprite-174-' + sStyle + '.png') : '';
    var gImg = gStyle > 0 ? ('./assets/misc/sprite-243-' + gStyle + '.png') : '';

    return (
      '<div class="sm-section-head">' +
        '<span id="sm-sub-title"></span>' +
        makePillBtnHtml("sm-gear-reset", "") +
      '</div>' +
      '<div class="sm-card-grid" style="margin-top:8px;">' +
        '<div class="sm-action-card" style="border-left-color:#ffee00;padding:22px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<span class="sm-card-title">CUSTOM FIGHT SHORTS</span>' +
            '<span style="font-size:15px;font-weight:800;color:#ffee00;">' + (sStyle === 0 ? "DEFAULT" : ("STYLE " + sIdx + " / " + (SHORTS_OPTIONS.length - 1))) + '</span>' +
          '</div>' +
          '<div class="sm-card-desc">Choose your fight shorts for Story Mode bouts.</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:12px;">' +
            '<button id="sm-shorts-prev" class="sm-arrow-btn" type="button"><img src="./assets/UI/ui_arrow_left.png" style="width:34px;height:30px;"></button>' +
            '<div style="height:140px;flex:1;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.52);border:1px solid rgba(255,255,255,0.14);">' +
              (sImg ? '<img src="' + sImg + '" style="height:112px;width:auto;image-rendering:pixelated;" alt="Shorts">' : '<span style="font-size:18px;font-weight:800;color:#94a3b8;">FIGHTER DEFAULT</span>') +
            '</div>' +
            '<button id="sm-shorts-next" class="sm-arrow-btn right" type="button"><img src="./assets/UI/ui_arrow_left.png" style="width:34px;height:30px;"></button>' +
          '</div>' +
        '</div>' +

        '<div class="sm-action-card" style="border-left-color:#38bdf8;padding:22px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<span class="sm-card-title">CUSTOM FIGHT GLOVES</span>' +
            '<span style="font-size:15px;font-weight:800;color:#38bdf8;">' + (gStyle === 0 ? "DEFAULT" : ("STYLE " + gIdx + " / " + (GLOVES_OPTIONS.length - 1))) + '</span>' +
          '</div>' +
          '<div class="sm-card-desc">Choose your MMA gloves for Story Mode bouts.</div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:12px;">' +
            '<button id="sm-gloves-prev" class="sm-arrow-btn" type="button"><img src="./assets/UI/ui_arrow_left.png" style="width:34px;height:30px;"></button>' +
            '<div style="height:140px;flex:1;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.52);border:1px solid rgba(255,255,255,0.14);">' +
              (gImg ? '<img src="' + gImg + '" style="height:112px;width:auto;image-rendering:pixelated;" alt="Gloves">' : '<span style="font-size:18px;font-weight:800;color:#94a3b8;">FIGHTER DEFAULT</span>') +
            '</div>' +
            '<button id="sm-gloves-next" class="sm-arrow-btn right" type="button"><img src="./assets/UI/ui_arrow_left.png" style="width:34px;height:30px;"></button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function bindGearHandlers(modal) {
    renderPx(modal.querySelector("#sm-sub-title"), "FIGHT GEAR", { color: "#ffffff", scale: 1.5, outline: false, shadow: true, letterSpacing: 1 });
    var rst = hydratePillBtn(modal, "sm-gear-reset", "RESET DEFAULT", "#ff4b64", 0.85);
    if (rst) {
      rst.onclick = function () {
        state.shortsStyle = 0;
        state.glovesStyle = 0;
        saveState();
        renderCurrentView();
      };
    }
    function cycleGear(key, arr, delta) {
      var curVal = Number(state[key] || 0);
      var idx = arr.indexOf(curVal);
      if (idx < 0) idx = 0;
      idx = (idx + delta + arr.length) % arr.length;
      state[key] = arr[idx];
      saveState();
      renderCurrentView();
    }
    var sp = modal.querySelector("#sm-shorts-prev"), sn = modal.querySelector("#sm-shorts-next");
    var gp = modal.querySelector("#sm-gloves-prev"), gn = modal.querySelector("#sm-gloves-next");
    if (sp) sp.onclick = function () { cycleGear("shortsStyle", SHORTS_OPTIONS, -1); };
    if (sn) sn.onclick = function () { cycleGear("shortsStyle", SHORTS_OPTIONS, 1); };
    if (gp) gp.onclick = function () { cycleGear("glovesStyle", GLOVES_OPTIONS, -1); };
    if (gn) gn.onclick = function () { cycleGear("glovesStyle", GLOVES_OPTIONS, 1); };
  }

  function buildRanksContentHtml(p1Entry) {
    var topSlugs = [
      "ilia_topuria", "islam_makhachev", "alexander_volkanovski", "alex_pereira",
      "max_holloway", "dustin_poirier", "sean_o_malley", "conor_mcgregor",
      "mike_tyson", "earnie_young", "akira_harada", "ray_roberts_jr",
      "roddy_savage", "frankie_herring", "joseph_kotey", "carl_lewison"
    ];
    var rows = [];
    var idx = 0;
    for (var pos = 0; pos <= 15; pos++) {
      var isPlayerSlot = (pos === 0 && state.isChampion) || (pos > 0 && state.rank === pos);
      if (isPlayerSlot) {
        rows.push({
          rankLabel: pos === 0 ? "C" : ("#" + pos),
          name: state.fighterName,
          rec: state.wins + "-" + state.losses,
          portrait: p1Entry.portrait,
          isPlayer: true,
          tag: pos === 0 ? "CHAMPION" : "YOU"
        });
      } else {
        var f = findFighterBySlug(topSlugs[idx % topSlugs.length]);
        idx++;
        rows.push({
          rankLabel: pos === 0 ? "C" : ("#" + pos),
          name: f.name,
          rec: f.record || "12-3",
          portrait: "./" + f.portrait,
          isPlayer: false,
          tag: pos === 0 ? "CHAMPION" : "CONTENDER"
        });
      }
    }

    return (
      '<div class="sm-section-head">' +
        '<span id="sm-sub-title"></span>' +
        '<span style="font-size:16px;font-weight:800;color:#ffee00;">YOUR STATUS: ' + (state.isChampion ? "UNDISPUTED CHAMPION" : (state.rank ? ("RANK #" + state.rank) : "UNRANKED PROSPECT")) + '</span>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        rows.map(function (r) {
          return (
            '<div class="sm-rank-item' + (r.isPlayer ? ' is-player' : '') + '">' +
              '<span style="color:' + (r.rankLabel === "C" ? "#ffee00" : "#ff4b64") + ';font-size:18px;font-weight:800;">' + r.rankLabel + '</span>' +
              '<img src="' + esc(r.portrait) + '" alt="">' +
              '<span style="color:#ffffff;">' + esc(r.name) + '</span>' +
              '<span style="color:#cbd5e1;">' + esc(r.rec) + '</span>' +
              '<span style="text-align:right;color:' + (r.isPlayer ? "#ffee00" : "#94a3b8") + ';font-size:13px;">' + r.tag + '</span>' +
            '</div>'
          );
        }).join("") +
      '</div>'
    );
  }

  function buildFeedContentHtml() {
    var pending = state.pendingFeed || [];
    var recent = state.recentFeed || [];
    var items = feedSubTab === "pending" ? pending : recent;

    var cardsHtml = items.length ? items.map(function (p, idx) {
      if (feedSubTab === "pending") {
        return (
          '<div class="sm-feed-card pending">' +
            '<div class="sm-feed-author">' + esc(p.author) + '</div>' +
            '<div class="sm-feed-body">' + esc(p.body) + '</div>' +
            '<div class="sm-feed-actions">' +
              (p.choices || []).map(function (c, cIdx) {
                return '<button type="button" class="fn-pill-btn" data-feed-idx="' + idx + '" data-choice-idx="' + cIdx + '"><span class="fn-pill-frame"><span class="fn-pill-inner" data-choice-px="' + idx + '_' + cIdx + '" data-choice-lbl="' + esc(c.label) + '"></span></span></button>';
              }).join("") +
            '</div>' +
          '</div>'
        );
      }
      return (
        '<div class="sm-feed-card">' +
          '<div class="sm-feed-author">' + esc(p.author) + '</div>' +
          '<div class="sm-feed-body">' + esc(p.body) + '</div>' +
          '<div style="font-size:15px;color:#86efac;font-weight:700;padding-left:10px;border-left:3px solid #22c55e;">YOU REPLIED: "' + esc(p.reply || "") + '"</div>' +
        '</div>'
      );
    }).join("") : '<div class="sm-feed-card"><div class="sm-feed-body" style="color:#94a3b8;">' + (feedSubTab === "pending" ? "All caught up! New posts arrive after your next fight." : "No recent replies yet for this fight week.") + '</div></div>';

    return (
      '<div class="sm-section-head">' +
        '<span id="sm-sub-title"></span>' +
        '<div style="display:flex;gap:10px;">' +
          makePillBtnHtml("sm-feed-tab-pending", feedSubTab === "pending" ? "active" : "") +
          makePillBtnHtml("sm-feed-tab-recent", feedSubTab === "recent" ? "active" : "") +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:12px;">' + cardsHtml + '</div>'
    );
  }

  function bindFeedHandlers(modal) {
    renderPx(modal.querySelector("#sm-sub-title"), "CAGEGRAM FEED", { color: "#ffffff", scale: 1.5, outline: false, shadow: true, letterSpacing: 1 });
    var pendBtn = hydratePillBtn(modal, "sm-feed-tab-pending", "NEEDS RESPONSE (" + (state.pendingFeed || []).length + ")", "#ffffff", 0.85);
    var recBtn = hydratePillBtn(modal, "sm-feed-tab-recent", "RECENT (" + (state.recentFeed || []).length + ")", "#ffffff", 0.85);
    if (pendBtn) pendBtn.onclick = function () { feedSubTab = "pending"; renderCurrentView(); };
    if (recBtn) recBtn.onclick = function () { feedSubTab = "recent"; renderCurrentView(); };

    modal.querySelectorAll("[data-choice-px]").forEach(function (el) {
      renderPx(el, el.getAttribute("data-choice-lbl"), { color: "#ffffff", scale: 0.78, outline: false, shadow: true, letterSpacing: 1 });
    });
    modal.querySelectorAll("[data-feed-idx]").forEach(function (btn) {
      btn.onclick = function () {
        var fIdx = Number(btn.getAttribute("data-feed-idx"));
        var cIdx = Number(btn.getAttribute("data-choice-idx"));
        var post = state.pendingFeed[fIdx];
        if (!post || !post.choices || !post.choices[cIdx]) return;
        var ch = post.choices[cIdx];
        state.hype = Math.min(100, (state.hype || 0) + (ch.hype || 0));
        state.cash = (state.cash || 0) + (ch.cash || 0);
        if (ch.rival) state.rivalryArmed = true;
        state.pendingFeed.splice(fIdx, 1);
        state.recentFeed = state.recentFeed || [];
        state.recentFeed.unshift({ author: post.author, body: post.body, reply: ch.reply });
        saveState();
        renderCurrentView();
      };
    });
  }

  function buildTrophiesContentHtml() {
    var unlocked = state.trophies || [];
    var cards = TROPHIES_DEF.map(function (t) {
      var has = unlocked.indexOf(t.id) !== -1;
      return (
        '<div class="sm-action-card" style="opacity:' + (has ? '1' : '0.45') + ';border-left-color:' + (has ? '#ffee00' : 'rgba(255,255,255,0.22)') + ';">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;">' +
            '<span class="sm-card-title" style="color:' + (has ? '#ffee00' : '#ffffff') + ';">' + (has ? '★ ' : '○ ') + esc(t.name) + '</span>' +
            '<span style="font-size:13px;font-weight:800;color:' + (has ? '#4ade80' : '#94a3b8') + ';">' + (has ? 'UNLOCKED' : 'LOCKED') + '</span>' +
          '</div>' +
          '<div class="sm-card-desc">' + esc(t.desc) + '</div>' +
        '</div>'
      );
    }).join("");

    return (
      '<div class="sm-section-head">' +
        '<span id="sm-sub-title"></span>' +
        makePillBtnHtml("sm-btn-reset-career", confirmResetArmed ? "active" : "") +
      '</div>' +
      '<div class="sm-card-grid">' + cards + '</div>'
    );
  }

  function bindTrophiesHandlers(modal) {
    renderPx(modal.querySelector("#sm-sub-title"), "TROPHY CASE", { color: "#ffffff", scale: 1.5, outline: false, shadow: true, letterSpacing: 1 });
    var rstBtn = hydratePillBtn(modal, "sm-btn-reset-career", confirmResetArmed ? "CONFIRM NEW CAREER" : "NEW CAREER", confirmResetArmed ? "#ffee00" : "#ff4b64", 0.85);
    if (rstBtn) {
      rstBtn.onclick = function () {
        if (!confirmResetArmed) {
          confirmResetArmed = true;
          renderCurrentView();
          return;
        }
        confirmResetArmed = false;
        fadeSwap(function () {
          clearSave();
          setupNameDraft = "";
          renderCurrentView();
        });
      };
    }
  }

  // =========================================================================
  // RENDER: FULL-SCREEN CINEMATIC CUTSCENE OVERLAY
  // =========================================================================
  function renderCutscene(modal) {
    var c = cutsceneState;
    modal.innerHTML =
      '<div id="sm-stage" class="sm-stage bg-arena">' +
        '<div class="sm-cutscene-overlay" style="background-image:url(\'' + esc(c.bg) + '\');">' +
          '<div class="sm-cutscene-grad"></div>' +
          '<div class="sm-cutscene-content">' +
            '<div class="sm-cutscene-speaker">' + esc(c.speaker || "STORY MODE") + '</div>' +
            '<span id="sm-cut-title" class="sm-title-px"></span>' +
            '<div class="sm-cutscene-text">' + esc(c.text) + '</div>' +
            '<div style="margin-top:8px;">' +
              '<div class="fn-fight-wrap" style="display:inline-block;">' +
                '<button id="sm-cut-continue" class="fn-fight-btn" type="button"></button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    scaleStoryStage();
    renderPx(modal.querySelector("#sm-cut-title"), c.title || "BIG SHOT MMA", { color: "#ffffff", scale: 2.1, outline: false, shadow: true, letterSpacing: 2 });
    renderPx(modal.querySelector("#sm-cut-continue"), "CONTINUE", { color: "#ffffff", scale: 1.6, outline: false, shadow: true, letterSpacing: 2 });
    modal.querySelector("#sm-cut-continue").onclick = function () {
      var cb = c.onDone;
      fadeSwap(function () {
        cutsceneState = null;
        if (typeof cb === "function") cb();
        else renderCurrentView();
      });
    };
  }

  // =========================================================================
  // LAUNCH FIGHT / TUTORIAL & POST-FIGHT RESOLUTION
  // =========================================================================
  function launchTutorial(fighterId) {
    fadeSwap(function () {
      var modal = ensureModal();
      window.__STORY_CAREER_OPEN__ = false;
      modal.classList.remove("modal-open");
      modal.style.display = "none";
      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") {
        window.BSMMA_MENU.hideAllMenusForFight();
      }
      if (typeof window.startTutorialScene === "function") {
        window.startTutorialScene(fighterId || 1);
      }
    });
  }

  function launchStoryBout(p1Entry, oppReg, bout, venue) {
    var st = state.stats;
    var rivalBoost = state.rivalryArmed ? 1.2 : 1.0;
    var p2Hp = Math.round((78 + (bout.hpBonus || 0)) * rivalBoost);
    var actObj = ACTS[Math.max(0, Math.min(ACTS.length - 1, (bout.act || 1) - 1))];

    var hpMult = (state.campIntensity === "hard") ? 0.90 : 1.0;
    var startP1Hp = Math.max(50, Math.round(st.hp * hpMult));
    var perkPowerBonus = (state.perk === "ko_artist") ? 1.08 : 1.0;
    var perkChinBonus = (state.perk === "iron_chin") ? 2 : 0;
    var perkBjjBonus = (state.perk === "sub_ace") ? 2 : 0;

    window.__STORY_FIGHT_ACTIVE__ = {
      shortsStyle: Number(state.shortsStyle || 0),
      glovesStyle: Number(state.glovesStyle || 0),
      perk: state.perk || "none",
      bout: {
        num: bout.num,
        act: bout.act,
        actName: actObj.name,
        title: bout.title,
        oppName: oppReg.name,
        oppSlug: oppReg.slug,
        venue: venue.id,
        purse: bout.purse,
        isTitle: !!bout.isTitle,
        isGoat: !!bout.isGoat,
        isRival: !!state.rivalryArmed,
        isSandbox: !!bout.isSandbox
      },
      p1Stats: {
        maxHp: startP1Hp,
        powerMult: (1.0 + (st.power - 2) * 0.055) * perkPowerBonus,
        kickMult: 1.0 + (st.kick - 2) * 0.06,
        kickCdBonus: Math.max(0, (st.kick - 2) * 0.04),
        chin: st.chin + perkChinBonus,
        guard: st.guard,
        guardReduce: Math.min(0.28, (st.guard - 1) * 0.03),
        heart: st.heart,
        wrestling: st.wrestling || 2,
        jiujitsu: (st.jiujitsu || 2) + perkBjjBonus,
        clutchBonus: Math.max(0, (st.heart - 2) * 0.05),
        record: state.wins + "-" + state.losses,
        rank: state.isChampion ? "C" : (state.rank ? ("#" + state.rank) : "NR"),
        oppRecord: oppReg.record || "14-3",
        oppRank: bout.isTitle ? "C" : (bout.rankAfter ? ("#" + bout.rankAfter) : "NR"),
        doubleChamp: !!state.isGoat
      }
    };

    window.__STORY_CAREER_OPEN__ = false;

    if (typeof window.startCustomFight === "function") {
      window.startCustomFight(
        p1Entry.p1EngineId,
        oppReg.p2EngineId,
        bout.diff || 2,
        venue.id,
        false,
        {
          storyMode: true,
          p1MaxHp: startP1Hp,
          p2MaxHp: p2Hp,
          p1NameOverride: state.fighterName,
          p2NameOverride: oppReg.name
        }
      );
    }
  }

  function unlockTrophy(id) {
    state.trophies = state.trophies || [];
    if (state.trophies.indexOf(id) === -1) state.trophies.push(id);
  }

  function onStoryFightComplete(result) {
    var active = window.__STORY_FIGHT_ACTIVE__;
    window.__STORY_FIGHT_ACTIVE__ = null;
    if (!state) state = loadSave();
    if (!state) {
      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
        window.BSMMA_MENU.showMainMenuImmediate();
      }
      return;
    }

    var won = !!(result && (result.won || result.p1Won));
    var byKo = !!(result && (result.ko || result.method === "KO" || result.method === "TKO"));
    var bout = getCurrentBout();
    var wasRival = !!state.rivalryArmed;
    var purseMult = (wasRival ? 2.0 : 1.0) * ((state.twist && state.twist.purseMult) || 1.0);

    if (won) {
      state.wins++;
      state.streak++;
      if (byKo) { state.kos++; unlockTrophy("first_ko"); }
      unlockTrophy("first_win");
      if (state.streak >= 3) unlockTrophy("streak_3");
      if (wasRival) unlockTrophy("rival_slayer");

      var purseMultFull = purseMult * (state.presserPurseMult || 1.0);
      var earned = Math.round(bout.purse * purseMultFull * (1 + (state.hype || 0) * 0.004));
      var bySub = !!(result && (result.method === "SUBMISSION" || result.submission));
      var potnBonus = (byKo || bySub) ? 50000 : 0;
      state.cash += earned + potnBonus;
      state.hype = Math.min(100, (state.hype || 0) + (wasRival ? 16 : 8) + ((byKo || bySub) ? 7 : 0));

      if (bout.isSandbox && state.isChampion) {
        state.titleDefenses = (state.titleDefenses || 0) + 1;
      }
      if (!bout.isSandbox) {
        if (bout.rankAfter === 0) state.isChampion = true;
        else if (typeof bout.rankAfter === "number") state.rank = bout.rankAfter;
        if (bout.num === 9) unlockTrophy("tuf_grad");
        if (state.rank && state.rank <= 5) unlockTrophy("top_5");
        if (bout.isTitle) {
          if (state.isChampion) state.titleDefenses = (state.titleDefenses || 0) + 1;
          state.isChampion = true;
          unlockTrophy("ufc_champ");
        }
        if (bout.isGoat) { state.isGoat = true; unlockTrophy("goat_crown"); }

        state.boutIndex = Math.min(STORY_BOUTS.length, state.boutIndex + 1);
      }
    } else {
      state.losses++;
      state.streak = 0;
      // Show money even on loss, harsher hype drop if rivalry was active
      state.cash += Math.round(bout.purse * 0.35);
      state.hype = Math.max(5, (state.hype || 15) - (wasRival ? 18 : 6));
    }

    // Reset per-fight-week state & generate fresh feed
    state.rivalryArmed = false;
    state.presserPurseMult = 1.0;
    state.presserDoneForBout = -1;
    state.campIntensity = "normal";
    state.freeCamps = 2;
    state.recentFeed = [];
    state.twist = FIGHT_WEEK_TWISTS[(state.wins + state.losses) % FIGHT_WEEK_TWISTS.length];
    var nextBout = getCurrentBout();
    var nextOpp = findFighterBySlug(nextBout.oppSlug);
    state.pendingFeed = generateFightWeekFeed(nextBout, nextOpp ? nextOpp.name : "CONTENDER");

    // Trigger Act Intro Cutscene if entering a brand new Act
    state.seenActs = state.seenActs || {};
    var nextActKey = String(nextBout.act || 1);
    if (won && !nextBout.isSandbox && !state.seenActs[nextActKey]) {
      state.seenActs[nextActKey] = true;
      var actInfo = ACTS[Math.max(0, Math.min(ACTS.length - 1, nextBout.act - 1))];
      cutsceneState = {
        title: actInfo.name,
        speaker: "NEW CHAPTER UNLOCKED",
        text: actInfo.intro,
        bg: actInfo.bg,
        onDone: function () { cutsceneState = null; renderCurrentView(); }
      };
    } else if (won && active && active.bout && active.bout.isGoat) {
      cutsceneState = {
        title: "G.O.A.T. IMMORTAL",
        speaker: "CAREER COMPLETE",
        text: "You conquered Streetbeefs, TUF APEX, the UFC Octagon, PRIDE, and the Roman Colosseum. Open Champion Defense Sandbox is now unlocked — defend your throne against anyone, anywhere!",
        bg: "./assets/story/story_belt.png",
        onDone: function () { cutsceneState = null; renderCurrentView(); }
      };
    }

    saveState();
    activeTab = "fight";
    var doFinishReturn = function () {
      fadeSwap(function () { openCareerMode(true); });
    };
    if (won && (bout.hasPresser || bout.isTitle || wasRival) && window.BSMMA_STORY_SCENES && typeof window.BSMMA_STORY_SCENES.openOctagonInterview === "function") {
      var p1Int = findPlayerEntry(state.fighterId);
      var callTargets = [
        findFighterBySlug("max_holloway"),
        findFighterBySlug("islam_makhachev"),
        findFighterBySlug("alex_pereira")
      ].filter(Boolean);
      window.BSMMA_STORY_SCENES.openOctagonInterview({
        p1Fighter: p1Int ? (p1Int.raw || p1Int) : null,
        p1Name: state.fighterName,
        calloutTargets: callTargets
      }, function (pick) {
        if (pick) {
          state.hype = Math.min(100, (state.hype || 0) + (pick.hypeBonus || 0));
          if (pick.freeCampBonus) state.freeCamps = (state.freeCamps || 0) + pick.freeCampBonus;
          if (pick.armRivalry) state.rivalryArmed = true;
          saveState();
        }
        doFinishReturn();
      });
    } else {
      doFinishReturn();
    }
  }

  function syncActiveStoryGear() {
    if (state && (window.__STORY_CAREER_OPEN__ || window.__STORY_FIGHT_ACTIVE__)) {
      window.__STORY_ACTIVE_GEAR__ = {
        fighterId: Number(state.fighterId || 0),
        shortsStyle: Number(state.shortsStyle || 0),
        glovesStyle: Number(state.glovesStyle || 0)
      };
    } else {
      window.__STORY_ACTIVE_GEAR__ = null;
    }
  }

  function renderCurrentView() {
    var modal = ensureModal();
    if (!state) state = loadSave();
    syncActiveStoryGear();
    if (cutsceneState) {
      renderCutscene(modal);
    } else if (!state) {
      renderSetup(modal);
    } else if (activeTab === "fight") {
      renderHubFight(modal);
    } else {
      renderHubSubTab(modal);
    }
  }

  function openCareerMode(immediate) {
    var doOpen = function () {
      var modal = ensureModal();
      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.hideAllMenusForFight === "function") {
        window.BSMMA_MENU.hideAllMenusForFight();
      }
      window.__STORY_CAREER_OPEN__ = true;
      state = loadSave();
      confirmResetArmed = false;
      modal.classList.add("modal-open");
      modal.style.display = "flex";
      renderCurrentView();
      if (window.BSMMA_MUSIC && typeof window.BSMMA_MUSIC.sync === "function") {
        window.BSMMA_MUSIC.sync();
      }
    };
    if (immediate === false && window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(doOpen);
    } else {
      doOpen();
    }
  }

  function closeCareerMode() {
    var doClose = function () {
      var modal = document.getElementById("story-career-modal");
      window.__STORY_CAREER_OPEN__ = false;
      window.__STORY_ACTIVE_GEAR__ = null;
      if (modal) {
        modal.classList.remove("modal-open");
        modal.style.display = "none";
      }
      if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
        window.BSMMA_MENU.showMainMenuImmediate();
      }
    };
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.fadeWithAction === "function") {
      window.BSMMA_MENU.fadeWithAction(doClose);
    } else {
      doClose();
    }
  }

  window.openCareerMode = openCareerMode;
  window.closeCareerMode = closeCareerMode;
  window.onStoryFightComplete = onStoryFightComplete;
  window.STORY_MODE = {
    open: openCareerMode,
    close: closeCareerMode,
    onFightComplete: onStoryFightComplete
  };
})();
