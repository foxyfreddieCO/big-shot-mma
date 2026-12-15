/*
 * Test harness: loads the engine files in order under node and runs assertions on the pure sim.
 *   node engine/tests/run.js
 */
"use strict";
var path = require("path");
var root = path.join(__dirname, "..");
["core", "data/rig", "data/moves", "data/animations", "sim/sim", "sim/ai", "render/animator"].forEach(function (f) {
  try { require(path.join(root, f + ".js")); } catch (e) { if (e.code !== "MODULE_NOT_FOUND" || String(e.message).indexOf(f) < 0) throw e; }
});
var NS = globalThis.BSMMA_ENGINE;
var BTN = NS.sim.BTN;

var pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; } else { fail++; console.log("  FAIL: " + name); } }
function section(n) { console.log("\n== " + n); }

function mkProfile(over) { return { stats: Object.assign({ maxHp: 80, power: 1, chin: 5, speed: 5, kickChance: 45, aggressive: false }, over || {}) }; }
function mkFight(opts) {
  var s = NS.sim.create(Object.assign({ seed: 777, profiles: [mkProfile(), mkProfile()], twoPlayer: true, introFrames: 0 }, opts || {}));
  if (s.cfg.introFrames === 0) s.phase = "fighting";
  return s;
}
function run(s, frames, fn) { for (var i = 0; i < frames; i++) { var inp = fn ? fn(s, i) : [0, 0]; NS.sim.step(s, inp); } }
function press(btn, atFrame) { return function (s, i) { return [i === atFrame ? btn : 0, 0]; }; }

section("data validation");
ok(NS.moves.validate().length === 0, "moves validate: " + NS.moves.validate().join("; "));
ok(NS.animations.validate().length === 0, "animations validate: " + NS.animations.validate().join("; "));

section("determinism");
(function () {
  function play() {
    var s = mkFight({ twoPlayer: false });
    for (var i = 0; i < 1800; i++) NS.sim.step(s, [NS.ai.decide(s, 0), NS.ai.decide(s, 1)]);
    return NS.sim.checksum(s) + ":" + s.f[0].hp.toFixed(2) + ":" + s.f[1].hp.toFixed(2);
  }
  var a = play(), b = play();
  ok(a === b, "two identical CPU-vs-CPU runs produce identical checksum (" + a + " vs " + b + ")");
})();

section("snapshot / rollback");
(function () {
  var s = mkFight({ twoPlayer: false });
  for (var i = 0; i < 400; i++) NS.sim.step(s, [NS.ai.decide(s, 0), NS.ai.decide(s, 1)]);
  var snap = NS.sim.snapshot(s), c0 = NS.sim.checksum(s);
  var fwd = []; for (var j = 0; j < 200; j++) { NS.sim.step(s, [NS.ai.decide(s, 0), NS.ai.decide(s, 1)]); fwd.push(NS.sim.checksum(s)); }
  NS.sim.restore(s, snap);
  ok(NS.sim.checksum(s) === c0, "restore reproduces checksum");
  var again = []; for (var k = 0; k < 200; k++) { NS.sim.step(s, [NS.ai.decide(s, 0), NS.ai.decide(s, 1)]); again.push(NS.sim.checksum(s)); }
  ok(fwd.join() === again.join(), "re-simulating from a snapshot gives the identical 200-frame checksum trail");
})();

section("striking");
(function () {
  var s = mkFight(); s.f[0].x = 250; s.f[1].x = 300;        // 50px apart => in jab range
  run(s, 1, press(BTN.JAB, 0));
  ok(s.f[0].state === "attack" && s.f[0].move === "jab", "jab press starts jab");
  run(s, 12);
  ok(s.f[1].hp < 80, "jab connects and removes HP (hp=" + s.f[1].hp + ")");
  ok(Math.abs(s.f[1].hp - (80 - NS.moves.defs.jab.damage)) < 0.01, "jab removes exact move damage (" + NS.moves.defs.jab.damage + ")");
  ok(s.f[0].fight.landed === 1 && s.f[0].fight.thrown === 1, "stats: 1 thrown / 1 landed");
  var s2 = mkFight(); s2.f[0].x = 100; s2.f[1].x = 400; run(s2, 30, press(BTN.JAB, 0));
  ok(s2.f[1].hp === 80, "jab at long range whiffs");
})();

section("blocking");
(function () {
  var s = mkFight(); s.f[0].x = 250; s.f[1].x = 300;
  run(s, 20, function (st, i) { return [i === 2 ? BTN.CROSS : 0, BTN.BLOCK]; });
  ok(s.f[1].hp === 80, "blocked cross deals no HP damage");
  ok(s.f[1].guard < 100, "blocked cross drains guard (guard=" + s.f[1].guard.toFixed(1) + ")");
})();

