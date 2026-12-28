import { describe, expect, it } from "vitest";
import {
  droneBoltConfig,
  enemyConfigs,
  physics,
  playerSize,
  runRules,
  tileSize,
  ticksPerSecond,
  weapons,
} from "../../src/config";
import type { SoundCue, TileKind } from "../../src/events/types";
import { buildStage, getStageCount } from "../../src/utils/stages";
import {
  findClickedWidgetButton,
  findLadderTopRow,
  findOverlappingSolidTile,
  isDroneSpanSupported,
} from "../../src/utils/tilePhysics";

import { campaign } from "../helpers/campaign";
import { createHarness, idle } from "../helpers/harness";

describe("exp-terminator stage blueprints", () => {
  it("excludes legacy brick and crate tiles and places floating shield and weapon icons", () => {
    for (let i = 0; i < getStageCount(); i++) {
      const stage = buildStage(i);
      let hasLadder = false;
      for (const row of stage.grid) {
        expect(row.length).toBe(stage.cols);
        for (const tile of row) {
          expect(["empty", "ground", "steel", "ladder", "goal"]).toContain(
            tile,
          );
          if (tile === "ladder") hasLadder = true;
        }
      }
      expect(hasLadder, `Stage ${i} should include ladders`).toBe(true);
      expect(stage.lifts?.length ?? 0).toBeGreaterThan(0);
      for (const lift of stage.lifts ?? []) {
        const up = stage.buttons?.some(
          (b) => b.platformId === lift.id && b.action === "lift-up",
        );
        const down = stage.buttons?.some(
          (b) => b.platformId === lift.id && b.action === "lift-down",
        );
        expect(up && down, `Stage ${i} lift ${lift.id} paired buttons`).toBe(
          true,
        );
      }
      expect(stage.powerUps.some((p) => p.kind === "shield")).toBe(true);
      expect(stage.powerUps.some((p) => p.kind !== "shield")).toBe(true);
      for (const spawn of stage.enemies) {
        if (spawn.kind !== "drone") continue;
        const cfg = enemyConfigs.drone;
        const x = spawn.col * tileSize + (tileSize - cfg.width) / 2;
        const y =
          spawn.row * tileSize + Math.round((tileSize - cfg.height) / 2);
        const bottomRow = Math.floor((y + cfg.height) / tileSize);
        expect(
          findOverlappingSolidTile(stage.grid, {
            x,
            y,
            width: cfg.width,
            height: cfg.height,
          }),
          `Stage ${i} drone at (${spawn.col}, ${spawn.row})`,
        ).toBeNull();
        expect(
          isDroneSpanSupported(stage.grid, x, cfg.width, bottomRow),
          `Stage ${i} drone support at (${spawn.col}, ${spawn.row})`,
        ).toBe(true);
      }
    }
  });
});

