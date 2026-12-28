import { tileSize, viewport, widgetConfig } from "../config";
import type {
  Facing,
  Rect,
  TileKind,
  WidgetButtonSnapshot,
} from "../events/types";

export interface TileCoord {
  readonly col: number;
  readonly row: number;
  readonly kind: TileKind;
}

export interface HorizontalMoveResult {
  readonly x: number;
  readonly vx: number;
  readonly hitWall: boolean;
}

export interface VerticalMoveResult {
  readonly y: number;
  readonly vy: number;
  readonly grounded: boolean;
}

/** Check axis-aligned overlap between two rectangles. */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/** Check overlap between a circle blast area and an axis-aligned rectangle. */
export function circleOverlapsRect(
  cx: number,
  cy: number,
  radius: number,
  rect: Rect,
): boolean {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}

/** Return true for tiles that block entity and projectile movement. */
export function isSolidTile(tile: TileKind): boolean {
  return tile === "ground" || tile === "steel";
}

/** Safely read a tile from the stage grid, treating out-of-bounds as empty. */
export function tileAt(
  grid: readonly (readonly TileKind[])[],
  col: number,
  row: number,
): TileKind {
  const rowTiles = grid[row];
  if (!rowTiles) return "empty";
  return rowTiles[col] ?? "empty";
}

/** Return the first solid tile overlapped by a rectangle, or null if clear. */
export function findOverlappingSolidTile(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
): TileCoord | null {
  // Subtract a tiny epsilon on right/bottom edges so flush contact does not collide.
  const leftCol = Math.floor(rect.x / tileSize);
  const rightCol = Math.floor((rect.x + rect.width - 0.01) / tileSize);
  const topRow = Math.floor(rect.y / tileSize);
  const bottomRow = Math.floor((rect.y + rect.height - 0.01) / tileSize);
  for (let row = topRow; row <= bottomRow; row++) {
    for (let col = leftCol; col <= rightCol; col++) {
      const kind = tileAt(grid, col, row);
      if (isSolidTile(kind)) return { col, row, kind };
    }
  }
  return null;
}

/** Move a rectangle horizontally and resolve collisions against stage bounds and solid tiles. */
export function moveHorizontalWithTiles(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
  vx: number,
  stageWidth: number,
): HorizontalMoveResult {
  const rawX = rect.x + vx;
  if (rawX < 0) return { x: 0, vx: 0, hitWall: true };
  if (rawX + rect.width > stageWidth) {
    return { x: stageWidth - rect.width, vx: 0, hitWall: true };
  }
  const hit = findOverlappingSolidTile(grid, { ...rect, x: rawX });
  if (!hit) return { x: rawX, vx, hitWall: false };
  const resolvedX =
    vx > 0 ? hit.col * tileSize - rect.width : (hit.col + 1) * tileSize;
  return { x: resolvedX, vx: 0, hitWall: true };
}

/** Return true for the top tile of a climbable ladder column (walkable one-way lip). */
export function isLadderTopTile(
  grid: readonly (readonly TileKind[])[],
  col: number,
  row: number,
): boolean {
  return (
    tileAt(grid, col, row) === "ladder" &&
    tileAt(grid, col, row - 1) !== "ladder"
  );
}

/** Return the ladder column centered under rect if overlapping a ladder tile, else null. */
export function findOverlappingLadderCol(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
): number | null {
  const centerCol = Math.floor((rect.x + rect.width / 2) / tileSize);
  const topRow = Math.floor(rect.y / tileSize);
  const bottomRow = Math.floor((rect.y + rect.height - 0.01) / tileSize);
  for (let row = topRow; row <= bottomRow; row++) {
    if (tileAt(grid, centerCol, row) === "ladder") return centerCol;
  }
  return null;
}

/** Return the ladder column beneath Sarah's feet when standing on a ladder top lip. */
export function findLadderBelowFeet(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
): number | null {
  const centerCol = Math.floor((rect.x + rect.width / 2) / tileSize);
  const footRow = Math.floor((rect.y + rect.height + 1) / tileSize);
  return isLadderTopTile(grid, centerCol, footRow) ? centerCol : null;
}

/** Return the topmost row index of the contiguous ladder at col around refRow, or null if none. */
export function findLadderTopRow(
  grid: readonly (readonly TileKind[])[],
  col: number,
  refRow: number,
): number | null {
  let row = Math.max(0, refRow);
  while (row < grid.length && tileAt(grid, col, row) !== "ladder") row++;
  if (row >= grid.length) return null;
  while (row > 0 && tileAt(grid, col, row - 1) === "ladder") row--;
  return row;
}

