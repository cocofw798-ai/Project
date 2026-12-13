/**
 * Leaderboard rules, kept apart from the database so they can be unit-tested.
 *
 * Each player's phone sends its totals (lessons finished, seconds studied) and its last
 * eight days, day by day. The server keeps the totals and works out "this week" itself,
 * so a week always starts on Monday in Toronto for everyone.
 */
export const NAME_MIN = 3;
export const NAME_MAX = 20;
const NAME_RE = /^[A-Za-z0-9_.]+$/;
/** Generous ceilings: nobody finishes this many lessons, or studies this long, for real. */
export const MAX_LESSONS = 2000;
export const MAX_TOTAL_SECONDS = 20_000 * 3600;
const DAY_S = 86_400;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Slack for clocks and the gap between syncs, on top of the real time that has passed. */
const SLACK_S = 300;

export type Recent = { days: Record<string, number>; lessons: Record<string, number> };
export type Stats = { lessons: number; seconds: number; recent: Recent };
export type Row = { id: string; name: string; cat: string; lessons: number; seconds: number; recent: Recent; updated_at: Date };
export type PublicRow = { id: string; name: string; cat: string; lessons: number; seconds: number; weekLessons: number; weekSeconds: number };

const CATS = new Set(["black", "orange", "white"]);
export const cleanCat = (v: unknown) => (typeof v === "string" && CATS.has(v) ? v : "orange");

/** A username, or an error message for the person. */
export function checkName(v: unknown): { ok: true; name: string } | { ok: false; error: string } {
  const name = typeof v === "string" ? v.trim() : "";
  if (name.length < NAME_MIN || name.length > NAME_MAX) return { ok: false, error: `Pick a name ${NAME_MIN} to ${NAME_MAX} characters long.` };
  if (!NAME_RE.test(name)) return { ok: false, error: "Use letters, numbers, dots or underscores." };
  return { ok: true, name };
}
export const nameKey = (name: string) => name.toLowerCase();

const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);

function cleanMap(v: unknown, max: number): Record<string, number> {
  const out: Record<string, number> = {};
  if (!v || typeof v !== "object") return out;
  const entries = Object.entries(v as Record<string, unknown>).filter(([k]) => DAY_RE.test(k)).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 8);
  for (const [k, n] of entries) { const x = int(n, max); if (x) out[k] = x; }
  return out;
}

/** Whatever a phone sent, made safe: numbers in range, at most eight recent days. */
export function cleanStats(v: unknown): Stats {
  const r = (v && typeof v === "object" ? v : {}) as { lessons?: unknown; seconds?: unknown; recent?: { days?: unknown; lessons?: unknown } };
  return {
    lessons: int(r.lessons, MAX_LESSONS),
    seconds: int(r.seconds, MAX_TOTAL_SECONDS),
    recent: { days: cleanMap(r.recent?.days, DAY_S), lessons: cleanMap(r.recent?.lessons, 200) },
  };
}

/**
 * New totals can't run ahead of the clock: study time grows at most by the time that has
 * really passed since the last sync (plus a little slack). Totals never go down, so a
 * reinstalled phone doesn't wipe a score (a restored backup carries on from it).
 */
export function capStats(prev: { lessons: number; seconds: number; updated_at: Date } | null, next: Stats, now = new Date()): Stats {
  if (!prev) return next;
  const elapsed = Math.max(0, (now.getTime() - prev.updated_at.getTime()) / 1000);
  return {
    lessons: Math.max(prev.lessons, Math.min(next.lessons, prev.lessons + 50)),
    seconds: Math.max(prev.seconds, Math.min(next.seconds, prev.seconds + Math.ceil(elapsed) + SLACK_S)),
    recent: next.recent,
  };
}

/** The date in Toronto, as YYYY-MM-DD. */
export function torontoDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
/** Monday of this week in Toronto, as YYYY-MM-DD. */
export function weekStartToronto(now = new Date()): string {
  const [y, m, d] = torontoDay(now).split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

/** What the board shows for one player: totals and this week (days from Monday on). */
export function toPublic(r: Row, week: string): PublicRow {
  const sum = (m: Record<string, number>) => Object.entries(m ?? {}).reduce((a, [k, v]) => (k >= week ? a + v : a), 0);
  return {
    id: r.id, name: r.name, cat: r.cat, lessons: r.lessons, seconds: r.seconds,
    weekLessons: Math.min(r.lessons, sum(r.recent?.lessons)), weekSeconds: Math.min(7 * DAY_S, r.seconds, sum(r.recent?.days)),
  };
}
