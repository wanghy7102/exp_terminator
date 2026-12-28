import { expect, it } from "vitest";
import { ticksPerSecond } from "../../src/config";
import {
  campaign,
  campaignWorld,
  chooseVerticalInput,
} from "../helpers/campaign";
import { play, summarize, type Profile } from "../helpers/pilot";

const profiles: Profile[] = [
  "expert",
  "average",
  "beginner",
  "passive",
  "recovery",
];
it.each(profiles)(
  "benchmarks %s with ordinary controls",
  (profile) => {
    const runs = [1, 2, 3].map((seed) => campaign(profile, seed));
    const stats = summarize(runs, profile);
    if (process.env.REPORT_CAMPAIGN)
      console.log(
        JSON.stringify({
          profile,
          stats,
          runs: runs.map((r) => [r.seed, r.outcome, r.metrics]),
        }),
      );
    expect(stats.runs).toBe(3);
    for (const { metrics, outcome, seconds } of runs) {
      expect(metrics.activeSeconds).toBeLessThanOrEqual(seconds + 1e-8);
      if (profile === "beginner")
        expect(metrics.stage).toBeGreaterThanOrEqual(2);
      if (profile === "passive") {
        expect(outcome).toBe("timeout");
        expect(metrics.kills).toBe(0);
        expect(metrics).toMatchObject({
          stage: 0,
          pickups: 0,
          falls: 0,
          deaths: 0,
          widgetsActivated: 0,
          laddersClimbed: 0,
        });
      } else if (profile === "expert" || profile === "recovery") {
        expect(outcome).toBe("victory");
        if (profile === "expert")
          expect(metrics.widgetsActivated).toBeGreaterThan(0);
        if (profile === "recovery") expect(metrics.falls).toBeGreaterThan(0);
      } else if (profile === "average") {
        expect(outcome).toBe("victory");
        expect(metrics.widgetsActivated).toBeGreaterThan(0);
      }
    }
    expect(campaign(profile, 1)).toEqual(runs[0]);
  },
  15000,
);

it("completes all three sectors in normal play using ladders and visible lift widgets", () => {
  const trial = {
    profile: "expert" as const,
    seed: 1,
    maxTicks: 90 * ticksPerSecond,
    tickRate: ticksPerSecond,
    mode: "normal" as const,
    modifications: [],
  };
  const run = play(trial, () => campaignWorld(), chooseVerticalInput);
  if (process.env.REPORT_CAMPAIGN)
    console.log(
      JSON.stringify({
        profile: "vertical-expert",
        outcome: run.outcome,
        seconds: run.seconds,
        metrics: run.metrics,
      }),
    );
  expect(run.outcome).toBe("victory");
  expect(run.metrics.laddersClimbed).toBeGreaterThan(0);
  expect(run.metrics.widgetsActivated).toBeGreaterThan(0);
  expect(play(trial, () => campaignWorld(), chooseVerticalInput)).toEqual(run);
}, 15000);
