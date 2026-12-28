import { expect, it } from "vitest";
import { campaign } from "../helpers/campaign";
import { summarize, type Profile } from "../helpers/pilot";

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
        });
      } else if (profile === "expert" || profile === "recovery") {
        expect(outcome).toBe("victory");
        if (profile === "recovery") expect(metrics.falls).toBeGreaterThan(0);
      }
    }
    expect(campaign(profile, 1)).toEqual(runs[0]);
  },
  15000,
);
