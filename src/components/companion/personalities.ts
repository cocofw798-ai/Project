import type { CompanionEvent } from "@/lib/events";
import type { SoundKind } from "@/lib/sound";
import type { CatId } from "@/lib/state-types";
import type { CatView, Pose } from "./CatSvg";

/**
 * Behaviour scripts. Each cat has its own repertoire, its own reactions to
 * learning events and its own response to being clicked; the shared engine in
 * useCatBehavior only provides timing, pose transitions and cancellation.
 *
 * Scripts are written as plain async sequences. When a newer sequence starts
 * (a reaction, a click), `wait` and `set` throw and the old script just stops.
 */
export type Actor = {
  set(p: Partial<CatView>): void;
  wait(ms: number): Promise<void>;
  goTo(pose: Pose): Promise<void>;
  /** Jump straight to a pose with no in-between steps (a flop, a pounce). */
  snap(pose: Pose): void;
  sound(k: SoundKind): void;
  view(): CatView;
  /** The view just before this sequence started (to carry on what the cat was doing). */
  before: CatView;
  /** Walk to x in 0..1 (random when omitted). Resolves false if wandering is off. */
  walk(to?: number, opts?: { stopAt?: number }): Promise<boolean>;
  x(): number;
  canWalk: boolean;
  /** Minutes since the page was opened: cats get sleepier over a long session. */
  minutes(): number;
  twitch(side?: "l" | "r"): void;
  rand(a: number, b: number): number;
  chance(p: number): boolean;
  /** Times the cat has been poked recently (for "five more minutes"). */
  pokes(): number;
  /** True while the learner is holding a finger or the mouse button on the cat. */
  held(): boolean;
};

type Script = (a: Actor) => Promise<void>;
type Weighted = [number, Script][];

export type Personality = {
  /** Weighted idle behaviours for the current pose. */
  idle(a: Actor): Weighted;
  react(e: CompanionEvent, a: Actor): Script | null;
  /** A tap on the body (or a click with the keyboard). */
  poke(a: Actor): Script;
  /** A tap on the head: a little scratch behind the ears. */
  pet(a: Actor): Script;
  /** A tap on the tail. Cats have opinions about this. */
  tail(a: Actor): Script;
  /** Press and hold: stroking. Runs while `a.held()`, then finishes in character. */
  stroke: Script;
  /** What to do in focus mode — a long, quiet loop. */
  focus: Script;
};

const r = (a: number, b: number) => a + Math.random() * (b - a);

/* ================================================================== */
/*  Ink — the black cat. Studious, observant, a little particular.    */
/* ================================================================== */

const ink = {
  async read(a: Actor, pages = Math.round(r(1, 3))) {
    await a.goTo("sit");
    a.set({ prop: "book", lookY: 1, ears: "forward", tail: "idle" });
    await a.wait(700);
    for (let p = 0; p < pages; p++) {
      for (let line = 0; line < 3; line++) {
        a.set({ look: -1 }); await a.wait(r(500, 750));
        a.set({ look: 0 }); await a.wait(r(380, 520));
        a.set({ look: 1 }); await a.wait(r(500, 700));
      }
      if (a.chance(0.3)) await ink.glasses(a, true);
      a.set({ pawTap: true, look: 0 }); await a.wait(320);
      a.set({ page: a.view().page + 1 }); a.sound("paw"); await a.wait(260);
      a.set({ pawTap: false }); await a.wait(r(500, 900));
    }
    a.set({ lookY: 0, look: 0, ears: "neutral" });
    await a.wait(700);
    a.set({ prop: null });
  },
  async glasses(a: Actor, keepReading = false) {
    a.set({ pawUp: true, ...(keepReading ? {} : { lookY: 0 }) }); await a.wait(420);
    a.set({ glassesUp: true, eyes: "half" }); await a.wait(320);
    a.set({ glassesUp: false, eyes: "open" }); await a.wait(260);
    a.set({ pawUp: false }); await a.wait(300);
  },
  async observe(a: Actor) {
    // Something crosses the room. Ink follows it with its eyes only, perfectly still.
    a.set({ ears: "forward" });
    a.set({ look: -1 }); await a.wait(r(900, 1300));
    a.set({ look: 0 }); await a.wait(r(900, 1300));
    a.set({ look: 1 }); await a.wait(r(1100, 1600));
    a.set({ tail: "flick" }); await a.wait(800);
    a.set({ look: 0, ears: "neutral", tail: "idle" });
  },
  async slowBlink(a: Actor) {
    // A cat's way of saying "I like you".
    a.set({ look: 0, lookY: 0 });
    await a.wait(300);
    a.set({ eyes: "half" }); await a.wait(450);
    a.set({ eyes: "closed" }); await a.wait(650);
    a.set({ eyes: "half" }); await a.wait(350);
    a.set({ eyes: "open" });
  },
  async groom(a: Actor) {
    await a.goTo("sit");
    for (let i = 0; i < 2; i++) {
      a.set({ pawUp: true, mouth: "lick", eyes: "half" }); await a.wait(700);
      a.set({ mouth: "normal" }); await a.wait(300);
    }
    a.set({ tilt: -9 }); await a.wait(650); // smooths behind the ear
    a.set({ tilt: 0, pawUp: false, eyes: "open" }); await a.wait(400);
    await ink.glasses(a); // then checks everything is straight again
  },
  async sitNeatly(a: Actor) {
    await a.wait(r(1800, 3200));
    if (a.chance(0.5)) { a.set({ tail: "flick" }); await a.wait(800); a.set({ tail: "idle" }); }
  },
};

