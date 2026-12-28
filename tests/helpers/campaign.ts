import { tileSize, ticksPerSecond, runRules } from "../../src/config";
import type { PlayerCommand, WeaponType } from "../../src/events/types";
import { createHarness, idle } from "./harness";
import { play, type Profile } from "./pilot";

/** Count active ticks per sector separately from transition time. */
export function campaignWorld(loadout?: Exclude<WeaponType, "pistol">) {
  const h = createHarness(0);
  // Assisted comparisons only. Avoid resetting cooldown every tick or overwriting real pickups in normal runs.
  if (loadout) {
    const equip = () =>
      h.loop.emit({ type: "powerup:collected", id: -1, kind: loadout });
    h.loop.on("player:weaponChanged", ({ weapon }) => {
      if (weapon !== loadout) equip();
    });
    equip();
  }
  let loadoutShots = 0,
    otherShots = 0;
  if (loadout)
    h.loop.on("projectile:spawn", ({ owner, weapon }) => {
      if (owner === "player") {
        if (weapon === loadout) loadoutShots++;
        else otherShots++;
      }
    });
  const active = Array<number>(runRules.totalStages).fill(0);
  let falls = 0,
    deaths = 0,
    pickups = 0;
  h.loop.on("player:fell", () => falls++);
  h.loop.on("player:died", () => deaths++);
  h.loop.on("powerup:collected", ({ id }) => {
    if (id !== -1) pickups++;
  });
  return {
    snapshot: () => ({ player: h.player, stage: h.stage, lives: h.hud.lives }),
    step: (commands: readonly PlayerCommand[]) => {
      const index = h.hud.stageIndex;
      if (h.hud.screen === "playing") active[index] = (active[index] ?? 0) + 1;
      h.step(1, commands[0]);
    },
    outcome: () => {
      if (h.hud.screen === "victory") return "victory" as const;
      if (h.hud.screen === "gameover") return "loss" as const;
    },
    metrics: () => ({
      ...Object.fromEntries(
        active.map((ticks, i) => ["sector" + (i + 1), ticks / ticksPerSecond]),
      ),
      loadoutShots,
      otherShots,
      activeSeconds: active.reduce((sum, t) => sum + t, 0) / ticksPerSecond,
      falls,
      deaths,
      pickups,
      kills: h.hud.kills,
      lives: h.hud.lives,
      stage: h.hud.stageIndex,
    }),
    dispose: h.dispose,
  };
}

type Observation = ReturnType<ReturnType<typeof campaignWorld>["snapshot"]>;

/** Simulate input delays without changing the level, hitboxes or resources. */
export function chooseInput(
  { player, stage, lives }: Observation,
  tick: number,
  profile: Profile,
  random: () => number,
): PlayerCommand[] {
  const delay = profile === "beginner" ? 8 : profile === "average" ? 3 : 0;
  const ahead = tileSize * (0.9 + random() * 0.2);
  const col = Math.floor((player.x + player.width + ahead) / tileSize);
  const missed = profile === "recovery" && lives === runRules.initialLives;
  const jumpPressed =
    !missed &&
    tick % (delay + 1) === 0 &&
    player.grounded &&
    stage.grid[stage.rows - 1]?.[col] === "empty";
  const fireHeld =
    profile === "beginner"
      ? tick % 30 < 12
      : profile === "average"
        ? random() > 0.2
        : true;
  return [
    {
      ...idle,
      moveX: 1,
      fireHeld,
      jumpPressed,
      jumpHeld: jumpPressed || !player.grounded,
    },
  ];
}

/** Run one unassisted 90-second campaign at the game's fixed rate. */
export function campaign(profile: Profile, seed: number) {
  return play(
    {
      profile,
      seed,
      maxTicks: 90 * ticksPerSecond,
      tickRate: ticksPerSecond,
      mode: "normal",
      modifications: [],
    },
    () => campaignWorld(),
    chooseInput,
  );
}
