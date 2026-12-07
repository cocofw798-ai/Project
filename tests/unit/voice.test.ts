import { describe, expect, it } from "vitest";
import { greetingFor, momentFor, pickLine, touchMoment, VOICE, type Moment } from "@/components/companion/voice";
import { CATS } from "@/components/companion/cats";

const MOMENTS = Object.keys(VOICE.black) as Moment[];

describe("cat voices", () => {
  it("gives every cat something to say at every moment, short enough for a phone bubble", () => {
    for (const cat of CATS) {
      expect(Object.keys(VOICE[cat.id]).sort()).toEqual([...MOMENTS].sort());
      for (const m of MOMENTS) {
        expect(VOICE[cat.id][m].length).toBeGreaterThan(0);
        for (const line of VOICE[cat.id][m]) expect(line.length).toBeLessThanOrEqual(44);
      }
    }
  });

  it("gives the three cats different lines", () => {
    const seen = new Map<string, string>();
    for (const cat of CATS) for (const m of MOMENTS) for (const line of VOICE[cat.id][m]) {
      expect(seen.get(line) ?? cat.id).toBe(cat.id);
      seen.set(line, cat.id);
    }
  });

  it("doesn't repeat the line it just said", () => {
    for (let i = 0; i < 50; i++) {
      const a = pickLine("white", "correct");
      expect(pickLine("white", "correct", a)).not.toBe(a);
    }
  });

  it("notices runs of right and wrong answers", () => {
    const run = { correct: 0, wrong: 0 };
    expect(["correct", "correct", "correct", "wrong", "wrong", "correct"].map((e) => momentFor(e as "correct", run)))
      .toEqual(["correct", "correct", "streak", "wrong", "wrongAgain", "correct"]);
    expect(momentFor("celebrate", run)).toBeNull();
    expect(momentFor("lesson-complete", run)).toBe("lesson-complete");
  });

  it("greets by time of day", () => {
    expect([2, 7, 14, 23].map(greetingFor)).toEqual(["late", "morning", "greet", "late"]);
    expect(momentFor("greet", { correct: 0, wrong: 0 }, 8)).toBe("morning");
  });

  it("wakes up before anything else when tapped asleep", () => {
    expect(touchMoment("tail", true)).toBe("wake");
    expect(["head", "body", "tail", "stroke"].map((z) => touchMoment(z as "head", false))).toEqual(["pet", "poke", "tail", "stroke"]);
  });
});
