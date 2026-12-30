export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface SlidingWindowRateLimiterOptions {
  maxRequests: number;
  windowMs: number;
  maxKeys?: number;
}

export function createSlidingWindowRateLimiter(options: SlidingWindowRateLimiterOptions) {
  const { maxRequests, windowMs, maxKeys = 2000 } = options;
  const buckets = new Map<string, number[]>();

  function pruneOldEntries(now: number): void {
    const cutoff = now - windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, active);
      }
    }
  }

  function consume(rawKey: string, now = Date.now()): RateLimitResult {
    const key = rawKey.trim() || 'anonymous';
    const cutoff = now - windowMs;

    if (buckets.size > maxKeys) {
      pruneOldEntries(now);
      if (buckets.size > maxKeys) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
    }

    const existing = buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= maxRequests) {
      buckets.set(key, active);
      const oldestActive = active[0];
      const retryMs = Math.max(1000, windowMs - (now - oldestActive));
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryMs / 1000),
      };
    }

    active.push(now);
    buckets.set(key, active);

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - active.length),
      retryAfterSeconds: 0,
    };
  }

  function reset(): void {
    buckets.clear();
  }

  return { consume, reset };
}
