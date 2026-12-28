import { physics, powerUpSize, tileSize, viewport } from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  PowerUpHitbox,
  PowerUpKind,
  PowerUpSnapshot,
  PowerUpSpawn,
  Rect,
  TileKind,
} from "../events/types";
import {
  moveHorizontalWithTiles,
  moveVerticalWithTiles,
} from "../utils/tilePhysics";

interface ActivePowerUp {
  readonly id: number;
  readonly kind: PowerUpKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageTicks: number;
  emergeTicks: number;
}

/** Own spawned mushrooms and weapon power-ups (shotgun, rocket launcher, laser). */
export class PowerUpManager {
  private grid: readonly (readonly TileKind[])[] = [];
  private stageWidth: number = viewport.width;
  private playing = false;
  private nextId = 1;
  private items: ActivePowerUp[] = [];

  /** Subscribe power-up spawning, movement, collection, and snapshots to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage }) => {
        this.grid = stage.grid;
        this.stageWidth = stage.cols * tileSize;
        this.nextId = 1;
        this.items = [];
        this.spawnPlaced(stage.powerUps);
      }),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
      }),
      loop.on("powerup:spawn", ({ kind, x, y, fromCrate }) =>
        this.spawnItem(kind, x, y, fromCrate),
      ),
      loop.on("powerup:collected", ({ id }) => {
        this.items = this.items.filter((item) => item.id !== id);
      }),
      loop.on("powerups:step", () => this.step()),
      loop.on("collisions:collect", () => this.emitHitboxes(loop)),
      loop.on("render", () => this.emitSnapshot(loop)),
    ]);
  }

  /** Spawn pre-placed stage pickups that sit ready for Sarah to collect. */
  private spawnPlaced(spawns: readonly PowerUpSpawn[]): void {
    for (const spawn of spawns) {
      this.spawnItem(
        spawn.kind,
        spawn.col * tileSize + (tileSize - powerUpSize) / 2,
        spawn.row * tileSize + (tileSize - powerUpSize) / 2,
        false,
      );
    }
  }

  /** Add a new mushroom or weapon pickup, optionally emerging from a bumped crate. */
  private spawnItem(
    kind: PowerUpKind,
    x: number,
    y: number,
    fromCrate: boolean,
  ): void {
    this.items.push({
      id: this.nextId++,
      kind,
      x,
      y,
      vx: kind === "mushroom" ? physics.mushroomSpeed : 0,
      vy: 0,
      ageTicks: 0,
      emergeTicks:
        fromCrate && kind === "mushroom" ? physics.powerUpEmergeTicks : 0,
    });
  }

  /** Advance crate emergence, sliding mushrooms, and bobbing weapon pickups. */
  private step(): void {
    if (!this.playing) return;
    const kept: ActivePowerUp[] = [];
    for (const item of this.items) {
      item.ageTicks += 1;
      if (item.emergeTicks > 0) {
        item.y -= physics.powerUpRiseSpeed;
        item.emergeTicks -= 1;
        kept.push(item);
        continue;
      }
      if (item.kind === "mushroom") this.stepMushroom(item);
      if (item.y <= viewport.height + tileSize) kept.push(item);
    }
    this.items = kept;
  }

  /** Slide a mushroom horizontally, bouncing off solid walls and landing on platforms. */
  private stepMushroom(item: ActivePowerUp): void {
    const rect: Rect = {
      x: item.x,
      y: item.y,
      width: powerUpSize,
      height: powerUpSize,
    };
    const horizontal = moveHorizontalWithTiles(
      this.grid,
      rect,
      item.vx,
      this.stageWidth,
    );
    item.x = horizontal.x;
    if (horizontal.hitWall) item.vx = -item.vx;

    item.vy = Math.min(physics.maxFallSpeed, item.vy + physics.gravity);
    const vertical = moveVerticalWithTiles(
      this.grid,
      { ...rect, x: item.x },
      item.vy,
    );
    item.y = vertical.y;
    item.vy = vertical.vy;
  }

  /** Publish collectible power-up hitboxes for centralized collision resolution. */
  private emitHitboxes(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    const hitboxes: PowerUpHitbox[] = this.items.map((item) => ({
      id: item.id,
      kind: item.kind,
      emerging: item.emergeTicks > 0,
      rect: {
        x: item.x,
        y: item.y,
        width: powerUpSize,
        height: powerUpSize,
      },
    }));
    loop.emit({ type: "hitbox:powerups", hitboxes });
  }

  /** Emit power-up render snapshots. */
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
