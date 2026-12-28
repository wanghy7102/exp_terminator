import type {
  EnemyKind,
  Facing,
  FxKind,
  GameScreen,
  PowerUpKind,
  ProjectileKind,
  ProjectileOwner,
  Rect,
  TileKind,
  WeaponType,
  WidgetButtonAction,
} from "./types";

export interface LiftPlatformSnapshot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly dy: number;
  readonly moving: boolean;
  readonly minY: number;
  readonly maxY: number;
}

export interface WidgetButtonSnapshot {
  readonly id: string;
  readonly platformId: string;
  readonly action: WidgetButtonAction;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly activeTicks: number;
}

export interface StageSnapshot {
  readonly name: string;
  readonly index: number;
  readonly cols: number;
  readonly rows: number;
  readonly grid: readonly (readonly TileKind[])[];
  readonly cameraX: number;
  readonly goalRect: Rect;
  readonly width: number;
  readonly lifts: readonly LiftPlatformSnapshot[];
  readonly buttons: readonly WidgetButtonSnapshot[];
}

export interface PlayerSnapshot {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly facing: Facing;
  readonly shielded: boolean;
  readonly weapon: WeaponType;
  readonly grounded: boolean;
  readonly climbing: boolean;
  readonly climbFrame: number;
  readonly invulnTicks: number;
  readonly runFrame: number;
  readonly dead: boolean;
  readonly moving: boolean;
}

export interface EnemySnapshot {
  readonly id: number;
  readonly kind: EnemyKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly facing: Facing;
  readonly hp: number;
  readonly maxHp: number;
  readonly hitFlashTicks: number;
  readonly walkFrame: number;
}

export interface PowerUpSnapshot {
  readonly id: number;
  readonly kind: PowerUpKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly ageTicks: number;
}

export interface ProjectileSnapshot {
  readonly id: number;
  readonly owner: ProjectileOwner;
  readonly weapon: ProjectileKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly vx: number;
  readonly vy: number;
}

export interface FxSnapshot {
  readonly id: number;
  readonly kind: FxKind;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly color: number;
  readonly text?: string;
  readonly life: number;
  readonly maxLife: number;
}

export interface HudSnapshot {
  readonly screen: GameScreen;
  readonly stageIndex: number;
  readonly totalStages: number;
  readonly stageName: string;
  readonly lives: number;
  readonly score: number;
  readonly kills: number;
  readonly shielded: boolean;
  readonly weapon: WeaponType;
}
