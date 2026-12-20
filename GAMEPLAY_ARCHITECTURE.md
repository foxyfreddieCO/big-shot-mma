# Big Shot MMA — Gameplay Codebase Architecture Guide

> **Purpose**: Single-file engineering reference for AI assistants & developers working on Big Shot MMA without reading 35k+ lines of source. Covers file map, Engine v1 + Engine v2 Animations hybrid architecture, Stencyl/OpenFL hooks, combat & grappling state machines, online P2P protocol, Big Shot MMA Studio integration, performance optimizations, and critical invariants.

---

## 1. High-Level Architecture (Engine v1 + Engine v2 Animations Hybrid)

Big Shot MMA is a zero-build static web game (deployable directly to **Vercel** or opened offline via `file://` using `config/offline-assets.js`).

- **Base Runtime (Engine v1)**: A compiled Haxe/OpenFL/Lime + Box2D Stencyl game (`scripts/BoxingPoki_customPreloader.js`, 10,761 lines, `600×337` logical canvas inside `#openfl-content`).
- **Engine v2 Keyframe Animation Layer (`engine/`)**: Lightweight data & keyframe interpolation system (`engine/core.js`, `engine/data/rig.js`, `engine/data/animations.js`, `engine/render/animator.js`, `config/animations-overrides.js`) ported from Engine v2. Drives **authentic-leg kicks tucked under shorts** in `combat-core.js` and **all grappling, knockdown-to-mount, recovery, celebration, and unconscious animations** in `grappling-engine.js`, all live-editable in **Big Shot MMA Studio** (`/Applications/Big Shot MMA Studio.app`).
- **Gameplay Engine Overlay (`scripts/combat-core.js`, 7,982 lines)**: Monkey-patches Stencyl's Haxe classes (`window.$hx_classes` / `window.__SB_HX__`) at runtime to add MMA striking, Engine v2 authentic-leg kicks, MMA knockdown → jump-to-mount, guard break, stun/rocked states, fighter archetypes, 8 venues, 20 fighters + CAFs, 16-bit UFC HUD, audio channel tracking, knockdown get-up (Boxing/Kickboxing), post-fight stats, and Online P2P hooks.
- **Grappling Engine (`scripts/grappling-engine.js`, 2,094 lines)**: Self-contained real-time grappling simulation rendered on a transparent 60fps pixel-art `<canvas>` (`#grp-live-canvas`) overlaid 1:1 over the Octagon using Engine v2 keyframe clips (`drawV2PoseFighter`) while safely hiding standing Box2D actors via `set_alpha(0)`.
- **Menu / Mode Shell**: Pure HTML/CSS/JS overlays mounted above `#noncontent` (`index.html`, `scripts/menu-controller.js`, `scripts/story-mode.js`, `scripts/tale-of-the-tape.js`, `scripts/event-poster.js`, `scripts/online-ui.js`).

---

## 2. File Map & Script Load Order (`index.html`)

All 25 game/engine/UI scripts in `<head>` use `defer` (parallel download, guaranteed document-order execution before `DOMContentLoaded`), and `lime.embed(...)` runs on `DOMContentLoaded`. Critical first-paint images (`main_menu_bg.jpg`, `sprite-120-0.png`, `sprite-128-0.png`, `font-80.png`, `fight_now_bg.jpg`) are preloaded in `<head>`.

