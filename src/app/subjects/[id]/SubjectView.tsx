"use client";
import Link from "next/link";
import { DISCIPLINE_BY_ID, LESSON_BY_ID, SUBJECT_BY_ID } from "@/content";
import { addSubjectToBoard, setSubjectHidden, togglePin } from "@/lib/actions";
import { boardSubjects, lessonProgress, lessonStatus, nextLesson, prerequisiteState, subjectStats } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { Notes } from "@/components/common/Notes";
import { SaveButton } from "@/components/common/SaveButton";
import { useTutorContext } from "@/components/tutor/context";
import { Button, ButtonLink, Card, Icon, ProgressBar, StatusBadge, Tag, cx } from "@/components/ui";

const LAB_NAMES = { "data-structures": "Data structures lab", algorithms: "Algorithms lab", logic: "Digital logic lab", architecture: "Computer architecture lab", "operating-systems": "Operating systems lab", networking: "Networking lab" } as const;

export function SubjectView({ id }: { id: string }) {
  const s = useAppState();
  const subject = SUBJECT_BY_ID[id];
  const st = subjectStats(s, subject);
  const pre = prerequisiteState(s, subject);
  const nl = nextLesson(s, subject);
  const pinned = s.pinnedSubjects.includes(id);
  const onBoard = boardSubjects(s).some((l) => l.subjects.some((x) => x.id === id));
  const hidden = s.curriculum.hidden.includes(id);
  useTutorContext({ page: `Subject overview: ${subject.title}` });

  return (
    <div className="fade-in grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
        <p className="label">{subject.disciplines.map((d) => DISCIPLINE_BY_ID[d].short).join(" · ")} · Level {subject.level}</p>
        <h1 className="h-page mt-1">{subject.title}</h1>
        <p className="mt-2 max-w-2xl text-muted">{subject.description}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <StatusBadge status={st.status} />
          {subject.estimatedHours && <Tag>≈ {subject.estimatedHours} h</Tag>}
          {st.total === 0 ? <Tag>Outline only</Tag> : <Tag>{st.total} lesson{st.total === 1 ? "" : "s"}</Tag>}
          <div className="ml-auto flex flex-wrap gap-1">
            <Button variant="ghost" className="h-8 px-2.5 text-xs" aria-pressed={pinned} onClick={() => togglePin(id)}><Icon name="pin" className="h-4 w-4" />{pinned ? "Pinned" : "Pin to desk"}</Button>
            <SaveButton item={{ kind: "subject", id, title: subject.title, href: `/subjects/${id}` }} />
            {!onBoard && <Button variant="ghost" className="h-8 px-2.5 text-xs" onClick={() => addSubjectToBoard(id)}>+ Add to my board</Button>}
            {hidden && <Button variant="ghost" className="h-8 px-2.5 text-xs" onClick={() => setSubjectHidden(id, false)}>Unhide on board</Button>}
          </div>
        </div>

        {st.total > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div className="min-w-48 flex-1"><ProgressBar value={st.total ? st.completed / st.total : 0} label="Lessons completed" /><p className="mt-1 text-xs text-muted">{st.completed}/{st.total} completed · {st.mastered} mastered</p></div>
            {nl && <ButtonLink href={`/lessons/${nl.id}`} variant="primary">{lessonStatus(s, nl.id) === "not_started" ? "Start" : "Continue"}: {nl.title}</ButtonLink>}
          </div>
        )}

        {pre.length > 0 && (
          <Card className="mt-6">
            <h2 className="h-sub">Prerequisites</h2>
            <p className="mt-1 text-sm text-muted">{subject.prerequisiteNote ?? "These subjects make this one easier."} They are recommendations, not locks: you can start here now.</p>
            <ul className="mt-3 space-y-2">
              {pre.map((p) => (
                <li key={p.subject.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link href={`/subjects/${p.subject.id}`} className="flex items-center gap-2 hover:underline">
                    <span className={cx("grid h-5 w-5 place-items-center rounded-full text-[0.65rem]", p.met ? "bg-success-soft text-success" : "bg-surface-3 text-subtle")} aria-hidden>{p.met ? "✓" : "·"}</span>
                    {p.subject.title}
                  </Link>
                  <span className="text-xs text-subtle">{p.met ? (p.viaDiagnostic ? "Covered by your knowledge check" : "Met") : subjectStats(s, p.subject).total ? "Not yet studied" : "Outline only — read up elsewhere if new to you"}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <h2 className="h-section mt-8">Modules</h2>
        <ol className="mt-3 space-y-3">
          {subject.modules.map((m, mi) => (
            <li key={m.id}>
              <Card className="p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-medium"><span className="mr-2 text-subtle">{mi + 1}.</span>{m.title}</h3>
                  {!m.lessons.length && <span className="text-xs text-subtle">Lessons in preparation</span>}
                </div>
                <p className="mt-1 text-sm text-muted">{m.summary}</p>
                {m.topics?.length ? <div className="mt-2 flex flex-wrap gap-1.5">{m.topics.map((t) => <Tag key={t}>{t}</Tag>)}</div> : null}
                {m.lessons.length > 0 && (
                  <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
                    {m.lessons.map((lid) => {
                      const l = LESSON_BY_ID[lid];
                      if (!l) return null;
                      const p = lessonProgress(s, l);
                      const ls = lessonStatus(s, lid);
                      return (
                        <li key={lid} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                          <Link href={`/lessons/${lid}`} className="min-w-0 flex-1 hover:underline">
                            <span className="font-medium">{l.title}</span>
                            <span className="ml-2 text-xs text-subtle">{l.minutes} min · {p.solved}/{p.total} solved</span>
                          </Link>
                          <StatusBadge status={ls} />
                          {ls === "not_started" && <Link href={`/lessons/${lid}#checkpoint`} className="text-xs text-accent-text hover:underline" title="Already know this? Go straight to the mastery checkpoint.">Test out</Link>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </li>
          ))}
        </ol>
      </div>

      <aside className="space-y-5">
        {subject.labs?.length ? (
          <Card className="p-4">
            <p className="label">Labs</p>
            <ul className="mt-2 space-y-1.5">{subject.labs.map((l) => <li key={l}><Link href={`/labs/${l}`} className="flex items-center gap-2 text-sm hover:underline"><Icon name="flask" className="h-4 w-4 text-accent-text" />{LAB_NAMES[l]}</Link></li>)}</ul>
          </Card>
        ) : null}
        <Card className="p-4"><Notes noteKey={`subject:${id}`} /></Card>
      </aside>
    </div>
  );
}
