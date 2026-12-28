import type Phaser from "phaser";
import { viewport } from "../config";
import { frameSize, shared, type Sheet } from "./artwork";

export type Sprite = readonly [Sheet, number];

/** Keep the dark outline when whitening opaque pixels during damage flashes. */
function flashSheet(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Missing sprite context");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, image.width, image.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] === 9 && data[i + 1] === 12 && data[i + 2] === 27) continue;
    data.fill(255, i, i + 3);
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** Composite sprites and procedural effects in snapshot order on a Phaser canvas texture. */
export class FrameCanvas {
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly flashes = new Map<Sheet, HTMLCanvasElement>();

  /** Allocate the transparent playfield above the parallax layers. */
  constructor(private scene: Phaser.Scene) {
    const texture = scene.textures.createCanvas(
      "playfield",
      viewport.width,
      viewport.height,
    );
    if (!texture) throw Error("Cannot create playfield");
    this.texture = texture;
    this.ctx = texture.context;
    this.ctx.imageSmoothingEnabled = false;
    this.image = scene.add.image(0, 0, texture).setOrigin(0).setDepth(1);
  }

  /** Require the actual preloaded image instead of displaying a placeholder. */
  private source(key: string) {
    const source = this.scene.textures.get(key).getSourceImage();
    if (!(source instanceof HTMLImageElement))
      throw Error("Image unavailable: " + key);
    return source;
  }

  /** Return the normal sheet or lazily cache its damage variant. */
  private sheet(key: Sheet, flash: boolean) {
    const image = this.source(shared[key]);
    if (!flash) return image;
    const cached = this.flashes.get(key);
    if (cached) return cached;
    const variant = flashSheet(image);
    this.flashes.set(key, variant);
    return variant;
  }

  /** Draw a padded frame, mirroring about the supplied hitbox edge when facing left. */
  stamp(
    [sheet, index]: Sprite,
    x: number,
    y: number,
    facing: 1 | -1 = 1,
    flash = false,
  ) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ctx.drawImage(
      this.sheet(sheet, flash),
      index * frameSize,
      0,
      frameSize,
      frameSize,
      0,
      0,
      frameSize,
      frameSize,
    );
    ctx.restore();
  }

  /** Draw a complete sector image at its native resolution. */
  drawImage(key: string, x: number, y: number) {
    this.ctx.globalAlpha = 1;
    this.ctx.drawImage(this.source(key), x, y);
  }

  /** Set the packed RGB and opacity for subsequent rectangles. */
  fillStyle(color: number, alpha = 1) {
    this.ctx.globalAlpha = Math.min(1, alpha);
    this.ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
    return this;
  }

  /** Paint a logical-pixel rectangle for transient effects and meters. */
  fillRect(x: number, y: number, width: number, height: number) {
    this.ctx.fillRect(x, y, width, height);
    return this;
  }

  /** Clear the previous frame without affecting the background. */
  clear() {
    this.ctx.clearRect(0, 0, viewport.width, viewport.height);
  }
  /** Release the scene-owned texture on shutdown. */
  destroy() {
    this.image.destroy();
    this.scene.textures.remove(this.texture.key);
  }
}
