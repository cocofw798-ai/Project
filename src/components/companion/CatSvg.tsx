import type { CatDef, CatPalette } from "./cats";

export type Pose = "sit" | "lie" | "curl" | "stretch" | "walk" | "sprawl";
export type Eyes = "open" | "blink" | "half" | "closed" | "happy" | "wide";
export type Mouth = "normal" | "yawn" | "lick" | "open" | "smile";
export type Effect = null | "sparkle" | "hearts" | "question" | "note" | "dots" | "exclaim" | "bubbles" | "puff" | "mote";
export type Ears = "neutral" | "forward" | "back" | "droop";
export type Prop = null | "book" | "clipboard" | "magnifier" | "flask";
export type TailMood = "idle" | "thump" | "up" | "flick";

export type CatView = {
  pose: Pose;
  eyes: Eyes;
  look: -1 | 0 | 1;
  /** 1 = looking down (at a book, the floor). */
  lookY: 0 | 1;
  mouth: Mouth;
  tilt: number;
  pawUp: boolean;
  /** A small paw movement: turning a page, writing, a lazy swat. */
  pawTap: boolean;
  glassesUp: boolean;
  effect: Effect;
  hop: boolean;
  purr: boolean;
  ears: Ears;
  /** Each change of `n` replays an ear twitch on `side`. */
  earTwitch: { side: "l" | "r"; n: number } | null;
  tail: TailMood;
  prop: Prop;
  writing: boolean;
  /** Each increment flips one page of the book. */
  page: number;
  /** Each increment plays one small head nod. */
  nod: number;
};

export const DEFAULT_VIEW: CatView = {
  pose: "sit", eyes: "open", look: 0, lookY: 0, mouth: "normal", tilt: 0, pawUp: false, pawTap: false, glassesUp: false, effect: null, hop: false, purr: false,
  ears: "neutral", earTwitch: null, tail: "idle", prop: null, writing: false, page: 0, nod: 0,
};

const SW = 1.6; // outline width: a fine edge, not a cartoon outline

/* ---------- Geometry per build ----------
 * Ink and Quill are slim, long-legged cats; Marmalade is a big, round one.
 * Head positions are exported so touch.ts can tell a tap on the head apart. */
export type Build = "slim" | "chunky";
export const HEAD_POS: Record<Build, Record<Pose, [x: number, y: number, scale: number, rotate: number]>> = {
  slim: { sit: [100, 56, 1, 0], lie: [78, 112, 0.95, 0], curl: [80, 140, 0.8, -12], sprawl: [60, 126, 0.9, -14], stretch: [152, 126, 0.85, 0], walk: [150, 84, 0.9, 0] },
  chunky: { sit: [100, 62, 1.05, 0], lie: [76, 106, 1, 0], curl: [78, 136, 0.9, -12], sprawl: [58, 118, 0.95, -14], stretch: [152, 124, 0.95, 0], walk: [154, 82, 0.95, 0] },
};
export const HEAD_RADIUS: Record<Build, number> = { slim: 22, chunky: 27 };

/** Mirror an absolute-coordinate path (M/L/C/Q/Z) left to right around x = 0. */
function mirror(d: string): string {
  return d.replace(/([MLCQ])([^MLCQZ]*)/g, (_, cmd: string, args: string) => {
    const n = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    return cmd + " " + n.map((v, i) => (i % 2 === 0 ? -v : v)).join(" ") + " ";
  });
}

const HEADS = {
  slim: {
    shape: "M 0 -17 C 11 -17 18 -11 18.5 -3 C 19.5 1 20.5 5 18 8 C 14 12.5 7 14 0 14 C -7 14 -14 12.5 -18 8 C -20.5 5 -19.5 1 -18.5 -3 C -18 -11 -11 -17 0 -17 Z",
    ear: "M -18.5 -5 C -19.5 -16 -18 -26 -15.5 -33 C -14.8 -34.6 -13.6 -34.6 -12.6 -33.4 C -9 -28 -6.5 -22 -4.5 -16 Z",
    inner: "M -16 -9 C -16.5 -17 -15.5 -24 -14.2 -29 C -11.5 -25 -9.5 -21 -8 -16.5 Z",
    eyeX: 7.6, eyeY: -2, eyeW: 4.7, eyeH: 3.5, noseY: 4.5, whiskerX: 30,
  },
  chunky: {
    shape: "M 0 -16 C 13 -16 21 -11 23 -3 C 27 0 28 6 24 9 C 19 14 10 16 0 16 C -10 16 -19 14 -24 9 C -28 6 -27 0 -23 -3 C -21 -11 -13 -16 0 -16 Z",
    ear: "M -21.5 -5 C -22.5 -14 -21 -21.5 -18 -26.5 C -17 -28 -15.4 -28 -14.4 -26.8 C -11.5 -23 -9.2 -18.5 -7.5 -14 Z",
    inner: "M -19 -8.5 C -19.5 -14.5 -18.6 -19.5 -16.8 -23 C -14.6 -20.4 -12.8 -17 -11.5 -13.5 Z",
    eyeX: 9.2, eyeY: -1, eyeW: 4.6, eyeH: 3.3, noseY: 5.5, whiskerX: 36,
  },
} satisfies Record<Build, unknown>;

/* ---------- Head (front-facing, shared by every pose) ---------- */

