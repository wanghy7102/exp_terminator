# Testing

M6 campaign and package checks

Run npm run check. Exercise boundary cases, focus and touch as applicable. Compare seeded outcomes and visual baselines for refactors. Review differences before updating snapshots. Report unavailable devices.

## Acceptance

- [x] Exercise all three sectors and repeat runs. Fatal damage at a gate must cancel the bonus even on the final life. See [campaign tests](../tests/unit/gameplay.test.ts).
- [x] [M6 #17](https://github.com/wanghy7102/exp_terminator/issues/17) covers campaign outcomes and [extracted ZIP tests](../tests/browser/distribution.spec.ts) at root and prefix.

Use tests/helpers/pilot.ts for seeded fixed-tick attempts and docs/balance-review.md for reporting. Keep browser fixtures behind both the development flag and browser-test mode. Verify production ignores them. Separate simulation state assertions from rendered evidence. Scope canvas tests to a region and full color or shape, avoiding incidental scenery. Use clocks and conditions for transitions. Set measured timeout budgets on individual endurance tests.

## M7 automated play

Run `npm run benchmark` for seeds 1–3 with the five [documented profiles](../docs/balance-review.md). Count time from game start, report active sector seconds separately, and stop after 90 seconds. Require repeatable outcomes, a win after a deliberate fall, expert completion and zero progress from idle input. Keep assisted comparisons separate.

## M10 live play

Run `npm run playtest` across Chromium, Firefox and WebKit. Check desktop movement and fire, blur and restart, touch and pause in both orientations, and production game over and retry. Record browser versions and device limitations in [the playtest report](../docs/playtest.md).
