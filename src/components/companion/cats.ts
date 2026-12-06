import type { CatId } from "@/lib/state-types";
import type { Build, Ears, Pose } from "./CatSvg";

export type CatPalette = {
  fur: string; furShade: string; outline: string; belly: string | null; muzzle: string | null;
  innerEar: string; eye: string; nose: string; whisker: string; stripes: string | null; blush: string;
};

export type CatDef = {
  id: CatId;
  label: string;
  defaultName: string;
  blurb: string;
  traits: string[];
  palette: CatPalette;
  accessory: "glasses" | "coat" | null;
  /** Body shape: Ink and Quill are slim; Marmalade is a big round cat. */
  build: Build;
  /** Base meow pitch in Hz — each cat sounds slightly different. */
  voice: number;

  /* ---- Body language: what makes each cat recognisable even when still ---- */
  /** How the tail sits: wrapped neatly over the paws, flat on the floor, or held up like a question mark. */
  sitTail: "wrap" | "floor" | "up";
  /** Where the cat settles when nothing is happening. */
  homePose: Pose;
  /** What it does in focus mode: read quietly, sleep, or take notes. */
  focusPose: Pose;
  restingEyes: "open" | "half";
  restingEars: Ears;
  /** Walking speed in px/s. */
  walkSpeed: number;
  /** Delay range between blinks (ms) and how long a blink lasts. */
  blink: { every: [number, number]; ms: number; double: number };
  /** Delay range between idle behaviours (ms). */
  idleGap: [number, number];
  /** Delay range between small ear twitches (ms); null = rarely twitches. */
  earTwitch: [number, number] | null;
};

/**
 * Three original companions. They are personal companions only: every cat is
 * available to every learner and none is tied to a discipline. Their behaviour
 * scripts live in personalities.ts.
 */
export const CATS: CatDef[] = [
  {
    id: "black", label: "The black cat", defaultName: "Ink",
    blurb: "Studious and observant. Reads over your shoulder, pushes its glasses up when thinking, and approves of good work with a small nod.",
    traits: ["Studious", "Observant", "A little particular"],
    palette: { fur: "#2d2a33", furShade: "#221f27", outline: "#6a6378", belly: null, muzzle: null, innerEar: "#6b5560", eye: "#a6d65a", nose: "#b9788a", whisker: "#a39cb0", stripes: null, blush: "#c27a90" },
    accessory: "glasses", build: "slim", voice: 560,
    sitTail: "wrap", homePose: "sit", focusPose: "sit", restingEyes: "open", restingEars: "neutral",
    walkSpeed: 44, blink: { every: [3800, 7500], ms: 200, double: 0 }, idleGap: [3500, 7500], earTwitch: [14000, 26000],
  },
  {
    id: "orange", label: "The orange cat", defaultName: "Marmalade",
    blurb: "Gloriously lazy. Flops over, sprawls, swats at dust and naps through most things — but will get up for something really worth celebrating.",
    traits: ["Relaxed", "Playful", "Mostly horizontal"],
    palette: { fur: "#f0a14e", furShade: "#dc8a3a", outline: "#a35f25", belly: "#fde5c6", muzzle: "#fde5c6", innerEar: "#f3b99a", eye: "#c7cf4a", nose: "#de8a8a", whisker: "#a35f25", stripes: "#d27a2e", blush: "#ef8f86" },
    accessory: null, build: "chunky", voice: 480,
    sitTail: "floor", homePose: "lie", focusPose: "curl", restingEyes: "half", restingEars: "droop",
    walkSpeed: 26, blink: { every: [5000, 9500], ms: 320, double: 0 }, idleGap: [5000, 11000], earTwitch: [20000, 40000],
  },
  {
    id: "white", label: "The white cat", defaultName: "Quill",
    blurb: "A curious scientist in a small lab coat. Inspects things through a magnifying glass, takes notes, and occasionally runs an experiment that goes *poof*.",
    traits: ["Curious", "Inquisitive", "Endearingly eccentric"],
    palette: { fur: "#fbf8f3", furShade: "#e9e2d7", outline: "#a99ea6", belly: null, muzzle: null, innerEar: "#f2b6c2", eye: "#e7a64a", nose: "#e993a6", whisker: "#b2a8b0", stripes: null, blush: "#f0a3b5" },
    accessory: "coat", build: "slim", voice: 640,
    sitTail: "up", homePose: "sit", focusPose: "sit", restingEyes: "open", restingEars: "forward",
    walkSpeed: 64, blink: { every: [1800, 4200], ms: 110, double: 0.35 }, idleGap: [2200, 5000], earTwitch: [2500, 7000],
  },
];

export const CAT_BY_ID = Object.fromEntries(CATS.map((c) => [c.id, c])) as Record<CatId, CatDef>;

export function catName(id: CatId, names: Record<CatId, string>) {
  return names[id]?.trim() || CAT_BY_ID[id].defaultName;
}