describe("Direct-click interactive widgets & moving lift platforms", () => {
  function loadLiftStage(
    h: ReturnType<typeof createHarness>,
    ceilingCol?: number,
    ceilingRow?: number,
  ) {
    const cols = 16;
    const rows = 15;
    const grid: TileKind[][] = Array.from({ length: rows }, () =>
      Array<TileKind>(cols).fill("empty"),
    );
    for (let col = 0; col < cols; col++) {
      grid[13]![col] = "ground";
      grid[14]![col] = "ground";
    }
    if (ceilingCol !== undefined && ceilingRow !== undefined) {
      grid[ceilingRow]![ceilingCol] = "steel";
      grid[ceilingRow]![ceilingCol + 1] = "steel";
    }
    h.loop.emit({
      type: "game:stageLoaded",
      preserveLoadout: false,
      stage: {
        index: 0,
        name: "LIFT TEST",
        cols,
        rows,
        grid,
        playerStart: { x: tileSize * 5, feetY: tileSize * 11 },
        goalRect: { x: tileSize * 14, y: tileSize * 11, width: 32, height: 64 },
        enemies: [{ kind: "drone", col: 5, row: 5, patrolDir: 1 }],
        powerUps: [],
        lifts: [
          {
            id: "test-lift",
            col: 5,
            widthCols: 2,
            startRow: 11,
            minRow: 8,
            maxRow: 12,
          },
        ],
        buttons: [
          {
            id: "btn-up",
            platformId: "test-lift",
            action: "lift-up",
            col: 3,
            row: 8,
          },
          {
            id: "btn-down",
            platformId: "test-lift",
            action: "lift-down",
            col: 3,
            row: 9,
          },
        ],
      },
    });
    h.step(1);
  }

  it("raises and lowers lifts via widget:activate, carries Sarah smoothly, and silences liftMove when stopped", () => {
    const h = createHarness();
    const cues: SoundCue[] = [];
    h.loop.on("sound:play", ({ cue }) => cues.push(cue));
    try {
      loadLiftStage(h);
      expect(h.stage.lifts[0]?.y).toBe(tileSize * 11);
      expect(h.player.grounded).toBe(true);

      h.loop.emit({ type: "widget:activate", buttonId: "btn-up" });
      for (let t = 0; t < 55; t++) {
        h.step(1);
        const lift = h.stage.lifts[0];
        if (!lift) throw new Error("Missing lift");
        expect(h.player.y + h.player.height).toBeCloseTo(lift.y, 1);
      }
      expect(h.stage.lifts[0]?.y).toBe(tileSize * 8);
      expect(cues).toContain("widgetClick");
      expect(cues).toContain("liftMove");

      // Once stopped at minY, no more liftMove cues fire.
      const countAtStop = cues.filter((c) => c === "liftMove").length;
      h.step(40);
      expect(cues.filter((c) => c === "liftMove").length).toBe(countAtStop);

      // Lower back to maxY carrying Sarah downward cleanly.
      h.loop.emit({ type: "widget:activate", buttonId: "btn-down" });
      h.step(80);
      expect(h.stage.lifts[0]?.y).toBe(tileSize * 12);
      expect(h.player.y + h.player.height).toBeCloseTo(tileSize * 12, 1);
    } finally {
      h.dispose();
    }
  });

  it("halts a rising lift safely before crushing Sarah against a solid ceiling", () => {
    const h = createHarness();
    try {
      loadLiftStage(h, 5, 8);
      h.loop.emit({ type: "widget:activate", buttonId: "btn-up" });
      h.step(80);
      expect(h.player.shielded).toBe(true);
      expect(h.player.y).toBeGreaterThanOrEqual(tileSize * 9);
      expect(h.stage.lifts[0]?.moving).toBe(false);
    } finally {
      h.dispose();
    }
  });

  it("ignores widget:activate while paused and rejects off-screen buttons in hit-testing", () => {
    const h = createHarness();
    try {
      loadLiftStage(h);
      const startY = h.stage.lifts[0]?.y;
      h.loop.emit({ type: "game:pause" });
      h.loop.emit({ type: "widget:activate", buttonId: "btn-up" });
      h.step(10);
      expect(h.stage.lifts[0]?.y).toBe(startY);

      const btns = h.stage.buttons;
      const btn = btns[0]!;
      expect(
        findClickedWidgetButton(btns, 0, btn.x + 10, btn.y + 10, false),
      ).toBe("btn-up");
      // Coarse pointer expands hit slop to 44×44 (+6 px each side around 32×32).
      expect(
        findClickedWidgetButton(btns, 0, btn.x - 4, btn.y + 10, false),
      ).toBeNull();
      expect(
        findClickedWidgetButton(btns, 0, btn.x - 4, btn.y + 10, true),
      ).toBe("btn-up");
      // Coarse pointer resolves adjacent buttons by nearest center (btn-down wins on its own face).
      const btnDown = btns[1]!;
      expect(
        findClickedWidgetButton(btns, 0, btnDown.x + 16, btnDown.y + 2, true),
      ).toBe("btn-down");
      // Button outside camera viewport is ignored.
      expect(
        findClickedWidgetButton(btns, 400, btn.x + 10, btn.y + 10, true),
      ).toBeNull();
    } finally {
      h.dispose();
    }
  });

  it("halts a descending lift safely above Sarah standing on solid ground", () => {
    const h = createHarness();
    try {
      const cols = 16;
      const rows = 15;
      const grid: TileKind[][] = Array.from({ length: rows }, () =>
        Array<TileKind>(cols).fill("empty"),
      );
      for (let col = 0; col < cols; col++) {
        grid[13]![col] = "ground";
        grid[14]![col] = "ground";
      }
      h.loop.emit({
        type: "game:stageLoaded",
        preserveLoadout: false,
        stage: {
          index: 0,
          name: "LIFT CRUSH DOWN",
          cols,
          rows,
          grid,
          playerStart: { x: tileSize * 5, feetY: tileSize * 13 },
          goalRect: {
            x: tileSize * 14,
            y: tileSize * 11,
            width: 32,
            height: 64,
          },
          enemies: [],
          powerUps: [],
          lifts: [
            {
              id: "down-lift",
              col: 5,
              widthCols: 2,
              startRow: 9,
              minRow: 8,
              maxRow: 12,
            },
          ],
          buttons: [
            {
              id: "btn-down",
              platformId: "down-lift",
              action: "lift-down",
              col: 3,
              row: 9,
            },
          ],
        },
      });
      h.step(1);
      h.loop.emit({ type: "widget:activate", buttonId: "btn-down" });
      h.step(80);
      expect(h.player.shielded).toBe(true);
      expect(h.stage.lifts[0]?.moving).toBe(false);
      expect(
        (h.stage.lifts[0]?.y ?? 0) + (h.stage.lifts[0]?.height ?? 0),
      ).toBeLessThanOrEqual(h.player.y + 2);
    } finally {
      h.dispose();
    }
  });

  it("stops downward Drone bolts on a solid lift platform", () => {
    const h = createHarness();
    let sawEnemyBolt = false;
    h.loop.on("projectile:spawn", ({ owner, weapon }) => {
      if (owner === "enemy" && weapon === "droneBolt") sawEnemyBolt = true;
    });
    try {
      const cols = 16;
      const rows = 15;
      const grid: TileKind[][] = Array.from({ length: rows }, () =>
        Array<TileKind>(cols).fill("empty"),
      );
      for (let col = 0; col < cols; col++) {
        grid[13]![col] = "ground";
        grid[14]![col] = "ground";
      }
      h.loop.emit({
        type: "game:stageLoaded",
        preserveLoadout: false,
        stage: {
          index: 0,
          name: "LIFT COVER",
          cols,
          rows,
          grid,
          playerStart: { x: tileSize * 5, feetY: tileSize * 13 },
          goalRect: {
            x: tileSize * 14,
            y: tileSize * 11,
            width: 32,
            height: 64,
          },
          enemies: [{ kind: "drone", col: 5, row: 6, patrolDir: 1 }],
          powerUps: [],
          lifts: [
            {
              id: "cover-lift",
              col: 4,
              widthCols: 4,
              startRow: 10,
              minRow: 9,
              maxRow: 11,
            },
          ],
          buttons: [],
        },
      });
      h.step(droneBoltConfig.initialFireDelayTicks + 45);
      expect(sawEnemyBolt).toBe(true);
      expect(h.player.shielded).toBe(true);
    } finally {
      h.dispose();
    }
  });
});

