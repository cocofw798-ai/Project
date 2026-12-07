"use client";
import { BRAND } from "@/config/brand";
import { useTrueColour } from "@/components/common/TrueColour";
import { CakeSlice } from "@/components/birthday/CakeArt";

/** With `party` (her birthday), a slice of cake sits on the corner of the paw. */
export function LogoMark({ size = 28, party = false }: { size?: number; party?: boolean }) {
  // Painted in true colours where a phone browser would grey out the paw.
  const { svgRef, canvas } = useTrueColour(size, size);
  return (
    <span className="relative inline-block shrink-0 align-middle" style={{ width: size, height: size }}>
    <svg ref={svgRef} viewBox="0 0 32 32" width={size} height={size} className="block" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--accent)" />
      <g fill="var(--accent-contrast)">
        <ellipse cx="16" cy="20.5" rx="6.2" ry="5" />
        <ellipse cx="8.6" cy="14" rx="2.3" ry="3" transform="rotate(-18 8.6 14)" />
        <ellipse cx="13" cy="9.6" rx="2.3" ry="3.1" transform="rotate(-6 13 9.6)" />
        <ellipse cx="19" cy="9.6" rx="2.3" ry="3.1" transform="rotate(6 19 9.6)" />
        <ellipse cx="23.4" cy="14" rx="2.3" ry="3" transform="rotate(18 23.4 14)" />
      </g>
    </svg>
    {canvas}
    {party && <span className="absolute -bottom-1.5 -right-2.5 drop-shadow-sm"><CakeSlice size={Math.round(size * 0.68)} /></span>}
    </span>
  );
}

export function Logo({ party = false }: { party?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark party={party} />
      <span className="font-display text-[1.15rem] font-semibold tracking-tight">{BRAND.name}</span>
    </span>
  );
}