| File | Lines | Responsibility |
|---|---:|---|
| `config/offline-assets.js` | auto | Base64 asset bundle (`window.__FILE_ASSETS__`, 969 assets) loaded **only** under `file://` or `?forceOffline=1`. Rebuilt via `sh rebuild_offline_assets.command`. |
| `config/asset-registry.json` & `.js` | 8,367 | Master registry (`window.BSMMA_REGISTRY`) of all 20 fighters (limbs, portraits, `limbOffsets`, `bodyScale`, `power`, `chin`, `takedown`, `takedownDef`, `submission`), 8 venues, 17 impact callout sprites, and audio paths. |
| `config/animations-overrides.json` & `.js` | 605 | User-authored keyframe overrides from Big Shot MMA Studio (`window.__BSMMA_ANIM_OVERRIDES__`), merged onto `engine/data/animations.js` at load. |
| `scripts/file-protocol-loader.js` | 162 | Intercepts `Image.src`, `HTMLMediaElement.src`, `XHR`, and `fetch` to serve `./assets/...` from `window.__FILE_ASSETS__` under `file://`. |
| `scripts/BoxingPoki_customPreloader.js` | 10,761 | Compiled Stencyl/OpenFL/Lime + Box2D engine. **Do not hand-edit gameplay logic here**; patch via `combat-core.js`. |
| `scripts/pixel-font.js` | 234 | `window.BSMMA_FONT` — renders crisp 16-bit bitmap text using `font-80.png` (synchronously reads `window.GAME_FONTS["80"]` & eagerly preloads `font-80.png` at boot). |
| `scripts/fighter-renderer.js` | 306 | `window.BSMMA_RENDERER` / `BSMMA_FIGHTER_RENDERER` — composes articulated 16-bit fighter rigs (`loadFighterLimbs`) and face-off sprites (`renderFighterFaceOff`) with in-flight image deduplication and `decoding="async"`. |
| `engine/core.js` | 55 | `window.BSMMA_ENGINE` namespace + math helpers (`clamp`, `lerp`). |
| `engine/data/rig.js` | 90 | Canonical fighter rig pivot/anchor layout (`right` / `left`) matching `fighter-renderer.js`. |
| `engine/data/animations.js` | 581 | All 36 keyframe clips (`high_kick`, `low_kick`, `knockdown`, `grp_shoot_*`, `grp_sprawl_*`, `grp_slam_*`, `grp_gnp_*`, `grp_sub_*`, `grp_kickoff_*`, `grp_standup_*`, `grp_recover_*`, `victory_celebrate_*`, `unconscious_*`, etc.). |
| `engine/render/animator.js` | 147 | Keyframe sampler (`sampleClip`) with cubic/linear easing and override support. |
| `scripts/combat-core.js` | 7,982 | **Core gameplay engine** (Stencyl hooks, Engine v2 authentic-leg kicks, MMA knockdown → jump-to-mount, HUD, AI, audio, cached per-fighter limb offsets, online sync, grappling bridge). |
| `scripts/grappling-engine.js` | 2,094 | **Grappling engine** (`window.BSMMA_GRAPPLING`): Takedown Sprawl, Mat Slam, Knockdown Jump-to-Mount (`follow_mount`), Ground & Pound, Submission Deny, 16-bit Circular Submission Wheel, Engine v2 pose renderer (`drawV2PoseFighter`), mobile morph buttons, and 40Hz Host / 60fps Guest prediction. |
| `scripts/gamepad-controller.js` | 466 | `window.BSMMA_GAMEPAD` — Xbox, PlayStation, & Nintendo Switch Pro/Joy-Con auto-detection, menu/fight/grappling synthetic key dispatch, 2-controller Local 2P, and dynamic button prompts. |
| `scripts/sound-fx.js` | 331 | `window.BSMMA_SFX` — Web Audio synthesized impacts, selects, blocks, bells. |
| `scripts/soundtrack-player.js` | 387 | `window.BSMMA_MUSIC` — menu & Post-Fight Stats music player with `visibilitychange` auto-pause and automatic fight-suppression recovery. |
| `scripts/event-poster.js` | 278 | Venue-themed vertical fight poster zoom (`IT'S TIME!` 7.5s intro, also plays fresh `its_time.mp3` on Rematch). |
| `scripts/tale-of-the-tape.js` | 1,713 | Pre-fight Tale of the Tape + Post-Fight Stats overlay (mounted in `#mma-tale-overlay` with `window.__POST_FIGHT_STATS_OPEN__ = true`), Judge Scorecards modal, and Online Rematch `(0/2 → 2/2)` voting. |
| `scripts/pride-wheel.js` | 497 | PRIDE Grand Prix tournament bracket & wheel UI. |
| `scripts/caf-engine.js` | 811 | Create-A-Fighter (CAF) editor, `localStorage` persistence, runtime sprite compositing, and Online CAF serialization. |
| `scripts/story-mode.js` | 1,587 | Story Career mode (training camp upgrades incl. `wrestling` & `jiujitsu`, Cagegram feed, rivalries, belt progression). |
| `scripts/online-net.js` | 980 | `window.BSMMA_ONLINE` — HTTP room signaling (`/api/online`), WebRTC P2P DataChannel, Mulberry32 seeded RNG, and message dispatch. |
| `scripts/online-ui.js` | 1,290 | `window.BSMMA_ONLINE_UI` — Public/Private lobbies, Fighter/Venue/Rules (`mma`/`kickboxing`/`boxing`) select, 3-2-1 countdown, rematch voting. |
| `scripts/menu-controller.js` | 1,863 | `window.BSMMA_MENU` — Screen router (`title_splash`, `main`, `fight_now`, `modes`, `grand_prix`, `settings`, `in_fight`), Extra Modes, and `syncCanvasState`. |
| `api/online.js` | 655 | Vercel Serverless Function backed by Upstash Redis (local dev equivalent: `online-dev-server.js`). |
| `vercel.json` | 20 | Serverless API headers (`no-store`) + 7-day static asset caching (`public, max-age=604800, stale-while-revalidate=86400`) for `/assets/(.*)`. |

