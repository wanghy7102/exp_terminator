# Architecture

Approved

- Strict separation between headless simulation (`src/config.ts`, `src/events/`, `src/utils/`, `src/entities/`, `src/game/`) and presentation/adapters (`src/rendering/`, `src/audio/`, `src/input/`, `src/storage/`, `src/ui/`, `src/scenes/`), enforced by ESLint.
- Entities never import sibling entities, game systems, or Phaser; all communication routes through `EventLoop<Events>`.
- `createGameWorld()` is shared by `GameScene` and automated tests.

## Acceptance

- [x] ESLint architectural boundaries pass with zero errors (1 non-blocking `max-lines` advisory on `PlayerEntity.ts` at 309/300 lines).
