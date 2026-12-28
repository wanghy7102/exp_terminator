import type { EventLoop } from "../events/EventLoop";
import type { Events } from "../events/types";

/** Schedule all ordered simulation phases for one fixed 60 Hz tick. */
export function scheduleTicks(loop: EventLoop<Events>) {
  return loop.on("advance", () =>
    loop.emitPhases(
      { type: "input:sample" },
      { type: "stage:step" },
      { type: "player:step" },
      { type: "enemies:step" },
      { type: "powerups:step" },
      { type: "projectiles:step" },
      { type: "collisions:collect" },
      // Drain all enemy:killed reactions before testing body contact.
      { type: "collisions:shots" },
      { type: "collisions:resolve" },
      // Drain player:damaged and player:died before crediting the gate.
      { type: "collisions:extract" },
    ),
  );
}
