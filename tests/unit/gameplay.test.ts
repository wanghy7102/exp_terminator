import { describe, expect, it } from "vitest";
import {
  physics,
  playerSize,
  runRules,
  tileSize,
  ticksPerSecond,
  weapons,
} from "../../src/config";
import type { SoundCue } from "../../src/events/types";
import { buildStage, getStageCount } from "../../src/utils/stages";

import { campaign } from "../helpers/campaign";
import { createHarness, idle } from "../helpers/harness";

describe("exp-terminator stage blueprints", () => {
  it("excludes legacy brick and crate tiles and places floating shield and weapon icons", () => {
    for (let i = 0; i < getStageCount(); i++) {
      const stage = buildStage(i);
      for (const row of stage.grid) {
        for (const tile of row) {
          expect(["empty", "ground", "steel", "goal"]).toContain(tile);
        }
      }
      expect(stage.powerUps.some((p) => p.kind === "shield")).toBe(true);
      expect(stage.powerUps.some((p) => p.kind !== "shield")).toBe(true);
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
