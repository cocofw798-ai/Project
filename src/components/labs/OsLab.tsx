"use client";
import { useState } from "react";
import { recordLabUse } from "@/lib/actions";
import {
  ALGORITHMS, RACE_STEPS, SCHED_PRESETS, pageReplacement, raceFinished, raceStart, raceStep, schedule,
  type Algorithm, type PagePolicy, type Proc, type RaceState,
} from "@/lib/os";
import { Button, cx } from "@/components/ui";

const field = "h-8 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm";
const COLORS = ["#c4502f", "#2a7f74", "#6d4fd6", "#b7791f", "#2563eb", "#be185d", "#4d7c0f", "#475569"];

export function OsLab({ tab }: { tab: number }) {
  if (tab === 0) return <Scheduling />;
  if (tab === 1) return <Paging />;
  return <Race />;
}

/* ---------------- CPU scheduling ---------------- */

function Scheduling() {
  const [procs, setProcs] = useState<Proc[]>(SCHED_PRESETS[0].procs);
  const [presetId, setPresetId] = useState(SCHED_PRESETS[0].id);
  const [algo, setAlgo] = useState<Algorithm>("fcfs");
  const [quantum, setQuantum] = useState(2);
  const r = schedule(procs, algo, quantum);
  const all = ALGORITHMS.map((a) => ({ ...a, avg: schedule(procs, a.id, quantum).avgWaiting }));
  const best = Math.min(...all.map((a) => a.avg));
  const color = (id: string | null) => (id === null ? "transparent" : COLORS[procs.findIndex((p) => p.id === id) % COLORS.length]);
  const edit = (i: number, k: keyof Proc, v: string) => {
    recordLabUse("os:sched");
    setPresetId("custom");
    setProcs((ps) => ps.map((p, j) => (j !== i ? p : { ...p, [k]: k === "id" ? v.slice(0, 6) : Math.max(k === "burst" ? 1 : 0, Math.min(40, Math.round(Number(v) || 0))) })));
  };
  const scale = Math.max(14, Math.min(36, 640 / Math.max(1, r.makespan)));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select aria-label="Example workload" value={presetId} onChange={(e) => { const p = SCHED_PRESETS.find((x) => x.id === e.target.value); if (p) { setPresetId(p.id); setProcs(p.procs); } }} className={field}>
          {SCHED_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          {presetId === "custom" && <option value="custom">Your own</option>}
        </select>
        <select aria-label="Scheduling algorithm" value={algo} onChange={(e) => { setAlgo(e.target.value as Algorithm); recordLabUse("os:sched"); }} className={field}>
          {ALGORITHMS.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
        </select>
        {algo === "rr" && (
          <label className="flex items-center gap-2 text-xs text-muted">Quantum {quantum}
            <input type="range" min={1} max={8} value={quantum} onChange={(e) => setQuantum(Number(e.target.value))} className="w-24 accent-[var(--accent)]" aria-label="Time quantum" />
          </label>
        )}
      </div>
      <p className="text-xs text-muted">{ALGORITHMS.find((a) => a.id === algo)!.about} {SCHED_PRESETS.find((p) => p.id === presetId)?.about}</p>

      <div className="overflow-x-auto">
        <svg width={r.makespan * scale + 20} height={64} role="img" aria-label={`Gantt chart: ${r.segments.map((s) => `${s.id ?? "idle"} ${s.start}–${s.end}`).join(", ")}`}>
          {r.segments.map((s, i) => (
            <g key={i}>
              <rect x={s.start * scale} y={4} width={(s.end - s.start) * scale} height={32} rx={4} fill={color(s.id)} stroke={s.id === null ? "var(--border-strong)" : "none"} strokeDasharray={s.id === null ? "3 3" : undefined} />
              <text x={(s.start + (s.end - s.start) / 2) * scale} y={25} textAnchor="middle" fontSize={11} fontWeight={600} fill={s.id === null ? "var(--text-muted)" : "#fff"}>{(s.end - s.start) * scale > 22 ? s.id ?? "idle" : ""}</text>
              <text x={s.start * scale} y={52} fontSize={10} fill="var(--text-muted)" textAnchor={i === 0 ? "start" : "middle"}>{s.start}</text>
            </g>
          ))}
          <text x={r.makespan * scale} y={52} fontSize={10} fill="var(--text-muted)" textAnchor="middle">{r.makespan}</text>
        </svg>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="py-1">Process</th><th>Arrives</th><th>Burst</th>{algo === "priority" && <th>Priority</th>}<th>Starts</th><th>Finishes</th><th>Waiting</th><th>Turnaround</th><th /></tr></thead>
          <tbody>
            {procs.map((p, i) => {
              const res = r.results.find((x) => x.id === p.id);
              return (
                <tr key={i} className="border-t border-border">
                  <td className="py-1"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color(p.id) }} /><input value={p.id} onChange={(e) => edit(i, "id", e.target.value)} aria-label={`Name of process ${i + 1}`} className="w-14 bg-transparent font-mono outline-none" /></td>
                  <td><input type="number" value={p.arrival} min={0} onChange={(e) => edit(i, "arrival", e.target.value)} aria-label={`${p.id} arrival time`} className={cx(field, "h-7 w-14 font-mono")} /></td>
                  <td><input type="number" value={p.burst} min={1} onChange={(e) => edit(i, "burst", e.target.value)} aria-label={`${p.id} burst time`} className={cx(field, "h-7 w-14 font-mono")} /></td>
                  {algo === "priority" && <td><input type="number" value={p.priority} min={0} onChange={(e) => edit(i, "priority", e.target.value)} aria-label={`${p.id} priority`} className={cx(field, "h-7 w-14 font-mono")} /></td>}
                  <td className="font-mono">{res?.start ?? "—"}</td><td className="font-mono">{res?.finish ?? "—"}</td>
                  <td className="font-mono">{res?.waiting ?? "—"}</td><td className="font-mono">{res?.turnaround ?? "—"}</td>
                  <td><button onClick={() => setProcs((ps) => ps.filter((_, j) => j !== i))} disabled={procs.length <= 1} aria-label={`Remove ${p.id}`} className="px-2 text-subtle hover:text-danger disabled:opacity-30">✕</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Button className="h-8 text-xs" disabled={procs.length >= 8} onClick={() => { setPresetId("custom"); setProcs((ps) => [...ps, { id: `P${ps.length + 1}`, arrival: 0, burst: 3, priority: 1 }]); }}>+ Add process</Button>

      <dl className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-4">
        {[["Average waiting", r.avgWaiting], ["Average turnaround", r.avgTurnaround], ["Average response", r.avgResponse], ["Context switches", r.contextSwitches]].map(([k, v]) => (
          <div key={k as string} className="rounded-lg bg-surface-2 p-3"><dt className="text-xs text-muted">{k}</dt><dd className="font-mono text-lg">{Number(v).toFixed(Number.isInteger(v) ? 0 : 2)}</dd></div>
        ))}
      </dl>
      <div>
        <p className="mb-1 text-sm font-medium">Same workload, every algorithm (average waiting time)</p>
        <ul className="space-y-1">
          {all.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:flex-nowrap">
              <span className="w-full sm:w-44 sm:shrink-0">{a.title}{a.id === "rr" ? ` (q=${quantum})` : ""}</span>
              <span className="min-w-0 flex-1"><span className="block h-3 rounded-sm" style={{ width: `${Math.max(3, (a.avg / Math.max(...all.map((x) => x.avg), 1)) * 100)}%`, background: a.avg === best ? "var(--success)" : "var(--border-strong)" }} /></span>
              <span className="shrink-0 font-mono">{a.avg.toFixed(2)}{a.avg === best ? " · lowest" : ""}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------------- Page replacement ---------------- */

function Paging() {
  const [text, setText] = useState("7 0 1 2 0 3 0 4 2 3 0 3 2");
  const [frames, setFrames] = useState(3);
  const [policy, setPolicy] = useState<PagePolicy>("lru");
  const refs = text.split(/[\s,]+/).filter(Boolean).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < 100).slice(0, 30);
  const r = pageReplacement(refs, frames, policy);
  const counts = (["fifo", "lru", "opt"] as const).map((p) => [p, pageReplacement(refs, frames, p).faults] as const);
  const names: Record<PagePolicy, string> = { fifo: "FIFO", lru: "LRU", opt: "Optimal" };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">A process has more pages than fit in its memory frames. When it needs a page that isn’t loaded (a page fault), one page must be evicted. Which one?</p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select aria-label="Replacement policy" value={policy} onChange={(e) => { setPolicy(e.target.value as PagePolicy); recordLabUse("os:paging"); }} className={field}>
          <option value="fifo">FIFO: evict the page loaded longest ago</option>
          <option value="lru">LRU: evict the page used longest ago</option>
          <option value="opt">Optimal: evict the page needed furthest in future</option>
        </select>
        <label className="flex items-center gap-2 text-xs text-muted">Frames {frames}
          <input type="range" min={1} max={6} value={frames} onChange={(e) => setFrames(Number(e.target.value))} className="w-24 accent-[var(--accent)]" aria-label="Number of frames" />
        </label>
        <Button className="h-8 text-xs" onClick={() => { setText("1 2 3 4 1 2 5 1 2 3 4 5"); setPolicy("fifo"); }}>Try Bélády’s anomaly</Button>
      </div>
      <label className="block text-sm">Pages requested, in order
        <input value={text} onChange={(e) => setText(e.target.value)} className={cx(field, "mt-1 w-full font-mono")} />
      </label>
      <div className="overflow-x-auto">
        <table className="font-mono text-xs">
          <thead>
            <tr><th className="pr-2 text-left font-sans text-subtle">Request</th>{r.steps.map((s, i) => <th key={i} className="w-8 text-center">{s.page}</th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: frames }, (_, f) => (
              <tr key={f}>
                <th className="pr-2 text-left font-sans font-normal text-subtle">Frame {f + 1}</th>
                {r.steps.map((s, i) => <td key={i} className={cx("h-7 w-8 border border-border text-center", s.slot === f && (s.hit ? "bg-success-soft" : "bg-warning-soft font-semibold"))}>{s.frames[f] ?? ""}</td>)}
              </tr>
            ))}
            <tr><th className="pr-2 text-left font-sans font-normal text-subtle">Result</th>{r.steps.map((s, i) => <td key={i} className={cx("text-center", s.hit ? "text-success" : "text-warning")}>{s.hit ? "✓" : "F"}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <p className="text-sm"><strong>{r.faults}</strong> page fault{r.faults === 1 ? "" : "s"} with {names[policy]} and {frames} frame{frames === 1 ? "" : "s"}. Compare: {counts.map(([p, n]) => `${names[p]} ${n}`).join(" · ")}.</p>
      <p className="text-xs text-muted">Optimal needs to know the future, so no real OS can use it; it’s the yardstick. LRU approximates it by assuming the recent past predicts the near future.{policy === "fifo" ? " With FIFO, adding frames can occasionally cause more faults (Bélády’s anomaly): try the button above with 3 and then 4 frames." : ""}</p>
    </div>
  );
}

/* ---------------- Race condition ---------------- */

function Race() {
  const [s, setS] = useState<RaceState>(() => raceStart(2));
  const [lock, setLock] = useState(false);
  const expected = s.loops * 2;
  const finished = raceFinished(s, 0) && raceFinished(s, 1);
  // With a lock, a thread may only begin read–add–write while the other isn't in the middle of one.
  const blocked = (i: 0 | 1) => lock && s.threads[i].pc === 0 && s.threads[i === 0 ? 1 : 0].pc !== 0;
  const step = (i: 0 | 1) => { recordLabUse("os:race"); setS(raceStep(s, i)); };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Two threads share one variable, <code className="font-mono">count</code>, and each runs <code className="font-mono">count = count + 1</code> {s.loops === 2 ? "twice" : `${s.loops} times`}. That one line is really three steps: read, add, write. You’re the scheduler: choose which thread runs next.</p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={lock} onChange={(e) => { setLock(e.target.checked); setS(raceStart(s.loops)); }} className="accent-[var(--accent)]" /> Protect the update with a lock</label>
        <Button className="h-8 text-xs" onClick={() => setS(raceStart(s.loops))}>Start over</Button>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
        {([0, 1] as const).map((i) => {
          const t = s.threads[i];
          return (
            <div key={i} className="rounded-lg border border-border p-3">
              <p className="font-medium">Thread {i === 0 ? "A" : "B"}</p>
              <ol className="mt-2 space-y-1 font-mono text-xs">
                {RACE_STEPS.map((st, k) => <li key={st} className={cx("rounded px-2 py-1", !raceFinished(s, i) && t.pc === k ? "bg-accent-soft text-accent-text" : "text-muted")}>{k === 0 ? "reg = count" : k === 1 ? "reg = reg + 1" : "count = reg"}</li>)}
              </ol>
              <p className="mt-2 text-xs text-muted">Register: {t.local ?? "—"} · done {t.loops}/{s.loops}</p>
              <Button variant="primary" className="mt-2 h-8 w-full text-xs" disabled={raceFinished(s, i) || blocked(i)} onClick={() => step(i)}>
                {raceFinished(s, i) ? "Finished" : blocked(i) ? "Waiting for the lock" : `Run: ${RACE_STEPS[t.pc]}`}
              </Button>
            </div>
          );
        })}
        <div className="rounded-lg bg-surface-2 p-3 text-center">
          <p className="text-xs text-muted">Shared count</p>
          <p className="font-mono text-4xl font-semibold">{s.shared}</p>
          <p className="text-xs text-muted">should end at {expected}</p>
          {finished && (s.shared === expected
            ? <p className="mt-2 text-sm text-success">Correct. {lock ? "The lock made each read–add–write happen without interruption." : "This time the steps didn't overlap. Try interleaving them."}</p>
            : <p className="mt-2 text-sm text-warning">Lost {expected - s.shared} update{expected - s.shared === 1 ? "" : "s"}! Both threads read the same value before either wrote. That’s a race condition.</p>)}
        </div>
      </div>
      {s.log.length > 0 && <ol className="list-decimal space-y-0.5 pl-5 text-xs text-muted">{s.log.map((l, i) => <li key={i}>{l}</li>)}</ol>}
    </div>
  );
}
