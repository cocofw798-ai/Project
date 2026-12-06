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

const SW = 3; // outline width

/* ---------- Head (front-facing, shared by every pose) ---------- */

function Eye({ x, p, eyes, look, lookY }: { x: number; p: CatPalette; eyes: Eyes; look: number; lookY: number }) {
  if (eyes === "closed") return <path d={`M ${x - 6} 2 Q ${x} 7 ${x + 6} 2`} fill="none" stroke={p.outline} strokeWidth={2.6} strokeLinecap="round" />;
  if (eyes === "happy") return <path d={`M ${x - 6} 4 Q ${x} -3 ${x + 6} 4`} fill="none" stroke={p.outline} strokeWidth={2.6} strokeLinecap="round" />;
  const cls = `cat-eye${eyes === "blink" ? " is-closed" : eyes === "half" ? " is-half" : eyes === "wide" ? " is-wide" : ""}`;
  return (
    <g className={cls}>
      <ellipse cx={x} cy={1} rx={6.2} ry={7.2} fill={p.eye} stroke={p.outline} strokeWidth={1.6} />
      <g className="cat-pupils" style={{ transform: `translate(${look * 2.2}px, ${lookY * 2.6}px)` }}>
        <ellipse cx={x} cy={1.5} rx={eyes === "wide" ? 3.4 : 2.5} ry={5} fill="#16121b" />
        <circle cx={x + 1.7} cy={-2.2} r={1.6} fill="#ffffff" />
      </g>
    </g>
  );
}

function Ear({ side, p, twitchKey }: { side: "l" | "r"; p: CatPalette; twitchKey?: number }) {
  const s = side === "l" ? -1 : 1;
  return (
    <g key={twitchKey} className={`cat-ear cat-ear-${side}${twitchKey !== undefined ? " is-twitching" : ""}`}>
      <path d={`M ${27 * s} -5 L ${25 * s} -35 Q ${24 * s} -40 ${19.5 * s} -36.5 L ${4 * s} -21 Z`} fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
      <path d={`M ${22 * s} -12 L ${21.5 * s} -29 L ${10 * s} -19.5 Z`} fill={p.innerEar} />
    </g>
  );
}

