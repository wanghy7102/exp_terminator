import { tileSize, viewport } from "../config";
import type {
  LiftPlatformSnapshot,
  StageSnapshot,
  WidgetButtonSnapshot,
} from "../events/types";
import { isLadderTopTile } from "../utils/tilePhysics";
import { frameSize, sectorArt } from "./artwork";
import type { FrameCanvas } from "./FrameCanvas";

const inset = (frameSize - tileSize) / 2;
const tileFrames = { steel: 5 };

/** Select the matching hazard stripes at exposed deck edges. */
function deckFrame(stage: StageSnapshot, row: number, col: number) {
  if (stage.grid[row - 1]?.[col] === "ground") return 3;
  const line = stage.grid[row];
  const left = line?.[col - 1] === "empty";
  const right = line?.[col + 1] === "empty";
  if (left && right) return 8;
  if (left) return 1;
  return right ? 2 : 0;
}

/** Center the padded tile art over the solid grid and align the gate opening. */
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
      if (tile === "ladder") {
        drawLadderTile(
          g,
          x,
          row * tileSize,
          isLadderTopTile(stage.grid, col, row),
        );
        continue;
      }
      const frame =
        tile === "ground" ? deckFrame(stage, row, col) : tileFrames[tile];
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

/** Render opaque lift guide rails, moving steel platforms, and clickable button widgets. */
function drawLiftsAndButtons(g: FrameCanvas, stage: StageSnapshot): void {
  for (const lift of stage.lifts) drawLiftPlatform(g, lift, stage.cameraX);
  for (const btn of stage.buttons) drawWidgetButton(g, btn, stage.cameraX);
}

/** Draw an opaque moving steel platform with vertical guide rails and motion indicators. */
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
  g.fillStyle(0x090c1b).fillRect(x, y, lift.width, lift.height);
  g.fillStyle(0x64748b).fillRect(x + 2, y + 2, lift.width - 4, lift.height - 4);
  g.fillStyle(0x94a3b8).fillRect(x + 2, y + 2, lift.width - 4, 3);
  const light = lift.moving ? 0x38bdf8 : 0xfbbf24;
  g.fillStyle(light)
    .fillRect(x + 6, y + 7, 6, 4)
    .fillRect(x + lift.width - 12, y + 7, 6, 4);
}

/** Draw a clickable 32×32 console button with an unmistakable Up or Down arrow glyph. */
function drawWidgetButton(
  g: FrameCanvas,
  btn: WidgetButtonSnapshot,
  cameraX: number,
): void {
  const x = Math.round(btn.x - cameraX);
  if (x + btn.width < 0 || x > viewport.width) return;
  const y = Math.round(btn.y);
  const active = btn.activeTicks > 0;
  const accent = active ? 0x38bdf8 : 0xfbbf24;
  g.fillStyle(0x090c1b).fillRect(x, y, btn.width, btn.height);
  g.fillStyle(accent).fillRect(x + 2, y + 2, btn.width - 4, btn.height - 4);
  g.fillStyle(active ? 0x0c4a6e : 0x1e293b).fillRect(
    x + 4,
    y + 4,
    btn.width - 8,
    btn.height - 8,
  );
  const cx = x + Math.floor(btn.width / 2);
  const isUp = btn.action === "lift-up";
  g.fillStyle(active ? 0xe0f2fe : 0xfef08a);
  for (let i = 0; i < 6; i++) {
    const rowY = isUp ? y + 10 + i * 2 : y + 20 - i * 2;
    g.fillRect(cx - i - 1, rowY, (i + 1) * 2, 2);
  }
}

/** Draw an opaque industrial ladder segment with side rails, rungs, and a top lip bar. */
function drawLadderTile(
  g: FrameCanvas,
  x: number,
  y: number,
  isTop: boolean,
): void {
  const outline = 0x090c1b;
  const rail = 0x94a3b8;
  const rung = 0xe2e8f0;
  const shadow = 0x475569;
  g.fillStyle(outline)
    .fillRect(x + 4, y, 6, tileSize)
    .fillRect(x + tileSize - 10, y, 6, tileSize);
  g.fillStyle(rail)
    .fillRect(x + 5, y, 4, tileSize)
    .fillRect(x + tileSize - 9, y, 4, tileSize);
  for (const offsetY of [6, 16, 26]) {
    g.fillStyle(outline).fillRect(x + 8, y + offsetY - 1, tileSize - 16, 5);
    g.fillStyle(shadow).fillRect(x + 9, y + offsetY + 2, tileSize - 18, 1);
    g.fillStyle(rung).fillRect(x + 9, y + offsetY, tileSize - 18, 2);
  }
  if (isTop) {
    g.fillStyle(outline).fillRect(x + 2, y, tileSize - 4, 4);
    g.fillStyle(0xcbd5e1).fillRect(x + 3, y + 1, tileSize - 6, 2);
  }
}
