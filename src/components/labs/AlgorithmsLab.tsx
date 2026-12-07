"use client";
import { useMemo, useState } from "react";
import { SAMPLE_GRAPH, SORTS, randomArray, traceBinarySearch, traceLinearSearch, traceSort, traceTraversal, type SortAlgorithm } from "@/lib/algo";
import { recordLabUse } from "@/lib/actions";
import { Button, cx } from "@/components/ui";
import { ArrayBars, BarsLegend } from "@/components/widgets/ArrayBars";
import { PlayerControls, useFramePlayer } from "@/components/widgets/player";

const PRESETS: Record<string, (n: number) => number[]> = {
  Random: (n) => randomArray(n, 95),
  Sorted: (n) => Array.from({ length: n }, (_, i) => 5 + i * 6),
  Reversed: (n) => Array.from({ length: n }, (_, i) => 5 + (n - i) * 6),
  "Nearly sorted": (n) => { const a = Array.from({ length: n }, (_, i) => 5 + i * 6); [a[1], a[n - 2]] = [a[n - 2], a[1]]; return a; },
};

function useInput() {
  const [n, setN] = useState(12);
  const [preset, setPreset] = useState("Random");
  const [input, setInput] = useState(() => PRESETS.Random(12));
  const regen = (p = preset, size = n) => setInput(PRESETS[p](size));
  const controls = (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <select aria-label="Input shape" value={preset} onChange={(e) => { setPreset(e.target.value); regen(e.target.value); }} className="h-8 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm">
        {Object.keys(PRESETS).map((p) => <option key={p}>{p}</option>)}
      </select>
      <label className="flex items-center gap-2 text-xs text-muted">n = {n}<input type="range" min={4} max={24} value={n} onChange={(e) => { const v = Number(e.target.value); setN(v); regen(preset, v); }} className="w-24 accent-[var(--accent)]" aria-label="Array size" /></label>
      <Button variant="ghost" className="h-8 text-xs" onClick={() => regen()}>New input</Button>
    </div>
  );
  return { input, controls };
}

export function AlgorithmsLab({ tab }: { tab: number }) {
  if (tab === 0) return <SortLab />;
  if (tab === 1) return <CompareLab />;
  if (tab === 2) return <SearchLab />;
  return <GraphLab />;
}

function SortLab() {
  const { input, controls } = useInput();
  const [algo, setAlgo] = useState<SortAlgorithm>("bubble");
  const frames = useMemo(() => traceSort(algo, input), [algo, input]);
  const p = useFramePlayer(frames, 350);
  const info = SORTS.find((x) => x.id === algo)!;
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {SORTS.map((x) => <Button key={x.id} variant={algo === x.id ? "primary" : "secondary"} className="h-8 px-3 text-xs" onClick={() => { setAlgo(x.id); p.reset(); recordLabUse(`algo:${x.id}`); }}>{x.name}</Button>)}
      </div>
      <div className="mb-3">{controls}</div>
      <ArrayBars frame={p.frame} height={180} />
      <p className="mt-2 min-h-[2.5em] text-sm" aria-live="polite">{p.frame.note}</p>
      <p className="mb-2 text-xs text-muted">{info.complexity} · {info.stable ? "stable" : "not stable"} · Comparisons: <strong className="text-fg">{p.frame.comparisons}</strong> · Writes: <strong className="text-fg">{p.frame.writes}</strong></p>
      <PlayerControls p={p as never} />
      <div className="mt-2"><BarsLegend /></div>
    </div>
  );
}

