# M10 live play

Run `npm run playtest` after installing the three Playwright engines. These are real-time automated sessions using the M9 game at `6cd466e` and default starting resources. The tests use ordinary keyboard and touch commands. No seeds or equipment overrides are injected.

| Browser               | Desktop 960 × 800 | Portrait 390 × 844 | Landscape 844 × 390 |
| --------------------- | ----------------- | ------------------ | ------------------- |
| Chromium 161.0.8219.4 | Pass              | Pass               | Pass                |
| Firefox 162.0.1       | Pass              | Pass               | Pass                |
| WebKit 27.2           | Pass              | Pass               | Pass                |

Desktop checks hold movement and fire, simulate focus loss, release both controls and restart. The initial position and empty shot list must return. On touch screens every target fits the viewport and is at least 44 × 44 CSS pixels. A right tap moves the player, fire creates a shot, pause stops play and resume restores it.

Physical phone hardware, speaker output and human difficulty judgments remain unverified. WebKit emulation is not a physical Safari device test. Three simultaneous touches are covered separately in Chromium.

All 12 cases passed. Desktop and touch input checks used the development renderer with test probes. The three missed jumps, Game Over and Enter retry ran against the production build in each engine.
