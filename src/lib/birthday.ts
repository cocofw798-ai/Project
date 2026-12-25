import type { AppState } from "./state-types";
import { isHerDevice } from "./letter-lock";

/**
 * The birthday: 8 December, in Toronto. Months are 0-based in Date, so December is 11.
 * Everything about it is shown only on her device (see letter-lock.ts).
 */
export const BIRTHDAY = { month: 11, day: 8, year: 2026, timeZone: "America/Toronto" } as const;

/**
 * The calendar date in Toronto (she's in Milton, Ontario), whatever time zone the phone is set to.
 * `month` is 0-based, like Date.getMonth().
 */
export function torontoDate(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: BIRTHDAY.timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get("year"), month: get("month") - 1, day: get("day") };
}

/** Midnight in Toronto at the start of a date, as a timestamp (tries both EST and EDT offsets). */
function torontoMidnight(year: number, month: number, day: number): number {
  for (const offsetHours of [5, 4]) {
    const t = Date.UTC(year, month, day, offsetHours);
    const d = torontoDate(new Date(t));
    const hour = Number(new Intl.DateTimeFormat("en-CA", { timeZone: BIRTHDAY.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(t)));
    if (d.year === year && d.month === month && d.day === day && hour === 0) return t;
  }
  return Date.UTC(year, month, day, 5);
}


const PREVIEW_KEY = "pawprint.birthdayPreview";

/**
 * Re-check the date once a minute, and straight away when the app comes back to the
 * front (a phone pauses timers in the background, so midnight may pass unseen).
 */
export function subscribeClock(cb: () => void) {
  const id = window.setInterval(cb, 60_000);
  const onShow = () => { if (document.visibilityState === "visible") cb(); };
  document.addEventListener("visibilitychange", onShow);
  window.addEventListener("focus", cb);
  return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onShow); window.removeEventListener("focus", cb); };
}

/** `?birthday=preview` turns birthday mode on in this tab only, without marking the letter as read. */
export function readPreviewFlag(): boolean {
  // Only on her device, so nobody else can call the letter up early.
  if (typeof window === "undefined" || !isHerDevice()) return false;
  try {
    const q = new URLSearchParams(window.location.search).get("birthday");
    if (q === "preview") sessionStorage.setItem(PREVIEW_KEY, "1");
    if (q === "off") sessionStorage.removeItem(PREVIEW_KEY);
    return sessionStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/** Is it her birthday (any year), in Toronto? */
export function isBirthday(now = new Date()): boolean {
  const d = torontoDate(now);
  return d.month === BIRTHDAY.month && d.day === BIRTHDAY.day;
}

/**
 * The envelope waits from midnight in Toronto on the birthday until it is opened,
 * for two weeks, in case the app isn't opened on the day itself.
 */
export function envelopeWaiting(s: AppState, now = new Date(), preview = false, hers = isHerDevice()): boolean {
  if (!hers) return false;
  if (preview) return true;
  if (s.birthday.openedAt) return false;
  const from = torontoMidnight(BIRTHDAY.year, BIRTHDAY.month, BIRTHDAY.day);
  const until = from + 14 * 86_400_000;
  const t = now.getTime();
  return t >= from && t < until;
}

/** The keepsakes (letter, reasons, coupon) can be opened any time from midnight on the birthday, forever, on her device. */
export function keepsakesOpen(now = new Date(), preview = false, hers = isHerDevice()): boolean {
  if (!hers) return false;
  return preview || now.getTime() >= torontoMidnight(BIRTHDAY.year, BIRTHDAY.month, BIRTHDAY.day);
}

/** The Christmas letter can be read from midnight on Christmas Day in Toronto, then kept forever, on her device. */
export function christmasLetterOpen(now = new Date(), hers = isHerDevice()): boolean {
  return hers && now.getTime() >= torontoMidnight(2026, 11, 25);
}

/** The letter was rewritten that day: reading the earlier version doesn't count as opening this one. */
const CHRISTMAS_LETTER_REVISED = "2026-12-25T09:25:00.000Z";

/** Its envelope waits from Christmas Day until it is opened, for two weeks. */
export function christmasEnvelopeWaiting(s: AppState, now = new Date(), hers = isHerDevice()): boolean {
  if ((s.birthday.christmasOpenedAt ?? "") >= CHRISTMAS_LETTER_REVISED || !christmasLetterOpen(now, hers)) return false;
  return now.getTime() < torontoMidnight(2026, 11, 25) + 14 * 86_400_000;
}

/** The party hat comes out on the birthday itself, every year. */
export function hatDay(now = new Date(), preview = false, hers = isHerDevice()): boolean {
  if (!hers) return false;
  return preview || isBirthday(now);
}

/**
 * One reason a day, from the birthday on: the same one all day (Toronto days), the next one tomorrow,
 * round and round. The last `ending` lines close the note, so they aren't used.
 */
export function reasonOfTheDay(reasons: readonly string[], now = new Date(), ending = 2): { text: string; index: number } | null {
  const pool = reasons.slice(0, Math.max(0, reasons.length - ending));
  if (!pool.length) return null;
  const d = torontoDate(now);
  const days = Math.floor((Date.UTC(d.year, d.month, d.day) - Date.UTC(BIRTHDAY.year, BIRTHDAY.month, BIRTHDAY.day)) / 86_400_000);
  const index = ((days % pool.length) + pool.length) % pool.length;
  return { text: pool[index], index };
}