describe("Climbable ladders & vertical controls", () => {
  function loadLadderStage(h: ReturnType<typeof createHarness>) {
    const cols = 12;
    const rows = 15;
    const grid: TileKind[][] = Array.from({ length: rows }, () =>
      Array<TileKind>(cols).fill("empty"),
    );
    for (let col = 0; col < cols; col++) {
      grid[13]![col] = "ground";
      grid[14]![col] = "ground";
    }
    grid[10]![5] = "ladder";
    grid[11]![5] = "ladder";
    grid[12]![5] = "ladder";
    grid[10]![6] = "steel";
    grid[10]![7] = "steel";
    h.loop.emit({
      type: "game:stageLoaded",
      preserveLoadout: false,
      stage: {
        index: 0,
        name: "LADDER TEST",
        cols,
        rows,
        grid,
        playerStart: { x: tileSize * 2, feetY: tileSize * 13 },
        goalRect: { x: tileSize * 10, y: tileSize * 11, width: 32, height: 64 },
        enemies: [],
        powerUps: [],
      },
    });
    h.step(1);
  }

  it("uses W/Up to jump off ladders, climb on ladders, fire horizontally, land on top lip, and descend on Down", () => {
    const h = createHarness();
    try {
      loadLadderStage(h);
      const groundY = h.player.y;
      // Off a ladder -> upPressed jumps normally.
      h.step(1, { ...idle, moveY: -1, upPressed: true, upHeld: true });
      expect(h.player.y).toBeLessThan(groundY);
      expect(h.player.climbing).toBe(false);
      h.step(40);

      // Walk onto ladder column 5 and grab upward.
      const ladderX = tileSize * 5 + (tileSize - playerSize.width) / 2;
      while (h.player.x + playerSize.width / 2 < tileSize * 5.5 - 2) {
        h.step(1, { ...idle, moveX: 1 });
      }
      h.step(1, { ...idle, moveY: -1, upPressed: true, upHeld: true });
      expect(h.player.climbing).toBe(true);
      expect(h.player.x).toBe(ladderX);

      // Fire horizontally while clinging without detaching.
      h.step(1, { ...idle, firePressed: true, fireHeld: true });
      expect(h.player.climbing).toBe(true);
      expect(h.projectiles.some((p) => p.owner === "player")).toBe(true);

      // Climb to the top of the ladder -> snaps feet cleanly onto row 10 lip.
      h.step(45, { ...idle, moveY: -1, upHeld: true });
      expect(h.player.climbing).toBe(false);
      expect(h.player.grounded).toBe(true);
      expect(h.player.y + h.player.height).toBe(tileSize * 10);

      // Press Down while standing on the one-way top lip -> descends back into the shaft.
      h.step(2, { ...idle, moveY: 1 });
      expect(h.player.climbing).toBe(true);
      expect(h.player.y + h.player.height).toBeGreaterThan(tileSize * 10);
    } finally {
      h.dispose();
    }
  });

  it("detaches cleanly on Space jump-off, walking off column, or taking damage", () => {
    const h = createHarness();
    try {
      loadLadderStage(h);
      while (h.player.x + playerSize.width / 2 < tileSize * 5.5 - 2) {
        h.step(1, { ...idle, moveX: 1 });
      }
      h.step(4, { ...idle, moveY: -1, upHeld: true });
      expect(h.player.climbing).toBe(true);

      // Space always jumps off a ladder even while holding Up (re-grab cooldown prevents instant snap-back).
      const climbY = h.player.y;
      h.step(1, {
        ...idle,
        moveY: -1,
        upHeld: true,
        jumpPressed: true,
        jumpHeld: true,
      });
      h.step(1, { ...idle, moveY: -1, upHeld: true, jumpHeld: true });
      expect(h.player.climbing).toBe(false);
      expect(h.player.y).toBeLessThan(climbY);

      // Walk horizontally off the ladder column -> detaches cleanly.
      h.step(45);
      h.step(5, { ...idle, moveY: -1, upHeld: true });
      expect(h.player.climbing).toBe(true);
      h.step(12, { ...idle, moveX: -1 });
      expect(h.player.climbing).toBe(false);

      // Re-attach and take damage -> detaches into knockback.
      h.step(12, { ...idle, moveX: 1 });
      h.step(5, { ...idle, moveY: -1, upHeld: true });
      expect(h.player.climbing).toBe(true);
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x + 20 });
      h.step(1);
      expect(h.player.climbing).toBe(false);
      expect(h.player.shielded).toBe(false);
    } finally {
      h.dispose();
    }
  });

  it("lands cleanly on a one-way top lip and steps down at normal single-tick speed", () => {
    const h = createHarness();
    try {
      loadLadderStage(h);
      while (h.player.x + playerSize.width / 2 < tileSize * 5.5 - 2) {
        h.step(1, { ...idle, moveX: 1 });
      }
      // Climb to top lip.
      h.step(45, { ...idle, moveY: -1, upHeld: true });
      expect(h.player.grounded).toBe(true);
      expect(h.player.y + h.player.height).toBe(tileSize * 10);

      // First Down tick descends exactly one ladderClimbDownSpeed step (no double step).
      const topY = h.player.y;
      h.step(1, { ...idle, moveY: 1 });
      expect(h.player.climbing).toBe(true);
      expect(h.player.y).toBeCloseTo(topY + physics.ladderClimbDownSpeed, 2);
    } finally {
      h.dispose();
    }
  });

  it("returns null safely from findLadderTopRow when scanning past empty rows", () => {
    const grid: TileKind[][] = Array.from({ length: 6 }, () =>
      Array<TileKind>(4).fill("empty"),
    );
    expect(findLadderTopRow(grid, 1, 3)).toBeNull();
  });
});

