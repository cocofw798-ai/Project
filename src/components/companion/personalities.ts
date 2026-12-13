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
  /**
   * Walk to x in 0..1 (random when omitted). Resolves false if wandering is off.
   * `speed` above 1 trots or runs (straight into the stride, legs quicker);
   * `stopAt` ends partway, still in the walking pose.
   */
  walk(to?: number, opts?: { stopAt?: number; speed?: number }): Promise<boolean>;
  /** Which way the cat faces on screen (1 = right). */
  facing(): 1 | -1;
  /** Turn to face a direction without moving. */
  face(dir: 1 | -1): void;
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
  /**
   * Where your pointer was in the last few seconds, relative to the cat's head
   * (dx −1 = well behind it, 1 = well in front; dy −1 = above, 1 = below), or
   * null if it hasn't moved lately.
   */
  pointer(): { dx: number; dy: number; near: boolean } | null;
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
  /** You've come back to the tab after a while: the cat notices. */
  notice: Script;
};

const r = (a: number, b: number) => a + Math.random() * (b - a);
const oneOf = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

/* ---------------- Shared cat things ---------------- */

/** The slow blink: how cats tell someone they trust them. */
async function slowBlink(a: Actor) {
  a.set({ look: 0, lookY: 0, pupils: "slit" });
  await a.wait(250);
  a.set({ eyes: "half" }); await a.wait(500);
  a.set({ eyes: "closed" }); await a.wait(r(700, 1100));
  a.set({ eyes: "half" }); await a.wait(400);
  a.set({ eyes: "open" });
}

/** Licks a paw and washes over the ear: a few strokes, then a lick of the lips. */
async function groom(a: Actor, strokes = Math.round(r(3, 6))) {
  await a.goTo("sit");
  a.set({ groom: true, ears: "neutral" });
  await a.wait(strokes * 620);
  a.set({ groom: false });
  await a.wait(200);
  a.set({ mouth: "lick" }); await a.wait(420);
  a.set({ mouth: "normal" });
}

async function yawn(a: Actor) {
  a.set({ mouth: "yawn", eyes: "closed", ears: "back", tilt: -6 }); await a.wait(1500);
  a.set({ mouth: "lick", tilt: -2 }); await a.wait(320);
  a.set({ mouth: "normal", tilt: 0, eyes: "half", ears: "neutral" }); await a.wait(500);
}

async function stretchOut(a: Actor) {
  await a.goTo("sit");
  await a.goTo("stretch");
  a.set({ eyes: "closed", ears: "back", mouth: "yawn" });
  await a.wait(r(1500, 2200));
  a.set({ eyes: "half", mouth: "normal", ears: "neutral" });
  await a.wait(500);
  await a.goTo("sit");
  a.set({ eyes: "open" });
}

/** Rubs its head into your hand: a small dip and a lean, purring. */
async function headBonk(a: Actor, times = 2) {
  a.set({ eyes: "half", ears: "neutral", purr: true, look: 0, lookY: 0 });
  a.sound("purr");
  for (let i = 0; i < times; i++) {
    a.set({ nod: a.view().nod + 1, tilt: i % 2 ? -8 : 8 }); await a.wait(650);
  }
  a.set({ tilt: 0, purr: false, eyes: "open" });
}

async function napCurled(a: Actor) {
  await a.goTo("curl");
  a.set({ eyes: "closed" });
  const rounds = Math.round(r(4, 8));
  for (let i = 0; i < rounds; i++) {
    await a.wait(r(5000, 7000));
    if (i % 2 === 1) a.sound("snore");
    else if (a.chance(0.4)) a.twitch(); // dreaming
  }
  await wakeUp(a);
}

async function wakeUp(a: Actor) {
  a.set({ eyes: "half" }); await a.wait(700);
  await a.goTo("lie");
  await yawn(a);
  a.set({ eyes: "open" }); await a.wait(400);
  await a.goTo("sit");
}

/** Watches something move across the room with its eyes, head perfectly still. */
async function watch(a: Actor, ms = r(3000, 5000)) {
  a.set({ ears: "forward", pupils: "round" });
  for (let i = Math.max(2, Math.round(ms / 1000)); i > 0; i--) {
    const look = oneOf([-1, 0, 1] as const);
    // Mostly the eyes; now and then the head follows.
    a.set({ look, turn: a.chance(0.4) ? look * 0.5 : null });
    await a.wait(r(700, 1400));
    if (a.chance(0.3)) a.twitch();
  }
  a.set({ look: 0, turn: null, pupils: "slit" });
}

/* ---------------- Looking: at you, away, around ---------------- */

type Side = -1 | 1;
const side = (): Side => (Math.random() < 0.5 ? -1 : 1);

/**
 * Turns its head and looks straight at you: ears come up, pupils soften. Holds
 * your gaze for a moment, maybe gives a slow blink, then — politely, the way
 * cats do — looks away.
 */
async function lookAtYou(a: Actor, o: { hold?: [number, number]; blink?: number; away?: boolean; sleepy?: boolean } = {}) {
  a.set({ turn: 0, look: 0, lookY: 0, ears: o.sleepy ? "neutral" : "forward", pupils: "round", eyes: o.sleepy ? "half" : "open" });
  await a.wait(r(...(o.hold ?? [1400, 2600])));
  if (a.chance(o.blink ?? 0.4)) await slowBlink(a);
  if (o.away !== false) await lookAway(a);
  a.set({ ears: "neutral", pupils: "slit" });
}

/** Breaks eye contact: the head turns off to one side for a while, then comes back. */
async function lookAway(a: Actor, s: Side = side(), ms = r(1400, 3000)) {
  a.set({ turn: s * (a.chance(0.6) ? 1 : 0.5), look: s, pupils: "slit", ears: "neutral" });
  await a.wait(ms);
  if (a.chance(0.3)) { a.twitch(s > 0 ? "r" : "l"); await a.wait(300); }
  a.set({ turn: null, look: 0 });
}

/** A slow look round the room with the whole head: left, right, back to you. */
async function lookAround(a: Actor, stops = Math.round(r(3, 5)), pace: [number, number] = [700, 1400]) {
  a.set({ ears: "forward" });
  const turns = [-1, -0.5, 0, 0.5, 1];
  let last = 0;
  for (let i = 0; i < stops; i++) {
    const t = oneOf(turns.filter((x) => x !== last));
    last = t;
    a.set({ turn: t, look: t === 0 ? 0 : (Math.sign(t) as Side), lookY: a.chance(0.2) ? -1 : 0 });
    await a.wait(r(...pace));
    if (a.chance(0.25)) a.twitch();
  }
  a.set({ turn: null, look: 0, lookY: 0, ears: "neutral" });
}

/** Something flies past the window: the head follows it all the way across, up high. */
async function followBird(a: Actor, o: { chatter?: boolean } = {}) {
  const s = side();
  a.set({ ears: "forward", pupils: "round", lookY: -1, turn: -s, look: -s as Side });
  await a.wait(500);
  for (const t of [-0.5, 0, 0.5, 1]) { a.set({ turn: t * s, look: (t === 0 ? 0 : Math.sign(t * s)) as -1 | 0 | 1 }); await a.wait(r(380, 620)); }
  if (o.chatter) { a.set({ mouth: "chatter" }); a.sound("chatter"); await a.wait(900); a.set({ mouth: "normal" }); }
  await a.wait(r(600, 1100));
  a.set({ lookY: 0, pupils: "slit" }); await a.wait(400);
  a.set({ turn: null, look: 0, ears: "neutral" });
}

/** Stares, utterly still, at an empty patch of wall… then startles at nothing and pretends it didn't. */
async function stareAtNothing(a: Actor) {
  const s = side();
  a.set({ turn: s * 0.5, look: s, lookY: a.chance(0.5) ? -1 : 0, ears: "forward", pupils: "wide" });
  await a.wait(r(2600, 4600));
  a.set({ hop: true, ears: "back", eyes: "wide", turn: -s, look: -s as Side, lookY: 0 }); a.sound("paw");
  await a.wait(450);
  a.set({ hop: false }); await a.wait(r(500, 900));
  a.set({ eyes: "open", pupils: "round", turn: 0, look: 0 }); await a.wait(600);
  a.set({ ears: "neutral", pupils: "slit", turn: null });
  await groom(a, 2); // nothing happened
}

/** A sneeze: eyes squeeze shut, a little dip, then a shake and a lick of the nose. */
async function sneeze(a: Actor) {
  a.set({ turn: 0, eyes: "half", lookY: -1 }); await a.wait(350);
  a.set({ eyes: "closed", ears: "back" }); await a.wait(250);
  a.sound("sneeze");
  a.set({ nod: a.view().nod + 1, lookY: 1 }); await a.wait(520);
  a.set({ lookY: 0, eyes: "open" }); await a.wait(200);
  await headShake(a);
  a.set({ mouth: "lick" }); await a.wait(420);
  a.set({ mouth: "normal", ears: "neutral", turn: null });
}

async function headShake(a: Actor) {
  a.set({ shake: a.view().shake + 1, eyes: "half" }); a.sound("shake");
  await a.wait(520);
  a.set({ eyes: "open" });
}

/** Nods off sitting up: the eyes close, the head sinks… and jerks back up. */
async function dozeOff(a: Actor) {
  await a.goTo("sit");
  a.set({ turn: 0, eyes: "half", ears: "neutral" }); await a.wait(r(1200, 2000));
  a.set({ eyes: "closed", lookY: 1, ears: "droop" }); await a.wait(r(1800, 3200));
  a.set({ tilt: 6 }); await a.wait(r(600, 1200));
  // Head jerks up. Was anyone watching?
  a.set({ lookY: 0, tilt: 0, eyes: "wide", ears: "forward" }); a.twitch(); await a.wait(500);
  a.set({ eyes: "open" });
  await lookAround(a, 2, [500, 800]);
}

/** The tip of the tongue, left out and forgotten. */
async function blep(a: Actor, ms = r(3000, 6000)) {
  a.set({ mouth: "blep", turn: 0, look: 0 }); await a.wait(ms);
  a.set({ mouth: "lick" }); await a.wait(380);
  a.set({ mouth: "normal" });
}

/** Looks at you and opens its mouth to meow… with no sound at all. Cats save this for people they like. */
async function silentMeow(a: Actor) {
  a.set({ turn: 0, look: 0, lookY: 0, ears: "forward", pupils: "round" }); await a.wait(r(700, 1200));
  a.set({ mouth: "open" }); await a.wait(550);
  a.set({ mouth: "normal" }); await a.wait(r(800, 1400));
  a.set({ ears: "neutral", pupils: "slit" });
}

/** Leans in close to get a proper look at you. */
async function peerAtYou(a: Actor, ms = r(1600, 2600)) {
  a.set({ turn: 0, look: 0, peer: true, ears: "forward", pupils: "round", lookY: 0 });
  await a.wait(ms);
  a.set({ peer: false, pupils: "slit", ears: "neutral" }); await a.wait(400);
}

