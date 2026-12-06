"use client";
import { useMemo, useState } from "react";
import { traceBinarySearch } from "@/lib/algo";
import { cx } from "@/components/ui";
import { PlayerControls, WidgetFrame, useFramePlayer } from "./player";

const ARR = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91, 97, 104, 120, 133, 150];

export function BinarySearchWidget({ caption }: { caption?: string }) {
  const [target, setTarget] = useState(72);
  const frames = useMemo(() => traceBinarySearch(ARR, target), [target]);
  const p = useFramePlayer(frames, 900);
  const f = p.frame;
  return (
    <WidgetFrame title="Binary search" caption={caption}>
      <label className="mb-3 flex items-center gap-2 text-sm">
        Target
        <input type="number" value={target} onChange={(e) => { setTarget(Number(e.target.value)); p.reset(); }} className="h-8 w-24 rounded-lg border border-border bg-surface-2 px-2 font-mono text-sm" />
      </label>
      <div className="flex flex-wrap gap-1" role="img" aria-label={`Sorted array; candidate range indices ${f.lo} to ${f.hi}`}>
        {ARR.map((v, i) => {
          const live = i >= f.lo && i <= f.hi;
          return (
            <div key={i} className="flex flex-col items-center">
              <span className="text-[0.6rem] text-subtle">{i === f.mid ? "mid" : i === f.lo && live ? "lo" : i === f.hi && live ? "hi" : " "}</span>
              <span className={cx("grid h-10 w-10 place-items-center rounded-md border font-mono text-sm transition-colors",
                f.found === i ? "border-success bg-success-soft text-success" : i === f.mid ? "border-accent bg-accent-soft text-accent-text" : live ? "border-border-strong bg-surface-2" : "border-transparent text-subtle opacity-40")}>{v}</span>
              <span className="text-[0.6rem] text-subtle">{i}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 min-h-[2.5em] text-sm" aria-live="polite">{f.note}</p>
      <p className="mb-2 text-xs text-muted">Comparisons: <strong className="text-fg">{f.comparisons}</strong> (a linear search could need up to {ARR.length})</p>
      <PlayerControls p={p as never} />
    </WidgetFrame>
  );
}
