import {
  droneBoltConfig,
  enemyConfigs,
  fxDurations,
  physics,
  tileSize,
  viewport,
} from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  EnemyHitbox,
  EnemyKind,
  EnemySnapshot,
  EnemySpawn,
  Events,
  Facing,
  Rect,
  TileKind,
} from "../events/types";
import {
  circleOverlapsRect,
  hasFloorAhead,
  isDroneSpanSupported,
  moveHorizontalWithTiles,
  moveVerticalWithTiles,
} from "../utils/tilePhysics";

interface ActiveEnemy {
  readonly id: number;
  readonly kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  readonly width: number;
  readonly height: number;
  facing: Facing;
  hp: number;
  readonly maxHp: number;
  readonly speed: number;
  readonly score: number;
  fireTimer: number;
  hitFlashTicks: number;
  walkFrame: number;
}

/** Own melee Terminators (trooper, heavy), hovering downward-firing Drones, and damage. */
export class EnemyManager {
  private grid: readonly (readonly TileKind[])[] = [];
  private stageWidth: number = viewport.width;
  private cameraX = 0;
  private playerX = 0;
  private playerY = 0;
  private playing = false;
  private nextId = 1;
  private enemies: ActiveEnemy[] = [];

  /** Subscribe enemy spawning, patrol AI, stomp/projectile hits, and snapshots to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage }) => {
        this.grid = stage.grid;
        this.stageWidth = stage.cols * tileSize;
        this.cameraX = 0;
        this.spawnAll(stage.enemies);
      }),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
      }),
      loop.on("camera:updated", ({ cameraX }) => {
        this.cameraX = cameraX;
      }),
      loop.on("hitbox:player", ({ hitbox }) => {
        this.playerX = hitbox.rect.x + hitbox.rect.width / 2;
        this.playerY = hitbox.rect.y + hitbox.rect.height / 2;
      }),
      loop.on("enemies:step", () => this.step(loop)),
      loop.on("projectile:hitEnemy", ({ enemyId, damage, x, y }) =>
        this.damageById(loop, enemyId, damage, x, y),
      ),
      loop.on("player:stompedEnemy", ({ enemyId, damage, x, y }) =>
        this.damageById(loop, enemyId, damage, x, y),
      ),
      loop.on("projectile:exploded", ({ x, y, radius, damage }) =>
        this.applyExplosion(loop, x, y, radius, damage),
      ),
      loop.on("collisions:collect", () => this.emitHitboxes(loop)),
      loop.on("render", () => this.emitSnapshot(loop)),
    ]);
  }

  /** Instantiate all enemies defined for the loaded stage. */
  private spawnAll(spawns: readonly EnemySpawn[]): void {
    this.nextId = 1;
    this.enemies = spawns.map((spawn) => {
      const cfg = enemyConfigs[spawn.kind];
      const facing: Facing = spawn.patrolDir ?? -1;
      const y =
        spawn.kind === "drone"
          ? spawn.row * tileSize + Math.round((tileSize - cfg.height) / 2)
          : (spawn.row + 1) * tileSize - cfg.height;
      return {
        id: this.nextId++,
        kind: spawn.kind,
        x: spawn.col * tileSize + (tileSize - cfg.width) / 2,
        y,
        vx: facing * cfg.speed,
        vy: 0,
        width: cfg.width,
        height: cfg.height,
        facing,
        hp: cfg.hp,
        maxHp: cfg.hp,
        speed: cfg.speed,
        score: cfg.score,
        fireTimer: droneBoltConfig.initialFireDelayTicks,
        hitFlashTicks: 0,
        walkFrame: 0,
      };
    });
  }

  /** Advance active Terminators and Drones within the camera band. */
  private step(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    const minActiveX = this.cameraX - physics.enemyActiveMarginLeft;
    const maxActiveX =
      this.cameraX + viewport.width + physics.enemyActiveMarginRight;
    for (const enemy of this.enemies) {
      if (enemy.hitFlashTicks > 0) enemy.hitFlashTicks -= 1;
      if (enemy.x < minActiveX || enemy.x > maxActiveX) continue;
      if (enemy.kind === "drone") this.stepDrone(loop, enemy);
      else this.stepTerminator(enemy);
    }
  }

  /** Apply ground-only melee patrol movement with ledge and wall reversal. */
  private stepTerminator(enemy: ActiveEnemy): void {
    const rect: Rect = enemy;
    enemy.vy = Math.min(physics.maxFallSpeed, enemy.vy + physics.gravity);
    const vertical = moveVerticalWithTiles(this.grid, rect, enemy.vy);
    enemy.y = vertical.y;
    enemy.vy = vertical.vy;
    const groundedRect = { ...rect, y: enemy.y };
    if (
      vertical.grounded &&
      !hasFloorAhead(this.grid, groundedRect, enemy.facing)
    ) {
      enemy.facing = enemy.facing > 0 ? -1 : 1;
    }
    const horizontal = moveHorizontalWithTiles(
      this.grid,
      groundedRect,
      enemy.facing * enemy.speed,
      this.stageWidth,
    );
    enemy.x = horizontal.x;
    if (horizontal.hitWall) enemy.facing = enemy.facing > 0 ? -1 : 1;
    enemy.walkFrame += 0.14;
  }

