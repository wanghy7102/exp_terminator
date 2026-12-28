import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  EnemyHitbox,
  Events,
  PlayerHitbox,
  PowerUpHitbox,
  ProjectileHitbox,
  Rect,
} from "../events/types";
import { rectsOverlap } from "../utils/tilePhysics";

const explosionColor = 0xf97316;

/** Centrally resolve overlaps from candidate hitboxes collected during a tick. */
export class CollisionResolver {
  private player: PlayerHitbox | null = null;
  private enemies: EnemyHitbox[] = [];
  private powerUps: PowerUpHitbox[] = [];
  private projectiles: ProjectileHitbox[] = [];
  private goal: Rect | null = null;
  private killedEnemyIds = new Set<number>();

  /** Subscribe candidate hitbox collectors and the deterministic resolve phase. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("collisions:collect", () => this.clear()),
      loop.on("hitbox:player", ({ hitbox }) => {
        this.player = hitbox;
      }),
      loop.on("hitbox:enemies", ({ hitboxes }) => {
        this.enemies = hitboxes;
      }),
      loop.on("hitbox:powerups", ({ hitboxes }) => {
        this.powerUps = hitboxes;
      }),
      loop.on("hitbox:projectiles", ({ hitboxes }) => {
        this.projectiles = hitboxes;
      }),
      loop.on("hitbox:goal", ({ rect }) => {
        this.goal = rect;
      }),
      loop.on("enemy:killed", ({ id }) => {
        this.killedEnemyIds.add(id);
      }),
      // A respawn in this tick must never inherit the old body's gate overlap.
      loop.on("player:died", () => {
        this.player = null;
      }),
      loop.on("collisions:shots", () => this.resolvePlayerProjectiles(loop)),
      loop.on("collisions:resolve", () => this.resolve(loop)),
      loop.on("collisions:extract", () => this.resolveGoal(loop)),
    ]);
  }

  /** Clear per-tick hitbox buffers before entities publish fresh candidates. */
  private clear(): void {
    this.player = null;
    this.enemies = [];
    this.powerUps = [];
    this.projectiles = [];
    this.goal = null;
    this.killedEnemyIds.clear();
  }

  /** Resolve pickups and incoming damage in deterministic order. */
  private resolve(loop: EventLoop<Events>): void {
    if (!this.player || this.player.dead) return;
    this.resolvePowerUps(loop, this.player);
    this.resolveEnemyProjectiles(loop, this.player);
    this.resolveEnemyContact(loop, this.player);
  }

  /** Test player shots against active Terminators, handling rockets and piercing lasers. */
  private resolvePlayerProjectiles(loop: EventLoop<Events>): void {
    for (const proj of this.projectiles) {
      if (proj.owner !== "player") continue;
      this.checkProjectileAgainstEnemies(loop, proj);
    }
  }

  /** Apply one player projectile against enemies until consumed (unless piercing). */
  private checkProjectileAgainstEnemies(
    loop: EventLoop<Events>,
    proj: ProjectileHitbox,
  ): void {
    for (const enemy of this.enemies) {
      if (this.killedEnemyIds.has(enemy.id)) continue;
      if (proj.hitEnemyIds.has(enemy.id)) continue;
      if (!rectsOverlap(proj.rect, enemy.rect)) continue;
      const cx = proj.rect.x + proj.rect.width / 2;
      const cy = proj.rect.y + proj.rect.height / 2;
      if (proj.splashRadius > 0) {
        this.detonateRocket(loop, proj, cx, cy);
        return;
      }
      loop.emit({
        type: "projectile:hitEnemy",
        projectileId: proj.id,
        enemyId: enemy.id,
        damage: proj.damage,
        weapon: proj.weapon,
        x: cx,
        y: cy,
      });
      if (!proj.pierce) {
        loop.emit({ type: "projectile:remove", id: proj.id });
        return;
      }
    }
  }

  /** Emit rocket blast damage, explosion FX, audio, and projectile removal. */
  private detonateRocket(
    loop: EventLoop<Events>,
    proj: ProjectileHitbox,
    cx: number,
    cy: number,
  ): void {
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
      color: explosionColor,
    });
    loop.emit({ type: "sound:play", cue: "explosion" });
    loop.emit({ type: "projectile:remove", id: proj.id });
  }

  /** Collect overlapping non-emerging mushrooms and weapon pickups. */
  private resolvePowerUps(loop: EventLoop<Events>, player: PlayerHitbox): void {
    for (const item of this.powerUps) {
      if (item.emerging) continue;
      if (rectsOverlap(player.rect, item.rect)) {
        loop.emit({ type: "powerup:collected", id: item.id, kind: item.kind });
      }
    }
  }

  /** Damage Sarah on overlapping enemy plasma bolts and remove the spent bolt. */
  private resolveEnemyProjectiles(
    loop: EventLoop<Events>,
    player: PlayerHitbox,
  ): void {
    for (const proj of this.projectiles) {
      if (proj.owner !== "enemy") continue;
      if (!rectsOverlap(player.rect, proj.rect)) continue;
      loop.emit({ type: "projectile:remove", id: proj.id });
      if (!player.invulnerable) {
        loop.emit({
          type: "player:damaged",
          sourceX: proj.rect.x + proj.rect.width / 2,
        });
      }
      return;
    }
  }

  /** Damage Sarah when touching any surviving Terminator while vulnerable. */
  private resolveEnemyContact(
    loop: EventLoop<Events>,
    player: PlayerHitbox,
  ): void {
    if (player.invulnerable) return;
    for (const enemy of this.enemies) {
      if (this.killedEnemyIds.has(enemy.id)) continue;
      if (!rectsOverlap(player.rect, enemy.rect)) continue;
      loop.emit({
        type: "player:damaged",
        sourceX: enemy.rect.x + enemy.rect.width / 2,
      });
      return;
    }
  }

  /** Complete the current stage when Sarah reaches the Extraction Gate. */
  private resolveGoal(loop: EventLoop<Events>): void {
    const player = this.player;
    if (!player || player.dead) return;
    if (this.goal && rectsOverlap(player.rect, this.goal)) {
      loop.emit({ type: "player:reachedGoal" });
    }
  }
}
