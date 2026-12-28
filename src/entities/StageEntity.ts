import { fxDurations, physics, tileSize, viewport } from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  FxKind,
  FxSnapshot,
  Rect,
  StageData,
  TileKind,
} from "../events/types";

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

/** Own the active tile grid, camera scroll, goal gate, and transient visual effects. */
export class StageEntity {
  private stage?: StageData;
  private grid: TileKind[][] = [];
  private goalRect: Rect = { x: 0, y: 0, width: tileSize, height: tileSize };
  private cameraX = 0;
  private stageWidth: number = viewport.width;
  private playing = false;
  private nextFxId = 1;
  private fxList: ActiveFx[] = [];

  /** Subscribe stage state, camera tracking, and FX lifecycle to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage }) => this.loadStage(stage)),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
      }),
      loop.on("player:respawn", ({ x }) => this.centerCamera(loop, x)),
      loop.on("fx:spawn", (event) => this.spawnFx(event)),
      loop.on("hitbox:player", ({ hitbox }) =>
        this.centerCamera(loop, hitbox.rect.x),
      ),
      loop.on("stage:step", () => this.stepFx()),
      loop.on("collisions:collect", () => this.emitGoal(loop)),
      loop.on("render", () => this.emitSnapshots(loop)),
    ]);
  }

  /** Replace the active tile grid and reset camera and FX for a newly loaded stage. */
  private loadStage(stage: StageData): void {
    this.stage = stage;
    this.grid = stage.grid;
    this.goalRect = stage.goalRect;
    this.stageWidth = stage.cols * tileSize;
    this.cameraX = 0;
    this.fxList = [];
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
    if (!this.playing) return;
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
      },
    });
    const fx: FxSnapshot[] = this.fxList.map((item) => ({ ...item }));
    loop.emit({ type: "snapshot:fx", fx });
  }
}