/**
 * Watches your pointer: the head follows it, the pupils widen when it comes
 * close. Returns true if the pointer ended up near the cat (a hunter might pounce).
 */
async function followPointer(a: Actor, ms = r(4000, 7000), o: { lazy?: boolean } = {}) {
  const until = ms;
  let t = 0, near = false;
  a.set({ ears: o.lazy ? "neutral" : "forward", pupils: "round" });
  while (t < until) {
    const p = a.pointer();
    if (!p) break;
    const turn = Math.round(Math.max(-1, Math.min(1, p.dx * 1.6)) * 2) / 2;
    near = p.near;
    a.set({
      turn, look: (turn === 0 ? 0 : Math.sign(turn)) as -1 | 0 | 1,
      lookY: p.dy < -0.35 ? -1 : p.dy > 0.35 ? 1 : 0,
      pupils: !o.lazy && near ? "wide" : "round",
    });
    await a.wait(o.lazy ? 600 : 220); t += o.lazy ? 600 : 220;
  }
  a.set({ turn: null, look: 0, lookY: 0, pupils: "slit", ears: "neutral" });
  return near;
}

/** Where the patch of sun falls on the dashboard floor (as a walking position). */
const SUNBEAM = 0.6;

/** Ink's habit: a paw comes up and pushes the glasses back up its nose. */
async function pushGlasses(a: Actor) {
  if (a.view().pose === "sit") { a.set({ pawUp: true }); await a.wait(260); }
  a.set({ glasses: a.view().glasses + 1, slip: false }); await a.wait(420);
  a.set({ pawUp: false }); await a.wait(200);
}

/** Shows a feeling over the head for a while, then clears it. */
async function feel(a: Actor, effect: CatView["effect"], ms: number) {
  a.set({ effect }); await a.wait(ms); a.set({ effect: null });
}

/** Little hearts: being stroked, a head scratch it likes. */
const hearts = (a: Actor, ms = r(1800, 2600)) => feel(a, "hearts", ms);

/** Hops into a box (a cat cannot not), sits in it a while, hops out. */
async function inABox(a: Actor, inside: (a: Actor) => Promise<void>) {
  await a.goTo("sit");
  a.set({ prop: "box", effect: "alert", ears: "forward", pupils: "round" }); await a.wait(700);
  a.set({ effect: null, hop: true }); a.sound("paw"); await a.wait(480);
  a.set({ hop: false, propBump: a.view().propBump + 1 }); await a.wait(500);
  await inside(a);
  a.set({ hop: true }); await a.wait(480);
  a.set({ hop: false, prop: null, pupils: "slit", ears: "neutral" }); await a.wait(300);
}

/* ---------------- Ink's own: shy, a bit of a dork, and mysterious ---------------- */

const ink = {
  /** Caught being looked at: hides behind a paw, blushing… peeks out… hides again. */
  async hide(a: Actor) {
    const pose = a.view().pose;
    if (pose !== "sit" && pose !== "lie") await a.goTo("sit");
    a.set({ shy: true, blush: true, ears: "back", eyes: "closed", tail: "flick" }); await a.wait(r(1400, 2200));
    const s = side();
    a.set({ shy: false, eyes: "half", turn: s * 0.5, look: s }); await a.wait(r(600, 900));
    a.set({ turn: 0, look: 0, eyes: "open", pupils: "round" }); await a.wait(r(500, 800));
    a.set({ shy: true, eyes: "closed" }); await a.wait(r(900, 1400)); // nope, still shy
    a.set({ shy: false, eyes: "open", ears: "neutral", pupils: "slit" });
    await pushGlasses(a);
    await a.wait(r(600, 1000));
    a.set({ blush: false });
  },
  /** Slips into a patch of darkness until only its eyes show, and watches you from there. */
  async vanish(a: Actor) {
    const pose = a.view().pose;
    if (pose !== "sit" && pose !== "lie") await a.goTo("sit");
    a.set({ turn: 0, look: 0, lookY: 0, ears: "neutral" }); await a.wait(400);
    a.set({ shadow: true, pupils: "wide" });
    await a.wait(r(3200, 5000));
    for (let i = 0; i < 2; i++) { a.set({ look: oneOf([-1, 1] as const) }); await a.wait(r(900, 1500)); }
    a.set({ look: 0 }); await a.wait(r(1000, 1600));
    a.set({ shadow: false, pupils: "slit" }); await a.wait(1500);
    await slowBlink(a); // as if nothing happened
  },
  /** The glasses slide down its nose. A squint, a look at you over the top of them, and a push back up. */
  async slip(a: Actor) {
    a.set({ slip: true, turn: 0 }); await a.wait(1000);
    a.set({ eyes: "half", lookY: 1 }); await a.wait(r(900, 1500));
    a.set({ eyes: "open", lookY: 0, pupils: "round", ears: "forward" }); await a.wait(r(1100, 1800));
    await pushGlasses(a);
    a.set({ pupils: "slit", ears: "neutral" });
  },
  /** Sets off with great dignity, trips over nothing, and checks whether you saw. */
  async trip(a: Actor) {
    if (!a.canWalk) return ink.slip(a);
    if (!(await a.walk(undefined, { stopAt: 0.55 }))) return;
    a.set({ stumble: a.view().stumble + 1, ears: "back", eyes: "wide", slip: true }); a.sound("paw"); await a.wait(950);
    a.set({ turn: 0, look: 0, eyes: "open", blush: true, pupils: "round" }); await a.wait(r(900, 1400)); // …did you see that?
    a.set({ turn: null });
    await a.goTo("sit");
    await pushGlasses(a);
    await groom(a, 2);
    a.set({ blush: false, ears: "neutral" });
  },
  /** A small, awkward wave at you, then far too embarrassed to look. */
  async wave(a: Actor) {
    await a.goTo("sit");
    a.set({ turn: 0, look: 0, ears: "forward", pupils: "round" }); await a.wait(r(500, 800));
    a.set({ wave: a.view().wave + 1 }); await a.wait(1500);
    a.set({ blush: true, ears: "back" });
    await lookAway(a, side(), r(1300, 2000));
    a.set({ blush: false, ears: "neutral", pupils: "slit" });
  },
  /** Reads a little red book, very seriously. Peeks over it at you now and then. */
  async read(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "book", turn: 0, look: 0, lookY: 1, eyes: "half", ears: "forward" }); await a.wait(r(2200, 3400));
    const peeks = Math.round(r(1, 3));
    for (let i = 0; i < peeks; i++) {
      a.set({ propBump: a.view().propBump + 1 }); await a.wait(450);
      a.set({ lookY: 0, eyes: "open", pupils: "round" }); await a.wait(900); // …over the top of the book
      a.set({ lookY: 1, eyes: "half", pupils: "slit" }); await a.wait(r(1800, 3000));
      if (i === 0) { a.set({ nod: a.view().nod + 1 }); await a.wait(r(900, 1400)); } // turns a page
    }
    if (a.chance(0.5)) { await feel(a, "huh", r(1200, 1800)); a.set({ tilt: 8 }); await a.wait(700); a.set({ tilt: 0 }); }
    await pushGlasses(a);
    a.set({ prop: null, lookY: 0, eyes: "open", ears: "neutral" }); await a.wait(400);
  },
  /** Caught reading: it hides behind the book, blushing, a nervous sweat drop. */
  async caughtReading(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "book", turn: 0, lookY: 1, eyes: "half" }); await a.wait(r(2200, 3200));
    a.set({ propBump: a.view().propBump + 1 }); await a.wait(400);
    a.set({ lookY: 0, eyes: "wide", pupils: "round", effect: "alert" }); await a.wait(800); // you saw!
    a.set({ shy: true, blush: true, effect: "sweat", ears: "back" }); await a.wait(r(1800, 2600));
    a.set({ shy: false, effect: null, eyes: "half", lookY: 1 }); await a.wait(r(1500, 2200));
    a.set({ prop: null, lookY: 0, eyes: "open", ears: "neutral", blush: false, pupils: "slit" });
    await pushGlasses(a);
  },
  /** A butterfly lands right on its nose. It goes very still. Then it sneezes. */
  async butterfly(a: Actor) {
    await a.goTo("sit");
    a.set({ turn: 0, look: 0, effect: "butterfly-nose", ears: "forward" }); await a.wait(2400);
    a.set({ lookY: 1, pupils: "round", eyes: "wide" }); await a.wait(r(1800, 2600)); // cross-eyed, frozen
    a.set({ blush: true }); await a.wait(r(900, 1400));
    a.set({ eyes: "closed", mouth: "open" }); await a.wait(300);
    a.sound("chirp"); a.set({ effect: null, shake: a.view().shake + 1, slip: true, mouth: "normal" }); await a.wait(700); // achoo
    a.set({ eyes: "open", lookY: -1, pupils: "slit" }); await a.wait(r(900, 1400)); // watches it fly off
    a.set({ lookY: 0, blush: false });
    await pushGlasses(a);
  },
  /** Disappears into the dark, and comes out of it somewhere else entirely. */
  async teleport(a: Actor) {
    if (!a.canWalk) return ink.vanish(a);
    await a.goTo("sit");
    a.set({ turn: 0, eyes: "half" }); await a.wait(600);
    a.set({ shadow: true, pupils: "wide" }); await a.wait(1800);
    await a.walk(a.x() < 0.5 ? r(0.65, 0.9) : r(0.1, 0.35), { speed: 0.6 });
    await a.goTo("sit");
    a.set({ turn: 0 }); await a.wait(1400);
    a.set({ shadow: false, effect: "sparkle", pupils: "slit" }); await a.wait(1600);
    a.set({ effect: null });
    await slowBlink(a); // ta-da
  },
  /** Hops into a box and peers out of it, very pleased, very still. */
  async box(a: Actor) {
    await inABox(a, async (b) => {
      b.set({ eyes: "half", turn: 0 }); await b.wait(r(1800, 2600));
      await lookAround(b, 2, [900, 1400]);
      b.set({ shadow: true, pupils: "wide" }); await b.wait(r(2500, 3500)); // a box is a very dark place
      b.set({ shadow: false, pupils: "slit" }); await b.wait(900);
    });
  },
  /** Deep in thought… a question… then an idea! */
  async think(a: Actor) {
    await a.goTo("sit");
    a.set({ lookY: -1, look: 1, tilt: 7 }); await feel(a, "huh", r(1800, 2600));
    a.set({ tilt: -6, look: -1 }); await a.wait(r(900, 1300));
    a.set({ look: 0, lookY: 0, tilt: 0, eyes: "wide", ears: "forward", effect: "alert" }); await a.wait(800);
    a.set({ effect: "sparkle", tail: "up" }); await a.wait(1500);
    a.set({ effect: null, eyes: "open", tail: "idle" });
    await pushGlasses(a);
  },
  /** Hums to itself with its eyes shut. Stops, mortified, when it notices you. */
  async hum(a: Actor) {
    a.set({ eyes: "closed", effect: "notes", tail: "flick", tilt: 4 }); await a.wait(r(1800, 2400));
    a.set({ tilt: -4 }); await a.wait(r(1600, 2200));
    a.set({ eyes: "open", effect: null, tilt: 0, pupils: "round" }); await a.wait(500);
    a.set({ blush: true, ears: "back" });
    await lookAway(a, side(), r(1400, 2000));
    a.set({ blush: false, ears: "neutral", pupils: "slit", tail: "idle" });
  },
  /** Sits with its tongue out without knowing. Then knows. */
  async dorkBlep(a: Actor) {
    a.set({ mouth: "blep", eyes: "half", tilt: 6, slip: true }); await a.wait(r(2500, 4000));
    a.set({ eyes: "wide", effect: "alert" }); await a.wait(600);
    a.set({ mouth: "normal", effect: "sweat", blush: true, tilt: 0 }); await a.wait(1400);
    a.set({ effect: null, blush: false });
    await pushGlasses(a);
  },
  /** You're very near and it's very nervous: a sweat drop, a long look away. */
  async nervous(a: Actor) {
    a.set({ ears: "back", eyes: "open", pupils: "round", effect: "sweat" });
    await lookAway(a, side(), r(1500, 2200));
    a.set({ effect: null, turn: 0 }); await a.wait(400);
    a.set({ wave: a.view().wave + 1 }); await a.wait(1500);
    a.set({ ears: "neutral", pupils: "slit" });
  },
  /** A long, unreadable stare through half-closed eyes, the head tilting very slowly. */
  async stare(a: Actor) {
    a.set({ turn: 0, look: 0, eyes: "half", pupils: "slit", ears: "neutral" }); await a.wait(r(1800, 2800));
    a.set({ tilt: 9 }); await a.wait(r(1600, 2400));
    a.set({ tilt: -5 }); await a.wait(r(1000, 1600));
    a.set({ tilt: 0, eyes: "open" });
  },
  /** A cup of tea, held in both paws. Sip… too hot. Blows on it. Sip. A satisfied little sigh. */
  async tea(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "tea", turn: 0, look: 0, lookY: 1, eyes: "half", ears: "neutral" }); await a.wait(r(1800, 2600));
    a.set({ propBump: a.view().propBump + 1 }); await a.wait(700);
    a.set({ eyes: "wide", ears: "back", effect: "sweat" }); await a.wait(900); // too hot
    a.set({ effect: null, eyes: "half", mouth: "open" }); await a.wait(1200); a.set({ mouth: "normal" }); // blows on it
    a.set({ propBump: a.view().propBump + 1 }); await a.wait(1600);
    a.set({ eyes: "closed", ears: "neutral", blush: true }); await a.wait(r(1600, 2400)); // bliss
    a.set({ eyes: "half", blush: false }); await a.wait(r(1400, 2200));
    if (a.chance(0.5)) await lookAtYou(a, { hold: [900, 1400], blink: 1 });
    a.set({ prop: null, eyes: "open", lookY: 0 }); await a.wait(300);
  },
  /** Studies too: scribbles in a little notebook, frowns, then — a light bulb! — scribbles faster. */
  async notes(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "notes", turn: 0, lookY: 1, eyes: "half", ears: "forward" }); await a.wait(r(2400, 3400));
    a.set({ tilt: -7, effect: "huh" }); await a.wait(r(1300, 1800));
    a.set({ tilt: 0, effect: null, lookY: 0, look: 1 }); await a.wait(r(1000, 1500)); // thinks, gazing off
    a.set({ effect: "bulb", eyes: "wide", ears: "forward", pupils: "round", look: 0 }); a.sound("chirp"); await a.wait(1100);
    a.set({ effect: null, lookY: 1, eyes: "open", propBump: a.view().propBump + 1 }); await a.wait(r(2200, 3000));
    a.set({ nod: a.view().nod + 1 }); await a.wait(800); // done, very pleased
    await pushGlasses(a);
    a.set({ prop: null, lookY: 0, pupils: "slit", ears: "neutral" });
  },
  /** Misses a step, or just remembers something embarrassing: a tiny rain cloud follows it about. */
  async gloom(a: Actor) {
    const pose = a.view().pose;
    if (pose !== "sit" && pose !== "lie") await a.goTo("sit");
    a.set({ ears: "droop", eyes: "half", lookY: 1, tail: "idle", effect: "cloud" }); await a.wait(r(3200, 4400));
    a.set({ look: 1, turn: 0.4 }); await a.wait(r(900, 1300)); // sighs to the side
    a.set({ look: 0, turn: 0 }); await a.wait(r(900, 1300));
    a.set({ effect: null, ears: "neutral", lookY: 0, eyes: "open", tail: "idle", turn: null }); await a.wait(400);
    await slowBlink(a); // composed again
  },
  /** A magic trick: shadow, a long dramatic pause, and it reappears facing the other way. Ta-da. */
  async magic(a: Actor) {
    await a.goTo("sit");
    a.set({ turn: 0, look: 0, ears: "forward", eyes: "half", pupils: "slit" }); await a.wait(900);
    a.set({ wave: a.view().wave + 1 }); await a.wait(900);
    a.set({ shadow: true, pupils: "wide" }); await a.wait(r(1800, 2600));
    a.face(a.facing() === 1 ? -1 : 1); a.set({ shadow: false, effect: "sparkle", pupils: "round", blush: true }); a.sound("trill"); await a.wait(1600);
    a.set({ effect: null, pupils: "slit" }); await a.wait(800);
    await lookAway(a, side(), r(1000, 1500)); // as though it does this every day
    a.set({ blush: false });
  },
  /** Watches the stars at the top of the screen, eyes huge, completely still. */
  async stargaze(a: Actor) {
    const pose = a.view().pose;
    if (pose !== "sit" && pose !== "lie") await a.goTo("sit");
    a.set({ turn: 0, lookY: -1, eyes: "open", pupils: "wide", ears: "forward", tail: "idle" }); await a.wait(r(2200, 3200));
    a.set({ effect: "sparkle", look: 1 }); await a.wait(r(1600, 2200));
    a.set({ look: -1 }); await a.wait(r(1600, 2200));
    a.set({ effect: null, look: 0 }); await a.wait(r(1200, 1800));
    a.set({ lookY: 0, pupils: "slit", tail: "idle", ears: "neutral" }); await slowBlink(a);
  },
  /** Very slowly pushes something off the edge of the desk, watching you the whole time. */
  async knockOff(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "notes", turn: 0.5, look: 1, lookY: 1 }); await a.wait(r(1200, 1700));
    a.set({ turn: 0, look: 0, lookY: 0, eyes: "half" }); await a.wait(r(1000, 1400)); // eye contact
    a.set({ pawTap: true }); await a.wait(420); a.set({ pawTap: false }); await a.wait(r(700, 1000));
    a.set({ pawTap: true }); await a.wait(420); a.set({ pawTap: false, prop: null }); a.sound("paw"); await a.wait(300);
    a.set({ lookY: 1, look: 1, eyes: "open", pupils: "round" }); await a.wait(900); // watches it fall
    a.set({ lookY: 0, look: 0, eyes: "half", blush: true }); await a.wait(r(1200, 1600));
    await pushGlasses(a);
    a.set({ blush: false, eyes: "open", pupils: "slit" });
  },
  /** Loafs, paws tucked away, and stares at you without blinking for an uncomfortably long time. */
  async loafStare(a: Actor) {
    await a.goTo("lie");
    a.set({ turn: 0, look: 0, lookY: 0, eyes: "open", pupils: "slit", ears: "forward", tail: "idle" }); await a.wait(r(3500, 5000));
    a.set({ pupils: "wide" }); await a.wait(r(1200, 1800));
    a.set({ tail: "flick" }); await a.wait(r(1200, 1800));
    await slowBlink(a);
    a.set({ eyes: "half", tail: "idle", ears: "neutral" });
  },
};

