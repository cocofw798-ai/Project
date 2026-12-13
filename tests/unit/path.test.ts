import { describe, expect, it } from "vitest";
import { LESSON_BY_ID, SUBJECT_BY_ID, lessonExercises, subjectLessons } from "@/content";
import { defaultState } from "@/lib/defaults";
import { dueReviews, exerciseFreshness, parseStopId, planTrail, stopExercises, stopId } from "@/lib/path";
import type { AppState } from "@/lib/state-types";

const T0 = Date.parse("2026-11-01T10:00:00Z");
const DAY = 86_400_000;

function learner(field: AppState["profile"]["primaryField"], experience: AppState["profile"]["experience"] = "none") {
  const s = defaultState();
  s.profile = { ...s.profile, onboarded: true, primaryField: field, experience };
  return s;
}
function master(s: AppState, lessonId: string, at = T0) {
  const iso = new Date(at).toISOString();
  s.lessons[lessonId] = { startedAt: iso, lastVisitedAt: iso, completedAt: iso, masteredAt: iso, version: 1 };
  for (const { exercise } of lessonExercises(LESSON_BY_ID[lessonId])) {
    s.exercises[exercise.id] = { attempts: 1, correct: true, revealed: false, hintsUsed: 0, firstCorrectAt: iso, lastCorrectAt: iso };
  }
}

describe("learning trail planner", () => {
  it("starts a beginner at the very first stop of the major, with reasons", () => {
    const plan = planTrail(learner("cs"), T0);
    expect(plan.current?.id).toBe("pf-variables--learn");
    expect(plan.fork).toEqual([]);
    expect(plan.reasons.join(" ")).toMatch(/Computer Science/);
    expect(plan.reasons.join(" ")).toMatch(/new to programming/);
  });

  it("puts prerequisites before the subjects that need them", () => {
    for (const f of ["cs", "ce", "se", "ai", "cyber", "ds"] as const) {
      const order = planTrail(learner(f), T0).units.map((u) => u.subject.id);
      order.forEach((id, i) => {
        for (const p of planTrail(learner(f), T0).units[i].subject.prerequisites) {
          if (order.includes(p)) expect(order.indexOf(p), `${f}: ${p} before ${id}`).toBeLessThan(i);
        }
      });
    }
  });

  it("marks familiar subjects for experienced learners and starts after them", () => {
    const plan = planTrail(learner("ai", "comfortable"), T0);
    expect(plan.units.find((u) => u.subject.id === "prog-fund")?.status).toBe("familiar");
    expect(plan.currentUnit?.subject.id).not.toBe("prog-fund");
  });

  it("uses the placement check: a right answer marks its subject familiar", () => {
    const s = learner("cs");
    s.profile.diagnostic = { score: 1, total: 6, byArea: { logic: true, programming: false } };
    const plan = planTrail(s, T0);
    expect(plan.units.find((u) => u.subject.id === "digital-logic")?.status).toBe("familiar");
    expect(plan.units.find((u) => u.subject.id === "prog-fund")?.status).toBe("ahead");
  });

  it("shows unwritten subjects as signposts, never as stops", () => {
    const plan = planTrail(learner("cs"), T0);
    // A unit is a signpost exactly when its subject has no written lessons.
    for (const u of plan.units) expect(u.status === "unwritten").toBe(subjectLessons(u.subject).length === 0);
    const unwritten = plan.units.filter((u) => u.status === "unwritten");
    expect(unwritten.every((u) => u.stops.length === 0)).toBe(true);
  });

  it("offers a fork after finishing a unit, and closes it once you choose", () => {
    const s = learner("cs");
    for (const l of subjectLessons(SUBJECT_BY_ID["prog-fund"])) master(s, l.id);
    const plan = planTrail(s, T0);
    expect(plan.fork.length).toBeGreaterThanOrEqual(2);
    const pick = plan.fork[1].subject.id;
    s.path.prefer = [pick];
    const after = planTrail(s, T0);
    expect(after.fork).toEqual([]);
    expect(after.currentUnit?.subject.id).toBe(pick);
  });

  it("counts today's stops toward the pace goal", () => {
    const s = learner("cs");
    s.profile.pace = "intensive";
    master(s, "pf-variables", T0);
    const plan = planTrail(s, T0 + 1000);
    expect(plan.today).toEqual({ done: 3, goal: 4 });
  });
});

