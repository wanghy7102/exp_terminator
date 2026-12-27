import type { StorageProvider, LeaderboardProvider } from "../platform/ports";
type Backend = Pick<Storage, "getItem" | "setItem">;
/** Access itself can throw when a browser blocks storage. */
function browserStorage(): Backend | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
/** Store versioned JSON. Keep unsaved progress available if a write fails. */
export class StorageAdapter<T> implements StorageProvider<T> {
  private pending?: { value: T };
  constructor(
    private readonly key: string,
    private readonly valid: (input: unknown) => input is T,
    private readonly fallback: () => T,
    private readonly backend: Backend | undefined = browserStorage(),
  ) {}
  /** Read the latest validated value so another tab's updates are visible. */
  read(): T {
    if (this.pending) return structuredClone(this.pending.value);
    try {
      const raw = this.backend?.getItem(this.key);
      if (raw != null) {
        const value: unknown = JSON.parse(raw);
        if (this.valid(value)) return value;
      }
    } catch {
      /* malformed or unavailable */
    }
    return this.fallback();
  }
  /** Return whether the update survived beyond this session. */
  write(value: T): boolean {
    if (!this.valid(value)) throw new TypeError("Invalid stored value");
    this.pending = { value: structuredClone(value) };
    if (!this.backend) return false;
    try {
      this.backend.setItem(this.key, JSON.stringify(value));
      this.pending = undefined;
      return true;
    } catch {
      return false;
    }
  }
}
/** Optional positive ranking with integer scores. Equal runs occupy separate slots. */
export function localRanking(
  limit: number,
  backend?: Backend,
): LeaderboardProvider {
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("Invalid ranking size");
  const valid = (n: unknown): n is number =>
    typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  const scores = new StorageAdapter(
    "exp-terminator:scores:v1",
    (v): v is number[] => Array.isArray(v) && v.every(valid),
    () => [],
    backend,
  );
  return {
    async submit(score) {
      if (!valid(score)) throw new RangeError("Invalid score");
      const next = [...scores.read(), score]
        .sort((a, b) => b - a)
        .slice(0, limit);
      scores.write(next);
      return next;
    },
  };
}