/** Find the highest one-way ladder top lip crossed while falling from prevBottom to nextBottom. */
function findLadderTopLanding(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
  nextY: number,
): number | null {
  const prevBottom = rect.y + rect.height;
  const nextBottom = nextY + rect.height;
  const leftCol = Math.floor(rect.x / tileSize);
  const rightCol = Math.floor((rect.x + rect.width - 0.01) / tileSize);
  const startRow = Math.floor(prevBottom / tileSize);
  const endRow = Math.floor(nextBottom / tileSize);
  for (let row = startRow; row <= endRow; row++) {
    const lipY = row * tileSize;
    if (prevBottom > lipY + 2 || nextBottom < lipY) continue;
    for (let col = leftCol; col <= rightCol; col++) {
      if (isLadderTopTile(grid, col, row)) return lipY;
    }
  }
  return null;
}

/** Move a rectangle vertically and report grounding against solid tiles or ladder tops. */
export function moveVerticalWithTiles(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
  vy: number,
  ignoreLadderTop = false,
): VerticalMoveResult {
  const nextY = rect.y + vy;
  const hit = findOverlappingSolidTile(grid, { ...rect, y: nextY });
  const lipY =
    vy >= 0 && !ignoreLadderTop
      ? findLadderTopLanding(grid, rect, nextY)
      : null;
  if (lipY !== null && (!hit || lipY <= hit.row * tileSize)) {
    return {
      y: lipY - rect.height,
      vy: 0,
      grounded: true,
    };
  }
  if (!hit) return { y: nextY, vy, grounded: false };
  if (vy >= 0) {
    return {
      y: hit.row * tileSize - rect.height,
      vy: 0,
      grounded: true,
    };
  }
  return {
    y: (hit.row + 1) * tileSize,
    vy: 0,
    grounded: false,
  };
}

/** Check whether solid ground or a ladder top exists immediately ahead under a foot. */
export function hasFloorAhead(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
  dir: Facing,
): boolean {
  const probeX = dir > 0 ? rect.x + rect.width + 2 : rect.x - 2;
  const probeCol = Math.floor(probeX / tileSize);
  const footRow = Math.floor((rect.y + rect.height + 2) / tileSize);
  const tile = tileAt(grid, probeCol, footRow);
  return isSolidTile(tile) || isLadderTopTile(grid, probeCol, footRow);
}

/** Check whether any solid tile exists beneath a column starting from fromRow. */
export function hasGroundBelow(
  grid: readonly (readonly TileKind[])[],
  col: number,
  fromRow: number,
): boolean {
  const startRow = Math.max(0, fromRow);
  for (let row = startRow; row < grid.length; row++) {
    if (isSolidTile(tileAt(grid, col, row))) return true;
  }
  return false;
}

/** Return the visible widget button hit by logical canvas coordinates (nearest center on overlap). */
export function findClickedWidgetButton(
  buttons: readonly WidgetButtonSnapshot[],
  cameraX: number,
  logicalX: number,
  logicalY: number,
  coarsePointer: boolean,
): string | null {
  const worldX = logicalX + cameraX;
  const worldY = logicalY;
  let bestId: string | null = null;
  let bestDistSq = Infinity;
  for (const btn of buttons) {
    if (btn.x + btn.width <= cameraX || btn.x >= cameraX + viewport.width) {
      continue;
    }
    const padX = coarsePointer
      ? Math.max(0, (widgetConfig.coarseTouchHitSize - btn.width) / 2)
      : 0;
    const padY = coarsePointer
      ? Math.max(0, (widgetConfig.coarseTouchHitSize - btn.height) / 2)
      : 0;
    if (
      worldX < btn.x - padX ||
      worldX >= btn.x + btn.width + padX ||
      worldY < btn.y - padY ||
      worldY >= btn.y + btn.height + padY
    ) {
      continue;
    }
    const dx = worldX - (btn.x + btn.width / 2);
    const dy = worldY - (btn.y + btn.height / 2);
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestId = btn.id;
    }
  }
  return bestId;
}

/** Check whether every column beneath a hovering Drone span contains solid ground. */
export function isDroneSpanSupported(
  grid: readonly (readonly TileKind[])[],
  x: number,
  width: number,
  bottomRow: number,
): boolean {
  if (x < 0) return false;
  const leftCol = Math.floor(x / tileSize);
  const rightCol = Math.floor((x + width - 0.01) / tileSize);
  for (let col = leftCol; col <= rightCol; col++) {
    if (!hasGroundBelow(grid, col, bottomRow)) return false;
  }
  return true;
}
