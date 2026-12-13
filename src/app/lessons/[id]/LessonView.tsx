"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LESSON_BY_ID, SUBJECT_BY_ID, lessonExercises, subjectLessons } from "@/content";
import type { Block } from "@/content/types";
import { finishLesson, updatePrefs, visitLesson } from "@/lib/actions";
import { canComplete, lessonProgress, lessonStatus, meetsMastery } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { CodeEditor } from "@/components/code/CodeEditor";
import { CompanionMini } from "@/components/companion/Companion";
import { Notes } from "@/components/common/Notes";
import { SaveButton } from "@/components/common/SaveButton";
import { Exercise } from "@/components/lesson/Exercise";
import { Markdown } from "@/components/lesson/Markdown";
import { useTutorContext } from "@/components/tutor/context";
import { Button, ButtonLink, Card, Icon, ProgressBar, StatusBadge, Tag, cx } from "@/components/ui";
import { Widget } from "@/components/widgets";

const TONE = { info: "border-secondary/40 bg-secondary/5", key: "border-accent/40 bg-accent-softer", warn: "border-warning/40 bg-warning-soft" } as const;
const TONE_LABEL = { info: "Note", key: "Key idea", warn: "Watch out" } as const;

export function LessonView({ id }: { id: string }) {
  const s = useAppState();
  /** Set when the lesson was completed just now, on this page: shows the moment, not every revisit. */
  const [justDone, setJustDone] = useState(false);
  const lesson = LESSON_BY_ID[id];
  const subject = SUBJECT_BY_ID[lesson.subjectId];
  const mod = subject.modules.find((m) => m.id === lesson.moduleId);
  const siblings = subjectLessons(subject);
  const idx = siblings.findIndex((l) => l.id === id);
  const prev = siblings[idx - 1], next = siblings[idx + 1];
  const status = lessonStatus(s, id);
  const prog = lessonProgress(s, lesson);
  const completable = canComplete(s, lesson);
  const rec = s.lessons[id];
  const focus = s.prefs.focusMode;
  const practice = lessonExercises(lesson).filter((e) => !e.mastery);
  const practiceSolved = practice.filter((e) => s.exercises[e.exercise.id]?.correct).length;
  const outdated = rec && rec.version < lesson.version;

  useEffect(() => { visitLesson(id); }, [id]);
  useTutorContext({ lessonId: id, page: `Lesson: ${lesson.title}` });

  let exNo = 0;
  const renderBlock = (b: Block, i: number) => {
    switch (b.type) {
      case "text": return <Markdown key={i} md={b.md} />;
      case "callout": return (
        <aside key={i} className={cx("my-5 rounded-xl border px-4 py-3", TONE[b.tone])}>
          <p className="label mb-1">{b.title ?? TONE_LABEL[b.tone]}</p>
          <Markdown md={b.md} className="prose-lesson text-[0.95rem]" />
        </aside>
      );
      case "code": return (
        <figure key={i} className="my-5">
          {b.runnable && b.language !== "text"
            ? <CodeEditor language={b.language} initial={b.code} draftKey={`${id}:example:${i}`} minHeight="80px" label={b.caption ?? "Example code"} />
            : <pre className="overflow-x-auto rounded-xl border border-border bg-surface-2 px-4 py-3 font-mono text-[0.85rem] leading-relaxed"><code>{b.code}</code></pre>}
          {b.caption && <figcaption className="mt-1.5 text-xs text-muted">{b.caption}{b.runnable && " · Editable: change it and run it."}</figcaption>}
        </figure>
      );
      case "interactive": return <Widget key={i} id={b.widget} props={b.props} caption={b.caption} />;
      case "exercise": exNo++; return <div key={i} className="my-6"><Exercise exercise={b.exercise} index={exNo} /></div>;
      case "checkpoint": return (
        <section key={i} id="checkpoint" className="my-8 scroll-mt-20 rounded-2xl border border-secondary/40 bg-surface-2/50 p-4 sm:p-5" aria-labelledby={`cp-${i}`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id={`cp-${i}`} className="h-section">{b.title ?? "Mastery checkpoint"}</h2>
            {meetsMastery(s, lesson) && <StatusBadge status="mastered" />}
          </div>
          <Markdown md={b.md ?? "Solve these without revealing solutions to master the lesson. You can come back to them any time."} className="prose-lesson text-[0.95rem] text-muted" />
          <div className="mt-4 space-y-4">{b.exercises.map((e) => { exNo++; return <Exercise key={e.id} exercise={e} index={exNo} mastery />; })}</div>
        </section>
      );
    }
  };

  return (
    <div className={cx("fade-in", !focus && "grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1fr)_17rem]")}>
      <article className={cx("min-w-0", focus && "mx-auto max-w-3xl")}>
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-subtle">
          <Link href="/path" className="hover:text-fg hover:underline">Trail</Link>
          <span aria-hidden>/</span>
          <Link href={`/subjects/${subject.id}`} className="hover:text-fg hover:underline">{subject.title}</Link>
          <span aria-hidden>/</span><span>{mod?.title}</span>
        </nav>
        <header className="mb-6">
          <h1 className="h-page">{lesson.title}</h1>
          <p className="mt-2 text-muted">{lesson.summary}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <StatusBadge status={status} />
            <Tag>{lesson.minutes} min</Tag>
            <span className="text-xs text-subtle">{prog.solved}/{prog.total} exercises solved</span>
            <div className="ml-auto flex items-center gap-1">
              <SaveButton item={{ kind: "lesson", id, title: lesson.title, href: `/lessons/${id}` }} />
              <Button variant="ghost" className="h-8 px-2.5 text-xs" aria-pressed={focus} onClick={() => updatePrefs({ focusMode: !focus })}>
                <Icon name="focus" className="h-4 w-4" />{focus ? "Exit focus" : "Focus mode"}
              </Button>
            </div>
          </div>
          {outdated && <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">This lesson has been updated since you studied it. Your progress is kept; skim it again for changes.</p>}
        </header>

        <div>{lesson.blocks.map(renderBlock)}</div>

        <Card className="mt-8">
          {rec?.completedAt ? (
            <div className={cx("flex flex-wrap items-center justify-between gap-3", justDone && "pop-in")}>
              {justDone && <div className="xl:hidden"><CompanionMini size={84} talk opening="lesson-complete" /></div>}
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-success-soft text-success" aria-hidden>
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" className={justDone ? "check-draw" : undefined} /></svg>
                </span>
                <div>
                <p className="font-medium">{rec.masteredAt ? "Lesson mastered." : "Lesson completed."}</p>
                <p className="text-sm text-muted">{rec.masteredAt ? "You solved the checkpoint without revealed solutions." : "Solve the mastery checkpoint without revealing solutions to master it."}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <ButtonLink href="/path">Back to the trail</ButtonLink>
                {next ? <ButtonLink href={`/lessons/${next.id}`} variant="primary">Next lesson <Icon name="arrowRight" className="h-4 w-4" /></ButtonLink> : <ButtonLink href={`/subjects/${subject.id}`}>Back to {subject.title}</ButtonLink>}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">Finish this lesson</p>
                <p className="text-sm text-muted">{completable ? "You’ve solved all practice exercises." : `Solve the practice exercises to complete it (${practiceSolved}/${practice.length} done).`}</p>
              </div>
              <Button variant="primary" disabled={!completable} onClick={() => { finishLesson(id); setJustDone(true); }}>Complete lesson</Button>
            </div>
          )}
        </Card>

        <nav className="mt-6 flex justify-between gap-3 text-sm" aria-label="Lesson navigation">
          {prev ? <Link href={`/lessons/${prev.id}`} className="flex items-center gap-1.5 text-muted hover:text-fg"><Icon name="arrowLeft" className="h-4 w-4" />{prev.title}</Link> : <span />}
          {next && <Link href={`/lessons/${next.id}`} className="flex items-center gap-1.5 text-right text-muted hover:text-fg">{next.title}<Icon name="arrowRight" className="h-4 w-4" /></Link>}
        </nav>

        {focus && <div className="mt-8"><Notes noteKey={`lesson:${id}`} /></div>}
      </article>

      {!focus && (
        <aside className="space-y-5 xl:sticky xl:top-20 xl:self-start">
          <Card className="p-4">
            <p className="label">Progress</p>
            <ProgressBar value={prog.total ? prog.solved / prog.total : 0} className="mt-2" label="Exercises solved" />
            <p className="mt-1.5 text-xs text-muted">{prog.solved} of {prog.total} exercises</p>
            <p className="label mt-4">Concepts</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{lesson.concepts.map((c) => <Tag key={c}>{c}</Tag>)}</div>
          </Card>
          <div className="hidden justify-center xl:flex"><CompanionMini size={130} talk /></div>
          <Card className="p-4"><Notes noteKey={`lesson:${id}`} /></Card>
        </aside>
      )}
    </div>
  );
}
