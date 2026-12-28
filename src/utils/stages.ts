import { tileSize } from "../config";
import type {
  EnemySpawn,
  LiftPlatformSpawn,
  PowerUpSpawn,
  Rect,
  StageData,
  TileKind,
  WidgetButtonSpawn,
} from "../events/types";

interface StageBlueprint {
  readonly name: string;
  readonly rows: readonly string[];
  readonly enemies: readonly EnemySpawn[];
  readonly powerUps: readonly PowerUpSpawn[];
  readonly lifts: readonly LiftPlatformSpawn[];
  readonly buttons: readonly WidgetButtonSpawn[];
}

const charToTile: Record<string, TileKind> = {
  ".": "empty",
  "#": "ground",
  S: "steel",
  L: "ladder",
  G: "goal",
};

// All stages are 15 rows tall (15 * 32 = 480 px viewport height).
// Legend: # ground, S steel platform, L ladder, G extraction gate.
const stageBlueprints: readonly StageBlueprint[] = [
  {
    name: "SECTOR 1 · LA OUTSKIRTS",
    rows: [
      "..............................................................................................",
      "..............................................................................................",
      "..............................................................................................",
      "..............................................................................................",
      "...............................................SSSS...........................................",
      "...................................................L..........................................",
      "...................................................L..........................................",
      ".......................................SSSS........L...........SSS............................",
      "...................................................L..........................................",
      "...................................................L..........................................",
      "...................................LSS.............L.....LSSSS................................",
      "...................................L...............L.....L.............................G......",
      "...................................L...............L.....L.............................G......",
      "#################..#####################...##########################..#######################",
      "#################..#####################...##########################..#######################",
    ],
    enemies: [
      { kind: "trooper", col: 20, row: 12, patrolDir: 1 },
      { kind: "trooper", col: 40, row: 6, patrolDir: -1 },
      { kind: "trooper", col: 31, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 34, row: 12, patrolDir: 1 },
      { kind: "drone", col: 46, row: 8, patrolDir: 1 },
      { kind: "trooper", col: 48, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 55, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 59, row: 9, patrolDir: -1 },
      { kind: "drone", col: 65, row: 8, patrolDir: -1 },
      { kind: "trooper", col: 75, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 81, row: 12, patrolDir: -1 },
    ],
    powerUps: [
      { kind: "shotgun", col: 10, row: 10 },
      { kind: "shield", col: 25, row: 10 },
      { kind: "rocket", col: 32, row: 10 },
      { kind: "rocket", col: 41, row: 9 },
      { kind: "shield", col: 49, row: 3 },
      { kind: "laser", col: 52, row: 10 },
      { kind: "shield", col: 77, row: 10 },
    ],
    lifts: [
      {
        id: "s1-lift-1",
        col: 22,
        widthCols: 2,
        startRow: 11,
        minRow: 8,
        maxRow: 12,
      },
      {
        id: "s1-lift-2",
        col: 72,
        widthCols: 2,
        startRow: 10,
        minRow: 6,
        maxRow: 12,
      },
    ],
    buttons: [
      {
        id: "s1-btn-up",
        platformId: "s1-lift-1",
        action: "lift-up",
        col: 20,
        row: 8,
      },
      {
        id: "s1-btn-down",
        platformId: "s1-lift-1",
        action: "lift-down",
        col: 20,
        row: 9,
      },
      {
        id: "s1-btn-2-up",
        platformId: "s1-lift-2",
        action: "lift-up",
        col: 70,
        row: 8,
      },
      {
        id: "s1-btn-2-down",
        platformId: "s1-lift-2",
        action: "lift-down",
        col: 70,
        row: 9,
      },
    ],
  },
  {
    name: "SECTOR 2 · CYBERDYNE FOUNDRY",
    rows: [
      "..................................................................................................",
      "..................................................................................................",
      "..................................................................................................",
      "..................................................................................................",
      "....................................................SSS...........................................",
      ".......................................................L..........................................",
      ".......................................................L..........................................",
      "..................................SSSS.................LSSSSS.....................................",
      ".......................................................L..........................................",
      ".......................................................L..........................................",
      "...............................LSS...................SSL........SS................................",
      "...............................L.......................L...................................G......",
      "...............................L.......................L...................................G......",
      "############..############...#############..##############...###############..####################",
      "############..############...#############..##############...###############..####################",
    ],
    enemies: [
      { kind: "trooper", col: 10, row: 12, patrolDir: -1 },
      { kind: "drone", col: 18, row: 8, patrolDir: -1 },
      { kind: "trooper", col: 23, row: 12, patrolDir: 1 },
      { kind: "trooper", col: 32, row: 12, patrolDir: -1 },
      { kind: "drone", col: 39, row: 8, patrolDir: -1 },
      { kind: "heavy", col: 53, row: 12, patrolDir: -1 },
      { kind: "drone", col: 63, row: 8, patrolDir: -1 },
      { kind: "trooper", col: 57, row: 6, patrolDir: -1 },
      { kind: "trooper", col: 71, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 82, row: 12, patrolDir: -1 },
      { kind: "drone", col: 87, row: 8, patrolDir: -1 },
    ],
    powerUps: [
      { kind: "shotgun", col: 6, row: 10 },
      { kind: "laser", col: 13, row: 9 },
      { kind: "rocket", col: 20, row: 10 },
      { kind: "shield", col: 49, row: 10 },
      { kind: "rocket", col: 53, row: 3 },
      { kind: "laser", col: 68, row: 10 },
      { kind: "rocket", col: 86, row: 10 },
    ],
    lifts: [
      {
        id: "s2-lift-1",
        col: 44,
        widthCols: 2,
        startRow: 11,
        minRow: 7,
        maxRow: 12,
      },
      {
        id: "s2-lift-2",
        col: 80,
        widthCols: 2,
        startRow: 10,
        minRow: 6,
        maxRow: 12,
      },
    ],
    buttons: [
      {
        id: "s2-btn-up",
        platformId: "s2-lift-1",
        action: "lift-up",
        col: 42,
        row: 9,
      },
      {
        id: "s2-btn-down",
        platformId: "s2-lift-1",
        action: "lift-down",
        col: 42,
        row: 10,
      },
      {
        id: "s2-btn-2-up",
        platformId: "s2-lift-2",
        action: "lift-up",
        col: 78,
        row: 8,
      },
      {
        id: "s2-btn-2-down",
        platformId: "s2-lift-2",
        action: "lift-down",
        col: 78,
        row: 9,
      },
    ],
  },
  {
    name: "SECTOR 3 · SKYNET CORE",
    rows: [
      "......................................................................................................",
      "......................................................................................................",
      "......................................................................................................",
      "......................................................................................................",
      "......................................................SSSS............................................",
      "..........................................................L...........................................",
      "..........................................................L...........................................",
      "..................................LSSSS.............SSSS..L.........SSSS.............SSSS.............",
      "..................................L.......................L...........................................",
      "..................................L.......................L...........................................",
      "............................S.....L.............LSS.......LSS.....................SS..................",
      "..................................L.............L.........L....................................G......",
      "..................................L.............L.........L....................................G......",
      "###########..##########..############...#############...#############...##############..##############",
      "###########..##########..############...#############...#############...##############..##############",
    ],
    enemies: [
      { kind: "drone", col: 14, row: 8, patrolDir: -1 },
      { kind: "trooper", col: 17, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 28, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 35, row: 6, patrolDir: -1 },
      { kind: "trooper", col: 43, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 47, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 59, row: 9, patrolDir: -1 },
      { kind: "drone", col: 63, row: 8, patrolDir: -1 },
      { kind: "trooper", col: 75, row: 12, patrolDir: -1 },
      { kind: "drone", col: 79, row: 8, patrolDir: -1 },
      { kind: "heavy", col: 89, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 91, row: 12, patrolDir: -1 },
    ],
    powerUps: [
      { kind: "shield", col: 5, row: 10 },
      { kind: "shotgun", col: 17, row: 10 },
      { kind: "rocket", col: 31, row: 10 },
      { kind: "laser", col: 46, row: 10 },
      { kind: "laser", col: 53, row: 6 },
      { kind: "shield", col: 55, row: 3 },
      { kind: "shield", col: 62, row: 10 },
      { kind: "rocket", col: 78, row: 10 },
    ],
    lifts: [
      {
        id: "s3-lift-1",
        col: 66,
        widthCols: 2,
        startRow: 11,
        minRow: 7,
        maxRow: 12,
      },
      {
        id: "s3-lift-2",
        col: 19,
        widthCols: 2,
        startRow: 10,
        minRow: 6,
        maxRow: 12,
      },
    ],
    buttons: [
      {
        id: "s3-btn-up",
        platformId: "s3-lift-1",
        action: "lift-up",
        col: 64,
        row: 9,
      },
      {
        id: "s3-btn-down",
        platformId: "s3-lift-1",
        action: "lift-down",
        col: 64,
        row: 10,
      },
      {
        id: "s3-btn-2-up",
        platformId: "s3-lift-2",
        action: "lift-up",
        col: 17,
        row: 8,
      },
      {
        id: "s3-btn-2-down",
        platformId: "s3-lift-2",
        action: "lift-down",
        col: 17,
        row: 9,
      },
    ],
  },
];

