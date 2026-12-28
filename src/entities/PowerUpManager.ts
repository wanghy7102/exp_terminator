import { powerUpSize, tileSize } from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  PowerUpHitbox,
  PowerUpKind,
  PowerUpSnapshot,
  PowerUpSpawn,
} from "../events/types";

interface ActivePowerUp {
  readonly id: number;
  readonly kind: PowerUpKind;
  readonly x: number;
  readonly y: number;
  ageTicks: number;
}

/** Own floating icon pickups (shield, shotgun, rocket launcher, laser). */
export class PowerUpManager {
  private playing = false;
  private nextId = 1;
  private items: ActivePowerUp[] = [];

  /** Subscribe icon pickup spawning, bobbing, collection, and snapshots to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage }) => {
        this.nextId = 1;
        this.items = [];
        this.spawnPlaced(stage.powerUps);
      }),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
      }),
      loop.on("powerup:spawn", ({ kind, x, y }) => this.spawnItem(kind, x, y)),
      loop.on("powerup:collected", ({ id }) => {
        this.items = this.items.filter((item) => item.id !== id);
      }),
      loop.on("powerups:step", () => this.step()),
      loop.on("collisions:collect", () => this.emitHitboxes(loop)),
      loop.on("render", () => this.emitSnapshot(loop)),
    ]);
  }

  /** Spawn pre-placed stage icon pickups centered inside their grid cells. */
  private spawnPlaced(spawns: readonly PowerUpSpawn[]): void {
    for (const spawn of spawns) {
      this.spawnItem(
        spawn.kind,
        spawn.col * tileSize + (tileSize - powerUpSize) / 2,
        spawn.row * tileSize + (tileSize - powerUpSize) / 2,
      );
    }
  }

  /** Add a floating shield or weapon icon pickup to the stage. */
  private spawnItem(kind: PowerUpKind, x: number, y: number): void {
    this.items.push({ id: this.nextId++, kind, x, y, ageTicks: 0 });
  }

  /** Advance icon bob animation timers while gameplay is active. */
  private step(): void {
    if (!this.playing) return;
    for (const item of this.items) item.ageTicks += 1;
  }

  /** Publish collectible icon hitboxes for centralized collision resolution. */
  private emitHitboxes(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    const hitboxes: PowerUpHitbox[] = this.items.map((item) => ({
      id: item.id,
      kind: item.kind,
      rect: {
        x: item.x,
        y: item.y,
        width: powerUpSize,
        height: powerUpSize,
      },
    }));
    loop.emit({ type: "hitbox:powerups", hitboxes });
  }

  /** Emit icon pickup render snapshots. */
  private emitSnapshot(loop: EventLoop<Events>): void {
    const powerUps: PowerUpSnapshot[] = this.items.map((item) => ({
      id: item.id,
      kind: item.kind,
      x: item.x,
      y: item.y,
      width: powerUpSize,
      height: powerUpSize,
      ageTicks: item.ageTicks,
    }));
    loop.emit({ type: "snapshot:powerups", powerUps });
  }
}
