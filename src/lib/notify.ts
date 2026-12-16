"use client";
import { catName } from "@/components/companion/cats";
import { dayKey, streak } from "./progress";
import type { AppState } from "./state-types";

/**
 * Cat notifications on this phone. The choice (on/off, the hour) is kept on the
 * device next to the app's own storage; the server only learns what it needs to
 * pick the day's line: which cat, its name, the hour, the time zone, the streak
 * and the last day studied.
 */
const KEY = "pawprint.notify";
export type NotifyConfig = { on: boolean; hour: number; endpoint: string | null; sentInfo?: string };

export function notifyConfig(): NotifyConfig {
  try { return { on: false, hour: 18, endpoint: null, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; }
  catch { return { on: false, hour: 18, endpoint: null }; }
}
function saveConfig(c: NotifyConfig) { localStorage.setItem(KEY, JSON.stringify(c)); }

export const notifySupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function info(s: AppState, hour: number) {
  const days = [...s.studyDays].sort();
  return {
    cat: s.companion.catId,
    name: catName(s.companion.catId, s.companion.names),
    hour,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    streak: streak(s.studyDays, s.prefs.streaks.relaxed),
    lastStudy: days[days.length - 1] ?? "",
    lastOpen: dayKey(),
  };
}

async function post(body: unknown) {
  const r = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json().catch(() => ({ ok: false })) as Promise<{ ok: boolean; error?: string; known?: boolean; result?: string }>;
}

function keyBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** Ask permission and sign this phone up. Returns an error message, or null when it worked. */
export async function enableNotifications(s: AppState, hour: number): Promise<string | null> {
  if (!notifySupported()) return "This browser can't show notifications.";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return "Notifications are blocked. Allow them for Pawprint in your phone's settings, then try again.";
  const k = await fetch("/api/push").then((r) => r.json()).catch(() => null) as { ok: boolean; key?: string; error?: string } | null;
  if (!k?.ok || !k.key) return k?.error ?? "Couldn't reach the server. Check your connection.";
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(k.key) });
  const i = info(s, hour);
  const res = await post({ action: "subscribe", sub: sub.toJSON(), info: i });
  if (!res.ok) return res.error ?? "Couldn't sign up for messages.";
  saveConfig({ on: true, hour, endpoint: sub.endpoint, sentInfo: JSON.stringify(i) });
  return null;
}

export async function disableNotifications() {
  const c = notifyConfig();
  saveConfig({ ...c, on: false, endpoint: null });
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    await sub?.unsubscribe();
  } catch { /* already gone */ }
  if (c.endpoint) await post({ action: "unsubscribe", endpoint: c.endpoint }).catch(() => undefined);
}

export async function setNotifyHour(s: AppState, hour: number) {
  const c = notifyConfig();
  saveConfig({ ...c, hour });
  if (c.on) await syncNotifyInfo(s, true);
}

export async function testNotification(): Promise<string | null> {
  const c = notifyConfig();
  if (!c.endpoint) return "Turn messages on first.";
  const r = await post({ action: "test", endpoint: c.endpoint });
  if (!r.ok) return r.error ?? "Couldn't send.";
  return r.result === "ok" ? null : "Your phone didn't accept it. Try turning messages off and on again.";
}

/** Keep the server up to date (cat, name, streak, last opened). At most once a day unless something changed. */
export async function syncNotifyInfo(s: AppState, force = false) {
  const c = notifyConfig();
  if (!c.on || !c.endpoint || !notifySupported()) return;
  const i = JSON.stringify(info(s, c.hour));
  if (!force && i === c.sentInfo) return;
  const r = await post({ action: "update", endpoint: c.endpoint, info: JSON.parse(i) }).catch(() => null);
  if (!r?.ok) return;
  if (r.known === false) {
    // The server forgot this phone (or the subscription changed): sign up again quietly.
    if (Notification.permission === "granted") await enableNotifications(s, c.hour);
    return;
  }
  saveConfig({ ...c, sentInfo: i });
}
