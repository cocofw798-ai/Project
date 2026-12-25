"use client";
import { EXERCISE_INDEX, LESSON_BY_ID, PROJECT_BY_ID } from "@/content";
import type { CodeLanguage } from "@/content/types";
import { companionBus, toast } from "./events";
import { ACHIEVEMENTS, XP_RULES, canComplete, dayKey, meetsMastery } from "./progress";
import type { ActivityEntry, AppState, CatId, Prefs, Profile, SavedItem, Submission } from "./state-types";
import { update } from "./store";

const now = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2, 10);

function addXp(d: AppState, amount: number, reason: string, ref?: string) {
  if (amount <= 0) return;
  d.xp.push({ id: uid(), at: now(), amount, reason, ref });
}
function log(d: AppState, entry: Omit<ActivityEntry, "at">) {
  d.activity.unshift({ ...entry, at: now() });
  d.activity = d.activity.slice(0, 80);
}
function studied(d: AppState) {
  const k = dayKey();
  if (!d.studyDays.includes(k)) d.studyDays.push(k);
}
function checkAchievements(d: AppState) {
  for (const a of ACHIEVEMENTS) {
    if (!d.achievements[a.id] && a.check(d)) {
      d.achievements[a.id] = now();
      log(d, { kind: "achievement", label: `Achievement: ${a.title}`, href: "/progress" });
      queueMicrotask(() => { toast({ title: `Achievement unlocked: ${a.title}`, body: a.description, tone: "success" }); companionBus.emit("achievement"); });
    }
  }
}

/* ---------------- Profile & preferences ---------------- */

export function completeOnboarding(profile: Partial<Profile>, companion: { catId: CatId; name: string }, prefs: Partial<Prefs>) {
  update((d) => {
    d.profile = { ...d.profile, ...profile, onboarded: true, createdAt: d.profile.createdAt === new Date(0).toISOString() ? now() : d.profile.createdAt };
    d.companion.catId = companion.catId;
    d.companion.names[companion.catId] = companion.name.trim().slice(0, 30);
    d.prefs = { ...d.prefs, ...prefs };
  });
}

export function updateProfile(p: Partial<Profile>) { update((d) => { d.profile = { ...d.profile, ...p }; }); }
export function updatePrefs(p: Partial<Prefs>) { update((d) => { d.prefs = { ...d.prefs, ...p }; }); }
export function updateSound(p: Partial<Prefs["sound"]>) { update((d) => { d.prefs.sound = { ...d.prefs.sound, ...p }; }); }
export function updateCompanionPrefs(p: Partial<Prefs["companion"]>) { update((d) => { d.prefs.companion = { ...d.prefs.companion, ...p }; }); }

/** Switching companions never touches progress. */
export function selectCat(catId: CatId) { update((d) => { d.companion.catId = catId; }); }
export function renameCat(catId: CatId, name: string) { update((d) => { d.companion.names[catId] = name.trim().slice(0, 30); }); }
export function markCompanionSeen() { update((d) => { d.companion.lastSeenAt = now(); }); }

/* ---------------- Play ---------------- */

/** A treat was eaten (only ever called when one is left). */
export function eatTreat() {
  update((d) => {
    d.play.treatsEaten += 1;
    d.play.lastTreats = [...d.play.lastTreats, now()].slice(-6);
  });
}
/** Toys whose unlock has been announced, so each is only announced once. */
export function markToysAnnounced(ids: string[]) {
  update((d) => { d.play.announced = [...new Set([...d.play.announced, ...ids])]; });
}
export function markLetterOpened() {
  update((d) => { if (!d.birthday.openedAt) d.birthday.openedAt = now(); });
}
export function markChristmasLetterOpened() {
  update((d) => { if (!d.birthday.christmasOpenedAt) d.birthday.christmasOpenedAt = now(); });
}
/** The birthday present in the play room has been unwrapped (the cake is hers from now on). */
export function openPresent() {
  update((d) => { if (!d.birthday.presentOpenedAt) d.birthday.presentOpenedAt = now(); });
}
/** The coupon never runs out: each use is just remembered. */
export function redeemCoupon(choice: string) {
  update((d) => { d.birthday.couponUses = [...(d.birthday.couponUses ?? []), { at: now(), choice }].slice(-200); });
}
export function recordPlay(toy: string) {
  update((d) => { d.play.plays[toy] = (d.play.plays[toy] ?? 0) + 1; });
}

/* ---------------- Learning ---------------- */

