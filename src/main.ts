import Phaser from "phaser";
import { viewport } from "./config";
import { GameScene } from "./scenes/GameScene";

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: "main",
  ...viewport,
  backgroundColor: "#0b1120",
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: GameScene,
});
