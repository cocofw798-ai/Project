import { DISCIPLINE_BY_ID, LESSON_BY_ID, LESSONS, PROJECTS, SUBJECT_BY_ID, SUBJECTS, lessonExercises, subjectLessons } from "@/content";
import { DIAGNOSTIC_AREA_SUBJECT } from "@/content/diagnostic";
import type { Lesson, Subject } from "@/content/types";
import type { AppState } from "./state-types";

export type Status = "not_started" | "in_progress" | "practicing" | "mastered";

export const STATUS_LABEL: Record<Status, string> = {
  not_started: "Not started", in_progress: "In progress", practicing: "Practising", mastered: "Mastered",
};

/* ---------------- Lessons ---------------- */

export function lessonStatus(s: AppState, lessonId: string): Status {
  const r = s.lessons[lessonId];
  if (!r) return "not_started";
  if (r.masteredAt) return "mastered";
  if (r.completedAt) return "practicing";
  return "in_progress";
}

/** Practice exercises must be solved to complete a lesson; completion ≠ mastery. */
export function canComplete(s: AppState, lesson: Lesson): boolean {
  return lessonExercises(lesson).filter((e) => !e.mastery).every((e) => s.exercises[e.exercise.id]?.correct);
}

/** Mastery: every checkpoint exercise solved without revealing the worked solution. */
export function meetsMastery(s: AppState, lesson: Lesson): boolean {
  const cps = lessonExercises(lesson).filter((e) => e.mastery);
  return cps.length > 0 && cps.every((e) => { const r = s.exercises[e.exercise.id]; return r?.correct && !r.revealed; });
}

export function lessonProgress(s: AppState, lesson: Lesson) {
  const ex = lessonExercises(lesson);
  const solved = ex.filter((e) => s.exercises[e.exercise.id]?.correct).length;
  return { solved, total: ex.length };
}

/* ---------------- Subjects ---------------- */

export function subjectStats(s: AppState, subject: Subject) {
  const lessons = subjectLessons(subject);
  const statuses = lessons.map((l) => lessonStatus(s, l.id));
  const completed = statuses.filter((x) => x === "practicing" || x === "mastered").length;
  const mastered = statuses.filter((x) => x === "mastered").length;
  const started = statuses.filter((x) => x !== "not_started").length;
  let status: Status = "not_started";
  if (lessons.length && mastered === lessons.length) status = "mastered";
  else if (lessons.length && completed === lessons.length) status = "practicing";
  else if (started > 0) status = "in_progress";
  return { lessons, total: lessons.length, completed, mastered, started, status, percent: lessons.length ? Math.round((completed / lessons.length) * 100) : 0 };
}

export function nextLesson(s: AppState, subject: Subject): Lesson | null {
  const lessons = subjectLessons(subject);
  return lessons.find((l) => lessonStatus(s, l.id) === "in_progress") ?? lessons.find((l) => lessonStatus(s, l.id) === "not_started") ?? null;
}

/** Subjects shown on the learner's board: discipline path + their additions − hidden. */
export function boardSubjects(s: AppState): { level: number; title: string; subjects: Subject[] }[] {
  const field = s.profile.primaryField;
  if (!field) return [];
  const d = DISCIPLINE_BY_ID[field];
  const hidden = new Set(s.curriculum.hidden);
  const levels = d.levels.map((lv) => ({ level: lv.level, title: lv.title, subjects: lv.subjectIds.filter((id) => !hidden.has(id)).map((id) => SUBJECT_BY_ID[id]).filter(Boolean) }));
  const inPath = new Set(d.levels.flatMap((l) => l.subjectIds));
  const added = s.curriculum.added.filter((id) => !inPath.has(id) && SUBJECT_BY_ID[id]).map((id) => SUBJECT_BY_ID[id]);
  if (added.length) levels.push({ level: 99, title: "Added by you", subjects: added });
  return levels;
}

function comfortableFromDiagnostic(s: AppState): Set<string> {
  const ok = new Set<string>();
  const by = s.profile.diagnostic?.byArea ?? {};
  for (const [area, correct] of Object.entries(by)) if (correct && DIAGNOSTIC_AREA_SUBJECT[area]) ok.add(DIAGNOSTIC_AREA_SUBJECT[area]);
  return ok;
}

export function prerequisiteState(s: AppState, subject: Subject) {
  const comfortable = comfortableFromDiagnostic(s);
  return subject.prerequisites.map((id) => {
    const p = SUBJECT_BY_ID[id];
    const st = subjectStats(s, p);
    const met = st.status === "mastered" || st.status === "practicing" || comfortable.has(id) || (st.total > 0 && st.completed > 0);
    return { subject: p, met, viaDiagnostic: comfortable.has(id) && st.completed === 0 };
  });
}

export type Recommendation = { subject: Subject; lesson: Lesson | null; reason: string };

