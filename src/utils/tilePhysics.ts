import { tileSize } from "../config";
import type { Facing, Rect, TileKind } from "../events/types";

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
  readonly hitCeilingTile: TileCoord | null;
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
  return (
    tile === "ground" ||
    tile === "brick" ||
    tile === "crate" ||
    tile === "usedCrate" ||
    tile === "steel"
  );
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

/** Move a rectangle vertically and report grounding or ceiling tile impacts. */
export function moveVerticalWithTiles(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
  vy: number,
): VerticalMoveResult {
  const nextY = rect.y + vy;
  const hit = findOverlappingSolidTile(grid, { ...rect, y: nextY });
  if (!hit) return { y: nextY, vy, grounded: false, hitCeilingTile: null };
  if (vy >= 0) {
    return {
      y: hit.row * tileSize - rect.height,
      vy: 0,
      grounded: true,
      hitCeilingTile: null,
    };
  }
  // Pick the tile closest to the entity's center when bumping two adjacent ceiling blocks.
  const centerCol = Math.floor((rect.x + rect.width / 2) / tileSize);
  const centerKind = tileAt(grid, centerCol, hit.row);
  const ceilingTile = isSolidTile(centerKind)
    ? { col: centerCol, row: hit.row, kind: centerKind }
    : hit;
  return {
    y: (hit.row + 1) * tileSize,
    vy: 0,
    grounded: false,
    hitCeilingTile: ceilingTile,
  };
}

/** Check whether solid ground exists immediately ahead under an actor's leading foot. */
export function hasFloorAhead(
  grid: readonly (readonly TileKind[])[],
  rect: Rect,
  dir: Facing,
): boolean {
  const probeX = dir > 0 ? rect.x + rect.width + 2 : rect.x - 2;
  const probeCol = Math.floor(probeX / tileSize);
  const footRow = Math.floor((rect.y + rect.height + 2) / tileSize);
  return isSolidTile(tileAt(grid, probeCol, footRow));
}