section("combos / cancels");
(function () {
  var s = mkFight(); s.f[0].x = 250; s.f[1].x = 296;
  var script = { 0: BTN.JAB, 7: BTN.CROSS };
  run(s, 50, function (st, i) { return [script[i] || 0, 0]; });
  ok(s.f[0].fight.landed === 2, "jab -> cross cancel lands both hits (landed=" + s.f[0].fight.landed + ")");
})();

section("knockdown / boxing 10-count & MMA jump-to-mount");
(function () {
  // Classic Boxing (noGrappling): 10-count knockdown & get-up
  var s = mkFight({ rules: { noGrappling: true } }); s.f[0].x = 250; s.f[1].x = 320; s.f[1].hp = 2;
  run(s, 20, function (st, i) { return [i === 1 ? BTN.CROSS : 0, 0]; });
  ok(s.f[1].state === "down" && s.phase === "count", "boxing lethal hit => knockdown + count phase");
  ok(s.f[1].kdTotal === 1, "kd counted");
  var guard = 0;
  while (s.f[1].state === "down" && guard++ < 700) NS.sim.step(s, [0, guard % 3 === 0 ? BTN.GETUP : 0]);
  ok(s.f[1].state === "getup", "mashing GETUP stands the fighter up");
  run(s, 60);
  ok(s.phase === "fighting" && s.f[1].state === "idle", "fight resumes after get-up");
  ok(s.f[1].hp > 0, "hp restored after get-up");

  var s2 = mkFight({ rules: { noGrappling: true } }); s2.f[0].x = 250; s2.f[1].x = 320; s2.f[1].hp = 1;
  run(s2, 6, press(BTN.JAB, 0)); run(s2, 700);
  ok(s2.result && s2.result.method === "KO" && s2.result.winner === 0, "failing to get up => KO for the attacker");

  // MMA Mode: knockdown leaps attacker directly onto opponent into Full Mount (G&P)!
  var s3 = mkFight(); s3.f[0].x = 250; s3.f[1].x = 320; s3.f[1].hp = 2;
  run(s3, 18, press(BTN.CROSS, 1));
  ok(s3.grp.phase === "follow_mount" && s3.grp.attacker === 0, "MMA knockdown jumps attacker onto opponent (follow_mount)");
  run(s3, 30);
  ok(s3.grp.phase === "gnp" && s3.grp.attacker === 0, "follow_mount lands cleanly into Full Mount G&P");
})();

section("rocked => power hit knocks down");
(function () {
  var s = mkFight(); s.f[0].x = 250; s.f[1].x = 320; s.f[1].rocked = 100;
  run(s, 20, press(BTN.CROSS, 0));
  ok(s.grp.phase === "follow_mount" || s.grp.phase === "gnp", "power strike on rocked fighter drops them & jumps to mount");
})();

section("full CPU fight reaches a result");
(function () {
  var s = mkFight({ twoPlayer: false, rounds: 1, roundSeconds: 30 });
  var n = 0; while (!s.result && n++ < 60 * 400) NS.sim.step(s, [NS.ai.decide(s, 0), NS.ai.decide(s, 1)]);
  ok(!!s.result, "1-round CPU fight ends (" + (s.result ? s.result.method + " W:" + s.result.winner : "never") + " after " + n + " frames)");
})();

section("rules: boxing disables kicks");
(function () {
  var s = mkFight({ rules: { noKicks: true } }); s.f[0].x = 250; s.f[1].x = 300;
  run(s, 30, press(BTN.HIGH, 0));
  ok(s.f[1].hp === 80 && s.f[0].fight.thrown === 0, "high kick ignored in boxing rules");
})();

section("grappling: takedown -> sprawl / gnp / sub_deny / submission");
(function () {
  var s = mkFight(); s.f[0].x = 280; s.f[1].x = 340;
  run(s, 1, press(BTN.TAKEDOWN, 0));
  ok(s.grp.phase === "sprawl" && s.grp.attacker === 0, "takedown starts sprawl clash");
  // P1 mashes drive into slam -> gnp
  var g = 0; while (s.grp.phase === "sprawl" && g++ < 80) NS.sim.step(s, [g % 2 === 0 ? BTN.TAKEDOWN : 0, 0]);
  ok(s.grp.phase === "slam" || s.grp.phase === "gnp", "driving sprawl reaches slam/gnp");
  run(s, 25);
  ok(s.grp.phase === "gnp", "slam transitions to gnp");
  var hp0 = s.f[1].hp;
  run(s, 20, press(BTN.CROSS, 10));
  ok(s.f[1].hp < hp0, "gnp punch deals damage (" + hp0 + " -> " + s.f[1].hp + ")");
  // Attempt submission -> sub_deny -> P2 denies
  run(s, 20);
  run(s, 2, press(BTN.TAKEDOWN, 0));
  ok(s.grp.phase === "sub_deny", "sub attempt enters sub_deny window");
  run(s, 15, function (st, i) { return [0, i === 10 ? BTN.GETUP : 0]; });
  ok(s.grp.phase === "recover" || s.grp.phase === "idle", "defender pressing GETUP denies submission");
})();

