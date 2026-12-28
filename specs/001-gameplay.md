# Gameplay

Approved

## Tick Phase Order (60 Hz)

1. `input:sample` — Convert held/buffered keyboard state into `player:command`.
2. `stage:step` — Advance transient FX and stage-clear transition timers.
3. `player:step` — Run, coyote/buffer jump, variable jump height, crate bumping, pit check, weapon firing.
4. `enemies:step` — Activate Terminators near the camera, patrol with ledge/wall reversal, gunner plasma bolts.
5. `powerups:step` — Emerge crate items, slide/bounce mushrooms, bob weapon pickups.
6. `projectiles:step` — Move shots, accelerate rockets, emit smoke trails, resolve wall impacts.
7. `collisions:collect` — Publish player, enemy, power-up, projectile, and goal hitboxes.
8. `collisions:shots` — Apply player shots and drain all resulting damage and kill reactions.
9. `collisions:resolve` — Resolve pickups, hostile projectiles and surviving enemy contact in that order.
10. `collisions:extract` — Check the collected gate overlap after damage reactions drain. A fatal hit costs a life and cancels extraction. A surviving player can still clear the sector.

## Traversal and supplies

- Start grounded at every sector entrance, preserving foot alignment across size changes. The first gap separates the starting area and shotgun crate from patrols.
- Release jump to reduce upward speed once. Taps clear a tile and full jumps clear three. Buffer early presses and accept late jumps through the last configured coyote tick, counting from the first airborne input sample.
- Weapon crates dispense underneath so a direct bump equips the weapon immediately. Mushrooms emerge above the crate and roll. Jumping across gaps can collect placed weapons.
- Holding fire repeats at each weapon's cooldown. Switching weapons clears the previous cooldown. Laser range keeps combat on screen when advancing.

## Simultaneous Outcomes & Boundaries

- Damage clears pending jumps and ledge grace. Four ticks of horizontal recoil respect walls before steering resumes.

- If a Terminator is destroyed by Sarah's shot in the same tick it overlaps Sarah, `killedEnemyIds` prevents it from damaging her.
- Piercing lasers track `hitEnemyIds` so each beam damages each Terminator once.
- Shrinking or growing adjusts `y` by the height difference (`big.height - small.height`) so Sarah's feet stay planted on the ground.
- Window blur or visibility loss pauses play immediately and never auto-resumes on focus.

## Acceptance

- [x] Crate bump, shrink/grow foot alignment, shotgun spread, rocket splash, piercing laser, death/gameover, and stage-clear/victory covered in `tests/unit/gameplay.test.ts`.
- [x] Automated input-only campaign attempts cover three seeds, plus tests for a safe opening, tap jumping to the first weapon, and same-tick kill/contact ordering.

## M8 pacing

Use a 40–50 second reference window including transitions for the unassisted continuous-run expert policy on seeds 1–3. This is a regression target, not a countdown for players. Keep all sectors reachable by the intermittent-fire beginner policy. The pistol repeats every 11 ticks. Record weapon comparisons separately as rehearsals.