describe("review stops", () => {
  it("brings solved exercises back as they fade, more slowly each time", () => {
    const s = learner("cs");
    master(s, "pf-variables", T0);
    expect(dueReviews(s, T0 + 1 * DAY)).toEqual([]);
    expect(dueReviews(s, T0 + 3 * DAY).length).toBeGreaterThan(0);
    expect(planTrail(s, T0 + 3 * DAY).review?.href).toBe("/path/review");
    const id = Object.keys(s.exercises)[0];
    s.exercises[id].practiced = 2; // got it right on two later days
    expect(exerciseFreshness(s, id, T0 + 3 * DAY)?.due).toBe(false);
    expect(exerciseFreshness(s, id, T0 + 13 * DAY)?.due).toBe(true);
  });

  it("brings back wrong answers that were never put right, the next day and first in line", () => {
    const s = learner("cs");
    master(s, "pf-variables", T0);
    const [wrong] = lessonExercises(LESSON_BY_ID["pf-conditionals"] ?? Object.values(LESSON_BY_ID)[1]).map((e) => e.exercise.id);
    s.exercises[wrong] = { attempts: 2, correct: false, revealed: false, hintsUsed: 1, lastAttemptAt: new Date(T0).toISOString() };
    expect(dueReviews(s, T0 + 0.5 * DAY)).not.toContain(wrong); // not the same day
    const due = dueReviews(s, T0 + 3 * DAY);
    expect(due[0]).toBe(wrong);
    expect(due.length).toBeLessThanOrEqual(6);
    expect(planTrail(s, T0 + 3 * DAY).review?.title).toMatch(/mistakes/);
    // Once solved, it follows the normal fading schedule instead.
    s.exercises[wrong] = { ...s.exercises[wrong], correct: true, firstCorrectAt: new Date(T0 + 3 * DAY).toISOString(), lastCorrectAt: new Date(T0 + 3 * DAY).toISOString() };
    expect(dueReviews(s, T0 + 3.5 * DAY)).not.toContain(wrong);
  });

  it("checks the next day that an answer solved with the worked solution has stuck", () => {
    const s = learner("cs");
    master(s, "pf-variables", T0);
    const id = Object.keys(s.exercises)[0];
    s.exercises[id].revealed = true;
    expect(exerciseFreshness(s, id, T0 + 1.2 * DAY)?.due).toBe(true);
    s.exercises[id].practiced = 1;
    expect(exerciseFreshness(s, id, T0 + 1.2 * DAY)?.due).toBe(false);
  });
});

describe("stop sessions", () => {
  it("round-trips stop ids and rejects unknown ones", () => {
    expect(parseStopId(stopId("dl-gates", "checkpoint"))).toEqual({ kind: "checkpoint", lessonId: "dl-gates" });
    expect(parseStopId("review")).toEqual({ kind: "review", lessonId: null });
    expect(parseStopId("nope--practice")).toBeNull();
  });

  it("queues unsolved exercises first, and only the stop's own kind", () => {
    const s = learner("cs");
    const ex = lessonExercises(LESSON_BY_ID["pf-variables"]);
    const practice = ex.filter((e) => !e.mastery).map((e) => e.exercise.id);
    s.exercises[practice[0]] = { attempts: 1, correct: true, revealed: false, hintsUsed: 0 };
    const q = stopExercises(s, stopId("pf-variables", "practice"), T0);
    expect(q).toEqual(practice.slice(1));
    const cp = stopExercises(s, stopId("pf-variables", "checkpoint"), T0);
    expect(cp).toEqual(ex.filter((e) => e.mastery).map((e) => e.exercise.id));
  });
});
