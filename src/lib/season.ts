import { torontoDate } from "./birthday";

/**
 * The festive season, by the calendar in Toronto: 1 December to 6 January.
 * Unlike the birthday, this is for everyone, on every device.
 */
export function festiveSeason(now = new Date()): boolean {
  const d = torontoDate(now);
  return d.month === 11 || (d.month === 0 && d.day <= 6);
}

/** Sleeps until Christmas Day: 1 on Christmas Eve, 0 on the day, null outside 1–25 December. */
export function sleepsUntilChristmas(now = new Date()): number | null {
  const d = torontoDate(now);
  if (d.month !== 11 || d.day > 25) return null;
  return 25 - d.day;
}

/** A seasonal greeting for the dashboard heading on the days that have one, else null. */
export function seasonalGreeting(now = new Date()): string | null {
  const d = torontoDate(now);
  if (d.month === 11 && d.day === 24) return "Happy Christmas Eve";
  if (d.month === 11 && d.day === 25) return "Merry Christmas";
  if (d.month === 11 && d.day === 31) return "Happy New Year’s Eve";
  if (d.month === 0 && d.day === 1) return "Happy New Year";
  return null;
}

/** The countdown line under the dashboard heading, or null when there isn't one. */
export function countdownLine(now = new Date()): string | null {
  const n = sleepsUntilChristmas(now);
  if (n === null || n === 0) return null;
  return n === 1 ? "One more sleep until Christmas" : `${n} sleeps until Christmas`;
}

const PREVIEW_KEY = "pawprint.festivePreview";

/** `?festive=preview` shows the festive look in this tab out of season; `?festive=off` ends it. */
export function readFestivePreview(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const q = new URLSearchParams(window.location.search).get("festive");
    if (q === "preview") sessionStorage.setItem(PREVIEW_KEY, "1");
    if (q === "off") sessionStorage.removeItem(PREVIEW_KEY);
    return sessionStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}
