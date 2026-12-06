"use client";
import { useState } from "react";
import { WidgetFrame } from "./player";

const FNS: { id: string; label: string; f: (n: number) => number; color: string; dash?: string }[] = [
  { id: "1", label: "O(1)", f: () => 1, color: "var(--text-subtle)" },
  { id: "log", label: "O(log n)", f: (n) => Math.log2(Math.max(n, 1)), color: "var(--success)" },
  { id: "n", label: "O(n)", f: (n) => n, color: "var(--secondary)", dash: "6 3" },
  { id: "nlog", label: "O(n log n)", f: (n) => n * Math.log2(Math.max(n, 1)), color: "var(--accent)" },
  { id: "n2", label: "O(n²)", f: (n) => n * n, color: "var(--warning)", dash: "2 3" },
  { id: "2n", label: "O(2ⁿ)", f: (n) => 2 ** n, color: "var(--danger)", dash: "8 3 2 3" },
];

function fmt(x: number) {
  if (x >= 1e15) return x.toExponential(1);
  return x >= 1000 ? Math.round(x).toLocaleString() : (Math.round(x * 10) / 10).toString();
}

export function BigOWidget({ caption }: { caption?: string }) {
  const [n, setN] = useState(16);
  const W = 520, H = 220, pad = 34;
  const yMax = Math.max(n * n, 10);
  const xs = Array.from({ length: 60 }, (_, i) => 1 + (i * (n - 1)) / 59);
  const path = (f: (n: number) => number) => xs.map((x, i) => {
    const y = Math.min(f(x), yMax * 1.05);
    return `${i ? "L" : "M"}${pad + ((x - 1) / Math.max(1, n - 1)) * (W - pad - 10)},${H - pad - (y / yMax) * (H - pad - 10)}`;
  }).join("");
  return (
    <WidgetFrame title="Growth rates" caption={caption}>
      <label className="flex items-center gap-3 text-sm">
        n = <span className="w-8 font-mono">{n}</span>
        <input type="range" min={2} max={64} value={n} onChange={(e) => setN(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" aria-label="Input size n" />
      </label>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`Growth of common functions up to n = ${n}; vertical axis capped at n squared`}>
        <line x1={pad} y1={H - pad} x2={W - 10} y2={H - pad} stroke="var(--border-strong)" />
        <line x1={pad} y1={10} x2={pad} y2={H - pad} stroke="var(--border-strong)" />
        <text x={W - 12} y={H - pad + 16} textAnchor="end" className="fill-[var(--text-muted)] text-[10px]">n</text>
        <text x={pad - 4} y={16} textAnchor="end" className="fill-[var(--text-muted)] text-[10px]">{fmt(yMax)}</text>
        {FNS.map((f) => <path key={f.id} d={path(f.f)} fill="none" stroke={f.color} strokeWidth={2} strokeDasharray={f.dash} />)}
      </svg>
      <table className="mt-2 w-full text-sm">
        <thead><tr className="text-xs text-muted"><th className="py-1 text-left font-medium">Growth</th><th className="py-1 text-right font-medium">steps at n = {n}</th></tr></thead>
        <tbody className="font-mono">
          {FNS.map((f) => (
            <tr key={f.id} className="border-t border-border">
              <td className="py-1"><svg width="22" height="8" className="mr-2 inline" aria-hidden><line x1="0" y1="4" x2="22" y2="4" stroke={f.color} strokeWidth="2" strokeDasharray={f.dash} /></svg>{f.label}</td>
              <td className="py-1 text-right">{fmt(f.f(n))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </WidgetFrame>
  );
}
