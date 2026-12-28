# Architecture & Module Map

Start at [GameScene](../src/scenes/GameScene.ts). The scene wires the headless simulation created by [createGameWorld](../src/game/createGameWorld.ts) to Phaser rendering, Web Audio synthesis, keyboard/touch/canvas-pointer input, motion/mute preferences, and accessible overlay panels. Every listener and Phaser object is torn down on `Phaser.Scenes.Events.SHUTDOWN`.

## Frame & Tick Execution Order

1. [GameSession](../src/game/GameSession.ts) clamps elapsed time to 100 ms and emits `advance` at 60 Hz, followed by `render`.
2. [TickScheduler](../src/game/TickScheduler.ts) queues ordered phases on each `advance`:
   `input:sample` -> `stage:step` -> `player:step` -> `enemies:step` -> `powerups:step` -> `projectiles:step` -> `collisions:collect` -> `collisions:shots` -> `collisions:resolve` -> `collisions:extract`.
3. [EventLoop](../src/events/EventLoop.ts) drains synchronous FIFO reactions completely before popping the next phase event.

## Domain Modules (Phaser-free, browser-free)

- [src/config.ts](../src/config.ts) — shared viewport (`800x480`), tile size (`32`), single-size Sarah bounds, physics/stomp/ladder tuning, widget sizes, weapon specs, enemy/drone stats, and run rules.
- [src/events/types.ts](../src/events/types.ts) & [src/events/snapshots.ts](../src/events/snapshots.ts) — typed event map, snapshots, hitboxes, lift/button descriptors, and domain types.
- [src/utils/stages.ts](../src/utils/stages.ts) — 3 multi-level vertical sector blueprints with ladders, paired clickable lift assemblies, melee Terminators, hovering Drones, floating icon pickups, and extraction gates.
- [src/utils/tilePhysics.ts](../src/utils/tilePhysics.ts) — pure AABB/circle collision helpers, one-way ladder-top checks, bounded ladder scans, Drone ground-span support, and widget button hit-testing (nearest-center coarse slop).
- [src/game/RunState.ts](../src/game/RunState.ts) — screen lifecycle (`title`, `playing`, `paused`, `stageClear`, `victory`, `gameover`), lives, score, kills, active Shield indicator, and stage transitions.
- [src/game/CollisionResolver.ts](../src/game/CollisionResolver.ts) — centralized resolution of player projectiles, icon pickups, downward Drone bolts, descending stomps, enemy contact, and extraction gate arrival.

## Decoupled Entities (no peer or game imports)

- [StageEntity](../src/entities/StageEntity.ts) — tile grid, moving steel lift platforms (with anti-crush checks), clickable Up/Down widget buttons, camera scroll, goal gate, and transient FX.
- [PlayerEntity](../src/entities/PlayerEntity.ts) — single-size Sarah Connor kinematics, coyote/buffer jump, context-sensitive ladder climbing & horizontal ladder firing, lift carry/landings, 1-hit Energy Shield, stomp bounce/grace, and weapon firing.
- [EnemyManager](../src/entities/EnemyManager.ts) — melee `trooper` and `heavy` patrol AI plus hovering downward-firing `drone` enemies constrained strictly over solid ground spans.
- [PowerUpManager](../src/entities/PowerUpManager.ts) — bobbing floating icon pickups (`shield`, `shotgun`, `rocket`, `laser`).
- [ProjectileManager](../src/entities/ProjectileManager.ts) — horizontal pistol bullets, shotgun spread pellets, accelerating splash rockets, piercing laser beams, and downward Drone bolts stopped by solid tiles and lift platforms.

## Presentation & Adapters

- [GameRenderer](../src/rendering/GameRenderer.ts), [Skyline](../src/rendering/Skyline.ts), [artwork](../src/rendering/artwork.ts), [sprites](../src/rendering/sprites.ts), [FrameCanvas](../src/rendering/FrameCanvas.ts), [drawWorld](../src/rendering/drawWorld.ts), [drawActors](../src/rendering/drawActors.ts), [drawEffects](../src/rendering/drawEffects.ts), [drawHud](../src/rendering/drawHud.ts) — Phaser preloads the [PNG assets](../assets/) before enabling Start. The renderer scrolls three backdrop images and stamps opaque v0.3 sprite sheets for Sarah, melee Terminators, Drones, ladders, lifts, clickable Up/Down buttons, icon pickups, and HUD badges.
- [SoundSynth](../src/audio/SoundSynth.ts) — procedural Web Audio cues (`stomp`, `droneFire`, `shieldPickup`, `shieldBreak`, `widgetClick`, throttled `liftMove`, weapons, lifecycle) unlocked by user gesture, muted via preferences, suspended on blur.
- [PointerAdapter](../src/input/PointerAdapter.ts), [TouchAdapter](../src/input/TouchAdapter.ts), [KeyboardAdapter](../src/input/KeyboardAdapter.ts), [InputManager](../src/input/InputManager.ts), [ScreenManager](../src/ui/ScreenManager.ts), [Preferences](../src/storage/Preferences.ts), [Viewport](../src/rendering/Viewport.ts) — direct canvas widget clicks/taps, 7-button mobile touch pad, keyboard buffering, blur pause (never auto-resume), focus management, and OS motion preference tracking.
