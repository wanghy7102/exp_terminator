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

## M18 v0.3 live play

Run `npm run playtest` on `main` (`20c1373` + M18 test additions) across all three installed Playwright engines using ordinary keyboard, mouse, and touch inputs with default starting resources (3 lives, active 1-hit Energy Shield, pistol fallback).

| Browser               | Desktop 960 × 800 (move, fire, lift click, blur, restart) | Portrait 390 × 844 (7-button pad) | Landscape 844 × 390 (7-button pad) | Production Game Over & Retry |
| --------------------- | --------------------------------------------------------- | --------------------------------- | ---------------------------------- | ---------------------------- |
| Chromium 161.0.8219.4 | Pass                                                      | Pass                              | Pass                               | Pass                         |
| Firefox 162.0.1       | Pass                                                      | Pass                              | Pass                               | Pass                         |
| WebKit 27.2           | Pass                                                      | Pass                              | Pass                               | Pass                         |

- Desktop checks hold movement and fire, click the visible Sector 1 `lift-up` console button at logical `(656, 272)` mapped via canvas bounds to confirm `data-lift-y` decreases, simulate focus loss, release held keys, and restart (`data-player-x` and `data-shots` reset).
- Touch checks verify all 7 controls (`left`, `right`, `up`, `down`, `pause`, `jump`, `fire`) stay inside the viewport at `>= 44 × 44` CSS px, `right` moves Sarah, `up` jumps when off a ladder, `fire` spawns a shot, and `pause`/`resume` toggle cleanly.
- Ladder climbing (`W` climb, `F` horizontal fire after prior bullets/cooldown clear, `Space` detach) passes in Chromium (`tests/browser/gameplay.spec.ts`), and reduced-motion snapshots (`player.png`, `pickup.png`, `widget.png` — exact baseline match with `threshold: 0, maxDiffPixels: 0`) pass across Chromium, Firefox, and WebKit (`tests/browser/polish.spec.ts -g "opening art" --browser=all`). Multi-touch CDP canvas-tap tests remain Chromium-only.
- **Known gaps:** Physical mobile hardware, speaker audio mix, human difficulty impressions, and visible interactive `chrome_devtools` MCP browser inspection remain unverified in this environment. WebKit emulation does not replace testing physical Safari on iOS.
