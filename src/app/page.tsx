"use client";
import Link from "next/link";
import { CompanionStage } from "@/components/companion/Companion";
import { ButtonLink, Card, Icon, ProgressBar, StatusBadge, Tag } from "@/components/ui";
import { DISCIPLINE_BY_ID, LESSON_BY_ID, LESSONS, PROJECTS, SUBJECT_BY_ID } from "@/content";
import { boardSubjects, lessonProgress, lessonStatus, levelInfo, projectProgress, recommendations, streak, subjectStats, totalXp } from "@/lib/progress";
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

export default function Dashboard() {
  const s = useAppState();
  const field = s.profile.primaryField ? DISCIPLINE_BY_ID[s.profile.primaryField] : null;
  const recs = recommendations(s, 4);
  const last = s.lastLessonId ? LESSON_BY_ID[s.lastLessonId] : null;
  const lastStatus = last ? lessonStatus(s, last.id) : null;
  const continueLesson = last && lastStatus !== "mastered" ? last : recs.find((r) => r.lesson)?.lesson ?? last;
  const xp = totalXp(s);
  const lv = levelInfo(xp);
  const completed = LESSONS.filter((l) => s.lessons[l.id]?.completedAt).length;
  const mastered = LESSONS.filter((l) => s.lessons[l.id]?.masteredAt).length;
  const st = streak(s.studyDays, s.prefs.streaks.relaxed);
  const board = boardSubjects(s);
  const pinned = s.pinnedSubjects.map((id) => SUBJECT_BY_ID[id]).filter(Boolean);
  const activeProjects = PROJECTS.filter((p) => { const pp = projectProgress(s, p.id); return pp.started && !pp.completed; });

  return (
    <div className="fade-in grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        {/* Welcome + companion */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="label">{field ? `${field.name}${s.profile.pathType === "university" && s.profile.university?.institution ? ` · ${s.profile.university.institution}` : ""}` : "Your study space"}</p>
              <h1 className="h-page mt-1">{greeting()}{s.profile.name ? `, ${s.profile.name}` : ""}.</h1>
              <p className="mt-1 text-sm text-muted">
                {completed === 0 ? "Pick up wherever you like — every subject is open to explore." : `${completed} lesson${completed === 1 ? "" : "s"} completed · ${mastered} mastered`}
              </p>
            </div>
            <dl className="flex gap-5 text-sm">
              <div><dt className="label">Level</dt><dd className="mt-0.5 font-display text-xl">{lv.level}</dd></div>
              <div><dt className="label">XP</dt><dd className="mt-0.5 font-display text-xl">{xp}</dd></div>
              {s.prefs.streaks.show && <div><dt className="label">Streak</dt><dd className="mt-0.5 font-display text-xl">{st}<span className="text-sm text-muted"> d</span></dd></div>}
            </dl>
          </div>
          <div className="mt-4"><CompanionStage /></div>
        </Card>

        {/* Continue learning */}
        {continueLesson ? (
          <Card className="border-accent/40 bg-gradient-to-br from-accent-softer to-transparent">
            <p className="label">{last && continueLesson.id === last.id ? "Continue learning" : "Start here"}</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="h-section">{continueLesson.title}</h2>
                <p className="mt-1 text-sm text-muted">{SUBJECT_BY_ID[continueLesson.subjectId].title} · {continueLesson.minutes} min</p>
                <div className="mt-3 flex items-center gap-3">
                  <StatusBadge status={lessonStatus(s, continueLesson.id)} />
                  <span className="text-xs text-subtle">{(() => { const p = lessonProgress(s, continueLesson); return `${p.solved}/${p.total} exercises solved`; })()}</span>
                </div>
              </div>
              <ButtonLink href={`/lessons/${continueLesson.id}`} variant="primary">
                {lessonStatus(s, continueLesson.id) === "not_started" ? "Start lesson" : "Continue"} <Icon name="arrowRight" className="h-4 w-4" />
              </ButtonLink>
            </div>
          </Card>
        ) : null}

        {/* Recommended */}
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="h-section">Recommended next</h2>
            <Link href="/curriculum" className="text-sm text-accent-text hover:underline">Full curriculum</Link>
          </div>
          <p className="mt-1 text-xs text-subtle">Based on prerequisites and what you have actually completed. You can study anything in any order.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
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
