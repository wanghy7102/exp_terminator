import type { FrameCanvas } from "./FrameCanvas";

import { viewport } from "../config";
import type {
  EnemySnapshot,
  PlayerSnapshot,
  PowerUpSnapshot,
} from "../events/types";

import { bandana, firearms, machinery, machines, playerArt } from "./sprites";

type Graphics = FrameCanvas;

const shieldColor = 0x38bdf8;
const shieldHighlight = 0xf0f9ff;
const shieldShade = 0x0284c7;
const badgeColor = {
  shield: 0x38bdf8,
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

/** Cycle through climb frames on ladders, or running/jumping poses off ladders. */
function drawBoots(
  g: Graphics,
  player: PlayerSnapshot,
  x: number,
  y: number,
  flash: boolean,
): void {
  if (player.climbing) {
    const stride = Math.sin(player.climbFrame) >= 0;
    const origin = player.facing === 1 ? x : x + player.width;
    g.stamp(
      stride ? playerArt.stretch : playerArt.passing,
      origin,
      y + (stride ? playerArt.legY : playerArt.restY),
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
}

/** Draw an opaque hovering Drone with animated rotors, crimson eye, and downward emitter. */
function drawDrone(g: Graphics, enemy: EnemySnapshot, cameraX: number): void {
  const { width, height, hp, maxHp } = enemy;
  const x = Math.round(enemy.x - cameraX);
  if (x + width < 0 || x > viewport.width) return;
  const y = Math.round(enemy.y);
  const flash = enemy.hitFlashTicks > 0;
  const outline = 0x090c1b;
  const body = flash ? 0xffffff : 0x475569;
  const highlight = flash ? 0xffffff : 0x94a3b8;
  const rotorWide = Math.sin(enemy.walkFrame) >= 0;
  const rotorX = rotorWide ? x + 2 : x + 6;
  const rotorW = rotorWide ? width - 4 : width - 12;
  // Top hover rotor blade and mast
  g.fillStyle(outline).fillRect(rotorX - 1, y, rotorW + 2, 3);
  g.fillStyle(highlight).fillRect(rotorX, y + 1, rotorW, 1);
  g.fillStyle(outline).fillRect(x + 12, y + 3, 4, 2);
  // Armored chassis
  g.fillStyle(outline)
    .fillRect(x + 2, y + 4, width - 4, 12)
    .fillRect(x, y + 6, width, 8);
  g.fillStyle(body).fillRect(x + 2, y + 6, width - 4, 8);
  g.fillStyle(highlight).fillRect(x + 4, y + 6, width - 10, 2);
  // Crimson sensor eye and downward emitter barrel
  g.fillStyle(flash ? 0xffffff : 0xff4759).fillRect(
    x + (enemy.facing > 0 ? 18 : 6),
    y + 9,
    4,
    3,
  );
  g.fillStyle(outline).fillRect(x + 10, y + 16, 8, height - 16);
  g.fillStyle(flash ? 0xffffff : 0xef4444).fillRect(x + 12, y + 17, 4, 3);
  g.fillStyle(flash ? 0xffffff : 0xfecaca).fillRect(x + 13, y + 20, 2, 2);
  if (hp >= maxHp) return;
  g.fillStyle(outline).fillRect(x, y - 6, width, 5);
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
  const color = badgeColor[kind];
  g.fillStyle(0x090c1b).fillRect(x, y, width, height);
  g.fillStyle(color)
    .fillRect(x, y + 2, width, height - 4)
    .fillRect(x + 2, y, width - 4, height);
  g.fillStyle(0x162038).fillRect(x + 2, y + 3, width - 4, height - 6);
  g.fillStyle(0xfffdfa).fillRect(x + 2, y, 8, 2);
  if (kind === "shield") {
    drawShieldEmblem(g, x + 5, y + 5);
    return;
  }
  g.stamp(firearms[kind], x + 2, y + 6);
}

/** Draw a 14×14 pixel heater-shield glyph inside floating shield pickup badges. */
function drawShieldEmblem(g: Graphics, x: number, y: number): void {
  g.fillStyle(0x090c1b)
    .fillRect(x + 1, y, 12, 8)
    .fillRect(x + 2, y + 8, 10, 3)
    .fillRect(x + 4, y + 11, 6, 2)
    .fillRect(x + 6, y + 13, 2, 1);
  g.fillStyle(shieldColor).fillRect(x + 2, y + 1, 10, 7);
  g.fillStyle(shieldShade)
    .fillRect(x + 3, y + 8, 8, 2)
    .fillRect(x + 5, y + 10, 4, 2);
  g.fillStyle(shieldHighlight).fillRect(x + 3, y + 2, 3, 3);
}
