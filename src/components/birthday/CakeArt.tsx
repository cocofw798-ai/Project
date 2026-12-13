"use client";
import { useId } from "react";

/** x of each candle in the cake's 220-wide drawing. */
export const CANDLES = [70, 90, 110, 130, 150];
const CANDLE_COLOURS = ["#5bc0eb", "#ffd166", "#f0628f", "#9bc53d", "#c77dff"];

/** Every flavour at once: chocolate, strawberry, vanilla, and everything else. */
const BOTTOM = ["#7a4a2e", "#f7a8bd", "#f6e6bf", "#b5cf8f", "#97a6dc", "#f8dc7a"]; // chocolate, strawberry, vanilla, matcha, blueberry, lemon
const TOP = ["#f6e6bf", "#7a4a2e", "#f7a8bd"]; // vanilla, chocolate, strawberry

/**
 * The birthday cake: a two-tier patchwork of every flavour, because choosing one
 * wasn't possible. With candles that flicker while lit and smoke once blown out.
 */
/** With `fluid`, the cake fills its container's width instead of `width`. */
export function Cake({ width, lit, animate, candles = true, fluid = false }: { width: number; lit?: boolean[]; animate: boolean; candles?: boolean; fluid?: boolean }) {
  const id = useId().replace(/:/g, "");
  const bw = 164 / BOTTOM.length, tw = 116 / TOP.length;
  return (
    <svg viewBox="0 0 220 200" width={width} height={(width / 220) * 200} className={fluid ? "block h-auto w-full" : undefined} aria-hidden>
      <defs>
        <clipPath id={`${id}-b`}><rect x="28" y="116" width="164" height="66" rx="10" /></clipPath>
        <clipPath id={`${id}-t`}><rect x="52" y="72" width="116" height="46" rx="9" /></clipPath>
      </defs>
      <ellipse cx="110" cy="186" rx="98" ry="10" fill="#e6dccd" />
      <ellipse cx="110" cy="183" rx="92" ry="8" fill="#f6f0e6" />

      {/* Bottom tier: one band per flavour, with cream between the layers. */}
      <g clipPath={`url(#${id}-b)`}>
        {BOTTOM.map((c, i) => <rect key={i} x={28 + i * bw} y="116" width={bw + 0.5} height="66" fill={c} />)}
        <rect x="28" y="146" width="164" height="4" fill="#fffaf0" opacity="0.85" />
        <rect x="28" y="164" width="164" height="3.5" fill="#fffaf0" opacity="0.85" />
      </g>
      {/* Chocolate drip */}
      <path d="M28 128 Q28 116 40 116 L180 116 Q192 116 192 128 L192 132 Q186 146 180 132 Q175 140 168 132 Q160 152 152 132 Q146 140 138 132 Q130 148 122 132 Q116 140 108 132 Q100 154 92 132 Q86 140 78 132 Q70 146 62 132 Q56 140 48 132 Q40 150 34 132 Q31 138 28 132 Z" fill="#4a2a1a" />

      {/* Top tier */}
      <g clipPath={`url(#${id}-t)`}>
        {TOP.map((c, i) => <rect key={i} x={52 + i * tw} y="72" width={tw + 0.5} height="46" fill={c} />)}
        <rect x="52" y="100" width="116" height="3.5" fill="#fffaf0" opacity="0.85" />
      </g>
      {/* Strawberry icing */}
      <path d="M52 82 Q52 72 62 72 L158 72 Q168 72 168 82 L168 88 Q162 98 156 88 Q150 102 142 88 Q134 96 126 88 Q118 104 110 88 Q102 96 94 88 Q86 102 78 88 Q70 96 64 88 Q58 98 52 88 Z" fill="#f06292" />

      {/* Sprinkles, chocolate chips and blueberries */}
      {[[38, 156, "#ffd166", 20], [82, 172, "#5bc0eb", -30], [104, 156, "#c77dff", 50], [130, 174, "#ff8c42", 10], [172, 156, "#f0628f", -40],
        [70, 108, "#ffd166", -20], [96, 110, "#5bc0eb", 40], [148, 108, "#9bc53d", 25]].map(([x, y, c, r], i) => (
        <rect key={i} x={x as number} y={y as number} width="7" height="2.6" rx="1.3" fill={c as string} transform={`rotate(${r} ${(x as number) + 3.5} ${(y as number) + 1.3})`} />
      ))}
      {[[58, 170], [150, 160], [120, 108]].map(([x, y], i) => <circle key={`b${i}`} cx={x} cy={y} r="3.2" fill="#3d4a8f" />)}
      {[[180, 172], [46, 166], [124, 150]].map(([x, y], i) => <rect key={`c${i}`} x={x} y={y} width="5" height="5" rx="1" fill="#3b2216" transform={`rotate(20 ${x + 2.5} ${y + 2.5})`} />)}

      {/* Strawberries on the bottom tier's ledge */}
      {[40, 180].map((x) => (
        <g key={x} transform={`translate(${x} 108)`}>
          <path d="M0 -6 C6 -6 8 0 0 9 C-8 0 -6 -6 0 -6 Z" fill="#e0364a" />
          <path d="M-4 -6 L0 -9 L4 -6 L0 -4 Z" fill="#4c9a3f" />
          <circle cx="-2" cy="-1" r=".7" fill="#ffd166" /><circle cx="2" cy="1" r=".7" fill="#ffd166" /><circle cx="0" cy="4" r=".7" fill="#ffd166" />
        </g>
      ))}

      {/* Candles */}
      {candles && CANDLES.map((x, i) => (
        <g key={i}>
          <rect x={x - 3.5} y="44" width="7" height="30" rx="2" fill={CANDLE_COLOURS[i]} />
          <path d={`M${x - 3.5} 52 L${x + 3.5} 48 M${x - 3.5} 60 L${x + 3.5} 56 M${x - 3.5} 68 L${x + 3.5} 64`} stroke="#fff" strokeWidth="1.6" opacity="0.7" />
          <line x1={x} y1="44" x2={x} y2="39" stroke="#3b2a20" strokeWidth="1.4" strokeLinecap="round" />
          {lit?.[i] ? (
            <g className={animate ? "wish-flame" : undefined} style={{ transformOrigin: `${x}px 40px`, animationDelay: `${i * -0.17}s` }}>
              <ellipse cx={x} cy="30" rx="9" ry="12" fill="#ffd166" opacity="0.25" />
              <path d={`M${x} 18 C${x + 6} 26 ${x + 6} 34 ${x} 39 C${x - 6} 34 ${x - 6} 26 ${x} 18 Z`} fill="#ffb627" />
              <path d={`M${x} 26 C${x + 3} 30 ${x + 3} 35 ${x} 38 C${x - 3} 35 ${x - 3} 30 ${x} 26 Z`} fill="#fff4c2" />
            </g>
          ) : lit && animate && (
            <path className="wish-smoke" d={`M${x} 38 C${x - 5} 32 ${x + 5} 26 ${x} 20 C${x - 5} 14 ${x + 4} 8 ${x} 2`} fill="none" stroke="#b9b2aa" strokeWidth="2" strokeLinecap="round" />
          )}
        </g>
      ))}
      {!candles && (
        <g transform="translate(110 64)">
          <path d="M0 -8 C8 -8 10 0 0 11 C-10 0 -8 -8 0 -8 Z" fill="#e0364a" />
          <path d="M-5 -8 L0 -12 L5 -8 L0 -5 Z" fill="#4c9a3f" />
        </g>
      )}
    </svg>
  );
}

