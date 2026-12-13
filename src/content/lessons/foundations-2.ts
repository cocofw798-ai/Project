import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** More foundations: collections, errors, discrete maths, functional and object-oriented programming. */
export const foundationLessons2: Lesson[] = [
  /* ---------------- Programming Fundamentals ---------------- */
  {
    id: "pf-lists", subjectId: "prog-fund", moduleId: "working-with-collections", version: 1,
    title: "Lists: indexing, slicing and looping", minutes: 30,
    summary: "Store many values in order, reach any of them by position, cut out slices, and loop over them to compute answers.",
    concepts: ["list", "index", "slice", "mutability", "iteration", "accumulator"],
    blocks: [
      { type: "text", md: `A **list** holds values in order: \`scores = [72, 88, 95, 61]\`. Each value has an **index**, counting from **0**: \`scores[0]\` is \`72\`, \`scores[3]\` is \`61\`. Negative indexes count from the end, so \`scores[-1]\` is the last item.

A **slice** \`xs[a:b]\` copies the items from index \`a\` up to *but not including* \`b\`: \`scores[1:3]\` is \`[88, 95]\`. Leave a side out to run to the edge: \`scores[:2]\` is the first two, \`scores[2:]\` everything from index 2.

Lists are **mutable**: you can change them in place.

- \`xs.append(v)\` adds to the end; \`xs.pop()\` removes and returns the last item
- \`xs[i] = v\` replaces one item; \`len(xs)\` is the number of items
- \`v in xs\` asks whether \`v\` is somewhere in the list` },
      { type: "code", language: "python", runnable: true, caption: "The accumulator pattern: start with a neutral value and update it once per item.", code: `scores = [72, 88, 95, 61]
total = 0
for s in scores:
    total = total + s
print(total / len(scores))   # the mean

best = scores[0]
for s in scores[1:]:
    if s > best:
        best = s
print(best)` },
      { type: "exercise", exercise: {
        id: "pf-lists-mcq-index", kind: "mcq",
        prompt: "`xs = [10, 20, 30, 40, 50]`. What is `xs[1:4]`?",
        options: ["`[10, 20, 30, 40]`", "`[20, 30, 40]`", "`[20, 30, 40, 50]`", "`[10, 20, 30]`"], answer: 1,
        hints: ["Indexes start at 0, so index 1 is the second item.", "The end of a slice is not included."],
        explanation: "Index 1 is `20`; the slice stops *before* index 4 (`50`), giving `[20, 30, 40]`.",
      } },
      { type: "exercise", exercise: {
        id: "pf-lists-predict-alias", kind: "predict", language: "python",
        prompt: "What does this print?",
        code: `a = [1, 2]
b = a
b.append(3)
print(len(a))`,
        answer: "3",
        hints: ["Does `b = a` copy the list, or give the same list a second name?", "`append` changes the list object itself."],
        explanation: "`b = a` makes both names refer to the *same* list, so appending through `b` is visible through `a`. Use `a.copy()` or `a[:]` for a real copy.",
      } },
      { type: "exercise", exercise: {
        id: "pf-lists-code-count", kind: "code", language: "python",
        prompt: "Write `count_above(xs, t)` that returns how many numbers in the list `xs` are strictly greater than `t`.",
        starter: `def count_above(xs, t):
    pass
`,
        tests: [
          { name: "some above", expr: "count_above([3, 8, 1, 9], 5)", expected: "2" },
          { name: "empty list", expr: "count_above([], 0)", expected: "0" },
          { name: "equal is not above", expr: "count_above([5, 5, 6], 5)", expected: "1", hidden: true },
          { name: "negatives", expr: "count_above([-3, -1, 0], -2)", expected: "2", hidden: true },
        ],
        hints: ["Use the accumulator pattern with a counter that starts at 0.", "Loop over the items, and add 1 only when the item passes the test.", "\"Strictly greater\" means `>`, not `>=`."],
        solution: `def count_above(xs, t):
    n = 0
    for x in xs:
        if x > t:
            n += 1
    return n
`,
        explanation: "One pass over the list with a counter. In idiomatic Python you might also write `sum(1 for x in xs if x > t)`.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pf-lists-cp-neg", kind: "fill",
          prompt: "`xs = ['a', 'b', 'c', 'd']`. Fill in the index that gets `'d'` *without* using `len`, and the slice that gets the first three letters.",
          template: "xs[___] gives 'd' and xs[___] gives ['a', 'b', 'c']",
          blanks: [["-1"], [":3", "0:3"]],
          hints: ["Negative indexes count back from the end.", "A slice's end is not included, and the start can be left out."],
          explanation: "`xs[-1]` is the last item; `xs[:3]` (or `xs[0:3]`) takes indexes 0, 1 and 2.",
        },
        { id: "pf-lists-cp-predict", kind: "predict", language: "python",
          prompt: "What does this print?",
          code: `xs = [4, 7, 2]
xs[1] = xs[0] + xs[2]
xs.append(xs.pop(0))
print(xs)`,
          answer: "[6, 2, 4]",
          hints: ["Trace the list after each line.", "`pop(0)` removes and returns the *first* item."],
          explanation: "After line 2 the list is `[4, 6, 2]`. `pop(0)` removes `4`, leaving `[6, 2]`, and `append` puts it at the end: `[6, 2, 4]`.",
        },
      ] },
    ],
  },
  {
    id: "pf-dicts", subjectId: "prog-fund", moduleId: "working-with-collections", version: 1,
    title: "Dictionaries and sets", minutes: 30,
    summary: "Look values up by key instead of by position, count things, and use sets for fast membership and removing duplicates.",
    concepts: ["dictionary", "key", "value", "set", "membership", "counting pattern"],
    blocks: [
      { type: "text", md: `A **dictionary** maps **keys** to **values**: \`ages = {"Ada": 36, "Alan": 41}\`. You look values up by key, \`ages["Ada"]\`, not by position.

- \`d[k] = v\` adds or replaces; \`k in d\` checks for a key
- \`d.get(k, default)\` returns \`default\` instead of raising \`KeyError\` when \`k\` is missing
- \`for k, v in d.items():\` loops over pairs
- Keys must be **immutable** (strings, numbers, tuples). Each key appears at most once.

A **set** is an unordered collection of distinct values: \`{1, 2, 3}\`. Adding something that's already there does nothing, so \`set(xs)\` removes duplicates. Checking \`x in s\` is fast for sets and dictionaries (about the same time however big they get), but slow for long lists, which are searched item by item.

### The counting pattern

\`\`\`python
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
\`\`\`` },
      { type: "exercise", exercise: {
        id: "pf-dicts-mcq-missing", kind: "mcq",
        prompt: "`d = {'x': 1}`. What does `d.get('y', 0)` return?",
        options: ["`None`", "`0`", "It raises `KeyError`", "`1`"], answer: 1,
        hints: ["`get` takes a second argument for exactly this situation."],
        explanation: "`get` returns the default when the key is missing. `d['y']` would raise `KeyError`.",
      } },
      { type: "exercise", exercise: {
        id: "pf-dicts-multi-keys", kind: "multi",
        prompt: "Which of these can be dictionary keys?",
        options: ["`\"name\"`", "`42`", "`(1, 2)`", "`[1, 2]`"], answers: [0, 1, 2],
        hints: ["Keys must not be able to change after they're stored.", "Which of these types is mutable?"],
        explanation: "Strings, numbers and tuples are immutable, so they can be keys. A list can change, so it can't be one.",
      } },
      { type: "exercise", exercise: {
        id: "pf-dicts-code-count", kind: "code", language: "python",
        prompt: "Write `word_counts(text)` that returns a dictionary mapping each word in `text` to how many times it appears. Split on whitespace with `text.split()` and treat words case-insensitively (count `The` and `the` as `the`).",
        starter: `def word_counts(text):
    pass
`,
        tests: [
          { name: "simple", expr: "word_counts('a b a')", expected: "{'a': 2, 'b': 1}" },
          { name: "case", expr: "word_counts('The cat the')", expected: "{'the': 2, 'cat': 1}" },
          { name: "empty", expr: "word_counts('')", expected: "{}", hidden: true },
          { name: "spaces", expr: "word_counts('  x   x ')", expected: "{'x': 2}", hidden: true },
        ],
        hints: ["Start from an empty dictionary.", "Lower-case each word before you count it.", "Use the counting pattern with `get(word, 0) + 1`."],
        solution: `def word_counts(text):
    counts = {}
    for w in text.lower().split():
        counts[w] = counts.get(w, 0) + 1
    return counts
`,
        explanation: "The counting pattern: one dictionary, one pass, `get` with a default of 0. Python's `collections.Counter` does the same thing.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pf-dicts-cp-set", kind: "predict", language: "python",
          prompt: "What does this print?",
          code: `s = set([3, 1, 3, 2, 1])
s.add(2)
print(len(s))`,
          answer: "3",
          hints: ["A set keeps one copy of each value.", "Adding a value that's already present changes nothing."],
          explanation: "The distinct values are 1, 2 and 3. Adding 2 again leaves three items.",
        },
        { id: "pf-dicts-cp-choose", kind: "match",
          prompt: "Match each task to the best collection.",
          pairs: [["Keep exam scores in the order they were taken", "list"], ["Look up a phone number by name", "dict"], ["Check quickly whether a username is already taken", "set"], ["Store a fixed (x, y) point", "tuple"]],
          hints: ["Order and position → ?", "Lookup by a name → ?", "Fast yes/no membership with no extra data → ?"],
          explanation: "Lists keep order, dictionaries look up by key, sets answer membership fast, and tuples are small fixed groups of values.",
        },
      ] },
    ],
  },
  {
    id: "pf-errors", subjectId: "prog-fund", moduleId: "errors-and-debugging", version: 1,
    title: "Errors, exceptions and debugging", minutes: 30,
    summary: "Read a traceback, tell syntax errors from runtime errors, handle exceptions with try/except, and debug methodically.",
    concepts: ["syntax error", "exception", "traceback", "try/except", "debugging"],
    blocks: [
      { type: "text", md: `Errors come in three kinds:

- **Syntax errors**: the code isn't valid Python (a missing colon, unbalanced brackets). Nothing runs at all.
- **Runtime errors (exceptions)**: valid code that fails while running, such as \`ZeroDivisionError\`, \`IndexError\` (index past the end), \`KeyError\` (missing dictionary key), \`TypeError\` (\`"3" + 4\`) and \`ValueError\` (\`int("cat")\`).
- **Logic errors**: the program runs without complaint and gives the wrong answer. These are the hardest to find, and the reason we write tests.

### Reading a traceback

Read it **bottom-up**. The last line names the exception and its message; the lines above show the chain of calls, ending at the line that failed.

### Handling exceptions

\`\`\`python
try:
    n = int(text)
except ValueError:
    n = 0
\`\`\`

Catch only the exceptions you expect and know how to handle. A bare \`except:\` also swallows bugs you'd want to see.

### Debugging methodically

Reproduce the failure, form a hypothesis, test it with a \`print\` or a debugger, change one thing at a time, and re-run.` },
      { type: "exercise", exercise: {
        id: "pf-err-match-kinds", kind: "match",
        prompt: "Match each piece of code to the exception it raises.",
        pairs: [["`[1, 2][5]`", "IndexError"], ["`{'a': 1}['b']`", "KeyError"], ["`int('seven')`", "ValueError"], ["`'3' + 4`", "TypeError"]],
        hints: ["Which one asks for a position that doesn't exist?", "Which one has the right type but an unusable value?"],
        explanation: "Index past the end → IndexError; missing key → KeyError; right type, wrong value → ValueError; incompatible types → TypeError.",
      } },
      { type: "exercise", exercise: {
        id: "pf-err-mcq-traceback", kind: "mcq",
        prompt: "In a Python traceback, where do you find the type of the exception and its message?",
        options: ["The first line", "The last line", "The middle", "It isn't shown"], answer: 1,
        hints: ["Tracebacks are read bottom-up."],
        explanation: "The final line names the exception and message. The lines above it show how the program got there.",
      } },
      { type: "exercise", exercise: {
        id: "pf-err-code-safeint", kind: "code", language: "python",
        prompt: "Write `safe_int(text, default)` that returns `int(text)` when the text is a valid integer, and `default` when `int` raises a `ValueError`.",
        starter: `def safe_int(text, default):
    pass
`,
        tests: [
          { name: "valid", expr: "safe_int('42', 0)", expected: "42" },
          { name: "invalid", expr: "safe_int('forty', -1)", expected: "-1" },
          { name: "spaces are fine", expr: "safe_int(' 7 ', 0)", expected: "7", hidden: true },
          { name: "float text", expr: "safe_int('3.5', None)", expected: "None", hidden: true },
        ],
        hints: ["Put the risky call inside a `try` block.", "Catch `ValueError` specifically, not every exception.", "Return the default from the `except` branch."],
        solution: `def safe_int(text, default):
    try:
        return int(text)
    except ValueError:
        return default
`,
        explanation: "`int` raises `ValueError` for text it can't parse, including `'3.5'`. Catching only that keeps other bugs visible.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pf-err-cp-predict", kind: "predict", language: "python",
          prompt: "What does this print?",
          code: `def f(xs):
    try:
        return xs[3]
    except IndexError:
        return "short"
    finally:
        print("checked")

print(f([1, 2]))`,
          answer: "checked\nshort",
          hints: ["`finally` runs whether or not an exception happened, even when the function returns.", "Which print happens first?"],
          explanation: "`xs[3]` raises `IndexError`, so the function is about to return `\"short\"`. The `finally` block runs first and prints `checked`; then the caller prints `short`.",
        },
        { id: "pf-err-cp-order", kind: "order",
          prompt: "Put these debugging steps in a sensible order.",
          items: ["Reproduce the failure reliably", "Form a hypothesis about the cause", "Test the hypothesis (print, debugger, smaller input)", "Make one change", "Re-run the failing case and the tests"],
          hints: ["You can't fix what you can't make happen.", "Change one thing at a time so you know what fixed it."],
          explanation: "Reproduce, hypothesise, test, change one thing, re-run. Skipping straight to changes tends to create new bugs.",
        },
      ] },
    ],
  },

  /* ---------------- Discrete Mathematics ---------------- */
  {
    id: "dm-sets", subjectId: "discrete-math", moduleId: "sets-relations-and-functions", version: 1,
    title: "Sets, relations and functions", minutes: 35,
    summary: "The language of discrete maths: set operations, Cartesian products, relations and their properties, and injective, surjective and bijective functions.",
    concepts: ["set", "subset", "union", "intersection", "Cartesian product", "relation", "function", "injective", "surjective", "bijection"],
    blocks: [
      { type: "text", md: `A **set** is an unordered collection of distinct elements: $A = \\{1, 2, 3\\}$. Write $x \\in A$ for membership and $A \\subseteq B$ when every element of $A$ is in $B$.

| Operation | Meaning | $\\{1,2,3\\}$ with $\\{3,4\\}$ |
|---|---|---|
| Union $A \\cup B$ | in either | $\\{1,2,3,4\\}$ |
| Intersection $A \\cap B$ | in both | $\\{3\\}$ |
| Difference $A \\setminus B$ | in $A$, not $B$ | $\\{1,2\\}$ |

The **Cartesian product** $A \\times B$ is the set of all ordered pairs $(a, b)$, so $|A \\times B| = |A| \\cdot |B|$. The **power set** $\\mathcal{P}(A)$ is the set of all subsets of $A$; it has $2^{|A|}$ elements.

### Relations

A **relation** from $A$ to $B$ is any subset of $A \\times B$. A relation on one set can be **reflexive** (every $a$ relates to itself), **symmetric** ($aRb \\Rightarrow bRa$) and **transitive** ($aRb$ and $bRc \\Rightarrow aRc$). All three together make an **equivalence relation**, such as "has the same remainder mod 3".

### Functions

A **function** $f: A \\to B$ relates each element of $A$ to **exactly one** element of $B$. It is

- **injective** (one-to-one) if different inputs give different outputs,
- **surjective** (onto) if every element of $B$ is hit,
- **bijective** if both, which means it has an inverse.` },
      { type: "exercise", exercise: {
        id: "dm-sets-fill-ops", kind: "fill",
        prompt: "Let A = {1, 2, 3, 4} and B = {3, 4, 5}. Write each answer as numbers separated by commas, in increasing order.",
        template: "A ∩ B = {___}   A \\ B = {___}",
        blanks: [["3, 4", "3,4"], ["1, 2", "1,2"]],
        hints: ["∩ keeps what's in both.", "\\ keeps what's in A but not in B."],
        explanation: "Both sets contain 3 and 4. Removing those from A leaves 1 and 2.",
      } },
      { type: "exercise", exercise: {
        id: "dm-sets-mcq-power", kind: "mcq",
        prompt: "How many elements does the power set of {a, b, c, d} have?",
        options: ["4", "8", "16", "24"], answer: 2,
        hints: ["Each element is either in a subset or not.", "That's two choices per element."],
        explanation: "Each of the 4 elements is independently in or out of a subset: $2^4 = 16$ subsets, including the empty set and the whole set.",
      } },
      { type: "exercise", exercise: {
        id: "dm-sets-multi-rel", kind: "multi",
        prompt: "On the integers, consider the relation a R b if and only if a ≤ b. Which properties does it have?",
        options: ["Reflexive", "Symmetric", "Transitive", "It is an equivalence relation"], answers: [0, 2],
        hints: ["Is a ≤ a always true?", "If 2 ≤ 5, is 5 ≤ 2?"],
        explanation: "≤ is reflexive and transitive but not symmetric, so it isn't an equivalence relation. (It's a *partial order*.)",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dm-sets-cp-func", kind: "match",
          prompt: "Each function maps the integers to the integers. Match it to the best description.",
          pairs: [["f(x) = x + 1", "Bijective"], ["f(x) = 2x", "Injective but not surjective"], ["f(x) = x²", "Neither injective nor surjective"], ["f(x) = ⌊x / 2⌋", "Surjective but not injective"]],
          hints: ["Can two different inputs give the same output?", "Is every integer an output? (Is 3 an output of 2x?)"],
          explanation: "x + 1 has inverse x − 1. 2x never repeats but misses odd numbers. x² repeats (±2 → 4) and misses negatives. ⌊x/2⌋ hits every integer but maps 2 and 3 to the same value.",
        },
        { id: "dm-sets-cp-product", kind: "mcq",
          prompt: "|A| = 3 and |B| = 4. How many different relations are there from A to B?",
          options: ["12", "7", "$2^{12}$", "$3^4$"], answer: 2,
          hints: ["A relation is any subset of A × B.", "How big is A × B, and how many subsets does a set that size have?"],
          explanation: "|A × B| = 12, and a relation is any subset of it, so there are $2^{12} = 4096$ relations.",
        },
      ] },
    ],
  },
  {
    id: "dm-proofs", subjectId: "discrete-math", moduleId: "proof-techniques", version: 1,
    title: "Proof techniques: direct, contradiction and induction", minutes: 40,
    summary: "How to prove things: direct proof, proof by contradiction and contrapositive, and mathematical induction.",
    concepts: ["direct proof", "contrapositive", "proof by contradiction", "mathematical induction", "base case", "inductive step"],
    blocks: [
      { type: "text", md: `A **proof** is a chain of steps, each justified, from what you know to what you claim.

**Direct proof.** Assume the hypothesis and derive the conclusion. *Claim:* if $n$ is odd, $n^2$ is odd. *Proof:* $n = 2k + 1$, so $n^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$, which is odd. ∎

**Contrapositive.** "If $P$ then $Q$" is logically equivalent to "if not $Q$ then not $P$", so proving the second proves the first.

**Contradiction.** Assume the claim is false and derive something impossible. The classic example shows $\\sqrt{2}$ is irrational: suppose $\\sqrt{2} = a/b$ in lowest terms, show both $a$ and $b$ are even, and that contradicts "lowest terms".

### Mathematical induction

To prove $P(n)$ for every $n \\ge n_0$:

1. **Base case:** prove $P(n_0)$.
2. **Inductive step:** assume $P(k)$ for some $k \\ge n_0$ (the *inductive hypothesis*) and prove $P(k+1)$.

Like dominoes: the first falls, and each one knocks over the next.

*Example:* $1 + 2 + \\dots + n = \\frac{n(n+1)}{2}$. Base: $n = 1$ gives $1 = 1$. Step: assuming it for $k$, $1 + \\dots + k + (k+1) = \\frac{k(k+1)}{2} + (k+1) = \\frac{(k+1)(k+2)}{2}$. ∎` },
      { type: "exercise", exercise: {
        id: "dm-proof-mcq-contra", kind: "mcq",
        prompt: "What is the contrapositive of \"If it rains, the ground is wet\"?",
        options: ["If the ground is wet, it rained", "If it doesn't rain, the ground isn't wet", "If the ground isn't wet, it didn't rain", "It rains and the ground is not wet"], answer: 2,
        feedback: { 0: "That's the *converse*. It isn't equivalent: a sprinkler can wet the ground.", 1: "That's the *inverse*, which isn't equivalent either." },
        hints: ["Swap the two parts *and* negate both."],
        explanation: "Contrapositive of P → Q is ¬Q → ¬P. It's always equivalent to the original; the converse and inverse are not.",
      } },
      { type: "exercise", exercise: {
        id: "dm-proof-order-induction", kind: "order",
        prompt: "Put the parts of an induction proof in order.",
        items: ["State the claim P(n) for n ≥ n₀", "Prove the base case P(n₀)", "Assume P(k) for an arbitrary k ≥ n₀", "Use that assumption to prove P(k + 1)", "Conclude P(n) holds for all n ≥ n₀"],
        hints: ["The base case comes before the inductive step.", "The inductive hypothesis is assumed, then used."],
        explanation: "Claim, base case, hypothesis, step, conclusion.",
      } },
      { type: "exercise", exercise: {
        id: "dm-proof-mcq-which", kind: "mcq",
        prompt: "Which technique is the most natural fit for proving \"for every n ≥ 1, 2ⁿ ≥ n + 1\"?",
        options: ["A single example", "Induction on n", "Proof by cases on the sign of n", "Checking n = 1 to 100 by computer"], answer: 1,
        hints: ["The claim is about every natural number from 1 upwards.", "Examples and finite checks never cover infinitely many cases."],
        explanation: "Statements of the form \"for all n ≥ n₀\" are induction's home ground. Examples can disprove a claim but never prove a general one.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dm-proof-cp-step", kind: "fill",
          prompt: "Inductive step for 1 + 3 + 5 + … + (2n − 1) = n². Assuming the sum of the first k odd numbers is k², the next odd number is 2(k + 1) − 1 = 2k + 1. Fill in the blanks.",
          template: "k² + (___) = (___)²",
          blanks: [["2k + 1", "2k+1"], ["k + 1", "k+1"]],
          hints: ["Add the next odd number to both sides of the hypothesis.", "Which square expands to k² + 2k + 1?"],
          explanation: "k² + 2k + 1 = (k + 1)², which is exactly the claim for k + 1.",
        },
        { id: "dm-proof-cp-flaw", kind: "mcq",
          prompt: "A \"proof\" that all horses are the same colour does the inductive step from k to k + 1 by overlapping two groups of k horses. Where does it break?",
          options: ["The base case n = 1 is false", "The step fails from k = 1 to k = 2, because the two groups don't overlap", "Induction can't be used for horses", "The step fails for very large k"], answer: 1,
          hints: ["Try the step with k = 1 concretely: two horses, groups of one.", "Do the two groups share a horse?"],
          explanation: "With two horses, the groups {h₁} and {h₂} share no horse, so nothing links their colours. One broken step breaks the whole chain.",
        },
      ] },
    ],
  },
  {
    id: "dm-counting", subjectId: "discrete-math", moduleId: "combinatorics", version: 1,
    title: "Counting: products, permutations and combinations", minutes: 35,
    summary: "The product and sum rules, permutations, combinations and the pigeonhole principle, the tools for counting without listing.",
    concepts: ["product rule", "sum rule", "permutation", "combination", "factorial", "pigeonhole principle"],
    blocks: [
      { type: "text", md: `**Product rule.** If a task is a sequence of choices with $m$ options then $n$ options, there are $m \\cdot n$ ways. A 4-digit PIN: $10^4 = 10{,}000$.

**Sum rule.** If you do *one of* two tasks with no overlap, add: $m + n$.

**Permutations** count ordered arrangements. Choosing $k$ of $n$ distinct items *in order*:

$$P(n, k) = \\frac{n!}{(n-k)!}$$

**Combinations** count unordered selections:

$$\\binom{n}{k} = \\frac{n!}{k!\\,(n-k)!}$$

Ask yourself: does the order matter? A podium (gold, silver, bronze) from 8 runners is $P(8,3) = 336$; a team of 3 from 8 is $\\binom{8}{3} = 56$, which is $336 / 3!$ because each team can be ordered in $3! = 6$ ways.

**Pigeonhole principle.** If $n + 1$ items go into $n$ boxes, some box holds at least two. Among any 13 people, two share a birth month.` },
      { type: "exercise", exercise: {
        id: "dm-count-mcq-plates", kind: "mcq",
        prompt: "A code is 2 letters (A–Z) followed by 3 digits (0–9). Repeats are allowed. How many codes are there?",
        options: ["26 + 26 + 10 + 10 + 10", "26² × 10³", "26 × 10", "$\\binom{36}{5}$"], answer: 1,
        hints: ["Each position is an independent choice.", "Use the product rule."],
        explanation: "26 × 26 × 10 × 10 × 10 = 676,000.",
      } },
      { type: "exercise", exercise: {
        id: "dm-count-match-order", kind: "match",
        prompt: "Match each question to the right count.",
        pairs: [["Ways to arrange 4 books on a shelf", "4! = 24"], ["Ways to pick 2 of 4 books to lend", "C(4,2) = 6"], ["Ways to give gold and silver to 2 of 4 runners", "P(4,2) = 12"], ["Ways to choose a subset of the 4 books", "2⁴ = 16"]],
        hints: ["Does order matter in each case?", "A subset can have any size."],
        explanation: "Arrangements use factorials, ordered picks use P, unordered picks use C, and arbitrary subsets give 2ⁿ.",
      } },
      { type: "exercise", exercise: {
        id: "dm-count-code-choose", kind: "code", language: "python",
        prompt: "Write `choose(n, k)` returning $\\binom{n}{k}$ as an integer, and 0 when k < 0 or k > n. Don't use `math.comb`.",
        starter: `def choose(n, k):
    pass
`,
        tests: [
          { name: "8 choose 3", expr: "choose(8, 3)", expected: "56" },
          { name: "edges", expr: "[choose(5, 0), choose(5, 5)]", expected: "[1, 1]" },
          { name: "out of range", expr: "[choose(3, 4), choose(3, -1)]", expected: "[0, 0]", hidden: true },
          { name: "big", expr: "choose(52, 5)", expected: "2598960", hidden: true },
        ],
        hints: ["Handle the out-of-range cases first.", "Multiply and divide step by step: C(n, k) = C(n, k−1) × (n − k + 1) / k.", "Use integer division `//`. Each intermediate result is a whole number."],
        solution: `def choose(n, k):
    if k < 0 or k > n:
        return 0
    result = 1
    for i in range(1, k + 1):
        result = result * (n - k + i) // i
    return result
`,
        explanation: "Building the result one factor at a time keeps every intermediate value an exact integer and avoids computing huge factorials.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dm-count-cp-pigeon", kind: "mcq",
          prompt: "A drawer has socks in 4 colours. How many must you take out, without looking, to be certain of a matching pair?",
          options: ["2", "4", "5", "8"], answer: 2,
          hints: ["What's the worst case? How many socks can you take without a match?", "Then add one."],
          explanation: "You could take one of each colour (4 socks) with no pair. The 5th must repeat a colour: pigeonhole with 4 boxes.",
        },
        { id: "dm-count-cp-committee", kind: "fill",
          prompt: "A club has 6 members. Write each answer as a number.",
          template: "Ways to elect a president and a treasurer (different people): ___   Ways to choose a 3-person committee: ___",
          blanks: [["30"], ["20"]],
          hints: ["Two named roles: does order matter?", "A committee has no roles."],
          explanation: "Ordered: 6 × 5 = 30. Unordered: C(6,3) = 6·5·4 / 3! = 20.",
        },
      ] },
    ],
  },
  {
    id: "dm-graphs", subjectId: "discrete-math", moduleId: "graph-theory", version: 1,
    title: "Graphs: vertices, edges, paths and trees", minutes: 35,
    summary: "Graphs model networks of every kind. Learn degree and the handshake lemma, paths and connectivity, trees, and Euler paths.",
    concepts: ["graph", "vertex", "edge", "degree", "handshake lemma", "path", "cycle", "connected", "tree", "Euler path"],
    blocks: [
      { type: "text", md: `A **graph** $G = (V, E)$ has **vertices** (nodes) and **edges** joining pairs of them. Graphs model road maps, social networks, computer networks and dependencies between tasks. Edges may be **directed** (one-way) or **undirected**, and may carry **weights** such as distances.

The **degree** of a vertex is the number of edges touching it. The **handshake lemma** says the degrees add up to twice the number of edges, because each edge has two ends:

$$\\sum_{v \\in V} \\deg(v) = 2|E|$$

so the number of odd-degree vertices is always even.

A **path** is a sequence of vertices joined by edges; a **cycle** is a path that returns to its start without reusing edges. A graph is **connected** if there's a path between every pair of vertices.

A **tree** is a connected graph with no cycles. A tree with $n$ vertices always has exactly $n - 1$ edges, and there is exactly one path between any two of its vertices.

An **Euler path** uses every edge exactly once. A connected graph has one if and only if it has 0 or 2 vertices of odd degree. (This settled Euler's Königsberg bridges puzzle in 1736.)` },
      { type: "exercise", exercise: {
        id: "dm-graph-fill-hand", kind: "fill",
        prompt: "A graph has 5 vertices with degrees 3, 3, 2, 2 and 2.",
        template: "It has ___ edges.",
        blanks: [["6"]],
        hints: ["Add up the degrees.", "Each edge contributes 2 to that total."],
        explanation: "3 + 3 + 2 + 2 + 2 = 12 = 2|E|, so |E| = 6.",
      } },
      { type: "exercise", exercise: {
        id: "dm-graph-mcq-tree", kind: "mcq",
        prompt: "A tree has 10 vertices. How many edges does it have?",
        options: ["9", "10", "11", "It depends on the shape"], answer: 0,
        hints: ["Start with one vertex and add the others one at a time. Each new vertex needs one edge."],
        explanation: "Every tree with n vertices has n − 1 edges, whatever its shape.",
      } },
      { type: "exercise", exercise: {
        id: "dm-graph-mcq-odd", kind: "mcq",
        prompt: "Can a graph have exactly three vertices of odd degree?",
        options: ["Yes", "No", "Only if it's disconnected", "Only if it's directed"], answer: 1,
        hints: ["Think about the handshake lemma: the degree total is even."],
        explanation: "The degrees sum to 2|E|, an even number. An odd count of odd numbers would make the sum odd, so the number of odd-degree vertices is always even.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dm-graph-cp-euler", kind: "mcq",
          prompt: "A connected graph has vertex degrees 2, 4, 3, 3, 2. Does it have an Euler path (every edge used exactly once)?",
          options: ["Yes, starting and ending at the two degree-3 vertices", "Yes, starting anywhere", "No, there are odd-degree vertices", "No, because it would need a cycle"], answer: 0,
          hints: ["Count the odd-degree vertices.", "With exactly two, where must the path start and end?"],
          explanation: "Exactly two odd-degree vertices means an Euler path exists, and it must start at one of them and end at the other.",
        },
        { id: "dm-graph-cp-multi", kind: "multi",
          prompt: "Which statements are true for every tree with at least 2 vertices?",
          options: ["It has no cycles", "Removing any edge disconnects it", "It has at least two vertices of degree 1", "Every vertex has degree at most 2"], answers: [0, 1, 2],
          hints: ["A star (one centre, many leaves) is a tree.", "What happens if you remove an edge and the graph stays connected?"],
          explanation: "Trees are acyclic, minimally connected, and always have at least two leaves. A star's centre can have any degree.",
        },
      ] },
    ],
  },

  /* ---------------- Functional & object-oriented programming ---------------- */
  {
    id: "fp-higher-order", subjectId: "functional-programming", moduleId: "higher-order-functions", version: 1,
    title: "Higher-order functions: map, filter, reduce", minutes: 30,
    summary: "Functions are values: pass them in, return them, and use map, filter and reduce instead of hand-written loops.",
    concepts: ["first-class function", "higher-order function", "lambda", "map", "filter", "reduce", "closure", "composition"],
    blocks: [
      { type: "text", md: `In Python (and most modern languages) **functions are values**: you can store them in variables, pass them as arguments, and return them. A **higher-order function** takes or returns a function.

\`\`\`python
nums = [1, 2, 3, 4]
list(map(lambda x: x * x, nums))        # [1, 4, 9, 16]
list(filter(lambda x: x % 2 == 0, nums)) # [2, 4]
from functools import reduce
reduce(lambda acc, x: acc + x, nums, 0)  # 10
\`\`\`

- **map** applies a function to every item.
- **filter** keeps the items for which a test is true.
- **reduce** folds a list into one value with an accumulator.

A \`lambda\` is a short anonymous function. A function defined inside another can use the outer function's variables even after the outer one returns; that's a **closure**:

\`\`\`python
def make_adder(n):
    return lambda x: x + n
add5 = make_adder(5)
add5(10)   # 15
\`\`\`

In Python, list comprehensions such as \`[x * x for x in nums if x > 1]\` often read better than map and filter, but the ideas are the same.` },
      { type: "exercise", exercise: {
        id: "fp-hof-predict-map", kind: "predict", language: "python",
        prompt: "What does this print?",
        code: `words = ["cat", "horse", "ox"]
print(list(map(len, filter(lambda w: len(w) > 2, words))))`,
        answer: "[3, 5]",
        hints: ["Work from the inside out: what does filter keep?", "Then map `len` over what's left."],
        explanation: "filter keeps \"cat\" and \"horse\" (\"ox\" has length 2); mapping `len` gives [3, 5].",
      } },
      { type: "exercise", exercise: {
        id: "fp-hof-match", kind: "match",
        prompt: "Match each goal to the higher-order function that fits.",
        pairs: [["Double every price", "map"], ["Keep only the overdue tasks", "filter"], ["Add up all the order totals", "reduce"], ["Sort people by age", "sorted with key="]],
        hints: ["One output per input → ?", "Fewer outputs, unchanged → ?", "One output from many → ?"],
        explanation: "map transforms, filter selects, reduce combines, and `sorted(people, key=lambda p: p.age)` takes a function that says what to sort by.",
      } },
      { type: "exercise", exercise: {
        id: "fp-hof-code-compose", kind: "code", language: "python",
        prompt: "Write `compose(f, g)` that returns a new function `h` with `h(x) == f(g(x))`.",
        starter: `def compose(f, g):
    pass
`,
        tests: [
          { name: "add after double", expr: "compose(lambda x: x + 1, lambda x: x * 2)(5)", expected: "11" },
          { name: "order matters", expr: "compose(lambda x: x * 2, lambda x: x + 1)(5)", expected: "12" },
          { name: "with builtins", expr: "compose(len, str)(12345)", expected: "5", hidden: true },
        ],
        hints: ["`compose` must *return a function*, not call anything straight away.", "Define an inner function (or a lambda) that takes `x`.", "Inside it, apply `g` first, then `f`."],
        solution: `def compose(f, g):
    def h(x):
        return f(g(x))
    return h
`,
        explanation: "The inner function is a closure over `f` and `g`. Composition is how functional programs build big behaviour out of small functions.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "fp-hof-cp-closure", kind: "predict", language: "python",
          prompt: "What does this print?",
          code: `def counter():
    count = 0
    def step():
        nonlocal count
        count += 1
        return count
    return step

a = counter()
b = counter()
a(); a()
print(a(), b())`,
          answer: "3 1",
          hints: ["Each call to `counter()` makes a fresh `count`.", "`a` has been called twice before the print."],
          explanation: "`a` and `b` each close over their own `count`. `a` reaches 3 on its third call; `b`'s first call returns 1.",
        },
        { id: "fp-hof-cp-reduce", kind: "fill",
          prompt: "Complete the expression so it returns the largest number in `nums` (assume `nums` isn't empty).",
          template: "reduce(lambda best, x: x if x ___ best else best, nums)",
          blanks: [[">", ">="]],
          hints: ["The accumulator holds the best so far.", "When should the new item replace it?"],
          explanation: "Each step keeps whichever is larger, so the final accumulator is the maximum.",
        },
      ] },
    ],
  },
  {
    id: "oop-classes", subjectId: "oop", moduleId: "classes-and-objects", version: 1,
    title: "Classes and objects", minutes: 35,
    summary: "Bundle data with the behaviour that uses it: classes, instances, attributes, methods, `self` and constructors.",
    concepts: ["class", "object", "instance", "attribute", "method", "self", "constructor", "encapsulation"],
    blocks: [
      { type: "text", md: `A **class** is a blueprint; an **object** (an **instance**) is one thing built from it. The class says what data each object carries (**attributes**) and what it can do (**methods**).

\`\`\`python
class Counter:
    def __init__(self, start=0):     # the constructor
        self.value = start           # an attribute

    def increment(self, by=1):       # a method
        self.value += by
        return self.value

c = Counter(10)
c.increment()      # 11
d = Counter()      # a separate object with its own value
\`\`\`

\`__init__\` runs when an object is created. \`self\` is the object the method was called on: \`c.increment()\` is really \`Counter.increment(c)\`. Each instance has its own attributes, so changing \`c.value\` doesn't affect \`d.value\`.

**Encapsulation** means code outside the class goes through its methods rather than reaching into its data, so the class can protect its own rules (a balance that never goes negative, say). Python doesn't enforce this; by convention a leading underscore, as in \`self._balance\`, says "internal, please don't touch".` },
      { type: "exercise", exercise: {
        id: "oop-cls-mcq-self", kind: "mcq",
        prompt: "In `c.increment(5)`, what is `self` inside `increment`?",
        options: ["The class `Counter`", "The object `c`", "The number 5", "Nothing, because self is optional"], answer: 1,
        hints: ["Method calls pass the object before the dot as the first argument."],
        explanation: "`c.increment(5)` calls `Counter.increment(c, 5)`, so `self` is `c`.",
      } },
      { type: "exercise", exercise: {
        id: "oop-cls-predict-inst", kind: "predict", language: "python",
        prompt: "What does this print?",
        code: `class Box:
    def __init__(self):
        self.items = []
    def add(self, x):
        self.items.append(x)

a = Box()
b = Box()
a.add(1); a.add(2); b.add(3)
print(len(a.items), len(b.items))`,
        answer: "2 1",
        hints: ["`__init__` runs once per object, giving each one its own list."],
        explanation: "Each `Box()` gets a fresh `items` list in its constructor, so the two boxes don't share contents.",
      } },
      { type: "exercise", exercise: {
        id: "oop-cls-code-account", kind: "code", language: "python",
        prompt: "Complete the `Account` class. `Account(opening)` starts with that balance. `deposit(amount)` adds to it. `withdraw(amount)` subtracts and returns `True` if there's enough money; otherwise it changes nothing and returns `False`. `balance` is an attribute.",
        starter: `class Account:
    def __init__(self, opening):
        pass

    def deposit(self, amount):
        pass

    def withdraw(self, amount):
        pass
`,
        tests: [
          { name: "deposit", expr: "(lambda a: (a.deposit(50), a.balance)[1])(Account(10))", expected: "60" },
          { name: "withdraw ok", expr: "(lambda a: (a.withdraw(4), a.balance))(Account(10))", expected: "(True, 6)" },
          { name: "overdraw refused", expr: "(lambda a: (a.withdraw(11), a.balance))(Account(10))", expected: "(False, 10)", hidden: true },
          { name: "separate accounts", expr: "(lambda a, b: (a.deposit(5), b.balance)[1])(Account(1), Account(2))", expected: "2", hidden: true },
        ],
        hints: ["Store the opening balance on `self` in the constructor.", "Methods read and update `self.balance`.", "In `withdraw`, check the balance *before* changing it."],
        solution: `class Account:
    def __init__(self, opening):
        self.balance = opening

    def deposit(self, amount):
        self.balance += amount

    def withdraw(self, amount):
        if amount > self.balance:
            return False
        self.balance -= amount
        return True
`,
        explanation: "The rule \"never overdraw\" lives inside the class, so every caller gets it for free. That's encapsulation at work.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "oop-cls-cp-terms", kind: "match",
          prompt: "Match each term to its meaning.",
          pairs: [["Class", "A blueprint describing data and behaviour"], ["Instance", "One object made from a class"], ["Method", "A function defined in a class"], ["Constructor", "Runs when a new object is created"]],
          hints: ["`Counter` vs `Counter()`.", "In Python the constructor is `__init__`."],
          explanation: "The class is the blueprint, instances are the things, methods are their behaviour, and the constructor sets each new instance up.",
        },
        { id: "oop-cls-cp-classattr", kind: "predict", language: "python",
          prompt: "What does this print? (Careful: `tags` is defined on the class, not in `__init__`.)",
          code: `class Note:
    tags = []
    def tag(self, t):
        self.tags.append(t)

x = Note(); y = Note()
x.tag("a")
print(y.tags)`,
          answer: "['a']",
          hints: ["Is there one `tags` list per object, or one for the whole class?", "Attribute lookup on an instance falls back to the class."],
          explanation: "`tags` is a single class attribute shared by every instance. Appending through `x` changes the one list that `y` also sees. Create per-object data in `__init__`.",
        },
      ] },
    ],
  },
];