/** Return the total number of handcrafted stages. */
export function getStageCount(): number {
  return stageBlueprints.length;
}

/** Locate the extraction gate bounds inside a parsed tile grid. */
function findGoalRect(grid: readonly (readonly TileKind[])[]): Rect {
  let minCol = Infinity;
  let maxCol = -1;
  let minRow = Infinity;
  let maxRow = -1;
  for (let row = 0; row < grid.length; row++) {
    const line = grid[row];
    if (!line) continue;
    for (let col = 0; col < line.length; col++) {
      if (line[col] !== "goal") continue;
      minCol = Math.min(minCol, col);
      maxCol = Math.max(maxCol, col);
      minRow = Math.min(minRow, row);
      maxRow = Math.max(maxRow, row);
    }
  }
  if (maxCol < 0) return { x: 0, y: 0, width: tileSize, height: tileSize };
  return {
    x: minCol * tileSize,
    y: minRow * tileSize,
    width: (maxCol - minCol + 1) * tileSize,
    height: (maxRow - minRow + 1) * tileSize,
  };
}

/** Build a fresh mutable copy of the requested stage blueprint. */
export function buildStage(index: number): StageData {
  const blueprint =
    stageBlueprints[index % stageBlueprints.length] ?? stageBlueprints[0];
  if (!blueprint) throw new Error("No stage blueprints configured");
  const grid = blueprint.rows.map((line) =>
    [...line].map((ch) => charToTile[ch] ?? "empty"),
  );
  const cols = grid[0]?.length ?? 0;
  return {
    index,
    name: blueprint.name,
    cols,
    rows: grid.length,
    grid,
    // Every sector begins on a two-tile-deep floor. Anchor Sarah cleanly at her feet.
    playerStart: { x: tileSize * 2, feetY: tileSize * (grid.length - 2) },
    goalRect: findGoalRect(grid),
    enemies: blueprint.enemies,
    powerUps: blueprint.powerUps,
    lifts: blueprint.lifts,
    buttons: blueprint.buttons,
  };
}
