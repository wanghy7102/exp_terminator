# Audio

Revised for v0.3 — Pending owner approval

- Procedural Web Audio synthesizer (`src/audio/SoundSynth.ts`) unlocked on first user gesture.
- Distinct cues:
  - **Existing retained:** `jump`, `powerup`, `pistol`, `shotgun`, `rocket`, `explosion`, `laser`, `enemyHit`, `enemyKill`, `die`, `stageClear`, `victory`, `gameover`.
  - **New for v0.3 _(proposal)_:** `shieldPickup`, `shieldBreak`, `stomp`, `droneFire`, `widgetClick`, and a subtle throttled `liftMove` cue (silent while the platform is stopped).
  - **Retired from v0.2.0:** `crate`, `grow`, `shrink`.
- Mute preference persisted in versioned `StorageAdapter` (`exp-terminator:preferences:v1`).
- Mute and blur discard unfinished cues. Audio suspends on blur/visibility loss and closes cleanly on scene shutdown.

## Acceptance

- [x] Mute toggle persists via `Preferences` and cleanly disconnects on teardown.
- [ ] New v0.3 cues (`shieldPickup`, `shieldBreak`, `stomp`, `droneFire`, `widgetClick`, throttled `liftMove`) synthesized with no clipping or repetition spam while platforms sit idle.
- [ ] Retired cues (`crate`, `grow`, `shrink`) removed from cue mappings and event handlers.
