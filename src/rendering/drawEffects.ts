import type { FrameCanvas } from "./FrameCanvas";

import type { FxSnapshot, ProjectileSnapshot } from "../events/types";

type Graphics = FrameCanvas;

/** Draw active player weapon shots and enemy plasma bolts. */
export function drawProjectile(
  g: Graphics,
  proj: ProjectileSnapshot,
  cameraX: number,
): void {
  const x = Math.round(proj.x - cameraX);
  const y = Math.round(proj.y);
  drawTracer(g, proj, x, y);
  if (proj.owner === "enemy" || proj.weapon === "laser") {
    const bolt = proj.owner === "enemy";
    const vertical = proj.vx === 0 && proj.vy > 0;
    g.fillStyle(bolt ? 0xef4444 : 0x06b6d4).fillRect(
      x,
      y,
      proj.width,
      proj.height,
    );
    g.fillStyle(bolt ? 0xfecaca : 0xecfeff).fillRect(
      x + (vertical ? 1 : 2),
      y + (bolt ? (vertical ? 2 : 1) : 2),
      proj.width - (vertical ? 2 : 4),
      proj.height - (bolt ? (vertical ? 4 : 2) : 4),
    );
    return;
  }
  if (proj.weapon === "rocket") {
    drawRocketProjectile(g, x, y, proj.width, proj.height, proj.vx >= 0);
    return;
  }
  const color = proj.weapon === "shotgun" ? 0xfbbf24 : 0xfde047;
  g.fillStyle(color).fillRect(x, y, proj.width, proj.height);
  g.fillStyle(0xffffff).fillRect(x + 1, y + 1, proj.width - 2, 2);
}

/** Place the luminous trail behind the round regardless of firing direction. */
function drawTracer(
  g: Graphics,
  proj: ProjectileSnapshot,
  x: number,
  y: number,
): void {
  const glow =
    proj.owner === "enemy"
      ? 0xff153e
      : proj.weapon === "laser"
        ? 0x00faff
        : 0xff9222;
  g.fillStyle(glow, 0.25).fillRect(
    x - 3,
    y - 3,
    proj.width + 6,
    proj.height + 6,
  );
  if (proj.vx === 0 && proj.vy > 0) {
    g.fillStyle(glow, 0.6).fillRect(x + 1, y - 10, proj.width - 2, 10);
    return;
  }
  const trail = proj.vx > 0 ? x - 10 : x + proj.width;
  g.fillStyle(glow, 0.6).fillRect(trail, y + 1, 10, proj.height - 2);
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
    if (item.kind === "smoke") {
      const radius = Math.round(item.radius * (0.8 + progress));
      g.fillStyle(item.color, alpha * 0.6).fillRect(
        sx - radius,
        sy - radius,
        2 * radius,
        2 * radius,
      );
      continue;
    }
    if (item.kind === "muzzle") {
      const r = Math.ceil(item.radius * alpha);
      g.fillStyle(item.color, 0.7)
        .fillRect(sx - r, sy - 2, r * 2, 4)
        .fillRect(sx - 2, sy - r, 4, r * 2);
      g.fillStyle(0xffffff, alpha).fillRect(sx - 3, sy - 3, 6, 6);
      continue;
    }
    if (item.kind === "explosion")
      drawFireball(g, sx, sy, item.radius, progress);
    drawFragments(g, item, sx, sy, progress);
  }
}

/** Layer pixel-stepped bands of flame with a hot core that fades first. */
function drawFireball(
  g: Graphics,
  x: number,
  y: number,
  radius: number,
  t: number,
) {
  const outer = radius * (0.35 + 0.65 * t);
  for (const [scale, color] of [
    [1, 0xfa4020],
    [0.73, 0xff9b20],
    [0.47, 0xffed88],
    [0.24, 0xffffff],
  ] as const) {
    const r = outer * scale;
    g.fillStyle(color, (1 - t) * (1.2 - scale * 0.65));
    for (let row = -4; row <= 4; row++) {
      const half = Math.round(r * Math.sqrt(1 - (row / 4.5) ** 2));
      g.fillRect(
        x - half,
        y + Math.floor(((row - 0.5) * r) / 4.5),
        half * 2,
        Math.ceil(r / 4.5) + 1,
      );
    }
  }
}

/** Use the event ID for repeatable scattering, with gravity pulling metal down. */
function drawFragments(
  g: Graphics,
  item: FxSnapshot,
  x: number,
  y: number,
  t: number,
) {
  const debris = item.kind === "debris";
  const count = item.kind === "spark" ? 7 : 16;
  for (let i = 0; i < count; i++) {
    const angle = item.id + (i * 2 * Math.PI) / count;
    const distance = item.radius * (0.35 + t) * (1 + (i % 3) * 0.35);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance + (debris ? 36 * t * t : 0);
    const size = debris ? 5 : 3;
    g.fillStyle(i % 2 ? item.color : 0xffcc64, 1 - t).fillRect(
      x + Math.round(dx),
      y + Math.round(dy),
      size,
      size,
    );
    g.fillStyle(0xfffcdd, 1 - t).fillRect(
      x + Math.round(dx * 0.85),
      y + Math.round(dy * 0.85),
      2,
      2,
    );
  }
}
