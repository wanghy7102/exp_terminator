import type Phaser from "phaser";
import type { FxSnapshot, ProjectileSnapshot } from "../events/types";

type Graphics = Phaser.GameObjects.Graphics;

/** Draw active player weapon shots and enemy plasma bolts. */
export function drawProjectile(
  g: Graphics,
  proj: ProjectileSnapshot,
  cameraX: number,
): void {
  const x = Math.round(proj.x - cameraX);
  const y = Math.round(proj.y);
  if (proj.owner === "enemy") {
    g.fillStyle(0xef4444).fillRect(x, y, proj.width, proj.height);
    g.fillStyle(0xfecaca).fillRect(
      x + 2,
      y + 1,
      proj.width - 4,
      proj.height - 2,
    );
    return;
  }
  if (proj.weapon === "laser") {
    g.fillStyle(0x06b6d4).fillRect(x, y, proj.width, proj.height);
    g.fillStyle(0xecfeff).fillRect(
      x + 2,
      y + 2,
      proj.width - 4,
      proj.height - 4,
    );
    return;
  }
  if (proj.weapon === "rocket") {
    drawRocketProjectile(g, x, y, proj.width, proj.height, proj.vx >= 0);
    return;
  }
  const color = proj.weapon === "shotgun" ? 0xfbbf24 : 0xfde047;
  g.fillStyle(color).fillRect(x, y, proj.width, proj.height);
}

/** Draw an accelerating rocket with a nose cone and flame tail. */
function drawRocketProjectile(
  g: Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  right: boolean,
): void {
  g.fillStyle(0xe2e8f0).fillRect(x, y + 1, width, height - 2);
  g.fillStyle(0xef4444).fillRect(
    right ? x + width - 5 : x,
    y + 1,
    5,
    height - 2,
  );
  g.fillStyle(0xf97316).fillRect(
    right ? x - 6 : x + width,
    y + 2,
    6,
    height - 4,
  );
}

/** Draw expanding explosions, sparks, debris, smoke, and muzzle flashes. */
export function drawFx(
  g: Graphics,
  fx: readonly FxSnapshot[],
  cameraX: number,
): void {
  for (const item of fx) {
    if (item.kind === "text") continue;
    const progress = 1 - item.life / item.maxLife;
    const alpha = Math.max(0.1, item.life / item.maxLife);
    const sx = Math.round(item.x - cameraX);
    const sy = Math.round(item.y);
    if (item.kind === "explosion") {
      const outer = item.radius * (0.35 + progress * 0.65);
      g.fillStyle(0xf97316, alpha * 0.65).fillCircle(sx, sy, outer);
      g.fillStyle(0xfef08a, alpha * 0.85).fillCircle(sx, sy, outer * 0.55);
      continue;
    }
    const scale = item.kind === "smoke" ? 0.8 + progress : 1 - progress * 0.4;
    g.fillStyle(item.color, alpha).fillCircle(
      sx,
      sy,
      Math.max(2, item.radius * scale),
    );
  }
}
