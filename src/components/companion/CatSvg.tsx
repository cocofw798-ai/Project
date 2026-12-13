import { createContext, useContext, useId, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { hatDay, readPreviewFlag, subscribeClock } from "@/lib/birthday";
import { useFestive } from "@/components/festive/useFestive";
import { getLetter, subscribeLetter } from "@/lib/letter-lock";
import type { CatDef, CatPalette } from "./cats";
import { useTrueColour } from "@/components/common/TrueColour";

/**
 * The cats, drawn as cats: bodies in profile facing right, small heads, big
 * wide-set ears, almond eyes with slit pupils, whisker pads, and a tail built
 * from seven jointed segments so it can sway, curl, thump and flick.
 *
 * Sitting, loafing and sleeping cats turn their face toward you; walking,
 * stalking and stretching cats are seen fully side-on.
 */
export type Pose = "sit" | "lie" | "curl" | "stretch" | "walk" | "sprawl" | "crouch";
export type Eyes = "open" | "blink" | "half" | "closed" | "wide";
/** Pupil width: narrow in bright calm, round when interested, wide when about to pounce. */
export type Pupils = "slit" | "round" | "wide";
export type Mouth = "normal" | "yawn" | "lick" | "open" | "chatter" | "blep";
/** Something in the air the cat is watching: a dust mote or a moth. */
export type Effect = null | "mote" | "moth" | "zzz" | "hearts" | "alert" | "huh" | "sweat" | "sparkle" | "dream" | "notes" | "butterfly" | "butterfly-nose" | "cloud" | "bulb" | "puff" | "dust" | "zoom";
/** Something the cat is using: a book to read, a bowl, a box too small for it, yarn, a laser dot. */
export type Prop = null | "book" | "bowl" | "empty-bowl" | "box" | "yarn" | "laser" | "tea" | "notes" | "cushion" | "feather" | "mouse";
export type Ears = "neutral" | "forward" | "back" | "droop";
export type TailMood = "idle" | "thump" | "up" | "flick" | "lash";

export type CatView = {
  pose: Pose;
  eyes: Eyes;
  pupils: Pupils;
  look: -1 | 0 | 1;
  /** 1 = looking down (at a paw, the floor); -1 = looking up (a bird, a sound). */
  lookY: -1 | 0 | 1;
  /**
   * Which way the head points: 0 = straight at you, ±0.5 = a three-quarter
   * turn, ±1 = full profile (positive is screen right). null = the pose's
   * natural head: facing you when sitting or lying, side-on when walking.
   */
  turn: number | null;
  /** Leans in toward you for a closer look. */
  peer: boolean;
  /** Each increment plays one quick head shake (ears flapping). */
  shake: number;
  mouth: Mouth;
  tilt: number;
  /** A front paw raised: reaching, patting, testing something. */
  pawUp: boolean;
  /** A quick swat or pat. */
  pawTap: boolean;
  /** Licking a paw and washing the face. */
  groom: boolean;
  /** Treading with the front paws, as cats do when content. */
  knead: boolean;
  /** The hind-end wiggle before a pounce (only while crouching). */
  wiggle: boolean;
  effect: Effect;
  hop: boolean;
  purr: boolean;
  ears: Ears;
  /** Each change of `n` replays an ear twitch on `side`. */
  earTwitch: { side: "l" | "r"; n: number } | null;
  tail: TailMood;
  /** Each increment plays one small head dip (a greeting, a head bonk). */
  nod: number;
  /** Each increment nudges the glasses back up the nose (Ink only). */
  glasses: number;
  /** The glasses have slid down to the end of the nose (Ink). */
  slip: boolean;
  /** Hides its face behind a paw (Ink, when it's shy). */
  shy: boolean;
  /** Pink in the cheeks. */
  blush: boolean;
  /** Fades into the dark until only the eyes glow (Ink). */
  shadow: boolean;
  /** Each increment plays a small, awkward wave of a front paw. */
  wave: number;
  /** Each increment plays a trip over nothing in particular. */
  stumble: number;
  /** Each increment sets the belly wobbling (Marmalade). */
  jiggle: number;
  /** Rocking from side to side on its back: trying to get up, or rolling about in play. */
  rock: boolean;
  /** A loaf slowly melting into a puddle (Marmalade). */
  melt: boolean;
  /** Legs going without moving across the floor (chasing its tail). */
  trot: boolean;
  /** Spinning round after its own tail (Quill). */
  chase: boolean;
  /** The thing it's playing with or using, drawn with the cat. */
  prop: Prop;
  /** Each increment plays the prop's move: the book lowers, the yarn rolls, the bowl rattles, the box wobbles. */
  propBump: number;
  /** Just ate: the belly is rounder for a while. */
  stuffed: boolean;
};

export const DEFAULT_VIEW: CatView = {
  pose: "sit", eyes: "open", pupils: "slit", look: 0, lookY: 0, mouth: "normal", tilt: 0, pawUp: false, pawTap: false, groom: false, knead: false, wiggle: false,
  effect: null, hop: false, purr: false, ears: "neutral", earTwitch: null, tail: "idle", nod: 0, glasses: 0, turn: null, peer: false, shake: 0,
  slip: false, shy: false, blush: false, shadow: false, wave: 0, stumble: 0, jiggle: 0, rock: false, melt: false, trot: false, chase: false,
  prop: null, propBump: 0, stuffed: false,
};

export type Build = "slim" | "chunky";

/** Head centre and scale in the 200×170 drawing for each pose (used for touch zones and positioning). */
export const HEAD_POS: Record<Build, Record<Pose, [x: number, y: number, scale: number, rotate: number]>> = {
  slim: { sit: [112, 61, 1.5, 0], lie: [135, 98, 1.1, 0], curl: [124, 139, 0.98, 14], sprawl: [155, 127, 1.04, -24], stretch: [157, 123, 1.02, 6], walk: [151, 75, 1.08, 0], crouch: [155, 122, 1.05, 0] },
  chunky: { sit: [112, 63, 1.52, 0], lie: [141, 96, 1.14, 0], curl: [130, 135, 1.04, 14], sprawl: [163, 123, 1.1, -24], stretch: [161, 119, 1.08, 6], walk: [166, 85, 1.1, 0], crouch: [159, 118, 1.1, 0] },
};
export const HEAD_RADIUS: Record<Build, number> = { slim: 20, chunky: 23 };

/** Where each pose's body sits top to bottom, for its light-to-shadow shading. */
const BODY_Y: Record<Pose, [number, number]> = { sit: [62, 160], lie: [106, 160], curl: [114, 160], sprawl: [116, 160], stretch: [78, 152], walk: [82, 134], crouch: [114, 156] };

/** Gradient fills for this drawing (ids are unique per cat on the page). */
type Paints = { body: (pose: Pose) => string; head: string; headP: string; id: string };
const PaintContext = createContext<Paints>({ body: () => "currentColor", head: "currentColor", headP: "currentColor", id: "cat" });
const usePaint = () => useContext(PaintContext);

function PaintDefs({ id, p }: { id: string; p: CatPalette }) {
  const stops = (mid = 0.42) => [<stop key="a" offset="0" stopColor={p.hi} />, <stop key="b" offset={mid} stopColor={p.fur} />, <stop key="c" offset="1" stopColor={p.shade} />];
  return (
    <defs>
      {(Object.keys(BODY_Y) as Pose[]).map((pose) => (
        <linearGradient key={pose} id={`${id}-${pose}`} gradientUnits="userSpaceOnUse" x1={0} y1={BODY_Y[pose][0]} x2={0} y2={BODY_Y[pose][1]}>{stops()}</linearGradient>
      ))}
      <linearGradient id={`${id}-fsit`} gradientUnits="userSpaceOnUse" x1={0} y1={110} x2={0} y2={286}>{stops(0.4)}</linearGradient>
      <linearGradient id={`${id}-fleg`} gradientUnits="userSpaceOnUse" x1={0} y1={170} x2={0} y2={286}><stop offset="0" stopColor={p.fur} stopOpacity={0} /><stop offset="0.2" stopColor={p.fur} /><stop offset="1" stopColor={p.hi} /></linearGradient>
      <radialGradient id={`${id}-head`} gradientUnits="userSpaceOnUse" cx={-4} cy={-8} r={28}>{stops(0.5)}</radialGradient>
      <radialGradient id={`${id}-headp`} gradientUnits="userSpaceOnUse" cx={1} cy={-8} r={26}>{stops(0.5)}</radialGradient>
      <radialGradient id={`${id}-glow`} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={9}><stop offset="0" stopColor={p.eye} stopOpacity={0.55} /><stop offset="1" stopColor={p.eye} stopOpacity={0} /></radialGradient>
    </defs>
  );
}

/** Poses where the cat looks at you; the others are seen side-on. */
const FACING_YOU: Record<Pose, boolean> = { sit: true, lie: true, curl: true, sprawl: true, stretch: false, walk: false, crouch: false };

const EDGE_W = 0.75;
const edge = (p: CatPalette) => ({ stroke: p.edge, strokeWidth: EDGE_W, strokeLinejoin: "round" as const });

/** Mirror an absolute-coordinate path (M/L/C/Q/Z) left to right around x = 0. */
function mirror(d: string): string {
  return d.replace(/([MLCQ])([^MLCQZ]*)/g, (_, cmd: string, args: string) => {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    return cmd + " " + n.map((v, i) => (i % 2 === 0 ? -v : v)).join(" ") + " ";
  });
}

/* ================================================================ */
/*  Heads                                                            */
/* ================================================================ */

const FRONT = {
  // Skull with a cheek ruff that comes to a soft point on each side.
  skull: "M 0 -13.5 C 7 -13.5 12.4 -11 14.4 -6.6 C 15.8 -3.6 17.8 0.4 19.6 3 C 17.6 4.4 17 6.6 15 8.6 C 11.6 12.4 6 14.4 0 14.4 C -6 14.4 -11.6 12.4 -15 8.6 C -17 6.6 -17.6 4.4 -19.6 3 C -17.8 0.4 -15.8 -3.6 -14.4 -6.6 C -12.4 -11 -7 -13.5 0 -13.5 Z",
  ear: "M -15.6 -3.4 C -17.4 -10.4 -17.8 -19 -16.6 -26.4 C -16.3 -27.8 -15.2 -28.1 -14.4 -27.3 C -10.8 -23.2 -7.6 -17.8 -5.2 -12.4 Z",
  innerEar: "M -14.6 -8.2 C -15.6 -14 -15.6 -20 -15 -24.4 C -12.4 -21.2 -10.2 -17.4 -8.4 -13.4 Z",
  tufts: "M -9.4 -13.4 L -12.6 -18.2 M -11 -11.6 L -14.4 -15.8 M -12.6 -10 L -15 -13",
};

const PROFILE = {
  skull: "M -12.6 -3.6 C -12.8 -10.6 -6.4 -14.6 1.6 -14 C 7.6 -13.4 10.8 -9.6 12.8 -5.6 C 14.6 -2.4 17.6 -0.4 18.8 2 C 19.6 3.8 18.4 5.6 16.4 6.2 C 14.4 8.4 11 11 6 11.6 C 0 12.2 -8.6 11.2 -12.2 6.6 C -13.4 3.4 -12.6 0 -12.6 -3.6 Z",
  ear: "M -7.8 -10.6 C -8.4 -17.2 -6.6 -23 -3.8 -27.6 C -3.2 -28.6 -2 -28.4 -1.6 -27.4 C 0.6 -22.4 2.6 -17.4 4 -12.8 Z",
  innerEar: "M -5.8 -12.4 C -6 -17.4 -4.8 -21.8 -3.2 -25 C -1.6 -21.6 -0.2 -17.6 1 -13.6 Z",
  farEar: "M 1.6 -12.6 C 3.2 -17.6 5.4 -21.8 7.6 -24.4 C 8.2 -25.1 9 -24.8 8.9 -24 C 8.8 -20 8.4 -16 7.6 -12 Z",
};

function SideEye({ cx, cy, w, h, slant, color, v, cat }: { cx: number; cy: number; w: number; h: number; slant: number; color: string; v: CatView; cat: CatDef }) {
  // Inner corner (toward the nose) sits lower than the outer corner.
  const side = Math.sign(cx) || 1;
  const ix = cx - side * w, iy = cy + slant * 0.4, ox = cx + side * w, oy = cy - slant * 0.6;
  const almond = `M ${ix} ${iy} Q ${cx - side * w * 0.1} ${cy - h * 1.45} ${ox} ${oy} Q ${cx + side * w * 0.15} ${cy + h * 1.2} ${ix} ${iy} Z`;
  const lid = v.eyes === "closed" ? " is-closed" : v.eyes === "blink" ? " is-blink" : v.eyes === "half" ? " is-half" : v.eyes === "wide" ? " is-wide" : "";
  const pupil = v.pupils === "wide" ? 2.7 : v.pupils === "round" ? 1.6 : 0.62;
  const clip = "eye" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const p = cat.palette;
  return (
    <g className={`cat-eye${lid}`}>
      <clipPath id={clip}><path d={almond} /></clipPath>
      <path d={almond} fill={color} />
      <g clipPath={`url(#${clip})`}>
        {/* the iris is brighter round the pupil and darker at its rim, shadowed by the upper lid */}
        <ellipse cx={cx} cy={cy + h * 0.15} rx={w * 0.62} ry={h * 0.85} fill="#ffffff" opacity={0.22} />
        <path d={almond} fill="none" stroke={p.pupil} strokeWidth={h * 0.42} opacity={0.28} />
        <path d={`M ${ix} ${iy} Q ${cx - side * w * 0.1} ${cy - h * 1.45} ${ox} ${oy}`} fill="none" stroke={p.lid} strokeWidth={h * 0.7} opacity={0.32} />
        <g className="cat-pupil" style={{ transform: `translate(${v.look * w * 0.32}px, ${v.lookY * h * 0.35}px)` }}>
          <ellipse cx={cx} cy={cy - h * 0.05} rx={1} ry={h * 0.98} fill={p.pupil} className="cat-pupil-shape" style={{ transform: `scaleX(${pupil})` }} />
        </g>
      </g>
      <circle cx={cx + side * w * 0.3} cy={cy - h * 0.38} r={h * 0.27} fill="#fff" opacity={0.92} />
      <circle cx={cx - side * w * 0.28} cy={cy + h * 0.42} r={h * 0.12} fill="#fff" opacity={0.6} />
      <path d={almond} fill="none" stroke={p.lid} strokeWidth={0.9} strokeLinejoin="round" />
    </g>
  );
}

/** Shift one layer of the face sideways as the head turns (nearer features move further: parallax). */
const par = (x: number, extra = "") => ({ transform: `translateX(${x.toFixed(2)}px)${extra}` });

/*
 * The face is the design sheet's (style A): drawn in its 240-wide space around
 * the head's centre (120, 98) and brought down to head units here.
 */
const HK = 0.344;
const dz = (d: string) => d.replace(/(-?\d+(?:\.\d+)?)[\s,]+(-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${((+x - 120) * HK).toFixed(2)} ${((+y - 98) * HK).toFixed(2)}`);
const zx = (x: number) => (x - 120) * HK, zy = (y: number) => (y - 98) * HK;
const DFACE = {
  skull: dz("M 120 50 C 151 50 173 65 177 91 C 181 112 171 132 151 141 C 139 147 101 147 89 141 C 69 132 59 112 63 91 C 67 65 89 50 120 50 Z"),
  ruff: dz("M 66 100 L 55 112 L 64 114 L 56 126 L 70 125 L 66 136 L 82 133 L 80 120 Z"),
  ear: dz("M 69 86 C 64 62 66 41 74 26 C 78 20 83 21 87 25 C 96 36 104 48 111 57 Z"),
  innerEar: dz("M 77 77 C 74 60 76 45 81 35 C 88 43 96 52 102 60 Z"),
  earShade: dz("M 77 77 C 74 60 76 45 81 35 C 80 50 82 64 90 72 Z"),
  tufts: dz("M 80 66 C 82 58 84 52 86 48 M 84 66 C 87 59 90 54 92 52"),
  eye: dz("M 82 93 C 87 83 104 83 111 99 C 103 105 88 104 82 93 Z"),
  eyeTop: dz("M 82 93 C 87 83 104 83 111 99"),
  bib: dz("M 96 116 C 100 108 110 104 120 104 C 130 104 140 108 144 116 C 146 130 136 144 120 146 C 104 144 94 130 96 116 Z"),
  rim: dz("M 120 50 C 151 50 173 65 177 91 C 181 112 171 132 151 141"),
  brow: dz("M 110 66 C 114 80 116 92 120 104 C 124 92 126 80 130 66"),
  nose: dz("M 112.5 110 L 127.5 110 C 127.5 114.5 122.5 119 120 120 C 117.5 119 112.5 114.5 112.5 110 Z"),
  noseHi: dz("M 115 111.5 C 117 111 119 111.2 120 112"),
  mouth: dz("M 120 120 L 120 126 M 120 126 C 117 131 110 131 107 127 M 120 126 C 123 131 130 131 133 127"),
  whiskers: [dz("M 106 122 C 86 115 68 114 44 118"), dz("M 106 126 C 86 124 66 127 45 133"), dz("M 107 129 C 90 132 74 138 56 148")],
  browWhisker: dz("M 92 82 C 86 72 84 66 86 58"),
  stripes: [dz("M 112 56 C 114 66 116 72 120 76 C 124 72 126 66 128 56 C 124 60 116 60 112 56 Z"), dz("M 100 58 C 103 66 106 72 110 74 C 108 66 106 60 100 58 Z"), dz("M 64 104 C 72 104 80 106 86 110 C 78 111 70 110 64 104 Z"), dz("M 66 114 C 74 116 80 118 84 122 C 76 122 70 120 66 114 Z")],
  fur: [[78, 70], [90, 62], [70, 84]].map(([x, y]) => dz(`M ${x} ${y} Q ${x + 2} ${y - 5} ${x + 5} ${y - 7}`)).join(" "),
};
const EYE_X = zx(97), EYE_Y = zy(94), IRIS_R = 11.5 * HK;

/** A darker shade of a colour, for the rim of an iris. */
function darker(hex: string, t = 0.42) {
  const n = parseInt(hex.slice(1), 16);
  const c = (sh: number) => Math.round(((n >> sh) & 255) * (1 - t));
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, "0")}`;
}

/** One big almond eye: a glowing iris, a pupil that narrows and widens, two catchlights. */
function Eye({ side, color, v, cat }: { side: -1 | 1; color: string; v: CatView; cat: CatDef }) {
  const p = cat.palette;
  const d = side < 0 ? DFACE.eye : mirror(DFACE.eye);
  const top = side < 0 ? DFACE.eyeTop : mirror(DFACE.eyeTop);
  const cx = side * -EYE_X, cy = EYE_Y;
  const lid = v.eyes === "closed" ? " is-closed" : v.eyes === "blink" ? " is-blink" : v.eyes === "half" ? " is-half" : v.eyes === "wide" ? " is-wide" : "";
  const pupil = v.pupils === "wide" ? 2.3 : v.pupils === "round" ? 1.5 : 0.62;
  const uid = "eye" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <g className={`cat-eye${lid}`}>
      <clipPath id={uid}><path d={d} /></clipPath>
      <radialGradient id={uid + "g"} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={IRIS_R}>
        <stop offset="0" stopColor={color} stopOpacity={0.75} /><stop offset="0.45" stopColor={color} /><stop offset="1" stopColor={darker(color)} />
      </radialGradient>
      <path d={d} fill="#fffdf4" />
      <g clipPath={`url(#${uid})`}>
        <g className="cat-pupil" style={{ transform: `translate(${v.look * 1.5}px, ${v.lookY * 1.1}px)` }}>
          <circle cx={cx} cy={cy} r={IRIS_R} fill={`url(#${uid}g)`} />
          <ellipse cx={cx} cy={cy} rx={1.15} ry={9.5 * HK} fill={p.pupil} className="cat-pupil-shape" style={{ transform: `scaleX(${pupil})` }} />
        </g>
        <path d={top} fill="none" stroke={p.lid} strokeOpacity={0.35} strokeWidth={5 * HK} transform={`translate(0 ${-2 * HK})`} />
      </g>
      <circle cx={cx + 4 * HK} cy={cy - 4 * HK} r={2.6 * HK} fill="#fff" />
      <circle cx={cx - 3 * HK} cy={cy + 4 * HK} r={1.1 * HK} fill="#fff" opacity={0.7} />
      <path d={d} fill="none" stroke={p.lid} strokeWidth={2 * HK} strokeLinejoin="round" />
    </g>
  );
}

function Whiskers({ p, side, reach }: { p: CatPalette; side: 1 | -1; reach: number }) {
  return (
    <g className={`cat-whiskers cat-whiskers-${side > 0 ? "r" : "l"}`} stroke={p.whisker} strokeWidth={0.32} strokeLinecap="round" fill="none" opacity={0.9}>
      <g transform={`translate(${side * zx(106)} 0) scale(${reach} 1) translate(${-side * zx(106)} 0)`}>
        {DFACE.whiskers.map((w, i) => <path key={i} d={side < 0 ? w : mirror(w)} />)}
      </g>
      <path d={side < 0 ? DFACE.browWhisker : mirror(DFACE.browWhisker)} />
    </g>
  );
}

/* ---------------- What they wear ---------------- */

const WIRE = "#d8bf7c";

/** Ink's round wire glasses, seen from the front. */
function FrontGlasses({ v, wide }: { v: CatView; wide: number }) {
  const x = -zx(97) * wide, y = zy(95), r = 15.5 * HK;
  return (
    <g key={v.glasses} className={`cat-glasses${v.glasses ? " is-nudged" : ""}${v.slip ? " is-slipped" : ""}`} fill="none" stroke={WIRE} strokeWidth={2.1 * HK} strokeLinecap="round">
      <circle cx={-x} cy={y} r={r} fill="#ffffff" fillOpacity={0.06} />
      <circle cx={x} cy={y} r={r} fill="#ffffff" fillOpacity={0.06} />
      <path d={`M ${-x + r} ${y - 1} Q 0 ${y - 3.4} ${x - r} ${y - 1}`} />
      <path d={`M ${-x - r} ${y - 0.6} L ${-x - r - 5.2} ${y - 2.4} M ${x + r} ${y - 0.6} L ${x + r + 5.2} ${y - 2.4}`} />
      <path d={`M ${-x - 3} ${y - 3.8} Q ${-x - 1.4} ${y - 4.6} ${-x + 1} ${y - 4.6}`} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.5} />
    </g>
  );
}

