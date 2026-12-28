# Gameplay

Revised for v0.3 — Pending owner approval

All gameplay and presentation route through `EventLoop` using ordered synchronous FIFO phases (see [Architecture](007-architecture.md)). Unconfirmed numeric tuning defaults introduced for v0.3 are labeled _(proposal)_.

## Tick Phase Order (60 Hz)

1. `input:sample` — Sample keyboard, touch pad, and queued canvas pointer widget clicks into `player:command` and `widget:activate`.
2. `stage:step` — Advance transient FX, stage-clear transition timers, and linked lift platforms toward their commanded stop (with safe ceiling/floor blocking).
3. `player:step` — Apply supporting lift platform carry (`dy`), ladder grab/climb/dismount/fire, horizontal run, coyote/buffer jump, variable jump height, pit check, and horizontal weapon firing.
4. `enemies:step` — Activate enemies near the camera; patrol melee Terminators (`trooper`, `heavy`) with ledge/wall reversal; patrol hovering `drone` enemies strictly over solid ground spans and advance downward fire cooldowns.
5. `powerups:step` — Bob floating icon pickups (`shield`, `shotgun`, `rocket`, `laser`).
6. `projectiles:step` — Move horizontal player shots (and accelerating smoke-trailing rockets) and downward Drone bolts; stop Drone bolts on solid tiles and lift platforms.
7. `collisions:collect` — Publish hitboxes for player, Terminators, Drones, icon pickups, projectiles, lift platforms, widget buttons, and extraction gate.
8. `collisions:shots` — Apply player shots to Terminators and Drones and drain all resulting damage and kill reactions.
9. `collisions:resolve` — Resolve icon pickups, hostile Drone bolts, descending player stomps on surviving enemies/Drones, and surviving enemy contact in that order.
10. `collisions:extract` — Check collected gate overlap after damage reactions drain. A fatal hit costs a life and cancels extraction; a surviving player still clears the sector.

## Core Mechanics (Action → State Transition → Result)

### Shield & Survivability

- **State:** Single-size Sarah (`24×46` px hitbox; no shrink/grow state). Starts each sector and each new life with `1` Shield active _(proposal)_ and `3` lives.
- **Hit while shielded:** Contact with an enemy, Drone, or Drone bolt consumes the Shield, emits `shieldBreak`, applies horizontal knockback (`4` ticks, respecting walls) and brief invulnerability (`90` ticks, _proposal_), clearing pending jump buffer and coyote grace.
- **Hit while unshielded:** Costs `1` life (`die`). If lives remain, respawns at the sector start with `1` Shield active _(proposal)_; otherwise transitions to `gameover`.
- **Shield icon pickup:** Overlapping a floating Shield icon while unshielded restores the Shield (`shieldPickup`). Overlapping while already shielded awards bonus points (`+500`; see [Scoring](006-scoring.md)).
- **Boundary:** Falling into a pit bypasses the active Shield and immediately costs `1` life.

### Floating Icon Pickups & Weapons

- **Collect action:** Overlapping a floating `shield`, `shotgun`, `rocket`, or `laser` icon collects it immediately (no `?` crate bumping or emerging Mushroom physics).
- **Weapons:** Horizontal fire only. Holding fire repeats at each weapon's cooldown; switching weapons clears the previous cooldown. Existing weapon profiles (`pistol` fallback at 11-tick cooldown, `shotgun` 3-pellet spread, accelerating splash `rocket`, piercing `laser`) remain in `src/config.ts`.
- **Boundary:** Piercing lasers track `hitEnemyIds` so each beam damages each Terminator or Drone once per pass.

### Melee Terminators & Stomp Combat

- **Variants:** Ground `trooper` (`2 HP`, melee patrol, `1` stomp kills) and `heavy` (`6 HP`, melee patrol, `2` stomps kill or mix with gunfire; stomp damage `3`, _proposal_). The firing `gunner` Terminator is retired.
- **Stomp action:** Descending onto an enemy (`vy > 0` and `prevBottom <= enemy.top + 10` px, _proposal_) applies stomp damage, emits `stomp`, bounces Sarah upward (`stompBounceVy = -8.2`, _proposal_; higher if Jump is held), and grants brief stomp grace (`6` ticks, _proposal_) so the bounce never triggers lateral damage.
- **Lateral / upward contact:** Non-stomp overlap damages Sarah (breaks Shield or costs a life).
- **Boundary:** If a weapon shot kills a Terminator or Drone during `collisions:shots` in the same tick Sarah overlaps it, `killedEnemyIds` prevents both stomp and contact damage.

### Hovering Drones

- **Patrol rule:** Drones spawn and patrol horizontally strictly over contiguous solid ground spans (reversing before pit edges or walls; hovering stationary above a `1`-tile ground span).
- **Downward fire:** When Sarah is below the Drone and within horizontal range (`220` px, _proposal_), the Drone fires downward bolts (`speed = 4.2 px/tick`, `fireCooldownTicks = 95`, `initialFireDelayTicks = 35`, all _proposal_).
- **Cover & destruction:** Drone bolts terminate on solid tiles and lift platforms (so solid decks and raised platforms provide cover). Drones have `2 HP` _(proposal)_ and are destroyed by horizontal gunfire (while Sarah jumps, climbs a ladder, or rides a lift platform) or by `1` stomp from above.
- **Boundary:** A Drone never drifts over open pits and never fires upward.

