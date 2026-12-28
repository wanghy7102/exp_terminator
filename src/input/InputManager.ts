/** Aggregate aliases and buffer one fresh press until the next simulation tick. */
export class InputManager<A> {
  private held = new Map<A, Set<number>>();
  private fresh = new Set<A>();
  /** The keyboard uses -1. Active pointer IDs are independent sources. */
  update(action: A, down: boolean, source = -1) {
    const sources = this.held.get(action) ?? new Set<number>();
    if (!down) {
      sources.delete(source);
      if (!sources.size) this.held.delete(action);
      return;
    }
    if (!this.held.has(action)) this.fresh.add(action);
    sources.add(source);
    this.held.set(action, sources);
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