const INK: Personality = {
  idle(a) {
    const pose = a.view().pose;
    const sleepy = a.minutes() > 30 ? 3 : 1;
    if (pose === "curl") return [[1, async (b) => { await b.wait(r(8000, 14000)); }], [1, wakeUp]];
    if (pose !== "sit") return [[1, async (b) => { await b.goTo("sit"); }]];
    return [
      [5, (b) => ink.read(b)],
      [3, ink.observe],
      [2, (b) => ink.glasses(b)],
      [2, ink.slowBlink],
      [2, ink.groom],
      [1, stretchOut],
      [a.canWalk ? 2 : 0, async (b) => { if (await b.walk()) await b.wait(300); }],
      [2, ink.sitNeatly],
      [sleepy - 1, napCurled],
    ];
  },
  react(e, a) {
    const reading = a.before.prop === "book";
    switch (e) {
      case "correct":
        // A small, approving nod — over the top of the book if it was reading.
        return async (b) => {
          if (reading) b.set({ prop: "book", lookY: 0 }); else await b.goTo("sit");
          b.set({ nod: b.view().nod + 1, eyes: "half", tail: "flick", ears: "forward" }); await b.wait(500);
          b.set({ eyes: "open" }); await b.wait(500);
          if (reading) { b.set({ lookY: 1 }); await b.wait(1200); b.set({ prop: null, lookY: 0 }); }
        };
      case "wrong":
        return async (b) => {
          await b.goTo("sit");
          b.set({ effect: "dots", look: -1, tilt: 4 }); await b.wait(900);
          await ink.glasses(b);
          b.set({ effect: null, look: 0, tilt: 0 });
        };
      case "greet":
        return async (b) => { await b.goTo("sit"); b.set({ mouth: "open" }); b.sound("meow"); await b.wait(500); b.set({ mouth: "normal" }); await ink.slowBlink(b); };
      case "focus": return INK.focus;
      default: // lesson-complete, mastery, project-complete, achievement
        return async (b) => {
          await b.goTo("sit");
          b.set({ eyes: "happy", hop: true, effect: "sparkle", mouth: "smile", ears: "forward" });
          b.sound("success"); b.sound("meow");
          await b.wait(700);
          b.set({ hop: false }); await b.wait(500);
          b.set({ eyes: "open", mouth: "normal", nod: b.view().nod + 1 }); await b.wait(700);
          b.set({ effect: null, ears: "neutral" });
        };
    }
  },
  poke(a) {
    if (a.view().pose === "curl") return wakeUp;
    if (a.view().prop === "book" || a.before.prop === "book")
      return async (b) => { b.set({ prop: "book", lookY: 0, glassesUp: true }); await b.wait(900); b.set({ glassesUp: false }); await ink.slowBlink(b); b.set({ prop: null }); };
    const opts: Script[] = [
      ink.slowBlink,
      async (b) => { b.set({ purr: true, eyes: "half" }); b.sound("purr"); await b.wait(1500); b.set({ purr: false, eyes: "open" }); },
      async (b) => { b.set({ mouth: "open", effect: "note" }); b.sound("meow"); await b.wait(600); b.set({ mouth: "normal" }); await b.wait(600); b.set({ effect: null }); },
      (b) => ink.glasses(b),
    ];
    return opts[Math.floor(Math.random() * opts.length)];
  },
  pet(a) {
    if (a.view().pose === "curl") return wakeUp;
    return async (b) => {
      // Leans into it, keeps hold of the book if it was reading.
      const book = b.before.prop === "book";
      b.set({ prop: book ? "book" : null, lookY: 0, tilt: 10, eyes: "half", ears: "neutral", purr: true });
      b.sound("purr");
      await b.wait(1400);
      b.set({ tilt: 0, purr: false, eyes: "open", nod: b.view().nod + 1 });
      await b.wait(500);
      if (book) { b.set({ lookY: 1 }); await b.wait(1500); b.set({ prop: null, lookY: 0 }); }
    };
  },
  tail() {
    // Particular about its tail: a flick, a look, a pointed adjustment of the glasses.
    return async (b) => {
      b.set({ ears: "back", look: 1, tail: "flick", eyes: "open" });
      await b.wait(700);
      b.set({ look: 0, effect: "dots" });
      await b.wait(900);
      b.set({ effect: null, glassesUp: true }); await b.wait(500);
      b.set({ glassesUp: false, ears: "neutral", tail: "idle" });
    };
  },
  async stroke(a) {
    const asleep = a.view().pose === "curl";
    a.set({ purr: true, tilt: asleep ? 0 : 8, eyes: asleep ? "closed" : "half", ears: "neutral" });
    a.sound("purr");
    let t = 0;
    while (a.held()) { await a.wait(250); if ((t += 250) % 3000 === 0) a.sound("purr"); if (t === 2500 && !asleep) a.set({ eyes: "closed" }); }
    a.set({ purr: false, tilt: 0 });
    if (asleep) return;
    await ink.slowBlink(a); // the cat way of saying "I trust you"
  },
  async focus(a) {
    // Ink reads quietly beside you for as long as you focus.
    for (;;) { await ink.read(a, 3); await a.wait(r(1500, 3000)); }
  },
};

