# Asset Loading Architecture

## Unpacked Direct PNG Loading (No `.pak` Archive)

In the original build, `scripts/BoxingPoki_customPreloader.js` loaded a gzip-packed `lib/default.pak` archive via `lime.utils.PackedAssetLibrary`.

In this clean development build:
- **`lib/default.pak` has been completely removed.** There is zero fallback to any `.pak` file.
- `ManifestResources.init` in `scripts/BoxingPoki_customPreloader.js` now constructs a `version: 3` Lime `AssetManifest` directly from `window.BSMMA_REGISTRY.manifestAssets` (defined in `config/asset-registry.js`) and registers a standard `lime.utils.AssetLibrary`.
- Every Stencyl engine asset ID (such as `assets/graphics/1x/sprite-7-0.png`) is mapped to its clean, standardized path under `assets/` (such as `assets/fighters/01_jesus_sanchez/player1/head.png`) with `"preload": true`.
- Audio files are loaded directly from `assets/audio/sound-*.mp3` / `.ogg`.
- Combat callouts and referee backdrops are loaded directly from `assets/effects/` and `assets/venues/` via `window.BSMMA_REGISTRY`.

## Running Locally (Important Note on `file://` vs Local HTTP)

Because browsers enforce CORS restrictions on `XMLHttpRequest` / `fetch` for `file://` URLs when loading unpacked `.mbs`/`.scn`/`.png` files, launch the clean dev build using a local static HTTP server:
- **Double-click `launch.command`** (starts `python3 -m http.server 8765` and opens `http://localhost:8765/index.html`), OR
- Run `python3 -m http.server 8765` inside the `Big Shot MMA Dev` folder and open `http://localhost:8765/index.html`.

## Adding New Assets Safely

1. Place the new PNG/audio file in the appropriate `assets/` subfolder.
2. Register its path in `config/asset-registry.json` and `config/asset-registry.js`.
3. If overriding a Stencyl engine sprite slot, update the matching `id` entry's `path` in `manifestAssets`.
