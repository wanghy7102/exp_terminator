// Frames run left to right in 40×40 px cells (see specs/002-visual-design.md).
export const playerArt = {
  torso: ["player", 0],
  idle: ["player", 3],
  stretch: ["player", 4],
  passing: ["player", 5],
  jump: ["player", 6],
  climbA: ["player", 7],
  climbB: ["player", 8],
  legY: 30,
  restY: 28,
  bandY: 2,
} as const;

export const bandana = {
  tails: ["player", 1],
  liftedTails: ["player", 2],
} as const;

export const firearms = {
  pistol: ["weapons", 0],
  shotgun: ["weapons", 1],
  laser: ["weapons", 2],
  rocket: ["weapons", 3],
} as const;

export const machines = {
  trooper: ["machines", 0],
  heavy: ["machines", 1],
  droneA: ["machines", 4],
  droneB: ["machines", 5],
} as const;

export const machinery = {
  step: ["machines", 2],
  stride: ["machines", 3],
} as const;

export const items = {
  heart: ["items", 0],
  emptyHeart: ["items", 1],
  shieldActive: ["items", 2],
  shieldDepleted: ["items", 3],
  shieldBadge: ["items", 4],
} as const;

export const tileArt = {
  steel: 4,
  doubleEdge: 5,
  ladder: 6,
  ladderTop: 7,
  lift: 8,
  btnUp: 9,
  btnDown: 10,
  btnUpActive: 11,
  btnDownActive: 12,
} as const;
