"use client";
import { DISCIPLINES, LESSONS, PROJECTS, SUBJECTS, lessonExercises } from "@/content";
import { stopId } from "@/lib/path";

/** Every page worth having without a connection: lessons, their trail stops, subjects, labs and the main screens. */
export function offlinePages(): string[] {
  const pages = ["/", "/path", "/path/review", "/play", "/progress", "/curriculum", "/saved", "/focus", "/settings", "/search", "/labs", "/coding", "/explore", "/projects"];
  for (const lab of ["data-structures", "algorithms", "logic", "architecture", "operating-systems", "networking"]) pages.push(`/labs/${lab}`);
  for (const l of LESSONS) {
    pages.push(`/lessons/${l.id}`);
    const ex = lessonExercises(l);
    if (ex.some((e) => !e.mastery)) pages.push(`/path/${stopId(l.id, "practice")}`);
    if (ex.some((e) => e.mastery)) pages.push(`/path/${stopId(l.id, "checkpoint")}`);
  }
  for (const s of SUBJECTS) pages.push(`/subjects/${s.id}`);
  for (const d of DISCIPLINES) pages.push(`/explore/${d.id}`);
  for (const p of PROJECTS) pages.push(`/projects/${p.id}`);
  return pages;
}

export type OfflineProgress = { done: number; total: number };
export type OfflineResult = { saved: number; failed: number; total: number };

const SAVED_AT = "pawprint.offlineSavedAt";
export const offlineSavedAt = (): string | null => { try { return localStorage.getItem(SAVED_AT); } catch { return null; } };

/** Ask the service worker to store every page. Resolves when it's done; null if offline saving isn't available here. */
export async function saveForOffline(onProgress: (p: OfflineProgress) => void): Promise<OfflineResult | null> {
  if (!("serviceWorker" in navigator)) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  const sw = reg?.active;
  if (!sw) return null;
  const urls = offlinePages();
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = (e: MessageEvent) => {
      const m = e.data as { type: string } & Partial<OfflineResult & OfflineProgress>;
      if (m.type === "offline-progress") onProgress({ done: m.done ?? 0, total: m.total ?? urls.length });
      if (m.type === "offline-done") {
        ch.port1.close();
        if ((m.saved ?? 0) > 0) { try { localStorage.setItem(SAVED_AT, new Date().toISOString()); } catch { /* private mode */ } }
        resolve({ saved: m.saved ?? 0, failed: m.failed ?? 0, total: m.total ?? urls.length });
      }
    };
    sw.postMessage({ type: "save-offline", urls }, [ch.port2]);
  });
}
