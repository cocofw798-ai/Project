import { describe, expect, it } from "vitest";
import { LESSON_BY_ID, lessonExercises } from "@/content";
import { defaultState, migrate } from "@/lib/defaults";
import { STARTER_TREATS, TOYS, nextToy, stopsFinished, treatsLeft, unlockedToys } from "@/lib/toys";

const iso = "2026-11-01T10:00:00.000Z";

describe("toys", () => {
  it("unlock in order, starting with treats", () => {
    const at = TOYS.map((t) => t.unlockAt);
    expect(at[0]).toBe(0);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(new Set(TOYS.map((t) => t.id)).size).toBe(TOYS.length);
  });

  it("a new learner has treats, hot chocolate and the starter items, and the first earned toy is two stops away", () => {
    const s = defaultState();
    expect(stopsFinished(s)).toBe(0);
    // Treats, hot chocolate and a handful of floor items from the start.
    expect(unlockedToys(s)).toEqual(["treats", "cocoa", "cucumber", "duck", "snowball", "gingerbread", "bauble", "snowglobe", "laptop"]);
    const first = TOYS.find((t) => t.unlockAt > 0)!;
    expect(nextToy(s)).toEqual({ toy: first, remaining: first.unlockAt });
    expect(treatsLeft(s)).toBe(STARTER_TREATS);
  });

  it("counts finished lesson stops and review sessions", () => {
    const s = defaultState();
    const lesson = LESSON_BY_ID["pf-variables"];
    s.lessons[lesson.id] = { startedAt: iso, lastVisitedAt: iso, completedAt: iso, masteredAt: iso, version: 1 };
    for (const { exercise } of lessonExercises(lesson)) {
      s.exercises[exercise.id] = { attempts: 1, correct: true, revealed: false, hintsUsed: 0, firstCorrectAt: iso, lastCorrectAt: iso };
    }
    const fromLesson = stopsFinished(s);
    expect(fromLesson).toBeGreaterThan(0);
    s.path.reviews = [iso, iso];
    expect(stopsFinished(s)).toBe(fromLesson + 2);
  });

  it("keeps counting reviews past the 200 kept in history", () => {
    const s = defaultState();
    s.path.reviews = Array(200).fill(iso);
    s.path.reviewsTotal = 260;
    expect(stopsFinished(s)).toBe(260);
    expect(nextToy(s)).toBeNull();
    expect(unlockedToys(s)).toHaveLength(TOYS.length);
  });

  it("treats are earned per stop and never go below zero", () => {
    const s = defaultState();
    s.path.reviews = Array(5).fill(iso);
    expect(treatsLeft(s)).toBe(STARTER_TREATS + 5);
    s.play.treatsEaten = 100;
    expect(treatsLeft(s)).toBe(0);
  });

  it("old saves without play state migrate cleanly", () => {
    const s = migrate({ profile: { onboarded: true, name: "Sam" }, path: { prefer: [], reviews: [iso] } });
    expect(s.play).toEqual({ treatsEaten: 0, announced: [], plays: {}, lastTreats: [] });
    expect(stopsFinished(s)).toBe(1);
  });
});
