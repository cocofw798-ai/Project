/**
 * Pure digital-logic helpers: gate evaluation, a small boolean-expression
 * parser for truth tables, and a combinational circuit evaluator. No UI here,
 * so everything is unit-tested.
 */

export type GateType = "AND" | "OR" | "NOT" | "NAND" | "NOR" | "XOR" | "XNOR" | "BUF";
export const GATE_TYPES: GateType[] = ["AND", "OR", "NOT", "NAND", "NOR", "XOR", "XNOR"];
export const GATE_ARITY: Record<GateType, 1 | 2> = { AND: 2, OR: 2, NOT: 1, NAND: 2, NOR: 2, XOR: 2, XNOR: 2, BUF: 1 };

export function gate(type: GateType, a: number, b = 0): number {
  switch (type) {
    case "AND": return a & b;
    case "OR": return a | b;
    case "NOT": return a ? 0 : 1;
    case "NAND": return (a & b) ? 0 : 1;
    case "NOR": return (a | b) ? 0 : 1;
    case "XOR": return a ^ b;
    case "XNOR": return (a ^ b) ? 0 : 1;
    case "BUF": return a;
  }
}

/** Rows in binary order with the first variable as the most significant bit. */
export function inputRows(n: number): number[][] {
  const rows: number[][] = [];
  for (let i = 0; i < 1 << n; i++) rows.push(Array.from({ length: n }, (_, j) => (i >> (n - 1 - j)) & 1));
  return rows;
}

/* ---------------- Boolean expressions ---------------- */

export type Expr =
  | { t: "var"; name: string }
  | { t: "const"; v: number }
  | { t: "not"; e: Expr }
  | { t: "bin"; op: "and" | "or" | "xor" | "imp" | "iff"; l: Expr; r: Expr };

const OPS: Record<string, "and" | "or" | "xor" | "imp" | "iff" | "not"> = {
  and: "and", "&": "and", "&&": "and", "∧": "and", "·": "and",
  or: "or", "|": "or", "||": "or", "∨": "or", "+": "or",
  xor: "xor", "^": "xor", "⊕": "xor",
  "->": "imp", "→": "imp", implies: "imp",
  "<->": "iff", "↔": "iff", iff: "iff",
  not: "not", "!": "not", "~": "not", "¬": "not",
};

function tokenize(src: string): string[] {
  const out: string[] = [];
  const re = /\s*(<->|->|&&|\|\||[()!~&|^+·¬∧∨⊕→↔01]|[A-Za-z_][A-Za-z0-9_]*)/y;
  let i = 0;
  while (i < src.length) {
    if (/\s/.test(src[i])) { i++; continue; }
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) throw new Error(`Unexpected character “${src[i]}” at position ${i + 1}`);
    out.push(m[1]);
    i = re.lastIndex;
  }
  return out;
}

/**
 * Precedence (loosest → tightest): <->, ->, or, xor, and, not.
 * Implication is right-associative, as is conventional.
 */
export function parseExpr(src: string): Expr {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const opOf = (t?: string) => (t === undefined ? undefined : OPS[t.toLowerCase()]);
  const expect = (t: string) => { if (toks[p] !== t) throw new Error(`Expected “${t}”${toks[p] ? ` but found “${toks[p]}”` : " at the end"}`); p++; };

  function iff(): Expr { let l = imp(); while (opOf(peek()) === "iff") { p++; l = { t: "bin", op: "iff", l, r: imp() }; } return l; }
  function imp(): Expr { const l = or(); if (opOf(peek()) === "imp") { p++; return { t: "bin", op: "imp", l, r: imp() }; } return l; }
  function or(): Expr { let l = xor(); while (opOf(peek()) === "or") { p++; l = { t: "bin", op: "or", l, r: xor() }; } return l; }
  function xor(): Expr { let l = and(); while (opOf(peek()) === "xor") { p++; l = { t: "bin", op: "xor", l, r: and() }; } return l; }
  function and(): Expr { let l = not(); while (opOf(peek()) === "and") { p++; l = { t: "bin", op: "and", l, r: not() }; } return l; }
  function not(): Expr { if (opOf(peek()) === "not") { p++; return { t: "not", e: not() }; } return atom(); }
  function atom(): Expr {
    const t = peek();
    if (t === undefined) throw new Error("The expression ends too early");
    if (t === "(") { p++; const e = iff(); expect(")"); return e; }
    if (t === "0" || t === "1") { p++; return { t: "const", v: Number(t) }; }
    if (/^[A-Za-z_]/.test(t) && !opOf(t)) { p++; return { t: "var", name: t }; }
    throw new Error(`Unexpected “${t}”`);
  }
  if (!toks.length) throw new Error("Type an expression");
  const e = iff();
  if (p < toks.length) throw new Error(`Unexpected “${toks[p]}”`);
  return e;
}