/* ================================================================== */
/*  Ink — the black cat. Watchful, composed, a little particular.     */
/* ================================================================== */

const INK: Personality = {
  idle(a) {
    const pose = a.view().pose;
    const sleepy = a.minutes() > 30 ? 3 : 1;
    const ptr = a.pointer() ? 1 : 0;
    if (pose === "curl") return [[1, async (b) => { await b.wait(r(8000, 14000)); }], [1, wakeUp]];
    if (pose === "lie") {
      return [
        [3, async (b) => { b.set({ eyes: "half" }); await b.wait(r(4000, 8000)); await slowBlink(b); }],
        // Loafing, it opens one eye at you — well, both — then settles again.
        [3, async (b) => { await lookAtYou(b, { sleepy: true, blink: 0.8, away: b.chance(0.5) }); b.set({ eyes: "half" }); }],
        [2, async (b) => { await lookAround(b, 2, [1200, 2000]); b.set({ eyes: "half" }); }],
        [ptr * 3, async (b) => { await followPointer(b, r(3000, 5000), { lazy: true }); }],
        [2, ink.vanish], [1, ink.hide], [2, ink.hum], [2, ink.stargaze], [1, ink.gloom], [2, ink.loafStare],
        [1, async (b) => { b.set({ eyes: "closed", effect: "dream" }); await b.wait(r(4000, 6000)); b.set({ effect: null, eyes: "half" }); }],
        [2, async (b) => { await b.goTo("sit"); }],
      ];
    }
    if (pose !== "sit") return [[1, async (b) => { await b.goTo("sit"); }]];
    return [
      [3, async (b) => { await watch(b); b.set({ ears: "neutral" }); if (b.chance(0.5)) { b.set({ tail: "flick" }); await b.wait(1300); } }],
      // The signature: a long level look at you, a slow blink, then a dignified look away.
      [3, (b) => lookAtYou(b, { hold: [1800, 3200], blink: 0.6 })],
      [4, ink.slip], [3, ink.vanish], [3, ink.stare], [2, ink.wave],
      [a.canWalk ? 3 : 0, ink.trip],
      [5, ink.read], [3, ink.caughtReading], [3, ink.butterfly], [a.canWalk ? 3 : 0, ink.teleport],
      [3, ink.box], [3, ink.think], [3, ink.hum], [2, ink.dorkBlep],
      [4, ink.tea], [4, ink.notes], [2, ink.gloom], [3, ink.magic], [3, ink.stargaze], [3, ink.knockOff], [2, ink.loafStare],
      [ptr * 2, async (b) => { if (b.pointer()?.near) await ink.nervous(b); else await followPointer(b, r(2000, 3000)); }],
      // You're watching it too closely: it hides.
      [ptr * 4, async (b) => { const p = b.pointer(); if (p?.near) await ink.hide(b); else await followPointer(b, r(2500, 4000)); }],
      // Peers at you over the top of its glasses, then pushes them back up.
      [3, async (b) => { b.set({ lookY: 1 }); await peerAtYou(b); b.set({ lookY: 0 }); await pushGlasses(b); }],
      [1, silentMeow],
      [2, (b) => lookAround(b)],
      [1, (b) => followBird(b)],
      [1, stareAtNothing],
      [ptr * 4, async (b) => { await followPointer(b); if (b.chance(0.5)) await slowBlink(b); }],
      [2, slowBlink],
      [3, (b) => groom(b)],
      [2, async (b) => { await b.goTo("lie"); b.set({ eyes: "half" }); await b.wait(r(5000, 9000)); await slowBlink(b); }],
      [2, async (b) => { b.set({ tail: "flick" }); await b.wait(r(1500, 2500)); }],
      [3, async (b) => { b.set({ lookY: 1 }); await b.wait(r(900, 1500)); await pushGlasses(b); b.set({ lookY: 0 }); }],
      [1, sneeze],
      [1, headShake],
      [a.canWalk ? 1 : 0, async (b) => { if (await b.walk(SUNBEAM)) { await b.goTo("lie"); b.set({ eyes: "half" }); await b.wait(r(5000, 9000)); await slowBlink(b); } }],
      [1, yawn],
      [1, stretchOut],
      // Walks off, stops, and looks back over its shoulder at you.
      [a.canWalk ? 2 : 0, async (b) => {
        if (!(await b.walk(undefined, { stopAt: 0.7 }))) return;
        b.set({ turn: 0, ears: "forward" }); await b.wait(r(900, 1500));
        b.set({ turn: null }); await b.wait(300);
        await b.goTo("sit");
        if (b.chance(0.5)) await groom(b, 3);
      }],
      [sleepy, dozeOff],
      [sleepy - 1, napCurled],
    ];
  },
  react(e, a) {
    const loafing = a.before.pose === "lie";
    switch (e) {
      case "correct":
        // The quiet approval of a cat: ears forward, a slow blink, the tail tip lifts.
        return async (b) => {
          if (!loafing) await b.goTo("sit");
          b.set({ ears: "forward", tail: loafing ? "flick" : "up" });
          await slowBlink(b);
          await b.wait(600);
          b.set({ ears: "neutral" });
        };
      case "wrong":
        // Sometimes it can't bear to watch.
        if (a.chance(0.4)) return ink.hide;
        // Looks away and washes: displacement grooming, as if nothing happened.
        return async (b) => {
          await b.goTo("sit");
          b.set({ look: 1, turn: 1, ears: "neutral" }); b.twitch("r"); await b.wait(900);
          b.set({ look: 0, turn: null });
          await pushGlasses(b);
          await groom(b, 2);
        };
      case "greet":
        return async (b) => { await b.goTo("sit"); b.set({ tail: "up", ears: "forward", mouth: "open" }); b.sound("trill"); await b.wait(500); b.set({ mouth: "normal" }); await ink.wave(b); };
      case "focus": return INK.focus;
      default:
        // A big moment: stands, tail straight up and quivering, and trills.
        return async (b) => {
          await b.goTo("sit");
          await b.goTo("walk");
          b.set({ tail: "up", ears: "forward", eyes: "open", mouth: "open", pupils: "round" });
          b.sound("trill");
          await b.wait(500);
          b.set({ mouth: "normal" }); await b.wait(1200);
          await b.goTo("sit");
          await slowBlink(b);
        };
    }
  },
  poke(a) {
    if (a.view().pose === "curl") return wakeUp;
    return oneOf<Script>([
      // Touched! Mortified. Hides behind a paw.
      ink.hide, ink.hide,
      // An ear flicks at the touch, then a long, level stare.
      async (b) => { b.twitch("l"); b.set({ pupils: "round", look: 0, turn: 0, ears: "forward" }); await b.wait(1400); b.set({ pupils: "slit", ears: "neutral" }); await slowBlink(b); },
      async (b) => { b.set({ mouth: "open" }); b.sound("meow"); await b.wait(500); b.set({ mouth: "normal" }); await b.wait(400); },
      async (b) => { b.twitch("r"); await b.wait(300); await groom(b, 2); },
      // Peers at you over the top of its glasses, then pushes them back up.
      async (b) => { b.set({ lookY: 1, pupils: "round" }); await b.wait(900); b.set({ lookY: 0 }); await pushGlasses(b); b.set({ pupils: "slit" }); },
    ]);
  },
  pet(a) {
    if (a.view().pose === "curl") return async (b) => { b.set({ purr: true }); b.sound("purr"); await b.wait(1600); b.set({ purr: false }); };
    // Loves it, and is embarrassed about loving it.
    return async (b) => { b.set({ blush: true, effect: "hearts" }); await headBonk(b, 2); await b.wait(600); b.set({ effect: null }); if (b.chance(0.5)) await ink.hide(b); else { await b.wait(800); b.set({ blush: false }); } };
  },
  tail() {
    // Particular about its tail: ears go flat, the tail lashes, a hard look, then a pointed wash.
    return async (b) => {
      await b.goTo("sit");
      // A hard look back over its shoulder at the offending hand, then at you.
      b.set({ ears: "back", tail: "lash", look: -1, turn: -1, pupils: "round" });
      await b.wait(1500);
      b.set({ look: 0, turn: 0 }); await b.wait(700);
      b.set({ turn: null });
      b.set({ tail: "flick", ears: "neutral", pupils: "slit" });
      await pushGlasses(b);
      await groom(b, 2);
    };
  },
  async stroke(a) {
    const asleep = a.view().pose === "curl";
    a.set({ purr: true, eyes: asleep ? "closed" : "half", ears: "neutral", tilt: asleep ? 0 : 6 });
    a.sound("purr");
    let t = 0;
    while (a.held()) {
      await a.wait(250); t += 250;
      if (t % 3000 === 0) a.sound("purr");
      if (t === 2000 && !asleep) a.set({ eyes: "closed" });
    }
    a.set({ purr: false, tilt: 0 });
    if (!asleep) await slowBlink(a);
  },
  async focus(a) {
    // Loafs beside you, slow-blinking now and then.
    await a.goTo("lie");
    a.set({ eyes: "half" });
    for (let n = 1; ; n++) {
      await a.wait(r(6000, 10000));
      if (n % 4 === 0) { a.set({ slip: true }); await a.wait(r(3000, 5000)); await pushGlasses(a); a.set({ eyes: "half" }); continue; }
      await slowBlink(a); a.set({ eyes: "half" }); if (a.chance(0.3)) a.twitch();
    }
  },
  async notice(a) {
    // You're back. An ear turns first, then the head… and a shy little wave.
    if (a.view().pose === "curl") { a.twitch("l"); await a.wait(600); await wakeUp(a); }
    a.twitch("r"); await a.wait(400);
    if (a.chance(0.6)) { await ink.wave(a); return; }
    await lookAtYou(a, { hold: [1200, 1800], blink: 1, away: false });
  },
};

