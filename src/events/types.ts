import type {
  EnemySnapshot,
  FxSnapshot,
  HudSnapshot,
  PlayerSnapshot,
  PowerUpSnapshot,
  ProjectileSnapshot,
  StageSnapshot,
} from "./snapshots";

export type {
  EnemySnapshot,
  FxSnapshot,
  HudSnapshot,
  PlayerSnapshot,
  PowerUpSnapshot,
  ProjectileSnapshot,
  StageSnapshot,
} from "./snapshots";

export type Facing = 1 | -1;
export type PlayerSize = "big" | "small";
export type WeaponType = "pistol" | "shotgun" | "rocket" | "laser";
export type PowerUpKind = "mushroom" | "shotgun" | "rocket" | "laser";
export type EnemyKind = "trooper" | "gunner" | "heavy";
export type TileKind =
  "empty" | "ground" | "brick" | "crate" | "usedCrate" | "steel" | "goal";
export type GameScreen =
  "title" | "playing" | "paused" | "stageClear" | "victory" | "gameover";
export type ProjectileOwner = "player" | "enemy";
export type ProjectileKind = WeaponType | "plasma";
export type FxKind =
  "spark" | "muzzle" | "explosion" | "debris" | "text" | "smoke";
export type SoundCue =
  | "jump"
  | "crate"
  | "grow"
  | "shrink"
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
  readonly jumpPressed: boolean;
  readonly jumpHeld: boolean;
  readonly firePressed: boolean;
  readonly fireHeld: boolean;
}

export interface StageTheme {
  readonly skyTop: number;
  readonly skyBottom: number;
  readonly horizonGlow: number;
  readonly skyline: number;
  readonly accent: number;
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

export interface StageData {
  readonly index: number;
  readonly name: string;
  readonly theme: StageTheme;
  readonly cols: number;
  readonly rows: number;
  readonly grid: TileKind[][];
  readonly cratePayloads: Map<string, PowerUpKind>;
  readonly playerStart: { readonly x: number; readonly feetY: number };
  readonly goalRect: Rect;
  readonly enemies: readonly EnemySpawn[];
  readonly powerUps: readonly PowerUpSpawn[];
}

export interface StageLoadedPayload {
  readonly stage: StageData;
  readonly preserveLoadout: boolean;
}

export interface PlayerHitbox {
  readonly rect: Rect;
  readonly size: PlayerSize;
  readonly invulnerable: boolean;
  readonly dead: boolean;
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
  readonly emerging: boolean;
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
  "stage:tileChanged": {
    type: "stage:tileChanged";
    col: number;
    row: number;
    tile: TileKind;
  };
  "player:command": { type: "player:command"; command: PlayerCommand };
  "player:crateBump": {
    type: "player:crateBump";
    col: number;
    row: number;
    playerSize: PlayerSize;
  };
  "player:damaged": { type: "player:damaged"; sourceX: number };
  "player:fell": { type: "player:fell" };
  "player:reachedGoal": { type: "player:reachedGoal" };
  "player:sizeChanged": { type: "player:sizeChanged"; size: PlayerSize };
  "player:weaponChanged": { type: "player:weaponChanged"; weapon: WeaponType };
  "player:died": { type: "player:died" };
  "player:respawn": { type: "player:respawn"; x: number; feetY: number };
  "powerup:spawn": {
    type: "powerup:spawn";
    kind: PowerUpKind;
    x: number;
    y: number;
    fromCrate: boolean;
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