---

## 3. Stencyl / OpenFL Engine Reference (Inside `combat-core.js`)

### Key Haxe Classes (`window.$hx_classes`)
- `com.stencyl.Engine` (`Engine.engine` — `gameAttributes.h`, `pause()`, `unpause()`, `isPaused()`, `sceneWidth`)
- `com.stencyl.behavior.Script` (`getCurrentSceneName()`, `getActorType(id)`, `getActorsOfType(t)`, `switchScene(id)`, `playSoundOnChannel(snd, ch)`, `startShakingScreen(mag, dur)`, `isKeyDown(ctrl)`, `simulateKeyPress(ctrl)`)
- `com.stencyl.models.GameModel` (scene IDs: `menu` = scene 3, `Exhibition` / `ring` / `Tutorial` = fight scenes)
- `openfl.display.BitmapData` (used for dynamic venue, glove, callout, Engine v2 kick, and HUD pixel buffers)

### Stencyl ActorType IDs
| ID | Actor | Notes |
|---:|---|---|
| `1, 7, 8` | Legacy Stencyl main menu buttons | Hidden offscreen (`-9999`) by `layoutMainMenu()` |
| `0, 6, 2, 14, 64, 76, 18, 20, 74, 72` | P1 limbs (`torso`, `head`, arms, thighs, shins) | Rear thigh `18` & shin `20` hidden during kicks; all hidden during grappling |
| `8, 12, 10, 16, 66, 81, 24, 85, 83, 26` | P2 limbs (`torso`, `head`, arms, thighs, shins) | Rear thigh `83` & shin `26` hidden during kicks; all hidden during grappling |
| `30` | Stun stars particle | Spawned by `spawnStunStars()` |
| `42` | Post-fight "NEXT / CONTINUE" button actor | Triggers `maybeDispatchModeComplete` / `handleQuickFightContinue` |
| `94` / `175` | Referee 10-count actors | Blocked/recycled during MMA knockdown-to-mount & wave-off finishes; active in Boxing & Kickboxing |
| `154` | Hit spark / sweat particle | Spawned on clean kicks |

