# Project Structure — Big Shot MMA (Clean Dev Build)

This folder is a completely independent, self-contained development build of **Big Shot MMA**. It has zero dependencies on the original build directory and can be moved anywhere (such as `~/Documents`) and launched directly via `launch.command` or any local static HTTP server.

## Top-Level Layout

```text
Big Shot MMA Dev/
├── index.html                  # Stripped-down semantic HTML shell & minimal structural CSS
├── launch.command              # One-click macOS local HTTP server launcher
├── favicon.png                 # Browser tab icon
├── assets/
│   ├── fighters/               # 20 parity fighters (01_... through 20_...), each with portrait.png, player1/, player2/
│   ├── venues/                 # Base venue previews, octagon rings & ref backdrops (UFC Octagon, Streetbeefs)
│   ├── backgrounds/            # Arena & menu backdrop PNGs
│   ├── UI/                     # Bitmap font sheets (.png/.fnt) and core engine UI sprites
│   ├── effects/                # Hit sparks, blood/sweat, referee, impact callout PNGs
│   ├── audio/                  # Sound effects & arena audio (.mp3 / .ogg)
│   ├── data/                   # Unpacked Stencyl scene/actor metadata (.mbs, .scn, .hx)
│   └── misc/                   # Remaining engine sprites + shared 1x1 stub for removed character slots
├── config/
│   ├── asset-registry.json     # Human-readable centralized asset & fighter registry
│   ├── asset-registry.js       # Browser global (window.BSMMA_REGISTRY) loaded before engine boot
│   ├── fighter-overrides.json  # Retained fighter stats & names for the 20 parity fighters
│   └── fighter-overrides.js    # Browser global (window.__CUSTOM_FIGHTERS__)
├── scripts/
│   ├── BoxingPoki_customPreloader.js  # Patched Stencyl/Lime runtime loading unpacked assets directly (no .pak)
│   ├── combat-core.js          # Core MMA combat, kicks, guard break, AI, 3-judge scoring & fight HUD
│   ├── menu-controller.js      # Presentation-free menu navigation & selection logic
│   ├── game-fonts.js           # Bitmap font glyph metrics
│   └── poki-sdk.js             # Offline Poki SDK shim
└── documentation/
    ├── PROJECT_STRUCTURE.md
    ├── ASSET_REGISTRY.md
    ├── ASSET_LOADING.md
    └── REMOVED_CONTENT.md
```