function Eye({ side, h, p, eyes, look, lookY }: { side: -1 | 1; h: (typeof HEADS)["slim"]; p: CatPalette; eyes: Eyes; look: number; lookY: number }) {
  const cx = side * h.eyeX, cy = h.eyeY, w = h.eyeW, e = h.eyeH;
  const inner = [cx - side * w, cy + e * 0.25], outer = [cx + side * w, cy - e * 0.35];
  if (eyes === "closed") return <path d={`M ${inner[0]} ${inner[1]} Q ${cx} ${cy + e * 1.1} ${outer[0]} ${outer[1]}`} fill="none" stroke={p.outline} strokeWidth={1.5} strokeLinecap="round" />;
  if (eyes === "happy") return <path d={`M ${cx - w} ${cy + 1.2} Q ${cx} ${cy - e * 1.3} ${cx + w} ${cy + 1.2}`} fill="none" stroke={p.outline} strokeWidth={1.5} strokeLinecap="round" />;
  const almond = `M ${inner[0]} ${inner[1]} Q ${cx} ${cy - e * 1.35} ${outer[0]} ${outer[1]} Q ${cx} ${cy + e * 1.15} ${inner[0]} ${inner[1]} Z`;
  const cls = `cat-eye${eyes === "blink" ? " is-closed" : eyes === "half" ? " is-half" : eyes === "wide" ? " is-wide" : ""}`;
  return (
    <g className={cls}>
      <path d={almond} fill={p.eye} stroke={p.outline} strokeWidth={1.1} strokeLinejoin="round" />
      <g className="cat-pupils" style={{ transform: `translate(${look * 1.4}px, ${lookY * 1.2}px)` }}>
        <ellipse cx={cx} cy={cy} rx={eyes === "wide" ? 2.5 : 1.25} ry={e * 0.82} fill="#141118" />
        <circle cx={cx + 1.3} cy={cy - 1.2} r={0.85} fill="#ffffff" opacity={0.9} />
      </g>
    </g>
  );
}

function Ear({ side, h, p, twitchKey }: { side: "l" | "r"; h: (typeof HEADS)["slim"]; p: CatPalette; twitchKey?: number }) {
  const f = side === "l" ? (d: string) => d : mirror;
  return (
    <g key={twitchKey} className={`cat-ear cat-ear-${side}${twitchKey !== undefined ? " is-twitching" : ""}`}>
      <path d={f(h.ear)} fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
      <path d={f(h.inner)} fill={p.innerEar} />
    </g>
  );
}

