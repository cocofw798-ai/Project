import { BRAND } from "@/config/brand";

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--accent)" />
      <g fill="var(--accent-contrast)">
        <ellipse cx="16" cy="20.5" rx="6.2" ry="5" />
        <ellipse cx="8.6" cy="14" rx="2.3" ry="3" transform="rotate(-18 8.6 14)" />
        <ellipse cx="13" cy="9.6" rx="2.3" ry="3.1" transform="rotate(-6 13 9.6)" />
        <ellipse cx="19" cy="9.6" rx="2.3" ry="3.1" transform="rotate(6 19 9.6)" />
        <ellipse cx="23.4" cy="14" rx="2.3" ry="3" transform="rotate(18 23.4 14)" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-[1.15rem] font-semibold tracking-tight">{BRAND.name}</span>
    </span>
  );
}