describe("Stomp combat, melee-only Terminators, and hovering Drones", () => {
  it("keeps Terminators melee-only with zero enemy projectiles emitted", () => {
    const h = createHarness();
    try {
      const target = h.enemies.find((e) => e.kind === "heavy");
      if (!target) throw new Error("Expected a heavy Terminator");
      const stop = h.loop.on("collisions:collect", () => {
        h.loop.emit({
          type: "hitbox:player",
          hitbox: {
            rect: {
              x: target.x - 100,
              y: target.y,
              width: playerSize.width,
              height: playerSize.height,
            },
            shielded: true,
            invulnerable: true,
            dead: false,
            vy: 0,
            prevBottom: target.y + playerSize.height,
          },
        });
      });
      h.step(200);
      stop();
      expect(h.projectiles.filter((p) => p.owner === "enemy")).toHaveLength(0);
    } finally {
      h.dispose();
    }
  });

  it("kills a trooper in 1 stomp with upward bounce and awards full score", () => {
    const h = createHarness();
    const cues: SoundCue[] = [];
    h.loop.on("sound:play", ({ cue }) => cues.push(cue));
    try {
      const target = h.enemies.find((e) => e.kind === "trooper");
      if (!target) throw new Error("Expected a trooper");
      const stop = h.loop.on("collisions:collect", () => {
        h.loop.emit({
          type: "hitbox:player",
          hitbox: {
            rect: {
              x: target.x,
              y: target.y - playerSize.height + 6,
              width: playerSize.width,
              height: playerSize.height,
            },
            shielded: true,
            invulnerable: false,
            dead: false,
            vy: 4,
            prevBottom: target.y + 2,
          },
        });
      });
      const yBeforeBounce = h.player.y;
      h.step(1);
      stop();
      expect(h.hud.kills).toBe(1);
      expect(h.hud.score).toBe(enemyConfigs.trooper.score);
      expect(h.player.shielded).toBe(true);
      expect(cues).toContain("stomp");
      // Next tick with jumpHeld: false must preserve the full stompBounceVy (no jump-cut damping).
      h.step(1, idle);
      expect(h.player.y).toBeCloseTo(
        yBeforeBounce + physics.stompBounceVy + physics.gravity,
        1,
      );
    } finally {
      h.dispose();
    }
  });

  it("skips stomp and contact when a Drone bolt hits Sarah on the same tick", () => {
    const h = createHarness();
    const cues: SoundCue[] = [];
    h.loop.on("sound:play", ({ cue }) => cues.push(cue));
    try {
      const target = h.enemies.find((e) => e.kind === "trooper");
      if (!target) throw new Error("Expected a trooper");
      const stop = h.loop.on("collisions:collect", () => {
        h.loop.emit({
          type: "hitbox:player",
          hitbox: {
            rect: {
              x: target.x,
              y: target.y - playerSize.height + 6,
              width: playerSize.width,
              height: playerSize.height,
            },
            shielded: true,
            invulnerable: false,
            dead: false,
            vy: 4,
            prevBottom: target.y + 2,
          },
        });
        h.loop.emit({
          type: "hitbox:projectiles",
          hitboxes: [
            {
              id: 99,
              owner: "enemy",
              weapon: "droneBolt",
              rect: {
                x: target.x + 2,
                y: target.y - playerSize.height + 8,
                width: droneBoltConfig.width,
                height: droneBoltConfig.height,
              },
              damage: 1,
              splashRadius: 0,
              pierce: false,
              hitEnemyIds: new Set(),
            },
          ],
        });
      });
      h.step(1);
      stop();
      expect(h.player.shielded).toBe(false);
      expect(h.hud.kills).toBe(0);
      expect(cues).not.toContain("stomp");
    } finally {
      h.dispose();
    }
  });

  it("does not fire Drone bolts when Sarah is above or beyond horizontal trigger range", () => {
    const h = createHarness();
    try {
      const cols = 20;
      const rows = 15;
      const grid: TileKind[][] = Array.from({ length: rows }, () =>
        Array<TileKind>(cols).fill("empty"),
      );
      for (let col = 0; col < cols; col++) {
        grid[13]![col] = "ground";
        grid[14]![col] = "ground";
      }
      h.loop.emit({
        type: "game:stageLoaded",
        preserveLoadout: false,
        stage: {
          index: 0,
          name: "DRONE RANGE",
          cols,
          rows,
          grid,
          playerStart: { x: tileSize * 1, feetY: tileSize * 13 },
          goalRect: {
            x: tileSize * 18,
            y: tileSize * 11,
            width: 32,
            height: 64,
          },
          enemies: [{ kind: "drone", col: 10, row: 6, patrolDir: 1 }],
          powerUps: [],
        },
      });
      // Sarah is at col 1 (> 220 px away from col 10).
      h.step(droneBoltConfig.initialFireDelayTicks + 10);
      expect(h.projectiles.filter((p) => p.owner === "enemy")).toHaveLength(0);

      // Sarah positioned directly above the Drone (never fires upward).
      const drone = h.enemies[0];
      if (!drone) throw new Error("Expected drone");
      const stop = h.loop.on("collisions:collect", () => {
        h.loop.emit({
          type: "hitbox:player",
          hitbox: {
            rect: {
              x: drone.x,
              y: drone.y - 60,
              width: playerSize.width,
              height: playerSize.height,
            },
            shielded: true,
            invulnerable: false,
            dead: false,
            vy: 0,
            prevBottom: drone.y - 14,
          },
        });
      });
      h.step(droneBoltConfig.fireCooldownTicks + 5);
      stop();
      expect(h.projectiles.filter((p) => p.owner === "enemy")).toHaveLength(0);
    } finally {
      h.dispose();
    }
  });

  it("requires 2 stomps to destroy a heavy Terminator without hurting Sarah", () => {
    const h = createHarness();
    try {
      const target = h.enemies.find((e) => e.kind === "heavy");
      if (!target) throw new Error("Expected a heavy Terminator");
      const stompHeavy = () => {
        const current = h.enemies.find((e) => e.id === target.id);
        if (!current) throw new Error("Expected heavy to remain alive");
        const stop = h.loop.on("collisions:collect", () => {
          h.loop.emit({
            type: "hitbox:player",
            hitbox: {
              rect: {
                x: current.x,
                y: current.y - playerSize.height + 6,
                width: playerSize.width,
                height: playerSize.height,
              },
              shielded: true,
              invulnerable: false,
              dead: false,
              vy: 4,
              prevBottom: current.y + 2,
            },
          });
        });
        h.step(1);
        stop();
      };
      stompHeavy();
      expect(h.enemies.find((e) => e.id === target.id)?.hp).toBe(
        enemyConfigs.heavy.hp - physics.stompDamage,
      );
      expect(h.player.shielded).toBe(true);
      expect(h.hud.kills).toBe(0);

      stompHeavy();
      expect(h.enemies.find((e) => e.id === target.id)).toBeUndefined();
      expect(h.hud.kills).toBe(1);
      expect(h.hud.score).toBe(enemyConfigs.heavy.score);
      expect(h.player.shielded).toBe(true);
    } finally {
      h.dispose();
    }
  });

  it("treats lateral or rising contact as damage rather than a stomp", () => {
    const h = createHarness();
    try {
      const target = h.enemies[0];
      if (!target) throw new Error("Expected an enemy");
      const stop = h.loop.on("collisions:collect", () => {
        h.loop.emit({
          type: "hitbox:player",
          hitbox: {
            rect: target,
            shielded: true,
            invulnerable: false,
            dead: false,
            vy: -2,
            prevBottom: target.y + target.height,
          },
        });
      });
      h.step(1);
      stop();
      expect(h.player.shielded).toBe(false);
      expect(h.hud.kills).toBe(0);
    } finally {
      h.dispose();
    }
  });

  it("hovers Drones strictly over solid ground, fires downward bolts stopped by steel cover, and dies to 1 stomp", () => {
    const h = createHarness();
    const cues: SoundCue[] = [];
    h.loop.on("sound:play", ({ cue }) => cues.push(cue));
    try {
      // Build a minimal stage with a 1-tile solid column and a steel cover shelf beneath a Drone.
      const cols = 12;
      const rows = 15;
      const grid: TileKind[][] = Array.from({ length: rows }, () =>
        Array<TileKind>(cols).fill("empty"),
      );
      grid[10]![5] = "steel";
      grid[13]![5] = "ground";
      grid[14]![5] = "ground";
      h.loop.emit({
        type: "game:stageLoaded",
        preserveLoadout: false,
        stage: {
          index: 0,
          name: "DRONE TEST",
          cols,
          rows,
          grid,
          playerStart: { x: tileSize * 5, feetY: tileSize * 13 },
          goalRect: {
            x: tileSize * 10,
            y: tileSize * 11,
            width: 32,
            height: 64,
          },
          enemies: [{ kind: "drone", col: 5, row: 6, patrolDir: 1 }],
          powerUps: [],
        },
      });
      h.step(1);
      expect(h.enemies[0]).toBeDefined();

      // Drone stays strictly inside the single supported column [160, 192] and fires downward.
      h.step(droneBoltConfig.initialFireDelayTicks + 4);
      const movedDrone = h.enemies[0];
      if (!movedDrone) throw new Error("Expected drone alive");
      expect(movedDrone.x).toBeGreaterThanOrEqual(tileSize * 5);
      expect(movedDrone.x + movedDrone.width).toBeLessThanOrEqual(tileSize * 6);
      expect(cues).toContain("droneFire");
      expect(
        h.projectiles.some(
          (p) => p.owner === "enemy" && p.vy > 0 && p.vx === 0,
        ),
      ).toBe(true);

      // Steel cover at row 10 stops the downward bolt before it reaches Sarah at row 13.
      h.step(40);
      expect(h.player.shielded).toBe(true);

      // Stomp the Drone from above -> 1-hit kill for +300 score.
      const stop = h.loop.on("collisions:collect", () => {
        h.loop.emit({
          type: "hitbox:player",
          hitbox: {
            rect: {
              x: movedDrone.x,
              y: movedDrone.y - playerSize.height + 6,
              width: playerSize.width,
              height: playerSize.height,
            },
            shielded: true,
            invulnerable: false,
            dead: false,
            vy: 4,
            prevBottom: movedDrone.y + 2,
          },
        });
      });
      h.step(1);
      stop();
      expect(h.hud.kills).toBe(1);
      expect(h.hud.score).toBe(enemyConfigs.drone.score);
    } finally {
      h.dispose();
    }
  });
});

