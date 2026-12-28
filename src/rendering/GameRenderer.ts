import { FrameCanvas } from "./FrameCanvas";
import type Phaser from "phaser";
import { combineUnsubscribes, type EventLoop } from "../events/EventLoop";
import type {
  EnemySnapshot,
  Events,
  FxSnapshot,
  HudSnapshot,
  PlayerSnapshot,
  PowerUpSnapshot,
  ProjectileSnapshot,
  StageSnapshot,
} from "../events/types";
import { HudOverlay } from "./drawHud";
import { drawPowerUp, drawSarah, drawTerminator } from "./drawActors";
import { drawFx, drawProjectile } from "./drawEffects";
import { Skyline } from "./Skyline";
import { drawTiles } from "./drawWorld";

/** Subscribe to domain render snapshots and draw the full Phaser frame. */
export class GameRenderer {
  private stage?: StageSnapshot;
  private player?: PlayerSnapshot;
  private enemies: EnemySnapshot[] = [];
  private powerUps: PowerUpSnapshot[] = [];
  private projectiles: ProjectileSnapshot[] = [];
  private fx: FxSnapshot[] = [];
  private hud?: HudSnapshot;
  private reducedMotion = false;
  private shakeTicks = 0;

  /** Bind snapshot listeners to the loop and allocate graphics and HUD layers. */
  connect(loop: EventLoop<Events>, scene: Phaser.Scene) {
    const skyline = new Skyline(scene);
    const graphics = new FrameCanvas(scene);
    const hudOverlay = new HudOverlay(scene);
    const textPool: Phaser.GameObjects.Text[] = [];

    const unsubscribe = combineUnsubscribes([
      loop.on("snapshot:stage", ({ stage }) => {
        this.stage = stage;
      }),
      loop.on("snapshot:player", ({ player }) => {
        this.player = player;
      }),
      loop.on("snapshot:enemies", ({ enemies }) => {
        this.enemies = enemies;
      }),
      loop.on("snapshot:powerups", ({ powerUps }) => {
        this.powerUps = powerUps;
      }),
      loop.on("snapshot:projectiles", ({ projectiles }) => {
        this.projectiles = projectiles;
      }),
      loop.on("snapshot:fx", ({ fx }) => {
        this.fx = fx;
      }),
      loop.on("snapshot:hud", ({ hud }) => {
        this.hud = hud;
        this.renderFrame(scene, skyline, graphics, hudOverlay, textPool);
      }),
      loop.on("projectile:exploded", () => {
        if (!this.reducedMotion) this.shakeTicks = 12;
      }),
    ]);

    return () => {
      unsubscribe();
      skyline.destroy();
      graphics.destroy();
      hudOverlay.destroy();
      for (const label of textPool) label.destroy();
    };
  }

  /** Toggle camera shake effects according to reduced-motion preferences. */
  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (reduced) this.shakeTicks = 0;
  }

  /** Render background, tiles, entities, effects, floating labels, and HUD. */
  private renderFrame(
    scene: Phaser.Scene,
    skyline: Skyline,
    g: FrameCanvas,
    hudOverlay: HudOverlay,
    textPool: Phaser.GameObjects.Text[],
  ): void {
    const stage = this.stage;
    if (!stage) return;
    const shakeX = this.computeShakeOffset();
    const cameraX = stage.cameraX + shakeX;
    g.clear();
    skyline.scroll(stage, cameraX);
    drawTiles(g, { ...stage, cameraX });
    for (const item of this.powerUps) drawPowerUp(g, item, cameraX);
    for (const enemy of this.enemies) drawTerminator(g, enemy, cameraX);
    // The muzzle lifetime is measured in simulation ticks, independent of refresh rate.
    const muzzle = this.fx.find((item) => item.kind === "muzzle");
    const recoil =
      muzzle && !this.reducedMotion
        ? Math.round((4 * muzzle.life) / muzzle.maxLife)
        : 0;
    if (this.player)
      drawSarah(g, this.player, cameraX, recoil, this.reducedMotion);
    for (const proj of this.projectiles) drawProjectile(g, proj, cameraX);
    drawFx(g, this.fx, cameraX);
    this.syncFloatingText(scene, textPool, cameraX);
    if (this.hud) hudOverlay.render(g, this.hud);
  }

  /** Return subtle horizontal camera shake while active explosion shake ticks remain. */
  private computeShakeOffset(): number {
    if (this.reducedMotion || this.shakeTicks <= 0) return 0;
    this.shakeTicks -= 1;
    return this.shakeTicks % 2 === 0 ? 4 : -4;
  }

  /** Reuse Phaser Text objects to render floating pickup and score popups. */
  private syncFloatingText(
    scene: Phaser.Scene,
    pool: Phaser.GameObjects.Text[],
    cameraX: number,
  ): void {
    const labels = this.fx.filter((item) => item.kind === "text" && item.text);
    while (pool.length < labels.length) {
      pool.push(
        scene.add
          .text(0, 0, "", {
            fontFamily: "monospace",
            fontSize: "12px",
            fontStyle: "bold",
            stroke: "#020617",
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(15),
      );
    }
    for (let i = 0; i < pool.length; i++) {
      const node = pool[i];
      const item = labels[i];
      if (!node) continue;
      if (!item || !item.text) {
        node.setVisible(false);
        continue;
      }
      node
        .setVisible(true)
        .setText(item.text)
        .setPosition(Math.round(item.x - cameraX), Math.round(item.y))
        .setColor(`#${item.color.toString(16).padStart(6, "0")}`)
        .setAlpha(Math.max(0.15, item.life / item.maxLife));
    }
  }
}
