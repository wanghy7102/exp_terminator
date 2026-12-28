import type {
  EnemySnapshot,
  FxSnapshot,
  HudSnapshot,
  LiftPlatformSnapshot,
  PlayerSnapshot,
  PowerUpSnapshot,
  ProjectileSnapshot,
  StageSnapshot,
} from "./snapshots";

export type {
  EnemySnapshot,
  FxSnapshot,
  HudSnapshot,
  LiftPlatformSnapshot,
  PlayerSnapshot,
  PowerUpSnapshot,
  ProjectileSnapshot,
  StageSnapshot,
  WidgetButtonSnapshot,
} from "./snapshots";

export type Facing = 1 | -1;
export type WeaponType = "pistol" | "shotgun" | "rocket" | "laser";
export type PowerUpKind = "shield" | "shotgun" | "rocket" | "laser";
export type EnemyKind = "trooper" | "heavy" | "drone";
export type TileKind = "empty" | "ground" | "steel" | "ladder" | "goal";
export type GameScreen =
  "title" | "playing" | "paused" | "stageClear" | "victory" | "gameover";
export type ProjectileOwner = "player" | "enemy";
export type ProjectileKind = WeaponType | "droneBolt";
export type FxKind =
  "spark" | "muzzle" | "explosion" | "debris" | "text" | "smoke";
export type SoundCue =
  | "jump"
  | "stomp"
  | "droneFire"
  | "widgetClick"
  | "liftMove"
  | "shieldPickup"
  | "shieldBreak"
  | "powerup"
  | "pistol"
  | "shotgun"
  | "rocket"
  | "explosion"
  | "laser"
  | "enemyHit"
  | "enemyKill"
  | "die"
  | "stageClear"
  | "victory"
  | "gameover";

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PlayerCommand {
  readonly moveX: -1 | 0 | 1;
  readonly moveY: -1 | 0 | 1;
  readonly upPressed: boolean;
  readonly upHeld: boolean;
  readonly jumpPressed: boolean;
  readonly jumpHeld: boolean;
  readonly firePressed: boolean;
  readonly fireHeld: boolean;
}

export interface EnemySpawn {
  readonly kind: EnemyKind;
  readonly col: number;
  readonly row: number;
  readonly patrolDir?: Facing;
}

export interface PowerUpSpawn {
  readonly kind: PowerUpKind;
  readonly col: number;
  readonly row: number;
}

export type WidgetButtonAction = "lift-up" | "lift-down";

export interface LiftPlatformSpawn {
  readonly id: string;
  readonly col: number;
  readonly widthCols: number;
  readonly startRow: number;
  readonly minRow: number;
  readonly maxRow: number;
}

export interface WidgetButtonSpawn {
  readonly id: string;
  readonly platformId: string;
  readonly action: WidgetButtonAction;
  readonly col: number;
  readonly row: number;
}

export interface StageData {
  readonly index: number;
  readonly name: string;
  readonly cols: number;
  readonly rows: number;
  readonly grid: TileKind[][];
  readonly playerStart: { readonly x: number; readonly feetY: number };
  readonly goalRect: Rect;
  readonly enemies: readonly EnemySpawn[];
  readonly powerUps: readonly PowerUpSpawn[];
  readonly lifts?: readonly LiftPlatformSpawn[];
  readonly buttons?: readonly WidgetButtonSpawn[];
}

export interface StageLoadedPayload {
  readonly stage: StageData;
  readonly preserveLoadout: boolean;
}

export interface PlayerHitbox {
  readonly rect: Rect;
  readonly shielded: boolean;
  readonly invulnerable: boolean;
  readonly dead: boolean;
  readonly vy: number;
  readonly prevBottom: number;
}

export interface EnemyHitbox {
  readonly id: number;
  readonly kind: EnemyKind;
  readonly rect: Rect;
  readonly hp: number;
}

export interface PowerUpHitbox {
  readonly id: number;
  readonly kind: PowerUpKind;
  readonly rect: Rect;
}

export interface ProjectileHitbox {
  readonly id: number;
  readonly owner: ProjectileOwner;
  readonly weapon: ProjectileKind;
  readonly rect: Rect;
  readonly damage: number;
  readonly splashRadius: number;
  readonly pierce: boolean;
  readonly hitEnemyIds: ReadonlySet<number>;
}