/** Recommendations come from prerequisites and actual progress — nothing is invented. */
export function recommendations(s: AppState, limit = 4): Recommendation[] {
  const board = boardSubjects(s).flatMap((l) => l.subjects);
  const ordered = board.length ? board : SUBJECTS;
  const out: Recommendation[] = [];
  const inProgress = ordered.filter((sub) => subjectStats(s, sub).status === "in_progress");
  for (const sub of inProgress) out.push({ subject: sub, lesson: nextLesson(s, sub), reason: "You have started this subject." });
  for (const sub of ordered) {
    if (out.length >= limit) break;
    if (out.some((r) => r.subject.id === sub.id)) continue;
    const st = subjectStats(s, sub);
    if (st.total === 0 || st.status !== "not_started") continue;
    const pre = prerequisiteState(s, sub);
    const unmet = pre.filter((p) => !p.met);
    // Outline-only prerequisites can't be studied here yet, so they don't block.
    const blocking = unmet.filter((p) => subjectStats(s, p.subject).total > 0);
    if (blocking.length) continue;
    const reason = pre.length === 0 ? "A foundation subject with no prerequisites." : unmet.length ? `Prerequisites partly met (${unmet.map((p) => p.subject.title).join(", ")} has no lessons yet).` : "Its prerequisites are complete.";
    out.push({ subject: sub, lesson: nextLesson(s, sub), reason });
  }
  return out.slice(0, limit);
}

/* ---------------- XP, levels, streaks ---------------- */

export const XP_RULES = {
  exercise: 5, exerciseRevealed: 1, code: 15, practice: 3, lessonComplete: 20, mastery: 30, milestone: 25, project: 50,
} as const;

export function totalXp(s: AppState) { return s.xp.reduce((a, e) => a + e.amount, 0); }

/** Level n starts at 40·(n−1)² XP. Levels reflect activity, not competence. */
export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 40)) + 1;
  const start = 40 * (level - 1) ** 2;
  const next = 40 * level ** 2;
  return { level, start, next, progress: (xp - start) / (next - start) };
}

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Current streak in study days. In relaxed mode a single missed day does not
 * break the streak (it just isn't counted). Progress itself is never affected.
 */
export function streak(days: string[], relaxed: boolean, today = new Date()): number {
  const set = new Set(days);
  const d = new Date(today);
  let count = 0;
  let gaps = 0;
  // Allow the streak to be "alive" if the last study day was yesterday.
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 3650; i++) {
    if (set.has(dayKey(d))) { count++; gaps = 0; }
    else {
      gaps++;
      if (!relaxed || gaps > 1) break;
    }
    d.setDate(d.getDate() - 1);
  }
  return count;
}

/* ---------------- Achievements ---------------- */

export type Achievement = { id: string; title: string; description: string; check: (s: AppState) => boolean };

const solvedCode = (s: AppState) => Object.entries(s.exercises).filter(([id, r]) => r.correct && s.submissions[id]?.length);

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-program", title: "First Program", description: "Run code successfully for the first time.", check: (s) => s.codeRuns.okPython + s.codeRuns.okJavascript > 0 },
  { id: "first-debug", title: "First Debug", description: "Pass a coding exercise after a failed attempt.", check: (s) => solvedCode(s).some(([, r]) => r.attempts > 1) },
  { id: "polyglot", title: "Polyglot", description: "Run code successfully in both Python and JavaScript.", check: (s) => s.codeRuns.okPython > 0 && s.codeRuns.okJavascript > 0 },
  { id: "topic-mastered", title: "Topic Mastered", description: "Master your first lesson by passing its checkpoint unaided.", check: (s) => Object.values(s.lessons).some((l) => l.masteredAt) },
  { id: "ds-explorer", title: "Data Structure Explorer", description: "Experiment with three different structures in the laboratory.", check: (s) => ["ds:stack", "ds:queue", "ds:bst", "ds:heap", "ds:hash", "ds:list"].filter((k) => (s.labUsage[k] ?? 0) > 0).length >= 3 },
  { id: "algorithm-analyst", title: "Algorithm Analyst", description: "Master the Big-O lesson and compare sorting algorithms in the lab.", check: (s) => !!s.lessons["alg-big-o"]?.masteredAt && (s.labUsage["algo:compare"] ?? 0) > 0 },
  { id: "systems-tinkerer", title: "Systems Tinkerer", description: "Try the computer architecture, operating systems and networking labs.", check: (s) => ["arch:", "os:", "net:"].every((pre) => Object.keys(s.labUsage).some((k) => k.startsWith(pre) && (s.labUsage[k] ?? 0) > 0)) },
  { id: "logic-builder", title: "Logic Builder", description: "Build a working circuit to a specification.", check: (s) => !!s.exercises["dl-g-circuit-xor"]?.correct || !!s.exercises["dl-g-cp-majority"]?.correct },
  { id: "first-project", title: "First Project", description: "Complete every milestone of a project.", check: (s) => Object.values(s.projects).some((p) => p.completedAt) },
  { id: "consistency", title: "Consistency Milestone", description: "Study on seven different days.", check: (s) => s.studyDays.length >= 7 },
  { id: "subject-complete", title: "Subject Complete", description: "Complete every available lesson in a subject.", check: (s) => SUBJECTS.some((sub) => { const st = subjectStats(s, sub); return st.total > 0 && st.completed === st.total; }) },
];

export function lessonsCompletedCount(s: AppState) {
  return LESSONS.filter((l) => s.lessons[l.id]?.completedAt).length;
}

export function projectProgress(s: AppState, projectId: string) {
  const p = PROJECTS.find((x) => x.id === projectId)!;
  const rec = s.projects[projectId];
  const done = p.milestones.filter((m) => rec?.milestones[m.id]).length;
  return { done, total: p.milestones.length, completed: !!rec?.completedAt, started: !!rec };
}

export function lessonHref(id: string) { return `/lessons/${id}`; }
export function subjectOfLesson(id: string) { const l = LESSON_BY_ID[id]; return l ? SUBJECT_BY_ID[l.subjectId] : null; }
