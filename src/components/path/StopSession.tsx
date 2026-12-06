"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CompanionMini } from "@/components/companion/Companion";
import { Exercise } from "@/components/lesson/Exercise";
import { useTutorContext } from "@/components/tutor/context";
import { Button, ButtonLink, Card, Icon, ProgressBar, Spinner } from "@/components/ui";
import { EXERCISE_INDEX, LESSON_BY_ID } from "@/content";
import { finishLesson, finishReview, visitLesson } from "@/lib/actions";
import { companionBus } from "@/lib/events";
import { parseStopId, planTrail, stopExercises } from "@/lib/path";
import { totalXp } from "@/lib/progress";
import { getState, useAppState, useHydrated } from "@/lib/store";

const TITLE = { practice: "Practice", checkpoint: "Checkpoint", review: "Review", learn: "Learn" } as const;

/** A stop on the trail, one exercise at a time. */
export function StopSession({ id }: { id: string }) {
  const hydrated = useHydrated();
  if (!hydrated) return <div className="grid min-h-[50vh] place-items-center"><Spinner /></div>;
  return <Session id={id} />;
}

function Session({ id }: { id: string }) {
  const s = useAppState();
  const stop = parseStopId(id)!;
  const lesson = stop.lessonId ? LESSON_BY_ID[stop.lessonId] : null;
  // The queue is fixed when the session starts, so solving an exercise doesn't reshuffle it.
  const [queue, setQueue] = useState(() => stopExercises(getState(), id));
  const [startXp] = useState(() => totalXp(getState()));
  const [sessionStart] = useState(() => new Date().toISOString());
  const [pos, setPos] = useState(0);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => { if (stop.lessonId) visitLesson(stop.lessonId); }, [stop.lessonId]);
  const exId = queue[pos];
  useTutorContext({ lessonId: stop.lessonId ?? (exId ? EXERCISE_INDEX[exId]?.lessonId : undefined), exerciseId: exId, page: `Trail: ${TITLE[stop.kind]}${lesson ? ` · ${lesson.title}` : ""}` });

  const solvedHere = (eid: string) => !!s.exercises[eid]?.correct && !!s.exercises[eid]?.lastCorrectAt && s.exercises[eid]!.lastCorrectAt! >= sessionStart;
  const solvedCount = queue.filter(solvedHere).length;

  const end = () => {
    if (stop.kind === "practice" && stop.lessonId) finishLesson(stop.lessonId);
    if (stop.kind === "review" && solvedCount > 0) finishReview();
    setFinished(true);
    companionBus.emit(solvedCount === queue.length ? "lesson-complete" : "greet");
  };
  const next = () => { if (pos + 1 < queue.length) setPos(pos + 1); else end(); };
  const skip = () => {
    // Skipped exercises go to the back of the line once.
    if (!skipped.includes(exId)) { setSkipped([...skipped, exId]); setQueue([...queue.slice(0, pos), ...queue.slice(pos + 1), exId]); }
    else next();
  };

  if (!queue.length) {
    return (
      <Card className="mx-auto mt-6 max-w-xl text-center">
        <h1 className="h-section">Nothing to review right now</h1>
        <p className="mt-2 text-sm text-muted">Everything you&apos;ve solved is still fresh. Reviews appear on your trail when skills start to fade.</p>
        <ButtonLink href="/path" variant="primary" className="mt-4">Back to the trail</ButtonLink>
      </Card>
    );
  }

  if (finished) {
    const plan = planTrail(s);
    const gained = totalXp(s) - startXp;
    const nextStop = plan.review && stop.kind !== "review" ? plan.review : plan.current;
    const rec = stop.lessonId ? s.lessons[stop.lessonId] : null;
    const verdict = stop.kind === "checkpoint" ? (rec?.masteredAt ? "Checkpoint passed — lesson mastered." : "Not mastered yet: every checkpoint question needs solving without the worked solution.")
      : stop.kind === "practice" ? (rec?.completedAt ? "Practice done — lesson complete." : "Some exercises are still unsolved; the stop stays open until they are.")
      : "Review done. These skills will stay fresh for longer now.";
    return (
      <div className="fade-in mx-auto mt-4 max-w-xl text-center">
        <div className="flex justify-center"><CompanionMini size={150} /></div>
        <h1 className="h-page mt-2">{solvedCount === queue.length ? "Stop complete!" : "Good effort"}</h1>
        <p className="mt-2 text-muted">{verdict}</p>
        <dl className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-surface p-3"><dt className="text-xs text-subtle">Solved</dt><dd className="font-display text-2xl">{solvedCount}/{queue.length}</dd></div>
          <div className="rounded-xl border border-border bg-surface p-3"><dt className="text-xs text-subtle">XP earned</dt><dd className="font-display text-2xl">+{gained}</dd></div>
        </dl>
        <p className="mt-3 text-sm text-subtle">Today: {plan.today.done} of {plan.today.goal} stops</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <ButtonLink href="/path">Back to the trail</ButtonLink>
          {nextStop && nextStop.id !== id && <ButtonLink href={nextStop.href} variant="primary">Next: {nextStop.title} <Icon name="arrowRight" className="h-4 w-4" /></ButtonLink>}
        </div>
      </div>
    );
  }

  const meta = EXERCISE_INDEX[exId];
  const solvedNow = solvedHere(exId);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/path" aria-label="Leave and go back to the trail" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2"><Icon name="x" /></Link>
        <ProgressBar value={(pos + (solvedNow ? 1 : 0)) / queue.length} label={`Exercise ${pos + 1} of ${queue.length}`} className="flex-1" />
        <span className="shrink-0 text-xs text-subtle">{pos + 1} / {queue.length}</span>
      </div>
      <p className="label mt-5">{TITLE[stop.kind]}{lesson ? ` · ${lesson.title}` : meta?.lessonId ? ` · from ${LESSON_BY_ID[meta.lessonId].title}` : ""}</p>
      {stop.kind === "checkpoint" && pos === 0 && <p className="mt-1 text-sm text-muted">Solve these without revealing the worked solution to master the lesson. Hints are fine.</p>}
      <div className="mt-3 grid gap-4 md:grid-cols-[1fr_auto]">
        <div key={exId} className="fade-in min-w-0">
          <Exercise exercise={meta.exercise} mastery={stop.kind === "checkpoint"} />
        </div>
        <div className="hidden md:block"><div className="sticky top-24"><CompanionMini size={110} /></div></div>
      </div>
      <div className="sticky bottom-20 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 px-4 py-3 shadow-[var(--shadow-card)] backdrop-blur lg:bottom-4">
        <p className="text-sm text-muted">{solvedNow ? "Nice — that one's right." : skipped.includes(exId) ? "Last chance for this one in this session." : "Answer, then continue."}</p>
        <div className="flex gap-2">
          {!solvedNow && <Button variant="ghost" onClick={skip}>{skipped.includes(exId) ? "Skip" : "Skip for now"}</Button>}
          <Button variant="primary" onClick={next} disabled={!solvedNow}>{pos + 1 < queue.length ? "Continue" : "Finish"} <Icon name="arrowRight" className="h-4 w-4" /></Button>
        </div>
      </div>
    </div>
  );
}
