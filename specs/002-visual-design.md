# Visual Design

Approved (v0.3)

- Logical canvas: `800×480` pixel-crisp 2D Phaser Canvas scaled with `FIT` + `CENTER_BOTH`.
- Original 16-bit pixel art in `assets/` with high contrast against moving parallax skylines:
  - Stable, cached multi-layer parallax 2029 skyline with sector-distinct themes (LA Outskirts slate/purple, Cyberdyne Foundry ember/rust, Skynet Core cyan/navy).
  - Industrial decks, hazard-striped pit edges, solid steel girders, climbable ladders, moving lift platforms, clickable directional button widgets, and Extraction Gate.
  - **Single-size Sarah Connor** silhouette (olive tank top, cargo pants, red bandana, sunglasses, animated boots, visible equipped weapon) with idle, run, jump, ladder-climb, and ladder-fire poses. No `small` Sarah variant.
  - **Active Energy Shield** visual indicator around Sarah (subtle cyan/steel halo or rim that stays clearly visible while active and breaks cleanly on hit; under `prefers-reduced-motion: reduce`, disable pulse/flicker).
  - **Melee Terminators** with crimson eyes (`Trooper` silver, `Heavy` liquid-chrome + wide visor, clear damaged/1-stomp visual cue; `Gunner` retired) and mini health bars when damaged.
  - **Hovering Drones** positioned above ground spans with distinct rotor/thruster silhouette and downward emitter barrel/flash so players immediately read downward threat direction.
  - **Icon-style pickups** styled like `exp_space_shooter` badges/icons for `Shield`, `Shotgun`, `Rocket`, and `Laser` — each distinguishable by silhouette as well as color (no Mushrooms or `?` crates).
  - **Interactive lift widgets** (`lift-up` / `lift-down` buttons): minimum `32×32` logical px framed console buttons with unmistakable upward/downward arrows, idle vs. active/pressed states, and subtle tether/color cue matching their linked lift platform.
- The HUD pairs a life icon + numeric lives count, a **Shield active/depleted badge**, the active weapon icon + name, sector label, and score.
- Reduced motion (`prefers-reduced-motion: reduce`) disables explosion camera shake, weapon recoil, and animated shield pulse/flicker.

## Image Assets

Keep reusable artwork in [assets/shared](../assets/shared/) and sector-specific artwork in [assets/sectors](../assets/sectors/) under one-based folders `1/`, `2/`, and `3/`.

Each transparent shared PNG contains one row of `40 × 40` px frames. Preserve frame order from left to right when editing. Frame indices are locked in `src/rendering/sprites.ts` and `docs/art-direction.md`.

| Sheet          | v0.3 Frames (Locked in M17)                                                                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `player.png`   | `0` full torso, `1–2` bandana tails, `3` idle, `4` stride, `5` passing, `6` jump, `7–8` ladder climb A/B (`360 × 40`)                                                    |
| `machines.png` | `0` melee `trooper`, `1` melee `heavy`, `2` step legs, `3` stride legs, `4–5` hovering `drone` rotor-wide/narrow (`240 × 40`)                                            |
| `weapons.png`  | `0` `pistol`, `1` `shotgun`, `2` `laser`, `3` `rocket` (`160 × 40`)                                                                                                      |
| `items.png`    | `0` full heart, `1` empty heart, `2` HUD active Shield, `3` HUD depleted Shield, `4` floating Shield badge (`200 × 40`)                                                  |
| `tiles.png`    | `0` deck, `1` left edge, `2` right edge, `3` support, `4` steel, `5` double edge, `6` ladder, `7` ladder top, `8` lift, `9–10` button up/down, `11–12` active (`520×40`) |

_Retired from v0.2.0:_ Mushrooms, `?` supply crates, spent crates, breakable bricks, `small` Sarah frames, and `Gunner` Terminator plasma-arm frame.

Center each `32` px tile in its frame with `4` px padding. Actor parts use the top left of each frame as origin. Keep outline ink `#090c1b` for hit flashes.

Each sector `N` keeps `sector-N-sky.png`, `sector-N-city.png`, and `sector-N-factory.png` at half resolution (`240` px high) covering the `800` px viewport plus camera travel × layer speed, and native-size `sector-N-gate.png` (`56 × 86` px, trigger at `(12, 22)`).

[Register image URLs](../src/rendering/artwork.ts) relative to the module. Preload PNGs before enabling Start and preserve them as separate files in production builds. Offer Retry loading if any image fails to load. Transient effects, meters, text, and CSS remain procedural.

## Asset Provenance

All new v0.3 sprites (ladder poses, Drone, icon-style pickups, Shield visual, lift platform, and clickable Up/Down buttons) must be original pixel art authored in-repo with provenance documented in [docs/art-direction.md](../docs/art-direction.md). Do not copy external assets.

## Acceptance

- [x] Updated v0.3 PNG sheets match the table above with zero leftover Mushroom, `?` crate, breakable brick, `small` Sarah, or `Gunner` frames.
- [x] The [archive tests](../tests/browser/distribution.spec.ts) verify deployed PNGs match source PNGs at root and subpath.
- [x] Readable contrast, non-color-dependent pickup/widget silhouettes, active Shield visibility, and `>= 32×32` logical px button targets verified at actual gameplay scale (desktop and mobile).
- [x] Logical canvas visual baselines in [tests/visual/](../tests/visual/) refreshed and reviewed under `prefers-reduced-motion: reduce`.
