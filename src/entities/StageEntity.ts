import {
  fxDurations,
  physics,
  powerUpSize,
  tileSize,
  viewport,
} from "../config";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  Events,
  FxKind,
  FxSnapshot,
  PowerUpKind,
  Rect,
  StageData,
  TileKind,
} from "../events/types";
import { crateKey } from "../utils/stages";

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

/** Own the active tile grid, camera scroll, crate payloads, and transient visual effects. */
export class StageEntity {
  private stage?: StageData;
  private grid: TileKind[][] = [];
  private cratePayloads = new Map<string, PowerUpKind>();
  private goalRect: Rect = { x: 0, y: 0, width: tileSize, height: tileSize };
  private cameraX = 0;
  private stageWidth: number = viewport.width;
  private playing = false;
  private nextFxId = 1;
  private fxList: ActiveFx[] = [];

  /** Subscribe stage state, crate bumps, camera tracking, and FX lifecycle to the loop. */
  connect(loop: EventLoop<Events>) {
    return combineUnsubscribes([
      loop.on("game:stageLoaded", ({ stage }) => this.loadStage(stage)),
      loop.on("game:screenChanged", ({ screen }) => {
        this.playing = screen === "playing";
      }),
      loop.on("player:respawn", ({ x }) => this.centerCamera(loop, x)),
      loop.on("player:crateBump", ({ col, row, playerSize }) =>
        this.handleCrateBump(loop, col, row, playerSize === "big"),
      ),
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
    this.cratePayloads = stage.cratePayloads;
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

  /** Trigger crate supply drops or big-Sarah brick shattering on upward head bumps. */
  private handleCrateBump(
    loop: EventLoop<Events>,
    col: number,
    row: number,
    canBreakBrick: boolean,
  ): void {
    const line = this.grid[row];
    if (!line) return;
    const tile = line[col];
    if (tile === "crate") {
      this.openCrate(loop, line, col, row);
      return;
    }
    if (tile === "brick" && canBreakBrick) {
      line[col] = "empty";
      loop.emit({ type: "stage:tileChanged", col, row, tile: "empty" });
      loop.emit({
        type: "fx:spawn",
        kind: "debris",
        x: col * tileSize + tileSize / 2,
        y: row * tileSize + tileSize / 2,
        radius: 18,
        color: 0xb45309,
      });
      loop.emit({ type: "sound:play", cue: "crate" });
    }
  }

  /** Convert a bumped supply crate to used and emit its configured power-up. */
  private openCrate(
    loop: EventLoop<Events>,
    line: TileKind[],
    col: number,
    row: number,
  ): void {
    line[col] = "usedCrate";
    loop.emit({ type: "stage:tileChanged", col, row, tile: "usedCrate" });
    const kind = this.cratePayloads.get(crateKey(col, row)) ?? "mushroom";
    const x = col * tileSize + (tileSize - powerUpSize) / 2;
    // Weapons dispense underneath into the jumper's path. Mushrooms rise and roll.
    const y = (row + (kind === "mushroom" ? 0 : 1)) * tileSize;
    loop.emit({ type: "powerup:spawn", kind, x, y, fromCrate: true });
    loop.emit({
      type: "fx:spawn",
      kind: "spark",
      x: col * tileSize + tileSize / 2,
      y: row * tileSize,
      radius: 14,
      color: 0xfacc15,
    });
    loop.emit({ type: "sound:play", cue: "crate" });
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