/* ================================================================== */
/*  Marmalade — the orange cat. Lazy, warm, a bit of a goof.          */
/* ================================================================== */

const mar = {
  async flop(a: Actor) {
    // No lying down gracefully: one moment sitting, the next a puddle of cat.
    if (a.view().pose !== "sit") await a.goTo("sit");
    a.set({ eyes: "half", ears: "droop" }); await a.wait(r(400, 900));
    a.snap("sprawl"); a.sound("paw");
    a.set({ hop: false, eyes: "closed" }); await a.wait(500);
    a.set({ eyes: "half" }); await a.wait(r(4000, 9000));
  },
  async bigYawn(a: Actor) {
    a.set({ mouth: "yawn", eyes: "closed", tilt: -8, ears: "back" }); await a.wait(1700);
    a.set({ mouth: "lick", tilt: -3 }); await a.wait(350);
    a.set({ mouth: "normal", tilt: 0, eyes: "half", ears: "droop" }); await a.wait(600);
  },
  async swat(a: Actor) {
    // A dust mote drifts past. Marmalade tracks it, takes one lazy swipe, misses, and loses interest.
    const pose = a.view().pose;
    if (pose !== "lie" && pose !== "sprawl") await a.goTo("lie");
    a.set({ effect: "mote", eyes: "open", look: -1, ears: "forward" }); await a.wait(1100);
    a.set({ look: 0 }); await a.wait(800);
    a.set({ pawTap: true }); a.sound("paw"); await a.wait(260);
    a.set({ pawTap: false, look: 1 }); await a.wait(900);
    a.set({ effect: null, eyes: "half", look: 0, ears: "droop" }); await a.wait(400);
  },
  async thump(a: Actor) {
    a.set({ tail: "thump" }); await a.wait(r(3000, 5000)); a.set({ tail: "idle" });
  },
  async roll(a: Actor) {
    if (a.view().pose !== "sprawl") { a.snap("sprawl"); await a.wait(600); }
    for (let i = 0; i < 3; i++) { a.set({ pawTap: true, tilt: -6 }); await a.wait(300); a.set({ pawTap: false, tilt: 4 }); await a.wait(300); }
    a.set({ tilt: 0, eyes: "happy", purr: true }); a.sound("purr"); await a.wait(1400);
    a.set({ purr: false, eyes: "half" });
  },
  async snooze(a: Actor) {
    const pose = a.view().pose;
    if (pose === "sit") await a.goTo("lie");
    if (pose !== "sprawl" && a.chance(0.6)) await a.goTo("curl");
    a.set({ eyes: "closed", ears: "droop" });
    // Naps get longer the longer you study.
    const rounds = Math.round(a.minutes() < 10 ? r(2, 4) : r(4, 9));
    for (let i = 0; i < rounds; i++) { await a.wait(r(5000, 8000)); if (i % 2 === 1) a.sound("snore"); }
    await mar.stir(a);
  },
  async stir(a: Actor) {
    a.set({ eyes: "half" }); await a.wait(900);
    if (a.view().pose === "curl") await a.goTo("lie");
    await mar.bigYawn(a);
  },
  async wander(a: Actor) {
    // Sets off somewhere… and frequently gives up halfway.
    await a.goTo("sit");
    const giveUp = a.chance(0.45);
    const moved = await a.walk(undefined, giveUp ? { stopAt: 0.5 } : undefined);
    if (!moved) return;
    if (giveUp) { await a.goTo("lie"); a.set({ eyes: "half" }); await a.wait(1500); await mar.flop(a); }
  },
};

