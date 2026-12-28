// Frames run left to right. All origins are local to the corresponding hitbox.
const big = ["player", 0] as const;
const small = ["player", 1] as const;
const tails = ["player", 2] as const;
const liftedTails = ["player", 3] as const;
const idle = ["player", 4] as const;
const stretch = ["player", 5] as const;
const passing = ["player", 6] as const;
const jump = ["player", 7] as const;
const shortIdle = ["player", 8] as const;
const shortRun = ["player", 9] as const;
const shortJump = ["player", 10] as const;
export const playerArt = {
  big: {
    torso: big,
    idle,
    stretch,
    passing,
    jump,
    legY: 30,
    restY: 28,
    bandY: 2,
  },
  small: {
    torso: small,
    idle: shortIdle,
    stretch: shortRun,
    passing: shortIdle,
    jump: shortJump,
    legY: 18,
    restY: 18,
    bandY: 0,
  },
};
export const bandana = { tails, liftedTails };

export const firearms = {
  pistol: ["weapons", 0],
  shotgun: ["weapons", 1],
  laser: ["weapons", 2],
  rocket: ["weapons", 3],
} as const;
export const machines = {
  trooper: ["machines", 0],
  gunner: ["machines", 1],
  heavy: ["machines", 2],
} as const;
export const machinery = {
  cannon: ["machines", 3],
  step: ["machines", 4],
  stride: ["machines", 5],
} as const;
