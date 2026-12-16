"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, ViewTransition, type ReactNode } from "react";
import { motion } from "motion/react";
import { Drawer } from "vaul";
import { t } from "@/i18n";
import type { MessageKey } from "@/i18n/en";
import { updatePrefs } from "@/lib/actions";
import { tutorBus } from "@/lib/events";
import { levelInfo, streak, totalXp } from "@/lib/progress";
import { useAppState, useHydrated } from "@/lib/store";
import { Icon, Spinner, cx, type IconName } from "@/components/ui";
import { CountUp } from "@/components/ui/CountUp";
import { Logo, LogoMark } from "./Logo";
import { Toaster } from "./Toaster";
import { TutorPanel } from "@/components/tutor/TutorPanel";
import { formatClock, timeLeft } from "@/lib/timer";
import { BirthdayHost } from "@/components/birthday/Birthday";
import { Bunting } from "@/components/birthday/Bunting";
import { useBirthday } from "@/components/birthday/useBirthday";
import { useFestive } from "@/components/festive/useFestive";
import { Lights } from "@/components/festive/Lights";
import { Snow } from "@/components/festive/Snow";

const NAV: { href: string; key: MessageKey; icon: IconName; mobile?: boolean }[] = [
  { href: "/", key: "nav.dashboard", icon: "home", mobile: true },
  { href: "/path", key: "nav.trail", icon: "paw", mobile: true },
  { href: "/play", key: "nav.play", icon: "yarn", mobile: true },
  { href: "/focus", key: "nav.focus", icon: "clock" },
  { href: "/curriculum", key: "nav.curriculum", icon: "board" },
  { href: "/explore", key: "nav.explore", icon: "compass" },
  { href: "/coding", key: "nav.coding", icon: "code" },
  { href: "/labs", key: "nav.labs", icon: "flask" },
  { href: "/projects", key: "nav.projects", icon: "folder" },
  { href: "/progress", key: "nav.progress", icon: "chart", mobile: true },
  { href: "/leaderboard", key: "nav.leaderboard", icon: "trophy" },
  { href: "/saved", key: "nav.saved", icon: "bookmark" },
  { href: "/settings", key: "nav.settings", icon: "gear" },
];

/** The study timer in the top bar: a way in when idle, the time left when running. */
function TimerPill() {
  const s = useAppState();
  const t = s.timer;
  const path = usePathname();
  const running = t.phase !== "idle" && t.pausedLeft == null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  if (t.phase === "idle") {
    if (path === "/focus") return null;
    return <Link href="/focus" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Focus timer" title="Focus timer"><Icon name="clock" /></Link>;
  }
  const label = t.phase === "focus" ? "Focus" : "Break";
  return (
    <Link href="/focus" aria-label={`${label}: ${formatClock(timeLeft(t, now))} left${t.pausedLeft != null ? ", paused" : ""}. Open the timer.`}
      className={cx("flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium tabular-nums",
        t.phase === "focus" ? "border-accent/50 bg-accent-soft text-accent-text" : "border-secondary/50 bg-secondary-soft text-secondary-text")}>
      <Icon name={t.pausedLeft != null ? "pause" : "clock"} className="h-3.5 w-3.5" />
      {label} {formatClock(timeLeft(t, now))}
    </Link>
  );
}

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

