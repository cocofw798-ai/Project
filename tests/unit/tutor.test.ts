import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content";
import { GLOSSARY } from "@/content/glossary";
import type { RunResult } from "@/lib/execution/types";
import { diagnoseMismatch, explainError, parseError, staticChecks } from "@/lib/tutor/code";
import { emptyMemory, respond, type TutorInput } from "@/lib/tutor/engine";
import { findConcepts, lookupConcept, retrieve } from "@/lib/tutor/knowledge";

const run = (partial: Partial<RunResult>): RunResult => ({ status: "ok", stdout: "", stderr: "", error: null, tests: [], durationMs: 5, engine: "test", ...partial });
const ask = (message: string, context: TutorInput["context"] = {}, action: TutorInput["action"] = "ask", memory = emptyMemory()) => respond({ action, message, context, memory });

describe("glossary", () => {
  it("covers every concept listed on every lesson", () => {
    const missing = LESSONS.flatMap((l) => l.concepts.filter((c) => !lookupConcept(c, l.id)).map((c) => `${l.id}: ${c}`));
    expect(missing).toEqual([]);
  });
  it("points every entry at a real lesson", () => {
    const ids = new Set(LESSONS.map((l) => l.id));
    expect(GLOSSARY.filter((g) => !ids.has(g.lessonId)).map((g) => g.term)).toEqual([]);
  });
});

describe("concept detection", () => {
  it("prefers the longest match and ignores common words used in passing", () => {
    expect(findConcepts("how does a binary search tree differ from binary search?").map((m) => m.entry.term)).toEqual(["BST invariant", "binary search"]);
    expect(findConcepts("I want to return to the loop and value it")).toEqual([]);
  });
  it("only treats AND/OR/XOR as gates when written in capitals", () => {
    expect(findConcepts("what does XOR do").map((m) => m.entry.term)).toEqual(["XOR"]);
    expect(findConcepts("cats and dogs or birds")).toEqual([]);
  });
});

describe("retrieval", () => {
  it("finds the lesson that answers a question", () => {
    const top = retrieve("why does binary search need the list to be sorted")[0];
    expect(top.passage.lessonId).toBe("alg-binary-search");
  });
});

describe("error explanations", () => {
  const src = "def celsius_to_fahrenheit(c):\n    return c * 9 / 5 + 32\n\nprint(celsius_to_fahrenhiet(3))";
  it("suggests the misspelt name with the line", () => {
    const e = parseError("Traceback (most recent call last):\n  your code, line 4, in <module>\n    print(celsius_to_fahrenhiet(3))\nNameError: name 'celsius_to_fahrenhiet' is not defined", "python", src);
    expect(e).toMatchObject({ type: "NameError", line: 4 });
    const f = explainError(e, src, "python");
    expect(f.title).toContain("did you mean `celsius_to_fahrenheit`");
  });
  it("explains str + int", () => {
    const e = parseError("Traceback (most recent call last):\n  your code, line 2, in f\nTypeError: can only concatenate str (not \"int\") to str", "python", "def f(n):\n    return 'n=' + n");
    expect(explainError(e, "", "python").title).toBe("Mixing text and numbers");
  });
  it("spots a missing colon in a syntax error", () => {
    const src2 = "def f(x)\n    return x";
    const e = parseError('  File "<your code>", line 1\n    def f(x)\n            ^\nSyntaxError: expected \':\'', "python", src2);
    expect(explainError(e, src2, "python").title).toBe("Missing colon");
  });
  it("reads JavaScript errors", () => {
    const e = parseError("TypeError: Cannot read properties of undefined (reading 'length') (around line 3)", "javascript", "a\nb\nreturn xs.length");
    expect(e.line).toBe(3);
    expect(explainError(e, "", "javascript").title).toContain("`.length`");
  });
});

