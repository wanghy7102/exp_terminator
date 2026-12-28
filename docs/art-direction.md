# Art direction

Record approved resolution, silhouettes, palette, contrast, motion limits, asset provenance and references.

## Evidence

Record an asset inventory with source, creator, license, permitted uses, transformations, AI assistance and attribution. Include effects, fonts and audio. Capture normal and busy scenes, transitions and all interface states at actual gameplay scale. Compare before and after at matching seeds and times.

Check contrast against moving scenery, stable silhouettes, readable collectibles without color, coherent menus, intentional layering and motion comfort. Listen for clipping and repeated cues. Record any unavailable hardware or audio checks.

## M6 cinematic pixel art

Use an 800 × 480 logical canvas. The industrial skyline scrolls behind a dark combat lane. Warm sunset, furnace orange and an eclipsed cyan sky distinguish sectors. Hazard stripes mark edges. White highlights on steel contrast with the player's green silhouette and trailing red cloth. During damage immunity the player stays visible. Reduced motion suppresses camera shake.

The new sprites, terrain, skyline, projectile effects and title styling are AI-assisted code adaptations of the supplied project artwork. The PNGs in [assets](../assets/) were exported from the project’s original drawing code at commit `5e0048a`. The shared sheets and numbered sector images are now the editable sources. Actor art uses two-pixel cells. Fonts come from the system. No new external imagery, fonts or audio were bundled. Existing procedural audio is unchanged.

## M17 v0.3 sprite overhaul & provenance

Retired all Mario-themed and firing-Terminator frames (`small` Sarah, Mushroom, `?` crate, spent crate, breakable brick, `gunner`, and plasma cannon) from [assets/shared](../assets/shared/). Retained original frames were preserved verbatim, and new original 2-px-cell `#090c1b`-outlined frames were authored in-repo (zero external imagery):

- `player.png` (`360 × 40`, 9 frames): torso (`0`), bandana tails (`1–2`), idle/stride/passing/jump legs (`3–6`), and ladder climb poses (`7–8`).
- `machines.png` (`240 × 40`, 6 frames): melee `trooper` (`0`), melee `heavy` (`1`), leg step/stride (`2–3`), and hovering `drone` rotor frames (`4–5`).
- `items.png` (`200 × 40`, 5 frames): full/empty HUD hearts (`0–1`), active/depleted HUD Energy Shield (`2–3`), and floating chamfered Shield pickup badge (`4`).
- `tiles.png` (`520 × 40`, 13 frames): deck/edges/support/steel/double edge (`0–5`), ladder & top lip (`6–7`), lift platform deck (`8`), and idle/active Up & Down console button widgets (`9–12`).
- Reduced motion uses opaque cyan corner brackets (zero fractional-alpha haze or pulse) around Sarah and opaque chamfered pickup badges so silhouettes remain crisp and deterministic across platforms.
