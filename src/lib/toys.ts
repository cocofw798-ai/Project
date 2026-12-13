import { LESSONS } from "@/content";
import { lessonStops } from "./path";
import type { AppState } from "./state-types";

/**
 * Toys for your companion. They unlock as you finish stops on your trail
 * (reading a lesson, its practice, its checkpoint, a review), so playing is
 * something studying earns. Nothing here is ever taken away again.
 */
export type ToyId = "treats" | "cocoa" | "feather" | "yarn" | "laser" | "box" | "mouse" | "cake";

export type Toy = {
  id: ToyId;
  name: string;
  /** Finished stops needed. */
  unlockAt: number;
  /** One line about the toy. */
  blurb: string;
  /** How to play, shown while it's out. */
  howTo: string;
  /** The same instruction for a mouse, where it differs from touch. */
  howToMouse?: string;
};

export const TOYS: Toy[] = [
  { id: "treats", name: "Treats", unlockAt: 0, blurb: "One for every stop or focus session you finish.", howTo: "Tap the floor to drop a treat there." },
  { id: "cocoa", name: "Hot chocolate", unlockAt: 0, blurb: "A steaming mug with marshmallows. Every cat has an opinion.", howTo: "Tap the floor to pour a fresh mug there." },
  { id: "feather", name: "Feather wand", unlockAt: 2, blurb: "A feather on a string. Hard to resist.", howTo: "Drag the feather around. Low and slow makes a cat stalk; up high makes it jump." },
  { id: "yarn", name: "Ball of yarn", unlockAt: 5, blurb: "Rolls, bounces, gets batted under things.", howTo: "Flick the ball to roll it. Your cat will bat it back." },
  { id: "laser", name: "Laser pointer", unlockAt: 10, blurb: "The red dot. Nobody has ever caught it.", howTo: "Touch and drag along the floor. Lift your finger to switch it off.", howToMouse: "Move the pointer along the floor. Move it out of the room to switch it off." },
  { id: "box", name: "Cardboard box", unlockAt: 16, blurb: "If it fits, it sits.", howTo: "Tap the floor to put the box down. Tap the box once your cat is in it." },
  { id: "mouse", name: "Catnip mouse", unlockAt: 24, blurb: "Stuffed with catnip. Expect silliness.", howTo: "Tap the floor to toss the mouse. Catnip wears off for a while after." },
];
/** Not earned by studying: a birthday present, unwrapped in the play room (on her device only). */
export const CAKE_TOY: Toy = { id: "cake", name: "Birthday cake", unlockAt: 0, blurb: "Every flavour at once. There's always more.", howTo: "Tap the floor to put down a slice. There's plenty." };
export const TOY_BY_ID = Object.fromEntries([...TOYS, CAKE_TOY].map((t) => [t.id, t])) as Record<ToyId, Toy>;

/** Treats you start with, before finishing anything. */
export const STARTER_TREATS = 3;

/** Stops finished across every lesson, plus review sessions: the same "done" the trail shows. */
export function stopsFinished(s: AppState): number {
  let n = Math.max(s.path.reviewsTotal ?? 0, s.path.reviews.length);
  for (const l of LESSONS) if (s.lessons[l.id]) n += lessonStops(s, l).filter((x) => x.done).length;
  return n;
}

export function unlockedToys(s: AppState, done = stopsFinished(s)): ToyId[] {
  return TOYS.filter((t) => done >= t.unlockAt).map((t) => t.id);
}

export function nextToy(s: AppState, done = stopsFinished(s)): { toy: Toy; remaining: number } | null {
  const t = TOYS.find((x) => done < x.unlockAt);
  return t ? { toy: t, remaining: t.unlockAt - done } : null;
}

export function treatsLeft(s: AppState, done = stopsFinished(s)): number {
  return Math.max(0, STARTER_TREATS + done + s.timer.done - s.play.treatsEaten);
}