/** The same glasses side-on: one lens, the arm running back to the ear. */
function ProfileGlasses({ v }: { v: CatView }) {
  return (
    <g key={v.glasses} className={`cat-glasses${v.glasses ? " is-nudged" : ""}${v.slip ? " is-slipped" : ""}`} fill="none" stroke={WIRE} strokeWidth={0.85} strokeLinecap="round">
      <ellipse cx={10} cy={-3.2} rx={3.6} ry={4.4} fill="#ffffff" fillOpacity={0.07} />
      <path d="M 6.4 -3.8 L -5 -5.4 M 13.6 -3.6 L 15.4 -3.2" />
    </g>
  );
}

const COAT = { fill: "#fdfeff", shade: "#e6ecf4", edge: "#8696ad", pen: ["#3557d6", "#e0662b"] };

/**
 * Quill's lab coat, laid over a body shape: everything inside `region` that is
 * also inside the body becomes coat, with a hem, an edge, and anything extra
 * (a pocket of pens, lapels, buttons) drawn on top.
 */
function Coat({ d, region: [x0, y0, x1, y1], hem, children }: { d: string; region: [number, number, number, number]; hem: "bottom" | "left"; children?: ReactNode }) {
  const id = "coat" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      <clipPath id={id + "r"}><rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={COAT.fill} />
        {hem === "bottom"
          ? <path d={`M ${x0} ${y1 - 3} L ${x1} ${y1 - 3}`} stroke={COAT.shade} strokeWidth={5} />
          : <path d={`M ${x0 + 3} ${y0} L ${x0 + 3} ${y1}`} stroke={COAT.shade} strokeWidth={5} />}
        {hem === "bottom"
          ? <path d={`M ${x0} ${y1} L ${x1} ${y1}`} stroke={COAT.edge} strokeWidth={EDGE_W * 1.2} />
          : <path d={`M ${x0} ${y0} L ${x0} ${y1}`} stroke={COAT.edge} strokeWidth={EDGE_W * 1.2} />}
        {children}
      </g>
      <path d={d} fill="none" stroke={COAT.edge} strokeWidth={EDGE_W} clipPath={`url(#${id}r)`} />
    </g>
  );
}

/** A breast pocket with two pens in it. */
function Pocket({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M -1.6 0 L -1.6 -6 M 1.4 0 L 1.4 -5" stroke={COAT.pen[0]} strokeWidth={1.6} strokeLinecap="round" />
      <path d="M 1.4 0 L 1.4 -5" stroke={COAT.pen[1]} strokeWidth={1.6} strokeLinecap="round" />
      <rect x={-5} y={-1.4} width={10} height={8} rx={1} fill={COAT.shade} stroke={COAT.edge} strokeWidth={0.7} />
    </g>
  );
}

function FrontMouth({ v, p }: { v: CatView; p: CatPalette }) {
  if (v.mouth === "yawn") {
    return (
      <g className="cat-yawn" transform="translate(0 1)">
        <path d="M -4.6 8.2 C -4.6 15.6 4.6 15.6 4.6 8.2 C 2.6 9.2 -2.6 9.2 -4.6 8.2 Z" fill="#4a1f28" stroke={p.lid} strokeWidth={0.7} />
        <path d="M -3 12.6 C -1.5 10.8 1.5 10.8 3 12.6 C 1.6 14.2 -1.6 14.2 -3 12.6 Z" fill="#e48a98" />
        <path d="M -3.6 8.6 L -3 10.6 L -2.4 8.7 Z M 3.6 8.6 L 3 10.6 L 2.4 8.7 Z" fill="#fbf8f2" />
      </g>
    );
  }
  if (v.mouth === "open" || v.mouth === "chatter") {
    return <path className={v.mouth === "chatter" ? "cat-chatter" : undefined} d="M -3 9.4 C -2.6 12.8 2.6 12.8 3 9.4 C 1 10 -1 10 -3 9.4 Z" fill="#4a1f28" stroke={p.lid} strokeWidth={0.6} />;
  }
  return (
    <g>
      <path d={DFACE.mouth} fill="none" stroke={p.lid} strokeWidth={1.6 * HK} strokeLinecap="round" />
      {v.mouth === "lick" && <path className="cat-tongue" d="M -1.4 10.2 C -1.4 13.6 1.4 13.6 1.4 10.2 Z" fill="#e48a98" />}
      {v.mouth === "blep" && <path d="M -1.3 10 C -1.5 12.4 -0.6 13.2 0 13.2 C 0.6 13.2 1.5 12.4 1.3 10 Z" fill="#e48a98" stroke="#c46a7a" strokeWidth={0.3} />}
    </g>
  );
}

/**
 * A face turned toward you. `yaw` (−0.5…0.5) turns it three-quarters to one
 * side: the muzzle swings furthest, the eyes less, the ears least, and the eye
 * on the far side narrows.
 */
function FrontHead({ cat, v, still, yaw = 0 }: { cat: CatDef; v: CatView; still?: boolean; yaw?: number }) {
  const p = cat.palette;
  const pt = usePaint();
  const fat = cat.build === "chunky";
  const wide = fat ? 1.12 : 1;
  const tw = v.earTwitch;
  const look = still ? 0 : v.look;
  const far = (side: -1 | 1) => (Math.sign(yaw) === side ? 1 - Math.abs(yaw) * 0.7 : 1);
  const ear = (side: "l" | "r") => {
    const f = side === "l" ? (d: string) => d : mirror;
    const twitch = tw?.side === side ? tw.n : undefined;
    return (
      <g className="cat-par" style={par(yaw * 2, ` scaleX(${far(side === "l" ? -1 : 1)})`)}>
        <g transform={`translate(${(side === "l" ? -1 : 1) * (wide - 1) * 16} 0)`}>
          <g key={twitch} className={`cat-ear cat-ear-${side}${twitch !== undefined ? " is-twitching" : ""}`}>
            <path d={f(DFACE.ear)} fill={pt.head} />
            <path d={f(DFACE.innerEar)} fill={p.innerEar} />
            <path d={f(DFACE.earShade)} fill={p.shade} opacity={0.3} />
            <path d={f(DFACE.tufts)} stroke={p.light ?? p.hi} strokeWidth={1.2 * HK} strokeLinecap="round" fill="none" opacity={0.9} />
          </g>
        </g>
      </g>
    );
  };
  const extras = useContext(ExtrasContext);
  const vv = still ? { ...v, look: 0 as const, lookY: 0 as const } : v;
  const ly = still ? 0 : v.lookY;
  return (
    <g className={`cat-head ears-${v.ears}`} style={{ transform: `rotate(${still ? 0 : v.tilt}deg) translate(${look * 1.4}px, ${ly * 1.6}px)` }}>
      <g key={v.nod} className={v.nod ? "cat-nod" : undefined}>
        {extras.costume === "reindeer" && <g className="cat-par" style={par(yaw * 3)}><FrontAntlers /></g>}
        {ear("l")}{ear("r")}
        <g transform={`scale(${wide} 1)`}>
          <path d={DFACE.ruff} fill={p.fur} /><path d={mirror(DFACE.ruff)} fill={p.fur} />
          <path d={DFACE.skull} fill={pt.head} />
          {/* a rim of light down one side of a dark cat; a darker blaze down the brow */}
          {p.light === null && cat.wear.glasses && <path d={DFACE.rim} fill="none" stroke={p.edge} strokeWidth={3 * HK} opacity={0.55} transform={`translate(${-1.5 * HK} ${1.5 * HK})`} />}
          {!cat.wear.coat && <path d={DFACE.brow} fill={p.shade} opacity={0.1} />}
          <path d={`${DFACE.fur} ${mirror(DFACE.fur)}`} fill="none" stroke={p.hi} strokeWidth={HK} strokeLinecap="round" opacity={0.4} />
        </g>
        {p.stripes && (
          <g className="cat-par" style={par(yaw * 4)} fill={p.stripes} opacity={0.85}>
            {DFACE.stripes.map((d, i) => <path key={i} d={d} transform={i > 1 ? `scale(${wide} 1)` : undefined} />)}
            {DFACE.stripes.slice(1).map((d, i) => <path key={`m${i}`} d={mirror(d)} transform={i > 0 ? `scale(${wide} 1)` : undefined} />)}
          </g>
        )}
        {p.light && <g className="cat-par" style={par(yaw * 8)}><path d={DFACE.bib} fill={p.light} transform={fat ? "scale(1.06 1)" : undefined} /></g>}
        {v.blush && (
          <g className="cat-par cat-blush" style={par(yaw * 8)} fill="#ff7d93">
            <ellipse cx={-11.4 * wide} cy={5.4} rx={3.8} ry={2.1} opacity={0.5} /><ellipse cx={11.4 * wide} cy={5.4} rx={3.8} ry={2.1} opacity={0.5} />
          </g>
        )}
        <g className="cat-par" style={par(yaw * 7)}>
          <g transform={fat ? `scale(${wide} 1)` : undefined}>
            <g className="cat-eye-turn" style={{ transform: `scaleX(${far(-1)})` }}>
              <Eye side={-1} color={p.eyeL ?? p.eye} v={vv} cat={cat} />
            </g>
            <g className="cat-eye-turn" style={{ transform: `scaleX(${far(1)})` }}>
              <Eye side={1} color={p.eye} v={vv} cat={cat} />
            </g>
          </g>
          {cat.wear.glasses && <FrontGlasses v={v} wide={wide} />}
        </g>
        <g className="cat-par" style={par(yaw * 10)}>
          {/* muzzle: two whisker pads and a small chin */}
          <g fill={p.paw ?? p.muzzle ?? p.fur} opacity={p.light ? 1 : 0.55}>
            <ellipse cx={zx(111)} cy={zy(124)} rx={10.5 * HK} ry={7.5 * HK} /><ellipse cx={zx(129)} cy={zy(124)} rx={10.5 * HK} ry={7.5 * HK} />
            <ellipse cx={0} cy={zy(136)} rx={9 * HK} ry={5 * HK} />
          </g>
          <g fill={p.shade} opacity={0.55}>{[[106, 121], [103, 125], [107, 127], [134, 121], [137, 125], [133, 127]].map(([x, y]) => <circle key={x * 1000 + y} cx={zx(x)} cy={zy(y)} r={0.32} />)}</g>
          <g className={v.effect || v.lookY ? "cat-sniff" : undefined}>
            <path d={DFACE.nose} fill={p.nose} />
            <path d={DFACE.noseHi} stroke="#fff" strokeOpacity={0.45} strokeWidth={1.4 * HK} fill="none" strokeLinecap="round" />
          </g>
          {extras.costume === "reindeer" && <RedNose cx={0} cy={zy(114)} r={3.1} />}
          <FrontMouth v={v} p={p} />
          {extras.costume === "santa" && <g transform={`scale(${wide} 1)`}><FrontBeard /></g>}
          {extras.costume === "reindeer" && <BellCollar y={zy(148)} w={13} />}
          {extras.costume === "elf" && <ElfCollar y={zy(147)} />}
          <Whiskers p={p} side={-1} reach={wide * (yaw < 0 ? 1 - Math.abs(yaw) * 0.6 : 1)} />
          <Whiskers p={p} side={1} reach={wide * (yaw > 0 ? 1 - Math.abs(yaw) * 0.6 : 1)} />
          {extras.envelope && <FrontEnvelope />}
        </g>
        {extras.hat && <g className="cat-par" style={par(yaw * 3)}><g transform="translate(0 -3)"><PartyHat /></g></g>}
        {(extras.santa || extras.costume === "santa") && !extras.hat && <g className="cat-par" style={par(yaw * 3)}><g transform="translate(0 -3)"><SantaHat /></g></g>}
        {extras.costume === "elf" && !extras.hat && <g className="cat-par" style={par(yaw * 3)}><g transform="translate(0 -3)"><ElfHat /></g></g>}
      </g>
    </g>
  );
}