describe("Single-size Sarah Connor Energy Shield & icon pickups", () => {
  it("breaks Shield without resizing, restores Shield or awards +500, and respawns shielded", () => {
    const h = createHarness();
    const cues: SoundCue[] = [];
    h.loop.on("sound:play", ({ cue }) => cues.push(cue));
    try {
      h.step(20);
      expect(h.player.shielded).toBe(true);
      expect(h.hud.shielded).toBe(true);
      expect(h.player.height).toBe(playerSize.height);
      const feetBeforeHit = Math.round(h.player.y + h.player.height);

      // Hit shielded Sarah -> breaks Shield with invulnerability and unchanged hitbox size
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x + 20 });
      h.step(1);
      expect(h.player.shielded).toBe(false);
      expect(h.hud.shielded).toBe(false);
      expect(h.player.height).toBe(playerSize.height);
      expect(h.player.invulnTicks).toBeGreaterThan(0);
      expect(cues).toContain("shieldBreak");

      // Hit again during invulnerability -> ignored
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x + 20 });
      h.step(1);
      expect(h.hud.lives).toBe(runRules.initialLives);

      // Let Sarah land and wait out invulnerability
      h.step(95);
      expect(Math.round(h.player.y + h.player.height)).toBe(feetBeforeHit);

      // Collect shield icon -> restores Shield with zero bonus score
      const scoreBeforeRestore = h.hud.score;
      h.loop.emit({
        type: "powerup:spawn",
        kind: "shield",
        x: h.player.x,
        y: h.player.y,
      });
      h.step(2);
      expect(h.player.shielded).toBe(true);
      expect(h.hud.shielded).toBe(true);
      expect(h.hud.score).toBe(scoreBeforeRestore);
      expect(cues).toContain("shieldPickup");

      // Collecting another shield icon while already shielded awards bonus score
      h.loop.emit({
        type: "powerup:spawn",
        kind: "shield",
        x: h.player.x,
        y: h.player.y,
      });
      h.step(2);
      expect(h.hud.score).toBe(scoreBeforeRestore + runRules.shieldBonusScore);

      // Exhaust shield, then take an unshielded hit -> costs 1 life and respawns shielded
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x + 20 });
      h.step(physics.invulnerableTicks + 2);
      expect(h.player.shielded).toBe(false);
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x + 20 });
      h.step(1);
      expect(h.hud.lives).toBe(runRules.initialLives - 1);
      expect(h.player.shielded).toBe(true);
      expect(h.player.invulnTicks).toBeGreaterThan(0);

      // Exhaust remaining lives -> gameover
      for (let i = 0; i < runRules.initialLives - 1; i++) {
        h.loop.emit({ type: "player:died" });
        h.step(1);
      }
      expect(h.hud.screen).toBe("gameover");
      expect(h.hud.lives).toBe(0);

      // Restart restores initial state
      h.loop.emit({ type: "game:restart" });
      h.step(2);
      expect(h.hud.screen).toBe("playing");
      expect(h.hud.lives).toBe(runRules.initialLives);
      expect(h.hud.score).toBe(0);
      expect(h.player.shielded).toBe(true);
      expect(h.hud.shielded).toBe(true);
    } finally {
      h.dispose();
    }
  });

  it("awards shield bonus when two shield icons are collected on the same tick while unshielded", () => {
    const h = createHarness();
    try {
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x + 20 });
      h.step(physics.invulnerableTicks + 2);
      expect(h.player.shielded).toBe(false);
      const scoreBefore = h.hud.score;
      h.loop.emit({
        type: "powerup:spawn",
        kind: "shield",
        x: h.player.x,
        y: h.player.y,
      });
      h.loop.emit({
        type: "powerup:spawn",
        kind: "shield",
        x: h.player.x,
        y: h.player.y,
      });
      h.step(1);
      expect(h.player.shielded).toBe(true);
      expect(h.hud.shielded).toBe(true);
      expect(h.hud.score).toBe(scoreBefore + runRules.shieldBonusScore);
    } finally {
      h.dispose();
    }
  });

  it("bypasses an active Shield when Sarah falls into a pit", () => {
    const h = createHarness();
    try {
      expect(h.player.shielded).toBe(true);
      const run = { ...idle, moveX: 1 as const };
      for (let i = 0; i < 6 * ticksPerSecond; i++) {
        h.step(1, run);
        if (h.hud.lives < runRules.initialLives) break;
      }
      expect(h.hud.lives).toBe(runRules.initialLives - 1);
      expect(h.player.shielded).toBe(true);
    } finally {
      h.dispose();
    }
  });

  it("restores Shield on sector advance while preserving the equipped weapon", () => {
    const h = createHarness();
    try {
      h.loop.emit({
        type: "powerup:spawn",
        kind: "shotgun",
        x: h.player.x,
        y: h.player.y,
      });
      h.step(2);
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x + 20 });
      h.step(2);
      expect(h.player.weapon).toBe("shotgun");
      expect(h.player.shielded).toBe(false);

      h.loop.emit({ type: "player:reachedGoal" });
      h.step(runRules.stageClearDelayTicks + 2);
      expect(h.hud.stageIndex).toBe(1);
      expect(h.player.weapon).toBe("shotgun");
      expect(h.player.shielded).toBe(true);
      expect(h.hud.shielded).toBe(true);
    } finally {
      h.dispose();
    }
  });
});

