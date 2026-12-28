import type Phaser from "phaser";
import type { StageSnapshot } from "../events/types";
import { viewport } from "../config";
import { sectorArt } from "./artwork";

const layers = [
  { name: "sky", speed: 0.05 },
  { name: "city", speed: 0.17 },
  { name: "factory", speed: 0.44 },
] as const;

/** Scroll the three half-resolution PNGs behind the playfield. */
export class Skyline {
  private sector?: number;
  private images: Phaser.GameObjects.Image[] = [];

  /** Keep textures in Phaser's cache across restarts. */
  constructor(private scene: Phaser.Scene) {}

  /** Clamp shake to the limits of the sector panorama. */
  scroll(stage: StageSnapshot, cameraX: number): void {
    if (this.sector !== stage.index) {
      this.destroy();
      const art = sectorArt(stage.index);
      this.sector = stage.index;
      this.images = layers.map(({ name }) =>
        this.scene.add.image(0, 0, art[name]).setOrigin(0).setScale(2),
      );
    }
    const offset = Math.max(0, Math.min(cameraX, stage.width - viewport.width));
    layers.forEach(({ speed }, i) =>
      this.images[i]?.setX(-Math.round(offset * speed)),
    );
  }
  /** Remove scene objects without evicting preloaded images. */
  destroy(): void {
    for (const image of this.images) image.destroy();
    this.images = [];
    this.sector = undefined;
  }
}
