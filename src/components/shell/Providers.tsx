"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { setLanguage } from "@/i18n";
import { companionBus } from "@/lib/events";
import { startLetterLock } from "@/lib/letter-lock";
import { playSound, unlockAudio } from "@/lib/sound";
import { hydrateStore, useAppState, useHydrated } from "@/lib/store";
import { themeVars } from "@/lib/theme";

function ThemeController() {
  const s = useAppState();
  const hydrated = useHydrated();
  const { theme, mode, customAccent, textScale, reducedMotion, interfaceLanguage } = s.prefs;
  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    const apply = () => {
      const resolved = mode === "system" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : mode;
      const vars = themeVars(theme, resolved, customAccent);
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
  }, [hydrated, theme, mode, customAccent, textScale, reducedMotion, interfaceLanguage]);
  return null;
}

/** Answer and milestone sounds, whichever page or cat is showing. */
function SoundController() {
  const s = useAppState();
  const prefs = useRef(s.prefs);
  useEffect(() => { prefs.current = s.prefs; }, [s.prefs]);
  useEffect(() => companionBus.on((e) => {
    if (e === "correct") playSound("correct", prefs.current);
    else if (e === "wrong") playSound("wrong", prefs.current);
    else if (e === "lesson-complete" || e === "mastery" || e === "project-complete" || e === "achievement") playSound("complete", prefs.current);
  }), []);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    hydrateStore();
    // A visit from her personal link unlocks the birthday letter on this device.
    startLetterLock();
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
      {children}
    </>
  );
}
