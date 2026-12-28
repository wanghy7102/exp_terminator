# Architecture & Module Map

Start at [GameScene](../src/scenes/GameScene.ts). The scene wires the headless simulation created by [createGameWorld](../src/game/createGameWorld.ts) to Phaser rendering, Web Audio synthesis, keyboard input, motion/mute preferences, and accessible overlay panels. Every listener and Phaser object is torn down on `Phaser.Scenes.Events.SHUTDOWN`.

## Frame & Tick Execution Order

1. [GameSession](../src/game/GameSession.ts) clamps elapsed time to 100 ms and emits `advance` at 60 Hz, followed by `render`.
2. [TickScheduler](../src/game/TickScheduler.ts) queues ordered phases on each `advance`:
   `input:sample` -> `stage:step` -> `player:step` -> `enemies:step` -> `powerups:step` -> `projectiles:step` -> `collisions:collect` -> `collisions:shots` -> `collisions:resolve` -> `collisions:extract`.
3. [EventLoop](../src/events/EventLoop.ts) drains synchronous FIFO reactions completely before popping the next phase event.

## Domain Modules (Phaser-free, browser-free)

- [src/config.ts](../src/config.ts) — shared viewport (`800x480`), tile size (`32`), physics tuning, weapon specs, enemy stats, and run rules.
- [src/events/types.ts](../src/events/types.ts) — typed event map, snapshots, hitboxes, and domain types.
- [src/utils/stages.ts](../src/utils/stages.ts) — 3 handcrafted industrial sector blueprints with crate payloads, enemies, and extraction gates.
- [src/utils/tilePhysics.ts](../src/utils/tilePhysics.ts) — pure AABB/circle collision helpers, tile resolution, and ledge detection.
- [src/game/RunState.ts](../src/game/RunState.ts) — screen lifecycle (`title`, `playing`, `paused`, `stageClear`, `victory`, `gameover`), lives, score, kills, and stage transitions.
- [src/game/CollisionResolver.ts](../src/game/CollisionResolver.ts) — centralized resolution of player projectiles, power-up pickups, enemy plasma bolts, enemy contact, and extraction gate arrival.

## Decoupled Entities (no peer or game imports)

- [StageEntity](../src/entities/StageEntity.ts) — tile grid, `?` crate drops, brick shattering, camera scroll, and transient FX.
- [PlayerEntity](../src/entities/PlayerEntity.ts) — Sarah Connor kinematics, coyote time, jump buffering, `big`/`small` shrink & mushroom growth, weapon firing, and invulnerability.
- [EnemyManager](../src/entities/EnemyManager.ts) — T-800 Trooper, Gunner (plasma bolts), and Heavy patrol AI, ledge reversal, hit flash, HP, and splash damage.
- [PowerUpManager](../src/entities/PowerUpManager.ts) — crate emergence, sliding bouncing Mushrooms, and bobbing weapon pickups.
- [ProjectileManager](../src/entities/ProjectileManager.ts) — pistol bullets, shotgun spread pellets, accelerating splash rockets, piercing laser beams, and enemy plasma bolts.

## Presentation & Adapters

- [GameRenderer](../src/rendering/GameRenderer.ts), [Skyline](../src/rendering/Skyline.ts), [artwork](../src/rendering/artwork.ts), [FrameCanvas](../src/rendering/FrameCanvas.ts), [drawWorld](../src/rendering/drawWorld.ts), [drawActors](../src/rendering/drawActors.ts), [drawEffects](../src/rendering/drawEffects.ts), [drawHud.ts](../src/rendering/drawHud.ts) — Phaser preloads the [PNG assets](../assets/) before enabling Start. The stage snapshot provides a zero-based sector index. The renderer scrolls three backdrop images and composites sprites, effects and meters on a transparent canvas.
- [SoundSynth](../src/audio/SoundSynth.ts) — procedural Web Audio cues unlocked by user input, muted via preferences, suspended on blur.
- [TouchAdapter](../src/input/TouchAdapter.ts), [KeyboardAdapter](../src/input/KeyboardAdapter.ts), [InputManager](../src/input/InputManager.ts), [ScreenManager](../src/ui/ScreenManager.ts), [Preferences](../src/storage/Preferences.ts), [Viewport](../src/rendering/Viewport.ts) — input buffering, blur pause (never auto-resume), focus management, and OS motion preference tracking.
