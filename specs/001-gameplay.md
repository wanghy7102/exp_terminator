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
8. `collisions:resolve` — Resolve deterministically: player shots vs enemies -> power-ups -> enemy shots vs player -> enemy contact -> goal gate.

## Simultaneous Outcomes & Boundaries

- If a Terminator is destroyed by Sarah's shot in the same tick it overlaps Sarah, `killedEnemyIds` prevents it from damaging her.
- Piercing lasers track `hitEnemyIds` so each beam damages each Terminator once.
- Shrinking or growing adjusts `y` by the height difference (`big.height - small.height`) so Sarah's feet stay planted on the ground.
- Window blur or visibility loss pauses play immediately and never auto-resumes on focus.

## Acceptance

- [x] Crate bump, shrink/grow foot alignment, shotgun spread, rocket splash, piercing laser, death/gameover, and stage-clear/victory covered in `tests/unit/gameplay.test.ts`.
