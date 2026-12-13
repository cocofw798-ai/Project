import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Systems: data representation, logic beyond gates, the CPU, caches, operating systems, networks and databases. */
export const systemsLessons: Lesson[] = [
  /* ---------------- Computer architecture ---------------- */
  {
    id: "ca-data-representation", subjectId: "computer-architecture", moduleId: "data-representation", version: 1,
    title: "Binary, hexadecimal and two's complement", minutes: 35,
    summary: "How computers write numbers: place value in base 2 and base 16, converting between bases, and storing negative integers with two's complement.",
    concepts: ["binary", "bit", "byte", "hexadecimal", "two's complement", "overflow"],
    blocks: [
      { type: "text", md: `Computers store everything as **bits** (0 or 1); eight bits make a **byte**. Binary is positional, like decimal but in powers of 2:

$$1011_2 = 1\\cdot 8 + 0\\cdot 4 + 1\\cdot 2 + 1\\cdot 1 = 11_{10}$$

**Decimal → binary:** divide by 2 repeatedly and read the remainders from the **last** to the first. For 13: remainders 1, 0, 1, 1, read upwards as 1101.

**Hexadecimal** (base 16) uses digits 0–9 and A–F (A = 10 … F = 15). Each hex digit is exactly 4 bits, so converting is just grouping: \`1101 0110\` = \`D6\`. That's why memory addresses and colours (\`#FF8800\`) are written in hex.

With $n$ bits you can represent $2^n$ different values: unsigned, that's $0$ to $2^n - 1$ (0–255 for a byte).

### Negative numbers: two's complement

To negate a number, **invert every bit and add 1**. In 8 bits:

- $5$ = \`00000101\`
- invert: \`11111010\`; add 1: \`11111011\` = $-5$

The top bit acts as the sign (1 means negative), the range is $-2^{n-1}$ to $2^{n-1} - 1$ (−128…127 in a byte), and ordinary binary addition just works, so the hardware needs no separate subtraction circuit. Results that don't fit **overflow**: in 8 bits, 127 + 1 wraps to −128.` },
      { type: "exercise", exercise: {
        id: "ca-dr-fill-convert", kind: "fill",
        prompt: "Convert each value.",
        template: "110101₂ = ___₁₀    0x2F = ___₁₀    25₁₀ = ___₂",
        blanks: [["53"], ["47"], ["11001"]],
        hints: ["110101 = 32 + 16 + 4 + 1.", "0x2F = 2 × 16 + 15.", "25 = 16 + 8 + 1."],
        explanation: "32+16+4+1 = 53; 2·16 + 15 = 47; 16 + 8 + 1 = 11001₂.",
      } },
      { type: "exercise", exercise: {
        id: "ca-dr-mcq-twos", kind: "mcq",
        prompt: "What is −6 in 8-bit two's complement?",
        options: ["10000110", "11111010", "11111001", "00000110"], answer: 1,
        feedback: { 0: "That's sign-and-magnitude, not two's complement.", 2: "That's only inverting the bits (ones' complement). Add 1 as well." },
        hints: ["6 is 00000110.", "Invert every bit, then add 1."],
        explanation: "Invert 00000110 → 11111001, add 1 → 11111010.",
      } },
      { type: "exercise", exercise: {
        id: "ca-dr-code-bin", kind: "code", language: "python",
        prompt: "Write `to_binary(n)` returning the binary digits of a non-negative integer as a string (`to_binary(6) == '110'`, `to_binary(0) == '0'`). Don't use `bin` or `format`.",
        starter: `def to_binary(n):
    pass
`,
        tests: [
          { name: "six", expr: "to_binary(6)", expected: "'110'" },
          { name: "zero", expr: "to_binary(0)", expected: "'0'" },
          { name: "power of two", expr: "to_binary(64)", expected: "'1000000'", hidden: true },
          { name: "byte", expr: "to_binary(255)", expected: "'11111111'", hidden: true },
        ],
        hints: ["n % 2 is the last binary digit; n // 2 drops it.", "You get the digits last-to-first, so build the string the other way round.", "Treat 0 as a special case."],
        solution: `def to_binary(n):
    if n == 0:
        return "0"
    digits = ""
    while n > 0:
        digits = str(n % 2) + digits
        n //= 2
    return digits
`,
        explanation: "Repeated division by 2 peels off the bits from the least significant end; prepending puts them in the right order.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ca-dr-cp-range", kind: "match",
          prompt: "Match each 8-bit description to its range.",
          pairs: [["Unsigned byte", "0 to 255"], ["Two's complement byte", "−128 to 127"], ["Number of distinct values", "256"], ["127 + 1 in a two's complement byte", "−128 (overflow)"]],
          hints: ["8 bits give 2⁸ patterns.", "Two's complement spends half the patterns on negatives."],
          explanation: "2⁸ = 256 patterns: 0–255 unsigned, or −128…127 in two's complement, where 127 + 1 wraps round to −128.",
        },
        { id: "ca-dr-cp-hex", kind: "fill",
          prompt: "Group the bits into fours to convert to hexadecimal.",
          template: "1010 1111 0011₂ = 0x___",
          blanks: [["AF3", "af3"]],
          hints: ["1010 = 10, 1111 = 15, 0011 = 3.", "Write 10 and 15 as hex letters."],
          explanation: "A = 1010, F = 1111, 3 = 0011, so 0xAF3.",
        },
      ] },
    ],
  },
  {
    id: "ca-fetch-execute", subjectId: "computer-architecture", moduleId: "the-datapath-and-fetch-decode-execute", version: 1,
    title: "Inside the CPU: the fetch–decode–execute cycle", minutes: 30,
    summary: "Registers, the program counter, the ALU and the control unit, and how a CPU runs a program one instruction at a time.",
    concepts: ["CPU", "register", "program counter", "instruction register", "ALU", "control unit", "fetch-decode-execute", "clock"],
    blocks: [
      { type: "text", md: `A program is a list of **machine instructions** stored in memory, alongside its data (the **stored-program** or *von Neumann* idea). The CPU runs it with a few key parts:

- **Registers**: tiny, very fast storage inside the CPU.
- **Program counter (PC)**: the address of the next instruction.
- **Instruction register (IR)**: the instruction currently being worked on.
- **ALU** (arithmetic logic unit): does the adding, comparing and bitwise logic.
- **Control unit**: decodes instructions and sends control signals to everything else.

### The cycle

1. **Fetch**: read the instruction at the address in the PC into the IR, and advance the PC to the next instruction.
2. **Decode**: work out the operation and its operands (which registers, which address).
3. **Execute**: the ALU computes, or memory is read or written, and the result goes into a register or memory.

Then repeat, billions of times per second, paced by the **clock**. A **jump** or **branch** instruction simply writes a new address into the PC, which is how loops and \`if\` statements work at the machine level.

\`\`\`
LOAD  R1, [100]   ; R1 ← memory[100]
ADD   R1, R1, 5   ; R1 ← R1 + 5
STORE R1, [100]   ; memory[100] ← R1
\`\`\`` },
      { type: "exercise", exercise: {
        id: "ca-fde-order", kind: "order",
        prompt: "Put the steps for running one instruction in order.",
        items: ["Copy the instruction at address PC into the IR", "Increment the PC", "Decode the opcode and operands", "Execute the operation in the ALU or memory", "Write the result back to a register"],
        hints: ["Fetch, decode, execute.", "The PC moves on as part of fetch."],
        explanation: "Fetch (including advancing the PC), then decode, execute and write back.",
      } },
      { type: "exercise", exercise: {
        id: "ca-fde-match", kind: "match",
        prompt: "Match each CPU component to its job.",
        pairs: [["Program counter", "Holds the address of the next instruction"], ["ALU", "Performs arithmetic and logic"], ["Control unit", "Decodes instructions and directs the other parts"], ["Registers", "Hold the values being worked on right now"]],
        hints: ["One component is about *where*, one about *computing*, one about *coordinating*, one about *storing*."],
        explanation: "PC = where next, ALU = compute, control unit = coordinate, registers = fast working storage.",
      } },
      { type: "exercise", exercise: {
        id: "ca-fde-mcq-branch", kind: "mcq",
        prompt: "How does a CPU carry out a loop at the machine level?",
        options: ["It copies the loop body many times in memory", "A branch instruction sets the PC back to an earlier address", "The ALU repeats its last operation", "The clock slows down"], answer: 1,
        hints: ["What decides which instruction comes next?"],
        explanation: "Branches and jumps overwrite the PC. A conditional branch back to the top of the loop body repeats it until the condition fails.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ca-fde-cp-trace", kind: "fill",
          prompt: "Memory address 100 holds 7. The three instructions in the lesson (LOAD, ADD 5, STORE) run once.",
          template: "Afterwards R1 = ___ and memory[100] = ___.",
          blanks: [["12"], ["12"]],
          hints: ["LOAD copies 7 into R1.", "ADD changes R1; STORE copies R1 back to memory."],
          explanation: "R1 = 7, then 12, which is stored back: both are 12.",
        },
        { id: "ca-fde-cp-vn", kind: "mcq",
          prompt: "What does the stored-program (von Neumann) idea say?",
          options: ["Programs are wired into the hardware", "Instructions and data are kept in the same memory", "Each instruction has its own CPU", "Data is stored on the network"], answer: 1,
          hints: ["Where does the CPU fetch instructions from?"],
          explanation: "Instructions live in memory just like data, so changing the program means changing memory, not rewiring the machine.",
        },
      ] },
    ],
  },
  {
    id: "ca-caches", subjectId: "computer-architecture", moduleId: "memory-hierarchy-and-caches", version: 1,
    title: "The memory hierarchy and caches", minutes: 35,
    summary: "Why fast memory is small, how caches exploit locality, hits and misses, and average memory access time.",
    concepts: ["memory hierarchy", "cache", "hit", "miss", "temporal locality", "spatial locality", "cache line", "AMAT"],
    blocks: [
      { type: "text", md: `Fast memory is expensive and small; big memory is slow. So computers use a **hierarchy**:

| Level | Typical size | Typical access time |
|---|---|---|
| Registers | under 1 KB | under 1 ns |
| L1 cache | tens of KB | about 1 ns |
| L2 / L3 cache | MBs | about 3–15 ns |
| Main memory (RAM) | GBs | about 60–100 ns |
| SSD | TBs | about 50–100 µs |

A **cache** keeps copies of recently used data close to the CPU. If the data is there, that's a **hit**; if not, it's a **miss**, and the data is fetched from the next level down.

Caches work because programs show **locality**:

- **Temporal locality**: something used now is likely to be used again soon (a loop counter).
- **Spatial locality**: things near it are likely to be used soon (the next array element). So caches fetch whole **cache lines** (often 64 bytes), not single bytes.

### Average memory access time

$$\\text{AMAT} = \\text{hit time} + \\text{miss rate} \\times \\text{miss penalty}$$

With a 1 ns hit time, a 5% miss rate and a 100 ns penalty: AMAT = 1 + 0.05 × 100 = 6 ns. Halving the miss rate saves more than shaving the hit time.

This is why looping over a 2D array **row by row** (in a row-major language) is much faster than column by column: the row-by-row order touches memory sequentially.` },
      { type: "exercise", exercise: {
        id: "ca-cache-fill-amat", kind: "fill",
        prompt: "A cache has a 2 ns hit time, a 10% miss rate and an 80 ns miss penalty.",
        template: "AMAT = ___ ns",
        blanks: [["10", "10.0"]],
        hints: ["AMAT = hit time + miss rate × miss penalty.", "10% = 0.1."],
        explanation: "2 + 0.1 × 80 = 2 + 8 = 10 ns.",
      } },
      { type: "exercise", exercise: {
        id: "ca-cache-match-local", kind: "match",
        prompt: "Match each example to the kind of locality it shows.",
        pairs: [["Summing an array element by element", "Spatial locality"], ["A loop counter read on every iteration", "Temporal locality"], ["Calling the same small function in a loop", "Temporal locality (the same instructions again)"]],
        hints: ["Same item again → temporal. Nearby item next → spatial."],
        explanation: "Neighbouring array elements share cache lines (spatial); re-used variables and instructions stay cached (temporal).",
      } },
      { type: "exercise", exercise: {
        id: "ca-cache-mcq-loop", kind: "mcq",
        prompt: "In a row-major language, a 4000 × 4000 matrix is summed once by rows and once by columns. Why is the column order much slower?",
        options: ["It does more additions", "Consecutive accesses are far apart in memory, so most of them miss the cache", "Columns are stored on disk", "The CPU can't add columns"], answer: 1,
        hints: ["Row-major means each row is stored contiguously.", "How far apart in memory are two consecutive elements of a column?"],
        explanation: "Going down a column jumps a whole row (4000 elements) each step, so nearly every access is a new cache line and a miss. Rows use every byte of each line fetched.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ca-cache-cp-improve", kind: "mcq",
          prompt: "Hit time 1 ns, miss penalty 100 ns, miss rate 4%. Which change gives the lower AMAT?",
          options: ["Cut the hit time to 0.5 ns", "Cut the miss rate to 2%", "Both give the same AMAT", "Neither changes AMAT"], answer: 1,
          hints: ["Today's AMAT is 1 + 0.04 × 100 = 5 ns.", "Compute both options."],
          explanation: "Faster hits: 0.5 + 4 = 4.5 ns. Fewer misses: 1 + 2 = 3 ns. Misses dominate when the penalty is large.",
        },
        { id: "ca-cache-cp-order", kind: "order",
          prompt: "Order these from fastest to slowest to access.",
          items: ["Register", "L1 cache", "L3 cache", "Main memory (RAM)", "SSD"],
          hints: ["The closer to the ALU, the faster."],
          explanation: "Each level down is roughly an order of magnitude slower (or more) and much larger.",
        },
      ] },
    ],
  },

  /* ---------------- Digital logic ---------------- */
  {
    id: "dl-combinational", subjectId: "digital-logic", moduleId: "combinational-circuits", version: 1,
    title: "Adders and multiplexers", minutes: 35,
    summary: "Combinational circuits whose outputs depend only on their current inputs: half adders, full adders, ripple-carry adders and multiplexers.",
    concepts: ["combinational circuit", "half adder", "full adder", "carry", "ripple-carry adder", "multiplexer", "decoder"],
    blocks: [
      { type: "text", md: `In a **combinational circuit** the outputs depend only on the inputs at that moment; it has no memory.

### Adding bits

A **half adder** adds two bits A and B:

| A | B | Sum | Carry |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 0 | 1 | 1 | 0 |
| 1 | 0 | 1 | 0 |
| 1 | 1 | 0 | 1 |

so **Sum = A XOR B** and **Carry = A AND B**.

A **full adder** also takes a carry-in $C_{in}$ from the column to its right: Sum = A ⊕ B ⊕ $C_{in}$, and $C_{out}$ = 1 when at least two of the three inputs are 1 (the *majority* function).

Chain $n$ full adders, each passing its carry to the next, and you have an $n$-bit **ripple-carry adder**. It's simple, but the carry may have to ripple through all $n$ stages, so its delay grows with $n$. Faster adders (carry-lookahead) compute the carries in parallel.

### Choosing between signals

A **multiplexer** (mux) has data inputs, select inputs and one output: the select bits choose which input goes through. A 2-to-1 mux computes $Y = \\overline{S}\\cdot D_0 + S \\cdot D_1$. A $2^k$-to-1 mux needs $k$ select bits. A **decoder** does the reverse job: $k$ inputs switch on exactly one of $2^k$ outputs.` },
      { type: "exercise", exercise: {
        id: "dl-comb-match-ha", kind: "match",
        prompt: "Match each half-adder output to its gate.",
        pairs: [["Sum", "XOR"], ["Carry", "AND"]],
        hints: ["Look at the truth table: when is Sum 1? When is Carry 1?"],
        explanation: "Sum is 1 when exactly one input is 1 (XOR); Carry only when both are (AND).",
      } },
      { type: "exercise", exercise: {
        id: "dl-comb-fill-fa", kind: "fill",
        prompt: "A full adder gets A = 1, B = 1, Cin = 1.",
        template: "Sum = ___, Cout = ___",
        blanks: [["1"], ["1"]],
        hints: ["1 + 1 + 1 = 3 in decimal.", "Write 3 in binary: the low bit is Sum, the high bit is Cout."],
        explanation: "3 = 11₂, so Sum = 1 and Cout = 1.",
      } },
      { type: "exercise", exercise: {
        id: "dl-comb-mcq-mux", kind: "mcq",
        prompt: "How many select lines does an 8-to-1 multiplexer need?",
        options: ["1", "3", "8", "256"], answer: 1,
        hints: ["Each select line doubles the number of inputs you can choose between."],
        explanation: "2³ = 8, so 3 select bits pick one of the 8 inputs.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dl-comb-cp-add", kind: "fill",
          prompt: "A 4-bit ripple-carry adder adds 0110 (6) and 0111 (7).",
          template: "The 4-bit result is ___ and the final carry out is ___.",
          blanks: [["1101"], ["0"]],
          hints: ["6 + 7 = 13.", "Does 13 fit in 4 bits?"],
          explanation: "13 = 1101₂, which fits in 4 bits, so there's no carry out of the top stage.",
        },
        { id: "dl-comb-cp-mux", kind: "mcq",
          prompt: "A 2-to-1 mux has D0 = 0, D1 = 1 and select S. What is the output Y as a function of S?",
          options: ["Y = 0", "Y = 1", "Y = S", "Y = NOT S"], answer: 2,
          hints: ["When S = 0 the mux passes D0; when S = 1 it passes D1."],
          explanation: "S = 0 → D0 = 0; S = 1 → D1 = 1. The output equals S.",
        },
      ] },
    ],
  },
  {
    id: "dl-sequential", subjectId: "digital-logic", moduleId: "sequential-circuits", version: 1,
    title: "Latches, flip-flops and registers", minutes: 35,
    summary: "Circuits that remember: the SR latch, the D flip-flop, clocks and edges, registers and counters.",
    concepts: ["sequential circuit", "state", "SR latch", "D flip-flop", "clock", "rising edge", "register", "counter"],
    blocks: [
      { type: "text", md: `A **sequential circuit**'s outputs depend on its inputs **and** its stored **state**: it has memory. Memory comes from **feedback**, where outputs are wired back into inputs.

### SR latch

Two cross-coupled NOR gates give a 1-bit memory with inputs **S** (set) and **R** (reset):

| S | R | Q (next) |
|---|---|---|
| 0 | 0 | unchanged (hold) |
| 1 | 0 | 1 (set) |
| 0 | 1 | 0 (reset) |
| 1 | 1 | not allowed |

### D flip-flop

A **D flip-flop** stores its data input **D** only at the **clock edge**, typically the **rising edge** (the moment the clock goes from 0 to 1). Between edges, Q holds still whatever D does. This edge-triggering lets a whole circuit update in lockstep: every flip-flop samples its input at the same instant.

### Registers and counters

- A **register** is $n$ D flip-flops sharing a clock, storing an $n$-bit word.
- A **counter** feeds a register's output through an adder (+1) back into its input: one step per clock tick.
- The clock period must be longer than the slowest path through the logic between flip-flops, which is what limits a chip's clock speed.` },
      { type: "exercise", exercise: {
        id: "dl-seq-mcq-diff", kind: "mcq",
        prompt: "What makes a circuit sequential rather than combinational?",
        options: ["It uses more gates", "Its outputs depend on stored state as well as current inputs", "It has a multiplexer", "It runs faster"], answer: 1,
        hints: ["Can the same inputs give different outputs at different times?"],
        explanation: "Sequential circuits remember. Feedback stores state, so outputs depend on history as well as the current inputs.",
      } },
      { type: "exercise", exercise: {
        id: "dl-seq-fill-sr", kind: "fill",
        prompt: "An SR latch starts with Q = 0. Apply, in order: S=1,R=0, then S=0,R=0, then S=0,R=1, then S=0,R=0.",
        template: "Q after each step: ___, ___, ___, ___",
        blanks: [["1"], ["1"], ["0"], ["0"]],
        hints: ["S=1 sets Q to 1.", "S=0,R=0 holds the current value."],
        explanation: "Set → 1, hold → 1, reset → 0, hold → 0.",
      } },
      { type: "exercise", exercise: {
        id: "dl-seq-mcq-edge", kind: "mcq",
        prompt: "A rising-edge D flip-flop has Q = 0. D goes to 1 halfway through a clock period while the clock is high, then back to 0 before the next rising edge. What is Q after the next rising edge?",
        options: ["0", "1", "It toggles", "It's undefined"], answer: 0,
        hints: ["The flip-flop only looks at D at the instant of a rising edge.", "What is D at that instant?"],
        explanation: "D was 0 again by the time of the next rising edge, so Q stays 0. Changes between edges are ignored.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dl-seq-cp-counter", kind: "fill",
          prompt: "A 3-bit counter starts at 000 and adds 1 on every rising clock edge, wrapping round after 111.",
          template: "After 5 edges it reads ___; after 9 edges it reads ___.",
          blanks: [["101"], ["001"]],
          hints: ["Count in binary: 000, 001, 010, …", "3 bits have 8 values, so after 8 edges it's back to 000."],
          explanation: "5 = 101. Nine edges is 9 mod 8 = 1, so 001.",
        },
        { id: "dl-seq-cp-match", kind: "match",
          prompt: "Match each building block to its description.",
          pairs: [["SR latch", "Set/reset memory built from cross-coupled gates"], ["D flip-flop", "Captures D at a clock edge"], ["Register", "Several flip-flops storing a word together"], ["Clock", "The signal that paces every update"]],
          hints: ["Which one is edge-triggered?"],
          explanation: "Latches hold a bit, flip-flops capture on an edge, registers group flip-flops, and the clock synchronises them all.",
        },
      ] },
    ],
  },
  {
    id: "dl-fsm", subjectId: "digital-logic", moduleId: "finite-state-machines", version: 1,
    title: "Finite state machines", minutes: 35,
    summary: "Model behaviour as states and transitions: designing an FSM, state tables, Moore versus Mealy machines, and simulating one in code.",
    concepts: ["finite state machine", "state", "transition", "state table", "Moore machine", "Mealy machine"],
    blocks: [
      { type: "text", md: `A **finite state machine (FSM)** has a finite set of **states**, a start state, and **transitions** that say which state to move to for each input. FSMs describe traffic lights, vending machines, network protocols, text-pattern matchers and game AI. In hardware, the state is held in flip-flops and the transitions are combinational logic.

**Example: a coin-operated turnstile.**

| Current state | Input | Next state |
|---|---|---|
| Locked | coin | Unlocked |
| Locked | push | Locked |
| Unlocked | push | Locked |
| Unlocked | coin | Unlocked |

- In a **Moore machine**, outputs depend only on the current state (the turnstile's light shows green when Unlocked).
- In a **Mealy machine**, outputs depend on the state *and* the input (output "thank you" on a coin input).

**Designing an FSM:** list what the machine must remember, which gives you the states; then for every state and every input, decide the next state. A missing transition is a bug.` },
      { type: "exercise", exercise: {
        id: "dl-fsm-fill-trace", kind: "fill",
        prompt: "Start the turnstile in Locked and apply: push, coin, coin, push, push.",
        template: "Final state: ___",
        blanks: [["Locked", "locked"]],
        hints: ["Trace one input at a time using the table."],
        explanation: "Locked → Locked → Unlocked → Unlocked → Locked → Locked.",
      } },
      { type: "exercise", exercise: {
        id: "dl-fsm-match-mm", kind: "match",
        prompt: "Match each machine to how it produces outputs.",
        pairs: [["Moore machine", "Outputs depend only on the current state"], ["Mealy machine", "Outputs depend on the state and the current input"]],
        hints: ["Moore: the light shows the state."],
        explanation: "Moore outputs are attached to states; Mealy outputs are attached to transitions.",
      } },
      { type: "exercise", exercise: {
        id: "dl-fsm-code-turnstile", kind: "code", language: "python",
        prompt: "Write `turnstile(events)` that runs the turnstile FSM from `\"locked\"` over a list of events (`\"coin\"` or `\"push\"`) and returns the final state, `\"locked\"` or `\"unlocked\"`.",
        starter: `def turnstile(events):
    pass
`,
        tests: [
          { name: "coin then push", expr: "turnstile(['coin', 'push'])", expected: "'locked'" },
          { name: "coin", expr: "turnstile(['coin'])", expected: "'unlocked'" },
          { name: "no events", expr: "turnstile([])", expected: "'locked'", hidden: true },
          { name: "pushes while locked", expr: "turnstile(['push', 'push', 'coin', 'coin'])", expected: "'unlocked'", hidden: true },
        ],
        hints: ["Keep the current state in a variable that starts as \"locked\".", "A dictionary keyed by (state, event) is a neat transition table.", "Process the events in order."],
        solution: `def turnstile(events):
    table = {
        ("locked", "coin"): "unlocked",
        ("locked", "push"): "locked",
        ("unlocked", "push"): "locked",
        ("unlocked", "coin"): "unlocked",
    }
    state = "locked"
    for e in events:
        state = table[(state, e)]
    return state
`,
        explanation: "Writing the transition table as data keeps the logic in one place. It's the software version of the state table.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dl-fsm-cp-states", kind: "mcq",
          prompt: "An FSM reads bits one at a time and must say whether the number of 1s seen so far is even. What's the minimum number of states?",
          options: ["1", "2", "3", "One per bit read"], answer: 1,
          hints: ["What does the machine actually need to remember?"],
          explanation: "Only the parity matters: two states, Even and Odd, with a 1 switching between them and a 0 staying put.",
        },
        { id: "dl-fsm-cp-light", kind: "order",
          prompt: "A UK traffic light cycles through four states. Put them in order starting from Red.",
          items: ["Red", "Red and amber", "Green", "Amber"],
          hints: ["Before green, red and amber show together."],
          explanation: "Red → Red+Amber → Green → Amber → Red: a four-state Moore machine on a timer.",
        },
      ] },
    ],
  },

  /* ---------------- Operating systems ---------------- */
  {
    id: "os-processes", subjectId: "operating-systems", moduleId: "processes-and-threads", version: 1,
    title: "Processes and threads", minutes: 35,
    summary: "What a process is, the states it moves through, context switches, and how threads share a process's memory.",
    concepts: ["process", "thread", "process state", "context switch", "address space", "system call", "race condition"],
    blocks: [
      { type: "text", md: `A **process** is a running program: its code, its own **address space** (memory), open files, registers and program counter. The operating system (OS) gives each process the illusion of having the machine to itself and keeps processes **isolated**, so one can't read or trash another's memory.

### Process states

- **New** → **Ready** (waiting for a CPU) → **Running**
- Running → **Blocked/Waiting** when it needs I/O (disk, network, keyboard), then back to Ready when the I/O completes
- Running → Ready when its time slice ends (it's **preempted**)
- Running → **Terminated** when it exits

Switching the CPU from one process to another is a **context switch**: save the running process's registers and PC, then load the next one's. It's pure overhead, so schedulers try not to do it too often.

Processes ask the OS for services (open a file, create a process) through **system calls**, which switch the CPU into privileged *kernel mode*.

### Threads

A **thread** is a separate flow of execution *inside* a process. Threads in the same process **share** its memory and files but each has its own registers, PC and stack. Threads are cheaper to create and switch between than processes, and they can work in parallel on several cores.

Shared memory has a price: if two threads update the same variable without coordination, the result can depend on timing. That's a **race condition**, and avoiding it needs locks and other synchronisation tools.` },
      { type: "exercise", exercise: {
        id: "os-proc-mcq-io", kind: "mcq",
        prompt: "A running process asks to read a file from disk. Which state does it move to?",
        options: ["Ready", "Blocked (waiting)", "Terminated", "New"], answer: 1,
        hints: ["Can it make progress before the disk answers?"],
        explanation: "It waits for the I/O in the Blocked state, so the CPU can run something else meanwhile; when the data arrives it becomes Ready.",
      } },
      { type: "exercise", exercise: {
        id: "os-proc-multi-share", kind: "multi",
        prompt: "Which of these do threads of the same process share?",
        options: ["Global variables and the heap", "Open files", "The program counter", "The stack"], answers: [0, 1],
        hints: ["Each thread runs its own sequence of calls."],
        explanation: "Threads share the address space (globals, heap) and open files, but each has its own PC, registers and stack.",
      } },
      { type: "exercise", exercise: {
        id: "os-proc-order-ctx", kind: "order",
        prompt: "Order the steps of a context switch from process A to process B.",
        items: ["A timer interrupt fires while A is running", "The OS saves A's registers and PC", "The scheduler picks B", "The OS restores B's registers and PC", "B continues where it left off"],
        hints: ["Something has to hand control to the OS first."],
        explanation: "Interrupt → save A → choose B → restore B → resume B.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "os-proc-cp-race", kind: "mcq",
          prompt: "Two threads each run `count = count + 1` 1000 times on a shared `count` that starts at 0, with no locking. What can the final value be?",
          options: ["Always 2000", "Always 1000", "Anything from small values up to 2000, depending on timing", "It's always an error"], answer: 2,
          hints: ["`count = count + 1` is read, add, write: three steps.", "What if both threads read the same value before either writes?"],
          explanation: "Interleaved read–add–write steps lose updates. That's a race condition, and the result varies from run to run.",
        },
        { id: "os-proc-cp-match", kind: "match",
          prompt: "Match each term to its meaning.",
          pairs: [["Process", "A running program with its own address space"], ["Thread", "A flow of execution sharing a process's memory"], ["Context switch", "Saving one execution's state and loading another's"], ["System call", "A request from a program to the OS kernel"]],
          hints: ["Which two are units of execution?"],
          explanation: "Processes are isolated programs, threads share memory within one, context switches swap between them, and system calls request OS services.",
        },
      ] },
    ],
  },
  {
    id: "os-scheduling", subjectId: "operating-systems", moduleId: "cpu-scheduling", version: 1,
    title: "CPU scheduling", minutes: 35,
    summary: "Which ready process runs next? First-come first-served, shortest job first and round robin, compared by waiting time and responsiveness.",
    concepts: ["scheduler", "FCFS", "shortest job first", "round robin", "time quantum", "waiting time", "turnaround time", "starvation"],
    blocks: [
      { type: "text", md: `The **scheduler** picks which ready process gets the CPU. Common measures:

- **Waiting time**: time spent in the ready queue.
- **Turnaround time**: from arrival to completion.
- **Response time**: from arrival to first running (matters for interactive programs).

### First-come, first-served (FCFS)

Run jobs in arrival order, each to completion. It's simple, but one long job makes everyone behind it wait (the **convoy effect**). For bursts 24, 3, 3 (all arriving at time 0), the waiting times are 0, 24 and 27, an average of 17.

### Shortest job first (SJF)

Run the shortest burst first. For the same jobs in the order 3, 3, 24 the waits are 0, 3 and 6, an average of **3**. SJF minimises the average waiting time, but it needs burst lengths in advance, and long jobs can **starve** if short ones keep arriving.

### Round robin (RR)

Give each process a fixed **time quantum** (say 10 ms), then preempt it and move it to the back of the queue. It's fair and responsive, which is why interactive systems use variants of it. A tiny quantum means lots of context-switch overhead; a huge one turns it back into FCFS.

Real OS schedulers mix these ideas: priorities, multiple queues, and boosts for interactive tasks.` },
      { type: "exercise", exercise: {
        id: "os-sched-fill-fcfs", kind: "fill",
        prompt: "Three jobs arrive at time 0 in the order P1 (burst 6), P2 (burst 2), P3 (burst 4). Under FCFS:",
        template: "Waiting times: P1 = ___, P2 = ___, P3 = ___",
        blanks: [["0"], ["6"], ["8"]],
        hints: ["Each job waits for the total of the bursts before it."],
        explanation: "P1 starts at once; P2 waits for P1 (6); P3 waits for P1 and P2 (6 + 2 = 8).",
      } },
      { type: "exercise", exercise: {
        id: "os-sched-mcq-sjf", kind: "mcq",
        prompt: "Same jobs (6, 2, 4, all at time 0) under SJF. What is the average waiting time?",
        options: ["2", "8/3 ≈ 2.67", "14/3 ≈ 4.67", "6"], answer: 1,
        hints: ["Order the jobs 2, 4, 6.", "The waits are 0, 2 and 6."],
        explanation: "(0 + 2 + 6) / 3 = 8/3 ≈ 2.67, compared with (0 + 6 + 8) / 3 ≈ 4.67 under FCFS.",
      } },
      { type: "exercise", exercise: {
        id: "os-sched-code-avg", kind: "code", language: "python",
        prompt: "Write `fcfs_waiting(bursts)` returning the average waiting time when jobs with these burst lengths all arrive at time 0 and run first-come, first-served in list order. Return `0` for an empty list.",
        starter: `def fcfs_waiting(bursts):
    pass
`,
        tests: [
          { name: "convoy", expr: "fcfs_waiting([24, 3, 3])", expected: "17" },
          { name: "short first", expr: "fcfs_waiting([3, 3, 24])", expected: "3" },
          { name: "single", expr: "fcfs_waiting([5])", expected: "0", hidden: true },
          { name: "empty", expr: "fcfs_waiting([])", expected: "0", hidden: true },
        ],
        hints: ["Keep a running clock: the time the next job starts.", "Each job's waiting time is the clock value when it starts.", "Average the waits, and guard against an empty list."],
        solution: `def fcfs_waiting(bursts):
    if not bursts:
        return 0
    clock = 0
    total_wait = 0
    for b in bursts:
        total_wait += clock
        clock += b
    return total_wait / len(bursts)
`,
        explanation: "A job's wait is the sum of the bursts before it. Sorting the list first would turn this into SJF.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "os-sched-cp-rr", kind: "mcq",
          prompt: "Round robin with a 4 ms quantum runs P1 (burst 10) and P2 (burst 4), which both arrive at time 0, P1 first. When does P2 finish?",
          options: ["At 4 ms", "At 8 ms", "At 14 ms", "At 10 ms"], answer: 1,
          hints: ["P1 runs 0–4 and is preempted.", "Then P2 runs its whole 4 ms."],
          explanation: "P1 runs 0–4, P2 runs 4–8 and finishes, then P1 runs 8–14.",
        },
        { id: "os-sched-cp-match", kind: "match",
          prompt: "Match each scheduler to its main weakness.",
          pairs: [["FCFS", "Convoy effect: short jobs stuck behind a long one"], ["SJF", "Needs burst lengths in advance; long jobs can starve"], ["Round robin with a tiny quantum", "Too much context-switch overhead"]],
          hints: ["Each policy trades something away."],
          explanation: "FCFS suffers convoys, SJF needs foresight and can starve long jobs, and very small RR quanta waste time switching.",
        },
      ] },
    ],
  },

  /* ---------------- Networks ---------------- */
  {
    id: "net-layers", subjectId: "computer-networks", moduleId: "layered-network-models", version: 1,
    title: "Network layers and encapsulation", minutes: 30,
    summary: "Why networks are built in layers, the TCP/IP model, which protocol lives where, and how each layer wraps the data of the one above.",
    concepts: ["protocol", "layered model", "TCP/IP model", "OSI model", "encapsulation", "header", "packet", "frame"],
    blocks: [
      { type: "text", md: `Networking is split into **layers**. Each layer offers a service to the one above and relies on the one below, so you can swap Wi-Fi for Ethernet without rewriting your web browser.

| TCP/IP layer | Job | Examples | Unit of data |
|---|---|---|---|
| Application | What programs say to each other | HTTP, DNS, SMTP | message |
| Transport | Process to process; reliability; ports | TCP, UDP | segment / datagram |
| Internet | Host to host across networks; routing | IP | packet |
| Link | One hop on one physical network | Ethernet, Wi-Fi | frame |

(The seven-layer **OSI model** splits these more finely, adding presentation and session layers and separating physical from data link, but the TCP/IP model is what the Internet actually runs.)

### Encapsulation

When you send data, each layer **wraps** what it got from above in its own **header**: an HTTP request goes inside a TCP segment (with port numbers), which goes inside an IP packet (with IP addresses), which goes inside an Ethernet frame (with MAC addresses). Routers along the way look at the link and IP headers only. The receiver unwraps the layers in reverse order.` },
      { type: "exercise", exercise: {
        id: "net-layers-match", kind: "match",
        prompt: "Match each protocol to its TCP/IP layer.",
        pairs: [["HTTP", "Application"], ["TCP", "Transport"], ["IP", "Internet"], ["Ethernet", "Link"]],
        hints: ["Which one carries ports? Which one carries IP addresses?"],
        explanation: "HTTP is an application protocol, TCP is transport (ports, reliability), IP is the internet layer (addresses, routing) and Ethernet is the link layer.",
      } },
      { type: "exercise", exercise: {
        id: "net-layers-order-encap", kind: "order",
        prompt: "From the outside in, order the wrappers around a web request leaving your laptop over Ethernet.",
        items: ["Ethernet frame header", "IP header", "TCP header", "HTTP request"],
        hints: ["The lowest layer adds its header last, so it ends up outermost."],
        explanation: "Frame ⟶ packet ⟶ segment ⟶ application data.",
      } },
      { type: "exercise", exercise: {
        id: "net-layers-mcq-why", kind: "mcq",
        prompt: "What is the main benefit of layering?",
        options: ["It makes packets smaller", "Each layer can change independently as long as its interface to the neighbouring layers stays the same", "It removes the need for routers", "It encrypts all traffic"], answer: 1,
        hints: ["Think about moving from Wi-Fi to 5G without changing your browser."],
        explanation: "Layers hide each other's details: separation of concerns at network scale. Headers actually make packets slightly bigger.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "net-layers-cp-router", kind: "mcq",
          prompt: "Which headers does an ordinary IP router examine to forward a packet?",
          options: ["Only the HTTP request", "The link and IP headers", "The TCP header only", "All of them, down to the application data"], answer: 1,
          hints: ["Routers work at the internet layer."],
          explanation: "A router strips and rebuilds the link-layer frame for each hop and uses the destination IP address to choose the next hop. It doesn't need the transport or application data.",
        },
        { id: "net-layers-cp-units", kind: "match",
          prompt: "Match each layer to the name for its unit of data.",
          pairs: [["Link", "Frame"], ["Internet", "Packet"], ["Transport (TCP)", "Segment"]],
          hints: ["The names grow more abstract as you go up."],
          explanation: "Frames on a link, packets across networks, segments between processes.",
        },
      ] },
    ],
  },
  {
    id: "net-ip", subjectId: "computer-networks", moduleId: "ip-addressing-and-subnetting", version: 1,
    title: "IP addresses and subnetting", minutes: 35,
    summary: "IPv4 addresses, CIDR prefixes, network and broadcast addresses, counting hosts, private ranges and IPv6.",
    concepts: ["IPv4 address", "CIDR", "prefix length", "subnet mask", "network address", "broadcast address", "private address", "IPv6"],
    blocks: [
      { type: "text", md: `An **IPv4 address** is 32 bits, written as four bytes in decimal: \`192.168.1.10\`. It has two parts: a **network** part shared by every host on the subnet, and a **host** part.

**CIDR notation** gives the length of the network part: \`192.168.1.0/24\` means the first 24 bits identify the network and the last 8 identify hosts. The same thing as a **subnet mask** is \`255.255.255.0\`.

In a /$p$ subnet there are $2^{32-p}$ addresses. Two are reserved:

- the **network address** (all host bits 0), e.g. \`192.168.1.0\`
- the **broadcast address** (all host bits 1), e.g. \`192.168.1.255\`

so there are $2^{32-p} - 2$ usable host addresses: 254 for a /24, 14 for a /28. (/31 and /32 are special cases for point-to-point links and single hosts.)

Two hosts are on the same subnet if their addresses agree on the first $p$ bits; otherwise, traffic between them goes through a **router**.

**Private ranges** (\`10.0.0.0/8\`, \`172.16.0.0/12\`, \`192.168.0.0/16\`) are for internal networks. Home routers use **NAT** to share one public address between them.

IPv4's roughly 4.3 billion addresses ran out, so **IPv6** uses 128-bit addresses, written in hexadecimal groups: \`2001:db8::1\`.` },
      { type: "exercise", exercise: {
        id: "net-ip-fill-hosts", kind: "fill",
        prompt: "Count the usable host addresses.",
        template: "/24: ___   /26: ___   /30: ___",
        blanks: [["254"], ["62"], ["2"]],
        hints: ["Usable hosts = 2^(32 − p) − 2."],
        explanation: "2⁸ − 2 = 254, 2⁶ − 2 = 62, 2² − 2 = 2.",
      } },
      { type: "exercise", exercise: {
        id: "net-ip-mcq-same", kind: "mcq",
        prompt: "Which address is on the same /24 subnet as 10.4.7.25?",
        options: ["10.4.8.25", "10.4.7.200", "10.5.7.25", "11.4.7.25"], answer: 1,
        hints: ["A /24 means the first three numbers must match."],
        explanation: "Only 10.4.7.200 shares the first 24 bits (10.4.7).",
      } },
      { type: "exercise", exercise: {
        id: "net-ip-code-hosts", kind: "code", language: "python",
        prompt: "Write `hosts_in(prefix)` returning the number of usable host addresses in an IPv4 subnet with that prefix length, for prefixes 0 to 30.",
        starter: `def hosts_in(prefix):
    pass
`,
        tests: [
          { name: "/24", expr: "hosts_in(24)", expected: "254" },
          { name: "/30", expr: "hosts_in(30)", expected: "2" },
          { name: "/16", expr: "hosts_in(16)", expected: "65534", hidden: true },
          { name: "/8", expr: "hosts_in(8)", expected: "16777214", hidden: true },
        ],
        hints: ["How many bits are left for hosts?", "That many bits give 2 to that power addresses.", "Two of them are reserved."],
        solution: `def hosts_in(prefix):
    return 2 ** (32 - prefix) - 2
`,
        explanation: "The host part has 32 − p bits, giving 2^(32 − p) addresses, minus the network and broadcast addresses.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "net-ip-cp-broadcast", kind: "fill",
          prompt: "For the subnet 192.168.5.64/26:",
          template: "Network address: 192.168.5.___   Broadcast address: 192.168.5.___",
          blanks: [["64"], ["127"]],
          hints: ["A /26 has 64 addresses.", "The block starts at 64; where does it end?"],
          explanation: "64 addresses from .64 to .127: .64 is the network address and .127 is the broadcast.",
        },
        { id: "net-ip-cp-private", kind: "multi",
          prompt: "Which of these are private (non-routable on the public Internet) IPv4 addresses?",
          options: ["10.12.0.5", "172.20.1.1", "192.168.0.10", "8.8.8.8"], answers: [0, 1, 2],
          hints: ["Recall the three private ranges: 10/8, 172.16/12, 192.168/16.", "172.16/12 covers 172.16.0.0 to 172.31.255.255."],
          explanation: "The first three fall in the private ranges; 8.8.8.8 is a public DNS resolver.",
        },
      ] },
    ],
  },
  {
    id: "net-transport", subjectId: "computer-networks", moduleId: "transport-tcp-and-udp", version: 1,
    title: "TCP and UDP", minutes: 35,
    summary: "Ports, the TCP three-way handshake, reliable ordered delivery and congestion control, and when lightweight UDP is the better choice.",
    concepts: ["port", "TCP", "UDP", "three-way handshake", "acknowledgement", "retransmission", "flow control", "congestion control"],
    blocks: [
      { type: "text", md: `IP delivers packets between **hosts**, on a best-effort basis: packets can be lost, duplicated or reordered. The transport layer delivers data between **processes**, using **port numbers** to tell them apart (HTTPS servers listen on 443, DNS on 53).

### TCP: reliable byte streams

- **Connection setup** with a **three-way handshake**: SYN → SYN-ACK → ACK.
- **Reliable, ordered delivery**: bytes are numbered, the receiver sends **acknowledgements**, and missing data is **retransmitted** after a timeout. Out-of-order data is put back in order.
- **Flow control**: the receiver advertises how much it can buffer, so a fast sender can't overwhelm a slow receiver.
- **Congestion control**: the sender slows down when the network shows signs of overload (losses, delays), which keeps the Internet as a whole from collapsing.

Web pages, email and file transfers use TCP (or QUIC, which provides similar guarantees over UDP).

### UDP: just datagrams

UDP adds ports and a checksum to IP, and that's all: **no connection, no retransmission, no ordering**. It's lower-latency and simpler, so it suits DNS lookups (one question, one answer), live voice and video (a late packet is useless anyway), and online games. Applications that need reliability over UDP have to build it themselves.` },
      { type: "exercise", exercise: {
        id: "net-tp-order-hs", kind: "order",
        prompt: "Put the TCP three-way handshake in order.",
        items: ["Client sends SYN", "Server replies SYN-ACK", "Client sends ACK", "Data can flow both ways"],
        hints: ["Both sides need to acknowledge the other's SYN."],
        explanation: "SYN → SYN-ACK → ACK, then the connection is established.",
      } },
      { type: "exercise", exercise: {
        id: "net-tp-match-use", kind: "match",
        prompt: "Match each application to the transport it would typically use.",
        pairs: [["Downloading a file", "TCP"], ["A live video call", "UDP"], ["Loading a web page over HTTP/1.1", "TCP"], ["A single DNS lookup", "UDP"]],
        hints: ["Would a late retransmission help or hurt?"],
        explanation: "Files and web pages must arrive complete and in order (TCP). Live media and quick queries prefer low latency (UDP).",
      } },
      { type: "exercise", exercise: {
        id: "net-tp-multi-tcp", kind: "multi",
        prompt: "Which of these does TCP provide but UDP does not?",
        options: ["Port numbers", "Retransmission of lost data", "In-order delivery", "Congestion control"], answers: [1, 2, 3],
        hints: ["Both protocols identify processes somehow."],
        explanation: "Both use ports. Retransmission, ordering, and flow and congestion control are TCP's additions.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "net-tp-cp-flow", kind: "match",
          prompt: "Match each TCP mechanism to the problem it solves.",
          pairs: [["Flow control", "A fast sender overwhelming a slow receiver"], ["Congestion control", "Too much traffic overloading the network"], ["Sequence numbers and ACKs", "Detecting lost or reordered data"]],
          hints: ["One protects the receiver, one protects the network."],
          explanation: "Flow control protects the receiver's buffer; congestion control protects the shared network; sequence numbers and ACKs make reliability possible.",
        },
        { id: "net-tp-cp-game", kind: "mcq",
          prompt: "A fast-paced online game sends player positions 30 times a second. Why do many games use UDP for this?",
          options: ["UDP is encrypted", "A newer position makes a lost old one irrelevant, so waiting for retransmission only adds lag", "TCP can't carry numbers", "UDP guarantees delivery"], answer: 1,
          hints: ["What does TCP do when one packet is lost, and what happens to the packets behind it?"],
          explanation: "TCP would hold back newer data until the lost packet is retransmitted (head-of-line blocking). For constantly refreshed state, dropping stale updates is better.",
        },
      ] },
    ],
  },

  /* ---------------- Databases ---------------- */
  {
    id: "db-relational", subjectId: "database-systems", moduleId: "the-relational-model", version: 1,
    title: "The relational model: tables and keys", minutes: 30,
    summary: "Relations, attributes and tuples; primary keys, foreign keys and referential integrity; and why we split data across tables.",
    concepts: ["relation", "table", "row", "attribute", "primary key", "foreign key", "referential integrity", "redundancy"],
    blocks: [
      { type: "text", md: `The **relational model** stores data in **relations**, which are tables. Each **row** (tuple) is one fact, and each **column** (attribute) has a name and a type.

**students**

| student_id | name | year |
|---|---|---|
| 1 | Ada | 2 |
| 2 | Alan | 1 |

**enrolments**

| student_id | course | grade |
|---|---|---|
| 1 | Databases | A |
| 1 | Networks | B |
| 2 | Databases | C |

- A **primary key** uniquely identifies each row and can't be NULL: \`student_id\` in *students*, and the pair (\`student_id\`, \`course\`) in *enrolments*.
- A **foreign key** is a column that refers to a primary key elsewhere: *enrolments.student_id* refers to *students.student_id*.
- **Referential integrity**: every foreign key value must exist in the table it refers to. The database refuses an enrolment for student 99 if there's no student 99.

### Why not one big table?

Putting the student's name on every enrolment row would **repeat** it. Repetition wastes space, and worse, it invites **update anomalies**: change Ada's name in one row and forget another, and the data contradicts itself. Splitting into tables linked by keys stores each fact once (this is what *normalisation* formalises).` },
      { type: "exercise", exercise: {
        id: "db-rel-mcq-pk", kind: "mcq",
        prompt: "In the *enrolments* table above, why isn't `student_id` alone a valid primary key?",
        options: ["It's a number", "The same student appears in several rows, so it isn't unique", "It's also a foreign key", "Primary keys must be text"], answer: 1,
        hints: ["A primary key must be different for every row."],
        explanation: "Student 1 has two enrolments. The combination (student_id, course) is unique, so that pair is the key.",
      } },
      { type: "exercise", exercise: {
        id: "db-rel-match", kind: "match",
        prompt: "Match each term to its meaning.",
        pairs: [["Primary key", "Uniquely identifies each row of its table"], ["Foreign key", "Refers to the primary key of another table"], ["Referential integrity", "Foreign keys must point to rows that exist"], ["Attribute", "A named column"]],
        hints: ["Two kinds of key, one rule that links them, and one piece of vocabulary."],
        explanation: "Keys identify and link rows; referential integrity keeps the links valid.",
      } },
      { type: "exercise", exercise: {
        id: "db-rel-mcq-anomaly", kind: "mcq",
        prompt: "A single table stores (order_id, customer_name, customer_email, product). A customer changes email but only one of their order rows is updated. What is this called?",
        options: ["A join", "An update anomaly caused by redundancy", "Referential integrity", "A primary key"], answer: 1,
        hints: ["The email is stored in many places."],
        explanation: "Storing the same fact many times lets the copies disagree. Moving customers to their own table fixes it.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "db-rel-cp-fk", kind: "mcq",
          prompt: "*enrolments.student_id* is a foreign key to *students*. Which operation will the database reject?",
          options: ["Adding student 3 to students", "Adding an enrolment for student 7, when no student 7 exists", "Adding a second enrolment for student 1", "Changing a grade"], answer: 1,
          hints: ["Which change would create a reference to a row that doesn't exist?"],
          explanation: "An enrolment for a non-existent student breaks referential integrity.",
        },
        { id: "db-rel-cp-design", kind: "multi",
          prompt: "You're designing tables for a library: books, members and loans. Which are sensible choices?",
          options: ["A loans table with foreign keys to books and members", "Storing the member's full address on every loan row", "A primary key on books, such as book_id", "One table with a column per book a member has borrowed"], answers: [0, 2],
          hints: ["Each fact should be stored once.", "How many columns would a member who borrowed 500 books need?"],
          explanation: "Loans link books and members by key, and each table has a primary key. Copying addresses creates redundancy; a column per book doesn't scale and breaks the model.",
        },
      ] },
    ],
  },
  {
    id: "db-sql", subjectId: "database-systems", moduleId: "sql", version: 1,
    title: "SQL: SELECT, WHERE, JOIN and GROUP BY", minutes: 40,
    summary: "Ask questions of a relational database: filtering rows, sorting, joining tables on keys, and grouping with aggregate functions.",
    concepts: ["SQL", "SELECT", "WHERE", "ORDER BY", "JOIN", "GROUP BY", "aggregate function", "HAVING"],
    blocks: [
      { type: "text", md: `**SQL** is the language of relational databases. A query describes *what* you want, and the database works out *how* to get it.

Using the *students* and *enrolments* tables from the previous lesson:

\`\`\`sql
SELECT name, year            -- which columns
FROM students                -- which table
WHERE year >= 2              -- which rows
ORDER BY name;               -- sorted how
\`\`\`

### Joining tables

A **JOIN** combines rows from two tables that match on a condition, usually a foreign key:

\`\`\`sql
SELECT s.name, e.course, e.grade
FROM students s
JOIN enrolments e ON e.student_id = s.student_id;
\`\`\`

An inner \`JOIN\` keeps only matching pairs. A \`LEFT JOIN\` keeps every row from the left table, with NULLs where there's no match.

### Grouping and aggregates

**Aggregate functions** (\`COUNT\`, \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\`) summarise many rows. \`GROUP BY\` makes one group per value:

\`\`\`sql
SELECT course, COUNT(*) AS students
FROM enrolments
GROUP BY course
HAVING COUNT(*) >= 2;
\`\`\`

\`WHERE\` filters rows **before** grouping; \`HAVING\` filters groups **after**.

The logical order of evaluation is **FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY**, which explains why you can't use a \`SELECT\` alias inside \`WHERE\`.` },
      { type: "exercise", exercise: {
        id: "db-sql-mcq-count", kind: "mcq",
        prompt: "Using the enrolments table (Ada: Databases, Networks; Alan: Databases), what does `SELECT course, COUNT(*) FROM enrolments GROUP BY course` return?",
        options: ["Databases 3", "Databases 2 and Networks 1", "Databases 1, Networks 1, Databases 1", "Just 3"], answer: 1,
        hints: ["One output row per distinct course."],
        explanation: "Two groups: Databases (2 rows) and Networks (1 row).",
      } },
      { type: "exercise", exercise: {
        id: "db-sql-fill-where", kind: "fill",
        prompt: "Complete the query listing the names of students in year 1, in alphabetical order.",
        template: "SELECT name FROM students ___ year = 1 ___ BY name;",
        blanks: [["WHERE", "where"], ["ORDER", "order"]],
        hints: ["One keyword filters rows, the other sorts."],
        explanation: "`WHERE` picks the rows and `ORDER BY` sorts them.",
      } },
      { type: "exercise", exercise: {
        id: "db-sql-order-eval", kind: "order",
        prompt: "Put the clauses in the logical order in which a database evaluates them.",
        items: ["FROM / JOIN", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY"],
        hints: ["You need rows before you can filter them, and groups before you can filter groups.", "Sorting comes last."],
        explanation: "FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY. The written order (SELECT first) differs from the logical order.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "db-sql-cp-having", kind: "mcq",
          prompt: "You want courses with an average grade point above 3. Which clause holds the condition `AVG(points) > 3`?",
          options: ["WHERE", "HAVING", "ORDER BY", "FROM"], answer: 1,
          hints: ["The average only exists after the rows are grouped."],
          explanation: "Conditions on aggregates go in HAVING; WHERE runs before grouping and can't see the averages.",
        },
        { id: "db-sql-cp-join", kind: "mcq",
          prompt: "Students: Ada (1), Alan (2), Grace (3). Enrolments exist only for students 1 and 2. How many rows does `students LEFT JOIN enrolments` produce with the data above (Ada has 2 enrolments, Alan 1)?",
          options: ["3", "4", "2", "6"], answer: 1,
          hints: ["Each match produces a row; Ada matches twice.", "A LEFT JOIN also keeps Grace, with NULLs."],
          explanation: "Ada × 2 + Alan × 1 + Grace with NULLs = 4 rows. An inner JOIN would give 3.",
        },
      ] },
    ],
  },
];