/** At a fork on the trail: this subject goes next (it moves ahead of others that are equally ready). */
export function chooseTrail(subjectId: string) {
  update((d) => { d.path.prefer = [subjectId, ...d.path.prefer.filter((x) => x !== subjectId)].slice(0, 30); });
}

/** A review session was finished (the exercises themselves are recorded as attempts). */
export function finishReview() {
  update((d) => { d.path.reviewsTotal = Math.max(d.path.reviewsTotal ?? 0, d.path.reviews.length) + 1; d.path.reviews = [...d.path.reviews, now()].slice(-200); studied(d); });
}

export function visitLesson(lessonId: string) {
  const lesson = LESSON_BY_ID[lessonId];
  if (!lesson) return;
  update((d) => {
    if (!d.profile.onboarded) return; // visitors are sent to onboarding first
    const r = d.lessons[lessonId];
    if (!r) {
      d.lessons[lessonId] = { startedAt: now(), lastVisitedAt: now(), version: lesson.version };
      log(d, { kind: "lesson", label: `Started “${lesson.title}”`, href: `/lessons/${lessonId}` });
    } else r.lastVisitedAt = now();
    d.lastLessonId = lessonId;
  });
}

export function recordHint(exerciseId: string, level: number) {
  update((d) => {
    const r = (d.exercises[exerciseId] ??= { attempts: 0, correct: false, revealed: false, hintsUsed: 0 });
    r.hintsUsed = Math.max(r.hintsUsed, level);
  });
}

export function recordReveal(exerciseId: string) {
  update((d) => {
    const r = (d.exercises[exerciseId] ??= { attempts: 0, correct: false, revealed: false, hintsUsed: 0 });
    if (!r.correct) r.revealed = true;
  });
}

/** Record an attempt. Awards XP only for the first correct solution (and for later practice), never for repetition. */
export function recordAttempt(exerciseId: string, correct: boolean) {
  const meta = EXERCISE_INDEX[exerciseId];
  update((d) => {
    const r = (d.exercises[exerciseId] ??= { attempts: 0, correct: false, revealed: false, hintsUsed: 0 });
    const wasCorrect = r.correct;
    const previousAttemptDay = r.lastAttemptAt?.slice(0, 10);
    r.attempts += 1;
    r.lastAttemptAt = now();
    studied(d);
    if (correct) r.lastCorrectAt = now();
    if (correct && !wasCorrect) {
      r.correct = true;
      r.firstCorrectAt = now();
      const isCode = meta?.exercise.kind === "code";
      addXp(d, r.revealed ? XP_RULES.exerciseRevealed : isCode ? XP_RULES.code : XP_RULES.exercise, isCode ? "Coding exercise passed" : "Exercise solved", exerciseId);
      log(d, { kind: isCode ? "code" : "exercise", label: `Solved: ${meta ? shortPrompt(meta.exercise.prompt) : exerciseId}`, href: meta?.lessonId ? `/lessons/${meta.lessonId}` : meta?.projectId ? `/projects/${meta.projectId}` : undefined });
    } else if (correct && wasCorrect && previousAttemptDay && previousAttemptDay !== now().slice(0, 10)) {
      // Returning on a later day to practise: a small reward, once per day.
      r.practiced = (r.practiced ?? 0) + 1;
      addXp(d, XP_RULES.practice, "Practice on a previously solved exercise", exerciseId);
    }
    if (meta?.lessonId) evaluateLesson(d, meta.lessonId);
    checkAchievements(d);
  });
  companionBus.emit(correct ? "correct" : "wrong");
}