/** One slice: you can see every layer, so every flavour. */
export function CakeSlice({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 40 30" width={size} height={size * 0.75} aria-hidden>
      <ellipse cx="20" cy="27.5" rx="18" ry="2.5" fill="#000" opacity="0.12" />
      <path d="M3 26 L37 26 L37 12 L3 8 Z" fill="#f6e6bf" />
      <path d="M3 26 L37 26 L37 22 L3 22 Z" fill="#7a4a2e" />
      <path d="M3 18 L37 18.5 L37 15.5 L3 13.5 Z" fill="#f7a8bd" />
      <path d="M3 21 L37 21.5" stroke="#fffaf0" strokeWidth="1.2" />
      <path d="M3 13 L37 15" stroke="#b5cf8f" strokeWidth="1.6" />
      <path d="M3 8 L37 12 L37 14 Q33 17 31 13.5 Q27 16 24 12.8 Q20 15.5 17 11.8 Q12 14 10 10.8 Q6 12.5 3 10 Z" fill="#4a2a1a" />
      <path d="M26 7 C30 7 31 10 26 14 C21 10 22 7 26 7 Z" fill="#e0364a" />
      <path d="M24 7 L26 5.5 L28 7 L26 8 Z" fill="#4c9a3f" />
    </svg>
  );
}

/** A wrapped present with a bow; with `open`, the lid is off and to the side. */
export function PresentArt({ size, open = false }: { size: number; open?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <ellipse cx="50" cy="95" rx="40" ry="4" fill="#000" opacity="0.12" />
      <rect x="14" y="44" width="72" height="50" rx="4" fill="#c77dff" />
      <rect x="44" y="44" width="12" height="50" fill="#ffd166" />
      <g className={open ? "present-lid is-open" : "present-lid"}>
        <rect x="9" y="32" width="82" height="16" rx="4" fill="#b065ee" />
        <rect x="44" y="32" width="12" height="16" fill="#ffd166" />
        <path d="M50 32 C38 14 22 20 30 30 C34 34 44 33 50 32 Z" fill="#ffd166" stroke="#e0b54d" strokeWidth="1.2" />
        <path d="M50 32 C62 14 78 20 70 30 C66 34 56 33 50 32 Z" fill="#ffd166" stroke="#e0b54d" strokeWidth="1.2" />
        <circle cx="50" cy="31" r="4" fill="#f4c64f" />
      </g>
    </svg>
  );
}
