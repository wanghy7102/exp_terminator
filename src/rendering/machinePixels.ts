import { pixels } from "./actorPixels";

// Skull, rib plates and shoulder silhouette. Arms hang past the hip joint.
const trooper = pixels(`
....#######
...#mWWWhhm#
...#hmsmmss#
...#s#RR#RR#
....#d#r#r#
....#shh#h#
.####dmmsm###
#Whmm##dd#mh#
#hsdsWhmhWhs#
#m#dshs#smsd#
.#h##dmmm##m#
.#s##h#d#h#s#
#ms#.##m###m#
#hd###hshm#d#
#ss#.#s##d###
.##...###
`);
const gunner = pixels(`
.....#####
....#hmmms#
..#.#sdsdd#
..###d#RR#R#
..#sd#dr#r#
.##md#shhh#
#hhms##dd####
#smssdmmsdsm#
#sd#ddds#sds#
#dmshmhmm####
.#sdsddsd#
.###d#dd##
.#sd##mm#
.#d##dsds#
.##.#s##d#
`);
const cannon = pixels(`
..###...##
##hmm###ms#
#sdsdmmm#R#
#dRddrrr#W#
##d#####sR#
..#.....##
`);
const heavy = pixels(`
.....######
....#mWWhhh#
...#mhmmsmms#
...#ss######R
...#hdRRROOR#
.####d###rr##
#Whhm#shhhh####
#hmssm#ddd#hWm#
#msdsdhhmmhhms#
#d##hmshhshh#d#
#mh##smrrrm##mh
#ms##d#RRR#d#sm
#hmh##mmhmm#hm#
#msd#dhhWhd#sd#
#hd##hmmhmm#md#
#sds#dd###d#ds#
.###.##...#.##
`);

// Two piston poses, mirrored on alternating half strides around the hip.
const stride = pixels(`
...#ms###sm#
..#hd##.#dh#
..#sd#..#ms#
.#hm#...#hd#
.#sd#...#sm#
#hm#....#ds#
#sdm#...#hmh#
#####...#####
`);
const step = pixels(`
...#ms##sm#
...#hd##hd#
...#sm#ms#
...#hd#hd#
...#sm#sm#
..#hmd#ds#
..#dsd#hmh#
...########
`);
export const machines = { trooper, gunner, heavy };
export const machinery = { cannon, step, stride };
