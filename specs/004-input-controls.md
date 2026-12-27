# Input & Controls

Approved

- Physical key codes mapped via `KeyboardAdapter`:
  - Move left/right: `ArrowLeft`/`KeyA`, `ArrowRight`/`KeyD`
  - Jump: `ArrowUp`/`KeyW`/`Space`
  - Fire: `KeyF`/`KeyJ`/`KeyZ`/`KeyX`/`Enter`/`ShiftLeft`/`ShiftRight`
  - Pause: `Escape`/`KeyP`
- Browser shortcuts (`Meta`, `Ctrl`, `Alt`) and editable fields remain untouched.
- `InputManager` buffers fresh presses between ticks and clears held/buffered state on pause, resume, blur, and restart.

## Acceptance

- [x] Keyboard alias deduplication, blur reset, fresh presses, and teardown tested in `tests/browser/probe.spec.ts`.
