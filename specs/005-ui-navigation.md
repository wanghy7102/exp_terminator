# UI & Navigation

Approved

- Accessible overlay panels (`<section>`) managed by `ScreenManager`:
  - `title` — mission overview, power-up legend, Start Mission button
  - `playing` — transparent pointer-events-none layer
  - `paused` — Resume, Sound On/Off, Restart
  - `stageClear` — sector cleared transition banner
  - `victory` — final score, Terminator kills, Play Again
  - `gameover` — final score, Terminator kills, Retry
- Focus shifts only on real screen transitions; top HUD bar stays inside the canvas (`46 px` tall).

## Acceptance

- [x] Screen transitions clear input once and move focus to the active panel (`tests/browser/probe.spec.ts`).