describe("Weapons: Shotgun, Rocket Launcher, and Laser", () => {
  it("shotgun fires 3 spread pellets on trigger", () => {
    const h = createHarness();
    try {
      h.loop.emit({
        type: "powerup:spawn",
        kind: "shotgun",
        x: h.player.x,
        y: h.player.y,
      });
      h.step(2);
      expect(h.player.weapon).toBe("shotgun");
      h.step(1, { ...idle, firePressed: true, fireHeld: true });
      const shots = h.projectiles.filter((p) => p.weapon === "shotgun");
      expect(shots.length).toBe(weapons.shotgun.pellets);
      expect(new Set(shots.map((p) => p.vy)).size).toBe(3);
    } finally {
      h.dispose();
    }
  });

  it("rocket launcher damages multiple nearby Terminators via splash explosion", () => {
    const h = createHarness();
    try {
      const target = h.enemies[0];
      if (!target) throw new Error("Expected at least one enemy");
      const killsBefore = h.hud.kills;
      h.loop.emit({
        type: "projectile:exploded",
        x: target.x + target.width / 2,
        y: target.y + target.height / 2,
        radius: weapons.rocket.splashRadius,
        damage: weapons.rocket.damage,
      });
      h.step(1);
      expect(h.hud.kills).toBeGreaterThanOrEqual(killsBefore + 1);
      expect(h.hud.score).toBeGreaterThan(0);
    } finally {
      h.dispose();
    }
  });

  it("laser pierces multiple lined-up Terminators in a single shot", () => {
    const h = createHarness();
    try {
      h.loop.emit({
        type: "powerup:spawn",
        kind: "laser",
        x: h.player.x,
        y: h.player.y,
      });
      h.step(2);
      expect(h.player.weapon).toBe("laser");

      const first = h.enemies[0];
      if (!first) throw new Error("Expected enemies");
      // Spawn a piercing laser aligned with the enemy row and verify it stays alive after hitting
      h.loop.emit({
        type: "projectile:spawn",
        owner: "player",
        weapon: "laser",
        x: first.x - 10,
        y: first.y + 16,
        vx: weapons.laser.speed,
        vy: 0,
        width: weapons.laser.width,
        height: weapons.laser.height,
        damage: weapons.laser.damage,
        maxDistance: weapons.laser.maxDistance,
        accel: 0,
        maxSpeed: weapons.laser.maxSpeed,
        splashRadius: 0,
        pierce: true,
      });
      h.step(2);
      expect(h.hud.kills).toBeGreaterThanOrEqual(1);
      expect(h.projectiles.some((p) => p.weapon === "laser")).toBe(true);
    } finally {
      h.dispose();
    }
  });

  it("advances across all 3 sectors to victory", () => {
    const h = createHarness();
    try {
      for (let stageIdx = 0; stageIdx < getStageCount(); stageIdx++) {
        expect(h.hud.stageIndex).toBe(stageIdx);
        h.loop.emit({ type: "player:reachedGoal" });
        h.step(1);
        if (stageIdx < getStageCount() - 1) {
          expect(h.hud.screen).toBe("stageClear");
          h.step(runRules.stageClearDelayTicks + 2);
          expect(h.hud.screen).toBe("playing");
        }
      }
      expect(h.hud.screen).toBe("victory");
      expect(h.hud.score).toBe(runRules.stageClearBonusScore * getStageCount());
      expect(h.stage.cols * tileSize).toBeGreaterThan(800);
    } finally {
      h.dispose();
    }
  });
});

