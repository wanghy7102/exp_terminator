# Visual Design

Approved

- Logical canvas: `800x480` pixel-crisp 2D Phaser Canvas scaled with `FIT` + `CENTER_BOTH`.
- Cinematic 16-bit pixel art in `src/rendering/` adapted from the existing project sprites:
  - Stable, cached multi-layer parallax 2029 skyline with sector-distinct themes (LA Outskirts slate/purple, Cyberdyne Foundry ember/rust, Skynet Core cyan/navy).
  - High-contrast industrial ground, riveted bricks, glowing amber `?` supply crates, steel girders, and Extraction Gate.
  - Unmistakable Sarah Connor silhouette (olive tank top, cargo pants, red bandana, sunglasses, animated boots, visible equipped weapon) in both `big` and `small` sizes.
  - Chrome Terminator endoskeletons with crimson eyes (Trooper silver, Gunner dark gunmetal + plasma arm, Heavy liquid-chrome + wide visor) and mini health bar when damaged.
  - Classic red-spotted Mushroom and color-coded weapon crates (amber Shotgun, red Rocket Launcher, cyan Laser).
- The HUD pairs two pixel hearts with the numeric lives count. Weapon names include the matching sprite.
- Hazard stripes mark pit edges. Directional trails distinguish shots, with stepped fireballs and scattering debris on impacts.
- Reduced motion (`prefers-reduced-motion: reduce`) disables explosion camera shake.

## Acceptance

- [x] Visual framing and live gameplay verified in headless/visible Chromium.
