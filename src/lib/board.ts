"use client";
import { dayKey } from "./progress";
import type { AppState } from "./state-types";
import { lessonsFinished, totalStudySeconds } from "./study-time";
import { getState } from "./store";

/**
 * The leaderboard, from the phone's side. Joining is optional: until you pick a name,
 * nothing about you leaves this device. Once you join, only your name, your cat, how many
 * lessons you've finished and how long you've studied are sent, now and then.
 *
 * Your entry is tied to a random token kept on this device (and in your backups),
 * so there's no password to remember.
 */
export type BoardAccount = { id: string; token: string; name: string };
export type BoardPlayer = { id: string; name: string; cat: string; lessons: number; seconds: number; weekLessons: number; weekSeconds: number };
export type BoardResult = { ok: true; week: string; players: BoardPlayer[] } | { ok: false; error: string; code?: string };

const KEY = "pawprint.board";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function boardAccount(): BoardAccount | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v.token === "string" && typeof v.id === "string" && typeof v.name === "string" ? v : null;
  } catch { return null; }
}
export function setBoardAccount(a: BoardAccount | null) {
  try { if (a) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); } catch { /* private mode */ }
  cached = undefined;
  notify();
}
let cached: BoardAccount | null | undefined;
/** For useSyncExternalStore: the same object until it changes. */
export const boardAccountSnapshot = () => (cached === undefined ? (cached = boardAccount()) : cached);
export function subscribeBoard(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cached = undefined; cb(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}

/** What gets sent: totals and the last eight days. */
export function boardStats(s: AppState = getState(), now = new Date()) {
  const keep = new Set(Array.from({ length: 8 }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i))));
  const days: Record<string, number> = {};
  for (const [k, v] of Object.entries(s.study.days)) if (keep.has(k)) days[k] = v;
  const lessons: Record<string, number> = {};
  for (const l of Object.values(s.lessons)) {
    if (!l.completedAt) continue;
    const k = dayKey(new Date(l.completedAt));
    if (keep.has(k)) lessons[k] = (lessons[k] ?? 0) + 1;
  }
  return { lessons: lessonsFinished(s), seconds: totalStudySeconds(s), recent: { days, lessons } };
}

async function post(body: Record<string, unknown>, keepalive = false) {
  const res = await fetch("/api/board", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive });
  const data = await res.json().catch(() => ({ ok: false, error: "No answer from the server." }));
  return data as { ok: boolean; error?: string; code?: string; id?: string; token?: string; name?: string };
}

export async function fetchBoard(): Promise<BoardResult> {
  try {
    const res = await fetch("/api/board", { cache: "no-store" });
    return (await res.json()) as BoardResult;
  } catch {
    return { ok: false, error: "You're offline. The leaderboard needs a connection.", code: "offline" };
  }
}

export async function joinBoard(name: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const s = getState();
    const r = await post({ action: "join", name, cat: s.companion.catId, stats: boardStats(s) });
    if (!r.ok || !r.id || !r.token) return { ok: false, error: r.error ?? "Couldn't join. Try again." };
    setBoardAccount({ id: r.id, token: r.token, name: r.name ?? name });
    return { ok: true };
  } catch { return { ok: false, error: "You're offline. Joining needs a connection." }; }
}

export async function renameOnBoard(name: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const a = boardAccount();
  if (!a) return { ok: false, error: "You're not on the leaderboard." };
  try {
    const r = await post({ action: "rename", token: a.token, name });
    if (!r.ok) return { ok: false, error: r.error ?? "Couldn't change your name." };
    setBoardAccount({ ...a, name: r.name ?? name });
    return { ok: true };
  } catch { return { ok: false, error: "You're offline. Try again with a connection." }; }
}

export async function leaveBoard(): Promise<boolean> {
  const a = boardAccount();
  if (!a) return true;
  try {
    const r = await post({ action: "leave", token: a.token });
    if (!r.ok) return false;
  } catch { return false; }
  setBoardAccount(null);
  return true;
}

let lastSync = 0;
/** Send this device's totals, if it has joined. Quietly does nothing offline. */
export async function syncBoard(opts: { force?: boolean; keepalive?: boolean } = {}) {
  const a = boardAccount();
  if (!a) return;
  if (!opts.force && Date.now() - lastSync < 60_000) return;
  lastSync = Date.now();
  try {
    const s = getState();
    const r = await post({ action: "sync", token: a.token, cat: s.companion.catId, stats: boardStats(s) }, opts.keepalive);
    // Left on another device (or removed): forget the entry here too.
    if (!r.ok && r.code === "unknown") setBoardAccount(null);
  } catch { /* offline: next time */ }
}
