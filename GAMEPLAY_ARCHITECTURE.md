# Big Shot MMA — Gameplay Codebase Architecture Guide

> **Purpose**: Single-file engineering reference for AI assistants & developers revamping the gameplay engine without reading 37k+ lines of source. Covers file map, engine architecture, Stencyl/OpenFL hooks, combat & grappling state machines, online P2P protocol, input/mobile/gamepad systems, asset pipeline, and critical invariants.

---

## 1. High-Level Architecture

Big Shot MMA is a zero-build static web game (deployable directly to **Vercel** or opened offline via `file://` using `config/offline-assets.js`).

- **Base Runtime**: A compiled Haxe/OpenFL/Lime + Box2D Stencyl game (`scripts/BoxingPoki_customPreloader.js`, 10,761 lines, `600×338` logical canvas inside `#openfl-content`).
- **Gameplay Engine Overlay (`scripts/combat-core.js`, 7,876 lines)**: Monkey-patches Stencyl's Haxe classes (`window.$hx_classes` / `window.__SB_HX__`) at runtime to add MMA striking, procedural kicks, guard break, stun/rocked states, fighter archetypes, 8 venues, 20 fighters + CAFs, 16-bit UFC HUD, audio channel tracking, knockdown get-up, post-fight stats, and Online P2P hooks.
- **Grappling Engine (`scripts/grappling-engine.js`, 2,291 lines)**: Self-contained real-time grappling simulation rendered on a transparent 60fps pixel-art `<canvas>` (`#grp-live-canvas`) overlaid 1:1 over the Octagon while safely hiding the standing Box2D actors via `set_alpha(0)`.
- **Menu / Mode Shell**: Pure HTML/CSS/JS overlays mounted above `#noncontent` (`index.html`, `scripts/menu-controller.js`, `scripts/story-mode.js`, `scripts/tale-of-the-tape.js`, `scripts/event-poster.js`, `scripts/online-ui.js`).

---

## 2. File Map & Script Load Order (`index.html`)

