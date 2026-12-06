"use client";
import { useMemo, useState } from "react";
import { truthTable } from "@/lib/logic";
import { cx } from "@/components/ui";
import { WidgetFrame } from "./player";

export function TruthTableWidget({ caption, expression = "p -> q", bare = false }: { caption?: string; expression?: string; bare?: boolean }) {
  const [src, setSrc] = useState(expression);
  const res = useMemo(() => { try { return { ok: true as const, ...truthTable(src) }; } catch (e) { return { ok: false as const, error: (e as Error).message }; } }, [src]);
  const body = (
    <div>
      <label className="block text-sm font-medium" htmlFor="tt-expr">Expression</label>
      <input id="tt-expr" value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} autoCapitalize="off"
        className={cx("mt-1 h-10 w-full rounded-lg border bg-surface-2 px-3 font-mono text-sm", res.ok ? "border-border" : "border-warning")} />
      <p className="mt-1 text-xs text-subtle">Operators: <code>not</code> <code>and</code> <code>or</code> <code>xor</code> <code>{"->"}</code> <code>{"<->"}</code> (also ¬ ∧ ∨ ⊕ → ↔), parentheses, constants 0/1.</p>
      {!res.ok ? <p className="mt-3 text-sm text-warning" role="alert">{res.error}</p> : (
        <div className="mt-3 overflow-x-auto">
          <table className="text-sm">
            <thead><tr className="text-xs text-muted">{res.vars.map((v) => <th key={v} className="px-3 py-1 font-mono">{v}</th>)}<th className="border-l border-border px-3 py-1 font-mono">{src}</th></tr></thead>
            <tbody className="font-mono">
              {res.rows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  {r.inputs.map((v, j) => <td key={j} className="px-3 py-1 text-center">{v ? "T" : "F"}</td>)}
                  <td className={cx("border-l border-border px-3 py-1 text-center font-semibold", r.out ? "text-success" : "text-muted")}>{r.out ? "T" : "F"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted">
            {res.rows.every((r) => r.out) ? "This is a tautology: true in every row." : res.rows.every((r) => !r.out) ? "This is a contradiction: false in every row." : `Satisfiable: true in ${res.rows.filter((r) => r.out).length} of ${res.rows.length} rows.`}
          </p>
        </div>
      )}
    </div>
  );
  return bare ? body : <WidgetFrame title="Truth table" caption={caption}>{body}</WidgetFrame>;
}
