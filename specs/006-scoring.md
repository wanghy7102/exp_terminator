# Scoring

Revised for v0.3 — Pending owner approval

All score values stay centralized in `src/config.ts` (`enemyConfigs`, `runRules`). Unconfirmed v0.3 replacements are labeled _(proposal)_.

- `trooper`: `200` (weapon kill or stomp)
- `drone`: `300` _(proposal — replaces retired `gunner`)_ (weapon kill or stomp)
- `heavy`: `500` (weapon kill or 2-stomp kill)
- Weapon icon pickup (`shotgun`, `rocket`, `laser`): `150`
- `shield` icon pickup while already shielded: `500` _(replaces retired Mushroom bonus)_
- Stage clear bonus: `1000`

## Acceptance

- [x] Score values centralized in `src/config.ts` (`enemyConfigs`, `runRules`) and verified in unit tests (v0.2.0 baseline).
- [ ] v0.3 values (`drone` replacing `gunner`, `shield` bonus replacing Mushroom bonus, stomp kills awarding full enemy score) verified in unit tests.
