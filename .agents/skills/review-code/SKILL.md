---
name: review-code
description: Review a game change against its spec and identify regressions.
---

Inspect the diff and owning criteria. Trace time, input, collision order and teardown across restart. Look for storage failures, flaky snapshots and deployment path assumptions where relevant. Report findings by severity with file, line, reproduction and missing test. State residual gaps even when clean. Leave files unchanged.

Evaluate maintainability as part of correctness. Trace the change from commands to rendered results, check the simulation for browser dependencies and look for duplicated behavior constants or units. Ask what would have to change to add the next mechanic. Distinguish required fixes from optional style suggestions and cite specific evidence.

Check production exclusion of fixture parameters and probes. Inspect fresh input across transitions, visibility loss, audio teardown, invalid saves and viewport scaling. Prefer event observations for game state and bounded visual tests for rendering. Check the ZIP that is actually uploaded.
