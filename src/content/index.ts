import { DISCIPLINES, DISCIPLINE_BY_ID } from "./disciplines";
import { progFundLessons } from "./lessons/prog-fund";
import { dsaLessons } from "./lessons/dsa";
import { logicLessons } from "./lessons/logic";
import { moreLessons } from "./lessons/data-ai-sec-se";
import { foundationLessons2 } from "./lessons/foundations-2";
import { dsaLessons2 } from "./lessons/dsa-2";
import { systemsLessons } from "./lessons/systems";
import { securitySeLessons } from "./lessons/security-se";
import { dataAiLessons } from "./lessons/data-ai";
import { ceLessons } from "./lessons/ce";
import { ceLessons2 } from "./lessons/ce-2";
import { ceLessons3 } from "./lessons/ce-3";
import { ceLessons4 } from "./lessons/ce-4";
import { ceLessons5 } from "./lessons/ce-5";
import { ceLessons6 } from "./lessons/ce-6";
import { ceLessons7 } from "./lessons/ce-7";
import { ceLessons8 } from "./lessons/ce-8";
import { PROJECTS } from "./projects";
import { SUBJECTS, SUBJECT_BY_ID } from "./subjects";
import type { Block, Exercise, Lesson, Subject } from "./types";
import { moreSeLessons } from "./lessons/more-se";
import { moreAiLessons } from "./lessons/more-ai";
import { moreDataLessons } from "./lessons/more-data";
import { moreSecLessons } from "./lessons/more-sec";

export { DISCIPLINES, DISCIPLINE_BY_ID, SUBJECTS, SUBJECT_BY_ID, PROJECTS };

export const LESSONS: Lesson[] = [
  ...progFundLessons, ...dsaLessons, ...logicLessons, ...moreLessons,
  ...foundationLessons2, ...dsaLessons2, ...systemsLessons, ...securitySeLessons, ...dataAiLessons, ...ceLessons, ...ceLessons2, ...ceLessons3, ...ceLessons4, ...ceLessons5, ...ceLessons6, ...ceLessons7, ...ceLessons8, ...moreSecLessons, ...moreDataLessons, ...moreAiLessons, ...moreSeLessons,
];
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const PROJECT_BY_ID = Object.fromEntries(PROJECTS.map((p) => [p.id, p]));

/** All exercises in a lesson, in order, flagged with whether they belong to a mastery checkpoint. */
export function lessonExercises(lesson: Lesson): { exercise: Exercise; mastery: boolean }[] {
  const out: { exercise: Exercise; mastery: boolean }[] = [];
  for (const b of lesson.blocks) {
    if (b.type === "exercise") out.push({ exercise: b.exercise, mastery: false });
    if (b.type === "checkpoint") for (const e of b.exercises) out.push({ exercise: e, mastery: true });
  }
  return out;
}

export const EXERCISE_INDEX: Record<string, { exercise: Exercise; lessonId?: string; projectId?: string; mastery: boolean }> = (() => {
  const idx: Record<string, { exercise: Exercise; lessonId?: string; projectId?: string; mastery: boolean }> = {};
  for (const l of LESSONS) for (const { exercise, mastery } of lessonExercises(l)) idx[exercise.id] = { exercise, lessonId: l.id, mastery };
  for (const p of PROJECTS) for (const ms of p.milestones) idx[ms.exercise.id] = { exercise: ms.exercise, projectId: p.id, mastery: false };
  return idx;
})();

export function subjectLessons(subject: Subject): Lesson[] {
  return subject.modules.flatMap((m) => m.lessons).map((id) => LESSON_BY_ID[id]).filter(Boolean);
}

export function subjectsForDiscipline(id: string): Subject[] {
  return SUBJECTS.filter((s) => s.disciplines.includes(id as Subject["disciplines"][number]));
}

export function codingExercises() {
  return Object.values(EXERCISE_INDEX).filter((e) => e.exercise.kind === "code" && e.lessonId);
}

export function blockHasWidget(blocks: Block[]) {
  return blocks.some((b) => b.type === "interactive");
}