function Head({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const h = HEADS[cat.build];
  const tw = v.earTwitch;
  const ny = h.noseY;
  const wx = h.whiskerX;
  return (
    <g className={`cat-head ears-${v.ears}`} style={{ transform: `rotate(${v.tilt}deg) translate(${v.look * 1.2}px, ${v.lookY * 2}px)` }}>
      <g key={v.nod} className={v.nod ? "cat-nod" : undefined}>
        <Ear side="l" h={h} p={p} twitchKey={tw?.side === "l" ? tw.n : undefined} />
        <Ear side="r" h={h} p={p} twitchKey={tw?.side === "r" ? tw.n : undefined} />
        <path d={h.shape} fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
        {p.muzzle && <path d={`M -7 ${ny + 1} C -7 ${ny - 3} -2 ${ny - 2} 0 ${ny + 1.5} C 2 ${ny - 2} 7 ${ny - 3} 7 ${ny + 1} C 7 ${ny + 6} 2 ${ny + 7.5} 0 ${ny + 7.5} C -2 ${ny + 7.5} -7 ${ny + 6} -7 ${ny + 1} Z`} fill={p.muzzle} />}
        {p.stripes && (
          <g stroke={p.stripes} strokeWidth={1.8} strokeLinecap="round" fill="none">
            <path d="M -5 -15 Q -4 -11 -2.5 -9" /><path d="M 0 -16 L 0 -10" /><path d="M 5 -15 Q 4 -11 2.5 -9" />
            <path d={`M ${-h.eyeX * 2.6} -1 L ${-h.eyeX * 2.05} 0.5`} /><path d={`M ${-h.eyeX * 2.55} 4 L ${-h.eyeX * 2.05} 4.5`} />
            <path d={`M ${h.eyeX * 2.6} -1 L ${h.eyeX * 2.05} 0.5`} /><path d={`M ${h.eyeX * 2.55} 4 L ${h.eyeX * 2.05} 4.5`} />
          </g>
        )}
        {(v.eyes === "happy" || v.purr) && (
          <g fill={p.blush} opacity={0.45}><ellipse cx={-h.eyeX - 3} cy={ny + 2} rx={3} ry={1.6} /><ellipse cx={h.eyeX + 3} cy={ny + 2} rx={3} ry={1.6} /></g>
        )}
        <Eye side={-1} h={h} p={p} eyes={v.eyes} look={v.look} lookY={v.lookY} />
        <Eye side={1} h={h} p={p} eyes={v.eyes} look={v.look} lookY={v.lookY} />
        <path d={`M -2.6 ${ny} Q 0 ${ny - 0.9} 2.6 ${ny} Q 0.9 ${ny + 2.8} 0 ${ny + 2.8} Q -0.9 ${ny + 2.8} -2.6 ${ny} Z`} fill={p.nose} className={v.effect === "bubbles" || v.lookY ? "cat-sniff" : undefined} />
        {v.mouth === "yawn" ? (
          <g>
            <ellipse cx={0} cy={ny + 7} rx={3.4} ry={4.2} fill="#5e2430" stroke={p.outline} strokeWidth={1} />
            <ellipse cx={0} cy={ny + 9} rx={2} ry={1.5} fill="#e88a9b" />
          </g>
        ) : v.mouth === "open" ? (
          <path d={`M -3.2 ${ny + 4.5} Q 0 ${ny + 9.5} 3.2 ${ny + 4.5} Z`} fill="#5e2430" stroke={p.outline} strokeWidth={1} strokeLinejoin="round" />
        ) : (
          <path d={`M 0 ${ny + 2.8} L 0 ${ny + 4} M -3.6 ${ny + 4.6} Q -1.7 ${ny + (v.mouth === "smile" ? 7.4 : 6.2)} 0 ${ny + 4} Q 1.7 ${ny + (v.mouth === "smile" ? 7.4 : 6.2)} 3.6 ${ny + 4.6}`} fill="none" stroke={p.outline} strokeWidth={1.1} strokeLinecap="round" />
        )}
        {v.mouth === "lick" && <path d={`M -1.5 ${ny + 5} Q 0 ${ny + 9} 1.5 ${ny + 5} Z`} fill="#e88a9b" />}
        <g stroke={p.whisker} strokeWidth={0.7} strokeLinecap="round" fill="none" opacity={0.8}>
          <path d={`M -5 ${ny + 2.5} Q ${-wx * 0.6} ${ny - 0.5} ${-wx} ${ny - 1.5}`} /><path d={`M -5 ${ny + 3.5} Q ${-wx * 0.6} ${ny + 3.5} ${-wx} ${ny + 4}`} /><path d={`M -5 ${ny + 4.5} Q ${-wx * 0.6} ${ny + 7} ${-wx + 2} ${ny + 9}`} />
          <path d={`M 5 ${ny + 2.5} Q ${wx * 0.6} ${ny - 0.5} ${wx} ${ny - 1.5}`} /><path d={`M 5 ${ny + 3.5} Q ${wx * 0.6} ${ny + 3.5} ${wx} ${ny + 4}`} /><path d={`M 5 ${ny + 4.5} Q ${wx * 0.6} ${ny + 7} ${wx - 2} ${ny + 9}`} />
        </g>
        {cat.accessory === "glasses" && (
          <g style={{ transform: `translateY(${v.glassesUp ? -2.5 : v.lookY ? 1.2 : 0}px)`, transition: "transform 260ms ease" }} fill="none" stroke="#d9b45e" strokeWidth={1.2}>
            <circle cx={-h.eyeX} cy={h.eyeY} r={6.4} fill="rgba(255,255,255,0.08)" />
            <circle cx={h.eyeX} cy={h.eyeY} r={6.4} fill="rgba(255,255,255,0.08)" />
            <path d={`M -1.4 ${h.eyeY - 1} Q 0 ${h.eyeY - 2.6} 1.4 ${h.eyeY - 1}`} />
            <path d={`M ${-h.eyeX - 6.4} ${h.eyeY - 1} L -18.5 ${h.eyeY - 2.5}`} /><path d={`M ${h.eyeX + 6.4} ${h.eyeY - 1} L 18.5 ${h.eyeY - 2.5}`} />
          </g>
        )}
      </g>
    </g>
  );
}

function PlacedHead({ cat, v, pose, still }: { cat: CatDef; v: CatView; pose: Pose; still?: boolean }) {
  const [x, y, sc, rot] = HEAD_POS[cat.build][pose];
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}><Head cat={cat} v={still ? { ...v, look: 0, lookY: 0, tilt: 0 } : v} /></g>;
}

/** A tail: an outline stroke under a fur stroke. Slim cats get long thin tails, Marmalade a thick one. */
function Tail({ d, cat, className, tip }: { d: string; cat: CatDef; className: string; tip?: string }) {
  const p = cat.palette;
  const w = cat.build === "chunky" ? 9.5 : 5.6;
  const seg = (path: string) => (
    <>
      <path d={path} fill="none" stroke={p.outline} strokeWidth={w + SW * 1.6} strokeLinecap="round" />
      <path d={path} fill="none" stroke={p.fur} strokeWidth={w} strokeLinecap="round" />
    </>
  );
  return <g className={className}>{seg(d)}{tip && <g className="cat-tail-tip">{seg(tip)}</g>}</g>;
}

const COAT = { fill: "#e6eef6", edge: "#8b9bb0" };
const line = (p: CatPalette) => ({ stroke: p.outline, strokeWidth: SW, strokeLinejoin: "round" as const });

/* ---------- Sitting tails: each cat holds its tail differently ---------- */

