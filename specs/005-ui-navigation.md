# UI & Navigation

Approved

- Accessible overlay panels (`<section>`) managed by `ScreenManager`:
  - `title` — mission overview, power-up legend, Start Mission button
  - `playing` — transparent pointer-events-none layer
  - `paused` — Resume, Sound On/Off, Restart
  - `stageClear` — sector cleared transition banner. Pause or focus loss freezes the countdown until Resume. Restart discards it.
  - `victory` — final score, Terminator kills, Play Again
  - `gameover` — final score, Terminator kills, Retry
- On transitions focus moves to the primary button, falling back to the panel during play and timed transitions. Enter activates the focused button.
- The in-canvas HUD below the title screen is 46 px tall. Two pixel hearts show remaining hits per life. The keyboard guide sits below the canvas.

## Acceptance

- [x] Screen transitions clear input once and move focus to the active panel (`tests/browser/probe.spec.ts`).
