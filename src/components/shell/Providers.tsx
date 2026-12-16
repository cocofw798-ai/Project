"use client";
import { usePathname } from "next/navigation";
import { Celebrate } from "./Celebrate";
import { useEffect, useRef, type ReactNode } from "react";
import { setLanguage } from "@/i18n";
import { syncBoard } from "@/lib/board";
import { syncNotifyInfo } from "@/lib/notify";
import { companionBus } from "@/lib/events";
import { startLetterLock } from "@/lib/letter-lock";
import { askToKeepData, isInstalledApp } from "@/lib/persist";
import { playSound, unlockAudio } from "@/lib/sound";
import { TICK_MS, tickStudy } from "@/lib/study-time";
import { hydrateStore, useAppState, useHydrated } from "@/lib/store";
import { themeVars } from "@/lib/theme";
import { setFestiveSound } from "@/lib/sound";
import { useFestive } from "@/components/festive/useFestive";

function ThemeController() {
  const s = useAppState();
  const hydrated = useHydrated();
  const { theme, mode, customAccent, textScale, reducedMotion, interfaceLanguage } = s.prefs;
  // At Christmas the whole app wears Christmas colours, over whichever theme is chosen.
  const festive = useFestive().on;
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    const apply = () => {
      const resolved = mode === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : mode;
      const vars = festive ? themeVars("christmas", resolved, null) : themeVars(theme, resolved, customAccent);
      if (festive) root.dataset.festive = "on"; else delete root.dataset.festive;
      setFestiveSound(festive);
      for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
      root.dataset.mode = resolved;
      root.dataset.theme = theme;
      // Keep the browser's view of our colour scheme in step, so it never recolours the page.
      document.querySelector('meta[name="color-scheme"]')?.setAttribute("content", `only ${resolved}`);
      root.style.fontSize = `${16 * textScale}px`;
      if (reducedMotion === "on") root.dataset.reducedMotion = "on"; else delete root.dataset.reducedMotion;
    };
    apply();
    setLanguage(interfaceLanguage);
    if (mode !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: light)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [hydrated, theme, mode, customAccent, textScale, reducedMotion, interfaceLanguage, festive]);
  return null;
}

/** Answer and milestone sounds (and a short buzz on phones), whichever page or cat is showing. */
function SoundController() {
  const s = useAppState();
  const prefs = useRef(s.prefs);
  useEffect(() => { prefs.current = s.prefs; }, [s.prefs]);
  // Android only: iPhones and laptops have no vibration API. Off in focus mode, like sound.
  const buzz = (pattern: number[]) => {
    if (prefs.current.sound.vibrate === false || prefs.current.focusMode) return;
    try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
  };
  useEffect(() => companionBus.on((e) => {
    if (e === "correct") { playSound("correct", prefs.current); buzz([14]); }
    else if (e === "wrong") { playSound("wrong", prefs.current); buzz([30, 70, 30]); }
    else if (e === "lesson-complete" || e === "mastery" || e === "project-complete" || e === "achievement") playSound("complete", prefs.current);
  }), []);
  return null;
}

/** Counts study time while the app is on screen (see study-time.ts). */
function StudyClock() {
  const path = usePathname();
  const pathRef = useRef(path);
  useEffect(() => { pathRef.current = path; }, [path]);
  useEffect(() => {
    let lastActive = Date.now();
    let last = Date.now();
    const active = () => { lastActive = Date.now(); };
    const events = ["pointerdown", "keydown", "scroll", "wheel", "touchstart"] as const;
    for (const e of events) window.addEventListener(e, active, { passive: true, capture: true });
    const id = window.setInterval(() => {
      const now = Date.now();
      tickStudy((now - last) / 1000, { path: pathRef.current, activeAgoMs: now - lastActive, visible: document.visibilityState === "visible" });
      last = now;
    }, TICK_MS);
    // Time away (phone locked, app in the background) never counts.
    const onShow = () => { if (document.visibilityState === "visible") last = Date.now(); };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      for (const e of events) window.removeEventListener(e, active, { capture: true });
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);
  return null;
}

/** Tells the cat post office about today (streak, cat, last opened), so tonight's message fits. */
function NotifySync() {
  const s = useAppState();
  const hydrated = useHydrated();
  const key = `${s.companion.catId}|${JSON.stringify(s.companion.names)}|${s.studyDays.length}`;
  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => void syncNotifyInfo(s), 3000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, key]);
  return null;
}

/** Keeps your leaderboard entry up to date, if you joined: on start, every few minutes, and when you leave the app. */
function BoardSync() {
  useEffect(() => {
    const first = window.setTimeout(() => void syncBoard({ force: true }), 4000);
    const id = window.setInterval(() => { if (document.visibilityState === "visible") void syncBoard(); }, 180_000);
    const onHide = () => { if (document.visibilityState === "hidden") void syncBoard({ force: true, keepalive: true }); };
    document.addEventListener("visibilitychange", onHide);
    return () => { window.clearTimeout(first); window.clearInterval(id); document.removeEventListener("visibilitychange", onHide); };
  }, []);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    hydrateStore();
    // A visit from her personal link unlocks the birthday letter on this device.
    startLetterLock();
    // The installed app asks the browser to keep its storage for good (Chrome grants this without a prompt).
    if (isInstalledApp()) void askToKeepData();
    // Offline support for the installed app. Skipped in development, where a
    // cached page would hide your edits.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => undefined);
    }
    // Audio may only start after a user gesture.
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);
  return (
    <>
      <ThemeController />
      <SoundController />
      <StudyClock />
      <BoardSync />
      <NotifySync />
      {children}
      <Celebrate />
    </>
  );
}
