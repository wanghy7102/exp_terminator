# Product Requirements

Revised for v0.3 — Pending owner approval (supersedes v0.2.0 Mario-themed baseline once approved)

A browser-based side-scrolling action platformer featuring **Sarah Connor** fighting melee **Terminators** and hovering **Drones** across 3 redesigned multi-level sectors on desktop and mobile viewports.

## Supported Devices, Inputs & Preferences

- **Desktop:** Keyboard controls for movement, jumping, ladder climbing, firing, and pause, plus mouse click on visible interactive widget buttons in the canvas (see [Input & Controls](004-input-controls.md)).
- **Mobile / coarse pointers:** Multi-touch control pad below the playfield (`Up`/`Down`/`Left`/`Right`, `Jump`, `Fire`, `Pause`) plus direct canvas tap on visible widget buttons.
- **Screen flow:** `title` → `playing` ↔ `paused`, `stageClear` transitions between sectors, `victory` after sector 3, and `gameover` when lives reach zero (see [UI & Navigation](005-ui-navigation.md)).
- **Preferences & lifetime:** Run state (score, lives, shield, weapon, sector) is session-scoped and resets on restart/new run. Mute preference persists in versioned browser storage (`exp-terminator:preferences:v1`), and OS `prefers-reduced-motion: reduce` disables camera shake, weapon recoil, and shield pulse/flicker (see [Audio](003-audio.md), [Visual Design](002-visual-design.md)).

## Core Requirements

- **Single-size Sarah Connor:** Sarah remains one consistent full-size silhouette (`24×46` logical px) throughout play. Mario shrinking, `?` supply crates, Mushrooms, and breakable brick head-bumping are removed.
- **1-hit Energy Shield + 3 Lives:** Sarah starts each sector and each new life with `1` Shield active _(proposal)_ and `3` lives. Taking damage while shielded breaks the Shield with knockback and brief invulnerability; taking damage unshielded costs `1` life. Falling into a pit bypasses the Shield and costs `1` life.
- **Icon-style collectibles:** Floating icon-style pickups (matching the `exp_space_shooter` style) appear directly in the world and collect on overlap: **Shield** (restores active Shield, or awards bonus points if already shielded) and weapons (**Shotgun**, **Rocket Launcher**, **Laser**). Sarah always retains a fallback **Pistol**.
- **Melee-only Terminators & stomp combat:** Ground Terminators (`trooper`, `heavy`; `gunner` retired) never fire projectiles. They patrol platforms and damage Sarah on lateral/upward contact. Sarah defeats them with horizontal gunfire or by jumping on top of them (stomp: `1` stomp kills `trooper`, `2` stomps kill `heavy` or mix with gunfire).
- **Hovering Drones:** Aerial **Drones** hover strictly over contiguous solid ground spans and fire downward bolts. Sarah fires **horizontally only**, using jumps, ladders, and lifted platforms to engage Drones with gunfire or stomp them from above.
- **Climbable ladders:** Multi-level vertical layouts include non-solid ladders with walkable one-way top lips. Sarah can climb up/down, jump off with `Space`, and fire horizontally while clinging (see [Gameplay](001-gameplay.md)).
- **Direct-click interactive widgets:** Paired on-screen `lift-up` and `lift-down` button widgets linked to moving lift platforms allow the player to raise or lower platforms by clicking (mouse) or tapping (touch) the visible button directly in the playfield across all 3 redesigned sectors.

## Conflicts & Migration from v0.2.0

The following v0.2.0 behaviors are intentionally retired once v0.3 is approved:

- **Removed:** Mushrooms, `?` supply crates, spent crates, breakable brick shattering, `big`/`small` shrink/grow resizing, and firing `gunner` Terminators.
- **Superseded baselines:** M8 weapon/sector pacing benchmarks (`docs/balance-review.md`) and M9 visual baselines (`tests/visual/`) must be regenerated against the v0.3 sprites, Drone encounters, ladders, lift widgets, and 3 redesigned vertical sectors.

## Measurable Play Outcomes

- All 3 redesigned sectors are completable via normal inputs (keyboard/touch actions plus deterministic pointer widget activation) without debug fixtures.
- Idle input makes zero forward progress and cannot clear any sector.
- Every hover Drone spawns strictly over solid ground tiles and every lift platform moves safely without crushing Sarah.
- Desktop (`960×800`) and mobile (`390×844`) viewports keep canvas framing, touch controls, and clickable widget targets readable and reachable.

## Acceptance

- [ ] Single-size Sarah, 1-hit Shield, 3 lives, and floating icon pickups (`shield`, `shotgun`, `rocket`, `laser`) implemented with no crates, Mushrooms, shrinking, or breakable bricks remaining (see [Gameplay](001-gameplay.md), [Scoring](006-scoring.md)).
- [ ] Melee-only Terminators (`trooper`, `heavy`), stomp damage/bounce, and hovering downward-firing Drones implemented and unit-tested.
- [ ] Climbable ladders (including horizontal firing from ladders) and direct-click `lift-up`/`lift-down` platform widgets implemented across all 3 redesigned vertical sectors (see [Input & Controls](004-input-controls.md), [UI & Navigation](005-ui-navigation.md)).
- [ ] Updated v0.3 artwork, HUD, reduced-motion behavior, and audio cues verified (see [Visual Design](002-visual-design.md), [Audio](003-audio.md)).
- [ ] Unit, integration (`pilot.ts`), cross-browser desktop/mobile, and visual baseline checks pass (see [Testing](008-testing.md)).
