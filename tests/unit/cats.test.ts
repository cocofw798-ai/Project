import { describe, expect, it } from "vitest";
import { DEFAULT_VIEW, type CatView, type Pose } from "@/components/companion/CatSvg";
import { CATS } from "@/components/companion/cats";
import { PERSONALITIES, type Actor } from "@/components/companion/personalities";
import type { CompanionEvent } from "@/lib/events";

/** An actor whose waits resolve instantly; records every view it passes through. */
type Pointer = ReturnType<Actor["pointer"]>;
function mockActor(start: Partial<CatView>, opts: { canWalk?: boolean; minutes?: number; maxWaits?: number; holdFor?: number; pointer?: Pointer } = {}) {
  let view: CatView = { ...DEFAULT_VIEW, ...start };
  const poses: Pose[] = [view.pose];
  let waits = 0;
  let holds = 0;
  const a: Actor = {
    before: view,
    set: (p) => { view = { ...view, ...p }; },
    wait: async () => { if (++waits > (opts.maxWaits ?? 400)) throw new Error("stop"); },
    goTo: async (pose) => { if (view.pose !== pose) { view = { ...view, pose, pawUp: false, groom: false, knead: false, wiggle: false }; poses.push(pose); } },
    snap: (pose) => { view = { ...view, pose, groom: false, knead: false, wiggle: false }; poses.push(pose); },
    sound: () => {},
    view: () => view,
    walk: async (_to, o) => { if (!opts.canWalk) return false; poses.push("walk"); view = { ...view, pose: o?.stopAt !== undefined ? "walk" : "sit" }; return true; },
    x: () => 0.5,
    facing: () => 1,
    face: () => {},
    canWalk: !!opts.canWalk,
    minutes: () => opts.minutes ?? 1,
    twitch: () => {},
    rand: (x) => x,
    chance: () => true,
    pokes: () => 0,
    // Held for a few checks, then released.
    held: () => ++holds <= (opts.holdFor ?? 0),
    pointer: () => opts.pointer ?? null,
  };
  return { a, get view() { return view; }, poses, get waits() { return waits; } };
}

const EVENTS: CompanionEvent[] = ["correct", "wrong", "greet", "lesson-complete", "mastery", "achievement", "project-complete"];
const POSES: Pose[] = ["sit", "lie", "curl", "sprawl", "stretch", "walk", "crouch"];

