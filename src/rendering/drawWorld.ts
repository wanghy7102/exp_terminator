import type Phaser from "phaser";
import { tileSize, viewport } from "../config";
import type { StageSnapshot, TileKind } from "../events/types";

type Graphics = Phaser.GameObjects.Graphics;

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
      const x = Math.round(col * tileSize - stage.cameraX);
      if (tile === "ground") {
        drawDeck(
          g,
          x,
          row * tileSize,
          stage.grid[row - 1]?.[col] !== "ground",
          line[col - 1] === "empty",
          line[col + 1] === "empty",
        );
        continue;
      }
      drawOneTile(g, tile, x, row * tileSize);
    }
  }
  drawGoalGate(
    g,
    Math.round(stage.goalRect.x - stage.cameraX),
    stage.goalRect.y,
    stage.theme.accent,
  );
}

/** Cross-brace the deck underside and put hazard tape on exposed lips. */
function drawDeck(
  g: Graphics,
  x: number,
  y: number,
  top: boolean,
  left: boolean,
  right: boolean,
): void {
  g.fillStyle(0x080b17).fillRect(x, y, tileSize, tileSize);
  if (!top) {
    drawSupports(g, x, y);
    return;
  }
  g.fillStyle(0x363e56)
    .fillRect(x, y, 32, 11)
    .fillRect(x + 1, y + 14, 30, 15);
  g.fillStyle(0x9da6b6).fillRect(x, y, 31, 4);
  g.fillStyle(0xdbe3e2).fillRect(x, y, 29, 2);
  g.fillStyle(0x535d73)
    .fillRect(x + 2, y + 7, 28, 2)
    .fillRect(x + 2, y + 14, 28, 2);
  g.fillStyle(0x16192b).fillRect(x + 4, y + 17, 24, 10);
  for (let i = 6; i < 27; i += 4)
    g.fillStyle(0x292f44).fillRect(x + i, y + 18, 2, 8);
  if (left || right) {
    g.fillStyle(0x161624).fillRect(x, y + 4, 32, 8);
    for (let i = 0; i < 32; i += 8) {
      for (let row = 0; row < 4; row++)
        g.fillStyle(0xffb34a).fillRect(x + i + 3 - row, y + 4 + row * 2, 4, 2);
    }
    g.fillStyle(0xee6b38).fillRect(left ? x : x + 29, y + 12, 3, 20);
  }
}

/** Set diagonal supports over recessed conduits below the walking surface. */
function drawSupports(g: Graphics, x: number, y: number): void {
  g.fillStyle(0x20253c)
    .fillRect(x, y + 7, 32, 5)
    .fillRect(x, y + 18, 32, 6);
  g.fillStyle(0x35394e)
    .fillRect(x, y + 7, 32, 1)
    .fillRect(x, y + 18, 32, 1);
  for (let i = 0; i < 14; i++) {
    g.fillStyle(0x12172a).fillRect(x + i * 2, y + i * 2, 6, 6);
    g.fillStyle(0x36384e).fillRect(x + i * 2, y + i * 2, 5, 2);
  }
}

/** Draw one industrial tile on the 32px grid with a dark contact outline. */
function drawOneTile(g: Graphics, tile: TileKind, x: number, y: number): void {
  g.fillStyle(0x090c1b).fillRect(x, y, tileSize, tileSize);
  if (tile === "brick") {
    drawBrick(g, x + 1, y + 1, 30);
    drawBrick(g, x + 1, y + 16, 14);
    drawBrick(g, x + 17, y + 16, 14);
  } else if (tile === "steel") {
    g.fillStyle(0x64718d).fillRect(x + 1, y + 1, 30, 29);
    g.fillStyle(0xcddee5).fillRect(x + 1, y + 1, 30, 3);
    g.fillStyle(0x1f273c).fillRect(x + 1, y + 7, 30, 18);
    for (let i = 0; i < 9; i++) {
      g.fillStyle(0x8596ad)
        .fillRect(x + 2 + i * 3, y + 7 + i * 2, 5, 2)
        .fillRect(x + 26 - i * 3, y + 7 + i * 2, 5, 2);
    }
  } else drawSupplyCrate(g, x, y, tile === "crate");
}

/** Highlight chipped rust along the upper edge of a breakable panel. */
function drawBrick(g: Graphics, x: number, y: number, width: number): void {
  g.fillStyle(0x773439).fillRect(x, y, width, 14);
  g.fillStyle(0xb6533f).fillRect(x, y, width - 2, 11);
  g.fillStyle(0xe8915e)
    .fillRect(x, y, width - 3, 2)
    .fillRect(x, y, 2, 8);
  g.fillStyle(0x522437)
    .fillRect(x + width - 5, y + 4, 2, 2)
    .fillRect(x + 3, y + 9, 3, 2);
}

/** Recess a spent panel into the same bolted housing as the bright supply crate. */
function drawSupplyCrate(
  g: Graphics,
  x: number,
  y: number,
  full: boolean,
): void {
  if (full) g.fillStyle(0xffb12b, 0.13).fillRect(x - 3, y - 3, 38, 38);
  g.fillStyle(full ? 0xc15b19 : 0x353b4d).fillRect(x + 1, y + 1, 30, 30);
  g.fillStyle(full ? 0xffb023 : 0x545d73).fillRect(x + 2, y + 2, 27, 25);
  g.fillStyle(full ? 0xffeb8d : 0x788095)
    .fillRect(x + 2, y + 2, 27, 3)
    .fillRect(x + 2, y + 2, 2, 23);
  g.fillStyle(full ? 0x542318 : 0x212536);
  for (const dx of [5, 24]) {
    for (const dy of [5, 24]) g.fillRect(x + dx, y + dy, 3, 3);
  }
  if (!full) {
    g.fillRect(x + 9, y + 11, 14, 10);
    return;
  }
  g.fillRect(x + 11, y + 7, 10, 4)
    .fillRect(x + 17, y + 11, 4, 5)
    .fillRect(x + 13, y + 14, 5, 4)
    .fillRect(x + 13, y + 21, 5, 4);
}

/** Frame the two-tile exit with a backlit chevron and paired landing lights. */
function drawGoalGate(g: Graphics, x: number, y: number, accent: number): void {
  if (x > viewport.width + 16 || x < -tileSize - 16) return;
  const height = tileSize * 2;
  g.fillStyle(0x080920).fillRect(x - 10, y - 22, tileSize + 20, height + 22);
  g.fillStyle(accent, 0.23).fillRect(x, y - 10, tileSize, height + 10);
  for (let i = 0; i < height; i += 4)
    g.fillStyle(accent, 0.2).fillRect(x, y + i, tileSize, 2);
  for (const dx of [-10, tileSize]) {
    g.fillStyle(0x59617c).fillRect(x + dx, y - 16, 10, height + 16);
    g.fillStyle(accent).fillRect(x + dx + 3, y - 10, 4, height + 10);
    g.fillStyle(0xffffff).fillRect(x + dx + 4, y - 10, 2, height + 10);
    g.fillStyle(0x2a3043).fillRect(x + dx - 2, y + 50, 14, 14);
  }
  g.fillStyle(accent).fillRect(x + 2, y - 18, 28, 4);
  for (let i = 0; i < 7; i++) {
    g.fillStyle(0xe2fbfa)
      .fillRect(x + 10 + i * 2, y + 12 + i * 2, 6, 2)
      .fillRect(x + 10 + i * 2, y + 36 - i * 2, 6, 2);
  }
}
