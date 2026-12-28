import type { FrameCanvas } from "./FrameCanvas";
import type Phaser from "phaser";
import { viewport } from "../config";
import type { HudSnapshot, WeaponType } from "../events/types";

import { firearms } from "./sprites";

const heart = ["items", 1] as const;
const emptyHeart = ["items", 2] as const;

const shieldActive = 0x38bdf8;
const shieldHighlight = 0xf0f9ff;
const shieldShade = 0x0284c7;
const shieldDepleted = 0x334155;
const shieldDepletedInner = 0x1e293b;

const weaponLabels: Record<WeaponType, string> = {
  pistol: "PISTOL",
  shotgun: "SHOTGUN",
  rocket: "ROCKET",
  laser: "LASER",
};

const weaponColors: Record<WeaponType, string> = {
  pistol: "#cbd5e1",
  shotgun: "#fbbf24",
  rocket: "#f87171",
  laser: "#22d3ee",
};

/** Manage compact top-bar HUD graphics and Phaser text labels. */
export class HudOverlay {
  private readonly leftText: Phaser.GameObjects.Text;
  private readonly centerText: Phaser.GameObjects.Text;
  private readonly rightText: Phaser.GameObjects.Text;
  private readonly weaponBadge: Phaser.GameObjects.Text;

  /** Allocate HUD text elements pinned cleanly across the top bar. */
  constructor(scene: Phaser.Scene) {
    const baseStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: "Menlo, Consolas, monospace",
      fontStyle: "bold",
      fontSize: "15px",
      color: "#e2e8f0",
    };
    this.leftText = scene.add.text(65, 14, "", baseStyle).setDepth(20);
    this.weaponBadge = scene.add
      .text(178, 14, "", { ...baseStyle, fontStyle: "bold" })
      .setDepth(20);
    this.centerText = scene.add
      .text(viewport.width / 2, 22, "", {
        ...baseStyle,
        fontStyle: "bold",
        color: "#f8fafc",
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.rightText = scene.add
      .text(viewport.width - 16, 14, "", { ...baseStyle, align: "right" })
      .setOrigin(1, 0)
      .setDepth(20);
  }

  /** Draw the translucent top bar and synchronize HUD text with the snapshot. */
  render(g: FrameCanvas, hud: HudSnapshot): void {
    const visible = hud.screen !== "title";
    for (const label of [
      this.leftText,
      this.centerText,
      this.rightText,
      this.weaponBadge,
    ])
      label.setVisible(visible);
    if (!visible) return;
    g.fillStyle(0x060b19, 0.92).fillRect(0, 0, viewport.width, 46);
    g.fillStyle(0x40526e).fillRect(0, 44, viewport.width, 2);
    const alive = hud.lives > 0;
    g.stamp(alive ? heart : emptyHeart, 12, 14);
    drawHudShield(g, 34, 14, alive && hud.shielded);
    g.fillStyle(0x40526e).fillRect(139, 12, 2, 20);
    g.stamp(firearms[hud.weapon], 151, 17);
    this.leftText.setText(`LIVES ${hud.lives}`);
    this.weaponBadge
      .setText(weaponLabels[hud.weapon])
      .setColor(weaponColors[hud.weapon]);
    this.centerText.setText(hud.stageName);
    this.rightText.setText(
      `KILLS ${hud.kills}   ${String(hud.score).padStart(7, "0")}`,
    );
  }

  /** Release HUD text objects on scene teardown. */
  destroy(): void {
    this.leftText.destroy();
    this.weaponBadge.destroy();
    this.centerText.destroy();
    this.rightText.destroy();
  }
}

/** Draw an 18×18 Energy Shield HUD badge (cyan when active, slate when depleted). */
function drawHudShield(
  g: FrameCanvas,
  x: number,
  y: number,
  active: boolean,
): void {
  g.fillStyle(active ? 0x090c1b : shieldDepleted)
    .fillRect(x + 1, y, 16, 10)
    .fillRect(x + 2, y + 10, 14, 3)
    .fillRect(x + 4, y + 13, 10, 3)
    .fillRect(x + 7, y + 16, 4, 2);
  // Keep scanline y + 6 (y = 20 on HUD) solid primary cyan across 14 px when active.
  g.fillStyle(active ? shieldActive : shieldDepletedInner)
    .fillRect(x + 2, y + 2, 14, 7)
    .fillRect(x + 3, y + 9, 12, 3)
    .fillRect(x + 5, y + 12, 8, 3);
  if (!active) return;
  g.fillStyle(shieldShade)
    .fillRect(x + 3, y + 9, 12, 3)
    .fillRect(x + 5, y + 12, 8, 3);
  g.fillStyle(shieldHighlight).fillRect(x + 4, y + 3, 4, 2);
}
