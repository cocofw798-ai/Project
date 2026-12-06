"use client";
import { useMemo, useState } from "react";
import { SORTS, randomArray, traceSort, type SortAlgorithm } from "@/lib/algo";
import { Button } from "@/components/ui";
import { ArrayBars, BarsLegend } from "./ArrayBars";
import { PlayerControls, WidgetFrame, useFramePlayer } from "./player";

export function SortingWidget({ caption, algorithms = ["insertion", "merge"] }: { caption?: string; algorithms?: SortAlgorithm[] }) {
  const [input, setInput] = useState([38, 27, 43, 3, 9, 82, 10, 15]);
  const [algo, setAlgo] = useState<SortAlgorithm>(algorithms[0]);
  const frames = useMemo(() => traceSort(algo, input), [algo, input]);
  const p = useFramePlayer(frames, 500);
  return (
    <WidgetFrame title="Sorting" caption={caption}>
      <div className="mb-3 flex flex-wrap gap-2">
        {SORTS.filter((x) => algorithms.includes(x.id)).map((x) => (
          <Button key={x.id} variant={algo === x.id ? "primary" : "secondary"} className="h-8 px-3 text-xs" onClick={() => { setAlgo(x.id); p.reset(); }}>{x.name}</Button>
        ))}
        <Button variant="ghost" className="h-8 px-3 text-xs" onClick={() => { setInput(randomArray(8, 90)); p.reset(); }}>New array</Button>
      </div>
      <ArrayBars frame={p.frame} />
      <p className="mt-2 min-h-[2.5em] text-sm" aria-live="polite">{p.frame.note}</p>
      <p className="mb-2 text-xs text-muted">Comparisons: <strong className="text-fg">{p.frame.comparisons}</strong> · Writes: <strong className="text-fg">{p.frame.writes}</strong></p>
      <PlayerControls p={p as never} />
      <div className="mt-2"><BarsLegend /></div>
    </WidgetFrame>
  );
}
