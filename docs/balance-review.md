# Balance review

Record commit, rules, tick rate, default resources, seed set, stop conditions and intended duration. Separate real-time observation, automated input and assisted rehearsal.

| Profile and policy | Seeds | Attempts | Wins | Losses | Timeouts | Active seconds | Recovery | Target and finding |
| ------------------ | ----- | -------- | ---- | ------ | -------- | -------------- | -------- | ------------------ |

For applicable stages include cause of failure, peak pressure, resources earned and spent per active minute, and duration of advanced encounters. Compare identical seeds before and after changes. Record any extra lives, skipped phases or forced hits separately. Give human observations and remaining uncertainty.

## [Issue 3](https://github.com/wanghy7102/exp_terminator/issues/3) · M6 campaign

The 60 Hz expert pilot starts with three lives and a pistol. It runs right, holds fire and jumps about one tile before gaps, varying takeoff by seed. Stop at victory, game over or 90 seconds. No equipment overrides, skips or assisted recovery.

| Seeds   | Wins   | Time including transitions | Kills per run | Lives left |
| ------- | ------ | -------------------------- | ------------- | ---------- |
| 1, 2, 3 | 3 of 3 | 2,474 ticks (41.2 s)       | 28            | 3          |

A separate Chromium keyboard run using the read-only development probe reached victory with 11,500 points. These runs demonstrate a traversable route. First-time player difficulty and typical human completion times remain unmeasured.

## M7 input-only benchmark

Run `npm run benchmark` at 60 Hz from a fresh start on seeds 1–3. The 90-second limit includes banners. Each line includes all three active sector times, falls, combat deaths, pickups and kills. These are control policies, not predictions of human skill.

| Profile  | Policy                                           | Wins / losses / timeouts | Mean win seconds |
| -------- | ------------------------------------------------ | ------------------------ | ---------------- |
| Expert   | Check every tick, hold fire                      | 3 / 0 / 0                | 41.35            |
| Average  | Check every fourth tick, miss 20% of fire inputs | 3 / 0 / 0                | 42.16            |
| Beginner | Check every ninth tick, fire 12 of each 30 ticks | 0 / 3 / 0                | —                |
| Recovery | Skip jumps until one fall, then expert           | 3 / 0 / 0                | 43.83            |
| Passive  | No commands                                      | 0 / 0 / 3                | —                |

Moving profiles hold right and check for gaps 0.9–1.1 tiles ahead, using seeded jitter. They hold jumps until landing. The expert spends 37.35 s actively playing and 4 s in transitions. M6 used two uncounted warmup ticks. M7 starts immediately so enemy timing can differ. No loadout overrides or resource grants.

## M8 pacing and weapon comparison

Compared M7 (`ffe6239`) with an 11-tick pistol cooldown instead of 12. All other tuning, seeds and policies stayed fixed. The 40–50 s expert target brackets M7's continuous-run benchmark and allows brief recovery. Run `npm run benchmark` to repeat.

- All three beginner trials reached sector 3, up from sector 2. They still lost to combat after 40.85 active seconds, with 19 kills and two pickups (2.94 pickups per active minute). The old policy had eight kills and one pickup over 29.77 active seconds. No extra lives were given.
- Expert, average and recovery retained three victories each at 41.35, 42.16 and 43.83 mean seconds respectively. All passive runs timed out. The expert averaged 3.21 pickups and 45 kills per active minute.
- Sectors contain 10, 11 and 12 enemies across 94, 98 and 102 columns, or 10.64, 11.22 and 11.76 enemies per 100 columns. Pressure peaks in sector 2 for two weapon policies despite higher density in sector 3. Retain the density curve.

### Assisted weapon trials

Each row covers three wins on the same seeds before and after tuning. Force the weapon at spawn and after changes. Ignore synthetic pickup score. Real pickups still reset cooldown. Sector times exclude transitions, while total time includes four seconds of banners.

| Weapon  | Sector 1 s | Sector 2 s | Sector 3 s | Total s | Combat deaths per run |
| ------- | ---------: | ---------: | ---------: | ------: | --------------------: |
| Shotgun |      11.97 |      16.52 |      13.97 |   46.45 |                     2 |
| Rocket  |      11.83 |      20.10 |      12.95 |   48.88 |                     1 |
| Laser   |      11.83 |      12.40 |      12.95 |   41.18 |                     0 |

Piercing fire wins on this straight route. These policies skip optional crates and cannot measure human aim, exploration or perceived difficulty.
