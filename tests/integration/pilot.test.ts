import { expect, it } from "vitest";
import type { PlayerCommand, PlayerSnapshot } from "../../src/events/types";
import { createGameWorld } from "../../src/game/createGameWorld";
import { play, summarize, type Trial, type World } from "../helpers/pilot";

interface BotSnapshot {
  readonly x: number;
  readonly score: number;
  readonly screen: string;
}

/** Wrap the real headless game simulation for deterministic pilot replays. */
function createPilotWorld(): World<BotSnapshot, PlayerCommand> {
  const { loop, dispose } = createGameWorld();
  let player: PlayerSnapshot = {
    x: 0,
    y: 0,
    width: 24,
    height: 46,
    facing: 1,
    shielded: true,
    weapon: "pistol",
    grounded: false,
    climbing: false,
    climbFrame: 0,
    invulnTicks: 0,
    runFrame: 0,
    dead: false,
    moving: false,
  };
  let score = 0;
  let screen = "title";

  loop.on("snapshot:player", (e) => {
    player = e.player;
  });
  loop.on("snapshot:hud", (e) => {
    score = e.hud.score;
    screen = e.hud.screen;
  });
  loop.emit({ type: "game:start" });
  loop.emitPhases({ type: "render" });

  return {
    snapshot: () => ({ x: player.x, score, screen }),
    step: (commands) => {
      const cmd = commands[0] ?? {
        moveX: 0,
        moveY: 0,
        upPressed: false,
        upHeld: false,
        jumpPressed: false,
        jumpHeld: false,
        firePressed: false,
        fireHeld: false,
      };
      loop.emit({ type: "player:command", command: cmd });
      loop.emit({ type: "advance" });
      loop.emitPhases({ type: "render" });
    },
    metrics: () => ({ x: Math.round(player.x), score }),
    outcome: () =>
      screen === "victory"
        ? "victory"
        : screen === "gameover"
          ? "loss"
          : undefined,
    dispose,
  };
}

const baseTrial: Trial = {
  mode: "normal",
  profile: "average",
  seed: 17,
  maxTicks: 90,
  tickRate: 60,
  modifications: [],
};

it("replays seeded player decisions identically through createGameWorld", () => {
  const policy = (
    _state: Readonly<BotSnapshot>,
    tick: number,
    _profile: Trial["profile"],
    random: () => number,
  ): readonly PlayerCommand[] => [
    {
      moveX: 1,
      moveY: 0,
      upPressed: false,
      upHeld: false,
      jumpPressed: tick % 40 === 10 && random() > 0.2,
      jumpHeld: tick % 40 >= 10 && tick % 40 <= 22,
      firePressed: tick % 18 === 0,
      fireHeld: false,
    },
  ];

  const first = play(baseTrial, createPilotWorld, policy);
  const second = play(baseTrial, createPilotWorld, policy);

  expect(first).toEqual(second);
  expect(first.metrics.x).toBeGreaterThan(200);
  expect(summarize([first], "average").runs).toBe(1);
});

it("excludes rehearsal runs from normal summary metrics", () => {
  const normal = play(
    { ...baseTrial, profile: "passive", maxTicks: 10 },
    createPilotWorld,
    () => [],
  );
  const rehearsal = play(
    {
      ...baseTrial,
      profile: "passive",
      maxTicks: 10,
      mode: "rehearsal",
      modifications: ["debug"],
    },
    createPilotWorld,
    () => [],
  );
  expect(summarize([normal, rehearsal], "passive").runs).toBe(1);
});
