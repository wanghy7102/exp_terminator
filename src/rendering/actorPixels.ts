import type Phaser from "phaser";

// One cell is two canvas pixels. Dark ink, three chrome values, hot and
// cold emissives, then skin, leather and olive cloth from the player sprite.
const palette: Record<string, number> = {
  "#": 0x090c1b,
  d: 0x27304a,
  s: 0x526480,
  m: 0x91aac3,
  h: 0xcfecfa,
  W: 0xfffdfa,
  R: 0xff3244,
  r: 0x9a1939,
  O: 0xff9242,
  Y: 0xffdd64,
  C: 0x30edff,
  c: 0x107490,
  p: 0xffe1a7,
  t: 0xf69a65,
  b: 0xb05038,
  l: 0x57253a,
  G: 0xd5f57c,
  g: 0x8cb153,
  k: 0x436442,
  v: 0x223637,
};

type Span = { x: number; y: number; width: number; color: number };
export type Sprite = readonly Span[];

/** Merge runs of matching ink once at load time, skipping transparent dots. */
export function pixels(rows: string): Sprite {
  const spans: Span[] = [];
  rows
    .trim()
    .split("\n")
    .forEach((row, y) => {
      for (const match of row.trim().matchAll(/([^.])\1*/g)) {
        const color = palette[match[0].charAt(0)];
        if (color === undefined)
          throw new Error("Unknown actor ink " + match[0]);
        spans.push({
          x: match.index * 2,
          y: y * 2,
          width: match[0].length * 2,
          color,
        });
      }
    });
  return spans;
}

/** Place a right-facing sprite at a local offset, mirroring around the hitbox center. */
export function stamp(
  g: Phaser.GameObjects.Graphics,
  sprite: Sprite,
  x: number,
  y: number,
  facing: 1 | -1 = 1,
  flash = false,
) {
  for (const span of sprite) {
    const left = facing === 1 ? x + span.x : x - span.x - span.width;
    const color = flash && span.color !== palette["#"] ? 0xffffff : span.color;
    g.fillStyle(color).fillRect(left, y + span.y, span.width, 2);
  }
}