| File | Lines | Responsibility |
|---|---:|---|
| `config/offline-assets.js` | auto | Base64 asset bundle (`window.__FILE_ASSETS__`, 969 assets) for `file://` offline play. Rebuilt via `sh rebuild_offline_assets.command`. |
| `config/asset-registry.json` & `.js` | ~8.3k | Master registry (`window.BSMMA_REGISTRY`) of all 20 fighters (limbs, portraits, `power`, `chin`, `takedown`, `takedownDef`, `submission`), 8 venues, 17 impact callout sprites, and audio paths. |
| `scripts/file-protocol-loader.js` | 162 | Resolves `./assets/...` URLs from `window.__FILE_ASSETS__` when opened via `file://`. |
| `scripts/BoxingPoki_customPreloader.js` | 10,761 | Compiled Stencyl/OpenFL/Lime + Box2D engine. **Do not hand-edit gameplay logic here** except minimal preloader tweaks; patch via `combat-core.js`. |
| `scripts/pixel-font.js` | 207 | `window.BSMMA_FONT` — renders crisp 16-bit bitmap text using `font-80.png`. |
| `scripts/fighter-renderer.js` | 292 | `window.BSMMA_FIGHTER_RENDERER` — composes articulated 16-bit fighter rigs (`loadFighterLimbs`) and face-off sprites (`renderFighterFaceOff`) from individual torso/head/arm/leg PNGs. |
| `scripts/sound-fx.js` | 331 | `window.BSMMA_SFX` — Web Audio synthesized impacts, selects, blocks, bells. |
| `scripts/soundtrack-player.js` | 367 | `window.BSMMA_MUSIC` — menu music player with mobile screen-off (`visibilitychange`) auto-pause. |
| `scripts/caf-engine.js` | 811 | Create-A-Fighter (CAF) editor, localStorage persistence, runtime sprite compositing, and Online CAF serialization. |
| `scripts/event-poster.js` | 278 | Venue-themed vertical fight poster zoom (`IT'S TIME!` 7.5s intro). |
| `scripts/tale-of-the-tape.js` | 1,710 | Pre-fight Tale of the Tape + Post-Fight Stats overlay (`#tot-post-overlay`), Judge Scorecards modal, and Online Rematch `(0/2 → 2/2)` button hooks. |
| `scripts/combat-core.js` | 7,876 | **Core gameplay engine** (all Stencyl hooks, striking, kicks, HUD, AI, audio, online strike/HP/drop sync, grappling bridge). |
| `scripts/grappling-engine.js` | 2,291 | **Grappling engine** (`window.BSMMA_GRAPPLING`): Takedown Sprawl, Mat Slam, Ground & Pound, 0.85s/1.05s Submission Deny, 16-bit Circular Submission Wheel, articulated limb renderer, mobile morph buttons, and 40Hz Host / 60fps Guest prediction. |
| `scripts/gamepad-controller.js` | 466 | `window.BSMMA_GAMEPAD` — Xbox, PlayStation, & Nintendo Switch Pro/Joy-Con auto-detection, menu/fight/grappling synthetic key dispatch, 2-controller Local 2P, and dynamic button prompts. |
| `scripts/story-mode.js` | 1,587 | Story Career mode (training camp upgrades incl. `wrestling` & `jiujitsu`, Cagegram feed, rivalries, belt progression). |
| `scripts/online-net.js` | 980 | `window.BSMMA_ONLINE` — HTTP room signaling (`/api/online`), WebRTC P2P DataChannel, Mulberry32 seeded RNG, and message dispatch. |
| `scripts/online-ui.js` | 1,290 | `window.BSMMA_ONLINE_UI` — Public/Private lobbies, Cool-Math-style random tags, Fighter/Venue/Rules (`mma`/`kickboxing`/`boxing`) select, 3-2-1 countdown, rematch voting. |
| `scripts/menu-controller.js` | 1,852 | `window.BSMMA_MENU` — Screen router (`title_splash`, `main`, `fight_now`, `modes`, `grand_prix`, `settings`, `in_fight`), Extra Modes (PRIDE GP, TUF, Classic Boxing, Training Lab, Kickboxing), and `syncCanvasState`. |
| `api/online.js` | 655 | Vercel Serverless Function backed by Upstash Redis (local dev equivalent: `online-dev-server.js`). |

---

## 3. Stencyl / OpenFL Engine Reference (Inside `combat-core.js`)

### Key Haxe Classes (`window.$hx_classes`)
- `com.stencyl.Engine` (`Engine.engine` — `gameAttributes.h`, `pause()`, `unpause()`, `isPaused()`, `sceneWidth`)
- `com.stencyl.behavior.Script` (`getCurrentSceneName()`, `getActorType(id)`, `getActorsOfType(t)`, `switchScene(id)`, `playSoundOnChannel(snd, ch)`, `startShakingScreen(mag, dur)`, `isKeyDown(ctrl)`, `simulateKeyPress(ctrl)`)
- `com.stencyl.models.GameModel` (scene IDs: `menu` = scene 3, `Exhibition` / `ring` / `Tutorial` = fight scenes)
- `openfl.display.BitmapData` (used for dynamic venue, glove, callout, and HUD pixel buffers)

### Stencyl ActorType IDs
| ID | Actor | Notes |
|---:|---|---|
| `1, 7, 8` | Legacy Stencyl main menu buttons | Hidden offscreen (`-9999`) by `layoutMainMenu()` |
| `14, 16, 18, 20` | P1 limbs (arms, rear thigh `18`, rear shin `20`) | Hidden during procedural kicks & grappling |
| `76, 81, 83, 26` | P2 limbs (arms, rear thigh `83`, rear shin `26`) | Hidden during procedural kicks & grappling |
| `30` | Stun stars particle | Spawned by `spawnStunStars()` |
| `42` | Post-fight "NEXT / CONTINUE" button actor | Triggers `maybeDispatchModeComplete` / `handleQuickFightContinue` |
| `94` | Referee 10-count screen actor | Triggered when `P1out` or `p2out` becomes `true` |
| `154` | Hit spark / sweat particle | Spawned on clean kicks |