function shortPrompt(p: string) {
  const t = p.replace(/[`*$\\]/g, "").split("\n")[0];
  return t.length > 70 ? t.slice(0, 67) + "…" : t;
}

function evaluateLesson(d: AppState, lessonId: string) {
  const lesson = LESSON_BY_ID[lessonId];
  const r = d.lessons[lessonId];
  if (!lesson || !r) return;
  if (!r.masteredAt && meetsMastery(d, lesson)) {
    r.masteredAt = now();
    if (!r.completedAt) { r.completedAt = now(); addXp(d, XP_RULES.lessonComplete, "Lesson completed", lessonId); }
    addXp(d, XP_RULES.mastery, "Lesson mastered", lessonId);
    log(d, { kind: "mastery", label: `Mastered “${lesson.title}”`, href: `/lessons/${lessonId}` });
    queueMicrotask(() => { toast({ title: "Mastery checkpoint passed", body: lesson.title, tone: "success" }); companionBus.emit("mastery"); });
  }
}

export function finishLesson(lessonId: string) {
  const lesson = LESSON_BY_ID[lessonId];
  if (!lesson) return;
  update((d) => {
    const r = d.lessons[lessonId];
    if (!r || r.completedAt || !canComplete(d, lesson)) return;
    r.completedAt = now();
    studied(d);
    addXp(d, XP_RULES.lessonComplete, "Lesson completed", lessonId);
    log(d, { kind: "lesson", label: `Completed “${lesson.title}”`, href: `/lessons/${lessonId}` });
    checkAchievements(d);
  });
  companionBus.emit("lesson-complete");
}

export function recordCodeRun(lang: CodeLanguage, ok: boolean) {
  update((d) => {
    if (lang === "python") { d.codeRuns.python++; if (ok) d.codeRuns.okPython++; }
    else { d.codeRuns.javascript++; if (ok) d.codeRuns.okJavascript++; }
    checkAchievements(d);
  });
}

export function recordSubmission(exerciseId: string, sub: Omit<Submission, "at">) {
  update((d) => {
    const list = (d.submissions[exerciseId] ??= []);
    list.unshift({ ...sub, at: now() });
    d.submissions[exerciseId] = list.slice(0, 10);
  });
}

export function recordLabUse(key: string) {
  update((d) => {
    d.labUsage[key] = (d.labUsage[key] ?? 0) + 1;
    checkAchievements(d);
  });
}

/* ---------------- Projects ---------------- */

export function completeMilestone(projectId: string, milestoneId: string) {
  const p = PROJECT_BY_ID[projectId];
  if (!p) return;
  let finished = false;
  update((d) => {
    const rec = (d.projects[projectId] ??= { startedAt: now(), milestones: {} });
    if (rec.milestones[milestoneId]) return;
    rec.milestones[milestoneId] = now();
    addXp(d, XP_RULES.milestone, "Project milestone", `${projectId}/${milestoneId}`);
    log(d, { kind: "project", label: `${p.title}: ${p.milestones.find((m) => m.id === milestoneId)?.title}`, href: `/projects/${projectId}` });
    if (!rec.completedAt && p.milestones.every((m) => rec.milestones[m.id])) {
      rec.completedAt = now();
      finished = true;
      addXp(d, XP_RULES.project, "Project completed", projectId);
      log(d, { kind: "project", label: `Completed project “${p.title}”`, href: `/projects/${projectId}` });
    }
    checkAchievements(d);
  });
  if (finished) companionBus.emit("project-complete");
}

export function startProject(projectId: string) { update((d) => { d.projects[projectId] ??= { startedAt: now(), milestones: {} }; }); }
export function saveReflection(projectId: string, text: string) { update((d) => { const r = (d.projects[projectId] ??= { startedAt: now(), milestones: {} }); r.reflection = text.slice(0, 5000); }); }

/* ---------------- Personal organisation ---------------- */

export function toggleSaved(item: Omit<SavedItem, "savedAt">) {
  update((d) => {
    const i = d.saved.findIndex((s) => s.kind === item.kind && s.id === item.id);
    if (i >= 0) d.saved.splice(i, 1);
    else d.saved.unshift({ ...item, savedAt: now() });
  });
}
export function togglePin(subjectId: string) {
  update((d) => {
    d.pinnedSubjects = d.pinnedSubjects.includes(subjectId) ? d.pinnedSubjects.filter((x) => x !== subjectId) : [...d.pinnedSubjects, subjectId];
  });
}
export function saveNote(key: string, text: string) {
  update((d) => {
    if (!text.trim()) delete d.notes[key];
    else d.notes[key] = { text: text.slice(0, 20000), updatedAt: now() };
  });
}
export function setSubjectHidden(subjectId: string, hidden: boolean) {
  update((d) => {
    d.curriculum.hidden = hidden ? [...new Set([...d.curriculum.hidden, subjectId])] : d.curriculum.hidden.filter((x) => x !== subjectId);
  });
}
export function addSubjectToBoard(subjectId: string) {
  update((d) => { d.curriculum.added = [...new Set([...d.curriculum.added, subjectId])]; d.curriculum.hidden = d.curriculum.hidden.filter((x) => x !== subjectId); });
}
export function removeAddedSubject(subjectId: string) { update((d) => { d.curriculum.added = d.curriculum.added.filter((x) => x !== subjectId); }); }
export function setSemester(subjectId: string, semester: string) {
  update((d) => { if (semester) d.curriculum.semester[subjectId] = semester.slice(0, 40); else delete d.curriculum.semester[subjectId]; });
}
export function mapCourse(course: string, subjectId: string | null) { update((d) => { d.curriculum.courseMap[course] = subjectId; }); }
