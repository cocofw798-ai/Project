import type { Lesson } from "../types";

export const logicLessons: Lesson[] = [
  {
    id: "dl-gates", subjectId: "digital-logic", moduleId: "boolean-algebra-and-logic-gates", version: 1,
    title: "Logic gates and Boolean algebra", minutes: 40,
    summary: "From bits to gates: AND, OR, NOT and their combinations, truth tables, De Morgan's laws, and building circuits.",
    concepts: ["bit", "Boolean variable", "AND", "OR", "NOT", "NAND", "NOR", "XOR", "truth table", "De Morgan's laws", "universal gate"],
    blocks: [
      { type: "text", md: `Digital hardware represents information with two voltage levels, which we write as **1** (high) and **0** (low). A variable that can only be 0 or 1 is a **Boolean variable**, and a circuit that computes a Boolean function of its inputs is a **logic gate**.

### The basic gates

- **AND**: output 1 only if *all* inputs are 1. Written $A \\cdot B$ or $AB$.
- **OR**: output 1 if *at least one* input is 1. Written $A + B$ (this "+" is logical, not arithmetic: $1 + 1 = 1$).
- **NOT** (inverter): output is the opposite of the input. Written $\\overline{A}$.

Combining them gives further standard gates:

- **NAND** = NOT(AND): $\\overline{A B}$
- **NOR** = NOT(OR): $\\overline{A + B}$
- **XOR** (exclusive or): 1 when the inputs *differ*: $A \\oplus B = A\\overline{B} + \\overline{A}B$
- **XNOR**: 1 when the inputs are *equal*.

A **truth table** lists the output for every combination of inputs. With $n$ inputs there are $2^n$ rows, so a truth table completely specifies a combinational circuit.` },
      { type: "interactive", widget: "logic-gates", caption: "Toggle the inputs and choose a gate. The truth table highlights the current row." },
      { type: "text", md: `### Boolean algebra

Boolean expressions obey algebraic laws that let us simplify circuits — fewer gates means less area, power and delay. Some important ones:

- Identity: $A + 0 = A$, $A \\cdot 1 = A$
- Null: $A + 1 = 1$, $A \\cdot 0 = 0$
- Idempotent: $A + A = A$, $A \\cdot A = A$
- Complement: $A + \\overline{A} = 1$, $A \\cdot \\overline{A} = 0$
- Distributive: $A(B + C) = AB + AC$
- **De Morgan's laws**: $\\overline{A B} = \\overline{A} + \\overline{B}$ and $\\overline{A + B} = \\overline{A} \\cdot \\overline{B}$

De Morgan's laws say that inverting a gate's output is the same as inverting its inputs and swapping AND with OR. You can verify each law by checking all four rows of its truth table.

### Universal gates

NAND alone can build every Boolean function: $\\overline{A} = \\overline{A A}$ (a NAND with both inputs tied), AND is NAND followed by NOT, and OR follows from De Morgan: $A + B = \\overline{\\overline{A}\\,\\overline{B}}$. NAND (and likewise NOR) is therefore called **universal**, which is one reason NAND is the workhorse of real chip design.` },
      { type: "exercise", exercise: {
        id: "dl-g-fill-xor", kind: "fill",
        prompt: "Complete the XOR truth table output column for rows (A,B) = 00, 01, 10, 11.",
        template: "00 → ___, 01 → ___, 10 → ___, 11 → ___",
        blanks: [["0"], ["1"], ["1"], ["0"]],
        hints: ["XOR outputs 1 exactly when the inputs differ."],
        explanation: "XOR is 1 when exactly one input is 1: 00→0, 01→1, 10→1, 11→0.",
      } },
      { type: "exercise", exercise: {
        id: "dl-g-mcq-demorgan", kind: "mcq",
        prompt: "By De Morgan's law, $\\overline{A \\cdot B}$ is equivalent to:",
        options: ["A̅ · B̅", "A̅ + B̅", "A + B", "A · B"], answer: 1,
        feedback: { 0: "That is the complement of A + B, i.e. NOR. Check the row A=1, B=0." },
        hints: ["Invert each input and swap AND for OR.", "Check the row A = 1, B = 0: NAND gives 1. Which option also gives 1?"],
        explanation: "$\\overline{AB} = \\overline{A} + \\overline{B}$: the output is 1 unless both inputs are 1.",
      } },
      { type: "exercise", exercise: {
        id: "dl-g-match", kind: "match",
        prompt: "Match each gate to the condition under which it outputs 1.",
        pairs: [["AND", "All inputs are 1"], ["OR", "At least one input is 1"], ["XOR (2-input)", "The inputs differ"], ["NOR", "All inputs are 0"]],
        hints: ["NOR is NOT applied to OR. When is OR equal to 0?"],
        explanation: "NOR is 1 exactly when OR is 0 — when no input is 1.",
      } },
      { type: "exercise", exercise: {
        id: "dl-g-circuit-xor", kind: "circuit",
        prompt: "Build XOR using only **AND, OR and NOT** gates. Use the formula $A \\oplus B = A\\overline{B} + \\overline{A}B$. Your output must match the XOR truth table for all four input combinations.",
        inputs: ["A", "B"], expected: [0, 1, 1, 0], allowedGates: ["AND", "OR", "NOT"],
        hints: [
          "You need both inverted inputs: add two NOT gates, one for A and one for B.",
          "Build the two product terms: AND(A, NOT B) and AND(NOT A, B).",
          "Feed both AND outputs into an OR gate and connect the OR to the output.",
        ],
        explanation: "The sum-of-products form $A\\overline{B} + \\overline{A}B$ is 1 exactly when one input is 1 and the other is 0: two NOTs, two ANDs and an OR.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dl-g-cp-majority", kind: "circuit",
          prompt: "Design a **3-input majority** circuit: the output is 1 when at least two of A, B, C are 1. Any gates are allowed.",
          inputs: ["A", "B", "C"], expected: [0, 0, 0, 1, 0, 1, 1, 1],
          hints: [
            "Majority is true when some pair of inputs is 1.",
            "There are three pairs: AB, AC and BC.",
            "Output = AB + AC + BC: three AND gates feeding OR gates (two 2-input ORs chained).",
          ],
          explanation: "$M = AB + AC + BC$. Each AND detects one pair being 1; ORing them gives 1 whenever at least two inputs are 1.",
        },
        { id: "dl-g-cp-nand", kind: "mcq",
          prompt: "How do you make a NOT gate from a single 2-input NAND gate?",
          options: ["Connect one input to 0", "Connect both inputs to A", "Connect one input to A and the other to NOT A", "It is impossible"], answer: 1,
          hints: ["Evaluate NAND(A, A) for A = 0 and A = 1."],
          explanation: "NAND(A, A) = $\\overline{A \\cdot A} = \\overline{A}$. (Tying the other input to 1 also works; tying it to 0 would always output 1.)",
        },
      ] },
    ],
  },
  {
    id: "dm-propositional", subjectId: "discrete-math", moduleId: "propositional-logic", version: 1,
    title: "Propositional logic", minutes: 35,
    summary: "Propositions and connectives, truth tables, the surprising truth table of implication, and logical equivalence.",
    concepts: ["proposition", "connective", "negation", "conjunction", "disjunction", "implication", "biconditional", "tautology", "logical equivalence", "contrapositive"],
    blocks: [
      { type: "text", md: `A **proposition** is a statement that is either true or false — "7 is prime", "the list is empty". Logic studies how the truth of compound statements depends on their parts. We use variables $p, q, r$ for propositions and combine them with **connectives**:

| Connective | Symbol | Read as | True when |
|---|---|---|---|
| negation | $\\neg p$ | not p | p is false |
| conjunction | $p \\land q$ | p and q | both are true |
| disjunction | $p \\lor q$ | p or q | at least one is true |
| implication | $p \\to q$ | if p then q | **unless** p is true and q is false |
| biconditional | $p \\leftrightarrow q$ | p iff q | p and q have the same value |

### Implication

$p \\to q$ is a *promise*: "if p happens, q happens". The promise is broken only when p is true and q is false. When p is false, the promise was never tested, so the implication is (vacuously) **true**.

| p | q | p → q |
|---|---|---|
| T | T | T |
| T | F | **F** |
| F | T | T |
| F | F | T |

This matches how programs use it: a function's specification "if the input is sorted then the output is correct" says nothing about unsorted input.` },
      { type: "interactive", widget: "truth-table", props: { expression: "p -> q" }, caption: "Type an expression using p, q, r with not, and, or, xor, ->, <-> and parentheses. The table is computed live." },
      { type: "text", md: `### Equivalence, tautologies and the contrapositive

Two formulas are **logically equivalent** ($\\equiv$) when they have the same truth value in every row. A **tautology** is true in every row (e.g. $p \\lor \\neg p$); a **contradiction** is false in every row.

Important equivalences:

- $p \\to q \\equiv \\neg p \\lor q$
- **Contrapositive**: $p \\to q \\equiv \\neg q \\to \\neg p$ — the basis of proof by contrapositive.
- De Morgan: $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q$ and $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$

Note that the **converse** $q \\to p$ is *not* equivalent to $p \\to q$. "If it rains, the ground is wet" does not mean "if the ground is wet, it rained".` },
      { type: "exercise", exercise: {
        id: "dm-pl-mcq-impl", kind: "mcq",
        prompt: "Let p = \"n is divisible by 4\" and q = \"n is even\". For n = 6, what is the truth value of $p \\to q$?",
        options: ["True", "False", "Undefined", "Depends on q only"], answer: 0,
        hints: ["Evaluate p and q for n = 6 first.", "p is false. What does the truth table say when the hypothesis is false?"],
        explanation: "6 is not divisible by 4, so p is false. An implication with a false hypothesis is vacuously true.",
      } },
      { type: "exercise", exercise: {
        id: "dm-pl-fill-contra", kind: "fill",
        prompt: "Write the contrapositive of \"if p then q\" using `not`.",
        template: "if ___ then ___",
        blanks: [["not q", "¬q", "~q", "!q"], ["not p", "¬p", "~p", "!p"]],
        hints: ["The contrapositive swaps hypothesis and conclusion, and negates both."],
        explanation: "The contrapositive of $p \\to q$ is $\\neg q \\to \\neg p$, and it is logically equivalent to the original.",
      } },
      { type: "exercise", exercise: {
        id: "dm-pl-multi-taut", kind: "multi",
        prompt: "Which of these are **tautologies**? Select all that apply.",
        options: ["p ∨ ¬p", "p → p", "p ∧ ¬p", "(p ∧ q) → p", "p → (p ∧ q)"], answers: [0, 1, 3],
        hints: ["Check each formula against all rows of its truth table. A single false row rules it out.", "For p → (p ∧ q), try p = T, q = F."],
        explanation: "p ∨ ¬p, p → p and (p ∧ q) → p are true in every row. p ∧ ¬p is a contradiction, and p → (p ∧ q) fails when p is true and q is false.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dm-pl-cp-equiv", kind: "mcq",
          prompt: "Which formula is logically equivalent to $p \\to q$?",
          options: ["q → p", "¬p ∨ q", "p ∧ ¬q", "¬p → ¬q"], answer: 1,
          feedback: { 0: "That is the converse; it differs when p is false and q is true.", 3: "That is the inverse, equivalent to the converse — not the original." },
          hints: ["When is p → q false? Find the option that is false in exactly that row."],
          explanation: "$p \\to q$ is false only when p = T and q = F. $\\neg p \\lor q$ is also false only in that row, so they are equivalent.",
        },
        { id: "dm-pl-cp-negation", kind: "mcq",
          prompt: "What is the negation of \"the list is sorted **and** non-empty\"?",
          options: ["The list is unsorted and empty", "The list is unsorted or empty", "The list is sorted or non-empty", "The list is empty"], answer: 1,
          hints: ["Apply De Morgan: ¬(a ∧ b) ≡ ¬a ∨ ¬b."],
          explanation: "By De Morgan, ¬(sorted ∧ non-empty) ≡ ¬sorted ∨ ¬non-empty: the list is unsorted **or** empty.",
        },
      ] },
    ],
  },
];