### Patched Stencyl Behaviors
| Behavior | Role |
|---|---|
| `scripts.ActorEvents_0` (`AE0`) | P1 Torso / Movement / Block / Punching / Procedural Kick draw |
| `scripts.ActorEvents_6` (`AE6`) | P1 Head — `_event_GroupGroup` handles P2 punches hitting P1, HP/Stun/Guard drain, Online damage sync |
| `scripts.ActorEvents_8` (`AE8`) | P2 Torso / AI / 2P Controls / Procedural Kick draw |
| `scripts.ActorEvents_12` (`AE12`) | P2 Head — `_event_GroupGroup` handles P1 punches hitting P2, uppercut spam diminishing returns, Guard drain |
| `scripts.ActorEvents_146` (`AE146`) | Knockdown / Get-up actor guard |
| `scripts.SceneEvents_3` (`SE3`) | `menu` scene |
| `scripts.SceneEvents_11` (`SE11`) | Fight scene — `init`, HUD drawing (`whenDrawing`), round end, Continue button (`_event_Keyboard`, `_event_Click`) |
| `scripts.Design_26_26_OnScreenButton` | Native 4 mobile buttons (`BLOCK`, `UPPERCUT`, `CROSS`, `JAB`) — tracked in `state.osbActors`, suppressed in Online Mode & hidden during Grappling |

### Critical Stencyl `gameAttributes.h` Keys
- **Health & Stun**: `P1HP`, `P2HP`, `P1MaxHP`, `P2MaxHP`, `P1Stun`, `P2Stuned`, `P1PunchAccum`, `P2PunchAccum`
- **Fight Flow**: `Round`, `Timer`, `RoundOver`, `fightOver`, `P1out`, `p2out`, `canPunch`, `canPunch2`, `Paused`
- **Mode & Roster**: `2player`, `Exhibition`, `Career`, `DifficultyLevel` (`1`=Easy, `2`=Pro, `3`=Champ), `Player1Character`, `player2Character` *(note lowercase `p`!)*
- **Active Attacks**: `Jab`, `Cross`, `UpperCutL`, `UppercutR`, `Cross2`, `UppercutL2`, `UppercutR2`
- **Audio Channels**: `1`–`3` (combat hits/blocks), `sound-105..108` (punches/kicks/blocks), `sound-185.mp3` (victory crowd roar). All channels tracked via patched `Script.playSoundOnChannel` and stopped by `window.stopAllFightAudio()`.

---

## 4. `scripts/combat-core.js` Section Map

