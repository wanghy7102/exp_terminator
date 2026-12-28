import { tileSize, viewport } from "../config";
import type {
  LiftPlatformSnapshot,
  StageSnapshot,
  WidgetButtonSnapshot,
} from "../events/types";
import { isLadderTopTile } from "../utils/tilePhysics";
import { frameSize, sectorArt } from "./artwork";
import type { FrameCanvas } from "./FrameCanvas";
import { tileArt } from "./sprites";

const inset = (frameSize - tileSize) / 2;

/** Select the matching hazard stripes at exposed deck edges. */
function deckFrame(stage: StageSnapshot, row: number, col: number): number {
  if (stage.grid[row - 1]?.[col] === "ground") return 3;
  const line = stage.grid[row];
  const left = line?.[col - 1] === "empty";
  const right = line?.[col + 1] === "empty";
  if (left && right) return tileArt.doubleEdge;
  if (left) return 1;
  return right ? 2 : 0;
}

/** Center the padded tile art over the solid grid, ladders, lifts, buttons, and gate. */
export function drawTiles(g: FrameCanvas, stage: StageSnapshot): void {
  const startCol = Math.max(0, Math.floor(stage.cameraX / tileSize) - 1);
  const endCol = Math.min(
    stage.cols - 1,
    Math.ceil((stage.cameraX + viewport.width) / tileSize) + 1,
  );
  for (let row = 0; row < stage.rows; row++) {
    for (let col = startCol; col <= endCol; col++) {
      const tile = stage.grid[row]?.[col];
      if (!tile || tile === "empty" || tile === "goal") continue;
      const x = Math.round(col * tileSize - stage.cameraX);
      let frame: number;
      if (tile === "ground") frame = deckFrame(stage, row, col);
      else if (tile === "ladder")
        frame = isLadderTopTile(stage.grid, col, row)
          ? tileArt.ladderTop
          : tileArt.ladder;
      else frame = tileArt.steel;
      g.stamp(["tiles", frame], x - inset, row * tileSize - inset);
    }
  }
  drawLiftsAndButtons(g, stage);
  // The gate frame extends 12 px to either side and 22 px above the trigger.
  g.drawImage(
    sectorArt(stage.index).gate,
    Math.round(stage.goalRect.x - stage.cameraX) - 12,
    stage.goalRect.y - 22,
  );
}

/** Render guide rails, moving steel lift platforms, and clickable button widgets. */
function drawLiftsAndButtons(g: FrameCanvas, stage: StageSnapshot): void {
  for (const lift of stage.lifts) drawLiftPlatform(g, lift, stage.cameraX);
  for (const btn of stage.buttons) drawWidgetButton(g, btn, stage.cameraX);
}

/** Draw a moving steel platform from the shared lift tile frame over vertical guide rails. */
function drawLiftPlatform(
  g: FrameCanvas,
  lift: LiftPlatformSnapshot,
  cameraX: number,
): void {
  const x = Math.round(lift.x - cameraX);
  if (x + lift.width < 0 || x > viewport.width) return;
  const railX = Math.round(x + lift.width / 2 - 2);
  g.fillStyle(0x090c1b).fillRect(
    railX - 1,
    lift.minY,
    6,
    lift.maxY - lift.minY + lift.height,
  );
  g.fillStyle(0x334155).fillRect(
    railX,
    lift.minY,
    4,
    lift.maxY - lift.minY + lift.height,
  );
  const y = Math.round(lift.y);
  for (let offset = 0; offset < lift.width; offset += tileSize) {
    g.stamp(["tiles", tileArt.lift], x + offset - inset, y - inset);
  }
  if (!lift.moving) return;
  g.fillStyle(0x38bdf8)
    .fillRect(x + 7, y + 8, 2, 2)
    .fillRect(x + lift.width - 9, y + 8, 2, 2);
}

/** Stamp a clickable console button frame (idle amber or active cyan). */
function drawWidgetButton(
  g: FrameCanvas,
  btn: WidgetButtonSnapshot,
  cameraX: number,
): void {
  const x = Math.round(btn.x - cameraX);
  if (x + btn.width < 0 || x > viewport.width) return;
  const y = Math.round(btn.y);
  const active = btn.activeTicks > 0;
  const frame =
    btn.action === "lift-up"
      ? active
        ? tileArt.btnUpActive
        : tileArt.btnUp
      : active
        ? tileArt.btnDownActive
        : tileArt.btnDown;
  g.stamp(["tiles", frame], x - inset, y - inset);
}
