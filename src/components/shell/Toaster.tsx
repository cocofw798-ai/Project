"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { companionBus, toast, toastBus, type Toast } from "@/lib/events";
import { Icon, cx } from "@/components/ui";
import { markToysAnnounced } from "@/lib/actions";
import { playSound } from "@/lib/sound";
import { getState, useAppState, useHydrated } from "@/lib/store";
import { finishPhaseIfDue } from "@/lib/timer";
import { TOY_BY_ID, stopsFinished, unlockedToys } from "@/lib/toys";
import { catName } from "@/components/companion/cats";

/** Ends timer phases on whatever page is open: counts the block, starts the break, says so. */
function FocusTicker() {
  const s = useAppState();
  const hydrated = useHydrated();
  const t = s.timer;
  const running = hydrated && t.phase !== "idle" && t.pausedLeft == null;
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const ended = finishPhaseIfDue();
      if (!ended) return;
      const st = getState();
      const name = catName(st.companion.catId, st.companion.names);
      if (ended === "focus") {
        playSound("complete", st.prefs);
        companionBus.emit("achievement");
        toast({
          tone: "play",
          title: `Focus done: ${st.timer.focusMin} minutes`,
          body: st.timer.phase === "break" ? `${name} earned a treat and wants to play. Take ${st.timer.breakMin} minutes.` : `${name} earned a treat.`,
          action: { label: `Play with ${name}`, href: "/play" },
        });
      } else {
        playSound("chime", st.prefs);
        toast({ tone: "info", title: "Break's over", body: "Ready for another focus block?", action: { label: "Start focus", href: "/focus" } });
      }
    };
    // The first check waits a moment so the toaster below is listening.
    const first = window.setTimeout(tick, 400);
    const id = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(id); };
  }, [running, t.endsAt]);
  return null;
}

/** Says so, once, when finishing stops unlocks a new toy for the companion. */
function ToyUnlockWatcher() {
  const s = useAppState();
  const hydrated = useHydrated();
  const done = stopsFinished(s);
  useEffect(() => {
    if (!hydrated || !s.profile.onboarded) return;
    const fresh = unlockedToys(s, done).map((id) => TOY_BY_ID[id]).filter((t) => t.unlockAt > 0 && !s.play.announced.includes(t.id));
    if (!fresh.length) return;
    markToysAnnounced(fresh.map((t) => t.id));
    const name = catName(s.companion.catId, s.companion.names);
    const list = fresh.map((t) => t.name.toLowerCase());
    const joined = list.length === 1 ? list[0] : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
    // A moment after: the toaster below starts listening after this effect, and the page has settled.
    window.setTimeout(() => {
      playSound("unlock", s.prefs);
      companionBus.emit("achievement");
      toast({
      tone: "play",
      title: fresh.length === 1 ? `New toy: ${fresh[0].name}` : `${fresh.length} new toys for ${name}`,
      body: fresh.length === 1 ? `${fresh[0].blurb} ${name} is waiting to try it.` : `The ${joined} are in the toy box.`,
      action: { label: "Play now", href: "/play" },
      });
    }, 700);
  }, [hydrated, done, s]);
  return null;
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  // Toasts on their way out: they slide away before they're removed.
  const [leaving, setLeaving] = useState<number[]>([]);
  const dismiss = (id: number) => {
    setLeaving((l) => (l.includes(id) ? l : [...l, id]));
    window.setTimeout(() => { setItems((xs) => xs.filter((x) => x.id !== id)); setLeaving((l) => l.filter((x) => x !== id)); }, 220);
  };
  useEffect(() => toastBus.on((t) => {
    setItems((xs) => [...xs.slice(-2), t]);
    setTimeout(() => dismiss(t.id), t.action ? 9000 : 5200);
  }), []);
  return (
    <>
    <ToyUnlockWatcher />
    <FocusTicker />
    <div className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cx(leaving.includes(t.id) ? "toast-out" : "toast-in", "pointer-events-auto flex gap-3 rounded-xl border bg-surface p-3.5 shadow-lg", t.tone === "success" ? "border-success/40" : "border-border")}>
          <span className={cx("mt-0.5", t.tone === "success" ? "text-success" : "text-accent-text")}><Icon name={t.tone === "success" ? "trophy" : t.tone === "play" ? "paw" : "sparkle"} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t.title}</p>
            {t.body && <p className="text-xs text-muted mt-0.5">{t.body}</p>}
            {t.action && <Link href={t.action.href} onClick={() => dismiss(t.id)} className="mt-2 inline-block rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-fg hover:brightness-110">{t.action.label}</Link>}
          </div>
          <button aria-label="Dismiss" className="text-subtle hover:text-fg" onClick={() => dismiss(t.id)}><Icon name="x" className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
    </>
  );
}
