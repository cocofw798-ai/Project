import { dayKey } from "./progress";
import type { AppState } from "./state-types";
import { getState, update } from "./store";

/**
 * Study time: how long you actually spend studying, for the leaderboard and Progress.
 *
 * A clock ticks while the app is on screen. A tick counts when a lesson, practice stop,
 * lab or project is open and you have touched, scrolled or typed in the last two minutes,
 * or when a focus block is running (whatever page you're on). A focus block that finishes
 * counts in full, minus what the ticks already counted during it, so nothing counts twice.
 */
export const TICK_MS = 15_000;
export const IDLE_MS = 120_000;
/** A gap longer than this between ticks (the phone slept) is not counted. */
const MAX_TICK_S = 20;

const STUDY_PAGES = [/^\/lessons\//, /^\/path\/[^/]+/, /^\/labs\/[^/]+/, /^\/coding\/?$/, /^\/projects\/[^/]+/, /^\/subjects\/[^/]+/];
export const isStudyPage = (path: string) => STUDY_PAGES.some((re) => re.test(path));

const focusRunning = (s: AppState) => s.timer.phase === "focus" && s.timer.pausedLeft == null;

/** Count one tick of `seconds` if it is study time. Returns the seconds counted. */
export function tickStudy(seconds: number, ctx: { path: string; activeAgoMs: number; visible: boolean }, now = new Date()): number {
  if (!ctx.visible || seconds <= 0) return 0;
  const s = getState();
  const focus = focusRunning(s);
  if (!focus && !(isStudyPage(ctx.path) && ctx.activeAgoMs <= IDLE_MS)) return 0;
  const add = Math.min(MAX_TICK_S, Math.round(seconds));
  update((d) => {
    const k = dayKey(now);
    d.study.days[k] = (d.study.days[k] ?? 0) + add;
    if (focus) {
      const n = d.timer.done + 1;
      d.study.block = d.study.block?.n === n ? { n, seconds: d.study.block.seconds + add } : { n, seconds: add };
    }
  });
  return add;
}

/** A focus block has just finished (block number `n`): count what the ticks didn't. Call inside the update that finishes it. */
export function creditFocusBlock(d: AppState, n: number, focusMin: number, now: Date) {
  const counted = d.study.block?.n === n ? d.study.block.seconds : 0;
  const rest = Math.max(0, focusMin * 60 - counted);
  const k = dayKey(now);
  if (rest) d.study.days[k] = (d.study.days[k] ?? 0) + rest;
  d.study.block = null;
}

/** Monday of the week containing `d`, as YYYY-MM-DD (local time). */
export function weekStart(d = new Date()): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return dayKey(m);
}

export function totalStudySeconds(s: AppState): number {
  return s.study.before + Object.values(s.study.days).reduce((a, b) => a + b, 0);
}
export function weekStudySeconds(s: AppState, now = new Date()): number {
  const from = weekStart(now);
  return Object.entries(s.study.days).reduce((a, [k, v]) => (k >= from ? a + v : a), 0);
}
export const lessonsFinished = (s: AppState) => Object.values(s.lessons).filter((l) => l.completedAt).length;

/** "2h 05m", "45m", "0m". */
export function formatStudy(seconds: number): string {
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}
