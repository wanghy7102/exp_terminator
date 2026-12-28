# Testing

M6 campaign and package checks (v0.2.0 baseline) + v0.3 overhaul verification (Proposed)

Run `npm run check`. Exercise boundary cases, focus and touch as applicable. Compare seeded outcomes and visual baselines for refactors. Review differences before updating snapshots. Report unavailable devices.

## Acceptance

- [x] Exercise all three sectors and repeat runs. Fatal damage at a gate must cancel the bonus even on the final life. See [campaign tests](../tests/unit/gameplay.test.ts).
- [x] [M6 #17](https://github.com/wanghy7102/exp_terminator/issues/17) covers campaign outcomes and [extracted ZIP tests](../tests/browser/distribution.spec.ts) at root and prefix.

Use `tests/helpers/pilot.ts` for seeded fixed-tick attempts and `docs/balance-review.md` for reporting. Keep browser fixtures behind both the development flag and browser-test mode. Verify production ignores them. Separate simulation state assertions from rendered evidence. Scope canvas tests to a region and full color or shape, avoiding incidental scenery. Use clocks and conditions for transitions. Set measured timeout budgets on individual endurance tests.

## M7 automated play

Run `npm run benchmark` for seeds 1–3 with the five [documented profiles](../docs/balance-review.md). Count time from game start, report active sector seconds separately, and stop after 90 seconds. Require repeatable outcomes, a win after a deliberate fall, expert completion and zero progress from idle input. Keep assisted comparisons separate.

## M10 live play

Run `npm run playtest` across Chromium, Firefox and WebKit. Check desktop movement and fire, blur and restart, touch and pause in both orientations, and production game over and retry. Record browser versions and device limitations in [the playtest report](../docs/playtest.md).

## v0.3 Overhaul Verification (Proposed)

- **Unit layer (`tests/unit/`):**
  - Shield absorb/break/invulnerability, unshielded life loss, Shield-already-active `+500` bonus, pit bypassing Shield, single-size hitbox, and removal of crates/Mushrooms/brick shattering.
  - Melee-only Terminators (zero enemy projectiles emitted), 1-stomp `trooper` kill, 2-stomp `heavy` kill, bounce + stomp grace, lateral/upward contact damage, and same-tick weapon-kill precedence over stomp/contact.
  - Hovering Drones stay strictly over contiguous solid ground spans (including 1-tile stationary case), fire downward only when Sarah is below in range, stop bolts on solid tiles and lift platforms, and die to horizontal shots or 1 stomp.
  - Ladders: context-sensitive `W`/`↑` grab/climb vs. jump, `S`/`↓` descent including top lip, `Space` jump-off, horizontal firing without detaching, top-lip foot placement, and damage detach into knockback.
  - Interactive widgets: `widget:activate` gating (playing/visible only), `lift-up`/`lift-down` stop limits, vertical player carry without jitter, and ceiling/floor anti-crush halting with zero damage.
- **Integration layer (`tests/integration/`):**
  - Update `tests/helpers/pilot.ts` to navigate ladders and emit deterministic `widget:activate` events for visible buttons without debug cheats.
  - Re-run `npm run benchmark` across seeds 1–3 on all 3 redesigned vertical sectors; confirm repeatable wins, idle-input zero progress, and recovery after a deliberate fall.
- **Browser layer (`tests/browser/`):**
  - Mouse click and coarse-pointer tap on visible widgets under `FIT` scaling; verify paused/non-playing overlays block widget activation and desktop hover shows pointer cursor.
  - Mobile touch pad `Up`/`Down` buttons plus simultaneous movement/fire hold + direct canvas widget tap using distinct pointer IDs.
  - Regenerate and review reduced-motion visual baselines in `tests/visual/` across Chromium, Firefox, and WebKit, plus ZIP asset parity in `tests/browser/distribution.spec.ts`.
