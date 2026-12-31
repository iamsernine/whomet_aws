import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from './limits';

const hits = new Map<string, number[]>();

export function checkRateLimit(userId: string): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (hits.get(userId) ?? []).filter((stamp) => stamp > windowStart);
  if (recent.length >= RATE_LIMIT_MAX) {
    const retryAfterSec = Math.ceil((recent[0] + RATE_LIMIT_WINDOW_MS - now) / 1000);
    hits.set(userId, recent);
    return { ok: false, retryAfterSec: Math.max(1, retryAfterSec) };
  }
  recent.push(now);
  hits.set(userId, recent);
  return { ok: true, retryAfterSec: 0 };
}
