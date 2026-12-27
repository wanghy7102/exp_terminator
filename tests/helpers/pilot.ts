export type Outcome = "victory" | "loss" | "timeout";
export type Profile =
  "beginner" | "average" | "expert" | "passive" | "recovery";
export interface Trial {
  seed: number;
  profile: Profile;
  maxTicks: number;
  tickRate: number;
  mode: "normal" | "rehearsal";
  modifications: string[];
}
export interface World<State, Command> {
  snapshot(): State;
  step(commands: readonly Command[]): void;
  outcome(): Exclude<Outcome, "timeout"> | undefined;
  metrics(): Record<string, number>;
  dispose(): void;
}
/** Recreate deterministic choices from the recorded seed. */
export function randomSource(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
/** Feed only input commands into the world. Keep assisted outcomes separate. */
export function play<State, Command>(
  trial: Trial,
  create: (seed: number) => World<State, Command>,
  choose: (
    state: Readonly<State>,
    tick: number,
    profile: Profile,
    random: () => number,
  ) => readonly Command[],
) {
  const { mode, modifications, seed, maxTicks, tickRate, profile } = trial;
  if ((mode === "normal") !== (modifications.length === 0))
    throw Error("List every rehearsal modification and none for normal play");
  if (
    !Number.isSafeInteger(maxTicks) ||
    maxTicks < 1 ||
    !Number.isFinite(tickRate) ||
    tickRate <= 0 ||
    !Number.isSafeInteger(seed)
  )
    throw Error("Invalid trial");
  const random = randomSource(seed);
  const world = create(seed);
  try {
    let ticks = 0;
    while (ticks < maxTicks && !world.outcome()) {
      const commands =
        profile === "passive"
          ? []
          : choose(world.snapshot(), ticks, profile, random);
      world.step(commands);
      ticks++;
    }
    const outcome = world.outcome() ?? "timeout";
    return {
      ...trial,
      ticks,
      seconds: ticks / tickRate,
      outcome,
      metrics: world.metrics(),
    };
  } finally {
    world.dispose();
  }
}
export type Result = ReturnType<typeof play>;
/** Report each profile separately and exclude all assisted runs. */
export function summarize(results: Result[], profile: Profile) {
  const runs = results.filter(
    (r) => r.mode === "normal" && r.profile === profile,
  );
  const wins = runs.filter((r) => r.outcome === "victory");
  return {
    runs: runs.length,
    wins: wins.length,
    timeouts: runs.filter((r) => r.outcome === "timeout").length,
    completion: runs.length ? wins.length / runs.length : null,
    meanWinSeconds: wins.length
      ? wins.reduce((sum, r) => sum + r.seconds, 0) / wins.length
      : null,
  };
}
