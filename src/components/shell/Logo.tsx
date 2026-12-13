"use client";
import { BRAND } from "@/config/brand";
import { useTrueColour } from "@/components/common/TrueColour";
import { CakeSlice } from "@/components/birthday/CakeArt";

/** A sprig of holly: two leaves and three berries. */
function Holly({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 24 20" width={size} height={size * 20 / 24} aria-hidden className="block">
      <path d="M12 12 C 9 13 6 12.5 2.5 9.5 C 4 9.2 4.6 8 4.4 6.6 C 5.8 7.4 7.2 7 7.8 5.8 C 8.6 7.8 10.6 9.6 12 12 Z" fill="#2f8f57" stroke="#1d5e38" strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M12 12 C 15 13 18 12.5 21.5 9.5 C 20 9.2 19.4 8 19.6 6.6 C 18.2 7.4 16.8 7 16.2 5.8 C 15.4 7.8 13.4 9.6 12 12 Z" fill="#3aa265" stroke="#1d5e38" strokeWidth="0.7" strokeLinejoin="round" />
      <circle cx="10.4" cy="13.6" r="2.3" fill="#d8343f" stroke="#9e1f2a" strokeWidth="0.5" />
      <circle cx="13.8" cy="13.8" r="2.3" fill="#e2424c" stroke="#9e1f2a" strokeWidth="0.5" />
      <circle cx="12.1" cy="16.4" r="2.3" fill="#d8343f" stroke="#9e1f2a" strokeWidth="0.5" />
      <circle cx="9.7" cy="12.9" r="0.6" fill="#fff" opacity="0.7" />
    </svg>
  );
}

/** With `party` (her birthday), a slice of cake sits on the corner of the paw; with `festive`, a sprig of holly. */
export function LogoMark({ size = 28, party = false, festive = false }: { size?: number; party?: boolean; festive?: boolean }) {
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
    {festive && !party && <span className="absolute -right-2 -top-1.5 drop-shadow-sm"><Holly size={Math.round(size * 0.66)} /></span>}
    </span>
  );
}

export function Logo({ party = false, festive = false }: { party?: boolean; festive?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark party={party} festive={festive} />
      <span className="font-display text-[1.15rem] font-semibold tracking-tight">{BRAND.name}</span>
    </span>
  );
}
