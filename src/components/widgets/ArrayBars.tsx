"use client";
import type { SortFrame } from "@/lib/algo";
import { cx } from "@/components/ui";

/** Bars for sorting visualisations. Colour is never the only signal: compared/written bars also get a marker. */
export function ArrayBars({ frame, height = 160 }: { frame: SortFrame; height?: number }) {
  const max = Math.max(1, ...frame.array);
  const sorted = new Set(frame.sorted);
  return (
    <div className="flex items-end gap-1" style={{ height }} role="img" aria-label={`Array: ${frame.array.join(", ")}`}>
      {frame.array.map((v, i) => {
        const cmp = frame.compare?.includes(i);
        const wr = frame.write?.includes(i);
        const inRange = !frame.range || (i >= frame.range[0] && i <= frame.range[1]);
        return (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" style={{ height: "100%" }}>
            <span className="text-[0.6rem] leading-none text-subtle">{cmp ? "▼" : wr ? "●" : frame.pivot === i ? "P" : " "}</span>
            <div
              className={cx("w-full rounded-t-sm transition-[height,background-color] duration-200",
                wr ? "bg-secondary" : cmp ? "bg-accent" : frame.pivot === i ? "bg-warning" : sorted.has(i) ? "bg-success/70" : "bg-surface-3",
                !inRange && "opacity-35")}
              style={{ height: `${(v / max) * 82}%` }}
            />
            <span className="font-mono text-[0.65rem] text-muted">{v}</span>
          </div>
        );
      })}
    </div>
  );
}

export function BarsLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-[0.7rem] text-muted">
      <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-accent" />▼ compared</span>
      <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-secondary" />● written</span>
      <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-warning" />P pivot</span>
      <span><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-success/70" />final position</span>
    </p>
  );
}