function CompareLab() {
  const { input, controls } = useInput();
  const [a, setA] = useState<SortAlgorithm>("insertion");
  const [b, setB] = useState<SortAlgorithm>("merge");
  const fa = useMemo(() => traceSort(a, input), [a, input]);
  const fb = useMemo(() => traceSort(b, input), [b, input]);
  // Step both by "fraction of work" so the faster one finishes first.
  const longest = Math.max(fa.length, fb.length);
  const steps = useMemo(() => Array.from({ length: longest }, (_, i) => i), [longest]);
  const p = useFramePlayer(steps, 200);
  const pick = (f: typeof fa) => f[Math.min(p.index, f.length - 1)];
  const sel = (v: SortAlgorithm, set: (x: SortAlgorithm) => void, label: string) => (
    <select aria-label={label} value={v} onChange={(e) => { set(e.target.value as SortAlgorithm); p.reset(); }} className="h-8 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm">
      {SORTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
    </select>
  );
  return (
    <div>
      <div className="mb-3">{controls}</div>
      <p className="mb-3 text-xs text-muted">Both run on the same input, one recorded step per tick. The one that finishes first did fewer steps.</p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
        {([[a, setA, fa, "Algorithm A"], [b, setB, fb, "Algorithm B"]] as const).map(([v, set, f, label]) => {
          const fr = pick(f);
          const done = p.index >= f.length - 1;
          return (
            <div key={label}>
              <div className="mb-2 flex items-center justify-between gap-2">{sel(v, set, label)}<span className={cx("text-xs", done ? "font-medium text-success" : "text-subtle")}>{done ? "Done" : "Running"}</span></div>
              <ArrayBars frame={fr} height={140} />
              <p className="mt-2 text-xs text-muted">Comparisons <strong className="text-fg">{fr.comparisons}</strong> · Writes <strong className="text-fg">{fr.writes}</strong> · Steps {Math.min(p.index + 1, f.length)}/{f.length}</p>
            </div>
          );
        })}
      </div>
      <div className="mt-4"><PlayerControls p={{ ...p, toggle: () => { recordLabUse("algo:compare"); p.toggle(); } } as never} label="Tick" /></div>
      <p className="mt-3 text-xs text-muted">Final totals on this input: A = {fa.at(-1)!.comparisons} comparisons, B = {fb.at(-1)!.comparisons} comparisons.</p>
    </div>
  );
}

const SEARCH_ARR = [3, 7, 11, 14, 19, 22, 28, 31, 37, 42, 46, 53, 58, 64, 71, 77, 85, 92];

function SearchLab() {
  const [target, setTarget] = useState(64);
  const bin = useMemo(() => traceBinarySearch(SEARCH_ARR, target), [target]);
  const lin = useMemo(() => traceLinearSearch(SEARCH_ARR, target), [target]);
  const steps = useMemo(() => Array.from({ length: Math.max(bin.length, lin.length) }, (_, i) => i), [bin, lin]);
  const p = useFramePlayer(steps, 700);
  const row = (frames: typeof bin, label: string, binary: boolean) => {
    const f = frames[Math.min(p.index, frames.length - 1)];
    return (
      <div>
        <p className="mb-1.5 text-sm font-medium">{label} <span className="text-xs font-normal text-muted">— {f.comparisons} comparison{f.comparisons === 1 ? "" : "s"}</span></p>
        <div className="flex flex-wrap gap-1">
          {SEARCH_ARR.map((v, i) => {
            const live = binary ? i >= f.lo && i <= f.hi : i >= f.lo;
            return <span key={i} className={cx("grid h-8 w-8 place-items-center rounded font-mono text-xs", f.found === i ? "bg-success text-bg" : f.mid === i ? "bg-accent text-accent-fg" : live ? "bg-surface-3" : "bg-surface-2 text-subtle opacity-50")}>{v}</span>;
          })}
        </div>
        <p className="mt-1 text-xs text-muted">{f.note}</p>
      </div>
    );
  };
  return (
    <div className="space-y-5">
      <label className="flex items-center gap-2 text-sm">Target <input type="number" value={target} onChange={(e) => { setTarget(Number(e.target.value)); p.reset(); }} className="h-8 w-20 rounded-lg border border-border bg-surface-2 px-2 font-mono text-sm" /></label>
      {row(lin, "Linear search", false)}
      {row(bin, "Binary search", true)}
      <PlayerControls p={{ ...p, toggle: () => { recordLabUse("algo:search"); p.toggle(); } } as never} />
    </div>
  );
}

function GraphLab() {
  const [kind, setKind] = useState<"bfs" | "dfs">("bfs");
  const [start, setStart] = useState("A");
  const frames = useMemo(() => traceTraversal(SAMPLE_GRAPH, start, kind), [kind, start]);
  const p = useFramePlayer(frames, 900);
  const f = p.frame;
  const pos = Object.fromEntries(SAMPLE_GRAPH.nodes.map((n) => [n.id, n]));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button variant={kind === "bfs" ? "primary" : "secondary"} className="h-8 text-xs" onClick={() => { setKind("bfs"); p.reset(); recordLabUse("algo:bfs"); }}>Breadth-first (queue)</Button>
        <Button variant={kind === "dfs" ? "primary" : "secondary"} className="h-8 text-xs" onClick={() => { setKind("dfs"); p.reset(); recordLabUse("algo:dfs"); }}>Depth-first (stack)</Button>
        <label className="ml-2 flex items-center gap-1.5 text-sm">Start
          <select value={start} onChange={(e) => { setStart(e.target.value); p.reset(); }} className="h-8 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm">{SAMPLE_GRAPH.nodes.map((n) => <option key={n.id}>{n.id}</option>)}</select>
        </label>
      </div>
      <svg viewBox="0 0 480 210" className="w-full max-w-xl" role="img" aria-label={`Graph traversal; visited so far: ${f.order.join(", ") || "none"}`}>
        {SAMPLE_GRAPH.edges.map(([u, v]) => <line key={u + v} x1={pos[u].x} y1={pos[u].y} x2={pos[v].x} y2={pos[v].y} stroke="var(--border-strong)" strokeWidth={2} />)}
        {SAMPLE_GRAPH.nodes.map((n) => {
          const cur = f.current === n.id, vis = f.visited.includes(n.id), fr = f.frontier.includes(n.id);
          return (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r={18} fill={cur ? "var(--accent)" : vis ? "var(--success)" : fr ? "var(--surface-3)" : "var(--surface-2)"} stroke={fr ? "var(--accent)" : "var(--border-strong)"} strokeWidth={fr ? 2.5 : 1.5} strokeDasharray={fr && !vis ? "4 3" : undefined} />
              <text x={n.x} y={n.y + 5} textAnchor="middle" className="font-mono text-[14px]" fill={cur || vis ? "var(--bg)" : "var(--text)"}>{n.id}</text>
              {vis && <text x={n.x + 20} y={n.y - 14} className="text-[10px]" fill="var(--text-muted)">{f.order.indexOf(n.id) + 1}</text>}
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-sm" aria-live="polite">{f.note}</p>
      <p className="mt-1 font-mono text-xs text-muted">{kind === "bfs" ? "queue (front → back)" : "stack (bottom → top)"}: [{f.frontier.join(", ")}] · order: {f.order.join(" → ") || "—"}</p>
      <div className="mt-3"><PlayerControls p={p as never} /></div>
    </div>
  );
}
