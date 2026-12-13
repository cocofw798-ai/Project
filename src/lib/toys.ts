import { LESSONS } from "@/content";
import { lessonStops } from "./path";
import type { AppState } from "./state-types";

/**
 * Toys for your companion. They unlock as you finish stops on your trail
 * (reading a lesson, its practice, its checkpoint, a review), so playing is
 * something studying earns. Nothing here is ever taken away again.
 */
/** Things you put down on the floor; each cat reacts to each one in its own way (see items.ts). */
export const ITEM_IDS = ["cucumber", "duck", "snowball", "gingerbread", "bauble", "snowglobe", "laptop", "glass", "mirror", "fish", "blanket", "banana", "milk", "vacuum"] as const;
export type ItemId = (typeof ITEM_IDS)[number];
export const isItem = (id: string | null | undefined): id is ItemId => !!id && (ITEM_IDS as readonly string[]).includes(id);

export type ToyId = "treats" | "cocoa" | "feather" | "yarn" | "laser" | "box" | "mouse" | "cake" | ItemId;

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

const ALL_TOYS: Toy[] = [
  { id: "treats", name: "Treats", unlockAt: 0, blurb: "One for every stop or focus session you finish.", howTo: "Tap the floor to drop a treat there." },
  { id: "cocoa", name: "Hot chocolate", unlockAt: 0, blurb: "A steaming mug with marshmallows. Every cat has an opinion.", howTo: "Tap the floor to pour a fresh mug there." },
  { id: "feather", name: "Feather wand", unlockAt: 2, blurb: "A feather on a string. Hard to resist.", howTo: "Drag the feather around. Low and slow makes a cat stalk; up high makes it jump." },
  { id: "yarn", name: "Ball of yarn", unlockAt: 5, blurb: "Rolls, bounces, gets batted under things.", howTo: "Flick the ball to roll it. Your cat will bat it back." },
  { id: "laser", name: "Laser pointer", unlockAt: 10, blurb: "The red dot. Nobody has ever caught it.", howTo: "Touch and drag along the floor. Lift your finger to switch it off.", howToMouse: "Move the pointer along the floor. Move it out of the room to switch it off." },
  { id: "box", name: "Cardboard box", unlockAt: 16, blurb: "If it fits, it sits.", howTo: "Tap the floor to put the box down. Tap the box once your cat is in it." },
  { id: "mouse", name: "Catnip mouse", unlockAt: 24, blurb: "Stuffed with catnip. Expect silliness.", howTo: "Tap the floor to toss the mouse. Catnip wears off for a while after." },
  // Floor items: each of the three cats has its own idea about every one of them.
  { id: "cucumber", name: "Cucumber", unlockAt: 0, blurb: "The internet's favourite way to startle a cat.", howTo: "Tap the floor to sneak the cucumber in somewhere." },
  { id: "duck", name: "Rubber duck", unlockAt: 0, blurb: "Yellow, smiling, and it squeaks.", howTo: "Tap the floor to put it down somewhere new." },
  { id: "snowball", name: "Snowball", unlockAt: 0, blurb: "Brought in from outside. Cold. Wet. Fascinating.", howTo: "Tap the floor to roll a fresh snowball there." },
  { id: "gingerbread", name: "Gingerbread man", unlockAt: 0, blurb: "Three buttons and a smile. He won't last.", howTo: "Tap the floor to put down a fresh one." },
  { id: "bauble", name: "Bauble", unlockAt: 0, blurb: "Fell off the tree. Rolls beautifully.", howTo: "Tap the floor to put it down somewhere new." },
  { id: "snowglobe", name: "Snow globe", unlockAt: 0, blurb: "A tiny snowy village inside. Shake it.", howTo: "Tap the floor to put it down somewhere new." },
  { id: "laptop", name: "Laptop", unlockAt: 0, blurb: "Warm, with buttons. Cats have always known what it's for.", howTo: "Tap the floor to put it down somewhere new." },
  { id: "glass", name: "Glass of water", unlockAt: 3, blurb: "Full to the brim. What could go wrong?", howTo: "Tap the floor to put down a fresh glass." },
  { id: "mirror", name: "Mirror", unlockAt: 6, blurb: "There's another cat in here.", howTo: "Tap the floor to put it down somewhere new." },
  { id: "fish", name: "Fish", unlockAt: 9, blurb: "A whole fresh sardine. A big occasion.", howTo: "Tap the floor to put down another fish." },
  { id: "blanket", name: "Heated blanket", unlockAt: 13, blurb: "Soft, warm, and nobody else gets to use it now.", howTo: "Tap the floor to put it down somewhere new." },
  { id: "banana", name: "Catnip banana", unlockAt: 18, blurb: "A kicker toy stuffed with catnip. Hug, kick, repeat.", howTo: "Tap the floor to put it down somewhere new." },
  { id: "milk", name: "Saucer of milk", unlockAt: 21, blurb: "The classic. Not actually a great idea for cats.", howTo: "Tap the floor to pour a fresh saucer." },
  { id: "vacuum", name: "Robot vacuum", unlockAt: 28, blurb: "It hums around the room by itself. Friend or foe?", howTo: "Tap the floor to set it off from there." },
];
/** In the order they unlock (the sort is stable, so ties keep the order above). */
export const TOYS: Toy[] = [...ALL_TOYS].sort((a, b) => a.unlockAt - b.unlockAt);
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
