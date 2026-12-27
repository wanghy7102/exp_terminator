/** Aggregate aliases and buffer one fresh press until the next simulation tick. */
export class InputManager<A> {
  private held = new Set<A>();
  private fresh = new Set<A>();
  /** Route transitions from the platform adapter. */
  update(action: A, down: boolean) {
    if (!down) {
      this.held.delete(action);
      return;
    }
    if (!this.held.has(action)) this.fresh.add(action);
    this.held.add(action);
  }
  /** Query continuous actions such as motion. */
  active(action: A) {
    return this.held.has(action);
  }
  /** Consume once, even for taps between ticks. */
  consume(action: A) {
    return this.fresh.delete(action);
  }
  /** Invalidate buffered and held actions on pause, resume and restart. */
  clear() {
    this.held.clear();
    this.fresh.clear();
  }
}
