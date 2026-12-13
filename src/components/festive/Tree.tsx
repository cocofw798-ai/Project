/**
 * A little Christmas tree for the play room, with a present under it: lights that
 * twinkle out of step, a gold garland and a star. Purely decoration.
 */
const LIGHTS: [number, number, string][] = [
  [42, 40, "#ff5a5f"], [58, 47, "#ffd166"], [36, 60, "#6cb4ff"], [52, 66, "#ff9ad5"], [66, 74, "#4fd19a"],
  [30, 82, "#ffd166"], [46, 88, "#ff5a5f"], [62, 96, "#6cb4ff"], [24, 106, "#ff9ad5"], [40, 112, "#4fd19a"],
  [58, 114, "#ffd166"], [76, 108, "#ff5a5f"],
];

export function Tree({ height = 130 }: { height?: number }) {
  return (
    <svg viewBox="0 0 120 140" width={height * 120 / 140} height={height} aria-hidden className="block overflow-visible">
      <ellipse cx="56" cy="137" rx="50" ry="3" fill="var(--text)" opacity="0.1" />
      <rect x="44" y="118" width="12" height="16" rx="2" fill="#7a4e2d" />
      <g stroke="#1d5e38" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M50 46 L90 120 Q70 126 50 124 Q30 126 10 120 Z" fill="#2f8f57" />
        <path d="M50 28 L79 88 Q64 94 50 92 Q36 94 21 88 Z" fill="#359e61" />
        <path d="M50 12 L69 58 Q60 63 50 62 Q40 63 31 58 Z" fill="#3caa69" />
      </g>
      <g fill="none" stroke="#e8c25a" strokeWidth="1.6" strokeLinecap="round" opacity="0.9">
        <path d="M36 50 Q50 58 64 49" />
        <path d="M27 78 Q50 90 73 76" />
        <path d="M18 106 Q50 120 82 104" />
      </g>
      {LIGHTS.map(([x, y, c], i) => (
        <circle key={i} className="tree-light" cx={x} cy={y} r="2.6" fill={c} style={{ animationDelay: `${-((i * 5) % 9) * 0.31}s` }} />
      ))}
      <path className="tree-star" d="M50 0.5 L53 7.6 L60.6 8.2 L54.8 13.1 L56.6 20.5 L50 16.5 L43.4 20.5 L45.2 13.1 L39.4 8.2 L47 7.6 Z" fill="#ffd166" stroke="#c9962e" strokeWidth="0.8" strokeLinejoin="round" />
      {/* A present under the tree */}
      <rect x="82" y="116" width="30" height="20" rx="2" fill="#d8343f" stroke="#9e1f2a" strokeWidth="0.8" />
      <rect x="94.5" y="116" width="5" height="20" fill="#ffd166" />
      <rect x="80" y="112" width="34" height="6" rx="1.5" fill="#e2424c" stroke="#9e1f2a" strokeWidth="0.8" />
      <rect x="94.5" y="112" width="5" height="6" fill="#ffd166" />
      <path d="M97 112 C 91 104 86 108 92 112 M97 112 C 103 104 108 108 102 112" fill="none" stroke="#ffd166" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Snowflakes drifting past the play room window, and snow on the sill. Drawn inside the window's own SVG. */
const FLAKES: [number, number, number, number][] = [
  [16, 2.2, 7, 0], [30, 1.6, 9, -3], [44, 2, 6.5, -5], [70, 1.8, 8, -1.5], [84, 2.4, 7.5, -4], [98, 1.6, 10, -6], [24, 1.4, 8.5, -7], [92, 1.8, 6, -2.5],
];
export function WindowSnow() {
  return (
    <g>
      <clipPath id="window-sky"><rect x="8" y="8" width="104" height="80" rx="3" /></clipPath>
      <g clipPath="url(#window-sky)" fill="#fff">
        {FLAKES.map(([x, r, dur, delay], i) => (
          <circle key={i} className="window-flake" cx={x} cy={8} r={r} opacity={0.9} style={{ animationDuration: `${dur}s`, animationDelay: `${delay}s` }} />
        ))}
        <path d="M8 88 L8 84 Q20 80 34 83 Q48 85.5 62 82.5 Q80 79.5 96 83 Q106 85 112 82 L112 88 Z" opacity={0.95} />
      </g>
    </g>
  );
}
