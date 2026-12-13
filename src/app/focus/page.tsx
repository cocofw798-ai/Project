"use client";
import { useEffect, useState } from "react";
import { CatSvg } from "@/components/companion/CatSvg";
import { CAT_BY_ID, catName } from "@/components/companion/cats";
import { useAnimationAllowed } from "@/components/companion/Companion";
import { useCatBehavior } from "@/components/companion/useCatBehavior";
import { Button, ButtonLink, Card, Icon, PageHeader, cx } from "@/components/ui";
import { unlockAudio } from "@/lib/sound";
import { useAppState } from "@/lib/store";
import { PRESETS, focusToday, formatClock, pauseTimer, phaseLength, resumeTimer, setLengths, startBreak, startFocus, stopTimer, timeLeft } from "@/lib/timer";

export default function FocusPage() {
  const s = useAppState();
  return <FocusRoom key={s.companion.catId} />;
}

/** Re-renders once a second while the clock runs. */
function useNow(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return now;
}

function FocusRoom() {
  const s = useAppState();
  const t = s.timer;
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const animate = useAnimationAllowed();
  const paused = t.pausedLeft != null;
  const running = t.phase !== "idle" && !paused;
  const now = useNow(running);
  const b = useCatBehavior({ cat, animate, wander: false, stageWidth: 0, prefs: s.prefs, focus: t.phase === "focus" });

  const left = t.phase === "idle" ? t.focusMin * 60_000 : timeLeft(t, now);
  const total = t.phase === "idle" ? t.focusMin * 60_000 : phaseLength(t);
  const frac = total ? 1 - left / total : 0;
  const today = focusToday(s);

  // The time in the tab title, so it can be glanced at from another tab.
  useEffect(() => {
    if (t.phase === "idle") return;
    const before = document.title;
    document.title = `${formatClock(left)} ${t.phase === "focus" ? "Focus" : "Break"}${paused ? " (paused)" : ""}`;
    return () => { document.title = before; };
  }, [left, t.phase, paused]);

  // Ink loafs, Marmalade sleeps, Quill sits and keeps watch.
  const during = cat.focusPose === "curl" ? "napping" : cat.focusPose === "lie" ? "loafing quietly" : "keeping watch";
  const will = cat.focusPose === "curl" ? "nap" : cat.focusPose === "lie" ? "loaf quietly" : "keep watch";
  const status = t.phase === "focus"
    ? (paused ? `Paused. ${name} has one eye open.` : `${name} is ${during} while you work. Keep going.`)
    : t.phase === "break"
      ? `Break. ${name} is up and would like to play.`
      : `${name} will ${will} while you focus, and be ready to play at your break.`;

  // The ring: 0 at the top, filling clockwise.
  const R = 128, C = 2 * Math.PI * R;

  return (
    <div className="fade-in mx-auto max-w-4xl">
      <PageHeader title={`Focus with ${name}`}>
        <p className="mt-1 max-w-xl text-muted">Work in a block, then take a short break. Every block you finish earns {name} a treat.</p>
      </PageHeader>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[1fr_260px]">
        <Card className="flex flex-col items-center px-4 py-8 sm:px-8">
          <div className="relative aspect-square w-[min(300px,78vw)]">
            <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
              <circle cx="150" cy="150" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
              <circle cx="150" cy="150" r={R} fill="none" strokeWidth="10" strokeLinecap="round"
                stroke={t.phase === "break" ? "var(--secondary)" : "var(--accent)"}
                strokeDasharray={C} strokeDashoffset={C * (1 - frac)}
                style={{ transition: running ? "stroke-dashoffset 1s linear" : "stroke-dashoffset 300ms ease" }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <button type="button" {...b.touch} className={cx("cat-touch -mt-4 rounded-lg", b.stroking && "is-stroking")}
                aria-label={`${name}. Tap the head, body or tail, or hold to stroke.`}>
                <CatSvg cat={cat} view={b.view} size={150} label={name} />
              </button>
              <p className="font-display text-5xl tabular-nums leading-none" role="timer" aria-live="off">{formatClock(left)}</p>
              <p className="mt-1.5 text-sm text-subtle">{t.phase === "idle" ? `${t.focusMin} min focus, ${t.breakMin} min break` : t.phase === "focus" ? "Focus" : "Break"}{paused ? ", paused" : ""}</p>
            </div>
          </div>

          <p className="mt-6 max-w-sm text-center text-sm text-muted" aria-live="polite">{status}</p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {t.phase === "idle" && <Button variant="primary" onClick={() => { unlockAudio(); startFocus(); }}><Icon name="play" className="h-4 w-4" />Start focus</Button>}
            {t.phase !== "idle" && (paused
              ? <Button variant="primary" onClick={() => resumeTimer()}><Icon name="play" className="h-4 w-4" />Resume</Button>
              : <Button onClick={() => pauseTimer()}><Icon name="pause" className="h-4 w-4" />Pause</Button>)}
            {t.phase === "break" && <ButtonLink href="/play" variant="primary">Play with {name}</ButtonLink>}
            {t.phase === "break" && <Button variant="ghost" onClick={() => { unlockAudio(); startFocus(); }}>Skip the break</Button>}
            {t.phase === "focus" && <Button variant="ghost" onClick={() => stopTimer()}>End without counting</Button>}
            {t.phase === "idle" && t.done > 0 && <Button variant="ghost" onClick={() => startBreak()}>Just a break</Button>}
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <h2 className="h-sub">Length</h2>
            <div className="mt-3 grid gap-2" role="radiogroup" aria-label="Focus and break length">
              {PRESETS.map((p) => {
                const on = t.focusMin === p.focus && t.breakMin === p.rest;
                return (
                  <button key={p.label} type="button" role="radio" aria-checked={on} disabled={t.phase !== "idle"}
                    onClick={() => setLengths(p.focus, p.rest)}
                    className={cx("flex items-baseline justify-between rounded-lg border px-3 py-2.5 text-left text-sm transition-colors disabled:opacity-50",
                      on ? "border-accent bg-accent-soft" : "border-border hover:border-border-strong")}>
                    <span className="font-medium">{p.label}</span>
                    <span className="text-xs text-muted">{p.focus} + {p.rest} min</span>
                  </button>
                );
              })}
            </div>
            {t.phase !== "idle" && <p className="mt-2 text-xs text-subtle">Change the length between blocks.</p>}
          </Card>

          <Card>
            <h2 className="h-sub">So far</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-subtle">Today</dt><dd className="font-display text-2xl">{today}<span className="text-sm text-muted"> {today === 1 ? "block" : "blocks"}</span></dd></div>
              <div><dt className="text-xs text-subtle">All time</dt><dd className="font-display text-2xl">{hours(t.minutes)}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-muted">{t.done ? `${t.done} ${t.done === 1 ? "block" : "blocks"} finished, ${t.done} ${t.done === 1 ? "treat" : "treats"} earned.` : "Finish a block to earn your first treat."}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function hours(min: number) {
  if (min < 60) return `${min}m`;
  return `${Math.floor(min / 60)}h ${min % 60 ? `${min % 60}m` : ""}`.trim();
}
