import { EnemyManager } from "../entities/EnemyManager";
import { PlayerEntity } from "../entities/PlayerEntity";
import { PowerUpManager } from "../entities/PowerUpManager";
import { ProjectileManager } from "../entities/ProjectileManager";
import { StageEntity } from "../entities/StageEntity";
import { combineUnsubscribes, EventLoop } from "../events/EventLoop";
import type { Events } from "../events/types";
import { CollisionResolver } from "./CollisionResolver";
import { GameSession } from "./GameSession";
import { RunState } from "./RunState";
import { scheduleTicks } from "./TickScheduler";

/** Wire the complete headless simulation world for both Phaser scenes and tests. */
export function createGameWorld() {
  const loop = new EventLoop<Events>();
  const session = new GameSession(loop);
  const runState = new RunState();
  const dispose = combineUnsubscribes([
    scheduleTicks(loop),
    runState.connect(loop),
    new CollisionResolver().connect(loop),
    new StageEntity().connect(loop),
    new PlayerEntity().connect(loop),
    new EnemyManager().connect(loop),
    new PowerUpManager().connect(loop),
    new ProjectileManager().connect(loop),
  ]);
  runState.initTitle(loop);
  return { loop, session, dispose };
}
