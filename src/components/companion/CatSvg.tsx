import type { CatDef, CatPalette } from "./cats";

export type Pose = "sit" | "lie" | "curl" | "stretch" | "walk";
export type Eyes = "open" | "blink" | "half" | "closed" | "happy";
export type Mouth = "normal" | "yawn" | "lick" | "open";
export type Effect = null | "sparkle" | "hearts" | "question" | "note";

export type CatView = {
  pose: Pose;
  eyes: Eyes;
  look: -1 | 0 | 1;
  mouth: Mouth;
  tilt: number;
  pawUp: boolean;
  glassesUp: boolean;
  effect: Effect;
  hop: boolean;
  purr: boolean;
  tailFlick: boolean;
};

export const DEFAULT_VIEW: CatView = {
  pose: "sit", eyes: "open", look: 0, mouth: "normal", tilt: 0, pawUp: false, glassesUp: false, effect: null, hop: false, purr: false, tailFlick: false,
};

const SW = 3; // outline width

/* ---------- Head (front-facing, shared by every pose) ---------- */

function Eye({ x, p, eyes, look }: { x: number; p: CatPalette; eyes: Eyes; look: number }) {
  if (eyes === "closed") return <path d={`M ${x - 6} 2 Q ${x} 7 ${x + 6} 2`} fill="none" stroke={p.outline} strokeWidth={2.6} strokeLinecap="round" />;
  if (eyes === "happy") return <path d={`M ${x - 6} 4 Q ${x} -3 ${x + 6} 4`} fill="none" stroke={p.outline} strokeWidth={2.6} strokeLinecap="round" />;
  const cls = `cat-eye${eyes === "blink" ? " is-closed" : eyes === "half" ? " is-half" : ""}`;
  return (
    <g className={cls}>
      <ellipse cx={x} cy={1} rx={6.2} ry={7.2} fill={p.eye} stroke={p.outline} strokeWidth={1.6} />
      <g className="cat-pupils" style={{ transform: `translateX(${look * 2.2}px)` }}>
        <ellipse cx={x} cy={1.5} rx={2.5} ry={5} fill="#16121b" />
        <circle cx={x + 1.7} cy={-2.2} r={1.6} fill="#ffffff" />
      </g>
    </g>
  );
}