describe("static checks", () => {
  it("notices printing instead of returning", () => {
    const fs = staticChecks("def add(a, b):\n    print(a + b)", "python", [{ name: "t", expr: "add(1, 2)", expected: "3" }]);
    expect(fs[0].title).toContain("never returns");
  });
  it("notices a return inside the loop", () => {
    const fs = staticChecks("def total(xs):\n    s = 0\n    for x in xs:\n        s += x\n        return s", "python", [{ name: "t", expr: "total([1,2])", expected: "3" }]);
    expect(fs.some((f) => /first pass/.test(f.title))).toBe(true);
  });
  it("flags a while loop that never changes its condition", () => {
    const fs = staticChecks("def f(n):\n    i = 0\n    while i < n:\n        print(i)\n    return n", "python", []);
    expect(fs.some((f) => /may never end/.test(f.title))).toBe(true);
  });
  it("does not flag a correct loop", () => {
    const fs = staticChecks("def f(n):\n    i = 0\n    while i < n:\n        i += 1\n    return i", "python", [{ name: "t", expr: "f(3)", expected: "3" }]);
    expect(fs).toEqual([]);
  });
  it("catches a misspelt function name the tests call", () => {
    const fs = staticChecks("function sumTo(n) { return n }", "javascript", [{ name: "t", expr: "sumTo2(3)", expected: "6" }]);
    expect(fs[0].title).toContain("`sumTo2`");
  });
});

describe("mismatch diagnosis", () => {
  it.each([
    ["32", "None", /didn’t `return`/],
    ["10", "'10'", /text/],
    ["5", "4", /Off by exactly one/],
    ["2", "2.5", /integer division/],
    ["[1, 2, 3]", "[3, 1, 2]", /wrong order/],
    ["[1, 2, 3]", "[1, 2]", /Missing the last/],
    ["'Hello'", "'hello'", /capitalisation/],
  ])("expected %s, got %s", (e, a, re) => {
    expect(diagnoseMismatch(e, a, "python")).toMatch(re);
  });
});

describe("tutor replies", () => {
  const ex = { exerciseId: "pf-var-code-temp", lessonId: "pf-variables" };

  it("gives the exercise's hints in order and records them", () => {
    const r1 = ask("", ex, "hint");
    expect(r1.md).toMatch(/^\*\*Hint 1 of/);
    expect(r1.hint).toEqual({ exerciseId: "pf-var-code-temp", level: 1 });
    const r2 = ask("", ex, "hint", r1.memory);
    expect(r2.md).toMatch(/^\*\*Hint 2 of/);
  });

  it("continues from hints already opened in the exercise", () => {
    expect(ask("", { ...ex, hintsUsed: 2 }, "hint").md).toMatch(/^\*\*Hint 3 of/);
  });

  it("debugs failing tests using the real results", () => {
    const code = "def celsius_to_fahrenheit(c):\n    print(c * 9 / 5 + 32)";
    const r = ask("why is it failing", { ...ex, code, run: { code, result: run({ tests: [
      { name: "freezing point", passed: false, hidden: false, expected: "32", actual: "None" },
      { name: "boiling point", passed: false, hidden: false, expected: "212", actual: "None" },
      { name: "where scales meet", passed: false, hidden: true },
    ] }) } }, "debug");
    expect(r.basis).toBe("code");
    expect(r.md).toContain("0 of 3 tests pass");
    expect(r.md).toContain("`celsius_to_fahrenheit(0)` should give `32`, but gave `None`.");
    expect(r.md.match(/didn’t `return`/g)?.length).toBe(1);
    expect(r.md).toContain("**The common cause:**");
    expect(r.md).toContain("1 hidden test fails");
  });

  it("explains a timeout with the loop it finds", () => {
    const code = "def celsius_to_fahrenheit(c):\n    while c < 100:\n        print(c)\n    return c";
    const r = ask("", { ...ex, code, run: { code, result: run({ status: "timeout", durationMs: 8000 }) } }, "debug");
    expect(r.md).toContain("ran out of time");
    expect(r.md).toContain("may never end");
  });

  it("asks for a run before guessing", () => {
    const r = ask("", { ...ex, code: "def celsius_to_fahrenheit(c):\n    return c" }, "debug");
    expect(r.md).toMatch(/haven’t run this version/);
  });

  it("won't hand over a solution before any attempt", () => {
    const r = ask("just give me the answer", ex);
    expect(r.md).toMatch(/won’t hand over the answer/);
  });

  it("defines concepts from the glossary and follows up more simply", () => {
    const r = ask("what is recursion?");
    expect(r.md).toMatch(/^\*\*recursion\*\*:/);
    const s = ask("explain more simply", {}, "simplify", r.memory);
    expect(s.md).toContain("nesting dolls");
  });

  it("compares two concepts", () => {
    const r = ask("what's the difference between a stack and a queue?");
    expect(r.md).toContain("**stack** vs **queue**");
  });

  it("answers from lesson text and cites it", () => {
    const r = ask("why must the list be sorted before binary search");
    expect(r.basis).toBe("lesson");
    expect(r.sources[0].href).toBe("/lessons/alg-binary-search");
  });

  it("admits when something is outside the course", () => {
    const r = ask("who won the football world cup in 1966");
    expect(r.basis).toBe("none");
    expect(r.md).toMatch(/couldn’t find that/);
  });

  it("runs a quiz and grades the answer", () => {
    const q = ask("", { lessonId: "ds-stacks-queues" }, "quiz");
    expect(q.memory.quiz?.options?.length).toBeGreaterThan(1);
    const right = String.fromCharCode(65 + (q.memory.quiz!.answer as number));
    expect(ask(right, { lessonId: "ds-stacks-queues" }, "ask", q.memory).md).toMatch(/^✓ Correct/);
    const wrong = String.fromCharCode(65 + (((q.memory.quiz!.answer as number) + 1) % q.memory.quiz!.options!.length));
    expect(ask(wrong, { lessonId: "ds-stacks-queues" }, "ask", q.memory).md).toMatch(/^Not quite/);
  });

  it("only quizzes on exercises the learner has already solved", () => {
    let mem = emptyMemory();
    for (let i = 0; i < 30; i++) {
      const r = ask("", { lessonId: "pf-variables" }, "quiz", mem);
      expect(r.memory.quiz?.id.startsWith("ex:")).toBe(false);
      mem = r.memory;
    }
  });

  it("explains a pasted error with no exercise open", () => {
    const r = ask("ZeroDivisionError: division by zero");
    expect(r.md).toContain("Division by zero");
  });
});