/* ================================================================== */
/*  Marmalade — the orange tabby. Relaxed, soft, mostly horizontal.   */
/* ================================================================== */

const mar = {
  async flop(a: Actor) {
    // No lying down gracefully: one moment upright, the next a puddle of cat, belly up.
    if (a.view().pose !== "sit" && a.view().pose !== "lie") await a.goTo("lie");
    a.set({ eyes: "half", ears: "droop" }); await a.wait(r(400, 900));
    a.snap("sprawl"); a.sound("paw");
    a.set({ eyes: "closed", jiggle: a.view().jiggle + 1 }); await a.wait(600);
    a.set({ eyes: "half" }); await a.wait(r(4000, 9000));
  },
  async knead(a: Actor, ms = r(3000, 5000)) {
    const p = a.view().pose;
    if (p !== "sit" && p !== "lie") await a.goTo("lie");
    a.set({ knead: true, purr: true, eyes: "half", ears: "neutral" });
    a.sound("purr");
    await a.wait(ms);
    a.set({ knead: false, purr: false });
  },
  async swat(a: Actor) {
    // A dust mote drifts past. Marmalade tracks it, one lazy swipe, misses, loses interest.
    if (a.view().pose !== "sprawl") a.snap("sprawl");
    a.set({ effect: "mote", eyes: "open", look: -1, ears: "forward", pupils: "round" }); await a.wait(1000);
    a.set({ look: 0 }); await a.wait(700);
    a.set({ pawTap: true }); await a.wait(400);
    a.set({ pawTap: false, look: 1 }); await a.wait(900);
    a.set({ effect: null, eyes: "half", look: 0, ears: "droop", pupils: "slit" }); await a.wait(400);
  },
  async thump(a: Actor) {
    a.set({ tail: "thump" }); await a.wait(r(2500, 4000)); a.set({ tail: "idle" });
  },
  async snooze(a: Actor) {
    const pose = a.view().pose;
    if (pose === "sit") await a.goTo("lie");
    if (pose !== "sprawl" && a.chance(0.6)) await a.goTo("curl");
    a.set({ eyes: "closed", ears: "droop", effect: "zzz" });
    // Naps get longer the longer you study.
    const rounds = Math.round(a.minutes() < 10 ? r(2, 4) : r(4, 9));
    for (let i = 0; i < rounds; i++) {
      await a.wait(r(5000, 8000));
      if (i % 2 === 1) a.sound("snore");
      // dreaming of dinner
      else if (a.chance(0.4)) { a.set({ mouth: "lick" }); await a.wait(420); a.set({ mouth: "normal" }); }
    }
    a.set({ effect: null });
    await mar.stir(a);
  },
  async stir(a: Actor) {
    a.set({ eyes: "half" }); await a.wait(900);
    if (a.view().pose === "curl") await a.goTo("lie");
    await yawn(a);
    a.set({ ears: "droop", eyes: "half" });
  },
  /** On its back, it tries to get up. Rocks. Fails. Sighs. Tries again. Usually gives up and naps. */
  async cantGetUp(a: Actor) {
    if (a.view().pose !== "sprawl") await mar.flop(a);
    for (let i = 0; i < 2; i++) {
      a.set({ rock: true, eyes: "open", ears: "back" }); await a.wait(r(1300, 1800));
      a.set({ rock: false, eyes: "closed", ears: "droop", jiggle: a.view().jiggle + 1 }); await a.wait(r(1000, 1500)); // a big sigh
    }
    if (a.chance(0.4)) {
      a.set({ rock: true, eyes: "open" }); await a.wait(900);
      a.set({ rock: false });
      await a.goTo("lie"); a.set({ jiggle: a.view().jiggle + 1 }); await a.wait(700);
      await a.goTo("sit"); a.set({ jiggle: a.view().jiggle + 1, eyes: "half" }); await a.wait(900);
      return;
    }
    a.set({ eyes: "closed", effect: "zzz" }); await a.wait(r(6000, 10000)); // this is fine
    a.set({ effect: null });
  },
  /** A loaf slowly melting into a puddle of cat. */
  async melt(a: Actor) {
    if (a.view().pose !== "lie") await a.goTo("lie");
    a.set({ melt: true, eyes: "half", ears: "droop" }); await a.wait(r(2500, 3500));
    a.set({ eyes: "closed" }); await a.wait(r(4000, 7000));
    a.set({ melt: false, eyes: "half" }); await a.wait(2600);
    a.set({ jiggle: a.view().jiggle + 1 }); await a.wait(800);
  },
  /** Is it dinner? It is always nearly dinner. */
  async hungry(a: Actor) {
    if (a.view().pose !== "sit") await a.goTo("sit");
    a.set({ jiggle: a.view().jiggle + 1 });
    await peerAtYou(a, r(1400, 2200));
    a.set({ mouth: "open" }); a.sound("meow"); await a.wait(600);
    a.set({ mouth: "lick" }); await a.wait(420);
    a.set({ mouth: "normal", lookY: 1, turn: 0.5, look: 1 }); await a.wait(r(1000, 1500)); // at where the bowl would be
    a.set({ lookY: 0, turn: 0, look: 0 }); await a.wait(500);
    a.set({ mouth: "open" }); a.sound("meow"); await a.wait(700);
    a.set({ mouth: "normal" }); await a.wait(r(800, 1200));
    await mar.flop(a); // protest
  },
  /** Dinner! Eats the lot, gets visibly rounder, and immediately falls over asleep. */
  async eat(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "bowl", effect: "alert", ears: "forward", pupils: "wide" }); await a.wait(900);
    a.set({ effect: "hearts" }); a.sound("trill"); await a.wait(1200);
    a.set({ effect: null });
    await a.goTo("crouch");
    for (let i = 0; i < 6; i++) {
      a.set({ nod: a.view().nod + 1, propBump: i % 2 ? a.view().propBump + 1 : a.view().propBump }); a.sound("paw"); await a.wait(r(420, 600));
    }
    a.set({ stuffed: true, jiggle: a.view().jiggle + 1 }); await a.wait(700);
    await a.goTo("sit");
    a.set({ mouth: "lick" }); await a.wait(500); a.set({ mouth: "normal", jiggle: a.view().jiggle + 1 }); await a.wait(800);
    a.set({ prop: null });
    await mar.flop(a);
    a.set({ eyes: "closed", ears: "droop", effect: "zzz" }); await a.wait(r(6000, 9000));
    a.set({ effect: null, eyes: "half" }); await a.wait(1200);
    a.set({ stuffed: false, jiggle: a.view().jiggle + 1 }); await a.wait(900);
  },
  /** Stares at its empty bowl. Taps it. Looks at you. Taps it again, pointedly. */
  async emptyBowl(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "empty-bowl", turn: 0.5, look: 1, lookY: 1 }); await a.wait(r(1400, 2000));
    a.set({ pawTap: true, propBump: a.view().propBump + 1 }); await a.wait(400); a.set({ pawTap: false });
    a.set({ turn: 0, look: 0, lookY: 0, effect: "huh" }); await a.wait(r(1400, 2000));
    a.set({ effect: null, mouth: "open" }); a.sound("meow"); await a.wait(600); a.set({ mouth: "normal" });
    a.set({ turn: 0.5, look: 1, lookY: 1 }); await a.wait(700);
    a.set({ pawTap: true, propBump: a.view().propBump + 1 }); await a.wait(400); a.set({ pawTap: false });
    a.set({ turn: 0, look: 0, lookY: 0 }); await a.wait(1200);
    a.set({ prop: null, effect: "sweat" }); await a.wait(1000); // the despair
    a.set({ effect: null });
    await mar.flop(a);
  },
  /** Squeezes into a box far too small for it. Wobble, wobble, in. Bliss. */
  async box(a: Actor) {
    await inABox(a, async (b) => {
      for (let i = 0; i < 3; i++) { b.set({ jiggle: b.view().jiggle + 1, propBump: b.view().propBump + 1 }); await b.wait(r(650, 850)); }
      b.set({ effect: "sweat" }); await b.wait(1200);
      b.set({ effect: null, eyes: "half", purr: true }); b.sound("purr"); await b.wait(r(3500, 5500));
      b.set({ purr: false, eyes: "closed", effect: "zzz" }); await b.wait(r(3000, 5000));
      b.set({ effect: null, eyes: "half", jiggle: b.view().jiggle + 1 }); await b.wait(600);
    });
  },
  /** Asleep, dreaming of a fish. Licks its lips in its sleep; the tail thumps. */
  async dream(a: Actor) {
    if (a.view().pose === "sit") await a.goTo("lie");
    a.set({ eyes: "closed", ears: "droop", effect: "dream" }); await a.wait(r(2400, 3400));
    a.set({ mouth: "lick" }); await a.wait(450); a.set({ mouth: "normal", tail: "thump" }); await a.wait(r(2000, 3000));
    a.set({ tail: "idle", mouth: "lick" }); await a.wait(450); a.set({ mouth: "normal" }); await a.wait(r(1500, 2500));
    a.set({ effect: null, eyes: "half" });
  },
  /** Purring so hard it's practically singing. */
  async purrSong(a: Actor) {
    a.set({ purr: true, eyes: "closed", effect: "notes" }); a.sound("purr");
    await a.wait(r(2500, 3500));
    a.set({ jiggle: a.view().jiggle + 1 }); await a.wait(r(1500, 2500));
    a.set({ purr: false, effect: null, eyes: "half" });
  },
  /** A butterfly flutters about. Marmalade watches it, considers getting up, doesn't. One lazy swat. */
  async butterfly(a: Actor) {
    a.set({ effect: "butterfly", eyes: "open", pupils: "round", ears: "forward" });
    for (let i = 0; i < 3; i++) { a.set({ look: oneOf([-1, 1] as const), lookY: oneOf([-1, 0] as const) }); await a.wait(r(1000, 1600)); }
    a.set({ pawTap: true, jiggle: a.view().jiggle + 1 }); await a.wait(400); a.set({ pawTap: false }); // missed by a mile
    a.set({ effect: null, look: 0, lookY: 0, eyes: "half", pupils: "slit" }); await a.wait(600);
    if (a.view().pose === "sit") await mar.flop(a);
  },
  /** Too tired to walk any further. Huffs, sweats, sits down heavily. */
  async waddle(a: Actor) {
    if (!a.canWalk) return mar.purrSong(a);
    for (let i = 0; i < 2; i++) {
      if (!(await a.walk(undefined, { stopAt: 0.35, speed: 0.8 }))) return;
      a.set({ effect: "sweat", mouth: "open", jiggle: a.view().jiggle + 1 }); await a.wait(r(1200, 1800));
      a.set({ effect: null, mouth: "normal" });
    }
    await a.goTo("sit"); a.set({ jiggle: a.view().jiggle + 1 }); await a.wait(800);
    await mar.flop(a);
  },
  async wander(a: Actor) {
    // Half the time it's going to the patch of sun, to flop in it and purr.
    if (a.chance(0.5)) {
      if (!(await a.walk(SUNBEAM))) return;
      await mar.flop(a);
      a.set({ purr: true, eyes: "closed" }); a.sound("purr"); await a.wait(2400); a.set({ purr: false });
      return;
    }
    // Otherwise it sets off somewhere… and often gives up halfway.
    const giveUp = a.chance(0.45);
    const moved = await a.walk(undefined, giveUp ? { stopAt: 0.5 } : undefined);
    if (!moved) return;
    a.set({ jiggle: a.view().jiggle + 1 });
    if (giveUp) { a.set({ mouth: "open" }); await a.wait(500); a.set({ mouth: "normal" }); await mar.flop(a); } // puffed out
  },
  /** Its own cushion. Turns round on it, flops, sinks in with a squish, and sighs happily. */
  async cushion(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "cushion", effect: "hearts", ears: "forward" }); a.sound("trill"); await a.wait(1400);
    a.set({ effect: null });
    a.set({ knead: true }); a.sound("purr"); await a.wait(r(2400, 3200)); a.set({ knead: false });
    await a.goTo("lie");
    a.set({ propBump: a.view().propBump + 1, jiggle: a.view().jiggle + 1, eyes: "half" }); await a.wait(900);
    a.set({ mouth: "open" }); await a.wait(700); a.set({ mouth: "normal", eyes: "closed", ears: "droop" }); // a big sigh
    a.set({ effect: "zzz" }); await a.wait(r(6000, 10000));
    a.set({ effect: null, eyes: "half" }); await a.wait(900);
    a.set({ prop: null });
  },
  /** Hits the floor so heavily the dust jumps, and lies there, very satisfied. */
  async bellyFlop(a: Actor) {
    await a.goTo("sit");
    a.set({ ears: "forward", eyes: "open" }); await a.wait(r(600, 900));
    a.snap("sprawl"); a.sound("paw");
    a.set({ effect: "dust", jiggle: a.view().jiggle + 1 }); await a.wait(500);
    a.set({ jiggle: a.view().jiggle + 1 }); await a.wait(500);
    a.set({ jiggle: a.view().jiggle + 1 }); await a.wait(400);
    a.set({ effect: null, eyes: "half", purr: true }); a.sound("purr"); await a.wait(r(3000, 4500));
    a.set({ purr: false, eyes: "closed" }); await a.wait(r(3000, 5000));
  },
  /** Rolls from side to side on its back, then gets stuck there, and makes the best of it. */
  async rollAbout(a: Actor) {
    if (a.view().pose !== "sprawl") { await a.goTo("lie"); a.snap("sprawl"); }
    a.set({ rock: true, eyes: "half", tail: "lash" }); await a.wait(r(2400, 3400));
    a.set({ rock: false, jiggle: a.view().jiggle + 1, tail: "idle" }); await a.wait(700);
    a.set({ eyes: "open", turn: 0, look: 0 }); await a.wait(r(900, 1300)); // …a little help?
    a.set({ effect: "sweat" }); await a.wait(1100);
    a.set({ effect: null, eyes: "closed" }); await a.wait(r(3000, 5000)); // fine, lives here now
  },
  /** Woken up too early: steam comes out of its ears. Then it goes straight back to sleep. */
  async grumpy(a: Actor) {
    const pose = a.view().pose;
    if (pose !== "lie" && pose !== "sprawl") await a.goTo("lie");
    a.set({ eyes: "closed", ears: "droop" }); await a.wait(r(2000, 3000));
    a.set({ eyes: "half", ears: "back", effect: "puff", tail: "thump" }); a.sound("meow"); await a.wait(r(2200, 2800));
    a.set({ effect: null, eyes: "closed", tail: "idle", ears: "droop" }); await a.wait(r(3000, 5000));
  },
  /** In the sunbeam, a perfect loaf, eyes nearly shut. Sighs. A sparkle of sheer contentment. */
  async sunLoaf(a: Actor) {
    if (a.canWalk) { if (!(await a.walk(SUNBEAM))) return; }
    await a.goTo("lie");
    a.set({ eyes: "half", ears: "neutral", tail: "idle" }); await a.wait(r(2400, 3200));
    a.set({ eyes: "closed", effect: "sparkle" }); await a.wait(1600);
    a.set({ effect: null, mouth: "open" }); await a.wait(800); a.set({ mouth: "normal", jiggle: a.view().jiggle + 1 });
    a.set({ purr: true }); a.sound("purr"); await a.wait(r(3500, 5500)); a.set({ purr: false });
    await a.wait(r(2500, 4000)); a.set({ eyes: "half", tail: "idle" });
  },
  /** A long, slow sigh that moves the whole cat. Life is hard. Then a small snack-thought. */
  async sigh(a: Actor) {
    const pose = a.view().pose;
    a.set({ eyes: "half", ears: "droop" }); await a.wait(r(900, 1300));
    a.set({ mouth: "open", jiggle: a.view().jiggle + 1 }); await a.wait(900);
    a.set({ mouth: "normal", eyes: "closed" }); await a.wait(r(1600, 2400));
    if (pose === "sit" && a.chance(0.5)) { a.set({ effect: "dream", eyes: "half", lookY: -1 }); await a.wait(r(2200, 3000)); a.set({ effect: null, lookY: 0 }); } // thinking about fish
    a.set({ eyes: "half", ears: "neutral" });
  },
};

