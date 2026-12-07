import { DISCIPLINE_BY_ID, EXERCISE_INDEX, LESSON_BY_ID, SUBJECT_BY_ID, lessonExercises, subjectLessons } from "@/content";
import { DIAGNOSTIC, DIAGNOSTIC_AREA_SUBJECT } from "@/content/diagnostic";
import type { Lesson, Subject } from "@/content/types";
import type { AppState, Pace } from "./state-types";

/**
 * The learning trail. Built by plain rules from the learner's answers
 * (major, level, quick check) and their real progress — there is no model
 * behind it, and every decision comes with a reason the learner can read.
 *
 * Trail → sections (the major's years) → units (subjects) → stops:
 *   learn       read the lesson
 *   practice    its practice exercises, one at a time
 *   checkpoint  its mastery checkpoint (solved without the worked solution)
 * plus review stops, made from skills you solved that are fading.
 */

export type StopKind = "learn" | "practice" | "checkpoint" | "review";
export type Stop = {
  id: string;
  kind: StopKind;
  lessonId: string | null;
  title: string;
  detail: string;
  href: string;
  exerciseIds: string[];
  done: boolean;
  doneAt: string | null;
};
export type UnitStatus = "done" | "active" | "ahead" | "familiar" | "unwritten";
export type Unit = {
  subject: Subject;
  status: UnitStatus;
  stops: Stop[];
  /** Why this unit sits where it does. */
  note: string | null;
  /** 0–1 for units with solved work: how fresh it is. null when nothing is solved yet. */
  strength: number | null;
  /** Prerequisites with lessons that aren't finished yet (never a lock, just a heads-up). */
  needs: Subject[];
};
export type Section = { level: number; title: string; units: Unit[] };
export type Plan = {
  sections: Section[];
  units: Unit[];
  current: Stop | null;
  currentUnit: Unit | null;
  /** Two or more units you could start next: the learner chooses where the trail goes. */
  fork: Unit[];
  review: Stop | null;
  reasons: string[];
  today: { done: number; goal: number };
};

export const PACE_GOAL: Record<Pace, number> = { relaxed: 1, steady: 2, intensive: 4 };
/** Days a solved exercise stays fresh, by how many times it has been practised since. */
export const REVIEW_DAYS = [2, 5, 12, 30, 60];
const DAY = 86_400_000;

export const stopId = (lessonId: string, kind: "practice" | "checkpoint") => `${lessonId}--${kind}`;
export function parseStopId(id: string): { kind: StopKind; lessonId: string | null } | null {
  if (id === "review") return { kind: "review", lessonId: null };
  const m = /^(.+)--(practice|checkpoint)$/.exec(id);
  if (!m || !LESSON_BY_ID[m[1]]) return null;
  return { kind: m[2] as StopKind, lessonId: m[1] };
}

/* ---------------- Freshness ---------------- */

export function exerciseFreshness(s: AppState, exerciseId: string, now = Date.now()) {
  const r = s.exercises[exerciseId];
  const at = r?.lastCorrectAt ?? r?.firstCorrectAt;
  if (!r?.correct || !at) return null;
  // Solved only after looking at the worked solution: check the next day that it stuck.
  const interval = r.revealed && !r.practiced ? 1 : REVIEW_DAYS[Math.min(r.practiced ?? 0, REVIEW_DAYS.length - 1)];
  const age = (now - Date.parse(at)) / DAY;
  return { due: age >= interval, overdue: age - interval, strength: Math.max(0, Math.min(1, 1 - age / (interval * 2))) };
}

/** Days before an exercise answered wrong, and never put right, comes back. */
export const MISTAKE_DAYS = 1;

/** Lesson exercises answered wrong and never solved, from an earlier day, oldest first. */
export function dueMistakes(s: AppState, now = Date.now()): string[] {
  return Object.entries(s.exercises)
    .filter(([id, r]) => EXERCISE_INDEX[id]?.lessonId && r.attempts > 0 && !r.correct && r.lastAttemptAt && (now - Date.parse(r.lastAttemptAt)) / DAY >= MISTAKE_DAYS)
    .sort(([, a], [, b]) => Date.parse(a.lastAttemptAt!) - Date.parse(b.lastAttemptAt!))
    .map(([id]) => id);
}