function Head({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const eyes = v.eyes;
  const tw = v.earTwitch;
  return (
    <g className={`cat-head ears-${v.ears}`} style={{ transform: `rotate(${v.tilt}deg) translate(${v.look * 1.5}px, ${v.lookY * 2.5}px)` }}>
      <g key={v.nod} className={v.nod ? "cat-nod" : undefined}>
        <Ear side="l" p={p} twitchKey={tw?.side === "l" ? tw.n : undefined} />
        <Ear side="r" p={p} twitchKey={tw?.side === "r" ? tw.n : undefined} />
        <path d="M -33 4 C -34 -16 -20 -26 0 -26 C 20 -26 34 -16 33 4 C 32 20 18 27 0 27 C -18 27 -32 20 -33 4 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} />
        {p.muzzle && <ellipse cx={0} cy={14} rx={12} ry={8.5} fill={p.muzzle} />}
        {p.stripes && (
          <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round">
            <path d="M -7 -24 L -5 -16" /><path d="M 0 -25.5 L 0 -17" /><path d="M 7 -24 L 5 -16" />
            <path d="M -32 -2 L -26 0" /><path d="M 32 -2 L 26 0" />
          </g>
        )}
        <ellipse cx={-20} cy={12} rx={4} ry={2.4} fill={p.blush} opacity={v.eyes === "happy" ? 0.6 : 0.35} />
        <ellipse cx={20} cy={12} rx={4} ry={2.4} fill={p.blush} opacity={v.eyes === "happy" ? 0.6 : 0.35} />
        <Eye x={-12} p={p} eyes={eyes} look={v.look} lookY={v.lookY} />
        <Eye x={12} p={p} eyes={eyes} look={v.look} lookY={v.lookY} />
        <path d="M -3.6 9 L 3.6 9 L 0 12.8 Z" fill={p.nose} stroke={p.outline} strokeWidth={1} strokeLinejoin="round" className={v.effect === "bubbles" || v.lookY ? "cat-sniff" : undefined} />
        {v.mouth === "yawn" ? (
          <g>
            <ellipse cx={0} cy={18.5} rx={5} ry={6} fill="#6e2836" stroke={p.outline} strokeWidth={1.5} />
            <ellipse cx={0} cy={21.5} rx={3} ry={2.2} fill="#e88a9b" />
          </g>
        ) : v.mouth === "open" ? (
          <path d="M -5 15 Q 0 22 5 15 Z" fill="#6e2836" stroke={p.outline} strokeWidth={1.5} strokeLinejoin="round" />
        ) : v.mouth === "smile" ? (
          <path d="M -7 14.5 Q -3.5 19.5 0 15.5 Q 3.5 19.5 7 14.5" fill="none" stroke={p.outline} strokeWidth={1.9} strokeLinecap="round" />
        ) : (
          <path d="M -6 15 Q -3 18 0 15 Q 3 18 6 15" fill="none" stroke={p.outline} strokeWidth={1.8} strokeLinecap="round" />
        )}
        {v.mouth === "lick" && <path d="M -2.2 16.5 Q 0 22 2.2 16.5 Z" fill="#e88a9b" stroke={p.outline} strokeWidth={1} />}
        <g stroke={p.whisker} strokeWidth={1.2} strokeLinecap="round" opacity={0.75}>
          <path d="M -14 12 L -31 9" /><path d="M -14 15 L -30 16.5" />
          <path d="M 14 12 L 31 9" /><path d="M 14 15 L 30 16.5" />
        </g>
        {cat.accessory === "glasses" && (
          <g style={{ transform: `translateY(${v.glassesUp ? -2.5 : v.lookY ? 1.5 : 0}px)`, transition: "transform 260ms ease" }}>
            <circle cx={-12} cy={1} r={9.6} fill="rgba(255,255,255,0.07)" stroke="#e7c36a" strokeWidth={2} />
            <circle cx={12} cy={1} r={9.6} fill="rgba(255,255,255,0.07)" stroke="#e7c36a" strokeWidth={2} />
            <path d="M -2.6 -0.5 Q 0 -3 2.6 -0.5" fill="none" stroke="#e7c36a" strokeWidth={2} />
            <path d="M -21.5 -1 L -31 -3" stroke="#e7c36a" strokeWidth={1.8} /><path d="M 21.5 -1 L 31 -3" stroke="#e7c36a" strokeWidth={1.8} />
            <path d="M -16 -4 L -13 -6" stroke="#ffffff" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
          </g>
        )}
      </g>
    </g>
  );
}

/** Thick stroked tail: an outline stroke under a fur stroke gives a clean cartoon edge. */
function Tail({ d, p, className, tip }: { d: string; p: CatPalette; className: string; tip?: string }) {
  return (
    <g className={className}>
      <path d={d} fill="none" stroke={p.outline} strokeWidth={13} strokeLinecap="round" />
      <path d={d} fill="none" stroke={p.fur} strokeWidth={7.5} strokeLinecap="round" />
      {tip && (
        <g className="cat-tail-tip">
          <path d={tip} fill="none" stroke={p.outline} strokeWidth={13} strokeLinecap="round" />
          <path d={tip} fill="none" stroke={p.fur} strokeWidth={7.5} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

const COAT = { fill: "#d7e6f2", edge: "#7d8da0" };

/* ---------- Sitting tails: each cat holds its tail differently ---------- */

function SitTail({ cat, v, front }: { cat: CatDef; v: CatView; front: boolean }) {
  const p = cat.palette;
  const style = v.tail === "up" ? "up" : cat.sitTail;
  // The wrapped tail lies over the front paws, so it is drawn in front of them.
  if (style === "wrap") {
    if (!front) return null;
    return <Tail d="M 126 154 C 134 166 112 168 92 167 C 82 167 74 165 70 162" tip="M 71 162 C 63 160 60 155 62 150" p={p} className={`cat-tail-wrap${v.tail === "flick" ? " is-flicking" : ""}`} />;
  }
  if (front) return null;
  if (style === "up") return <Tail d="M 124 152 C 150 150 160 124 156 100 C 153 84 138 78 136 92" p={p} className={`cat-tail-up${v.tail === "flick" ? " is-flicking" : ""}`} />;
  // "floor": lies flat along the ground and thumps when the cat is mildly interested
  return <Tail d="M 124 156 C 146 162 166 162 184 154" p={p} className={`cat-tail-floor${v.tail === "thump" ? " is-thumping" : v.tail === "flick" ? " is-flicking" : ""}`} />;
}

/* ---------- Poses ---------- */

function Sit({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  return (
    <g>
      <SitTail cat={cat} v={v} front={false} />
      <ellipse cx={72} cy={157} rx={11} ry={5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <ellipse cx={128} cy={157} rx={11} ry={5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <g className="cat-breathe">
        <path d="M 72 158 C 63 128 70 99 100 93 C 130 99 137 128 128 158 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
        {p.belly && <path d="M 89 152 C 86 132 92 114 100 112 C 108 114 114 132 111 152 Z" fill={p.belly} />}
        {p.stripes && <g stroke={p.stripes} strokeWidth={3} strokeLinecap="round"><path d="M 74 120 L 82 122" /><path d="M 73 132 L 81 133" /><path d="M 126 120 L 118 122" /><path d="M 127 132 L 119 133" /></g>}
        {cat.accessory === "coat" && (
          <g>
            <path d="M 70 158 C 63 128 70 101 91 95 L 100 121 L 109 95 C 130 101 137 128 130 158 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={2.4} strokeLinejoin="round" />
            <path d="M 91 95 L 96 112 L 88 110 Z" fill="#ffffff" stroke={COAT.edge} strokeWidth={1.6} strokeLinejoin="round" />
            <path d="M 109 95 L 104 112 L 112 110 Z" fill="#ffffff" stroke={COAT.edge} strokeWidth={1.6} strokeLinejoin="round" />
            <rect x={111} y={130} width={11} height={9} rx={1.5} fill="none" stroke={COAT.edge} strokeWidth={1.6} />
            <path d="M 114 133 L 114 125" stroke="#5a6fd6" strokeWidth={2} strokeLinecap="round" />
            <circle cx={100} cy={136} r={1.6} fill={COAT.edge} /><circle cx={100} cy={146} r={1.6} fill={COAT.edge} />
          </g>
        )}
      </g>
      {/* front legs */}
      <rect x={81} y={121} width={14} height={36} rx={7} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <ellipse cx={88} cy={157} rx={9} ry={5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <g className={`cat-paw-lift${v.writing ? " is-writing" : ""}`} style={{ transform: v.pawUp ? "translate(-4px,-34px) rotate(-14deg)" : v.pawTap ? "translate(-7px,-9px) rotate(-6deg)" : "none" }}>
        <rect x={105} y={121} width={14} height={36} rx={7} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
        <ellipse cx={112} cy={157} rx={9} ry={5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      </g>
      <SitTail cat={cat} v={v} front />
      <g transform="translate(100 70)"><Head cat={cat} v={v} /></g>
    </g>
  );
}

function Lie({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  return (
    <g>
      <Tail d="M 150 148 C 172 150 178 160 156 161 C 142 162 132 161 124 159" p={p} className={`cat-tail-still${v.tail === "thump" ? " is-thumping" : ""}`} />
      <g className="cat-breathe-slow">
        <ellipse cx={110} cy={139} rx={50} ry={21} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
        {p.stripes && <g stroke={p.stripes} strokeWidth={3} strokeLinecap="round"><path d="M 118 120 L 120 128" /><path d="M 130 121 L 131 129" /><path d="M 142 125 L 141 132" /></g>}
        {cat.accessory === "coat" && <path d="M 66 132 C 74 119 98 115 114 117 C 138 119 154 127 157 137 C 140 143 84 143 66 132 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={2.2} />}
      </g>
      <ellipse cx={80} cy={157} rx={12} ry={6} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <g className="cat-paw-lift" style={{ transform: v.pawTap ? "translate(-6px,-10px) rotate(-18deg)" : "none" }}>
        <ellipse cx={103} cy={158} rx={12} ry={6} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      </g>
      <g transform="translate(86 112) scale(0.95)"><Head cat={cat} v={v} /></g>
      {v.eyes === "closed" && v.mouth === "normal" && <Zs x={106} y={82} />}
    </g>
  );
}

/** Lying on its side, belly out, paws everywhere. Only cats with no sense of dignity do this. */
function Sprawl({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  return (
    <g>
      <Tail d="M 158 134 C 176 128 188 118 186 102" p={p} className={`cat-tail-sprawl${v.tail === "thump" ? " is-thumping" : ""}`} />
      {/* back legs stretched out behind */}
      <rect x={138} y={140} width={34} height={11} rx={5.5} fill={p.furShade} stroke={p.outline} strokeWidth={SW} transform="rotate(-14 138 145)" />
      <g className="cat-breathe-belly">
        <path d="M 58 142 C 58 124 84 116 110 117 C 140 118 164 126 164 142 C 164 156 140 161 110 161 C 82 161 58 158 58 142 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
        <path d="M 80 150 C 92 142 128 140 146 148 C 136 157 94 158 80 150 Z" fill={p.belly ?? p.muzzle ?? p.furShade} />
        {p.stripes && <g stroke={p.stripes} strokeWidth={3} strokeLinecap="round"><path d="M 100 119 L 102 127" /><path d="M 114 118 L 115 126" /><path d="M 128 120 L 127 128" /><path d="M 142 124 L 140 131" /></g>}
        {cat.accessory === "coat" && <path d="M 66 132 C 84 119 124 116 156 128 L 152 137 C 124 128 94 129 70 140 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={2} strokeLinejoin="round" />}
      </g>
      <rect x={140} y={146} width={34} height={11} rx={5.5} fill={p.fur} stroke={p.outline} strokeWidth={SW} transform="rotate(-4 140 151)" />
      {/* front paws: one tucked under the chin, one free for lazy swats */}
      <rect x={46} y={151} width={34} height={10} rx={5} fill={p.furShade} stroke={p.outline} strokeWidth={SW} />
      <g className="cat-paw-swat" style={{ transform: v.pawTap ? "rotate(34deg)" : "none" }}>
        <rect x={44} y={140} width={38} height={11} rx={5.5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      </g>
      <g transform="translate(62 120) rotate(-14) scale(0.9)"><Head cat={cat} v={v} /></g>
      {v.eyes === "closed" && v.mouth === "normal" && <Zs x={86} y={92} />}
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
  return (
    <g>
      <g className="cat-breathe-slow">
        <path d="M 52 159 C 46 130 70 107 104 107 C 140 107 160 130 152 159 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
        {p.stripes && <g stroke={p.stripes} strokeWidth={3} strokeLinecap="round"><path d="M 112 110 L 114 119" /><path d="M 126 113 L 125 122" /><path d="M 139 120 L 136 127" /></g>}
        {cat.accessory === "coat" && <path d="M 96 108 C 122 106 146 120 152 140 C 136 132 112 126 96 126 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={2} />}
      </g>
      <g transform="translate(82 136) scale(0.86) rotate(-12)"><Head cat={cat} v={{ ...v, look: 0, lookY: 0, tilt: 0 }} /></g>
      <Tail d="M 150 154 C 146 168 86 168 62 157" p={p} className="cat-tail-still" />
      {v.eyes === "closed" && v.mouth === "normal" && <Zs x={112} y={104} />}
    </g>
  );
}

function Stretch({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  return (
    <g>
      <Tail d="M 52 104 C 36 92 32 72 44 58" p={p} className="cat-tail" />
      <rect x={50} y={104} width={13} height={54} rx={6.5} fill={p.furShade} stroke={p.outline} strokeWidth={SW} />
      <rect x={122} y={148} width={44} height={10} rx={5} fill={p.furShade} stroke={p.outline} strokeWidth={SW} />
      <path d="M 44 108 C 44 92 62 88 80 98 C 100 110 124 124 142 130 C 151 134 149 149 138 149 C 112 147 76 133 56 127 C 48 123 44 117 44 108 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
      {p.stripes && <g stroke={p.stripes} strokeWidth={3} strokeLinecap="round"><path d="M 72 96 L 70 104" /><path d="M 86 104 L 83 112" /><path d="M 100 112 L 97 119" /></g>}
      {cat.accessory === "coat" && <path d="M 50 112 C 52 98 66 96 80 104 C 98 114 118 126 134 132 L 128 142 C 104 136 76 128 58 122 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={2.2} strokeLinejoin="round" />}
      <rect x={64} y={106} width={13} height={52} rx={6.5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <ellipse cx={58} cy={158} rx={8} ry={4.5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <ellipse cx={72} cy={158} rx={8} ry={4.5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <rect x={128} y={145} width={46} height={11} rx={5.5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <ellipse cx={174} cy={151} rx={7} ry={5.5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <g transform="translate(150 122) scale(0.9)"><Head cat={cat} v={v} /></g>
    </g>
  );
}

function Walk({ cat, v, walking }: { cat: CatDef; v: CatView; walking: boolean }) {
  const p = cat.palette;
  const leg = (x: number, cls: string, shade = false) => (
    <g className={walking ? cls : ""}>
      <rect x={x} y={116} width={12} height={40} rx={6} fill={shade ? p.furShade : p.fur} stroke={p.outline} strokeWidth={SW} />
      <ellipse cx={x + 6} cy={156} rx={7.5} ry={4.5} fill={shade ? p.furShade : p.fur} stroke={p.outline} strokeWidth={SW} />
    </g>
  );
  const tail = cat.sitTail === "up" ? "M 58 108 C 40 96 38 70 48 58 C 54 50 64 54 60 62" : cat.sitTail === "floor" ? "M 58 112 C 44 114 34 124 28 136" : "M 58 110 C 40 102 36 82 46 66";
  return (
    <g className={walking ? "cat-walk-bob" : ""}>
      <Tail d={tail} p={p} className="cat-tail-walk" />
      {leg(64, "cat-walk-leg-b", true)}
      {leg(118, "cat-walk-leg-a", true)}
      <ellipse cx={100} cy={115} rx={46} ry={20} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      {p.belly && <path d="M 72 128 C 90 136 112 136 130 128" fill="none" stroke={p.belly} strokeWidth={5} strokeLinecap="round" />}
      {p.stripes && <g stroke={p.stripes} strokeWidth={3} strokeLinecap="round"><path d="M 84 96 L 82 105" /><path d="M 98 95 L 97 104" /><path d="M 112 96 L 112 105" /></g>}
      {cat.accessory === "coat" && <path d="M 56 112 C 58 98 80 94 100 95 C 122 95 140 100 145 112 L 140 124 C 116 128 82 128 60 124 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={2.2} strokeLinejoin="round" />}
      {leg(74, "cat-walk-leg-a")}
      {leg(128, "cat-walk-leg-b")}
      <g transform="translate(148 92) scale(0.9)"><Head cat={cat} v={v} /></g>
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

function Magnifier({ p }: { p: CatPalette }) {
  // Held in the raised paw, right in front of one eye — which looks enormous through the lens.
  return (
    <g className="cat-prop cat-magnifier">
      <path d="M 109 119 L 117 88" stroke="#6b4a2a" strokeWidth={5} strokeLinecap="round" />
      <circle cx={114} cy={72} r={15} fill={p.fur} />
      <ellipse cx={114} cy={73} rx={9.5} ry={11} fill={p.eye} stroke={p.outline} strokeWidth={1.8} />
      <ellipse cx={114} cy={74} rx={4} ry={8} fill="#16121b" />
      <circle cx={117} cy={68} r={2.4} fill="#ffffff" />
      <circle cx={114} cy={72} r={15} fill="rgba(190,225,255,0.22)" stroke="#a7a9b6" strokeWidth={3.4} />
      <path d="M 104 65 Q 107 60 113 59" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" opacity={0.85} />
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
      <ellipse cx={104} cy={161} rx={62} ry={6} fill="var(--text)" opacity={0.08} />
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
      {sitting && view.prop === "magnifier" && view.pawUp && <Magnifier p={cat.palette} />}
      {sitting && view.prop === "flask" && <g transform="translate(10 2)"><Flask /></g>}
      <EffectLayer effect={view.effect} cat={cat} />
    </svg>
  );
}