const MARMALADE: Personality = {
  idle(a) {
    const pose = a.view().pose;
    const m = a.minutes();
    const sleepy = m < 5 ? 0.5 : m > 20 ? 2 : 1;
    const ptr = a.pointer() ? 1 : 0;
    // A long, heavy-lidded look at you, a slow blink, and back to doing nothing.
    const fondLook = (b: Actor) => lookAtYou(b, { sleepy: true, hold: [1800, 3000], blink: 0.8, away: b.chance(0.4) });
    if (pose === "curl") return [[3, async (b) => { await b.wait(r(9000, 16000)); }], [1, mar.stir]];
    if (pose === "sprawl") {
      return [
        [3 * sleepy, mar.snooze], [2, mar.swat], [2, mar.thump], [3, mar.cantGetUp],
        [3, mar.dream], [2, mar.purrSong], [2, mar.butterfly], [3, mar.rollAbout], [2, mar.grumpy], [2, mar.sigh],
        [2, async (b) => { b.set({ purr: true, jiggle: b.view().jiggle + 1 }); b.sound("purr"); await b.wait(1600); b.set({ jiggle: b.view().jiggle + 1 }); await b.wait(1400); b.set({ purr: false }); }],
        [2, async (b) => { await blep(b, r(4000, 7000)); }],
        // Upside down, it rolls its head to look at you.
        [2, fondLook],
        [ptr * 2, async (b) => { await followPointer(b, r(3000, 5000), { lazy: true }); }],
        [1, async (b) => { await b.goTo("lie"); await b.wait(r(3000, 6000)); }],
      ];
    }
    if (pose === "lie") {
      return [
        [4 * sleepy, mar.snooze], [3, mar.flop], [3, (b) => mar.knead(b)], [2, mar.thump], [2, yawn], [3, mar.melt],
        [3, mar.dream], [2, mar.purrSong], [2, mar.butterfly], [2, mar.grumpy], [2, mar.sigh], [2, mar.rollAbout],
        [3, fondLook],
        [2, async (b) => { b.set({ eyes: "half" }); await blep(b); }],
        [1, async (b) => { await lookAround(b, 2, [1600, 2400]); b.set({ eyes: "half" }); }],
        [ptr * 3, async (b) => { await followPointer(b, r(3000, 5000), { lazy: true }); }],
        [1, async (b) => { await b.goTo("sit"); await b.wait(r(2000, 4000)); }],
      ];
    }
    return [
      [4, mar.flop], [3, async (b) => { await b.goTo("lie"); b.set({ eyes: "half", jiggle: b.view().jiggle + 1 }); await b.wait(r(4000, 8000)); }],
      [3, mar.hungry], [4, mar.eat], [3, mar.emptyBowl], [4, mar.box], [2, mar.purrSong], [2, mar.butterfly],
      [a.canWalk ? 2 : 0, mar.waddle],
      [4, mar.cushion], [3, mar.bellyFlop], [2, mar.sigh], [3, mar.sunLoaf], [2, mar.rollAbout],
      [2, (b) => mar.knead(b)], [2, yawn], [1, (b) => groom(b, 3)], [a.canWalk ? 2 : 0, mar.wander], [1, stretchOut],
      [4, fondLook],
      [3, (b) => blep(b)],
      [3 * sleepy, dozeOff],
      [2, (b) => followBird(b)],
      [1, sneeze],
      [1, headShake],
      [1, silentMeow],
      // Stares at you expectantly. Is it dinner? It is not dinner.
      [2, async (b) => { await peerAtYou(b, r(2000, 3000)); b.set({ mouth: "open" }); b.sound("meow"); await b.wait(600); b.set({ mouth: "normal" }); await lookAway(b); }],
      [ptr * 3, async (b) => { await followPointer(b, r(3000, 5000), { lazy: true }); }],
    ];
  },
  react(e, a) {
    const pose = a.before.pose;
    const asleep = (pose === "curl" || pose === "sprawl") && a.before.eyes === "closed";
    switch (e) {
      case "correct":
        // Doesn't get up. An ear swivels toward you and the tail thumps once.
        if (asleep) return async (b) => { b.twitch("l"); await b.wait(400); };
        return async (b) => { b.twitch("r"); b.set({ eyes: "open", tail: "thump", jiggle: b.view().jiggle + 1 }); await b.wait(1100); b.set({ eyes: "half", tail: "idle" }); };
      case "wrong":
        if (asleep) return null;
        return yawn; // not bothered in the slightest
      case "greet":
        return async (b) => { if (b.view().pose === "curl") await b.goTo("lie"); b.set({ eyes: "open", mouth: "open" }); b.sound("chirp"); await b.wait(500); b.set({ mouth: "normal" }); await yawn(b); };
      case "focus": return MARMALADE.focus;
      default:
        // A big moment is the one thing that gets Marmalade up — briefly.
        return async (b) => {
          if (b.view().pose === "curl") { b.set({ eyes: "half" }); await b.wait(400); }
          await stretchOut(b);
          b.set({ tail: "up", ears: "forward", mouth: "open" });
          b.sound("trill");
          await b.wait(900);
          b.set({ mouth: "normal" }); await b.wait(500);
          await mar.flop(b);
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
    if (v.pose === "sprawl") return async (b) => { b.set({ pawTap: true, eyes: "open", jiggle: b.view().jiggle + 1 }); b.sound("chirp"); await b.wait(400); b.set({ pawTap: false, eyes: "half" }); await b.wait(800); };
    return oneOf<Script>([
      async (b) => { b.set({ mouth: "open", eyes: "open" }); b.sound("chirp"); await b.wait(500); b.set({ mouth: "normal", eyes: "half" }); await mar.flop(b); },
      async (b) => { b.sound("meow"); b.set({ mouth: "open", jiggle: b.view().jiggle + 1 }); await b.wait(600); b.set({ mouth: "normal" }); },
      // A poke in the belly: it wobbles for a good while.
      async (b) => { b.set({ jiggle: b.view().jiggle + 1, eyes: "open", ears: "back" }); await b.wait(900); b.set({ jiggle: b.view().jiggle + 1, ears: "droop", eyes: "half" }); await b.wait(900); },
      mar.flop,
    ]);
  },
  pet(a) {
    const v = a.view();
    if (v.pose === "curl" || v.pose === "sprawl") return async (b) => { b.set({ purr: true, eyes: "closed", effect: "hearts" }); b.sound("purr"); await b.wait(2000); b.set({ purr: false, effect: null }); };
    return async (b) => { b.set({ effect: "hearts" }); await headBonk(b, 1); await mar.knead(b, 2600); b.set({ effect: null }); };
  },
  tail(a) {
    const asleep = a.view().eyes === "closed";
    return async (b) => {
      // A couple of thumps of mild protest; doesn't bother opening more than halfway.
      b.set({ tail: "thump", ears: "back", eyes: "half" });
      await b.wait(1800);
      b.set({ tail: "idle", ears: "droop", eyes: asleep ? "closed" : "half" });
      await b.wait(400);
    };
  },
  async stroke(a) {
    // Melts: lies down, then flops belly-up, purring and treading the air.
    const p = a.view().pose;
    if (p === "sit" || p === "walk" || p === "stretch" || p === "crouch") await a.goTo("lie");
    a.set({ purr: true, eyes: "closed", ears: "droop", knead: true });
    a.sound("purr");
    let t = 0;
    while (a.held()) {
      await a.wait(250);
      t += 250;
      if (t === 2000 && a.view().pose === "lie") { a.snap("sprawl"); a.set({ eyes: "closed", purr: true }); }
      if (t % 3000 === 0) a.sound("purr");
    }
    a.set({ purr: false, knead: false, eyes: "closed" });
    await a.wait(r(4000, 7000));
  },
  async focus(a) {
    await a.goTo("curl");
    a.set({ eyes: "closed", effect: "zzz" });
    for (;;) { await a.wait(r(7000, 10000)); a.sound("snore"); }
  },
  async notice(a) {
    const v = a.view();
    // Asleep: an ear swivels toward you, and that's all you get.
    if (v.eyes === "closed") { a.twitch("r"); await a.wait(800); return; }
    a.twitch("l"); await a.wait(500);
    a.set({ mouth: "open" }); a.sound("chirp"); await a.wait(400); a.set({ mouth: "normal" });
    await lookAtYou(a, { sleepy: true, blink: 1, away: false });
  },
};

/* ================================================================== */
/*  Quill — the white cat. Young, curious, always hunting something.  */
/* ================================================================== */

const quill = {
  /** A moth: watch it, chatter at it, crouch, wiggle, pounce. Usually misses. */
  async hunt(a: Actor) {
    await a.goTo("sit");
    a.set({ effect: "moth", ears: "forward", pupils: "round", tail: "flick" });
    for (let i = 0; i < 3; i++) { a.set({ look: oneOf([-1, 0, 1] as const), lookY: 0 }); await a.wait(r(500, 900)); }
    if (a.chance(0.6)) { a.set({ mouth: "chatter" }); a.sound("chatter"); await a.wait(900); a.set({ mouth: "normal" }); }
    await a.goTo("crouch");
    a.set({ pupils: "wide", tail: "flick", look: 0 });
    await a.wait(r(700, 1300));
    a.set({ wiggle: true }); await a.wait(r(800, 1400));
    a.set({ wiggle: false, hop: true }); a.sound("paw"); await a.wait(500);
    a.set({ hop: false, effect: null });
    a.snap("sit");
    a.set({ pupils: "round", ears: "forward", tilt: 10, look: 1 }); await a.wait(900); // where did it go?
    a.set({ tilt: 0, look: 0, pupils: "slit", ears: "neutral" });
  },
  async tilt(a: Actor) {
    a.twitch(a.chance(0.5) ? "l" : "r");
    a.set({ tilt: 14, ears: "forward", pupils: "round" }); await a.wait(r(500, 800));
    a.set({ tilt: -10 }); await a.wait(r(400, 700));
    a.set({ tilt: 0, pupils: "slit" });
  },
  /** Flat-out sprints from one side to the other and back, for no reason at all. */
  async zoomies(a: Actor) {
    if (!a.canWalk) return quill.chaseTail(a);
    a.set({ pupils: "wide", ears: "back", tail: "up" });
    await a.walk(a.x() < 0.5 ? r(0.82, 0.95) : r(0.05, 0.18), { speed: 2.8, stopAt: 1 });
    a.set({ hop: true }); await a.wait(420); a.set({ hop: false });
    await a.walk(a.x() < 0.5 ? r(0.82, 0.95) : r(0.05, 0.18), { speed: 2.8, stopAt: 1 });
    if (a.chance(0.6)) { a.set({ hop: true }); await a.wait(420); a.set({ hop: false }); await a.walk(r(0.35, 0.65), { speed: 2.4, stopAt: 1 }); }
    await a.goTo("sit");
    a.set({ pupils: "round", ears: "forward" }); await a.wait(500);
    a.set({ pupils: "slit" });
    await groom(a, 2); // nothing happened
  },
  /** Spots its own tail, and goes round and round after it. A little dizzy afterwards. */
  async chaseTail(a: Actor) {
    await a.goTo("sit");
    a.set({ turn: -1, look: -1, pupils: "wide", ears: "forward", tail: "flick" }); await a.wait(r(600, 900));
    a.snap("walk");
    a.set({ chase: true, trot: true, turn: -1, look: -1, tail: "lash", pupils: "wide" });
    a.sound("paw");
    await a.wait(r(1800, 3000));
    a.set({ chase: false, trot: false, turn: 0, look: 0 });
    a.snap("sit");
    a.set({ tilt: 14, pupils: "round", eyes: "half" }); await a.wait(450);
    a.set({ tilt: -12 }); await a.wait(450);
    a.set({ tilt: 6 }); await a.wait(350);
    a.set({ tilt: 0, eyes: "open", pupils: "slit" });
  },
  /** Throws itself on its back and wriggles, batting at the air. */
  async roll(a: Actor) {
    await a.goTo("sit");
    a.snap("sprawl"); a.sound("paw");
    a.set({ rock: true, eyes: "open", pupils: "round", ears: "forward", tail: "flick" });
    for (let i = 0; i < 3; i++) { await a.wait(r(350, 600)); a.set({ pawTap: true }); await a.wait(300); a.set({ pawTap: false }); }
    await a.wait(r(400, 800));
    a.set({ rock: false });
    a.snap("sit");
    await quill.tilt(a);
  },
  /** A ball of yarn: crouch, wiggle, pounce, bat it away, chase it, again. */
  async yarn(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "yarn", effect: "alert", pupils: "wide", ears: "forward" }); await a.wait(700);
    a.set({ effect: null });
    for (let i = 0; i < 3; i++) {
      await a.goTo("crouch");
      a.set({ wiggle: true }); await a.wait(r(700, 1100)); a.set({ wiggle: false });
      a.set({ hop: true }); a.sound("paw"); await a.wait(420); a.set({ hop: false });
      a.set({ pawTap: true, propBump: a.view().propBump + 1 }); await a.wait(350); a.set({ pawTap: false });
      await a.wait(r(700, 1100)); // watches it roll away… and back
    }
    await a.goTo("sit");
    a.set({ prop: null, pupils: "slit" });
    await groom(a, 2);
  },
  /** On its back, batting yarn about over its tummy. */
  async yarnBelly(a: Actor) {
    await a.goTo("sit");
    a.snap("sprawl"); a.sound("paw");
    a.set({ prop: "yarn", rock: true, pupils: "round", eyes: "open", tail: "flick" });
    for (let i = 0; i < 4; i++) { await a.wait(r(500, 800)); a.set({ pawTap: true, propBump: a.view().propBump + 1 }); await a.wait(300); a.set({ pawTap: false }); }
    a.set({ rock: false, prop: null }); a.snap("sit");
    await quill.tilt(a);
  },
  /** The red dot! Eyes locked, crouched, pounce after pounce. Then it's gone, and where did it go? */
  async laser(a: Actor) {
    await a.goTo("crouch");
    a.set({ prop: "laser", pupils: "wide", ears: "forward", tail: "lash" });
    // Follows the dot's path across the floor (it loops every 4.4 s).
    const path: [number, -1 | 0 | 1][] = [[800, 1], [530, 1], [800, -1], [440, -1], [800, -1], [530, 0], [500, 1]];
    for (let lap = 0; lap < 2; lap++) {
      for (const [ms, look] of path) { a.set({ look, turn: look * 0.5 }); await a.wait(ms); }
      a.set({ wiggle: true }); await a.wait(600); a.set({ wiggle: false, hop: true }); a.sound("paw"); await a.wait(420); a.set({ hop: false });
    }
    a.set({ prop: null, look: 0, turn: null });
    await a.goTo("sit");
    await feel(a, "huh", 1200);
    await lookAround(a, 3, [400, 700]);
    a.set({ pupils: "slit", tail: "idle" });
  },
  /** A butterfly! Swats, hops, swats again. Never catches it. Never stops trying. */
  async butterfly(a: Actor) {
    await a.goTo("sit");
    a.set({ effect: "butterfly", pupils: "wide", ears: "forward", tail: "flick" });
    for (let i = 0; i < 4; i++) {
      a.set({ look: oneOf([-1, 1] as const), lookY: -1 }); await a.wait(r(500, 800));
      if (i % 2) { a.set({ hop: true, pawUp: true }); await a.wait(480); a.set({ hop: false, pawUp: false }); }
      else { a.set({ pawTap: true }); await a.wait(350); a.set({ pawTap: false }); }
    }
    a.set({ effect: null, look: 0, lookY: -1 }); await a.wait(900); // gone, over the top
    a.set({ lookY: 0, tail: "up" });
    await quill.tilt(a);
  },
  /** Jack-in-the-box: dives in, pops up, ducks, pops up again. */
  async box(a: Actor) {
    await inABox(a, async (b) => {
      for (let i = 0; i < 3; i++) {
        b.set({ eyes: "wide", pupils: "wide" }); await b.wait(r(500, 900));
        b.set({ hop: true, propBump: b.view().propBump + 1 }); await b.wait(480); b.set({ hop: false });
        b.set({ eyes: "open", look: oneOf([-1, 1] as const) }); await b.wait(r(400, 700));
      }
      b.set({ look: 0 });
    });
  },
  /** Bolts its food, then runs it off. */
  async gobble(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "bowl", effect: "alert", pupils: "wide" }); await a.wait(500);
    a.set({ effect: null });
    await a.goTo("crouch");
    for (let i = 0; i < 5; i++) { a.set({ nod: a.view().nod + 1 }); await a.wait(r(230, 320)); }
    a.set({ prop: "empty-bowl", propBump: a.view().propBump + 1 }); await a.wait(400);
    await a.goTo("sit"); a.set({ mouth: "lick" }); await a.wait(450); a.set({ mouth: "normal", prop: null });
    if (a.canWalk) await quill.zoomies(a); else await quill.pronk(a);
  },
  /** Something's interesting. Head this way… that way… ? */
  async curious(a: Actor) {
    a.set({ ears: "forward", pupils: "round", effect: "huh" });
    for (const t of [12, -12, 14]) { a.set({ tilt: t }); await a.wait(r(450, 650)); }
    a.set({ tilt: 0, effect: null, pupils: "slit" });
  },
  /** Bouncing on the spot, tail straight up: too excited to keep still. */
  async pronk(a: Actor) {
    await a.goTo("sit");
    a.set({ tail: "up", pupils: "wide", ears: "forward" });
    for (let i = 0; i < 3; i++) { a.set({ hop: true }); await a.wait(r(460, 560)); a.set({ hop: false }); await a.wait(r(90, 200)); }
    a.set({ pupils: "slit" });
  },
  /** Pats at the inside of the screen, as if it could reach you. */
  async tapGlass(a: Actor) {
    await a.goTo("sit");
    a.set({ turn: 0, look: 0, peer: true, ears: "forward", pupils: "round" }); await a.wait(r(700, 1100));
    for (let i = 0; i < 2; i++) { a.set({ pawTap: true }); a.sound("tap"); await a.wait(380); a.set({ pawTap: false }); await a.wait(r(250, 500)); }
    a.set({ peer: false }); await a.wait(300);
    await quill.tilt(a);
  },
  /** Your pointer is prey: tracked with the whole head, and pounced on if it comes close. */
  async huntPointer(a: Actor) {
    await a.goTo("sit");
    const near = await followPointer(a, r(5000, 8000));
    if (!near) return;
    await a.goTo("crouch");
    a.set({ pupils: "wide", ears: "forward", turn: 0 }); await a.wait(r(500, 900));
    a.set({ wiggle: true }); await a.wait(r(700, 1100));
    a.set({ wiggle: false, hop: true }); a.sound("paw"); await a.wait(500);
    a.set({ hop: false }); a.snap("sit");
    a.set({ pupils: "round", tilt: 10 }); await a.wait(700);
    a.set({ tilt: 0, pupils: "slit" });
  },
  async sniffAround(a: Actor) {
    const target = a.x() < 0.5 ? r(0.65, 0.92) : r(0.08, 0.35);
    if (!(await a.walk(target, { stopAt: 0.5 }))) return quill.tilt(a);
    a.set({ lookY: 1, ears: "forward" }); await a.wait(r(900, 1400));
    a.twitch("r"); await a.wait(300);
    a.set({ lookY: 0 });
    await a.walk(target);
  },
  /** A feather on a string swings over its head. Eyes huge, bum wiggle, swat, swat, SWAT, got it. */
  async feather(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "feather", turn: 0, lookY: -1, look: 1, ears: "forward", pupils: "wide", tail: "lash" }); await a.wait(r(1200, 1700));
    a.set({ look: -1 }); await a.wait(1000); a.set({ look: 1 }); await a.wait(1000);
    for (let i = 0; i < 3; i++) {
      a.set({ pawUp: true, propBump: a.view().propBump + 1 }); a.sound("paw"); await a.wait(r(380, 520));
      a.set({ pawUp: false }); await a.wait(r(380, 650));
    }
    await a.goTo("crouch"); a.set({ wiggle: true }); await a.wait(900); a.set({ wiggle: false });
    a.set({ hop: true, propBump: a.view().propBump + 1 }); a.sound("paw"); await a.wait(520);
    a.set({ hop: false, effect: "sparkle" }); await a.goTo("sit");
    a.set({ tail: "up", pupils: "round" }); await a.wait(1200);
    a.set({ prop: null, effect: null, lookY: 0, look: 0, pupils: "slit" });
  },
  /** A toy mouse. Stalk… stalk… pounce! It skids away; Quill chases it right back. */
  async mouse(a: Actor) {
    await a.goTo("sit");
    a.set({ prop: "mouse", turn: 0.5, look: 1, lookY: 1, ears: "forward", pupils: "wide", effect: "alert" }); await a.wait(800);
    a.set({ effect: null });
    await a.goTo("crouch");
    a.set({ wiggle: true, tail: "lash" }); await a.wait(r(1200, 1700)); a.set({ wiggle: false });
    a.set({ hop: true, effect: "dust" }); a.sound("paw"); await a.wait(520);
    a.set({ hop: false, propBump: a.view().propBump + 1 }); await a.wait(1400); // it skids away and back
    a.set({ effect: null, pawTap: true }); await a.wait(400); a.set({ pawTap: false }); await a.wait(400);
    a.set({ pawTap: true }); await a.wait(400); a.set({ pawTap: false });
    await a.goTo("sit");
    a.set({ tail: "up", turn: 0, look: 0, lookY: 0, mouth: "open" }); a.sound("chirp"); await a.wait(400); // look what I caught
    a.set({ mouth: "normal", effect: "sparkle" }); await a.wait(1200);
    a.set({ prop: null, effect: null, pupils: "slit" });
  },
  /** Sprints across, skids, sprints back: speed lines and all. */
  async sprint(a: Actor) {
    if (!a.canWalk) return quill.pronk(a);
    const there = a.x() < 0.5 ? r(0.8, 0.95) : r(0.05, 0.2);
    a.set({ effect: "zoom", ears: "back", pupils: "wide" });
    if (!(await a.walk(there, { speed: 3 }))) { a.set({ effect: null }); return; }
    a.set({ effect: "dust" }); await a.wait(500);
    a.set({ effect: "zoom" });
    await a.walk(a.x() < 0.5 ? r(0.7, 0.9) : r(0.1, 0.3), { speed: 3 });
    a.set({ effect: null, ears: "forward", pupils: "round" });
    await a.goTo("sit");
    a.set({ mouth: "open" }); await a.wait(600); a.set({ mouth: "normal", pupils: "slit" }); // puff puff
  },
  /** Pounces on the tip of its own tail, holds it down, and looks at you as if it meant to. */
  async tailPounce(a: Actor) {
    await a.goTo("sit");
    a.set({ tail: "lash", look: -1, lookY: 1, turn: -0.5, pupils: "wide", ears: "forward" }); await a.wait(r(1300, 1800));
    await a.goTo("crouch");
    a.set({ wiggle: true }); await a.wait(700); a.set({ wiggle: false });
    a.set({ hop: true }); a.sound("paw"); await a.wait(520);
    a.set({ hop: false, tail: "idle", pawTap: true, effect: "alert" }); await a.wait(700);
    a.set({ pawTap: false, effect: null });
    await a.goTo("sit");
    a.set({ turn: 0, look: 0, lookY: 0, pupils: "round", blush: true }); await a.wait(r(1000, 1400));
    await quill.tilt(a);
    a.set({ blush: false, pupils: "slit" });
  },
  /** Kneads the air, purring, ears forward, getting faster and faster with excitement. */
  async happyKnead(a: Actor) {
    await a.goTo("sit");
    a.set({ knead: true, purr: true, eyes: "half", tail: "up", ears: "forward" }); a.sound("purr"); await a.wait(r(2000, 2800));
    a.set({ effect: "hearts" }); await a.wait(r(1600, 2200));
    a.set({ knead: false, purr: false, effect: null, eyes: "open" });
    a.set({ hop: true }); await a.wait(500); a.set({ hop: false });
  },
  /** Spots a bird: chattering teeth, little bounces, ready-ready-ready. */
  async birdHops(a: Actor) {
    await a.goTo("sit");
    a.set({ turn: 0.5, look: 1, lookY: -1, ears: "forward", pupils: "wide", tail: "lash", effect: "alert" }); await a.wait(800);
    a.set({ effect: null });
    for (let i = 0; i < 4; i++) {
      a.set({ mouth: "open" }); a.sound("chirp"); await a.wait(160); a.set({ mouth: "normal" }); await a.wait(140);
      if (i % 2) { a.set({ hop: true }); await a.wait(420); a.set({ hop: false }); }
    }
    a.set({ look: -1 }); await a.wait(1000); // it flew off
    a.set({ turn: 0, look: 0, lookY: 0, tail: "idle", pupils: "round" });
    await quill.tilt(a);
    a.set({ pupils: "slit" });
  },
};

