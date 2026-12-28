export const viewport = { width: 800, height: 480 } as const;

export const tileSize = 32;
export const ticksPerSecond = 60;
export const millisecondsPerSecond = 1000;
export const maxCatchUpMs = 100;

export const physics = {
  gravity: 0.52,
  maxFallSpeed: 11,
  playerRunSpeed: 3.8,
  // At full hold the apex clears three tiles while fitting under a five-tile ceiling.
  playerJumpVelocity: -11.1,
  jumpCutMultiplier: 0.68,
  coyoteTicks: 8,
  jumpBufferTicks: 9,
  invulnerableTicks: 90,
  knockbackVy: -5.5,
  knockbackVx: 3.2,
  knockbackTicks: 4,
  stompDamage: 3,
  stompBounceVy: -8.2,
  stompTolerancePx: 10,
  stompGraceTicks: 6,
  ladderClimbUpSpeed: 2.6,
  ladderClimbDownSpeed: 2.8,
  ladderRegrabTicks: 10,
  cameraLeadPx: 260,
  enemyActiveMarginLeft: 160,
  enemyActiveMarginRight: 240,
} as const;

export const playerSize = { width: 24, height: 46 } as const;

export const enemyConfigs = {
  trooper: { width: 26, height: 44, hp: 2, speed: 1.15, score: 200 },
  heavy: { width: 30, height: 48, hp: 6, speed: 0.75, score: 500 },
  drone: { width: 28, height: 22, hp: 2, speed: 1.25, score: 300 },
} as const;

export const powerUpSize = 24;

export const runRules = {
  initialLives: 3,
  stageClearDelayTicks: 120,
  totalStages: 3,
  shieldBonusScore: 500,
  weaponPickupScore: 150,
  stageClearBonusScore: 1000,
} as const;

export interface WeaponSpec {
  readonly cooldownTicks: number;
  readonly speed: number;
  readonly accel: number;
  readonly maxSpeed: number;
  readonly damage: number;
  readonly width: number;
  readonly height: number;
  readonly maxDistance: number;
  readonly pellets: number;
  readonly spreadVy: number;
  readonly splashRadius: number;
  readonly pierce: boolean;
}

export const weapons = {
  pistol: {
    cooldownTicks: 11,
    speed: 9,
    accel: 0,
    maxSpeed: 9,
    damage: 1,
    width: 10,
    height: 4,
    maxDistance: 420,
    pellets: 1,
    spreadVy: 0,
    splashRadius: 0,
    pierce: false,
  },
  shotgun: {
    cooldownTicks: 19,
    speed: 10.5,
    accel: 0,
    maxSpeed: 10.5,
    damage: 2,
    width: 10,
    height: 5,
    maxDistance: 260,
    pellets: 3,
    spreadVy: 1.6,
    splashRadius: 0,
    pierce: false,
  },
  rocket: {
    cooldownTicks: 33,
    speed: 5.5,
    accel: 0.18,
    maxSpeed: 10,
    damage: 6,
    width: 18,
    height: 10,
    maxDistance: 560,
    pellets: 1,
    spreadVy: 0,
    splashRadius: 80,
    pierce: false,
  },
  laser: {
    cooldownTicks: 18,
    speed: 15,
    accel: 0,
    maxSpeed: 15,
    damage: 4,
    width: 34,
    height: 6,
    maxDistance: 480,
    pellets: 1,
    spreadVy: 0,
    splashRadius: 0,
    pierce: true,
  },
} as const satisfies Record<string, WeaponSpec>;

export const droneBoltConfig = {
  speed: 4.2,
  width: 6,
  height: 12,
  maxDistance: 460,
  fireCooldownTicks: 95,
  initialFireDelayTicks: 35,
  rangeX: 220,
} as const;

export const fxDurations = {
  spark: 14,
  muzzle: 6,
  explosion: 24,
  debris: 22,
  text: 46,
  smoke: 12,
  hitFlash: 8,
} as const;

export const widgetConfig = {
  liftSpeed: 2.0,
  buttonSize: 32,
  coarseTouchHitSize: 44,
  liftHeight: 16,
  pulseTicks: 14,
  liftMoveSoundIntervalTicks: 16,
} as const;
