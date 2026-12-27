import type Phaser from "phaser";
import { viewport } from "../config";
import type { HudSnapshot, WeaponType } from "../events/types";

const weaponLabels: Record<WeaponType, string> = {
  pistol: "PISTOL",
  shotgun: "SHOTGUN",
  rocket: "ROCKET LAUNCHER",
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
      fontFamily: "monospace",
      fontSize: "13px",
      color: "#e2e8f0",
    };
    this.leftText = scene.add.text(12, 8, "", baseStyle).setDepth(20);
    this.weaponBadge = scene.add
      .text(12, 26, "", { ...baseStyle, fontStyle: "bold" })
      .setDepth(20);
    this.centerText = scene.add
      .text(viewport.width / 2, 16, "", {
        ...baseStyle,
        fontStyle: "bold",
        color: "#f8fafc",
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.rightText = scene.add
      .text(viewport.width - 12, 10, "", { ...baseStyle, align: "right" })
      .setOrigin(1, 0)
      .setDepth(20);
  }

  /** Draw the translucent top bar and synchronize HUD text with the snapshot. */
  render(g: Phaser.GameObjects.Graphics, hud: HudSnapshot): void {
    g.fillStyle(0x020617, 0.78).fillRect(0, 0, viewport.width, 46);
    g.lineStyle(1, 0x334155).lineBetween(0, 46, viewport.width, 46);

    const strength = hud.playerSize === "big" ? "FULL" : "SMALL (MUSHROOM!)";
    const strengthColor = hud.playerSize === "big" ? "#4ade80" : "#fb923c";
    this.leftText.setText(`STRENGTH: ${strength}`).setColor(strengthColor);
    this.weaponBadge
      .setText(`WEAPON: ${weaponLabels[hud.weapon]}`)
      .setColor(weaponColors[hud.weapon]);
    this.centerText.setText(
      `SECTOR ${hud.stageIndex + 1}/${hud.totalStages}  ·  LIVES ${hud.lives}`,
    );
    this.rightText.setText(`SCORE ${hud.score}\nKILLS ${hud.kills}`);
  }

  /** Release HUD text objects on scene teardown. */
  destroy(): void {
    this.leftText.destroy();
    this.weaponBadge.destroy();
    this.centerText.destroy();
    this.rightText.destroy();
  }
}
