import type Phaser from "phaser";
import { viewport } from "../config";
import type {
  PlayerSnapshot,
  EnemySnapshot,
  PowerUpSnapshot,
} from "../events/types";
import { pixels, stamp } from "./actorPixels";
import { machines, machinery } from "./machinePixels";
import { playerArt, bandana, firearms } from "./playerPixels";

type Graphics = Phaser.GameObjects.Graphics;

/** Anchor the boots at the feet and keep both weapon poses on the shot line. */
export function drawSarah(
  g: Graphics,
  player: PlayerSnapshot,
  cameraX: number,
): void {
  if (player.dead) return;
  const { width, size, facing, weapon, runFrame, moving } = player;
  const art = playerArt[size];
  const x = Math.round(player.x - cameraX);
  const y = Math.round(player.y);
  const origin = facing === 1 ? x : x + width;
  // A brief white pulse keeps the player visible throughout damage immunity.
  const flash = player.invulnTicks > 0 && player.invulnTicks % 12 < 3;
  drawBoots(g, player, x, y, flash);
  const ribbon =
    moving && Math.sin(runFrame) > 0 ? bandana.liftedTails : bandana.tails;
  stamp(g, ribbon, origin - 12 * facing, y + art.bandY, facing, flash);
  stamp(g, art.torso, origin, y, facing, flash);
  const gunY = y + Math.round(player.height * 0.42);
  stamp(
    g,
    firearms[weapon],
    origin + facing * (width - 4),
    gunY - (weapon === "rocket" ? 6 : 3),
    facing,
  );
}

/** Cycle through two passing and two extended poses per runFrame revolution. */
function drawBoots(
  g: Graphics,
  player: PlayerSnapshot,
  x: number,
  y: number,
  flash: boolean,
) {
  const art = playerArt[player.size];
  const phase = Math.sin(player.runFrame);
  const running = player.moving && player.grounded;
  const extended = running && Math.abs(phase) > 0.6;
  const strideDirection = player.facing * phase < 0 ? -1 : 1;
  const facing = running ? strideDirection : player.facing;
  const origin = facing === 1 ? x : x + player.width;
  const walking = extended ? art.stretch : art.passing;
  const legs = running ? walking : player.grounded ? art.idle : art.jump;
  const legY = extended ? art.legY : art.restY;
  stamp(g, legs, origin, y + legY, facing, flash);
}

/** Use the same hip pivot for the standard chassis and the wider armored unit. */
export function drawTerminator(
  g: Graphics,
  enemy: EnemySnapshot,
  cameraX: number,
): void {
  const { width, height, facing, kind, hp, maxHp } = enemy;
  const x = Math.round(enemy.x - cameraX);
  // The cannon extends beyond the collision box. Skip fully offscreen patrols.
  if (x + width + 14 < 0 || x - 14 > viewport.width) return;
  const y = Math.round(enemy.y);
  const flash = enemy.hitFlashTicks > 0;
  const phase = Math.sin(enemy.walkFrame);
  const legs = Math.abs(phase) > 0.6 ? machinery.stride : machinery.step;
  const direction = phase < 0 ? -1 : 1;
  const hip = x + width / 2;
  stamp(g, legs, hip - direction * 13, y + height - 16, direction, flash);
  const origin = facing === 1 ? x : x + width;
  stamp(g, machines[kind], origin, y, facing, flash);
  if (kind === "gunner")
    stamp(g, machinery.cannon, origin + facing * 14, y + 14, facing, flash);
  if (hp >= maxHp) return;
  g.fillStyle(0x090c1b).fillRect(x, y - 7, width, 5);
  g.fillStyle(0xff4759).fillRect(
    x + 1,
    y - 6,
    Math.round(((width - 2) * hp) / maxHp),
    3,
  );
}

const mushroom = pixels(`
....####....
..##OOOO##..
.#pWRRRRWp#.
.#WWRRRRWW#.
#ORRRWWRRRO#
#RRrpWWprRR#
#rrrRRRRrrr#
.###bbbb###.
...#pttp#...
...#pWWp#...
...#tppp#...
....####....
`);
const crateColor = { laser: 0x30edff, rocket: 0xff4759, shotgun: 0xffdd64 };

/** Reuse the equipped weapon silhouette so each crate is legible without color. */
export function drawPowerUp(
  g: Graphics,
  item: PowerUpSnapshot,
  cameraX: number,
): void {
  const { kind, width, height } = item;
  const x = Math.round(item.x - cameraX);
  if (x + width < 0 || x > viewport.width) return;
  const bob = kind === "mushroom" ? 0 : Math.sin(item.ageTicks * 0.1) * 3;
  const y = Math.round(item.y + bob);
  if (kind === "mushroom") {
    stamp(g, mushroom, x, y);
    return;
  }
  const color = crateColor[kind];
  g.fillStyle(color, 0.16).fillRect(x - 3, y - 3, width + 6, height + 6);
  g.fillStyle(0x090c1b).fillRect(x, y, width, height);
  g.fillStyle(color)
    .fillRect(x, y + 2, width, height - 4)
    .fillRect(x + 2, y, width - 4, height);
  g.fillStyle(0x27304a).fillRect(x + 2, y + 3, width - 4, height - 6);
  g.fillStyle(0xfffdfa).fillRect(x + 2, y, 8, 2);
  stamp(g, firearms[kind], x + 2, y + 6);
}
