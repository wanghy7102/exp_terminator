import type {
  EnemySnapshot,
  HudSnapshot,
  PlayerCommand,
  PlayerSnapshot,
  PowerUpSnapshot,
  ProjectileSnapshot,
  StageSnapshot,
} from "../../src/events/types";
import { createGameWorld } from "../../src/game/createGameWorld";
export const idle: PlayerCommand = {
  moveX: 0,
  moveY: 0,
  upPressed: false,
  upHeld: false,
  jumpPressed: false,
  jumpHeld: false,
  firePressed: false,
  fireHeld: false,
};

/** Helper harness capturing latest simulation snapshots across ticks. */
export function createHarness(warmupTicks = 2) {
  const world = createGameWorld();
  const { loop } = world;
  let stage: StageSnapshot | undefined;
  let player: PlayerSnapshot | undefined;
  let enemies: EnemySnapshot[] = [];
  let powerUps: PowerUpSnapshot[] = [];
  let projectiles: ProjectileSnapshot[] = [];
  let hud: HudSnapshot | undefined;

  loop.on("snapshot:stage", (e) => (stage = e.stage));
  loop.on("snapshot:player", (e) => (player = e.player));
  loop.on("snapshot:enemies", (e) => (enemies = e.enemies));
  loop.on("snapshot:powerups", (e) => (powerUps = e.powerUps));
  loop.on("snapshot:projectiles", (e) => (projectiles = e.projectiles));
  loop.on("snapshot:hud", (e) => (hud = e.hud));

  const step = (ticks = 1, command: PlayerCommand = idle) => {
    for (let i = 0; i < ticks; i++) {
      loop.emit({ type: "player:command", command });
      loop.emit({ type: "advance" });
    }
    loop.emitPhases({ type: "render" });
  };

  loop.emit({ type: "game:start" });
  step(warmupTicks);

  return {
    loop,
    step,
    dispose: world.dispose,
    get stage() {
      if (!stage) throw new Error("Missing stage snapshot");
      return stage;
    },
    get player() {
      if (!player) throw new Error("Missing player snapshot");
      return player;
    },
    get enemies() {
      return enemies;
    },
    get powerUps() {
      return powerUps;
    },
    get projectiles() {
      return projectiles;
    },
    get hud() {
      if (!hud) throw new Error("Missing hud snapshot");
      return hud;
    },
  };
}
