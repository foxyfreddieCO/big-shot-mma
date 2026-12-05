/*
 * BIG SHOT MMA - REVAMPED STORY CAREER MODE ("ROAD TO THE GOLD")
 * 100% Native Game Bitmap Font UI, Dynamic Fighter Names (live from Studio edits),
 * 5-Act Story Campaign, Branching Press Conferences, Training Camp, 12 Trophies & Auto-Save.
 */
(function () {
  "use strict";

  var SAVE_KEY = "bsmma_story_career_v1";

  var ACTS = [
    { id: 1, title: "ACT I: THE BACKYARD",     venue: "streetbeefs", badge: "YARD SCRAPPER", color: "#22c55e" },
    { id: 2, title: "ACT II: VEGAS CONTENDER", venue: "vegas",       badge: "CONTENDER",     color: "#a855f7" },
    { id: 3, title: "ACT III: OCTAGON RISING", venue: "ufc",         badge: "TOP 15 UFC",    color: "#ff1e42" },
    { id: 4, title: "ACT IV: WORLD TITLE",     venue: "tokyo",       badge: "#1 CONTENDER",  color: "#38bdf8" },
    { id: 5, title: "ACT V: FREEDOM 250 GOAT", venue: "whitehouse",  badge: "UNDISPUTED",    color: "#f5b82e" }
  ];

  var SPONSORS = [
    { minHype: 0,   name: "BACKYARD TAPE CO",   payout: 500 },
    { minHype: 30,  name: "YARD ENERGY DRINK",  payout: 2000 },
    { minHype: 75,  name: "VEGAS FIGHT GEAR",   payout: 6000 },
    { minHype: 130, name: "OCTAGON PRIME",      payout: 15000 },
    { minHype: 210, name: "FREEDOM 250 GOLD",   payout: 35000 }
  ];

  // Dynamic placeholders ({OPP_16}, {OPP_17}, {OPP_27}, {OPP_30}) resolve live from edited fighter names!
  var TROPHIES = [
    { id: "first_win",      name: "FIRST BLOOD",       desc: "WIN YOUR FIRST CAREER FIGHT" },
    { id: "first_ko",       name: "LIGHTS OUT",        desc: "SCORE A KNOCKOUT VICTORY" },
    { id: "kick_ko",        name: "VIRAL HEAD KICK",   desc: "FINISH AN OPPONENT WITH A KICK" },
    { id: "r1_finish",      name: "ROUND 1 ROCKET",    desc: "WIN A FIGHT IN ROUND 1" },
    { id: "backyard_champ", name: "BACKYARD KING",     desc: "WIN THE STREETBEEFS BACKYARD BELT" },
    { id: "ufc_contract",   name: "CONTRACT SIGNED",   desc: "WIN THE VEGAS CONTENDER FINALE" },
    { id: "rival_crushed",  name: "GRUDGE SETTLED",    desc: "DEFEAT RIVAL {OPP_16}" },
    { id: "tokyo_legend",   name: "TOKYO HEADLINER",   desc: "DEFEAT {OPP_27} IN TOKYO DOME" },
    { id: "world_champ",    name: "UNDISPUTED CHAMP",  desc: "DETHRONE {OPP_17} FOR THE BELT" },
    { id: "freedom_250",    name: "FREEDOM 250 HERO",  desc: "DEFEND THE BELT AT THE WHITE HOUSE" },
    { id: "goat_legacy",    name: "THE MMA GOAT",      desc: "DEFEAT LEGEND {OPP_30}" },
    { id: "streak_5",       name: "UNSTOPPABLE",       desc: "REACH A 5-FIGHT WIN STREAK" }
  ];

  var BACKGROUNDS = [
    { id: "brawler",   name: "BACKYARD BRAWLER",  desc: "+2 POWER   +1 HP",   stats: { power: 3, kick: 1, chin: 1, hp: 2 } },
    { id: "kickboxer", name: "MUAY THAI STRIKER", desc: "+2 KICKS   +1 PWR",  stats: { power: 2, kick: 3, chin: 1, hp: 1 } },
    { id: "ironchin",  name: "IRON CHIN VET",     desc: "+2 CHIN    +1 HP",   stats: { power: 1, kick: 1, chin: 3, hp: 2 } }
  ];

  // Dynamic opponent name resolution — reads live from window.__P2_ROSTER__ (which merges Studio edits!)
  var FALLBACK_P2_NAMES = {
    1: "PAVOL KOVAC", 2: "RICARDO MONZON", 3: "CLUBBER PAYNE", 4: "MARCEL LEONET",
    5: "JOSE RAMOS", 6: "ARTUR DOBERSTEIN", 7: "TONY ARDIZZONE", 8: "IGOR VALINSKY",
    9: "CARL LEWISON", 10: "BILLY WEBBER", 11: "FRANCOIS SANDERS", 12: "KIM YO-SOO",
    13: "MIKKEL NIELSEN", 14: "JOSEPH KOTEY", 15: "RODDY SAVAGE", 16: "BENNY O'CONNOR",
    17: "GERARD STEELE", 18: "RAY ROBERTS JR", 19: "JESUS SANCHEZ", 20: "FRANKIE HERRING",
    21: "HUBERTO RIOS", 22: "DARNELL TONEY", 23: "TICH WIGHTON", 24: "IVAN SENCHENKO",
    26: "HOWARD MASON", 27: "AKIRA HARADA", 28: "ANGEL SOTTO", 29: "JERMAIN CARLO", 30: "EARNIE YOUNG"
  };

  // Canonical P2 -> P1 character identity map so you NEVER fight a clone of yourself in Story Career!
  var P2_TO_P1_ID = {
    3: 3, 4: 4, 5: 5, 6: 6, 9: 7, 11: 2, 13: 8, 14: 9, 15: 10, 16: 11,
    17: 12, 18: 13, 19: 1, 20: 15, 23: 14, 24: 17, 27: 18, 28: 20, 29: 19, 30: 21
  };

  // Curated backup opponents per story slot if the player IS that fighter (never duplicates another story bout)
  var BACKUP_OPPS_BY_ID = {
    1:  [2, 4, 5],
    3:  [4, 2, 5],
    6:  [5, 8, 10],
    7:  [8, 10, 12],
    9:  [10, 12, 14],
    11: [15, 14, 20],
    13: [14, 15, 20],
    16: [15, 20, 21],
    27: [21, 22, 23],
    17: [24, 18, 28],
    29: [28, 24, 26],
    30: [28, 24, 18]
  };

  function normName(s) {
    return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function isSameFighter(p1Id, p2Id, save) {
    var a = Number(p1Id);
    var b = Number(p2Id);
    if (!b) return false;
    if (a) {
      if (a >= 100 || b >= 100) {
        if (a === b) return true;
      } else if (P2_TO_P1_ID[b] === a) {
        return true;
      }
    }
    // Also prevent matching by identical fighter name (e.g., if user typed "MIKE TYSON" on another sprite or custom fighter!)
    if (save && save.fighterName) {
      var oppNorm = normName(getOpponentName(b));
      if (oppNorm && oppNorm === normName(save.fighterName)) return true;
    }
    return false;
  }

  function resolveOpponentForSave(rawOppId, save) {
    var id = Number(rawOppId) || 1;
    if (!save || !isSameFighter(save.fighterId, id, save)) return id;
    var backups = BACKUP_OPPS_BY_ID[id] || [2, 8, 10, 14, 15, 18, 20, 21, 24, 28];
    for (var i = 0; i < backups.length; i++) {
      if (!isSameFighter(save.fighterId, backups[i], save)) return backups[i];
    }
    var fallbackPool = [2, 4, 5, 8, 10, 12, 14, 15, 18, 20, 21, 22, 24, 26, 28];
    for (var j = 0; j < fallbackPool.length; j++) {
      if (!isSameFighter(save.fighterId, fallbackPool[j], save)) return fallbackPool[j];
    }
    return id === 1 ? 2 : 1;
  }

  function getOpponentName(oppId) {
    var id = Number(oppId);
    var roster = window.__P2_ROSTER__ || [];
    for (var i = 0; i < roster.length; i++) {
      if (Number(roster[i].id) === id && roster[i].name) {
        return String(roster[i].name).toUpperCase();
      }
    }
    return FALLBACK_P2_NAMES[id] || ("FIGHTER " + id);
  }

  function resolveDynamicText(str, boutOppId, save) {
    if (!str) return "";
    return String(str)
      .replace(/\{OPP\}/g, function () { return getOpponentName(resolveOpponentForSave(boutOppId, save)); })
      .replace(/\{OPP_(\d+)\}/g, function (_, idStr) { return getOpponentName(resolveOpponentForSave(Number(idStr), save)); });
  }

  var STORY_BOUTS = [
    {
      idx: 0, act: 1, title: "BACKYARD CALLOUT", venue: "streetbeefs",
      oppId: 1, diff: 1, oppHp: 70, purse: 1500, isTitle: false,
      preScene: {
        bg: "story_gym", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "KID, YOU GOT REAL FIRE IN THOSE HANDS. {OPP} HAS BEEN RUNNING HIS MOUTH IN THE BACKYARD ALL WEEK. DROP HIM TODAY AND I WILL PUT YOU IN MY CORNER.",
        choices: [
          { label: "CALL HIM OUT (+15 HYPE, +$800)", effect: { hype: 15, bonusCash: 800 } },
          { label: "STAY FOCUSED (+12% POWER)", effect: { tempPower: 0.12 } }
        ]
      },
      winScene: {
        bg: "story_gym", speaker: "TERRY EARNS (COACH)",
        text: "BOOM! THAT CLIP IS ALREADY BLOWING UP ONLINE! WELCOME TO THE CAMP, KID. HIT THE BAGS, UPGRADE YOUR SKILLS, AND GET READY FOR {OPP_3}."
      }
    },
    {
      idx: 1, act: 1, title: "DIRT AND BLOOD", venue: "streetbeefs",
      oppId: 3, diff: 1, oppHp: 76, purse: 2500, isTitle: false,
      preScene: {
        bg: "story_gym", speaker: "{OPP}", speakerRole: "opp",
        text: "ONE LUCKY SCRAP AND YOU THINK YOU OWN THE YARD? I AM GOING TO FOLD YOU LIKE A LAWN CHAIR IN FRONT OF EVERY CAMERA HERE!",
        choices: [
          { label: "PROMISE A KO (+$2,000 BOUNTY)", effect: { koBounty: 2000, hype: 12 } },
          { label: "DRILL LEG KICKS (+15% KICKS)", effect: { tempKick: 0.15 } }
        ]
      },
      winScene: {
        bg: "story_gym", speaker: "TERRY EARNS (COACH)",
        text: "{OPP} NEVER SAW THOSE KICKS COMING! ONE MORE FIGHT AND THE STREETBEEFS BACKYARD BELT IS YOURS. {OPP_6} IS WATCHING."
      }
    },
    {
      idx: 2, act: 1, title: "BACKYARD BELT MAIN EVENT", venue: "streetbeefs",
      oppId: 6, diff: 2, oppHp: 84, purse: 5000, isTitle: true, trophy: "backyard_champ",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "TEN STRAIGHT KNOCKOUTS IN THIS BACKYARD. NOBODY TAKES MY BELT. STEP IN THE CAGE AND FIND OUT WHY THEY CALL ME THE YARD KING!",
        choices: [
          { label: "HOLD UP THE BELT (+25 HYPE, +$2.5K)", effect: { hype: 25, bonusCash: 2500 } },
          { label: "ICE-COLD STARE (+12 HP, +2 CHIN)", effect: { tempHp: 12, tempChin: 2 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "NEW STREETBEEFS BACKYARD CHAMPION!! 10 MILLION VIEWS OVERNIGHT! MY PHONE IS RINGING OFF THE HOOK - VEGAS WANTS YOU FOR THE CONTENDER SERIES!"
      }
    },
    {
      idx: 3, act: 2, title: "SIN CITY SHOWCASE", venue: "vegas",
      oppId: 7, diff: 2, oppHp: 86, purse: 8500, isTitle: false,
      preScene: {
        bg: "story_press", speaker: "VEGAS MATCHMAKER", speakerRole: "coach",
        text: "WELCOME TO LAS VEGAS! ROOFTOP LIGHTS, LIVE STREAM, BIG MONEY. {OPP} IS FAST AND HUNGRY. PUT ON A SHOW AND EARN YOUR SPOT!",
        choices: [
          { label: "STEAL THE MIC (+20 HYPE, +$3K)", effect: { hype: 20, bonusCash: 3000 } },
          { label: "STUDY HIS TAPE (+15% POWER)", effect: { tempPower: 0.15 } }
        ]
      },
      winScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)",
        text: "THE WHOLE ROOFTOP WENT CRAZY! SPONSORS ARE LINING UP AT THE DOOR. KEEP THIS STREAK ALIVE AND WE ARE HEADING STRAIGHT TO THE BIG SHOW."
      }
    },
    {
      idx: 4, act: 2, title: "ROOFTOP FIREWORKS", venue: "vegas",
      oppId: 9, diff: 2, oppHp: 90, purse: 12000, isTitle: false,
      preScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "{OPP} HITS LIKE A TRUCK. KEEP YOUR GUARD TIGHT WHEN ROCKED, CHOP HIS LEAD LEG, AND SET UP THE HEAD KICK WHEN HIS HANDS DROP.",
        choices: [
          { label: "GUARANTEE A KO (+$5K BOUNTY)", effect: { koBounty: 5000, hype: 18 } },
          { label: "IRON GUARD DRILL (+15 HP, +2 CHIN)", effect: { tempHp: 15, tempChin: 2 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "VEGAS MATCHMAKER",
        text: "UNBELIEVABLE PERFORMANCE! NEXT UP IS THE CONTENDER FINALE AGAINST {OPP_11}. WIN THAT AND THE UFC CONTRACT IS YOURS!"
      }
    },
    {
      idx: 5, act: 2, title: "CONTRACT FINALE", venue: "vegas",
      oppId: 11, diff: 2, oppHp: 94, purse: 18000, isTitle: true, trophy: "ufc_contract",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "YOU ARE JUST AN INTERNET MEME FROM A BACKYARD FENCE. TONIGHT I TAKE THAT CONTRACT AND SEND YOU BACK TO THE DIRT!",
        choices: [
          { label: "FIRE BACK (+30 HYPE, +$5K)", effect: { hype: 30, bonusCash: 5000 } },
          { label: "TAP GLOVES (+15% PWR & KICKS)", effect: { tempPower: 0.15, tempKick: 0.15 } }
        ]
      },
      winScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)",
        text: "SIGN ON THE DOTTED LINE!! YOU ARE OFFICIALLY IN THE UFC TOP 15! NO MORE BACKYARDS - NEXT TIME WE WALK OUT UNDER THE OCTAGON LIGHTS!"
      }
    },
    {
      idx: 6, act: 3, title: "OCTAGON DEBUT", venue: "ufc",
      oppId: 13, diff: 2, oppHp: 96, purse: 28000, isTitle: false,
      preScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "HEAR THAT CROWD ROARING? TWENTY THOUSAND FANS SCREAMING YOUR NAME! {OPP} IS A TECHNICAL PRO - SHOW HIM YOU BELONG AT THE TOP!",
        choices: [
          { label: "HYPE WALKOUT (+25 HYPE, +$6K KO)", effect: { hype: 25, koBounty: 6000 } },
          { label: "DEEP FOCUS (+15 HP, +2 CHIN)", effect: { tempHp: 15, tempChin: 2 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "{OPP_16}", speakerRole: "opp", speakerOppId: 16,
        text: "WAIT A SECOND - {OPP_16} JUST GRABBED YOUR MIC! 'NICE LITTLE DEBUT, KID. STEP UP AND FIGHT A REAL CONTENDER BEFORE YOU SAY THE CHAMP'S NAME!'"
      }
    },
    {
      idx: 7, act: 3, title: "THE GRUDGE MATCH", venue: "ufc",
      oppId: 16, diff: 3, oppHp: 100, purse: 45000, isTitle: false, trophy: "rival_crushed",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "SECURITY HAD TO PULL US APART AT WEIGH-INS! THIS OCTAGON IS MY HOUSE - AFTER TONIGHT NOBODY WILL REMEMBER YOUR NAME!",
        choices: [
          { label: "SHOVE BACK (+35 HYPE, +$12K KO)", effect: { hype: 35, koBounty: 12000 } },
          { label: "COLD COUNTER (+20% PWR & KICKS)", effect: { tempPower: 0.20, tempKick: 0.20 } }
        ]
      },
      winScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)",
        text: "RIVALRY SETTLED!! {OPP} HAD NOTHING FOR YOU! THE BRASS JUST BOOKED YOU TO HEADLINE TOKYO DOME FOR THE #1 CONTENDER SPOT!"
      }
    },
    {
      idx: 8, act: 4, title: "TOKYO DOME HEADLINER", venue: "tokyo",
      oppId: 27, diff: 3, oppHp: 104, purse: 65000, isTitle: false, trophy: "tokyo_legend",
      preScene: {
        bg: "story_locker", speaker: "{OPP}", speakerRole: "opp",
        text: "FIFTY THOUSAND FANS IN TOKYO DOME. MY KICKS HAVE ENDED CHAMPIONS. SHOW ME YOUR SPIRIT, CHALLENGER!",
        choices: [
          { label: "BOW RESPECT (+18 HP, +20% KICK)", effect: { tempHp: 18, tempKick: 0.20, hype: 20 } },
          { label: "FIREFIGHT (+$15K KO BOUNTY)", effect: { koBounty: 15000, hype: 30 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "TERRY EARNS (COACH)",
        text: "STANDING OVATION IN TOKYO DOME!! YOU ARE THE OFFICIAL #1 CONTENDER IN THE WORLD! {OPP_17} JUST SIGNED FOR THE WORLD TITLE FIGHT!"
      }
    },
    {
      idx: 9, act: 4, title: "UNDISPUTED WORLD TITLE", venue: "ufc",
      oppId: 17, diff: 3, oppHp: 112, purse: 120000, isTitle: true, trophy: "world_champ",
      preScene: {
        bg: "story_press", speaker: "CHAMP {OPP}", speakerRole: "opp",
        text: "FROM A DIRT BACKYARD TO MY OCTAGON. IMPRESSIVE STORY - TOO BAD IT ENDS TONIGHT. AND STILL UNDISPUTED!",
        choices: [
          { label: "POINT AT BELT (+45 HYPE, +$25K)", effect: { hype: 45, koBounty: 25000 } },
          { label: "TITLE FOCUS (+20 HP, +20% PWR)", effect: { tempHp: 20, tempPower: 0.20, tempChin: 2 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "AND NEWWWW UNDISPUTED WORLD CHAMPION!! YOU DETHRONED {OPP}!! FROM THE BACKYARD FENCE TO THE TOP OF THE WORLD! NOW THE WHITE HOUSE CALLED FOR UFC FREEDOM 250!"
      }
    },
    {
      idx: 10, act: 5, title: "UFC FREEDOM 250 - WHITE HOUSE", venue: "whitehouse",
      oppId: 29, diff: 3, oppHp: 116, purse: 200000, isTitle: true, trophy: "freedom_250",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "THE WHOLE WORLD IS WATCHING THE WHITE HOUSE SOUTH LAWN AT SUNSET. TIME TO PASS THE CROWN TO THE UNDEFEATED PHENOM!",
        choices: [
          { label: "DECLARE ERA (+50 HYPE, +$30K)", effect: { hype: 50, koBounty: 30000 } },
          { label: "CHAMP CAMP (+20 HP, +20% ALL)", effect: { tempHp: 20, tempPower: 0.20, tempKick: 0.20 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "HISTORIC DEFENSE AT THE WHITE HOUSE!! ONLY ONE NAME LEFT TO CEMENT GOAT STATUS: LIVING LEGEND {OPP_30} WANTS ONE LAST SUPERFIGHT!"
      }
    },
    {
      idx: 11, act: 5, title: "THE GOAT SUPERFIGHT", venue: "whitehouse",
      oppId: 30, diff: 3, oppHp: 124, purse: 350000, isTitle: true, trophy: "goat_legacy",
      preScene: {
        bg: "story_locker", speaker: "LEGEND {OPP}", speakerRole: "opp",
        text: "I BUILT THIS SPORT. YOU RULE IT NOW. ONE LAST WAR UNDER THE SUNSET - WINNER IS THE UNDISPUTED MMA GOAT FOREVER!",
        choices: [
          { label: "ALL-IN GLORY (+60 HYPE, +$50K)", effect: { hype: 60, koBounty: 50000 } },
          { label: "PEAK GOAT (+25 HP, +25% ALL)", effect: { tempHp: 25, tempPower: 0.25, tempKick: 0.25 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "THE GREATEST OF ALL TIME!! HALL OF FAME IMMORTAL!! YOU CAN NOW DEFEND YOUR BELT IN ANY VENUE IN THE WORLD FOR ETERNAL LEGACY!"
      }
    }
  ];

  // Apply Story Career overrides edited in Big Shot MMA Studio (assets/mod_overrides.js)
  (function applyModOverrides() {
    var mo = window.__MOD_OVERRIDES__;
    if (!mo) return;
    if (Array.isArray(mo.sponsors) && mo.sponsors.length) {
      SPONSORS = mo.sponsors.map(function (s) {
        return {
          minHype: Math.max(0, Number(s.minHype) || 0),
          name: String(s.name || "SPONSOR").toUpperCase(),
          payout: Math.max(0, Number(s.payout) || 0)
        };
      });
    }
    if (mo.trophies && typeof mo.trophies === "object") {
      for (var ti = 0; ti < TROPHIES.length; ti++) {
        var tov = mo.trophies[TROPHIES[ti].id];
        if (tov) {
          if (tov.name) TROPHIES[ti].name = String(tov.name).toUpperCase();
          if (tov.desc) TROPHIES[ti].desc = String(tov.desc).toUpperCase();
        }
      }
    }
    if (mo.bouts && typeof mo.bouts === "object") {
      for (var bi = 0; bi < STORY_BOUTS.length; bi++) {
        var bov = mo.bouts[String(bi)];
        if (!bov) continue;
        if (bov.title) STORY_BOUTS[bi].title = String(bov.title).toUpperCase();
        if (bov.venue) STORY_BOUTS[bi].venue = String(bov.venue);
        if (bov.oppId) STORY_BOUTS[bi].oppId = Number(bov.oppId);
        if (bov.diff) STORY_BOUTS[bi].diff = Math.max(1, Math.min(3, Number(bov.diff)));
        if (bov.oppHp) STORY_BOUTS[bi].oppHp = Math.max(40, Math.min(200, Number(bov.oppHp)));
        if (bov.purse !== undefined && bov.purse !== "") STORY_BOUTS[bi].purse = Math.max(0, Number(bov.purse));
        if (bov.preSpeaker && STORY_BOUTS[bi].preScene) STORY_BOUTS[bi].preScene.speaker = String(bov.preSpeaker).toUpperCase();
        if (bov.preText && STORY_BOUTS[bi].preScene) STORY_BOUTS[bi].preScene.text = String(bov.preText).toUpperCase();
        if (bov.winSpeaker && STORY_BOUTS[bi].winScene) STORY_BOUTS[bi].winScene.speaker = String(bov.winSpeaker).toUpperCase();
        if (bov.winText && STORY_BOUTS[bi].winScene) STORY_BOUTS[bi].winScene.text = String(bov.winText).toUpperCase();
      }
    }
  })();

  // ==================== SAVE STATE ====================
  function defaultCareer(fighterId, fighterName, bgId) {
    var bg = BACKGROUNDS.find(function (b) { return b.id === bgId; }) || BACKGROUNDS[0];
    return {
      version: 1,
      fighterId: Number(fighterId) || 1,
      fighterName: String(fighterName || "CONTENDER").toUpperCase(),
      background: bg.id,
      boutIndex: 0,
      defenses: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      kos: 0,
      streak: 0,
      bestStreak: 0,
      cash: 1200,
      hype: 10,
      campActionsLeft: 2,
      champVenue: "whitehouse",
      stats: {
        power: bg.stats.power,
        kick: bg.stats.kick,
        chin: bg.stats.chin,
        hp: bg.stats.hp
      },
      trophies: [],
      history: [],
      pendingChoice: null,
      preCutsceneDoneFor: -1
    };
  }

  function loadSave() {
    try {
      var raw = window.localStorage && window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && parsed.stats) return parsed;
      }
    } catch (e) {}
    return null;
  }

  function writeSave(save) {
    try {
      if (window.localStorage) window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function clearSave() {
    try {
      if (window.localStorage) window.localStorage.removeItem(SAVE_KEY);
    } catch (e) {}
  }

  function getSponsor(hype) {
    var s = SPONSORS[0];
    for (var i = 0; i < SPONSORS.length; i++) {
      if (hype >= SPONSORS[i].minHype) s = SPONSORS[i];
    }
    return s;
  }

  function getCurrentBout(save) {
    if (save.boutIndex < STORY_BOUTS.length) {
      var raw = STORY_BOUTS[save.boutIndex];
      var resolvedOppId = resolveOpponentForSave(raw.oppId, save);
      return {
        idx: raw.idx,
        act: raw.act,
        title: raw.title,
        venue: raw.venue,
        oppId: resolvedOppId,
        oppName: getOpponentName(resolvedOppId),
        diff: raw.diff,
        oppHp: raw.oppHp,
        purse: raw.purse,
        isTitle: raw.isTitle,
        trophy: raw.trophy,
        preScene: raw.preScene,
        winScene: raw.winScene
      };
    }
    // Endless Champion Title Defenses — excludes your own fighter & resolves live edited names + custom fighters!
    var poolIds = [17, 29, 30, 27, 28, 24, 21, 18, 16, 15, 20];
    var pool = [];
    for (var pi = 0; pi < poolIds.length; pi++) {
      if (!isSameFighter(save.fighterId, poolIds[pi], save)) {
        pool.push({ id: poolIds[pi], name: getOpponentName(poolIds[pi]) });
      }
    }
    var cf = window.__CUSTOM_FIGHTERS__;
    if (cf && Array.isArray(cf.custom)) {
      cf.custom.forEach(function (c) {
        if (c && c.id && (c.side === "p2" || c.side === "both") && !isSameFighter(save.fighterId, c.id, save)) {
          pool.unshift({ id: Number(c.id), name: String(c.name || "CHALLENGER").toUpperCase() });
        }
      });
    }
    var pick = pool[(save.defenses || 0) % pool.length];
    return {
      idx: save.boutIndex,
      act: 5,
      title: "TITLE DEFENSE #" + ((save.defenses || 0) + 1),
      venue: save.champVenue || "whitehouse",
      oppId: pick.id,
      oppName: pick.name,
      diff: 3,
      oppHp: Math.min(138, 114 + (save.defenses || 0) * 3),
      purse: 250000 + (save.defenses || 0) * 25000,
      isTitle: true,
      isEndless: true,
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "YOU HAVE HELD THAT BELT LONG ENOUGH, CHAMP! TONIGHT THE GOLD CHANGES HANDS!",
        choices: [
          { label: "CALL FINISH (+35 HYPE, +$35K)", effect: { hype: 35, koBounty: 35000 } },
          { label: "CHAMP POISE (+20 HP, +20% ALL)", effect: { tempHp: 20, tempPower: 0.20, tempKick: 0.20 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "ANOTHER DOMINANT TITLE DEFENSE OVER {OPP}! THE RECORD BOOKS ARE YOURS, CHAMP!"
      }
    };
  }

  function getActInfo(actId) {
    return ACTS.find(function (a) { return a.id === actId; }) || ACTS[0];
  }

  function upgradeCost(level) {
    return Math.round(900 * Math.pow(1.55, Math.max(0, level - 1)) / 100) * 100;
  }

  function resolveBgUrl(key) {
    var rel = "./assets/" + key + ".png";
    if (window.__OFFLINE_DATA_URIS__ && window.__OFFLINE_DATA_URIS__[rel]) {
      return window.__OFFLINE_DATA_URIS__[rel];
    }
    return rel + "?v=18";
  }

  function getPortraitForId(isP1, id) {
    var roster = isP1 ? (window.__P1_ROSTER__ || []) : (window.__P2_ROSTER__ || []);
    for (var i = 0; i < roster.length; i++) {
      if (Number(roster[i].id) === Number(id)) {
        if (roster[i].portraitUrl) return roster[i].portraitUrl;
        break;
      }
    }
    if (!isP1 && P2_TO_P1_ID[Number(id)]) {
      return "./assets/portraits/p1_" + P2_TO_P1_ID[Number(id)] + ".png?v=21";
    }
    return "./assets/portraits/" + (isP1 ? "p1_" : "p2_") + id + ".png?v=21";
  }

  function fmtMoney(n) {
    return "$" + Math.round(n || 0).toLocaleString();
  }

  function escAttr(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Build a declarative native game bitmap-font span (hydrated via window.hydratePixelTexts)
  function pxSpan(text, fontId, scale, color, maxW, align) {
    var attrs = 'class="px-txt" data-font="' + (fontId || "80") + '" data-scale="' + (scale || 0.58) + '" data-text="' + escAttr(String(text || "").toUpperCase()) + '"';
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

  // ==================== DOM & UI CONTROLLER ====================
  var overlay = null;
  var activeSubTab = "fight";
  var creatorP1Idx = 0;
  var creatorBgIdx = 0;
  var currentSave = null;
  var activeBout = null;

  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.getElementById("story-career-modal");
    return overlay;
  }

  function renderCareerUI() {
    var root = ensureOverlay();
    if (!root) return;
    currentSave = loadSave();

    if (!currentSave) {
      renderNewCareerScreen(root);
    } else {
      renderCareerHub(root, currentSave);
    }
  }

  // ---------- 1. NEW CAREER CREATOR SCREEN ----------
  function renderNewCareerScreen(root) {
    var roster = window.__P1_ROSTER__ || [{ id: 1, name: "JESUS SANCHEZ" }];
    if (creatorP1Idx >= roster.length) creatorP1Idx = 0;
    var f = roster[creatorP1Idx];
    var bg = BACKGROUNDS[creatorBgIdx];
    var pUrl = getPortraitForId(true, f.id);

    var bgButtonsHtml = BACKGROUNDS.map(function (b, idx) {
      var active = idx === creatorBgIdx;
      return '<button type="button" class="career-bg-opt' + (active ? ' active' : '') + '" data-bgidx="' + idx + '">' +
        pxSpan(b.name, "80", 0.58, active ? "#ffea52" : "#ffffff") +
        pxSpan(b.desc, "80", 0.46, active ? "#4ade80" : "#9eb7de") +
      '</button>';
    }).join("");

    root.innerHTML =
      '<div class="bsb-screen career-screen" style="background-image:linear-gradient(rgba(8,14,28,0.74),rgba(8,14,28,0.90)),url(\'' + resolveBgUrl("story_gym") + '\');">' +
        '<div class="bsb-header">' +
          '<div class="bsb-title-wrap">' + pxSpan("ROAD TO THE GOLD", "140", 0.27) + '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button id="cr-tut-btn" class="bsb-btn blue-btn" type="button" style="min-height:34px;padding:6px 14px;">' + pxSpan("TUTORIAL", "80", 0.62) + '</button>' +
            '<button id="cr-exit-btn" class="bsb-btn" type="button" style="min-height:34px;padding:6px 14px;">' + pxSpan("BACK", "80", 0.65) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="career-new-grid">' +
          '<div class="bsb-panel career-new-left">' +
            pxSpan("SELECT YOUR FIGHTER", "80", 0.62, "#ffea52") +
            '<div class="career-portrait-pick">' +
              '<button id="cr-prev-f" class="bsb-arrow-btn" type="button"><img src="./assets/ui_arrow_left.png" alt="Prev"></button>' +
              '<div class="bsb-portrait-frame" style="height:86px;width:86px;"><img class="px-img" src="' + pUrl + '" alt=""></div>' +
              '<button id="cr-next-f" class="bsb-arrow-btn" type="button"><img src="./assets/ui_arrow_left.png" class="flip-x" alt="Next"></button>' +
            '</div>' +
            pxSpan((creatorP1Idx + 1) + "/" + roster.length + " - " + f.name, "80", 0.56, "#ffffff") +
            '<input id="cr-custom-name" class="career-name-input" type="text" maxlength="20" value="' + escAttr(f.name) + '" placeholder="FIGHTER NAME" />' +
          '</div>' +
          '<div class="bsb-panel career-new-right">' +
            pxSpan("FIGHTING BACKGROUND", "80", 0.62, "#ffea52") +
            '<div class="career-bg-list">' + bgButtonsHtml + '</div>' +
            '<div class="career-story-blurb">' +
              pxSpan("CLIMB FROM STREETBEEFS BACKYARD TO VEGAS, THE UFC OCTAGON, TOKYO DOME, AND THE WHITE HOUSE!", "80", 0.44, "#9cb6de", 560, "center") +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="bsb-footer">' +
          '<button id="cr-start-btn" class="bsb-btn gold-btn" type="button" style="min-height:40px;padding:8px 28px;">' + pxSpan("BEGIN CAREER STORY", "140", 0.22) + '</button>' +
        '</div>' +
      '</div>';

    hydrate(root);

    root.querySelectorAll("[data-bgidx]").forEach(function (btn) {
      btn.onclick = function () {
        creatorBgIdx = Number(btn.getAttribute("data-bgidx"));
        renderNewCareerScreen(root);
      };
    });
    document.getElementById("cr-prev-f").onclick = function () {
      creatorP1Idx = (creatorP1Idx - 1 + roster.length) % roster.length;
      renderNewCareerScreen(root);
    };
    document.getElementById("cr-next-f").onclick = function () {
      creatorP1Idx = (creatorP1Idx + 1) % roster.length;
      renderNewCareerScreen(root);
    };
    document.getElementById("cr-exit-btn").onclick = function () { window.closeCareerMode(); };
    document.getElementById("cr-tut-btn").onclick = function () {
      window.closeCareerMode();
      if (typeof window.startTutorialScene === "function") window.startTutorialScene(f.id);
    };
    document.getElementById("cr-start-btn").onclick = function () {
      var customName = (document.getElementById("cr-custom-name").value || f.name).trim().toUpperCase();
      currentSave = defaultCareer(f.id, customName, bg.id);
      writeSave(currentSave);
      activeSubTab = "fight";
      renderCareerHub(root, currentSave);
    };
  }

  // ---------- 2. MAIN CAREER HUB ----------
  function renderCareerHub(root, save) {
    var bout = getCurrentBout(save);
    var act = getActInfo(bout.act);
    var sponsor = getSponsor(save.hype);
    var p1Url = getPortraitForId(true, save.fighterId);
    var p2Url = getPortraitForId(false, bout.oppId);
    var venueObj = (window.__VENUES__ || []).find(function (v) { return v.id === bout.venue; }) || { name: bout.venue.toUpperCase(), img: "./assets/venue_streetbeefs.png" };
    var hubBg = (activeSubTab === "camp") ? "story_gym" : (activeSubTab === "trophies" ? "story_belt" : "story_locker");
    var isChamp = save.boutIndex >= 10;
    var recStr = save.wins + "-" + save.losses + (save.draws ? "-" + save.draws : "") + " (" + save.kos + " KO)";

    root.innerHTML =
      '<div class="bsb-screen career-screen" style="background-image:linear-gradient(rgba(7,12,24,0.78),rgba(7,12,24,0.92)),url(\'' + resolveBgUrl(hubBg) + '\');">' +
        '<div class="bsb-header">' +
          '<div class="career-hud-id">' +
            '<img class="px-img career-mini-ava" src="' + p1Url + '" alt="">' +
            '<div style="min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
                pxSpan(save.fighterName, "80", save.fighterName.length > 14 ? 0.50 : 0.60, "#ffffff") +
                '<span class="career-act-pill" style="background:' + act.color + ';">' + pxSpan(act.badge, "80", 0.42, "#000000") + '</span>' +
              '</div>' +
              '<div class="career-hud-stats">' +
                pxSpan("REC " + recStr, "80", 0.44, "#dbe7ff") +
                pxSpan(fmtMoney(save.cash), "80", 0.46, "#4ade80") +
                pxSpan("HYPE " + save.hype, "80", 0.46, "#ffea52") +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
            '<button class="bsb-btn ' + (activeSubTab === "fight" ? "gold-btn" : "blue-btn") + ' career-tab-btn" data-ctab="fight" type="button">' + pxSpan("FIGHT", "80", 0.56) + '</button>' +
            '<button class="bsb-btn ' + (activeSubTab === "camp" ? "gold-btn" : "blue-btn") + ' career-tab-btn" data-ctab="camp" type="button">' + pxSpan("CAMP (" + save.campActionsLeft + ")", "80", 0.54) + '</button>' +
            '<button class="bsb-btn ' + (activeSubTab === "trophies" ? "gold-btn" : "blue-btn") + ' career-tab-btn" data-ctab="trophies" type="button">' + pxSpan("TROPHIES " + save.trophies.length + "/12", "80", 0.50) + '</button>' +
            '<button id="ch-menu-btn" class="bsb-btn career-tab-btn" type="button">' + pxSpan("MENU", "80", 0.56) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="career-body" id="career-body-slot"></div>' +
      '</div>';

    root.querySelectorAll(".career-tab-btn[data-ctab]").forEach(function (b) {
      b.onclick = function () {
        activeSubTab = b.getAttribute("data-ctab");
        renderCareerHub(root, save);
      };
    });
    document.getElementById("ch-menu-btn").onclick = function () { window.closeCareerMode(); };

    var slot = document.getElementById("career-body-slot");
    if (activeSubTab === "fight") {
      renderFightCardTab(slot, root, save, bout, act, sponsor, p1Url, p2Url, venueObj, isChamp);
    } else if (activeSubTab === "camp") {
      renderCampTab(slot, root, save);
    } else {
      renderTrophiesTab(slot, root, save);
    }
    hydrate(root);
  }

  function renderFightCardTab(slot, root, save, bout, act, sponsor, p1Url, p2Url, venueObj, isChamp) {
    var progressPct = Math.min(100, Math.round((Math.min(save.boutIndex, STORY_BOUTS.length) / STORY_BOUTS.length) * 100));
    var venuePickerHtml = "";
    if (isChamp) {
      var venues = window.__VENUES__ || [];
      venuePickerHtml = '<div class="career-venue-strip">' + venues.map(function (v) {
        var isAct = v.id === bout.venue;
        return '<button type="button" class="career-v-pill' + (isAct ? ' active' : '') + '" data-vid="' + v.id + '">' +
          pxSpan(v.name, "80", 0.42, isAct ? "#000000" : "#dbe7ff") +
        '</button>';
      }).join("") + '</div>';
    }

    var diffLbl = bout.diff === 1 ? "EASY AI" : (bout.diff === 2 ? "PRO AI" : "CHAMPION AI");
    var p1Meta = "PWR " + save.stats.power + "  KCK " + save.stats.kick + "  CHN " + save.stats.chin + "  HP " + (70 + save.stats.hp * 6);

    slot.innerHTML =
      '<div class="career-fight-layout">' +
        '<div class="bsb-panel career-card-main">' +
          '<div class="career-act-banner">' +
            pxSpan(act.title + " - BOUT " + (save.boutIndex + 1) + (bout.isEndless ? "" : "/" + STORY_BOUTS.length), "80", 0.50, "#8cc2ff") +
            pxSpan(bout.isTitle ? "* CHAMPIONSHIP BOUT *" : "MAIN CARD", "80", 0.50, "#ffea52") +
          '</div>' +
          '<div class="career-matchup">' +
            '<div class="career-fighter-col">' +
              '<div class="bsb-portrait-frame" style="height:82px;width:82px;"><img class="px-img" src="' + p1Url + '" alt=""></div>' +
              pxSpan(save.fighterName, "80", save.fighterName.length > 14 ? 0.48 : 0.58, "#ffffff") +
              pxSpan(p1Meta, "80", 0.42, "#9bb4d8") +
            '</div>' +
            '<div class="career-vs-col">' +
              pxSpan("VS", "140", 0.25) +
              pxSpan(bout.title, "80", 0.54, "#ffea52", 340, "center") +
              pxSpan("PURSE " + fmtMoney(bout.purse) + " + " + fmtMoney(sponsor.payout), "80", 0.44, "#4ade80") +
              pxSpan("SPONSOR: " + sponsor.name, "80", 0.40, "#38bdf8") +
            '</div>' +
            '<div class="career-fighter-col">' +
              '<div class="bsb-portrait-frame" style="height:82px;width:82px;border-color:#ff1e42;"><img class="px-img" src="' + p2Url + '" alt=""></div>' +
              pxSpan(bout.oppName, "80", bout.oppName.length > 14 ? 0.48 : 0.58, "#ff6b81") +
              pxSpan("HP " + bout.oppHp + "  -  " + diffLbl, "80", 0.42, "#9bb4d8") +
            '</div>' +
          '</div>' +
          '<div class="career-venue-row">' +
            '<img class="px-img career-venue-thumb" src="' + venueObj.img + '" alt="">' +
            '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;">' +
              pxSpan("FIGHT VENUE", "80", 0.42, "#8fa6c9") +
              pxSpan(venueObj.name, "80", 0.58, "#ffffff") +
              venuePickerHtml +
            '</div>' +
            '<button id="cf-fight-btn" class="bsb-btn gold-btn" type="button" style="min-height:42px;padding:9px 22px;">' + pxSpan("FIGHT NIGHT!", "140", 0.21) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="career-progress-bar">' +
          '<div class="cpb-top">' +
            pxSpan("STORY PROGRESS", "80", 0.44, "#9eb7de") +
            pxSpan(progressPct + "% (" + Math.min(save.boutIndex, STORY_BOUTS.length) + "/" + STORY_BOUTS.length + " BOUTS)", "80", 0.44, "#ffea52") +
          '</div>' +
          '<div class="cpb-track"><div class="cpb-fill" style="width:' + progressPct + '%;"></div></div>' +
        '</div>' +
      '</div>';

    slot.querySelectorAll(".career-v-pill").forEach(function (btn) {
      btn.onclick = function () {
        save.champVenue = btn.getAttribute("data-vid");
        writeSave(save);
        renderCareerHub(root, save);
      };
    });

    document.getElementById("cf-fight-btn").onclick = function () {
      activeBout = bout;
      if (bout.preScene && save.preCutsceneDoneFor !== save.boutIndex) {
        renderStoryCutscene(root, save, bout.preScene, true, function (chosenEffect) {
          save.pendingChoice = chosenEffect || {};
          if (chosenEffect && chosenEffect.hype) save.hype += chosenEffect.hype;
          save.preCutsceneDoneFor = save.boutIndex;
          writeSave(save);
          launchStoryBout(save, bout);
        });
      } else {
        launchStoryBout(save, bout);
      }
    };
  }

  // ---------- 3. TRAINING CAMP TAB ----------
  function renderCampTab(slot, root, save) {
    var drills = [
      { key: "power", name: "HEAVY BAG POWER",   desc: "BOOSTS PUNCH DAMAGE IN THE OCTAGON",       icon: "PWR", color: "#ff1e42" },
      { key: "kick",  name: "MUAY THAI KICKS",   desc: "BOOSTS KICK DMG & CUTS COOLDOWN",          icon: "KCK", color: "#f5b82e" },
      { key: "chin",  name: "IRON CHIN DRILLS",  desc: "STUN RESISTANCE & FASTER GET-UPS",         icon: "CHN", color: "#38bdf8" },
      { key: "hp",    name: "CARDIO & STAMINA",  desc: "INCREASES MAX HEALTH BAR (+6 HP / LV)",    icon: "HP+", color: "#22c55e" }
    ];

    var html = '<div class="career-camp-wrap">' +
      '<div class="career-camp-top">' +
        pxSpan("FREE CAMP SESSIONS LEFT: " + save.campActionsLeft + " (OR BUY WITH CASH)", "80", 0.48, "#dbe7ff") +
        pxSpan("BANK: " + fmtMoney(save.cash), "80", 0.52, "#4ade80") +
      '</div>' +
      '<div class="career-drills-grid">';

    drills.forEach(function (d) {
      var lv = save.stats[d.key] || 1;
      var maxed = lv >= 10;
      var cost = upgradeCost(lv);
      var canFree = !maxed && save.campActionsLeft > 0;
      var canCash = !maxed && save.cash >= cost;
      var bars = "";
      for (var i = 1; i <= 10; i++) {
        bars += '<span class="drill-pip' + (i <= lv ? ' on' : '') + '" style="' + (i <= lv ? 'background:' + d.color + ';' : '') + '"></span>';
      }
      html +=
        '<div class="bsb-panel career-drill-card">' +
          '<div class="cdc-head">' +
            '<span class="cdc-badge" style="background:' + d.color + ';">' + pxSpan(d.icon, "80", 0.48, "#000000") + '</span>' +
            '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;">' +
              pxSpan(d.name, "80", 0.54, "#ffffff") +
              pxSpan(d.desc, "80", 0.40, "#9ab3d9") +
            '</div>' +
            pxSpan("LV " + lv + "/10", "80", 0.50, "#ffea52") +
          '</div>' +
          '<div class="drill-pips">' + bars + '</div>' +
          '<div class="cdc-actions">' +
            (maxed
              ? '<div class="cdc-max">' + pxSpan("MAX LEVEL MASTERED", "80", 0.54, "#4ade80") + '</div>'
              : '<button type="button" class="bsb-btn blue-btn cdc-btn" data-free="' + d.key + '" ' + (canFree ? '' : 'disabled') + '>' + pxSpan("FREE CAMP (+1)", "80", 0.50) + '</button>' +
                '<button type="button" class="bsb-btn gold-btn cdc-btn" data-buy="' + d.key + '" ' + (canCash ? '' : 'disabled') + '>' + pxSpan("BUY " + fmtMoney(cost), "80", 0.50) + '</button>') +
          '</div>' +
        '</div>';
    });

    html += '</div></div>';
    slot.innerHTML = html;

    slot.querySelectorAll("[data-free]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-free");
        if (save.campActionsLeft <= 0 || save.stats[k] >= 10) return;
        save.campActionsLeft--;
        save.stats[k]++;
        writeSave(save);
        renderCareerHub(root, save);
      };
    });
    slot.querySelectorAll("[data-buy]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-buy");
        var cost = upgradeCost(save.stats[k]);
        if (save.cash < cost || save.stats[k] >= 10) return;
        save.cash -= cost;
        save.stats[k]++;
        writeSave(save);
        renderCareerHub(root, save);
      };
    });
  }

  // ---------- 4. TROPHIES & LEGACY TAB ----------
  function renderTrophiesTab(slot, root, save) {
    var cards = TROPHIES.map(function (t) {
      var unlocked = save.trophies.indexOf(t.id) !== -1;
      var resolvedDesc = resolveDynamicText(t.desc, 17, save);
      return '<div class="career-trophy-card' + (unlocked ? ' unlocked' : '') + '">' +
        '<div class="ct-icon">' + pxSpan(unlocked ? "*" : "-", "80", 0.62, unlocked ? "#000000" : "#64748b") + '</div>' +
        '<div style="min-width:0;display:flex;flex-direction:column;gap:3px;">' +
          pxSpan(t.name, "80", 0.46, unlocked ? "#ffea52" : "#ffffff") +
          pxSpan(resolvedDesc, "80", 0.38, "#9ab3d9", 290, "left") +
        '</div>' +
      '</div>';
    }).join("");

    slot.innerHTML =
      '<div class="career-trophy-wrap">' +
        '<div class="career-trophy-grid">' + cards + '</div>' +
        '<div class="career-trophy-foot">' +
          pxSpan("BEST STREAK: " + (save.bestStreak || 0) + "  -  TITLE DEFENSES: " + (save.defenses || 0), "80", 0.48, "#dbe7ff") +
          '<div style="display:flex;gap:8px;">' +
            '<button id="cr-play-tut" class="bsb-btn blue-btn" type="button" style="min-height:32px;padding:5px 12px;">' + pxSpan("REPLAY TUTORIAL", "80", 0.50) + '</button>' +
            '<button id="cr-reset-save" class="bsb-btn" type="button" style="min-height:32px;padding:5px 12px;">' + pxSpan("NEW CAREER", "80", 0.50) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById("cr-play-tut").onclick = function () {
      window.closeCareerMode();
      if (typeof window.startTutorialScene === "function") window.startTutorialScene(save.fighterId);
    };
    document.getElementById("cr-reset-save").onclick = function () {
      if (window.confirm("Start a brand-new Story Career? Your current career save will be reset.")) {
        clearSave();
        currentSave = null;
        renderNewCareerScreen(root);
      }
    };
  }

  // ---------- 5. STORY CUTSCENE / PRESS CONFERENCE STAGE ----------
  function renderStoryCutscene(root, save, scene, isPreFight, onDone) {
    var boutOppId = activeBout ? activeBout.oppId : 1;
    var speakerOppId = scene.speakerOppId ? resolveOpponentForSave(scene.speakerOppId, save) : boutOppId;
    var oppUrl = getPortraitForId(false, speakerOppId);
    var speakerImg = (scene.speakerRole === "opp") ? oppUrl : getPortraitForId(true, save.fighterId);
    var resolvedSpeaker = resolveDynamicText(scene.speaker, boutOppId, save);
    var resolvedText = resolveDynamicText(scene.text, boutOppId, save);

    var choicesHtml = "";
    if (scene.choices && scene.choices.length) {
      choicesHtml = '<div class="cutscene-choices">' + scene.choices.map(function (c, i) {
        return '<button type="button" class="bsb-btn ' + (i === 0 ? 'gold-btn' : 'blue-btn') + ' cs-choice-btn" data-cidx="' + i + '">' +
          pxSpan(c.label, "80", 0.52) +
        '</button>';
      }).join("") + '</div>';
    } else {
      choicesHtml = '<div class="cutscene-choices"><button type="button" id="cs-cont-btn" class="bsb-btn gold-btn cs-choice-btn">' +
        pxSpan("CONTINUE TO CAREER HUB", "80", 0.56) +
      '</button></div>';
    }

    root.innerHTML =
      '<div class="bsb-screen career-cutscene" style="background-image:linear-gradient(rgba(6,10,20,0.32),rgba(6,10,20,0.92)),url(\'' + resolveBgUrl(scene.bg || "story_press") + '\');">' +
        '<div class="cs-top-tag">' +
          pxSpan((isPreFight ? "PRE-FIGHT STORY" : "POST-FIGHT STORY") + " - " + (activeBout ? activeBout.title : ""), "80", 0.52, "#ffea52") +
        '</div>' +
        '<div class="cs-spacer"></div>' +
        '<div class="cs-dialogue-box">' +
          '<div class="cs-avatar"><img class="px-img" src="' + speakerImg + '" alt=""></div>' +
          '<div class="cs-content">' +
            pxSpan(resolvedSpeaker, "80", 0.58, "#ffea52") +
            pxSpan('"' + resolvedText + '"', "80", 0.48, "#ffffff", 740, "left") +
            choicesHtml +
          '</div>' +
        '</div>' +
      '</div>';

    hydrate(root);

    root.querySelectorAll("[data-cidx]").forEach(function (b) {
      b.onclick = function () {
        var idx = Number(b.getAttribute("data-cidx"));
        onDone(scene.choices[idx].effect);
      };
    });
    var cont = document.getElementById("cs-cont-btn");
    if (cont) cont.onclick = function () { onDone(null); };
  }

  // ---------- 6. POST-FIGHT PAYOUT & BONUS BREAKDOWN ----------
  function renderPostFightModal(root, save, bout, res, summary, nextFn) {
    var titleStr = res.won ? (res.method === "KO" ? "KNOCKOUT VICTORY!" : "VICTORY BY DECISION!") : (res.draw ? "DRAW!" : "TOUGH DEFEAT");
    var titleCol = res.won ? "#ffea52" : "#ff4d6d";
    var rows = summary.lines.map(function (ln) {
      return '<div class="pf-row">' +
        pxSpan(ln[0], "80", 0.50, "#dbe7ff") +
        pxSpan(ln[1], "80", 0.52, "#4ade80") +
      '</div>';
    }).join("");
    var trophyHtml = summary.newTrophies.length
      ? '<div class="pf-trophies">' + pxSpan("* TROPHY UNLOCKED: " + summary.newTrophies.join(" / ") + " *", "80", 0.48, "#ffea52", 680, "center") + '</div>'
      : '';

    root.innerHTML =
      '<div class="bsb-screen career-cutscene" style="background-image:linear-gradient(rgba(6,10,20,0.68),rgba(6,10,20,0.92)),url(\'' + resolveBgUrl(res.won && bout.isTitle ? "story_belt" : "story_locker") + '\');">' +
        '<div class="bsb-panel pf-card">' +
          '<div class="pf-title-wrap">' + pxSpan(titleStr, "140", 0.24, titleCol) + '</div>' +
          '<div class="pf-sub-wrap">' + pxSpan(save.fighterName + " VS " + bout.oppName + " - RD " + (res.round || 1) + " (" + res.method + ")", "80", 0.48, "#9eb7de") + '</div>' +
          trophyHtml +
          '<div class="pf-ledger">' + rows + '</div>' +
          '<div class="pf-total">' +
            pxSpan("TOTAL EARNED", "80", 0.56, "#ffea52") +
            pxSpan(fmtMoney(summary.totalCash) + "  +" + summary.hypeGain + " HYPE", "80", 0.56, "#4ade80") +
          '</div>' +
          '<div style="display:flex;justify-content:center;margin-top:6px;">' +
            '<button id="pf-next-btn" class="bsb-btn gold-btn" type="button" style="min-height:40px;padding:8px 30px;">' + pxSpan("CONTINUE", "140", 0.21) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    hydrate(root);
    document.getElementById("pf-next-btn").onclick = nextFn;
  }

  // ---------- 7. LAUNCH FIGHT & PROCESS RESULT ----------
  function launchStoryBout(save, bout) {
    var eff = save.pendingChoice || {};
    var maxHp = 70 + (save.stats.hp * 6) + (eff.tempHp || 0);
    var pwrMult = 0.90 + (save.stats.power * 0.085) + (eff.tempPower || 0);
    var kickMult = 0.92 + (save.stats.kick * 0.085) + (eff.tempKick || 0);
    var kickCdBonus = Math.min(240, (save.stats.kick - 1) * 26);
    var chinVal = Math.min(12, save.stats.chin + (eff.tempChin || 0));

    window.__STORY_CAREER_OPEN__ = false;
    var root = ensureOverlay();
    if (root) root.style.display = "none";

    window.__STORY_FIGHT_ACTIVE__ = {
      bout: bout,
      p1Stats: {
        name: save.fighterName,
        maxHp: maxHp,
        powerMult: pwrMult,
        kickMult: kickMult,
        kickCdBonus: kickCdBonus,
        chin: chinVal
      }
    };

    if (typeof window.startCustomFight === "function") {
      window.startCustomFight(save.fighterId, bout.oppId, bout.diff, bout.venue, false, {
        storyMode: true,
        p1MaxHp: maxHp,
        p2MaxHp: bout.oppHp,
        p2Name: bout.oppName
      });
    }
  }

  window.onStoryFightComplete = function (result) {
    var active = window.__STORY_FIGHT_ACTIVE__;
    window.__STORY_FIGHT_ACTIVE__ = null;
    if (!active) return;

    var save = loadSave();
    if (!save) return;
    var bout = active.bout;
    var eff = save.pendingChoice || {};
    var sponsor = getSponsor(save.hype);
    var lines = [];
    var totalCash = 0;
    var hypeGain = 0;
    var newTrophies = [];

    function unlock(tid) {
      if (save.trophies.indexOf(tid) === -1) {
        save.trophies.push(tid);
        var obj = TROPHIES.find(function (t) { return t.id === tid; });
        if (obj) newTrophies.push(obj.name);
      }
    }

    var showPurse = resVal(result.won ? bout.purse : Math.round(bout.purse * 0.35));
    totalCash += showPurse;
    lines.push([result.won ? "FIGHT PURSE (WIN)" : "SHOW PURSE", fmtMoney(showPurse)]);
    totalCash += sponsor.payout;
    lines.push(["SPONSOR: " + sponsor.name, fmtMoney(sponsor.payout)]);

    if (result.won) {
      save.wins++;
      save.streak++;
      if (save.streak > (save.bestStreak || 0)) save.bestStreak = save.streak;
      hypeGain += 12 + (bout.isTitle ? 18 : 0);
      unlock("first_win");
      if (save.streak >= 5) unlock("streak_5");

      if (result.method === "KO") {
        save.kos++;
        var koBonus = Math.round(bout.purse * 0.35);
        totalCash += koBonus;
        hypeGain += 12;
        lines.push(["KNOCKOUT BONUS", fmtMoney(koBonus)]);
        unlock("first_ko");
        if (result.kickFinish) {
          var viralBonus = Math.max(1500, Math.round(bout.purse * 0.25));
          totalCash += viralBonus;
          hypeGain += 18;
          lines.push(["VIRAL KICK KO BONUS!", fmtMoney(viralBonus)]);
          unlock("kick_ko");
        }
        if (eff.koBounty) {
          totalCash += eff.koBounty;
          lines.push(["PRESS CONF KO BOUNTY!", fmtMoney(eff.koBounty)]);
        }
      }
      if ((result.round || 1) === 1) {
        var r1b = Math.max(1000, Math.round(bout.purse * 0.2));
        totalCash += r1b;
        hypeGain += 10;
        lines.push(["ROUND 1 FINISH BONUS", fmtMoney(r1b)]);
        unlock("r1_finish");
      }
      if (eff.bonusCash) {
        totalCash += eff.bonusCash;
        lines.push(["HYPE GATE BONUS", fmtMoney(eff.bonusCash)]);
      }
      if (bout.trophy) unlock(bout.trophy);

      if (bout.isEndless) {
        save.defenses = (save.defenses || 0) + 1;
      } else {
        save.boutIndex++;
      }
    } else if (result.draw) {
      save.draws = (save.draws || 0) + 1;
      hypeGain += 4;
    } else {
      save.losses++;
      save.streak = 0;
      hypeGain += 3;
    }

    save.cash += totalCash;
    save.hype += hypeGain;
    save.campActionsLeft = 2;
    save.pendingChoice = null;
    save.preCutsceneDoneFor = -1;
    writeSave(save);

    var root = ensureOverlay();
    window.__STORY_CAREER_OPEN__ = true;
    root.style.display = "flex";
    activeBout = bout;

    renderPostFightModal(root, save, bout, result, { lines: lines, totalCash: totalCash, hypeGain: hypeGain, newTrophies: newTrophies }, function () {
      if (result.won && bout.winScene) {
        renderStoryCutscene(root, save, bout.winScene, false, function () {
          activeSubTab = "camp";
          renderCareerHub(root, save);
        });
      } else if (!result.won) {
        renderStoryCutscene(root, save, {
          bg: "story_gym", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
          text: "SHAKE IT OFF, KID! EVERY GREAT CHAMPION HAS A SETBACK. HIT THE CAMP, UPGRADE YOUR POWER AND CHIN, AND RUN IT RIGHT BACK!"
        }, false, function () {
          activeSubTab = "camp";
          renderCareerHub(root, save);
        });
      } else {
        activeSubTab = "fight";
        renderCareerHub(root, save);
      }
    });
  };

  function resVal(n) { return Math.max(0, Math.round(Number(n) || 0)); }

  // ==================== PUBLIC API ====================
  window.openCareerMode = function () {
    var root = ensureOverlay();
    if (!root) return;
    window.__STORY_CAREER_OPEN__ = true;
    root.style.display = "flex";
    renderCareerUI();
  };

  window.closeCareerMode = function () {
    var root = ensureOverlay();
    window.__STORY_CAREER_OPEN__ = false;
    if (root) root.style.display = "none";
    if (typeof window.resetCareerButton === "function") {
      window.resetCareerButton();
    }
    if (typeof window.focusGameCanvas === "function") {
      window.focusGameCanvas();
    }
  };
})();
