"use client";
import Link from "next/link";
import { CompanionStage } from "@/components/companion/Companion";
import { NextStopCard } from "@/components/path/Trail";
import { birthdayBus } from "@/lib/events";
import { ButtonLink, Card, ProgressBar, StatusBadge, Tag, cx } from "@/components/ui";
import { ToyIcon } from "@/components/play/ToyArt";
import { useBirthday } from "@/components/birthday/useBirthday";
import { useFestive } from "@/components/festive/useFestive";
import { AdventCalendar } from "@/components/festive/Advent";
import { countdownLine, seasonalGreeting } from "@/lib/season";
import { DailyReason } from "@/components/birthday/Keepsakes";
import { catName } from "@/components/companion/cats";
import { TOYS, nextToy, stopsFinished, treatsLeft, unlockedToys } from "@/lib/toys";
import { DISCIPLINE_BY_ID, LESSONS, PROJECTS, SUBJECT_BY_ID } from "@/content";
import { CountUp } from "@/components/ui/CountUp";
import { boardSubjects, levelInfo, projectProgress, recommendations, streak, subjectStats, totalXp } from "@/lib/progress";
import { useAppState } from "@/lib/store";

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function timeAgo(iso: string) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

/** What the companion has to play with, and what finishing more stops will bring. */
function ToyBoxCard() {
  const s = useAppState();
  const done = stopsFinished(s);
  const owned = unlockedToys(s, done);
  const next = nextToy(s, done);
  const treats = treatsLeft(s, done);
  const name = catName(s.companion.catId, s.companion.names);
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="h-sub">Toy box</h2>
        <span className="flex items-center gap-1.5 text-xs text-muted"><ToyIcon id="treats" size={16} /> {treats} {treats === 1 ? "treat" : "treats"}</span>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Toys you have">
        {TOYS.map((t) => {
          const have = owned.includes(t.id);
          return (
            <li key={t.id} title={have ? t.name : `${t.name}: unlocks at ${t.unlockAt} stops`}
              className={cx("grid h-10 w-10 place-items-center rounded-lg bg-surface-2", !have && "opacity-35 grayscale")}>
              <ToyIcon id={t.id} size={30} />
              <span className="sr-only">{have ? t.name : `${t.name}, locked`}</span>
            </li>
          );
        })}
      </ul>
      {next ? (
        <div className="mt-3">
          <p className="text-xs text-muted">{next.remaining} more {next.remaining === 1 ? "stop" : "stops"} on your trail for the {next.toy.name.toLowerCase()}.</p>
          <ProgressBar value={done / next.toy.unlockAt} className="mt-1.5" label={`${done} of ${next.toy.unlockAt} stops to the ${next.toy.name.toLowerCase()}`} />
        </div>
      ) : <p className="mt-3 text-xs text-muted">Every toy is unlocked. Treats keep coming with each stop.</p>}
      <ButtonLink href="/play" className="mt-4 w-full">Play with {name}</ButtonLink>
    </Card>
  );
}

