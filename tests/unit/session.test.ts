import { expect, it } from "vitest";
import { EventLoop } from "../../src/events/EventLoop";
import type { Events } from "../../src/events/types";
import { GameSession } from "../../src/game/GameSession";
import { scheduleTicks } from "../../src/game/TickScheduler";

/** Compare simulated ticks independently of frame frequency. */
function countPlayerSteps(frames: number[]) {
  const loop = new EventLoop<Events>();
  const session = new GameSession(loop);
  scheduleTicks(loop);
  let steps = 0;
  loop.on("player:step", () => steps++);
  for (const duration of frames) session.frame(duration);
  return steps;
}

it("advances six times in 100 ms across frame partitions", () => {
  expect(countPlayerSteps([100])).toBe(6);
  expect(countPlayerSteps(Array(6).fill(100 / 6))).toBe(6);
  expect(countPlayerSteps([15, 35, 50])).toBe(6);
});

it("bounds catch-up after suspension", () =>
  expect(countPlayerSteps([5000])).toBe(6));

it("rejects invalid frame times before corrupting accumulated ticks", () => {
  for (const duration of [NaN, Infinity, -1]) {
    expect(() => countPlayerSteps([duration])).toThrow(RangeError);
  }
});