function SitTail({ cat, v, front }: { cat: CatDef; v: CatView; front: boolean }) {
  const style = v.tail === "up" ? "up" : cat.sitTail;
  // The wrapped tail lies over the front paws, so it is drawn in front of them.
  if (style === "wrap") {
    if (!front) return null;
    return <Tail cat={cat} d="M 124 154 C 134 166 112 168 96 167 C 84 166 76 164 72 159" tip="M 73 159 C 65 156 63 150 66 146" className={`cat-tail-wrap${v.tail === "flick" ? " is-flicking" : ""}`} />;
  }
  if (front) return null;
  if (style === "up") return <Tail cat={cat} d="M 124 150 C 148 148 158 122 154 100 C 151 86 140 82 138 93" className={`cat-tail-up${v.tail === "flick" ? " is-flicking" : ""}`} />;
  // "floor": lies flat along the ground and thumps when the cat is mildly interested
  return <Tail cat={cat} d="M 136 154 C 156 160 172 160 188 152" className={`cat-tail-floor${v.tail === "thump" ? " is-thumping" : v.tail === "flick" ? " is-flicking" : ""}`} />;
}

/* ---------- Poses ---------- */

function Leg({ x, y, w, h, p, shade, coat }: { x: number; y: number; w: number; h: number; p: CatPalette; shade?: boolean; coat?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={w / 2} fill={shade ? p.furShade : p.fur} {...line(p)} />
      {coat !== undefined && <path d={`M ${x - 1} ${y + 2} L ${x + w + 1} ${y + 2} L ${x + w + 1.5} ${y + coat} L ${x - 1.5} ${y + coat} Z`} fill={COAT.fill} stroke={COAT.edge} strokeWidth={1.2} strokeLinejoin="round" />}
      <ellipse cx={x + w / 2} cy={y + h} rx={w * 0.72} ry={w * 0.38} fill={shade ? p.furShade : p.fur} {...line(p)} />
    </g>
  );
}

