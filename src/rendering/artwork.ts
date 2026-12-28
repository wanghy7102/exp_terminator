import type Phaser from "phaser";

// Literal URLs let Vite resolve each image under both root and nested deployments.
export const shared = {
  player: new URL("../../assets/shared/player.png", import.meta.url).href,
  machines: new URL("../../assets/shared/machines.png", import.meta.url).href,
  weapons: new URL("../../assets/shared/weapons.png", import.meta.url).href,
  items: new URL("../../assets/shared/items.png", import.meta.url).href,
  tiles: new URL("../../assets/shared/tiles.png", import.meta.url).href,
};
export type Sheet = keyof typeof shared;
export const frameSize = 40;

const sectors = [
  {
    sky: new URL("../../assets/sectors/1/sector-1-sky.png", import.meta.url)
      .href,
    city: new URL("../../assets/sectors/1/sector-1-city.png", import.meta.url)
      .href,
    factory: new URL(
      "../../assets/sectors/1/sector-1-factory.png",
      import.meta.url,
    ).href,
    gate: new URL("../../assets/sectors/1/sector-1-gate.png", import.meta.url)
      .href,
  },
  {
    sky: new URL("../../assets/sectors/2/sector-2-sky.png", import.meta.url)
      .href,
    city: new URL("../../assets/sectors/2/sector-2-city.png", import.meta.url)
      .href,
    factory: new URL(
      "../../assets/sectors/2/sector-2-factory.png",
      import.meta.url,
    ).href,
    gate: new URL("../../assets/sectors/2/sector-2-gate.png", import.meta.url)
      .href,
  },
  {
    sky: new URL("../../assets/sectors/3/sector-3-sky.png", import.meta.url)
      .href,
    city: new URL("../../assets/sectors/3/sector-3-city.png", import.meta.url)
      .href,
    factory: new URL(
      "../../assets/sectors/3/sector-3-factory.png",
      import.meta.url,
    ).href,
    gate: new URL("../../assets/sectors/3/sector-3-gate.png", import.meta.url)
      .href,
  },
];

const urls = [shared, ...sectors].flatMap((group) => Object.values(group));

/** Phaser completes loading even when an individual file fails. */
export function artworkReady(scene: Phaser.Scene): boolean {
  return urls.every((url) => scene.textures.exists(url));
}

/** Use the resolved URL as the Phaser key so each image is loaded once. */
export function preloadArtwork(scene: Phaser.Scene): void {
  for (const url of urls) {
    if (!scene.textures.exists(url)) scene.load.image(url, url);
  }
}

/** Stage indices are zero-based, while asset folders start at one. */
export function sectorArt(index: number) {
  const art = sectors[index];
  if (!art) throw Error("Missing artwork for sector " + (index + 1));
  return art;
}
