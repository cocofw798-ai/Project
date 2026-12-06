import { describe, expect, it } from "vitest";
import { LESSON_BY_ID, lessonExercises } from "@/content";
import { checkFill, checkMatch, checkMcq, checkMulti, checkOrder, checkPredict, seededShuffle } from "@/lib/exercise-check";
import { defaultState } from "@/lib/defaults";
import { canComplete, dayKey, levelInfo, lessonStatus, meetsMastery, streak } from "@/lib/progress";

describe("exercise checking", () => {
  it("checks each kind strictly", () => {
    const mcq = { id: "x", kind: "mcq" as const, prompt: "", hints: [], explanation: "", options: ["a", "b"], answer: 1 };
    expect(checkMcq(mcq, 1).correct).toBe(true);
    expect(checkMcq(mcq, 0).correct).toBe(false);
    expect(checkMcq(mcq, null).correct).toBe(false);
    const multi = { id: "x", kind: "multi" as const, prompt: "", hints: [], explanation: "", options: ["a", "b", "c"], answers: [0, 2] };
    expect(checkMulti(multi, [2, 0]).correct).toBe(true);
    expect(checkMulti(multi, [0]).correct).toBe(false);
    expect(checkMulti(multi, [0, 1, 2]).correct).toBe(false);
    const fill = { id: "x", kind: "fill" as const, prompt: "", hints: [], explanation: "", template: "a ___ b ___", blanks: [["for"], ["in", "IN"]] };
    expect(checkFill(fill, [" For ", "in"]).correct).toBe(true);
    expect(checkFill(fill, ["while", "in"]).parts).toEqual([false, true]);
    const order = { id: "x", kind: "order" as const, prompt: "", hints: [], explanation: "", items: ["1", "2", "3"] };
    expect(checkOrder(order, ["1", "2", "3"]).correct).toBe(true);
    expect(checkOrder(order, ["2", "1", "3"]).correct).toBe(false);
    const match = { id: "x", kind: "match" as const, prompt: "", hints: [], explanation: "", pairs: [["a", "S"], ["b", "Q"], ["c", "S"]] as [string, string][] };
    expect(checkMatch(match, ["S", "Q", "S"]).correct).toBe(true);
    expect(checkMatch(match, ["S", "S", "S"]).correct).toBe(false);
    expect(checkMatch(match, ["S", null, "S"]).correct).toBe(false);
    const pred = { id: "x", kind: "predict" as const, prompt: "", hints: [], explanation: "", language: "python" as const, code: "", answer: "1\n2" };
    expect(checkPredict(pred, "1  \r\n2\n").correct).toBe(true);
    expect(checkPredict(pred, "12").correct).toBe(false);
  });
  it("shuffle is deterministic and never presents the solved order", () => {
    const items = ["a", "b", "c", "d"];
    expect(seededShuffle(items, "s1")).toEqual(seededShuffle(items, "s1"));
    for (let i = 0; i < 50; i++) expect(seededShuffle(items, `seed${i}`)).not.toEqual(items);
  });
});

describe("progress rules", () => {
  it("levels grow quadratically", () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(39).level).toBe(1);
    expect(levelInfo(40).level).toBe(2);
    expect(levelInfo(160).level).toBe(3);
  });
  it("streaks: strict vs relaxed", () => {
    const today = new Date(2026, 5, 10);
    const d = (n: number) => { const x = new Date(today); x.setDate(x.getDate() - n); return dayKey(x); };
    expect(streak([d(0), d(1), d(2)], false, today)).toBe(3);
    expect(streak([d(1), d(2)], false, today)).toBe(2); // still alive if studied yesterday
    expect(streak([d(0), d(2), d(3)], false, today)).toBe(1);
    expect(streak([d(0), d(2), d(3)], true, today)).toBe(3);
    expect(streak([d(0), d(3)], true, today)).toBe(1);
    expect(streak([], true, today)).toBe(0);
  });
  it("completion requires practice; mastery requires unaided checkpoint", () => {
    const lesson = LESSON_BY_ID["pf-variables"];
    const s = defaultState();
    s.lessons[lesson.id] = { startedAt: "", lastVisitedAt: "", version: lesson.version };
    expect(lessonStatus(s, lesson.id)).toBe("in_progress");
    expect(canComplete(s, lesson)).toBe(false);
    for (const { exercise, mastery } of lessonExercises(lesson)) if (!mastery) s.exercises[exercise.id] = { attempts: 1, correct: true, revealed: false, hintsUsed: 0 };
    expect(canComplete(s, lesson)).toBe(true);
    expect(meetsMastery(s, lesson)).toBe(false);
    const cps = lessonExercises(lesson).filter((e) => e.mastery);
    cps.forEach(({ exercise }, i) => (s.exercises[exercise.id] = { attempts: 1, correct: true, revealed: i === 0, hintsUsed: 0 }));
    expect(meetsMastery(s, lesson)).toBe(false);
    s.exercises[cps[0].exercise.id].revealed = false;
    expect(meetsMastery(s, lesson)).toBe(true);
  });
});