export default function Dashboard() {
  const s = useAppState();
  const { hat, keepsakes, preview, letter, christmas, christmasWaiting } = useBirthday();
  const festive = useFestive();
  const now = new Date();
  const countdown = festive.on ? countdownLine(now) : null;
  const special = hat ? "Happy birthday" : festive.season ? seasonalGreeting(now) : null;
  const field = s.profile.primaryField ? DISCIPLINE_BY_ID[s.profile.primaryField] : null;
  const recs = recommendations(s, 4);
  const xp = totalXp(s);
  const lv = levelInfo(xp);
  const completed = LESSONS.filter((l) => s.lessons[l.id]?.completedAt).length;
  const mastered = LESSONS.filter((l) => s.lessons[l.id]?.masteredAt).length;
  const st = streak(s.studyDays, s.prefs.streaks.relaxed);
  const board = boardSubjects(s);
  const pinned = s.pinnedSubjects.map((id) => SUBJECT_BY_ID[id]).filter(Boolean);
  const activeProjects = PROJECTS.filter((p) => { const pp = projectProgress(s, p.id); return pp.started && !pp.completed; });

  return (
    <div className="fade-in grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {/* Welcome + companion */}
        <Card className="hero overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label">{field ? `${field.name}${s.profile.pathType === "university" && s.profile.university?.institution ? ` · ${s.profile.university.institution}` : ""}` : "Your study space"}</p>
              <h1 className="h-page mt-1">{special ?? greeting()}{s.profile.name ? `, ${s.profile.name}` : ""}{special ? "!" : "."}</h1>
              <p className="mt-1 text-sm text-muted">
                {completed === 0 ? "Pick up wherever you like — every subject is open to explore." : `${completed} lesson${completed === 1 ? "" : "s"} completed · ${mastered} mastered`}
              </p>
              {countdown && <p className="festive-countdown mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium"><span aria-hidden>🎄</span>{countdown}</p>}
              {christmas && (christmasWaiting || s.birthday.christmasOpenedAt) && (
                <button type="button" onClick={() => birthdayBus.emit("christmas")} className="mt-2 flex w-fit items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-sm text-fg hover:border-border-strong"><span aria-hidden>🎄</span>Your Christmas letter</button>
              )}
              {keepsakes && (s.birthday.openedAt || preview) && (
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="From your birthday">
                  <button type="button" onClick={() => birthdayBus.emit("letter")} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-sm text-fg hover:border-border-strong"><span aria-hidden>💌</span>Your letter</button>
                  {!!letter?.reasons?.length && <button type="button" onClick={() => birthdayBus.emit("reasons")} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-sm text-fg hover:border-border-strong"><span aria-hidden>💗</span>Why I love you</button>}
                  <button type="button" onClick={() => birthdayBus.emit("coupon")} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-sm text-fg hover:border-border-strong"><span aria-hidden>🎟️</span>You pick tonight</button>
                </div>
              )}
            </div>
            <dl className="hero-stats text-sm">
              <div><dt className="label">Level</dt><dd className="mt-0.5 font-display text-xl"><CountUp value={lv.level} from={0} ms={900} /></dd></div>
              <div><dt className="label">XP</dt><dd className="mt-0.5 font-display text-xl"><CountUp value={xp} from={0} ms={1100} /></dd></div>
              {s.prefs.streaks.show && <div><dt className="label">Streak</dt><dd className="mt-0.5 font-display text-xl"><CountUp value={st} from={0} ms={900} /><span className="text-sm text-muted"> d</span></dd></div>}
            </dl>
          </div>
          {keepsakes && (s.birthday.openedAt || preview) && !!letter?.reasons?.length && <DailyReason reasons={letter.reasons} />}
          <div className="hero-window mt-4"><CompanionStage /></div>
        </Card>

        {/* The trail */}
        <NextStopCard />

        {/* Recommended */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 className="h-section">Recommended next</h2>
            <Link href="/curriculum" className="text-sm text-accent-text hover:underline">Full curriculum</Link>
          </div>
          <p className="mt-1 text-xs text-subtle">Based on prerequisites and what you have actually completed. You can study anything in any order.</p>
          <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
            {recs.map((r) => (
              <li key={r.subject.id}>
                <Link href={r.lesson ? `/lessons/${r.lesson.id}` : `/subjects/${r.subject.id}`} className="block h-full rounded-lg border border-border bg-surface-2 p-3.5 transition-colors hover:border-border-strong">
                  <p className="text-xs text-subtle">{r.subject.title}</p>
                  <p className="mt-0.5 font-medium">{r.lesson?.title ?? "Open subject"}</p>
                  <p className="mt-2 text-xs text-muted">{r.reason}</p>
                </Link>
              </li>
            ))}
            {recs.length === 0 && <li className="text-sm text-muted">You have worked through every available lesson on your board. Explore other disciplines or revisit lessons marked “Practising”.</li>}
          </ul>
        </Card>
      </div>

      <div className="space-y-5">
        {festive.on && <AdventCalendar />}
        <ToyBoxCard />

        {/* Curriculum summary */}
        <Card>
          <h2 className="h-sub">My curriculum</h2>
          {field ? (
            <>
              <p className="mt-0.5 text-xs text-subtle">{field.name} · {s.profile.pathType === "university" ? "University path (approximation — editable)" : "Independent path"}</p>
              <ul className="mt-4 space-y-3">
                {board.filter((l) => l.level !== 99).map((l) => {
                  const subs = l.subjects.map((x) => subjectStats(s, x));
                  const total = subs.reduce((a, x) => a + x.total, 0);
                  const done = subs.reduce((a, x) => a + x.completed, 0);
                  return (
                    <li key={l.level}>
                      <div className="flex justify-between text-xs"><span className="text-muted">{l.title}</span><span className="text-subtle">{total ? `${done}/${total} lessons` : "outline"}</span></div>
                      <ProgressBar value={total ? done / total : 0} className="mt-1.5" label={l.title} />
                    </li>
                  );
                })}
              </ul>
            </>
          ) : <p className="mt-2 text-sm text-muted">Choose a field in Settings to build your board.</p>}
          <ButtonLink href="/curriculum" className="mt-4 w-full">Open curriculum board</ButtonLink>
        </Card>

        {/* Study desk */}
        <Card>
          <h2 className="h-sub">Study desk</h2>
          {pinned.length ? (
            <ul className="mt-3 space-y-2">
              {pinned.map((p) => { const st2 = subjectStats(s, p); return (
                <li key={p.id}><Link href={`/subjects/${p.id}`} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2"><span className="truncate">{p.title}</span><StatusBadge status={st2.status} /></Link></li>
              ); })}
            </ul>
          ) : <p className="mt-2 text-sm text-muted">Pin subjects from the curriculum board to keep them here.</p>}
          {activeProjects.length > 0 && (
            <div className="mt-4 border-t border-border pt-3">
              <p className="label">Active projects</p>
              {activeProjects.map((p) => { const pp = projectProgress(s, p.id); return (
                <Link key={p.id} href={`/projects/${p.id}`} className="mt-2 block text-sm hover:underline">{p.title} <span className="text-subtle">· {pp.done}/{pp.total}</span></Link>
              ); })}
            </div>
          )}
        </Card>

        {/* Recent activity */}
        <Card>
          <h2 className="h-sub">Recent activity</h2>
          {s.activity.length ? (
            <ul className="mt-3 space-y-2.5">
              {s.activity.slice(0, 7).map((a, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <Tag className="shrink-0 capitalize">{a.kind}</Tag>
                  <div className="min-w-0">
                    {a.href ? <Link href={a.href} className="block truncate hover:underline">{a.label}</Link> : <span className="block truncate">{a.label}</span>}
                    <span className="text-xs text-subtle">{timeAgo(a.at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-muted">Nothing yet. Your lessons, exercises and projects will appear here.</p>}
        </Card>
      </div>
    </div>
  );
}
