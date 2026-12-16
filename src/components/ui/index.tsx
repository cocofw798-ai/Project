"use client";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Status } from "@/lib/progress";

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

type Variant = "primary" | "secondary" | "ghost" | "danger" | "inverse" | "onAccent";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-fg hover:brightness-110 active:translate-y-px",
  secondary: "bg-surface-2 text-fg border border-border hover:border-border-strong hover:bg-surface-3",
  ghost: "text-muted hover:text-fg hover:bg-surface-2",
  danger: "bg-danger-soft text-danger border border-danger/30 hover:bg-danger/20",
  /** For use on an accent-coloured panel: the main action, and a quieter one. */
  inverse: "bg-surface text-accent-text font-semibold hover:brightness-105 active:translate-y-px",
  onAccent: "text-accent-fg border border-current/30 hover:bg-current/10",
};
const base = "press inline-flex items-center justify-center gap-2 rounded-lg px-3.5 h-9 text-sm font-medium transition-[background,color,border-color,filter,transform] duration-150 disabled:opacity-50 disabled:pointer-events-none select-none";

export function Button({ variant = "secondary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" {...p} className={cx(base, variants[variant], className)} />;
}

export function ButtonLink({ href, variant = "secondary", className, children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return <Link href={href} className={cx(base, variants[variant], className)}>{children}</Link>;
}

export function Card({ className, children, as: As = "section" }: { className?: string; children: ReactNode; as?: "section" | "div" | "article" }) {
  return <As className={cx("card rounded-[18px] border border-border bg-surface p-5", className)}>{children}</As>;
}

export function ProgressBar({ value, label, className, tone = "accent" }: { value: number; label?: string; className?: string; tone?: "accent" | "secondary" | "success" }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  const color = tone === "success" ? "bg-success" : tone === "secondary" ? "bg-secondary" : "bg-accent";
  return (
    <div className={cx("h-1.5 w-full overflow-hidden rounded-full bg-surface-3", className)} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cx("bar-fill h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(.34,1.35,.5,1)]", color, pct === 100 && "is-full")} style={{ width: `${pct}%` }} />
    </div>
  );
}

const statusStyle: Record<Status, string> = {
  not_started: "text-subtle border-border",
  in_progress: "text-secondary-text border-secondary/40 bg-secondary/10",
  practicing: "text-warning border-warning/40 bg-warning-soft",
  mastered: "text-success border-success/40 bg-success-soft",
};
// Drawn with CSS, not font glyphs: half-circle characters render as odd shapes on some Android fonts.
const statusFill: Record<Status, string> = { not_started: "transparent", in_progress: "linear-gradient(90deg, currentColor 50%, transparent 50%)", practicing: "conic-gradient(currentColor 0 75%, transparent 75% 100%)", mastered: "currentColor" };
const statusText: Record<Status, string> = { not_started: "Not started", in_progress: "In progress", practicing: "Practising", mastered: "Mastered" };

/** Status uses text + glyph, never colour alone. */
export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.72rem] font-medium whitespace-nowrap", statusStyle[status], className)}>
      <span aria-hidden className="status-dot inline-block h-2 w-2 shrink-0 rounded-full border-[1.5px] border-current" style={{ background: statusFill[status] }} />{statusText[status]}
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center rounded-md bg-surface-3 px-1.5 py-0.5 text-[0.72rem] font-medium text-muted", className)}>{children}</span>;
}

export function Toggle({ checked, onChange, label, description, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; id: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-fg">{label}</label>
        {description && <p className="text-xs text-subtle mt-0.5">{description}</p>}
      </div>
      <button id={id} type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cx("switch relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors duration-200", checked ? "bg-accent border-accent" : "bg-surface-3 border-border-strong")}>
        <span className={cx("switch-knob absolute left-0.5 top-0.5 rounded-full bg-white shadow", checked && "is-on")} style={{ width: 18, height: 18 }} />
      </button>
    </div>
  );
}

/**
 * A row of choices where exactly one is picked. A pill slides behind the picked
 * one when it changes (measured from the buttons, so wrapping and text size are fine).
 */
export function Segmented<T extends string>({ value, options, onChange, label, size = "md" }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string; size?: "md" | "lg" }) {
  const box = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const place = () => {
      const b = el.querySelector<HTMLElement>('[aria-checked="true"]');
      if (b) setPill({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, options.length]);
  return (
    <div ref={box} role="radiogroup" aria-label={label} className="relative inline-flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1">
      {pill && <span aria-hidden className="seg-pill pointer-events-none absolute left-0 top-0 rounded-md bg-surface shadow-sm" style={{ width: pill.w, height: pill.h, transform: `translate(${pill.x}px, ${pill.y}px)` }} />}
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cx("relative rounded-md px-3 text-sm transition-colors duration-200", size === "lg" ? "h-9" : "h-8", value === o.id ? "text-fg" : "text-muted hover:text-fg", !pill && value === o.id && "bg-surface shadow-sm")}>{o.label}</button>
      ))}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <p className="font-medium text-fg">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, eyebrow, children, actions }: { title: string; eyebrow?: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {/* A line above the title only when it adds something the title doesn't say. */}
        {eyebrow && eyebrow.toLowerCase() !== title.toLowerCase() && <p className="label mb-1">{eyebrow}</p>}
        <h1 className="h-page">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-muted">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return <span role="status" aria-label={label} className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-ok" />;
}

