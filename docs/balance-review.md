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
