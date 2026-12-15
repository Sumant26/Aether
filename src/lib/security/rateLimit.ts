interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

/**
 * Memory-bounded sliding/fixed-window rate limiter keyed by client IP + route.
 * Protects upstream public APIs and prevents abuse under high concurrency.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxBuckets: number;

  constructor(options?: { maxRequests?: number; windowMs?: number; maxBuckets?: number }) {
    this.maxRequests = options?.maxRequests ?? Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 60);
    this.windowMs = options?.windowMs ?? Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);
    this.maxBuckets = options?.maxBuckets ?? 10_000;
  }

  check(key: string, now = Date.now()): RateLimitResult {
    const existing = this.buckets.get(key);

    if (!existing || now >= existing.resetAt) {
      if (this.buckets.size >= this.maxBuckets) {
        this.pruneExpired(now);
      }
      const next: Bucket = { count: 1, resetAt: now + this.windowMs };
      this.buckets.set(key, next);
      return {
        allowed: true,
        limit: this.maxRequests,
        remaining: Math.max(0, this.maxRequests - 1),
        resetAt: next.resetAt,
      };
    }

    if (existing.count >= this.maxRequests) {
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        resetAt: existing.resetAt,
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - existing.count),
      resetAt: existing.resetAt,
    };
  }

  private pruneExpired(now: number): void {
    for (const [k, bucket] of this.buckets.entries()) {
      if (now >= bucket.resetAt) {
        this.buckets.delete(k);
      }
    }
    if (this.buckets.size >= this.maxBuckets) {
      const oldest = this.buckets.keys().next().value;
      if (oldest !== undefined) {
        this.buckets.delete(oldest);
      }
    }
  }
}

export const apiRateLimiter = new RateLimiter();
