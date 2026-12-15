interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * High-throughput, bounded-memory TTL LRU cache with in-flight request coalescing
 * (singleflight). Prevents thundering-herd spikes when many concurrent users request
 * the same city or coordinates simultaneously.
 */
export class TtlLruCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly inflight = new Map<string, Promise<T>>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number;

  constructor(options?: { maxEntries?: number; defaultTtlMs?: number }) {
    this.maxEntries = options?.maxEntries ?? 500;
    this.defaultTtlMs = options?.defaultTtlMs ?? 15 * 60 * 1000;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    // Refresh recency for LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  async getOrCompute(
    key: string,
    loader: () => Promise<T>,
    ttlMs = this.defaultTtlMs
  ): Promise<{ value: T; cacheHit: boolean }> {
    const cached = this.get(key);
    if (cached !== null) {
      return { value: cached, cacheHit: true };
    }

    const pending = this.inflight.get(key);
    if (pending) {
      const value = await pending;
      return { value, cacheHit: true };
    }

    const promise = (async () => {
      try {
        const result = await loader();
        this.set(key, result, ttlMs);
        return result;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    const value = await promise;
    return { value, cacheHit: false };
  }

  clear(): void {
    this.store.clear();
    this.inflight.clear();
  }

  get size(): number {
    return this.store.size;
  }
}
