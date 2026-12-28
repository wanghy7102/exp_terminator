import { tileSize, viewport } from "../config";
import type { StageSnapshot } from "../events/types";
import { frameSize, sectorArt } from "./artwork";
import type { FrameCanvas } from "./FrameCanvas";

const inset = (frameSize - tileSize) / 2;
const tileFrames = { brick: 4, steel: 5, crate: 6, usedCrate: 7 };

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
      const frame =
        tile === "ground" ? deckFrame(stage, row, col) : tileFrames[tile];
      const x = Math.round(col * tileSize - stage.cameraX);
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