const MARMALADE: Personality = {
  idle(a) {
    const pose = a.view().pose;
    const m = a.minutes();
    const sleepy = m < 5 ? 0.5 : m > 20 ? 2 : 1;
    if (pose === "curl") return [[3, async (b) => { await b.wait(r(9000, 16000)); }], [1, mar.stir]];
    if (pose === "sprawl") return [[3 * sleepy, mar.snooze], [2, mar.swat], [2, mar.roll], [2, mar.thump], [1, async (b) => { await b.goTo("lie"); await b.wait(r(3000, 6000)); }]];
    if (pose === "lie") return [[4 * sleepy, mar.snooze], [3, mar.flop], [2, mar.swat], [2, mar.thump], [2, mar.bigYawn], [1, async (b) => { await b.goTo("sit"); await b.wait(r(2000, 4000)); }]];
    return [[4, mar.flop], [3, async (b) => { await b.goTo("lie"); b.set({ eyes: "half" }); await b.wait(r(4000, 8000)); }], [2, mar.bigYawn], [1, lickPaw], [a.canWalk ? 1 : 0, mar.wander], [1, stretchOut]];
  },
  react(e, a) {
    const pose = a.before.pose;
    const asleep = (pose === "curl" || pose === "sprawl") && a.before.eyes === "closed";
    switch (e) {
      case "correct":
        // Doesn't get up. Opens its eyes, thumps its tail approvingly, settles again.
        if (asleep) return async (b) => { b.twitch("l"); await b.wait(400); };
        return async (b) => { b.set({ eyes: "open", tail: "thump", mouth: "smile" }); await b.wait(1600); b.set({ eyes: "half", tail: "idle", mouth: "normal" }); };
      case "wrong":
        if (asleep) return null;
        return mar.bigYawn; // not bothered in the slightest
      case "greet":
        return async (b) => { if (b.view().pose === "curl") await b.goTo("lie"); b.set({ eyes: "open", mouth: "open" }); b.sound("meow"); await b.wait(700); b.set({ mouth: "normal" }); await mar.bigYawn(b); };
      case "focus": return MARMALADE.focus;
      default:
        // A big moment is the one thing that gets Marmalade up — briefly.
        return async (b) => {
          if (b.view().pose === "curl") { b.set({ eyes: "half" }); await b.wait(400); }
          await b.goTo("sit");
          b.set({ eyes: "happy", hop: true, effect: "hearts", mouth: "open", ears: "forward" });
          b.sound("success"); b.sound("meow");
          await b.wait(1100);
          b.set({ hop: false, mouth: "smile" }); await b.wait(900);
          b.set({ effect: null }); await mar.flop(b);
        };
    }
  },
  poke(a) {
    const v = a.view();
    if (v.pose === "curl" || (v.pose === "sprawl" && v.eyes === "closed")) {
      // First poke: "five more minutes". Second poke soon after: fine, awake.
      if (a.pokes() < 2) return async (b) => { b.twitch("r"); b.set({ eyes: "half" }); await b.wait(1100); b.set({ eyes: "closed" }); await b.wait(r(6000, 9000)); };
      return mar.stir;
    }
    if (v.pose === "sprawl") return mar.roll;
    const opts: Script[] = [
      async (b) => { b.set({ purr: true, eyes: "closed" }); b.sound("purr"); await b.wait(1800); b.set({ purr: false, eyes: "half" }); },
      mar.flop,
      async (b) => { b.set({ mouth: "open", eyes: "open" }); b.sound("meow"); await b.wait(600); b.set({ mouth: "normal", eyes: "half" }); },
    ];
    return opts[Math.floor(Math.random() * opts.length)];
  },
  pet(a) {
    const v = a.view();
    const asleep = v.eyes === "closed";
    return async (b) => {
      // Purrs without getting up; asleep it purrs in its sleep.
      b.set({ purr: true, mouth: "smile", eyes: "closed" });
      b.sound("purr");
      await b.wait(1800);
      if (!asleep && v.pose !== "curl" && v.pose !== "sprawl" && b.chance(0.4)) { b.snap("sprawl"); b.set({ eyes: "closed", mouth: "smile" }); await b.wait(1600); }
      b.set({ purr: false, mouth: "normal", eyes: asleep ? "closed" : "half" });
    };
  },
  tail(a) {
    const asleep = a.view().eyes === "closed";
    return async (b) => {
      // Two thumps of mild protest; doesn't bother opening more than one eye.
      b.set({ tail: "thump", ears: "back", eyes: "half" });
      await b.wait(1300);
      b.set({ tail: "idle", ears: "droop", eyes: asleep ? "closed" : "half" });
      await b.wait(400);
    };
  },
  async stroke(a) {
    // Melts: lies down, then flops onto its side and dozes off.
    const p = a.view().pose;
    if (p === "sit" || p === "walk" || p === "stretch") await a.goTo("lie");
    a.set({ purr: true, eyes: "closed", mouth: "smile", ears: "droop" });
    a.sound("purr");
    let t = 0;
    while (a.held()) {
      await a.wait(250);
      t += 250;
      if (t === 1500 && a.view().pose === "lie") { a.snap("sprawl"); a.set({ eyes: "closed", mouth: "smile", purr: true }); }
      if (t % 3000 === 0) a.sound("purr");
    }
    a.set({ purr: false, mouth: "normal", eyes: "closed" });
    await a.wait(r(4000, 7000));
  },
  async focus(a) {
    await a.goTo("curl");
    a.set({ eyes: "closed" });
    for (;;) { await a.wait(r(7000, 10000)); a.sound("snore"); }
  },
};

