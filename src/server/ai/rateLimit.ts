import "server-only";

/**
 * Sliding-window limiter kept in memory. This protects a single server
 * instance; a multi-instance deployment should swap in a shared store
 * (e.g. Redis) behind the same function signature.
 */
const WINDOW_MS = 60_000;
const PER_WINDOW = Number(process.env.TUTOR_RATE_PER_MINUTE || 8);
const PER_DAY = Number(process.env.TUTOR_RATE_PER_DAY || 150);
const hits = new Map<string, number[]>();

export function rateLimit(key: string, now = Date.now()): { ok: true } | { ok: false; retryAfter: number } {
  const day = now - 86_400_000;
  const list = (hits.get(key) ?? []).filter((t) => t > day);
  const recent = list.filter((t) => t > now - WINDOW_MS);
  if (recent.length >= PER_WINDOW) return { ok: false, retryAfter: Math.ceil((recent[0] + WINDOW_MS - now) / 1000) };
  if (list.length >= PER_DAY) return { ok: false, retryAfter: Math.ceil((list[0] + 86_400_000 - now) / 1000) };
  list.push(now);
  hits.set(key, list);
  if (hits.size > 10_000) for (const [k, v] of hits) if (!v.some((t) => t > day)) hits.delete(k);
  return { ok: true };
}