const QUILL: Personality = {
  idle(a) {
    const pose = a.view().pose;
    const sleepy = a.minutes() > 35 ? 2 : 1;
    const ptr = a.pointer() ? 1 : 0;
    if (pose === "curl") return [[1, async (b) => { await b.wait(r(7000, 12000)); }], [1, wakeUp]];
    if (pose !== "sit") return [[1, async (b) => { await b.goTo("sit"); }]];
    return [
      [5, quill.hunt],
      [2, async (b) => { await watch(b, r(2000, 3500)); }],
      [3, quill.tilt],
      [1, (b) => groom(b, 3)],
      [a.canWalk ? 3 : 0, quill.sniffAround],
      [a.canWalk ? 4 : 0, quill.zoomies],
      [3, quill.chaseTail], [3, quill.roll], [2, quill.pronk],
      [5, quill.yarn], [3, quill.yarnBelly], [5, quill.laser], [4, quill.butterfly], [3, quill.box], [3, quill.gobble], [3, quill.curious],
      [5, quill.feather], [4, quill.mouse], [a.canWalk ? 3 : 0, quill.sprint], [3, quill.tailPounce], [3, quill.happyKnead], [3, quill.birdHops],
      [1, async (b) => { b.set({ tail: "up" }); await b.wait(r(2000, 3500)); }],
      [1, stretchOut],
      // Looks straight at you, head cocked: what are *you* doing?
      [2, async (b) => { b.set({ tail: "up" }); await lookAtYou(b, { hold: [900, 1600], blink: 0.2, away: false }); await quill.tilt(b); if (b.chance(0.5)) { b.set({ mouth: "open" }); b.sound("chirp"); await b.wait(350); b.set({ mouth: "normal" }); } await lookAway(b, side(), r(900, 1600)); }],
      // Studies you up close, like a specimen.
      [3, async (b) => { await peerAtYou(b, r(1200, 2000)); await quill.tilt(b); }],
      [2, quill.tapGlass],
      [3, (b) => followBird(b, { chatter: b.chance(0.7) })],
      [3, (b) => lookAround(b, Math.round(r(4, 6)), [400, 800])],
      [2, stareAtNothing],
      [1, sneeze],
      [2, headShake],
      [1, (b) => blep(b, r(1500, 2500))],
      [ptr * 8, quill.huntPointer],
      [sleepy - 1, napCurled],
    ];
  },
  react(e) {
    switch (e) {
      case "correct":
        return async (b) => {
          await b.goTo("sit");
          b.set({ tail: "up", ears: "forward", pupils: "round", mouth: "open", effect: "sparkle" }); b.sound("trill");
          await b.wait(400);
          b.set({ mouth: "normal", hop: true }); await b.wait(500);
          b.set({ hop: false }); await b.wait(600);
          b.set({ pupils: "slit", effect: null });
        };
      case "wrong":
        // Drops low and stares hard at the problem, then cocks its head.
        return async (b) => {
          await b.goTo("crouch");
          b.set({ pupils: "wide", look: 0 }); await b.wait(1100);
          await b.goTo("sit");
          await quill.tilt(b);
        };
      case "greet":
        return async (b) => { await b.goTo("sit"); b.set({ tail: "up", ears: "forward", mouth: "open" }); b.sound("chirp"); await b.wait(400); b.set({ mouth: "normal" }); await quill.tilt(b); };
      case "focus": return QUILL.focus;
      default:
        return async (b) => {
          await b.goTo("sit");
          b.sound("trill");
          for (let i = 0; i < 2; i++) { b.set({ hop: true, tail: "up", pupils: "wide", ears: "forward" }); await b.wait(520); b.set({ hop: false }); await b.wait(150); }
          if (b.canWalk) await quill.zoomies(b); else await quill.chaseTail(b);
          b.set({ pupils: "slit", tail: "idle" });
        };
    }
  },
  poke(a) {
    if (a.view().pose === "curl") return wakeUp;
    return oneOf<Script>([
      // Your finger is prey: crouch, wiggle, pounce.
      async (b) => {
        await b.goTo("crouch");
        b.set({ pupils: "wide", ears: "forward" }); await b.wait(500);
        b.set({ wiggle: true }); await b.wait(700);
        b.set({ wiggle: false, hop: true }); b.sound("paw"); await b.wait(500);
        b.set({ hop: false }); b.snap("sit"); b.set({ pupils: "round" }); await b.wait(600);
        b.set({ pupils: "slit" });
      },
      quill.tilt, quill.roll, quill.chaseTail,
      async (b) => { b.set({ mouth: "open", tail: "up" }); b.sound("chirp"); await b.wait(400); b.set({ mouth: "normal" }); await b.wait(600); },
    ]);
  },
  pet(a) {
    if (a.view().pose === "curl") return wakeUp;
    return async (b) => { await b.goTo("sit"); b.set({ effect: "hearts" }); await headBonk(b, 3); b.set({ tail: "up" }); await b.wait(1200); b.set({ effect: null }); };
  },
  tail() {
    return async (b) => {
      // Whirls round to see what touched it, and swats at it.
      await b.goTo("sit");
      b.set({ ears: "back", look: -1, turn: -1, pupils: "wide", hop: true, tail: "lash" });
      await b.wait(450);
      b.set({ hop: false, pawTap: true }); b.sound("paw"); await b.wait(400);
      b.set({ pawTap: false, look: 0, turn: 0, ears: "forward" }); await b.wait(700);
      b.set({ turn: null });
      b.set({ tail: "flick", pupils: "round" }); await quill.tilt(b);
    };
  },
  async stroke(a) {
    // Loves it… for a while. Then the ears go back, the tail starts lashing, and that's enough.
    if (a.view().pose !== "curl") await a.goTo("sit");
    const asleep = a.view().pose === "curl";
    a.set({ eyes: asleep ? "closed" : "half", purr: true, ears: "neutral" });
    a.sound("purr");
    let t = 0;
    let fedUp = false;
    while (a.held()) {
      await a.wait(300);
      t += 300;
      if (!asleep && t % 600 === 0) a.set({ nod: a.view().nod + 1 });
      if (t % 3000 === 0) a.sound("purr");
      if (!asleep && t >= 4200 && !fedUp) { fedUp = true; a.set({ purr: false, eyes: "open", ears: "back", tail: "lash" }); }
    }
    a.set({ purr: false });
    if (asleep) return;
    if (fedUp) { a.set({ pawTap: true }); await a.wait(400); a.set({ pawTap: false, tail: "idle", ears: "neutral" }); await groom(a, 2); }
    else { a.set({ eyes: "open" }); }
  },
  async focus(a) {
    // Sits by you and watches the room; the odd ear twitch and slow blink.
    await a.goTo("sit");
    for (;;) {
      await a.wait(r(4000, 7000));
      if (a.chance(0.5)) await slowBlink(a); else { a.set({ look: oneOf([-1, 1] as const) }); a.twitch(); await a.wait(1200); a.set({ look: 0 }); }
    }
  },
  async notice(a) {
    if (a.view().pose === "curl") await wakeUp(a);
    // Head whips round, a chirp, and a tail straight up: you're back!
    a.set({ turn: 0, ears: "forward", pupils: "round", tail: "up", mouth: "open" }); a.sound("chirp");
    await a.wait(400);
    a.set({ mouth: "normal" });
    await quill.tilt(a);
  },
};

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