### Patched Stencyl Behaviors
| Behavior | Role |
|---|---|
| `scripts.ActorEvents_0` (`AE0`) | P1 Torso / Movement / Block / Punching / Engine v2 Kick overlay draw (`getV2KickFrameBitmap`) |
| `scripts.ActorEvents_6` (`AE6`) | P1 Head — `_event_GroupGroup` handles P2 punches hitting P1, `+50` HP padding (`mmaPad1`/`guestPad1`) to prevent broken Box2D KO ragdolls in MMA/Guest, Guard drain, Online damage sync |
| `scripts.ActorEvents_8` (`AE8`) | P2 Torso / AI / 2P Controls / Engine v2 Kick overlay draw (`getV2KickFrameBitmap`) |
| `scripts.ActorEvents_12` (`AE12`) | P2 Head — `_event_GroupGroup` handles P1 punches hitting P2, `+50` HP padding (`mmaPad2`/`guestPad2`), uppercut spam diminishing returns, Guard drain |
| `scripts.ActorEvents_146` (`AE146`) | Knockdown / Get-up actor guard |
| `scripts.SceneEvents_3` (`SE3`) | `menu` scene — suppressed while `window.__TITLE_SPLASH_OPEN__` is false and custom HTML menu is active |
| `scripts.SceneEvents_11` (`SE11`) | Fight scene — `init`, HUD drawing (`whenDrawing`), round end, Continue button, grappling tick |
| `scripts.Design_26_26_OnScreenButton` | Native 4 mobile buttons (`BLOCK`, `UPPERCUT`, `CROSS`, `JAB`) — tracked in `state.osbActors`, suppressed in Online Mode & hidden during Grappling |

### Critical Stencyl `gameAttributes.h` Keys
- **Health & Stun**: `P1HP`, `P2HP`, `P1MaxHP`, `P2MaxHP`, `P1Stun`, `P2Stuned`, `P1PunchAccum`, `P2PunchAccum`
- **Fight Flow**: `Round`, `Timer`, `RoundOver`, `fightOver`, `P1out`, `p2out`, `canPunch`, `canPunch2`, `Paused`
- **Mode & Roster**: `2player`, `Exhibition`, `Career`, `DifficultyLevel` (`1`=Easy, `2`=Pro, `3`=Champ), `Player1Character`, `player2Character` *(note lowercase `p`!)*
- **Active Attacks**: `Jab`, `Cross`, `UpperCutL`, `UppercutR`, `Cross2`, `UppercutL2`, `UppercutR2`
- **Audio Channels**: `1`–`3` (combat hits/blocks), `sound-105..108` (punches/kicks/blocks), `sound-185.mp3` (crowd/victory roar tracked in `window.__BSMMA_VICTORY_ROAR__`). All channels tracked via patched `Script.playSoundOnChannel` and stopped by `window.stopAllFightAudio()` + `stopVictoryRoarAudio()`.

---

## 4. `scripts/combat-core.js` Section Map