function Sit({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const coat = cat.accessory === "coat";
  const paw = { transform: v.pawUp ? "translate(-3px,-36px) rotate(-12deg)" : v.pawTap ? "translate(-5px,-8px) rotate(-6deg)" : "none" };
  if (cat.build === "chunky") {
    return (
      <g>
        <SitTail cat={cat} v={v} front={false} />
        <ellipse cx={66} cy={156} rx={11} ry={5} fill={p.furShade} {...line(p)} />
        <ellipse cx={134} cy={156} rx={11} ry={5} fill={p.furShade} {...line(p)} />
        <g className="cat-breathe">
          <path d="M 88 74 C 70 80 60 100 58 120 C 56 142 64 160 86 160 L 114 160 C 136 160 144 142 142 120 C 140 100 130 80 112 74 Z" fill={p.fur} {...line(p)} />
          {p.belly && <path d="M 100 100 C 84 100 76 118 78 136 C 80 152 90 158 100 158 C 110 158 120 152 122 136 C 124 118 116 100 100 100 Z" fill={p.belly} />}
          {p.stripes && <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round"><path d="M 61 110 L 71 113" /><path d="M 59 124 L 70 126" /><path d="M 60 138 L 70 139" /><path d="M 139 110 L 129 113" /><path d="M 141 124 L 130 126" /><path d="M 140 138 L 130 139" /></g>}
        </g>
        <Leg x={85} y={126} w={12} h={32} p={p} />
        <g className={`cat-paw-lift${v.writing ? " is-writing" : ""}`} style={paw}><Leg x={103} y={126} w={12} h={32} p={p} /></g>
        <SitTail cat={cat} v={v} front />
        <PlacedHead cat={cat} v={v} pose="sit" />
      </g>
    );
  }
  return (
    <g>
      <SitTail cat={cat} v={v} front={false} />
      <g className="cat-breathe">
        <path d="M 92 64 C 86 70 80 84 80 98 C 80 106 76 112 72 122 C 66 136 66 154 78 160 L 122 160 C 134 154 134 136 128 122 C 124 112 120 106 120 98 C 120 84 114 70 108 64 Z" fill={p.fur} {...line(p)} />
        <g fill="none" stroke={p.furShade} strokeWidth={2} strokeLinecap="round"><path d="M 84 120 C 74 128 72 146 80 158" /><path d="M 116 120 C 126 128 128 146 120 158" /></g>
        <ellipse cx={76} cy={158} rx={8} ry={3.6} fill={p.furShade} {...line(p)} />
        <ellipse cx={124} cy={158} rx={8} ry={3.6} fill={p.furShade} {...line(p)} />
        {coat && (
          <g>
            <path d="M 91 66 C 85 72 80 86 80 98 C 80 106 76 112 72 122 C 67 135 67 150 76 157 L 124 157 C 133 150 133 135 128 122 C 124 112 120 106 120 98 C 120 86 115 72 109 66 L 100 84 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={1.4} strokeLinejoin="round" />
            <path d="M 91 67 L 96 83 L 89 80 Z" fill="#ffffff" stroke={COAT.edge} strokeWidth={1.1} strokeLinejoin="round" />
            <path d="M 109 67 L 104 83 L 111 80 Z" fill="#ffffff" stroke={COAT.edge} strokeWidth={1.1} strokeLinejoin="round" />
            <rect x={113} y={126} width={9} height={8} rx={1} fill="none" stroke={COAT.edge} strokeWidth={1.1} />
            <path d="M 115.5 129 L 115.5 122" stroke="#5a6fd6" strokeWidth={1.6} strokeLinecap="round" />
          </g>
        )}
      </g>
      <Leg x={88.5} y={104} w={9} h={54} p={p} coat={coat ? 32 : undefined} />
      <g className={`cat-paw-lift${v.writing ? " is-writing" : ""}`} style={paw}><Leg x={102.5} y={104} w={9} h={54} p={p} coat={coat ? 32 : undefined} /></g>
      <SitTail cat={cat} v={v} front />
      <PlacedHead cat={cat} v={v} pose="sit" />
    </g>
  );
}

function Lie({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const chunky = cat.build === "chunky";
  const tail = chunky ? "M 166 150 C 182 154 182 164 160 165 C 144 166 128 165 114 164" : "M 158 150 C 174 154 172 163 152 164 C 136 165 120 164 108 163";
  return (
    <g>
      <Tail cat={cat} d={tail} className={`cat-tail-still${v.tail === "thump" ? " is-thumping" : ""}`} />
      <g className="cat-breathe-slow">
        {chunky
          ? <path d="M 52 148 C 50 126 76 114 108 114 C 142 114 168 124 168 146 C 168 158 154 162 132 162 L 72 162 C 58 162 52 158 52 148 Z" fill={p.fur} {...line(p)} />
          : <path d="M 62 150 C 62 134 82 127 106 127 C 132 127 156 131 160 146 C 162 157 150 160 130 160 L 78 160 C 68 160 62 157 62 150 Z" fill={p.fur} {...line(p)} />}
        <path d={chunky ? "M 148 124 C 162 132 166 146 158 158" : "M 140 133 C 152 138 156 150 150 158"} fill="none" stroke={p.furShade} strokeWidth={1.8} strokeLinecap="round" />
        {p.stripes && <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round"><path d="M 112 116 L 113 125" /><path d="M 126 117 L 126 126" /><path d="M 140 120 L 138 128" /></g>}
        {cat.accessory === "coat" && <path d="M 66 140 C 72 130 92 128 110 128 C 130 128 150 132 156 142 C 140 150 86 150 66 140 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={1.3} />}
      </g>
      <ellipse cx={chunky ? 60 : 66} cy={chunky ? 160 : 158.5} rx={chunky ? 10 : 8} ry={chunky ? 4.5 : 3.4} fill={p.fur} {...line(p)} />
      <g className="cat-paw-lift" style={{ transform: v.pawTap ? "translate(-6px,-10px) rotate(-18deg)" : "none" }}>
        <ellipse cx={chunky ? 80 : 82} cy={chunky ? 161 : 159} rx={chunky ? 10 : 8} ry={chunky ? 4.5 : 3.4} fill={p.fur} {...line(p)} />
      </g>
      <PlacedHead cat={cat} v={v} pose="lie" />
      {v.eyes === "closed" && v.mouth === "normal" && <Zs x={chunky ? 100 : 98} y={chunky ? 76 : 86} />}
    </g>
  );
}

/** Lying on its side, belly out, paws everywhere. Only cats with no sense of dignity do this. */
function Sprawl({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const chunky = cat.build === "chunky";
  const legW = chunky ? 11 : 7.5;
  return (
    <g>
      <Tail cat={cat} d={chunky ? "M 168 136 C 184 130 192 120 190 106" : "M 158 138 C 176 132 188 122 186 106"} className={`cat-tail-sprawl${v.tail === "thump" ? " is-thumping" : ""}`} />
      <rect x={chunky ? 150 : 140} y={chunky ? 132 : 136} width={chunky ? 28 : 36} height={legW} rx={legW / 2} fill={p.furShade} {...line(p)} transform={`rotate(-14 ${chunky ? 150 : 140} 140)`} />
      <g className="cat-breathe-belly">
        {chunky
          ? <path d="M 54 146 C 54 122 84 112 112 113 C 146 114 172 126 172 146 C 172 160 146 165 112 165 C 82 165 54 161 54 146 Z" fill={p.fur} {...line(p)} />
          : <path d="M 62 148 C 64 134 88 129 112 130 C 138 131 158 136 160 148 C 160 158 140 161 112 161 C 86 161 62 158 62 148 Z" fill={p.fur} {...line(p)} />}
        <path d={chunky ? "M 76 154 C 92 140 136 138 158 150 C 146 162 92 163 76 154 Z" : "M 84 152 C 96 146 126 145 144 151 C 134 158 96 159 84 152 Z"} fill={p.belly ?? p.muzzle ?? p.furShade} />
        {p.stripes && <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round"><path d="M 100 115 L 102 124" /><path d="M 114 114 L 115 123" /><path d="M 128 116 L 127 125" /><path d="M 142 120 L 140 128" /></g>}
        {cat.accessory === "coat" && <path d="M 68 138 C 86 128 124 126 154 136 L 150 144 C 124 137 94 138 72 146 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={1.2} strokeLinejoin="round" />}
      </g>
      <rect x={chunky ? 152 : 142} y={chunky ? 148 : 148} width={chunky ? 28 : 36} height={legW} rx={legW / 2} fill={p.fur} {...line(p)} transform={`rotate(-4 ${chunky ? 152 : 142} 152)`} />
      {/* front paws: one tucked under the chin, one free for lazy swats */}
      <rect x={46} y={chunky ? 152 : 152} width={30} height={legW} rx={legW / 2} fill={p.furShade} {...line(p)} />
      <g className="cat-paw-swat" style={{ transform: v.pawTap ? "rotate(34deg)" : "none" }}>
        <rect x={44} y={chunky ? 141 : 143} width={34} height={legW} rx={legW / 2} fill={p.fur} {...line(p)} />
      </g>
      <PlacedHead cat={cat} v={v} pose="sprawl" />
      {v.eyes === "closed" && v.mouth === "normal" && <Zs x={chunky ? 88 : 86} y={chunky ? 86 : 96} />}
    </g>
  );
}

function Zs({ x, y }: { x: number; y: number }) {
  return (
    <g fill="var(--text-muted)" fontFamily="var(--font-display)" fontWeight={600}>
      <text x={x} y={y} fontSize={13} className="cat-z">z</text>
      <text x={x} y={y} fontSize={11} className="cat-z d2">z</text>
      <text x={x} y={y} fontSize={9} className="cat-z d3">z</text>
    </g>
  );
}

function Curl({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const chunky = cat.build === "chunky";
  return (
    <g>
      <g className="cat-breathe-slow">
        {chunky
          ? <path d="M 46 161 C 38 132 64 108 104 108 C 146 108 168 132 160 161 Z" fill={p.fur} {...line(p)} />
          : <path d="M 56 160 C 50 138 70 118 102 118 C 136 118 156 138 150 160 Z" fill={p.fur} {...line(p)} />}
        {p.stripes && <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round"><path d="M 112 110 L 114 119" /><path d="M 126 112 L 125 121" /><path d="M 140 118 L 137 126" /><path d="M 150 128 L 146 134" /></g>}
        {cat.accessory === "coat" && <path d="M 98 119 C 122 118 142 128 149 146 C 134 138 112 133 98 133 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={1.2} />}
      </g>
      <PlacedHead cat={cat} v={v} pose="curl" still />
      <Tail cat={cat} d={chunky ? "M 158 158 C 152 170 90 171 60 161" : "M 148 157 C 144 168 92 169 66 160"} className="cat-tail-still" />
      {v.eyes === "closed" && v.mouth === "normal" && <Zs x={chunky ? 114 : 110} y={chunky ? 100 : 110} />}
    </g>
  );
}

function Stretch({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const chunky = cat.build === "chunky";
  const lw = chunky ? 11 : 8;
  return (
    <g>
      <Tail cat={cat} d="M 50 100 C 36 86 34 66 46 54" className="cat-tail" />
      <Leg x={50} y={100} w={lw} h={58} p={p} shade />
      <rect x={124} y={150} width={46} height={lw * 0.85} rx={lw * 0.42} fill={p.furShade} {...line(p)} />
      {chunky
        ? <path d="M 42 104 C 40 86 60 80 78 90 C 100 102 124 116 142 124 C 154 130 154 150 138 150 C 112 148 76 136 54 128 C 44 122 42 114 42 104 Z" fill={p.fur} {...line(p)} />
        : <path d="M 46 104 C 46 92 60 88 74 94 C 96 106 122 120 140 128 C 150 132 150 146 138 146 C 114 144 80 132 58 124 C 50 120 46 114 46 104 Z" fill={p.fur} {...line(p)} />}
      {p.stripes && <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round"><path d="M 70 88 L 68 96" /><path d="M 84 96 L 81 104" /><path d="M 98 104 L 95 111" /><path d="M 112 112 L 109 119" /></g>}
      {cat.accessory === "coat" && <path d="M 50 108 C 52 96 64 94 76 100 C 96 112 118 124 134 130 L 130 140 C 106 134 78 126 58 120 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={1.3} strokeLinejoin="round" />}
      <Leg x={chunky ? 63 : 61} y={102} w={lw} h={56} p={p} />
      <rect x={128} y={146} width={48} height={lw * 0.9} rx={lw * 0.45} fill={p.fur} {...line(p)} />
      <ellipse cx={176} cy={150} rx={5.5} ry={4} fill={p.fur} {...line(p)} />
      <PlacedHead cat={cat} v={v} pose="stretch" />
    </g>
  );
}

function Walk({ cat, v, walking }: { cat: CatDef; v: CatView; walking: boolean }) {
  const p = cat.palette;
  const chunky = cat.build === "chunky";
  const lw = chunky ? 12 : 8;
  const top = chunky ? 124 : 112;
  const leg = (x: number, cls: string, shade = false) => (
    <g className={walking ? cls : ""}><Leg x={x} y={top} w={lw} h={156 - top} p={p} shade={shade} /></g>
  );
  const tail = cat.sitTail === "up" ? "M 56 106 C 38 94 36 70 46 58 C 52 50 62 54 58 62" : cat.sitTail === "floor" ? "M 48 114 C 34 116 24 126 18 138" : "M 56 108 C 38 100 34 80 44 64";
  return (
    <g className={walking ? "cat-walk-bob" : ""}>
      <Tail cat={cat} d={tail} className="cat-tail-walk" />
      {leg(chunky ? 62 : 66, "cat-walk-leg-b", true)}
      {leg(chunky ? 124 : 124, "cat-walk-leg-a", true)}
      {chunky
        ? <path d="M 46 112 C 44 94 70 88 100 88 C 132 88 154 94 156 110 C 158 128 140 136 100 136 C 66 136 48 128 46 112 Z" fill={p.fur} {...line(p)} />
        : <path d="M 54 110 C 54 99 70 95 100 95 C 124 95 142 97 146 106 C 149 117 140 123 122 124 L 80 124 C 62 124 54 120 54 110 Z" fill={p.fur} {...line(p)} />}
      {p.belly && chunky && <path d="M 66 128 C 84 135 118 135 136 128" fill="none" stroke={p.belly} strokeWidth={6} strokeLinecap="round" />}
      {p.stripes && <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round"><path d="M 82 90 L 81 99" /><path d="M 96 89 L 96 98" /><path d="M 110 89 L 111 98" /><path d="M 124 91 L 126 99" /></g>}
      {cat.accessory === "coat" && <path d="M 58 110 C 60 100 78 97 100 97 C 122 97 138 100 143 108 L 139 120 C 116 123 84 123 62 120 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={1.3} strokeLinejoin="round" />}
      <path d={chunky ? "M 128 96 C 136 86 144 80 152 78 L 164 90 C 160 100 154 108 148 114 Z" : "M 126 100 C 132 90 140 84 148 82 L 158 92 C 154 100 148 108 142 114 Z"} fill={p.fur} />
      {leg(chunky ? 76 : 78, "cat-walk-leg-a")}
      {leg(chunky ? 136 : 134, "cat-walk-leg-b")}
      <PlacedHead cat={cat} v={v} pose="walk" />
    </g>
  );
}

/* ---------- Props (only used while sitting) ---------- */

function Book({ page }: { page: number }) {
  return (
    <g className="cat-prop">
      <path d="M 64 168 L 70 152 L 100 154 L 130 152 L 136 168 L 100 166 Z" fill="#8a4b3a" stroke="#4a2a22" strokeWidth={2} strokeLinejoin="round" />
      <path d="M 68 165 L 73 153.5 L 100 156 L 100 164.5 Z" fill="#fbf6ea" stroke="#9c8f7a" strokeWidth={1.2} strokeLinejoin="round" />
      <path d="M 132 165 L 127 153.5 L 100 156 L 100 164.5 Z" fill="#fffaf0" stroke="#9c8f7a" strokeWidth={1.2} strokeLinejoin="round" />
      <g stroke="#b6ab98" strokeWidth={1} strokeLinecap="round">
        <path d="M 77 157 L 95 158.5" /><path d="M 76 160 L 95 161.3" /><path d="M 105 158.5 L 124 157" /><path d="M 105 161.3 L 123 160" />
      </g>
      {page > 0 && <path key={page} className="cat-page-flip" d="M 100 156 L 127 153.5 L 132 165 L 100 164.5 Z" fill="#fffdf6" stroke="#9c8f7a" strokeWidth={1.2} strokeLinejoin="round" />}
    </g>
  );
}

function Clipboard({ writing }: { writing: boolean }) {
  return (
    <g className="cat-prop">
      <path d="M 66 168 L 74 150 L 132 150 L 136 168 Z" fill="#b98d5c" stroke="#6b4a2a" strokeWidth={2} strokeLinejoin="round" />
      <path d="M 72 166 L 78 153 L 128 153 L 131 166 Z" fill="#ffffff" stroke="#a5a0b0" strokeWidth={1} />
      <rect x={95} y={147.5} width={14} height={5} rx={1.5} fill="#9aa3b2" stroke="#5d6573" strokeWidth={1.2} />
      <g stroke="#7d8aa8" strokeWidth={1} strokeLinecap="round"><path d="M 80 157 L 104 157" /><path d="M 79 160.5 L 98 160.5" /></g>
      <path className={writing ? "cat-scribble is-writing" : "cat-scribble"} d="M 80 163.5 q 3 -2 5 0 t 5 0 t 5 0 t 5 0 t 5 0 t 5 0" fill="none" stroke="#3b4a9a" strokeWidth={1.2} strokeLinecap="round" />
    </g>
  );
}

function Magnifier({ cat }: { cat: CatDef }) {
  // Held up in front of one eye, which looks enormous through the lens.
  const p = cat.palette;
  const [hx, hy, sc] = HEAD_POS[cat.build].sit;
  const h = HEADS[cat.build];
  const cx = hx + h.eyeX * sc + 1, cy = hy + h.eyeY * sc;
  return (
    <g className="cat-prop cat-magnifier">
      <path d={`M ${cx - 3} ${cy + 11} L ${cx - 6} ${cy + 64}`} stroke="#7a5534" strokeWidth={3.4} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={11} fill={p.fur} />
      <path d={`M ${cx - 7} ${cy + 1} Q ${cx} ${cy - 9} ${cx + 7} ${cy - 1.5} Q ${cx} ${cy + 8} ${cx - 7} ${cy + 1} Z`} fill={p.eye} stroke={p.outline} strokeWidth={1.2} />
      <ellipse cx={cx} cy={cy - 0.3} rx={1.9} ry={4.4} fill="#141118" />
      <circle cx={cx + 2} cy={cy - 2.4} r={1.3} fill="#ffffff" />
      <circle cx={cx} cy={cy} r={11} fill="rgba(190,225,255,0.2)" stroke="#9fa3b2" strokeWidth={2.4} />
      <path d={`M ${cx - 7} ${cy - 5} Q ${cx - 4.5} ${cy - 8.5} ${cx} ${cy - 9}`} fill="none" stroke="#ffffff" strokeWidth={1.4} strokeLinecap="round" opacity={0.85} />
    </g>
  );
}

function Flask() {
  return (
    <g className="cat-prop">
      <path d="M 150 128 L 150 140 L 140 160 Q 138 165 144 165 L 166 165 Q 172 165 170 160 L 160 140 L 160 128 Z" fill="rgba(255,255,255,0.55)" stroke="#7d8da0" strokeWidth={2} strokeLinejoin="round" />
      <path d="M 145 152 L 165 152 L 170 160 Q 172 165 166 165 L 144 165 Q 138 165 140 160 Z" fill="#8ad0a8" />
      <rect x={147.5} y={124} width={15} height={5} rx={2} fill="#c9a26a" stroke="#7d6040" strokeWidth={1.2} />
    </g>
  );
}

/* ---------- Effects ---------- */

function EffectLayer({ effect, cat }: { effect: Effect; cat: CatDef }) {
  if (!effect) return null;
  const c = "var(--accent)";
  switch (effect) {
    case "hearts":
      return (
        <g className="cat-pop" fill={cat.palette.blush}>
          <path d="M 140 40 c -3 -5 -10 -2 -8 3 c 1 3 8 8 8 8 c 0 0 7 -5 8 -8 c 2 -5 -5 -8 -8 -3 z" />
          <path d="M 56 50 c -2 -4 -8 -1.5 -6.5 2.5 c 1 2.5 6.5 6.5 6.5 6.5 c 0 0 5.5 -4 6.5 -6.5 c 1.5 -4 -4.5 -6.5 -6.5 -2.5 z" />
        </g>
      );
    case "sparkle":
      return (
        <g className="cat-pop" fill={c}>
          <path d="M 146 34 l 2.5 6 l 6 2.5 l -6 2.5 l -2.5 6 l -2.5 -6 l -6 -2.5 l 6 -2.5 z" />
          <path d="M 52 46 l 2 4.5 l 4.5 2 l -4.5 2 l -2 4.5 l -2 -4.5 l -4.5 -2 l 4.5 -2 z" />
        </g>
      );
    case "question":
      return <text x={138} y={44} className="cat-pop" fontSize={24} fontWeight={700} fill={c} fontFamily="var(--font-display)">?</text>;
    case "exclaim":
      return <text x={140} y={44} className="cat-pop-bounce" fontSize={26} fontWeight={800} fill={c} fontFamily="var(--font-display)">!</text>;
    case "dots":
      return (
        <g className="cat-dots" fill="var(--text-muted)">
          <circle cx={136} cy={40} r={2.6} /><circle cx={145} cy={40} r={2.6} className="d2" /><circle cx={154} cy={40} r={2.6} className="d3" />
        </g>
      );
    case "bubbles":
      return (
        <g fill="#8ad0a8" stroke="#5aa57e" strokeWidth={0.8}>
          <circle cx={163} cy={124} r={3} className="cat-bubble" /><circle cx={167} cy={124} r={2.2} className="cat-bubble d2" /><circle cx={164} cy={124} r={2.6} className="cat-bubble d3" />
        </g>
      );
    case "puff":
      return (
        <g className="cat-puff" fill="#e9e6f0" stroke="#b5b0c4" strokeWidth={1.2}>
          <circle cx={160} cy={118} r={8} /><circle cx={170} cy={114} r={9} /><circle cx={178} cy={122} r={7} /><circle cx={166} cy={124} r={7} />
        </g>
      );
    case "mote":
      return <circle cx={60} cy={92} r={2.4} fill="var(--text-muted)" opacity={0.7} className="cat-mote" />;
    default:
      return <text x={138} y={44} className="cat-pop" fontSize={20} fill={c}>♪</text>;
  }
}

export function CatSvg({ cat, view, walking = false, size = 200, label }: { cat: CatDef; view: CatView; walking?: boolean; size?: number; label?: string }) {
  const poses: Pose[] = ["sit", "lie", "curl", "stretch", "walk", "sprawl"];
  const sitting = view.pose === "sit";
  return (
    <svg viewBox="0 0 200 170" width={size} height={size * 0.85} className={`cat-svg cat--${cat.id} overflow-visible`} role="img" aria-label={label ?? cat.label}>
      <ellipse cx={104} cy={161} rx={cat.build === "chunky" ? 64 : 52} ry={5} fill="var(--text)" opacity={0.08} />
      <g className={`${view.hop ? "cat-hop" : ""} ${view.purr ? "cat-purr" : ""}`}>
        {poses.map((pose) => (
          <g key={pose} className={`cat-pose cat-pose-${pose} ${view.pose === pose ? "" : "is-hidden"}`} aria-hidden={view.pose !== pose}>
            {pose === "sit" && <Sit cat={cat} v={view} />}
            {pose === "lie" && <Lie cat={cat} v={view} />}
            {pose === "curl" && <Curl cat={cat} v={view} />}
            {pose === "stretch" && <Stretch cat={cat} v={view} />}
            {pose === "walk" && <Walk cat={cat} v={view} walking={walking} />}
            {pose === "sprawl" && <Sprawl cat={cat} v={view} />}
          </g>
        ))}
      </g>
      {sitting && view.prop === "book" && <Book page={view.page} />}
      {sitting && view.prop === "clipboard" && <Clipboard writing={view.writing} />}
      {sitting && view.prop === "magnifier" && view.pawUp && <Magnifier cat={cat} />}
      {sitting && view.prop === "flask" && <g transform="translate(10 2)"><Flask /></g>}
      <EffectLayer effect={view.effect} cat={cat} />
    </svg>
  );
}
