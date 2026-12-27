import type Phaser from "phaser";
import type {
  EnemyKind,
  EnemySnapshot,
  PlayerSize,
  PlayerSnapshot,
  PowerUpSnapshot,
  WeaponType,
} from "../events/types";

type Graphics = Phaser.GameObjects.Graphics;

const enemyColors: Record<EnemyKind, number> = {
  trooper: 0x94a3b8,
  gunner: 0x64748b,
  heavy: 0xe2e8f0,
};

const sarahBodyLayouts: Record<
  PlayerSize,
  {
    legOff: number;
    legW: number;
    legH: number;
    bootW: number;
    torsoY: number;
    torsoH: number;
    beltY: number;
    headY: number;
    headH: number;
  }
> = {
  big: {
    legOff: 16,
    legW: 7,
    legH: 13,
    bootW: 9,
    torsoY: 15,
    torsoH: 17,
    beltY: 28,
    headY: 2,
    headH: 13,
  },
  small: {
    legOff: 10,
    legW: 6,
    legH: 8,
    bootW: 7,
    torsoY: 10,
    torsoH: 10,
    beltY: 18,
    headY: 0,
    headH: 10,
  },
};

/** Draw Sarah Connor in big or small strength form with her equipped weapon. */
export function drawSarah(
  g: Graphics,
  player: PlayerSnapshot,
  cameraX: number,
): void {
  const blinking =
    player.invulnTicks > 0 && Math.floor(player.invulnTicks / 4) % 2 === 1;
  if (player.dead || blinking) return;
  const x = Math.round(player.x - cameraX);
  const y = Math.round(player.y);
  const stride =
    player.moving && player.grounded ? Math.sin(player.runFrame) * 3 : 0;
  drawSarahBody(g, player, x, y, stride);
  drawSarahWeapon(g, player, x, y);
}

/** Draw Sarah's boots, cargo pants, olive tank top, bandana, and sunglasses. */
function drawSarahBody(
  g: Graphics,
  p: PlayerSnapshot,
  x: number,
  y: number,
  step: number,
): void {
  const l = sarahBodyLayouts[p.size];
  const legY = y + p.height - l.legOff;
  g.fillStyle(0x3f4f38).fillRect(x + 3 + step, legY, l.legW, l.legH);
  g.fillRect(x + p.width - l.legW - 3 - step, legY, l.legW, l.legH);
  g.fillStyle(0x111827).fillRect(x + 2 + step, y + p.height - 4, l.bootW, 4);
  g.fillRect(x + p.width - l.bootW - 2 - step, y + p.height - 4, l.bootW, 4);
  g.fillStyle(0x4d7c0f).fillRect(x + 2, y + l.torsoY, p.width - 4, l.torsoH);
  g.fillStyle(0x78350f).fillRect(x + 2, y + l.beltY, p.width - 4, 3);
  const headY = y + l.headY;
  g.fillStyle(0xf1c27d).fillRect(x + 4, headY, p.width - 8, l.headH);
  g.fillStyle(0x78350f).fillRect(x + 3, headY, p.width - 6, 4);
  g.fillStyle(0xef4444).fillRect(x + 3, headY + 3, p.width - 6, 3);
  const visorX = p.facing > 0 ? x + p.width - 10 : x + 4;
  g.fillStyle(0x020617).fillRect(visorX, headY + 6, 6, 3);
}

/** Draw Sarah's equipped firearm sprite extending forward in facing direction. */
function drawSarahWeapon(
  g: Graphics,
  p: PlayerSnapshot,
  x: number,
  y: number,
): void {
  const gunY = y + Math.round(p.height * 0.42);
  const right = p.facing > 0;
  const startX = right ? x + p.width - 4 : x - 8;
  const drawMap: Record<WeaponType, () => void> = {
    pistol: () => {
      g.fillStyle(0x94a3b8).fillRect(startX, gunY, 12, 4);
    },
    shotgun: () => {
      g.fillStyle(0x92400e).fillRect(startX - (right ? 2 : 0), gunY, 10, 6);
      g.fillStyle(0xfbbf24).fillRect(startX + (right ? 6 : -8), gunY, 12, 4);
    },
    rocket: () => {
      g.fillStyle(0x475569).fillRect(
        startX - (right ? 8 : -2),
        gunY - 4,
        22,
        9,
      );
      const tipX = right ? startX + 12 : startX - 10;
      g.fillStyle(0xef4444).fillRect(tipX, gunY - 2, 6, 5);
    },
    laser: () => {
      g.fillStyle(0x1e293b).fillRect(startX - (right ? 2 : 4), gunY - 1, 18, 6);
      g.fillStyle(0x22d3ee).fillRect(
        right ? startX + 12 : startX - 8,
        gunY,
        8,
        4,
      );
    },
  };
  drawMap[p.weapon]();
}

