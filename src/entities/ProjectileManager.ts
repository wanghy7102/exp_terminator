import { tileSize, viewport } from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  LiftPlatformSnapshot,
  ProjectileHitbox,
  ProjectileKind,
  ProjectileOwner,
  ProjectileSnapshot,
  TileKind,
} from "../events/types";
import { findOverlappingSolidTile, rectsOverlap } from "../utils/tilePhysics";

interface ActiveProjectile {
  readonly id: number;
  readonly owner: ProjectileOwner;
  readonly weapon: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly width: number;
  readonly height: number;
  readonly damage: number;
  distanceTraveled: number;
  readonly maxDistance: number;
  readonly accel: number;
  readonly maxSpeed: number;
  readonly splashRadius: number;
  readonly pierce: boolean;
  readonly hitEnemyIds: Set<number>;
  ageTicks: number;
}

/** Own all active player shots and downward Drone bolts. */
export class ProjectileManager {
  private grid: readonly (readonly TileKind[])[] = [];
  private lifts: readonly LiftPlatformSnapshot[] = [];
  private stageWidth: number = viewport.width;
  private playing = false;
  private nextId = 1;
  private projectiles: ActiveProjectile[] = [];

  /** Subscribe projectile spawning, stepping, removal, and snapshots to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage }) => {
        this.grid = stage.grid;
        this.lifts = [];
        this.stageWidth = stage.cols * tileSize;
        this.projectiles = [];
        this.nextId = 1;
      }),
      loop.on("stage:liftsUpdated", ({ lifts }) => {
        this.lifts = lifts;
      }),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
      }),
      loop.on("projectile:spawn", (event) => this.spawn(event)),
      loop.on("projectile:remove", ({ id }) => {
        this.projectiles = this.projectiles.filter((proj) => proj.id !== id);
      }),
      loop.on("projectile:hitEnemy", ({ projectileId, enemyId }) => {
        const proj = this.projectiles.find((item) => item.id === projectileId);
        if (proj) proj.hitEnemyIds.add(enemyId);
      }),
      loop.on("projectiles:step", () => this.step(loop)),
      loop.on("collisions:collect", () => this.emitHitboxes(loop)),
      loop.on("render", () => this.emitSnapshot(loop)),
    ]);
  }

  /** Create a new active projectile from a spawn event payload. */
  private spawn(event: Events["projectile:spawn"]): void {
    this.projectiles.push({
      id: this.nextId++,
      owner: event.owner,
      weapon: event.weapon,
      x: event.x,
      y: event.y,
      vx: event.vx,
      vy: event.vy,
      width: event.width,
      height: event.height,
      damage: event.damage,
      distanceTraveled: 0,
      maxDistance: event.maxDistance,
      accel: event.accel,
      maxSpeed: event.maxSpeed,
      splashRadius: event.splashRadius,
      pierce: event.pierce,
      hitEnemyIds: new Set<number>(),
      ageTicks: 0,
    });
  }

  /** Advance projectiles, apply rocket acceleration, smoke trails, and wall collisions. */
  private step(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    const kept: ActiveProjectile[] = [];
    for (const proj of this.projectiles) {
      proj.ageTicks += 1;
      if (proj.accel > 0) this.accelerate(proj);
      proj.x += proj.vx;
      proj.y += proj.vy;
      proj.distanceTraveled += Math.hypot(proj.vx, proj.vy);
      if (proj.weapon === "rocket" && proj.ageTicks % 3 === 0) {
        this.emitRocketSmoke(loop, proj);
      }
      if (this.shouldRemove(loop, proj)) continue;
      kept.push(proj);
    }
    this.projectiles = kept;
  }

  /** Accelerate rockets smoothly up to their top speed in flight direction. */
  private accelerate(proj: ActiveProjectile): void {
    const dir = proj.vx >= 0 ? 1 : -1;
    proj.vx = dir * Math.min(proj.maxSpeed, Math.abs(proj.vx) + proj.accel);
  }

  /** Emit a small trailing smoke puff behind an active rocket. */
  private emitRocketSmoke(
    loop: EventLoop<Events>,
    proj: ActiveProjectile,
  ): void {
    const tailX = proj.vx >= 0 ? proj.x : proj.x + proj.width;
    loop.emit({
      type: "fx:spawn",
      kind: "smoke",
      x: tailX,
      y: proj.y + proj.height / 2,
      radius: 5,
      color: 0xcbd5e1,
    });
  }

  /** Check range, world boundaries, and solid tile impacts for a projectile. */
  private shouldRemove(
    loop: EventLoop<Events>,
    proj: ActiveProjectile,
  ): boolean {
    if (
      proj.distanceTraveled >= proj.maxDistance ||
      proj.x + proj.width < 0 ||
      proj.x > this.stageWidth ||
      proj.y < -tileSize ||
      proj.y > viewport.height + tileSize
    ) {
      return true;
    }
    const wall = findOverlappingSolidTile(this.grid, proj);
    const liftHit = this.lifts.some((lift) => rectsOverlap(proj, lift));
    if (!wall && !liftHit) return false;
    this.handleWallHit(loop, proj);
    return true;
  }

  /** Detonate rockets on wall impacts or emit metallic impact sparks for other shots. */
  private handleWallHit(loop: EventLoop<Events>, proj: ActiveProjectile): void {
    const cx = proj.x + proj.width / 2;
    const cy = proj.y + proj.height / 2;
    if (proj.splashRadius > 0) {
      loop.emit({
        type: "projectile:exploded",
        x: cx,
        y: cy,
        radius: proj.splashRadius,
        damage: proj.damage,
      });
      loop.emit({
        type: "fx:spawn",
        kind: "explosion",
        x: cx,
        y: cy,
        radius: proj.splashRadius,
        color: 0xf97316,
      });
      loop.emit({ type: "sound:play", cue: "explosion" });
      return;
    }
    loop.emit({
      type: "fx:spawn",
      kind: "spark",
      x: cx,
      y: cy,
      radius: 8,
      color: proj.weapon === "laser" ? 0x22d3ee : 0xfde047,
    });
  }

  /** Publish projectile hitboxes for centralized collision resolution. */
  private emitHitboxes(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    const hitboxes: ProjectileHitbox[] = this.projectiles.map((proj) => ({
      id: proj.id,
      owner: proj.owner,
      weapon: proj.weapon,
      damage: proj.damage,
      splashRadius: proj.splashRadius,
      pierce: proj.pierce,
      hitEnemyIds: proj.hitEnemyIds,
      rect: {
        x: proj.x,
        y: proj.y,
        width: proj.width,
        height: proj.height,
      },
    }));
    loop.emit({ type: "hitbox:projectiles", hitboxes });
  }

  /** Emit projectile render snapshots. */
  private emitSnapshot(loop: EventLoop<Events>): void {
    const projectiles: ProjectileSnapshot[] = this.projectiles.map((proj) => ({
      id: proj.id,
      owner: proj.owner,
      weapon: proj.weapon,
      x: proj.x,
      y: proj.y,
      width: proj.width,
      height: proj.height,
      vx: proj.vx,
      vy: proj.vy,
    }));
    loop.emit({ type: "snapshot:projectiles", projectiles });
  }
}
