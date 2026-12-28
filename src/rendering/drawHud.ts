import type Phaser from "phaser";
import { viewport } from "../config";
import type { HudSnapshot, WeaponType } from "../events/types";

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
    this.leftText = scene.add.text(47, 14, "", baseStyle).setDepth(20);
    this.weaponBadge = scene.add
      .text(140, 14, "", { ...baseStyle, fontStyle: "bold" })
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
  render(g: Phaser.GameObjects.Graphics, hud: HudSnapshot): void {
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
    const full = hud.playerSize === "big";
    // Each pip represents a hit remaining before respawn.
    for (let i = 0; i < 2; i++) {
      g.fillStyle(i === 0 || full ? 0xff563d : 0x41465a).fillRect(
        16 + i * 13,
        13,
        10,
        18,
      );
      g.fillStyle(0xffffff, 0.4).fillRect(16 + i * 13, 13, 10, 3);
    }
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
