import type { CatId } from "@/lib/state-types";
import type { ItemId } from "@/lib/toys";
import type { Actor } from "./personalities";
import { geo, goTo, groom, hop, lookAwayIdle, lookToward, slowBlink, type ItemState, type PlayCtx } from "./play";

/**
 * Floor items, and how each cat takes to each one. Ink is careful,
 * dignified and secretly delighted; Marmalade eats it, sits on it or
 * sleeps on it; Quill is thrilled by absolutely everything. Each placement
 * gets one reaction, and putting the item down again gets another (the
 * lines move on, so a second go isn't a rerun).
 */

type Get = () => ItemState;
type React = (a: Actor, c: PlayCtx, I: Get, n: number) => Promise<void>;

const r = (a: number, b: number) => a + Math.random() * (b - a);
/** The n-th line, sticking on the last. */
const nth = (lines: string[], n: number) => lines[Math.min(n, lines.length - 1)];

/** Spots it: ears up, a look, a beat to take it in. */
async function notice(a: Actor, c: PlayCtx, I: Get, ms = 700) {
  a.set({ ears: "forward", pupils: "round", effect: "alert" });
  await a.goTo("sit");
  lookToward(a, c, I().x, 0); await a.wait(ms);
  a.set({ effect: null });
}
const approach = (a: Actor, c: PlayCtx, I: Get, speed = 1, part = 0.74) => goTo(a, c, I().x, { speed, part });
/** Stand with the middle of the cat over the item (to sit or lie on it). */
const onTop = (a: Actor, c: PlayCtx, I: Get, speed = 1) => goTo(a, c, I().x, { speed, part: 0.5 });

async function sniff(a: Actor, ms = 900) {
  a.snap("crouch");
  a.set({ lookY: 1, peer: true }); await a.wait(ms);
  a.set({ peer: false });
}
async function bites(a: Actor, c: PlayCtx, k: number, each: number, ms: [number, number] = [300, 420]) {
  for (let i = 0; i < k; i++) {
    a.set({ nod: a.view().nod + 1, mouth: i % 2 ? "lick" : "normal" }); a.sound("crunch"); c.useItem(each);
    await a.wait(r(ms[0], ms[1]));
  }
  a.set({ mouth: "normal" });
}
async function laps(a: Actor, c: PlayCtx, k: number, each: number, ms = 420) {
  for (let i = 0; i < k; i++) {
    a.set({ mouth: "lick", nod: a.view().nod + 1 }); c.useItem(each); await a.wait(ms);
    a.set({ mouth: "normal" }); await a.wait(ms * 0.6);
  }
}
async function pat(a: Actor, c: PlayCtx, push = 0, sound: "paw" | "squeak" | "tap" = "paw") {
  a.set({ pawTap: true }); a.sound(sound); c.jiggleItem();
  if (push) c.moveItem(a.facing() * push);
  await a.wait(360); a.set({ pawTap: false }); await a.wait(160);
}
async function sleep(a: Actor, ms: number, pose: "curl" | "lie" | "sprawl" = "curl") {
  a.snap(pose);
  a.set({ eyes: "closed", effect: "zzz", purr: true, tail: "idle" }); a.sound("purr");
  await a.wait(ms);
  a.set({ effect: null, purr: false, eyes: "half" }); await a.wait(900);
  a.set({ eyes: "open" });
}
async function zoomies(a: Actor, c: PlayCtx, laps = 2) {
  const W = c.roomW();
  a.set({ effect: "zoom", ears: "back", tail: "up", pupils: "wide" });
  for (let i = 0; i < laps; i++) {
    await goTo(a, c, W * 0.92, { speed: 3, part: 0.9 });
    await goTo(a, c, W * 0.08, { speed: 3, part: 0.9 });
  }
  a.set({ effect: null, ears: "neutral" });
}
/** A wide-eyed jump straight up: the cucumber classic. */
async function startle(a: Actor) {
  a.set({ eyes: "wide", pupils: "wide", ears: "back", tail: "lash", effect: "alert" });
  a.sound("chatter");
  await hop(a);
  a.set({ effect: null });
}

