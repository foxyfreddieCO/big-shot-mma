/* =========================================================================
   BIG SHOT MMA — STORY MODE CINEMATIC SCENES & PROCEDURAL CAF OPPONENTS
   - Deterministic procedural CAF opponent generator (compiles via CAF_ENGINE)
   - Live 60fps Animated Press Conference (sit -> talk -> stand -> face-off!)
   - Live 60fps Post-Fight Octagon Interview & Next-Opponent Callout
   - Uses Engine v2 clips (story_press_sit/talk/stand, story_faceoff_idle/shove,
     story_interview_mic) — all live-editable in Big Shot MMA Studio!
   ========================================================================= */
(function () {
  "use strict";

  var FIRST_NAMES = [
    "MARCUS", "DANTE", "COLE", "RAFAEL", "TYLER", "VIKTOR", "DEVON", "CARLOS",
    "BRUNO", "SHANE", "KEVIN", "NATE", "DIEGO", "JAX", "TRAVIS", "MATT",
    "OMAR", "LEO", "RICKY", "DAMON", "GARRETT", "IVAN", "CODY", "HANK"
  ];
  var LAST_NAMES = [
    "VANCE", "CRUZ", "MERCER", "SILVA", "BROOKS", "VOLKOV", "REYES", "KANE",
    "SANTOS", "MILLER", "HARPER", "DIAZ", "TATE", "ROSS", "WALKER", "VEGA",
    "STONE", "PRICE", "GRIFFIN", "COLEMAN", "MENDEZ", "SHAW", "MORALES", "BOONE"
  ];
  var NICKNAMES = [
    "THE SCRAPPER", "BACKYARD BULLY", "LIGHTS OUT", "IRON KNUCKLES", "THE VIPER",
    "STREET KING", "THE HAMMER", "NO MERCY", "THE PITBULL", "NIGHTMARE",
    "THE BRAWLER", "COLD BLOOD", "THE SAVAGE", "SHOWTIME", "THE ANVIL", "THE REAPER"
  ];
  var SKIN_PALETTES = ["#f1c29b", "#d99b72", "#c6865c", "#8d5524", "#6b3e26", "#e0ac69"];
  var SHORTS_PALETTES = ["#dc2626", "#2563eb", "#16a34a", "#9333ea", "#ea580c", "#1e293b", "#eab308", "#0f766e"];
  var TRIM_PALETTES = ["#facc15", "#ffffff", "#ef4444", "#38bdf8", "#000000", "#22c55e"];
  var HAIR_STYLES = ["short", "buzz", "mohawk", "bald", "fade", "afro"];
  var HAIR_HEX = ["#1a1412", "#3b2718", "#c29248", "#8b2615", "#111827"];
  var BEARD_STYLES = ["none", "stubble", "full", "goatee"];

  function hashSeed(n) {
    var x = (Number(n) || 1) * 2654435761 >>> 0;
    return function () {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      return ((x >>> 0) % 10000) / 10000;
    };
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function buildProceduralCafConfig(bout) {
    var seed = (bout && (bout.cafSeed || bout.num * 73)) || 101;
    var rng = hashSeed(seed);
    var first = pick(rng, FIRST_NAMES);
    var last = pick(rng, LAST_NAMES);
    var nick = pick(rng, NICKNAMES);
    var act = Number((bout && bout.act) || 1);
    var w = Math.max(0, act * 2 - 1 + Math.floor(rng() * 4));
    var l = Math.floor(rng() * Math.max(2, 4 - Math.floor(act / 2)));
    var styles = ["BRAWLER", "STRIKER", "WRESTLER", "KICKBOXER", "GRAPPLER"];
    var style = pick(rng, styles);

    return {
      name: (bout && bout.oppCustomName) ? bout.oppCustomName : (first + " " + last),
      nickname: nick,
      record: w + "-" + l + "-0",
      style: style,
      skinHex: pick(rng, SKIN_PALETTES),
      shortsHex: pick(rng, SHORTS_PALETTES),
      trimHex: pick(rng, TRIM_PALETTES),
      gloveHex: act === 1 ? "#b91c1c" : "#111827",
      hairStyle: pick(rng, HAIR_STYLES),
      hairHex: pick(rng, HAIR_HEX),
      beardStyle: pick(rng, BEARD_STYLES),
      power: Number((0.78 + act * 0.09 + rng() * 0.12).toFixed(2)),
      chin: Math.min(8, 3 + act + Math.floor(rng() * 2)),
      speed: Math.min(8, 4 + act + Math.floor(rng() * 2)),
      aggressive: rng() > 0.45,
      takedown: style === "WRESTLER" || style === "GRAPPLER" ? Math.min(8, 5 + act) : Math.min(6, 2 + act),
      takedownDef: Math.min(8, 3 + act),
      submission: style === "GRAPPLER" ? Math.min(8, 5 + act) : Math.min(6, 2 + act)
    };
  }

  function ensureProceduralOpp(bout) {
    var cfg = buildProceduralCafConfig(bout);
    var slotId = 960;
    if (window.CAF_ENGINE && typeof window.CAF_ENGINE.registerRemoteCaf === "function") {
      return window.CAF_ENGINE.registerRemoteCaf(cfg, slotId).then(function (entry) {
        if (entry) {
          entry.p1EngineId = slotId;
          entry.p2EngineId = slotId;
          entry.record = cfg.record;
          entry.style = cfg.style;
          entry.nickname = cfg.nickname;
          entry.isProcCaf = true;
        }
        return { entry: entry, cfg: cfg, slotId: slotId };
      });
    }
    return Promise.resolve({ entry: null, cfg: cfg, slotId: slotId });
  }

  // ==================== SHARED ENGINE V2 POSE RENDERER FOR STORY SCENES ====================
  function drawSceneFighter(ctx, limbs, fallbackImg, isLeft, worldX, groundY, scale, clipId, frame) {
    var E = window.BSMMA_ENGINE;
    var dir = isLeft ? 1 : -1;
    var hasV2 = !!(E && E.animator && E.rig && E.animations && E.animations.clips[clipId]);
    var pose = hasV2 ? E.animator.sampleClip(clipId, frame) : {};

    ctx.save();
    var fx = worldX + (pose["root.x"] || 0) * dir * scale;
    var fy = groundY + (pose["root.y"] || 0) * scale;
    ctx.translate(fx, fy);

    if (!limbs || !limbs.torso) {
      if (fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth > 0) {
        var fh = 210 * scale;
        var fw = fh * (fallbackImg.naturalWidth / fallbackImg.naturalHeight);
        ctx.rotate(((pose["root.rot"] || 0) + (pose.torso || 0) * 0.35) * dir * Math.PI / 180);
        ctx.drawImage(fallbackImg, -fw * 0.5, -fh * 0.78, fw, fh);
      }
      ctx.restore();
      return;
    }

    var sx = Math.max(0.75, Math.min(1.35, Number((limbs.bScale && limbs.bScale.x) || 1))) * scale;
    var sy = Math.max(0.75, Math.min(1.35, Number((limbs.bScale && limbs.bScale.y) || 1))) * scale;
    ctx.scale(sx, sy);
    ctx.rotate(((pose["root.rot"] || 0) + (pose.torso || 0) * 0.35) * dir * Math.PI / 180);

    var offs = limbs.offs || {};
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

    var layout = isLeft ? E.rig.layout.right : E.rig.layout.left;
    var stance = E.rig.stances.orthodox;
    var clipObj = E.animations.clips[clipId];
    var order = (clipObj && Array.isArray(clipObj.drawOrder) && clipObj.drawOrder.length) ? clipObj.drawOrder : E.rig.drawOrder;
    var tw = limbs.torso.naturalWidth || limbs.torso.width || 100;
    var th = limbs.torso.naturalHeight || limbs.torso.height || 150;
    var tx = -tw * 0.5, ty = -th * 0.78;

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
  }

  function loadFighterRigAndFallback(fighterObj, isP1, cb) {
    var fb = null;
    if (fighterObj && (fighterObj.faceOffP1 || fighterObj.faceOffP2 || (fighterObj.assets && (fighterObj.assets.faceOffP1 || fighterObj.assets.faceOffP2)))) {
      var u = isP1
        ? (fighterObj.faceOffP1 || (fighterObj.assets && fighterObj.assets.faceOffP1))
        : (fighterObj.faceOffP2 || (fighterObj.assets && fighterObj.assets.faceOffP2));
      if (u) {
        fb = new Image();
        fb.src = u;
      }
    }
    if (fighterObj && fighterObj.sprites && window.BSMMA_RENDERER && typeof window.BSMMA_RENDERER.loadFighterLimbs === "function") {
      window.BSMMA_RENDERER.loadFighterLimbs(fighterObj, isP1, function (limbs) {
        cb(limbs, fb);
      });
    } else {
      cb(null, fb);
    }
  }

  // ==================== ANIMATED PRESS CONFERENCE + FACE-OFF SCENE ====================
  function openPressConference(opts, onComplete) {
    var p1Obj = opts.p1Fighter;
    var p2Obj = opts.p2Fighter;
    var p1Name = String(opts.p1Name || (p1Obj && p1Obj.name) || "YOU").toUpperCase();
    var p2Name = String(opts.p2Name || (p2Obj && p2Obj.name) || "OPPONENT").toUpperCase();
    var boutTitle = String(opts.boutTitle || "FIGHT WEEK PRESS CONFERENCE").toUpperCase();

    var overlay = document.createElement("div");
    overlay.id = "bsmma-story-scene-overlay";
    overlay.style.cssText = [
      "position:fixed;inset:0;z-index:10800;display:flex;align-items:center;justify-content:center;",
      "background:#05060b;font-family:'Barlow Condensed','Arial Narrow',system-ui,sans-serif;color:#fff;"
    ].join("");

    overlay.innerHTML =
      '<div style="position:relative;width:min(96vw,1060px);aspect-ratio:16/9;background:#0a0b12;border:3px solid #e10e2d;box-shadow:0 0 50px rgba(225,14,45,0.45),0 20px 60px rgba(0,0,0,0.95);overflow:hidden;border-radius:6px;">' +
        '<canvas id="story-scene-canvas" width="960" height="540" style="width:100%;height:100%;display:block;image-rendering:pixelated;"></canvas>' +
        '<div style="position:absolute;top:14px;left:18px;right:18px;display:flex;align-items:center;justify-content:space-between;pointer-events:none;">' +
          '<div style="background:rgba(8,10,16,0.88);border-left:4px solid #e10e2d;padding:5px 12px;">' +
            '<div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#ffee00;">LIVE PRESS CONFERENCE</div>' +
            '<div style="font-size:18px;font-weight:900;letter-spacing:0.06em;">' + boutTitle.replace(/</g, "&lt;") + '</div>' +
          '</div>' +
          '<button id="sc-skip" type="button" style="pointer-events:auto;appearance:none;background:rgba(15,18,28,0.86);color:#cbd5e1;border:1px solid rgba(255,255,255,0.28);padding:5px 12px;font-size:12px;font-weight:800;letter-spacing:0.08em;cursor:pointer;border-radius:3px;">SKIP &gt;</button>' +
        '</div>' +
        '<div id="sc-dialog-box" style="position:absolute;left:18px;right:18px;bottom:14px;background:rgba(7,9,15,0.93);border:2px solid #e10e2d;border-radius:5px;padding:12px 16px;box-shadow:0 8px 26px rgba(0,0,0,0.9);">' +
          '<div id="sc-speaker" style="font-size:13px;font-weight:900;letter-spacing:0.10em;color:#ffee00;margin-bottom:4px;">' + p2Name.replace(/</g, "&lt;") + '</div>' +
          '<div id="sc-line" style="font-size:17px;font-weight:700;color:#ffffff;line-height:1.3;margin-bottom:10px;">"You really think you belong on this stage with me? I\'m ending your night early."</div>' +
          '<div id="sc-choices" style="display:flex;gap:8px;flex-wrap:wrap;"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);

    var canvas = overlay.querySelector("#story-scene-canvas");
    var ctx = canvas.getContext("2d");
    var speakerEl = overlay.querySelector("#sc-speaker");
    var lineEl = overlay.querySelector("#sc-line");
    var choicesEl = overlay.querySelector("#sc-choices");

    var bgImg = new Image();
    bgImg.src = "./assets/story/story_press.png";

    var p1Limbs = null, p2Limbs = null, p1Fb = null, p2Fb = null;
    loadFighterRigAndFallback(p1Obj, true, function (l, fb) { p1Limbs = l; p1Fb = fb; });
    loadFighterRigAndFallback(p2Obj, false, function (l, fb) { p2Limbs = l; p2Fb = fb; });

    var phase = "sit_opp_talk"; // "sit_opp_talk" -> "sit_p1_talk" -> "stand" -> "faceoff" -> "shove"
    var phaseStart = performance.now();
    var chosenResult = { tone: "respect", hypeBonus: 8, purseMult: 1.0, freeCampBonus: 0, armRivalry: false };
    var rafId = 0;
    var closed = false;

    function finish(res) {
      if (closed) return;
      closed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (typeof onComplete === "function") onComplete(res || chosenResult);
    }

    overlay.querySelector("#sc-skip").onclick = function () { finish(chosenResult); };

    var CHOICES = [
      {
        id: "respect",
        label: "RESPECTFUL (+1 FREE CAMP, +10 HYPE)",
        color: "#22c55e",
        line: '"I respect your game, ' + p2Name + '. Let\'s give these fans a war they\'ll never forget."',
        res: { tone: "respect", hypeBonus: 10, purseMult: 1.05, freeCampBonus: 1, armRivalry: false }
      },
      {
        id: "trash",
        label: "TRASH TALK (+45% PURSE, RIVALRY)",
        color: "#f59e0b",
        line: '"Keep talking. You\'re getting slept inside one round and everybody here knows it!"',
        res: { tone: "trash", hypeBonus: 18, purseMult: 1.45, freeCampBonus: 0, armRivalry: true }
      },
      {
        id: "heated",
        label: "HEATED CALLOUT (+75% PURSE, FACE-OFF SHOVE!)",
        color: "#e10e2d",
        line: '"Stand up right now! Why wait for fight night — let\'s face off!"',
        res: { tone: "heated", hypeBonus: 25, purseMult: 1.75, freeCampBonus: 0, armRivalry: true }
      }
    ];

    function showChoices() {
      choicesEl.innerHTML = "";
      CHOICES.forEach(function (ch) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = ch.label;
        b.style.cssText = "appearance:none;background:" + ch.color + ";color:#fff;border:2px solid rgba(255,255,255,0.35);border-radius:4px;padding:7px 12px;font-family:inherit;font-size:13px;font-weight:900;letter-spacing:0.06em;cursor:pointer;text-shadow:0 1px 2px rgba(0,0,0,0.8);";
        b.onclick = function () {
          chosenResult = ch.res;
          if (window.BSMMA_SFX && window.BSMMA_SFX.playSelect) window.BSMMA_SFX.playSelect();
          speakerEl.textContent = p1Name;
          lineEl.textContent = ch.line;
          choicesEl.innerHTML = '<span style="font-size:12px;color:#94a3b8;letter-spacing:0.08em;">STANDING UP FOR FACE-OFF...</span>';
          phase = "sit_p1_talk";
          phaseStart = performance.now();
          setTimeout(function () {
            if (closed) return;
            phase = "stand";
            phaseStart = performance.now();
            speakerEl.textContent = "OFFICIAL FACE-OFF";
            lineEl.textContent = p1Name + " vs " + p2Name + " — stare-down center stage!";
            setTimeout(function () {
              if (closed) return;
              phase = (ch.id === "heated") ? "shove" : "faceoff";
              phaseStart = performance.now();
              if (ch.id === "heated") {
                speakerEl.textContent = "SECURITY STEPS IN!";
                lineEl.textContent = "TEMPERS EXPLODE AT THE FACE-OFF! HYPE MAXED OUT (+75% PURSE)!";
                if (window.BSMMA_SFX && window.BSMMA_SFX.playImpact) window.BSMMA_SFX.playImpact();
              }
              choicesEl.innerHTML = '<button id="sc-go-fight" type="button" style="appearance:none;background:#e10e2d;color:#ffee00;border:2px solid #ffee00;border-radius:4px;padding:8px 22px;font-family:inherit;font-size:15px;font-weight:900;letter-spacing:0.10em;cursor:pointer;">ENTER THE OCTAGON &gt;</button>';
              var goBtn = choicesEl.querySelector("#sc-go-fight");
              if (goBtn) goBtn.onclick = function () { finish(chosenResult); };
            }, 720);
          }, 1150);
        };
        choicesEl.appendChild(b);
      });
    }
    showChoices();

    function drawDesk(deskAlpha, slideY) {
      if (deskAlpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = deskAlpha;
      var dy = 335 + slideY;
      // Press table top & front skirt
      ctx.fillStyle = "#111522";
      ctx.fillRect(110, dy, 740, 14);
      ctx.fillStyle = "#181d2f";
      ctx.fillRect(120, dy + 14, 720, 118);
      ctx.strokeStyle = "#e10e2d";
      ctx.lineWidth = 4;
      ctx.strokeRect(120, dy + 14, 720, 118);
      // Center UFC/Big Shot banner on table
      ctx.fillStyle = "#e10e2d";
      ctx.fillRect(345, dy + 42, 270, 36);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 20px 'Barlow Condensed', Impact, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BIG SHOT MMA • PRESSER", 480, dy + 67);
      // Twin microphones
      [275, 685].forEach(function (mx) {
        ctx.fillStyle = "#334155";
        ctx.fillRect(mx - 10, dy - 4, 20, 6);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(mx - 2, dy - 30, 4, 26);
        ctx.fillStyle = "#0f172a";
        ctx.beginPath(); ctx.arc(mx, dy - 34, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#e10e2d"; ctx.lineWidth = 2; ctx.stroke();
      });
      ctx.restore();
    }

    function tick(now) {
      if (closed) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 960, 540);

      // Background
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, 960, 540);
        ctx.fillStyle = "rgba(4,6,12,0.52)";
        ctx.fillRect(0, 0, 960, 540);
      } else {
        ctx.fillStyle = "#0b0e18";
        ctx.fillRect(0, 0, 960, 540);
      }

      // Stage spotlight
      var grad = ctx.createRadialGradient(480, 140, 30, 480, 260, 420);
      grad.addColorStop(0, "rgba(255,238,160,0.16)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 960, 540);

      var elapsed = now - phaseStart;
      var frames = (elapsed / 1000) * 30;
      var p1Clip = "story_press_sit", p2Clip = "story_press_sit";
      var p1X = 275, p2X = 685, groundY = 340, deskAlpha = 1, deskSlide = 0;
      var shakeX = 0;

      if (phase === "sit_opp_talk") {
        p1Clip = "story_press_sit";
        p2Clip = "story_press_talk";
      } else if (phase === "sit_p1_talk") {
        p1Clip = "story_press_talk";
        p2Clip = "story_press_sit";
      } else if (phase === "stand") {
        var sp = Math.min(1, elapsed / 700);
        var ease = 1 - Math.pow(1 - sp, 3);
        p1Clip = "story_press_stand";
        p2Clip = "story_press_stand";
        p1X = 275 + (408 - 275) * ease;
        p2X = 685 - (685 - 552) * ease;
        deskAlpha = Math.max(0, 1 - sp * 1.4);
        deskSlide = sp * 110;
      } else if (phase === "faceoff") {
        p1Clip = "story_faceoff_idle";
        p2Clip = "story_faceoff_idle";
        p1X = 408; p2X = 552; deskAlpha = 0;
      } else if (phase === "shove") {
        p1Clip = (frames < 20) ? "story_faceoff_shove" : "story_faceoff_idle";
        p2Clip = "story_faceoff_idle";
        var push = (frames >= 5 && frames < 16) ? Math.sin(((frames - 5) / 11) * Math.PI) * 28 : 0;
        if (frames >= 5 && frames < 12) shakeX = Math.sin(now * 0.14) * 6;
        p1X = 408; p2X = 552 + push; deskAlpha = 0;
      }

      ctx.save();
      if (shakeX) ctx.translate(shakeX, 0);
      drawSceneFighter(ctx, p1Limbs, p1Fb, true, p1X, groundY, 1.38, p1Clip, frames);
      drawSceneFighter(ctx, p2Limbs, p2Fb, false, p2X, groundY, 1.38, p2Clip, frames);
      drawDesk(deskAlpha, deskSlide);
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  // ==================== ANIMATED POST-FIGHT OCTAGON INTERVIEW & CALLOUT ====================
  function openOctagonInterview(opts, onComplete) {
    var p1Obj = opts.p1Fighter;
    var p1Name = String(opts.p1Name || (p1Obj && p1Obj.name) || "CHAMP").toUpperCase();
    var targets = Array.isArray(opts.calloutTargets) ? opts.calloutTargets : [];

    var overlay = document.createElement("div");
    overlay.id = "bsmma-story-interview-overlay";
    overlay.style.cssText = [
      "position:fixed;inset:0;z-index:10800;display:flex;align-items:center;justify-content:center;",
      "background:#05060b;font-family:'Barlow Condensed','Arial Narrow',system-ui,sans-serif;color:#fff;"
    ].join("");

    overlay.innerHTML =
      '<div style="position:relative;width:min(96vw,1060px);aspect-ratio:16/9;background:#0a0b12;border:3px solid #facc15;box-shadow:0 0 50px rgba(250,204,21,0.35),0 20px 60px rgba(0,0,0,0.95);overflow:hidden;border-radius:6px;">' +
        '<canvas id="story-int-canvas" width="960" height="540" style="width:100%;height:100%;display:block;image-rendering:pixelated;"></canvas>' +
        '<div style="position:absolute;top:14px;left:18px;background:rgba(8,10,16,0.88);border-left:4px solid #facc15;padding:5px 12px;">' +
          '<div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#ffee00;">POST-FIGHT OCTAGON INTERVIEW</div>' +
          '<div style="font-size:18px;font-weight:900;letter-spacing:0.06em;">' + p1Name.replace(/</g, "&lt;") + ' ON THE MIC</div>' +
        '</div>' +
        '<div style="position:absolute;left:18px;right:18px;bottom:14px;background:rgba(7,9,15,0.93);border:2px solid #facc15;border-radius:5px;padding:12px 16px;">' +
          '<div style="font-size:13px;font-weight:900;letter-spacing:0.10em;color:#ffee00;margin-bottom:4px;">ANNOUNCER</div>' +
          '<div style="font-size:17px;font-weight:700;color:#fff;margin-bottom:10px;">"Huge victory tonight, ' + p1Name.replace(/</g, "&lt;") + '! The whole world is watching — who do you want to call out next?"</div>' +
          '<div id="int-choices" style="display:flex;gap:8px;flex-wrap:wrap;"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);
    var canvas = overlay.querySelector("#story-int-canvas");
    var ctx = canvas.getContext("2d");
    var choicesEl = overlay.querySelector("#int-choices");
    var bgImg = new Image();
    bgImg.src = "./assets/venues/venue_ufc.png";

    var p1Limbs = null, p1Fb = null;
    loadFighterRigAndFallback(p1Obj, true, function (l, fb) { p1Limbs = l; p1Fb = fb; });

    var rafId = 0, closed = false, startTs = performance.now();
    function finish(pickObj) {
      if (closed) return;
      closed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (typeof onComplete === "function") onComplete(pickObj);
    }

    var optsList = targets.slice(0, 3).map(function (t) {
      return {
        label: 'CALL OUT ' + String(t.name || "RIVAL").toUpperCase() + ' (+15 HYPE, RIVALRY)',
        color: "#e10e2d",
        data: { calloutSlug: t.slug || null, calloutName: t.name, hypeBonus: 15, armRivalry: true }
      };
    });
    optsList.push({
      label: "STAY HUMBLE (+1 FREE CAMP DRILL)",
      color: "#22c55e",
      data: { calloutSlug: null, calloutName: null, hypeBonus: 8, freeCampBonus: 1, armRivalry: false }
    });

    optsList.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = o.label;
      b.style.cssText = "appearance:none;background:" + o.color + ";color:#fff;border:2px solid rgba(255,255,255,0.35);border-radius:4px;padding:7px 13px;font-family:inherit;font-size:13px;font-weight:900;letter-spacing:0.06em;cursor:pointer;";
      b.onclick = function () {
        if (window.BSMMA_SFX && window.BSMMA_SFX.playSelect) window.BSMMA_SFX.playSelect();
        finish(o.data);
      };
      choicesEl.appendChild(b);
    });

    function tick(now) {
      if (closed) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 960, 540);
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, 960, 540);
        ctx.fillStyle = "rgba(4,6,12,0.58)";
        ctx.fillRect(0, 0, 960, 540);
      } else {
        ctx.fillStyle = "#0b0e18";
        ctx.fillRect(0, 0, 960, 540);
      }
      var frames = ((now - startTs) / 1000) * 30;
      drawSceneFighter(ctx, p1Limbs, p1Fb, true, 480, 355, 1.5, "story_interview_mic", frames);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  window.BSMMA_STORY_SCENES = {
    ensureProceduralOpp: ensureProceduralOpp,
    buildProceduralCafConfig: buildProceduralCafConfig,
    openPressConference: openPressConference,
    openOctagonInterview: openOctagonInterview
  };
})();
