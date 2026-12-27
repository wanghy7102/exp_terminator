# Persistence

Supply a versioned key, JSON type guard and fresh fallback to StorageAdapter. Keep the adapter alive across scene changes. A false write result means progress is held in memory for this session. Optional localRanking accepts nonnegative integer scores and preserves ties. Submit once at the end of a completed run. See docs/architecture.md for cross-tab limits.