describe("glossary and walkthroughs", () => {
  it("has no surface form shared by two entries (apart from the logic symbols)", async () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    const allowed = new Set(["not", "¬", "and", "∧", "or", "∨", "conditional", "parameters"]);
    for (const g of GLOSSARY) for (const f of [g.term, ...(g.aliases ?? [])]) {
      const n = f.toLowerCase();
      if (seen.has(n) && seen.get(n) !== g.term && !allowed.has(n)) clashes.push(`${n}: ${seen.get(n)} / ${g.term}`);
      seen.set(n, g.term);
    }
    expect(clashes).toEqual([]);
    expect(GLOSSARY.length).toBeGreaterThan(190);
  });

  it("has a walkthrough for every exercise, none of which quotes the solution", async () => {
    const { WALKTHROUGHS } = await import("@/content/walkthroughs");
    const all = LESSONS.flatMap((l) => l.blocks.flatMap((b) => (b.type === "exercise" ? [b.exercise] : b.type === "checkpoint" ? b.exercises : [])));
    expect(all.filter((e) => !WALKTHROUGHS[e.id]).map((e) => e.id)).toEqual([]);
    expect(Object.keys(WALKTHROUGHS).filter((id) => !all.some((e) => e.id === id))).toEqual([]);
    for (const e of all) {
      if (e.kind !== "code") continue;
      const text = JSON.stringify(WALKTHROUGHS[e.id]);
      // No line of real logic from the reference solution may appear in the walkthrough.
      const lines = (e.solution ?? "").split("\n").map((l) => l.trim()).filter((l) => l.length > 14 && !/^(def |function |import |class |return result|# )/.test(l));
      for (const l of lines) expect(text, `${e.id} quotes "${l}"`).not.toContain(l);
    }
  });

  it("walks through an exercise when asked how to start, and adds the deeper point once solved", () => {
    const ex = { exerciseId: "alg-bs-code", lessonId: "alg-binary-search" };
    const r = ask("how do I start?", ex);
    expect(r.md).toContain("**How to approach it:**");
    expect(r.md).toContain("**Watch out for:**");
    expect(r.md).not.toContain("Now that you’ve solved it");
    expect(ask("how do I start?", { ...ex, solved: true }).md).toContain("Now that you’ve solved it");
  });

  it("lists common mistakes once the hints run out", () => {
    const r = ask("", { exerciseId: "pf-ctl-cp-fizz", lessonId: "pf-control", hintsUsed: 9 }, "hint");
    expect(r.md).toContain("Mistakes people often make here");
  });

  it("compares everyday terms when asked directly", () => {
    expect(ask("difference between a list and a tuple").md).toContain("**list** vs **tuple**");
  });
});