| Lines | Subsystem |
|---:|---|
| `1–39` | **Pre-Lime Online Key Capture** (`ONLINE_CAPTURE_KEYS`) — registered before `lime.embed()` so Guest's keys never leak to OpenFL/P1. Yields when `__POST_FIGHT_STATS_OPEN__` or `__TALE_OF_TAPE_OPEN__`. |
| `180–410` | **Venue & Callout BitmapData Loader** (`loadPngBitmap`, all 8 venues, boxing ring/gloves, all 17 `callout_*.png` sprites). |
| `411–690` | **Fighter Sprite & CAF Swap Engine** — swaps fighter limb bitmaps onto Stencyl actors at fight init. |
| `691–810` | **Engine v2 Authentic-Leg Kick Renderer** (`getV2KickFrameBitmap`) — samples `high_kick`/`low_kick` clips from `BSMMA_ENGINE.animator`, draws `back_shin` first and ONLY the lower shorts half (`cutY = Math.floor(th * 0.48)`) of `limbs.torso` on top so legs tuck under shorts without overlapping the head/neck. Uses `Uint32Array` zero-skip baking. |
| `811–1360` | **UFC 5 Broadcast HUD Renderer** — Health bars with trailing damage, Broadcast Clock, Kick Stamina & Guard Integrity pills, Combo Bars, Knockdown Get-Up Capsule Bar (`drawUfcCapsuleBar` — shared with Grappling), and Dynamic Gamepad/Touch/Keyboard prompts. |
| `1361–1860` | **Combat State (`state`)**, Fighter Archetypes, Guard Integrity/Break system, Hit-Stop & Shockwaves, Audio Unlocker. |
| `2405–2520` | **MMA Knockdown → Jump-to-Mount** (`tryMmaKnockdownJumpMount`) + `dropFighterP1` / `dropFighterP2` (classic 10-count kept for Boxing, Kickboxing, and Tutorial; MMA leaps directly into `follow_mount` with crowd roar + `sound-107`). |
| `2610–3115` | **`performP1Kick` & `performP2Kick`** — Low kicks (checkable, leg-chop stun after 7), High kicks (blockable, KO/rocked drop). Disabled in `boxingMode`. |
| `3200–3920` | **Hooks & Bridges**: Audio tracker (`stopAllFightAudio`, `stopVictoryRoarAudio`), `OnScreenButton` patch, `exitFightToMenuScene()`, `window.__BSMMA_GRAPPLE_BRIDGE__`, cached per-fighter limb offset/scale application in `Engine.prototype.postUpdate`. |
| `4460–5450` | **`AE0`/`AE6` (P1) & `AE8`/`AE12` (P2)** update & hit processing, `mmaPad1`/`mmaPad2` +50 HP padding, Online authoritative HP sync. |
| `5500–6900` | **`SE11` Fight Scene**: Round start, Post-Fight dispatch (`maybeDispatchModeComplete`, `handleQuickFightContinue`), Broadcast HUD & Callouts draw pass, Dynamic Cornerman Advice. |
| `7000–7560` | **Online Runtime Receivers** (`BSMMA_ONLINE_APPLY_INPUT`, `_DMG`, `_HP`, `_GUARD`, `_STUN`, `_DROP`, `_GETUP_BAR`, `_SNAPSHOT`, `_LOCAL_KEY`) + 1P/2P Local keyboard listeners. |
| `7561–7982` | **`window.startCustomFight(...)`**, `syncMobileKickControls()`, and Story Tutorial launcher. |

---

## 5. `scripts/grappling-engine.js` Architecture

Runs on every fight frame via `BSMMA_GRAPPLING.tick(Engine, Script)` (called from `SE11`). Auto-disabled in Classic Boxing, Kickboxing, Tutorial, or whenever any menu overlay is open (`isAnyMenuOverlayOpen()`).

### State Machine (`gState.phase`)
1. **`idle`**: Standing fight. `G` (or Mobile `TAKEDOWN` / Controller `D-Up` or `L3`) calls `attemptTakedown(shooter)` if distance ≤ `265`. CPU shoots periodically scaled by fighter's `takedown` stat.
2. **`sprawl`** (`1.65s` clash): Attacker mashes `G` (`doSprawlDrive`); Defender mashes `Space` (`doSprawlStuff`). Plays `grp_shoot_entry`/`loop` & `grp_sprawl_entry`/`loop`. Meter `0` → `SPRAWL!` stand-up; `100` (or `≥ 58` on timeout) → `slam`.
3. **`slam`** (`320ms`): Plays `grp_slam_top` / `grp_slam_bottom` + `TAKEDOWN!` callout → enters `gnp`.
4. **`follow_mount`** (`540ms`): Triggered by `enterKnockdownMount(attackerSide)` on MMA standing knockdowns. Plays `knockdown` (`0 → 30`) for the downed fighter while attacker leaps into Full Mount → enters `gnp`.
5. **`gnp`** (Ground & Pound):
   - Top: `←`/`→` (`doTopStrike(1/2)` — plays `grp_gnp_punch_l`/`r`, lowers defender Escape by `-3.4%`, triggers crowd roar, counts strikes on Post-Fight Stats, HP ≤ 0 → `G&P TKO!`), `G`/`↑` → `enterSubmissionAttempt()`.
   - Bottom: Hold `↓`/`Z` (Block: `-75%` dmg, `BLOCKED!`, `+4.5%` Escape), Mash `Space` (`doBottomScrambleTap` → `100%` triggers `SCRAMBLE!`).