it("keeps spawn safe and awards the first shotgun icon on a short jump", () => {
  const h = createHarness();
  try {
    h.step(10 * ticksPerSecond);
    expect(h.player.shielded).toBe(true);
    expect(h.hud.lives).toBe(runRules.initialLives);
    const targetX = tileSize * 10.5 - h.player.width / 2;
    h.step(Math.round((targetX - h.player.x) / physics.playerRunSpeed), {
      ...idle,
      moveX: 1,
    });
    h.step(1, { ...idle, jumpPressed: true });
    h.step(10);
    expect(h.player.weapon).toBe("shotgun");
  } finally {
    h.dispose();
  }
});

it("ignores contact with a machine destroyed in the same tick", () => {
  const h = createHarness();
  try {
    const target = h.enemies[0];
    if (!target) throw Error("Missing first patrol");
    // Force both contacts in the same collection phase, then use real shot resolution.
    h.loop.on("collisions:collect", () => {
      h.loop.emit({
        type: "hitbox:player",
        hitbox: {
          rect: target,
          shielded: true,
          dead: false,
          invulnerable: false,
          vy: 0,
          prevBottom: target.y + target.height,
        },
      });
    });
    h.loop.emit({
      type: "projectile:spawn",
      ...weapons.laser,
      owner: "player",
      weapon: "laser",
      x: target.x,
      y: target.y + target.height / 2,
      vx: weapons.laser.speed,
      vy: 0,
    });
    h.step();
    expect(h.hud.kills).toBe(1);
    expect(h.player.shielded).toBe(true);
  } finally {
    h.dispose();
  }
});

it.each([1, 2, 3])(
  "clears all three sectors with only movement, jumps and fire (seed %i)",
  (seed) => {
    const result = campaign("expert", seed);
    expect(result.outcome).toBe("victory");
    expect(result.metrics.stage).toBe(getStageCount() - 1);
    expect(result.metrics.kills).toBeGreaterThan(0);
  },
);

it.each([0, 1])(
  "checks a jump at the ledge grace limit plus %i ticks",
  (extra) => {
    const h = createHarness();
    try {
      const run = { ...idle, moveX: 1 as const };
      for (let i = 0; i < 3 * ticksPerSecond && h.player.grounded; i++)
        h.step(1, run);
      expect(h.player.grounded).toBe(false);
      h.step(physics.coyoteTicks - 1 + extra, run);
      const y = h.player.y;
      h.step(1, { ...run, jumpPressed: true, jumpHeld: true });
      if (extra === 0) expect(h.player.y).toBeLessThan(y);
      else expect(h.player.y).toBeGreaterThan(y);
    } finally {
      h.dispose();
    }
  },
);

it("repeats a held pistol shot only after its full cooldown", () => {
  const h = createHarness();
  try {
    const fire = { ...idle, fireHeld: true };
    h.step(weapons.pistol.cooldownTicks, fire);
    expect(h.projectiles.map((p) => p.weapon)).toEqual(["pistol"]);
    h.step(1, fire);
    expect(h.projectiles.map((p) => p.weapon)).toEqual(["pistol", "pistol"]);
  } finally {
    h.dispose();
  }
});

