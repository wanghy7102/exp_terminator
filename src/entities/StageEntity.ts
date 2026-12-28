import {
  fxDurations,
  physics,
  tileSize,
  viewport,
  widgetConfig,
} from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  FxKind,
  FxSnapshot,
  LiftPlatformSnapshot,
  Rect,
  StageData,
  TileKind,
  WidgetButtonAction,
  WidgetButtonSnapshot,
} from "../events/types";
import { findOverlappingSolidTile, rectsOverlap } from "../utils/tilePhysics";

interface ActiveFx {
  readonly id: number;
  readonly kind: FxKind;
  x: number;
  y: number;
  radius: number;
  readonly color: number;
  readonly text?: string;
  life: number;
  readonly maxLife: number;
}

interface ActiveLift {
  readonly id: string;
  readonly x: number;
  y: number;
  readonly width: number;
  readonly height: number;
  readonly minY: number;
  readonly maxY: number;
  targetY: number;
  dy: number;
}

interface ActiveButton {
  readonly id: string;
  readonly platformId: string;
  readonly action: WidgetButtonAction;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  activeTicks: number;
}

/** Own the active tile grid, moving lift platforms, widget buttons, camera scroll, goal gate, and FX. */
export class StageEntity {
  private stage?: StageData;
  private grid: TileKind[][] = [];
  private goalRect: Rect = { x: 0, y: 0, width: tileSize, height: tileSize };
  private cameraX = 0;
  private stageWidth: number = viewport.width;
  private playing = false;
  private nextFxId = 1;
  private fxList: ActiveFx[] = [];
  private lifts: ActiveLift[] = [];
  private buttons: ActiveButton[] = [];
  private playerRect: Rect | null = null;
  private moveSoundCooldown = 0;

  /** Subscribe stage state, widgets, camera tracking, and FX lifecycle to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage }) => this.loadStage(loop, stage)),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
      }),
      loop.on("player:respawn", ({ x }) => {
        this.playerRect = null;
        this.centerCamera(loop, x);
      }),
      loop.on("player:died", () => {
        this.playerRect = null;
      }),
      loop.on("widget:activate", ({ buttonId }) =>
        this.activateButton(loop, buttonId),
      ),
      loop.on("fx:spawn", (event) => this.spawnFx(event)),
      loop.on("hitbox:player", ({ hitbox }) => {
        this.playerRect = hitbox.dead ? null : hitbox.rect;
        this.centerCamera(loop, hitbox.rect.x);
      }),
      loop.on("stage:step", () => this.step(loop)),
      loop.on("collisions:collect", () => this.emitGoal(loop)),
      loop.on("render", () => this.emitSnapshots(loop)),
    ]);
  }

  /** Replace the active tile grid, lifts, buttons, camera, and FX for a newly loaded stage. */
  private loadStage(loop: EventLoop<Events>, stage: StageData): void {
    this.stage = stage;
    this.grid = stage.grid;
    this.goalRect = stage.goalRect;
    this.stageWidth = stage.cols * tileSize;
    this.cameraX = 0;
    this.fxList = [];
    this.playerRect = null;
    this.moveSoundCooldown = 0;
    this.lifts = (stage.lifts ?? []).map((lift) => {
      const startY = lift.startRow * tileSize;
      return {
        id: lift.id,
        x: lift.col * tileSize,
        y: startY,
        width: lift.widthCols * tileSize,
        height: widgetConfig.liftHeight,
        minY: lift.minRow * tileSize,
        maxY: lift.maxRow * tileSize,
        targetY: startY,
        dy: 0,
      };
    });
    this.buttons = (stage.buttons ?? []).map((btn) => ({
      id: btn.id,
      platformId: btn.platformId,
      action: btn.action,
      x: btn.col * tileSize,
      y: btn.row * tileSize,
      width: widgetConfig.buttonSize,
      height: widgetConfig.buttonSize,
      activeTicks: 0,
    }));
    this.emitLifts(loop);
  }

  /** Command a linked lift platform toward its top or bottom stop when its button is visible. */
  private activateButton(loop: EventLoop<Events>, buttonId: string): void {
    if (!this.playing) return;
    const btn = this.buttons.find((item) => item.id === buttonId);
    if (!btn) return;
    if (
      btn.x + btn.width <= this.cameraX ||
      btn.x >= this.cameraX + viewport.width
    ) {
      return;
    }
    const lift = this.lifts.find((item) => item.id === btn.platformId);
    if (!lift) return;
    btn.activeTicks = widgetConfig.pulseTicks;
    lift.targetY = btn.action === "lift-up" ? lift.minY : lift.maxY;
    loop.emit({ type: "sound:play", cue: "widgetClick" });
  }

  /** Advance active FX, widget button pulses, and moving lift platforms. */
  private step(loop: EventLoop<Events>): void {
    if (!this.playing) return;
    this.stepFx();
    this.stepLifts(loop);
  }

