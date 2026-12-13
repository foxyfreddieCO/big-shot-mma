# Asset Registry & Standardized Naming

All fighters, venues, effects, audio, and engine sprite paths are centrally managed in:
- `config/asset-registry.json` (source-of-truth JSON)
- `config/asset-registry.js` (runtime `window.BSMMA_REGISTRY`)

## Retained Parity Fighters (20 Total — 1:1 Player 1 & Player 2 Parity)

| Standard ID | Folder | Display Name | P1 Engine ID | P2 Engine ID | Max HP | Power |
|---|---|---|---|---|---|---|
| `fighter_01` | `assets/fighters/01_jesus_sanchez` | JESUS SANCHEZ | `1` | `19` | 75 | 1.0 |
| `fighter_02` | `assets/fighters/02_max_holloway` | MAX HOLLOWAY | `2` | `11` | 120 | 0.7 |
| `fighter_03` | `assets/fighters/03_clubber_payne` | CLUBBER PAYNE | `3` | `3` | 75 | 1.0 |
| `fighter_04` | `assets/fighters/04_marcel_leonet` | MARCEL LEONET | `4` | `4` | 75 | 1.0 |
| `fighter_05` | `assets/fighters/05_death_sentence` | DEATH SENTENCE | `5` | `5` | 55 | 0.9 |
| `fighter_06` | `assets/fighters/06_alex_pereira` | ALEX PEREIRA | `6` | `6` | 80 | 1.0 |
| `fighter_07` | `assets/fighters/07_carl_lewison` | CARL LEWISON | `7` | `9` | 75 | 1.0 |
| `fighter_08` | `assets/fighters/08_ilia_topuria` | ILIA TOPURIA | `8` | `13` | 90 | 1.75 |
| `fighter_09` | `assets/fighters/09_joseph_kotey` | JOSEPH KOTEY | `9` | `14` | 75 | 1.0 |
| `fighter_10` | `assets/fighters/10_roddy_savage` | RODDY SAVAGE | `10` | `15` | 75 | 1.0 |
| `fighter_11` | `assets/fighters/11_conor_mcgregor` | CONOR MCGREGOR | `11` | `16` | 70 | 1.5 |
| `fighter_12` | `assets/fighters/12_mike_tyson` | MIKE TYSON | `12` | `17` | 75 | 1.5 |
| `fighter_13` | `assets/fighters/13_ray_roberts_jr` | RAY ROBERTS JR | `13` | `18` | 75 | 1.0 |
| `fighter_14` | `assets/fighters/14_alexander_volkanovski` | ALEXANDER VOLKANOVSKI | `14` | `23` | 75 | 0.9 |
| `fighter_15` | `assets/fighters/15_frankie_herring` | FRANKIE HERRING | `15` | `20` | 75 | 1.0 |
| `fighter_16` | `assets/fighters/16_islam_makhachev` | ISLAM MAKHACHEV | `17` | `24` | 90 | 1.1 |
| `fighter_17` | `assets/fighters/17_akira_harada` | AKIRA HARADA | `18` | `27` | 75 | 1.0 |
| `fighter_18` | `assets/fighters/18_sean_o_malley` | SEAN O’ MALLEY | `19` | `29` | 85 | 1.4 |
| `fighter_19` | `assets/fighters/19_dustin_poirier` | DUSTIN POIRIER | `20` | `28` | 90 | 1.3 |
| `fighter_20` | `assets/fighters/20_earnie_young` | EARNIE YOUNG | `21` | `30` | 75 | 1.0 |

## Standardized Fighter Sprite Naming Convention

Every fighter directory under `assets/fighters/<index>_<slug>/` follows an identical, predictable structure:

```text
assets/fighters/<index>_<slug>/
├── portrait.png                   # Unified 88x86 fighter portrait
├── player1/
│   ├── head.png                   # 160x142 damage sheet
│   ├── torso.png                  # 100x150 standing torso & shorts
│   ├── torso_ko.png               # 100x150 knocked-down torso
│   ├── front_upper_arm.png        # 120x61
│   ├── front_forearm.png          # 79x29 guard/idle
│   ├── front_forearm_punch.png    # 79x29 extended punch
│   ├── back_upper_arm.png         # 120x66
│   ├── back_forearm.png           # 79x29
│   ├── front_thigh.png            # 30x45
│   ├── front_shin.png             # 40x61
│   ├── back_thigh.png             # 30x45
│   ├── back_shin.png              # 40x61
│   └── select_card.png            # Legacy engine portrait slot
└── player2/
    └── (exact same 13 standardized filenames)
```

## Replacing or Updating Assets

Because assets are loaded directly from unpacked PNG files (no `.pak` archive):
1. Replace any PNG in-place (preserving dimensions & transparency), e.g. `assets/fighters/02_max_holloway/player1/head.png`.
2. Reload the browser — changes appear immediately without running any repacker.