/**
 * What a review stop asks: up to half are past mistakes (they matter most),
 * the rest are solved exercises that are fading, most overdue first.
 */
export function dueReviews(s: AppState, now = Date.now(), limit = 6): string[] {
  const mistakes = dueMistakes(s, now).slice(0, Math.ceil(limit / 2));
  const fading = Object.keys(s.exercises)
    .filter((id) => EXERCISE_INDEX[id]?.lessonId)
    .map((id) => ({ id, f: exerciseFreshness(s, id, now) }))
    .filter((x) => x.f?.due)
    .sort((a, b) => b.f!.overdue - a.f!.overdue)
    .map((x) => x.id);
  return [...mistakes, ...fading].slice(0, limit);
}

/* ---------------- Stops ---------------- */

export function lessonStops(s: AppState, lesson: Lesson): Stop[] {
  const rec = s.lessons[lesson.id];
  const ex = lessonExercises(lesson);
  const practice = ex.filter((e) => !e.mastery).map((e) => e.exercise.id);
  const checkpoint = ex.filter((e) => e.mastery).map((e) => e.exercise.id);
  const stops: Stop[] = [{
    id: `${lesson.id}--learn`, kind: "learn", lessonId: lesson.id, title: lesson.title,
    detail: `Read · ${lesson.minutes} min`, href: `/lessons/${lesson.id}`, exerciseIds: [],
    done: !!rec, doneAt: rec?.startedAt ?? null,
  }];
  if (practice.length) stops.push({
    id: stopId(lesson.id, "practice"), kind: "practice", lessonId: lesson.id, title: `Practise: ${lesson.title}`,
    detail: `${practice.length} exercise${practice.length === 1 ? "" : "s"}`, href: `/path/${stopId(lesson.id, "practice")}`, exerciseIds: practice,
    done: !!rec?.completedAt, doneAt: rec?.completedAt ?? null,
  });
  if (checkpoint.length) stops.push({
    id: stopId(lesson.id, "checkpoint"), kind: "checkpoint", lessonId: lesson.id, title: `Checkpoint: ${lesson.title}`,
    detail: `${checkpoint.length} question${checkpoint.length === 1 ? "" : "s"} · no worked solutions`, href: `/path/${stopId(lesson.id, "checkpoint")}`, exerciseIds: checkpoint,
    done: !!rec?.masteredAt, doneAt: rec?.masteredAt ?? null,
  });
  return stops;
}

/* ---------------- Planning ---------------- */

function familiarSubjects(s: AppState): Map<string, string> {
  const out = new Map<string, string>();
  const exp = s.profile.experience;
  if (exp === "comfortable" || exp === "advanced") out.set("prog-fund", `You said you're ${exp === "advanced" ? "an experienced" : "a comfortable"} programmer.`);
  if (exp === "advanced") out.set("data-structures", "You said you're an experienced student.");
  const by = s.profile.diagnostic?.byArea ?? {};
  for (const [area, ok] of Object.entries(by)) {
    const sub = DIAGNOSTIC_AREA_SUBJECT[area];
    if (ok && sub && !out.has(sub)) {
      const q = DIAGNOSTIC.find((d) => d.area === area);
      out.set(sub, `You got the quick-check question on ${q ? area.replace("-", " ") : "this"} right.`);
    }
  }
  return out;
}

/**
 * Order the major's subjects so prerequisites come first. Prerequisites from
 * outside the major are pulled in. Ties keep the major's own order, except
 * that subjects the learner picked at a fork move forward.
 */
