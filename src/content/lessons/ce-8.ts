import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Part eight: the next subjects a CE student meets: automata, Dijkstra, compilers, memory safety, distributed time and complexity. */
export const ceLessons8: Lesson[] = [
  /* ---------------- Theory of computation: finite automata ---------------- */
  {
    id: "toc-dfa", subjectId: "theory-computation", moduleId: "finite-automata", version: 1,
    title: "Finite automata: machines that recognise patterns", minutes: 40,
    summary: "The simplest model of computation: deterministic finite automata, how they accept or reject strings, nondeterministic automata, the regular languages they recognise, and what they can't do.",
    concepts: ["finite automaton", "DFA", "alphabet", "transition function", "accepting state", "NFA", "regular language", "pumping lemma"],
    blocks: [
      { type: "text", md: `In digital logic you built finite state machines out of flip-flops. Theory of computation strips that idea down to a pure mathematical machine, the **finite automaton**, and asks: what can a machine with a fixed, finite memory possibly recognise?

### The DFA

A **deterministic finite automaton** (DFA) reads a string one symbol at a time and ends up saying **accept** or **reject**. It has five parts:

- a finite set of **states** $Q$;
- an **alphabet** $\\Sigma$: the symbols it reads, such as {0, 1};
- a **transition function** $\\delta(q, a)$: from state $q$, reading symbol $a$, go to exactly one next state;
- a **start state** $q_0$;
- a set of **accepting states** $F$.

It starts in $q_0$, follows one transition per symbol, and accepts if it finishes in an accepting state. It has no other memory: only which state it's in.

### Example: binary numbers divisible by 3

Read a binary number from its most significant bit. If the number so far has remainder $r$ when divided by 3, appending bit $b$ makes it $2r + b$, so the new remainder is $(2r + b) \\bmod 3$. Three states, one per remainder, are enough:

| State (remainder) | read 0 | read 1 |
|---|---|---|
| **0** (start, accepting) | 0 | 1 |
| 1 | 2 | 0 |
| 2 | 1 | 2 |

Reading 110 (six): 0 → 1 → 0 → 0. It ends in state 0, so it's accepted. Reading 111 (seven): 0 → 1 → 0 → 1, so it's rejected. However long the number, three states are enough, because the remainder is all that matters.

The set of strings a machine accepts is its **language**.

### Nondeterminism

An **NFA** (nondeterministic finite automaton) may have several transitions for the same symbol, or none, and even ε-transitions that consume nothing. It accepts if **any** possible path ends in an accepting state. NFAs are often far easier to design, but they recognise **exactly the same languages** as DFAs: the **subset construction** turns an NFA with $n$ states into a DFA whose states are sets of NFA states (up to $2^n$ of them).

### Regular languages

A language is **regular** if some finite automaton recognises it. Regular languages are exactly the ones described by **regular expressions**, which is why tools like \`grep\` and every compiler's tokeniser turn patterns into automata behind the scenes.

### What they can't do

A finite automaton can't count without limit. Consider $\\{a^n b^n\\}$: some a's followed by the same number of b's. A DFA with $k$ states that has read more than $k$ a's must have visited some state twice, so it can't tell two different counts apart, and it will get one of them wrong. The **pumping lemma** turns that argument into a proof technique: in any long enough string of a regular language, some middle part can be repeated ("pumped") any number of times and the string stays in the language.

Balanced brackets, palindromes and $a^n b^n$ all need unbounded memory. That takes a stack (context-free grammars and pushdown automata) or a full Turing machine, coming later in this subject.` },
      { type: "exercise", exercise: {
        id: "toc-dfa-fill-run", kind: "fill",
        prompt: "Use the divisible-by-3 DFA: state r reading bit b goes to (2r + b) mod 3. Start in state 0.",
        template: "Reading 1001 visits states 0 → ___ → ___ → ___ → ___, so it's ___.",
        blanks: [["1"], ["2"], ["1"], ["0"], ["accepted", "accept", "Accepted"]],
        hints: ["Apply (2r + b) mod 3 for each bit in turn.", "1001 in binary is 9."],
        explanation: "0 →(1) 1 →(0) 2 →(0) 1 →(1) 0. It ends in the accepting state 0, and indeed 9 is divisible by 3.",
      } },
      { type: "exercise", exercise: {
        id: "toc-dfa-match-parts", kind: "match",
        prompt: "Match each part of a DFA to its role.",
        pairs: [["Alphabet", "The symbols the machine can read"], ["Transition function", "Gives the next state for each state and symbol"], ["Start state", "Where every run begins"], ["Accepting states", "Where a run must end for the string to be accepted"]],
        hints: ["Which part is a set of symbols, not states?"],
        explanation: "The alphabet is the input symbols; δ drives the machine; it starts in q₀ and accepts if it stops in F.",
      } },
      { type: "exercise", exercise: {
        id: "toc-dfa-mcq-regular", kind: "mcq",
        prompt: "Which of these languages over {a, b} is NOT regular?",
        options: ["Strings that end in b", "Strings with an even number of a's", "Strings of the form aⁿbⁿ (n a's then n b's)", "Strings that contain 'abba'"], answer: 2,
        hints: ["Which one needs the machine to remember an unbounded count?"],
        explanation: "Ending in b, parity, and containing a fixed substring each need only finitely many states. Matching n a's with n b's needs an unbounded counter.",
      } },
      { type: "exercise", exercise: {
        id: "toc-dfa-code-run", kind: "code", language: "python",
        prompt: "Write `run_dfa(delta, start, accepting, s)`. `delta` is a dictionary mapping `(state, symbol)` to the next state, `accepting` is a set, and `s` is a string. Return `True` if the DFA accepts `s`. If a transition is missing, reject.",
        starter: `def run_dfa(delta, start, accepting, s):
    pass
`,
        tests: [
          { name: "div by 3: 110", expr: "run_dfa({(r, b): (2 * r + int(b)) % 3 for r in range(3) for b in '01'}, 0, {0}, '110')", expected: "True" },
          { name: "div by 3: 111", expr: "run_dfa({(r, b): (2 * r + int(b)) % 3 for r in range(3) for b in '01'}, 0, {0}, '111')", expected: "False" },
          { name: "empty string", expr: "run_dfa({('q', 'a'): 'q'}, 'q', {'q'}, '')", expected: "True" },
          { name: "missing transition", expr: "run_dfa({('q', 'a'): 'q'}, 'q', {'q'}, 'ab')", expected: "False", hidden: true },
          { name: "ends in b", expr: "run_dfa({('x', 'a'): 'x', ('x', 'b'): 'y', ('y', 'a'): 'x', ('y', 'b'): 'y'}, 'x', {'y'}, 'abab')", expected: "True", hidden: true },
        ],
        hints: ["Keep a variable for the current state, starting at start.", "For each symbol, look up (state, symbol); if it isn't there, return False.", "At the end, check whether the state is in accepting."],
        solution: `def run_dfa(delta, start, accepting, s):
    state = start
    for ch in s:
        if (state, ch) not in delta:
            return False
        state = delta[(state, ch)]
    return state in accepting
`,
        explanation: "A DFA's only memory is its current state: one dictionary lookup per symbol, then a membership test at the end. That's O(n) for a string of length n.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "toc-dfa-cp-nfa", kind: "mcq",
          prompt: "Which statement about NFAs and DFAs is true?",
          options: ["NFAs recognise more languages than DFAs", "Every NFA has an equivalent DFA, though it may need up to 2ⁿ states", "DFAs recognise more languages than NFAs", "NFAs can recognise aⁿbⁿ"], answer: 1,
          hints: ["Think about the subset construction."],
          explanation: "The subset construction builds a DFA whose states are sets of NFA states, so both recognise exactly the regular languages, at a possible exponential cost in states.",
        },
        { id: "toc-dfa-cp-states", kind: "fill",
          prompt: "A DFA accepts binary strings whose value is divisible by 5, reading the most significant bit first.",
          template: "The fewest states it needs is ___. From the state for remainder 3, reading a 1 goes to remainder ___.",
          blanks: [["5", "five"], ["2"]],
          hints: ["One state per possible remainder.", "(2 × 3 + 1) mod 5."],
          explanation: "Remainders 0 to 4 give 5 states. 2 × 3 + 1 = 7, and 7 mod 5 = 2.",
        },
        { id: "toc-dfa-cp-why", kind: "mcq",
          prompt: "Why can't any DFA recognise the balanced-bracket strings, such as (()) and ()()?",
          options: ["Brackets aren't in the alphabet", "It would need to remember an unbounded nesting depth, but it has only finitely many states", "DFAs can't read the same symbol twice", "Balanced brackets are an infinite language, and DFAs only accept finite languages"], answer: 1,
          hints: ["DFAs accept plenty of infinite languages. What exactly would this one need to remember?"],
          explanation: "With k states, after k + 1 opening brackets two depths share a state, and the machine can't close them correctly. Recognising nesting needs a stack.",
        },
      ] },
    ],
  },

  /* ---------------- Algorithms: Dijkstra ---------------- */
  {
    id: "alg-dijkstra", subjectId: "algorithms", moduleId: "graph-algorithms", version: 1,
    title: "Dijkstra's algorithm: shortest paths with weights", minutes: 45,
    summary: "Shortest paths when edges have costs: why breadth-first search isn't enough, edge relaxation, Dijkstra's algorithm with a priority queue, its running time, and why negative weights break it.",
    concepts: ["Dijkstra's algorithm", "weighted graph", "edge relaxation", "priority queue", "shortest-path tree", "negative edge weight"],
    blocks: [
      { type: "text", md: `Breadth-first search finds the path with the **fewest edges**. On a map, though, roads have lengths: two long highways may be worse than five short streets. In a **weighted graph** we want the path with the smallest **total weight**. When no weight is negative, **Dijkstra's algorithm** finds it, and link-state routers run it on their network maps every time something changes.

### Relaxation

Keep a tentative distance \`dist[v]\` for every vertex: 0 for the source, ∞ for everything else. **Relaxing** an edge u → v of weight w asks: is going through u better?

\`\`\`text
if dist[u] + w < dist[v]:
    dist[v] = dist[u] + w
    prev[v] = u
\`\`\`

Every shortest-path algorithm is about relaxing edges in a clever order.

### The algorithm

1. Put the source in a **priority queue** with distance 0.
2. Repeatedly take out the vertex u with the **smallest** tentative distance. Its distance is now final.
3. Relax every edge leaving u, adding improved neighbours to the queue.
4. Stop when the queue is empty.

Why is the smallest one final? Any other route to u would have to leave the finished region through some vertex whose distance is already at least as big, and with no negative edges, the rest of that route can only add more.

### Worked example

Edges (undirected): A–B 4, A–C 1, C–B 2, B–D 1, C–D 5. Source A.

| Step | Take | Distances afterwards (A, B, C, D) |
|---|---|---|
| 1 | A (0) | 0, 4, 1, ∞ |
| 2 | C (1) | 0, **3**, 1, 6 |
| 3 | B (3) | 0, 3, 1, **4** |
| 4 | D (4) | 0, 3, 1, 4 |

B improved from 4 to 3 by going through C, and D from 6 to 4 through B. The \`prev\` pointers (C from A, B from C, D from B) form the **shortest-path tree**: follow them backwards from any vertex to read off its route.

### Running time

With a binary heap as the priority queue, each vertex is taken out once and each edge relaxed once, giving **O((V + E) log V)**. With a plain array instead of a heap it's O(V²), which is actually better for very dense graphs.

In Python, \`heapq\` gives a binary heap. A common simplification is to push a new (distance, vertex) pair every time a distance improves, and skip stale entries when they're popped.

### Negative weights

Dijkstra assumes a finished vertex can't be improved later. A negative edge breaks that: with A → B weight 2, A → C weight 3 and C → B weight −2, Dijkstra finalises B at 2, but A → C → B costs 1. For graphs with negative weights, use **Bellman–Ford**: relax every edge V − 1 times, in O(VE). It also detects negative cycles, where no shortest path exists.` },
      { type: "exercise", exercise: {
        id: "alg-dj-fill-dist", kind: "fill",
        prompt: "Directed edges: S→A 7, S→B 2, B→A 3, A→T 1, B→T 8. Run Dijkstra from S.",
        template: "dist[A] = ___ and dist[T] = ___",
        blanks: [["5"], ["6"]],
        hints: ["B is taken first (2). From B, A can be reached at 2 + 3.", "Then compare T through A with T through B."],
        explanation: "S→B→A costs 5, beating 7. T through A costs 5 + 1 = 6, beating 2 + 8 = 10.",
      } },
      { type: "exercise", exercise: {
        id: "alg-dj-order-final", kind: "order",
        prompt: "In the lesson's worked example (source A), put the vertices in the order Dijkstra finalises them.",
        items: ["A", "C", "B", "D"],
        hints: ["Each step takes the smallest tentative distance."],
        explanation: "A (0), C (1), B (3), D (4): always the closest unfinished vertex.",
      } },
      { type: "exercise", exercise: {
        id: "alg-dj-mcq-bfs", kind: "mcq",
        prompt: "When does plain breadth-first search already give shortest paths?",
        options: ["When the graph is directed", "When every edge has the same weight", "When the graph has no cycles", "Never: you always need Dijkstra"], answer: 1,
        hints: ["What does BFS actually minimise?"],
        explanation: "BFS minimises the number of edges. If every edge costs the same, fewest edges means least total weight.",
      } },
      { type: "exercise", exercise: {
        id: "alg-dj-code", kind: "code", language: "python",
        prompt: "Write `dijkstra(graph, source)`. `graph` maps each vertex to a list of `(neighbour, weight)` pairs (all weights ≥ 0). Return a dictionary of shortest distances for every vertex reachable from `source`. You may use `heapq`.",
        starter: `import heapq

def dijkstra(graph, source):
    pass
`,
        tests: [
          { name: "lesson example", expr: "dijkstra({'A': [('B', 4), ('C', 1)], 'B': [('A', 4), ('C', 2), ('D', 1)], 'C': [('A', 1), ('B', 2), ('D', 5)], 'D': [('B', 1), ('C', 5)]}, 'A')", expected: "{'A': 0, 'C': 1, 'B': 3, 'D': 4}" },
          { name: "unreachable vertex left out", expr: "dijkstra({'S': [('T', 2)], 'T': [], 'X': [('S', 1)]}, 'S')", expected: "{'S': 0, 'T': 2}" },
          { name: "directed exercise", expr: "dijkstra({'S': [('A', 7), ('B', 2)], 'B': [('A', 3), ('T', 8)], 'A': [('T', 1)], 'T': []}, 'S')", expected: "{'S': 0, 'B': 2, 'A': 5, 'T': 6}", hidden: true },
          { name: "zero weights", expr: "dijkstra({1: [(2, 0)], 2: [(3, 0)], 3: []}, 1)", expected: "{1: 0, 2: 0, 3: 0}", hidden: true },
        ],
        hints: ["Start with a heap holding (0, source) and an empty result dictionary.", "Pop the smallest; if that vertex is already in the result, skip it. Otherwise record its distance.", "Push (d + w, neighbour) for each neighbour not yet finished."],
        solution: `import heapq

def dijkstra(graph, source):
    dist = {}
    heap = [(0, source)]
    while heap:
        d, u = heapq.heappop(heap)
        if u in dist:
            continue
        dist[u] = d
        for v, w in graph.get(u, []):
            if v not in dist:
                heapq.heappush(heap, (d + w, v))
    return dist
`,
        explanation: "Each vertex's first pop carries its shortest distance; later, staler entries for it are skipped. Dictionaries compare equal regardless of insertion order, so any correct order passes.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "alg-dj-cp-negative", kind: "fill",
          prompt: "Directed edges: A→B 2, A→C 3, C→B −2. Dijkstra is run from A anyway.",
          template: "Dijkstra reports dist[B] = ___, but the true shortest distance is ___.",
          blanks: [["2"], ["1"]],
          hints: ["Which vertex does Dijkstra take out second, and is it ever revisited?", "Add up A→C→B."],
          explanation: "B (2) is finalised before C (3). The path A→C→B costs 3 − 2 = 1, but B is already finished. Use Bellman–Ford with negative weights.",
        },
        { id: "alg-dj-cp-time", kind: "mcq",
          prompt: "What is Dijkstra's running time with a binary heap?",
          options: ["O(V + E)", "O((V + E) log V)", "O(V × E)", "O(2^V)"], answer: 1,
          hints: ["Each heap operation costs log of the heap's size."],
          explanation: "About V pops and E pushes, each O(log V). O(V + E) is BFS; O(VE) is Bellman–Ford.",
        },
        { id: "alg-dj-cp-relax", kind: "fill",
          prompt: "dist[u] = 10, dist[v] = 15, and an edge u → v has weight 3. The edge is relaxed.",
          template: "dist[v] becomes ___ and prev[v] becomes ___",
          blanks: [["13"], ["u"]],
          hints: ["Is 10 + 3 smaller than 15?"],
          explanation: "10 + 3 = 13 < 15, so dist[v] improves to 13 and v's best route now comes through u.",
        },
      ] },
    ],
  },

  /* ---------------- Compilers: lexical analysis ---------------- */
  {
    id: "comp-lexing", subjectId: "compilers", moduleId: "lexical-analysis", version: 1,
    title: "Compilers and lexical analysis: from characters to tokens", minutes: 40,
    summary: "The stages of a compiler, and the first one in detail: how a lexer groups characters into tokens using regular expressions, maximal munch and keyword tables.",
    concepts: ["compiler", "compiler pipeline", "lexical analysis", "token", "lexeme", "maximal munch", "parse tree"],
    blocks: [
      { type: "text", md: `A **compiler** translates a program in one language (C, Rust) into another, usually machine code. It works as a pipeline, each stage turning one representation into the next:

1. **Lexical analysis** (the lexer or scanner): characters → **tokens**.
2. **Parsing**: tokens → a **parse tree**, or more often a simplified **abstract syntax tree** (AST), following the language's grammar.
3. **Semantic analysis**: check the tree makes sense: names declared, types matching. Builds a symbol table.
4. **Intermediate representation and optimisation**: translate to a simpler, machine-neutral form and improve it: fold constants, remove dead code, keep values in registers.
5. **Code generation**: produce assembly or machine code for the target CPU: pick instructions, allocate registers.

The first stages (the **front end**) depend on the source language; the last (the **back end**) on the target machine. That split is why one compiler family such as GCC or LLVM can compile many languages for many CPUs.

### Tokens

Take this line of C:

\`\`\`text
if (count >= 10) total = total + count;
\`\`\`

To the lexer, it's just characters. It groups them into **tokens**, each with a **kind** and the actual text, the **lexeme**:

| Lexeme | Token kind |
|---|---|
| if | KEYWORD |
| ( | LPAREN |
| count | IDENTIFIER |
| >= | OP |
| 10 | NUMBER |
| ) | RPAREN |
| total | IDENTIFIER |
| = | OP |
| ... | ... |

Whitespace and comments are thrown away here; the parser never sees them.

### Describing tokens

Each token kind is a **regular expression**:

- NUMBER: \`[0-9]+\`
- IDENTIFIER: \`[A-Za-z_][A-Za-z0-9_]*\`
- OP: \`>=\` or \`==\` or \`=\` or \`+\` and so on

Because regular expressions describe regular languages, the whole lexer can be compiled into one finite automaton that scans the input in a single pass, which is what tools like lex and flex generate.

### Two rules that resolve ambiguity

**Maximal munch**: always take the **longest** lexeme that forms a valid token. \`>=\` is one token, not \`>\` then \`=\`; \`count10\` is one identifier, not \`count\` then \`10\`.

**Priority**: when two kinds match the same longest lexeme, the earlier rule wins. \`if\` matches both KEYWORD and IDENTIFIER; keywords are listed first (or, commonly, the lexer reads an identifier and then looks it up in a **keyword table**).

Maximal munch has a famous side effect: in older C++, \`vector<vector<int>>\` failed to compile because \`>>\` was lexed as the shift operator. C++11 added a special rule for it.

### Lexical errors

The lexer reports characters that can't start any token (a stray \`@\` in C) and malformed tokens, such as a string literal that never closes. Grammar errors, such as a missing semicolon, are the parser's job.` },
      { type: "exercise", exercise: {
        id: "comp-lx-order-stages", kind: "order",
        prompt: "Put the stages of a compiler in order.",
        items: ["Lexical analysis", "Parsing", "Semantic analysis", "Optimisation of an intermediate representation", "Code generation"],
        hints: ["Each stage needs the output of the one before: characters, then tokens, then a tree."],
        explanation: "Characters become tokens, tokens become a tree, the tree is checked, translated to an IR and improved, then turned into machine code.",
      } },
      { type: "exercise", exercise: {
        id: "comp-lx-fill-count", kind: "fill",
        prompt: "Lex this C statement, dropping whitespace: x1 = y + 42;",
        template: "There are ___ tokens, and x1 is a single ___ token.",
        blanks: [["6", "six"], ["IDENTIFIER", "identifier", "ID", "id"]],
        hints: ["List them: names, operators, numbers and punctuation.", "Can an identifier contain a digit after its first letter?"],
        explanation: "x1, =, y, +, 42, ; makes 6 tokens. By maximal munch x1 is one identifier.",
      } },
      { type: "exercise", exercise: {
        id: "comp-lx-mcq-munch", kind: "mcq",
        prompt: "How does a maximal-munch lexer split the C text a+++b?",
        options: ["a, +, ++, b", "a, ++, +, b", "a, +, +, +, b", "It's a lexical error"], answer: 1,
        hints: ["At each point, take the longest token that fits."],
        explanation: "After a, the longest operator starting at the first + is ++, then + is left, then b. So it means (a++) + b.",
      } },
      { type: "exercise", exercise: {
        id: "comp-lx-match-stage", kind: "match",
        prompt: "Match each error to the compiler stage that reports it.",
        pairs: [["A stray @ character in C code", "Lexical analysis"], ["A missing closing parenthesis", "Parsing"], ["Using a variable that was never declared", "Semantic analysis"], ["Too few registers, so values spill to memory", "Code generation"]],
        hints: ["Which stage knows about characters, which about grammar, and which about meaning?"],
        explanation: "The lexer sees characters; the parser checks structure; semantic analysis checks names and types; register spilling is a back-end matter (and not an error, just slower code).",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "comp-lx-cp-code", kind: "code", language: "python",
          prompt: "Write `tokenize(src)` for a tiny language. Return a list of `(kind, lexeme)` pairs, skipping spaces. Kinds: `'NUM'` (digits), `'KW'` (the words `if`, `while`, `return`), `'ID'` (a letter or `_`, then letters, digits or `_`), and `'OP'` for operators. The two-character operators `==`, `<=`, `>=` and `!=` take priority (maximal munch); every other operator is a single character from `+-*/=<>()`.",
          starter: `def tokenize(src):
    pass
`,
          tests: [
            { name: "assignment", expr: "tokenize('x1 = y + 42')", expected: "[('ID', 'x1'), ('OP', '='), ('ID', 'y'), ('OP', '+'), ('NUM', '42')]" },
            { name: "keyword and >=", expr: "tokenize('if (n >= 10)')", expected: "[('KW', 'if'), ('OP', '('), ('ID', 'n'), ('OP', '>='), ('NUM', '10'), ('OP', ')')]" },
            { name: "keyword prefix is an identifier", expr: "tokenize('iffy')", expected: "[('ID', 'iffy')]", hidden: true },
            { name: "no spaces", expr: "tokenize('a==b!=c<d')", expected: "[('ID', 'a'), ('OP', '=='), ('ID', 'b'), ('OP', '!='), ('ID', 'c'), ('OP', '<'), ('ID', 'd')]", hidden: true },
            { name: "return", expr: "tokenize('return _t*2')", expected: "[('KW', 'return'), ('ID', '_t'), ('OP', '*'), ('NUM', '2')]", hidden: true },
          ],
          hints: ["Walk an index i through the string; skip spaces.", "For digits or names, keep advancing while the next character still fits, then slice the lexeme out.", "For a name, check it against the keyword set. For operators, check the two-character ones before the single ones."],
          solution: `def tokenize(src):
    keywords = {"if", "while", "return"}
    tokens = []
    i = 0
    while i < len(src):
        c = src[i]
        if c == " ":
            i += 1
        elif c.isdigit():
            j = i
            while j < len(src) and src[j].isdigit():
                j += 1
            tokens.append(("NUM", src[i:j]))
            i = j
        elif c.isalpha() or c == "_":
            j = i
            while j < len(src) and (src[j].isalnum() or src[j] == "_"):
                j += 1
            word = src[i:j]
            tokens.append(("KW" if word in keywords else "ID", word))
            i = j
        elif src[i:i + 2] in ("==", "<=", ">=", "!="):
            tokens.append(("OP", src[i:i + 2]))
            i += 2
        elif c in "+-*/=<>()":
            tokens.append(("OP", c))
            i += 1
        else:
            raise ValueError("unexpected character " + c)
    return tokens
`,
          explanation: "Each branch consumes the longest lexeme its token kind allows, so x1, 42 and >= come out whole. Names are checked against the keyword table afterwards, so iffy stays an identifier.",
        },
        { id: "comp-lx-cp-keyword", kind: "mcq",
          prompt: "The identifier rule matches 'while', and so does the keyword rule. How does a lexer decide?",
          options: ["It always picks IDENTIFIER", "By priority: keywords are checked first, often by looking each identifier up in a keyword table", "It asks the parser", "It reports an error"], answer: 1,
          hints: ["Both rules match the same, longest lexeme."],
          explanation: "When maximal munch ties, rule priority decides, and keywords win. A word like whiles is longer, so it's an identifier.",
        },
        { id: "comp-lx-cp-frontback", kind: "mcq",
          prompt: "Why do compilers like LLVM split into a front end and a back end around an intermediate representation?",
          options: ["It makes lexing faster", "So each source language needs only a front end and each CPU only a back end, instead of one compiler per pair", "Because parsing must run on a different machine", "To stop optimisation"], answer: 1,
          hints: ["Count the compilers needed for M languages and N CPUs, with and without a shared middle."],
          explanation: "M front ends plus N back ends replace M × N separate compilers, and optimisations on the IR help every pair.",
        },
      ] },
    ],
  },

  /* ---------------- Secure programming: memory safety ---------------- */
  {
    id: "sp-memory-safety", subjectId: "secure-programming", moduleId: "memory-safety", version: 1,
    title: "Memory safety: buffer overflows, use-after-free and defences", minutes: 40,
    summary: "Why C and C++ code is the source of so many security holes: stack buffer overflows, out-of-bounds reads, use-after-free, and the layers of defence from safe functions and sanitisers to canaries, ASLR and memory-safe languages.",
    concepts: ["memory safety", "buffer overflow", "out-of-bounds read", "use-after-free", "stack canary", "ASLR", "non-executable memory", "memory-safe language"],
    blocks: [
      { type: "text", md: `C and C++ give you raw pointers and trust you completely: nothing checks that an index is inside an array or that memory is still allocated. When that trust is broken, the result is **undefined behaviour**, and attackers have spent decades turning undefined behaviour into control of the machine. Microsoft and the Chrome team have each reported that about **70%** of their serious security bugs are **memory-safety** bugs.

### Stack buffer overflow

\`\`\`text
void greet(const char *name) {
    char buf[16];
    strcpy(buf, name);        // copies until the NUL, however long
    printf("Hello, %s\\n", buf);
}
\`\`\`

\`buf\` lives in \`greet\`'s stack frame, below the saved **return address**. A name of 40 characters writes far past the 16 bytes, over whatever is above, including the return address. When \`greet\` returns, the CPU jumps wherever the attacker's bytes say. The classic exploit put machine code in the buffer and pointed the return address at it.

Fix: never copy without a size. \`snprintf(buf, sizeof buf, "%s", name)\` truncates safely, and \`fgets\` replaces the infamous \`gets\`, which was removed from the C standard because it can't be used safely.

### Out-of-bounds read

Reading past the end leaks whatever is next in memory. **Heartbleed** (OpenSSL, 2014) trusted a length field sent by the other side and copied that many bytes back. Asking for 64 KB when sending 1 byte leaked memory containing passwords and private keys from a huge share of the web's servers.

### Use-after-free

\`\`\`text
struct session *s = malloc(sizeof *s);
...
free(s);
...
s->is_admin = 0;   // s now points at freed memory
\`\`\`

After \`free\`, the allocator may hand that memory to something else. Writing through the old (**dangling**) pointer corrupts the new owner; if an attacker can arrange what gets allocated there, they choose what the program reads. Freeing twice (**double free**) corrupts the allocator itself. Setting pointers to \`NULL\` after freeing helps; clear ownership rules help more.

### Integer overflow into memory bugs

\`malloc(count * size)\` with large values can wrap around to a small number, giving a tiny buffer that later code fills with a huge amount of data. Check multiplications before allocating (\`calloc\` does this for you).

### Layers of defence

No single fix is enough, so systems stack them:

- **Write safer code**: bounds-checked functions, sizes passed with every buffer, compiler warnings on.
- **Find bugs before attackers do**: **sanitizers** such as AddressSanitizer (\`-fsanitize=address\`) catch overflows and use-after-free at run time in testing; **fuzzing** throws millions of random inputs at a program to trigger them.
- **Make exploitation harder**:
  - A **stack canary** is a random value placed just below the return address and checked before returning. An overflow that reaches the return address has to change it, and the program aborts instead.
  - **Non-executable memory** (NX, also called DEP or W^X): the stack and heap can be written but not executed, so injected code can't run.
  - **ASLR** (address space layout randomisation) puts the stack, heap and libraries at random addresses on each run, so an attacker doesn't know where to jump.
- **Remove the bug class**: **memory-safe languages** check bounds and manage lifetimes for you. Java, Python and Go use garbage collection; **Rust** proves at compile time, through ownership and borrowing, that there are no dangling pointers or data races, with no garbage collector, which is why it's now used in operating-system kernels and firmware.

Mitigations raise the cost of an attack; they don't fix the bug. Attackers chain techniques such as return-oriented programming (reusing existing code) to get past NX, and information leaks to get past ASLR.` },
      { type: "exercise", exercise: {
        id: "sp-ms-fill-overflow", kind: "fill",
        prompt: "char buf[16]; then strcpy(buf, s) where s is a 20-character string.",
        template: "strcpy writes ___ bytes, which is ___ bytes past the end of buf.",
        blanks: [["21"], ["5", "five"]],
        hints: ["strcpy copies the terminating NUL too."],
        explanation: "20 characters plus the NUL is 21 bytes into a 16-byte buffer: 5 bytes overflow into whatever is next on the stack.",
      } },
      { type: "exercise", exercise: {
        id: "sp-ms-match-bugs", kind: "match",
        prompt: "Match each bug to what happens.",
        pairs: [["Stack buffer overflow", "Writing past an array overwrites the saved return address"], ["Out-of-bounds read", "Reading past a buffer leaks neighbouring memory"], ["Use-after-free", "Using a pointer to memory that's been handed back to the allocator"], ["Integer overflow in a size", "A huge requested size wraps round to a tiny allocation"]],
        hints: ["Heartbleed is one of these; a dangling pointer is another."],
        explanation: "Overflows corrupt control data; over-reads leak secrets; use-after-free corrupts reused memory; wrapped sizes create undersized buffers.",
      } },
      { type: "exercise", exercise: {
        id: "sp-ms-match-defence", kind: "match",
        prompt: "Match each defence to what it stops or makes harder.",
        pairs: [["Stack canary", "A return-address overwrite going unnoticed"], ["NX / DEP", "Running code injected into the stack or heap"], ["ASLR", "Knowing the addresses to jump to"], ["AddressSanitizer", "Memory bugs slipping through testing"]],
        hints: ["Three of these work in deployed programs; one is for testing."],
        explanation: "Canaries detect stack smashing, NX blocks injected code, ASLR hides addresses, and sanitizers find bugs during testing.",
      } },
      { type: "exercise", exercise: {
        id: "sp-ms-mcq-heartbleed", kind: "mcq",
        prompt: "What was the root cause of Heartbleed?",
        options: ["A weak encryption algorithm", "The server trusted a length field from the client and copied that many bytes back, reading past the real data", "A stack buffer overflow that ran injected code", "A stolen private key"], answer: 1,
        hints: ["It leaked memory rather than taking over the server."],
        explanation: "The heartbeat reply copied as many bytes as the client claimed to have sent: an out-of-bounds read, leaking up to 64 KB of server memory per request.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "sp-ms-cp-uaf", kind: "mcq",
          prompt: "A program frees a struct, then later writes to it through the old pointer. Why can that be exploitable rather than just a crash?",
          options: ["Freed memory becomes read-only", "The allocator may have reused that memory for another object, which the write then corrupts, possibly with attacker-chosen values", "free() erases the pointer variable", "The write goes to the disk"], answer: 1,
          hints: ["What happens to freed memory at the next malloc?"],
          explanation: "Freed memory is recycled. If an attacker can get their own data allocated there, the stale pointer reads or writes something they control.",
        },
        { id: "sp-ms-cp-layers", kind: "multi",
          prompt: "Which of these remove a memory-safety bug, rather than only making it harder to exploit? Choose all that apply.",
          options: ["Replacing strcpy with a size-checked copy", "Rewriting the component in a memory-safe language", "Turning on ASLR", "Adding stack canaries", "Marking the stack non-executable"],
          answers: [0, 1],
          hints: ["Mitigations leave the bug in place."],
          explanation: "Bounds-checked code and memory-safe languages stop the bad access happening. ASLR, canaries and NX raise the bar for an attacker but the bug is still there.",
        },
        { id: "sp-ms-cp-malloc", kind: "fill",
          prompt: "On a 32-bit system, size_t is 32 bits. A program calls malloc(count * 16) with count = 268,435,457 (2²⁸ + 1).",
          template: "count × 16 wraps round to ___ bytes.",
          blanks: [["16"]],
          hints: ["(2²⁸ + 1) × 16 = 2³² + 16, and 32-bit arithmetic keeps only the remainder mod 2³²."],
          explanation: "2³² + 16 mod 2³² = 16. The program gets a 16-byte buffer and then writes over 4 GB into it. calloc(count, 16) checks for this.",
        },
      ] },
    ],
  },

  /* ---------------- Distributed systems: time and ordering ---------------- */
  {
    id: "dist-clocks", subjectId: "distributed-systems", moduleId: "time-ordering-and-consistency", version: 1,
    title: "Time and ordering: clock drift, Lamport clocks and vector clocks", minutes: 40,
    summary: "Why computers can't agree on the time, and how distributed systems order events without it: physical clock synchronisation, the happened-before relation, Lamport clocks, vector clocks, and consistency.",
    concepts: ["clock drift", "NTP", "happened-before", "Lamport clock", "vector clock", "concurrent events", "eventual consistency"],
    blocks: [
      { type: "text", md: `On one computer, "which happened first?" is easy: there's one clock. In a distributed system, every machine has its own clock, messages take unpredictable time, and there's no global "now".

### Physical clocks drift

A computer's clock is a quartz crystal, and no two run at exactly the same speed. A typical drift of 50 parts per million is about **4 seconds a day**. Machines correct themselves with **NTP** (Network Time Protocol), asking time servers and allowing for the network delay. On the internet that keeps clocks within a few milliseconds, but never exactly together, and a clock can even jump backwards when corrected.

So timestamps from different machines can't be trusted to order events closely in time. If server A logs "file deleted" at 10:00:00.004 and server B logs "file read" at 10:00:00.002, the read may still have happened after the delete.

### Happened-before

Leslie Lamport (1978) pointed out that what usually matters is **causality**, not clock time. Define **happened-before** (→):

1. If a and b happen in the same process and a comes first, a → b.
2. If a is sending a message and b is receiving that same message, a → b.
3. If a → b and b → c, then a → c.

If neither a → b nor b → a, the events are **concurrent** (a ∥ b): neither could have influenced the other.

### Lamport clocks

Each process keeps a counter L:

- Before each event (including sends), L = L + 1.
- Every message carries the sender's L.
- On receiving a message with timestamp t: L = max(L, t) + 1.

Guarantee: if a → b then L(a) < L(b). The reverse isn't true: L(a) < L(b) doesn't mean a happened before b; they might be concurrent. Lamport clocks still give a consistent **total order** (break ties by process ID), which is enough for things like deciding who got a lock first.

Example with three processes:

| Process | Event | Lamport time |
|---|---|---|
| P1 | a: local | 1 |
| P1 | b: send m1 to P2 | 2 |
| P2 | c: local | 1 |
| P2 | d: receive m1 | max(1, 2) + 1 = 3 |
| P2 | e: send m2 to P3 | 4 |
| P3 | f: local | 1 |
| P3 | g: receive m2 | max(1, 4) + 1 = 5 |

### Vector clocks

To detect concurrency exactly, each process keeps a **vector** with one counter per process:

- On an event, process i increments its own entry V[i].
- Messages carry the whole vector.
- On receive, take the element-wise maximum with the incoming vector, then increment your own entry.

Compare two vectors: V(a) ≤ V(b) in every entry (and different) means a → b. If each is bigger somewhere, a and b are **concurrent**. [2, 1, 0] and [1, 2, 0] are concurrent: a conflict. Distributed databases such as Amazon's Dynamo used vector clocks to notice when two replicas were updated at the same time, so the conflict could be resolved instead of one update silently vanishing.

### Consistency

Ordering matters because data is **replicated** across machines. **Strong consistency** (linearisability) makes the replicas behave like one copy: every read sees the latest write. That needs coordination, which costs latency and fails during network partitions. **Eventual consistency** lets replicas accept writes independently and promises only that, once updates stop, they'll all converge. DNS is eventually consistent; a bank balance usually isn't.` },
      { type: "exercise", exercise: {
        id: "dist-cl-fill-drift", kind: "fill",
        prompt: "A clock drifts by 50 parts per million. A day has 86,400 seconds.",
        template: "It drifts about ___ seconds a day.",
        blanks: [["4.32", "4.3", "4"]],
        hints: ["86,400 × 50 / 1,000,000."],
        explanation: "86,400 × 0.00005 = 4.32 seconds a day: why machines resynchronise regularly.",
      } },
      { type: "exercise", exercise: {
        id: "dist-cl-fill-lamport", kind: "fill",
        prompt: "All Lamport clocks start at 0. P1 does a local event, then sends m to P2. P2 had already done three local events before m arrives. Then P2 sends m′ to P3, which has done nothing yet.",
        template: "P2's receive of m is at time ___, its send of m′ at ___, and P3's receive of m′ at ___.",
        blanks: [["4"], ["5"], ["6"]],
        hints: ["P1's send is at 2. P2 is at 3 when m arrives.", "On receive: max(local, incoming) + 1."],
        explanation: "P2 receives at max(3, 2) + 1 = 4 and sends at 5. P3 receives at max(0, 5) + 1 = 6.",
      } },
      { type: "exercise", exercise: {
        id: "dist-cl-mcq-converse", kind: "mcq",
        prompt: "Event a has Lamport time 3 and event b has Lamport time 7, on different processes. What can you conclude?",
        options: ["a happened before b", "b did not happen before a", "a and b are concurrent", "Nothing at all"], answer: 1,
        hints: ["The guarantee is: if x → y then L(x) < L(y). Apply it the other way round."],
        explanation: "If b → a we'd have L(b) < L(a), which is false, so b didn't happen before a. But a might have happened before b, or they might be concurrent.",
      } },
      { type: "exercise", exercise: {
        id: "dist-cl-match-vectors", kind: "match",
        prompt: "Match each pair of vector timestamps to their relationship.",
        pairs: [["[1, 0, 0] and [2, 1, 0]", "The first happened before the second"], ["[2, 1, 0] and [1, 2, 0]", "Concurrent"], ["[3, 2, 1] and [3, 1, 1]", "The second happened before the first"], ["[2, 2, 2] and [2, 2, 2]", "The same event"]],
        hints: ["Compare entry by entry: is one vector less than or equal everywhere?"],
        explanation: "If one vector is ≤ the other in every entry, it happened before. If each is bigger somewhere, they're concurrent.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dist-cl-cp-why", kind: "mcq",
          prompt: "Two servers log events with their own wall-clock timestamps. Why can't you sort the combined log by timestamp to get the real order?",
          options: ["Timestamps are stored as strings", "The clocks drift and are only synchronised to within milliseconds, so close events can be misordered", "Servers don't have clocks", "Logs are always written backwards"], answer: 1,
          hints: ["How closely does NTP keep machines together?"],
          explanation: "Events closer together than the clock error can appear in the wrong order. Logical clocks order by causality instead.",
        },
        { id: "dist-cl-cp-vector", kind: "fill",
          prompt: "P2's vector clock is [1, 3, 0]. It receives a message stamped [4, 1, 2].",
          template: "After the receive, P2's vector is [___, ___, ___].",
          blanks: [["4"], ["4"], ["2"]],
          hints: ["Take the element-wise maximum, then increment P2's own entry (the second)."],
          explanation: "max gives [4, 3, 2]; P2 then increments its own entry to get [4, 4, 2].",
        },
        { id: "dist-cl-cp-eventual", kind: "mcq",
          prompt: "Which best describes eventual consistency?",
          options: ["Every read always sees the latest write", "Replicas may disagree for a while, but if updates stop they all converge to the same value", "Writes are applied in a strict global order", "Data is never replicated"], answer: 1,
          hints: ["What's promised, and when?"],
          explanation: "Eventual consistency trades immediate agreement for availability and speed; replicas catch up once updates stop.",
        },
      ] },
    ],
  },

  /* ---------------- Computational complexity: P and NP ---------------- */
  {
    id: "cc-p-np", subjectId: "computational-complexity", moduleId: "complexity-classes", version: 1,
    title: "P, NP and NP-completeness", minutes: 45,
    summary: "Which problems are tractable? Decision problems, polynomial versus exponential time, the classes P and NP, reductions, NP-complete problems like SAT, and what engineers do when a problem is NP-hard.",
    concepts: ["decision problem", "polynomial time", "class P", "class NP", "polynomial-time reduction", "NP-complete", "NP-hard", "SAT"],
    blocks: [
      { type: "text", md: `Some problems have fast algorithms: sorting, shortest paths, matching. For others, such as the best order to visit 50 cities or the smallest set of test vectors for a chip, every known algorithm takes exponential time. Complexity theory sorts problems into classes to explain the difference.

### Decision problems and polynomial time

To compare problems cleanly, phrase them as **decision problems** with yes/no answers: not "what's the shortest tour?" but "is there a tour of length at most k?"

An algorithm runs in **polynomial time** if its steps are bounded by $n^c$ for some constant $c$, where $n$ is the size of the input. Polynomial counts as "efficient" because exponentials explode:

| n | n² | n³ | 2ⁿ |
|---|---|---|---|
| 10 | 100 | 1,000 | 1,024 |
| 50 | 2,500 | 125,000 | about 10¹⁵ |
| 100 | 10,000 | 1,000,000 | about 10³⁰ |

At a billion steps a second, 2¹⁰⁰ steps takes far longer than the age of the universe.

### P and NP

- **P**: decision problems that can be **solved** in polynomial time. Examples: is this list sorted? Is there a path from s to t? Is n prime?
- **NP**: decision problems where a "yes" answer can be **checked** in polynomial time, given a suggested solution (a **certificate**). Example: is there a route through every city of total length at most k? Hard to find, perhaps, but if someone hands you a route, adding it up is quick.

Every problem in P is in NP (if you can solve it, you can check it by solving it). The great open question, **P vs NP**, is whether the reverse holds: is every problem whose solutions are easy to check also easy to solve? Almost everyone believes not, but nobody has proved it.

### Reductions

A **polynomial-time reduction** from problem A to problem B is a fast way to turn any instance of A into an instance of B with the same answer. Then a fast algorithm for B would give a fast algorithm for A: **B is at least as hard as A**.

Mind the direction. To show your new problem X is hard, reduce a problem **already known to be hard** to X, not the other way round.

### NP-complete and NP-hard

- A problem is **NP-hard** if every problem in NP reduces to it.
- It's **NP-complete** if it's NP-hard **and** in NP itself: the hardest problems in NP.

The first was **SAT** (Boolean satisfiability): given a Boolean formula, is there an assignment of true and false to its variables that makes it true? The Cook–Levin theorem (1971) showed every NP problem reduces to SAT. From SAT, thousands more have been proved NP-complete by reductions: 3-colouring a graph, subset sum, the travelling salesman decision problem, scheduling, and many chip-design problems.

The payoff: if **any** NP-complete problem had a polynomial-time algorithm, **every** problem in NP would, and P would equal NP.

### When your problem is NP-hard

Recognising NP-hardness is useful: it tells you to stop hunting for a perfect fast algorithm. Instead:

- **Approximation**: a guaranteed near-optimal answer. A simple algorithm for vertex cover is always within a factor of 2 of the best.
- **Heuristics**: good answers in practice with no guarantee. Modern **SAT solvers** routinely handle formulas with millions of variables from hardware verification.
- **Special cases**: the general problem may be hard while your inputs are easy. 2-SAT and 2-colouring are in P.
- **Exact but exponential**, for small inputs, with clever pruning.` },
      { type: "exercise", exercise: {
        id: "cc-np-fill-growth", kind: "fill",
        prompt: "An algorithm does 2ⁿ steps at 10⁹ steps per second.",
        template: "For n = 30 it takes about ___ second(s); for n = 40 about ___ seconds.",
        blanks: [["1"], ["1100", "1000", "1099", "1,100", "1,000"]],
        hints: ["2³⁰ ≈ 10⁹.", "Ten more steps of n multiplies the time by 2¹⁰ ≈ 1000."],
        explanation: "2³⁰ ≈ 1.07 × 10⁹, about 1 s. 2⁴⁰ ≈ 1.1 × 10¹², about 1100 s, nearly 20 minutes. Each extra 10 multiplies by about a thousand.",
      } },
      { type: "exercise", exercise: {
        id: "cc-np-match-classes", kind: "match",
        prompt: "Match each class to its definition.",
        pairs: [["P", "Solvable in polynomial time"], ["NP", "A yes-answer can be checked in polynomial time"], ["NP-hard", "Every NP problem reduces to it"], ["NP-complete", "In NP, and every NP problem reduces to it"]],
        hints: ["Two definitions use 'every NP problem reduces to it'. What's the extra condition in one of them?"],
        explanation: "P is solvable fast, NP is checkable fast, NP-hard is at least as hard as all of NP, and NP-complete is NP-hard while also being in NP.",
      } },
      { type: "exercise", exercise: {
        id: "cc-np-mcq-direction", kind: "mcq",
        prompt: "You want to prove that your new scheduling problem X is NP-hard. What do you do?",
        options: ["Reduce X to SAT", "Reduce SAT (or another known NP-hard problem) to X", "Show X can be checked in polynomial time", "Run X on large inputs and show it's slow"], answer: 1,
        hints: ["A reduction from A to B shows B is at least as hard as A."],
        explanation: "Reducing SAT to X shows a fast algorithm for X would solve SAT, so X is at least as hard. Reducing X to SAT only shows X is no harder than SAT.",
      } },
      { type: "exercise", exercise: {
        id: "cc-np-multi-np", kind: "multi",
        prompt: "Which of these decision problems are in NP? Choose all that apply.",
        options: ["Is this list sorted?", "Does this Boolean formula have a satisfying assignment?", "Can this graph's vertices be coloured with 3 colours so no edge joins two of the same colour?", "Is there a path from s to t?"],
        answers: [0, 1, 2, 3],
        hints: ["P is inside NP.", "For each, could a yes-answer be checked quickly given a suggested solution?"],
        explanation: "All four. Sortedness and reachability are in P, and P is inside NP. A satisfying assignment and a colouring can each be checked in polynomial time.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "cc-np-cp-sat", kind: "fill",
          prompt: "The formula is (x ∨ y) ∧ (¬x ∨ y) ∧ (x ∨ ¬y). Give a satisfying assignment, using 1 for true and 0 for false.",
          template: "x = ___, y = ___",
          blanks: [["1", "true", "True"], ["1", "true", "True"]],
          hints: ["Try each of the four assignments, or reason clause by clause.", "The second and third clauses together rule out x and y being different."],
          explanation: "x = y = 1 makes every clause true. x = y = 0 fails the first clause, and the mixed ones each fail a clause. Checking a suggested answer is quick, which is why SAT is in NP.",
        },
        { id: "cc-np-cp-consequence", kind: "mcq",
          prompt: "Someone publishes a correct polynomial-time algorithm for one NP-complete problem. What follows?",
          options: ["Only that problem becomes easy", "Every problem in NP has a polynomial-time algorithm: P = NP", "NP-complete problems become undecidable", "Nothing, because NP-complete problems are unrelated"], answer: 1,
          hints: ["Every NP problem reduces to an NP-complete one."],
          explanation: "Reduce any NP problem to the NP-complete one, then solve it fast. That would make P = NP, one of the biggest results in computer science.",
        },
        { id: "cc-np-cp-cope", kind: "multi",
          prompt: "Your chip-placement problem is NP-hard. Which are reasonable responses? Choose all that apply.",
          options: ["Use an approximation algorithm with a guaranteed bound", "Use a good heuristic or solver that works well on real inputs", "Check whether your real inputs fall into an easy special case", "Keep searching for an exact polynomial-time algorithm for the general case", "Use exact search with pruning when inputs are small"],
          answers: [0, 1, 2, 4],
          hints: ["Which option would amount to proving P = NP?"],
          explanation: "Approximations, heuristics, special cases and exact search on small inputs are standard practice. Finding an exact polynomial algorithm for the general case would prove P = NP.",
        },
      ] },
    ],
  },
];