export function Icon({ name, className = "h-[18px] w-[18px]" }: { name: IconName; className?: string }) {
  const d = ICONS[name];
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {d.map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}

export type IconName = keyof typeof ICONS;
const ICONS = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V20h14V9.5"],
  board: ["M4 4h7v7H4z", "M13 4h7v4h-7z", "M13 10h7v10h-7z", "M4 13h7v7H4z"],
  compass: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m15.5 8.5-2 5-5 2 2-5z"],
  code: ["m8 8-4 4 4 4", "m16 8 4 4-4 4", "m14 5-4 14"],
  flask: ["M9 3h6", "M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3", "M7 15h10"],
  folder: ["M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"],
  yarn: ["M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0", "M5.2 6.2c4.6.6 8.6 5 9.8 14.2", "M9.6 3.3c3.8 1.8 6.8 6.2 7.6 13.6", "M3.3 14.2c3.4-1 7.6.4 10 6.5"],
  clock: ["M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0", "M12 7v5l3.2 2"],
  chart: ["M4 20V10", "M10 20V4", "M16 20v-7", "M22 20H2"],
  gear: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", "M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z", "m21 21-4.3-4.3"],
  bookmark: ["M6 3h12v18l-6-4-6 4z"],
  pin: ["M12 17v5", "M9 3h6l-1 6 3 3H7l3-3z"],
  check: ["m5 12 5 5 9-10"],
  x: ["M6 6l12 12", "M18 6 6 18"],
  play: ["M7 5v14l11-7z"],
  pause: ["M8 5v14", "M16 5v14"],
  step: ["M6 5v14l9-7z", "M18 5v14"],
  reset: ["M3 12a9 9 0 1 0 3-6.7", "M3 4v5h5"],
  chat: ["M4 5h16v11H9l-5 4z"],
  lightbulb: ["M9 18h6", "M10 21h4", "M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"],
  arrowRight: ["M5 12h14", "m13 6 6 6-6 6"],
  arrowLeft: ["M19 12H5", "m11 6-6 6 6 6"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  sun: ["M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z", "M12 1v2", "M12 21v2", "M4.2 4.2l1.4 1.4", "M18.4 18.4l1.4 1.4", "M1 12h2", "M21 12h2", "M4.2 19.8l1.4-1.4", "M18.4 5.6l1.4-1.4"],
  moon: ["M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"],
  focus: ["M4 8V4h4", "M16 4h4v4", "M20 16v4h-4", "M8 20H4v-4", "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"],
  note: ["M5 3h10l4 4v14H5z", "M14 3v5h5", "M8 13h8", "M8 17h5"],
  book: ["M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z", "M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"],
  pencil: ["M4 20h4L19.5 8.5a2.1 2.1 0 0 0-4-4L4 16z", "m14 6 4 4"],
  flag: ["M5 22V4", "M5 4h12l-2.5 4L17 12H5"],
  paw: ["M8 17.5c0-2.6 1.8-4.8 4-4.8s4 2.2 4 4.8c0 1.4-1 2.3-2.3 2.3-.7 0-1.1-.4-1.7-.4s-1 .4-1.7.4C9 19.8 8 18.9 8 17.5Z", "M4.3 11.5a1.6 1.9 0 1 0 3.2 0 1.6 1.9 0 1 0-3.2 0", "M8 7.2a1.6 1.9 0 1 0 3.2 0 1.6 1.9 0 1 0-3.2 0", "M12.8 7.2a1.6 1.9 0 1 0 3.2 0 1.6 1.9 0 1 0-3.2 0", "M16.5 11.5a1.6 1.9 0 1 0 3.2 0 1.6 1.9 0 1 0-3.2 0"],
  lock: ["M6 11h12v10H6z", "M8 11V7a4 4 0 0 1 8 0v4"],
  sparkle: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"],
  trophy: ["M8 21h8", "M12 17v4", "M7 4h10v5a5 5 0 0 1-10 0z", "M17 6h3v2a3 3 0 0 1-3 3", "M7 6H4v2a3 3 0 0 0 3 3"],
  external: ["M14 4h6v6", "M20 4 10 14", "M19 14v6H4V5h6"],
} satisfies Record<string, string[]>;
