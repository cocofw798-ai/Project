"use client";
import { GATE_ARITY, GATE_TYPES, evaluateCircuit, inputRows, type Circuit, type GateType, type Source } from "@/lib/logic";
import { Button, Icon, cx } from "@/components/ui";

/**
 * Accessible circuit editor: gates are rows with dropdown wiring rather than
 * drag-and-drop, so it works with a keyboard, a screen reader and on phones.
 * A gate can read circuit inputs or earlier gates (combinational logic only).
 */
function Select({ value, onSelect, options, label }: { value: Source | null; onSelect: (s: Source | null) => void; options: { id: Source; label: string }[]; label: string }) {
  return (
    <select aria-label={label} value={value ?? ""} onChange={(e) => onSelect((e.target.value || null) as Source | null)}
      className={cx("h-9 min-w-0 rounded-lg border bg-surface px-2 text-sm", value ? "border-border" : "border-warning/60 text-subtle")}>
      <option value="">— not connected —</option>
      {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  );
}

export function CircuitBuilder({ circuit, onChange, allowed, expected, maxGates = 8 }: {
  circuit: Circuit;
  onChange: (c: Circuit) => void;
  allowed?: string[];
  expected?: number[];
  maxGates?: number;
}) {
  const types = (allowed?.length ? GATE_TYPES.filter((g) => allowed.includes(g)) : GATE_TYPES) as GateType[];
  const sources = (upTo: number): { id: Source; label: string }[] => [
    ...circuit.inputs.map((n, i) => ({ id: `in:${i}` as Source, label: `Input ${n}` })),
    ...circuit.gates.slice(0, upTo).map((g, i) => ({ id: `g:${i}` as Source, label: `Gate ${i + 1} (${g.type})` })),
  ];
  const setGate = (i: number, patch: Partial<Circuit["gates"][number]>) =>
    onChange({ ...circuit, gates: circuit.gates.map((g, j) => (j === i ? { ...g, ...patch, ...(patch.type && GATE_ARITY[patch.type] === 1 ? { b: null } : {}) } : g)) });
  const removeGate = (i: number) => {
    // Removing a gate disconnects anything that read from it and renumbers later references.
    const fix = (s: Source | null): Source | null => {
      if (!s || !s.startsWith("g:")) return s;
      const k = Number(s.slice(2));
      return k === i ? null : k > i ? (`g:${k - 1}` as Source) : s;
    };
    onChange({ ...circuit, gates: circuit.gates.filter((_, j) => j !== i).map((g) => ({ ...g, a: fix(g.a), b: fix(g.b) })), output: fix(circuit.output) });
  };
  const result = evaluateCircuit(circuit);
  const rows = inputRows(circuit.inputs.length);


  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[1fr_auto]">
      <div className="space-y-2">
        {circuit.gates.length === 0 && <p className="text-sm text-muted">No gates yet. Add a gate, then choose what feeds each of its inputs.</p>}
        {circuit.gates.map((g, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-2">
            <span className="w-14 text-xs font-medium text-muted">Gate {i + 1}</span>
            <select aria-label={`Gate ${i + 1} type`} value={g.type} onChange={(e) => setGate(i, { type: e.target.value as GateType })} className="h-9 rounded-lg border border-border bg-surface-2 px-2 font-mono text-sm">
              {types.map((t) => <option key={t}>{t}</option>)}
            </select>
            <Select label={`Gate ${i + 1} input 1`} value={g.a} onSelect={(a) => setGate(i, { a })} options={sources(i)} />
            {GATE_ARITY[g.type] === 2 && <Select label={`Gate ${i + 1} input 2`} value={g.b} onSelect={(b) => setGate(i, { b })} options={sources(i)} />}
            <button type="button" onClick={() => removeGate(i)} className="ml-auto grid h-8 w-8 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-danger" aria-label={`Remove gate ${i + 1}`}><Icon name="x" className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => onChange({ ...circuit, gates: [...circuit.gates, { type: types[0], a: null, b: null }] })} disabled={circuit.gates.length >= maxGates} className="h-9 text-sm">+ Add gate</Button>
          <span className="text-sm text-muted">Output ←</span>
          <Select label="Circuit output" value={circuit.output} onSelect={(output) => onChange({ ...circuit, output })} options={sources(circuit.gates.length)} />
        </div>
        {!result.ok && <p className="text-xs text-warning">{result.error}</p>}
      </div>
      <div className="overflow-x-auto">
        <table className="text-sm" aria-label="Circuit truth table">
          <thead>
            <tr className="text-xs text-muted">
              {circuit.inputs.map((n) => <th key={n} className="px-2 py-1 font-mono">{n}</th>)}
              <th className="px-2 py-1">Out</th>
              {expected && <th className="px-2 py-1">Target</th>}
            </tr>
          </thead>
          <tbody className="font-mono">
            {rows.map((r, i) => {
              const out = result.ok ? result.outputs[i] : null;
              const ok = expected && out !== null ? out === expected[i] : null;
              return (
                <tr key={i} className="border-t border-border">
                  {r.map((v, j) => <td key={j} className="px-2 py-1 text-center">{v}</td>)}
                  <td className={cx("px-2 py-1 text-center font-semibold", ok === false && "text-danger", ok === true && "text-success")}>{out ?? "–"}</td>
                  {expected && <td className="px-2 py-1 text-center text-muted">{expected[i]}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
