import { tileSize, ticksPerSecond, runRules, viewport } from "../../src/config";
import type { PlayerCommand, WeaponType } from "../../src/events/types";
import { createHarness, idle } from "./harness";
import { play, type Profile } from "./pilot";

export type PilotCommand = PlayerCommand & {
  readonly activateButtonId?: string;
};

/** Return true when a widget button overlaps the active horizontal viewport. */
function isButtonVisible(
  cameraX: number,
  button: { readonly x: number; readonly width: number },
): boolean {
  return (
    button.x + button.width > cameraX && button.x < cameraX + viewport.width
  );
}

/** Pick a visible lift-up button whose linked platform is currently idle below its top stop. */
function pickVisibleLiftUpButton(
  stage: Observation["stage"],
): string | undefined {
  for (const button of stage.buttons) {
    if (button.action !== "lift-up") continue;
    if (!isButtonVisible(stage.cameraX, button)) continue;
    const lift = stage.lifts.find((item) => item.id === button.platformId);
    if (lift && !lift.moving && lift.y > lift.minY) return button.id;
  }
  return undefined;
}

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
    pickups = 0,
    widgetsActivated = 0,
    laddersClimbed = 0,
    wasClimbing = false;
  h.loop.on("player:fell", () => falls++);
  h.loop.on("player:died", () => deaths++);
  h.loop.on("powerup:collected", ({ id }) => {
    if (id !== -1) pickups++;
  });
  return {
    snapshot: () => ({ player: h.player, stage: h.stage, lives: h.hud.lives }),
    step: (commands: readonly PilotCommand[]) => {
      const cmd = commands[0];
      const index = h.hud.stageIndex;
      if (h.hud.screen === "playing") active[index] = (active[index] ?? 0) + 1;
      if (cmd?.activateButtonId && h.hud.screen === "playing") {
        const button = h.stage.buttons.find(
          (item) => item.id === cmd.activateButtonId,
        );
        if (button && isButtonVisible(h.stage.cameraX, button)) {
          h.loop.emit({ type: "widget:activate", buttonId: button.id });
          widgetsActivated++;
        }
      }
      h.step(1, cmd);
      if (h.player.climbing && !wasClimbing) laddersClimbed++;
      wasClimbing = h.player.climbing;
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
      widgetsActivated,
      laddersClimbed,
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
): PilotCommand[] {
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
  const activateButtonId =
    tick % (delay + 1) === 0 ? pickVisibleLiftUpButton(stage) : undefined;
  return [
    {
      ...idle,
      moveX: 1,
      fireHeld,
      jumpPressed,
      jumpHeld: jumpPressed || !player.grounded,
      activateButtonId,
    },
  ];
}

/** Normal-play expert policy that also climbs Sector 1's first ladder while firing horizontally. */
export function chooseVerticalInput(
  observation: Observation,
  tick: number,
  profile: Profile,
  random: () => number,
): PilotCommand[] {
  const { player, stage } = observation;
  const base: PilotCommand =
    chooseInput(observation, tick, profile, random)[0] ?? idle;
  if (stage.index === 0) {
    const centerX = player.x + player.width / 2;
    const ladderLeft = 35 * tileSize + 4;
    const ladderRight = 36 * tileSize - 4;
    const topLipY = 10 * tileSize;
    const feetY = player.y + player.height;
    if (
      player.climbing ||
      (centerX >= ladderLeft && centerX <= ladderRight && feetY > topLipY)
    ) {
      return [
        {
          ...idle,
          moveY: -1,
          upPressed: !player.climbing,
          upHeld: true,
          fireHeld: true,
          activateButtonId: base.activateButtonId,
        },
      ];
    }
    // After stepping onto the col 36..37 steel ledge, jump the gap onto the upper col 39..42 deck.
    if (
      player.grounded &&
      feetY === topLipY &&
      player.x + player.width >= 37.5 * tileSize
    ) {
      return [
        {
          ...base,
          jumpPressed: true,
          jumpHeld: true,
        },
      ];
    }
  }
  return [base];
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
