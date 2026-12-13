"use client";
import { useState } from "react";
import { GATE_TYPES, gate, inputRows, type GateType } from "@/lib/logic";
import { Button, cx } from "@/components/ui";
import { WidgetFrame } from "./player";

/** Original schematic-style symbols drawn from simple paths. */
export function GateSymbol({ type, a, b, out }: { type: GateType; a: number; b: number; out: number }) {
  const on = "var(--accent)", off = "var(--border-strong)";
  const unary = type === "NOT";
  const bubble = ["NOT", "NAND", "NOR", "XNOR"].includes(type);
  const body = type.includes("AND") ? "M50 20 H80 A30 30 0 0 1 80 80 H50 Z"
    : type.includes("OR") ? "M48 20 Q64 50 48 80 Q95 80 115 50 Q95 20 48 20 Z"
    : "M50 20 L110 50 L50 80 Z";
  const end = unary ? 110 : type.includes("AND") ? 110 : 115;
  return (
    <svg viewBox="0 0 180 100" className="h-28 w-full max-w-xs" role="img" aria-label={`${type} gate: inputs ${unary ? a : `${a} and ${b}`}, output ${out}`}>
      <line x1="0" y1={unary ? 50 : 35} x2="52" y2={unary ? 50 : 35} stroke={a ? on : off} strokeWidth="3" />
      {!unary && <line x1="0" y1="65" x2="52" y2="65" stroke={b ? on : off} strokeWidth="3" />}
      {type.startsWith("X") && <path d="M40 20 Q56 50 40 80" fill="none" stroke="var(--text)" strokeWidth="2.5" />}
      <path d={body} fill="var(--surface-2)" stroke="var(--text)" strokeWidth="2.5" />
      {bubble && <circle cx={end + 6} cy="50" r="6" fill="var(--surface-2)" stroke="var(--text)" strokeWidth="2.5" />}
      <line x1={bubble ? end + 12 : end} y1="50" x2="180" y2="50" stroke={out ? on : off} strokeWidth="3" />
      <text x="168" y="42" className="fill-[var(--text)] font-mono text-[13px]">{out}</text>
    </svg>
  );
}

export function LogicGatesWidget({ caption, bare = false }: { caption?: string; bare?: boolean }) {
  const [type, setType] = useState<GateType>("AND");
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  const unary = type === "NOT";
  const out = gate(type, a, b);
  const body = (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Gate type">
        {GATE_TYPES.map((g) => (
          <button key={g} role="radio" aria-checked={type === g} onClick={() => setType(g)} className={cx("h-8 rounded-lg px-2.5 font-mono text-xs", type === g ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted hover:text-fg")}>{g}</button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-4 sm:grid-cols-[auto_1fr_auto]">
        <div className="flex flex-col gap-2">
          <Button className="h-9 font-mono text-sm" aria-pressed={!!a} onClick={() => setA(a ^ 1)}>A = {a}</Button>
          {!unary && <Button className="h-9 font-mono text-sm" aria-pressed={!!b} onClick={() => setB(b ^ 1)}>B = {b}</Button>}
        </div>
        <GateSymbol type={type} a={a} b={b} out={out} />
        <table className="text-sm" aria-label={`${type} truth table`}>
          <thead><tr className="text-xs text-muted"><th className="px-2">A</th>{!unary && <th className="px-2">B</th>}<th className="px-2">Out</th></tr></thead>
          <tbody className="font-mono">
            {inputRows(unary ? 1 : 2).map((r, i) => {
              const cur = unary ? r[0] === a : r[0] === a && r[1] === b;
              return (
                <tr key={i} className={cx("border-t border-border", cur && "bg-accent-soft font-semibold")}>
                  {r.map((v, j) => <td key={j} className="px-2 text-center">{v}</td>)}
                  <td className="px-2 text-center">{gate(type, r[0], r[1] ?? 0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
  return bare ? body : <WidgetFrame title="Logic gates" caption={caption}>{body}</WidgetFrame>;
}