/* ================================================================== */
/*  Quill — the white cat. A curious scientist.                       */
/* ================================================================== */

const quill = {
  async inspect(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "magnifier", pawUp: true, ears: "forward", tail: "up" }); await a.wait(500);
    a.set({ look: -1, lookY: 1 }); await a.wait(r(700, 1000));
    a.set({ look: 0 }); await a.wait(r(600, 900));
    a.set({ look: 1 }); await a.wait(r(700, 1000));
    if (a.chance(0.4)) { a.set({ eyes: "wide", effect: "exclaim", lookY: 0, look: 0 }); a.twitch("l"); await a.wait(900); a.set({ eyes: "open", effect: null }); }
    else { a.set({ lookY: 0, look: 0, tilt: 10, effect: "question" }); await a.wait(1000); a.set({ tilt: 0, effect: null }); }
    a.set({ pawUp: false }); await a.wait(300);
    a.set({ prop: null, tail: "idle" });
  },
  async notes(a: Actor, ms = r(1800, 3200)) {
    await a.goTo("sit");
    a.set({ prop: "clipboard", lookY: 1, ears: "forward" }); await a.wait(400);
    a.set({ writing: true }); await a.wait(ms);
    a.set({ writing: false });
    if (a.chance(0.5)) {
      // taps the pencil against its chin, thinks, writes a bit more
      a.set({ lookY: 0, tilt: 8, effect: "dots" }); await a.wait(1200);
      a.set({ tilt: 0, effect: null, lookY: 1, writing: true }); await a.wait(r(900, 1500));
      a.set({ writing: false });
    }
    a.set({ nod: a.view().nod + 1 }); await a.wait(500);
    a.set({ lookY: 0, prop: null });
  },
  async experiment(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "flask", look: 1, lookY: 1, ears: "forward", tail: "up" }); await a.wait(600);
    a.set({ effect: "bubbles" }); await a.wait(r(1800, 2600));
    a.set({ effect: "puff", eyes: "wide", ears: "back", hop: true, lookY: 0 }); a.sound("paw"); await a.wait(550);
    a.set({ hop: false }); await a.wait(500);
    a.set({ eyes: "open", effect: null, ears: "forward", look: 0 }); await a.wait(400);
    a.set({ prop: null, tail: "idle" });
    await quill.notes(a, 1400); // of course it writes that down
  },
  async tilt(a: Actor) {
    a.twitch(a.chance(0.5) ? "l" : "r");
    a.set({ tilt: 14, ears: "forward" }); await a.wait(r(500, 800));
    a.set({ tilt: -10 }); await a.wait(r(400, 700));
    if (a.chance(0.4)) { a.set({ effect: "question" }); await a.wait(900); a.set({ effect: null }); }
    a.set({ tilt: 0 });
  },
  async sniffAround(a: Actor) {
    // Trots off, stops halfway to sniff something on the floor, then carries on.
    await a.goTo("sit");
    const target = a.x() < 0.5 ? r(0.65, 0.92) : r(0.08, 0.35);
    if (!(await a.walk(target, { stopAt: 0.5 }))) return quill.tilt(a);
    a.set({ lookY: 1, ears: "forward" }); await a.wait(r(900, 1400));
    a.twitch("r"); await a.wait(300);
    a.set({ lookY: 0 });
    await a.walk(target);
    await a.goTo("sit");
  },
};

