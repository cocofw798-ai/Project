import { describe, expect, it } from "vitest";
import { dFlipFlop, evaluateCircuit, gate, inputRows, parseExpr, truthTable, type Circuit } from "@/lib/logic";

describe("gates", () => {
  it("implements every truth table", () => {
    const rows = inputRows(2);
    const t = (g: Parameters<typeof gate>[0]) => rows.map(([a, b]) => gate(g, a, b));
    expect(t("AND")).toEqual([0, 0, 0, 1]);
    expect(t("OR")).toEqual([0, 1, 1, 1]);
    expect(t("XOR")).toEqual([0, 1, 1, 0]);
    expect(t("NAND")).toEqual([1, 1, 1, 0]);
    expect(t("NOR")).toEqual([1, 0, 0, 0]);
    expect(t("XNOR")).toEqual([1, 0, 0, 1]);
    expect([gate("NOT", 0), gate("NOT", 1)]).toEqual([1, 0]);
  });
  it("enumerates rows with the first input as MSB", () => {
    expect(inputRows(2)).toEqual([[0, 0], [0, 1], [1, 0], [1, 1]]);
  });
});

describe("expressions", () => {
  it("evaluates implication, biconditional and precedence", () => {
    expect(truthTable("p -> q").rows.map((r) => r.out)).toEqual([1, 1, 0, 1]);
    expect(truthTable("p <-> q").rows.map((r) => r.out)).toEqual([1, 0, 0, 1]);
    // and binds tighter than or
    expect(truthTable("p or q and r").rows.map((r) => r.out)).toEqual([0, 0, 0, 1, 1, 1, 1, 1]);
    // implication is right-associative: p -> (q -> r)
    expect(truthTable("p -> q -> r").rows.map((r) => r.out)).toEqual([1, 1, 1, 1, 1, 1, 0, 1]);
    expect(truthTable("not (p and q) <-> (not p or not q)").rows.every((r) => r.out === 1)).toBe(true);
  });
  it("reports helpful errors", () => {
    expect(() => parseExpr("p and")).toThrow(/ends too early/);
    expect(() => parseExpr("(p or q")).toThrow(/Expected “\)”/);
    expect(() => parseExpr("p $ q")).toThrow(/Unexpected/);
  });
});

describe("circuits", () => {
  it("builds XOR from AND/OR/NOT", () => {
    const c: Circuit = {
      inputs: ["A", "B"],
      gates: [
        { type: "NOT", a: "in:0", b: null }, { type: "NOT", a: "in:1", b: null },
        { type: "AND", a: "in:0", b: "g:1" }, { type: "AND", a: "g:0", b: "in:1" },
        { type: "OR", a: "g:2", b: "g:3" },
      ],
      output: "g:4",
    };
    expect(evaluateCircuit(c)).toEqual({ ok: true, outputs: [0, 1, 1, 0] });
  });
  it("rejects forward references and unconnected inputs", () => {
    expect(evaluateCircuit({ inputs: ["A"], gates: [{ type: "AND", a: "in:0", b: "g:0" }], output: "g:0" }).ok).toBe(false);
    expect(evaluateCircuit({ inputs: ["A"], gates: [{ type: "AND", a: "in:0", b: null }], output: "g:0" }).ok).toBe(false);
    expect(evaluateCircuit({ inputs: ["A"], gates: [], output: null }).ok).toBe(false);
  });
  it("D flip-flop captures on rising edges only", () => {
    expect(dFlipFlop([{ clk: 0, d: 1 }, { clk: 1, d: 1 }, { clk: 1, d: 0 }, { clk: 0, d: 0 }, { clk: 1, d: 0 }])).toEqual([0, 1, 1, 1, 0]);
  });
});
