/**
 * Pembatasan laju (rate limit) sederhana di memori.
 *
 * CATATAN: penyimpanan in-memory hanya cocok untuk satu instance (mis. satu
 * proses server pengembangan). Untuk deployment multi-instance, ganti dengan
 * penyimpanan bersama (mis. Redis) atau rate limiter di lapisan proxy.
 * Keterbatasan ini didokumentasikan di docs/decisions.md.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions,
  now: number = Date.now(),
): RateLimitResult {
  const existing = buckets.get(identifier);

  if (!existing || existing.resetAt <= now) {
    buckets.set(identifier, { count: 1, resetAt: now + options.windowMs });
    return { allowed: true, remaining: options.limit - 1, retryAfterMs: 0 };
  }

  if (existing.count >= options.limit) {
    return { allowed: false, remaining: 0, retryAfterMs: existing.resetAt - now };
  }

  existing.count += 1;
  return { allowed: true, remaining: options.limit - existing.count, retryAfterMs: 0 };
}

export function resetRateLimit(identifier: string): void {
  buckets.delete(identifier);
}

/** Hanya untuk pengujian. */
export function clearAllRateLimits(): void {
  buckets.clear();
}
