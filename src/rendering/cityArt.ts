import type { StageTheme } from "../events/types";

/** Convert packed Phaser colors to canvas styles. */
function hex(value: number): string {
  return "#" + value.toString(16).padStart(6, "0");
}

/** Static panorama in half-resolution pixels, with the horizon at y = 144. */
export class CityArt {
  private seed = 829;
  private width: number;
  private dark: string;
  private glow: string;
  private core: boolean;
  private foundry: boolean;
  private sun: string;
  private haze: string;

  /** Extend the sector palette with atmospheric midtones and emissive highlights. */
  constructor(
    private ctx: CanvasRenderingContext2D,
    private theme: StageTheme,
  ) {
    this.width = ctx.canvas.width;
    this.dark = hex(theme.skyline);
    this.glow = hex(theme.horizonGlow);
    // A blue-dominant horizon identifies the core, a red-dominant beacon the foundry.
    this.core = (theme.horizonGlow & 255) > theme.horizonGlow >>> 16;
    this.foundry = theme.accent >>> 16 > (theme.accent & 255);
    this.sun = this.core ? "#acffff" : this.foundry ? "#ffd576" : "#ffda99";
    this.haze = this.core ? "#36b2ba" : this.foundry ? "#f17434" : "#d47585";
  }

  /** Return a repeatable integer for texture detail, independent of gameplay RNG. */
  private roll(limit: number): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return Math.floor((this.seed * limit) / 2147483647);
  }

  /** Stamp a pixel-aligned horizontal run or surface. */
  private box(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  /** Scatter a soft radial bloom behind an emissive detail. */
  private bloom(x: number, y: number, r: number, color: string): void {
    const light = this.ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color + "96");
    light.addColorStop(1, color + "00");
    this.ctx.fillStyle = light;
    this.ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /** Paint a luminous dusk sky and ragged cloud shelves over the solar disc. */
  sky(): void {
    const sky = this.ctx.createLinearGradient(0, 14, 0, 146);
    sky.addColorStop(0, hex(this.theme.skyTop));
    sky.addColorStop(0.38, hex(this.theme.skyBottom));
    sky.addColorStop(0.8, this.haze);
    sky.addColorStop(1, this.sun);
    this.ctx.fillStyle = sky;
    this.ctx.fillRect(0, 0, this.width, 240);
    for (let i = 0; i < 135; i++) {
      this.box(
        this.roll(this.width),
        this.roll(86),
        1,
        1,
        i % 6 ? "#fff3cb66" : "#fffde8bc",
      );
    }
    this.solarDisc();
    for (let i = 0; i < 22; i++) {
      const x = this.roll(this.width + 80) - 40;
      const y = 48 + this.roll(82);
      for (let j = 0; j < 30; j++) {
        this.box(
          x + this.roll(62),
          y + this.roll(9),
          this.roll(40),
          1 + this.roll(3),
          this.glow + "20",
        );
      }
      this.box(x + 20, y + 9, 54, 1, this.sun + "4a");
    }
    for (let x = 0; x < this.width; x += 10) {
      const top = 118 + this.roll(24);
      this.box(x, top, 10, 130, this.glow + "a0");
      this.box(x + 2, top - 4, 4, 4, this.glow + "a0");
    }
  }

  /** Clip the sun against the arc of a second disc in the final sector. */
  private solarDisc(): void {
    this.bloom(284, 92, 96, this.haze);
    this.bloom(284, 92, 48, this.sun);
    const radius = 33;
    for (let y = -radius; y <= radius; y++) {
      const half = Math.round(Math.sqrt(radius * radius - y * y));
      this.box(284 - half, 92 + y, half * 2, 1, this.sun);
      if (y < 15) this.box(284 - half, 92 + y, half * 2, 1, "#fff4c950");
    }
    if (this.core) {
      for (let y = -29; y <= 29; y++) {
        const half = Math.round(Math.sqrt(29 * 29 - y * y));
        this.box(284 - half, 92 + y, half * 2, 1, this.dark);
      }
    }
  }

  /** Layer broken tower blocks, warm windows and mast warning lights in silhouette. */
  city(): void {
    for (let x = -8; x < this.width;) {
      const width = 14 + this.roll(24);
      const roof = 124 + this.roll(31) - this.roll(27);
      this.tower(x, roof, width);
      x += width + this.roll(12);
    }
    const mist = this.ctx.createLinearGradient(0, 74, 0, 181);
    mist.addColorStop(0, this.haze + "00");
    mist.addColorStop(0.72, this.haze + "72");
    mist.addColorStop(1, this.glow);
    this.ctx.fillStyle = mist;
    this.ctx.fillRect(0, 0, this.width, 240);
  }

  /** Cut away roof corners, leaving a few exposed structural columns. */
  private tower(x: number, y: number, w: number): void {
    this.box(x, y, w, 160, this.dark);
    this.box(x, y, Math.floor(w / 3), 160, "#00031955");
    this.box(x + w - 1, y, 1, 65, this.haze + "6a");
    this.box(x + 2, y - 5, w - 8, 5, this.dark);
    for (let i = 0; i < w - 6; i += 3) {
      const h = this.roll(12);
      this.box(x + i, y - h, 2, h, this.dark);
    }
    if (this.roll(3) === 0) {
      this.box(x + 4, y - 26, 1, 26, this.dark);
      this.box(x + 2, y - 17, 6, 2, this.dark);
      this.bloom(x + 4, y - 26, 5, "#fa5446");
      this.box(x + 4, y - 26, 1, 1, "#ffdf95");
    }
    for (let row = y + 2; row < 182; row += 5) {
      for (let dx = 2; dx < w - 2; dx += 4) {
        const light = this.roll(14);
        this.box(
          x + dx,
          row,
          2,
          2,
          light === 0 ? this.sun : light < 3 ? this.haze + "75" : "#060b1b6b",
        );
      }
    }
  }

  /** Place near industrial silhouettes behind an uninterrupted dark combat lane. */
  factory(): void {
    const span = this.foundry ? 122 : 166;
    let height = 119;
    for (let x = -4 - span; x < this.width; x += span) {
      const roof = 150 + this.roll(18);
      this.stack(x + 9, roof - 24 - this.roll(36), 12);
      if (this.foundry || this.roll(2)) this.stack(x + 25, roof - 21, 9);
      this.box(x, roof, 61, 80, this.dark);
      this.box(x - 2, roof, 65, 2, "#090c1b");
      for (let i = 3; i < 60; i += 4)
        this.box(x + i, roof + 5, 2, 7, this.haze + "73");
      const next = 96 + this.roll(30);
      this.pylon(x + 82, height, span, next);
      height = next;
    }
    for (let x = 0; x < this.width; x += 4) {
      this.box(x, 178 + this.roll(8), 4, 64, "#0d1021");
    }
    this.box(0, 190, this.width, 50, "#090b17");
    for (let i = 0; i < 100; i++) {
      this.box(
        this.roll(this.width),
        135 + this.roll(49),
        1,
        1,
        this.sun + "85",
      );
    }
  }

  /** Draw a striped smokestack with incandescent smoke drifting downwind. */
  private stack(x: number, y: number, w: number): void {
    for (let i = 0; i < 32; i++) {
      this.box(
        x + i + this.roll(8),
        y - i,
        3 + this.roll(22),
        1 + this.roll(6),
        this.dark + "49",
      );
    }
    this.box(x, y, w, 65, this.dark);
    this.box(x + 2, y, 2, 65, "#ffffff19");
    this.box(x - 1, y, w + 2, 3, "#0d0d19");
    this.box(x, y + 6, w, 4, this.haze + "65");
    this.bloom(x + 4, y, 13, this.haze);
    this.box(x, y, w, 1, this.sun);
  }

  /** Draw cross-braced pylons and sagging conductors on a fixed world grid. */
  private pylon(x: number, y: number, span: number, next: number): void {
    this.box(x + 6, y - 9, 2, 16, this.dark);
    this.box(x - 7, y + 5, 28, 2, this.dark);
    this.box(x - 4, y, 22, 2, this.dark);
    this.box(x + 6, y - 10, 2, 2, "#ff674c");
    this.bloom(x + 7, y - 9, 9, "#ff624e");
    for (let i = 0; i < 100; i++) {
      const spread = Math.floor(i / 12);
      this.box(x - spread, y + i, 2, 1, this.dark);
      this.box(x + 12 + spread, y + i, 2, 1, this.dark);
      const t = (i % 16) / 16;
      const reach = (12 + 2 * spread) * t;
      this.box(x - spread + reach, y + i, 2, 1, this.dark);
      this.box(x + 12 + spread - reach, y + i, 2, 1, this.dark);
    }
    for (let i = 0; i < span; i++) {
      const t = i / span;
      // Linear interpolation joins unequal towers. The parabola adds 30px of sag at mid-span.
      const height = y + t * (next - y) + 4 * (1 - t) * t * 30;
      this.box(x + i, height, 1, 1, this.dark);
      this.box(x + i, height + 6 + 8 * t * (1 - t), 1, 1, this.dark);
    }
  }
}