| Lines | Subsystem |
|---:|---|
| `1–40` | **Pre-Lime Online Key Capture** (`ONLINE_CAPTURE_KEYS`) — registered synchronously BEFORE `lime.embed()` so Guest's keys never leak to OpenFL/P1. Yields when `__POST_FIGHT_STATS_OPEN__` or `__TALE_OF_TAPE_OPEN__`. |
| `211–440` | **Venue & Callout BitmapData Loader** (`loadPngBitmap`, all 8 venues, boxing ring/gloves, all 17 `callout_*.png` sprites). |
| `441–716` | **Fighter Sprite & CAF Swap Engine** — swaps fighter limb bitmaps onto Stencyl actors at fight init. |
| `717–872` | **Procedural 16-bit Kick Renderer** — renders animated high/low kicks directly over hidden rear leg actors (`[18,20]` / `[83,26]`). |
| `873–1418` | **UFC 5 Broadcast HUD Renderer** — Health bars with trailing damage, Broadcast Clock, Kick Stamina & Guard Integrity pills, Combo Bars (both P1 & P2 sides), Knockdown Get-Up Capsule Bar (`drawUfcCapsuleBar` — shared with Grappling!), and Dynamic Gamepad/Touch/Keyboard prompts. |
| `1419–1840` | **Combat State (`state`)**, Fighter Archetypes (`ko_artist`, `iron_chin`, `counter_striker`, etc.), Guard Integrity/Break system, Hit-Stop & Shockwaves. |
| `2430–2619` | **Impact Callout System** (`CALLOUT_SPRITE_MAP`, `pushCallout`) + `dropFighterP1` / `dropFighterP2` (gated by `allowHostDrop` on Online Guest!). |
| `2621–3115` | **`performP1Kick` & `performP2Kick`** — Low kicks (checkable, leg-chop stun after 7), High kicks (blockable, KO/rocked drop). Disabled in `boxingMode`. |
| `3116–3200` | **Knockdown Get-Up** (`triggerP1GetUpTap`, `triggerP2GetUpTap`). |
| `3201–3760` | **Hooks & Bridges**: Audio tracker (`stopAllFightAudio`), `OnScreenButton` patch, `exitFightToMenuScene()`, `window.__BSMMA_GRAPPLE_BRIDGE__` (`setFightersVisible`, `finishFight`, `recordStrike`, `crowdRoar`, `shake`). |
| `4470–5240` | **`AE6` (P1 Head) & `AE12` (P2 Head)** hit processing, damage scaling, Online authoritative HP sync. |
| `5519–6700` | **`SE11` Fight Scene**: Round start, Post-Fight dispatch (`maybeDispatchModeComplete`, `handleQuickFightContinue`), Broadcast HUD & Callouts draw pass, Tutorial prompts. |
| `7000–7455` | **Online Runtime Receivers** (`BSMMA_ONLINE_APPLY_INPUT`, `_DMG`, `_HP`, `_GUARD`, `_STUN`, `_DROP`, `_GETUP_BAR`, `_SNAPSHOT`, `_LOCAL_KEY`) + 1P/2P Local keyboard listeners. |
| `7457–7876` | **`window.startCustomFight(...)`**, `syncMobileKickControls()`, and scene curtain helpers. |

---

## 5. `scripts/grappling-engine.js` Architecture

Runs on every fight frame via `BSMMA_GRAPPLING.tick(Engine, Script)` (called from `SE11`). Auto-disabled in Classic Boxing, Kickboxing, Tutorial, or whenever any menu overlay is open (`isAnyMenuOverlayOpen()`).

### State Machine (`gState.phase`)
1. **`idle`**: Standing fight. `G` (or Mobile `TAKEDOWN` / Controller `D-Up` or `L3`) calls `attemptTakedown(shooter)` if distance ≤ `265`. CPU shoots periodically scaled by fighter's `takedown` stat.
2. **`sprawl`** (`1.65s` clash): Attacker mashes `G` (`doSprawlDrive`); Defender mashes `Space` (`doSprawlStuff`). Meter `0` → `SPRAWL!` stand-up; `100` (or `≥ 58` on timeout) → `slam`.
3. **`slam`** (`320ms`): Mat slam animation + `TAKEDOWN!` callout → enters `gnp`.
4. **`gnp`** (Ground & Pound):
   - Top: `←`/`→` (`doTopStrike(1/2)` — lowers defender Escape by `-3.4%`, triggers crowd roar, counts strikes on Post-Fight Stats, HP ≤ 0 → `G&P TKO!`), `G`/`↑` → `enterSubmissionAttempt()`.
   - Bottom: Hold `↓`/`Z` (Block: `-75%` dmg, `BLOCKED!`, `+4.5%` Escape), Mash `Space` (`doBottomScrambleTap` → `100%` triggers `SCRAMBLE!`).
