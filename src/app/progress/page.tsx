"use client";
import Link from "next/link";
import { CountUp } from "@/components/ui/CountUp";
import { LESSONS, PROJECTS, SUBJECTS } from "@/content";
import { ACHIEVEMENTS, dayKey, levelInfo, streak, subjectStats, totalXp } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { formatStudy, totalStudySeconds } from "@/lib/study-time";
import { Card, Icon, PageHeader, ProgressBar, cx } from "@/components/ui";

export default function ProgressPage() {
  const s = useAppState();
  const xp = totalXp(s);
  const lv = levelInfo(xp);
  const st = streak(s.studyDays, s.prefs.streaks.relaxed);
  const completed = LESSONS.filter((l) => s.lessons[l.id]?.completedAt);
  const mastered = LESSONS.filter((l) => s.lessons[l.id]?.masteredAt);
  const practicing = completed.filter((l) => !s.lessons[l.id]?.masteredAt);
  const solved = Object.values(s.exercises).filter((e) => e.correct).length;
  const portfolio = PROJECTS.filter((p) => s.projects[p.id]?.completedAt);
  const started = SUBJECTS.map((x) => ({ x, st: subjectStats(s, x) })).filter(({ st }) => st.started > 0);

  // XP per day for the last 14 days
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); return dayKey(d); });
  const perDay = days.map((d) => s.xp.filter((e) => dayKey(new Date(e.at)) === d).reduce((a, e) => a + e.amount, 0));
  const maxDay = Math.max(1, ...perDay);

  const stats = [
    { label: "Level", value: lv.level }, { label: "Total XP", value: xp },
    { label: "Lessons completed", value: completed.length }, { label: "Lessons mastered", value: mastered.length },
    { label: "Exercises solved", value: solved }, { label: "Successful code runs", value: s.codeRuns.okPython + s.codeRuns.okJavascript },
    { label: "Time studied", value: formatStudy(totalStudySeconds(s)) }, { label: "Study days", value: s.studyDays.length }, ...(s.prefs.streaks.show ? [{ label: "Current streak", value: `${st} d` }] : []),
  ];

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Progress" title="Your progress" actions={<Link href="/leaderboard" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface-2 px-4 text-sm font-medium hover:border-border-strong"><Icon name="trophy" />Leaderboard</Link>}>XP measures activity, mastery measures understanding. Both are earned only from real work.</PageHeader>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((x) => <div key={x.label} className="rounded-xl border border-border bg-surface p-4"><dt className="text-xs text-muted">{x.label}</dt><dd className="mt-1 font-display text-2xl">{typeof x.value === "number" ? <CountUp value={x.value} from={0} ms={900} /> : x.value}</dd></div>)}
      </dl>
      <Card className="mt-5">
        <div className="flex justify-between text-sm"><span>Level {lv.level}</span><span className="text-muted">{xp - lv.start} / {lv.next - lv.start} XP to level {lv.level + 1}</span></div>
        <ProgressBar value={lv.progress} className="mt-2" label="Level progress" />
        <p className="label mt-5">XP, last 14 days</p>
        <div className="relative mt-2 flex h-24 gap-1" role="img" aria-label={`XP per day: ${perDay.join(", ")}`}>
          {perDay.every((v) => v === 0) && <p className="absolute inset-x-0 top-6 text-center text-sm text-muted">No XP in the last two weeks yet. Finish a lesson or an exercise and it shows up here.</p>}
          {perDay.map((v, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${days[i]}: ${v} XP`}>
              <div className="flex w-full flex-1 items-end"><div className={cx("w-full rounded-t-sm", v ? "bg-accent" : "bg-surface-3")} style={{ height: v ? `${Math.max(6, (v / maxDay) * 100)}%` : "3px" }} /></div>
              <span className="text-[0.55rem] text-subtle">{days[i].slice(8)}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="h-sub">Achievements</h2>
          <ul className="mt-3 space-y-2.5">
            {ACHIEVEMENTS.map((a) => {
              const at = s.achievements[a.id];
              return (
                <li key={a.id} className="flex items-start gap-3">
                  <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-lg", at ? "bg-accent-soft text-accent-text" : "bg-surface-2 text-subtle")}><Icon name={at ? "trophy" : "lock"} className="h-4 w-4" /></span>
                  <div><p className={cx("text-sm font-medium", !at && "text-muted")}>{a.title}</p><p className="text-xs text-muted">{a.description}{at && ` · Earned ${new Date(at).toLocaleDateString()}`}</p></div>
                </li>
              );
            })}
          </ul>
        </Card>
        <div className="space-y-5">
          <Card>
            <h2 className="h-sub">Mastered</h2>
            {mastered.length ? <ul className="mt-2 space-y-1 text-sm">{mastered.map((l) => <li key={l.id}><Link href={`/lessons/${l.id}`} className="underline decoration-border-strong underline-offset-4 hover:decoration-current">{l.title}</Link></li>)}</ul> : <p className="mt-1 text-sm text-muted">Pass a lesson’s mastery checkpoint without revealing solutions.</p>}
            {practicing.length > 0 && <>
              <h3 className="label mt-4">Practising (completed, not yet mastered)</h3>
              <ul className="mt-2 space-y-1 text-sm">{practicing.map((l) => <li key={l.id}><Link href={`/lessons/${l.id}#checkpoint`} className="underline decoration-border-strong underline-offset-4 hover:decoration-current">{l.title}</Link></li>)}</ul>
            </>}
          </Card>
          <Card>
            <h2 className="h-sub">Subjects</h2>
            {started.length ? (
              <ul className="mt-3 space-y-3">{started.map(({ x, st }) => <li key={x.id}><div className="flex justify-between text-sm"><Link href={`/subjects/${x.id}`} className="underline decoration-border-strong underline-offset-4 hover:decoration-current">{x.title}</Link><span className="text-xs text-subtle">{st.completed}/{st.total}</span></div><ProgressBar value={st.completed / st.total} className="mt-1" label={x.title} /></li>)}</ul>
            ) : <p className="mt-1 text-sm text-muted">Start a lesson to see subject progress here.</p>}
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <h2 className="h-sub">Portfolio</h2>
        {portfolio.length ? (
          <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
            {portfolio.map((p) => (
              <li key={p.id} className="rounded-lg border border-border bg-surface-2 p-4">
                <Link href={`/projects/${p.id}`} className="font-medium hover:underline">{p.title}</Link>
                <p className="mt-0.5 text-xs text-subtle">Completed {new Date(s.projects[p.id].completedAt!).toLocaleDateString()} · {p.skills.join(", ")}</p>
                {s.projects[p.id].reflection && <p className="mt-2 text-sm whitespace-pre-wrap text-muted">{s.projects[p.id].reflection}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-sm text-muted">Completed projects appear here with your reflections. <Link href="/projects" className="text-accent-text underline underline-offset-4">Browse projects</Link></p>}
      </Card>

      <Card className="mt-5">
        <h2 className="h-sub">XP history</h2>
        {s.xp.length ? (
          <ul className="mt-2 divide-y divide-border text-sm">
            {[...s.xp].reverse().slice(0, 25).map((e) => <li key={e.id} className="flex flex-wrap justify-between gap-x-3 py-1.5"><span className="min-w-0 [overflow-wrap:anywhere]">{e.reason}</span><span className="text-muted">+{e.amount} · {new Date(e.at).toLocaleDateString()}</span></li>)}
          </ul>
        ) : <p className="mt-1 text-sm text-muted">No XP yet.</p>}
      </Card>
    </div>
  );
}