/** Draw a chrome Terminator endoskeleton (trooper, gunner, or heavy). */
export function drawTerminator(
  g: Graphics,
  enemy: EnemySnapshot,
  cameraX: number,
): void {
  const x = Math.round(enemy.x - cameraX);
  const y = Math.round(enemy.y);
  const w = enemy.width;
  const h = enemy.height;
  const bodyColor =
    enemy.hitFlashTicks > 0 ? 0xffffff : enemyColors[enemy.kind];
  const stride = Math.sin(enemy.walkFrame) * 3;
  g.fillStyle(0x334155).fillRect(x + 4 + stride, y + h - 16, 6, 16);
  g.fillRect(x + w - 10 - stride, y + h - 16, 6, 16);
  g.fillStyle(bodyColor).fillRect(x + 2, y + 14, w - 4, h - 28);
  g.fillStyle(0x1e293b).fillRect(x + 6, y + 18, w - 12, 8);
  g.fillStyle(bodyColor).fillRect(x + 4, y + 2, w - 8, 12);
  const eyeX = enemy.facing > 0 ? x + w - 11 : x + 6;
  g.fillStyle(0xef4444).fillRect(
    eyeX,
    y + 6,
    enemy.kind === "heavy" ? 8 : 5,
    3,
  );
  if (enemy.kind === "gunner") drawEnemyCannon(g, x, y, w, enemy.facing);
  drawHealthBar(g, x, y - 6, w, enemy.hp, enemy.maxHp);
}

/** Draw the plasma arm cannon on Gunner-class Terminators. */
function drawEnemyCannon(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  facing: 1 | -1,
): void {
  const gunX = facing > 0 ? x + w - 2 : x - 10;
  g.fillStyle(0x0f172a).fillRect(gunX, y + 18, 12, 5);
  g.fillStyle(0xf87171).fillRect(facing > 0 ? gunX + 9 : gunX, y + 19, 3, 3);
}

/** Show a compact health bar above damaged Terminators. */
function drawHealthBar(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  hp: number,
  maxHp: number,
): void {
  if (hp >= maxHp) return;
  g.fillStyle(0x0f172a).fillRect(x, y, w, 4);
  g.fillStyle(0xef4444).fillRect(x, y, Math.max(2, (w * hp) / maxHp), 4);
}

/** Draw mushrooms and color-coded weapon power-up icons. */
export function drawPowerUp(
  g: Graphics,
  item: PowerUpSnapshot,
  cameraX: number,
): void {
  const bob = item.kind === "mushroom" ? 0 : Math.sin(item.ageTicks * 0.1) * 3;
  const x = Math.round(item.x - cameraX);
  const y = Math.round(item.y + bob);
  if (item.kind === "mushroom") {
    g.fillStyle(0xfef3c7).fillRect(x + 7, y + 12, 10, 12);
    g.fillStyle(0xef4444).fillRect(x + 1, y + 3, 22, 11);
    g.fillRect(x + 4, y, 16, 4);
    g.fillStyle(0xffffff).fillCircle(x + 8, y + 8, 3);
    g.fillCircle(x + 16, y + 7, 3);
    return;
  }
  const color =
    item.kind === "laser"
      ? 0x22d3ee
      : item.kind === "rocket"
        ? 0xef4444
        : 0xfbbf24;
  g.fillStyle(0x0f172a).fillRect(x, y, item.width, item.height);
  g.lineStyle(2, color).strokeRect(
    x + 1,
    y + 1,
    item.width - 2,
    item.height - 2,
  );
  g.fillStyle(color).fillRect(x + 4, y + 9, item.width - 8, 6);
  g.fillStyle(0xffffff).fillRect(x + 15, y + 7, 4, 4);
}