5. **`sub_deny`** (`850ms` offline / `1050ms` online): Telegraph lunge + pulsing gold ring + draining bar (`SUB ATTEMPT! PRESS SPACE TO DENY!`). Bottom presses `Space`/`↓`/`Z` (or taps any morphed gold `DENY!` mobile pad) after `120ms` grace → `DENIED!` stand-up! CPU deny chance scales by HP % (`~76%` fresh, `0%` below 22% HP).
6. **`sub`** (16-bit Circular Submission Wheel): Rasterized on a `96×96` offscreen `<canvas>` with `imageSmoothingEnabled = false`. Top moves red zone (`195°/s`), Bottom moves gold defender arc (`218°/s`, width shrinks `42° → 24°` as `ESC %` rises). `TAP 100%` → `SUBMISSION!` instant wave-off; `ESC 100%` → `SCRAMBLE!`.
7. **`finish_hold`** (`1.65s`): Winner stands raising arms while loser lies flat on the mat (`matY + 12 * scale`). No 10-count, no Coach Advice. Then `cleanup()` → `stopAllFightAudio()` → `Engine.engine.pause()` → Post-Fight Stats.
8. **`recover`** (`240ms`): Smooth separation back to standing → restores `setFightersVisible(true)` and `phase = "idle"`.

### Visuals & Mobile Layout
- `#bsmma-grapple-hud` (`z-index: 8600`) holds `#grp-live-canvas` (articulated 1:1 limb rigs matching `fighter-renderer.js` neck/elbow geometry) AND `#grp-mobile-overlay` (`z-index: 8700`, strictly **above** fighters!).
- `alignMobileOverlayToCanvas()` pins `#grp-mobile-overlay` to `#openfl-content canvas`'s exact `getBoundingClientRect()` (fixes iPad 4:3 letterboxing), while `setFightersVisible(false)` hides the 4 native Stencyl mobile pads (`state.osbActors`) so buttons never overlap.

---

## 6. Online Multiplayer Protocol (`online-net.js` + `online-ui.js` + `api/online.js`)

- **Model**: **Host (P1) is 100% Authoritative**; Guest (P2) renders the real native 60fps fight locally and receives authoritative combat & grappling state over WebRTC DataChannel.
- **Signaling**: `POST /api/online` (Upstash Redis on Vercel, in-memory `online-dev-server.js` locally) handles room create/join/poll, SDP offer/answer, and ICE candidates.
- **DataChannel Message Types (`msg.t`)**:
  - Standing Combat: `in` (input actions), `dmg` (authoritative hit HP), `hp` (sync), `guard` (guard meter/break), `stun` (rocked state), `drop` (authoritative knockdown), `getup_bar` (knockdown recovery), `snap` (periodic timer/stun/spacing sync), `round_over`, `fight_over`, `fight_stats` (exact stats + judge scorecards).
  - Grappling:
    - `grp_in` (Guest → Host): `shoot`, `drive`, `sprawl`, `strike`, `sub`, `deny` (honored with +220ms latency grace into `sub`), `block`, `escape`, `wheel`.
    - `grp_state` (Host → Guest, **40Hz / 25ms** + immediate on taps): `ph`, `atk`, `mid`, `sp`, `esc`, `blk`, `hurt`, `stk`, `stkRem`, `subN`, `sdRem`, `sdDur`, `subSp`, `subT`, `subE`, `subZ`, `subM`, `p1Hp`, `p2Hp`, `ev`.
    - `grp_finish` (Host → Guest): simultaneous wave-off (`loser`, `label`, `isSub`, `subName`, `p1Hp`, `p2Hp`).
  - Guest runs **60fps local prediction + smooth interpolation** (`lerpAngleDeg` / `netTarget`) so P2 has zero wheel/strike/bar lag.
  - Lobby/Rematch: `fight_start` (with `matchSeed` for Mulberry32 deterministic RNG, `rules`, `p1Caf`, `p2Caf`), `rematch_vote` (`0/2 → 1/2 → 2/2`), `return_lobby`.

---