export const ceWalkthroughs8: Record<string, Walkthrough> = {
  /* Finite automata */
  "toc-dfa-fill-run": { approach: ["Start at state 0.", "For each bit, compute (2 × state + bit) mod 3.", "Check whether the final state is accepting."] },
  "toc-dfa-match-parts": { approach: ["Separate the input symbols from the states, then think about where a run starts and when it succeeds."] },
  "toc-dfa-mcq-regular": { approach: ["For each language, ask what the machine must remember. Is it a bounded amount?"] },
  "toc-dfa-code-run": { approach: ["Track the current state.", "Look up each (state, symbol) pair, rejecting if it's missing.", "Test membership in the accepting set at the end."], traps: ["Forgetting that the empty string is accepted when the start state accepts."] },
  "toc-dfa-cp-nfa": { approach: ["Recall what the subset construction builds and what it costs."] },
  "toc-dfa-cp-states": { approach: ["Count the possible remainders.", "Apply the 2r + b rule, then reduce mod 5."] },
  "toc-dfa-cp-why": { approach: ["Imagine k + 1 opening brackets read by a machine with k states."] },

  /* Dijkstra */
  "alg-dj-fill-dist": { approach: ["Take the closest unfinished vertex each step.", "Relax its outgoing edges and update tentative distances."] },
  "alg-dj-order-final": { approach: ["Replay the worked example and note which vertex each step takes."] },
  "alg-dj-mcq-bfs": { approach: ["Think about what BFS counts, and when that matches total weight."] },
  "alg-dj-code": { approach: ["Use a heap of (distance, vertex) pairs.", "On each pop, skip finished vertices; otherwise record the distance.", "Push each unfinished neighbour with the new total."], traps: ["Recording a distance when pushing instead of when popping.", "Forgetting vertices with no outgoing edges."] },
  "alg-dj-cp-negative": { approach: ["Simulate Dijkstra and note when B is finalised.", "Then compute the cost of the path through C."] },
  "alg-dj-cp-time": { approach: ["Count heap operations and the cost of each."] },
  "alg-dj-cp-relax": { approach: ["Compare dist[u] + w with dist[v]."] },

  /* Lexing */
  "comp-lx-order-stages": { approach: ["Follow the representation: characters, tokens, tree, checked tree, IR, machine code."] },
  "comp-lx-fill-count": { approach: ["Write out each token in turn, skipping spaces.", "Check the identifier rule for x1."] },
  "comp-lx-mcq-munch": { approach: ["Starting after a, take the longest operator you can, then repeat."] },
  "comp-lx-match-stage": { approach: ["Ask what each stage looks at: characters, structure, meaning or machine resources."] },
  "comp-lx-cp-code": { approach: ["Loop with an index.", "Branch on the current character: space, digit, letter or underscore, operator.", "Consume as much as each kind allows, and try two-character operators first.", "Check names against the keyword set."], traps: ["Matching keywords by prefix, so iffy becomes if.", "Splitting >= into two tokens."] },
  "comp-lx-cp-keyword": { approach: ["Both rules match the same length. Think about what decides a tie."] },
  "comp-lx-cp-frontback": { approach: ["Count how many compilers you'd need for M languages and N CPUs with and without the split."] },

  /* Memory safety */
  "sp-ms-fill-overflow": { approach: ["Count the string's characters plus its terminator.", "Subtract the buffer size."] },
  "sp-ms-match-bugs": { approach: ["Decide for each bug whether it writes, reads, uses stale memory or miscalculates a size."] },
  "sp-ms-match-defence": { approach: ["For each defence, think about which step of an attack it blocks."] },
  "sp-ms-mcq-heartbleed": { approach: ["Recall whether Heartbleed leaked data or ran code, and why."] },
  "sp-ms-cp-uaf": { approach: ["Think about what the allocator does with freed memory."] },
  "sp-ms-cp-layers": { approach: ["Ask of each option: after it, could the bad access still happen?"] },
  "sp-ms-cp-malloc": { approach: ["Multiply out (2²⁸ + 1) × 16, then reduce mod 2³²."] },

  /* Clocks */
  "dist-cl-fill-drift": { approach: ["Multiply the seconds in a day by the drift fraction."] },
  "dist-cl-fill-lamport": { approach: ["Number P1's events.", "Apply max(local, incoming) + 1 at each receive, and + 1 at each send."] },
  "dist-cl-mcq-converse": { approach: ["Use the guarantee in its contrapositive form."] },
  "dist-cl-match-vectors": { approach: ["Compare each pair entry by entry."] },
  "dist-cl-cp-why": { approach: ["Compare the time between the events with how far apart the clocks can be."] },
  "dist-cl-cp-vector": { approach: ["Element-wise maximum first, then increment your own entry."] },
  "dist-cl-cp-eventual": { approach: ["Separate what's promised during updates from what's promised after they stop."] },

  /* P and NP */
  "cc-np-fill-growth": { approach: ["Use 2¹⁰ ≈ 1000 to estimate 2³⁰ and 2⁴⁰.", "Divide by the speed."] },
  "cc-np-match-classes": { approach: ["Separate solving from checking, then separate 'hard' from 'hard and in NP'."] },
  "cc-np-mcq-direction": { approach: ["Recall which side of a reduction is shown to be at least as hard."] },
  "cc-np-multi-np": { approach: ["Remember P is inside NP.", "For the rest, ask whether a suggested solution could be checked quickly."] },
  "cc-np-cp-sat": { approach: ["Try the four possible assignments clause by clause."] },
  "cc-np-cp-consequence": { approach: ["Combine 'every NP problem reduces to it' with a fast algorithm for it."] },
  "cc-np-cp-cope": { approach: ["Find the option that would amount to settling P vs NP."] },
};
