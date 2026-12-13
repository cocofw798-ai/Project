import type { CatId } from "@/lib/state-types";
import { isItem, type ItemId, type ToyId } from "@/lib/toys";
import { itemScript } from "./items";
import type { Actor } from "./personalities";

/**
 * How the cats play. Each toy is a loop the cat runs while that toy is out;
 * the play room owns the toy itself (where the dot is, how the ball rolls)
 * and the cat reads it through `PlayCtx`. Cats play the way real cats do:
 * they stalk, wiggle and pounce, bat things, can't resist a box, and need a
 * rest after catnip. Each of the three has its own style.
 */

export type ToyState = {
  kind: ToyId | null;
  /** Laser dot: on the floor (y = 0) or up the wall (y = height above the floor). */
  dot: { x: number; y: number; on: boolean };
  /** Feather on the wand: y is height above the floor. */
  feather: { x: number; y: number; caught: boolean };
  ball: { x: number; y: number; vx: number; vy: number };
  treats: { id: number; x: number; y: number; vy: number }[];
  box: { x: number; placed: boolean; catIn: boolean };
  mouse: { x: number; y: number; vy: number; placed: boolean };
  /** A mug of hot chocolate: how full it is (0–1), and whether the cat has seen to this pour yet. */
  cocoa: { x: number; placed: boolean; level: number; seen: boolean };
  /** A floor item (cucumber, duck, laptop…): where it is, how much is left, knocked over, moving. */
  item: ItemState;
};

export type ItemState = {
  id: ItemId | null; x: number; placed: boolean; seen: boolean;
  /** How much is left (food and drink), 1 = all of it. */
  level: number;
  /** Knocked over (the glass, the gingerbread man). */
  tipped: boolean;
  /** Each change plays the item's own little move: a wobble, a squeak, snow swirling. */
  bump: number;
  /** Speed along the floor, pixels a second (the vacuum drives; a batted bauble rolls). */
  vx: number;
  /** Something in the vacuum's way, in pixels (a cat that won't move), or null. */
  block: number | null;
};

export function emptyToys(): ToyState {
  return {
    kind: null,
    dot: { x: 0, y: 0, on: false },
    feather: { x: 0, y: 120, caught: false },
    ball: { x: 0, y: 0, vx: 0, vy: 0 },
    treats: [],
    box: { x: 0, placed: false, catIn: false },
    mouse: { x: 0, y: 0, vy: 0, placed: false },
    cocoa: { x: 0, placed: false, level: 0, seen: true },
    item: { id: null, x: 0, placed: false, seen: true, level: 1, tipped: false, bump: 0, vx: 0, block: null },
  };
}

export type PlayCtx = {
  catId: CatId;
  roomW(): number;
  catW(): number;
  toy(): ToyState;
  /** Eat a treat lying on the floor. False if it's gone. */
  eat(id: number): boolean;
  /** Had enough treats for now. */
  full(): boolean;
  /** Treats the cat turned down go back in the jar. */
  putTreatsBack(): void;
  /** A paw hits the ball (dir = which way it's knocked). */
  bat(dir: 1 | -1, strength: number): void;
  /** The feather is held down under a paw for a moment. */
  pinFeather(ms: number): void;
  /** How far the cat has sunk into the box, in pixels (0 = out). */
  sink(px: number): void;
  setInBox(v: boolean): void;
  /** Catnip has worn off and works again. */
  nipReady(): boolean;
  usedNip(): void;
  nudgeMouse(dx: number): void;
  /** A short line under the room (said by the app, about the cat). */
  say(text: string): void;
  /** Words in a speech bubble over the cat's head: the cat itself talking. */
  speak(text: string): void;
  /** Drink some of the hot chocolate (0–1 of a mug). */
  sip(amount: number): void;
  /** This pour has had the cat's reaction. */
  cocoaSeen(): void;
  /** A paw pushes the mug along the floor. */
  nudgeCocoa(dx: number): void;
  /** Floor items: this placement has had the cat's reaction. */
  itemSeen(): void;
  /** Push the item along the floor by dx pixels (it slides there). */
  moveItem(dx: number): void;
  /** Send the item rolling at vx pixels a second (it slows and bounces off the walls). */
  rollItem(vx: number): void;
  /** Eat or drink some of it (0–1). */
  useItem(amount: number): void;
  tipItem(): void;
  /** Play the item's own move (wobble, squeak, swirl). */
  jiggleItem(): void;
  /** The item is gone (a snowball burst). */
  removeItem(): void;
  /** Something stands in the vacuum's way at px (null: the way is clear). */
  blockItem(px: number | null): void;
  name: string;
};