export function exprVars(e: Expr, acc = new Set<string>()): string[] {
  if (e.t === "var") acc.add(e.name);
  else if (e.t === "not") exprVars(e.e, acc);
  else if (e.t === "bin") { exprVars(e.l, acc); exprVars(e.r, acc); }
  return [...acc].sort();
}

export function evalExpr(e: Expr, env: Record<string, number>): number {
  switch (e.t) {
    case "var": return env[e.name] ? 1 : 0;
    case "const": return e.v;
    case "not": return evalExpr(e.e, env) ? 0 : 1;
    case "bin": {
      const l = evalExpr(e.l, env), r = evalExpr(e.r, env);
      switch (e.op) {
        case "and": return l & r;
        case "or": return l | r;
        case "xor": return l ^ r;
        case "imp": return !l || r ? 1 : 0;
        case "iff": return l === r ? 1 : 0;
      }
    }
  }
}

export function truthTable(src: string): { vars: string[]; rows: { inputs: number[]; out: number }[] } {
  const e = parseExpr(src);
  const vars = exprVars(e);
  if (vars.length > 5) throw new Error("Use at most 5 variables");
  const rows = inputRows(vars.length).map((inputs) => ({ inputs, out: evalExpr(e, Object.fromEntries(vars.map((v, i) => [v, inputs[i]]))) }));
  return { vars, rows };
}

/* ---------------- Combinational circuits ---------------- */

/** A signal source: a circuit input ("in:0") or the output of an earlier gate ("g:2"). */
export type Source = `in:${number}` | `g:${number}`;
export type CircuitGate = { type: GateType; a: Source | null; b: Source | null };
export type Circuit = { inputs: string[]; gates: CircuitGate[]; output: Source | null };

export type CircuitEval = { ok: true; outputs: number[] } | { ok: false; error: string };

/**
 * Evaluate for every input row. Gates may only read inputs or *earlier* gates,
 * which rules out feedback loops by construction (combinational logic only).
 */
export function evaluateCircuit(c: Circuit): CircuitEval {
  if (!c.output) return { ok: false, error: "Connect the output to an input or a gate." };
  for (let i = 0; i < c.gates.length; i++) {
    const g = c.gates[i];
    const need = GATE_ARITY[g.type] === 2 ? [g.a, g.b] : [g.a];
    for (const s of need) {
      if (!s) return { ok: false, error: `Gate ${i + 1} (${g.type}) has an unconnected input.` };
      if (s.startsWith("g:") && Number(s.slice(2)) >= i) return { ok: false, error: `Gate ${i + 1} can only use inputs or earlier gates.` };
    }
  }
  const outputs = inputRows(c.inputs.length).map((row) => {
    const vals: number[] = [];
    const read = (s: Source) => (s.startsWith("in:") ? row[Number(s.slice(3))] : vals[Number(s.slice(2))]);
    c.gates.forEach((g, i) => { vals[i] = gate(g.type, read(g.a!), g.b ? read(g.b) : 0); });
    return read(c.output!);
  });
  return { ok: true, outputs };
}

/** A positive-edge D flip-flop simulation over a clock/data sequence. */
export function dFlipFlop(steps: { clk: number; d: number }[], initial = 0): number[] {
  let q = initial;
  let prev = 0;
  return steps.map(({ clk, d }) => {
    if (clk === 1 && prev === 0) q = d;
    prev = clk;
    return q;
  });
}
