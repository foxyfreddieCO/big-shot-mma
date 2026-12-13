# Removed Content & Preserved Systems

## Removed Game Modes & Features
- **Story / Career Mode**: Removed `career-mode.js`, all Career Hub/Camp/Rankings/CageGram/Trophies/Rivalry UI, and `story_*.png` backgrounds.
- **Extra Game Modes & Tournaments**: Removed `extra-modes.js`, `grandprix-mode.js`, PRIDE Grand Prix, Endless Survival, One-Shot KO, Kicks Only, Classic Boxing, Ironman War, Turbo Hyper, Sparring Lab, Boss Rush, TUF Mode, `gp_trophy.png`, `btn_grandprix*.png`, `btn_modes*.png`, and `boxing_glove_*.png`. *(The `Modes` tab is intentionally retained as an empty functional stub.)*
- **Create-A-Fighter (CAF)**: Removed `caf-engine.js`, `assets/caf_base/`, and `caf_base_bundle.js`.
- **Tale of the Tape & Broadcast Overlays**: Removed `tale-of-the-tape.js` and `assets/sfx/tale_of_the_tape.mp3`.
- **Loading Screen**: Removed `#bsmma-loading-screen` and `loading_ufc_belt.png`.
- **Extra Modded Venues**: Removed White House (`whitehouse`), Tokyo (`tokyo`), Las Vegas (`vegas`), PRIDE FC (`pride`), Colosseum (`colosseum`), TUF (`tuf`), and `logo_freedom250.png`.
- **Legacy Packaging & Modding Tools**: Removed `lib/default.pak`, `assets/offline-bundle.js`, `sw.js`, `mod_studio/`, `art_workspace/`, `tools/`, and `.orig/`.

## Removed Characters (Strict 1:1 P1↔P2 Parity Enforced)

### Removed P2-Only Characters (9)
- P2 ID `1` — PAVOL KOVAC (no P1 variant)
- P2 ID `2` — RICARDO MONZON (no P1 variant)
- P2 ID `7` — TONY ARDIZZONE (no P1 variant)
- P2 ID `8` — IGOR VALINSKY (no P1 variant)
- P2 ID `10` — BILLY WEBBER (no P1 variant)
- P2 ID `12` — KIM YO-SOO (no P1 variant)
- P2 ID `21` — HUBERTO RIOS (no P1 variant)
- P2 ID `22` — DARNELL TONEY (no P1 variant)
- P2 ID `26` — HOWARD MASON (no P1 variant)

### Removed P1-Only Characters (2)
- P1 ID `16` — ZHANG QING (no P2 variant)
- P1 ID `22` — RICKY COOPER (no P2 variant)

*Note: To prevent Stencyl's compiled `.mbs` actor definitions and Box2D default-animation joint anchors from breaking on startup, the 143 unused engine sprite slots belonging to removed characters are aliased in `manifestAssets` to `fighter_01`'s matching native-dimension limb PNGs. Zero removed character artwork is stored on disk.*

## Intentionally Preserved Systems
- **Core MMA Gameplay Engine (`scripts/combat-core.js`)**: Punches, low/high kicks, guard break, counters, 10s clapper, hit-stop, KO slow-motion, adaptive AI, 3-judge scoring, knockdown get-up bar, 1P vs CPU and 2P Local modes.
- **Base Venues (2)**: `UFC Octagon` (`ufc`) and `Streetbeefs` (`streetbeefs`).
- **20 Parity Fighters**: All 20 fighters that have both valid P1 and P2 variants, including their retained custom names & stat overrides.
- **Functional Menu Architecture (`scripts/menu-controller.js`)**: Main Menu (`Fight Now`, `Modes`, `Settings`), Character/Venue/Difficulty selection, Audio Mute toggle, and Post-Fight Summary — visually stripped down and ready for the EA Sports UFC redesign.