function SearchBox({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(q)}`); onDone?.(); }} className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"><Icon name="search" className="h-4 w-4" /></span>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search subjects, lessons, concepts…" aria-label="Search"
        className="h-9 w-full rounded-lg border border-border bg-surface-2 pl-9 pr-3 text-sm placeholder:text-subtle focus:border-accent focus:outline-none" />
    </form>
  );
}

function ModeToggle() {
  const s = useAppState();
  const dark = s.prefs.mode !== "light";
  return (
    <button onClick={() => updatePrefs({ mode: dark ? "light" : "dark" })} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}

function SidebarStats() {
  const s = useAppState();
  const xp = totalXp(s);
  const lv = levelInfo(xp);
  const st = streak(s.studyDays, s.prefs.streaks.relaxed);
  const hydrated = useHydrated();
  // Show what was just earned: "+10 XP" rises from the counter while it counts up.
  const seen = useRef<number | null>(null);
  const [gain, setGain] = useState<{ n: number; id: number } | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const before = seen.current;
    seen.current = xp;
    if (before === null || xp <= before) return;
    setGain({ n: xp - before, id: Date.now() });
    const t = setTimeout(() => setGain(null), 1600);
    return () => clearTimeout(t);
  }, [xp, hydrated]);
  return (
    <div className="relative rounded-xl border border-border bg-surface-2 p-3 text-xs">
      <div className="flex justify-between text-muted"><span>Level {lv.level}</span><span>{hydrated ? <CountUp value={xp} /> : xp} XP</span></div>
      {gain && <span key={gain.id} className="xp-gain pointer-events-none absolute right-3 top-0 font-semibold text-secondary-text" aria-hidden>+{gain.n} XP</span>}
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-secondary transition-[width] duration-700 ease-out motion-ok" style={{ width: `${Math.round(lv.progress * 100)}%` }} /></div>
      {s.prefs.streaks.show && <p className="mt-2 text-subtle">{st > 0 ? `${st}-day study streak` : "No active streak — that's fine."}</p>}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const s = useAppState();
  const hydrated = useHydrated();
  const [moreOpenAt, setMoreOpenAt] = useState<string | null>(null);
  const moreOpen = moreOpenAt === path; // closes automatically on navigation
  const setMoreOpen = (f: (o: boolean) => boolean) => setMoreOpenAt(f(moreOpen) ? path : null);
  const bare = path.startsWith("/onboarding") || path === "/colour-test" || path === "/get-app";
  const focus = s.prefs.focusMode;
  const { hat: party } = useBirthday();
  const festive = useFestive();

  useEffect(() => {
    if (hydrated && !s.profile.onboarded && !bare) router.replace("/onboarding");
  }, [hydrated, s.profile.onboarded, bare, router]);


  if (bare) return <>{children}<Toaster /></>;
  // Trail stops are full screen: just the question, the cat and the tutor.
  const stage = /^\/path\/[^/]+/.test(path);
  if (stage && hydrated && s.profile.onboarded) return <>{children}<TutorPanel /><Toaster /></>;

  // Learner data lives in the browser, so pages render only once it has loaded
  // (and visitors who haven't onboarded are sent to onboarding first).
  if (!hydrated || !s.profile.onboarded) {
    return <div className="grid min-h-screen place-items-center text-muted"><span className="flex items-center gap-3"><LogoMark /> <Spinner /></span></div>;
  }

  return (
    <div className="min-h-screen">
      {festive.snow && !focus && <Snow key={s.prefs.reducedMotion} />}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg">Skip to content</a>

      {/* Desktop sidebar */}
      {!focus && (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface lg:flex">
          <div className="px-5 pt-5 pb-4"><Link href="/" aria-label="Dashboard"><Logo party={party} festive={festive.on} /></Link></div>
          <nav aria-label="Main" className="flex-1 space-y-0.5 px-3">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isActive(path, n.href) ? "page" : undefined}
                className={cx("relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors", isActive(path, n.href) ? "text-accent-text font-medium" : "text-muted hover:bg-surface-2 hover:text-fg")}>
                {isActive(path, n.href) && <motion.span layoutId="side-pill" className="absolute inset-0 rounded-lg bg-accent-soft" transition={{ type: "spring", stiffness: 480, damping: 40 }} />}
                <Icon name={n.icon} className="relative" /><span className="relative">{t(n.key)}</span>
              </Link>
            ))}
          </nav>
          <div className="p-3"><SidebarStats /></div>
        </aside>
      )}

      <div className={cx(!focus && "lg:pl-60")}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-border bg-bg/85 backdrop-blur supports-[backdrop-filter]:bg-bg/70">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
            <Link href="/" className={cx(focus ? "" : "lg:hidden")} aria-label="Dashboard"><LogoMark party={party} festive={festive.on} /></Link>
            <div className="hidden flex-1 sm:block sm:max-w-md"><SearchBox /></div>
            <div className="flex-1 sm:hidden" />
            <Link href="/search" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 sm:hidden" aria-label="Search"><Icon name="search" /></Link>
            <TimerPill />
            {!focus && (
              <button type="button" onClick={() => tutorBus.emit({ action: "ask" })} className="grid h-9 w-9 place-items-center rounded-lg text-accent-text hover:bg-surface-2 lg:hidden" aria-label="Open tutor"><Icon name="chat" /></button>
            )}
            {focus && (
              <button onClick={() => updatePrefs({ focusMode: false })} className="rounded-full border border-accent/50 bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">Exit focus mode</button>
            )}
            <ModeToggle />
          </div>
          {party ? <Bunting /> : festive.on && <Lights />}
        </header>

        <main id="main" className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
          {/* Each page fades and lifts in as the last one fades out (keyed by path, so it re-enters on every navigation). */}
          <ViewTransition key={path} enter="page-in" exit="page-out" default="none">
            <div>{children}</div>
          </ViewTransition>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      {!focus && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          <div className="grid grid-cols-5">
            {NAV.filter((n) => n.mobile).map((n) => (
              <Link key={n.href} href={n.href} aria-current={isActive(path, n.href) ? "page" : undefined}
                className={cx("nav-hop flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[0.68rem] transition-colors duration-200", isActive(path, n.href) ? "text-accent-text" : "text-muted")}>
                <span className="relative grid h-7 w-12 place-items-center">
                  {isActive(path, n.href) && <motion.span layoutId="nav-pill" className="nav-pill absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
                  <Icon name={n.icon} className="relative h-5 w-5" />
                </span>
                <span className="max-w-full truncate px-0.5">{t(n.key).replace("My ", "")}</span>
              </Link>
            ))}
            <button onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen} className={cx("flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-[0.68rem]", moreOpen ? "text-accent-text" : "text-muted")}>
              <span className="grid h-7 w-12 place-items-center"><Icon name="menu" className="h-5 w-5" /></span><span className="max-w-full truncate px-0.5">{t("nav.more")}</span>
            </button>
          </div>
          <Drawer.Root open={moreOpen} onOpenChange={(o) => setMoreOpen(() => o)}>
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-40 bg-black/40" />
              <Drawer.Content className="sheet fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-surface px-3 pt-2 outline-none" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
                <div className="mx-auto mb-3 mt-1 h-1.5 w-11 rounded-full bg-surface-3" aria-hidden />
                <Drawer.Title className="px-3 pb-2 font-display text-lg">Everything else</Drawer.Title>
                <Drawer.Description className="sr-only">More pages in Pawprint</Drawer.Description>
                <div className="grid grid-cols-2 gap-2">
                  {NAV.filter((n) => !n.mobile).map((n, i) => (
                    <motion.div key={n.href} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i, type: "spring", stiffness: 420, damping: 32 }}>
                      <Link href={n.href} onClick={() => setMoreOpen(() => false)} aria-current={isActive(path, n.href) ? "page" : undefined}
                        className={cx("press flex items-center gap-3 rounded-2xl border px-3.5 py-3.5 text-sm font-medium", isActive(path, n.href) ? "border-accent/50 bg-accent-soft text-accent-text" : "border-border bg-surface-2 text-fg")}>
                        <Icon name={n.icon} />{t(n.key)}
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </nav>
      )}
      <TutorPanel />
      <Toaster />
      <BirthdayHost />
    </div>
  );
}