6. **`sub_deny`** (`850ms` offline / `1050ms` online): Telegraph lunge + pulsing gold ring + draining bar (`SUB ATTEMPT! PRESS SPACE TO DENY!`). Bottom presses `Space`/`↓`/`Z` (or taps any morphed gold `DENY!` mobile pad) after `120ms` grace → `DENIED!` stand-up!
7. **`sub`** (16-bit Circular Submission Wheel): Rasterized on a `96×96` offscreen `<canvas>` with `imageSmoothingEnabled = false`. Top moves red zone (`195°/s`), Bottom moves gold defender arc (`218°/s`, width shrinks `42° → 24°` as `ESC %` rises). `TAP 100%` → `SUBMISSION!` instant wave-off; `ESC 100%` → `SCRAMBLE!`.
8. **`finish_hold`** (`3000ms`): Winner plays `victory_celebrate_entry` → `victory_celebrate` while loser plays `unconscious_entry` → `unconscious` flat on the mat. No 10-count, no Coach Advice. Then `cleanup()` → `stopAllFightAudio()` + `stopVictoryRoarAudio()` → `Engine.engine.pause()` → Post-Fight Stats (with soundtrack resuming immediately).
9. **`recover`** (`240ms`): Plays `grp_kickoff_*`, `grp_standup_*`, or `grp_recover_*` back to standing → restores `setFightersVisible(true)` and `phase = "idle"`.

### Visuals & Mobile Layout
- `#bsmma-grapple-hud` (`z-index: 8600`) holds `#grp-live-canvas` (rendered via `drawV2PoseFighter` using `BSMMA_ENGINE.animator` + `BSMMA_ENGINE.rig`, no circular ground shadow) AND `#grp-mobile-overlay` (`z-index: 8700`, strictly **above** fighters).
- `alignMobileOverlayToCanvas()` pins `#grp-mobile-overlay` to `#openfl-content canvas`'s exact `getBoundingClientRect()` (fixes iPad 4:3 letterboxing), while `setFightersVisible(false)` hides the 4 native Stencyl mobile pads (`state.osbActors`).

---

## 6. Online Multiplayer Protocol (`online-net.js` + `online-ui.js` + `api/online.js`)

- **Model**: **Host (P1) is 100% Authoritative**; Guest (P2) renders the real native 60fps fight locally and receives authoritative combat & grappling state over WebRTC DataChannel.
- **Signaling**: `POST /api/online` (Upstash Redis on Vercel, in-memory `online-dev-server.js` locally) handles room create/join/poll, SDP offer/answer, and ICE candidates.
- **DataChannel Message Types (`msg.t`)**:
  - Standing Combat: `in` (input actions), `dmg` (authoritative hit HP), `hp` (sync), `guard` (guard meter/break), `stun` (rocked state), `drop` (authoritative knockdown), `getup_bar` (knockdown recovery), `snap` (periodic timer/stun/spacing sync), `round_over`, `fight_over`, `fight_stats` (exact stats + judge scorecards).
  - Grappling:
    - `grp_in` (Guest → Host): `shoot`, `drive`, `sprawl`, `strike`, `sub`, `deny` (honored with +220ms latency grace into `sub`), `block`, `escape`, `wheel`.
    - `grp_state` (Host → Guest, **40Hz / 25ms** + immediate on taps): `ph` (incl. `follow_mount`), `atk`, `mid`, `sp`, `esc`, `blk`, `hurt`, `stk`, `stkRem`, `subN`, `sdRem`, `sdDur`, `subSp`, `subT`, `subE`, `subZ`, `subM`, `p1Hp`, `p2Hp`, `ev`.
    - `grp_finish` (Host → Guest): simultaneous wave-off (`loser`, `label`, `isSub`, `subName`, `p1Hp`, `p2Hp`).
  - Guest runs **60fps local prediction + smooth interpolation** (`lerpAngleDeg` / `netTarget`) so P2 has zero wheel/strike/bar lag.
  - Lobby/Rematch: `fight_start` (with `matchSeed` for Mulberry32 deterministic RNG, `rules`, `p1Caf`, `p2Caf`), `rematch_vote` (`0/2 → 1/2 → 2/2`), `return_lobby`.