export type Events = {
  advance: { type: "advance" };
  render: { type: "render" };
  "input:sample": { type: "input:sample" };
  "stage:step": { type: "stage:step" };
  "player:step": { type: "player:step" };
  "enemies:step": { type: "enemies:step" };
  "powerups:step": { type: "powerups:step" };
  "projectiles:step": { type: "projectiles:step" };
  "collisions:collect": { type: "collisions:collect" };
  "collisions:shots": { type: "collisions:shots" };
  "collisions:resolve": { type: "collisions:resolve" };
  "collisions:extract": { type: "collisions:extract" };
  "game:start": { type: "game:start" };
  "game:pause": { type: "game:pause" };
  "game:resume": { type: "game:resume" };
  "game:restart": { type: "game:restart" };
  "game:stageLoaded": { type: "game:stageLoaded" } & StageLoadedPayload;
  "game:screenChanged": { type: "game:screenChanged"; screen: GameScreen };
  "widget:activate": { type: "widget:activate"; buttonId: string };
  "stage:liftsUpdated": {
    type: "stage:liftsUpdated";
    lifts: readonly LiftPlatformSnapshot[];
  };
  "player:command": { type: "player:command"; command: PlayerCommand };
  "player:stompedEnemy": {
    type: "player:stompedEnemy";
    enemyId: number;
    damage: number;
    x: number;
    y: number;
  };
  "player:damaged": { type: "player:damaged"; sourceX: number };
  "player:fell": { type: "player:fell" };
  "player:reachedGoal": { type: "player:reachedGoal" };
  "player:shieldChanged": { type: "player:shieldChanged"; shielded: boolean };
  "player:shieldBonus": { type: "player:shieldBonus"; score: number };
  "player:weaponChanged": { type: "player:weaponChanged"; weapon: WeaponType };
  "player:died": { type: "player:died" };
  "player:respawn": { type: "player:respawn"; x: number; feetY: number };
  "powerup:spawn": {
    type: "powerup:spawn";
    kind: PowerUpKind;
    x: number;
    y: number;
  };
  "powerup:collected": {
    type: "powerup:collected";
    id: number;
    kind: PowerUpKind;
  };
  "projectile:spawn": {
    type: "projectile:spawn";
    owner: ProjectileOwner;
    weapon: ProjectileKind;
    x: number;
    y: number;
    vx: number;
    vy: number;
    width: number;
    height: number;
    damage: number;
    maxDistance: number;
    accel: number;
    maxSpeed: number;
    splashRadius: number;
    pierce: boolean;
  };
  "projectile:remove": { type: "projectile:remove"; id: number };
  "projectile:hitEnemy": {
    type: "projectile:hitEnemy";
    projectileId: number;
    enemyId: number;
    damage: number;
    weapon: ProjectileKind;
    x: number;
    y: number;
  };
  "projectile:exploded": {
    type: "projectile:exploded";
    x: number;
    y: number;
    radius: number;
    damage: number;
  };
  "enemy:killed": {
    type: "enemy:killed";
    id: number;
    kind: EnemyKind;
    x: number;
    y: number;
    score: number;
  };
  "fx:spawn": {
    type: "fx:spawn";
    kind: FxKind;
    x: number;
    y: number;
    radius: number;
    color: number;
    text?: string;
  };
  "sound:play": { type: "sound:play"; cue: SoundCue };
  "hitbox:player": { type: "hitbox:player"; hitbox: PlayerHitbox };
  "hitbox:enemies": { type: "hitbox:enemies"; hitboxes: EnemyHitbox[] };
  "hitbox:powerups": { type: "hitbox:powerups"; hitboxes: PowerUpHitbox[] };
  "hitbox:projectiles": {
    type: "hitbox:projectiles";
    hitboxes: ProjectileHitbox[];
  };
  "hitbox:goal": { type: "hitbox:goal"; rect: Rect };
  "camera:updated": { type: "camera:updated"; cameraX: number };
  "snapshot:stage": { type: "snapshot:stage"; stage: StageSnapshot };
  "snapshot:player": { type: "snapshot:player"; player: PlayerSnapshot };
  "snapshot:enemies": { type: "snapshot:enemies"; enemies: EnemySnapshot[] };
  "snapshot:powerups": {
    type: "snapshot:powerups";
    powerUps: PowerUpSnapshot[];
  };
  "snapshot:projectiles": {
    type: "snapshot:projectiles";
    projectiles: ProjectileSnapshot[];
  };
  "snapshot:fx": { type: "snapshot:fx"; fx: FxSnapshot[] };
  "snapshot:hud": { type: "snapshot:hud"; hud: HudSnapshot };
};
