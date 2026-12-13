import { dayKey } from "./progress";
import type { AppState, FocusTimer } from "./state-types";
import { getState, update } from "./store";
import { creditFocusBlock } from "./study-time";

/** Lengths offered on the timer page, in minutes: focus, then break. */
export const PRESETS: { focus: number; rest: number; label: string }[] = [
  { focus: 15, rest: 3, label: "Short" },
  { focus: 25, rest: 5, label: "Classic" },
  { focus: 45, rest: 10, label: "Deep" },
];

const MIN = 60_000;

/** Milliseconds left in the current phase (0 when idle or overdue). */
export function timeLeft(t: FocusTimer, now = Date.now()): number {
  if (t.phase === "idle") return 0;
  if (t.pausedLeft != null) return t.pausedLeft;
  return t.endsAt ? Math.max(0, Date.parse(t.endsAt) - now) : 0;
}
export function phaseLength(t: FocusTimer): number {
  return (t.phase === "break" ? t.breakMin : t.focusMin) * MIN;
}
export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60), s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
export function focusToday(s: AppState, now = new Date()): number {
  return s.timer.days[dayKey(now)] ?? 0;
}

export function setLengths(focusMin: number, breakMin: number) {
  update((d) => {
    d.timer.focusMin = focusMin;
    d.timer.breakMin = breakMin;
  });
}
export function startFocus(now = Date.now()) {
  update((d) => {
    d.timer.phase = "focus";
    d.timer.endsAt = new Date(now + d.timer.focusMin * MIN).toISOString();
    d.timer.pausedLeft = null;
  });
}
export function startBreak(now = Date.now()) {
  update((d) => {
    d.timer.phase = "break";
    d.timer.endsAt = new Date(now + d.timer.breakMin * MIN).toISOString();
    d.timer.pausedLeft = null;
  });
}
export function pauseTimer(now = Date.now()) {
  update((d) => {
    if (d.timer.phase === "idle" || d.timer.pausedLeft != null) return;
    d.timer.pausedLeft = timeLeft(d.timer, now);
    d.timer.endsAt = null;
  });
}
export function resumeTimer(now = Date.now()) {
  update((d) => {
    if (d.timer.pausedLeft == null) return;
    d.timer.endsAt = new Date(now + d.timer.pausedLeft).toISOString();
    d.timer.pausedLeft = null;
  });
}
export function stopTimer() {
  update((d) => {
    d.timer.phase = "idle";
    d.timer.endsAt = null;
    d.timer.pausedLeft = null;
  });
}

/**
 * The current phase has run out: a finished focus block is counted and the break starts;
 * a finished break goes back to idle. Returns what just ended, or null if nothing has.
 */
export function finishPhaseIfDue(now = Date.now()): "focus" | "break" | null {
  const t = getState().timer;
  if (t.phase === "idle" || t.pausedLeft != null || !t.endsAt || Date.parse(t.endsAt) > now) return null;
  const ended = t.phase;
  update((d) => {
    if (ended === "focus") {
      creditFocusBlock(d, d.timer.done + 1, d.timer.focusMin, new Date(now));
      d.timer.done += 1;
      d.timer.minutes += d.timer.focusMin;
      const k = dayKey(new Date(now));
      d.timer.days[k] = (d.timer.days[k] ?? 0) + 1;
      if (!d.studyDays.includes(k)) d.studyDays.push(k);
      // The break starts from when focus ended, so a tab left in the background catches up honestly.
      const breakEnds = Date.parse(t.endsAt!) + d.timer.breakMin * MIN;
      if (breakEnds > now) {
        d.timer.phase = "break";
        d.timer.endsAt = new Date(breakEnds).toISOString();
      } else {
        d.timer.phase = "idle";
        d.timer.endsAt = null;
      }
    } else {
      d.timer.phase = "idle";
      d.timer.endsAt = null;
    }
    d.timer.pausedLeft = null;
  });
  return ended;
}
