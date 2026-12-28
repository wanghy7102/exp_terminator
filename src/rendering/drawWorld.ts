import { tileSize, viewport } from "../config";
import type { StageSnapshot } from "../events/types";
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
  // The gate frame extends 12 px to either side and 22 px above the trigger.
  g.drawImage(
    sectorArt(stage.index).gate,
    Math.round(stage.goalRect.x - stage.cameraX) - 12,
    stage.goalRect.y - 22,
  );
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