/* ------------------------------------------------------------------ */

const ITEMS: Record<ItemId, Record<CatId, React>> = {
  cucumber: {
    black: async (a, c, I, n) => {
      // Doesn't see it at first. Then does.
      a.set({ turn: 1, look: 1 }); await a.wait(r(900, 1500));
      a.set({ turn: null, look: 0 });
      lookToward(a, c, I().x, 0); await a.wait(250);
      await startle(a);
      const g = geo(a, c);
      await goTo(a, c, g.center + (g.center < I().x ? -120 : 120), { speed: 2.2, part: 0.5 });
      await a.goTo("sit");
      lookToward(a, c, I().x, 0); a.set({ tail: "flick" }); await a.wait(1400);
      await approach(a, c, I, 0.7);
      await sniff(a, 1300);
      await pat(a, c, 40);
      a.snap("sit");
      a.set({ turn: 0, look: 0, lookY: 0, glasses: a.view().glasses + 1, ears: "neutral", pupils: "slit", tail: "idle" }); await a.wait(500);
      c.speak(nth(["I wasn't scared. I was surprised.", "Again? Really?", "I'm watching you."], n));
      c.say(`${c.name} jumped a foot in the air. The cucumber has been dealt with.`);
      await slowBlink(a);
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1400);
      a.set({ mouth: "yawn" }); await a.wait(900); a.set({ mouth: "normal" });
      await approach(a, c, I, 0.8);
      await sniff(a, 1500);
      a.set({ mouth: "lick" }); await a.wait(500); a.set({ mouth: "normal" });
      c.say(`${c.name} isn't afraid of vegetables. Or of anything that doesn't move. Nap time, next to the cucumber.`);
      await sleep(a, r(4000, 6000), "lie");
    },
    white: async (a, c, I, n) => {
      await notice(a, c, I, 400);
      await startle(a);
      a.set({ eyes: "open", pupils: "round", ears: "forward", tail: "up" }); await a.wait(300);
      a.set({ tilt: 14 }); await a.wait(700); a.set({ tilt: -10 }); await a.wait(600); a.set({ tilt: 0 });
      a.sound("chirp");
      await approach(a, c, I, 1.8);
      a.snap("sit");
      await pat(a, c); await pat(a, c);
      c.speak(nth(["Hello, green friend!", "You came back!", "Best friends forever."], n));
      a.set({ effect: "hearts" }); await a.wait(1400); a.set({ effect: null });
    },
  },

  duck: {
    black: async (a, c, I) => {
      await notice(a, c, I, 1100);
      await approach(a, c, I, 0.9);
      await sniff(a, 1100);
      a.snap("sit");
      await pat(a, c, 0, "squeak");
      a.set({ eyes: "wide", ears: "back" }); await a.wait(900);
      a.set({ eyes: "open", ears: "forward", lookY: 1 }); await a.wait(700);
      await pat(a, c, 0, "squeak"); await a.wait(400);
      await pat(a, c, 0, "squeak");
      a.set({ lookY: 0, turn: 0, look: 0, blush: true }); await a.wait(600);
      c.say(`${c.name} has decided the duck is acceptable. Please don't mention the squeaking.`);
      await slowBlink(a); a.set({ blush: false });
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1200);
      await onTop(a, c, I, 0.8);
      await a.goTo("sit");
      a.sound("squeak"); c.jiggleItem();
      a.set({ eyes: "wide" }); a.twitch("l"); await a.wait(700);
      a.set({ turn: -1, look: -1 }); await a.wait(800); a.set({ turn: 1, look: 1 }); await a.wait(800);
      a.set({ turn: 0, look: 0, eyes: "half" }); await a.wait(600);
      a.set({ jiggle: a.view().jiggle + 1 }); a.sound("squeak"); c.jiggleItem(); await a.wait(800);
      c.say(`${c.name} sat on the duck. It squeaked. ${c.name} is pretending that didn't happen.`);
      await a.wait(2400);
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 300);
      await approach(a, c, I, 2.6);
      a.snap("crouch"); a.set({ wiggle: true, pupils: "wide" }); await a.wait(r(300, 600));
      a.set({ wiggle: false }); await hop(a);
      for (let i = 0; i < 4; i++) { a.set({ mouth: "open" }); a.sound("squeak"); c.jiggleItem(); await a.wait(220); a.set({ mouth: "normal" }); await a.wait(160); }
      c.speak("SQUEAK!");
      a.set({ effect: "notes" });
      await pat(a, c, 140);
      await approach(a, c, I, 2.6);
      await pat(a, c, 0, "squeak");
      a.set({ effect: null });
      c.say(`${c.name} has never been happier.`);
    },
  },

  snowball: {
    black: async (a, c, I) => {
      await notice(a, c, I, 1000);
      await approach(a, c, I, 0.9);
      await sniff(a, 900);
      a.snap("sit");
      a.set({ pawUp: true }); await a.wait(700); c.jiggleItem();
      a.set({ pawUp: false, eyes: "wide", ears: "back" }); await a.wait(300);
      a.set({ shake: a.view().shake + 1 }); a.sound("shake"); await a.wait(700);
      c.speak("It's wet. Why is it wet?");
      a.set({ eyes: "open", ears: "neutral" });
      await groom(a, 1800);
      c.say(`${c.name} touched the snowball once. Never again.`);
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1200);
      await approach(a, c, I, 0.8);
      a.snap("crouch"); a.set({ lookY: 1 });
      await laps(a, c, 4, 0.16, 460);
      a.snap("sit");
      a.set({ eyes: "closed", ears: "back", effect: "sweat", lookY: 0, turn: 0, look: 0 }); await a.wait(1200);
      a.set({ shake: a.view().shake + 1 }); a.sound("shake"); await a.wait(600);
      a.set({ eyes: "open", ears: "neutral", effect: null });
      c.say(`${c.name} licked the snowball until it got smaller. Brain freeze.`);
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 300);
      await approach(a, c, I, 2.4, 0.66);
      a.snap("crouch"); a.set({ wiggle: true, pupils: "wide", tail: "lash" }); await a.wait(r(500, 900));
      a.set({ wiggle: false }); await hop(a);
      c.removeItem(); a.set({ effect: "puff" }); a.sound("whoosh"); await a.wait(700);
      a.snap("sit");
      a.set({ effect: null, turn: -1, look: -1 }); await a.wait(600); a.set({ turn: 1, look: 1 }); await a.wait(600);
      a.set({ turn: 0, look: 0, tilt: 12 });
      c.speak("Where did it go?!");
      c.say(`${c.name} pounced and the snowball burst. Tap the floor for another.`);
      await a.wait(1400); a.set({ tilt: 0 });
    },
  },

  gingerbread: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      await approach(a, c, I, 1);
      await sniff(a, 1200);
      a.set({ mouth: "lick", nod: a.view().nod + 1 }); a.sound("crunch"); c.useItem(0.12); await a.wait(700);
      a.set({ mouth: "normal" }); await a.wait(400);
      a.snap("sit");
      a.set({ lookY: 0, turn: 0, look: 0, blush: true, effect: "sparkle" }); await a.wait(1100);
      a.set({ effect: null, blush: false });
      c.say(`${c.name} removed exactly one button. Precisely.`);
      await slowBlink(a);
    },
    orange: async (a, c, I) => {
      a.sound("trill");
      await notice(a, c, I, 400);
      await approach(a, c, I, 1.3, 0.7);
      a.snap("crouch"); a.set({ lookY: 1, effect: "hearts" }); await a.wait(400); a.set({ effect: null });
      await bites(a, c, 6, 0.18);
      c.useItem(1);
      a.snap("sit");
      a.set({ lookY: 0, stuffed: true, jiggle: a.view().jiggle + 1, mouth: "lick" }); await a.wait(700); a.set({ mouth: "normal" });
      c.speak("Run, run, as fast as you can... nope.");
      c.say(`${c.name} ate the whole gingerbread man. Feet first.`);
      await a.wait(2400); a.set({ stuffed: false, jiggle: a.view().jiggle + 1 });
    },
    white: async (a, c, I, n) => {
      await notice(a, c, I, 500);
      await approach(a, c, I, 1.4, 0.68);
      a.snap("sit");
      a.set({ lookY: 1, ears: "back", eyes: "wide" }); await a.wait(1100);
      a.set({ tilt: 12 }); await a.wait(700); a.set({ tilt: 0 });
      await pat(a, c); c.tipItem(); a.sound("tap");
      a.set({ lookY: 0, turn: 0, look: 0, ears: "neutral", eyes: "open", tail: "up" }); await a.wait(400);
      c.speak(nth(["He was staring at me.", "This one was staring too.", "They're all staring."], n));
      c.say(`${c.name} knocked the gingerbread man over. Self-defence, apparently.`);
      await a.wait(1600);
    },
  },

  bauble: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      await approach(a, c, I, 1);
      a.snap("crouch"); a.set({ lookY: 1, peer: true }); await a.wait(800); a.set({ peer: false });
      for (let i = 0; i < 3; i++) {
        a.snap("sit");
        a.set({ pawTap: true }); a.sound("tap"); c.rollItem(a.facing() * 90); await a.wait(350); a.set({ pawTap: false });
        lookToward(a, c, I().x, 0); await a.wait(1100);
        await approach(a, c, I, 0.9);
      }
      a.snap("sit");
      c.say(`${c.name} bats the bauble gently, then follows it, then bats it again. Like a very careful pendulum.`);
      await slowBlink(a);
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1300);
      await approach(a, c, I, 0.8);
      a.snap("sit");
      a.set({ pawTap: true }); a.sound("tap"); c.rollItem(a.facing() * 340); await a.wait(400); a.set({ pawTap: false });
      lookToward(a, c, I().x, 0); await a.wait(1600);
      a.set({ turn: 0, look: 0 });
      c.say(`The bauble rolled away. That's further than ${c.name} is willing to go.`);
      await sleep(a, r(3500, 5000), "lie");
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 300);
      a.set({ tail: "up", pupils: "wide" });
      for (let i = 0; i < 4; i++) {
        await approach(a, c, I, 2.8);
        a.snap("sit");
        a.set({ pawTap: true }); a.sound("tap"); c.rollItem((a.chance(0.5) ? 1 : -1) * r(260, 420)); await a.wait(300); a.set({ pawTap: false });
        if (i === 1) c.speak("Again! Again!");
        await a.wait(500);
      }
      a.set({ effect: "zoom" }); await approach(a, c, I, 3); a.set({ effect: null });
      a.snap("sprawl"); a.set({ rock: true }); await a.wait(1600); a.set({ rock: false });
      c.say(`${c.name} would play with the bauble all day.`);
    },
  },

  snowglobe: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      await approach(a, c, I, 0.9, 0.62);
      a.snap("sit");
      await pat(a, c);
      a.set({ lookY: 1, peer: true, pupils: "round" }); await a.wait(900);
      a.set({ lookY: 0 }); await a.wait(1100); a.set({ lookY: 1 }); await a.wait(1400);
      a.set({ peer: false });
      c.say(`${c.name} watches every flake settle. Very calming.`);
      await slowBlink(a);
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1400);
      await approach(a, c, I, 0.8, 0.6);
      a.snap("lie");
      a.set({ lookY: 1, eyes: "half" }); await a.wait(1600);
      a.set({ eyes: "closed", effect: "dream", purr: true }); a.sound("purr"); await a.wait(r(4000, 5500));
      a.set({ effect: null, purr: false, eyes: "open" });
      c.say(`${c.name} dozed off watching the snow. Dreaming of a snowy fish market.`);
    },
    white: async (a, c, I, n) => {
      await notice(a, c, I, 300);
      await approach(a, c, I, 2.2, 0.64);
      a.snap("sit");
      for (let i = 0; i < 5; i++) await pat(a, c, 0, "tap");
      await hop(a);
      c.speak(nth(["It's snowing INSIDE!", "Make it snow again!", "I am the weather now."], n));
      a.set({ lookY: 1, peer: true }); await a.wait(1600); a.set({ peer: false, lookY: 0 });
    },
  },

  laptop: {
    black: async (a, c, I, n) => {
      await notice(a, c, I, 800);
      await approach(a, c, I, 1, 0.64);
      a.snap("sit");
      a.set({ lookY: 1, glasses: a.view().glasses + 1 }); await a.wait(700);
      for (let i = 0; i < 6; i++) { a.set({ pawTap: true }); if (i % 2 === 0) a.sound("keys"); c.jiggleItem(); await a.wait(220); a.set({ pawTap: false }); await a.wait(200); }
      a.set({ lookY: 0, turn: 0, look: 0 }); await a.wait(400);
      c.speak(nth(["I fixed your bug. You're welcome.", "Your tests pass now.", "I refactored everything. Don't look."], n));
      c.say(`${c.name} typed :wq and somehow it compiled.`);
      await slowBlink(a);
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1200);
      await onTop(a, c, I, 0.8);
      c.sink(-8);
      a.snap("lie"); a.sound("keys"); c.jiggleItem();
      a.set({ melt: true, eyes: "closed", purr: true, effect: "zzz" }); a.sound("purr");
      c.say(`${c.name} is lying on the keyboard. It's warm. The screen now says ffffffffffffffffffffff.`);
      await a.wait(r(5000, 7000));
      a.set({ melt: false, purr: false, effect: null, eyes: "half" }); await a.wait(900);
      c.sink(0);
    },
    white: async (a, c, I, n) => {
      await notice(a, c, I, 300);
      await approach(a, c, I, 2, 0.62);
      a.snap("sit");
      a.set({ effect: "notes", tail: "up" });
      for (let i = 0; i < 10; i++) { a.set({ pawTap: true }); a.sound(i % 3 === 0 ? "keys" : "tap"); c.jiggleItem(); await a.wait(130); a.set({ pawTap: false }); await a.wait(110); }
      a.set({ effect: null });
      c.speak(nth(["I pushed to main!", "I opened 47 tabs!", "I ordered you a laser pointer!"], n));
      c.say(`${c.name} pressed every key at once. The git history will never recover.`);
      await hop(a);
    },
  },

  glass: {
    black: async (a, c, I) => {
      await notice(a, c, I, 800);
      await approach(a, c, I, 0.9, 0.66);
      a.snap("sit");
      // Looks straight at you. Holds it. Then, slowly...
      a.set({ turn: 0, look: 0, lookY: 0, eyes: "half", pupils: "slit" }); await a.wait(1400);
      a.set({ pawUp: true }); await a.wait(1600);
      a.set({ pawUp: false, pawTap: true }); c.tipItem(); a.sound("splash"); await a.wait(400); a.set({ pawTap: false });
      a.set({ eyes: "open" }); await a.wait(600);
      c.say(`${c.name} kept eye contact the entire time.`);
      await groom(a, 1500);
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1100);
      await approach(a, c, I, 0.8, 0.7);
      a.snap("crouch"); a.set({ lookY: 1 });
      await laps(a, c, 6, 0.12);
      a.snap("sit"); a.set({ lookY: 0, mouth: "lick" }); await a.wait(600); a.set({ mouth: "normal" });
      c.say(`${c.name} drank from your glass. It's ${c.name}'s glass now.`);
      await a.wait(1600);
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 400);
      await approach(a, c, I, 1.8, 0.66);
      a.snap("sit");
      for (let i = 0; i < 3; i++) {
        a.set({ pawUp: true }); c.jiggleItem(); c.useItem(0.06); await a.wait(500);
        a.set({ pawUp: false, shake: a.view().shake + 1 }); await a.wait(400);
        a.set({ groom: true }); await a.wait(800); a.set({ groom: false }); await a.wait(200);
      }
      c.say(`${c.name} drinks by dipping a paw in and licking it. Not efficient. Very cute.`);
      a.set({ tilt: 10 }); await a.wait(1000); a.set({ tilt: 0 });
    },
  },

  mirror: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      await approach(a, c, I, 0.9, 0.6);
      a.snap("sit");
      a.set({ peer: true }); await a.wait(1000);
      a.set({ glasses: a.view().glasses + 1 }); await a.wait(700);
      a.set({ tilt: 8 }); await a.wait(600); a.set({ tilt: -8 }); await a.wait(600); a.set({ tilt: 0, peer: false });
      await slowBlink(a);
      c.say(`${c.name} approves of the cat in the mirror. Very distinguished.`);
      a.set({ blush: true }); await a.wait(1200); a.set({ blush: false });
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 900);
      await approach(a, c, I, 0.9, 0.6);
      a.snap("sit");
      a.set({ ears: "back", tail: "lash", pupils: "wide", eyes: "wide" }); await a.wait(900);
      a.set({ mouth: "open" }); await a.wait(700); a.set({ mouth: "normal" });
      a.set({ jiggle: a.view().jiggle + 1 }); await a.wait(800);
      c.speak("That cat is also very large. Respect.");
      a.set({ ears: "neutral", tail: "idle", pupils: "slit", eyes: "half" });
      await sleep(a, r(3000, 4500), "lie");
    },
    white: async (a, c, I, n) => {
      await notice(a, c, I, 300);
      await approach(a, c, I, 2, 0.6);
      a.snap("sit");
      a.sound("chirp");
      a.set({ wave: a.view().wave + 1 }); await a.wait(900);
      a.set({ tilt: 14 }); await a.wait(600); a.set({ tilt: 0 });
      a.set({ wave: a.view().wave + 1 }); await a.wait(900);
      c.speak(nth(["There's a cat in here and it's SO cute!", "She's back! Hi!", "We're going to be best friends."], n));
      a.set({ effect: "hearts" }); await a.wait(1400); a.set({ effect: null });
    },
  },

  fish: {
    black: async (a, c, I) => {
      await notice(a, c, I, 700);
      await approach(a, c, I, 1.1, 0.72);
      await sniff(a, 1000);
      await bites(a, c, 4, 0.25, [600, 800]);
      a.snap("sit");
      a.set({ lookY: 0, mouth: "lick", blush: true }); await a.wait(800); a.set({ mouth: "normal" });
      c.say(`${c.name} ate the fish in tidy bites, head first. Not a scale wasted.`);
      await slowBlink(a); a.set({ blush: false });
      await groom(a, 1400);
    },
    orange: async (a, c, I) => {
      a.sound("meow");
      await notice(a, c, I, 300);
      await approach(a, c, I, 1.5, 0.7);
      a.snap("crouch"); a.set({ lookY: 1, effect: "hearts", tail: "thump" }); await a.wait(300); a.set({ effect: null });
      await bites(a, c, 4, 0.26, [200, 280]);
      c.useItem(1);
      a.snap("sit"); a.set({ lookY: 0, stuffed: true, jiggle: a.view().jiggle + 1 }); await a.wait(700);
      c.speak("Is there another one?");
      await sleep(a, r(3500, 5000), "sprawl");
      a.set({ stuffed: false, jiggle: a.view().jiggle + 1 });
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 300);
      await approach(a, c, I, 2.4);
      a.snap("sit");
      await pat(a, c, 50); await approach(a, c, I, 2); a.snap("sit"); await pat(a, c, -40);
      a.snap("crouch"); a.set({ wiggle: true }); await a.wait(500); a.set({ wiggle: false }); await hop(a);
      await bites(a, c, 4, 0.26, [220, 300]);
      c.useItem(1);
      a.snap("sit"); a.set({ effect: "hearts", lookY: 0 }); await a.wait(1400); a.set({ effect: null });
      c.say(`${c.name} had to catch it first. Then it was gone in seconds.`);
    },
  },

  blanket: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      await onTop(a, c, I, 0.9);
      await a.goTo("sit");
      a.set({ knead: true }); await a.wait(1800); a.set({ knead: false });
      a.snap("lie");
      await slowBlink(a);
      a.set({ eyes: "closed", purr: true }); a.sound("purr");
      c.say(`${c.name} has claimed the warm blanket. Quietly. Completely.`);
      await a.wait(r(4500, 6000));
      a.set({ purr: false, eyes: "open" });
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1000);
      await onTop(a, c, I, 0.9);
      a.snap("lie");
      a.set({ melt: true, eyes: "closed", purr: true }); a.sound("purr");
      await a.wait(1600);
      a.set({ effect: "zzz" }); a.sound("snore");
      c.say(`${c.name} has melted into the blanket. This may take a while.`);
      await a.wait(r(6000, 8000));
      a.set({ melt: false, purr: false, effect: null, eyes: "half" }); await a.wait(800);
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 300);
      await onTop(a, c, I, 2);
      await a.goTo("sit");
      a.set({ knead: true, purr: true, effect: "hearts" }); a.sound("purr"); await a.wait(3200);
      a.set({ knead: false, effect: null });
      a.face(a.facing() === 1 ? -1 : 1); await a.wait(400); a.face(a.facing() === 1 ? -1 : 1); await a.wait(400);
      await sleep(a, r(2500, 3500), "curl");
      a.set({ purr: false });
      c.say(`${c.name} kneaded, turned round twice, and napped for exactly three seconds.`);
      await hop(a);
    },
  },

  banana: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      await approach(a, c, I, 1, 0.6);
      await sniff(a, 1200);
      a.set({ eyes: "half", pupils: "wide" }); await a.wait(600);
      a.snap("sprawl"); a.set({ rock: true, blush: true }); await a.wait(2600); a.set({ rock: false });
      a.snap("sit");
      a.set({ shy: true }); await a.wait(1400);
      c.speak("You didn't see that.");
      a.set({ shy: false, blush: false, eyes: "open", pupils: "slit" });
      c.say(`${c.name} would like you to forget the last five seconds.`);
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 900);
      await onTop(a, c, I, 0.9);
      a.snap("sprawl");
      a.set({ knead: true, purr: true, effect: "hearts" }); a.sound("purr"); await a.wait(2000);
      a.set({ knead: false, rock: true, effect: null }); await a.wait(1800); a.set({ rock: false });
      c.say(`${c.name} is hugging the banana. Do not take the banana.`);
      await sleep(a, r(4000, 5500), "sprawl");
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 200);
      await approach(a, c, I, 2.6, 0.6);
      await sniff(a, 500);
      c.speak("BANANA!!");
      await zoomies(a, c, 2);
      a.set({ chase: true }); await a.wait(1600); a.set({ chase: false });
      await approach(a, c, I, 2.6);
      a.snap("sprawl"); a.set({ rock: true }); c.jiggleItem(); await a.wait(1600); a.set({ rock: false, pupils: "round", tail: "idle" });
      c.say(`Catnip: ${c.name} went completely bananas.`);
    },
  },

  milk: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      await approach(a, c, I, 1, 0.7);
      await sniff(a, 1200);
      a.snap("sit");
      a.set({ lookY: 0, turn: 0, look: 0, glasses: a.view().glasses + 1 }); await a.wait(600);
      c.speak("Most adult cats are lactose intolerant. I'll pass.");
      await pat(a, c, 50);
      c.say(`${c.name} is right: milk upsets most cats' tummies. Water is better.`);
      await lookAwayIdle(a);
    },
    orange: async (a, c, I) => {
      a.sound("trill");
      await notice(a, c, I, 500);
      await approach(a, c, I, 1.2, 0.72);
      a.snap("crouch"); a.set({ lookY: 1 });
      await laps(a, c, 7, 0.15, 360);
      a.snap("sit");
      a.set({ lookY: 0, stuffed: true, mouth: "lick" }); await a.wait(800); a.set({ mouth: "normal" });
      a.set({ effect: "sweat", ears: "droop", eyes: "half" }); await a.wait(1200);
      c.speak("...my tummy.");
      c.say(`${c.name} drank all of it anyway. Milk upsets most cats' tummies, so maybe water next time.`);
      await a.wait(1600); a.set({ effect: null, ears: "neutral", stuffed: false, eyes: "open" });
    },
    white: async (a, c, I) => {
      await notice(a, c, I, 300);
      await approach(a, c, I, 1.8, 0.72);
      a.snap("crouch"); a.set({ lookY: 1 });
      await laps(a, c, 2, 0.1, 300);
      a.set({ eyes: "wide", ears: "back", mouth: "blep" }); await a.wait(900);
      a.snap("sit");
      a.set({ lookY: 0, turn: 0, look: 0, mouth: "normal", tilt: 12 });
      c.speak("Wait. Am I allowed this?");
      await a.wait(1400); a.set({ tilt: 0, eyes: "open", ears: "neutral" });
      await pat(a, c, -40);
      c.say(`${c.name} had second thoughts. Good instinct: most cats can't digest milk.`);
    },
  },

  vacuum: {
    black: async (a, c, I) => {
      await notice(a, c, I, 900);
      a.set({ effect: "huh", tail: "flick" });
      // Follows at a careful distance, never too close.
      for (let i = 0; i < 4; i++) {
        const v = I();
        await goTo(a, c, v.x - Math.sign(v.vx || 1) * 110, { speed: 1.1, part: 0.74 });
        await a.goTo("sit"); lookToward(a, c, I().x, 0); await a.wait(r(500, 900));
      }
      a.set({ effect: null, tail: "lash" });
      c.speak("It's been following me.");
      c.say(`${c.name} is keeping an eye on the robot. From a safe distance.`);
      await a.wait(1600); a.set({ tail: "idle" });
    },
    orange: async (a, c, I) => {
      await notice(a, c, I, 1200);
      const g = geo(a, c);
      a.snap("lie");
      // Right in its path, and not moving for anyone.
      c.blockItem(g.center);
      a.set({ eyes: "half" });
      c.say(`The robot keeps bumping into ${c.name}. ${c.name} will not be moving.`);
      for (let i = 0; i < 6; i++) { await a.wait(r(1100, 1600)); a.twitch(i % 2 ? "l" : "r"); }
      a.set({ eyes: "closed", effect: "zzz" }); await a.wait(2500);
      a.set({ effect: null, eyes: "open" });
      c.blockItem(null);
    },
    white: async (a, c, I, n) => {
      await notice(a, c, I, 200);
      c.speak(nth(["Race you!", "Rematch!", "I'm faster this time!"], n));
      a.set({ tail: "up", pupils: "wide", effect: "zoom" });
      for (let i = 0; i < 5; i++) {
        await goTo(a, c, I().x, { speed: 2.8, part: 0.6, maxStep: 0.5 });
        if (i % 2) { a.snap("crouch"); a.set({ wiggle: true }); await a.wait(300); a.set({ wiggle: false }); await hop(a); }
      }
      a.set({ effect: null });
      await a.goTo("sit");
      c.say(`${c.name} chased the robot all round the room. The robot doesn't know it was a race.`);
    },
  },
};

export function itemScript(id: ItemId, c: PlayCtx): (a: Actor) => Promise<void> {
  let n = 0;
  return async (a) => {
    const it = c.toy().item;
    if (!it.placed || it.seen || it.id !== id) { await a.wait(300); return; }
    c.itemSeen();
    await ITEMS[id][c.catId](a, c, () => c.toy().item, n++);
    a.set({ ears: "neutral", pupils: "slit", tail: "idle", effect: null, peer: false, pawUp: false, pawTap: false, wiggle: false, knead: false, rock: false, melt: false, chase: false, shy: false, blush: false, tilt: 0 });
  };
}

/** Every item has a reaction for every cat (for tests). */
export const ITEM_REACTIONS = ITEMS;
