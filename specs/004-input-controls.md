# Input & Controls

Revised for v0.3 — Pending owner approval

All player inputs (keyboard, touch control pad, and canvas pointer widget clicks) enter the simulation through `input:sample` (see [Gameplay](001-gameplay.md)).

## Keyboard (Desktop)

Physical key codes mapped via `KeyboardAdapter`:

- **Move left / right:** `ArrowLeft`/`KeyA`, `ArrowRight`/`KeyD`
- **Climb Up / Jump (context-sensitive):** `ArrowUp`/`KeyW` — climbs up when overlapping a ladder; jumps everywhere else
- **Climb Down:** `ArrowDown`/`KeyS` — descends ladders, including stepping down through a ladder's top lip
- **Jump (always):** `Space` — always jumps (from ground, during coyote window, or detaching off a ladder)
- **Fire (horizontal):** `KeyF`/`KeyJ`/`KeyZ`/`KeyX`/`Enter`/`ShiftLeft`/`ShiftRight`
- **Pause:** `Escape`/`KeyP`

Browser shortcuts (`Meta`, `Ctrl`, `Alt`) and editable fields remain untouched.

## Pointer Widget Controls (Mouse & Touch Canvas)

- Clicking (mouse) or tapping (touch) a visible interactive widget button (`lift-up` / `lift-down`) on the canvas maps viewport client coordinates through `Viewport` to logical world coordinates and queues `widget:activate` for the next `input:sample` tick.
- Widget clicks/taps are ignored while paused, during transitions, or on non-playing overlay screens (`title`, `stageClear`, `victory`, `gameover`).
- Desktop shows a pointer cursor (`cursor: pointer`) when hovering an active visible widget button.
- **Target sizing:** Drawn buttons are at least `32×32` logical px; coarse pointers use an expanded `44×44` logical px effective hit box _(proposal)_ for reliable thumb tapping.

## Mobile Touch Controls

- Coarse pointers display a directional pad with **`Up`**, **`Down`**, **`Left`**, and **`Right`**, plus **`Jump`**, **`Fire`**, and **`Pause`** below the canvas during play.
- Each pointer tracks its own active ID until release, cancellation, or lost capture.
- Keyboard holds, touch pad holds, and direct canvas widget taps can overlap without dropping any held input.
- **Boundary edge case:** Holding `Right` or `Fire` on the touch pad below the canvas while tapping a `lift-up` button inside the canvas must activate the widget while preserving the held movement/fire action.
- Direction taps last at least one simulation tick. `InputManager` clears all held/buffered inputs and queued widget activations on pause, resume, blur, restart, and screen transitions.

## Acceptance

- [x] Keyboard alias deduplication, blur reset, fresh presses, and teardown tested in `tests/browser/probe.spec.ts` (v0.2.0 baseline).
- [ ] Context-sensitive `W`/`↑` (climb on ladder, jump elsewhere), `S`/`↓` descent (including top lip), and `Space` jump-off covered in unit and browser tests.
- [ ] Canvas mouse click and coarse-pointer tap map accurately under `FIT` scaling, ignore paused/non-playing states, and show pointer cursor on desktop hover.
- [ ] Touch pad includes `Up`/`Down` buttons and supports simultaneous movement/fire hold + direct canvas widget tap without dropping either input.
