import type { FrameCanvas } from "./FrameCanvas";

import { viewport } from "../config";
import type {
  EnemySnapshot,
  PlayerSnapshot,
  PowerUpSnapshot,
} from "../events/types";

import {
  bandana,
  firearms,
  items,
  machinery,
  machines,
  playerArt,
} from "./sprites";

type Graphics = FrameCanvas;

const shieldColor = 0x38bdf8;
const shieldHighlight = 0xf0f9ff;
const shieldShade = 0x0284c7;
const badgeColor = {
  laser: 0x30edff,
  rocket: 0xff4759,
  shotgun: 0xffdd64,
} as const;

/** Anchor the boots at the feet and show the Energy Shield rim when active. */
export function drawSarah(
  g: Graphics,
  player: PlayerSnapshot,
  cameraX: number,
  recoilPx: number,
  reducedMotion: boolean,
): void {
  if (player.dead) return;
  const { width, height, facing, weapon, runFrame, moving, shielded } = player;
  const x = Math.round(player.x - cameraX);
  const y = Math.round(player.y);
  const origin = facing === 1 ? x : x + width;
  // A brief white pulse keeps the player visible throughout damage immunity unless reduced motion is active.
  const flash =
    !reducedMotion && player.invulnTicks > 0 && player.invulnTicks % 12 < 3;
  if (shielded) drawShieldAura(g, x, y, width, height, runFrame, reducedMotion);
  drawBoots(g, player, x, y, flash);
  const ribbon =
    moving && Math.sin(runFrame) > 0 ? bandana.liftedTails : bandana.tails;
  g.stamp(ribbon, origin - 12 * facing, y + playerArt.bandY, facing, flash);
  g.stamp(playerArt.torso, origin, y, facing, flash);
  const gunY = y + Math.round(height * 0.42);
  g.stamp(
    firearms[weapon],
    origin + facing * (width - 4 - recoilPx),
    gunY - (weapon === "rocket" ? 6 : 3),
    facing,
  );
}

/** Frame Sarah in an opaque cyan barrier rim for crisp, cross-platform pixel art. */
function drawShieldAura(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  phase: number,
  reducedMotion: boolean,
): void {
  const left = x - 2;
  const top = y - 2;
  const outerW = width + 4;
  const outerH = height + 2;
  g.fillStyle(shieldColor)
    .fillRect(left, top, outerW, 2)
    .fillRect(left, top + 2, 2, 8)
    .fillRect(left + outerW - 2, top + 2, 2, 8)
    .fillRect(left, top + outerH - 8, 2, 8)
    .fillRect(left + outerW - 2, top + outerH - 8, 2, 8);
  g.fillStyle(shieldHighlight)
    .fillRect(left, top, 2, 2)
    .fillRect(left + outerW - 2, top, 2, 2);
  if (reducedMotion || Math.sin(phase * 1.5) >= 0) {
    g.fillStyle(shieldShade)
      .fillRect(left, top + 16, 2, 4)
      .fillRect(left + outerW - 2, top + 16, 2, 4);
  }
}

/** Cycle through dedicated climb frames on ladders, or running/jumping poses off ladders. */
function drawBoots(
  g: Graphics,
  player: PlayerSnapshot,
  x: number,
  y: number,
  flash: boolean,
): void {
  if (player.climbing) {
    const first = Math.sin(player.climbFrame) >= 0;
    const origin = player.facing === 1 ? x : x + player.width;
    g.stamp(
      first ? playerArt.climbA : playerArt.climbB,
      origin,
      y + playerArt.legY,
      player.facing,
      flash,
    );
    return;
  }
  const phase = Math.sin(player.runFrame);
  const running = player.moving && player.grounded;
  const extended = running && Math.abs(phase) > 0.6;
  const strideDirection = player.facing * phase < 0 ? -1 : 1;
  const facing = running ? strideDirection : player.facing;
  const origin = facing === 1 ? x : x + player.width;
  const walking = extended ? playerArt.stretch : playerArt.passing;
  const legs = running
    ? walking
    : player.grounded
      ? playerArt.idle
      : playerArt.jump;
  const legY = extended ? playerArt.legY : playerArt.restY;
  g.stamp(legs, origin, y + legY, facing, flash);
}

/** Use the same hip pivot for melee Terminators, or draw hovering Drones separately. */
export function drawTerminator(
  g: Graphics,
  enemy: EnemySnapshot,
  cameraX: number,
): void {
  if (enemy.kind === "drone") {
    drawDrone(g, enemy, cameraX);
    return;
  }
  const { width, height, facing, kind, hp, maxHp } = enemy;
  const x = Math.round(enemy.x - cameraX);
  if (x + width < 0 || x > viewport.width) return;
  const y = Math.round(enemy.y);
  const flash = enemy.hitFlashTicks > 0;
  const phase = Math.sin(enemy.walkFrame);
  const legs = Math.abs(phase) > 0.6 ? machinery.stride : machinery.step;
  const direction = phase < 0 ? -1 : 1;
  const hip = x + width / 2;
  g.stamp(legs, hip - direction * 13, y + height - 16, direction, flash);
  const origin = facing === 1 ? x : x + width;
  g.stamp(machines[kind], origin, y, facing, flash);
  if (hp >= maxHp) return;
  g.fillStyle(0x090c1b).fillRect(x, y - 7, width, 5);
  g.fillStyle(0xff4759).fillRect(
    x + 1,
    y - 6,
    Math.round(((width - 2) * hp) / maxHp),
    3,
  );
  if (kind === "heavy") {
    g.fillStyle(0xfbbf24).fillRect(x + width - 6, y + 10, 2, 6);
  }
}

/** Stamp the animated hovering Drone sprite sheet frame with mini health bar when damaged. */
function drawDrone(g: Graphics, enemy: EnemySnapshot, cameraX: number): void {
  const { width, facing, hp, maxHp } = enemy;
  const x = Math.round(enemy.x - cameraX);
  if (x + width < 0 || x > viewport.width) return;
  const y = Math.round(enemy.y);
  const flash = enemy.hitFlashTicks > 0;
  const frame =
    Math.sin(enemy.walkFrame) >= 0 ? machines.droneA : machines.droneB;
  const origin = facing === 1 ? x : x + width;
  g.stamp(frame, origin, y, facing, flash);
  if (hp >= maxHp) return;
  g.fillStyle(0x090c1b).fillRect(x, y - 6, width, 5);
  g.fillStyle(0xff4759).fillRect(
    x + 1,
    y - 5,
    Math.round(((width - 2) * hp) / maxHp),
    3,
  );
}

/** Render floating icon badges so every weapon and shield pickup reads without color. */
export function drawPowerUp(
  g: Graphics,
  item: PowerUpSnapshot,
  cameraX: number,
): void {
  const { kind, width, height } = item;
  const x = Math.round(item.x - cameraX);
  if (x + width < 0 || x > viewport.width) return;
  const bob = Math.sin(item.ageTicks * 0.1) * 3;
  const y = Math.round(item.y + bob);
  if (kind === "shield") {
    g.stamp(items.shieldBadge, x, y);
    return;
  }
  const color = badgeColor[kind];
  g.fillStyle(0x090c1b).fillRect(x, y, width, height);
  g.fillStyle(color)
    .fillRect(x, y + 2, width, height - 4)
    .fillRect(x + 2, y, width - 4, height);
  g.fillStyle(0x162038).fillRect(x + 2, y + 3, width - 4, height - 6);
  g.fillStyle(0xfffdfa).fillRect(x + 2, y, 8, 2);
  g.stamp(firearms[kind], x + 2, y + 6);
}
