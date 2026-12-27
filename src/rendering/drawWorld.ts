import type Phaser from "phaser";
import { tileSize, viewport } from "../config";
import type { StageSnapshot, StageTheme, TileKind } from "../events/types";

type Graphics = Phaser.GameObjects.Graphics;

/** Render a dark 2029 skyline with subtle parallax layers for stage depth. */
export function drawBackground(
  g: Graphics,
  cameraX: number,
  theme: StageTheme,
): void {
  const { width, height } = viewport;
  g.fillStyle(theme.skyTop).fillRect(0, 0, width, height * 0.52);
  g.fillStyle(theme.skyBottom).fillRect(0, height * 0.52, width, height * 0.48);
  g.fillStyle(theme.horizonGlow, 0.35).fillRect(0, height * 0.62, width, 70);
  g.fillStyle(0xe2e8f0, 0.16).fillCircle(620, 108, 42);
  g.fillStyle(theme.accent, 0.18).fillCircle(620, 108, 56);

  const farOffset = -(cameraX * 0.18) % 160;
  g.fillStyle(theme.skyline, 0.72);
  for (let x = farOffset - 160; x < width + 160; x += 80) {
    const h = 110 + ((Math.round(x + 640) * 19) % 120);
    g.fillRect(x, height - h - 64, 54, h + 64);
    g.fillStyle(theme.accent, 0.22);
    g.fillRect(x + 10, height - h - 46, 6, 8);
    g.fillRect(x + 28, height - h - 22, 6, 8);
    g.fillStyle(theme.skyline, 0.72);
  }
}

/** Render visible stage tiles and the glowing Extraction Gate. */
export function drawTiles(g: Graphics, stage: StageSnapshot): void {
  const startCol = Math.max(0, Math.floor(stage.cameraX / tileSize) - 1);
  const endCol = Math.min(
    stage.cols - 1,
    Math.ceil((stage.cameraX + viewport.width) / tileSize) + 1,
  );
  for (let row = 0; row < stage.rows; row++) {
    const line = stage.grid[row];
    if (!line) continue;
    for (let col = startCol; col <= endCol; col++) {
      const tile = line[col];
      if (!tile || tile === "empty" || tile === "goal") continue;
      drawOneTile(
        g,
        tile,
        Math.round(col * tileSize - stage.cameraX),
        row * tileSize,
      );
    }
  }
  drawGoalGate(
    g,
    stage.goalRect.x - stage.cameraX,
    stage.goalRect.y,
    stage.theme.accent,
  );
}

/** Draw one industrial tile cell in screen coordinates. */
function drawOneTile(g: Graphics, tile: TileKind, x: number, y: number): void {
  if (tile === "ground") {
    g.fillStyle(0x1f2937).fillRect(x, y, tileSize, tileSize);
    g.fillStyle(0x334155).fillRect(x, y, tileSize, 6);
    g.fillStyle(0x0f172a).fillRect(x + 2, y + 10, tileSize - 4, tileSize - 12);
    g.fillStyle(0x475569).fillRect(x + 6, y + 14, 4, 4);
    g.fillRect(x + tileSize - 10, y + 14, 4, 4);
    return;
  }
  if (tile === "brick") {
    g.fillStyle(0x9a3412).fillRect(x, y, tileSize, tileSize);
    g.fillStyle(0xc2410c).fillRect(x + 1, y + 1, tileSize - 2, 13);
    g.fillRect(x + 1, y + 17, 14, 13);
    g.fillRect(x + 17, y + 17, 14, 13);
    return;
  }
  if (tile === "steel") {
    g.fillStyle(0x475569).fillRect(x, y, tileSize, tileSize);
    g.fillStyle(0x94a3b8).fillRect(x + 2, y + 2, tileSize - 4, 5);
    g.fillStyle(0x1e293b).fillRect(x + 4, y + 11, tileSize - 8, tileSize - 15);
    return;
  }
  if (tile === "crate") {
    drawSupplyCrate(g, x, y);
    return;
  }
  g.fillStyle(0x374151).fillRect(x, y, tileSize, tileSize);
  g.lineStyle(2, 0x1f2937).strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
}

/** Draw an amber glowing supply crate with a pixel question mark. */
function drawSupplyCrate(g: Graphics, x: number, y: number): void {
  g.fillStyle(0xd97706).fillRect(x, y, tileSize, tileSize);
  g.fillStyle(0xfbbf24).fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
  g.lineStyle(2, 0x92400e).strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
  g.fillStyle(0x451a03);
  g.fillRect(x + 11, y + 7, 10, 4);
  g.fillRect(x + 17, y + 11, 4, 5);
  g.fillRect(x + 13, y + 14, 5, 4);
  g.fillRect(x + 13, y + 21, 5, 4);
}

/** Draw the shimmering Extraction Gate portal at the end of each sector. */
function drawGoalGate(g: Graphics, x: number, y: number, accent: number): void {
  g.fillStyle(0x0f172a).fillRect(
    x - 6,
    y - 16,
    tileSize + 12,
    tileSize * 2 + 16,
  );
  g.fillStyle(accent, 0.28).fillRect(x, y - 10, tileSize, tileSize * 2 + 10);
  g.lineStyle(3, accent).strokeRect(
    x - 2,
    y - 12,
    tileSize + 4,
    tileSize * 2 + 12,
  );
  g.fillStyle(0xfef08a).fillRect(x + 6, y - 24, tileSize - 12, 8);
}