const QUILL: Personality = {
  idle(a) {
    const pose = a.view().pose;
    const sleepy = a.minutes() > 35 ? 2 : 1;
    if (pose === "curl") return [[1, async (b) => { await b.wait(r(7000, 12000)); }], [1, wakeUp]];
    if (pose !== "sit") return [[1, async (b) => { await b.goTo("sit"); }]];
    return [
      [4, quill.inspect],
      [3, (b) => quill.notes(b)],
      [2, quill.experiment],
      [3, quill.tilt],
      [a.canWalk ? 3 : 0, quill.sniffAround],
      [1, stretchOut],
      [1, lickPaw],
      [sleepy - 1, napCurled],
    ];
  },
  react(e) {
    switch (e) {
      case "correct":
        return async (b) => {
          await b.goTo("sit");
          b.set({ effect: "exclaim", hop: true, eyes: "happy", ears: "forward", tail: "up" }); b.sound("meow");
          await b.wait(650);
          b.set({ hop: false, eyes: "open" });
          await quill.notes(b, 900); // records the result
          b.set({ effect: null, tail: "idle" });
        };
      case "wrong":
        // Not a failure — data. Head tilt, a question mark, a quick note.
        return async (b) => {
          await b.goTo("sit");
          b.twitch("l");
          b.set({ tilt: 12, effect: "question" }); await b.wait(1000);
          b.set({ tilt: 0, effect: null });
          await quill.notes(b, 1000);
        };
      case "greet":
        return async (b) => { await b.goTo("sit"); b.set({ eyes: "wide", ears: "forward", mouth: "open" }); b.sound("meow"); await b.wait(600); b.set({ eyes: "open", mouth: "normal" }); await quill.tilt(b); };
      case "focus": return QUILL.focus;
      default:
        return async (b) => {
          await b.goTo("sit");
          for (let i = 0; i < 2; i++) { b.set({ hop: true, eyes: "happy", effect: "sparkle", tail: "up" }); if (i === 0) { b.sound("success"); b.sound("meow"); } await b.wait(600); b.set({ hop: false }); await b.wait(120); }
          b.set({ effect: "exclaim" }); await b.wait(800);
          b.set({ effect: null, eyes: "open", tail: "idle" });
        };
    }
  },
  poke(a) {
    if (a.view().pose === "curl") return wakeUp;
    const opts: Script[] = [
      // inspects *you* through the magnifying glass
      async (b) => { await b.goTo("sit"); b.set({ prop: "magnifier", pawUp: true, look: 0, lookY: 0, eyes: "wide" }); await b.wait(1200); b.set({ eyes: "open", effect: "exclaim" }); b.sound("meow"); await b.wait(700); b.set({ pawUp: false, prop: null, effect: null }); },
      quill.tilt,
      async (b) => { b.set({ purr: true, eyes: "happy" }); b.sound("purr"); await b.wait(1300); b.set({ purr: false, eyes: "open" }); },
    ];
    return opts[Math.floor(Math.random() * opts.length)];
  },
  pet(a) {
    if (a.view().pose === "curl") return wakeUp;
    return async (b) => {
      await b.goTo("sit");
      b.set({ eyes: "happy", ears: "forward", tilt: -8, purr: true, hop: true });
      b.sound("purr");
      await b.wait(450);
      b.set({ hop: false }); await b.wait(900);
      b.set({ purr: false, tilt: 0, eyes: "open" });
      // ...and makes a note of it.
      if (b.chance(0.5)) await quill.notes(b, 1600);
    };
  },
  tail() {
    return async (b) => {
      // Whips round to see what touched it, then finds it very interesting.
      await b.goTo("sit");
      b.set({ eyes: "wide", look: -1, tail: "up", effect: "exclaim", hop: true });
      b.sound("meow");
      await b.wait(350);
      b.set({ hop: false, look: 1 }); await b.wait(400);
      b.set({ look: 0, effect: "question", tilt: 12, eyes: "open" }); await b.wait(1100);
      b.set({ effect: null, tilt: 0, tail: "idle" });
    };
  },
  async stroke(a) {
    if (a.view().pose !== "curl") await a.goTo("sit");
    a.set({ eyes: a.view().pose === "curl" ? "closed" : "happy", ears: "forward", purr: true });
    a.sound("purr");
    let t = 0;
    while (a.held()) {
      await a.wait(300);
      t += 300;
      if (a.view().pose !== "curl") a.set({ tilt: (t / 300) % 2 ? 7 : -7 }); // sways with each stroke
      if (t % 3000 === 0) a.sound("purr");
    }
    a.set({ purr: false, tilt: 0 });
    if (a.view().pose === "curl") return;
    a.set({ effect: "sparkle", eyes: "open" }); await a.wait(800);
    a.set({ effect: null });
  },
  async focus(a) {
    // Quill takes quiet notes while you work.
    for (;;) { await quill.notes(a, r(3000, 5000)); await a.wait(r(2500, 5000)); }
  },
};

