import { describe, expect, it } from "vitest";
import { DEFAULT_VIEW, type CatView, type Pose } from "@/components/companion/CatSvg";
import { CATS } from "@/components/companion/cats";
import { PERSONALITIES, type Actor } from "@/components/companion/personalities";
import type { CompanionEvent } from "@/lib/events";

/** An actor whose waits resolve instantly; records every view it passes through. */
function mockActor(start: Partial<CatView>, opts: { canWalk?: boolean; minutes?: number; maxWaits?: number; holdFor?: number } = {}) {
  let view: CatView = { ...DEFAULT_VIEW, ...start };
  const poses: Pose[] = [view.pose];
  let waits = 0;
  let holds = 0;
  const a: Actor = {
    before: view,
    set: (p) => { view = { ...view, ...p }; },
    wait: async () => { if (++waits > (opts.maxWaits ?? 400)) throw new Error("stop"); },
    goTo: async (pose) => { if (view.pose !== pose) { view = { ...view, pose, prop: null, pawUp: false, writing: false }; poses.push(pose); } },
    snap: (pose) => { view = { ...view, pose, prop: null }; poses.push(pose); },
    sound: () => {},
    view: () => view,
    walk: async (_to, o) => { if (!opts.canWalk) return false; poses.push("walk"); view = { ...view, pose: o?.stopAt !== undefined ? "walk" : "sit" }; return true; },
    x: () => 0.5,
    canWalk: !!opts.canWalk,
    minutes: () => opts.minutes ?? 1,
    twitch: () => {},
    rand: (x) => x,
    chance: () => true,
    pokes: () => 0,
    // Held for a few checks, then released.
    held: () => ++holds <= (opts.holdFor ?? 0),
  };
  return { a, get view() { return view; }, poses, get waits() { return waits; } };
}

const EVENTS: CompanionEvent[] = ["correct", "wrong", "greet", "lesson-complete", "mastery", "achievement", "project-complete"];
const POSES: Pose[] = ["sit", "lie", "curl", "sprawl", "stretch", "walk"];

describe("cat personalities", () => {
  for (const cat of CATS) {
    const persona = PERSONALITIES[cat.id];

    it(`${cat.defaultName}: every idle behaviour in every pose runs to completion and tidies up`, async () => {
      for (const pose of POSES) {
        for (const minutes of [1, 40]) {
          const options = persona.idle(mockActor({ pose }, { canWalk: true, minutes }).a);
          expect(options.length).toBeGreaterThan(0);
          for (const [, script] of options) {
            const m = mockActor({ pose }, { canWalk: true, minutes });
            await script(m.a);
            // Props belong to one activity; none may be left lying around afterwards.
            expect(m.view.prop, `${cat.id} left a ${m.view.prop} out (from ${pose})`).toBeNull();
            expect(m.view.writing).toBe(false);
          }
        }
      }
    });

    it(`${cat.defaultName}: reacts to every learning event without errors`, async () => {
      for (const e of EVENTS) for (const pose of POSES) {
        const m = mockActor({ pose, eyes: pose === "curl" ? "closed" : "open" });
        const script = persona.react(e, m.a);
        if (script) await script(m.a);
      }
    });

    it(`${cat.defaultName}: responds to being clicked in any pose`, async () => {
      for (const pose of POSES) {
        const m = mockActor({ pose, eyes: pose === "curl" ? "closed" : "open" });
        await persona.poke(m.a)(m.a);
      }
    });
  }

  for (const cat of CATS) {
    it(`${cat.defaultName}: can be petted, have its tail touched and be stroked in any pose`, async () => {
      for (const pose of POSES) for (const asleep of [false, true]) {
        const start = { pose, eyes: asleep ? ("closed" as const) : ("open" as const) };
        for (const make of [(a: Actor) => PERSONALITIES[cat.id].pet(a), (a: Actor) => PERSONALITIES[cat.id].tail(a)]) {
          const m = mockActor(start);
          await make(m.a)(m.a);
          expect(m.view.purr).toBe(false);
        }
        const m = mockActor(start, { holdFor: 20 });
        await PERSONALITIES[cat.id].stroke(m.a);
        expect(m.view.purr, `${cat.id} still purring after release`).toBe(false);
        expect(m.view.prop).toBeNull();
      }
    });
  }

  it("stroking: Marmalade melts into a sprawl, the others stay sitting", async () => {
    const mar = mockActor({ pose: "sit" }, { holdFor: 20 });
    await PERSONALITIES.orange.stroke(mar.a);
    expect(mar.view.pose).toBe("sprawl");
    for (const id of ["black", "white"] as const) {
      const m = mockActor({ pose: "sit" }, { holdFor: 20 });
      await PERSONALITIES[id].stroke(m.a);
      expect(m.view.pose).toBe("sit");
    }
  });

  it("the three cats have different repertoires", () => {
    const names = CATS.map((c) => PERSONALITIES[c.id].idle(mockActor({ pose: "sit" }, { canWalk: true }).a).map(([, s]) => s.toString()).join("|"));
    expect(new Set(names).size).toBe(3);
  });

  it("Marmalade stays put for a correct answer but gets up for a big moment", async () => {
    const small = mockActor({ pose: "lie", eyes: "half" });
    await PERSONALITIES.orange.react("correct", small.a)!(small.a);
    expect(small.poses).toEqual(["lie"]);
    const big = mockActor({ pose: "lie", eyes: "half" });
    await PERSONALITIES.orange.react("mastery", big.a)!(big.a);
    expect(big.poses).toContain("sit");
  });

  it("focus mode is a quiet loop: Ink reads, Marmalade sleeps, Quill takes notes", async () => {
    const seen: Record<string, Set<string | null>> = {};
    for (const cat of CATS) {
      const m = mockActor({ pose: cat.homePose }, { maxWaits: 60 });
      const props = new Set<string | null>();
      const orig = m.a.set;
      m.a.set = (p) => { orig(p); props.add(m.view.prop); };
      await expect(PERSONALITIES[cat.id].focus(m.a)).rejects.toThrow("stop");
      seen[cat.id] = props;
    }
    expect(seen.black.has("book")).toBe(true);
    expect(seen.white.has("clipboard")).toBe(true);
    expect([...seen.orange].filter(Boolean)).toEqual([]);
  });
});

describe("touch zones", () => {
  it("finds the head, body and tail in each cat's sitting pose", async () => {
    const { touchZone } = await import("@/components/companion/touch");
    const [ink, mar, quill] = CATS;
    expect(touchZone(ink, "sit", 100, 60)).toBe("head");
    expect(touchZone(ink, "sit", 100, 125)).toBe("body");
    expect(touchZone(ink, "sit", 75, 162)).toBe("tail");
    expect(touchZone(mar, "sit", 170, 156)).toBe("tail");
    expect(touchZone(quill, "sit", 150, 100)).toBe("tail");
    expect(touchZone(mar, "sprawl", 62, 114)).toBe("head");
  });
});