function orderSubjects(s: AppState, levels: { level: number; title: string; subjectIds: string[] }[]) {
  const levelOf = new Map<string, number>();
  const rank = new Map<string, number>();
  let i = 0;
  for (const lv of levels) for (const id of lv.subjectIds) if (SUBJECT_BY_ID[id] && !levelOf.has(id)) { levelOf.set(id, lv.level); rank.set(id, i++); }
  const pulled = new Map<string, string>(); // prerequisite → subject that needs it
  // Pull in missing prerequisites (transitively), placed at the level of the subject that needs them.
  const queue = [...levelOf.keys()];
  while (queue.length) {
    const id = queue.shift()!;
    for (const p of SUBJECT_BY_ID[id]?.prerequisites ?? []) {
      if (levelOf.has(p) || !SUBJECT_BY_ID[p]) continue;
      levelOf.set(p, levelOf.get(id)!);
      rank.set(p, rank.get(id)! - 0.5);
      pulled.set(p, id);
      queue.push(p);
    }
  }
  const prefer = s.path.prefer;
  const key = (id: string) => {
    const pi = prefer.indexOf(id);
    return [levelOf.get(id)!, pi === -1 ? 1e6 : pi, rank.get(id)!];
  };
  const cmp = (a: string, b: string) => { const ka = key(a), kb = key(b); return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2]; };
  // Kahn's algorithm with the comparator as tie-break.
  const ids = [...levelOf.keys()];
  const indeg = new Map(ids.map((id) => [id, SUBJECT_BY_ID[id].prerequisites.filter((p) => levelOf.has(p)).length]));
  const ready = ids.filter((id) => indeg.get(id) === 0).sort(cmp);
  const out: string[] = [];
  while (ready.length) {
    const id = ready.shift()!;
    out.push(id);
    for (const other of ids) {
      if (!SUBJECT_BY_ID[other].prerequisites.includes(id)) continue;
      indeg.set(other, indeg.get(other)! - 1);
      if (indeg.get(other) === 0) { ready.push(other); ready.sort(cmp); }
    }
  }
  // A subject placed in an earlier year than a prerequisite moves down with it.
  for (const id of out) for (const p of SUBJECT_BY_ID[id].prerequisites) if (levelOf.has(p) && levelOf.get(p)! > levelOf.get(id)!) levelOf.set(id, levelOf.get(p)!);
  return { order: out, levelOf, pulled };
}