  /** Patrol a hovering Drone strictly over contiguous solid ground spans and fire downward. */
  private stepDrone(loop: EventLoop<Events>, enemy: ActiveEnemy): void {
    enemy.vy = 0;
    const bottomRow = Math.floor((enemy.y + enemy.height) / tileSize);
    const horizontal = moveHorizontalWithTiles(
      this.grid,
      enemy,
      enemy.facing * enemy.speed,
      this.stageWidth,
    );
    const supported =
      !horizontal.hitWall &&
      isDroneSpanSupported(this.grid, horizontal.x, enemy.width, bottomRow);
    if (supported) enemy.x = horizontal.x;
    else enemy.facing = enemy.facing > 0 ? -1 : 1;
    enemy.walkFrame += 0.25;
    this.tryDroneFire(loop, enemy);
  }

  /** Fire a downward bolt when Sarah is below the Drone within horizontal trigger range. */
  private tryDroneFire(loop: EventLoop<Events>, enemy: ActiveEnemy): void {
    if (enemy.fireTimer > 0) {
      enemy.fireTimer -= 1;
      return;
    }
    const centerX = enemy.x + enemy.width / 2;
    const dx = Math.abs(this.playerX - centerX);
    if (this.playerY <= enemy.y + enemy.height || dx > droneBoltConfig.rangeX) {
      return;
    }
    enemy.fireTimer = droneBoltConfig.fireCooldownTicks;
    loop.emit({
      type: "projectile:spawn",
      owner: "enemy",
      weapon: "droneBolt",
      x: Math.round(centerX - droneBoltConfig.width / 2),
      y: enemy.y + enemy.height,
      vx: 0,
      vy: droneBoltConfig.speed,
      width: droneBoltConfig.width,
      height: droneBoltConfig.height,
      damage: 1,
      maxDistance: droneBoltConfig.maxDistance,
      accel: 0,
      maxSpeed: droneBoltConfig.speed,
      splashRadius: 0,
      pierce: false,
    });
    loop.emit({ type: "sound:play", cue: "droneFire" });
  }

  /** Apply direct projectile or stomp damage to a single enemy. */
  private damageById(
    loop: EventLoop<Events>,
    enemyId: number,
    damage: number,
    hitX: number,
    hitY: number,
  ): void {
    const enemy = this.enemies.find((item) => item.id === enemyId);
    if (enemy) this.applyDamage(loop, enemy, damage, hitX, hitY);
  }

  /** Apply rocket splash damage to every enemy overlapping the blast circle. */
  private applyExplosion(
    loop: EventLoop<Events>,
    cx: number,
    cy: number,
    radius: number,
    damage: number,
  ): void {
    const targets = this.enemies.filter((e) =>
      circleOverlapsRect(cx, cy, radius, e),
    );
    for (const enemy of targets) {
      this.applyDamage(
        loop,
        enemy,
        damage,
        enemy.x + enemy.width / 2,
        enemy.y + enemy.height / 2,
      );
    }
  }

  /** Reduce enemy HP, emit impact feedback, and destroy the unit at zero HP. */
  private applyDamage(
    loop: EventLoop<Events>,
    enemy: ActiveEnemy,
    damage: number,
    hitX: number,
    hitY: number,
  ): void {
    enemy.hp -= damage;
    enemy.hitFlashTicks = fxDurations.hitFlash;
    if (enemy.hp > 0) {
      loop.emit({
        type: "fx:spawn",
        kind: "spark",
        x: hitX,
        y: hitY,
        radius: 10,
        color: 0xfef08a,
      });
      loop.emit({ type: "sound:play", cue: "enemyHit" });
      return;
    }
    this.killEnemy(loop, enemy);
  }

  /** Remove a defeated enemy and emit score, scrap debris, and audio feedback. */
  private killEnemy(loop: EventLoop<Events>, enemy: ActiveEnemy): void {
    this.enemies = this.enemies.filter((item) => item.id !== enemy.id);
    const cx = enemy.x + enemy.width / 2;
    const cy = enemy.y + enemy.height / 2;
    loop.emit({
      type: "enemy:killed",
      id: enemy.id,
      kind: enemy.kind,
      x: cx,
      y: cy,
      score: enemy.score,
    });
    loop.emit({
      type: "fx:spawn",
      kind: "debris",
      x: cx,
      y: cy,
      radius: 22,
      color: 0x94a3b8,
    });
    loop.emit({
      type: "fx:spawn",
      kind: "text",
      x: cx,
      y: enemy.y - 6,
      radius: 0,
      color: 0xfef08a,
      text: `+${enemy.score}`,
    });
    loop.emit({ type: "sound:play", cue: "enemyKill" });
  }

  /** Publish active enemy hitboxes for collision resolution. */
  private emitHitboxes(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    const hitboxes: EnemyHitbox[] = this.enemies.map((e) => ({
      id: e.id,
      kind: e.kind,
      hp: e.hp,
      rect: { x: e.x, y: e.y, width: e.width, height: e.height },
    }));
    loop.emit({ type: "hitbox:enemies", hitboxes });
  }

  /** Emit enemy render snapshots. */
  private emitSnapshot(loop: EventLoop<Events>): void {
    const enemies: EnemySnapshot[] = this.enemies.map((enemy) => ({
      ...enemy,
    }));
    loop.emit({ type: "snapshot:enemies", enemies });
  }
}
