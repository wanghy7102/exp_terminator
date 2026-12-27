# Testing

Foundation default

Run npm run check. Exercise boundary cases, focus and touch as applicable. Compare seeded outcomes and visual baselines for refactors. Review differences before updating snapshots. Report unavailable devices.

## Acceptance

- [ ] Record approved behavior and a boundary case.
- [ ] Link the milestone issue and verification evidence.

Use tests/helpers/pilot.ts for seeded fixed-tick attempts and docs/balance-review.md for reporting. Keep browser fixtures behind both the development flag and browser-test mode. Verify production ignores them. Separate simulation state assertions from rendered evidence. Scope canvas tests to a region and full color or shape, avoiding incidental scenery. Use clocks and conditions for transitions. Set measured timeout budgets on individual endurance tests.
