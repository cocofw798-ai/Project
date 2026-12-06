import type { Exercise } from "@/content/types";

export type CheckResult = {
  correct: boolean;
  /** Per-part correctness for fill/match/order so feedback can point at the mistake. */
  parts?: boolean[];
  message: string;
};

const norm = (s: string, caseSensitive = false) => {
  const t = s.trim().replace(/\s+/g, " ");
  return caseSensitive ? t : t.toLowerCase();
};

export function normaliseOutput(s: string): string {
  return s.replace(/\r\n/g, "\n").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").trim();
}

export function checkMcq(ex: Extract<Exercise, { kind: "mcq" }>, chosen: number | null): CheckResult {
  if (chosen === null) return { correct: false, message: "Choose an answer first." };
  const correct = chosen === ex.answer;
  return { correct, message: correct ? "Correct." : ex.feedback?.[chosen] ?? "Not quite. Reconsider the options, or take a hint." };
}

export function checkMulti(ex: Extract<Exercise, { kind: "multi" }>, chosen: number[]): CheckResult {
  const want = new Set(ex.answers);
  const got = new Set(chosen);
  const parts = ex.options.map((_, i) => want.has(i) === got.has(i));
  const correct = parts.every(Boolean);
  const missing = ex.answers.filter((a) => !got.has(a)).length;
  const extra = chosen.filter((c) => !want.has(c)).length;
  let message = "Correct.";
  if (!correct) {
    const bits = [];
    if (extra) bits.push(`${extra} selected option${extra > 1 ? "s are" : " is"} not correct`);
    if (missing) bits.push(`${missing} correct option${missing > 1 ? "s are" : " is"} missing`);
    message = bits.join(", and ") + ".";
  }
  return { correct, parts, message };
}

export function checkFill(ex: Extract<Exercise, { kind: "fill" }>, values: string[]): CheckResult {
  const parts = ex.blanks.map((accepted, i) => accepted.some((a) => norm(a, ex.caseSensitive) === norm(values[i] ?? "", ex.caseSensitive)));
  const correct = parts.every(Boolean);
  const wrong = parts.filter((p) => !p).length;
  return { correct, parts, message: correct ? "Correct." : `${wrong} blank${wrong > 1 ? "s are" : " is"} not right yet.` };
}

export function checkOrder(ex: Extract<Exercise, { kind: "order" }>, order: string[]): CheckResult {
  const parts = ex.items.map((item, i) => order[i] === item);
  const correct = parts.every(Boolean);
  return { correct, parts, message: correct ? "Correct order." : `${parts.filter((p) => !p).length} item(s) are in the wrong position.` };
}

export function checkMatch(ex: Extract<Exercise, { kind: "match" }>, chosen: (string | null)[]): CheckResult {
  if (chosen.some((c) => !c)) return { correct: false, parts: chosen.map(() => false), message: "Match every item first." };
  const parts = ex.pairs.map(([, right], i) => chosen[i] === right);
  const correct = parts.every(Boolean);
  return { correct, parts, message: correct ? "All matched correctly." : `${parts.filter((p) => !p).length} match(es) are incorrect.` };
}

export function checkPredict(ex: Extract<Exercise, { kind: "predict" }>, answer: string): CheckResult {
  const correct = normaliseOutput(answer) === normaliseOutput(ex.answer);
  return { correct, message: correct ? "Correct — that is exactly what it prints." : "That is not what the program prints. Trace it line by line." };
}

export function checkCircuit(ex: Extract<Exercise, { kind: "circuit" }>, outputs: number[] | null): CheckResult {
  if (!outputs) return { correct: false, message: "Connect a gate to the output first." };
  const parts = ex.expected.map((e, i) => outputs[i] === e);
  const correct = parts.every(Boolean);
  return { correct, parts, message: correct ? "Your circuit matches the truth table." : `${parts.filter((p) => !p).length} of ${parts.length} rows differ from the target.` };
}

/** Deterministic shuffle (so server and client render the same initial order). */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  // Never present an ordering exercise already solved.
  if (out.length > 1 && out.every((v, i) => v === items[i])) [out[0], out[1]] = [out[1], out[0]];
  return out;
}
