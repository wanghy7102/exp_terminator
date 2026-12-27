---
name: play-to-win
description: Attempt a game objective with normal inputs and distinguish visible play, simulated play and rehearsal.
---

Read the win condition, controls and default loadout. Pick a measurable objective for endless games. Record the build, seed, starting state and attempt budget.

1. When the user wants to watch, open the ordinary build visibly. Keep it in front, use real controls and observe the rendered game between actions. Avoid gameplay overrides. Stop on user takeover. Report the actual result and leave the requested screen visible.
2. For automated play, implement the World and command selection contracts in tests/helpers/pilot.ts. Construct a fresh seeded world per attempt. Use the production scheduler and legal inputs only. Give the policy a read-only observation with the same information a player has. Record input timing to replay failures.
3. For isolated transitions use the browser-test server. Label every shortcut, extra resource, time change or forced result in rehearsal modifications. Never count these wins as normal completions. Verify production ignores fixtures.

Review the cause of each loss, adjust strategy and retry within budget. Document best progress, verified endings and untested paths. Keep balance changes separate from playing.