section("solid collision & alternating left/right uppercuts");
(function () {
  var s = mkFight(); s.f[0].x = 280; s.f[1].x = 340;
  // Fighters cannot walk through each other
  run(s, 40, function () { return [BTN.RIGHT, BTN.LEFT]; });
  ok(s.f[1].x - s.f[0].x >= NS.sim.BODY_RADIUS * 2 - 0.1, "fighters cannot walk through each other (gap=" + (s.f[1].x - s.f[0].x).toFixed(1) + ")");
  // Jab (lead) -> Uppercut = uppercut_r; Cross (rear) -> Uppercut = uppercut_l
  var s2 = mkFight(); s2.f[0].x = 240; s2.f[1].x = 340;
  run(s2, 1, press(BTN.JAB, 0)); run(s2, 22);
  run(s2, 1, press(BTN.UPPER, 0));
  ok(s2.f[0].move === "uppercut_r", "after lead jab, uppercut throws right uppercut (got " + s2.f[0].move + ")");
  run(s2, 35);
  run(s2, 1, press(BTN.CROSS, 0)); run(s2, 28);
  run(s2, 1, press(BTN.UPPER, 0));
  ok(s2.f[0].move === "uppercut_l", "after rear cross, uppercut throws left uppercut (got " + s2.f[0].move + ")");
})();

section("stance switching & custom animation overrides");
(function () {
  var s = mkFight({ profiles: [{ stance: "orthodox", heightScale: 1.12 }, { stance: "southpaw", heightScale: 0.90 }] });
  ok(s.f[0].stance === "orthodox" && s.f[1].stance === "southpaw", "initial fighter stances & heights load cleanly");
  ok(Math.abs(s.f[0].heightScale - 1.12) < 0.001 && Math.abs(s.f[1].heightScale - 0.90) < 0.001, "unique fighter heights stored in sim");
  run(s, 1, press(BTN.STANCE, 0));
  ok(s.f[0].stance === "southpaw", "BTN.STANCE switches orthodox -> southpaw");
  run(s, 16); run(s, 1, press(BTN.STANCE, 0));
  ok(s.f[0].stance === "orthodox", "BTN.STANCE switches southpaw -> orthodox");
  NS.animations.applyOverrides({ jab: { id: "jab", frames: 12, loop: false, markers: { activeStart: 3, activeEnd: 5 }, tracks: { "root.x": [[0, 0], [3, 9], [12, 0]] } } });
  ok(NS.animations.clips.jab.frames === 12, "custom animation override applies to engine");
  NS.animations.resetToDefaults();
  ok(NS.animations.clips.jab.frames === 16, "resetToDefaults restores default clip");
})();

section("online host <-> guest authoritative sync");
(function () {
  var host = mkFight({ twoPlayer: true, rounds: 1, roundSeconds: 20 });
  var guest = mkFight({ twoPlayer: true, rounds: 1, roundSeconds: 20 });
  host.f[0].x = 260; host.f[1].x = 320;
  var evCount = 0;
  for (var i = 0; i < 180; i++) {
    var hIn = (i === 5) ? BTN.JAB : (i === 12 ? BTN.CROSS : (i === 40 ? BTN.TAKEDOWN : 0));
    var gIn = (i === 2) ? BTN.STANCE : (i === 30 ? BTN.HIGH : (i % 6 === 0 ? BTN.GETUP : 0));
    NS.sim.step(host, [hIn, gIn]);
    if (host.events.length || i % 2 === 0 || i === 179) {
      var snap = NS.sim.snapshot(host);
      snap.events = host.events.slice();
      NS.sim.restore(guest, snap);
      evCount += snap.events.length;
    }
  }
  ok(NS.sim.checksum(host) === NS.sim.checksum(guest), "host and guest state checksums match 100% after 180 frames");
  ok(host.f[0].hp === guest.f[0].hp && host.f[1].hp === guest.f[1].hp, "host & guest HP match identically");
  ok(host.f[1].stance === guest.f[1].stance && guest.f[1].stance === "southpaw", "guest stance switch synced cleanly");
  ok(evCount > 0, "combat & grappling events relayed to guest (" + evCount + " events)");
})();

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
