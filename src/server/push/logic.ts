import { pickNote, type NoteKind } from "@/lib/cat-notes";
import type { CatId } from "@/lib/state-types";

/** What the phone tells the server about itself. Everything is checked; nothing is trusted. */
export type SubInfo = { cat: CatId; name: string; hour: number; tz: string; streak: number; lastStudy: string; lastOpen: string };
export type PushSub = { endpoint: string; keys: { p256dh: string; auth: string } };

const CATS: CatId[] = ["black", "orange", "white"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function cleanSub(v: unknown): PushSub | null {
  const s = v as PushSub | null;
  if (!s || typeof s.endpoint !== "string" || s.endpoint.length > 1000) return null;
  try { if (new URL(s.endpoint).protocol !== "https:") return null; } catch { return null; }
  const k = s.keys;
  if (!k || typeof k.p256dh !== "string" || typeof k.auth !== "string" || k.p256dh.length > 200 || k.auth.length > 100) return null;
  return { endpoint: s.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } };
}

export function validTz(tz: unknown): string {
  if (typeof tz !== "string" || tz.length > 64) return "America/Toronto";
  try { new Intl.DateTimeFormat("en", { timeZone: tz }); return tz; } catch { return "America/Toronto"; }
}

export function cleanInfo(v: Record<string, unknown>): SubInfo {
  const cat = CATS.includes(v.cat as CatId) ? (v.cat as CatId) : "black";
  const name = typeof v.name === "string" ? v.name.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 24) : "";
  const hour = Number.isInteger(v.hour) && (v.hour as number) >= 0 && (v.hour as number) <= 23 ? (v.hour as number) : 18;
  const streak = Number.isInteger(v.streak) && (v.streak as number) >= 0 ? Math.min(v.streak as number, 10000) : 0;
  const date = (x: unknown) => (typeof x === "string" && DATE.test(x) ? x : "");
  return { cat, name, hour, tz: validTz(v.tz), streak, lastStudy: date(v.lastStudy), lastOpen: date(v.lastOpen) };
}

/** The local date and hour in a time zone. */
export function localNow(tz: string, now = new Date()): { date: string; hour: number } {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** Which message (if any) is due now. Null when it isn't time yet or today's was sent. */
export function dueNote(info: SubInfo, lastSent: string, seq: number, now = new Date()): { kind: NoteKind; title: string; body: string; date: string } | null {
  const { date, hour } = localNow(info.tz, now);
  if (lastSent === date || hour < info.hour) return null;
  let kind: NoteKind = "daily";
  if (info.lastOpen && daysBetween(info.lastOpen, date) >= 3) kind = "comeback";
  else if (info.streak > 0 && info.lastStudy !== date) kind = "streak";
  const title = info.name || ({ black: "Ink", orange: "Marmalade", white: "Quill" } as const)[info.cat];
  return { kind, title, body: pickNote(info.cat, kind, seq), date };
}