/* ================================================================ */
/*  Things a cat can carry or wear for an occasion                   */
/* ================================================================ */

/**
 * Extras drawn on the head: an envelope held in the mouth, a party hat, a Santa hat,
 * or a whole Christmas costume (each cat has its own).
 */
export type Costume = "reindeer" | "santa" | "elf";
export type CatExtras = { envelope?: boolean; hat?: boolean; santa?: boolean; costume?: Costume };
/** Who dresses as what at Christmas: Ink the reindeer, Marmalade as Santa, Quill the elf. */
export const COSTUME: Record<string, Costume> = { black: "reindeer", orange: "santa", white: "elf" };
const ExtrasContext = createContext<CatExtras>({});

const PAPER = "#fbf4e6", PAPER_EDGE = "#b89d72", SEAL = "#d8384f";
const HAT = "#f0628f", HAT_EDGE = "#b8325c", HAT_STRIPE = "#ffd166", POMPOM = "#ffffff";

/** A small envelope held by its top edge in the teeth (front view, head coordinates). */
function FrontEnvelope() {
  return (
    <g className="cat-envelope" transform="rotate(-9 0 10) translate(0 9.6) scale(1.2) translate(0 -9.6)">
      <path d="M -9 9.6 L 9 9.6 L 9 21.4 L -9 21.4 Z" fill={PAPER} stroke={PAPER_EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M -9 9.6 L 0 16.4 L 9 9.6" fill="none" stroke={PAPER_EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M -9 21.4 L -2.6 15.4 M 9 21.4 L 2.6 15.4" fill="none" stroke={PAPER_EDGE} strokeWidth={0.45} opacity={0.7} />
      <path d="M 0 18.6 C -2.6 16.6 -3 14.6 -1.6 14 C -0.8 13.7 -0.2 14.2 0 14.8 C 0.2 14.2 0.8 13.7 1.6 14 C 3 14.6 2.6 16.6 0 18.6 Z" fill={SEAL} />
    </g>
  );
}
/** The same envelope side-on, hanging from the front of the muzzle. */
function ProfileEnvelope() {
  return (
    <g className="cat-envelope" transform="rotate(10 14 7) translate(12 6.6) scale(1.2) translate(-12 -6.6)">
      <path d="M 9.6 6.6 L 24.4 6.6 L 24.4 17.4 L 9.6 17.4 Z" fill={PAPER} stroke={PAPER_EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M 9.6 6.6 L 17 12.6 L 24.4 6.6" fill="none" stroke={PAPER_EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M 17 15.2 C 14.8 13.6 14.4 11.8 15.6 11.3 C 16.3 11 16.8 11.5 17 12 C 17.2 11.5 17.7 11 18.4 11.3 C 19.6 11.8 19.2 13.6 17 15.2 Z" fill={SEAL} />
    </g>
  );
}
/** A paper party hat between the ears. */
function PartyHat({ profile }: { profile?: boolean }) {
  return (
    <g className="cat-party-hat" transform={profile ? "translate(-1.5 0) rotate(-14 0 -13)" : "rotate(6 0 -13)"}>
      <path d="M -6.4 -12.2 L 0.6 -30 L 6.6 -12.6 C 2.6 -11.2 -2.4 -11 -6.4 -12.2 Z" fill={HAT} stroke={HAT_EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M -4.6 -16.8 C -1.4 -15.8 2 -16 5 -17.2 M -2.4 -22.4 C -0.6 -21.8 1.4 -22 3 -22.8" fill="none" stroke={HAT_STRIPE} strokeWidth={1.3} strokeLinecap="round" />
      <circle cx={0.6} cy={-30.4} r={2} fill={POMPOM} stroke={HAT_EDGE} strokeWidth={0.5} />
    </g>
  );
}

/** A red Santa hat with a white band, its tip flopping over to one side. */
const SANTA = "#d8343f", SANTA_EDGE = "#9e1f2a", FUR = "#fbf8f2", FUR_EDGE = "#d6cfc3";
function SantaHat({ profile }: { profile?: boolean }) {
  return (
    <g className="cat-santa-hat" transform={profile ? "translate(-1.5 0.5) rotate(-12 0 -13)" : "rotate(4 0 -13)"}>
      <path d="M -7 -13.2 C -6.4 -21 -1.6 -27.2 4.6 -27.8 C 9 -28.2 12.6 -25.6 13.4 -21.4 C 11 -23.2 8.4 -23.4 6.4 -22 C 7 -19 7.3 -16.2 7.5 -13.2 Z" fill={SANTA} stroke={SANTA_EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M -3 -22 C -1.6 -24.4 0.6 -25.8 3 -26.2" fill="none" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" opacity={0.35} />
      <rect x={-8.6} y={-15.2} width={17.2} height={4.6} rx={2.3} fill={FUR} stroke={FUR_EDGE} strokeWidth={0.5} />
      <circle cx={13.4} cy={-21} r={2.5} fill={FUR} stroke={FUR_EDGE} strokeWidth={0.5} />
    </g>
  );
}

/* ---------------- Christmas costumes ---------------- */

const ANTLER = "#9a6a43", ANTLER_HI = "#c99a6c", GOLD = "#f2c14e", GOLD_EDGE = "#a77d14";
const ELF = "#2f9e5b", ELF_EDGE = "#1b6a3b", RIBBON = "#d8343f";

/** One antler (the right one), as strokes: a beam sweeping up and out with three tines. */
const ANTLER_D = "M 5 -13.6 C 6 -21 9.4 -27 14.6 -34 M 7.2 -20.6 C 4.4 -23.4 3.4 -27 4 -30.6 M 10.6 -27 C 9.2 -30.4 9.6 -34.4 11.6 -37.4 M 12.6 -29.8 C 15.8 -29.6 18.6 -31 20.2 -34.4";
/** Ink's antlers, standing up behind the ears. */
function FrontAntlers() {
  return (
    <g className="cat-antlers" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`${ANTLER_D} ${mirror(ANTLER_D)}`} stroke={ANTLER} strokeWidth={2.4} />
      <path d={`${ANTLER_D} ${mirror(ANTLER_D)}`} stroke={ANTLER_HI} strokeWidth={0.8} transform="translate(-0.4 -0.3)" opacity={0.8} />
    </g>
  );
}
function ProfileAntlers() {
  const d = "M -3 -12 C -4.6 -19 -8 -25 -13 -31 M -4.8 -18.6 C -2.2 -21.4 -1.4 -25 -2 -28.4 M -8.4 -24.6 C -7.4 -28 -8 -31.6 -9.8 -34.4 M -10.4 -27.4 C -13.6 -27.2 -16.4 -28.6 -18 -31.6";
  return (
    <g className="cat-antlers" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={ANTLER} strokeWidth={2.2} /><path d={d} stroke={ANTLER_HI} strokeWidth={0.7} transform="translate(0.4 -0.3)" opacity={0.8} />
    </g>
  );
}
/** A shiny red nose that glows. */
function RedNose({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g className="cat-red-nose">
      <circle className="cat-nose-glow" cx={cx} cy={cy} r={r * 2} fill="#ff5a6a" opacity={0.28} />
      <circle cx={cx} cy={cy} r={r} fill="#e3263b" stroke="#a3121f" strokeWidth={0.4} />
      <circle cx={cx - r * 0.35} cy={cy - r * 0.38} r={r * 0.3} fill="#ffffff" opacity={0.85} />
    </g>
  );
}
/** A red ribbon round the neck with a little gold bell. */
function BellCollar({ y, w }: { y: number; w: number }) {
  return (
    <g className="cat-collar">
      <path d={`M ${-w} ${y - 3} Q 0 ${y + 2.6} ${w} ${y - 3}`} fill="none" stroke={RIBBON} strokeWidth={2.4} strokeLinecap="round" />
      <g className="cat-bell" style={{ transformOrigin: `0px ${y}px` }}>
        <circle cx={0} cy={y + 2.4} r={2.5} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.45} />
        <path d={`M -1.4 ${y + 2.9} L 1.4 ${y + 2.9}`} stroke={GOLD_EDGE} strokeWidth={0.5} strokeLinecap="round" />
        <circle cx={-0.8} cy={y + 1.6} r={0.6} fill="#fff" opacity={0.8} />
      </g>
    </g>
  );
}
/** Santa's fluffy white beard, under the muzzle (Marmalade). */
function FrontBeard() {
  const puffs: [number, number, number][] = [[-11, 12.2, 3.2], [-8.4, 15.6, 3.6], [-4.6, 18.4, 3.8], [0, 19.6, 4], [4.6, 18.4, 3.8], [8.4, 15.6, 3.6], [11, 12.2, 3.2], [-6, 13, 3.6], [0, 15, 4.2], [6, 13, 3.6]];
  return (
    <g className="cat-beard">
      {puffs.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + 0.5} fill={FUR_EDGE} />)}
      {puffs.map(([x, y, r], i) => <circle key={`f${i}`} cx={x} cy={y} r={r} fill={FUR} />)}
      <path d="M -6 11.2 C -3 12.6 3 12.6 6 11.2" fill="none" stroke={FUR_EDGE} strokeWidth={0.5} strokeLinecap="round" />
    </g>
  );
}
function ProfileBeard() {
  const puffs: [number, number, number][] = [[14, 8.6, 2.8], [11, 11.4, 3.2], [7.4, 13.2, 3.4], [3.6, 12.4, 3], [9.4, 9, 3]];
  return (
    <g className="cat-beard">
      {puffs.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + 0.5} fill={FUR_EDGE} />)}
      {puffs.map(([x, y, r], i) => <circle key={`f${i}`} cx={x} cy={y} r={r} fill={FUR} />)}
    </g>
  );
}
/** A pointed green elf hat with a striped cuff, its tip flopping over to a jingle bell. */
function ElfHat({ profile }: { profile?: boolean }) {
  return (
    <g className="cat-elf-hat" transform={profile ? "translate(-1.5 0.5) rotate(-12 0 -13)" : "rotate(-3 0 -13)"}>
      <path d="M -7.4 -13.6 C -5.6 -23 -1.2 -31 5 -36.4 C 9.4 -40 15 -38.6 17.6 -33.6 C 14.6 -35.2 11 -34.6 9 -31.6 C 7.6 -25.6 7.4 -19.6 7.6 -13.6 Z" fill={ELF} stroke={ELF_EDGE} strokeWidth={0.6} strokeLinejoin="round" />
      <path d="M -3.6 -22.6 C -1.6 -27.6 1.4 -31.4 5 -34" fill="none" stroke="#ffffff" strokeWidth={0.9} strokeLinecap="round" opacity={0.3} />
      <path d="M -9 -15.6 L 9 -15.6 L 9 -11 L -9 -11 Z" fill={RIBBON} stroke="#9e1f2a" strokeWidth={0.5} strokeLinejoin="round" />
      <path d="M -6.6 -15.6 L -4.6 -11 M -2.2 -15.6 L -0.2 -11 M 2.2 -15.6 L 4.2 -11 M 6.6 -15.6 L 8.4 -11.6" stroke="#ffffff" strokeWidth={1.1} />
      <g className="cat-bell" style={{ transformOrigin: "17.4px -33px" }}>
        <circle cx={17.6} cy={-31.4} r={2.4} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.45} />
        <circle cx={16.9} cy={-32.2} r={0.6} fill="#fff" opacity={0.8} />
      </g>
    </g>
  );
}
/** The elf's collar: green and red points with a bell in front. */
function ElfCollar({ y }: { y: number }) {
  const pts = [-12, -8, -4, 0, 4, 8, 12];
  return (
    <g className="cat-collar">
      {pts.slice(0, -1).map((x, i) => (
        <path key={x} d={`M ${x} ${y - 3 + Math.abs(x) * 0.06} L ${x + 4} ${y - 3 + Math.abs(x + 4) * 0.06} L ${x + 2} ${y + 2.6 - Math.abs(x + 2) * 0.12} Z`} fill={i % 2 ? RIBBON : ELF} stroke={i % 2 ? "#9e1f2a" : ELF_EDGE} strokeWidth={0.45} strokeLinejoin="round" />
      ))}
      <g className="cat-bell" style={{ transformOrigin: `0px ${y}px` }}>
        <circle cx={0} cy={y + 3.6} r={2.2} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.45} />
        <circle cx={-0.7} cy={y + 2.9} r={0.55} fill="#fff" opacity={0.8} />
      </g>
    </g>
  );
}

