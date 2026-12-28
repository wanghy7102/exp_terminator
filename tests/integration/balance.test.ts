import { it, expect } from "vitest";
import { ticksPerSecond } from "../../src/config";
import { buildStage, getStageCount } from "../../src/utils/stages";
import { campaign, campaignWorld, chooseInput } from "../helpers/campaign";
import { play } from "../helpers/pilot";

const seeds = [1, 2, 3];

it("keeps unassisted expert victories within the campaign target", () => {
  for (const seed of seeds) {
    const result = campaign("expert", seed);
    expect(result.outcome).toBe("victory");
    expect(result.seconds).toBeGreaterThanOrEqual(40);
    expect(result.seconds).toBeLessThanOrEqual(50);
  }
}, 15000);

it.each(["shotgun", "rocket", "laser"] as const)(
  "measures assisted %s runs separately",
  (weapon) => {
    const density = Array.from({ length: getStageCount() }, (_, i) => {
      const stage = buildStage(i);
      return (stage.enemies.length * 100) / stage.cols;
    });
    const results = seeds.map((seed) =>
      play(
        {
          seed,
          profile: "expert",
          mode: "rehearsal",
          modifications: ["Lock " + weapon + " after each swap and respawn"],
          tickRate: ticksPerSecond,
          maxTicks: 90 * ticksPerSecond,
        },
        () => campaignWorld(weapon),
        chooseInput,
      ),
    );
    if (process.env.REPORT_CAMPAIGN)
      console.log(
        JSON.stringify({
          weapon,
          density,
          runs: results.map((r) => [r.outcome, r.seconds, r.metrics]),
        }),
      );
    for (const result of results) {
      expect(result.mode).toBe("rehearsal");
      expect(result.metrics.loadoutShots).toBeGreaterThan(0);
      expect(result.metrics.otherShots).toBe(0);
      expect(result.outcome).toBe("victory");
      expect(result.metrics.kills).toBeGreaterThan(0);
    }
  },
  15000,
);
