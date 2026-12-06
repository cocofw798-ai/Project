import type { CatId } from "@/lib/state-types";

export type CatPalette = {
  fur: string; furShade: string; outline: string; belly: string | null; muzzle: string | null;
  innerEar: string; eye: string; nose: string; whisker: string; stripes: string | null; blush: string;
};

export type Behavior = "look" | "tailFlick" | "stretch" | "yawn" | "lickPaw" | "adjustGlasses" | "inspect" | "lie" | "sleep" | "walk" | "sitStill";

export type CatDef = {
  id: CatId;
  label: string;
  defaultName: string;
  blurb: string;
  traits: string[];
  palette: CatPalette;
  accessory: "glasses" | "coat" | null;
  weights: Partial<Record<Behavior, number>>;
  /** Base meow pitch in Hz — each cat sounds slightly different. */
  voice: number;
};

/**
 * Three original companions. They are personal companions only: every cat is
 * available to every learner and none is tied to a discipline.
 */
export const CATS: CatDef[] = [
  {
    id: "black", label: "The black cat", defaultName: "Ink",
    blurb: "Observant and confident, with a fondness for a good stretch. Occasionally fusses with its glasses.",
    traits: ["Observant", "Calm", "A little perfectionistic"],
    palette: { fur: "#2f2b37", furShade: "#24212b", outline: "#6b6280", belly: null, muzzle: "#3d3847", innerEar: "#5c4a63", eye: "#86d65e", nose: "#c27a90", whisker: "#a89fbb", stripes: null, blush: "#c27a90" },
    accessory: "glasses",
    weights: { stretch: 4, adjustGlasses: 3, look: 3, walk: 2, tailFlick: 2, yawn: 1, lie: 1, sleep: 1, inspect: 1, sitStill: 2 },
    voice: 560,
  },
  {
    id: "orange", label: "The orange cat", defaultName: "Marmalade",
    blurb: "Relaxed, friendly and easily distracted. Extremely good at doing absolutely nothing.",
    traits: ["Relaxed", "Playful", "Slightly mischievous"],
    palette: { fur: "#eda04f", furShade: "#d6873a", outline: "#6e3d16", belly: "#fbe3c4", muzzle: "#fbe3c4", innerEar: "#f5bf9a", eye: "#5aa6e0", nose: "#e3828f", whisker: "#6e3d16", stripes: "#c96f22", blush: "#ef8f86" },
    accessory: null,
    weights: { lie: 3, sleep: 3, lickPaw: 3, yawn: 3, look: 1, walk: 1, stretch: 1, tailFlick: 1, sitStill: 2 },
    voice: 480,
  },
  {
    id: "white", label: "The white cat", defaultName: "Quill",
    blurb: "Curious and thoughtful, always inspecting something. Wears a small lab coat for reasons of its own.",
    traits: ["Curious", "Inquisitive", "Endearingly eccentric"],
    palette: { fur: "#f6f2ec", furShade: "#e2dbd0", outline: "#6a6070", belly: null, muzzle: "#ffffff", innerEar: "#f2b3c0", eye: "#e0a043", nose: "#ea95a7", whisker: "#8d8394", stripes: null, blush: "#f0a3b5" },
    accessory: "coat",
    weights: { inspect: 4, look: 3, walk: 2, stretch: 1, lie: 1, sleep: 1, yawn: 1, tailFlick: 1, sitStill: 2 },
    voice: 640,
  },
];

export const CAT_BY_ID = Object.fromEntries(CATS.map((c) => [c.id, c])) as Record<CatId, CatDef>;

export function catName(id: CatId, names: Record<CatId, string>) {
  return names[id]?.trim() || CAT_BY_ID[id].defaultName;
}