it.each([-1, 1] as const)(
  "pushes away from a hit on side %i before steering resumes",
  (side) => {
    const h = createHarness();
    try {
      const { x, y, height, width } = h.player;
      h.loop.emit({ type: "player:damaged", sourceX: x + side * width });
      const run = { ...idle, moveX: side };
      h.step(1, { ...run, jumpPressed: true, jumpHeld: true });
      expect(h.player.y + h.player.height).toBeCloseTo(
        y + height + physics.knockbackVy + physics.gravity,
      );
      h.step(physics.knockbackTicks - 1, run);
      const recoiledX = x - side * physics.knockbackVx * physics.knockbackTicks;
      expect(h.player.x).toBeCloseTo(recoiledX);
      h.step(1, run);
      expect(h.player.x).toBeCloseTo(recoiledX + side * physics.playerRunSpeed);
    } finally {
      h.dispose();
    }
  },
);
it("stops recoil at the left boundary", () => {
  const h = createHarness();
  try {
    h.step(ticksPerSecond, { ...idle, moveX: -1 });
    expect(h.player.x).toBe(0);
    h.loop.emit({ type: "player:damaged", sourceX: h.player.width });
    h.step(physics.knockbackTicks, { ...idle, moveX: 1 });
    expect(h.player.x).toBe(0);
  } finally {
    h.dispose();
  }
});
it("pauses the sector transition with one tick left until explicit resume", () => {
  const h = createHarness();
  try {
    h.loop.emit({ type: "player:reachedGoal" });
    h.step(runRules.stageClearDelayTicks - 1);
    expect(h.hud.screen).toBe("stageClear");
    h.loop.emit({ type: "game:pause" });
    h.loop.emit({ type: "game:pause" });
    h.step(runRules.stageClearDelayTicks);
    expect(h.hud.screen).toBe("paused");
    expect(h.hud.stageIndex).toBe(0);
    h.loop.emit({ type: "game:resume" });
    h.step(0);
    expect(h.hud.screen).toBe("stageClear");
    h.step();
    expect(h.hud.stageIndex).toBe(1);
    expect(h.hud.screen).toBe("playing");
  } finally {
    h.dispose();
  }
});

/** Inject simultaneous gate and enemy overlaps at collection, leaving damage and scoring intact. */
function arrangeGateContact(h: ReturnType<typeof createHarness>) {
  const rect = h.player;
  return h.loop.on("collisions:collect", () => {
    h.loop.emit({ type: "hitbox:goal", rect });
    h.loop.emit({
      type: "hitbox:enemies",
      hitboxes: [{ id: 1, kind: "trooper", rect, hp: 1 }],
    });
  });
}

it.each([
  [1, 0],
  [runRules.initialLives, 0],
  [1, getStageCount() - 1],
])(
  "settles a lethal gate collision with %i lives remaining in stage index %i",
  (lives, stageIndex) => {
    const h = createHarness();
    try {
      for (let i = 0; i < stageIndex; i++) {
        h.loop.emit({ type: "player:reachedGoal" });
        h.step(runRules.stageClearDelayTicks);
      }
      const scoreBeforeHit = h.hud.score;
      for (let spent = lives; spent < runRules.initialLives; spent++)
        h.loop.emit({ type: "player:died" });
      h.step(physics.invulnerableTicks);
      h.loop.emit({ type: "player:damaged", sourceX: h.player.x });
      h.step(physics.invulnerableTicks);
      expect(h.player.shielded).toBe(false);
      expect(h.hud.lives).toBe(lives);
      const stop = arrangeGateContact(h);
      h.step();
      stop();
      expect(h.hud.lives).toBe(lives - 1);
      expect(h.hud.score).toBe(scoreBeforeHit);
      expect(h.hud.screen).toBe(lives === 1 ? "gameover" : "playing");
      h.step(runRules.stageClearDelayTicks);
      expect(h.hud.stageIndex).toBe(stageIndex);
    } finally {
      h.dispose();
    }
  },
);

it("awards victory once on surviving a final gate hit and resets on Play Again", () => {
  const h = createHarness();
  try {
    for (let i = 1; i < getStageCount(); i++) {
      h.loop.emit({ type: "player:reachedGoal" });
      h.step(runRules.stageClearDelayTicks);
    }
    let extractions = 0;
    h.loop.on("player:reachedGoal", () => extractions++);
    const stop = arrangeGateContact(h);
    h.step(2);
    stop();
    expect(h.player.shielded).toBe(false);
    expect(h.hud.screen).toBe("victory");
    expect(extractions).toBe(1);
    expect(h.hud.score).toBe(getStageCount() * runRules.stageClearBonusScore);
    h.loop.emit({ type: "game:restart" });
    h.step();
    expect(h.hud).toMatchObject({
      screen: "playing",
      lives: runRules.initialLives,
      stageIndex: 0,
      score: 0,
      kills: 0,
      weapon: "pistol",
      shielded: true,
    });
  } finally {
    h.dispose();
  }
});

describe("Stage blueprint invariants", () => {
  const isSolid = (tile: TileKind | undefined) =>
    tile === "ground" || tile === "steel";

  it("keeps ladders uncapped, lift shafts clear, and buttons linked on empty tiles", () => {
    for (let index = 0; index < getStageCount(); index++) {
      const stage = buildStage(index);
      const liftIds = new Set((stage.lifts ?? []).map((l) => l.id));

      for (let row = 0; row < stage.rows; row++) {
        for (let col = 0; col < stage.cols; col++) {
          if (stage.grid[row]?.[col] !== "ladder") continue;
          const above = stage.grid[row - 1]?.[col];
          if (above === "ladder") continue;
          expect(
            isSolid(above),
            `stage ${index + 1} ladder top (${col},${row}) capped by solid tile`,
          ).toBe(false);
        }
      }

      for (const lift of stage.lifts ?? []) {
        for (let row = lift.minRow; row <= lift.maxRow; row++) {
          for (let col = lift.col; col < lift.col + lift.widthCols; col++) {
            expect(
              isSolid(stage.grid[row]?.[col]),
              `stage ${index + 1} lift ${lift.id} shaft blocked at (${col},${row})`,
            ).toBe(false);
          }
        }
      }

      for (const button of stage.buttons ?? []) {
        expect(
          liftIds.has(button.platformId),
          `stage ${index + 1} button ${button.id} references unknown lift ${button.platformId}`,
        ).toBe(true);
        expect(
          isSolid(stage.grid[button.row]?.[button.col]),
          `stage ${index + 1} button ${button.id} overlaps solid tile (${button.col},${button.row})`,
        ).toBe(false);
      }
    }
  });
});
