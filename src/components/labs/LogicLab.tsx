"use client";
import { useState } from "react";
import { recordLabUse } from "@/lib/actions";
import { dFlipFlop, type Circuit } from "@/lib/logic";
import { Button, cx } from "@/components/ui";
import { CircuitBuilder } from "@/components/logic/CircuitBuilder";
import { LogicGatesWidget } from "@/components/widgets/LogicGates";
import { TruthTableWidget } from "@/components/widgets/TruthTable";

export function LogicLab({ tab }: { tab: number }) {
  if (tab === 0) return <LogicGatesWidget bare />;
  if (tab === 1) return <TruthTableWidget bare expression="(p and q) or not r" />;
  if (tab === 2) return <CircuitSandbox />;
  return <FlipFlop />;
}

function CircuitSandbox() {
  const [n, setN] = useState(2);
  const [c, setC] = useState<Circuit>({ inputs: ["A", "B"], gates: [{ type: "XOR", a: "in:0", b: "in:1" }, { type: "AND", a: "in:0", b: "in:1" }], output: "g:0" });
  const setInputs = (k: number) => { setN(k); setC({ inputs: ["A", "B", "C"].slice(0, k), gates: [], output: null }); };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        Inputs:
        {[1, 2, 3].map((k) => <Button key={k} variant={n === k ? "primary" : "secondary"} className="h-8 w-9 text-xs" onClick={() => setInputs(k)}>{k}</Button>)}
        <span className="text-xs text-subtle">This starts as a half adder’s sum (XOR); gate 2 is its carry (AND). Point the output at gate 2 to see the carry.</span>
      </div>
      <CircuitBuilder circuit={c} onChange={(x) => { setC(x); recordLabUse("logic:circuit"); }} maxGates={12} />
    </div>
  );
}

function FlipFlop() {
  const [seq, setSeq] = useState<{ clk: number; d: number }[]>(() => [0, 1, 0, 1, 0, 1, 0, 1, 0, 1].map((clk, i) => ({ clk, d: [0, 0, 1, 1, 1, 0, 0, 0, 1, 1][i] })));
  const q = dFlipFlop(seq);
  const toggleD = (i: number) => setSeq((s) => s.map((x, j) => (j === i ? { ...x, d: x.d ^ 1 } : x)));
  const W = 36;
  const wave = (vals: number[], y: number) => vals.map((v, i) => `${i ? "L" : "M"}${i * W},${y + (v ? 0 : 22)} L${(i + 1) * W},${y + (v ? 0 : 22)}`).join(" ");
  return (
    <div>
      <p className="mb-3 text-sm text-muted">A positive-edge D flip-flop copies D to Q only when the clock rises from 0 to 1. Click the D cells to change the input and watch when Q follows.</p>
      <div className="overflow-x-auto">
        <svg viewBox={`-40 -5 ${seq.length * W + 50} 130`} width={seq.length * W + 50} className="block" role="img" aria-label={`Timing diagram. Q values: ${q.join(" ")}`}>
          {[["CLK", 0], ["D", 40], ["Q", 80]].map(([l, y]) => <text key={l} x={-36} y={(y as number) + 16} className="font-mono text-[11px]" fill="var(--text-muted)">{l}</text>)}
          {seq.map((s, i) => s.clk === 1 && (i === 0 || seq[i - 1].clk === 0) ? <line key={i} x1={i * W} y1={-4} x2={i * W} y2={124} stroke="var(--accent)" strokeDasharray="2 3" opacity={0.6} /> : null)}
          <path d={wave(seq.map((s) => s.clk), 0)} fill="none" stroke="var(--text-muted)" strokeWidth={2} />
          <path d={wave(seq.map((s) => s.d), 40)} fill="none" stroke="var(--secondary)" strokeWidth={2} />
          <path d={wave(q, 80)} fill="none" stroke="var(--accent)" strokeWidth={2.5} />
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {seq.map((s, i) => (
          <button key={i} onClick={() => toggleD(i)} aria-label={`Time ${i}: D is ${s.d}. Toggle.`} className={cx("h-8 w-8 rounded font-mono text-xs", s.d ? "bg-secondary text-bg" : "bg-surface-3")}>{s.d}</button>
        ))}
      </div>
      <p className="mt-2 font-mono text-xs text-muted">Q: {q.join(" ")}</p>
    </div>
  );
}