export const foundationWalkthroughs2: Record<string, Walkthrough> = {
  "pf-lists-mcq-index": { approach: ["Write the indexes 0–4 under the five values.", "A slice starts at its first number and stops just before its second."], traps: ["Counting from 1.", "Including the item at the end index."] },
  "pf-lists-predict-alias": { approach: ["Draw one box for the list and arrows from each name.", "Ask whether line 2 creates a new box or a new arrow."], traps: ["Assuming assignment copies a list."], afterwards: "Aliasing is behind many surprising bugs. `copy()` makes a shallow copy when you need independence." },
  "pf-lists-code-count": { approach: ["Keep a counter that starts at zero.", "Visit each number once and decide whether it counts.", "Return the counter after the loop, not inside it."], traps: ["Using >= instead of >.", "Returning from inside the loop on the first item."] },
  "pf-lists-cp-neg": { approach: ["Negative indexes count backwards from -1.", "Slices exclude their end index."], traps: ["Writing -0 or 4 for the last item."] },
  "pf-lists-cp-predict": { approach: ["Write the list down after each line.", "Remember which item pop(0) removes and what it returns."], traps: ["Thinking pop removes the last item when given 0."] },
  "pf-dicts-mcq-missing": { approach: ["Compare square-bracket lookup with the `get` method.", "What is the second argument to `get` for?"], traps: ["Assuming a missing key gives None with square brackets."] },
  "pf-dicts-multi-keys": { approach: ["For each option, ask whether the value could change after being stored.", "Only values that can't change can be keys."], traps: ["Treating tuples like lists. Tuples are immutable."] },
  "pf-dicts-code-count": { approach: ["Normalise each word's case before using it as a key.", "For each word, read its current count (0 if new) and store one more."], traps: ["Splitting on a single space, which creates empty strings.", "Counting before lower-casing."] },
  "pf-dicts-cp-set": { approach: ["List the distinct values in the starting list.", "Decide whether the `add` changes anything."], traps: ["Counting duplicates."] },
  "pf-dicts-cp-choose": { approach: ["For each task, ask: do I need order, lookup by a key, fast membership, or a fixed group?"], traps: ["Using a list for membership checks on big data. It works, but slowly."] },
  "pf-err-match-kinds": { approach: ["Try each line in your head and ask what kind of problem it is: position, key, value or type."], traps: ["Mixing up ValueError (right type, bad value) and TypeError (wrong type)."] },
  "pf-err-mcq-traceback": { approach: ["Picture a traceback: call chain first, then the error.", "Read it bottom-up."] },
  "pf-err-code-safeint": { approach: ["Only the conversion can fail, so wrap just that.", "Decide which exception to catch, then what to return when it happens."], traps: ["Catching every exception with a bare except.", "Checking the string with isdigit, which misses spaces and signs."] },
  "pf-err-cp-predict": { approach: ["Find which line raises, and which handler catches it.", "Remember that a finally block runs before the function actually returns."], traps: ["Printing the return value before the finally output."] },
  "pf-err-cp-order": { approach: ["You can't test a fix until you can make the bug happen.", "Keep changes small so you know what helped."] },
  "dm-sets-fill-ops": { approach: ["List each set's elements side by side.", "Intersection keeps the shared ones; difference removes them from A."], traps: ["Including 5, which is only in B."] },
  "dm-sets-mcq-power": { approach: ["Each element has two options in a subset: in or out.", "Multiply the choices together."], traps: ["Forgetting the empty set or the full set."] },
  "dm-sets-multi-rel": { approach: ["Test each property with small numbers.", "One counterexample is enough to rule a property out."], traps: ["Assuming ≤ is symmetric because = is."] },
  "dm-sets-cp-func": { approach: ["Injective: look for two inputs with the same output.", "Surjective: look for an integer that is never an output."], traps: ["Forgetting the domain is all integers, including negatives."] },
  "dm-sets-cp-product": { approach: ["A relation is a set of pairs, so a subset of A × B.", "Count the pairs, then count the subsets."], traps: ["Counting pairs instead of sets of pairs."] },
  "dm-proof-mcq-contra": { approach: ["The contrapositive swaps the two parts and negates both."], traps: ["Choosing the converse, which only swaps them."] },
  "dm-proof-order-induction": { approach: ["You need a starting domino before the chain reaction.", "The hypothesis is assumed, then used to reach k + 1."] },
  "dm-proof-mcq-which": { approach: ["Notice the \"for every n ≥ 1\" shape of the claim."], traps: ["Thinking many examples amount to a proof."] },
  "dm-proof-cp-step": { approach: ["Add the next odd number to the k² you assumed.", "Recognise a perfect square."], traps: ["Adding 2k − 1 instead of the next odd number."] },
  "dm-proof-cp-flaw": { approach: ["Run the inductive step with the smallest k by hand.", "Check that the argument's key ingredient (the overlap) really exists."] },
  "dm-count-mcq-plates": { approach: ["Count the choices for each of the five positions.", "Independent positions multiply."], traps: ["Adding instead of multiplying.", "Using combinations when order clearly matters."] },
  "dm-count-match-order": { approach: ["For each question ask: how many are chosen, and does the order matter?"], traps: ["Mixing up P (ordered) and C (unordered)."] },
  "dm-count-code-choose": { approach: ["Return 0 for impossible k first.", "Build the answer in a loop, multiplying and dividing as you go so it stays an integer."], traps: ["Using `/`, which gives floats that lose precision for large n.", "Computing full factorials, which grow huge."] },
  "dm-count-cp-pigeon": { approach: ["Imagine being as unlucky as possible.", "How many socks can you hold with no pair?"], traps: ["Answering 2, which is the best case."] },
  "dm-count-cp-committee": { approach: ["Named roles mean order matters.", "A committee is just a set of people."] },
  "dm-graph-fill-hand": { approach: ["Total the degrees, then use the handshake lemma."], traps: ["Forgetting to halve: each edge is counted at both ends."] },
  "dm-graph-mcq-tree": { approach: ["Build a tree one vertex at a time and count the edges you add."] },
  "dm-graph-mcq-odd": { approach: ["What is the parity of the degree total?", "What parity does a sum of three odd numbers have?"] },
  "dm-graph-cp-euler": { approach: ["Count the vertices with odd degree.", "Recall the 0-or-2 rule and where the path must start."] },
  "dm-graph-cp-multi": { approach: ["Test each statement against a path and against a star.", "One counterexample rules a statement out."], traps: ["Thinking trees are always paths."] },
  "fp-hof-predict-map": { approach: ["Evaluate the innermost call first.", "Then apply the outer function to each remaining item."], traps: ["Forgetting that filter keeps items, not their lengths."] },
  "fp-hof-match": { approach: ["Compare how many outputs each goal produces relative to its inputs."] },
  "fp-hof-code-compose": { approach: ["The result must be callable later.", "Make an inner function that applies the two given functions in the right order, then return it."], traps: ["Calling f and g immediately inside compose.", "Applying them in the wrong order."] },
  "fp-hof-cp-closure": { approach: ["Each counter() call creates its own variable.", "Count the calls made on each one before the print."], traps: ["Thinking a and b share one count."] },
  "fp-hof-cp-reduce": { approach: ["The accumulator is the best value so far.", "Decide the comparison that makes x replace it."] },
  "oop-cls-mcq-self": { approach: ["Rewrite the method call as a plain function call on the class."] },
  "oop-cls-predict-inst": { approach: ["Count how many times the constructor runs.", "Track each object's list separately."] },
  "oop-cls-code-account": { approach: ["Decide where the balance lives so every method can reach it.", "Write each method so it reads and updates that one place.", "In withdraw, decide before you change anything."], traps: ["Using a module-level variable shared by all accounts.", "Subtracting first and checking afterwards."] },
  "oop-cls-cp-terms": { approach: ["Think of the difference between the blueprint and a built thing."] },
  "oop-cls-cp-classattr": { approach: ["Where is `tags` created: once on the class, or once per object?", "Follow the attribute lookup from the instance to the class."], traps: ["Assuming every instance gets its own copy of a class attribute."] },
};
