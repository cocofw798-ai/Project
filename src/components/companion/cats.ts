import type { CatId } from "@/lib/state-types";
import type { Build, Ears, Pose } from "./CatSvg";

export type CatPalette = {
  fur: string;
  /** Fur where the light falls: the top of the back and head. */
  hi: string;
  /** Far-side limbs and shadowed fur. */
  shade: string;
  /** A fine edge around each shape (a rim light on the black cat). */
  edge: string;
  /** Chest, belly and muzzle fur, if lighter than the rest. */
  light: string | null;
  /** Tabby markings. */
  stripes: string | null;
  eye: string;
  /** Left eye, when the two differ (odd-eyed cats). */
  eyeL?: string;
  pupil: string;
  /** The dark rim around the eyes and the line of the mouth. */
  lid: string;
  innerEar: string;
  tuft: string;
  nose: string;
  bridge: string | null;
  muzzle: string | null;
  whisker: string;
  whiskerDot: string;
  paw: string | null;
  tailTip: string | null;
  mask: string | null;
};

export type CatDef = {
  id: CatId;
  label: string;
  defaultName: string;
  blurb: string;
  traits: string[];
  palette: CatPalette;
  /** Ink and the white cat are slim; Marmalade is a big, round cat. */
  build: Build;
  /** What the cat wears: Ink's wire glasses, Quill's lab coat. */
  wear: { glasses?: boolean; coat?: boolean };
  /** Base meow pitch in Hz: each cat sounds different. */
  voice: number;

  /* ---- Body language: what makes each cat recognisable even when still ---- */
  /** How the tail sits: wrapped neatly over the paws, flat on the floor, or held up. */
  sitTail: "wrap" | "floor" | "up";
  /** Where the cat settles when nothing is happening. */
  homePose: Pose;
  /** Where it settles in focus mode. */
  focusPose: Pose;
  restingEyes: "open" | "half";
  restingEars: Ears;
  /** Walking speed in px/s. */
  walkSpeed: number;
  /** Delay range between blinks (ms), how long a blink lasts, and the chance of a double blink. */
  blink: { every: [number, number]; ms: number; double: number };
  /** Delay range between idle behaviours (ms). */
  idleGap: [number, number];
  /** Delay range between small ear twitches (ms); null = rarely twitches. */
  earTwitch: [number, number] | null;
};

/**
 * Three original companions. Every cat is available to every learner and none
 * is tied to a discipline. Their behaviour scripts live in personalities.ts.
 */
export const CATS: CatDef[] = [
  {
    id: "black", label: "The black cat", defaultName: "Ink",
    blurb: "Watchful and composed, in round wire glasses. Sits with its tail wrapped over its paws, follows everything over the top of its lenses, and gives you a slow blink when you get something right.",
    traits: ["Watchful", "Composed", "Particular"],
    palette: {
      fur: "#2a2730", hi: "#4a4555", shade: "#16141b", edge: "#5d566b", light: null, stripes: null,
      eye: "#c8d550", pupil: "#0e0c11", lid: "#0e0c11", innerEar: "#5c4852", tuft: "#8c8496",
      nose: "#3e3239", bridge: null, muzzle: "#302c36", whisker: "#c4bfcc", whiskerDot: "#8c8496", paw: null, tailTip: null, mask: null,
    },
    build: "slim", voice: 560, wear: { glasses: true },
    sitTail: "wrap", homePose: "sit", focusPose: "lie", restingEyes: "open", restingEars: "neutral",
    walkSpeed: 44, blink: { every: [3800, 7500], ms: 200, double: 0 }, idleGap: [1600, 4000], earTwitch: [9000, 18000],
  },
  {
    id: "orange", label: "The orange tabby", defaultName: "Marmalade",
    blurb: "An enormous, extremely round orange tabby with a belly that swings and wobbles when it walks. Loafs, flops belly-up, kneads when it's happy and naps through most things, but will heave itself up for something worth celebrating.",
    traits: ["Relaxed", "Affectionate", "Mostly horizontal"],
    palette: {
      fur: "#e3903d", hi: "#f7bb6c", shade: "#b5631f", edge: "#a85c1c", light: "#f8dcb4", stripes: "#bd6820",
      eye: "#e6b032", pupil: "#1a1208", lid: "#3d2310", innerEar: "#eaa898", tuft: "#fbe6cc",
      nose: "#d98575", bridge: "#efb37a", muzzle: "#f8dcb4", whisker: "#fffaf0", whiskerDot: "#a0581c", paw: "#f8dcb4", tailTip: null, mask: null,
    },
    build: "chunky", voice: 470, wear: {},
    sitTail: "wrap", homePose: "lie", focusPose: "curl", restingEyes: "half", restingEars: "droop",
    walkSpeed: 26, blink: { every: [5000, 9500], ms: 320, double: 0 }, idleGap: [2600, 6000], earTwitch: [16000, 32000],
  },
  {
    id: "white", label: "The white cat", defaultName: "Quill",
    blurb: "Young, odd-eyed and endlessly curious, in a lab coat with pens in the pocket. Stalks moths, wiggles before it pounces, chatters at things it can't reach, and carries its tail high.",
    traits: ["Curious", "Playful", "Quick"],
    palette: {
      fur: "#f7f3ec", hi: "#ffffff", shade: "#d6cedf", edge: "#bdb3c6", light: null, stripes: null,
      eye: "#e4a83b", eyeL: "#6fb2e3", pupil: "#15121a", lid: "#4c4450", innerEar: "#efacb3", tuft: "#ffffff",
      nose: "#ec9fa8", bridge: null, muzzle: "#fbf8f3", whisker: "#bfb4a6", whiskerDot: "#c9bfb2", paw: null, tailTip: null, mask: null,
    },
    build: "slim", voice: 660, wear: { coat: true },
    sitTail: "wrap", homePose: "sit", focusPose: "sit", restingEyes: "open", restingEars: "forward",
    walkSpeed: 64, blink: { every: [1800, 4200], ms: 110, double: 0.35 }, idleGap: [900, 2400], earTwitch: [2500, 7000],
  },
];

export const CAT_BY_ID = Object.fromEntries(CATS.map((c) => [c.id, c])) as Record<CatId, CatDef>;

export function catName(id: CatId, names: Record<CatId, string>) {
  return names[id]?.trim() || CAT_BY_ID[id].defaultName;
}