/** A face seen side-on, looking right. */
function ProfileHead({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const pt = usePaint();
  const tw = v.earTwitch;
  const open = v.mouth === "open" || v.mouth === "chatter" || v.mouth === "yawn";
  const extras = useContext(ExtrasContext);
  return (
    <g className={`cat-head cat-head-profile ears-${v.ears}`} style={{ transform: `rotate(${v.tilt + v.lookY * 9}deg) translateY(${v.lookY * 1.4}px)` }}>
      <g key={v.nod} className={v.nod ? "cat-nod" : undefined}>
        {extras.costume === "reindeer" && <ProfileAntlers />}
        <g className="cat-ear cat-ear-r"><path d={PROFILE.farEar} fill={p.shade} {...edge(p)} /></g>
        <g key={tw?.n} className={`cat-ear cat-ear-l${tw ? " is-twitching" : ""}`}>
          <path d={PROFILE.ear} fill={pt.headP} {...edge(p)} />
          <path d={PROFILE.innerEar} fill={p.innerEar} />
          <path d="M -0.8 -13.4 L -3.4 -18 M -2.4 -12.8 L -5 -16.6" stroke={p.tuft} strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
        </g>
        {cat.build === "chunky" && <path d="M -10 4 C -12 10 -6 15.6 2 15.4 C 9 15.2 13.4 12 13.6 8 Z" fill={pt.headP} {...edge(p)} />}
        <path d={PROFILE.skull} fill={pt.headP} {...edge(p)} />
        <g stroke={p.hi} strokeWidth={0.55} strokeLinecap="round" fill="none" opacity={0.5}><path d="M -4 -12 q 1.6 -1.4 3.4 -1.4" /><path d="M 3 -12.4 q 1.6 -0.6 3 0" /><path d="M -10.6 -4 q 0.6 -2 2 -3.2" /></g>
        {v.blush && <ellipse cx={6} cy={3.6} rx={3.4} ry={1.9} fill="#ff7d93" opacity={0.55} />}
        {p.stripes && <g stroke={p.stripes} strokeWidth={1.4} strokeLinecap="round" fill="none"><path d="M -2 -13.6 Q -1 -10 1 -7.8" /><path d="M 3 -13.4 Q 3.6 -10.4 5 -8.4" /><path d="M -9.6 0 Q -6.6 0.6 -4.6 2.4" /></g>}
        {p.muzzle && <path d="M 11.4 3.4 C 13.6 2.4 16.8 2.8 18.6 3.6 C 18.4 5.4 16.6 6.4 14.6 7 C 13 8.8 10 10.6 7.4 10.8 C 7.6 8 9 5 11.4 3.4 Z" fill={p.muzzle} />}
        <SideEye cx={9.4} cy={-3.2} w={3} h={2.4} slant={1.4} color={p.eye} v={{ ...v, look: 0 }} cat={cat} />
        {cat.wear.glasses && <ProfileGlasses v={v} />}
        <path d="M 17.2 0.6 C 18.4 0.4 19.4 1 19.4 2 C 19.4 3 18.4 3.4 17.6 3 Z" fill={p.nose} />
        {open
          ? <path className={v.mouth === "chatter" ? "cat-chatter" : undefined} d={v.mouth === "yawn" ? "M 18 5.2 L 10.4 7.4 L 15.6 12.4 C 17.4 11 18.4 8.4 18 5.2 Z" : "M 17.6 5.6 L 11.6 7.6 L 15.4 9.8 C 16.6 9 17.4 7.6 17.6 5.6 Z"} fill="#4a1f28" />
          : <path d="M 17.4 5.4 Q 15 7.6 11.8 7.6" fill="none" stroke={p.lid} strokeWidth={0.7} strokeLinecap="round" opacity={0.8} />}
        {v.mouth === "lick" && <path className="cat-tongue" d="M 17 6 C 19.4 6.2 20 8.2 18.4 8.6 C 17.4 8.8 16.6 7.6 17 6 Z" fill="#e48a98" />}
        {v.mouth === "blep" && <path d="M 16.6 5.8 C 18.2 5.8 18.8 7.4 18 8 C 17.2 8.4 16.4 7.4 16.6 5.8 Z" fill="#e48a98" />}
        <g className="cat-whiskers cat-whiskers-r" stroke={p.whisker} strokeWidth={0.5} strokeLinecap="round" fill="none" opacity={0.85}>
          <path d="M 14 4.6 Q 22 1 32 1.4" /><path d="M 14 5.4 Q 23 4.6 33 6.4" /><path d="M 13.6 6.2 Q 21 8 30 11.6" />
        </g>
        {extras.costume === "reindeer" && <><RedNose cx={18.4} cy={1.6} r={2.4} /><path d="M -6 11 Q 2 14.6 9.6 10.6" fill="none" stroke={RIBBON} strokeWidth={2.2} strokeLinecap="round" /><circle cx={3} cy={14.4} r={2.2} fill={GOLD} stroke={GOLD_EDGE} strokeWidth={0.45} /></>}
        {extras.costume === "santa" && <ProfileBeard />}
        {extras.costume === "elf" && <path d="M -6 10.4 L -2 10.8 L -3.6 15 Z M -2 10.8 L 2 11.4 L 0.4 15.6 Z M 2 11.4 L 6 11.4 L 4.4 15.4 Z M 6 11.4 L 9.6 10.4 L 8.4 14.4 Z" fill={ELF} stroke={ELF_EDGE} strokeWidth={0.45} strokeLinejoin="round" />}
        {extras.envelope && <ProfileEnvelope />}
        {extras.hat && <PartyHat profile />}
        {(extras.santa || extras.costume === "santa") && !extras.hat && <SantaHat profile />}
        {extras.costume === "elf" && !extras.hat && <ElfHat profile />}
      </g>
    </g>
  );
}

/**
 * A head that can turn: toward you (front view, or three-quarters either way)
 * or away into profile on either side. Front and profile drawings cross-fade
 * as the head swings past three-quarters.
 */
function PlacedHead({ cat, v, pose, still }: { cat: CatDef; v: CatView; pose: Pose; still?: boolean }) {
  const [x, y, sc, rot] = HEAD_POS[cat.build][pose];
  const natural = FACING_YOU[pose] ? 0 : 1;
  const turn = still ? natural : Math.max(-1, Math.min(1, v.turn ?? natural));
  const side = Math.abs(turn) > 0.75;
  const yaw = side ? Math.sign(turn) * 0.5 : turn;
  // A profile head points the way it's turned; ProfileHead is drawn looking right.
  const mirrorSide = turn < 0;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
      <g className={`cat-peer${v.peer && !still ? " is-peering" : ""}`}>
        <g key={v.shake} className={v.shake ? "cat-shake" : undefined}>
          <g className={`cat-face-front${side ? " is-off" : ""}`}>
            <FrontHead cat={cat} v={v} still={still} yaw={yaw} />
          </g>
          {!still && (
            <g className={`cat-face-side${side ? "" : " is-off"}`}>
              <g transform={`translate(0 1) scale(${mirrorSide ? -1.12 : 1.12} 1.12)`}>
                <ProfileHead cat={cat} v={v} />
              </g>
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

/* ================================================================ */
/*  Tail: a chain of jointed segments                                */
/* ================================================================ */

type TailShape = { x: number; y: number; start: number; bends: number[] };

/** How each pose carries the tail. `bends` are the angles at each joint (positive curls clockwise). */
const TAILS: Record<string, TailShape> = {
  wrap: { x: 146, y: 147, start: 140, bends: [0, 16, 14, 8, 2, 8, 16] },
  floor: { x: 74, y: 157, start: 178, bends: [0, 2, 2, 2, 3, 6, 10] },
  up: { x: 140, y: 146, start: -76, bends: [0, -6, -6, -4, 4, 18, 30] },
  sitUp: { x: 138, y: 146, start: -84, bends: [0, -2, -2, 0, 6, 16, 26] },
  lie: { x: 62, y: 155, start: 6, bends: [0, -4, -2, 0, -4, -10, -18] },
  curl: { x: 58, y: 155, start: 4, bends: [0, 0, 0, -2, -4, -10, -18] },
  sprawl: { x: 54, y: 148, start: 186, bends: [0, 6, 6, 2, -6, -12, -14] },
  stretch: { x: 64, y: 90, start: -76, bends: [0, -8, -6, -4, 0, 8, 16] },
  walk: { x: 60, y: 98, start: -152, bends: [0, 14, 10, 8, 4, -6, -18] },
  run: { x: 58, y: 100, start: -172, bends: [0, 3, 3, 2, -2, -6, -10] },
  crouch: { x: 56, y: 136, start: 182, bends: [0, -3, -2, -1, 0, 2, 6] },
};

const TAIL_NAME = new Map(Object.entries(TAILS).map(([k, v]) => [v, k === "sitUp" ? "up" : k]));
const TAIL_LENS: Record<Build, number[]> = { chunky: [8.6, 8.2, 8, 7.6, 7.2, 6.8, 6], slim: [9, 9, 8.6, 8.2, 7.8, 7.2, 6.6] };

/** Which tail shape a pose uses (sitting cats each carry theirs differently). */
function tailShape(cat: CatDef, pose: Pose, tail: TailMood): TailShape {
  if (pose !== "sit") return TAILS[pose];
  return TAILS[tail === "up" ? "up" : cat.sitTail === "up" ? "sitUp" : cat.sitTail];
}

/** The joints of the tail at rest, in drawing coordinates (for touch zones). */
export function tailJoints(cat: CatDef, pose: Pose, tail: TailMood = "idle"): [number, number][] {
  const shape = tailShape(cat, pose, tail);
  const lens = TAIL_LENS[cat.build];
  let [x, y, ang] = [shape.x, shape.y, shape.start];
  const pts: [number, number][] = [[x, y]];
  lens.forEach((len, i) => {
    if (i > 0) ang += shape.bends[i];
    x += len * Math.cos((ang * Math.PI) / 180);
    y += len * Math.sin((ang * Math.PI) / 180);
    pts.push([x, y]);
  });
  return pts;
}

function TailChain({ shape, cat, layer }: { shape: TailShape; cat: CatDef; layer: "edge" | "fur" | "hi" }) {
  const p = cat.palette;
  const chunky = cat.build === "chunky";
  const lens = TAIL_LENS[cat.build];
  const w0 = chunky ? 10.4 : 8, w1 = chunky ? 7 : 5.4;
  let node: ReactNode = null;
  for (let i = lens.length - 1; i >= 0; i--) {
    const w = w0 + ((w1 - w0) * i) / (lens.length - 1) + (layer === "edge" ? EDGE_W * 2 : 0);
    const stroke = layer === "edge" ? p.edge : layer === "hi" ? p.hi : p.stripes && i % 2 === 1 ? p.stripes : i === lens.length - 1 && p.tailTip ? p.tailTip : p.fur;
    const hi = layer === "hi";
    // Set as a CSS transform so a change of shape (tail up, wrapped, out behind) glides instead of jumping.
    const place = i === 0 ? `translate(${shape.x}px, ${shape.y}px) rotate(${shape.start}deg)` : `translate(${lens[i - 1]}px, 0px) rotate(${shape.bends[i]}deg)`;
    node = (
      <g style={{ transform: place, transition: `transform ${0.5 + i * 0.06}s cubic-bezier(.35,.1,.25,1)` }}>
        <g className={`tj tj-${i}`}>
          <line x1={0} y1={hi ? -w * 0.22 : 0} x2={lens[i]} y2={hi ? -w * 0.22 : 0} stroke={stroke} strokeWidth={hi ? w * 0.3 : w} strokeLinecap="round" opacity={hi ? 0.4 : undefined} />
          {node}
        </g>
      </g>
    );
  }
  return <>{node}</>;
}

function Tail({ shape, cat, v }: { shape: TailShape; cat: CatDef; v: CatView }) {
  return (
    <g className={`cat-tail cat-tail-${TAIL_NAME.get(shape) ?? "custom"} tail-${v.tail}`}>
      <TailChain shape={shape} cat={cat} layer="edge" />
      <TailChain shape={shape} cat={cat} layer="fur" />
      <TailChain shape={shape} cat={cat} layer="hi" />
    </g>
  );
}

/* ================================================================ */
/*  Limbs                                                            */
/* ================================================================ */

function Paw({ x, y, r = 4.4, p, far }: { x: number; y: number; r?: number; p: CatPalette; far?: boolean }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.56} fill={far ? p.shade : p.paw ?? p.fur} {...edge(p)} />
      <path d={`M ${x + r * 0.15} ${y - r * 0.3} L ${x + r * 0.2} ${y + r * 0.35} M ${x + r * 0.55} ${y - r * 0.2} L ${x + r * 0.6} ${y + r * 0.3}`} stroke={p.edge} strokeWidth={0.5} opacity={0.6} />
    </g>
  );
}

/** A two- or three-joint limb drawn as rounded strokes, with optional CSS classes on each joint for walking. */
function Limb({ x, y, segs, w, p, far, cls, paw = 4.4 }: { x: number; y: number; segs: [len: number, angle: number][]; w: number; p: CatPalette; far?: boolean; cls?: string[]; paw?: number }) {
  const color = far ? p.shade : p.fur;
  const build = (layer: "edge" | "fur" | "hi") => {
    let node: ReactNode = layer === "fur"
      ? <g transform={`rotate(${-segs.reduce((s, [, a]) => s + a, 0)})`}><Paw x={paw * 0.55} y={0} r={paw} p={p} far={far} /></g>
      : null;
    for (let i = segs.length - 1; i >= 0; i--) {
      const [len, ang] = segs[i];
      const place = i === 0 ? `translate(${x} ${y}) rotate(${ang})` : `translate(${segs[i - 1][0]} 0) rotate(${ang})`;
      node = (
        <g transform={place}>
          <g className={cls?.[i]}>
            {layer === "hi"
              ? <line x1={1} y1={-w * 0.2} x2={len - 1} y2={-w * 0.2} stroke={p.hi} strokeWidth={w * 0.28} strokeLinecap="round" opacity={0.38} />
              : <line x1={0} y1={0} x2={len} y2={0} stroke={layer === "edge" ? p.edge : color} strokeWidth={w * (1 - i * 0.12) + (layer === "edge" ? EDGE_W * 2 : 0)} strokeLinecap="round" />}
            {i === segs.length - 1 ? <g transform={`translate(${len} 0)`}>{node}</g> : node}
          </g>
        </g>
      );
    }
    return node;
  };
  return <g>{build("edge")}{build("fur")}{!far && build("hi")}</g>;
}

/* ================================================================ */
/*  Poses                                                            */
/* ================================================================ */

function bulk(cat: CatDef, cx: number, sx = 1.46) {
  return cat.build === "chunky" ? `translate(${cx} 160) scale(${sx} 1.12) translate(${-cx} -160)` : undefined;
}

/*
 * Sitting, facing you. Drawn in its own 240-wide space (the design sheet's)
 * and scaled into place: haunches either side, the chest between them, two
 * straight front legs, and the tail wrapped over the paws, held up behind,
 * or lying out on the floor.
 */
const FS = {
  body: "M 98 112 C 88 138 82 166 78 192 C 61 202 49 226 49 251 C 49 271 61 283 80 285 L 160 285 C 179 283 191 271 191 251 C 191 226 179 202 162 192 C 158 166 152 138 142 112 Z",
  thighL: "M 84 204 C 70 222 70 258 88 280",
  thighR: "M 156 204 C 170 222 170 258 152 280",
  legL: "M 101 178 C 99 210 98 248 97 272 C 96 281 101 286 108 286 C 115 286 118 281 118 273 C 118 242 118 210 119 182 Z",
  legR: "M 139 178 C 141 210 142 248 143 272 C 144 281 139 286 132 286 C 125 286 122 281 122 273 C 122 242 122 210 121 182 Z",
  fluff: "M 101 122 C 104 150 108 172 112 194 L 116 186 L 120 198 L 124 186 L 128 194 C 132 172 136 150 139 122 Z",
  belly: "M 76 196 C 70 236 86 286 120 287 C 154 286 170 236 164 196 C 150 182 90 182 76 196 Z",
  bellyLight: "M 86 206 C 84 240 96 280 120 281 C 144 280 156 240 154 206 C 142 196 98 196 86 206 Z",
  coatL: "M 104 112 C 92 136 82 166 78 194 C 62 205 51 228 51 252 C 51 268 57 278 66 282 L 104 282 C 103 246 104 206 110 158 C 108 140 106 126 104 112 Z",
  groom: "M 124 206 C 130 180 136 152 132 128 C 131 120 126 115 120 116 C 114 117 113 124 117 129 C 121 150 118 178 112 204 Z",
};
/** A design-sheet point to drawing coordinates: [scale x, scale y, centre x]. */
const FS_K = 0.56;
function fsScale(cat: CatDef) { return cat.build === "chunky" ? 1.32 : 0.92; }

function Sit({ cat, v }: { cat: CatDef; v: CatView }) {
  const santaBelt = useContext(ExtrasContext).costume === "santa";
  const p = cat.palette;
  const pt = usePaint();
  const fat = cat.build === "chunky";
  const shape = tailShape(cat, "sit", v.tail);
  const front = shape === TAILS.wrap;
  const sx = FS_K * fsScale(cat);
  const ew = EDGE_W / FS_K;
  const e = { stroke: p.edge, strokeWidth: ew, strokeLinejoin: "round" as const };
  const fill = `url(#${pt.id}-fsit)`;
  const legFill = `url(#${pt.id}-fleg)`;
  const nearUp = v.pawUp ? " is-up" : v.pawTap ? " is-tap" : "";
  return (
    <g>
      {!front && <Tail shape={shape} cat={cat} v={v} />}
      <g transform={`translate(112 160) scale(${sx} ${FS_K}) translate(-120 -285)`}>
        <g className="cat-breathe">
          <path d={FS.body} fill={fill} {...e} />
          {/* the haunches round out either side, darker underneath */}
          <ellipse cx={68} cy={260} rx={16} ry={24} fill={p.shade} opacity={0.32} />
          <ellipse cx={172} cy={260} rx={16} ry={24} fill={p.shade} opacity={0.32} />
          <path d="M 60 236 C 64 222 72 212 82 206 M 180 236 C 176 222 168 212 158 206" fill="none" stroke={p.hi} strokeWidth={4} strokeLinecap="round" opacity={0.35} />
          <g fill="none" stroke={p.shade} strokeWidth={2.6} strokeLinecap="round" opacity={0.75}><path d={FS.thighL} /><path d={FS.thighR} /></g>
          <path d={FS.fluff} fill={p.light ?? p.hi} opacity={p.light ? 1 : 0.42} />
          <g stroke={p.hi} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.4}>
            <path d="M 90 168 q 3 -4 7 -5" /><path d="M 146 168 q 3 -4 7 -5" /><path d="M 64 226 q 3 -4 7 -5" /><path d="M 170 226 q 3 -4 7 -5" /><path d="M 60 248 q 3 -4 7 -5" />
          </g>
          {p.stripes && (
            <g fill="none" stroke={p.stripes} strokeWidth={5} strokeLinecap="round" opacity={0.85}>
              <path d="M 56 230 C 64 232 72 236 76 242" /><path d="M 51 246 C 60 248 68 252 73 258" /><path d="M 53 262 C 62 264 70 268 74 274" />
              <path d="M 184 230 C 176 232 168 236 164 242" /><path d="M 189 246 C 180 248 172 252 167 258" /><path d="M 187 262 C 178 264 170 268 166 274" />
              <path d="M 86 160 C 90 158 95 160 98 164" strokeWidth={4} /><path d="M 154 160 C 150 158 145 160 142 164" strokeWidth={4} />
            </g>
          )}
          {cat.wear.coat && (
            <g stroke={COAT.edge} strokeWidth={ew * 1.2} strokeLinejoin="round">
              <path d={FS.coatL} fill={COAT.fill} /><path d={mirror(FS.coatL.replace(/(-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/g, (_, x, s2, y) => `${+x - 240}${s2}${y}`))} fill={COAT.fill} transform="translate(0 0)" />
              <path d="M 104 114 L 114 158 L 102 150 L 94 136 Z M 136 114 L 126 158 L 138 150 L 146 136 Z" fill={COAT.shade} />
              <path d="M 52 268 C 70 272 96 272 104 270 M 188 268 C 170 272 144 272 136 270" fill="none" stroke={COAT.shade} strokeWidth={5} />
            </g>
          )}
          {cat.wear.coat && <g transform="translate(74 232) scale(2.2)"><Pocket x={0} y={0} /></g>}
        </g>
        {/* a fat cat's belly, spilling out between and around the front legs */}
        {fat && (
          <g className="cat-breathe-belly cat-belly">
            <path d={FS.belly} fill={fill} {...e} />
            <path d={FS.bellyLight} fill={p.light ?? p.fur} />
            <path d="M 92 270 C 104 278 136 278 148 270" fill="none" stroke={p.shade} strokeWidth={2.6} strokeLinecap="round" opacity={0.5} />
            <path d="M 96 214 C 108 208 132 208 144 214" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.35} />
            {santaBelt && (
              <g className="cat-santa-belt">
                <path d="M 72.6 226 C 100 236 140 236 167.4 226 L 168.6 241 C 140 251 100 251 71.4 241 Z" fill="#2b2026" stroke="#120d10" strokeWidth={1.2} strokeLinejoin="round" />
              </g>
            )}
          </g>
        )}
        {/* far (left) front leg */}
        <g className={v.knead ? "cat-knead-b" : undefined}>
          <path d={FS.legL} fill={legFill} />
          <path d="M 101 196 C 99.6 224 98.6 252 97.6 272" fill="none" stroke={p.shade} strokeWidth={2} strokeLinecap="round" opacity={0.55} />
          <ellipse cx={107.5} cy={281} rx={10.6} ry={5.6} fill={p.paw ?? p.fur} />
          <path d="M 104 279 L 104.5 285 M 110 279 L 110.5 285" stroke={p.edge} strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
        </g>
        {/* near (right) front leg, or a paw raised to wash the face */}
        {v.groom ? (
          <g className="cat-groom-paw">
            <path d={FS.groom} fill={legFill} {...e} />
            <ellipse cx={119} cy={121} rx={9} ry={6.6} fill={p.paw ?? p.fur} {...e} transform="rotate(-30 119 121)" />
          </g>
        ) : (
          <g key={v.wave} className={`cat-front-paw${nearUp}${v.wave ? " is-wave" : ""}${v.knead ? " cat-knead-a" : ""}`}>
            <path d={FS.legR} fill={legFill} />
            <path d="M 139 196 C 140.4 224 141.4 252 142.4 272" fill="none" stroke={p.shade} strokeWidth={2} strokeLinecap="round" opacity={0.55} />
            <path d="M 125 200 C 125 230 125 252 125 270" fill="none" stroke={p.hi} strokeWidth={3} strokeLinecap="round" opacity={0.35} />
            <ellipse cx={132.5} cy={281} rx={10.6} ry={5.6} fill={p.paw ?? p.fur} />
            <path d="M 136 279 L 135.5 285 M 130 279 L 129.5 285" stroke={p.edge} strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
          </g>
        )}
        {santaBelt && !v.groom && (
          <g className="cat-santa-belt">
            {/* the belt carries on across the front legs, with a big gold buckle */}
            <path d="M 96 236.6 C 104 238.4 136 238.4 144 236.6 L 144 251 C 136 252.8 104 252.8 96 251 Z" fill="#2b2026" stroke="#120d10" strokeWidth={1.2} strokeLinejoin="round" />
            <rect x={106} y={232} width={28} height={23} rx={3.4} fill="none" stroke={GOLD} strokeWidth={4.6} />
            <rect x={106} y={232} width={28} height={23} rx={3.4} fill="none" stroke={GOLD_EDGE} strokeWidth={0.9} />
            <path d="M 111 243.5 L 126 243.5" stroke={GOLD} strokeWidth={3.2} strokeLinecap="round" />
          </g>
        )}
        {p.stripes && <g fill="none" stroke={p.stripes} strokeWidth={3.2} strokeLinecap="round" opacity={0.7}><path d="M 98 214 L 106 216" /><path d="M 97.5 232 L 106 234" /><path d="M 97 250 L 105 252" /><path d="M 142 214 L 134 216" /><path d="M 142.5 232 L 134 234" /><path d="M 143 250 L 135 252" /></g>}
      </g>
      {front && <Tail shape={TAILS.wrap} cat={cat} v={v} />}
      <PlacedHead cat={cat} v={v.groom ? { ...v, turn: 0, peer: false, tilt: -10, lookY: 1, mouth: "lick", eyes: v.eyes === "open" ? "half" : v.eyes } : v} pose="sit" />
      {v.shy && v.prop !== "book" && <ShyPaw cat={cat} pose="sit" />}
    </g>
  );
}

/** A front paw brought up over the eyes: too shy to look. */
function ShyPaw({ cat, pose }: { cat: CatDef; pose: Pose }) {
  const p = cat.palette;
  const [x, y, sc] = HEAD_POS[cat.build][pose];
  return (
    <g transform={`translate(${x} ${y}) scale(${sc})`}>
      <g className="cat-shy-paw">
        <path d="M 4 26 C 3 18 1 11 -1.6 5 L 9.6 3.4 C 12 10 13.6 18 14.6 26 Z" fill={p.fur} />
        <path d="M 6 22 C 5 16 3.6 11 2 7" fill="none" stroke={p.hi} strokeWidth={1.4} strokeLinecap="round" opacity={0.4} />
        <ellipse cx={3} cy={0} rx={9.6} ry={6.6} fill={p.paw ?? p.fur} {...edge(p)} transform="rotate(-8 3 0)" />
        <path d="M -1.6 -5 L -1.2 -1 M 2.6 -6 L 2.8 -2 M 6.8 -5.4 L 6.6 -1.6" stroke={p.edge} strokeWidth={0.6} strokeLinecap="round" opacity={0.8} />
        <path d="M -3 -3.6 q 3 -2.6 8 -2.4" stroke={p.hi} strokeWidth={0.8} strokeLinecap="round" fill="none" opacity={0.5} />
      </g>
    </g>
  );
}

/** The loaf: paws tucked out of sight, a perfectly rounded cat. */
function Lie({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const pt = usePaint();
  const fat = cat.build === "chunky";
  return (
    <g>
      <g transform={bulk(cat, 100)}>
        <g className={`cat-melt${v.melt ? " is-melt" : ""}`}>
        <g className="cat-breathe-slow">
          {/* a fat cat spreads: its sides spill out over the floor */}
          {fat && <path className="cat-belly" d="M 60 160 C 50 160 49 149 58 146 C 80 140 126 140 146 146 C 155 149 154 160 144 160 Z" fill={pt.body("lie")} {...edge(p)} />}
          <path d="M 64 160 C 56.6 160 54.6 150 58.4 138 C 64.6 120 84 111.6 104 111.6 C 124 111.6 139.4 119.6 143.4 135.6 C 146.4 147.6 143 160 135 160 Z" fill={pt.body("lie")} {...edge(p)} />
          <path d="M 70 126 C 80 117 94 113.4 108 113.6" fill="none" stroke={p.hi} strokeWidth={2.2} strokeLinecap="round" opacity={0.45} />
          <g stroke={p.hi} strokeWidth={0.7} strokeLinecap="round" fill="none" opacity={0.4}><path d="M 80 128 q 2 -2.4 4.6 -3" /><path d="M 96 124 q 2 -2.4 4.6 -3" /><path d="M 114 126 q 2 -2.4 4.6 -3" /></g>
          {cat.wear.coat && <Coat d="M 64 160 C 56.6 160 54.6 150 58.4 138 C 64.6 120 84 111.6 104 111.6 C 124 111.6 139.4 119.6 143.4 135.6 C 146.4 147.6 143 160 135 160 Z" region={[74, 100, 150, 162]} hem="left"><Pocket x={100} y={130} /></Coat>}
          {p.stripes && <g stroke={p.stripes} strokeWidth={2.4} strokeLinecap="round" fill="none"><path d="M 88 115 C 87 120 86.6 124 87 128" /><path d="M 101 112.6 C 100.6 117 100.6 121 101.4 125" /><path d="M 74 121 C 74 126 74.6 130 75.6 134" /></g>}
          {p.light && <path d="M 122 120 C 132 124 138 134 138 146 C 132 146 124 138 122 120 Z" fill={p.light} />}
          <path d="M 62 152 C 70 158 90 159.6 108 159.6" fill="none" stroke={p.shade} strokeWidth={2.6} strokeLinecap="round" opacity={0.6} />
        </g>
        {/* the tips of the tucked front paws */}
        <g className={v.knead ? "cat-knead-a" : undefined}><path d="M 124 160 C 125 155.6 131 154.6 136 156 C 139.4 157 139.6 160 137 160 Z" fill={p.paw ?? p.fur} {...edge(p)} /></g>
        </g>
      </g>
      <Tail shape={TAILS.lie} cat={cat} v={v} />
      <g className={`cat-melt-head${v.melt ? " is-melt" : ""}`}><PlacedHead cat={cat} v={v} pose="lie" /></g>
      {v.shy && <ShyPaw cat={cat} pose="lie" />}
    </g>
  );
}

/** Curled up asleep, nose tucked toward the tail. */
function Curl({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const pt = usePaint();
  return (
    <g>
      <g transform={bulk(cat, 100)}>
        <g className="cat-breathe-sleep">
          <path d="M 58 160 C 50 140 64 118 98 117.6 C 132 117.2 150 136 146 160 Z" fill={pt.body("curl")} {...edge(p)} />
          <path d="M 66 134 C 76 124 90 119.6 106 119.6" fill="none" stroke={p.hi} strokeWidth={2.2} strokeLinecap="round" opacity={0.45} />
          {cat.wear.coat && <Coat d="M 58 160 C 50 140 64 118 98 117.6 C 132 117.2 150 136 146 160 Z" region={[80, 110, 150, 162]} hem="left"></Coat>}
          {p.stripes && <g stroke={p.stripes} strokeWidth={2.4} strokeLinecap="round" fill="none"><path d="M 84 120 C 84 125 84.6 129 86 133" /><path d="M 98 118 C 98 123 98.6 127 100 131" /><path d="M 70 127 C 71 132 72.4 136 74.6 139" /></g>}
          <path d="M 66 140 C 78 128 104 126 124 132" fill="none" stroke={p.shade} strokeWidth={2.4} strokeLinecap="round" opacity={0.45} />
        </g>
      </g>
      <PlacedHead cat={cat} v={v} pose="curl" still />
      <Tail shape={TAILS.curl} cat={cat} v={v} />
    </g>
  );
}

/** Flopped onto its back, belly up, all four paws curled in the air. */
const SPRAWL_BODY = "M 52 146 C 52 128 74 120 100 120 C 128 120 150 126 156 140 C 160 152 150 160 124 160 L 74 160 C 60 160 52 156 52 146 Z";

function Sprawl({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const pt = usePaint();
  return (
    <g className={`cat-rocker${v.rock ? " is-rocking" : ""}`}>
      <Tail shape={TAILS.sprawl} cat={cat} v={v} />
      <g transform={bulk(cat, 104)}>
        {/* the far paws, a little behind */}
        <Limb x={80} y={126} segs={[[15, -112], [12, 98]]} w={6.6} p={p} far paw={3.6} />
        <Limb x={126} y={124} segs={[[13, -82], [9, 74]]} w={5.8} p={p} far paw={3.2} />
        <g className="cat-breathe-belly">
          <path d={SPRAWL_BODY} fill={pt.body("sprawl")} {...edge(p)} />
          {cat.wear.coat && <Coat d={SPRAWL_BODY} region={[82, 110, 160, 147]} hem="left"><Pocket x={112} y={140} /></Coat>}
          {/* the belly, uppermost, soft and pale */}
          <path className="cat-belly" d="M 70 128 C 86 121.6 118 120.6 142 128.6 C 134 135 120 137.6 104 137.6 C 90 137.6 78 134 70 128 Z" fill={p.light ?? p.hi} opacity={p.light ? 1 : 0.7} />
          <path d="M 82 125 C 96 122 114 122 128 124.6" fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.35} />
          {p.stripes && <g stroke={p.stripes} strokeWidth={2.4} strokeLinecap="round" fill="none"><path d="M 86 159 C 87 154 88 150 88 146" /><path d="M 102 159.6 C 103 154.6 103.6 150.6 103.6 146.6" /><path d="M 118 159.4 C 118.4 154.4 118.2 150.4 117.6 146.4" /></g>}
        </g>
        {/* hind legs folded up, front paws curled in for lazy swats */}
        <Limb x={72} y={130} segs={[[17, -118], [14, 104]]} w={7.8} p={p} paw={3.9} />
        <Limb x={120} y={126} segs={[[14, -96], [10, 82]]} w={6.4} p={p} paw={3.4} />
        <g className={`cat-swat${v.pawTap ? " is-tap" : ""}`} style={{ transformOrigin: "132px 128px" }}><Limb x={132} y={128} segs={[[15, -70], [10, 78]]} w={6.8} p={p} paw={3.6} /></g>
      </g>
      <PlacedHead cat={cat} v={v} pose="sprawl" />
    </g>
  );
}

/** A long front stretch: front legs out, hindquarters up. */
function Stretch({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const pt = usePaint();
  return (
    <g>
      <Tail shape={TAILS.stretch} cat={cat} v={v} />
      <g transform={bulk(cat, 110, 1.24)}>
        <Limb x={70} y={102} segs={[[22, 92], [20, 6], [12, -10]]} w={7.6} p={p} far />
        <Limb x={140} y={140} segs={[[22, -10], [20, 4]]} w={6.6} p={p} far paw={4} />
        <path d="M 58 96 C 56 84 68 78 82 84 C 102 94 126 112 144 124 C 156 132 154 150 140 150 C 116 148 84 132 64 120 C 58 114 58 104 58 96 Z" fill={pt.body("stretch")} {...edge(p)} />
        <path d="M 66 84 C 84 86 106 100 130 116" fill="none" stroke={p.hi} strokeWidth={2} strokeLinecap="round" opacity={0.45} />
          {cat.wear.coat && <Coat d="M 58 96 C 56 84 68 78 82 84 C 102 94 126 112 144 124 C 156 132 154 150 140 150 C 116 148 84 132 64 120 C 58 114 58 104 58 96 Z" region={[84, 70, 160, 155]} hem="left"><Pocket x={112} y={118} rot={30} /></Coat>}
        {p.stripes && <g stroke={p.stripes} strokeWidth={2.4} strokeLinecap="round" fill="none"><path d="M 80 84 C 78 89 77 93 77 97" /><path d="M 96 93 C 94 98 93 102 93 106" /><path d="M 112 103 C 110 108 109 112 109 116" /></g>}
        {p.light && <path d="M 130 136 C 138 140 144 146 140 150 C 132 150 124 146 118 142 Z" fill={p.light} />}
        <Limb x={66} y={104} segs={[[22, 86], [20, 8], [12, -8]]} w={8} p={p} />
        <Limb x={136} y={144} segs={[[24, -6], [20, 2]]} w={7.2} p={p} paw={4.2} />
      </g>
      <PlacedHead cat={cat} v={v} pose="stretch" />
    </g>
  );
}

/**
 * Walking side-on, legs in a proper four-beat gait. The body is a cat's, not a
 * sausage: a deep chest under raised shoulder blades, a slight dip behind them,
 * rounded hips over a big thigh, and a belly that tucks up toward the back legs.
 */
const WALK_BODY = "M 58 98 C 62 88.6 74 86 86 88.6 C 98 91.4 110 91 120 88 C 128 85.4 136 84.6 142.4 88 C 152 93.6 154 109 146.6 119.4 C 141 126.6 129 128.6 117 126.2 C 105 124 93 121.4 82 122.2 C 67 123.4 54.6 116 54.2 106.4 C 54 102.6 55.6 100.2 58 98 Z";

function Walk({ cat, v, walking: moving, running = false }: { cat: CatDef; v: CatView; walking: boolean; /** A gallop: legs paired, the spine flexing and stretching. */ running?: boolean }) {
  const p = cat.palette;
  const pt = usePaint();
  const walking = moving || v.trot;
  const on = (cls: string) => (walking ? cls : "");
  // A fat cat walks low on short legs, its belly nearly brushing the floor.
  const fat = cat.build === "chunky";
  const L = fat ? 0.8 : 1;
  const s = (segs: [number, number][]) => segs.map(([len, a]) => [len * L, a] as [number, number]);
  return (
    <g className={walking ? (running ? "cat-gallop" : "cat-walk-bob") : undefined}>
      <g transform={fat ? "translate(0 8)" : undefined}><Tail shape={running ? TAILS.run : TAILS.walk} cat={cat} v={{ ...v, tail: walking && !v.trot ? "idle" : v.tail }} /></g>
      <g transform={bulk(cat, 100)}>
      <g transform={fat ? "translate(0 8.6)" : undefined}>
        <Limb x={130} y={108} segs={s([[18, 100], [28, -12]])} w={6.4} p={p} far cls={[on("leg-fu ff"), on("leg-fl ff")]} />
        <Limb x={72} y={106} segs={s([[18, 70], [20, 60], [14, -50]])} w={7.6} p={p} far cls={[on("leg-hu fh"), on("leg-hl fh"), ""]} />
        {/* the belly, swinging underneath */}
        {fat && (
          <g className={walking ? "cat-belly-swing" : undefined}>
            <path className="cat-belly" d="M 68 108 L 68 116 C 72 134 92 143 112 142 C 128 141 138 133 141 116 L 141 108 Z" fill={pt.body("walk")} {...edge(p)} />
            <path d="M 78 122 C 84 134 98 139.6 112 139 C 124 138.6 132 133 136 122 Z" fill={p.light ?? p.fur} />
          </g>
        )}
        <path d={WALK_BODY} fill={pt.body("walk")} {...edge(p)} />
        <path d="M 66 92 C 78 87 92 90 104 91 C 114 91.6 124 88 134 87.6" fill="none" stroke={p.hi} strokeWidth={2} strokeLinecap="round" opacity={0.45} />
        {cat.wear.coat && <Coat d={WALK_BODY} region={[76, 80, 156, 130]} hem="left"><Pocket x={112} y={104} /></Coat>}
        {/* chest fur, and a soft shadow along the belly */}
        {p.light && <path d="M 132 118 C 141 116.4 147.4 111 149 104 C 151 113 147 122 136 124.4 Z" fill={p.light} />}
        <path d="M 84 120.6 C 96 120 106 122.6 118 124.6" fill="none" stroke={p.shade} strokeWidth={2} strokeLinecap="round" opacity={0.45} />
        {p.stripes && <g stroke={p.stripes} strokeWidth={2.4} strokeLinecap="round" fill="none"><path d="M 84 89 C 83 94 83 98 84 102" /><path d="M 97 91 C 96.4 96 96.4 100 97.4 104" /><path d="M 110 90.4 C 109.6 95 109.6 99 110.6 103" /><path d="M 70 90 C 68.6 94 68.4 98 69 102" /></g>}
        {/* neck rising to the head */}
        <path d="M 128 96 C 134 86 140 80 146 74 L 160 84 C 156 96 150 106 144 114 Z" fill={cat.wear.coat ? COAT.fill : pt.body("walk")} />
        {cat.wear.coat && <path d="M 140 80 L 146 92 L 156 88" fill="none" stroke={COAT.edge} strokeWidth={0.8} strokeLinejoin="round" />}
        <Limb x={133} y={110} segs={s([[18, 100], [28, -12]])} w={7.4} p={p} cls={[on("leg-fu nf"), on("leg-fl nf")]} />
        {/* the shoulder blade over the top of the near front leg */}
        <path d="M 126 98 C 128.6 104 131 110 134.6 114" fill="none" stroke={cat.wear.coat ? COAT.shade : p.shade} strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />
        <Limb x={76} y={110} segs={s([[18, 70], [20, 60], [14, -50]])} w={8.6} p={p} cls={[on("leg-hu nh"), on("leg-hl nh"), ""]} />
        {/* a big rounded thigh over the top of the near hind leg, moving with it */}
        <g className={on("leg-hu nh")} style={{ transformOrigin: "76px 110px" }}>
          <path d="M 61.6 100.6 C 58 110 61 122.6 72.4 125.6 C 82.6 128 90.4 121 89.6 110.6 C 88.8 101.6 81 95 71.6 95.6 C 67 96 63.4 97.8 61.6 100.6 Z" fill={pt.body("walk")} />
          {/* only the front and underside of the thigh are outlined: its back and top run into the rump */}
          <path d="M 84 99.4 C 88.4 102.6 90 107 89.6 110.6 C 90.4 121 82.6 128 72.4 125.6 C 67.6 124.4 64.4 121.6 62.6 118" fill="none" stroke={p.edge} strokeWidth={EDGE_W} strokeLinecap="round" />
          {p.stripes && <path d="M 66 106 C 70 108 73 111 75 115" stroke={p.stripes} strokeWidth={2.2} strokeLinecap="round" fill="none" />}
        </g>
      </g>
      </g>
      <PlacedHead cat={cat} v={v} pose="walk" />
    </g>
  );
}

/**
 * Low and still, eyes locked on something: shoulder blades up, chest near the
 * floor, hindquarters bunched under a raised rump. With `wiggle`, the
 * hindquarters shuffle before the pounce.
 */
const CROUCH_BODY = "M 62 140 C 60 128 68 121 80 121.6 C 92 122.2 102 127.6 112 127.6 C 118 127.6 120.6 120.4 126.4 118.8 C 133.4 117.4 140.4 122 144.4 130 C 149 140 147 150 138 153.6 L 86 154 C 70 154 63 149 62 140 Z";

function Crouch({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const pt = usePaint();
  const wig = v.wiggle ? "cat-wiggle" : undefined;
  return (
    <g>
      <g className={wig}><Tail shape={TAILS.crouch} cat={cat} v={v} /></g>
      <g transform={bulk(cat, 100)}>
        <Limb x={134} y={142} segs={[[12, 150], [16, -138]]} w={6.2} p={p} far paw={4} />
        <path d={CROUCH_BODY} fill={pt.body("crouch")} {...edge(p)} />
        <path d="M 70 124 C 84 121 100 127 112 127" fill="none" stroke={p.hi} strokeWidth={2} strokeLinecap="round" opacity={0.45} />
        {cat.wear.coat && <Coat d={CROUCH_BODY} region={[84, 110, 152, 156]} hem="left"><Pocket x={114} y={140} /></Coat>}
        {p.stripes && <g stroke={p.stripes} strokeWidth={2.4} strokeLinecap="round" fill="none"><path d="M 92 124.6 C 91.4 129 91.6 133 92.4 137" /><path d="M 104 127.4 C 103.6 131.6 103.6 135 104.4 138.6" /><path d="M 118 125 C 118 129.6 118.2 133 119 136.6" /></g>}
        {p.light && <path d="M 132 148 C 140 146 146 142 147 136 C 150 144 146 152 136 154 Z" fill={p.light} />}
        {/* shoulder blade standing up over the near front leg */}
        <path d="M 124 121 C 126 128 128.6 134 132.6 139" fill="none" stroke={cat.wear.coat ? COAT.shade : p.shade} strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />
        <Limb x={130} y={146} segs={[[12, 156], [18, -150]]} w={7} p={p} paw={4.2} />
      </g>
      <g className={wig}>
        <g transform={bulk(cat, 100)}>
          {/* the near hind leg folded under, its big thigh bunched ready to spring */}
          <g transform="translate(7 1.5) scale(.92)" style={{ transformOrigin: "80px 160px" }}>
          <path d="M 61 146 C 57 132 66 120.6 81 121.4 C 95 122.4 100 135 96.4 147 C 94.6 154.6 88.6 159 79 159.4 C 69.4 159.6 63 154 61 146 Z" fill={pt.body("crouch")} />
          <path d="M 88 124.6 C 96 129 99 138 96.4 147 C 94.6 154.6 88.6 159 79 159.4 C 71 159.6 65.4 155.6 62.6 150" fill="none" stroke={p.edge} strokeWidth={EDGE_W} strokeLinecap="round" />
          {p.stripes && <path d="M 70 131 C 75 133 78 137 80 141" stroke={p.stripes} strokeWidth={2.2} strokeLinecap="round" fill="none" />}
          </g>
          <path d="M 70 160 C 71 155.6 80 154.4 92 155.6 C 97 156.2 98 159 95.4 160 Z" fill={p.paw ?? p.fur} {...edge(p)} />
        </g>
      </g>
      <PlacedHead cat={cat} v={{ ...v, ears: v.ears === "neutral" ? "forward" : v.ears }} pose="crouch" />
    </g>
  );
}

/* ================================================================ */
/*  Things in the air                                                */
/* ================================================================ */

/** Little Zs drifting up from a sleeping cat's head. */
function Zzz({ cat, pose }: { cat: CatDef; pose: Pose }) {
  const [x, y] = HEAD_POS[cat.build][pose];
  return (
    <g transform={`translate(${x + 12} ${y - 18})`} fill="none" stroke="var(--text-muted)" strokeLinecap="round" strokeLinejoin="round">
      {[0, 1, 2].map((i) => (
        <g key={i} className="cat-z" style={{ animationDelay: `${i * 1.1}s` }}>
          <path d="M 0 0 L 5 0 L 0 6 L 5 6" strokeWidth={1.4} transform={`scale(${0.8 + i * 0.25})`} />
        </g>
      ))}
    </g>
  );
}

/**
 * In the dark only a cat's eyes show. Drawn over the faded body at the head's
 * position for the pose: two glowing eyes facing you, or one side-on.
 */
function GlowEyes({ cat, view, id }: { cat: CatDef; view: CatView; id: string }) {
  const [x, y, sc] = HEAD_POS[cat.build][view.pose];
  const front = FACING_YOU[view.pose] && view.pose !== "curl";
  const wide = cat.build === "chunky" ? 1.12 : 1;
  const eye = (cx: number, cy: number, color: string, s: number) => (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={9} fill={`url(#${id}-glow)`} />
      <g className="cat-glow-eye" style={{ transform: `scale(${s})` }}>
        <path d="M -4.6 0.9 Q -0.5 -4.6 4.6 -1.3 Q 0.7 3.8 -4.6 0.9 Z" fill={color} transform={cx < 0 ? "scale(-1 1)" : undefined} />
        <ellipse cx={0} cy={-0.2} rx={0.7} ry={2.8} fill={cat.palette.pupil} />
      </g>
    </g>
  );
  return (
    <g className="cat-glow" transform={`translate(${x} ${y}) scale(${sc})`}>
      {/* a patch of darkness the cat has slipped into */}
      {front
        ? <>{eye(EYE_X * wide, EYE_Y, cat.palette.eyeL ?? cat.palette.eye, 1.2)}{eye(-EYE_X * wide, EYE_Y, cat.palette.eye, 1.2)}</>
        : eye(10.5, -2.6, cat.palette.eye, 0.75)}
    </g>
  );
}

function EffectLayer({ effect }: { effect: Effect }) {
  if (effect === "mote") return <circle cx={170} cy={70} r={1.8} fill="var(--text-muted)" opacity={0.75} className="cat-mote" />;
  if (effect === "moth") {
    return (
      <g className="cat-moth">
        <g className="cat-moth-wings" fill="var(--text-muted)" opacity={0.85}>
          <path d="M 0 0 C -4 -5 -8 -4 -7 0 C -6 2 -3 2 0 0 Z" /><path d="M 0 0 C 4 -5 8 -4 7 0 C 6 2 3 2 0 0 Z" />
        </g>
        <ellipse cx={0} cy={0.6} rx={0.9} ry={2.2} fill="var(--text)" opacity={0.7} />
      </g>
    );
  }
  return null;
}

/** Where to float things over the head for this pose: above it, at its scale. */
function headAt(cat: CatDef, pose: Pose) {
  const [x, y, sc] = HEAD_POS[cat.build][pose];
  return { x, y, sc };
}

const HEART = "M 0 3.4 C -4.6 0.2 -5 -3.6 -2.4 -4 C -1.1 -4.2 -0.3 -3.4 0 -2.4 C 0.3 -3.4 1.1 -4.2 2.4 -4 C 5 -3.6 4.6 0.2 0 3.4 Z";
const STAR = "M 0 -4.4 L 1 -1 L 4.4 0 L 1 1 L 0 4.4 L -1 1 L -4.4 0 L -1 -1 Z";
const NOTE = "M 1.6 -6 L 1.6 1.6 C 1.6 3.2 -0.4 4 -1.6 3.4 C -2.8 2.8 -2.4 1 -0.8 0.6 C -0.2 0.4 0.4 0.5 0.8 0.7 L 0.8 -6.6 L 4.4 -5.4 L 4.4 -4.2 Z";

function Butterfly({ hue }: { hue: string }) {
  return (
    <g className="cat-fx-bfly-body">
      <g className="cat-fx-wings">
        <path d="M 0 0 C -3 -6 -8 -7 -7.6 -2.6 C -7.4 0 -4 0.6 0 0 Z" fill={hue} />
        <path d="M 0 0 C -2.6 2 -5.6 4.6 -3.8 5.4 C -2.2 6 -0.8 3 0 0 Z" fill={hue} opacity={0.85} />
        <path d="M 0 0 C 3 -6 8 -7 7.6 -2.6 C 7.4 0 4 0.6 0 0 Z" fill={hue} />
        <path d="M 0 0 C 2.6 2 5.6 4.6 3.8 5.4 C 2.2 6 0.8 3 0 0 Z" fill={hue} opacity={0.85} />
        <circle cx={-4.6} cy={-3} r={1.1} fill="#fff" opacity={0.8} /><circle cx={4.6} cy={-3} r={1.1} fill="#fff" opacity={0.8} />
      </g>
      <ellipse cx={0} cy={0.4} rx={0.8} ry={3} fill="#3a2a2a" />
    </g>
  );
}

/** Little signs of what the cat feels, floating over its head. */
function HeadFx({ cat, pose, effect }: { cat: CatDef; pose: Pose; effect: Effect }) {
  const { x, y, sc } = headAt(cat, pose);
  const top = y - 24 * sc;
  switch (effect) {
    case "zzz": return <Zzz cat={cat} pose={pose} />;
    case "hearts":
      return (
        <g transform={`translate(${x} ${top})`} fill="#ff5c86">
          {[[-8, 0, 0], [7, 4, 0.5], [0, -2, 1.05], [11, -4, 1.5]].map(([dx, dy, d], i) => (
            <g key={i} transform={`translate(${dx} ${dy})`}><g className="cat-fx-rise" style={{ animationDelay: `${d}s` }}><path d={HEART} transform={`scale(${1 + (i % 2) * 0.3})`} /></g></g>
          ))}
        </g>
      );
    case "alert":
      return (
        <g transform={`translate(${x + 4} ${top - 4})`}><g className="cat-fx-pop">
          <path d="M -2.4 -14 L 2.4 -14 L 1.4 -2 L -1.4 -2 Z" fill="#ffb21e" stroke="#7a4a00" strokeWidth={0.8} strokeLinejoin="round" />
          <circle cx={0} cy={2.4} r={1.9} fill="#ffb21e" stroke="#7a4a00" strokeWidth={0.8} />
        </g></g>
      );
    case "huh":
      return (
        <g transform={`translate(${x + 10} ${top - 2})`}><g className="cat-fx-pop cat-fx-sway">
          <path d="M -4 -9 C -4 -14.5 4.6 -14.5 4.6 -9 C 4.6 -5.6 0.4 -5.2 0.4 -1.6" fill="none" stroke="var(--accent)" strokeWidth={2.6} strokeLinecap="round" />
          <circle cx={0.4} cy={3} r={1.6} fill="var(--accent)" />
        </g></g>
      );
    case "sweat":
      return (
        <g transform={`translate(${x + 19 * sc} ${y - 12 * sc})`}><g className="cat-fx-drip">
          <path d="M 0 -4.6 C 1.6 -1.6 3 0.4 3 2 C 3 3.8 1.6 5 0 5 C -1.6 5 -3 3.8 -3 2 C -3 0.4 -1.6 -1.6 0 -4.6 Z" fill="#8fd0ff" stroke="#3a8fd0" strokeWidth={0.7} />
          <ellipse cx={-1} cy={2} rx={0.7} ry={1.2} fill="#fff" opacity={0.8} />
        </g></g>
      );
    case "sparkle":
      return (
        <g transform={`translate(${x} ${y})`} fill="#ffd34d">
          {[[-26, -18, 0, 1], [24, -22, 0.4, 0.8], [28, 4, 0.8, 0.6], [-24, 8, 1.2, 0.7], [2, -34, 0.6, 0.9]].map(([dx, dy, d, k], i) => (
            <g key={i} transform={`translate(${dx * sc} ${dy * sc})`}><g className="cat-fx-twinkle" style={{ animationDelay: `${d}s` }}><path d={STAR} transform={`scale(${k * 1.2})`} /></g></g>
          ))}
        </g>
      );
    case "dream":
      return (
        <g transform={`translate(${x + 18 * sc} ${y - 22 * sc})`}><g className="cat-fx-dream">
          <circle cx={0} cy={6} r={1.6} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={0.8} />
          <circle cx={5} cy={0} r={2.6} fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={0.8} />
          <path d="M 8 -10 C 6 -18 16 -22 20 -18 C 24 -24 36 -22 36 -14 C 42 -12 40 -2 34 -2 C 30 2 20 2 18 -1 C 12 0 6 -4 8 -10 Z" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth={0.9} />
          <g transform="translate(23 -11)">
            <path d="M -8 0 C -4 -5 4 -5 7 0 C 4 5 -4 5 -8 0 Z" fill="#ff9a3c" />
            <path d="M 6 0 L 11 -4 L 11 4 Z" fill="#ff9a3c" />
            <circle cx={-4.6} cy={-0.8} r={0.9} fill="#333" />
          </g>
        </g></g>
      );
    case "notes":
      return (
        <g transform={`translate(${x + 14 * sc} ${y - 10 * sc})`} fill="var(--accent)">
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${i * 5} 0)`}><g className="cat-fx-note" style={{ animationDelay: `${i * 0.7}s` }}><path d={NOTE} transform={`scale(${1 + (i % 2) * 0.25})`} /></g></g>
          ))}
        </g>
      );
    case "butterfly":
      return <g transform={`translate(${x} ${y})`}><g className="cat-fx-bfly"><Butterfly hue="#7cc4ff" /></g></g>;
    case "butterfly-nose":
      // Flutters in and settles right on the end of the nose.
      return <g transform={`translate(${x} ${y + 7 * sc})`}><g className="cat-fx-bfly-land"><g transform={`scale(${0.7 + sc * 0.2})`}><Butterfly hue="#ffb04d" /></g></g></g>;
    case "cloud":
      // A small grey rain cloud of gloom, right over its head.
      return (
        <g transform={`translate(${x} ${top - 8})`}><g className="cat-fx-dream">
          <g fill="#8fd0ff">{[-7, -1, 5].map((dx, i) => <g key={i} transform={`translate(${dx} 4)`}><path className="cat-fx-rain" style={{ animationDelay: `${i * 0.25}s` }} d="M 0 0 C 0.8 1.4 1.2 2.2 1.2 2.8 C 1.2 3.6 0.6 4.2 0 4.2 C -0.6 4.2 -1.2 3.6 -1.2 2.8 C -1.2 2.2 -0.8 1.4 0 0 Z" /></g>)}</g>
          <path d="M -12 2 C -16 2 -16 -5 -11 -5 C -11 -10 -3 -11 -1 -7 C 2 -12 11 -10 10 -4 C 15 -4 15 2 11 2 Z" fill="#a7a3b4" stroke="#7d7890" strokeWidth={0.7} />
        </g></g>
      );
    case "bulb":
      return (
        <g transform={`translate(${x + 2} ${top - 6})`}><g className="cat-fx-pop">
          <circle cx={0} cy={-6} r={9} fill="#ffe27a" opacity={0.35} className="cat-fx-glow" />
          <path d="M 0 -12 C 4.6 -12 6.6 -8.6 6.6 -6 C 6.6 -3 4 -1.6 3.4 1 L -3.4 1 C -4 -1.6 -6.6 -3 -6.6 -6 C -6.6 -8.6 -4.6 -12 0 -12 Z" fill="#ffd23f" stroke="#a6800c" strokeWidth={0.8} />
          <rect x={-3} y={1.4} width={6} height={3.4} rx={0.8} fill="#b8b4c4" stroke="#7d7890" strokeWidth={0.6} />
          <path d="M -2 -8 C -1 -9.6 1 -9.6 2 -8" stroke="#fff" strokeWidth={0.9} fill="none" strokeLinecap="round" opacity={0.8} />
          <path d="M -11 -10 L -8.4 -8.6 M 11 -10 L 8.4 -8.6 M 0 -17.4 L 0 -14.8 M -9.6 -2 L -7 -2.6 M 9.6 -2 L 7 -2.6" stroke="#ffb21e" strokeWidth={1.2} strokeLinecap="round" />
        </g></g>
      );
    case "puff":
      // Steam out of both ears: very, very annoyed.
      return (
        <g transform={`translate(${x} ${y - 16 * sc})`} fill="#ffffff" stroke="#b9b4c6" strokeWidth={0.7}>
          {[-1, 1].map((sd) => (
            <g key={sd} transform={`translate(${sd * 18 * sc} 0) scale(${sd} 1)`}>
              {[0, 1].map((i) => <g key={i} className="cat-fx-puff" style={{ animationDelay: `${i * 0.45}s` }}><circle cx={4} cy={-2} r={3.2} /><circle cx={7.4} cy={-4.4} r={2.4} /></g>)}
            </g>
          ))}
        </g>
      );
    case "dust":
      // A thump on the floor raises a little dust either side.
      return (
        <g fill="#cfc8bb" opacity={0.9}>
          {[[cat.build === "chunky" ? 30 : 46, -1], [cat.build === "chunky" ? 178 : 162, 1]].map(([dx, sd]) => (
            <g key={dx} transform={`translate(${dx} 158) scale(${sd} 1)`}><g className="cat-fx-dust">
              <circle cx={0} cy={0} r={4.4} /><circle cx={5} cy={-2.4} r={3.2} /><circle cx={8.6} cy={0.6} r={2.6} />
            </g></g>
          ))}
        </g>
      );
    case "zoom":
      // Speed lines streaming off behind it.
      return (
        <g transform={`translate(${x - 120} ${y + 36})`} stroke="var(--text-muted)" strokeLinecap="round" opacity={0.7}>
          {[[-10, 1.4], [0, 1], [10, 1.2], [20, 0.8]].map(([dy, w], i) => <path key={i} className="cat-fx-zoom" style={{ animationDelay: `${i * 0.08}s` }} d={`M 0 ${dy} L 22 ${dy}`} strokeWidth={w} />)}
        </g>
      );
    default:
      return <EffectLayer effect={effect} />;
  }
}

/** Props sit in the drawing with the cat, placed for its pose. */
function PropLayer({ cat, view }: { cat: CatDef; view: CatView }) {
  const { prop, pose, propBump } = view;
  if (!prop) return null;
  const { x: hx, y: hy, sc } = headAt(cat, pose);
  const fat = cat.build === "chunky";
  const p = cat.palette;
  if (prop === "book") {
    if (pose !== "sit") return null;
    // Held up in both paws; we see its cover. Raised over the face when shy.
    const by = fat ? 108 : 102;
    return (
      <g transform={`translate(112 ${by})`}>
        <g className={`cat-prop-book${view.shy ? " is-up" : ""}`}>
          <g key={propBump} className={propBump ? "cat-prop-book-peek" : undefined}>
            <path d="M 0 -1 L -21 -4 L -22 17 L 0 20 Z" fill="#7d2e3a" stroke="#4a1820" strokeWidth={0.8} strokeLinejoin="round" />
            <path d="M 0 -1 L 21 -4 L 22 17 L 0 20 Z" fill="#8f3644" stroke="#4a1820" strokeWidth={0.8} strokeLinejoin="round" />
            <path d="M -1.4 -1 L 1.4 -1 L 1.4 20 L -1.4 20 Z" fill="#5a1f29" />
            <path d="M 5 3 L 17 1.4 M 5 6 L 14 4.8" stroke="#e8c36a" strokeWidth={1.2} strokeLinecap="round" />
            <path d="M -17 1.6 L -5 3 L -5 9 L -17 7.8 Z" fill="none" stroke="#e8c36a" strokeWidth={0.8} />
            <path d="M -20 -4.4 L 0 -1.6 L 20 -4.4" fill="none" stroke="#f6efe0" strokeWidth={1.4} />
            {/* paws holding it */}
            <ellipse cx={-21} cy={12} rx={4.6} ry={5.6} fill={p.light ?? p.fur} stroke={p.edge} strokeWidth={0.6} />
            <ellipse cx={21} cy={12} rx={4.6} ry={5.6} fill={p.light ?? p.fur} stroke={p.edge} strokeWidth={0.6} />
          </g>
        </g>
      </g>
    );
  }
  if (prop === "bowl" || prop === "empty-bowl") {
    const full = prop === "bowl" && !view.stuffed;
    const bx = pose === "sit" ? 168 : pose === "crouch" ? hx + 8 : pose === "lie" ? hx + 26 : 170;
    return (
      <g transform={`translate(${bx} 160) scale(1.55)`}>
        <g key={propBump} className={propBump ? "cat-prop-rattle" : undefined}>
          {full && <path d="M -10 -7 C -8 -13 8 -13 10 -7 Z" fill="#9a5b2e" />}
          {full && <><circle cx={-4} cy={-9.4} r={1.4} fill="#c07a3e" /><circle cx={3} cy={-10} r={1.3} fill="#c07a3e" /><circle cx={0} cy={-8} r={1.2} fill="#7d4622" /></>}
          <path d="M -13 -7 L 13 -7 L 10 0 L -10 0 Z" fill="#4f8fd6" stroke="#2c5d99" strokeWidth={0.8} strokeLinejoin="round" />
          <ellipse cx={0} cy={-7} rx={13} ry={2.2} fill="#78b0ee" stroke="#2c5d99" strokeWidth={0.8} />
          <path d="M -6 -3.4 C -4 -1.6 -1 -1.6 0 -3.4 C 1 -1.6 4 -1.6 6 -3.4" fill="none" stroke="#fff" strokeWidth={0.9} opacity={0.8} />
        </g>
      </g>
    );
  }
  if (prop === "box") {
    if (pose !== "sit") return null;
    // Always one size too small. Marmalade spills over both sides.
    const w = fat ? 66 : 70, top = fat ? 116 : 112;
    return (
      <g transform={`translate(112 0)`}>
        <g key={propBump} className={propBump ? "cat-prop-wobble" : undefined}>
          <path d={`M ${-w / 2} ${top} L ${-w / 2 - 12} ${top - 12} L ${-w / 2 + 6} ${top - 9} L ${-w / 2 + 10} ${top} Z`} fill="#b98448" stroke="#7a5228" strokeWidth={0.8} strokeLinejoin="round" />
          <path d={`M ${w / 2} ${top} L ${w / 2 + 12} ${top - 12} L ${w / 2 - 6} ${top - 9} L ${w / 2 - 10} ${top} Z`} fill="#b98448" stroke="#7a5228" strokeWidth={0.8} strokeLinejoin="round" />
          <rect x={-w / 2} y={top} width={w} height={161 - top} rx={1.5} fill="#d39d5c" stroke="#7a5228" strokeWidth={0.9} />
          <rect x={-w / 2} y={top} width={w} height={4} fill="#b98448" />
          <rect x={-5} y={top} width={10} height={161 - top} fill="#e6c27e" opacity={0.75} />
          <path d={`M ${-w / 2 + 7} ${top + 16} l 6 0 m -3 -3 l 0 6`} stroke="#7a5228" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
          <path d={`M ${w / 2 - 15} ${top + 30} l 8 -4 m -6 7 l 8 -4`} stroke="#7a5228" strokeWidth={0.9} strokeLinecap="round" opacity={0.6} />
        </g>
      </g>
    );
  }
  if (prop === "yarn") {
    const at: [number, number] = pose === "sprawl" ? [hx - 30, hy - 40] : pose === "sit" ? [156, 152] : [hx + 28, 152];
    return (
      <g transform={`translate(${at[0]} ${at[1]}) scale(1.25)`}>
        <g key={propBump} className={propBump ? (pose === "sprawl" ? "cat-prop-bat" : "cat-prop-roll") : "cat-prop-idle"}>
          <path d="M 4 6 C 12 10 18 6 24 9 C 28 11 30 8 33 9" fill="none" stroke="#e86a92" strokeWidth={1.2} strokeLinecap="round" />
          <circle r={8} fill="#f07fa3" stroke="#b8466c" strokeWidth={0.8} />
          <path d="M -7 -3 C -2 -6 4 -6 7 -2 M -7.6 1 C -2 -2 4 -1 7.6 2 M -5 5.6 C -1 3 3 3 5.4 5.6 M -3 -7.4 C -6 -2 -5 3 -1 7.6" fill="none" stroke="#b8466c" strokeWidth={0.8} opacity={0.8} />
          <circle cx={-2.6} cy={-3} r={1.8} fill="#fff" opacity={0.35} />
        </g>
      </g>
    );
  }
  if (prop === "laser") {
    return (
      <g className="cat-prop-laser" style={{ transformBox: "view-box" } as React.CSSProperties}>
        <circle r={6} fill="#ff2a2a" opacity={0.18} />
        <circle r={2.2} fill="#ff2a2a" />
        <circle r={0.9} fill="#fff" opacity={0.8} />
      </g>
    );
  }
  if (prop === "tea") {
    if (pose !== "sit") return null;
    const by = fat ? 112 : 106;
    return (
      <g transform={`translate(112 ${by})`}>
        <g key={propBump} className={propBump ? "cat-prop-sip" : undefined}>
          <g fill="none" stroke="#ffffff" strokeWidth={1.1} strokeLinecap="round" opacity={0.8}>
            <path className="cat-prop-steam" d="M -3 -6 C -5 -9 -1 -11 -3 -15" /><path className="cat-prop-steam" style={{ animationDelay: ".6s" }} d="M 3 -6 C 1 -9 5 -11 3 -15" />
          </g>
          <ellipse cx={0} cy={9} rx={14} ry={2.6} fill="#f3eee6" stroke="#b8ab96" strokeWidth={0.7} />
          <path d="M -9 -4 L 9 -4 C 9 3 6 8 0 8 C -6 8 -9 3 -9 -4 Z" fill="#fbf8f2" stroke="#b8ab96" strokeWidth={0.8} strokeLinejoin="round" />
          <path d="M 9 -2 C 14 -2 14 4 8 4" fill="none" stroke="#b8ab96" strokeWidth={1.4} />
          <ellipse cx={0} cy={-4} rx={9} ry={1.8} fill="#8a5a3a" />
          <path d="M -6 1 L 6 1" stroke="#7fa7d6" strokeWidth={1.2} />
          <ellipse cx={-13} cy={6} rx={4.4} ry={5.2} fill={p.light ?? p.fur} stroke={p.edge} strokeWidth={0.6} />
          <ellipse cx={13} cy={6} rx={4.4} ry={5.2} fill={p.light ?? p.fur} stroke={p.edge} strokeWidth={0.6} />
        </g>
      </g>
    );
  }
  if (prop === "notes") {
    if (pose !== "sit") return null;
    const by = fat ? 110 : 104;
    return (
      <g transform={`translate(108 ${by}) rotate(-8)`}>
        <rect x={-14} y={-6} width={26} height={30} rx={1.5} fill="#fdfbf4" stroke="#8a7d68" strokeWidth={0.8} />
        <rect x={-6} y={-8.4} width={10} height={4} rx={1} fill="#b8ab96" />
        <g stroke="#9db4d6" strokeWidth={0.7}>{[2, 7, 12, 17].map((yy) => <path key={yy} d={`M -10 ${yy} L 8 ${yy}`} />)}</g>
        <path className="cat-prop-scribble" d="M -10 1 C -8 -1 -6 3 -4 1 C -2 -1 0 3 2 1" fill="none" stroke="#3a3346" strokeWidth={0.8} strokeLinecap="round" />
        <g key={propBump} className="cat-prop-pencil">
          <g transform="translate(6 6) rotate(30)">
            <rect x={-1.4} y={-14} width={2.8} height={13} fill="#ffcc4d" stroke="#a6800c" strokeWidth={0.5} />
            <path d="M -1.4 -1 L 1.4 -1 L 0 2.6 Z" fill="#e8c9a0" /><rect x={-1.4} y={-16} width={2.8} height={2.2} fill="#f08aa0" />
          </g>
          <ellipse cx={8} cy={8} rx={4.4} ry={5} fill={p.light ?? p.fur} stroke={p.edge} strokeWidth={0.6} />
        </g>
        <ellipse cx={-14} cy={16} rx={4.4} ry={5} fill={p.light ?? p.fur} stroke={p.edge} strokeWidth={0.6} />
      </g>
    );
  }
  if (prop === "feather") {
    // A wand dangling a feather from above, swinging; batted with each bump.
    const at: [number, number] = pose === "sit" ? [148, 32] : [hx + 14, hy - 50];
    return (
      <g transform={`translate(${at[0]} ${at[1]})`}>
        <path d="M 30 -30 L 4 -6" stroke="#8a5a3a" strokeWidth={1.6} strokeLinecap="round" />
        <g className="cat-prop-dangle" style={{ transformOrigin: "4px -6px" }}>
          <g key={propBump} className={propBump ? "cat-prop-batted" : undefined} style={{ transformOrigin: "4px -6px" }}>
            <path d="M 4 -6 L 4 22" stroke="#9a92a8" strokeWidth={0.6} />
            <g transform="translate(4 22)">
              <path d="M 0 0 C -4 4 -4 12 0 18 C 4 12 4 4 0 0 Z" fill="#5ec2b7" />
              <path d="M 0 2 L 0 18 M 0 6 L -2.4 9 M 0 9 L 2.4 12 M 0 12 L -2 14.6" stroke="#2f8a80" strokeWidth={0.6} />
            </g>
          </g>
        </g>
      </g>
    );
  }
  if (prop === "mouse") {
    const at: [number, number] = pose === "sit" ? [158, 154] : [hx + 30, 154];
    return (
      <g transform={`translate(${at[0]} ${at[1]}) scale(1.5)`}>
        <g key={propBump} className={propBump ? "cat-prop-scurry" : "cat-prop-idle"}>
          <path d="M -7 3 C -14 4 -16 0 -20 2" fill="none" stroke="#f08aa0" strokeWidth={0.9} strokeLinecap="round" />
          <path d="M -8 4 C -8 -3 0 -6 8 2 C 9 4 8 5 6 5 L -6 5 C -7.4 5 -8 4.6 -8 4 Z" fill="#a9a3b6" stroke="#6f6880" strokeWidth={0.6} />
          <circle cx={1} cy={-2.6} r={2.4} fill="#c7c1d2" stroke="#6f6880" strokeWidth={0.6} />
          <circle cx={1} cy={-2.6} r={1.2} fill="#f6b6c2" />
          <circle cx={5} cy={0.6} r={0.6} fill="#2a2730" /><circle cx={8.4} cy={3} r={0.7} fill="#f08aa0" />
        </g>
      </g>
    );
  }
  void sc;
  return null;
}

/** Things drawn behind the cat: a cushion to sit or sleep on. */
function PropBack({ cat, view }: { cat: CatDef; view: CatView }) {
  if (view.prop !== "cushion") return null;
  const w = cat.build === "chunky" ? 76 : 62;
  return (
    <g key={view.propBump} className={view.propBump ? "cat-prop-squash" : undefined} style={{ transformOrigin: "104px 162px" }}>
      <path d={`M ${104 - w} 156 C ${104 - w} 148 ${104 - w + 8} 146 104 146 C ${104 + w - 8} 146 ${104 + w} 148 ${104 + w} 156 C ${104 + w} 163 ${104 + w - 8} 165 104 165 C ${104 - w + 8} 165 ${104 - w} 163 ${104 - w} 156 Z`} fill="#b48ad8" stroke="#7a52a3" strokeWidth={0.9} />
      <path d={`M ${104 - w + 10} 150 C 90 148 118 148 ${104 + w - 10} 150`} fill="none" stroke="#d6bdf0" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
      <circle cx={104} cy={156} r={1.6} fill="#7a52a3" />
      <path d={`M ${104 - w} 156 l -4 -2 m 4 2 l -4 2 M ${104 + w} 156 l 4 -2 m -4 2 l 4 2`} stroke="#e8c36a" strokeWidth={1.2} strokeLinecap="round" />
    </g>
  );
}

/** Seconds per stride at an ordinary walk (matches --gait in globals.css). */
const GAIT_S: Record<string, number> = { black: 0.92, orange: 1.3, white: 0.62 };
const NO_EXTRAS: CatExtras = {};
/** From this leg speed up, a walk becomes a gallop. */
const RUN_GAIT = 1.65;

/** Every cat wears a party hat on the birthday (and purrs more). */
export function useHatDay() {
  const hers = useSyncExternalStore(subscribeLetter, getLetter, () => null) !== null;
  return useSyncExternalStore(subscribeClock, () => hatDay(new Date(), readPreviewFlag()), () => false) && hers;
}

export function CatSvg({ cat, view: v0, walking = false, size = 200, label, gait = 1, extras = NO_EXTRAS }: { cat: CatDef; view: CatView; walking?: boolean; size?: number; label?: string; /** Leg speed: above 1 trots or runs. */ gait?: number; extras?: CatExtras }) {
  const poses: Pose[] = ["sit", "lie", "curl", "stretch", "walk", "sprawl", "crouch"];
  // Older callers build views without the newer fields.
  const view: CatView = { ...DEFAULT_VIEW, ...v0 };
  const id = "cat" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const paints = useMemo<Paints>(() => ({ body: (pose) => `url(#${id}-${pose})`, head: `url(#${id}-head)`, headP: `url(#${id}-headp)`, id }), [id]);
  const h = size * 0.85;
  // Tails and hops reach outside the drawing's box, so the true-colour canvas reaches further.
  const { svgRef, canvas } = useTrueColour(size, h, 0.3, true);
  const party = useHatDay();
  const festive = useFestive().on;
  const worn = useMemo(() => {
    if (party && !extras.hat) return { ...extras, hat: true };
    // At Christmas each cat dresses up: Ink the reindeer, Marmalade as Santa, Quill the elf.
    if (festive && !extras.hat && !extras.santa && !extras.costume) return { ...extras, costume: COSTUME[cat.id] };
    return extras;
  }, [party, festive, extras, cat.id]);
  return (
    <ExtrasContext.Provider value={worn}>
    <PaintContext.Provider value={paints}>
    <span className="cat-art relative inline-block">
    <svg ref={svgRef} viewBox="0 0 200 170" width={size} height={h} className={`cat-svg cat--${cat.id} block overflow-visible${view.shadow ? " is-shadow" : ""}${view.stuffed ? " is-stuffed" : ""}`} role="img" aria-label={label ?? cat.label}
      style={gait !== 1 ? ({ "--gait": `${(GAIT_S[cat.id] ?? 1) / gait}s` } as React.CSSProperties) : undefined}>
      <PaintDefs id={id} p={cat.palette} />
      <PropBack cat={cat} view={view} />
      <ellipse className="cat-ground" cx={104} cy={160.5} rx={cat.build === "chunky" ? 72 : 50} ry={3.6} fill="var(--text)" opacity={0.1} />
      <g className={`cat-body-art${view.chase ? " cat-chase" : ""}`}>
      <g key={`s${view.stumble}`} className={view.stumble ? "cat-stumble" : undefined}>
      <g key={`j${view.jiggle}`} className={view.jiggle ? "cat-jiggle" : undefined}>
      <g className={`${view.hop ? "cat-hop" : ""} ${view.purr ? "cat-purr" : ""}`}>
        {poses.map((pose) => (
          <g key={pose} className={`cat-pose cat-pose-${pose} ${view.pose === pose ? "" : "is-hidden"}`} aria-hidden={view.pose !== pose}>
            {pose === "sit" && <Sit cat={cat} v={view} />}
            {pose === "lie" && <Lie cat={cat} v={view} />}
            {pose === "curl" && <Curl cat={cat} v={view} />}
            {pose === "stretch" && <Stretch cat={cat} v={view} />}
            {pose === "walk" && <Walk cat={cat} v={view} walking={walking} running={walking && gait >= RUN_GAIT} />}
            {pose === "sprawl" && <Sprawl cat={cat} v={view} />}
            {pose === "crouch" && <Crouch cat={cat} v={view} />}
          </g>
        ))}
      </g>
      </g>
      </g>
      </g>
      <PropLayer cat={cat} view={view} />
      {view.shadow && <GlowEyes cat={cat} view={view} id={id} />}
      <HeadFx cat={cat} pose={view.pose} effect={view.effect} />
    </svg>
    {canvas}
    </span>
    </PaintContext.Provider>
    </ExtrasContext.Provider>
  );
}