/* ---------------- Shared small behaviours ---------------- */

async function stretchOut(a: Actor) {
  await a.goTo("sit");
  await a.goTo("stretch");
  a.set({ eyes: "half", ears: "back" });
  await a.wait(r(1800, 2600));
  a.set({ eyes: "open", ears: "neutral" });
  await a.goTo("sit");
}

async function lickPaw(a: Actor) {
  await a.goTo("sit");
  for (let i = 0; i < 2; i++) {
    a.set({ pawUp: true, mouth: "lick", eyes: "half" }); await a.wait(900);
    a.set({ mouth: "normal" }); await a.wait(400);
  }
  a.set({ pawUp: false, eyes: "open", mouth: "normal" });
}

async function napCurled(a: Actor) {
  await a.goTo("curl");
  a.set({ eyes: "closed" });
  const rounds = Math.round(r(4, 8));
  for (let i = 0; i < rounds; i++) { await a.wait(r(5000, 7000)); if (i % 2 === 1) a.sound("snore"); }
  await wakeUp(a);
}

async function wakeUp(a: Actor) {
  a.set({ eyes: "half" }); await a.wait(700);
  await a.goTo("lie");
  a.set({ eyes: "open" }); await a.wait(500);
  await a.goTo("sit");
  a.set({ mouth: "yawn", eyes: "closed" }); await a.wait(900);
  a.set({ mouth: "normal", eyes: "open" });
}

export const PERSONALITIES: Record<CatId, Personality> = { black: INK, orange: MARMALADE, white: QUILL };

/** Pick from weighted options (weights ≤ 0 are skipped). */
export function pick<T>(options: [number, T][]): T | null {
  const live = options.filter(([w]) => w > 0);
  const total = live.reduce((s, [w]) => s + w, 0);
  if (!total) return null;
  let x = Math.random() * total;
  for (const [w, v] of live) { x -= w; if (x <= 0) return v; }
  return live[live.length - 1][1];
}