### Climbable Ladders

- **Geometry:** Non-solid climbable tile columns with a walkable one-way top lip.
- **Grab & climb up:** Pressing `W`/`↑` while overlapping a ladder attaches Sarah and climbs at `2.6 px/tick` _(proposal)_. Pressing `W`/`↑` when not overlapping a ladder jumps normally (see [Input & Controls](004-input-controls.md)).
- **Climb down:** Pressing `S`/`↓` while overlapping a ladder (or standing on its top lip) climbs down at `2.8 px/tick` _(proposal)_, stepping smoothly through the top lip.
- **Jump off & horizontal movement:** `Space` always jumps, detaching cleanly from the ladder. Left/Right adjusts Sarah's facing while on the ladder (and detaches if she steps outside the ladder column).
- **Fire on ladder:** Pressing Fire shoots horizontally in the current facing direction without detaching from the ladder.
- **Boundaries:** Reaching the top lip lands Sarah's feet cleanly on the upper deck. Taking damage while clinging detaches Sarah into knockback.

### Clickable Interactive Widgets (Lift Platforms)

- **Structure:** Paired `lift-up` and `lift-down` buttons linked by `platformId` to a solid moving steel platform with defined vertical stops (`minY`, `maxY`, `startY`) and travel speed (`2.0 px/tick`, _proposal_).
- **Activation:** Clicking (mouse) or tapping (touch) a visible button queues `widget:activate` for the next `input:sample` tick. `lift-up` commands the linked platform toward `minY`; `lift-down` commands it toward `maxY`.
- **Riding:** When Sarah stands on a moving platform, `player:step` carries her vertically by the platform's exact `dy` before gravity/jump resolution so her feet stay planted without jitter.
- **Boundaries & safety:**
  - Clicks/taps are ignored while paused, during transitions/overlays, or when the button is outside the active viewport.
  - **Anti-crush:** If moving upward would pin Sarah against a solid ceiling tile (or moving downward would pin her onto an obstructed floor), the platform halts immediately with zero crush damage until commanded away or cleared.

## Traversal Defaults

- Start grounded at every sector entrance with a safe opening before the first hazard or patrol.
- Release jump early to cut upward speed once (`jumpCutMultiplier`). Buffer early jump presses and honor coyote ticks after leaving a ledge (counting from the first airborne input sample).
- All sector layouts support reaching the Extraction Gate using normal movement, ladders, and linked lift buttons; no platform stop or ladder lip may soft-lock progression.

## Acceptance, Fixtures & Test Layers

- **Unit tests (`tests/unit/`):** Shield absorb/break/bonus/pit-bypass, single-size hitbox, stomp kill/2-stomp/bounce/same-tick weapon-kill precedence, Drone ground-only patrol & bolt cover, ladder climb/descent/top-lip/fire/jump-off/damage-detach, widget activation gating & lift anti-crush.
- **Normal-play integration tests (`tests/integration/`):** Seeded `pilot.ts` attempts across seeds `1–3` exercising ladders and deterministic `widget:activate` events to complete all 3 redesigned sectors with zero debug cheats.
- **Browser tests (`tests/browser/`):** Pointer click and touch tap on visible widgets, simultaneous touch-hold + widget-tap, touch `Up`/`Down` pad, and desktop/mobile visual framing (see [Testing](008-testing.md)).
- **Assisted fixtures:** Dev/test fixtures stay strictly behind `?test=1` + dev build flag (ignored in production) and are reported separately from normal-play evidence.

## Issue-Sized Implementation Tasks

1. **Core cleanup & Shield (`M13`):** Remove crates, Mushrooms, brick shattering, and shrink/grow; implement single-size Sarah, 1-hit Shield, and floating icon pickups.
2. **Stomp & Drones (`M14`):** Retire `gunner`, remove Terminator firing, add stomp damage/bounce, and add ground-scoped downward-firing `drone` enemies.
3. **Ladders (`M15`):** Add ladder tiles, one-way top lips, `W`/`↑`/`S`/`↓`/`Space` climbing rules, horizontal ladder firing, and touch `Up`/`Down` buttons.
4. **Widgets & Lift Platforms (`M16`):** Add `widget:activate` input queueing, paired `lift-up`/`lift-down` buttons, moving platform carry, and anti-crush checks.
5. **Art & 3 Vertical Sectors (`M17`):** Author updated PNG sprites/HUD icons (see [Visual Design](002-visual-design.md)) and redesign all 3 vertical sector blueprints.
6. **Normal-play verification & polish (`M18`):** Refresh `pilot.ts`, balance benchmarks, cross-browser checks, and reduced-motion baselines.