type Style = {
  /** Running speed for chases (1 = walk). */
  run: number;
  /** How long it crouches before a pounce, ms. */
  crouch: [number, number];
  /** Seconds of chasing before it would rather lie down and watch. */
  stamina: number;
  /** Chance per decision to just watch instead of chasing. */
  lazy: number;
};

const STYLE: Record<CatId, Style> = {
  black: { run: 2.3, crouch: [700, 1300], stamina: 70, lazy: 0.12 },
  orange: { run: 1.7, crouch: [900, 1600], stamina: 22, lazy: 0.4 },
  white: { run: 2.9, crouch: [300, 700], stamina: 600, lazy: 0.02 },
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const r = (a: number, b: number) => a + Math.random() * (b - a);

/** Where the cat is in the room, in pixels. */
export function geo(a: Actor, c: PlayCtx) {
  const W = c.roomW(), cw = c.catW(), span = Math.max(1, W - cw);
  const left = span * a.x();
  const f = a.facing();
  return { W, cw, span, left, center: left + cw / 2, paw: left + cw * (f === 1 ? 0.78 : 0.22), head: left + cw * (f === 1 ? 0.62 : 0.38) };
}

/** Where to stand so that `part` of the cat's width (counted from the back) is over px, facing dir. */
function xFor(c: PlayCtx, px: number, dir: 1 | -1, part: number) {
  const W = c.roomW(), cw = c.catW();
  const off = dir === 1 ? part : 1 - part;
  return clamp((px - cw * off) / Math.max(1, W - cw), 0, 1);
}

/** Walk or run until `part` of the cat is over px, then face it. */
export async function goTo(a: Actor, c: PlayCtx, px: number, o: { speed?: number; part?: number; keepWalking?: boolean; maxStep?: number } = {}) {
  const g = geo(a, c);
  const dir: 1 | -1 = px >= g.center ? 1 : -1;
  let tx = xFor(c, px, dir, o.part ?? 0.78);
  if (o.maxStep) tx = a.x() + clamp(tx - a.x(), -o.maxStep, o.maxStep);
  if (Math.abs(tx - a.x()) * g.span > 6) await a.walk(tx, { speed: o.speed ?? 1, stopAt: o.keepWalking ? 1 : undefined });
  if (a.facing() !== dir) a.face(dir);
}

/** Turn the head (and eyes) toward something at px, h pixels off the floor. */
export function lookToward(a: Actor, c: PlayCtx, px: number, h = 0) {
  const g = geo(a, c);
  const dx = (px - g.head) * a.facing(); // positive: in front of the cat
  const lookY = h > 80 ? -1 : h < 14 && Math.abs(dx) < g.cw * 0.7 ? 1 : 0;
  const pose = a.view().pose;
  if (pose === "walk" || pose === "crouch" || pose === "stretch") { a.set({ lookY, look: 0, turn: null }); return; }
  const turn = Math.abs(dx) < g.cw * 0.2 ? 0 : clamp(Math.round((dx / (g.cw * 0.8)) * 2) / 2, -1, 1);
  a.set({ turn, look: turn === 0 ? 0 : (Math.sign(turn) as -1 | 1), lookY });
}

export async function hop(a: Actor) {
  a.set({ hop: false }); await a.wait(30);
  a.set({ hop: true }); a.sound("paw"); await a.wait(480);
  a.set({ hop: false });
}

export async function slowBlink(a: Actor) {
  a.set({ turn: 0, look: 0, lookY: 0, pupils: "slit" }); await a.wait(200);
  a.set({ eyes: "half" }); await a.wait(450);
  a.set({ eyes: "closed" }); await a.wait(r(700, 1000));
  a.set({ eyes: "half" }); await a.wait(350);
  a.set({ eyes: "open" });
}

export async function groom(a: Actor, ms = 1600) {
  await a.goTo("sit");
  a.set({ groom: true, turn: null, look: 0 }); await a.wait(ms);
  a.set({ groom: false });
}

/* ------------------------------------------------------------------ */
/* Laser pointer                                                       */
/* ------------------------------------------------------------------ */

function laser(c: PlayCtx) {
  const st = STYLE[c.catId];
  let chased = 0; // ms spent chasing this session
  let lostAt = 0;
  return async (a: Actor) => {
    a.set({ ears: "forward", pupils: "wide", tail: "flick", eyes: "open" });
    for (;;) {
      if (c.toy().kind !== "laser") return;
      const dot = c.toy().dot;
      const g = geo(a, c);
      if (!dot.on) {
        // Where did it go? Check under the paws, look around, then wait for it.
        if (lostAt === 0) {
          lostAt = Date.now();
          if (a.view().pose === "walk") a.snap("crouch");
          a.set({ wiggle: false, lookY: 1, pawUp: a.view().pose === "sit" }); await a.wait(500);
          a.set({ pawUp: false });
          await a.goTo("sit");
          a.set({ turn: -1, look: -1, lookY: 0 }); await a.wait(r(400, 700));
          a.set({ turn: 1, look: 1 }); await a.wait(r(400, 700));
          a.set({ turn: 0, look: 0, tilt: 12, pupils: "round" }); await a.wait(600);
          a.set({ tilt: 0 });
        } else {
          a.set({ pupils: Date.now() - lostAt > 6000 ? "slit" : "round" });
          await a.wait(300);
        }
        continue;
      }
      lostAt = 0;
      a.set({ pupils: "wide", ears: "forward" });
      const tired = chased / 1000 > st.stamina;
      const dist = Math.abs(dot.x - g.center);
      if (tired) {
        // Lies down and follows the dot with its eyes; swats only if it comes right up close.
        if (a.view().pose !== "lie") { await a.goTo("sit"); await a.goTo("lie"); c.say(`${c.name} is a bit puffed out. Still watching, though.`); }
        lookToward(a, c, dot.x, 0);
        a.set({ tail: dist < g.cw * 0.4 ? "thump" : "flick" });
        await a.wait(250);
        if (dist > g.cw * 1.6) chased = Math.max(0, chased - 1500); // rested a little
        continue;
      }
      if (dist > g.cw * 0.5) {
        if (a.view().pose === "sit" && Math.random() < st.lazy) {
          // Just watching for a moment, head following.
          lookToward(a, c, dot.x, 0); await a.wait(r(400, 900));
          continue;
        }
        const t0 = Date.now();
        await goTo(a, c, dot.x, { speed: st.run, keepWalking: true, maxStep: 0.3 });
        chased += Date.now() - t0;
        continue;
      }
      if (dot.y > 40) {
        // Up the wall: sit tall, follow it, leap for it if it's low enough.
        if (a.view().pose !== "sit") a.snap("sit");
        lookToward(a, c, dot.x, dot.y);
        if (dot.y < 170 && Math.random() < (c.catId === "orange" ? 0.12 : 0.4)) { a.set({ pawUp: true }); await hop(a); a.set({ pawUp: false }); chased += 700; }
        else if (c.catId !== "orange" && Math.random() < 0.15) { a.set({ mouth: "chatter" }); a.sound("chatter"); await a.wait(700); a.set({ mouth: "normal" }); }
        await a.wait(r(250, 450));
        continue;
      }
      // Close: crouch, wiggle, pounce.
      a.snap("crouch");
      a.set({ wiggle: true, lookY: 1, tail: "flick" });
      await a.wait(r(st.crouch[0], st.crouch[1]) * 0.6);
      a.set({ wiggle: false });
      const now = c.toy().dot;
      if (!now.on) continue;
      if (Math.abs(now.x - geo(a, c).paw) > g.cw * 0.6) continue; // it moved off: chase again
      await hop(a);
      chased += 900;
      if (c.toy().dot.on && Math.abs(c.toy().dot.x - geo(a, c).paw) < 36) {
        // Got it! Paws down... and peek underneath. Nothing there.
        a.set({ lookY: 1 }); await a.wait(500);
        a.snap("sit");
        a.set({ pawUp: true, lookY: 1 }); await a.wait(450);
        a.set({ pawUp: false, tilt: 10, pupils: "round" }); await a.wait(450);
        a.set({ tilt: 0, lookY: 0 });
      }
    }
  };
}

/* ------------------------------------------------------------------ */
/* Feather wand                                                        */
/* ------------------------------------------------------------------ */

function feather(c: PlayCtx) {
  const st = STYLE[c.catId];
  let swats = 0;
  return async (a: Actor) => {
    a.set({ ears: "forward", pupils: "round", eyes: "open" });
    for (;;) {
      if (c.toy().kind !== "feather") return;
      const f = c.toy().feather;
      const g = geo(a, c);
      const dist = Math.abs(f.x - g.center);
      if (f.caught) { await a.wait(200); continue; }
      if (dist > g.cw * 0.6) {
        if (f.y > 150 || Math.random() < st.lazy) {
          // Too far up or too far off: sit and watch it sway.
          if (a.view().pose !== "sit") await a.goTo("sit");
          lookToward(a, c, f.x, f.y);
          a.set({ tail: "flick", pupils: "round" }); await a.wait(r(300, 600));
          continue;
        }
        await goTo(a, c, f.x, { speed: f.y < 30 ? st.run * 0.8 : 1.4, keepWalking: true, maxStep: 0.25 });
        continue;
      }
      if (f.y < 26) {
        // On the floor: stalk and pounce.
        a.snap("crouch");
        a.set({ wiggle: true, lookY: 1, pupils: "wide" }); await a.wait(r(st.crouch[0], st.crouch[1]) * 0.5);
        a.set({ wiggle: false });
        const n = c.toy().feather;
        if (Math.abs(n.x - geo(a, c).paw) > g.cw * 0.6 || n.y > 40) continue;
        await hop(a);
        if (Math.random() < 0.55) {
          c.pinFeather(1400);
          a.set({ lookY: 1, knead: true, tail: "lash", ears: "forward" }); await a.wait(1100);
          a.set({ knead: false, tail: "flick" });
          a.snap("sit");
          if (Math.random() < 0.5) a.sound("chirp");
        }
        continue;
      }
      // In the air near the cat: sit up, follow it, swat, sometimes jump.
      if (a.view().pose !== "sit") a.snap("sit");
      lookToward(a, c, f.x, f.y);
      a.set({ pupils: "wide", tail: "flick" });
      if (f.y < 110 && Math.random() < 0.7) {
        a.set({ pawTap: false }); await a.wait(20);
        a.set({ pawTap: true }); a.sound("paw"); await a.wait(360); a.set({ pawTap: false });
        swats++;
        if (swats % 3 === 0 && f.y < 70 && Math.random() < 0.5) {
          c.pinFeather(900);
          a.set({ pawUp: true, lookY: 1 }); await a.wait(700); a.set({ pawUp: false });
        }
      } else if (f.y < 170 && Math.random() < (c.catId === "orange" ? 0.15 : 0.45)) {
        a.set({ pawUp: true }); await hop(a); a.set({ pawUp: false });
      }
      await a.wait(r(250, 500));
    }
  };
}

/* ------------------------------------------------------------------ */
/* Ball of yarn                                                        */
/* ------------------------------------------------------------------ */

function yarn(c: PlayCtx) {
  const st = STYLE[c.catId];
  let bored = 0;
  return async (a: Actor) => {
    a.set({ ears: "forward", pupils: "round", eyes: "open" });
    for (;;) {
      if (c.toy().kind !== "yarn") return;
      const b = c.toy().ball;
      const g = geo(a, c);
      const moving = Math.abs(b.vx) > 30 || b.y > 2;
      if (!moving && bored > (c.catId === "white" ? 9 : 4)) {
        // Had its fun: sits by the ball, washes, keeps half an eye on it.
        if (a.view().pose !== "sit") await a.goTo("sit");
        lookToward(a, c, b.x, 0);
        if (Math.random() < 0.3) await groom(a, 1400);
        await a.wait(600);
        continue;
      }
      if (moving) bored = 0;
      if (Math.abs(b.x - g.paw) > 26 || (a.facing() === 1 ? b.x < g.center : b.x > g.center)) {
        if (!moving && Math.random() < st.lazy) { lookToward(a, c, b.x, 0); await a.wait(500); continue; }
        await goTo(a, c, b.x, { speed: moving ? st.run : 1.3, keepWalking: true, maxStep: 0.3 });
        continue;
      }
      // Within reach: a swat, mostly forwards, sometimes back between the paws.
      if (a.view().pose === "walk") a.snap(Math.random() < 0.5 ? "crouch" : "sit");
      a.set({ lookY: 1, pupils: "wide" });
      a.set({ pawTap: false }); await a.wait(20);
      a.set({ pawTap: true });
      a.sound("paw");
      const dir = (Math.random() < 0.8 ? a.facing() : -a.facing()) as 1 | -1;
      c.bat(dir, c.catId === "white" ? r(380, 700) : c.catId === "orange" ? r(160, 360) : r(260, 520));
      await a.wait(340); a.set({ pawTap: false });
      bored++;
      await a.wait(r(150, 400));
    }
  };
}

/* ------------------------------------------------------------------ */
/* Treats                                                              */
/* ------------------------------------------------------------------ */

function treats(c: PlayCtx) {
  return async (a: Actor) => {
    const list = c.toy().treats.filter((t) => t.y <= 0.5);
    if (!list.length) { await a.wait(300); return; }
    const g = geo(a, c);
    const t = list.reduce((best, x) => (Math.abs(x.x - g.center) < Math.abs(best.x - g.center) ? x : best));
    a.set({ ears: "forward", pupils: "round", tail: "up" });
    if (c.catId === "white") a.sound("chirp");
    await goTo(a, c, t.x, { speed: c.catId === "white" ? 1.8 : c.catId === "orange" ? 1.1 : 1.3, part: 0.7 });
    if (!c.toy().treats.some((x) => x.id === t.id)) return;
    a.snap("crouch");
    a.set({ lookY: 1, tail: "idle" }); await a.wait(500); // a sniff
    if (c.full()) {
      a.snap("sit");
      a.face((-a.facing()) as 1 | -1);
      a.set({ ears: "neutral" });
      c.putTreatsBack();
      c.say(c.toy().kind === "cake" ? `${c.name} sniffs the slice and lies down: far too full of cake. Maybe later.` : `${c.name} sniffs it and turns away: full for now. The treat goes back in the jar.`);
      await groom(a, 1800);
      return;
    }
    if (!c.eat(t.id)) return;
    a.sound("crunch");
    for (let i = 0; i < 3; i++) { a.set({ nod: a.view().nod + 1 }); await a.wait(280); }
    a.snap("sit");
    a.set({ lookY: 0, mouth: "lick" }); await a.wait(800);
    a.set({ mouth: "normal" });
    if (c.catId === "black") { a.set({ glasses: a.view().glasses + 1 }); await a.wait(400); }
    await slowBlink(a);
    a.set({ purr: true, tail: c.catId === "orange" ? "thump" : "up" }); a.sound(c.catId === "white" ? "trill" : "purr");
    await a.wait(1400);
    a.set({ purr: false, tail: "idle" });
  };
}

/* ------------------------------------------------------------------ */
/* Cardboard box                                                       */
/* ------------------------------------------------------------------ */

function box(c: PlayCtx) {
  return async (a: Actor) => {
    const bx = c.toy().box;
    if (!bx.placed) { await a.wait(300); return; }
    const g = geo(a, c);
    if (bx.catIn && Math.abs(bx.x - g.center) > 10) {
      // The box moved without the cat: hop out first.
      c.sink(0); c.setInBox(false); await hop(a);
    }
    if (!c.toy().box.catIn) {
      a.set({ ears: "forward", pupils: "round", tail: "up" });
      await a.goTo("sit");
      lookToward(a, c, bx.x, 0); await a.wait(r(500, 900));
      await goTo(a, c, bx.x, { speed: c.catId === "white" ? 1.6 : 1, part: 0.5 });
      if (!c.toy().box.placed) return;
      a.snap("sit");
      a.set({ lookY: 1, peer: true }); await a.wait(700); // inspects it
      a.set({ peer: false, lookY: 0 });
      a.set({ hop: false }); await a.wait(20);
      a.set({ hop: true }); a.sound("paw");
      c.setInBox(true); c.sink(14);
      await a.wait(500); a.set({ hop: false, tail: "idle" });
      if (c.catId !== "orange") a.sound("trill");
      c.say(`If it fits, ${c.name} sits.`);
      return;
    }
    // Settled in: peeks over the edge, blinks at you, sometimes naps.
    const roll = Math.random();
    if (roll < 0.3) {
      c.sink(40); a.set({ ears: "forward", pupils: "wide", lookY: -1 }); await a.wait(r(900, 1600));
      c.sink(14); a.set({ lookY: 0, pupils: "round" }); await a.wait(600);
    } else if (roll < 0.5) {
      await slowBlink(a);
    } else if (roll < 0.65 && c.catId !== "white") {
      await a.goTo("curl"); c.sink(30); a.set({ eyes: "closed" });
      await a.wait(r(5000, 9000));
      a.set({ eyes: "half" }); await a.goTo("sit"); c.sink(14); a.set({ eyes: "open" });
    } else {
      a.set({ turn: Math.random() < 0.5 ? -1 : 1, ears: "forward" }); await a.wait(r(700, 1200));
      a.set({ turn: null, ears: "neutral" }); await a.wait(r(800, 1500));
    }
  };
}

/** Tapping the box while the cat is in it: it ducks, then pops back up. */
export async function peekaboo(a: Actor, c: PlayCtx) {
  if (!c.toy().box.catIn) return;
  if (a.view().pose !== "sit") a.snap("sit");
  c.sink(80); a.set({ ears: "back" }); await a.wait(r(700, 1300));
  c.sink(6); a.set({ ears: "forward", eyes: "wide", pupils: "wide", turn: 0 }); a.sound("chirp"); await a.wait(700);
  a.set({ eyes: "open", pupils: "round" }); c.sink(14);
}

/* ------------------------------------------------------------------ */
/* Catnip mouse                                                        */
/* ------------------------------------------------------------------ */

function mouse(c: PlayCtx) {
  let mellow = false;
  return async (a: Actor) => {
    const m = c.toy().mouse;
    if (!m.placed || m.y > 0.5) { await a.wait(300); return; }
    if (mellow) {
      // Catnip has done its thing: blissed out, eyes half closed.
      if (a.view().pose !== "lie") { await a.goTo("lie"); }
      a.set({ eyes: "half", purr: Math.random() < 0.3 }); await a.wait(r(2500, 4500));
      a.set({ purr: false });
      if (c.nipReady()) mellow = false;
      return;
    }
    a.set({ ears: "forward", pupils: "round" });
    await goTo(a, c, m.x, { speed: 1.4, part: 0.7 });
    if (!c.toy().mouse.placed) return;
    a.snap("crouch");
    a.set({ lookY: 1, peer: true }); await a.wait(1200); // a long sniff
    a.set({ peer: false });
    if (!c.nipReady()) {
      // Catnip doesn't work again straight away: one bat and it loses interest.
      a.set({ pawTap: true }); a.sound("paw"); c.nudgeMouse(a.facing() * 40); await a.wait(350); a.set({ pawTap: false });
      c.say(`The catnip hasn't worn off yet, so ${c.name} isn't that bothered. Try again in a little while.`);
      await groom(a, 1500);
      await a.wait(r(4000, 7000));
      return;
    }
    c.usedNip();
    // Rubs its face on it, flops over, kneads and kicks...
    a.snap("sit");
    for (let i = 0; i < 3; i++) { a.set({ tilt: i % 2 ? -14 : 14, nod: a.view().nod + 1, eyes: "half" }); await a.wait(420); }
    a.set({ tilt: 0 });
    a.snap("sprawl");
    a.set({ knead: true, tail: "lash", eyes: "half", purr: true }); a.sound("purr"); await a.wait(r(1800, 2600));
    a.set({ knead: false, purr: false });
    a.snap("lie"); await a.wait(400);
    a.snap("sprawl"); a.set({ tail: "thump" }); await a.wait(900);
    // ...then the zoomies.
    a.set({ eyes: "wide", pupils: "wide", ears: "back", tail: "up" });
    const runs = c.catId === "orange" ? 1 : c.catId === "black" ? 2 : 3;
    for (let i = 0; i < runs; i++) {
      await a.walk(a.x() < 0.5 ? r(0.85, 1) : r(0, 0.15), { speed: STYLE[c.catId].run * 1.25, stopAt: 1 });
      await hop(a);
    }
    await goTo(a, c, c.toy().mouse.x, { speed: 2, part: 0.75, keepWalking: true });
    a.snap("crouch"); a.set({ pawTap: true }); a.sound("paw"); c.nudgeMouse(a.facing() * 70); await a.wait(350); a.set({ pawTap: false });
    a.set({ ears: "neutral", eyes: "open" });
    a.snap("lie");
    a.set({ eyes: "half", tail: "idle", pupils: "round" });
    c.say(`${c.name} is very relaxed now.`);
    mellow = true;
  };
}

/* ------------------------------------------------------------------ */
/* Hot chocolate                                                       */
/* ------------------------------------------------------------------ */

/** What Quill says, pour after pour (the first is the one that matters). */
export const QUILL_COCOA_LINES = [
  "You know chocolate kills us, right?",
  "Still chocolate. Still no.",
  "Are you trying to get rid of me?",
  "I'll have a treat instead, thanks.",
  "I'm telling Santa about this.",
];

/**
 * A mug of hot chocolate. Ink gives it careful, dignified licks; Marmalade
 * devours the lot; Quill knows better, and says so.
 */
function cocoa(c: PlayCtx) {
  let refusals = 0;
  return async (a: Actor) => {
    const m = c.toy().cocoa;
    if (!m.placed || m.seen) { await a.wait(300); return; }
    c.cocoaSeen();
    a.set({ ears: "forward", pupils: "round", tail: "up", effect: "alert" });
    await a.goTo("sit");
    lookToward(a, c, m.x, 0); await a.wait(c.catId === "orange" ? 500 : 800);
    a.set({ effect: null });

    if (c.catId === "white") {
      // Trots over keen as anything, sniffs... and stops dead.
      a.sound("chirp");
      await goTo(a, c, m.x, { speed: 1.8, part: 0.7 });
      a.snap("crouch");
      a.set({ lookY: 1, peer: true }); await a.wait(700);
      a.set({ peer: false, eyes: "wide", pupils: "wide", ears: "back", tail: "idle", effect: "alert" }); await a.wait(700);
      a.set({ effect: null });
      a.snap("sit");
      a.set({ pawTap: true }); a.sound("paw"); c.nudgeCocoa(a.facing() * 46); await a.wait(380); a.set({ pawTap: false });
      // Turns to you, unimpressed.
      a.set({ turn: 0, look: 0, lookY: 0, eyes: "half", pupils: "slit", ears: "neutral" }); await a.wait(500);
      const line = QUILL_COCOA_LINES[Math.min(refusals, QUILL_COCOA_LINES.length - 1)];
      refusals++;
      c.speak(line);
      c.say(`${c.name} won't touch it. Fair enough: real chocolate is poisonous to cats.`);
      a.set({ tilt: 10 }); await a.wait(1600); a.set({ tilt: 0 }); await a.wait(1400);
      a.set({ eyes: "open" });
      await lookAwayIdle(a);
      return;
    }

    if (c.catId === "black") {
      // Approaches with suspicion, sniffs at length, then licks — very small, very careful licks.
      await goTo(a, c, m.x, { speed: 1, part: 0.72 });
      a.snap("crouch");
      a.set({ lookY: 1, peer: true, effect: "huh" }); await a.wait(1200);
      a.set({ peer: false, effect: null }); await a.wait(300);
      for (let i = 0; i < 3; i++) {
        a.set({ mouth: "lick", nod: a.view().nod + 1 }); c.sip(0.07); await a.wait(520);
        a.set({ mouth: "normal" }); await a.wait(i === 1 ? 900 : 420);
        if (i === 1) { a.set({ lookY: 0, look: 0, turn: 0, eyes: "wide" }); await a.wait(700); a.set({ lookY: 1, eyes: "open" }); await a.wait(300); } // did you see that?
      }
      a.snap("sit");
      a.set({ lookY: 0, turn: 0, look: 0, blush: true, effect: "sparkle" }); await a.wait(1200);
      a.set({ effect: null, mouth: "lick" }); await a.wait(500); a.set({ mouth: "normal" });
      a.set({ glasses: a.view().glasses + 1 }); await a.wait(500);
      c.say(`${c.name} gives the hot chocolate a careful lick. Then another. Very dignified.`);
      await slowBlink(a);
      a.set({ blush: false });
      return;
    }

    // Marmalade: hurries (for Marmalade) over and devours the whole thing.
    a.sound("trill");
    await goTo(a, c, m.x, { speed: 1.3, part: 0.7 });
    a.snap("crouch");
    a.set({ lookY: 1, effect: "hearts", tail: "thump" }); await a.wait(500);
    a.set({ effect: null });
    for (let i = 0; i < 8; i++) {
      a.set({ nod: a.view().nod + 1, mouth: i % 2 ? "lick" : "normal" }); a.sound("crunch"); c.sip(0.13); await a.wait(r(260, 360));
    }
    c.sip(1);
    a.set({ mouth: "normal", stuffed: true, jiggle: a.view().jiggle + 1 }); await a.wait(600);
    a.snap("sit");
    a.set({ lookY: 0, mouth: "lick" }); await a.wait(700); a.set({ mouth: "normal", jiggle: a.view().jiggle + 1 }); await a.wait(500);
    c.say(`${c.name} drank the whole mug. Every drop. Tap the floor to pour another.`);
    a.snap("sprawl");
    a.set({ eyes: "closed", effect: "zzz", purr: true, tail: "idle" }); a.sound("purr"); await a.wait(r(4000, 6000));
    a.set({ effect: null, purr: false, eyes: "half" }); await a.wait(1200);
    a.set({ stuffed: false, jiggle: a.view().jiggle + 1 });
  };
}

/** Looks off to one side for a moment, as if the whole thing never happened. */
export async function lookAwayIdle(a: Actor) {
  const s = Math.random() < 0.5 ? -1 : 1;
  a.set({ turn: s, look: s as -1 | 1 }); await a.wait(r(900, 1400));
  a.set({ turn: null, look: 0 });
}

/* ------------------------------------------------------------------ */

export function toyScript(kind: ToyId, c: PlayCtx): (a: Actor) => Promise<void> {
  switch (kind) {
    case "laser": return laser(c);
    case "feather": return feather(c);
    case "yarn": return yarn(c);
    case "treats": case "cake": return treats(c);
    case "box": return box(c);
    case "mouse": return mouse(c);
    case "cocoa": return cocoa(c);
    default: return isItem(kind) ? itemScript(kind, c) : async (a) => { await a.wait(300); };
  }
}

/** Whether a toy needs the cat's attention right now (otherwise it goes about its day). */
export function toyWantsCat(t: ToyState): boolean {
  switch (t.kind) {
    case "laser": case "feather": case "yarn": return true;
    case "treats": case "cake": return t.treats.some((x) => x.y <= 0.5);
    case "box": return t.box.placed;
    case "mouse": return t.mouse.placed;
    case "cocoa": return t.cocoa.placed && !t.cocoa.seen;
    default: return isItem(t.kind) && t.item.placed && !t.item.seen;
  }
}

/** Toy put away: the cat comes down from play mode. */
export async function settle(a: Actor) {
  a.set({ wiggle: false, pawUp: false, pawTap: false, knead: false, peer: false, pupils: "round", ears: "neutral", tail: "idle" });
  await a.goTo("sit");
  a.set({ turn: 0, look: 0 }); await a.wait(500);
  await groom(a, 1500);
  a.set({ pupils: "slit" });
}

/* ------------------------------------------------------------------ */
/* Without toys                                                        */
/* ------------------------------------------------------------------ */

/** "Pspsps": the cat comes over to see what you want (or doesn't, if it's Marmalade's choice). */
export async function call(a: Actor, c: PlayCtx) {
  a.twitch();
  await a.wait(r(200, 500));
  if (c.catId === "orange" && Math.random() < 0.45) {
    // An ear swivels toward you and the tail tip thumps once. That's an answer.
    a.set({ turn: 0, look: 0, tail: "thump" }); await a.wait(900);
    a.set({ tail: "idle" });
    c.say(`${c.name} heard you. ${c.name} is choosing not to get up.`);
    return;
  }
  a.set({ ears: "forward", turn: 0, look: 0, eyes: "open", pupils: "round" }); await a.wait(400);
  const center = c.roomW() / 2;
  await goTo(a, c, center, { speed: c.catId === "white" ? 2 : c.catId === "orange" ? 0.9 : 1.2, part: 0.5 });
  await a.goTo("sit");
  a.set({ turn: 0, look: 0, peer: true, tail: "up" });
  a.sound(c.catId === "white" ? "chirp" : "trill");
  a.set({ nod: a.view().nod + 1 });
  await a.wait(1000);
  a.set({ peer: false });
  if (c.catId === "black") { await slowBlink(a); }
  else if (c.catId === "white") { a.set({ tilt: 12 }); await a.wait(700); a.set({ tilt: 0 }); }
  a.set({ tail: "idle" });
}

/** You blink slowly at the cat; cats answer in kind when they trust someone. */
export async function blinkBack(a: Actor, c: PlayCtx) {
  if (a.view().eyes === "closed") { a.set({ eyes: "half" }); await a.wait(600); }
  a.set({ turn: 0, look: 0, lookY: 0, ears: "neutral" });
  await a.wait(r(700, 1200));
  if (c.catId === "white" && Math.random() < 0.4) {
    // Too excited for a slow one: a quick blink and a trill.
    a.set({ eyes: "blink" }); await a.wait(120); a.set({ eyes: "open" });
    a.sound("trill");
    return;
  }
  await slowBlink(a);
  if (c.catId === "orange") { a.set({ eyes: "half" }); await a.wait(1500); a.set({ eyes: "open" }); }
  else if (Math.random() < 0.5) { await a.wait(400); await slowBlink(a); }
  a.set({ purr: true }); a.sound("purr"); await a.wait(1200); a.set({ purr: false });
}