export function planTrail(s: AppState, now = Date.now()): Plan {
  const field = s.profile.primaryField ? DISCIPLINE_BY_ID[s.profile.primaryField] : null;
  const today = new Date(now).toDateString();
  const goal = PACE_GOAL[s.profile.pace] ?? 2;
  if (!field) return { sections: [], units: [], current: null, currentUnit: null, fork: [], review: null, reasons: [], today: { done: 0, goal } };

  const hidden = new Set(s.curriculum.hidden);
  const levels = field.levels.map((lv) => ({ ...lv, subjectIds: lv.subjectIds.filter((id) => !hidden.has(id)) }));
  const { order, levelOf, pulled } = orderSubjects(s, levels);
  const familiar = familiarSubjects(s);

  const units: Unit[] = order.map((id) => {
    const subject = SUBJECT_BY_ID[id];
    const lessons = subjectLessons(subject);
    const stops = lessons.flatMap((l) => lessonStops(s, l));
    const solved = lessons.flatMap((l) => lessonExercises(l)).map((e) => exerciseFreshness(s, e.exercise.id, now)).filter(Boolean);
    const strength = solved.length ? solved.reduce((a, f) => a + f!.strength, 0) / solved.length : null;
    const started = stops.some((x) => x.done);
    const allDone = stops.length > 0 && stops.every((x) => x.done);
    const needs = subject.prerequisites.map((p) => SUBJECT_BY_ID[p]).filter((p) => p && subjectLessons(p).length > 0 && !subjectLessons(p).every((l) => s.lessons[l.id]?.completedAt));
    let status: UnitStatus = !stops.length ? "unwritten" : allDone ? "done" : started ? "active" : familiar.has(id) ? "familiar" : "ahead";
    if (status === "familiar" && started) status = "active";
    const note = !stops.length ? "Outlined, lessons not written yet."
      : familiar.has(id) && !allDone ? `${familiar.get(id)} Pass the checkpoints to test out, or study it anyway.`
      : pulled.has(id) ? `Not on the ${field.short} path itself, but ${SUBJECT_BY_ID[pulled.get(id)!].title} builds on it.`
      : null;
    return { subject, status, stops, note, strength, needs };
  });

  // Where you are: an unfinished unit you've started, else the first unit that isn't familiar.
  const candidates = units.filter((u) => u.status === "active" || u.status === "ahead");
  const activeUnit = units.find((u) => u.status === "active") ?? null;
  // Forks: once you've finished a unit and aren't in the middle of another, every unit whose
  // written prerequisites are done is a way forward. The very first unit is picked for you.
  const open = candidates.filter((u) => u.status === "ahead" && u.needs.length === 0);
  const finishedOne = units.some((u) => u.status === "done");
  // Choosing at a fork puts that subject first in path.prefer; the fork closes until the next one.
  const chosen = open.find((u) => u.subject.id === s.path.prefer[0]) ?? null;
  const fork = !activeUnit && !chosen && finishedOne && open.length >= 2 ? open.slice(0, 3) : [];
  const currentUnit = activeUnit ?? chosen ?? open[0] ?? candidates[0] ?? units.find((u) => u.status === "familiar") ?? null;
  const current = currentUnit?.stops.find((x) => !x.done) ?? null;

  const due = dueReviews(s, now);
  const review: Stop | null = due.length ? {
    id: "review", kind: "review", lessonId: null, title: due.some((id) => !s.exercises[id]?.correct) ? "Review: past mistakes and fading skills" : "Review fading skills",
    detail: `${due.length} exercise${due.length === 1 ? "" : "s"} from ${new Set(due.map((id) => EXERCISE_INDEX[id].lessonId)).size} lesson${new Set(due.map((id) => EXERCISE_INDEX[id].lessonId)).size === 1 ? "" : "s"}`,
    href: "/path/review", exerciseIds: due, done: false, doneAt: null,
  } : null;

  const sections: Section[] = levels.map((lv) => ({ level: lv.level, title: lv.title, units: units.filter((u) => levelOf.get(u.subject.id) === lv.level) })).filter((x) => x.units.length);

  const doneToday = units.flatMap((u) => u.stops).filter((x) => x.doneAt && new Date(x.doneAt).toDateString() === today).length
    + s.path.reviews.filter((at) => new Date(at).toDateString() === today).length;

  // Reasons, in plain words.
  const reasons: string[] = [];
  const firstLevel = levels[0];
  reasons.push(`You chose ${field.name}, so the trail follows its path: ${firstLevel.subjectIds.map((id) => SUBJECT_BY_ID[id].title).join(", ")} first, then ${levels.slice(1).map((l) => l.title.split(" · ")[1] ?? l.title).join(", ").toLowerCase()}.`);
  const exp = s.profile.experience;
  if (exp === "none" || !exp) reasons.push("You're new to programming, so Programming Fundamentals starts from the very first idea.");
  if (exp === "some") reasons.push("You've written small programs, so the trail still starts at the beginning but the early stops should go quickly.");
  for (const [id, why] of familiar) if (SUBJECT_BY_ID[id] && order.includes(id)) reasons.push(`${why} ${SUBJECT_BY_ID[id].title} is marked familiar: pass its checkpoints to test out.`);
  for (const [p, by] of pulled) reasons.push(`${SUBJECT_BY_ID[by].title} builds on ${SUBJECT_BY_ID[p].title}, so it's on your trail too.`);
  const nWritten = units.filter((u) => u.stops.length).length;
  reasons.push(`${nWritten} of ${units.length} subjects on this trail have written lessons so far; the rest show as signposts so you can see what's ahead.`);
  reasons.push(`Prerequisites come first. Where more than one subject is open, you choose which way to go.`);
  reasons.push(`Solved exercises fade: they come back as review stops after ${REVIEW_DAYS.slice(0, -1).join(", ")} and then ${REVIEW_DAYS.at(-1)} days, each time you get them right again.`);
  reasons.push("Questions you got wrong and haven't solved yet come back the next day, and so do ones you solved after looking at the worked answer.");
  reasons.push(`Daily goal: ${goal} stop${goal === 1 ? "" : "s"} a day, from your ${s.profile.pace} pace.`);

  return { sections, units, current, currentUnit, fork, review, reasons, today: { done: doneToday, goal } };
}

/** Exercises a session works through, in order. */
export function stopExercises(s: AppState, id: string, now = Date.now()): string[] {
  const p = parseStopId(id);
  if (!p) return [];
  if (p.kind === "review") return dueReviews(s, now);
  const ex = lessonExercises(LESSON_BY_ID[p.lessonId!]).filter((e) => e.mastery === (p.kind === "checkpoint")).map((e) => e.exercise.id);
  // Unsolved first, so a return visit picks up where you left off; if all are solved, practise them all.
  const unsolved = ex.filter((e) => !s.exercises[e]?.correct);
  return unsolved.length ? unsolved : ex;
}
