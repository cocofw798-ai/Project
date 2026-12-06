import type { Project } from "./types";

export const PROJECTS: Project[] = [
  {
    id: "rpn-calculator", title: "Expression evaluator", discipline: "cs",
    summary: "Build the core of a calculator: split an arithmetic expression into tokens, convert it to postfix with the shunting-yard algorithm, and evaluate it with a stack.",
    skills: ["stacks", "parsing", "operator precedence", "testing"], subjectIds: ["data-structures", "algorithms"],
    reflection: "Which part was hardest to get right, and how did the hidden tests help you find edge cases?",
    milestones: [
      { id: "tokenize", title: "Tokenise", brief: "Turn a string into a list of numbers and operator/parenthesis symbols.", exercise: {
        id: "proj-rpn-tokenize", kind: "code", language: "python",
        prompt: "Write `tokenize(s)` that splits an expression into tokens: non-negative integers become `int`s; each of `+ - * / ( )` becomes a one-character string; spaces are ignored.",
        starter: `def tokenize(s):
    tokens = []
    # ...
    return tokens
`,
        tests: [
          { name: "simple", expr: "tokenize('3+4')", expected: "[3, '+', 4]" },
          { name: "spaces and multi-digit", expr: "tokenize(' 12 * (30 - 4) ')", expected: "[12, '*', '(', 30, '-', 4, ')']" },
          { name: "empty", expr: "tokenize('')", expected: "[]", hidden: true },
          { name: "adjacent parens", expr: "tokenize('((1))')", expected: "['(', '(', 1, ')', ')']", hidden: true },
        ],
        solution: `def tokenize(s):
    tokens = []
    i = 0
    while i < len(s):
        ch = s[i]
        if ch.isdigit():
            start = i
            while i < len(s) and s[i].isdigit():
                i += 1
            tokens.append(int(s[start:i]))
            continue
        if ch in "+-*/()":
            tokens.append(ch)
        i += 1
    return tokens
`,
        hints: ["Walk through the string with an index.", "When you see a digit, keep consuming digits to build the whole number.", "`int(s[start:i])` converts the digit run."],
        explanation: "Tokenising is a small state machine: digits accumulate into a number; every other non-space character is a token on its own.",
      } },
      { id: "eval-rpn", title: "Evaluate postfix", brief: "Evaluate a postfix (reverse Polish) token list with a stack.", exercise: {
        id: "proj-rpn-eval", kind: "code", language: "python",
        prompt: "Write `eval_rpn(tokens)` that evaluates a postfix token list such as `[3, 4, '+', 2, '*']` (= 14). Use true division for `/`.",
        starter: `def eval_rpn(tokens):
    stack = []
    # ...
`,
        tests: [
          { name: "add then multiply", expr: "eval_rpn([3, 4, '+', 2, '*'])", expected: "14" },
          { name: "operand order matters", expr: "eval_rpn([10, 4, '-'])", expected: "6" },
          { name: "division order", expr: "eval_rpn([8, 2, '/'])", expected: "4.0", hidden: true },
          { name: "single number", expr: "eval_rpn([42])", expected: "42", hidden: true },
        ],
        solution: `def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if isinstance(t, int):
            stack.append(t)
            continue
        right = stack.pop()
        left = stack.pop()
        if t == '+': stack.append(left + right)
        elif t == '-': stack.append(left - right)
        elif t == '*': stack.append(left * right)
        elif t == '/': stack.append(left / right)
    return stack[0]
`,
        hints: ["Numbers are pushed. An operator pops two operands and pushes the result.", "The first value popped is the RIGHT operand.", "At the end the stack holds exactly one value: the result."],
        explanation: "Postfix needs no parentheses or precedence rules: each operator applies to the two most recent values, a LIFO relationship.",
      } },
      { id: "shunting-yard", title: "Infix to postfix", brief: "Implement Dijkstra's shunting-yard algorithm, then combine all three stages.", exercise: {
        id: "proj-rpn-shunt", kind: "code", language: "python",
        prompt: "Write `to_postfix(tokens)` converting infix tokens to postfix using shunting-yard (`*` and `/` bind tighter than `+` and `-`; all are left-associative; parentheses group). Then `calculate(s)` should return `eval_rpn(to_postfix(tokenize(s)))` — include your earlier functions.",
        starter: `def tokenize(s):
    ...

def eval_rpn(tokens):
    ...

PREC = {'+': 1, '-': 1, '*': 2, '/': 2}

def to_postfix(tokens):
    output, ops = [], []
    # ...
    return output

def calculate(s):
    return eval_rpn(to_postfix(tokenize(s)))
`,
        tests: [
          { name: "precedence", expr: "to_postfix([3, '+', 4, '*', 2])", expected: "[3, 4, 2, '*', '+']" },
          { name: "left associativity", expr: "calculate('10 - 4 - 3')", expected: "3" },
          { name: "parentheses", expr: "calculate('(1 + 2) * (3 + 4)')", expected: "21", hidden: true },
          { name: "mixed", expr: "calculate('2 + 3 * (8 / 4) - 1')", expected: "7.0", hidden: true },
        ],
        solution: `def tokenize(s):
    tokens = []
    i = 0
    while i < len(s):
        ch = s[i]
        if ch.isdigit():
            start = i
            while i < len(s) and s[i].isdigit():
                i += 1
            tokens.append(int(s[start:i]))
            continue
        if ch in "+-*/()":
            tokens.append(ch)
        i += 1
    return tokens

def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if isinstance(t, int):
            stack.append(t)
            continue
        right = stack.pop()
        left = stack.pop()
        if t == '+': stack.append(left + right)
        elif t == '-': stack.append(left - right)
        elif t == '*': stack.append(left * right)
        elif t == '/': stack.append(left / right)
    return stack[0]

PREC = {'+': 1, '-': 1, '*': 2, '/': 2}

def to_postfix(tokens):
    output, ops = [], []
    for t in tokens:
        if isinstance(t, int):
            output.append(t)
        elif t == '(':
            ops.append(t)
        elif t == ')':
            while ops[-1] != '(':
                output.append(ops.pop())
            ops.pop()
        else:
            while ops and ops[-1] != '(' and PREC[ops[-1]] >= PREC[t]:
                output.append(ops.pop())
            ops.append(t)
    while ops:
        output.append(ops.pop())
    return output

def calculate(s):
    return eval_rpn(to_postfix(tokenize(s)))
`,
        hints: [
          "Numbers go straight to the output. '(' is pushed onto the operator stack.",
          "For an operator, first pop operators of greater **or equal** precedence (left-associativity) to the output.",
          "On ')', pop to output until '(' and discard the '('. At the end, pop everything left.",
        ],
        explanation: "The operator stack delays operators until everything they must wait for (higher-precedence operators and parenthesised groups) has been output.",
      } },
    ],
  },
  {
    id: "ripple-adder", title: "4-bit ripple-carry adder", discipline: "ce",
    summary: "Model binary addition in hardware: build a half adder and a full adder from Boolean operations, then chain full adders into a 4-bit adder.",
    skills: ["Boolean algebra", "combinational logic", "binary arithmetic"], subjectIds: ["digital-logic", "computer-architecture"],
    reflection: "Why is it called *ripple*-carry, and what does that imply about how fast a 64-bit version would be?",
    milestones: [
      { id: "half", title: "Half adder", brief: "Add two bits.", exercise: {
        id: "proj-add-half", kind: "code", language: "python",
        prompt: "Write `half_adder(a, b)` for bits a, b ∈ {0, 1} returning `(sum, carry)`, using only `&`, `|` and `^` on the bits.",
        starter: `def half_adder(a, b):
    pass
`,
        tests: [
          { name: "0+0", expr: "half_adder(0, 0)", expected: "(0, 0)" },
          { name: "1+0", expr: "half_adder(1, 0)", expected: "(1, 0)" },
          { name: "1+1", expr: "half_adder(1, 1)", expected: "(0, 1)" },
          { name: "0+1", expr: "half_adder(0, 1)", expected: "(1, 0)", hidden: true },
        ],
        solution: `def half_adder(a, b):
    return (a ^ b, a & b)
`,
        hints: ["Write out the truth table for sum and carry.", "sum is 1 when the bits differ; carry is 1 when both are 1.", "`return (a ^ b, a & b)`"],
        explanation: "Sum = A ⊕ B (an XOR gate) and Carry = A · B (an AND gate).",
      } },
      { id: "full", title: "Full adder", brief: "Add two bits plus a carry in.", exercise: {
        id: "proj-add-full", kind: "code", language: "python",
        prompt: "Write `full_adder(a, b, cin)` returning `(sum, cout)`. You may build it from two half adders.",
        starter: `def half_adder(a, b):
    return (a ^ b, a & b)

def full_adder(a, b, cin):
    pass
`,
        tests: [
          { name: "1+1+0", expr: "full_adder(1, 1, 0)", expected: "(0, 1)" },
          { name: "1+1+1", expr: "full_adder(1, 1, 1)", expected: "(1, 1)" },
          { name: "all rows", expr: "[full_adder(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]", expected: "[(0, 0), (1, 0), (1, 0), (0, 1), (1, 0), (0, 1), (0, 1), (1, 1)]", hidden: true },
        ],
        solution: `def half_adder(a, b):
    return (a ^ b, a & b)

def full_adder(a, b, cin):
    s1, c1 = half_adder(a, b)
    s2, c2 = half_adder(s1, cin)
    return (s2, c1 | c2)
`,
        hints: ["Add a and b with a half adder, then add cin to that partial sum with a second half adder.", "A carry out happens if either half adder produced a carry.", "`cout = c1 | c2`"],
        explanation: "Two half adders plus an OR: the second half adder adds the carry-in; at most one of the two can carry, so OR combines them.",
      } },
      { id: "ripple", title: "4-bit adder", brief: "Chain four full adders.", exercise: {
        id: "proj-add-ripple", kind: "code", language: "python",
        prompt: "Write `add4(a_bits, b_bits)` where each argument is a list of 4 bits, **least significant bit first**. Return `(sum_bits, carry_out)` with `sum_bits` also LSB first.",
        starter: `def half_adder(a, b):
    return (a ^ b, a & b)

def full_adder(a, b, cin):
    s1, c1 = half_adder(a, b)
    s2, c2 = half_adder(s1, cin)
    return (s2, c1 | c2)

def add4(a_bits, b_bits):
    pass
`,
        tests: [
          { name: "3 + 5 = 8", expr: "add4([1, 1, 0, 0], [1, 0, 1, 0])", expected: "([0, 0, 0, 1], 0)" },
          { name: "15 + 1 overflows", expr: "add4([1, 1, 1, 1], [1, 0, 0, 0])", expected: "([0, 0, 0, 0], 1)" },
          { name: "exhaustive", expr: "all((lambda r: sum(b << i for i, b in enumerate(r[0])) + 16 * r[1])(add4([(x >> i) & 1 for i in range(4)], [(y >> i) & 1 for i in range(4)])) == x + y for x in range(16) for y in range(16))", expected: "True", hidden: true },
        ],
        solution: `def half_adder(a, b):
    return (a ^ b, a & b)

def full_adder(a, b, cin):
    s1, c1 = half_adder(a, b)
    s2, c2 = half_adder(s1, cin)
    return (s2, c1 | c2)

def add4(a_bits, b_bits):
    out, carry = [], 0
    for a, b in zip(a_bits, b_bits):
        s, carry = full_adder(a, b, carry)
        out.append(s)
    return (out, carry)
`,
        hints: ["Start with carry = 0.", "For each bit position i from 0 to 3, call full_adder(a[i], b[i], carry) and keep the new carry.", "The final carry is the carry out."],
        explanation: "Each stage's carry-out feeds the next stage's carry-in, so the carry 'ripples' from bit 0 to bit 3 — the delay grows linearly with the width.",
      } },
    ],
  },
  {
    id: "mini-analysis", title: "Mini data analysis toolkit", discipline: "ds",
    summary: "Implement the descriptive statistics behind every data-analysis library — mean, median, standard deviation — then fit a least-squares line in closed form.",
    skills: ["descriptive statistics", "least squares", "Python"], subjectIds: ["probability-statistics", "python-data", "machine-learning"],
    reflection: "Your closed-form line should match what gradient descent converges to. Why?",
    milestones: [
      { id: "centre", title: "Mean and median", brief: "Measures of centre.", exercise: {
        id: "proj-da-centre", kind: "code", language: "python",
        prompt: "Write `mean(xs)` and `median(xs)` for a non-empty list of numbers (median of an even-length list is the mean of the two middle values). Do not use the `statistics` module.",
        starter: `def mean(xs):
    pass

def median(xs):
    pass
`,
        tests: [
          { name: "mean", expr: "mean([1, 2, 3, 4])", expected: "2.5" },
          { name: "odd median", expr: "median([5, 1, 3])", expected: "3" },
          { name: "even median", expr: "median([4, 1, 3, 2])", expected: "2.5", hidden: true },
          { name: "does not mutate", expr: "(lambda d: (median(d), d)[1])([3, 1, 2])", expected: "[3, 1, 2]", hidden: true },
        ],
        solution: `def mean(xs):
    return sum(xs) / len(xs)

def median(xs):
    d = sorted(xs)
    n = len(d)
    if n % 2 == 1:
        return d[n // 2]
    return (d[n // 2 - 1] + d[n // 2]) / 2
`,
        hints: ["Median needs sorted data — use `sorted(xs)` so the input is not modified.", "For even n, average the elements at n//2 − 1 and n//2."],
        explanation: "The mean is sensitive to outliers; the median, the middle of the sorted data, is robust to them.",
      } },
      { id: "spread", title: "Standard deviation", brief: "Measure spread.", exercise: {
        id: "proj-da-std", kind: "code", language: "python",
        prompt: "Write `std(xs)` returning the **sample** standard deviation: $\\sqrt{\\frac{1}{n-1}\\sum (x_i - \\bar{x})^2}$ for n ≥ 2.",
        starter: `import math

def std(xs):
    pass
`,
        tests: [
          { name: "known value", expr: "round(std([2, 4, 4, 4, 5, 5, 7, 9]), 4)", expected: "2.1381" },
          { name: "constant data", expr: "std([3, 3, 3])", expected: "0.0" },
          { name: "two points", expr: "round(std([0, 2]), 6)", expected: "1.414214", hidden: true },
        ],
        solution: `import math

def std(xs):
    m = sum(xs) / len(xs)
    return math.sqrt(sum((x - m) ** 2 for x in xs) / (len(xs) - 1))
`,
        hints: ["Compute the mean first.", "Sum the squared deviations, divide by n − 1 (Bessel's correction), take the square root."],
        explanation: "Dividing by n − 1 makes the sample variance an unbiased estimator of the population variance.",
      } },
      { id: "fit", title: "Least-squares line", brief: "Closed-form linear regression.", exercise: {
        id: "proj-da-fit", kind: "code", language: "python",
        prompt: "Write `fit_line(xs, ys)` returning `(w, b)` for the least-squares line using $w = \\frac{\\sum (x_i-\\bar x)(y_i - \\bar y)}{\\sum (x_i - \\bar x)^2}$ and $b = \\bar y - w \\bar x$.",
        starter: `def fit_line(xs, ys):
    pass
`,
        tests: [
          { name: "exact line", expr: "tuple(round(v, 6) for v in fit_line([0, 1, 2, 3], [1, 3, 5, 7]))", expected: "(2.0, 1.0)" },
          { name: "noisy", expr: "tuple(round(v, 4) for v in fit_line([1, 2, 3, 4, 5], [2, 4, 5, 4, 5]))", expected: "(0.6, 2.2)", hidden: true },
        ],
        solution: `def fit_line(xs, ys):
    mx = sum(xs) / len(xs)
    my = sum(ys) / len(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    den = sum((x - mx) ** 2 for x in xs)
    w = num / den
    return (w, my - w * mx)
`,
        hints: ["Compute both means first.", "Accumulate the numerator and denominator sums in one loop over zip(xs, ys)."],
        explanation: "Setting the derivatives of the MSE to zero and solving gives these formulas — the same minimum gradient descent approaches iteratively.",
      } },
    ],
  },
  {
    id: "task-core", title: "Task manager core", discipline: "se",
    summary: "Write the tested core logic of a task manager in JavaScript: adding tasks, completing them immutably, and filtering — the part of an app that should never depend on the UI.",
    skills: ["JavaScript", "immutability", "unit testing", "API design"], subjectIds: ["software-testing", "software-design"],
    reflection: "Why is it useful to keep this logic free of any UI code?",
    milestones: [
      { id: "add", title: "Add tasks", brief: "Create tasks with ids.", exercise: {
        id: "proj-task-add", kind: "code", language: "javascript",
        prompt: "Write `addTask(tasks, title)` returning a **new** array with a task `{ id, title, done: false }` appended. `id` is one more than the largest existing id (1 for an empty list). Reject empty or whitespace-only titles by returning the original array unchanged. Trim the title.",
        starter: `function addTask(tasks, title) {
}
`,
        tests: [
          { name: "first task", expr: "JSON.stringify(addTask([], 'Write tests'))", expected: "'[{\"id\":1,\"title\":\"Write tests\",\"done\":false}]'" },
          { name: "next id", expr: "addTask([{ id: 4, title: 'a', done: true }], 'b')[1].id", expected: "5" },
          { name: "blank rejected", expr: "(() => { const t = []; return addTask(t, '   ') === t; })()", expected: "true", hidden: true },
          { name: "does not mutate", expr: "(() => { const t = []; addTask(t, 'x'); return t.length; })()", expected: "0", hidden: true },
          { name: "trims", expr: "addTask([], '  hi ')[0].title", expected: "'hi'", hidden: true },
        ],
        solution: `function addTask(tasks, title) {
  const clean = String(title).trim();
  if (!clean) return tasks;
  const id = Math.max(0, ...tasks.map((t) => t.id)) + 1;
  return [...tasks, { id, title: clean, done: false }];
}
`,
        hints: ["Use spread syntax to build a new array: `[...tasks, newTask]`.", "`Math.max(0, ...tasks.map(t => t.id)) + 1` gives the next id."],
        explanation: "Returning new arrays instead of mutating makes state changes explicit and easy to test.",
      } },
      { id: "toggle", title: "Complete tasks", brief: "Toggle completion immutably.", exercise: {
        id: "proj-task-toggle", kind: "code", language: "javascript",
        prompt: "Write `toggleTask(tasks, id)` returning a new array in which the task with that id has `done` flipped; other task objects should be the *same* objects as before.",
        starter: `function toggleTask(tasks, id) {
}
`,
        tests: [
          { name: "flips", expr: "toggleTask([{ id: 1, title: 'a', done: false }], 1)[0].done", expected: "true" },
          { name: "others untouched", expr: "(() => { const b = { id: 2, title: 'b', done: false }; return toggleTask([{ id: 1, title: 'a', done: false }, b], 1)[1] === b; })()", expected: "true", hidden: true },
          { name: "original unchanged", expr: "(() => { const a = { id: 1, title: 'a', done: false }; toggleTask([a], 1); return a.done; })()", expected: "false", hidden: true },
        ],
        solution: `function toggleTask(tasks, id) {
  return tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}
`,
        hints: ["`tasks.map(...)` returns a new array.", "For the matching task, return `{ ...t, done: !t.done }`; otherwise return `t` itself."],
        explanation: "Structural sharing: only the changed task is copied, which is cheap and lets UIs detect changes by reference.",
      } },
      { id: "filter", title: "Filter and summarise", brief: "Views over the task list.", exercise: {
        id: "proj-task-filter", kind: "code", language: "javascript",
        prompt: "Write `visibleTasks(tasks, filter)` where filter is `'all'`, `'active'` or `'done'`, and `summary(tasks)` returning a string like `\"2 of 5 done\"`.",
        starter: `function visibleTasks(tasks, filter) {
}

function summary(tasks) {
}
`,
        tests: [
          { name: "active", expr: "visibleTasks([{ id: 1, done: true }, { id: 2, done: false }], 'active').map(t => t.id).join()", expected: "'2'" },
          { name: "summary", expr: "summary([{ done: true }, { done: false }, { done: true }])", expected: "'2 of 3 done'" },
          { name: "all", expr: "visibleTasks([{ id: 1, done: true }], 'all').length", expected: "1", hidden: true },
          { name: "empty summary", expr: "summary([])", expected: "'0 of 0 done'", hidden: true },
        ],
        solution: `function visibleTasks(tasks, filter) {
  if (filter === "active") return tasks.filter((t) => !t.done);
  if (filter === "done") return tasks.filter((t) => t.done);
  return tasks;
}

function summary(tasks) {
  return \`\${tasks.filter((t) => t.done).length} of \${tasks.length} done\`;
}
`,
        hints: ["`filter` with a predicate per case.", "Count done tasks with `tasks.filter(t => t.done).length`."],
        explanation: "Derived views are pure functions of state — no duplicated data to keep in sync.",
      } },
    ],
  },
];

export const PLANNED_PROJECTS = [
  { title: "Small interpreter", discipline: "cs" },
  { title: "Simple CPU simulator", discipline: "ce" },
  { title: "k-nearest-neighbours classifier", discipline: "ai" },
  { title: "Threat model for a web application", discipline: "cyber" },
] as const;
