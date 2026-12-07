import type { AppState } from "./state-types";

/** Friend's birthday: 8 December. Months are 0-based in Date, so December is 11. */
export const BIRTHDAY = { name: "Friend", month: 11, day: 8, year: 2026 } as const;

/** The letter the cat brings. Written for Friend; grammar tidied, words kept. */
export const LETTER = {
  greeting: "[greeting removed]",
  paragraphs: [
    "[letter text removed]",
    "[letter text removed]",
    "[letter text removed]",
    "[letter text removed]",
    "[letter text removed]",
  ],
  closing: "[closing removed]",
} as const;

const PREVIEW_KEY = "pawprint.birthdayPreview";

/** `?birthday=preview` turns birthday mode on in this tab only, without marking the letter as read. */
export function readPreviewFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const q = new URLSearchParams(window.location.search).get("birthday");
    if (q === "preview") sessionStorage.setItem(PREVIEW_KEY, "1");
    if (q === "off") sessionStorage.removeItem(PREVIEW_KEY);
    return sessionStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/** Is it her birthday (any year), by the phone's own clock? */
export function isBirthday(now = new Date()): boolean {
  return now.getMonth() === BIRTHDAY.month && now.getDate() === BIRTHDAY.day;
}

/**
 * The envelope waits from the morning of the birthday until it is opened,
 * for two weeks, in case the app isn't opened on the day itself.
 */
export function envelopeWaiting(s: AppState, now = new Date(), preview = false): boolean {
  if (preview) return true;
  if (s.birthday.openedAt) return false;
  const from = new Date(BIRTHDAY.year, BIRTHDAY.month, BIRTHDAY.day).getTime();
  const until = from + 14 * 86_400_000;
  const t = now.getTime();
  return t >= from && t < until;
}

/** The party hat comes out on the birthday itself, every year. */
export function hatDay(now = new Date(), preview = false): boolean {
  return preview || isBirthday(now);
}
