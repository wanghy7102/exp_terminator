---
name: balance-game
description: Measure progression and recovery with reproducible player strategies.
---

Use docs/balance-review.md and tests/helpers/pilot.ts. Agree on targets from the brief before tuning. Select applicable profiles. Model a beginner with delayed observations, an average player with occasional misses, an expert with legal lookahead, a passive player with no commands and a recovery player with deliberate early mistakes. Record each policy's parameters.

Run matching seeds and default resources before and after one tuning change. Record timeouts and losses alongside wins. Sample stage boundaries, damage causes, pickups and missed opportunities through loop observers. Report rates per active minute and separate stage duration from pauses and transitions. Look for unwinnable states, dominant passive strategies and grinding. Recheck surprising results through visible real-time play.

Use assisted trials only for late-stage coverage. Record which assumptions still need a human playtest. Add regression checks for agreed bounds, with a workload-specific timeout for long simulations.
