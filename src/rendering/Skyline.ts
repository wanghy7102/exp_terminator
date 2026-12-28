import type Phaser from "phaser";
import type { StageSnapshot } from "../events/types";
import { viewport } from "../config";
import { CityArt } from "./cityArt";

// Paint on a 2 px grid and move whole layers by logical screen pixels.
const pixelSize = 2;
const layers = [
  { speed: 0.05, paint: (art: CityArt) => art.sky() },
  { speed: 0.17, paint: (art: CityArt) => art.city() },
  { speed: 0.44, paint: (art: CityArt) => art.factory() },
];

/** Bake each sector's panorama once, behind the dynamic graphics at depth 1. */
export class Skyline {
  private sector?: string;
  private images: Phaser.GameObjects.Image[] = [];

  /** Hold a reference to the scene that owns these temporary canvas textures. */
  constructor(private scene: Phaser.Scene) {}

  /** Position each layer from the absolute camera offset so backtracking is exact. */
  scroll(stage: StageSnapshot, cameraX: number): void {
    if (this.sector !== stage.name) {
      this.destroy();
      this.sector = stage.name;
      layers.forEach(({ speed, paint }, i) => {
        const width =
          viewport.width + Math.max(0, stage.width - viewport.width) * speed;
        const texture = this.scene.textures.createCanvas(
          "skyline-" + i,
          Math.ceil(width / pixelSize),
          viewport.height / pixelSize,
        );
        if (!texture) throw new Error("Unable to allocate scenery layer");
        paint(new CityArt(texture.context, stage.theme));
        texture.refresh();
        this.images.push(
          this.scene.add.image(0, 0, texture).setOrigin(0).setScale(pixelSize),
        );
      });
    }
    // Camera shake may briefly move beyond the stage bounds.
    const offset = Math.max(0, Math.min(cameraX, stage.width - viewport.width));
    layers.forEach(({ speed }, i) =>
      this.images[i]?.setX(-Math.round(offset * speed)),
    );
  }

  /** Release the global texture keys on sector transitions and scene shutdown. */
  destroy(): void {
    this.images.forEach((image, i) => {
      image.destroy();
      this.scene.textures.remove("skyline-" + i);
    });
    this.images = [];
    this.sector = undefined;
  }
}
