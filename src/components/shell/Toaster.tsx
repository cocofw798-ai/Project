"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Toaster as SonnerToaster, toast as sonner } from "sonner";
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

function ToastCard({ t, close }: { t: Toast; close: () => void }) {
  return (
    <div className={cx("flex w-[min(360px,calc(100vw-2rem))] gap-3 rounded-2xl border bg-surface p-3.5 shadow-xl", t.tone === "success" ? "border-success/40" : "border-border")}>
      <span className={cx("mt-0.5", t.tone === "success" ? "text-success" : "text-accent-text")}><Icon name={t.tone === "success" ? "trophy" : t.tone === "play" ? "paw" : "sparkle"} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-fg">{t.title}</p>
        {t.body && <p className="mt-0.5 text-xs text-muted">{t.body}</p>}
        {t.action && <Link href={t.action.href} onClick={close} className="mt-2 inline-block rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-fg hover:brightness-110">{t.action.label}</Link>}
      </div>
      <button aria-label="Dismiss" className="self-start text-subtle hover:text-fg" onClick={close}><Icon name="x" className="h-4 w-4" /></button>
    </div>
  );
}

/** Toasts stack at the bottom, above the bar; swipe one away or let it fade. */
export function Toaster() {
  useEffect(() => toastBus.on((t) => {
    sonner.custom((id) => <ToastCard t={t} close={() => sonner.dismiss(id)} />, { duration: t.action ? 9000 : 5200 });
  }), []);
  return (
    <>
    <ToyUnlockWatcher />
    <FocusTicker />
    <SonnerToaster position="bottom-center" visibleToasts={3} gap={10} offset={{ bottom: 24 }} mobileOffset={{ bottom: "calc(6.5rem + env(safe-area-inset-bottom))" }} toastOptions={{ unstyled: true }} />
    </>
  );
}
