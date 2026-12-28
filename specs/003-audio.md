# Audio

Approved

- Procedural Web Audio synthesizer (`src/audio/SoundSynth.ts`) unlocked on first user gesture.
- Distinct cues: `jump`, `crate`, `grow`, `shrink`, `powerup`, `pistol`, `shotgun`, `rocket`, `explosion`, `laser`, `enemyHit`, `enemyKill`, `die`, `stageClear`, `victory`, `gameover`.
- Mute preference persisted in versioned `StorageAdapter` (`exp-terminator:preferences:v1`).
- Mute and blur discard unfinished cues. Audio suspends on blur/visibility loss and closes cleanly on scene shutdown.

## Acceptance

- [x] Mute toggle persists via `Preferences` and cleanly disconnects on teardown.