## 7. Critical Invariants & Gotchas (Read Before Revamping!)

1. **NEVER teleport or spin Box2D ragdoll torsos (`setX`/`setY`/`setAngularVelocity`)**: Joint-constrained bodies deadlock Box2D or launch fighters into the air (`setAngularVelocity` is in **radians/sec**!). Always hide standing actors via joint BFS + `set_alpha(0)` for custom animations.
2. **NEVER set `RoundOver = true` or `P1out`/`p2out = true` on a wave-off finish** (Submission / G&P TKO): Setting `p2out`/`P1out` spawns the 10-count Referee (`ActorType 94`), and `RoundOver = true` triggers Coach Advice & cycling bell rounds. Pause `Engine.engine` behind Post-Fight Stats instead, and always `unpause()` in `exitFightToMenuScene()` / `startCustomFight()`.
3. **NEVER call `exitFightToMenuScene()` behind Post-Fight Stats** while a rematch might launch, and ALWAYS guard `setMainMenuVisible` / `syncCanvasState` with `__FIGHT_LAUNCH_GRACE_UNTIL__` + `BSMMA_IS_IN_FIGHT_SCENE()` so stale `menu` scene callbacks never kick a newly starting fight back to Main Menu.
4. **Online Mode Pre-Lime Key Capture**: Any new fight key added for Online Mode MUST be added to `ONLINE_CAPTURE_KEYS` at `scripts/combat-core.js:16` so OpenFL/Lime never sees Guest's raw keys.
5. **Global Mode Flags**: Clear `window.__EXTRA_MODE_FIGHT__`, `window.__ONLINE_FIGHT_ACTIVE__`, `window.__ONLINE_ROLE__`, `window.__GRAND_PRIX_FIGHT__`, and call `BSMMA_GRAPPLING.cleanup()` + `clearOnlineRngSeed()` on every fight exit/disconnect.
6. **Never modify `/Users/colinsrodka/Documents/streetbeefs_archive_old_build`** (read-only backup).
7. **Release Checklist**: After editing JS/CSS/assets:
   - Syntax-check with `node --check <file>`
   - Bump `?v=` query strings in `index.html`
   - Run `sh "/Users/colinsrodka/Documents/streetbeefs/rebuild_offline_assets.command"`
   - Push to `origin/main` (auto-deploys to Vercel).

---

## 8. Recommended Path for a Gameplay Engine Revamp

If replacing the Stencyl/Box2D fight runtime (`BoxingPoki_customPreloader.js` + `combat-core.js` patches) with a clean custom HTML5 Canvas 2D engine:
- **Keep as-is**: `index.html` menu shells, `menu-controller.js`, `story-mode.js`, `tale-of-the-tape.js`, `event-poster.js`, `caf-engine.js`, `fighter-renderer.js`, `pixel-font.js`, `sound-fx.js`, `soundtrack-player.js`, `gamepad-controller.js`, `online-net.js`, `online-ui.js`, `api/online.js`, and `config/asset-registry.json`.
- **Replace**: Only the Stencyl fight scene + `combat-core.js` hooks, implementing the exact external contract expected by the shell:
  - `window.startCustomFight(p1Char, p2Char, difficulty, venue, twoPlayer, opts)`
  - `window.exitFightToMenuScene()`, `window.stopAllFightAudio()`, `window.BSMMA_IS_IN_FIGHT_SCENE()`
  - `window.showTaleOfTheTape(...)` / `window.showPostFightStats(...)` callbacks
  - `window.BSMMA_ONLINE_LOCAL_KEY` + `window.BSMMA_ONLINE_APPLY_*` hooks (or a unified rollback/lockstep/host-authoritative netcode layer over `BSMMA_ONLINE.sendData`).
  - Fighter limb rigs can be rendered directly with `BSMMA_FIGHTER_RENDERER.loadFighterLimbs()` (already proven at 60fps in `grappling-engine.js`!).
