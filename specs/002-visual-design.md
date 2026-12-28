# Visual Design

Approved

- Logical canvas: `800x480` pixel-crisp 2D Phaser Canvas scaled with `FIT` + `CENTER_BOTH`.
- Cinematic 16-bit pixel art in `assets/` adapted from the existing project sprites:
  - Stable, cached multi-layer parallax 2029 skyline with sector-distinct themes (LA Outskirts slate/purple, Cyberdyne Foundry ember/rust, Skynet Core cyan/navy).
  - High-contrast industrial ground, riveted bricks, glowing amber `?` supply crates, steel girders, and Extraction Gate.
  - Unmistakable Sarah Connor silhouette (olive tank top, cargo pants, red bandana, sunglasses, animated boots, visible equipped weapon) in both `big` and `small` sizes.
  - Chrome Terminator endoskeletons with crimson eyes (Trooper silver, Gunner dark gunmetal + plasma arm, Heavy liquid-chrome + wide visor) and mini health bar when damaged.
  - Classic red-spotted Mushroom and color-coded weapon crates (amber Shotgun, red Rocket Launcher, cyan Laser).
- The HUD pairs two pixel hearts with the numeric lives count. Weapon names include the matching sprite.
- Hazard stripes mark pit edges. Directional trails distinguish shots, with stepped fireballs and scattering debris on impacts.
- Reduced motion (`prefers-reduced-motion: reduce`) disables explosion camera shake.

## Image assets

Use the same root layout as `exp_space_shooter`. Keep reusable artwork in [assets/shared](../assets/shared/) and sector-specific artwork in [assets/sectors](../assets/sectors/) under one-based folders `1/`, `2/` and `3/`. Enemies shared by the three sectors use one sheet.

Each transparent shared PNG contains one row of 40 × 40 px frames. Preserve the frame order from left to right when editing the images.

| Sheet          | Frames                                                                                                            |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| `player.png`   | Full and small torsos, two bandana poses, full idle, stride, passing and jump legs, small idle, run and jump legs |
| `machines.png` | Trooper, gunner, heavy, cannon, step and stride                                                                   |
| `weapons.png`  | Pistol, shotgun, laser and rocket                                                                                 |
| `items.png`    | Mushroom, full heart and empty heart                                                                              |
| `tiles.png`    | Deck, left edge, right edge, support, brick, steel, supply crate, spent crate and double edge                     |

Center each 32 px tile in its frame with 4 px of padding. Actor parts use the top left of each frame as their origin. Keep the outline ink `#090c1b` for hit flashes.

Each sector N has `sector-N-sky.png`, `sector-N-city.png` and `sector-N-factory.png` at half resolution, 240 px high. The scaled width must cover the 800 px viewport plus the camera travel multiplied by the layer speed. The native-size `sector-N-gate.png` is 56 × 86 px with the trigger starting at (12, 22).

[Register image URLs](../src/rendering/artwork.ts) relative to the module. Preload the PNGs before enabling the start button and preserve them as separate files in production builds. If an image fails to load, offer Retry loading before starting the simulation. Transient effects, meters, text and CSS remain procedural.

## Acceptance

- [x] [Issue #19](https://github.com/wanghy7102/exp_terminator/issues/19) — the [archive tests](../tests/browser/distribution.spec.ts) compare the images loaded from both deployment paths against the source PNGs.

- [x] Visual framing and live gameplay verified in headless/visible Chromium.

## M9 motion and baselines

Apply up to four logical pixels of weapon recoil during the muzzle flash. Disable recoil and camera shake under reduced motion. Compare the opening player and supply crate against [logical canvas crops](../tests/visual/) before CSS scaling.
