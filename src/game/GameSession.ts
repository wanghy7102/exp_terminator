import { maxCatchUpMs, millisecondsPerSecond, ticksPerSecond } from "../config";
import type { EventLoop } from "../events/EventLoop";
import type { Events } from "../events/types";

/** Convert variable browser frame durations into fixed 60 Hz simulation ticks. */
export class GameSession {
  private tickCredit = 0;

  /** Bind the frame clock to the session's event router. */
  constructor(private readonly loop: EventLoop<Events>) {}

  /** Accumulate thousandths of ticks to avoid repeatedly subtracting fractional milliseconds. */
  frame(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Invalid frame duration");
    }
    this.tickCredit += Math.min(deltaMs, maxCatchUpMs) * ticksPerSecond;
    while (this.tickCredit >= millisecondsPerSecond) {
      this.tickCredit -= millisecondsPerSecond;
      this.loop.emit({ type: "advance" });
    }
    this.loop.emitPhases({ type: "render" });
  }
}