  /** Move lifts toward their target stops with anti-crush checks and throttled audio. */
  private stepLifts(loop: EventLoop<Events>): void {
    for (const btn of this.buttons) {
      if (btn.activeTicks > 0) btn.activeTicks -= 1;
    }
    let anyMoving = false;
    for (const lift of this.lifts) {
      const delta = lift.targetY - lift.y;
      if (Math.abs(delta) < 0.01) {
        lift.dy = 0;
        continue;
      }
      const stepY =
        Math.sign(delta) * Math.min(Math.abs(delta), widgetConfig.liftSpeed);
      if (this.wouldCrushPlayer(lift, stepY)) {
        lift.dy = 0;
        lift.targetY = lift.y;
        continue;
      }
      lift.y += stepY;
      lift.dy = stepY;
      anyMoving = true;
    }
    if (this.moveSoundCooldown > 0) this.moveSoundCooldown -= 1;
    if (anyMoving && this.moveSoundCooldown === 0) {
      this.moveSoundCooldown = widgetConfig.liftMoveSoundIntervalTicks;
      loop.emit({ type: "sound:play", cue: "liftMove" });
    }
    this.emitLifts(loop);
  }

  /** Return true if moving lift by stepY would pin Sarah against a solid ceiling or floor. */
  private wouldCrushPlayer(lift: ActiveLift, stepY: number): boolean {
    const player = this.playerRect;
    if (!player) return false;
    const horizOverlap =
      player.x < lift.x + lift.width && player.x + player.width > lift.x;
    if (!horizOverlap) return false;
    if (stepY < 0) {
      const riding = Math.abs(player.y + player.height - lift.y) <= 3;
      if (!riding) return false;
      return (
        findOverlappingSolidTile(this.grid, {
          ...player,
          y: player.y + stepY,
        }) !== null
      );
    }
    const nextLift: Rect = {
      x: lift.x,
      y: lift.y + stepY,
      width: lift.width,
      height: lift.height,
    };
    const playerBelow = player.y >= lift.y + lift.height - 2;
    if (!playerBelow || !rectsOverlap(player, nextLift)) return false;
    return (
      findOverlappingSolidTile(this.grid, {
        ...player,
        y: player.y + stepY,
      }) !== null
    );
  }

  /** Publish updated lift snapshots so PlayerEntity and ProjectileManager stay in sync. */
  private emitLifts(loop: EventLoop<Events>): void {
    loop.emit({ type: "stage:liftsUpdated", lifts: this.liftSnapshots() });
  }

  /** Build immutable snapshots of all active lift platforms. */
  private liftSnapshots(): LiftPlatformSnapshot[] {
    return this.lifts.map((lift) => ({
      id: lift.id,
      x: lift.x,
      y: lift.y,
      width: lift.width,
      height: lift.height,
      dy: lift.dy,
      moving: Math.abs(lift.dy) > 0,
      minY: lift.minY,
      maxY: lift.maxY,
    }));
  }

  /** Smoothly scroll the camera to follow Sarah without leaving stage boundaries. */
  private centerCamera(loop: EventLoop<Events>, playerX: number): void {
    const maxCamera = Math.max(0, this.stageWidth - viewport.width);
    const desired = playerX - physics.cameraLeadPx;
    const clamped = Math.max(0, Math.min(maxCamera, desired));
    if (Math.abs(clamped - this.cameraX) > 0.01) {
      this.cameraX = clamped;
      loop.emit({ type: "camera:updated", cameraX: this.cameraX });
    }
  }

  /** Append a short-lived visual effect using configured durations. */
  private spawnFx(event: Events["fx:spawn"]): void {
    const maxLife = fxDurations[event.kind];
    this.fxList.push({
      id: this.nextFxId++,
      kind: event.kind,
      x: event.x,
      y: event.y,
      radius: event.radius,
      color: event.color,
      text: event.text,
      life: maxLife,
      maxLife,
    });
  }

  /** Advance active visual effects and prune expired entries. */
  private stepFx(): void {
    const next: ActiveFx[] = [];
    for (const fx of this.fxList) {
      fx.life -= 1;
      if (fx.kind === "text") fx.y -= 0.7;
      if (fx.kind === "smoke") fx.y -= 0.35;
      if (fx.life > 0) next.push(fx);
    }
    this.fxList = next;
  }

  /** Publish the stage extraction gate hitbox for centralized collision resolution. */
  private emitGoal(loop: EventLoop<Events>): void {
    if (!this.playing || !this.stage) return;
    loop.emit({ type: "hitbox:goal", rect: this.goalRect });
  }

  /** Emit read-only stage and FX snapshots for the renderer. */
  private emitSnapshots(loop: EventLoop<Events>): void {
    if (!this.stage) return;
    const buttons: WidgetButtonSnapshot[] = this.buttons.map((b) => ({ ...b }));
    loop.emit({
      type: "snapshot:stage",
      stage: {
        name: this.stage.name,
        index: this.stage.index,
        cols: this.stage.cols,
        rows: this.stage.rows,
        grid: this.grid,
        cameraX: this.cameraX,
        goalRect: this.goalRect,
        width: this.stageWidth,
        lifts: this.liftSnapshots(),
        buttons,
      },
    });
    const fx: FxSnapshot[] = this.fxList.map((item) => ({ ...item }));
    loop.emit({ type: "snapshot:fx", fx });
  }
}
