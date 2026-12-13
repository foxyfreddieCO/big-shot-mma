/*
 * BIG SHOT MMA — EXPANDED STORY CAREER MODE ("ROAD TO THE GOLD")
 * 6-Act 18-Bout Variable Story Campaign, Fight Week Twists, Persona System (Showman vs Respect),
 * 8 Trainable Camp Stats with Rebalanced Economy, Post-Game Champion Sandbox (Pick ANY Opponent,
 * ANY Venue, 4 Modes incl. 3-Fight Ironman Gauntlet), 37 Achievements & 100% Native Bitmap Font UI.
 */
(function () {
  "use strict";

  var SAVE_KEY = "bsmma_story_career_v1";

  var ACTS = [
    { id: 1, title: "ACT I: THE BACKYARD",     venue: "streetbeefs", badge: "YARD SCRAPPER", color: "#22c55e" },
    { id: 2, title: "ACT II: REGIONAL CIRCUIT", venue: "vegas",       badge: "PROSPECT",      color: "#a855f7" },
    { id: 3, title: "ACT III: OCTAGON RISING",  venue: "ufc",         badge: "TOP 15 UFC",    color: "#ff1e42" },
    { id: 4, title: "ACT IV: WORLD TOUR",       venue: "tokyo",       badge: "TOP 5 WORLD",   color: "#38bdf8" },
    { id: 5, title: "ACT V: WORLD CHAMPION",    venue: "whitehouse",  badge: "WORLD CHAMP",   color: "#f5b82e" },
    { id: 6, title: "ACT VI: IMMORTAL LEGACY",  venue: "whitehouse",  badge: "MMA GOAT",      color: "#ff8c00" }
  ];

  var SPONSORS = [
    { minHype: 0,   name: "BACKYARD TAPE CO",   payout: 450 },
    { minHype: 35,  name: "YARD ENERGY DRINK",  payout: 1600 },
    { minHype: 85,  name: "VEGAS FIGHT GEAR",   payout: 4800 },
    { minHype: 150, name: "OCTAGON PRIME",      payout: 12000 },
    { minHype: 240, name: "TOKYO COMBAT LABS",  payout: 24000 },
    { minHype: 360, name: "FREEDOM 250 GOLD",   payout: 45000 }
  ];

  // 37 Total Achievements (12 Core + 10 New Story-Driven + 15 New Combat/Skill Non-Story!)
  var TROPHIES = [
    // --- Core & Story-Driven (18) ---
    { id: "first_win",      cat: "story",  name: "FIRST BLOOD",       desc: "WIN YOUR FIRST CAREER FIGHT" },
    { id: "backyard_champ", cat: "story",  name: "BACKYARD KING",     desc: "WIN THE STREETBEEFS BACKYARD BELT" },
    { id: "regional_king",  cat: "story",  name: "REGIONAL TERROR",   desc: "CLEAR THE ACT II REGIONAL CIRCUIT" },
    { id: "ufc_contract",   cat: "story",  name: "CONTRACT SIGNED",   desc: "WIN THE VEGAS CONTENDER FINALE" },
    { id: "top_10_ranked",  cat: "story",  name: "TOP 10 CONTENDER",  desc: "BREAK INTO THE UFC TOP 10" },
    { id: "rival_crushed",  cat: "story",  name: "GRUDGE SETTLED",    desc: "DEFEAT RIVAL {OPP_16}" },
    { id: "tokyo_legend",   cat: "story",  name: "TOKYO HEADLINER",   desc: "DEFEAT {OPP_27} IN TOKYO DOME" },
    { id: "world_tour",     cat: "story",  name: "GLOBAL ICON",       desc: "WIN CAREER BOUTS IN ALL 7 VENUES" },
    { id: "world_champ",    cat: "story",  name: "UNDISPUTED CHAMP",  desc: "DETHRONE {OPP_17} FOR THE BELT" },
    { id: "double_belt",    cat: "story",  name: "DEFENDED THE CROWN",desc: "WIN YOUR FIRST WORLD TITLE DEFENSE" },
    { id: "freedom_250",    cat: "story",  name: "FREEDOM 250 HERO",  desc: "WIN AT THE WHITE HOUSE FREEDOM 250" },
    { id: "superfight_win", cat: "story",  name: "SUPERFIGHT KING",   desc: "WIN THE CROSS-DIVISION SUPERFIGHT" },
    { id: "goat_legacy",    cat: "story",  name: "THE MMA GOAT",      desc: "DEFEAT LEGEND {OPP_30}" },
    { id: "story_complete", cat: "story",  name: "HALL OF FAMER",     desc: "COMPLETE ALL 18 STORY CAREER BOUTS" },
    { id: "short_notice",   cat: "story",  name: "ANYONE ANYTIME",    desc: "ACCEPT AND WIN A SHORT-NOTICE BOUT" },
    { id: "showman_star",   cat: "story",  name: "PPV SUPERSTAR",     desc: "REACH +45 SHOWMAN PERSONA RATING" },
    { id: "martial_master", cat: "story",  name: "TRUE MARTIAL ARTIST",desc: "REACH +45 RESPECT PERSONA RATING" },
    { id: "gauntlet_champ", cat: "story",  name: "GAUNTLET SURVIVOR", desc: "WIN A 3-FIGHT IRONMAN GAUNTLET" },

    // --- Combat, Skill & Progression Non-Story (19) ---
    { id: "first_ko",       cat: "combat", name: "LIGHTS OUT",        desc: "SCORE YOUR FIRST KNOCKOUT VICTORY" },
    { id: "kick_ko",        cat: "combat", name: "VIRAL KICK KO",     desc: "FINISH AN OPPONENT WITH ANY KICK" },
    { id: "head_kick_ko",   cat: "combat", name: "HEAD KICK SNIPER",  desc: "KNOCK AN OPPONENT OUT WITH A HEAD KICK" },
    { id: "leg_kick_ko",    cat: "combat", name: "TIMBER!",           desc: "FINISH AN OPPONENT WITH A LOW LEG KICK" },
    { id: "r1_finish",      cat: "combat", name: "ROUND 1 ROCKET",    desc: "WIN A CAREER FIGHT IN ROUND 1" },
    { id: "r1_demon",       cat: "combat", name: "BLITZKRIEG",        desc: "SCORE 5 ROUND 1 VICTORIES" },
    { id: "flawless_win",   cat: "combat", name: "UNTOUCHABLE",       desc: "WIN A FIGHT WITHOUT BEING DROPPED" },
    { id: "comeback_king",  cat: "combat", name: "PHOENIX RISING",    desc: "GET KNOCKED DOWN AND COME BACK TO WIN" },
    { id: "decision_master",cat: "combat", name: "JUDGES FAVORITE",   desc: "WIN 3 FIGHTS BY JUDGES DECISION" },
    { id: "ko_artist_5",    cat: "combat", name: "HEAVY HANDS",       desc: "RECORD 5 CAREER KNOCKOUTS" },
    { id: "ko_artist_15",   cat: "combat", name: "HIGHLIGHT REEL",    desc: "RECORD 15 CAREER KNOCKOUTS" },
    { id: "streak_5",       cat: "combat", name: "UNSTOPPABLE",       desc: "REACH A 5-FIGHT WIN STREAK" },
    { id: "streak_10",      cat: "combat", name: "DYNASTY",           desc: "REACH A 10-FIGHT WIN STREAK" },
    { id: "millionaire",    cat: "combat", name: "FIGHT MILLIONAIRE", desc: "EARN $1,000,000 TOTAL CAREER PURSES" },
    { id: "max_one_stat",   cat: "combat", name: "SPECIALIST",        desc: "TRAIN ANY SINGLE STAT TO LV 10" },
    { id: "max_four_stats", cat: "combat", name: "ELITE ATHLETE",     desc: "TRAIN 4 DIFFERENT STATS TO LV 10" },
    { id: "max_all_stats",  cat: "combat", name: "PERFECT FIGHTER",   desc: "MAX ALL 8 TRAINING STATS TO LV 10" },
    { id: "defenses_3",     cat: "combat", name: "REIGNING KING",     desc: "RECORD 3 POST-GAME TITLE DEFENSES" },
    { id: "defenses_10",    cat: "combat", name: "ETERNAL CHAMPION",  desc: "RECORD 10 POST-GAME TITLE DEFENSES" },
    { id: "grudge_settled", cat: "story",  name: "BLOOD FEUD",        desc: "WIN A GRUDGE MATCH AGAINST A CAREER RIVAL" },
    { id: "double_champ",   cat: "story",  name: "DOUBLE CHAMP",      desc: "HOLD TWO CHAMPIONSHIP BELTS AT ONCE" },
    { id: "caf_champ",      cat: "combat", name: "SELF-MADE LEGEND",  desc: "WIN A CAREER FIGHT WITH A CREATED FIGHTER" }
  ];

  var BACKGROUNDS = [
    { id: "brawler",   name: "BACKYARD BRAWLER",  desc: "+2 PWR  +1 HP  +1 CLUTCH", stats: { power: 3, kick: 1, speed: 1, chin: 1, hp: 2, heart: 1, guard: 1, clutch: 2 } },
    { id: "kickboxer", name: "MUAY THAI STRIKER", desc: "+2 KCK  +2 SPD  +1 PWR",   stats: { power: 2, kick: 3, speed: 3, chin: 1, hp: 1, heart: 1, guard: 1, clutch: 1 } },
    { id: "ironchin",  name: "IRON CHIN VET",     desc: "+2 CHN  +2 GRD  +2 HRT",   stats: { power: 1, kick: 1, speed: 1, chin: 3, hp: 2, heart: 3, guard: 3, clutch: 1 } }
  ];

  // 8 Trainable Stats (Harder, steeper upgrade curve!)
  var DRILLS = [
    { key: "power",  name: "HEAVY BAG POWER",   desc: "BOOSTS CROSS & UPPERCUT DAMAGE",         icon: "PWR", color: "#ff1e42" },
    { key: "kick",   name: "MUAY THAI KICKS",   desc: "BOOSTS HIGH & LOW KICK DAMAGE",          icon: "KCK", color: "#f5b82e" },
    { key: "speed",  name: "KICK TEMPO & SPD",  desc: "CUTS KICK COOLDOWN FOR FASTER COMBOS",   icon: "SPD", color: "#00fefd" },
    { key: "chin",   name: "IRON CHIN DRILLS",  desc: "HIGHER STUN RESISTANCE TO BIG SHOTS",    icon: "CHN", color: "#38bdf8" },
    { key: "hp",     name: "CARDIO & HEALTH",   desc: "INCREASES STARTING MAX HEALTH (+6/LV)",  icon: "HP+", color: "#22c55e" },
    { key: "heart",  name: "RECOVERY & HEART",  desc: "FASTER KNOCKDOWN GET-UPS & WAKE-UP HP",  icon: "HRT", color: "#fb7185" },
    { key: "guard",  name: "DEFENSIVE GUARD",   desc: "LESS LEG CHIP & STRONGER BLOCK RECOIL",  icon: "GRD", color: "#a855f7" },
    { key: "clutch", name: "KO INSTINCT",       desc: "HIGHER ROCK/STUN CHANCE ON CLEAN KICKS", icon: "CLT", color: "#fb923c" }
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

  var P2_TO_P1_ID = {
    3: 3, 4: 4, 5: 5, 6: 6, 9: 7, 11: 2, 13: 8, 14: 9, 15: 10, 16: 11,
    17: 12, 18: 13, 19: 1, 20: 15, 23: 14, 24: 17, 27: 18, 28: 20, 29: 19, 30: 21
  };

  var BACKUP_OPPS_BY_ID = {
    1:  [2, 4, 5], 2: [1, 4, 5], 3: [4, 2, 5], 4: [5, 2, 1], 5: [8, 4, 2],
    6:  [5, 8, 10], 7: [8, 10, 12], 8: [10, 12, 7], 9: [10, 12, 14], 10: [12, 14, 8],
    11: [15, 14, 20], 12: [14, 15, 10], 13: [14, 15, 20], 14: [15, 20, 12], 15: [20, 14, 21],
    16: [15, 20, 21], 17: [24, 18, 28], 18: [21, 22, 24], 19: [20, 21, 22], 20: [21, 22, 15],
    21: [22, 23, 18], 22: [23, 21, 26], 23: [26, 22, 21], 24: [26, 28, 18], 26: [24, 28, 23],
    27: [21, 22, 23], 28: [24, 26, 18], 29: [28, 24, 26], 30: [28, 24, 18]
  };

  function normName(s) {
    return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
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

  function resolveDynamicText(str, boutOppId, save) {
    if (!str) return "";
    return String(str)
      .replace(/\{OPP\}/g, function () { return getOpponentName(resolveOpponentForSave(boutOppId, save)); })
      .replace(/\{OPP_(\d+)\}/g, function (_, idStr) { return getOpponentName(resolveOpponentForSave(Number(idStr), save)); });
  }

  // Deterministic seeded pick so each career run gets a unique cast of variable mid-card opponents!
  function seededPick(seed, slotIdx, pool, save) {
    var filtered = [];
    for (var i = 0; i < pool.length; i++) {
      if (!isSameFighter(save ? save.fighterId : 0, pool[i], save)) filtered.push(pool[i]);
    }
    if (!filtered.length) return resolveOpponentForSave(pool[0] || 1, save);
    var hash = Math.abs((Number(seed || 1) * 2654435761 + slotIdx * 40503) | 0);
    return filtered[hash % filtered.length];
  }

  // ==================== 6-ACT, 18-BOUT VARIABLE STORY CAMPAIGN ====================
  // Bouts with `oppPool` dynamically vary per career run so no two runs feel identical!
  var STORY_BOUTS = [
    // --- ACT I: THE BACKYARD (3 Bouts) ---
    {
      idx: 0, act: 1, title: "BACKYARD CALLOUT", venue: "streetbeefs",
      oppId: 1, oppPool: [1, 2, 4], diff: 1, oppHp: 72, purse: 1400, isTitle: false,
      preScene: {
        bg: "story_gym", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "KID, YOU GOT REAL FIRE IN THOSE HANDS. {OPP} HAS BEEN RUNNING HIS MOUTH IN THE BACKYARD ALL WEEK. DROP HIM TODAY AND I WILL PUT YOU IN MY CORNER.",
        choices: [
          { label: "CALL HIM OUT (+12 SHOWMAN, +$700)", effect: { hype: 14, bonusCash: 700, showman: 12 } },
          { label: "STAY DISCIPLINED (+12 RESPECT, +10% PWR)", effect: { tempPower: 0.10, respect: 12 } }
        ]
      },
      winScene: {
        bg: "story_gym", speaker: "TERRY EARNS (COACH)",
        text: "BOOM! THAT CLIP IS ALREADY BLOWING UP ONLINE! WELCOME TO THE CAMP. REMEMBER: ONLY 1 FREE CAMP SESSION PER FIGHT NOW - BUILD YOUR STYLE SMART!"
      }
    },
    {
      idx: 1, act: 1, title: "DIRT AND BLOOD", venue: "streetbeefs",
      oppId: 3, oppPool: [3, 5, 8], diff: 1, oppHp: 78, purse: 2200, isTitle: false,
      preScene: {
        bg: "story_gym", speaker: "{OPP}", speakerRole: "opp",
        text: "ONE LUCKY SCRAP AND YOU THINK YOU OWN THE YARD? I AM GOING TO FOLD YOU LIKE A LAWN CHAIR IN FRONT OF EVERY CAMERA HERE!",
        choices: [
          { label: "GUARANTEE A KO (+12 SHOWMAN, +$1.8K KO)", effect: { koBounty: 1800, hype: 12, showman: 12 } },
          { label: "DRILL LEG KICKS (+12 RESPECT, +15% KCK)", effect: { tempKick: 0.15, respect: 12 } }
        ]
      },
      winScene: {
        bg: "story_gym", speaker: "TERRY EARNS (COACH)",
        text: "{OPP} NEVER SAW THAT COMING! ONE MORE FIGHT AND THE STREETBEEFS BACKYARD BELT IS YOURS. {OPP_6} IS WATCHING FROM THE FENCE."
      }
    },
    {
      idx: 2, act: 1, title: "BACKYARD BELT MAIN EVENT", venue: "streetbeefs",
      oppId: 6, diff: 2, oppHp: 84, purse: 4200, isTitle: true, trophy: "backyard_champ",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "TEN STRAIGHT KNOCKOUTS IN THIS BACKYARD. NOBODY TAKES MY BELT. STEP IN THE CAGE AND FIND OUT WHY THEY CALL ME THE YARD KING!",
        choices: [
          { label: "GRAB THE BELT (+15 SHOWMAN, +$2K)", effect: { hype: 22, bonusCash: 2000, showman: 15 } },
          { label: "ICE-COLD STARE (+15 RESPECT, +12 HP)", effect: { tempHp: 12, tempChin: 2, respect: 15 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "NEW STREETBEEFS BACKYARD CHAMPION!! 10 MILLION VIEWS OVERNIGHT! REGIONAL PROMOTERS AND VEGAS SCOUTS ARE BLOWING UP MY PHONE!"
      }
    },

    // --- ACT II: REGIONAL CIRCUIT (3 Bouts) ---
    {
      idx: 3, act: 2, title: "PRO CIRCUIT DEBUT", venue: "streetbeefs",
      oppId: 7, oppPool: [7, 10, 12], diff: 2, oppHp: 88, purse: 6500, isTitle: false,
      preScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "NO MORE AMATEUR SCRAPS. {OPP} IS A LICENSED PRO WHO WANTS TO DERAIL YOUR HYPE TRAIN BEFORE YOU EVER SEE VEGAS!",
        choices: [
          { label: "PROMISE FIREWORKS (+12 SHOWMAN, +$3K KO)", effect: { koBounty: 3000, hype: 15, showman: 12 } },
          { label: "STUDY HIS FOOTWORK (+12 RESPECT, +12% PWR)", effect: { tempPower: 0.12, respect: 12 } }
        ]
      },
      winScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)",
        text: "CLEAN PRO WIN! PACK YOUR BAGS KID - WE ARE FLYING OUT TO LAS VEGAS FOR THE ROOFTOP CONTENDER SERIES!"
      }
    },
    {
      idx: 4, act: 2, title: "SIN CITY ROOFTOP WAR", venue: "vegas",
      oppId: 9, oppPool: [9, 14, 20], diff: 2, oppHp: 92, purse: 9500, isTitle: false,
      preScene: {
        bg: "story_press", speaker: "VEGAS MATCHMAKER", speakerRole: "coach",
        text: "WELCOME TO LAS VEGAS! NEON SKYLINE, LIVE STREAM, BIG STAKES. {OPP} HITS LIKE A FREIGHT TRAIN. SHOW THE WORLD YOU ARE READY!",
        choices: [
          { label: "STEAL THE MIC (+15 SHOWMAN, +$3.5K)", effect: { hype: 20, bonusCash: 3500, showman: 15 } },
          { label: "IRON GUARD CAMP (+15 RESPECT, +14 HP)", effect: { tempHp: 14, tempChin: 2, respect: 15 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "VEGAS MATCHMAKER",
        text: "THE WHOLE ROOFTOP ERUPTED! ONE LAST HURDLE: THE CONTENDER SERIES CONTRACT FINALE AGAINST {OPP_11}!"
      }
    },
    {
      idx: 5, act: 2, title: "VEGAS CONTRACT FINALE", venue: "vegas",
      oppId: 11, diff: 2, oppHp: 96, purse: 14000, isTitle: true, trophy: "ufc_contract", actTrophy: "regional_king",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "YOU ARE JUST AN INTERNET MEME FROM A BACKYARD FENCE. TONIGHT I TAKE THAT UFC CONTRACT AND SEND YOU BACK TO THE DIRT!",
        choices: [
          { label: "TRASH TALK BACK (+18 SHOWMAN, +$5K)", effect: { hype: 26, bonusCash: 5000, showman: 18 } },
          { label: "TOUCH GLOVES (+18 RESPECT, +14% ALL)", effect: { tempPower: 0.14, tempKick: 0.14, respect: 18 } }
        ]
      },
      winScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)",
        text: "SIGN ON THE DOTTED LINE!! YOU ARE OFFICIALLY IN THE UFC! NEXT TIME WE WALK OUT UNDER TWENTY THOUSAND SCREAMING FANS!"
      }
    },

    // --- ACT III: OCTAGON RISING (3 Bouts) ---
    {
      idx: 6, act: 3, title: "UFC OCTAGON DEBUT", venue: "ufc",
      oppId: 13, oppPool: [13, 15, 22], diff: 2, oppHp: 100, purse: 22000, isTitle: false,
      preScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "HEAR THAT ARENA ROARING? {OPP} IS A TECHNICAL UFC VETERAN. KEEP YOUR COMPOSURE AND MAKE A STATEMENT!",
        choices: [
          { label: "HYPE WALKOUT (+15 SHOWMAN, +$6K KO)", effect: { hype: 22, koBounty: 6000, showman: 15 } },
          { label: "DEEP FOCUS (+15 RESPECT, +16 HP)", effect: { tempHp: 16, tempChin: 2, respect: 15 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "{OPP_16}", speakerRole: "opp", speakerOppId: 16,
        text: "WAIT A SECOND - {OPP_16} JUST GRABBED YOUR MIC! 'CUTE DEBUT, KID. BEAT A REAL TOP-10 KILLER BEFORE YOU SAY MY NAME!'"
      }
    },
    {
      idx: 7, act: 3, title: "TOP 10 GATEKEEPER", venue: "ufc",
      oppId: 21, oppPool: [21, 23, 26], diff: 3, oppHp: 104, purse: 32000, isTitle: false, trophy: "top_10_ranked",
      preScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "{OPP} HAS STOPPED FIVE RISING PROSPECTS IN A ROW. WIN THIS AND YOU BREAK INTO THE OFFICIAL TOP 10 - AND GET YOUR HANDS ON {OPP_16}!",
        choices: [
          { label: "CALL OUT {OPP_16} (+15 SHOWMAN, +$8K)", effect: { hype: 24, bonusCash: 8000, showman: 15 } },
          { label: "SHARPEN COUNTERS (+15 RESPECT, +15% KCK)", effect: { tempKick: 0.15, tempPower: 0.10, respect: 15 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "TERRY EARNS (COACH)",
        text: "TOP 10 IN THE WORLD!! THE MATCHMAKERS JUST MADE IT OFFICIAL: MAIN EVENT GRUDGE MATCH AGAINST {OPP_16}!"
      }
    },
    {
      idx: 8, act: 3, title: "THE GRUDGE MATCH", venue: "ufc",
      oppId: 16, diff: 3, oppHp: 108, purse: 48000, isTitle: false, trophy: "rival_crushed",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "SECURITY HAD TO PULL US APART AT WEIGH-INS! THIS OCTAGON IS MY HOUSE - AFTER TONIGHT NOBODY WILL REMEMBER YOUR NAME!",
        choices: [
          { label: "SHOVE AT FACE-OFF (+20 SHOWMAN, +$14K KO)", effect: { hype: 32, koBounty: 14000, showman: 20 } },
          { label: "ICE-COLD COUNTER (+20 RESPECT, +18% ALL)", effect: { tempPower: 0.18, tempKick: 0.18, respect: 20 } }
        ]
      },
      winScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)",
        text: "RIVALRY SETTLED!! {OPP} HAD NOTHING FOR YOU! YOU JUST EARNED A SPOT ON THE INTERNATIONAL WORLD TOUR!"
      }
    },

    // --- ACT IV: WORLD TOUR (3 Bouts — PRIDE FC, TOKYO DOME & #1 CONTENDER) ---
    {
      idx: 9, act: 4, title: "PRIDE FC GRAND PRIX", venue: "pride",
      oppId: 18, oppPool: [18, 24, 28], diff: 3, oppHp: 112, purse: 65000, isTitle: false,
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "WELCOME TO THE PRIDE FC WHITE RING IN JAPAN! NO CAGE TO HIDE BEHIND - JUST ROPES, SPOTLIGHTS, AND PURE VIOLENCE!",
        choices: [
          { label: "BOW TO PRIDE CROWD (+18 RESPECT, +18 HP)", effect: { tempHp: 18, tempChin: 2, respect: 18 } },
          { label: "CALL FOR A RING KO (+18 SHOWMAN, +$16K)", effect: { hype: 28, bonusCash: 16000, showman: 18 } }
        ]
      },
      winScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)",
        text: "WHAT A WAR IN THE PRIDE FC RING!! JAPAN LOVES YOU! NEXT STOP: FIFTY THOUSAND FANS IN TOKYO DOME!"
      }
    },
    {
      idx: 10, act: 4, title: "TOKYO DOME HEADLINER", venue: "tokyo",
      oppId: 27, diff: 3, oppHp: 116, purse: 85000, isTitle: false, trophy: "tokyo_legend",
      preScene: {
        bg: "story_locker", speaker: "{OPP}", speakerRole: "opp",
        text: "FIFTY THOUSAND FANS IN TOKYO DOME. MY KICKS HAVE ENDED CHAMPIONS. SHOW ME YOUR WARRIOR SPIRIT!",
        choices: [
          { label: "PROMISE A KO WAR (+18 SHOWMAN, +$18K KO)", effect: { koBounty: 18000, hype: 30, showman: 18 } },
          { label: "BOW WITH RESPECT (+20 RESPECT, +20% KCK)", effect: { tempHp: 16, tempKick: 0.20, respect: 20 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "TERRY EARNS (COACH)",
        text: "STANDING OVATION IN TOKYO!! ONE FINAL ELIMINATOR BOUT AND WE FIGHT {OPP_17} FOR THE UNDISPUTED WORLD BELT!"
      }
    },
    {
      idx: 11, act: 4, title: "#1 CONTENDER ELIMINATOR", venue: "ufc",
      oppId: 24, oppPool: [24, 28, 18], diff: 3, oppHp: 120, purse: 105000, isTitle: false,
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "WINNER FIGHTS {OPP_17} FOR THE GOLD. LOSER GOES TO THE BACK OF THE LINE. ONLY ONE OF US WALKS OUT STANDING!",
        choices: [
          { label: "CALL OUT THE CHAMP (+18 SHOWMAN, +$22K KO)", effect: { hype: 30, koBounty: 22000, showman: 18 } },
          { label: "PURE EXECUTION (+18 RESPECT, +18% PWR)", effect: { tempPower: 0.18, tempChin: 2, respect: 18 } }
        ]
      },
      winScene: {
        bg: "story_press", speaker: "TERRY EARNS (COACH)",
        text: "OFFICIAL #1 CONTENDER!! THE CONTRACTS ARE SIGNED - NEXT FIGHT IS FOR THE UNDISPUTED WORLD CHAMPIONSHIP AGAINST {OPP_17}!"
      }
    },

    // --- ACT V: WORLD CHAMPION ERA (3 Bouts) ---
    {
      idx: 12, act: 5, title: "UNDISPUTED WORLD TITLE", venue: "ufc",
      oppId: 17, diff: 3, oppHp: 126, purse: 150000, isTitle: true, trophy: "world_champ",
      preScene: {
        bg: "story_press", speaker: "CHAMP {OPP}", speakerRole: "opp",
        text: "FROM A DIRT BACKYARD TO MY OCTAGON. IMPRESSIVE STORY - TOO BAD IT ENDS TONIGHT. AND STILL UNDISPUTED!",
        choices: [
          { label: "POINT AT THE BELT (+25 SHOWMAN, +$30K KO)", effect: { hype: 40, koBounty: 30000, showman: 25 } },
          { label: "TITLE FOCUS (+25 RESPECT, +20 HP +18% PWR)", effect: { tempHp: 20, tempPower: 0.18, tempChin: 2, respect: 25 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "AND NEWWWW UNDISPUTED WORLD CHAMPION!! YOU DETHRONED {OPP}!! FROM THE BACKYARD FENCE TO THE TOP OF THE MMA WORLD!"
      }
    },
    {
      idx: 13, act: 5, title: "FIRST TITLE DEFENSE", venue: "tokyo",
      oppId: 28, oppPool: [28, 18, 24], diff: 3, oppHp: 128, purse: 185000, isTitle: true, trophy: "double_belt",
      preScene: {
        bg: "story_locker", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
        text: "WINNING THE BELT MAKES YOU A STAR - DEFENDING IT MAKES YOU A KING! {OPP} IS HUNGRY FOR YOUR CROWN IN TOKYO!",
        choices: [
          { label: "CROWN YOURSELF (+20 SHOWMAN, +$32K)", effect: { hype: 35, bonusCash: 32000, showman: 20 } },
          { label: "DEFENSIVE MASTERY (+20 RESPECT, +22 HP)", effect: { tempHp: 22, tempChin: 3, respect: 20 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "AND STILL!! WAIT A SECOND - THE WHITE HOUSE JUST CALLED! THEY WANT YOU HEADLINING UFC FREEDOM 250 ON THE SOUTH LAWN!"
      }
    },
    {
      idx: 14, act: 5, title: "UFC FREEDOM 250 - WHITE HOUSE", venue: "whitehouse",
      oppId: 29, diff: 3, oppHp: 132, purse: 230000, isTitle: true, trophy: "freedom_250",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "THE WHOLE WORLD IS WATCHING THE WHITE HOUSE SOUTH LAWN AT SUNSET. TIME TO PASS THE CROWN TO THE UNDEFEATED PHENOM!",
        choices: [
          { label: "DECLARE YOUR ERA (+25 SHOWMAN, +$40K KO)", effect: { hype: 45, koBounty: 40000, showman: 25 } },
          { label: "CHAMPION CAMP (+25 RESPECT, +20% ALL)", effect: { tempHp: 20, tempPower: 0.20, tempKick: 0.20, respect: 25 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "HISTORIC VICTORY AT THE WHITE HOUSE!! NOW WE ENTER IMMORTAL LEGACY TERRITORY - THE BIGGEST SUPERFIGHTS IN HISTORY!"
      }
    },

    // --- ACT VI: IMMORTAL LEGACY (3 Bouts — ROMAN COLOSSEUM, TOKYO & WHITE HOUSE GOAT) ---
    {
      idx: 15, act: 6, title: "ROMAN COLOSSEUM SUPERFIGHT", venue: "colosseum",
      oppId: 18, oppPool: [18, 26, 20], diff: 3, oppHp: 136, purse: 280000, isTitle: true, trophy: "superfight_win",
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: "TORCHLIGHT, ANCIENT STONE, AND SAND UNDER OUR FEET! TONIGHT WE FIGHT LIKE GLADIATORS IN THE ROMAN COLOSSEUM!",
        choices: [
          { label: "ARE YOU NOT ENTERTAINED?! (+25 SHOWMAN, +$50K)", effect: { hype: 50, bonusCash: 50000, showman: 25 } },
          { label: "GLADIATOR FOCUS (+25 RESPECT, +22% ALL)", effect: { tempPower: 0.22, tempKick: 0.22, respect: 25 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "CONQUEROR OF THE ROMAN COLOSSEUM!! TWO MORE WARS AND YOUR STATUE GOES OUTSIDE THE ARENA FOREVER!"
      }
    },
    {
      idx: 16, act: 6, title: "THE UNDEFEATED CHALLENGER", venue: "tokyo",
      oppId: 24, oppPool: [24, 21, 22], diff: 3, oppHp: 140, purse: 330000, isTitle: true,
      preScene: {
        bg: "story_locker", speaker: "{OPP}", speakerRole: "opp",
        text: "25-0 WITH 25 KNOCKOUTS! EVERYBODY ELSE FEARS YOU, CHAMP - I CAME TO TAKE YOUR THRONE!",
        choices: [
          { label: "PREDICT R1 KO (+25 SHOWMAN, +$55K KO)", effect: { hype: 50, koBounty: 55000, showman: 25 } },
          { label: "VETERAN IQ (+25 RESPECT, +24 HP +3 CHIN)", effect: { tempHp: 24, tempChin: 3, respect: 25 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "STILL UNDISPUTED!! ONLY ONE NAME LEFT TO SEAL GREATEST OF ALL TIME STATUS: LIVING LEGEND {OPP_30} WANTS ONE FINAL WAR AT THE WHITE HOUSE!"
      }
    },
    {
      idx: 17, act: 6, title: "THE GOAT SUPERFIGHT", venue: "whitehouse",
      oppId: 30, diff: 3, oppHp: 146, purse: 450000, isTitle: true, trophy: "goat_legacy", actTrophy: "story_complete",
      preScene: {
        bg: "story_locker", speaker: "LEGEND {OPP}", speakerRole: "opp",
        text: "I BUILT THIS SPORT. YOU RULE IT NOW. ONE LAST WAR UNDER THE SUNSET - WINNER IS THE UNDISPUTED MMA GOAT FOREVER!",
        choices: [
          { label: "ALL-IN GLORY (+30 SHOWMAN, +$80K KO)", effect: { hype: 65, koBounty: 80000, showman: 30 } },
          { label: "PEAK GOAT FORM (+30 RESPECT, +25% ALL)", effect: { tempHp: 25, tempPower: 0.25, tempKick: 0.25, respect: 30 } }
        ]
      },
      winScene: {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "THE GREATEST OF ALL TIME!! HALL OF FAME IMMORTAL!! CHAMPION SANDBOX UNLOCKED - NOW YOU CAN PICK ANY OPPONENT, ANY VENUE, BOSS SUPERFIGHTS & 3-FIGHT IRONMAN GAUNTLETS!"
      }
    }
  ];

  // Dynamic Fight Week Twist Pool (keeps every playthrough & bout fresh!)
  var FIGHT_WEEK_TWISTS = [
    {
      id: "short_notice",
      tag: "FIGHT WEEK TWIST: INJURY!",
      text: "YOUR SCHEDULED OPPONENT PULLED A HAMSTRING! PROMOTER OFFERS A SHORT-NOTICE REPLACEMENT FOR +40% EXTRA PURSE!",
      optA: { label: "ACCEPT SHORT-NOTICE (+40% PURSE)", kind: "short_notice" },
      optB: { label: "WAIT FOR ORIGINAL OPPONENT" }
    },
    {
      id: "sponsor_shoot",
      tag: "FIGHT WEEK TWIST: MEDIA OFFER",
      text: "A MAJOR BRAND WANTS YOU FOR A COMMERCIAL SHOOT THIS WEEK. TAKE THE CASH OR STAY IN THE GYM FOR EXTRA TRAINING?",
      optA: { label: "TAKE SPONSOR CASH (+$4,500 +10 HYPE)", cash: 4500, hype: 10, showman: 8 },
      optB: { label: "SKIP & TRAIN (+1 FREE CAMP SESSION)", freeCamp: 1, respect: 8 }
    },
    {
      id: "missed_weight",
      tag: "FIGHT WEEK TWIST: WEIGHT MISS!",
      text: "YOUR OPPONENT MISSED WEIGHT AT WEIGH-INS! YOU COLLECT 20% OF THEIR PURSE AND THEY START DRAINED (-10 HP)!",
      optA: { label: "TAKE FINE (+$3,500 & OPP -10 HP)", cash: 3500, oppHpDelta: -10, showman: 5 },
      optB: { label: "FIGHT AT CATCHWEIGHT (+15 RESPECT, +15% PWR)", tempPower: 0.15, respect: 15 }
    },
    {
      id: "viral_spar",
      tag: "FIGHT WEEK TWIST: VIRAL CLIP!",
      text: "YOUR HEAD KICK SPARRING CLIP JUST HIT 5 MILLION VIEWS! LEAN INTO THE HYPE OR LOCK DOWN THE GYM?",
      optA: { label: "DROP A CALLOUT (+22 HYPE, +10 SHOWMAN)", hype: 22, showman: 10 },
      optB: { label: "CLOSE CAMP (+15% KICKS & +10 HP)", tempKick: 0.15, tempHp: 10, respect: 10 }
    },
    {
      id: "backstage_brawl",
      tag: "FIGHT WEEK TWIST: BACKSTAGE HEAT!",
      text: "TENSIONS EXPLODED AT THE HOTEL LOBBY! PROMOTER OFFERS A MASSIVE KO BOUNTY FOR SETTLING IT IN THE CAGE!",
      optA: { label: "SIGN KO BOUNTY (+$10,000 KO BOUNTY)", koBounty: 10000, hype: 18, showman: 12 },
      optB: { label: "STAY ICE-COLD (+14 HP & +2 CHIN)", tempHp: 14, tempChin: 2, respect: 12 }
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
        if (bov.oppId) { STORY_BOUTS[bi].oppId = Number(bov.oppId); STORY_BOUTS[bi].oppPool = null; }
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

  // ==================== SAVE STATE & MIGRATION ====================
  function defaultCareer(fighterId, fighterName, bgId) {
    var bg = BACKGROUNDS.find(function (b) { return b.id === bgId; }) || BACKGROUNDS[0];
    return {
      version: 2,
      storySeed: Math.floor(Math.random() * 999999) + 1,
      fighterId: Number(fighterId) || 1,
      fighterName: String(fighterName || "CONTENDER").toUpperCase(),
      background: bg.id,
      boutIndex: 0,
      defenses: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      kos: 0,
      decisions: 0,
      r1Finishes: 0,
      streak: 0,
      bestStreak: 0,
      cash: 800,
      totalEarnings: 800,
      hype: 10,
      showman: 0,
      respect: 0,
      campActionsLeft: 1,
      champVenue: "whitehouse",
      sandboxOppId: 17,
      sandboxMode: "defense", // defense | boss | gauntlet | bounty
      gauntlet: null,         // { step: 0..2, opponents: [id1, id2, id3], venue }
      venuesWon: [],
      stats: {
        power: bg.stats.power,
        kick: bg.stats.kick,
        speed: bg.stats.speed,
        chin: bg.stats.chin,
        hp: bg.stats.hp,
        heart: bg.stats.heart,
        guard: bg.stats.guard,
        clutch: bg.stats.clutch
      },
      trophies: [],
      history: [],
      socialPosts: [],
      socialPostUsedFor: -1,
      socialBuffs: { purseBonusPct: 0, powerBonus: 0, kickBonus: 0, hpBonus: 0, chinBonus: 0, koBounty: 0, r1MysticBonus: false },
      rivals: {},
      rankings: [],
      recentDivBouts: [],
      doubleChamp: false,
      pendingChoice: null,
      pendingTwist: null,
      twistRolledFor: -1,
      preCutsceneDoneFor: -1
    };
  }

  function migrateSave(s) {
    if (!s || typeof s !== "object" || !s.stats) return null;
    if (!s.storySeed) s.storySeed = Math.floor(Math.random() * 999999) + 1;
    if (s.stats.speed === undefined) s.stats.speed = 1;
    if (s.stats.heart === undefined) s.stats.heart = 1;
    if (s.stats.guard === undefined) s.stats.guard = 1;
    if (s.stats.clutch === undefined) s.stats.clutch = 1;
    if (s.decisions === undefined) s.decisions = 0;
    if (s.r1Finishes === undefined) s.r1Finishes = 0;
    if (s.totalEarnings === undefined) s.totalEarnings = s.cash || 0;
    if (s.showman === undefined) s.showman = 0;
    if (s.respect === undefined) s.respect = 0;
    if (!Array.isArray(s.venuesWon)) s.venuesWon = [];
    if (!Array.isArray(s.socialPosts)) s.socialPosts = [];
    if (s.socialPostUsedFor === undefined) s.socialPostUsedFor = -1;
    if (!s.socialBuffs || typeof s.socialBuffs !== "object") {
      s.socialBuffs = { purseBonusPct: 0, powerBonus: 0, kickBonus: 0, hpBonus: 0, chinBonus: 0, koBounty: 0, r1MysticBonus: false };
    }
    if (!s.rivals || typeof s.rivals !== "object") s.rivals = {};
    if (!Array.isArray(s.rankings)) s.rankings = [];
    if (!Array.isArray(s.recentDivBouts)) s.recentDivBouts = [];
    if (typeof s.doubleChamp !== "boolean") s.doubleChamp = false;
    if (!s.sandboxOppId) s.sandboxOppId = resolveOpponentForSave(17, s);
    if (!s.sandboxMode) s.sandboxMode = "defense";
    if (s.twistRolledFor === undefined) s.twistRolledFor = -1;
    s.version = 3;
    return s;
  }

  // ==================== RIVALRIES & LIVING TOP-15 RANKINGS ENGINE ====================
  function getRivalry(save, oppId) {
    if (!save || !save.rivals) return null;
    var r = save.rivals[String(oppId)];
    return (r && r.heat >= 2) ? r : null;
  }

  function escalateRivalry(save, oppId, delta, reason) {
    if (!save) return null;
    if (!save.rivals || typeof save.rivals !== "object") save.rivals = {};
    var k = String(oppId);
    var cur = save.rivals[k] || { heat: 0, wins: 0, losses: 0, reason: reason || "BAD BLOOD" };
    cur.heat = Math.min(3, Math.max(0, (cur.heat || 0) + (delta || 1)));
    if (reason) cur.reason = reason;
    save.rivals[k] = cur;
    return cur;
  }

  function ensureLivingRankings(save) {
    if (!save) return [];
    if (!Array.isArray(save.rankings) || save.rankings.length < 16) {
      var elig = getEligibleOpponents(save);
      // Put Gerard Steele (17) / top legends near the top initially
      var priority = [17, 30, 27, 24, 18, 28, 29, 21, 22, 16, 20, 15, 14, 12, 10, 8, 6, 4, 2, 1];
      var picked = [];
      priority.forEach(function (pid) {
        if (picked.length < 16 && elig.some(function (o) { return o.id === pid; }) && picked.indexOf(pid) === -1) {
          picked.push(pid);
        }
      });
      elig.forEach(function (o) {
        if (picked.length < 16 && picked.indexOf(o.id) === -1) picked.push(o.id);
      });
      save.rankings = picked.slice(0, 16).map(function (id, idx) {
        var baseW = Math.max(6, 22 - idx);
        var baseL = Math.min(8, Math.floor(idx / 2) + (idx === 0 ? 1 : 2));
        return {
          id: id,
          isPlayer: false,
          name: getOpponentName(id),
          wins: baseW,
          losses: baseL,
          kos: Math.max(2, Math.round(baseW * 0.58)),
          streak: idx < 4 ? (4 - idx) : (idx % 2),
          delta: 0
        };
      });
    }
    // Sync player into Top-15 once they reach Act III (boutIndex >= 6) or become World Champ!
    var isChamp = !!(save.boutIndex >= 13 || (save.trophies && save.trophies.indexOf("world_champ") !== -1));
    var playerRow = save.rankings.find(function (r) { return r.isPlayer; });
    if (isChamp || save.boutIndex >= 6) {
      var targetIdx = isChamp ? 0
        : save.boutIndex >= 12 ? 1
        : save.boutIndex >= 11 ? 2
        : save.boutIndex >= 10 ? 4
        : save.boutIndex >= 9  ? 6
        : save.boutIndex >= 8  ? 9
        : save.boutIndex >= 7  ? 11 : 14;
      if (!playerRow) {
        playerRow = { id: save.fighterId, isPlayer: true, name: save.fighterName, wins: save.wins || 0, losses: save.losses || 0, kos: save.kos || 0, streak: save.streak || 0, delta: 1 };
        save.rankings.splice(targetIdx, 0, playerRow);
        if (save.rankings.length > 16) save.rankings.pop();
      } else {
        var curIdx = save.rankings.indexOf(playerRow);
        playerRow.id = save.fighterId;
        playerRow.name = save.fighterName;
        playerRow.wins = save.wins || 0;
        playerRow.losses = save.losses || 0;
        playerRow.kos = save.kos || 0;
        playerRow.streak = save.streak || 0;
        if (curIdx !== targetIdx && curIdx !== -1) {
          playerRow.delta = curIdx - targetIdx;
          save.rankings.splice(curIdx, 1);
          save.rankings.splice(Math.min(targetIdx, save.rankings.length), 0, playerRow);
        }
      }
    }
    // Keep names live with any Mod Studio edits
    save.rankings.forEach(function (r) {
      if (!r.isPlayer) r.name = getOpponentName(r.id);
    });
    return save.rankings;
  }

  function simulateDivisionalWeek(save, foughtOppId, playerWon) {
    var board = ensureLivingRankings(save);
    if (!Array.isArray(save.recentDivBouts)) save.recentDivBouts = [];
    // Reset previous deltas
    board.forEach(function (r) { r.delta = 0; });

    // Update opponent's record on the rankings board if ranked
    var oppEntry = board.find(function (r) { return !r.isPlayer && Number(r.id) === Number(foughtOppId); });
    if (oppEntry) {
      if (playerWon) { oppEntry.losses++; oppEntry.streak = 0; }
      else { oppEntry.wins++; oppEntry.streak = (oppEntry.streak || 0) + 1; }
    }

    // Simulate 4 organic AI vs AI ranked bouts among contenders not fighting the player
    var used = {};
    used[String(foughtOppId)] = true;
    var headlines = [];
    var pairsTried = 0;
    for (var s = 0; s < 4 && pairsTried < 24; pairsTried++) {
      var idxA = 1 + Math.floor(Math.random() * (board.length - 2));
      var idxB = idxA + 1;
      var a = board[idxA], b = board[idxB];
      if (!a || !b || a.isPlayer || b.isPlayer || used[String(a.id)] || used[String(b.id)]) continue;
      used[String(a.id)] = true;
      used[String(b.id)] = true;
      s++;
      var upset = Math.random() < 0.44;
      var winner = upset ? b : a;
      var loser  = upset ? a : b;
      var isKo   = Math.random() < 0.56;
      var rd     = 1 + Math.floor(Math.random() * 3);
      winner.wins++;
      if (isKo) winner.kos++;
      winner.streak = (winner.streak || 0) + 1;
      loser.losses++;
      loser.streak = 0;
      if (upset) {
        board[idxA] = b;
        board[idxB] = a;
        b.delta = +1;
        a.delta = -1;
      }
      var mStr = isKo ? ("KO R" + rd) : "DEC";
      headlines.push("#" + (upset ? idxA : idxA) + " " + winner.name + " DEF. " + loser.name + " (" + mStr + ")");
    }
    if (headlines.length) {
      save.recentDivBouts = headlines.concat(save.recentDivBouts).slice(0, 6);
    }
    ensureLivingRankings(save);
  }

  function getOpponentRankInfo(save, oppId) {
    var board = ensureLivingRankings(save);
    for (var i = 0; i < board.length; i++) {
      if (!board[i].isPlayer && Number(board[i].id) === Number(oppId)) {
        return {
          rank: i === 0 ? "C" : String(i),
          record: board[i].wins + "-" + board[i].losses
        };
      }
    }
    return null;
  }

  function loadSave() {
    try {
      var raw = window.localStorage && window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = migrateSave(JSON.parse(raw));
        if (parsed) return parsed;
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

  // Harder, steeper upgrade cost table across Lv 1..10 (with 15% Martial Artist discount if Respect >= 25!)
  var UPGRADE_COSTS = [0, 2000, 4500, 9500, 18000, 34000, 62000, 110000, 195000, 340000];
  function upgradeCost(level, save) {
    var idx = Math.max(1, Math.min(9, Number(level) || 1));
    var base = UPGRADE_COSTS[idx] || 340000;
    if (save && (save.respect || 0) >= 25 && (save.respect || 0) >= (save.showman || 0)) {
      base = Math.round(base * 0.85 / 100) * 100;
    }
    return base;
  }

  function getPersonaLabel(save) {
    var sh = save.showman || 0;
    var re = save.respect || 0;
    if (sh >= 25 && sh > re) return { name: "SHOWMAN (+25% PPV)", color: "#ff4d6d" };
    if (re >= 25 && re >= sh) return { name: "MARTIAL ARTIST (-15% CAMP)", color: "#38bdf8" };
    return { name: "BALANCED FIGHTER", color: "#9eb7de" };
  }

  function getEligibleOpponents(save) {
    var roster = window.__P2_ROSTER__ || [];
    var out = [];
    for (var i = 0; i < roster.length; i++) {
      if (!isSameFighter(save ? save.fighterId : 0, roster[i].id, save)) {
        out.push({ id: Number(roster[i].id), name: String(roster[i].name).toUpperCase(), portraitUrl: roster[i].portraitUrl });
      }
    }
    return out;
  }

  function ensureFightWeekTwist(save) {
    if (save.boutIndex >= STORY_BOUTS.length || save.boutIndex === 0) return;
    if (save.twistRolledFor === save.boutIndex) return;
    save.twistRolledFor = save.boutIndex;
    save.pendingTwist = null;
    // ~70% chance of a Fight Week Twist on story bouts #2..18 using a well-mixed hash so ALL 5 twists appear evenly!
    var h = Math.imul(((save.storySeed || 1) + save.boutIndex * 374761393) | 0, 668265263) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    if ((h % 100) < 70) {
      var idx = ((h >>> 7) + save.boutIndex) % FIGHT_WEEK_TWISTS.length;
      if (FIGHT_WEEK_TWISTS[idx].id === save.lastTwistId) {
        idx = (idx + 1) % FIGHT_WEEK_TWISTS.length;
      }
      var tw = FIGHT_WEEK_TWISTS[idx];
      save.lastTwistId = tw.id;
      save.pendingTwist = { id: tw.id, resolved: false, acceptedShortNotice: false };
    }
    writeSave(save);
  }

  function getCurrentBout(save) {
    if (save.boutIndex < STORY_BOUTS.length) {
      var raw = STORY_BOUTS[save.boutIndex];
      var baseOpp = (raw.oppPool && raw.oppPool.length)
        ? seededPick(save.storySeed, raw.idx, raw.oppPool, save)
        : resolveOpponentForSave(raw.oppId, save);
      var resolvedOppId = baseOpp;
      var extraPurseMult = 1.0;
      var oppHpAdj = 0;
      var isShortNotice = false;

      if (save.pendingTwist && save.pendingTwist.resolved) {
        if (save.pendingTwist.acceptedShortNotice) {
          isShortNotice = true;
          extraPurseMult = 1.40;
          resolvedOppId = resolveOpponentForSave(save.pendingTwist.replacementOppId || ((baseOpp % 28) + 1), save);
          oppHpAdj += 6;
        }
        if (save.pendingTwist.oppHpDelta) {
          oppHpAdj += save.pendingTwist.oppHpDelta;
        }
      }

      var rivalInfo = getRivalry(save, resolvedOppId);
      var baseHp = Math.max(55, raw.oppHp + oppHpAdj);
      var finalOppHp = rivalInfo ? Math.round(baseHp * 1.15) : baseHp;
      var finalDiff = rivalInfo ? Math.min(3, (raw.diff || 1) + 1) : raw.diff;
      return {
        idx: raw.idx,
        act: raw.act,
        title: isShortNotice ? (raw.title + " (SHORT NOTICE)") : (rivalInfo ? (raw.title + " • GRUDGE") : raw.title),
        venue: raw.venue,
        oppId: resolvedOppId,
        oppName: getOpponentName(resolvedOppId),
        diff: finalDiff,
        oppHp: finalOppHp,
        purse: Math.round(raw.purse * extraPurseMult),
        isTitle: raw.isTitle,
        isShortNotice: isShortNotice,
        isRival: !!rivalInfo,
        rivalReason: rivalInfo ? rivalInfo.reason : null,
        trophy: raw.trophy,
        actTrophy: raw.actTrophy,
        preScene: raw.preScene,
        winScene: raw.winScene
      };
    }

    // ==================== POST-GAME CHAMPION SANDBOX ("CHAMPION'S REIGN") ====================
    var eligible = getEligibleOpponents(save);
    var pickedId = save.sandboxOppId;
    if (!pickedId || isSameFighter(save.fighterId, pickedId, save)) {
      pickedId = eligible.length ? eligible[0].id : 17;
      save.sandboxOppId = pickedId;
    }

    var mode = save.sandboxMode || "defense";
    var venue = save.champVenue || "whitehouse";

    // Active 3-Fight Ironman Gauntlet overrides opponent & title for Steps 1/3, 2/3, 3/3!
    if (save.gauntlet && Array.isArray(save.gauntlet.opponents) && save.gauntlet.opponents.length) {
      var gStep = save.gauntlet.step || 0;
      var gOpp = save.gauntlet.opponents[Math.min(gStep, save.gauntlet.opponents.length - 1)];
      return {
        idx: save.boutIndex,
        act: 6,
        title: "IRONMAN GAUNTLET (" + (gStep + 1) + "/3)",
        venue: save.gauntlet.venue || venue,
        oppId: gOpp,
        oppName: getOpponentName(gOpp),
        diff: 3,
        oppHp: 132 + gStep * 10,
        purse: gStep === 2 ? 550000 : 180000,
        isTitle: true,
        isEndless: true,
        sandboxMode: "gauntlet",
        gauntletStep: gStep,
        preScene: null,
        winScene: gStep === 2 ? {
          bg: "story_belt", speaker: "TERRY EARNS (COACH)",
          text: "THREE FIGHTS! ONE NIGHT! ZERO DOUBT! YOU JUST CONQUERED THE IRONMAN GAUNTLET AND COLLECTED THE GRAND PRIZE JACKPOT!"
        } : null
      };
    }

    var modeCfg = {
      defense:    { title: "TITLE DEFENSE #" + ((save.defenses || 0) + 1), hp: 134, purse: 240000 + (save.defenses || 0) * 18000, koBounty: 0 },
      boss:       { title: "BOSS SUPERFIGHT (2X PURSE)",                   hp: 164, purse: 480000, koBounty: 0 },
      bounty:     { title: "KO BOUNTY GRUDGE CALLOUT",                     hp: 142, purse: 220000, koBounty: 90000 },
      gauntlet:   { title: "IRONMAN GAUNTLET (3-FIGHT TOURNEY)",           hp: 132, purse: 180000, koBounty: 0 },
      superfight: { title: "DOUBLE-CHAMP SUPERFIGHT (2 BELTS)",            hp: 172, purse: 750000, koBounty: 100000, isSuperfight: true }
    }[mode] || { title: "TITLE DEFENSE", hp: 134, purse: 240000, koBounty: 0 };

    var sbRival = getRivalry(save, pickedId);
    var sbOppHp = sbRival ? Math.round(modeCfg.hp * 1.15) : modeCfg.hp;
    return {
      idx: save.boutIndex,
      act: 6,
      title: modeCfg.title,
      venue: venue,
      oppId: pickedId,
      oppName: getOpponentName(pickedId),
      diff: 3,
      oppHp: sbOppHp,
      purse: modeCfg.purse,
      sandboxKoBounty: modeCfg.koBounty,
      isTitle: true,
      isSuperfight: !!modeCfg.isSuperfight,
      isRival: !!sbRival,
      rivalReason: sbRival ? sbRival.reason : null,
      isEndless: true,
      sandboxMode: mode,
      preScene: {
        bg: "story_press", speaker: "{OPP}", speakerRole: "opp",
        text: modeCfg.isSuperfight
          ? "YOU WANT MY BELT TOO, CHAMP?! TWO DIVISION KINGS, ONE CAGE — STEP UP AND PROVE YOU ARE THE GREATEST OF ALL TIME!"
          : (mode === "boss"
              ? "YOU ASKED FOR THE HARDEST FIGHT ON EARTH, CHAMP! DOUBLE PURSE, MAXIMUM DANGER - LET US GO TO WAR!"
              : "YOU CALLED ME OUT IN YOUR OWN SANDBOX, CHAMP! TONIGHT THE GOLD CHANGES HANDS!"),
        choices: [
          { label: "CALL FOR A FINISH (+35 HYPE, +$40K KO)", effect: { hype: 35, koBounty: 40000, showman: 12 } },
          { label: "CHAMPION POISE (+20 HP, +18% ALL)", effect: { tempHp: 20, tempPower: 0.18, tempKick: 0.18, respect: 12 } }
        ]
      },
      winScene: modeCfg.isSuperfight ? {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "TWO BELTS!! TWO DIVISIONS!! YOU JUST KNOCKED OFF {OPP} IN THE SUPERFIGHT OF THE CENTURY — IMMORTAL DOUBLE CHAMP!!"
      } : {
        bg: "story_belt", speaker: "TERRY EARNS (COACH)",
        text: "ANOTHER DOMINANT VICTORY OVER {OPP}! YOUR HALL OF FAME LEGACY KEEPS GROWING, CHAMP!"
      }
    };
  }

  function getActInfo(actId) {
    return ACTS.find(function (a) { return a.id === actId; }) || ACTS[0];
  }

  function resolveBgUrl(key) {
    var k = String(key || "menu_bg");
    if (k.indexOf("story_") === 0) return "./assets/story/" + k + ".png";
    if (k.indexOf("venue_") === 0) {
      var vid = k.slice(6);
      var regV = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.venues) || [];
      for (var i = 0; i < regV.length; i++) {
        if (regV[i].id === vid) return "./" + (regV[i].preview || regV[i].background);
      }
      return "./assets/venues/" + vid + "/preview.png";
    }
    if (k === "menu_bg") return "./assets/backgrounds/main_menu_bg.jpg";
    return "./assets/backgrounds/" + k + ".png";
  }

  function getPortraitForId(isP1, id) {
    var numId = Number(id);
    // 1. Check Custom Fighters (CAF) FIRST so custom portraits render accurately!
    var customs = (window.__CUSTOM_FIGHTERS__ && Array.isArray(window.__CUSTOM_FIGHTERS__.custom)) ? window.__CUSTOM_FIGHTERS__.custom : [];
    for (var ci = 0; ci < customs.length; ci++) {
      if (Number(customs[ci].id) === numId && customs[ci].portrait) {
        return customs[ci].portrait;
      }
    }
    var roster = isP1 ? (window.__P1_ROSTER__ || []) : (window.__P2_ROSTER__ || []);
    for (var ri = 0; ri < roster.length; ri++) {
      if (Number(roster[ri].id) === numId && (roster[ri].portraitUrl || roster[ri].portrait)) {
        var pu = roster[ri].portraitUrl || roster[ri].portrait;
        return (pu.indexOf("data:") === 0 || pu.indexOf("./") === 0) ? pu : ("./" + pu);
      }
    }
    // 2. Check standard 20 parity fighters in BSMMA_REGISTRY
    var regF = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.fighters) || [];
    for (var r = 0; r < regF.length; r++) {
      if (isP1 ? regF[r].p1EngineId === numId : regF[r].p2EngineId === numId) {
        return "./" + regF[r].portrait;
      }
    }
    if (!isP1 && P2_TO_P1_ID[numId]) {
      var mapped = P2_TO_P1_ID[numId];
      for (var r2 = 0; r2 < regF.length; r2++) {
        if (regF[r2].p1EngineId === mapped) return "./" + regF[r2].portrait;
      }
    }
    return regF.length ? ("./" + regF[Math.abs(numId) % regF.length].portrait) : "";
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

  function pxSpan(text, fontId, scale, color, maxW, align) {
    // Global readability boost: keep all Career Mode bitmap text big, bold & effortless to read!
    var fid = fontId || "80";
    var rawSc = Number(scale) || 0.65;
    var boosted = (fid === "140")
      ? Math.max(0.24, Math.min(0.36, rawSc * 1.15))
      : Math.max(0.58, Math.min(0.92, rawSc * 1.38));
    var attrs = 'class="px-txt" data-font="' + fid + '" data-scale="' + boosted.toFixed(2) + '" data-text="' + escAttr(String(text || "").toUpperCase()) + '"';
    if (color) attrs += ' data-color="' + escAttr(color) + '"';
    if (maxW) attrs += ' data-maxw="' + Math.round(maxW) + '"';
    if (align) attrs += ' data-align="' + escAttr(align) + '"';
    return "<span " + attrs + "></span>";
  }

  // ==================== DYNAMIC SOCIAL MEDIA FEED ("CAGEGRAM") WITH REAL REWARDS ====================
  function makeHandle(name) {
    return "@" + String(name || "FIGHTER").toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 16);
  }

  function pickRand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function ensureSocialBuffs(save) {
    if (!save.socialBuffs || typeof save.socialBuffs !== "object") {
      save.socialBuffs = { purseBonusPct: 0, powerBonus: 0, kickBonus: 0, hpBonus: 0, chinBonus: 0, koBounty: 0, r1MysticBonus: false };
    }
    return save.socialBuffs;
  }

  function calcSocialCash(save, mult) {
    var bout = getCurrentBout(save);
    var base = Math.max(1200, Math.round((bout ? bout.purse : 2500) * (mult || 0.22)));
    var hypeBoost = Math.round((save.hype || 0) * 18);
    return Math.min(25000, Math.round((base + hypeBoost) / 100) * 100);
  }

  function inferPostKind(p) {
    if (p.kind) return p.kind;
    var b = String(p.badge || "").toUpperCase();
    if (p.isRival || b.indexOf("OPPONENT") !== -1 || b.indexOf("RIVAL") !== -1) return "rival";
    if (b.indexOf("MEDIA") !== -1) return "media";
    if (b.indexOf("SPONSOR") !== -1 || b.indexOf("BRAND") !== -1) return "sponsor";
    if (b.indexOf("COACH") !== -1 || b.indexOf("GYM") !== -1) return "coach";
    return "fan";
  }

  function seedInitialSocialFeed(save) {
    if (save.socialPosts && save.socialPosts.length) return;
    var bout = getCurrentBout(save);
    var offerCash = calcSocialCash(save, 0.25);
    save.socialPosts = [
      {
        id: "init_1", kind: "rival", isRival: true, author: makeHandle(bout.oppName), badge: "OPPONENT",
        text: "WHO EVEN IS " + save.fighterName + "?! SIGNED TO FIGHT A TOTAL ROOKIE THIS WEEKEND. EASY CHECK!",
        likes: 142, acted: false, reply: ""
      },
      {
        id: "init_2", kind: "coach", isRival: false, author: "@COACH_TERRY", badge: "COACH",
        text: "BROKE DOWN " + bout.oppName + "'S TAPE ALL MORNING. COME WATCH FILM OR GET EXTRA ROUNDS IN BEFORE FIGHT NIGHT!",
        likes: 88, acted: false, reply: ""
      },
      {
        id: "init_3", kind: "media", isRival: false, author: "@ARIEL_MMA", badge: "VERIFIED MEDIA",
        text: "WORD FROM THE BACKYARD: PROSPECT " + save.fighterName + " MAKES THEIR DEBUT VS " + bout.oppName + ". ANY PREDICTION FOR THE SHOW?",
        likes: 310, acted: false, reply: ""
      },
      {
        id: "init_4", kind: "sponsor", isRival: false, author: "@BACKYARD_TAPE_CO", badge: "SPONSOR OFFER",
        text: "YO " + save.fighterName + "! REP OUR HAND WRAPS THIS FIGHT WEEK FOR AN INSTANT " + fmtMoney(offerCash) + " BONUS!",
        offerCash: offerCash, likes: 120, acted: false, reply: ""
      }
    ];
    writeSave(save);
  }

  function pushPostFightSocial(save, bout, result) {
    var nextBout = getCurrentBout(save);
    var ts = Date.now();
    var newPosts = [];
    var fName = save.fighterName;
    var oName = bout.oppName;
    var venueLbl = String((nextBout && nextBout.venue) || bout.venue || "THE CAGE").toUpperCase();

    if (result.won) {
      // 1. Dynamic Verified Media post (unique journalist + unique fight-specific headline!)
      var mediaHandles = ["@ARIEL_MMA", "@CAGE_INSIDER", "@MMA_HOUR_LIVE", "@PRIDE_CHRONICLE", "@OCTAGON_REPORT"];
      var mediaAuthor = pickRand(mediaHandles);
      var mediaText;
      if (result.method === "KO" && result.koKickKind === "high") {
        mediaText = pickRand([
          "SHIN TO THE CHIN!! " + fName + " JUST SENT " + oName + " TO ANOTHER DIMENSION WITH A HEAD KICK KO! (" + save.wins + "-" + save.losses + ")",
          "CRO COP VIBES!! " + fName + "'S HIGH KICK ON " + oName + " ALREADY HAS 2 MILLION VIEWS! WHAT DO YOU SAY TO THE FANS?",
          "HEAD KICK OF THE YEAR!! " + fName + " SLEPT " + oName + " IN RD " + (result.round || 1) + "! WHO IS NEXT?!"
        ]);
      } else if (result.method === "KO" && result.koKickKind === "low") {
        mediaText = pickRand([
          "CHOPPED DOWN LIKE A TREE! " + fName + " DESTROYED " + oName + "'S LEAD LEG FOR THE FINISH! (" + save.wins + "-" + save.losses + ")",
          "PURE VIOLENCE! " + oName + " COULDNT EVEN WALK AFTER " + fName + "'S LEG KICK CLINIC!"
        ]);
      } else if (result.method === "KO") {
        mediaText = pickRand([
          "LIGHTS OUT IN ROUND " + (result.round || 1) + "! " + fName + " FLATLINED " + oName + " TO MOVE TO " + save.wins + "-" + save.losses + "!",
          "HEAVY HANDS ALERT! " + fName + " JUST STOPPED " + oName + " COLD! WE WANT YOU ON THE SHOW THIS WEEK!",
          "STATEMENT MADE! " + fName + " PUTS " + oName + " AWAY BY KO — TITLE STOCK IS SKYROCKETING!"
        ]);
      } else {
        mediaText = pickRand([
          "MASTERCLASS! " + fName + " OUTSTRUCK " + oName + " FROM BELL TO BELL FOR THE DECISION WIN! (" + save.wins + "-" + save.losses + ")",
          "TECHNICAL CLINIC BY " + fName + " OVER " + oName + "! HOW DOES IT FEEL MOVING TO " + save.wins + "-" + save.losses + "?"
        ]);
      }
      newPosts.push({
        id: "pf_m_" + ts, kind: "media", isRival: false, author: mediaAuthor, badge: "VERIFIED MEDIA",
        text: mediaText, likes: 480 + save.hype * 14, acted: false, reply: ""
      });

      // 2. Dynamic Next Rival Trash Talk (varied, references venue/record/next opponent!)
      if (nextBout && nextBout.oppName) {
        var rivalLines = [
          "CONGRATS ON BEATING A BUM, " + fName + ". AT " + venueLbl + " IM TAKING YOUR ZERO AND YOUR SPOT!",
          "EVERYBODY HYPING " + fName + " UP... WATCH ME EXPOSE THAT GLASS CHIN IN ROUND 1!",
          "I SAW YOUR FIGHT VS " + oName + ". SLOW HANDS, WIDE OPEN GUARD. EASY NIGHT AT " + venueLbl + "!",
          "KEEP MY NAME OUT YOUR MOUTH " + fName + ". SIGN THE BOUT AGREEMENT AND BRING A STRETCHER!",
          "THAT " + save.wins + "-" + save.losses + " RECORD IS ABOUT TO LOOK REAL UGLY WHEN WE STEP INTO " + venueLbl + "!"
        ];
        newPosts.push({
          id: "pf_r_" + ts, kind: "rival", isRival: true, author: makeHandle(nextBout.oppName), badge: "NEXT OPPONENT",
          text: pickRand(rivalLines), likes: 290 + save.hype * 7, acted: false, reply: ""
        });
      }

      // 3. Alternating Sponsor Offer OR Coach Film Study OR Viral Fan Clip!
      var roll = (save.wins + save.boutIndex) % 3;
      if (roll === 0) {
        var brands = [
          ["@VENUM_FIGHTWEAR", "WALKOUT KIT DEAL"],
          ["@MONSTER_CAGE", "ENERGY DRINK SPONSOR"],
          ["@TOKYO_RAMEN_PRO", "POST-FIGHT AD DEAL"],
          ["@FREEDOM_WATCHES", "VIP BRAND AMBASSADOR"]
        ];
        var br = pickRand(brands);
        var offer = calcSocialCash(save, 0.28);
        newPosts.push({
          id: "pf_sp_" + ts, kind: "sponsor", isRival: false, author: br[0], badge: "SPONSOR OFFER",
          text: "HUGE WIN " + fName + "! WE WANT TO OFFER YOU A " + br[1] + " WORTH " + fmtMoney(offer) + " CASH RIGHT NOW!",
          offerCash: offer, likes: 210 + save.hype * 4, acted: false, reply: ""
        });
      } else if (roll === 1) {
        newPosts.push({
          id: "pf_c_" + ts, kind: "coach", isRival: false, author: "@COACH_TERRY", badge: "COACH",
          text: "GREAT WIN " + fName + ", BUT " + (nextBout ? nextBout.oppName : "THE NEXT FOE") + " IS DANGEROUS. HIT THE FILM ROOM FOR A FIGHT BUFF OR EXTRA CAMP!",
          likes: 165 + save.hype * 3, acted: false, reply: ""
        });
      } else {
        var fanTexts = [
          "CLIP OF " + fName + " FINISHING " + oName + " JUST HIT #1 TRENDING ON CAGEGRAM!! DROP MERCH ALREADY!!",
          "MY JAW IS STILL ON THE FLOOR FROM " + fName + " VS " + oName + "! REPOST THIS FOR THE DAY-1 FANS!!",
          "IS " + fName + " THE MOST EXCITING STRIKER IN MMA RIGHT NOW?! THAT LAST FIGHT WAS INSANE!!"
        ];
        newPosts.push({
          id: "pf_fn_" + ts, kind: "fan", isRival: false, author: pickRand(["@KNOCKOUT_DAILY", "@MMA_SUPERFAN", "@CAGE_HIGHLIGHTS"]), badge: "VIRAL FAN",
          text: pickRand(fanTexts), likes: 620 + save.hype * 16, acted: false, reply: ""
        });
      }
    } else {
      // Loss reaction: Rival taunt + Coach rally (free camp/buff!)
      newPosts.push({
        id: "pf_l_" + ts, kind: "rival", isRival: true, author: makeHandle(oName), badge: "RIVAL",
        text: pickRand([
          "TOLD EVERYBODY " + fName + " WAS ALL SOCIAL MEDIA HYPE! RUN IT BACK IF YOU WANT ANOTHER LESSON!",
          "TOO EASY! " + fName + " BELONGS IN THE PRELIMS. NEXT TIME BRING A HELMET!"
        ]),
        likes: 520, acted: false, reply: ""
      });
      newPosts.push({
        id: "pf_c_" + ts, kind: "coach", isRival: false, author: "@COACH_TERRY", badge: "COACH",
        text: "SHAKE IT OFF " + fName + "! CHAMPIONS BOUNCE BACK. STUDY THE TAPE OR TAKE AN EXTRA CAMP SESSION ON ME!",
        likes: 230, acted: false, reply: ""
      });
    }
    // Keep only the fresh current fight-week posts (drop stale posts from previous fights!)
    save.socialPosts = newPosts;
    activeFeedSubTab = "pending";
  }

  function getPostActionButtons(p, save) {
    var kind = inferPostKind(p);
    var koBet = calcSocialCash(save, 0.35);
    var interviewCash = calcSocialCash(save, 0.18);
    var merchCash = calcSocialCash(save, 0.16);
    var sponsorCash = p.offerCash || calcSocialCash(save, 0.28);

    if (kind === "rival") {
      return [
        { act: "rival_fire", cls: "bsb-btn",          label: "FIRE BACK (+20% PURSE & +14 HYPE)" },
        { act: "rival_cool", cls: "bsb-btn blue-btn", label: "ICE COLD (+1 CHIN & +6 HP)" },
        { act: "rival_bet",  cls: "bsb-btn gold-btn", label: "KO SIDE BET (+" + fmtMoney(koBet) + " IF KO)" }
      ];
    }
    if (kind === "media") {
      return [
        { act: "media_interview", cls: "bsb-btn blue-btn", label: "DO INTERVIEW (+" + fmtMoney(interviewCash) + ")" },
        { act: "media_mystic",    cls: "bsb-btn",          label: "CALL R1 KO (+50% PURSE IF R1!)" },
        { act: "media_team",      cls: "bsb-btn gold-btn", label: "SHOUT OUT GYM (+1 FREE CAMP)" }
      ];
    }
    if (kind === "sponsor") {
      return [
        { act: "sponsor_accept", cls: "bsb-btn gold-btn", label: "ACCEPT DEAL (+" + fmtMoney(sponsorCash) + ")" },
        { act: "sponsor_neg",    cls: "bsb-btn",          label: "NEGOTIATE 2X (65% CHANCE)" }
      ];
    }
    if (kind === "coach") {
      return [
        { act: "coach_film", cls: "bsb-btn gold-btn", label: "STUDY TAPE (+8% PWR & KICK)" },
        { act: "coach_camp", cls: "bsb-btn blue-btn", label: "EXTRA ROUNDS (+1 FREE CAMP)" }
      ];
    }
    // fan / viral clip
    return [
      { act: "fan_repost", cls: "bsb-btn blue-btn", label: "REPOST (+12% PURSE & +10 HYPE)" },
      { act: "fan_merch",  cls: "bsb-btn gold-btn", label: "DROP MERCH (+" + fmtMoney(merchCash) + ")" }
    ];
  }

  var activeFeedSubTab = "pending"; // "pending" | "answered"

  function renderFeedTab(slot, root, save) {
    seedInitialSocialFeed(save);
    var buffs = ensureSocialBuffs(save);
    var bout = getCurrentBout(save);
    var canPost = save.socialPostUsedFor !== save.boutIndex;

    var allPosts = Array.isArray(save.socialPosts) ? save.socialPosts : [];
    var pendingPosts = allPosts.filter(function (p) { return !p.acted; });
    var answeredPosts = allPosts.filter(function (p) { return !!p.acted; });
    var shownPosts = (activeFeedSubTab === "answered") ? answeredPosts : pendingPosts;

    // Summarize active stacked CageGram fight-week buffs so the player sees the real payoff!
    var buffTags = [];
    if (buffs.purseBonusPct > 0) buffTags.push("+" + buffs.purseBonusPct + "% PURSE");
    if (buffs.powerBonus > 0)    buffTags.push("+" + Math.round(buffs.powerBonus * 100) + "% PWR");
    if (buffs.kickBonus > 0)     buffTags.push("+" + Math.round(buffs.kickBonus * 100) + "% KICK");
    if (buffs.hpBonus > 0)       buffTags.push("+" + buffs.hpBonus + " HP");
    if (buffs.chinBonus > 0)     buffTags.push("+" + buffs.chinBonus + " CHIN");
    if (buffs.koBounty > 0)      buffTags.push("+" + fmtMoney(buffs.koBounty) + " KO BET");
    if (buffs.r1MysticBonus)     buffTags.push("R1 MYSTIC +50%!");

    var activeBuffsHtml = buffTags.length
      ? '<div class="social-reply-box" style="margin-bottom:6px;border-color:#4ade80;">' +
          pxSpan("ACTIVE FIGHT WEEK BUFFS: " + buffTags.join("  |  "), "80", 0.44, "#4ade80", 720, "left") +
        '</div>'
      : '';

    var postsHtml = shownPosts.length ? shownPosts.map(function (p) {
      var kind = inferPostKind(p);
      var isOwnPost = p.author === makeHandle(save.fighterName);
      var badgeCol = kind === "rival" ? "#ff6b81"
                   : kind === "sponsor" ? "#4ade80"
                   : kind === "coach" ? "#ffc92b"
                   : kind === "media" ? "#38bdf8" : "#c084fc";
      var avaHtml = "";
      if (isOwnPost) {
        avaHtml = '<img class="px-img cg-ava" src="' + getPortraitForId(true, save.fighterId) + '" alt="">';
      } else if (kind === "rival") {
        avaHtml = '<img class="px-img cg-ava rival" src="' + getPortraitForId(false, bout.oppId) + '" alt="">';
      } else {
        var iconTxt = kind === "media" ? "TV" : (kind === "sponsor" ? "$" : (kind === "coach" ? "C" : "★"));
        avaHtml = '<span class="cg-ava-badge" style="border-color:' + badgeCol + ';color:' + badgeCol + ';">' + iconTxt + '</span>';
      }
      var verifiedHtml = (kind === "media" || kind === "sponsor" || isOwnPost || kind === "rival" || kind === "coach")
        ? '<span class="cg-verified ' + ((kind === "media" || kind === "sponsor" || save.doubleChamp && isOwnPost) ? 'gold' : 'blue') + '" title="Verified">&#10003;</span>'
        : '';
      var replyHtml = p.reply
        ? '<div class="social-reply-box">' + pxSpan(p.reply, "80", 0.44, "#ffea52", 680, "left") + '</div>'
        : '';
      var btns = getPostActionButtons(p, save);
      var actionsHtml = p.acted
        ? pxSpan("COMPLETED  -  " + p.likes + " LIKES", "80", 0.42, "#4ade80")
        : '<div class="social-post-actions">' +
            btns.map(function (bt) {
              return '<button type="button" class="' + bt.cls + '" data-sact="' + bt.act + '" data-sid="' + p.id + '" style="min-height:30px;padding:4px 9px;">' +
                pxSpan(bt.label, "80", 0.40) +
              '</button>';
            }).join("") +
          '</div>';
      return '<div class="social-post-card' + (kind === "rival" ? ' rival-post' : '') + '">' +
        '<div class="social-post-head">' +
          '<div class="cg-author-wrap">' + avaHtml + pxSpan(p.author, "80", 0.48, badgeCol) + verifiedHtml + pxSpan("[" + p.badge + "]", "80", 0.38, "#9eb7de") + '</div>' +
          pxSpan(p.likes + " LIKES", "80", 0.40, "#9eb7de") +
        '</div>' +
        pxSpan(p.text, "80", 0.46, "#ffffff", 700, "left") +
        replyHtml +
        actionsHtml +
      '</div>';
    }).join("") : (
      '<div class="social-post-card" style="text-align:center;padding:18px 12px;">' +
        pxSpan(
          activeFeedSubTab === "answered"
            ? "NO ANSWERED POSTS YET THIS FIGHT WEEK. REPLY TO POSTS IN NEEDS REPLY!"
            : "ALL CAUGHT UP! YOU RESPONDED TO EVERY POST THIS FIGHT WEEK.",
          "80", 0.44, "#9eb7de", 660, "center"
        ) +
      '</div>'
    );

    var feedSubTabsHtml =
      '<div class="career-feed-subtabs">' +
        '<button type="button" class="bsb-btn ' + (activeFeedSubTab === "pending" ? "gold-btn" : "blue-btn") + ' cf-subtab-btn" data-ftab="pending">' +
          pxSpan("NEEDS REPLY (" + pendingPosts.length + ")", "80", 0.42) +
        '</button>' +
        '<button type="button" class="bsb-btn ' + (activeFeedSubTab === "answered" ? "gold-btn" : "blue-btn") + ' cf-subtab-btn" data-ftab="answered">' +
          pxSpan("RECENT ANSWERED (" + answeredPosts.length + ")", "80", 0.42) +
        '</button>' +
      '</div>';

    var weeklyMerch = calcSocialCash(save, 0.22);
    var postBarHtml = canPost
      ? '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '<button id="cf-post-callout" class="bsb-btn" type="button" style="min-height:30px;padding:4px 9px;">' + pxSpan("CALL OUT (+15% PURSE)", "80", 0.40) + '</button>' +
          '<button id="cf-post-gym" class="bsb-btn blue-btn" type="button" style="min-height:30px;padding:4px 9px;">' + pxSpan("GYM CLIP (+1 CAMP)", "80", 0.40) + '</button>' +
          '<button id="cf-post-merch" class="bsb-btn gold-btn" type="button" style="min-height:30px;padding:4px 9px;">' + pxSpan("MERCH (+" + fmtMoney(weeklyMerch) + ")", "80", 0.40) + '</button>' +
        '</div>'
      : pxSpan("WEEKLY POST USED", "80", 0.42, "#9eb7de");

    slot.innerHTML =
      '<div class="career-feed-wrap">' +
        '<div class="career-feed-top">' +
          pxSpan("CAGEGRAM - EARN CASH, FREE CAMPS & FIGHT BUFFS!", "80", 0.46, "#ffea52") +
          postBarHtml +
        '</div>' +
        feedSubTabsHtml +
        activeBuffsHtml +
        '<div class="career-feed-list">' + postsHtml + '</div>' +
      '</div>';

    slot.querySelectorAll(".cf-subtab-btn[data-ftab]").forEach(function (tb) {
      tb.onclick = function () {
        playCareerClick();
        activeFeedSubTab = tb.getAttribute("data-ftab") || "pending";
        renderCareerHub(root, save);
      };
    });

    // Wire 3 distinct weekly post buttons!
    var btnCallout = document.getElementById("cf-post-callout");
    if (btnCallout) {
      btnCallout.onclick = function () {
        save.socialPostUsedFor = save.boutIndex;
        save.hype += 12;
        save.showman = (save.showman || 0) + 6;
        buffs.purseBonusPct = Math.min(80, (buffs.purseBonusPct || 0) + 15);
        var myCall = pickRand([
          "HEY " + makeHandle(bout.oppName) + " — DONT PULL OUT THIS WEEK! IM HUNTING YOUR CHIN!",
          makeHandle(bout.oppName) + " HAS BEEN DUCKING REAL STRIKERS ALL YEAR. NO MORE HIDING!",
          "JUST WATCHED " + makeHandle(bout.oppName) + "'S HIGHLIGHTS. SHORTEST VIDEO ON THE INTERNET!",
          "BET THE HOUSE ON ME THIS WEEKEND. " + makeHandle(bout.oppName) + " IS GETTING FOLDED!"
        ]);
        var oppRep = pickRand([
          makeHandle(bout.oppName) + " REPLIED: KEEP TALKING! YOU WONT MAKE IT PAST ROUND 2!",
          makeHandle(bout.oppName) + " REPLIED: BOLD WORDS FOR SOMEBODY ABOUT TO WAKE UP LOOKING AT THE LIGHTS!",
          makeHandle(bout.oppName) + " REPLIED: SEE YOU AT WEIGH-INS. BRING THAT SAME ENERGY!"
        ]);
        save.socialPosts.unshift({
          id: "me_" + Date.now(), kind: "rival", isRival: false, author: makeHandle(save.fighterName), badge: "YOUR CALLOUT",
          text: myCall, likes: 380 + save.hype * 9, acted: true,
          reply: oppRep + "  (+12 HYPE, +15% NEXT PURSE!)"
        });
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    }

    var btnGym = document.getElementById("cf-post-gym");
    if (btnGym) {
      btnGym.onclick = function () {
        save.socialPostUsedFor = save.boutIndex;
        save.hype += 6;
        save.respect = (save.respect || 0) + 5;
        save.campSessionsLeft = (save.campSessionsLeft || 0) + 1;
        buffs.powerBonus = Math.min(0.24, (buffs.powerBonus || 0) + 0.05);
        var gymTxt = pickRand([
          "5AM PAD WORK DONE. HEAD KICKS SOUNDING LIKE BASEBALL BATS TODAY!",
          "NO TRASH TALK, JUST SWEAT. 10 HARD ROUNDS IN THE BANK FOR " + bout.oppName + "!",
          "SPARRING PARTNERS BEGGING FOR THE BELL. BEST CAMP OF MY LIFE!"
        ]);
        save.socialPosts.unshift({
          id: "me_" + Date.now(), kind: "coach", isRival: false, author: makeHandle(save.fighterName), badge: "TRAINING CLIP",
          text: gymTxt, likes: 290 + save.hype * 6, acted: true,
          reply: "@COACH_TERRY REPLIED: LOCKED IN! (+1 FREE CAMP SESSION, +5% NEXT FIGHT POWER!)"
        });
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    }

    var btnMerch = document.getElementById("cf-post-merch");
    if (btnMerch) {
      btnMerch.onclick = function () {
        save.socialPostUsedFor = save.boutIndex;
        save.cash += weeklyMerch;
        save.totalEarnings = (save.totalEarnings || 0) + weeklyMerch;
        save.hype += 5;
        var merchTxt = pickRand([
          "LIMITED FIGHT WEEK HOODIES JUST DROPPED!! SOLD OUT IN 10 MINUTES!",
          "SIGNED GLOVES & WALKOUT TEES LIVE NOW! SHOUTOUT TO THE REAL ONES!",
          "NEW " + save.fighterName + " KNOCKOUT COLLECTION OUT NOW — LINK IN BIO!"
        ]);
        save.socialPosts.unshift({
          id: "me_" + Date.now(), kind: "fan", isRival: false, author: makeHandle(save.fighterName), badge: "MERCH DROP",
          text: merchTxt, likes: 410 + save.hype * 8, acted: true,
          reply: "MERCH SOLD OUT! YOU BANKED +" + fmtMoney(weeklyMerch) + " CASH!"
        });
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    }

    // Wire context-specific post interactions with REAL rewards!
    slot.querySelectorAll("[data-sact]").forEach(function (b) {
      b.onclick = function () {
        var act = b.getAttribute("data-sact");
        var sid = b.getAttribute("data-sid");
        var post = (save.socialPosts || []).find(function (x) { return x.id === sid; });
        if (!post || post.acted) return;
        post.acted = true;

        if (act === "rival_fire") {
          post.likes += 95;
          save.hype += 14;
          save.showman = (save.showman || 0) + 7;
          buffs.purseBonusPct = Math.min(80, (buffs.purseBonusPct || 0) + 20);
          escalateRivalry(save, bout.oppId, 2, "CAGEGRAM BEEF");
          var fireLines = [
            "KEEP THAT ENERGY WHEN THE CAGE DOOR LOCKS! YOU ONLY WIN ON TWITTER!",
            "IM ABOUT TO TURN YOUR HIGHLIGHT REEL INTO A CAUTIONARY TALE!",
            "TALK IS CHEAP — GOOD THING PPV BUYS ARENT! THANKS FOR THE PROMO!"
          ];
          post.reply = makeHandle(save.fighterName) + ": " + pickRand(fireLines) + "  (GRUDGE MATCH SPARKED! +20% PURSE, +14 HYPE!)";
        } else if (act === "rival_cool") {
          post.likes += 52;
          save.hype += 8;
          save.respect = (save.respect || 0) + 6;
          buffs.chinBonus = Math.min(3, (buffs.chinBonus || 0) + 1);
          buffs.hpBonus = Math.min(18, (buffs.hpBonus || 0) + 6);
          post.reply = makeHandle(save.fighterName) + ": " + pickRand([
            "SEEN IT ALL BEFORE. SEE YOU SATURDAY.",
            "LOUDEST GUY IN THE ROOM IS ALWAYS THE FIRST ONE SLEEPING.",
            "NO EMOTION. JUST BUSINESS."
          ]) + "  (+1 CHIN & +6 HP NEXT FIGHT!)";
        } else if (act === "rival_bet") {
          var betAmt = calcSocialCash(save, 0.35);
          post.likes += 140;
          save.hype += 10;
          save.showman = (save.showman || 0) + 5;
          buffs.koBounty = (buffs.koBounty || 0) + betAmt;
          post.reply = "KO SIDE BET LOCKED! FINISH " + bout.oppName + " BY KNOCKOUT TO COLLECT +" + fmtMoney(betAmt) + "!";
        } else if (act === "media_interview") {
          var check = calcSocialCash(save, 0.18);
          post.likes += 85;
          save.cash += check;
          save.totalEarnings = (save.totalEarnings || 0) + check;
          save.hype += 10;
          post.reply = "GREAT INTERVIEW ON " + post.author + "! APPEARANCE CHECK: +" + fmtMoney(check) + " & +10 HYPE!";
        } else if (act === "media_mystic") {
          post.likes += 160;
          save.hype += 12;
          save.showman = (save.showman || 0) + 8;
          buffs.r1MysticBonus = true;
          post.reply = makeHandle(save.fighterName) + ": IM CALLING MY SHOT LIVE — ROUND 1 KO! (+50% PURSE IF YOU FINISH IN RD 1!)";
        } else if (act === "media_team") {
          post.likes += 64;
          save.hype += 6;
          save.respect = (save.respect || 0) + 7;
          save.campActionsLeft = (save.campActionsLeft || 0) + 1;
          post.reply = "TEAM MORALE MAXED! COACH TERRY GAVE YOU +1 FREE TRAINING CAMP SESSION!";
        } else if (act === "sponsor_accept") {
          var payout = post.offerCash || calcSocialCash(save, 0.28);
          post.likes += 45;
          save.cash += payout;
          save.totalEarnings = (save.totalEarnings || 0) + payout;
          save.hype += 4;
          post.reply = "CONTRACT SIGNED WITH " + post.author + "! +" + fmtMoney(payout) + " DEPOSITED!";
        } else if (act === "sponsor_neg") {
          var baseOffer = post.offerCash || calcSocialCash(save, 0.28);
          var chance = Math.min(0.82, 0.60 + (save.showman || 0) * 0.004 + (save.hype || 0) * 0.001);
          if (Math.random() < chance) {
            var doubled = baseOffer * 2;
            post.likes += 110;
            save.cash += doubled;
            save.totalEarnings = (save.totalEarnings || 0) + doubled;
            save.hype += 8;
            post.reply = "MASTER NEGOTIATOR! " + post.author + " DOUBLED THE DEAL -> +" + fmtMoney(doubled) + " CASH!";
          } else {
            post.reply = post.author + " WALKED AWAY FROM THE TABLE! NO DEAL THIS WEEK.";
          }
        } else if (act === "coach_film") {
          post.likes += 40;
          save.respect = (save.respect || 0) + 4;
          buffs.powerBonus = Math.min(0.24, (buffs.powerBonus || 0) + 0.08);
          buffs.kickBonus = Math.min(0.24, (buffs.kickBonus || 0) + 0.08);
          post.reply = "SPOTTED A HUGE OPENING IN " + bout.oppName + "'S GUARD! (+8% POWER & +8% KICK NEXT FIGHT!)";
        } else if (act === "coach_camp") {
          post.likes += 45;
          save.respect = (save.respect || 0) + 4;
          save.campActionsLeft = (save.campActionsLeft || 0) + 1;
          post.reply = "PUT IN EXTRA ROUNDS! GAINED +1 FREE TRAINING CAMP SESSION!";
        } else if (act === "fan_repost") {
          post.likes += 180;
          save.hype += 10;
          buffs.purseBonusPct = Math.min(80, (buffs.purseBonusPct || 0) + 12);
          post.reply = "CLIP WENT VIRAL! (+12% NEXT FIGHT PPV PURSE & +10 HYPE!)";
        } else if (act === "fan_merch") {
          var mCash = calcSocialCash(save, 0.16);
          post.likes += 75;
          save.cash += mCash;
          save.totalEarnings = (save.totalEarnings || 0) + mCash;
          save.respect = (save.respect || 0) + 5;
          post.reply = "FANS LOVED THE SIGNED MERCH! +" + fmtMoney(mCash) + " CASH & +5 RESPECT!";
        }
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    });
  }

  function hydrate(root) {
    if (typeof window.hydratePixelTexts === "function") {
      window.hydratePixelTexts(root);
    }
  }

  // Native Arcade Audio Juice for Career Hub interactions, Camp upgrades & Payouts!
  function playCareerClick() {
    try {
      var HX = window.__SB_HX__;
      var Script = HX && HX["com.stencyl.behavior.Script"];
      if (Script) Script.playSound(Script.getSound(214));
    } catch (e) {}
  }

  function playCareerCash() {
    try {
      var HX = window.__SB_HX__;
      var Script = HX && HX["com.stencyl.behavior.Script"];
      if (Script) Script.playSound(Script.getSound(217));
    } catch (e) {}
  }

  // ==================== DOM & UI CONTROLLER ====================
  var overlay = null;
  var activeSubTab = "fight";
  var activeTrophyFilter = "all"; // all | unlocked | locked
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
      ensureFightWeekTwist(currentSave);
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
        pxSpan(b.name, "80", 0.56, active ? "#ffea52" : "#ffffff") +
        pxSpan(b.desc, "80", 0.44, active ? "#4ade80" : "#9eb7de") +
      '</button>';
    }).join("");

    root.innerHTML =
      '<div class="bsb-screen career-screen career-arcade-shell">' +
        '<div class="career-arcade-topbar">' +
          '<div class="set-title-group">' +
            pxSpan("STORY MODE", "80", 2.0, "#ffffff") +
            '<div class="set-title-accent"></div>' +
          '</div>' +
          '<div style="display:flex;gap:10px;align-items:center;">' +
            '<button id="cr-tut-btn" class="bsb-btn blue-btn" type="button" style="min-height:38px;padding:7px 16px;">' + pxSpan("TUTORIAL", "80", 0.85, "#ff2442") + '</button>' +
            '<button id="cr-exit-btn" class="bsb-btn blue-btn" type="button" style="min-height:38px;padding:7px 18px;">' + pxSpan("BACK", "80", 0.95, "#ff2442") + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="career-new-grid">' +
          '<div class="bsb-panel career-new-left">' +
            pxSpan("SELECT FIGHTER", "80", 1.05, "#ffee00") +
            '<div class="career-portrait-pick">' +
              '<button id="cr-prev-f" class="bsb-arrow-btn left" type="button"><img class="px-img" src="./assets/UI/ui_arrow_left.png" alt="Prev"></button>' +
              '<div class="bsb-portrait-frame" style="height:108px;width:108px;"><img class="px-img" src="' + pUrl + '" alt=""></div>' +
              '<button id="cr-next-f" class="bsb-arrow-btn right" type="button"><img class="px-img" src="./assets/UI/ui_arrow_left.png" alt="Next"></button>' +
            '</div>' +
            '<div class="career-clean-sub">' + (creatorP1Idx + 1) + ' / ' + roster.length + ' &mdash; ' + escAttr(f.name) + '</div>' +
            '<input id="cr-custom-name" class="career-name-input" type="text" maxlength="20" value="' + escAttr(f.name) + '" placeholder="FIGHTER NAME" />' +
            '<button id="cr-caf-btn" class="bsb-btn blue-btn" type="button" style="min-height:36px;padding:6px 16px;margin-top:6px;">' + pxSpan("+ CREATE CUSTOM FIGHTER", "80", 0.72, "#ffee00") + '</button>' +
          '</div>' +
          '<div class="bsb-panel career-new-right">' +
            pxSpan("FIGHTING BACKGROUND", "80", 1.05, "#ffee00") +
            '<div class="career-bg-list">' + bgButtonsHtml + '</div>' +
            '<div class="career-clean-blurb">6-Act, 18-Bout Story Campaign &bull; 8 Trainable Stats &bull; Fight Week Twists &bull; 40 Trophies &amp; Post-Game Sandbox</div>' +
          '</div>' +
        '</div>' +
        '<div class="bsb-footer">' +
          '<button id="cr-start-btn" class="bsb-btn gold-btn" type="button" style="min-height:52px;padding:10px 36px;">' + pxSpan("BEGIN CAREER", "80", 1.45, "#ffffff") + '</button>' +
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
    var cafBtn = document.getElementById("cr-caf-btn");
    if (cafBtn) {
      cafBtn.onclick = function () {
        if (window.CAFEngine && typeof window.CAFEngine.openStudio === "function") {
          window.CAFEngine.openStudio({
            onSave: function (savedCaf) {
              var freshRoster = window.__P1_ROSTER__ || [];
              var foundIdx = freshRoster.findIndex(function (x) { return Number(x.id) === Number(savedCaf.id); });
              if (foundIdx >= 0) creatorP1Idx = foundIdx;
              renderNewCareerScreen(root);
            }
          });
        }
      };
    }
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
    ensureFightWeekTwist(save);
    ensureLivingRankings(save);
    var bout = getCurrentBout(save);
    var act = getActInfo(bout.act);
    var sponsor = getSponsor(save.hype);
    var persona = getPersonaLabel(save);
    var p1Url = getPortraitForId(true, save.fighterId);
    var p2Url = getPortraitForId(false, bout.oppId);
    var venueObj = (window.__VENUES__ || []).find(function (v) { return v.id === bout.venue; }) || { name: bout.venue.toUpperCase(), img: "./assets/venues/venue_streetbeefs.png" };
    var hubBg = (activeSubTab === "camp") ? "story_gym" : (activeSubTab === "trophies" || activeSubTab === "ranks" ? "story_belt" : "story_locker");
    var isPostGame = save.boutIndex >= STORY_BOUTS.length;
    var recStr = save.wins + "-" + save.losses + (save.draws ? "-" + save.draws : "") + " (" + save.kos + " KO)";
    var isCafFighter = Number(save.fighterId) >= 901;
    var hasWorldBelt = !!(save.boutIndex >= 13 || (save.trophies && save.trophies.indexOf("world_champ") !== -1));
    var hasYardBelt = !!(save.trophies && save.trophies.indexOf("backyard_champ") !== -1);
    var beltBadgeHtml = "";
    if (save.doubleChamp) {
      beltBadgeHtml = '<span class="career-belt-emblem twin" title="Two-Division Undisputed Champion">&#127942;&#127942; 2X BELT</span>';
    } else if (hasWorldBelt) {
      beltBadgeHtml = '<span class="career-belt-emblem gold" title="Undisputed World Champion">&#127942; CHAMP</span>';
    } else if (hasYardBelt) {
      beltBadgeHtml = '<span class="career-belt-emblem yard" title="Streetbeefs Backyard Champion">&#127942; YARD BELT</span>';
    }

    seedInitialSocialFeed(save);
    var pendingFeedCount = (save.socialPosts || []).filter(function (p) { return !p.acted; }).length;
    var freeCampCount = (!save.gauntlet && (save.campActionsLeft || 0) > 0) ? save.campActionsLeft : 0;

    var cornerPills = [];
    if (freeCampCount > 0 && activeSubTab !== "camp") {
      cornerPills.push(
        '<button type="button" class="career-corner-pill camp" data-jump-tab="camp">' +
          '<span class="ccp-dot"></span>' +
          pxSpan(freeCampCount + " FREE CAMP" + (freeCampCount > 1 ? "S" : "") + " READY!", "80", 0.38, "#4ade80") +
        '</button>'
      );
    }
    if (pendingFeedCount > 0 && activeSubTab !== "feed") {
      cornerPills.push(
        '<button type="button" class="career-corner-pill feed" data-jump-tab="feed">' +
          '<span class="ccp-dot"></span>' +
          pxSpan(pendingFeedCount + " NEW CAGEGRAM POST" + (pendingFeedCount > 1 ? "S" : "") + "!", "80", 0.38, "#ffea52") +
        '</button>'
      );
    }
    var cornerNotifHtml = cornerPills.length
      ? '<div class="career-corner-notifs">' + cornerPills.join("") + '</div>'
      : '';

    function magmaTabBtn(tabKey, label, badgeCount, badgeCls) {
      var isAct = (activeSubTab === tabKey);
      return '<button class="career-magma-tab career-tab-btn' + (isAct ? ' active' : '') + '" data-ctab="' + tabKey + '" type="button">' +
        '<span class="cm-bg" aria-hidden="true"></span>' +
        '<span class="cm-inner">' +
          '<span class="cm-pill">' + pxSpan(label, "80", 1.25, isAct ? "#000000" : "#ffffff") + '</span>' +
          (badgeCount > 0 ? '<span class="career-notif-dot ' + badgeCls + '">' + badgeCount + '</span>' : '') +
        '</span>' +
      '</button>';
    }

    root.innerHTML =
      '<div class="bsb-screen career-screen career-arcade-shell">' +
        '<div class="career-arcade-topbar">' +
          '<div class="career-hud-id">' +
            '<img class="px-img career-mini-ava" src="' + p1Url + '" alt="">' +
            '<div style="min-width:0;">' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
                '<span class="career-hud-name">' + escAttr(save.fighterName) + '</span>' +
                '<span class="career-act-pill" style="background:' + act.color + ';color:#000;font-weight:800;font-size:12px;padding:3px 9px;">' + escAttr(act.badge) + '</span>' +
                beltBadgeHtml +
                (isCafFighter ? '<button id="ch-edit-caf" type="button" class="bsb-btn blue-btn" style="padding:3px 10px;min-height:26px;">' + pxSpan("EDIT LOOK", "80", 0.62, "#ffee00") + '</button>' : '') +
              '</div>' +
              '<div class="career-hud-stats-clean">' +
                '<span>REC <b>' + escAttr(recStr) + '</b></span>' +
                '<span style="color:#4ade80;"><b>' + escAttr(fmtMoney(save.cash)) + '</b></span>' +
                '<span style="color:#ffee00;">HYPE <b>' + save.hype + '</b></span>' +
                '<span style="color:' + persona.color + ';"><b>' + escAttr(persona.name) + '</b></span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<button id="ch-menu-btn" class="bsb-btn blue-btn" type="button" style="min-height:40px;padding:7px 20px;">' + pxSpan("BACK", "80", 1.0, "#ff2442") + '</button>' +
        '</div>' +
        '<div class="career-arcade-main">' +
          '<nav class="career-magma-nav" aria-label="Career Navigation">' +
            magmaTabBtn("fight", isPostGame ? "SANDBOX" : "FIGHT", 0, "") +
            magmaTabBtn("camp", "CAMP", freeCampCount, "camp") +
            magmaTabBtn("ranks", "RANKS", 0, "") +
            magmaTabBtn("feed", "FEED", pendingFeedCount, "feed") +
            magmaTabBtn("trophies", "TROPHIES", 0, "") +
          '</nav>' +
          '<div class="career-stage-frame">' +
            '<div class="career-body" id="career-body-slot"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    root.querySelectorAll(".career-tab-btn[data-ctab]").forEach(function (b) {
      b.onclick = function () {
        playCareerClick();
        activeSubTab = b.getAttribute("data-ctab");
        renderCareerHub(root, save);
      };
    });
    root.querySelectorAll(".career-corner-pill[data-jump-tab]").forEach(function (p) {
      p.onclick = function () {
        playCareerClick();
        activeSubTab = p.getAttribute("data-jump-tab");
        if (activeSubTab === "feed") activeFeedSubTab = "pending";
        renderCareerHub(root, save);
      };
    });
    document.getElementById("ch-menu-btn").onclick = function () { playCareerClick(); window.closeCareerMode(); };
    var editCafBtn = document.getElementById("ch-edit-caf");
    if (editCafBtn) {
      editCafBtn.onclick = function () {
        if (window.CAFEngine && typeof window.CAFEngine.openStudio === "function") {
          window.CAFEngine.openStudio({
            editId: save.fighterId,
            onSave: function (updated) {
              save.fighterName = updated.name || save.fighterName;
              writeSave(save);
              renderCareerHub(root, save);
            }
          });
        }
      };
    }

    var slot = document.getElementById("career-body-slot");
    if (activeSubTab === "fight") {
      renderFightCardTab(slot, root, save, bout, act, sponsor, p1Url, p2Url, venueObj, isPostGame);
    } else if (activeSubTab === "camp") {
      renderCampTab(slot, root, save);
    } else if (activeSubTab === "ranks") {
      renderRankingsTab(slot, root, save);
    } else if (activeSubTab === "feed") {
      renderFeedTab(slot, root, save);
    } else {
      renderTrophiesTab(slot, root, save);
    }
    hydrate(root);
  }

  function renderFightCardTab(slot, root, save, bout, act, sponsor, p1Url, p2Url, venueObj, isPostGame) {
    var progressPct = Math.min(100, Math.round((Math.min(save.boutIndex, STORY_BOUTS.length) / STORY_BOUTS.length) * 100));
    var diffLbl = bout.diff === 1 ? "EASY AI" : (bout.diff === 2 ? "PRO AI" : "CHAMPION AI");
    var p1Meta = "PWR " + save.stats.power + "  KCK " + save.stats.kick + "  SPD " + save.stats.speed + "  HP " + (70 + save.stats.hp * 6);
    var p1ArchCard = (typeof window.getFighterArchetype === "function") ? window.getFighterArchetype(true, save.fighterId) : { name: "FIGHTER", color: "#38bdf8" };
    var p2ArchCard = (typeof window.getFighterArchetype === "function") ? window.getFighterArchetype(false, bout.oppId) : { name: "CONTENDER", color: "#ff6b81" };
    var boardCard = ensureLivingRankings(save);
    var pIdxCard = boardCard.findIndex(function (r) { return r.isPlayer; });
    var isChampCard = !!(save.boutIndex >= 13 || (save.trophies && save.trophies.indexOf("world_champ") !== -1));
    var p1RankTxt = isChampCard ? (save.doubleChamp ? "2C" : "C") : (pIdxCard >= 0 ? (pIdxCard === 0 ? "C" : "#" + pIdxCard) : "UR");
    var oppRkCard = getOpponentRankInfo(save, bout.oppId);
    var p2RankTxt = bout.isSuperfight ? "C" : (oppRkCard ? (oppRkCard.rank === "C" ? "C" : "#" + oppRkCard.rank) : (bout.isTitle ? "C" : "UR"));
    var p1RecCard = (save.wins || 0) + "-" + (save.losses || 0);
    var p2RecCard = oppRkCard ? oppRkCard.record : (bout.diff === 3 ? "18-2" : (bout.diff === 2 ? "11-3" : "5-2"));

    // Fight Week Twist interactive banner (if unresolved for current story bout!)
    var twistBannerHtml = "";
    if (!isPostGame && save.pendingTwist && !save.pendingTwist.resolved) {
      var twObj = FIGHT_WEEK_TWISTS.find(function (t) { return t.id === save.pendingTwist.id; });
      if (twObj) {
        twistBannerHtml =
          '<div class="career-twist-banner">' +
            pxSpan("* " + twObj.tag + " - RESOLVE BEFORE FIGHT NIGHT! *", "80", 0.44, "#ffea52") +
            '<button id="cf-twist-btn" class="bsb-btn gold-btn" type="button" style="min-height:28px;padding:4px 12px;">' + pxSpan("VIEW EVENT", "80", 0.46) + '</button>' +
          '</div>';
      }
    }

    // Post-Game Champion Sandbox Controls (Pick ANY Opponent, ANY Venue, 5 Contract Modes incl. Double-Champ Superfight!)
    var bottomPanelHtml = "";
    if (isPostGame && !save.gauntlet) {
      var venues = window.__VENUES__ || [];
      var eligibleOpps = getEligibleOpponents(save);
      var superUnlocked = (save.defenses || 0) >= 2 || !!save.doubleChamp;
      var modes = [
        { id: "defense",    label: "TITLE DEFENSE" },
        { id: "boss",       label: "BOSS 2X PURSE" },
        { id: "bounty",     label: "KO BOUNTY" },
        { id: "gauntlet",   label: "3-FIGHT GAUNTLET" },
        { id: "superfight", label: superUnlocked ? (save.doubleChamp ? "2-BELT DEFENSE" : "2-BELT SUPERFIGHT") : "2-BELT (2 DEF)", locked: !superUnlocked }
      ];
      bottomPanelHtml =
        '<div class="career-sandbox-controls">' +
          '<div class="csb-row">' +
            '<div class="csb-pills">' +
              modes.map(function (m) {
                var actM = (save.sandboxMode || "defense") === m.id;
                return '<button type="button" class="career-v-pill' + (actM ? ' active' : '') + (m.locked ? ' locked' : '') + '" data-sbmode="' + m.id + '" ' + (m.locked ? 'disabled title="Win 2 Title Defenses to unlock the Double-Champ Superfight!"' : '') + '>' +
                  pxSpan(m.label, "80", 0.38, actM ? "#000000" : (m.id === "superfight" && !m.locked ? "#ffea52" : "#dbe7ff")) +
                '</button>';
              }).join("") +
            '</div>' +
            '<div class="csb-pills">' +
              venues.map(function (v) {
                var actV = v.id === bout.venue;
                return '<button type="button" class="career-v-pill' + (actV ? ' active' : '') + '" data-vid="' + v.id + '">' +
                  pxSpan(v.name, "80", 0.38, actV ? "#000000" : "#9eb7de") +
                '</button>';
              }).join("") +
            '</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            pxSpan("PICK OPP:", "80", 0.40, "#ffea52") +
            '<div class="csb-opp-strip">' +
              eligibleOpps.map(function (o) {
                var actO = Number(o.id) === Number(bout.oppId);
                return '<button type="button" class="csb-opp-btn' + (actO ? ' active' : '') + '" data-sbopp="' + o.id + '" title="' + escAttr(o.name) + '">' +
                  '<img class="px-img" src="' + getPortraitForId(false, o.id) + '" alt="">' +
                '</button>';
              }).join("") +
            '</div>' +
            '<button id="cf-fight-btn" class="bsb-btn gold-btn" type="button" style="min-height:40px;padding:7px 18px;flex-shrink:0;">' +
              pxSpan((save.sandboxMode === "gauntlet") ? "START GAUNTLET!" : "FIGHT NIGHT!", "140", 0.19) +
            '</button>' +
          '</div>' +
        '</div>';
    } else {
      bottomPanelHtml =
        '<div class="cf-fn-dock">' +
          '<div class="cf-fn-venue-frame">' +
            '<div class="cf-fn-venue-card">' +
              '<img class="px-img" src="' + venueObj.img + '" alt="">' +
              '<div class="cf-fn-venue-bar">' + escAttr(venueObj.name) + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="cf-fn-purse">' +
            '<span style="color:#ffee00;font-weight:800;">' + escAttr(bout.title) + '</span>' +
            '<span style="color:#4ade80;">PURSE ' + escAttr(fmtMoney(bout.purse)) + ' + ' + escAttr(fmtMoney(sponsor.payout)) + ' &bull; ' + escAttr(sponsor.name) + '</span>' +
          '</div>' +
          '<button id="cf-fight-btn" class="bsb-btn gold-btn" type="button" style="min-height:50px;padding:10px 30px;">' +
            pxSpan(save.gauntlet ? ("NEXT FIGHT " + ((save.gauntlet.step || 0) + 1) + "/3") : "FIGHT", "80", 1.5, "#ffffff") +
          '</button>' +
        '</div>';
    }

    var rivalBarHtml = bout.isRival
      ? ('<div class="career-rival-banner">' +
           '<span class="cf-rival-txt">★ GRUDGE MATCH: +40% PURSE &amp; 2X HYPE &bull; RISK: ENRAGED FOE (+15% HP/DMG) &amp; -25 HYPE ON LOSS</span>' +
         '</div>')
      : ('<div class="career-rival-cta">' +
           '<span class="cf-rival-txt">SPARK RIVALRY? (+40% PURSE &amp; 2X HYPE vs ENRAGED FOE +15% HP/DMG)</span>' +
           '<button id="cf-spark-rival" type="button" class="bsb-btn blue-btn" style="padding:4px 12px;min-height:28px;">' + pxSpan("CALL OUT (-5 RESPECT)", "80", 0.58, "#ff5c72") + '</button>' +
         '</div>');

    slot.innerHTML =
      '<div class="career-fight-layout">' +
        twistBannerHtml +
        rivalBarHtml +
        '<div class="cf-faceoff-stage">' +
          '<div class="cf-fn-topbar">' +
            '<span class="cf-fn-act">' + escAttr(isPostGame ? ("CHAMPION SANDBOX • " + (save.defenses || 0) + " DEFENSES") : (act.title + " • BOUT " + (save.boutIndex + 1) + "/" + STORY_BOUTS.length)) + '</span>' +
            '<span class="cf-fn-cardtag">' + (bout.isTitle ? "★ CHAMPIONSHIP BOUT ★" : "MAIN CARD") + '</span>' +
          '</div>' +
          '<div class="cf-fn-fighters">' +
            '<div class="cf-fn-fwrap p1"><img id="cf-p1-faceoff" class="px-img" src="' + p1Url + '" alt=""></div>' +
            '<img class="cf-fn-vs px-img" src="./assets/UI/vs_badge.png" alt="VS">' +
            '<div class="cf-fn-fwrap p2"><img id="cf-p2-faceoff" class="px-img" src="' + p2Url + '" alt=""></div>' +
          '</div>' +
          '<div class="cf-fn-fade" aria-hidden="true"></div>' +
          '<div class="cf-fn-names">' +
            '<div class="cf-fn-plate p1">' +
              '<div class="cf-badges-row">' +
                '<span class="cf-rank-pill">' + p1RankTxt + '</span>' +
                '<span class="cf-rec-pill">' + p1RecCard + '</span>' +
                '<span class="cf-arch-pill" style="border-color:' + p1ArchCard.color + ';color:' + p1ArchCard.color + ';">' + p1ArchCard.short + '</span>' +
              '</div>' +
              '<div class="cf-fn-name">' + escAttr(save.fighterName) + '</div>' +
              '<div class="cf-fn-meta">' + escAttr(p1Meta) + '</div>' +
            '</div>' +
            '<div class="cf-fn-plate p2">' +
              '<div class="cf-badges-row" style="justify-content:flex-end;">' +
                '<span class="cf-rank-pill opp">' + p2RankTxt + '</span>' +
                '<span class="cf-rec-pill">' + p2RecCard + '</span>' +
                '<span class="cf-arch-pill" style="border-color:' + p2ArchCard.color + ';color:' + p2ArchCard.color + ';">' + p2ArchCard.short + '</span>' +
              '</div>' +
              '<div class="cf-fn-name">' + escAttr(bout.oppName) + '</div>' +
              '<div class="cf-fn-meta">HP ' + bout.oppHp + ' &bull; ' + diffLbl + '</div>' +
            '</div>' +
          '</div>' +
          bottomPanelHtml +
        '</div>' +
        '<div class="career-progress-bar">' +
          '<div class="cpb-top">' +
            '<span class="cf-prog-lbl">' + escAttr(isPostGame ? ("HALL OF FAME EARNINGS: " + fmtMoney(save.totalEarnings || save.cash)) : "STORY CAMPAIGN PROGRESS") + '</span>' +
            '<span class="cf-prog-val">' + progressPct + '% (' + Math.min(save.boutIndex, STORY_BOUTS.length) + '/' + STORY_BOUTS.length + ' BOUTS)</span>' +
          '</div>' +
          '<div class="cpb-track"><div class="cpb-fill" style="width:' + progressPct + '%;"></div></div>' +
        '</div>' +
      '</div>';

    // Render crisp Fight Now close-up face-off fighter sprites onto both sides (supports both roster & CAF!)
    (function () {
      var regF = (window.BSMMA_REGISTRY && window.BSMMA_REGISTRY.fighters) || [];
      var customs = (window.__CUSTOM_FIGHTERS__ && Array.isArray(window.__CUSTOM_FIGHTERS__.custom)) ? window.__CUSTOM_FIGHTERS__.custom : [];
      function findFaceOffFighter(id, isP1) {
        var n = Number(id);
        for (var ci = 0; ci < customs.length; ci++) {
          if (Number(customs[ci].id) === n && customs[ci].assets) {
            return { id: "caf_" + n, sprites: { player1: customs[ci].assets, player2: customs[ci].p2_assets || customs[ci].assets } };
          }
        }
        for (var i = 0; i < regF.length; i++) {
          if (isP1 ? regF[i].p1EngineId === n : regF[i].p2EngineId === n) return regF[i];
        }
        if (!isP1 && P2_TO_P1_ID[n]) {
          var mapped = P2_TO_P1_ID[n];
          for (var j = 0; j < regF.length; j++) {
            if (regF[j].p1EngineId === mapped) return regF[j];
          }
        }
        return regF.length ? regF[Math.abs(n) % regF.length] : null;
      }
      var f1 = findFaceOffFighter(save.fighterId, true);
      var f2 = findFaceOffFighter(bout.oppId, false);
      var p1Img = document.getElementById("cf-p1-faceoff");
      var p2Img = document.getElementById("cf-p2-faceoff");
      if (window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.renderFighterFaceOff === "function") {
        if (f1 && p1Img) window.BSMMA_RENDERER.renderFighterFaceOff(p1Img, f1, true);
        if (f2 && p2Img) window.BSMMA_RENDERER.renderFighterFaceOff(p2Img, f2, false);
      }
    })();

    var twistBtn = document.getElementById("cf-twist-btn");
    if (twistBtn) {
      twistBtn.onclick = function () { openFightWeekTwistModal(root, save, bout); };
    }
    var sparkBtn = document.getElementById("cf-spark-rival");
    if (sparkBtn) {
      sparkBtn.onclick = function () {
        escalateRivalry(save, bout.oppId, 2, "CAGEGRAM CALLOUT");
        save.hype = (save.hype || 0) + 8;
        save.showman = (save.showman || 0) + 6;
        save.respect = Math.max(0, (save.respect || 0) - 5);
        if (!Array.isArray(save.socialPosts)) save.socialPosts = [];
        save.socialPosts.unshift({
          id: "rival_spark_" + Date.now(),
          kind: "rival",
          isRival: true,
          author: makeHandle(bout.oppName),
          badge: "GRUDGE MATCH",
          text: "YOU JUST MADE IT PERSONAL, " + save.fighterName + "!! WHEN THAT CAGE LOCKS, IM TAKING YOUR HEAD OFF!",
          likes: 520 + (save.hype || 0) * 6,
          acted: false
        });
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    }

    slot.querySelectorAll("[data-vid]").forEach(function (btn) {
      btn.onclick = function () {
        save.champVenue = btn.getAttribute("data-vid");
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    });
    slot.querySelectorAll("[data-sbmode]").forEach(function (btn) {
      btn.onclick = function () {
        save.sandboxMode = btn.getAttribute("data-sbmode");
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    });
    slot.querySelectorAll("[data-sbopp]").forEach(function (btn) {
      btn.onclick = function () {
        save.sandboxOppId = Number(btn.getAttribute("data-sbopp"));
        if (typeof act === "string" && (act === "sponsor_accept" || act === "sponsor_neg" || act === "media_interview" || act === "fan_merch")) {
          playCareerCash();
        } else {
          playCareerClick();
        }
        writeSave(save);
        renderCareerHub(root, save);
      };
    });

    document.getElementById("cf-fight-btn").onclick = function () {
      // Force resolving any pending Fight Week Twist before stepping into the cage!
      if (!isPostGame && save.pendingTwist && !save.pendingTwist.resolved) {
        openFightWeekTwistModal(root, save, bout);
        return;
      }
      // If starting a fresh 3-Fight Ironman Gauntlet in Post-Game Sandbox, build 3 unique challengers!
      if (isPostGame && save.sandboxMode === "gauntlet" && !save.gauntlet) {
        var pool = getEligibleOpponents(save).map(function (o) { return o.id; });
        var gList = [bout.oppId];
        for (var gi = pool.length - 1; gi > 0 && gList.length < 3; gi--) {
          var rIdx = Math.floor(Math.random() * pool.length);
          var cand = pool[rIdx];
          if (gList.indexOf(cand) === -1) gList.push(cand);
        }
        while (gList.length < 3) gList.push(bout.oppId);
        save.gauntlet = { step: 0, opponents: gList, venue: save.champVenue || "whitehouse" };
        writeSave(save);
        bout = getCurrentBout(save);
      }
      activeBout = bout;
      if (bout.preScene && save.preCutsceneDoneFor !== save.boutIndex && !save.gauntlet) {
        renderStoryCutscene(root, save, bout.preScene, true, function (chosenEffect) {
          save.pendingChoice = Object.assign({}, save.pendingChoice || {}, chosenEffect || {});
          if (chosenEffect && chosenEffect.hype) save.hype += chosenEffect.hype;
          if (chosenEffect && chosenEffect.showman) save.showman = (save.showman || 0) + chosenEffect.showman;
          if (chosenEffect && chosenEffect.respect) save.respect = (save.respect || 0) + chosenEffect.respect;
          save.preCutsceneDoneFor = save.boutIndex;
          writeSave(save);
          launchStoryBout(save, bout);
        });
      } else {
        launchStoryBout(save, bout);
      }
    };
  }

  function openFightWeekTwistModal(root, save, bout) {
    var tw = FIGHT_WEEK_TWISTS.find(function (t) { return t.id === save.pendingTwist.id; });
    if (!tw) return;
    var scene = {
      bg: "story_press",
      speaker: tw.tag,
      speakerRole: "coach",
      text: tw.text,
      choices: [
        { label: tw.optA.label, effect: tw.optA },
        { label: tw.optB.label, effect: tw.optB }
      ]
    };
    activeBout = bout;
    renderStoryCutscene(root, save, scene, true, function (eff) {
      eff = eff || {};
      save.pendingTwist.resolved = true;
      if (eff.kind === "short_notice") {
        save.pendingTwist.acceptedShortNotice = true;
        var elig = getEligibleOpponents(save).filter(function (o) { return o.id !== bout.oppId; });
        var rep = elig.length ? elig[Math.floor(Math.random() * elig.length)].id : ((bout.oppId % 28) + 1);
        save.pendingTwist.replacementOppId = rep;
      }
      if (eff.cash) { save.cash += eff.cash; save.totalEarnings = (save.totalEarnings || 0) + eff.cash; }
      if (eff.hype) save.hype += eff.hype;
      if (eff.showman) save.showman = (save.showman || 0) + eff.showman;
      if (eff.respect) save.respect = (save.respect || 0) + eff.respect;
      if (eff.freeCamp) save.campActionsLeft += eff.freeCamp;
      if (eff.oppHpDelta) save.pendingTwist.oppHpDelta = eff.oppHpDelta;
      if (eff.tempPower || eff.tempKick || eff.tempHp || eff.tempChin || eff.koBounty) {
        save.pendingChoice = Object.assign({}, save.pendingChoice || {}, eff);
      }
      writeSave(save);
      renderCareerHub(root, save);
    });
  }

  // ---------- 3. EXPANDED 8-STAT TRAINING CAMP TAB ----------
  function renderCampTab(slot, root, save) {
    var hasDiscount = (save.respect || 0) >= 25 && (save.respect || 0) >= (save.showman || 0);
    var html = '<div class="career-camp-wrap">' +
      '<div class="career-camp-top">' +
        pxSpan("FREE CAMP: " + save.campActionsLeft + (hasDiscount ? "  -  MARTIAL ARTIST -15% DISCOUNT!" : "  (8 STATS - SCROLL TO VIEW ALL)"), "80", 0.44, "#dbe7ff") +
        pxSpan("BANK: " + fmtMoney(save.cash), "80", 0.50, "#4ade80") +
      '</div>' +
      '<div class="career-drills-grid">';

    DRILLS.forEach(function (d) {
      var lv = save.stats[d.key] || 1;
      var maxed = lv >= 10;
      var cost = upgradeCost(lv, save);
      var canFree = !maxed && save.campActionsLeft > 0;
      var canCash = !maxed && save.cash >= cost;
      var bars = "";
      for (var i = 1; i <= 10; i++) {
        bars += '<span class="drill-pip' + (i <= lv ? ' on' : '') + '" style="' + (i <= lv ? 'background:' + d.color + ';' : '') + '"></span>';
      }
      html +=
        '<div class="bsb-panel career-drill-card">' +
          '<div class="cdc-head">' +
            '<span class="cdc-badge" style="background:' + d.color + ';">' + pxSpan(d.icon, "80", 0.46, "#000000") + '</span>' +
            '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;">' +
              pxSpan(d.name, "80", 0.50, "#ffffff") +
              pxSpan(d.desc, "80", 0.37, "#9ab3d9") +
            '</div>' +
            pxSpan("LV " + lv + "/10", "80", 0.48, "#ffea52") +
          '</div>' +
          '<div class="drill-pips">' + bars + '</div>' +
          '<div class="cdc-actions">' +
            (maxed
              ? '<div class="cdc-max">' + pxSpan("MAX LEVEL MASTERED", "80", 0.50, "#4ade80") + '</div>'
              : '<button type="button" class="bsb-btn blue-btn cdc-btn" data-free="' + d.key + '" ' + (canFree ? '' : 'disabled') + '>' + pxSpan("FREE (+1)", "80", 0.48) + '</button>' +
                '<button type="button" class="bsb-btn gold-btn cdc-btn" data-buy="' + d.key + '" ' + (canCash ? '' : 'disabled') + '>' + pxSpan("BUY " + fmtMoney(cost), "80", 0.46) + '</button>') +
          '</div>' +
        '</div>';
    });

    html += '</div></div>';
    slot.innerHTML = html;

    function checkStatTrophies() {
      var maxedCount = 0;
      DRILLS.forEach(function (dr) { if ((save.stats[dr.key] || 1) >= 10) maxedCount++; });
      if (maxedCount >= 1 && save.trophies.indexOf("max_one_stat") === -1) save.trophies.push("max_one_stat");
      if (maxedCount >= 4 && save.trophies.indexOf("max_four_stats") === -1) save.trophies.push("max_four_stats");
      if (maxedCount >= DRILLS.length && save.trophies.indexOf("max_all_stats") === -1) save.trophies.push("max_all_stats");
    }

    slot.querySelectorAll("[data-free]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-free");
        if (save.campActionsLeft <= 0 || save.stats[k] >= 10) return;
        save.campActionsLeft--;
        save.stats[k]++;
        checkStatTrophies();
        playCareerCash();
        writeSave(save);
        renderCareerHub(root, save);
      };
    });
    slot.querySelectorAll("[data-buy]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-buy");
        var cost = upgradeCost(save.stats[k], save);
        if (save.cash < cost || save.stats[k] >= 10) return;
        save.cash -= cost;
        save.stats[k]++;
        checkStatTrophies();
        playCareerCash();
        writeSave(save);
        renderCareerHub(root, save);
      };
    });
  }

  // ---------- 3b. LIVING TOP-15 DIVISIONAL RANKINGS BOARD ----------
  function renderRankingsTab(slot, root, save) {
    var board = ensureLivingRankings(save);
    var bout = getCurrentBout(save);
    var rowsHtml = board.map(function (f, idx) {
      var rankLbl = idx === 0 ? "C" : ("#" + idx);
      var isYou = !!f.isPlayer;
      var isNextOpp = !isYou && Number(f.id) === Number(bout.oppId);
      var isRiv = !isYou && !!getRivalry(save, f.id);
      var pUrl = getPortraitForId(isYou, f.id);
      var deltaHtml = f.delta > 0
        ? '<span class="rk-delta up">+' + f.delta + '</span>'
        : (f.delta < 0 ? '<span class="rk-delta dn">' + f.delta + '</span>' : '<span class="rk-delta flat">-</span>');
      var tags = "";
      if (isYou) tags += '<span class="rk-tag you">' + (save.doubleChamp ? "2X CHAMP" : "YOU") + '</span>';
      if (isNextOpp) tags += '<span class="rk-tag next">NEXT BOUT</span>';
      if (isRiv) tags += '<span class="rk-tag rival">RIVAL</span>';
      var recStr = f.wins + "-" + f.losses + " (" + (f.kos || 0) + " KO)";
      return (
        '<div class="rk-row' + (idx === 0 ? ' rk-champ' : '') + (isYou ? ' rk-you' : '') + (isRiv ? ' rk-rival' : '') + '">' +
          '<div class="rk-pos">' + pxSpan(rankLbl, "80", idx === 0 ? 0.50 : 0.44, idx === 0 ? "#ffea52" : "#8cc2ff") + '</div>' +
          '<img class="px-img rk-ava" src="' + pUrl + '" alt="">' +
          '<div class="rk-name-col">' +
            '<div class="rk-name-line">' + pxSpan(f.name, "80", 0.44, isYou ? "#4ade80" : (idx === 0 ? "#ffea52" : "#ffffff")) + tags + '</div>' +
          '</div>' +
          '<div class="rk-rec">' + pxSpan(recStr, "80", 0.40, "#dbe7ff") + '</div>' +
          '<div class="rk-mov">' + deltaHtml + '</div>' +
        '</div>'
      );
    }).join("");

    var recent = (save.recentDivBouts && save.recentDivBouts.length)
      ? save.recentDivBouts.map(function (ln) {
          return '<div class="rk-news-item">' + pxSpan("• " + ln, "80", 0.36, "#9eb7de") + '</div>';
        }).join("")
      : '<div class="rk-news-item">' + pxSpan("AI CONTENDERS FIGHT EVERY WEEK AFTER YOUR BOUTS — CHECK BACK AFTER FIGHT NIGHT!", "80", 0.36, "#9eb7de") + '</div>';

    slot.innerHTML =
      '<div class="career-ranks-wrap">' +
        '<div class="career-ranks-top">' +
          pxSpan("LIVING TOP-15 DIVISIONAL RANKINGS (AI FIGHTS SIMULATED WEEKLY)", "80", 0.42, "#ffea52") +
          pxSpan(save.doubleChamp ? "STATUS: DOUBLE CHAMP (2 BELTS)" : ("RIVALS: " + Object.keys(save.rivals || {}).filter(function (k) { return save.rivals[k] && save.rivals[k].heat >= 2; }).length), "80", 0.40, "#38bdf8") +
        '</div>' +
        '<div class="career-ranks-list">' + rowsHtml + '</div>' +
        '<div class="career-ranks-news">' +
          '<div class="rk-news-head">' + pxSpan("RECENT DIVISIONAL RESULTS", "80", 0.38, "#ffea52") + '</div>' +
          '<div class="rk-news-grid">' + recent + '</div>' +
        '</div>' +
      '</div>';
  }

  // ---------- 4. 37 TROPHIES & LEGACY TAB ----------
  function renderTrophiesTab(slot, root, save) {
    var filtered = TROPHIES.filter(function (t) {
      var unlocked = save.trophies.indexOf(t.id) !== -1;
      if (activeTrophyFilter === "unlocked") return unlocked;
      if (activeTrophyFilter === "locked") return !unlocked;
      if (activeTrophyFilter === "story") return t.cat === "story";
      if (activeTrophyFilter === "combat") return t.cat === "combat";
      return true;
    });

    var cards = filtered.map(function (t) {
      var unlocked = save.trophies.indexOf(t.id) !== -1;
      var resolvedDesc = resolveDynamicText(t.desc, 17, save);
      return '<div class="career-trophy-card' + (unlocked ? ' unlocked' : '') + '">' +
        '<div class="ct-icon">' + pxSpan(unlocked ? "*" : "-", "80", 0.58, unlocked ? "#000000" : "#64748b") + '</div>' +
        '<div style="min-width:0;display:flex;flex-direction:column;gap:2px;">' +
          pxSpan(t.name, "80", 0.44, unlocked ? "#ffea52" : "#ffffff") +
          pxSpan(resolvedDesc, "80", 0.36, "#9ab3d9", 290, "left") +
        '</div>' +
      '</div>';
    }).join("");

    var filters = [
      { id: "all",      lbl: "ALL (" + TROPHIES.length + ")" },
      { id: "story",    lbl: "STORY" },
      { id: "combat",   lbl: "COMBAT & SKILL" },
      { id: "unlocked", lbl: "UNLOCKED (" + save.trophies.length + ")" },
      { id: "locked",   lbl: "LOCKED" }
    ];

    slot.innerHTML =
      '<div class="career-trophy-wrap">' +
        '<div class="trophy-filter-bar">' +
          '<div class="csb-pills">' +
            filters.map(function (fl) {
              var actF = activeTrophyFilter === fl.id;
              return '<button type="button" class="career-v-pill' + (actF ? ' active' : '') + '" data-tf="' + fl.id + '">' +
                pxSpan(fl.lbl, "80", 0.40, actF ? "#000000" : "#dbe7ff") +
              '</button>';
            }).join("") +
          '</div>' +
          pxSpan("SHOWMAN " + (save.showman || 0) + " / RESPECT " + (save.respect || 0), "80", 0.40, "#ffea52") +
        '</div>' +
        '<div class="career-trophy-grid">' + cards + '</div>' +
        '<div class="career-trophy-foot">' +
          pxSpan("BEST STREAK: " + (save.bestStreak || 0) + " - DEFENSES: " + (save.defenses || 0) + " - EARNED: " + fmtMoney(save.totalEarnings || save.cash), "80", 0.44, "#dbe7ff") +
          '<div style="display:flex;gap:8px;">' +
            '<button id="cr-play-tut" class="bsb-btn blue-btn" type="button" style="min-height:30px;padding:4px 10px;">' + pxSpan("TUTORIAL", "80", 0.46) + '</button>' +
            '<button id="cr-reset-save" class="bsb-btn" type="button" style="min-height:30px;padding:4px 10px;">' + pxSpan("NEW CAREER", "80", 0.46) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    slot.querySelectorAll("[data-tf]").forEach(function (b) {
      b.onclick = function () {
        activeTrophyFilter = b.getAttribute("data-tf");
        renderCareerHub(root, save);
      };
    });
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

  // ---------- 5. STORY CUTSCENE / FACE-OFF PRESS CONFERENCE STAGE ----------
  function renderStoryCutscene(root, save, scene, isPreFight, onDone) {
    var boutOppId = activeBout ? activeBout.oppId : 1;
    var speakerOppId = scene.speakerOppId ? resolveOpponentForSave(scene.speakerOppId, save) : boutOppId;
    var p1Url = getPortraitForId(true, save.fighterId);
    var oppUrl = getPortraitForId(false, speakerOppId);
    var isOppSpeaking = (scene.speakerRole === "opp");
    var speakerImg = isOppSpeaking ? oppUrl : p1Url;
    var resolvedSpeaker = resolveDynamicText(scene.speaker, boutOppId, save);
    var resolvedText = resolveDynamicText(scene.text, boutOppId, save);

    var choicesHtml = "";
    if (scene.choices && scene.choices.length) {
      choicesHtml = '<div class="cutscene-choices">' + scene.choices.map(function (c, i) {
        return '<button type="button" class="bsb-btn ' + (i === 0 ? 'gold-btn' : 'blue-btn') + ' cs-choice-btn" data-cidx="' + i + '">' +
          pxSpan(resolveDynamicText(c.label, boutOppId, save), "80", 0.48) +
        '</button>';
      }).join("") + '</div>';
    } else {
      choicesHtml = '<div class="cutscene-choices"><button type="button" id="cs-cont-btn" class="bsb-btn gold-btn cs-choice-btn">' +
        pxSpan("CONTINUE TO CAREER HUB", "80", 0.54) +
      '</button></div>';
    }

    // Real UFC-Style Nose-to-Nose Fighter Sprite Face-Off Stage (actual assembled waist-up in-game sprites!)
    var faceoffTag = (activeBout && activeBout.isSuperfight) ? "SUPERFIGHT FACE-OFF"
                   : (activeBout && activeBout.isRival) ? "GRUDGE MATCH FACE-OFF"
                   : (activeBout && activeBout.isTitle) ? "TITLE FIGHT FACE-OFF"
                   : "FIGHT NIGHT FACE-OFF";
    var faceoffHtml = isPreFight
      ? ('<div class="cs-faceoff-stage">' +
           '<div class="cs-fo-sprite-wrap left' + (!isOppSpeaking ? ' speaking' : ' listening') + '">' +
             '<img id="cs-fo-p1-sprite" class="px-img cs-fo-sprite" src="' + p1Url + '" alt="">' +
             '<div class="cs-fo-nametag red">' + pxSpan(save.fighterName, "80", 0.40, "#ffffff") + '</div>' +
           '</div>' +
           '<div class="cs-fo-center-badge">' +
             '<div class="cs-fo-pill">' + pxSpan(faceoffTag, "80", 0.34, "#0b0f19") + '</div>' +
           '</div>' +
           '<div class="cs-fo-sprite-wrap right' + (isOppSpeaking ? ' speaking' : ' listening') + '">' +
             '<img id="cs-fo-p2-sprite" class="px-img cs-fo-sprite" src="' + oppUrl + '" alt="">' +
             '<div class="cs-fo-nametag blue">' + pxSpan(activeBout ? activeBout.oppName : "OPPONENT", "80", 0.40, "#ffea52") + '</div>' +
           '</div>' +
         '</div>')
      : '<div class="cs-spacer"></div>';

    root.innerHTML =
      '<div class="bsb-screen career-cutscene" style="background-image:linear-gradient(rgba(6,10,20,0.38),rgba(6,10,20,0.92)),url(\'' + resolveBgUrl(scene.bg || "story_press") + '\');">' +
        '<div class="cs-top-tag">' +
          pxSpan((isPreFight ? "PRE-FIGHT STORY" : "POST-FIGHT STORY") + " - " + (activeBout ? activeBout.title : ""), "80", 0.50, "#ffea52") +
        '</div>' +
        faceoffHtml +
        '<div class="cs-dialogue-box">' +
          '<div class="cs-avatar"><img class="px-img" src="' + speakerImg + '" alt=""></div>' +
          '<div class="cs-content">' +
            pxSpan(resolvedSpeaker, "80", 0.56, "#ffea52") +
            pxSpan('"' + resolvedText + '"', "80", 0.46, "#ffffff", 740, "left") +
            choicesHtml +
          '</div>' +
        '</div>' +
      '</div>';

    hydrate(root);

    // Hydrate BOTH fighters with their actual transparent waist-up in-game fighting sprites standing nose-to-nose!
    if (isPreFight && typeof window.renderFighterFreezeFrame === "function") {
      var p1Spr = document.getElementById("cs-fo-p1-sprite");
      var p2Spr = document.getElementById("cs-fo-p2-sprite");
      if (p1Spr) window.renderFighterFreezeFrame(p1Spr, true, save.fighterId, false, p1Url);
      if (p2Spr) window.renderFighterFreezeFrame(p2Spr, false, speakerOppId, false, oppUrl);
    }

    root.querySelectorAll("[data-cidx]").forEach(function (b) {
      b.onclick = function () {
        playCareerClick();
        var idx = Number(b.getAttribute("data-cidx"));
        onDone(scene.choices[idx].effect);
      };
    });
    var cont = document.getElementById("cs-cont-btn");
    if (cont) cont.onclick = function () { playCareerClick(); onDone(null); };
  }

  // ---------- 6. POST-FIGHT PAYOUT & BONUS BREAKDOWN ----------
  function renderPostFightModal(root, save, bout, res, summary, nextFn) {
    var titleStr = res.won ? (res.method === "KO" ? "KNOCKOUT VICTORY!" : "VICTORY BY DECISION!") : (res.draw ? "DRAW!" : "TOUGH DEFEAT");
    var titleCol = res.won ? "#ffea52" : "#ff4d6d";
    var rows = summary.lines.map(function (ln) {
      return '<div class="pf-row">' +
        pxSpan(ln[0], "80", 0.48, "#dbe7ff") +
        pxSpan(ln[1], "80", 0.50, "#4ade80") +
      '</div>';
    }).join("");
    var trophyHtml = summary.newTrophies.length
      ? '<div class="pf-trophies">' + pxSpan("* TROPHY UNLOCKED: " + summary.newTrophies.join(" / ") + " *", "80", 0.44, "#ffea52", 680, "center") + '</div>'
      : '';

    root.innerHTML =
      '<div class="bsb-screen career-cutscene" style="background-image:linear-gradient(rgba(6,10,20,0.68),rgba(6,10,20,0.92)),url(\'' + resolveBgUrl(res.won && bout.isTitle ? "story_belt" : "story_locker") + '\');">' +
        '<div class="bsb-panel pf-card">' +
          '<div class="pf-title-wrap">' + pxSpan(titleStr, "140", 0.24, titleCol) + '</div>' +
          '<div class="pf-sub-wrap">' + pxSpan(save.fighterName + " VS " + bout.oppName + " - RD " + (res.round || 1) + " (" + res.method + ")", "80", 0.46, "#9eb7de") + '</div>' +
          trophyHtml +
          '<div class="pf-ledger">' + rows + '</div>' +
          '<div class="pf-total">' +
            pxSpan("TOTAL EARNED", "80", 0.54, "#ffea52") +
            pxSpan(fmtMoney(summary.totalCash) + "  +" + summary.hypeGain + " HYPE", "80", 0.54, "#4ade80") +
          '</div>' +
          '<div style="display:flex;justify-content:center;margin-top:6px;">' +
            '<button id="pf-next-btn" class="bsb-btn gold-btn" type="button" style="min-height:40px;padding:8px 30px;">' + pxSpan("CONTINUE", "140", 0.21) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    hydrate(root);
    playCareerCash();
    document.getElementById("pf-next-btn").onclick = function () { playCareerClick(); nextFn(); };
  }

  // ---------- 7. LAUNCH FIGHT & PROCESS RESULT ----------
  function launchStoryBout(save, bout) {
    var eff = save.pendingChoice || {};
    var sb = ensureSocialBuffs(save);
    var maxHp = 70 + (save.stats.hp * 6) + (eff.tempHp || 0) + (sb.hpBonus || 0);
    var pwrMult = 0.88 + (save.stats.power * 0.08) + (eff.tempPower || 0) + (sb.powerBonus || 0);
    var kickMult = 0.90 + (save.stats.kick * 0.08) + (eff.tempKick || 0) + (sb.kickBonus || 0);
    var kickCdBonus = Math.min(280, ((save.stats.speed || 1) - 1) * 30);
    var chinVal = Math.min(12, save.stats.chin + (eff.tempChin || 0) + (sb.chinBonus || 0));
    var heartVal = save.stats.heart || 1;
    var guardVal = save.stats.guard || 1;
    var guardReduce = Math.min(0.45, (guardVal - 1) * 0.05);
    var clutchBonus = Math.min(0.18, ((save.stats.clutch || 1) - 1) * 0.02);

    window.__STORY_CAREER_OPEN__ = false;
    var root = ensureOverlay();
    if (root) root.style.display = "none";

    var isWorldChamp = !!(save.boutIndex >= 13 || (save.trophies && save.trophies.indexOf("world_champ") !== -1));
    var boardLive = ensureLivingRankings(save);
    var playerIdx = boardLive.findIndex(function (r) { return r.isPlayer; });
    var oppInfo = getOpponentRankInfo(save, bout.oppId);
    var p1Rank = isWorldChamp ? (save.doubleChamp ? "2C" : "C") : (playerIdx >= 0 ? (playerIdx === 0 ? "C" : String(playerIdx)) : "UR");
    var p2Rank = bout.isSuperfight ? "C" : (oppInfo ? oppInfo.rank : (bout.isTitle ? "C" : "UR"));
    var p1RecordStr = (save.wins || 0) + "-" + (save.losses || 0) + (save.draws ? ("-" + save.draws) : "");
    var p2RecordStr = oppInfo ? oppInfo.record : null;

    window.__STORY_FIGHT_ACTIVE__ = {
      bout: bout,
      p1Stats: {
        name: save.fighterName,
        record: p1RecordStr,
        oppRecord: p2RecordStr,
        rank: p1Rank,
        oppRank: p2Rank,
        isChamp: isWorldChamp,
        doubleChamp: !!save.doubleChamp,
        maxHp: maxHp,
        powerMult: pwrMult,
        kickMult: kickMult,
        kickCdBonus: kickCdBonus,
        chin: chinVal,
        speed: Math.min(10, Math.max(1, Math.round(save.stats.speed || 1))),
        heart: heartVal,
        guard: guardVal,
        guardReduce: guardReduce,
        clutchBonus: clutchBonus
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
    var sb = ensureSocialBuffs(save);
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

    var showPurse = resVal(result.won ? bout.purse : Math.round(bout.purse * 0.30));
    totalCash += showPurse;
    lines.push([result.won ? "FIGHT PURSE (WIN)" : "SHOW PURSE", fmtMoney(showPurse)]);
    totalCash += sponsor.payout;
    lines.push(["SPONSOR: " + sponsor.name, fmtMoney(sponsor.payout)]);

    if (result.won) {
      save.wins++;
      save.streak++;
      if (save.streak > (save.bestStreak || 0)) save.bestStreak = save.streak;
      hypeGain += 12 + (bout.isTitle ? 18 : 0);

      // Showman Persona PPV Bonus (+25% win purse!)
      if ((save.showman || 0) >= 25 && (save.showman || 0) > (save.respect || 0)) {
        var ppvB = Math.round(showPurse * 0.25);
        totalCash += ppvB;
        lines.push(["SHOWMAN PPV GATE (+25%)", fmtMoney(ppvB)]);
      }

      // Track venues won for GLOBAL ICON achievement (all 7 venues!)
      if (bout.venue && save.venuesWon.indexOf(bout.venue) === -1) {
        save.venuesWon.push(bout.venue);
      }
      if (save.venuesWon.length >= 7) unlock("world_tour");

      unlock("first_win");
      if (Number(save.fighterId) >= 901) unlock("caf_champ");
      if (bout.isRival) {
        var grudgeBonus = Math.round(showPurse * 0.40);
        totalCash += grudgeBonus;
        hypeGain *= 2;
        lines.push(["GRUDGE MATCH RIVALRY (+40%)", fmtMoney(grudgeBonus)]);
        unlock("grudge_settled");
        if (save.rivals && save.rivals[String(bout.oppId)]) {
          save.rivals[String(bout.oppId)].wins = (save.rivals[String(bout.oppId)].wins || 0) + 1;
          save.rivals[String(bout.oppId)].heat = 1; // settled for now!
        }
      }
      if (bout.isSuperfight) {
        save.doubleChamp = true;
        unlock("double_champ");
        unlock("superfight_win");
        lines.push(["DOUBLE-CHAMP 2-BELT BONUS", fmtMoney(150000)]);
        totalCash += 150000;
        hypeGain += 60;
      }
      if (result.method !== "KO" || Number(result.p1Knockdowns || 0) >= 1) {
        // Close wars / decisions build organic rivalry heat!
        escalateRivalry(save, bout.oppId, 1, "BACK-AND-FORTH WAR");
      }
      if (save.streak >= 5) unlock("streak_5");
      if (save.streak >= 10) unlock("streak_10");
      if (bout.isShortNotice) unlock("short_notice");

      // Flawless vs Comeback achievements
      var p1Kds = Number(result.p1Knockdowns || 0);
      if (p1Kds === 0) unlock("flawless_win");
      if (p1Kds >= 1) unlock("comeback_king");

      if (result.method === "KO") {
        save.kos++;
        var koBonus = Math.round(bout.purse * 0.30);
        totalCash += koBonus;
        hypeGain += 12;
        lines.push(["KNOCKOUT BONUS", fmtMoney(koBonus)]);
        unlock("first_ko");
        if (save.kos >= 5) unlock("ko_artist_5");
        if (save.kos >= 15) unlock("ko_artist_15");

        if (result.kickFinish) {
          var viralBonus = Math.max(1500, Math.round(bout.purse * 0.25));
          totalCash += viralBonus;
          hypeGain += 18;
          lines.push(["VIRAL KICK KO BONUS!", fmtMoney(viralBonus)]);
          unlock("kick_ko");
          if (result.koKickKind === "high") unlock("head_kick_ko");
          if (result.koKickKind === "low") unlock("leg_kick_ko");
        }
        var totalBounty = (eff.koBounty || 0) + (bout.sandboxKoBounty || 0) + (sb.koBounty || 0);
        if (totalBounty > 0) {
          totalCash += totalBounty;
          lines.push(["KO BOUNTY / SIDE BET!", fmtMoney(totalBounty)]);
        }
      } else {
        save.decisions = (save.decisions || 0) + 1;
        if (save.decisions >= 3) unlock("decision_master");
      }

      if ((result.round || 1) === 1) {
        save.r1Finishes = (save.r1Finishes || 0) + 1;
        var r1b = Math.max(1000, Math.round(bout.purse * 0.18));
        totalCash += r1b;
        hypeGain += 10;
        lines.push(["ROUND 1 FINISH BONUS", fmtMoney(r1b)]);
        if (sb.r1MysticBonus) {
          var mysticPay = Math.max(2000, Math.round(showPurse * 0.50));
          totalCash += mysticPay;
          hypeGain += 25;
          lines.push(["MYSTIC R1 PREDICTION (+50%)", fmtMoney(mysticPay)]);
        }
        unlock("r1_finish");
        if (save.r1Finishes >= 5) unlock("r1_demon");
      }
      if (sb.purseBonusPct > 0) {
        var socPpv = Math.round(showPurse * (sb.purseBonusPct / 100));
        totalCash += socPpv;
        lines.push(["CAGEGRAM PPV BONUS (+" + sb.purseBonusPct + "%)", fmtMoney(socPpv)]);
      }
      if (eff.bonusCash) {
        totalCash += eff.bonusCash;
        lines.push(["HYPE GATE BONUS", fmtMoney(eff.bonusCash)]);
      }
      if (bout.trophy) unlock(bout.trophy);
      if (bout.actTrophy) unlock(bout.actTrophy);

      // Advance Story OR Post-Game Ironman Gauntlet / Title Defenses!
      if (save.gauntlet) {
        if ((save.gauntlet.step || 0) >= 2) {
          unlock("gauntlet_champ");
          save.defenses = (save.defenses || 0) + 1;
          save.gauntlet = null;
        } else {
          save.gauntlet.step = (save.gauntlet.step || 0) + 1;
        }
      } else if (bout.isEndless) {
        save.defenses = (save.defenses || 0) + 1;
      } else {
        save.boutIndex++;
      }

      if ((save.defenses || 0) >= 3) unlock("defenses_3");
      if ((save.defenses || 0) >= 10) unlock("defenses_10");
    } else if (result.draw) {
      save.draws = (save.draws || 0) + 1;
      hypeGain += 4;
      save.gauntlet = null;
    } else {
      save.losses++;
      save.streak = 0;
      if (bout.isRival) {
        // Brutal Grudge Match loss penalty: viral humiliation (-25 hype) & -25% show purse fine!
        var grudgeFine = Math.round(showPurse * 0.25);
        totalCash = Math.max(0, totalCash - grudgeFine);
        hypeGain -= 25;
        lines.push(["GRUDGE LOSS FINE (-25% PURSE & -25 HYPE)", "-" + fmtMoney(grudgeFine)]);
      } else {
        hypeGain += 3;
      }
      save.gauntlet = null;
      // Losing to an opponent instantly makes them your Bitter Rival!
      var rvLoss = escalateRivalry(save, bout.oppId, 2, "AVENGING DEFEAT");
      if (rvLoss) rvLoss.losses = (rvLoss.losses || 0) + 1;
    }

    save.cash += totalCash;
    save.totalEarnings = (save.totalEarnings || 0) + totalCash;
    save.hype = Math.max(0, (save.hype || 0) + hypeGain);
    if ((save.totalEarnings || 0) >= 1000000) unlock("millionaire");
    if ((save.showman || 0) >= 45) unlock("showman_star");
    if ((save.respect || 0) >= 45) unlock("martial_master");

    // 1 Free Camp session per fight (harder progression!)
    if (!save.gauntlet) {
      save.campActionsLeft = 1;
      save.pendingChoice = null;
      save.socialBuffs = { purseBonusPct: 0, powerBonus: 0, kickBonus: 0, hpBonus: 0, chinBonus: 0, koBounty: 0, r1MysticBonus: false };
      save.pendingTwist = null;
      save.preCutsceneDoneFor = -1;
    }
    simulateDivisionalWeek(save, bout.oppId, !!result.won);
    pushPostFightSocial(save, bout, result);
    writeSave(save);

    var root = ensureOverlay();
    window.__STORY_CAREER_OPEN__ = true;
    root.style.display = "flex";
    void root.offsetWidth;
    root.classList.add("modal-open");
    activeBout = bout;

    renderPostFightModal(root, save, bout, result, { lines: lines, totalCash: totalCash, hypeGain: hypeGain, newTrophies: newTrophies }, function () {
      if (result.won && bout.winScene) {
        renderStoryCutscene(root, save, bout.winScene, false, function () {
          activeSubTab = save.gauntlet ? "fight" : "camp";
          renderCareerHub(root, save);
        });
      } else if (!result.won) {
        renderStoryCutscene(root, save, {
          bg: "story_gym", speaker: "TERRY EARNS (COACH)", speakerRole: "coach",
          text: "SHAKE IT OFF, KID! EVERY GREAT CHAMPION HAS A SETBACK. HIT THE CAMP, UPGRADE YOUR WEAK SPOTS, AND RUN IT RIGHT BACK!"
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
    void root.offsetWidth;
    root.classList.add("modal-open");
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    renderCareerUI();
  };

  window.closeCareerMode = function () {
    var root = ensureOverlay();
    window.__STORY_CAREER_OPEN__ = false;
    if (window.BSMMA_MENU && typeof window.BSMMA_MENU.showMainMenuImmediate === "function") {
      window.BSMMA_MENU.showMainMenuImmediate();
    }
    if (root) {
      root.classList.remove("modal-open");
      setTimeout(function () {
        if (!window.__STORY_CAREER_OPEN__) root.style.display = "none";
      }, 160);
    }
    if (typeof window.resetCareerButton === "function") {
      window.resetCareerButton();
    }
    if (typeof window.syncGrandPrixMainMenuButton === "function") {
      window.syncGrandPrixMainMenuButton();
    }
    if (typeof window.focusGameCanvas === "function") {
      window.focusGameCanvas();
    }
  };

  // ==================== HIDDEN PREVIEW / FILMING JUMP MENU (SHIFT + P IN CAREER HUB) ====================
  var BACKUP_KEY = "bsmma_story_career_backup_v1";
  function openPreviewJumpModal() {
    var save = loadSave();
    if (!save) return;
    var existing = document.getElementById("career-preview-jump");
    if (existing) { existing.remove(); return; }

    var hasBackup = !!(window.localStorage && window.localStorage.getItem(BACKUP_KEY));
    var wrap = document.createElement("div");
    wrap.id = "career-preview-jump";
    wrap.className = "cpj-backdrop";
    wrap.innerHTML =
      '<div class="bsb-panel cpj-card">' +
        '<div class="cpj-head">' +
          pxSpan("PREVIEW / FILMING JUMP MENU (SHIFT+P)", "80", 0.48, "#ffea52") +
          '<button id="cpj-close" type="button" class="bsb-btn blue-btn" style="min-height:28px;padding:3px 10px;">' + pxSpan("CLOSE", "80", 0.42) + '</button>' +
        '</div>' +
        '<div class="cpj-grid">' +
          '<button type="button" class="bsb-btn blue-btn cpj-btn" data-jump="act1">' + pxSpan("ACT I: BACKYARD (BOUT 1)", "80", 0.40) + '</button>' +
          '<button type="button" class="bsb-btn blue-btn cpj-btn" data-jump="act2">' + pxSpan("ACT II: VEGAS (BOUT 4)", "80", 0.40) + '</button>' +
          '<button type="button" class="bsb-btn blue-btn cpj-btn" data-jump="act3">' + pxSpan("ACT III: UFC TOP-15 (BOUT 7)", "80", 0.40) + '</button>' +
          '<button type="button" class="bsb-btn blue-btn cpj-btn" data-jump="act4">' + pxSpan("ACT IV: TOKYO TOUR (BOUT 11)", "80", 0.40) + '</button>' +
          '<button type="button" class="bsb-btn gold-btn cpj-btn" data-jump="act5">' + pxSpan("ACT V: WHITE HOUSE TITLE", "80", 0.40) + '</button>' +
          '<button type="button" class="bsb-btn gold-btn cpj-btn" data-jump="act6">' + pxSpan("ACT VI: CHAMP SANDBOX", "80", 0.40) + '</button>' +
        '</div>' +
        '<div class="cpj-grid" style="margin-top:4px;">' +
          '<button type="button" class="bsb-btn cpj-btn" data-jump="rival">' + pxSpan("SPARK GRUDGE RIVALRY", "80", 0.38, "#ffea52") + '</button>' +
          '<button type="button" class="bsb-btn cpj-btn" data-jump="twist">' + pxSpan("TRIGGER FIGHT WEEK TWIST", "80", 0.38, "#ffea52") + '</button>' +
          '<button type="button" class="bsb-btn blue-btn cpj-btn" data-jump="boost">' + pxSpan("+$250K & +5 CAMP PTS", "80", 0.38, "#4ade80") + '</button>' +
          '<button type="button" class="bsb-btn gold-btn cpj-btn" data-jump="double">' + pxSpan("CROWN 2X DOUBLE CHAMP", "80", 0.38) + '</button>' +
        '</div>' +
        '<div class="cpj-foot">' +
          '<button type="button" class="bsb-btn blue-btn cpj-btn" data-jump="backup">' + pxSpan("BACKUP REAL SAVE", "80", 0.38, "#38bdf8") + '</button>' +
          '<button type="button" class="bsb-btn gold-btn cpj-btn" data-jump="restore" ' + (hasBackup ? '' : 'disabled') + '>' + pxSpan("RESTORE REAL SAVE", "80", 0.38) + '</button>' +
        '</div>' +
      '</div>';

    var root = ensureOverlay();
    (root || document.body).appendChild(wrap);
    hydrate(wrap);

    function applyJump(kind) {
      playCareerClick();
      var s = loadSave();
      if (!s) return;
      if (kind === "backup") {
        try { window.localStorage.setItem(BACKUP_KEY, JSON.stringify(s)); } catch (e) {}
        playCareerCash();
        wrap.remove();
        openPreviewJumpModal();
        return;
      }
      if (kind === "restore") {
        try {
          var rawB = window.localStorage.getItem(BACKUP_KEY);
          if (rawB) {
            window.localStorage.setItem(SAVE_KEY, rawB);
            playCareerCash();
            wrap.remove();
            renderCareerUI();
          }
        } catch (e) {}
        return;
      }
      var setAct = function (bIdx, w, kos, cash, hype, statLv, trophies) {
        s.boutIndex = bIdx;
        s.wins = w; s.losses = Math.min(1, Math.floor(bIdx / 6)); s.kos = kos;
        s.streak = Math.min(w, 6); s.bestStreak = Math.max(s.bestStreak || 0, s.streak);
        s.cash = cash; s.totalEarnings = Math.max(s.totalEarnings || 0, cash);
        s.hype = hype; s.campActionsLeft = 2; s.gauntlet = null;
        s.preCutsceneDoneFor = -1; s.twistRolledFor = -1; s.pendingTwist = null;
        Object.keys(s.stats).forEach(function (k) { s.stats[k] = statLv; });
        trophies.forEach(function (t) { if (s.trophies.indexOf(t) === -1) s.trophies.push(t); });
        ensureLivingRankings(s);
      };
      if (kind === "act1") setAct(0, 0, 0, 1200, 12, 2, []);
      if (kind === "act2") setAct(3, 3, 2, 12000, 55, 3, ["first_win", "backyard_champ"]);
      if (kind === "act3") setAct(6, 6, 4, 48000, 130, 5, ["first_win", "backyard_champ", "regional_king", "ufc_contract"]);
      if (kind === "act4") setAct(10, 10, 7, 165000, 250, 7, ["first_win", "backyard_champ", "regional_king", "ufc_contract", "top_10_ranked"]);
      if (kind === "act5") setAct(12, 12, 9, 320000, 340, 8, ["first_win", "backyard_champ", "regional_king", "ufc_contract", "top_10_ranked", "tokyo_legend"]);
      if (kind === "act6") {
        setAct(STORY_BOUTS.length, 18, 14, 950000, 480, 9, ["first_win", "backyard_champ", "regional_king", "ufc_contract", "top_10_ranked", "tokyo_legend", "world_champ", "freedom_250", "story_complete"]);
        s.defenses = Math.max(s.defenses || 0, 2);
        s.sandboxMode = "superfight";
      }
      if (kind === "rival") {
        var curB = getCurrentBout(s);
        escalateRivalry(s, curB.oppId, 3, "BLOOD FEUD");
      }
      if (kind === "twist") {
        var tw = FIGHT_WEEK_TWISTS[Math.floor(Math.random() * FIGHT_WEEK_TWISTS.length)];
        s.twistRolledFor = s.boutIndex;
        s.pendingTwist = { id: tw.id, resolved: false, acceptedShortNotice: false };
      }
      if (kind === "boost") {
        s.cash += 250000;
        s.totalEarnings = (s.totalEarnings || 0) + 250000;
        s.campActionsLeft += 5;
        playCareerCash();
      }
      if (kind === "double") {
        s.doubleChamp = true;
        if (s.trophies.indexOf("world_champ") === -1) s.trophies.push("world_champ");
        if (s.trophies.indexOf("double_champ") === -1) s.trophies.push("double_champ");
        playCareerCash();
      }
      writeSave(s);
      wrap.remove();
      activeSubTab = "fight";
      renderCareerUI();
    }

    wrap.querySelectorAll("[data-jump]").forEach(function (b) {
      b.onclick = function () { applyJump(b.getAttribute("data-jump")); };
    });
    document.getElementById("cpj-close").onclick = function () { playCareerClick(); wrap.remove(); };
    wrap.onclick = function (e) { if (e.target === wrap) wrap.remove(); };
  }

  window.addEventListener("keydown", function (e) {
    if (!window.__STORY_CAREER_OPEN__ || window.__CAF_STUDIO_OPEN__) return;
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    if (e.shiftKey && (e.key === "P" || e.key === "p")) {
      e.preventDefault();
      e.stopPropagation();
      openPreviewJumpModal();
      return;
    }
    if (e.key === "Escape") {
      var pj = document.getElementById("career-preview-jump");
      if (pj) { e.preventDefault(); e.stopPropagation(); pj.remove(); return; }
      e.preventDefault();
      e.stopPropagation();
      window.closeCareerMode();
    }
  }, true);
})();
