import { describe, expect, it, vi } from 'vitest';
import { TtlLruCache } from '@/lib/cache/lruCache';
import { RateLimiter } from '@/lib/security/rateLimit';
import { isSafeHttpUrl, sanitizeTextInput } from '@/lib/security/sanitize';
import { analyzeQuerySchema, geocodeQuerySchema } from '@/lib/validation/schemas';

describe('Cache, Security & Validation', () => {
  it('evicts oldest keys in TtlLruCache and coalesces concurrent requests', async () => {
    const cache = new TtlLruCache<number>({ maxEntries: 2, defaultTtlMs: 5000 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    expect(cache.get('a')).toBeNull();
    expect(cache.get('b')).toBe(2);

    const loader = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return 42;
    });

    const [r1, r2] = await Promise.all([
      cache.getOrCompute('shared', loader),
      cache.getOrCompute('shared', loader),
    ]);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(r1.value).toBe(42);
    expect(r2.value).toBe(42);
  });

  it('enforces RateLimiter quotas and resets after window', () => {
    const limiter = new RateLimiter({ maxRequests: 2, windowMs: 1000 });
    expect(limiter.check('ip1', 100).allowed).toBe(true);
    expect(limiter.check('ip1', 200).allowed).toBe(true);
    expect(limiter.check('ip1', 300).allowed).toBe(false);
    expect(limiter.check('ip1', 1200).allowed).toBe(true);
  });

  it('sanitizes unsafe characters and rejects dangerous URL schemes', () => {
    expect(sanitizeTextInput('New Delhi\n\r<script>')).toBe('New Delhiscript');
    expect(isSafeHttpUrl('https://openaq.org')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
  });

  it('validates geocode and analyze Zod schemas', () => {
    expect(geocodeQuerySchema.safeParse({ q: 'a' }).success).toBe(false);
    expect(geocodeQuerySchema.safeParse({ q: 'Tokyo' }).success).toBe(true);

    expect(analyzeQuerySchema.safeParse({ lat: 95, lon: 10 }).success).toBe(false);
    expect(analyzeQuerySchema.safeParse({ lat: 35.67, lon: 139.65, radiusKm: 5 }).success).toBe(true);
  });
});
