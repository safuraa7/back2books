// Simple in-memory rate limiting + abuse prevention for API routes.
// (Production: back with Redis; per-instance memory is a safe default.)

interface Bucket { count: number; resetAt: number; }
const buckets = new Map<string, Bucket>();

export interface RateLimitResult { ok: boolean; remaining: number; retryAfterMs: number; }

export function rateLimit(key: string, limit = 60, windowMs = 60_000): RateLimitResult {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) { b = { count: 0, resetAt: now + windowMs }; buckets.set(key, b); }
  b.count++;
  const remaining = Math.max(0, limit - b.count);
  return { ok: b.count <= limit, remaining, retryAfterMs: Math.max(0, b.resetAt - now) };
}

// periodic cleanup
setInterval(() => { const now = Date.now(); for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k); }, 60_000).unref?.();
