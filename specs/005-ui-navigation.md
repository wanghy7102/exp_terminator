# UI & Navigation

Revised for v0.3 — Pending owner approval

- Accessible overlay panels (`<section>`) managed by `ScreenManager`:
  - `title` — mission overview, icon pickup legend (`Shield`, `Shotgun`, `Rocket`, `Laser`), brief ladder & clickable-lift instructions, Start Mission button
  - `playing` — transparent `pointer-events: none` layer so direct mouse clicks and touch taps pass straight through to canvas interactive widget buttons
  - `paused` — Resume, Sound On/Off, Restart (intercepts pointer input so canvas widgets cannot trigger while paused)
  - `stageClear` — sector cleared transition banner (intercepts pointer input). Pause or focus loss freezes the countdown until Resume; Restart discards it.
  - `victory` — final score, total kills (Terminators & Drones), Play Again
  - `gameover` — final score, total kills (Terminators & Drones), Retry
- On transitions, focus moves to the primary button, falling back to the panel during play and timed transitions. Enter activates the focused button.
- The in-canvas HUD below the playfield (`46` px tall) displays:
  - Life icon + numeric lives count
  - **Energy Shield active/depleted badge** (replaces v0.2.0's two pixel hearts per life)
  - Active weapon sprite icon + name
  - Sector label and numeric score
- The control guide below the canvas notes movement, `W`/`↑`/`S`/`↓` ladder climbing, `Space` jump, horizontal fire, and clicking/tapping lift buttons.

## Acceptance

- [x] Screen transitions clear input once and move focus to the active panel (`tests/browser/probe.spec.ts`, v0.2.0 baseline).
- [ ] `title` legend, HUD Shield badge, and control guide updated for v0.3 (no Mushroom or `?` crate copy remaining).
- [ ] `playing` overlay verified to pass canvas widget clicks/taps through while `paused`, `stageClear`, `victory`, and `gameover` overlays block canvas widget activation.
