/**
 * Paper bunting along the bottom of the top bar on her birthday. Drawn as a tiled
 * SVG pattern, so the flags keep their shape at any width.
 */
const FLAGS = ["#e0364a", "#ffd166", "#7cc6a4", "#c77dff", "#f7a8bd"];
const W = 30;

export function Bunting() {
  return (
    <svg className="bunting pointer-events-none absolute inset-x-0 top-full h-[22px] w-full" aria-hidden>
      <defs>
        <pattern id="bunting-flags" width={W * FLAGS.length} height="22" patternUnits="userSpaceOnUse">
          {FLAGS.map((c, i) => (
            <g key={c} transform={`translate(${i * W} 0)`}>
              <path d={`M0 1.5 Q${W / 2} 6 ${W} 1.5`} fill="none" stroke="#b89a7a" strokeWidth="1" />
              <path d={`M5 3.2 L${W - 5} 3.2 L${W / 2} 19 Z`} fill={c} />
              <path d={`M5 3.2 L${W - 5} 3.2 L${W / 2} 6.5 Z`} fill="#000" opacity="0.08" />
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="22" fill="url(#bunting-flags)" />
    </svg>
  );
}