export const systemsWalkthroughs: Record<string, Walkthrough> = {
  "ca-dr-fill-convert": { approach: ["Write the place values (32, 16, 8, 4, 2, 1) above the bits.", "For hex, the first digit counts sixteens.", "For 25, take away the largest powers of two that fit."], traps: ["Reading binary right to left."] },
  "ca-dr-mcq-twos": { approach: ["Write +6 in 8 bits.", "Invert every bit, then add one."], traps: ["Forgetting to add one.", "Just setting the top bit."] },
  "ca-dr-code-bin": { approach: ["The remainder by 2 is the lowest bit; integer division by 2 removes it.", "Collect the bits so the last one found ends up first.", "Decide what to return for zero."], traps: ["Returning the digits reversed.", "Returning an empty string for 0."] },
  "ca-dr-cp-range": { approach: ["Count the patterns 8 bits allow.", "Split them between negatives and non-negatives for two's complement."] },
  "ca-dr-cp-hex": { approach: ["Convert each 4-bit group on its own.", "Values 10–15 become letters."] },
  "ca-fde-order": { approach: ["Use the three words fetch, decode, execute as a skeleton."] },
  "ca-fde-match": { approach: ["Ask what each component *does* in one verb."] },
  "ca-fde-mcq-branch": { approach: ["What determines the next instruction executed?"] },
  "ca-fde-cp-trace": { approach: ["Track R1 and memory[100] after each instruction."] },
  "ca-fde-cp-vn": { approach: ["Where are the instructions kept?"] },
  "ca-cache-fill-amat": { approach: ["Plug the numbers into AMAT = hit time + miss rate × miss penalty."], traps: ["Using 10 instead of 0.1 for 10%."] },
  "ca-cache-match-local": { approach: ["Same thing again soon → temporal; its neighbour soon → spatial."] },
  "ca-cache-mcq-loop": { approach: ["Picture how the matrix is laid out in memory.", "Ask how far apart consecutive accesses are in each order."] },
  "ca-cache-cp-improve": { approach: ["Compute the AMAT for each option separately and compare."] },
  "ca-cache-cp-order": { approach: ["The nearer the CPU, the faster and smaller."] },
  "dl-comb-match-ha": { approach: ["Read each output column of the half-adder truth table and name the gate with that pattern."] },
  "dl-comb-fill-fa": { approach: ["Add the three bits in decimal, then write the total in binary."] },
  "dl-comb-mcq-mux": { approach: ["k select bits can name 2^k inputs."] },
  "dl-comb-cp-add": { approach: ["Add in decimal, then convert the result to binary.", "Check whether it fits in 4 bits."] },
  "dl-comb-cp-mux": { approach: ["Write the output for S = 0 and S = 1 separately."] },
  "dl-seq-mcq-diff": { approach: ["Could the same inputs ever give different outputs?"] },
  "dl-seq-fill-sr": { approach: ["Apply the SR table one step at a time, starting from Q = 0."], traps: ["Treating S=0,R=0 as reset."] },
  "dl-seq-mcq-edge": { approach: ["Only the value of D at the rising edge matters."] },
  "dl-seq-cp-counter": { approach: ["Count up in binary, remembering that 3 bits wrap after 8 values."] },
  "dl-seq-cp-match": { approach: ["Which block is built from gates, which is triggered by an edge, which groups bits, and which paces everything?"] },
  "dl-fsm-fill-trace": { approach: ["Keep your finger on the current state and apply each input in turn."] },
  "dl-fsm-match-mm": { approach: ["Ask where the output is attached: to a state, or to a transition."] },
  "dl-fsm-code-turnstile": { approach: ["Store the current state in a variable.", "Represent the state table as data you can look things up in.", "Apply each event in turn and return the final state."], traps: ["Using a separate if for every combination and missing one."] },
  "dl-fsm-cp-states": { approach: ["Ask what the minimum information is that the machine must remember."] },
  "dl-fsm-cp-light": { approach: ["Picture the lights at a UK junction: what shows just before green?"] },
  "os-proc-mcq-io": { approach: ["Can the process do anything useful until the data arrives?"] },
  "os-proc-multi-share": { approach: ["Separate what belongs to the process from what belongs to each flow of execution."] },
  "os-proc-order-ctx": { approach: ["First something must give the OS control; then save, choose, restore."] },
  "os-proc-cp-race": { approach: ["Break `count = count + 1` into its three steps.", "Interleave two threads' steps badly and see what happens."] },
  "os-proc-cp-match": { approach: ["Two terms are units of execution, one is an action, one is a request."] },
  "os-sched-fill-fcfs": { approach: ["Each job waits for every job ahead of it to finish."] },
  "os-sched-mcq-sjf": { approach: ["Sort by burst, work out each wait, then average."] },
  "os-sched-code-avg": { approach: ["Track when each job starts.", "That start time is its wait; add them up and divide by the number of jobs."], traps: ["Adding the job's own burst to its wait.", "Dividing by zero on an empty list."] },
  "os-sched-cp-rr": { approach: ["Draw a timeline in 4 ms slots, alternating between the jobs."] },
  "os-sched-cp-match": { approach: ["Recall the drawback discussed for each policy."] },
  "net-layers-match": { approach: ["Ask what each protocol identifies: an application, a port, an address or a physical link."] },
  "net-layers-order-encap": { approach: ["Each layer wraps what it receives from above, so the lowest layer is on the outside."] },
  "net-layers-mcq-why": { approach: ["Think of what stays the same when you change Wi-Fi network."] },
  "net-layers-cp-router": { approach: ["Which layer does a router work at?"] },
  "net-layers-cp-units": { approach: ["Match the names from the table to their layers."] },
  "net-ip-fill-hosts": { approach: ["Host bits = 32 − prefix; addresses = 2 to that power; take two away."] },
  "net-ip-mcq-same": { approach: ["Compare the first three numbers of each address."] },
  "net-ip-code-hosts": { approach: ["Work out the number of host bits.", "Turn bits into a count of addresses, then remove the reserved ones."], traps: ["Forgetting the network and broadcast addresses."] },
  "net-ip-cp-broadcast": { approach: ["Find the size of a /26 block.", "The network is the first address of the block and the broadcast is the last."] },
  "net-ip-cp-private": { approach: ["Check each address against the three private ranges."], traps: ["Thinking all of 172.x is private. Only 172.16–172.31 is."] },
  "net-tp-order-hs": { approach: ["Each side must announce itself and hear an acknowledgement."] },
  "net-tp-match-use": { approach: ["Ask whether late data is still useful to each application."] },
  "net-tp-multi-tcp": { approach: ["List what UDP adds to IP; anything else on the list is TCP's."] },
  "net-tp-cp-flow": { approach: ["Who is being protected in each case: the receiver, the network, or the data's correctness?"] },
  "net-tp-cp-game": { approach: ["Think about what TCP does with newer data while it waits for a lost packet."] },
  "db-rel-mcq-pk": { approach: ["Check whether student_id repeats in that table."] },
  "db-rel-match": { approach: ["Separate the two kinds of key, the rule linking them, and the general term."] },
  "db-rel-mcq-anomaly": { approach: ["Count how many places the email is stored."] },
  "db-rel-cp-fk": { approach: ["Which change would point at something that doesn't exist?"] },
  "db-rel-cp-design": { approach: ["For each option, ask whether it stores any fact twice, or needs the table's shape to change as data grows."] },
  "db-sql-mcq-count": { approach: ["List the distinct courses, then count the rows in each."] },
  "db-sql-fill-where": { approach: ["One clause filters rows, the other sorts them."] },
  "db-sql-order-eval": { approach: ["Ask what each clause needs to exist before it can run."] },
  "db-sql-cp-having": { approach: ["When does the average become available: before or after grouping?"] },
  "db-sql-cp-join": { approach: ["Count the matches per student, then add the unmatched rows a LEFT JOIN keeps."] },
};