---

## 7. Big Shot MMA Studio (`/Applications/Big Shot MMA Studio.app`)

- Local Python editor (`studio_server.py` + `studio_ui.html`) serving `/game/*` directly from `/Users/colinsrodka/Documents/streetbeefs/`.
- Supports editing **Fighters** (stats, grappling ratings, `limbOffsets`, `bodyScale`, sprites), **Venues**, **Audio**, and **Animations** (`ENGINE V1 + V2 ANIMS` — edits `config/animations-overrides.json` & `.js` live, with Engine v1 active clips listed at the top, default `high_kick`).

---

## 8. Critical Invariants & Gotchas

1. **NEVER teleport or spin Box2D ragdoll torsos (`setX`/`setY`/`setAngularVelocity`)**: Joint-constrained bodies deadlock Box2D or launch fighters into the air (`setAngularVelocity` is in **radians/sec**!). Always hide standing actors via joint BFS + `set_alpha(0)` for custom animations.
2. **NEVER let Stencyl HP drop `<= 0` during MMA standing hits**: `mmaPad1`/`mmaPad2` (`+50` HP padding around `origP1HeadHit`/`origP2HeadHit`, disabled in Boxing, Kickboxing, and Tutorial) prevents Stencyl's native KO slow-mo and broken Box2D leg joints before `tryMmaKnockdownJumpMount` enters `follow_mount`.
3. **NEVER set `RoundOver = true` or `P1out`/`p2out = true` on a wave-off finish** (Submission / G&P TKO): `RefCount.prototype.init` immediately exits & recycles if grappling is active, `state.subFinishTimer` is set, or Post-Fight Stats is open. Pause `Engine.engine` behind Post-Fight Stats instead, and always `unpause()` in `exitFightToMenuScene()` / `startCustomFight()`.
4. **Soundtrack & Crowd Roar Lifecycle**: `soundtrack-player.js` checks `window.__POST_FIGHT_STATS_OPEN__` **before** `#mma-tale-overlay` (since Post-Fight Stats mounts inside `#mma-tale-overlay`) and clears `inFightSuppressed` automatically when returning to Post-Fight Stats or any menu. Always call `stopVictoryRoarAudio()` on Post-Fight open, Rematch, and fight exit.
5. **Title Splash & Pause → Home**: Preserve `window.__TITLE_SPLASH_OPEN__` on boot so `"Press Any Key"` never auto-skips; leaving a fight early via Pause → Home routes cleanly back to the HTML Main Menu instead of the legacy Stencyl Title scene.
6. **Online Mode Pre-Lime Key Capture**: Any new fight key added for Online Mode MUST be added to `ONLINE_CAPTURE_KEYS` at `scripts/combat-core.js:16` so OpenFL/Lime never sees Guest's raw keys.
7. **Read-Only Archives (NEVER MODIFY)**:
   - `/Users/colinsrodka/Documents/streetbeefs_archive_old_build`
   - `/Users/colinsrodka/Documents/streetbeefs_archive_pre_engine_rebuild_2026-12-14`
   - `/Users/colinsrodka/Documents/enginev2`
8. **Release Checklist**: After editing JS/CSS/assets:
   - Syntax-check with `node --check <file>`
   - Bump `?v=` query strings in `index.html`
   - Run `sh "/Users/colinsrodka/Documents/streetbeefs/rebuild_offline_assets.command"`
   - Push to `origin/main` (auto-deploys to Vercel).