function Head({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  const eyes = v.eyes;
  return (
    <g className="cat-head" style={{ transform: `rotate(${v.tilt}deg) translateX(${v.look * 1.5}px)` }}>
      {/* ears */}
      <path d="M -27 -5 L -25 -35 Q -24 -40 -19.5 -36.5 L -4 -21 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M 27 -5 L 25 -35 Q 24 -40 19.5 -36.5 L 4 -21 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M -22 -12 L -21.5 -29 L -10 -19.5 Z" fill={p.innerEar} />
      <path d="M 22 -12 L 21.5 -29 L 10 -19.5 Z" fill={p.innerEar} />
      {/* head */}
      <path d="M -33 4 C -34 -16 -20 -26 0 -26 C 20 -26 34 -16 33 4 C 32 20 18 27 0 27 C -18 27 -32 20 -33 4 Z" fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      {p.muzzle && <ellipse cx={0} cy={14} rx={12} ry={8.5} fill={p.muzzle} />}
      {p.stripes && (
        <g stroke={p.stripes} strokeWidth={2.6} strokeLinecap="round">
          <path d="M -7 -24 L -5 -16" /><path d="M 0 -25.5 L 0 -17" /><path d="M 7 -24 L 5 -16" />
          <path d="M -32 -2 L -26 0" /><path d="M 32 -2 L 26 0" />
        </g>
      )}
      <ellipse cx={-20} cy={12} rx={4} ry={2.4} fill={p.blush} opacity={0.35} />
      <ellipse cx={20} cy={12} rx={4} ry={2.4} fill={p.blush} opacity={0.35} />
      <Eye x={-12} p={p} eyes={eyes} look={v.look} />
      <Eye x={12} p={p} eyes={eyes} look={v.look} />
      {/* nose + mouth */}
      <path d="M -3.6 9 L 3.6 9 L 0 12.8 Z" fill={p.nose} stroke={p.outline} strokeWidth={1} strokeLinejoin="round" />
      {v.mouth === "yawn" ? (
        <g>
          <ellipse cx={0} cy={18.5} rx={5} ry={6} fill="#6e2836" stroke={p.outline} strokeWidth={1.5} />
          <ellipse cx={0} cy={21.5} rx={3} ry={2.2} fill="#e88a9b" />
        </g>
      ) : v.mouth === "open" ? (
        <path d="M -5 15 Q 0 22 5 15 Z" fill="#6e2836" stroke={p.outline} strokeWidth={1.5} strokeLinejoin="round" />
      ) : (
        <path d="M -6 15 Q -3 18 0 15 Q 3 18 6 15" fill="none" stroke={p.outline} strokeWidth={1.8} strokeLinecap="round" />
      )}
      {v.mouth === "lick" && <path d="M -2.2 16.5 Q 0 22 2.2 16.5 Z" fill="#e88a9b" stroke={p.outline} strokeWidth={1} />}
      {/* whiskers */}
      <g stroke={p.whisker} strokeWidth={1.2} strokeLinecap="round" opacity={0.75}>
        <path d="M -14 12 L -31 9" /><path d="M -14 15 L -30 16.5" />
        <path d="M 14 12 L 31 9" /><path d="M 14 15 L 30 16.5" />
      </g>
      {cat.accessory === "glasses" && (
        <g style={{ transform: `translateY(${v.glassesUp ? -2.5 : 0}px)`, transition: "transform 260ms ease" }}>
          <circle cx={-12} cy={1} r={9.6} fill="rgba(255,255,255,0.07)" stroke="#e7c36a" strokeWidth={2} />
          <circle cx={12} cy={1} r={9.6} fill="rgba(255,255,255,0.07)" stroke="#e7c36a" strokeWidth={2} />
          <path d="M -2.6 -0.5 Q 0 -3 2.6 -0.5" fill="none" stroke="#e7c36a" strokeWidth={2} />
          <path d="M -21.5 -1 L -31 -3" stroke="#e7c36a" strokeWidth={1.8} /><path d="M 21.5 -1 L 31 -3" stroke="#e7c36a" strokeWidth={1.8} />
        </g>
      )}
    </g>
  );
}

/** Thick stroked tail: an outline stroke under a fur stroke gives a clean cartoon edge. */
function Tail({ d, p, className }: { d: string; p: CatPalette; className: string }) {
  return (
    <g className={className}>
      <path d={d} fill="none" stroke={p.outline} strokeWidth={13} strokeLinecap="round" />
      <path d={d} fill="none" stroke={p.fur} strokeWidth={7.5} strokeLinecap="round" />
    </g>
  );
}

const COAT = { fill: "#d7e6f2", edge: "#7d8da0" };

/* ---------- Poses ---------- */

function Sit({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  return (
    <g>
      <Tail d="M 124 152 C 152 154 166 138 160 114 C 157 103 150 98 145 102" p={p} className={v.tailFlick ? "cat-tail-flick" : "cat-tail"} />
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
      <g className="cat-paw-lift" style={{ transform: v.pawUp ? "translate(-4px,-34px) rotate(-14deg)" : "none" }}>
        <rect x={105} y={121} width={14} height={36} rx={7} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
        <ellipse cx={112} cy={157} rx={9} ry={5} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      </g>
      <g transform="translate(100 70)"><Head cat={cat} v={v} /></g>
    </g>
  );
}

function Lie({ cat, v }: { cat: CatDef; v: CatView }) {
  const p = cat.palette;
  return (
    <g>
      <Tail d="M 150 148 C 172 150 178 160 156 161 C 142 162 132 161 124 159" p={p} className="cat-tail-still" />
      <g className="cat-breathe-slow">
        <ellipse cx={110} cy={139} rx={50} ry={21} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
        {p.stripes && <g stroke={p.stripes} strokeWidth={3} strokeLinecap="round"><path d="M 118 120 L 120 128" /><path d="M 130 121 L 131 129" /><path d="M 142 125 L 141 132" /></g>}
        {cat.accessory === "coat" && <path d="M 66 132 C 74 119 98 115 114 117 C 138 119 154 127 157 137 C 140 143 84 143 66 132 Z" fill={COAT.fill} stroke={COAT.edge} strokeWidth={2.2} />}
      </g>
      <ellipse cx={80} cy={157} rx={12} ry={6} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <ellipse cx={103} cy={158} rx={12} ry={6} fill={p.fur} stroke={p.outline} strokeWidth={SW} />
      <g transform="translate(86 112) scale(0.95)"><Head cat={cat} v={v} /></g>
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
      <g transform="translate(82 136) scale(0.86) rotate(-12)"><Head cat={cat} v={{ ...v, look: 0, tilt: 0 }} /></g>
      <Tail d="M 150 154 C 146 168 86 168 62 157" p={p} className="cat-tail-still" />
      {v.eyes === "closed" && (
        <g fill="var(--text-muted)" fontFamily="var(--font-display)" fontWeight={600}>
          <text x={112} y={104} fontSize={13} className="cat-z">z</text>
          <text x={112} y={104} fontSize={11} className="cat-z d2">z</text>
          <text x={112} y={104} fontSize={9} className="cat-z d3">z</text>
        </g>
      )}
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
  return (
    <g className={walking ? "cat-walk-bob" : ""}>
      <Tail d="M 58 110 C 40 102 36 82 46 66" p={p} className="cat-tail" />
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

function EffectLayer({ effect, cat }: { effect: Effect; cat: CatDef }) {
  if (!effect) return null;
  const c = "var(--accent)";
  if (effect === "hearts")
    return (
      <g className="cat-pop" fill={cat.palette.blush}>
        <path d="M 140 40 c -3 -5 -10 -2 -8 3 c 1 3 8 8 8 8 c 0 0 7 -5 8 -8 c 2 -5 -5 -8 -8 -3 z" />
        <path d="M 56 50 c -2 -4 -8 -1.5 -6.5 2.5 c 1 2.5 6.5 6.5 6.5 6.5 c 0 0 5.5 -4 6.5 -6.5 c 1.5 -4 -4.5 -6.5 -6.5 -2.5 z" />
      </g>
    );
  if (effect === "sparkle")
    return (
      <g className="cat-pop" fill={c}>
        <path d="M 146 34 l 2.5 6 l 6 2.5 l -6 2.5 l -2.5 6 l -2.5 -6 l -6 -2.5 l 6 -2.5 z" />
        <path d="M 52 46 l 2 4.5 l 4.5 2 l -4.5 2 l -2 4.5 l -2 -4.5 l -4.5 -2 l 4.5 -2 z" />
      </g>
    );
  if (effect === "question")
    return <text x={138} y={44} className="cat-pop" fontSize={24} fontWeight={700} fill={c} fontFamily="var(--font-display)">?</text>;
  return <text x={138} y={44} className="cat-pop" fontSize={20} fill={c}>♪</text>;
}

export function CatSvg({ cat, view, walking = false, size = 200, label }: { cat: CatDef; view: CatView; walking?: boolean; size?: number; label?: string }) {
  const poses: Pose[] = ["sit", "lie", "curl", "stretch", "walk"];
  return (
    <svg viewBox="0 0 200 170" width={size} height={size * 0.85} className="cat-svg overflow-visible" role="img" aria-label={label ?? cat.label}>
      <ellipse cx={104} cy={161} rx={62} ry={6} fill="var(--text)" opacity={0.08} />
      <g className={`${view.hop ? "cat-hop" : ""} ${view.purr ? "cat-purr" : ""}`}>
        {poses.map((pose) => (
          <g key={pose} className={`cat-pose ${view.pose === pose ? "" : "is-hidden"}`} aria-hidden={view.pose !== pose}>
            {pose === "sit" && <Sit cat={cat} v={view} />}
            {pose === "lie" && <Lie cat={cat} v={view} />}
            {pose === "curl" && <Curl cat={cat} v={view} />}
            {pose === "stretch" && <Stretch cat={cat} v={view} />}
            {pose === "walk" && <Walk cat={cat} v={view} walking={walking} />}
          </g>
        ))}
      </g>
      <EffectLayer effect={view.effect} cat={cat} />
    </svg>
  );
}
