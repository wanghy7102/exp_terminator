import { tileSize } from "../config";
import type {
  EnemySpawn,
  PowerUpKind,
  PowerUpSpawn,
  Rect,
  StageData,
  StageTheme,
  TileKind,
} from "../events/types";

interface StageBlueprint {
  readonly name: string;
  readonly theme: StageTheme;
  readonly rows: readonly string[];
  readonly crates: readonly {
    readonly col: number;
    readonly row: number;
    readonly kind: PowerUpKind;
  }[];
  readonly enemies: readonly EnemySpawn[];
  readonly powerUps: readonly PowerUpSpawn[];
}

const charToTile: Record<string, TileKind> = {
  ".": "empty",
  "#": "ground",
  B: "brick",
  "?": "crate",
  S: "steel",
  G: "goal",
};

// All stages are 15 rows tall (15 * 32 = 480 px viewport height).
// Legend: # ground, B brick, ? supply crate, S steel platform, G extraction gate.
const stageBlueprints: readonly StageBlueprint[] = [
  {
    name: "SECTOR 1 · LA OUTSKIRTS",
    theme: {
      skyTop: 0x0b1120,
      skyBottom: 0x241936,
      horizonGlow: 0x5c2b40,
      skyline: 0x131b2e,
      accent: 0x38bdf8,
    },
    rows: [
      "..............................................................................................",
      "..............................................................................................",
      "..............................................................................................",
      "..............................................................................................",
      "..............................................................................................",
      "..............................................................................................",
      "..................................................SSSS........................................",
      "..............................................................................................",
      "........................................SSS...................................................",
      "...........................................................................B?B................",
      ".........B?B........B?B..B?B.......................B?B.......SSS..............................",
      ".......................................................................................G......",
      "...........................S...........................................................G......",
      "#################..#####################...##########################..#######################",
      "#################..#####################...##########################..#######################",
    ],
    crates: [
      { col: 10, row: 10, kind: "shotgun" },
      { col: 21, row: 10, kind: "mushroom" },
      { col: 26, row: 10, kind: "rocket" },
      { col: 52, row: 10, kind: "laser" },
      { col: 76, row: 9, kind: "mushroom" },
    ],
    enemies: [
      { kind: "trooper", col: 14, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 25, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 31, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 34, row: 12, patrolDir: 1 },
      { kind: "trooper", col: 48, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 55, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 59, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 65, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 75, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 81, row: 12, patrolDir: -1 },
    ],
    powerUps: [],
  },
  {
    name: "SECTOR 2 · CYBERDYNE FOUNDRY",
    theme: {
      skyTop: 0x160b0f,
      skyBottom: 0x3b181c,
      horizonGlow: 0x7c2d12,
      skyline: 0x1e1116,
      accent: 0xf97316,
    },
    rows: [
      "..................................................................................................",
      "..................................................................................................",
      "..................................................................................................",
      "..................................................................................................",
      "..................................................................................................",
      ".............................................SSSS.................................................",
      "...........................B?B....................................................................",
      "............................................................SSSSS.................................",
      "...............SSSSS.....................................................B?B......................",
      "..................................SSS.............................................................",
      "........B?B............................SSS.......B?B................................B?B...........",
      "...........................................................................................G......",
      "...........................................................................................G......",
      "############..############...#############..##############...###############..####################",
      "############..############...#############..##############...###############..####################",
    ],
    crates: [
      { col: 9, row: 10, kind: "shotgun" },
      { col: 28, row: 6, kind: "rocket" },
      { col: 50, row: 10, kind: "mushroom" },
      { col: 74, row: 8, kind: "laser" },
      { col: 85, row: 10, kind: "rocket" },
    ],
    enemies: [
      { kind: "trooper", col: 10, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 18, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 23, row: 12, patrolDir: 1 },
      { kind: "trooper", col: 32, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 39, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 51, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 63, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 67, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 71, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 82, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 87, row: 12, patrolDir: -1 },
    ],
    powerUps: [{ kind: "mushroom", col: 17, row: 7 }],
  },
  {
    name: "SECTOR 3 · SKYNET CORE",
    theme: {
      skyTop: 0x050a14,
      skyBottom: 0x0f2538,
      horizonGlow: 0x0e7490,
      skyline: 0x0a1624,
      accent: 0x22d3ee,
    },
    rows: [
      "......................................................................................................",
      "......................................................................................................",
      "......................................................................................................",
      "......................................................................................................",
      "......................................................................................................",
      "...........................................................SSSSS......................................",
      ".........................................B?B..........................................................",
      ".......................SSSS..................................................SSSS.....................",
      "..........B?B......................................SSSS...............................................",
      "........................................................................................B?B...........",
      ".......S.......B?B............B?B...................................B?B...............................",
      "...............................................................................................G......",
      "...............................................................................................G......",
      "###########..##########..############...#############...#############...##############..##############",
      "###########..##########..############...#############...#############...##############..##############",
    ],
    crates: [
      { col: 11, row: 8, kind: "mushroom" },
      { col: 16, row: 10, kind: "shotgun" },
      { col: 31, row: 10, kind: "rocket" },
      { col: 42, row: 6, kind: "laser" },
      { col: 69, row: 10, kind: "mushroom" },
      { col: 89, row: 9, kind: "rocket" },
    ],
    enemies: [
      { kind: "gunner", col: 10, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 17, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 28, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 35, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 43, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 47, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 58, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 63, row: 12, patrolDir: -1 },
      { kind: "trooper", col: 75, row: 12, patrolDir: -1 },
      { kind: "gunner", col: 79, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 87, row: 12, patrolDir: -1 },
      { kind: "heavy", col: 91, row: 12, patrolDir: -1 },
    ],
    powerUps: [{ kind: "laser", col: 59, row: 4 }],
  },
];

/** Return the total number of handcrafted stages. */
export function getStageCount(): number {
  return stageBlueprints.length;
}

/** Format a tile coordinate into the crate payload lookup key. */
export function crateKey(col: number, row: number): string {
  return `${col},${row}`;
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
  const cratePayloads = new Map<string, PowerUpKind>();
  for (const crate of blueprint.crates) {
    cratePayloads.set(crateKey(crate.col, crate.row), crate.kind);
  }
  const cols = grid[0]?.length ?? 0;
  return {
    index,
    name: blueprint.name,
    theme: blueprint.theme,
    cols,
    rows: grid.length,
    grid,
    cratePayloads,
    playerStart: { x: tileSize * 2, y: tileSize * 11 },
    goalRect: findGoalRect(grid),
    enemies: blueprint.enemies,
    powerUps: blueprint.powerUps,
  };
}