describe("cat personalities", () => {
  for (const cat of CATS) {
    const persona = PERSONALITIES[cat.id];

    it(`${cat.defaultName}: every idle behaviour in every pose runs to completion and tidies up`, async () => {
      for (const pose of POSES) {
        for (const minutes of [1, 40]) for (const pointer of [null, { dx: 0.4, dy: -0.5, near: true }]) {
          const options = persona.idle(mockActor({ pose }, { canWalk: true, minutes, pointer }).a);
          expect(options.length).toBeGreaterThan(0);
          for (const [, script] of options) {
            const m = mockActor({ pose }, { canWalk: true, minutes, pointer });
            await script(m.a);
            // Grooming, kneading, wiggling, leaning in and things in the air belong to one activity; none may linger.
            const left = (["groom", "knead", "wiggle", "purr", "hop", "peer"] as const).filter((k) => m.view[k]);
            expect(left, `${cat.id} still ${left.join(", ")} (from ${pose})`).toEqual([]);
            expect(m.view.effect).toBeNull();
            expect(m.view.prop, `${cat.id} left a prop out (from ${pose})`).toBeNull();
            expect(m.view.stuffed).toBe(false);
            expect(m.view.shadow).toBe(false);
            expect(["normal", "lick"]).toContain(m.view.mouth);
          }
        }
      }
    });

    it(`${cat.defaultName}: notices you coming back, awake or asleep`, async () => {
      for (const pose of POSES) for (const eyes of ["open", "closed"] as const) {
        const m = mockActor({ pose, eyes });
        await persona.notice(m.a);
        expect(m.view.peer).toBe(false);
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
        expect(m.view.knead).toBe(false);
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

  it("every cat sometimes turns to look straight at you, and away again", async () => {
    for (const cat of CATS) {
      const options = PERSONALITIES[cat.id].idle(mockActor({ pose: "sit" }).a);
      let atYou = false, away = false;
      for (const [, script] of options) {
        const m = mockActor({ pose: "sit" });
        const orig = m.a.set;
        m.a.set = (p) => { orig(p); if (p.turn === 0 && m.view.look === 0) atYou = true; if (typeof p.turn === "number" && Math.abs(p.turn) === 1) away = true; };
        await script(m.a);
      }
      expect(atYou, `${cat.id} never looks at you`).toBe(true);
      expect(away, `${cat.id} never looks away`).toBe(true);
    }
  });

  it("with a pointer about, every cat can follow it with its head", async () => {
    for (const cat of CATS) {
      const pointer = { dx: -0.6, dy: 0, near: false };
      const options = PERSONALITIES[cat.id].idle(mockActor({ pose: "sit" }, { pointer }).a);
      const without = PERSONALITIES[cat.id].idle(mockActor({ pose: "sit" }).a);
      const live = (o: typeof options) => o.filter(([w]) => w > 0).length;
      expect(live(options), cat.id).toBeGreaterThan(live(without));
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

  it("focus mode is a quiet loop: Ink loafs and slow-blinks, Marmalade sleeps, Quill sits watching", async () => {
    const seen: Record<string, { poses: Set<Pose>; closed: boolean }> = {};
    for (const cat of CATS) {
      const m = mockActor({ pose: cat.homePose }, { maxWaits: 60 });
      let closed = false;
      const orig = m.a.set;
      m.a.set = (p) => { orig(p); if (m.view.eyes === "closed") closed = true; };
      await expect(PERSONALITIES[cat.id].focus(m.a)).rejects.toThrow("stop");
      seen[cat.id] = { poses: new Set(m.poses.slice(-1)), closed };
    }
    expect([...seen.black.poses]).toEqual(["lie"]);
    expect(seen.black.closed).toBe(true);
    expect([...seen.orange.poses]).toEqual(["curl"]);
    expect([...seen.white.poses]).toEqual(["sit"]);
  });

  it("each cat has moves of its own: Ink hides and vanishes, Marmalade wobbles and gets stuck, Quill chases its tail", async () => {
    const used: Record<string, Set<string>> = {};
    for (const cat of CATS) {
      const keys = new Set<string>();
      for (const pose of POSES) {
        const options = PERSONALITIES[cat.id].idle(mockActor({ pose }, { canWalk: true, pointer: { dx: 0, dy: 0, near: true } }).a);
        for (const [w, s] of options) {
          if (w <= 0) continue;
          const m = mockActor({ pose }, { canWalk: true, pointer: { dx: 0, dy: 0, near: true } });
          const orig = m.a.set;
          m.a.set = (p) => { orig(p); for (const [k, v] of Object.entries(p)) if (k === "prop" && v) keys.add(`prop:${v}`); else if (k === "effect" && v) keys.add(`fx:${v}`); else if (v === true || (typeof v === "number" && ["jiggle", "stumble", "wave"].includes(k) && v > 0)) keys.add(k); };
          await s(m.a).catch((e) => { if (String(e).indexOf("stop") < 0) throw e; });
        }
      }
      used[cat.id] = keys;
    }
    for (const k of ["shy", "shadow", "slip", "stumble", "wave"]) expect(used.black.has(k), `Ink ${k}`).toBe(true);
    for (const k of ["jiggle", "rock", "melt"]) expect(used.orange.has(k), `Marmalade ${k}`).toBe(true);
    for (const k of ["chase", "trot", "rock"]) expect(used.white.has(k), `Quill ${k}`).toBe(true);
    for (const k of ["prop:book", "fx:butterfly-nose", "fx:notes", "prop:box"]) expect(used.black.has(k), `Ink ${k}`).toBe(true);
    for (const k of ["prop:bowl", "prop:empty-bowl", "stuffed", "fx:dream", "prop:box", "fx:zzz"]) expect(used.orange.has(k), `Marmalade ${k}`).toBe(true);
    for (const k of ["prop:yarn", "prop:laser", "fx:butterfly", "prop:box", "prop:bowl"]) expect(used.white.has(k), `Quill ${k}`).toBe(true);
    for (const k of ["prop:book", "prop:yarn", "prop:laser"]) expect(used.orange.has(k), `Marmalade ${k}`).toBe(false);
    expect(used.white.has("prop:book"), "Quill reading").toBe(false);
    // Round 6: each cat's newer moves, and they stay in character.
    for (const k of ["prop:tea", "prop:notes", "fx:bulb", "fx:cloud"]) expect(used.black.has(k), `Ink ${k}`).toBe(true);
    for (const k of ["prop:cushion", "fx:dust", "fx:puff"]) expect(used.orange.has(k), `Marmalade ${k}`).toBe(true);
    for (const k of ["prop:feather", "prop:mouse", "fx:zoom"]) expect(used.white.has(k), `Quill ${k}`).toBe(true);
    for (const k of ["prop:feather", "prop:mouse", "fx:zoom"]) expect(used.orange.has(k), `Marmalade ${k}`).toBe(false);
    expect(used.white.has("prop:tea") || used.white.has("prop:cushion"), "Quill sitting still with tea").toBe(false);
    expect(used.black.has("prop:laser") || used.black.has("prop:bowl"), "Ink eating or chasing lasers").toBe(false);
    // …and doesn't borrow the others' signature moves.
    for (const k of ["shadow", "shy", "chase", "stumble"]) expect(used.orange.has(k), `Marmalade ${k}`).toBe(false);
    for (const k of ["shadow", "shy", "melt", "jiggle"]) expect(used.white.has(k), `Quill ${k}`).toBe(false);
    for (const k of ["chase", "melt", "jiggle", "rock"]) expect(used.black.has(k), `Ink ${k}`).toBe(false);
  });

  it("Quill stalks: crouches, wiggles and pounces at a poke", async () => {
    let wiggled = false;
    for (let i = 0; i < 30 && !wiggled; i++) {
      const m = mockActor({ pose: "sit" });
      const orig = m.a.set;
      m.a.set = (p) => { orig(p); if (m.view.wiggle && m.view.pose === "crouch") wiggled = true; };
      await PERSONALITIES.white.poke(m.a)(m.a);
    }
    expect(wiggled).toBe(true);
  });
});

describe("touch zones", () => {
  it("finds the head, body and tail of each cat", async () => {
    const { touchZone } = await import("@/components/companion/touch");
    const { tailJoints } = await import("@/components/companion/CatSvg");
    const [ink, mar, quill] = CATS;
    expect(touchZone(ink, "sit", 112, 50)).toBe("head");
    expect(touchZone(ink, "sit", 100, 125)).toBe("body");
    for (const cat of [ink, mar, quill]) for (const pose of ["sit", "lie", "walk", "sprawl", "crouch"] as Pose[]) {
      const tip = tailJoints(cat, pose).at(-1)!;
      expect(touchZone(cat, pose, tip[0], tip[1]), `${cat.id} ${pose} tail tip`).toBe("tail");
    }
    expect(touchZone(mar, "sprawl", 156, 122)).toBe("head");
  });
});

describe("hot chocolate", () => {
  async function pour(catId: "black" | "orange" | "white") {
    const { toyScript, emptyToys, QUILL_COCOA_LINES } = await import("@/components/companion/play");
    const t = emptyToys();
    t.kind = "cocoa"; t.cocoa = { x: 200, placed: true, level: 1, seen: false };
    const said: string[] = [], spoken: string[] = [];
    const ctx = {
      catId, name: "Cat", roomW: () => 400, catW: () => 124, toy: () => t, eat: () => false, full: () => false, putTreatsBack: () => {},
      bat: () => {}, pinFeather: () => {}, sink: () => {}, setInBox: () => {}, nipReady: () => true, usedNip: () => {}, nudgeMouse: () => {},
      say: (x: string) => said.push(x), speak: (x: string) => spoken.push(x),
      sip: (n: number) => { t.cocoa.level = Math.max(0, t.cocoa.level - n); }, cocoaSeen: () => { t.cocoa.seen = true; }, nudgeCocoa: (dx: number) => { t.cocoa.x += dx; },
      ...itemCtx(t),
    };
    const m = mockActor({ pose: "sit" }, { canWalk: true });
    const fn = toyScript("cocoa", ctx);
    await fn(m.a);
    return { t, said, spoken, lines: QUILL_COCOA_LINES };
  }
  it("Ink licks it, Marmalade devours it, Quill refuses and says why", async () => {
    const ink = await pour("black");
    expect(ink.t.cocoa.level).toBeGreaterThan(0.5); // a few careful licks
    expect(ink.t.cocoa.level).toBeLessThan(1);
    expect(ink.said.join()).toMatch(/lick/);
    const mar = await pour("orange");
    expect(mar.t.cocoa.level).toBe(0); // the lot
    const quill = await pour("white");
    expect(quill.t.cocoa.level).toBe(1); // not a drop
    expect(quill.spoken[0]).toBe("You know chocolate kills us, right?");
    expect(quill.t.cocoa.seen).toBe(true);
  });
});

/** The floor-item half of a fake play room, shared by the tests. */
function itemCtx(t: import("@/components/companion/play").ToyState) {
  return {
    itemSeen: () => { t.item.seen = true; }, moveItem: (dx: number) => { t.item.x += dx; }, rollItem: (vx: number) => { t.item.vx = vx; },
    useItem: (n: number) => { t.item.level = Math.max(0, t.item.level - n); }, tipItem: () => { t.item.tipped = true; },
    jiggleItem: () => { t.item.bump++; }, removeItem: () => { t.item.placed = false; }, blockItem: (px: number | null) => { t.item.block = px; },
  };
}

describe("floor items", () => {
  async function drop(id: import("@/lib/toys").ItemId, catId: "black" | "orange" | "white") {
    const { toyScript, emptyToys } = await import("@/components/companion/play");
    const t = emptyToys();
    t.kind = id; t.item = { id, x: 260, placed: true, seen: false, level: 1, tipped: false, bump: 0, vx: id === "vacuum" ? 70 : 0, block: null };
    const said: string[] = [];
    const ctx = {
      catId, name: "Cat", roomW: () => 400, catW: () => 124, toy: () => t, eat: () => false, full: () => false, putTreatsBack: () => {},
      bat: () => {}, pinFeather: () => {}, sink: () => {}, setInBox: () => {}, nipReady: () => true, usedNip: () => {}, nudgeMouse: () => {},
      say: (x: string) => said.push(x), speak: (x: string) => said.push(x), sip: () => {}, cocoaSeen: () => {}, nudgeCocoa: () => {},
      ...itemCtx(t),
    };
    const m = mockActor({ pose: "sit" }, { canWalk: true });
    await toyScript(id, ctx)(m.a);
    return { t, said: said.join(" | ") };
  }

  it("every item gets its own reaction from each of the three cats", async () => {
    const { ITEM_IDS, TOY_BY_ID } = await import("@/lib/toys");
    expect(ITEM_IDS.length).toBeGreaterThanOrEqual(14);
    for (const id of ITEM_IDS) {
      expect(TOY_BY_ID[id], id).toBeTruthy();
      const runs = await Promise.all((["black", "orange", "white"] as const).map((c) => drop(id, c)));
      for (const run of runs) { expect(run.t.item.seen, id).toBe(true); expect(run.said.length, id).toBeGreaterThan(0); }
      expect(new Set(runs.map((x) => x.said)).size, `${id}: three different reactions`).toBe(3);
    }
  });

  it("food and drink go the way each cat would have it", async () => {
    expect((await drop("fish", "orange")).t.item.level).toBe(0); // Marmalade: gone
    expect((await drop("gingerbread", "black")).t.item.level).toBeGreaterThan(0.8); // Ink: one button
    expect((await drop("gingerbread", "white")).t.item.tipped).toBe(true); // Quill: knocked him over
    expect((await drop("glass", "black")).t.item.tipped).toBe(true); // Ink: eye contact, then over it goes
    expect((await drop("milk", "black")).t.item.level).toBe(1); // Ink knows better
    expect((await drop("snowball", "white")).t.item.placed).toBe(false); // Quill: burst
  });
});
