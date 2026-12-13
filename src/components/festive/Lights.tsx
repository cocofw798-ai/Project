/**
 * A string of fairy lights hanging from the bottom of the top bar in December.
 * The bulbs twinkle slowly and out of step; with motion reduced they just glow.
 */
const COLOURS = ["#ff5a5f", "#ffd166", "#4fd19a", "#6cb4ff", "#ff9ad5"];
const COUNT = 72; // 30px apart: enough for a wide screen, the rest is clipped
const SPACING = 30;

export function Lights() {
  return (
    <div className="fairy-lights pointer-events-none absolute inset-x-0 top-full h-[18px] overflow-hidden" aria-hidden>
      <svg className="absolute inset-x-0 top-0 h-[8px] w-full">
        <defs>
          <pattern id="fairy-wire" width={SPACING} height="8" patternUnits="userSpaceOnUse">
            <path d={`M0 1 Q${SPACING / 2} 7 ${SPACING} 1`} fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="8" fill="url(#fairy-wire)" />
      </svg>
      <div className="absolute inset-x-0 top-0 flex">
        {Array.from({ length: COUNT }, (_, i) => (
          <span key={i} className="fairy-bulb" style={{ ["--bulb" as string]: COLOURS[i % COLOURS.length], ["--d" as string]: `${-((i * 7) % 11) * 0.37}s` }} />
        ))}
      </div>
    </div>
  );
}
