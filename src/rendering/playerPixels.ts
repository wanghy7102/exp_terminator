import { pixels } from "./actorPixels";

// Origins on the left edge of each hitbox. Belt at row 13 (8 when small).
// The bandana and gun are separate layers so they can extend past the box.
const big = pixels(`
.....#####
....#bOtbb#
...#blbblll#
..#lbRRROOR#
..#llbptppp#
..#blt##C###
.#bl#bt###t#
.#l##lbtpp#
..##gG#tb##
..#pttg#Gg#
..#tppt#ggk#
..#btttpppt##
...#bkbbbbb#
...#vkgkgk#
..##b##Y#bl#
`);
const small = pixels(`
...######
..#bObbbl#
.#lbRRROR#
.#llt##C##
#bl#bt##p#
#l#gg#tp#
.##ptg#Gg#
..#tptppt#
..#kb##Y##
`);
const tails = pixels(`
RRr....##
..RRrrRRR
....rRr#
..rrR#
.Rr#
`);
const liftedTails = pixels(`
.Rr#
..RRr..##
...rrRRRR
RRrrRr##
`);

const idle = pixels(`
..#kgkvgkg#
..#gkkvkgg#
..#kkv#vkgk#
.#kgk#.#vkk#
.#kvv#..#vv#
.#dss#..#ds#
.#dd#...#dd#
#dssm#..#dsm#
######..#####
`);
const stretch = pixels(`
....#ggkkkgk#
...#kgkv#kkgg#
..#kgk#..##vk#
.#kkv#...#dss#
#ssv#....#dd#
#dd#.....#dd#
#ss#.....#ssm#
.###.....#####
`);
const passing = pixels(`
...#kkgkgk#
....#gkkvgk#
....#kvv#kk#
.###dkvkdk#
.#mdss##sd#
.#s####dd#
..##..#dd#
......#ssm#
......#####
`);
const jump = pixels(`
...#kkgkgggg#
...#gkvv##vk#
###kgk#.#ds#
#sdkv#..#dd#
#d###...#ssm#
##......#####
`);
const shortIdle = pixels(`
..#kgkkgk#
..#kv##vk#
.#ds#.#ds#
.#dsm##dsm#
.##########
`);
const shortRun = pixels(`
..#ggkvkg#
.#kkv##vk#
#ds#..#ds#
#d#...#dsm#
##....#####
`);
const shortJump = pixels(`
..#kgkkgk#
##kv#.#ds#
#sd#..#dsm#
###...#####
`);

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

// Grip at the left edge. The same receiver and barrel identify each pickup.
export const firearms = {
  pistol: pixels(`
.######
#hWWWh#
#sdssd#
pt##..
bb#
`),
  shotgun: pixels(`
...#######
##mhhhhhh#
YObsdOOOO#
bl##bYYY##
...#####
`),
  laser: pixels(`
..##...###
.#mh###hC#
#sCCCCCCW#
#cd##cc#C#
.#t#...###
`),
  rocket: pixels(`
##....##
#h####h##
#mhmmhmRO#
#sdssdsRR#
#d####dr#
##....##
`),
};
