import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Computer Engineering core: Karnaugh maps, instruction sets, pipelining, C, pointers and assembly. */
export const ceLessons: Lesson[] = [
  /* ---------------- Digital logic: Karnaugh maps ---------------- */
  {
    id: "dl-kmaps", subjectId: "digital-logic", moduleId: "combinational-circuits", version: 1,
    title: "Simplifying with Karnaugh maps", minutes: 40,
    summary: "Draw a truth table as a Karnaugh map, circle groups of 1s and read off the simplest sum-of-products expression, don't-cares included.",
    concepts: ["Karnaugh map", "K-map", "minterm", "Gray code", "sum of products", "prime implicant", "don't care"],
    blocks: [
      { type: "text", md: `Boolean algebra can simplify any expression, but it's easy to miss a step. A **Karnaugh map** (K-map) does the same job visually: it lays out a truth table so that terms which can be combined sit **next to each other**.

### Minterms

Each row of a truth table where the output is 1 is a **minterm**, numbered by its inputs read as binary. For inputs A, B, C (A is the most significant bit), the row A = 1, B = 0, C = 1 is minterm 5. We write a function as a list of its minterms:

$$F(A, B, C) = \\Sigma m(1, 3, 5, 7)$$

### Drawing the map

A 3-variable map has one row for each value of A and one column for each value of BC. The columns go **00, 01, 11, 10**, not 00, 01, 10, 11. This is **Gray code** order: neighbouring columns differ in exactly one bit, and so do the first and last columns, so the map **wraps around** at the edges.

| A \\ BC | 00 | 01 | 11 | 10 |
|---|---|---|---|---|
| **0** | 0 | 1 | 1 | 0 |
| **1** | 0 | 1 | 1 | 0 |

That's $\\Sigma m(1, 3, 5, 7)$: minterm 1 is row 0, column 01; minterm 7 is row 1, column 11.

### Grouping

Circle the 1s in rectangular groups, following these rules:

1. A group's size is a **power of two**: 1, 2, 4, 8 or 16 cells.
2. Groups are rectangles. They may **wrap around** the edges, and in a 4-variable map the four corners form one group.
3. Make each group **as large as possible**, and use **as few groups as possible**. Groups may overlap.
4. Every 1 must be in at least one group. No 0 may be in a group.

### Reading a group

Inside a group, any variable that changes value **drops out**. Only variables that stay the same are kept: written plain if they stay 1, with a prime if they stay 0.

Above, the four 1s form one group. A changes (0 and 1) and B changes (columns 01 and 11), but C is 1 in every cell. So:

$$F = C$$

A group of 2 removes one variable, a group of 4 removes two, and a group of 8 removes three. The final answer is the groups ORed together: a **sum of products**.` },
      { type: "callout", tone: "key", title: "Notation", md: "In these lessons A' means NOT A (also written $\\overline{A}$). So A'C means (NOT A) AND C, and AB + A'C means (A AND B) OR ((NOT A) AND C)." },
      { type: "exercise", exercise: {
        id: "dl-km-order-gray", kind: "order",
        prompt: "Put the column labels of a K-map in the order they must appear (two variables per column label).",
        items: ["00", "01", "11", "10"],
        hints: ["Neighbouring columns may differ in only one bit.", "After 01, change one bit: 11, not 10."],
        explanation: "Gray code order 00, 01, 11, 10: each step flips exactly one bit, and 10 → 00 wraps around with one flip too.",
      } },
      { type: "exercise", exercise: {
        id: "dl-km-mcq-size", kind: "mcq",
        prompt: "Which of these is **not** an allowed K-map group size?",
        options: ["2 cells", "4 cells", "6 cells", "8 cells"], answer: 2,
        hints: ["Each time you double a group, one more variable drops out."],
        explanation: "Group sizes must be powers of two. Six cells can't drop a whole number of variables, so cover them with two overlapping groups of four, or a four and a two.",
      } },
      { type: "text", md: `### A 4-variable map

With inputs A, B, C, D, rows are AB and columns are CD, both in Gray order. Here is $F = \\Sigma m(0, 2, 8, 10)$:

| AB \\ CD | 00 | 01 | 11 | 10 |
|---|---|---|---|---|
| **00** | 1 | 0 | 0 | 1 |
| **01** | 0 | 0 | 0 | 0 |
| **11** | 0 | 0 | 0 | 0 |
| **10** | 1 | 0 | 0 | 1 |

The four **corners** are adjacent through the wrap-around, so they form one group of 4. In all four, B = 0 and D = 0, while A and C change. So $F = B'D'$.

### Don't-cares

Sometimes an input combination can never happen, or its output doesn't matter: a BCD digit never takes the values 10 to 15, for example. Those cells are **don't-cares**, written X or $d(\\ldots)$. Treat an X as a 1 if it makes a group bigger, and as a 0 otherwise. You never have to cover an X.

For $F = \\Sigma m(1, 3) + d(5, 7)$, using both Xs as 1s gives the same group of four as before: $F = C$.` },
      { type: "exercise", exercise: {
        id: "dl-km-fill-3var", kind: "fill",
        prompt: "Simplify $F(A, B, C) = \\Sigma m(2, 3, 6, 7)$. Write your answer as a single variable or product, like AB or C'.",
        template: "F = ___",
        blanks: [["B"]],
        hints: ["Write each minterm in binary: 2 = 010, 3 = 011, 6 = 110, 7 = 111.", "Which variable has the same value in all four?"],
        explanation: "The four 1s are columns 11 and 10 in both rows: one group of 4. A changes and C changes, but B = 1 throughout, so F = B.",
      } },
      { type: "exercise", exercise: {
        id: "dl-km-mcq-dontcare", kind: "mcq",
        prompt: "What is the simplest expression for $F(A, B, C) = \\Sigma m(4, 6) + d(5, 7)$?",
        options: ["F = AC'", "F = A", "F = AB + AC'", "F = A + C"], answer: 1,
        hints: ["Minterms 4 to 7 are the whole A = 1 row.", "Treat the don't-cares as 1s if that makes a bigger group."],
        explanation: "Using both don't-cares, the whole A = 1 row is one group of 4. B and C change, A stays 1: F = A. Without the don't-cares you'd get AC', which is correct but larger.",
      } },
      { type: "exercise", exercise: {
        id: "dl-km-circuit", kind: "circuit",
        prompt: "$F(A, B, C) = \\Sigma m(1, 3, 6, 7)$. Simplify it with a K-map (you should find two groups of 2), then build it using **AND, OR and NOT** gates.",
        inputs: ["A", "B", "C"], expected: [0, 1, 0, 1, 0, 0, 1, 1], allowedGates: ["AND", "OR", "NOT"],
        hints: [
          "Minterms 1 and 3 are in the A = 0 row; 6 and 7 are in the A = 1 row.",
          "1 and 3 (001, 011): A = 0 and C = 1 stay fixed, so that group is A'C. 6 and 7 (110, 111) give AB.",
          "F = A'C + AB: one NOT for A, two ANDs, then an OR joining them.",
        ],
        explanation: "The two groups give F = A'C + AB. Built directly, that's one NOT gate, two AND gates and one OR gate: four gates instead of the eight you'd need for the unsimplified sum of four minterms.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dl-km-cp-corners", kind: "fill",
          prompt: "Simplify $F(A, B, C, D) = \\Sigma m(0, 2, 8, 10)$. Use ' for NOT, like A'B.",
          template: "F = ___",
          blanks: [["B'D'", "D'B'", "B' D'", "D' B'", "B'.D'", "B'·D'"]],
          hints: ["Where are 0, 2, 8 and 10 on a 4-variable map?", "They are the four corners, which form one group through the wrap-around.", "Which two variables are 0 in all four corners?"],
          explanation: "0000, 0010, 1000 and 1010 are the corners. A and C change; B = 0 and D = 0 throughout, so F = B'D'.",
        },
        { id: "dl-km-cp-eight", kind: "mcq",
          prompt: "What is the simplest expression for $F(A, B, C, D) = \\Sigma m(0, 1, 2, 3, 8, 9, 10, 11)$?",
          options: ["F = A'B'", "F = B'", "F = AB'", "F = C'D'"], answer: 1,
          hints: ["0 to 3 is the AB = 00 row; 8 to 11 is the AB = 10 row.", "Those two rows are adjacent through the wrap-around: a group of 8."],
          explanation: "Rows 00 and 10 together form a group of 8, which removes three variables. Only B stays fixed (B = 0), so F = B'.",
        },
        { id: "dl-km-cp-bd", kind: "fill",
          prompt: "Simplify $F(A, B, C, D) = \\Sigma m(5, 7, 13, 15)$.",
          template: "F = ___",
          blanks: [["BD", "DB", "B D", "B.D", "B·D"]],
          hints: ["In binary: 0101, 0111, 1101, 1111.", "Which bits are the same in all four?"],
          explanation: "A and C both change; B = 1 and D = 1 throughout. The four cells form a square in the middle of the map: F = BD.",
        },
      ] },
    ],
  },

  /* ---------------- Computer architecture: ISA ---------------- */
  {
    id: "ca-isa", subjectId: "computer-architecture", moduleId: "instruction-set-architecture", version: 1,
    title: "Instruction sets and addressing modes", minutes: 35,
    summary: "The contract between software and hardware: what an instruction set defines, load/store design, RISC-V assembly and the ways an instruction can find its operands.",
    concepts: ["instruction set architecture", "ISA", "register", "load/store architecture", "RISC", "CISC", "addressing mode", "immediate", "RISC-V"],
    blocks: [
      { type: "text", md: `An **instruction set architecture** (ISA) is the contract between software and hardware. It defines the instructions a processor understands, the registers programs can use, how memory is addressed and how each instruction is encoded in bits. Two chips with very different insides can run the same programs if they share an ISA.

This lesson uses **RISC-V**, an open ISA used widely in teaching and increasingly in real chips. Its ideas carry over to ARM and x86.

### Registers

A register is a tiny, very fast storage slot inside the CPU. RV32I has 32 general-purpose registers, \`x0\` to \`x31\`, each 32 bits. They also have conventional names such as \`a0\`, \`t0\`, \`sp\` and \`ra\`. **\`x0\` is always zero**: writes to it are ignored, which turns out to be very handy.

### Kinds of instruction

- **Arithmetic and logic**: \`add\`, \`sub\`, \`and\`, \`or\`, \`xor\`, shifts.
- **Data transfer**: \`lw\` (load word) copies from memory into a register; \`sw\` (store word) copies a register into memory.
- **Control flow**: branches such as \`beq\` (branch if equal) and jumps such as \`jal\` change which instruction runs next.

RISC-V is a **load/store architecture**: arithmetic works only on registers, and only loads and stores touch memory. So adding 1 to a variable in memory takes three instructions:` },
      { type: "code", language: "text", caption: "RISC-V: add 1 to the word at address a0 + 8", code: `lw   t0, 8(a0)     # t0 = Mem[a0 + 8]
addi t0, t0, 1     # t0 = t0 + 1
sw   t0, 8(a0)     # Mem[a0 + 8] = t0` },
      { type: "text", md: `### RISC and CISC

**RISC** (reduced instruction set) designs like RISC-V and ARM use simple, fixed-length instructions: in RV32I every instruction is exactly 32 bits. That makes them easy to decode and to pipeline. **CISC** designs like x86 have variable-length instructions, some of which do a lot of work, such as adding a register straight to a memory location. Modern x86 chips translate those instructions into simpler internal operations, so the gap is smaller than it used to be.

### Addressing modes

An **addressing mode** is the way an instruction finds its operand:

| Mode | Example | Operand |
|---|---|---|
| Register | \`add t0, t1, t2\` | the values in registers t1 and t2 |
| Immediate | \`addi t0, t0, 5\` | the constant 5, stored inside the instruction |
| Base + offset | \`lw t0, 8(sp)\` | memory at address sp + 8 |
| PC-relative | \`beq t0, t1, loop\` | the target is an offset from the current instruction's address |

Base + offset is how a program reaches local variables (offsets from \`sp\`), struct fields (offsets from a pointer) and array elements.` },
      { type: "exercise", exercise: {
        id: "ca-isa-match-modes", kind: "match",
        prompt: "Match each instruction to the addressing mode it uses for the highlighted operand.",
        pairs: [["addi t0, t0, 5 (the 5)", "Immediate"], ["lw t0, 8(sp) (the memory word)", "Base + offset"], ["beq t0, t1, loop (the target)", "PC-relative"], ["add t0, t1, t2 (t1 and t2)", "Register"]],
        hints: ["Is the value written inside the instruction itself, held in a register, or found in memory?"],
        explanation: "The constant 5 is encoded in the instruction (immediate). 8(sp) means memory at sp + 8 (base + offset). Branch targets are stored as an offset from the PC (PC-relative). add reads two registers (register).",
      } },
      { type: "exercise", exercise: {
        id: "ca-isa-fill-addr", kind: "fill",
        prompt: "Register a1 holds 0x1000. Which address does `lw t0, 12(a1)` read? Answer in hex.",
        template: "Address = ___",
        blanks: [["0x100C", "0x100c", "100C", "100c"]],
        hints: ["The address is the base register plus the offset.", "12 in hex is C."],
        explanation: "0x1000 + 12 = 0x1000 + 0xC = 0x100C.",
      } },
      { type: "exercise", exercise: {
        id: "ca-isa-order-inc", kind: "order",
        prompt: "In a load/store architecture, put the steps of `count = count + 1` in order (count lives in memory).",
        items: ["Load count from memory into a register", "Add 1 to the register", "Store the register back to count's address"],
        hints: ["Arithmetic can't touch memory directly."],
        explanation: "Load, compute in a register, store. That's exactly the lw / addi / sw sequence above.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ca-isa-cp-x0", kind: "fill",
          prompt: "These two RISC-V instructions run in order:\n\n```\naddi x5, x0, 7\nadd  x6, x5, x5\n```",
          template: "x5 = ___ and x6 = ___",
          blanks: [["7"], ["14"]],
          hints: ["x0 always holds 0.", "add adds two registers: x5 + x5."],
          explanation: "addi x5, x0, 7 computes 0 + 7, so x5 = 7. Then x6 = 7 + 7 = 14. Adding an immediate to x0 is the usual way to load a small constant.",
        },
        { id: "ca-isa-cp-risc", kind: "multi",
          prompt: "Which of these are typical of a RISC instruction set like RISC-V? Select all that apply.",
          options: ["Fixed-length instructions", "Only loads and stores access memory", "Arithmetic instructions that read operands straight from memory", "Many general-purpose registers"],
          answers: [0, 1, 3],
          hints: ["RISC keeps each instruction simple so it's easy to decode and pipeline."],
          explanation: "RISC designs use fixed-length encodings, a load/store model and plenty of registers. Arithmetic on memory operands is a CISC feature, found in x86.",
        },
        { id: "ca-isa-cp-isa", kind: "mcq",
          prompt: "Two processors implement the same ISA, but one has a deeper pipeline and bigger caches. Which statement is true?",
          options: ["They need different compilers", "The same machine code runs on both, possibly at different speeds", "Only the faster one can run the ISA's branch instructions", "They must have the same clock speed"], answer: 1,
          hints: ["The ISA is the contract software sees; pipelines and caches are the implementation, or microarchitecture."],
          explanation: "The ISA fixes what programs see. Pipelines and caches belong to the microarchitecture: they change speed, not behaviour.",
        },
      ] },
    ],
  },

  /* ---------------- Computer architecture: pipelining ---------------- */
  {
    id: "ca-pipelining", subjectId: "computer-architecture", moduleId: "pipelining", version: 1,
    title: "Pipelining and hazards", minutes: 40,
    summary: "Overlapping instructions in a five-stage pipeline, counting cycles, and the hazards that cause stalls: forwarding, load-use stalls and branches.",
    concepts: ["pipelining", "pipeline stage", "throughput", "latency", "hazard", "data hazard", "forwarding", "stall", "load-use hazard", "control hazard", "branch prediction"],
    blocks: [
      { type: "text", md: `Doing laundry one load at a time, you wash, dry and fold the first load before starting the second. It's faster to start washing load 2 while load 1 is drying. **Pipelining** does the same with instructions.

### The classic five stages

| Stage | Job |
|---|---|
| **IF** | Instruction fetch: read the instruction at PC |
| **ID** | Instruction decode: work out what it is and read its registers |
| **EX** | Execute: the ALU computes a result or an address |
| **MEM** | Memory: loads read and stores write data memory |
| **WB** | Write back: the result goes into the destination register |

Each stage takes one clock cycle, and once the pipeline is full a new instruction enters every cycle:

\`\`\`
cycle:     1    2    3    4    5    6    7
instr 1:   IF   ID   EX   MEM  WB
instr 2:        IF   ID   EX   MEM  WB
instr 3:             IF   ID   EX   MEM  WB
\`\`\`

Pipelining doesn't make one instruction faster: its **latency** is still five stages, or even slightly more because of the registers between stages. It improves **throughput**, the number of instructions finished per cycle.

With $k$ stages and $n$ instructions and no stalls, the first instruction finishes after $k$ cycles and one more finishes every cycle after that:

$$\\text{cycles} = k + (n - 1)$$

### Hazards

A **hazard** stops the next instruction from going ahead in the next cycle.

- **Structural hazard**: two instructions need the same hardware at once, such as one memory for both instructions and data.
- **Data hazard**: an instruction needs a result that an earlier instruction hasn't written back yet.
- **Control hazard**: after a branch, the pipeline doesn't yet know which instruction to fetch next.

### Fixing data hazards

\`\`\`
add  x1, x2, x3
sub  x4, x1, x5    # needs x1 from the add
\`\`\`

The add only writes x1 in WB, but its result exists at the end of EX. **Forwarding** (or bypassing) sends it straight from the pipeline register to the ALU input for sub, so there's no wait.

Loads are the exception. A load's data only arrives at the end of MEM, too late to forward into the very next instruction's EX. That **load-use hazard** costs one **stall** cycle (a bubble), even with forwarding:

\`\`\`
lw   x1, 0(x2)
add  x3, x1, x4    # stalls 1 cycle
\`\`\`

A compiler can often hide the stall by moving an independent instruction into the gap.

### Fixing control hazards

The processor can stall until the branch is resolved, but that wastes cycles on every branch. Real CPUs use **branch prediction**: guess which way the branch goes, fetch from there and **flush** the wrongly fetched instructions if the guess was wrong. Loops make branches very predictable, so modern predictors are right well over 90% of the time.` },
      { type: "exercise", exercise: {
        id: "ca-pipe-order", kind: "order",
        prompt: "Put the five pipeline stages in order.",
        items: ["Instruction fetch (IF)", "Instruction decode (ID)", "Execute (EX)", "Memory access (MEM)", "Write back (WB)"],
        hints: ["You can't decode an instruction before fetching it, and the result is written to a register last."],
        explanation: "IF → ID → EX → MEM → WB: fetch, decode and read registers, compute, access memory, write the result.",
      } },
      { type: "exercise", exercise: {
        id: "ca-pipe-fill-cycles", kind: "fill",
        prompt: "A 5-stage pipeline runs 10 instructions with no stalls.",
        template: "It takes ___ cycles.",
        blanks: [["14"]],
        hints: ["The first instruction needs all 5 stages.", "After that, one instruction finishes every cycle: k + (n − 1)."],
        explanation: "5 + (10 − 1) = 14 cycles. Without pipelining it would take 5 × 10 = 50.",
      } },
      { type: "exercise", exercise: {
        id: "ca-pipe-match", kind: "match",
        prompt: "Match each hazard to its cause.",
        pairs: [["Data hazard", "An instruction needs a result that isn't written back yet"], ["Control hazard", "The next instruction depends on a branch"], ["Structural hazard", "Two instructions need the same hardware in the same cycle"]],
        hints: ["Data hazards are about values, control hazards about which instruction comes next, structural hazards about hardware."],
        explanation: "Data hazards come from dependences between values, control hazards from branches, and structural hazards from shared hardware.",
      } },
      { type: "exercise", exercise: {
        id: "ca-pipe-mcq-loaduse", kind: "mcq",
        prompt: "With full forwarding in the classic 5-stage pipeline, how many stall cycles does this sequence need?\n\n```\nlw   x1, 0(x2)\nadd  x3, x1, x4\n```",
        options: ["0", "1", "2", "3"], answer: 1,
        hints: ["When is the loaded value available: after EX, or after MEM?", "The add needs it at the start of its own EX stage."],
        explanation: "A load's data arrives at the end of MEM, one cycle later than an ALU result. Forwarding can't go back in time, so the add waits one cycle: a load-use stall.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ca-pipe-cp-speedup", kind: "fill",
          prompt: "Without pipelining, each instruction takes 5 ns. A 5-stage pipeline uses a 1 ns clock. Ignore stalls and the delay of the pipeline registers.",
          template: "100 instructions take ___ ns unpipelined and ___ ns pipelined.",
          blanks: [["500"], ["104"]],
          hints: ["Unpipelined: 100 × 5 ns.", "Pipelined: 5 + (100 − 1) cycles of 1 ns each."],
          explanation: "500 ns versus 104 ns, a speedup of about 4.8. It approaches 5, the number of stages, as the number of instructions grows.",
        },
        { id: "ca-pipe-cp-fwd", kind: "mcq",
          prompt: "Which hazard does forwarding remove completely in the classic 5-stage pipeline?",
          options: ["An ALU instruction followed by an instruction that uses its result", "A load followed by an instruction that uses the loaded value", "A mispredicted branch", "Two instructions using the same single memory"], answer: 0,
          hints: ["Forwarding passes along a result as soon as it's computed."],
          explanation: "An ALU result exists at the end of EX, just in time for the next instruction's EX. A load's data comes a cycle later, so it still needs one stall. Branches and structural conflicts need other fixes.",
        },
        { id: "ca-pipe-cp-reduce", kind: "multi",
          prompt: "Which of these reduce the cycles lost to hazards? Select all that apply.",
          options: ["Forwarding", "Branch prediction", "Having the compiler place an independent instruction after a load", "Splitting the pipeline into more, shorter stages"],
          answers: [0, 1, 2],
          hints: ["A deeper pipeline allows a faster clock, but what happens to the cost of a wrong branch guess?"],
          explanation: "Forwarding, prediction and instruction scheduling all remove stalls. More stages allow a faster clock, but each misprediction or stall then costs more cycles.",
        },
      ] },
    ],
  },

  /* ---------------- Low-level programming ---------------- */
  {
    id: "ll-c-fundamentals", subjectId: "low-level-programming", moduleId: "c-fundamentals", version: 1,
    title: "C: types, memory and compilation", minutes: 40,
    summary: "How a C program becomes an executable, what its types really hold, integer division and overflow, and strings as arrays ending in a zero byte.",
    concepts: ["C language", "preprocessor", "compiler", "linker", "sizeof", "integer overflow", "unsigned", "undefined behaviour", "null terminator", "buffer overflow"],
    blocks: [
      { type: "text", md: `C sits just above assembly. It gives you variables, functions and loops, but it maps almost directly to what the machine does, with no garbage collector and no bounds checks. That's why it's still the language of operating systems, firmware and embedded devices.

### From source to executable

\`gcc main.c -o main\` hides four steps:

1. **Preprocessor**: handles \`#include\` and \`#define\` by pasting and replacing text.
2. **Compiler**: turns C into assembly for the target ISA.
3. **Assembler**: turns assembly into machine code in an object file (\`.o\`).
4. **Linker**: joins object files and libraries (such as the one that provides \`printf\`) into one executable.

### Types are sizes

A C type says how many bytes a value takes and how to read its bits. \`char\` is always 1 byte. On typical desktop systems \`int\` is 4 bytes and \`double\` is 8, but the standard only sets minimums, so check with \`sizeof\`. For exact sizes, \`<stdint.h>\` provides \`int32_t\`, \`uint8_t\` and friends.

Integers can be **signed** (two's complement) or **unsigned**. Unsigned arithmetic **wraps around** modulo $2^n$. Signed overflow is **undefined behaviour**: the compiler may assume it never happens, so never rely on it.

Integer division **truncates toward zero**: \`7 / 2\` is 3 and \`-7 / 2\` is -3, and \`-7 % 2\` is -1.` },
      { type: "code", language: "text", caption: "A complete C program", code: `#include <stdio.h>

int main(void) {
    int count = 7;
    unsigned char small = 250;    /* 1 byte: 0 to 255 */
    small = small + 10;           /* 260 wraps to 260 - 256 = 4 */
    printf("%d %d\\n", count / 2, small);
    return 0;
}` },
      { type: "exercise", exercise: {
        id: "ll-c-fill-output", kind: "fill",
        prompt: "What does the program above print?",
        template: "___ ___",
        blanks: [["3"], ["4"]],
        hints: ["7 / 2 is integer division.", "An unsigned char holds 0 to 255, so 260 wraps around."],
        explanation: "7 / 2 truncates to 3, and 250 + 10 = 260 wraps to 4 in an unsigned 8-bit value.",
      } },
      { type: "exercise", exercise: {
        id: "ll-c-order-build", kind: "order",
        prompt: "Put the build steps of a C program in order.",
        items: ["Preprocessor", "Compiler", "Assembler", "Linker"],
        hints: ["#include is dealt with before the C is even parsed.", "Libraries are joined in at the very end."],
        explanation: "The preprocessor expands includes and macros, the compiler produces assembly, the assembler produces object code, and the linker joins it all into an executable.",
      } },
      { type: "text", md: `### Strings are arrays

C has no string type. A string is an array of \`char\` ending with a **null terminator**, the byte \`'\\0'\` (value 0). Functions like \`strlen\` and \`printf\` keep reading until they hit it.

\`\`\`
char name[] = "cat";   /* 4 bytes: 'c' 'a' 't' '\\0' */
\`\`\`

\`sizeof(name)\` is 4 but \`strlen(name)\` is 3. Forget the terminator, or write past the end of an array, and C won't stop you: the program reads or overwrites whatever happens to be next in memory. That's the root of the **buffer overflow**, one of the most exploited bugs in history.` },
      { type: "exercise", exercise: {
        id: "ll-c-mcq-sizeof", kind: "mcq",
        prompt: "Given `char word[] = \"pawprint\";`, what is `sizeof(word)`?",
        options: ["8", "9", "4", "It depends on the compiler"], answer: 1,
        hints: ["Count the letters, then remember the terminator."],
        explanation: "\"pawprint\" has 8 characters, plus the '\\0' terminator: 9 bytes.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ll-c-cp-div", kind: "fill",
          prompt: "In C, with int operands:",
          template: "-9 / 4 = ___ and -9 % 4 = ___",
          blanks: [["-2"], ["-1"]],
          hints: ["Division truncates toward zero.", "a == (a / b) * b + a % b always holds."],
          explanation: "-9 / 4 = -2.25, truncated toward zero to -2. Then -9 = (-2)(4) + r, so r = -1.",
        },
        { id: "ll-c-cp-ub", kind: "mcq",
          prompt: "`int a[10];` What happens when a program reads `a[10]`?",
          options: ["C throws an index-out-of-range error", "It reads a[0], wrapping around", "Undefined behaviour: it reads whatever memory comes after the array, or crashes, or worse", "The compiler always refuses to compile it"], answer: 2,
          hints: ["Valid indices run from 0 to 9.", "C doesn't check array bounds at run time."],
          explanation: "a[10] is one past the end. C has no bounds checks, so this is undefined behaviour: it may return junk, crash, or appear to work.",
        },
        { id: "ll-c-cp-printf", kind: "match",
          prompt: "Match each printf format specifier to what it prints.",
          pairs: [["%d", "A signed int in decimal"], ["%c", "A single character"], ["%s", "A null-terminated string"], ["%x", "An unsigned int in hexadecimal"]],
          hints: ["d for decimal, c for char, s for string, x for hex."],
          explanation: "%d prints a signed decimal int, %c a char, %s reads characters until '\\0', and %x prints in hex.",
        },
      ] },
    ],
  },
  {
    id: "ll-pointers", subjectId: "low-level-programming", moduleId: "pointers-and-memory", version: 1,
    title: "Pointers, the stack and the heap", minutes: 45,
    summary: "Addresses and dereferencing, pointer arithmetic and arrays, passing by pointer, and managing heap memory with malloc and free without leaks or dangling pointers.",
    concepts: ["pointer", "memory address", "dereference", "pointer arithmetic", "call stack", "heap memory", "malloc", "free", "memory leak", "dangling pointer", "NULL pointer"],
    blocks: [
      { type: "text", md: `Every variable lives at an **address** in memory. A **pointer** is a variable that holds an address.

- \`&x\` gives the address of x.
- \`*p\` **dereferences** p: it is the value at the address p holds.
- \`int *p\` declares p as a pointer to an int.

\`\`\`
int x = 5;
int *p = &x;   /* p holds x's address */
*p = 8;        /* writes 8 into x */
\`\`\`

### Pointer arithmetic and arrays

Adding 1 to a pointer moves it by **one element**, not one byte: \`p + 1\` on an \`int *\` adds \`sizeof(int)\`, usually 4 bytes. An array's name turns into a pointer to its first element, and \`a[i]\` means exactly \`*(a + i)\`.` },
      { type: "code", language: "text", caption: "Walking an array with a pointer", code: `int a[4] = {10, 20, 30, 40};
int *p = a;                 /* points to a[0] */
p = p + 2;                  /* now points to a[2] */
*p = 99;                    /* a is now {10, 20, 99, 40} */
printf("%d\\n", *(p - 1));  /* prints 20 */` },
      { type: "exercise", exercise: {
        id: "ll-ptr-fill-arith", kind: "fill",
        prompt: "`int *p` holds the address 0x1000, and an int is 4 bytes. Answer in hex.",
        template: "p + 3 holds ___",
        blanks: [["0x100C", "0x100c", "100C", "100c"]],
        hints: ["Pointer arithmetic counts elements, not bytes.", "3 ints are 12 bytes, which is 0xC."],
        explanation: "p + 3 moves 3 × 4 = 12 bytes: 0x1000 + 0xC = 0x100C.",
      } },
      { type: "text", md: `### Passing by pointer

C passes arguments **by value**: a function gets copies. To change the caller's variables, pass their addresses:

\`\`\`
void swap(int *x, int *y) {
    int t = *x;
    *x = *y;
    *y = t;
}
/* called as swap(&a, &b); */
\`\`\`

### Stack and heap

- **Local variables** live on the **stack**. They're created when a function is called and disappear when it returns, automatically.
- **Heap** memory comes from \`malloc\` and stays until you call \`free\`. Use it when the size is only known at run time, or the data must outlive the function.

\`\`\`
int *nums = malloc(n * sizeof *nums);
if (nums == NULL) { /* out of memory */ }
/* ... use nums[0] to nums[n - 1] ... */
free(nums);
nums = NULL;
\`\`\`

The classic mistakes:

- **Memory leak**: losing the last pointer to heap memory without freeing it.
- **Dangling pointer**: using memory after it has been freed, or keeping a pointer to a local variable after its function returns.
- **Double free**: freeing the same block twice.

\`free(NULL)\` is allowed and does nothing, which is why setting a pointer to NULL after freeing it is a good habit.` },
      { type: "exercise", exercise: {
        id: "ll-ptr-mcq-swap", kind: "mcq",
        prompt: "Which function can actually swap the caller's two ints?",
        options: ["void swap(int x, int y)", "void swap(int *x, int *y)", "int swap(int x, int y)", "void swap(int x[], int y)"], answer: 1,
        hints: ["Arguments are copies. The function needs to know where the originals live."],
        explanation: "Only with pointers can swap write through to the caller's variables. With plain ints it swaps its own copies, which vanish when it returns.",
      } },
      { type: "exercise", exercise: {
        id: "ll-ptr-mcq-local", kind: "mcq",
        prompt: "What's wrong with this function?\n\n```\nint *make_counter(void) {\n    int count = 0;\n    return &count;\n}\n```",
        options: ["Nothing: it's fine", "It returns a pointer to a local variable, which no longer exists once the function returns", "It leaks memory", "count should be unsigned"], answer: 1,
        hints: ["Where does count live, and for how long?"],
        explanation: "count is on the stack and is gone when make_counter returns, so the pointer dangles. Allocate it with malloc, or have the caller pass in a pointer to their own variable.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ll-ptr-cp-deref", kind: "fill",
          prompt: "```\nint x = 5;\nint *p = &x;\n*p = *p * 2;\nint y = *p + x;\n```",
          template: "x = ___ and y = ___",
          blanks: [["10"], ["20"]],
          hints: ["*p is x itself, so the third line doubles x.", "Then y = x + x."],
          explanation: "*p = *p * 2 sets x to 10. y = *p + x = 10 + 10 = 20.",
        },
        { id: "ll-ptr-cp-bugs", kind: "multi",
          prompt: "Which of these are bugs? Select all that apply.",
          options: ["Reading a heap block after free-ing it", "Calling free twice on the same pointer", "Calling free(NULL)", "In a loop, calling malloc each time round and overwriting the only pointer to the previous block"],
          answers: [0, 1, 3],
          hints: ["One of these is explicitly allowed by the C standard."],
          explanation: "Use after free and double free are undefined behaviour, and losing pointers in a loop leaks memory each time round. free(NULL) is defined to do nothing.",
        },
        { id: "ll-ptr-cp-match", kind: "match",
          prompt: "Match each variable to where it lives.",
          pairs: [["int n = 3; inside a function", "The stack"], ["The block returned by malloc(64)", "The heap"], ["A global variable", "Static data, for the whole run"]],
          hints: ["Which ones disappear when a function returns?"],
          explanation: "Locals live on the stack for one call, malloc'd memory on the heap until freed, and globals in a static data area for the whole program.",
        },
      ] },
    ],
  },
  {
    id: "ll-assembly", subjectId: "low-level-programming", moduleId: "assembly-and-calling-conventions", version: 1,
    title: "Assembly and calling conventions", minutes: 40,
    summary: "Reading RISC-V assembly for small C functions: argument and return registers, jal and ret, saving the return address and using the stack.",
    concepts: ["assembly language", "calling convention", "argument register", "return address", "stack pointer", "stack frame", "caller-saved", "callee-saved", "prologue", "epilogue"],
    blocks: [
      { type: "text", md: `When one function calls another, both have to agree where the arguments go, where the result comes back, and which registers each side may overwrite. That agreement is the **calling convention**. Compilers follow it, so code from different compilers and languages can call each other.

We'll use the RISC-V convention, with RV32 so registers and words are 4 bytes.

| Register | Role |
|---|---|
| \`a0\` to \`a7\` | Arguments; \`a0\` (and \`a1\`) also hold the return value |
| \`ra\` | Return address: where to go back to |
| \`sp\` | Stack pointer: the top of the stack |
| \`t0\` to \`t6\` | Temporaries: a call may overwrite them (**caller-saved**) |
| \`s0\` to \`s11\` | Saved: a function must restore them before returning (**callee-saved**) |

### Calling and returning

\`jal ra, f\` (jump and link) saves the address of the next instruction in \`ra\` and jumps to f. \`ret\` jumps back to the address in \`ra\`.

A simple function that calls nothing (a **leaf** function) can work entirely in registers:` },
      { type: "code", language: "text", caption: "int add3(int a, int b, int c) { return a + b + c; }", code: `add3:
    add  a0, a0, a1     # a0 = a + b
    add  a0, a0, a2     # a0 = a + b + c
    ret                 # back to the caller; the result is in a0` },
      { type: "exercise", exercise: {
        id: "ll-asm-fill-add3", kind: "fill",
        prompt: "A caller sets a0 = 2, a1 = 3 and a2 = 4, then runs `jal ra, add3`.",
        template: "When add3 returns, a0 = ___",
        blanks: [["9"]],
        hints: ["Follow the two add instructions."],
        explanation: "a0 = 2 + 3 = 5, then 5 + 4 = 9. The caller finds the result in a0.",
      } },
      { type: "exercise", exercise: {
        id: "ll-asm-match-regs", kind: "match",
        prompt: "Match each register to its role in the RISC-V calling convention.",
        pairs: [["a0", "First argument and the return value"], ["ra", "Address to return to"], ["sp", "Top of the stack"], ["t0", "Temporary that a call may overwrite"], ["s0", "Saved register the callee must restore"]],
        hints: ["a for argument, t for temporary, s for saved."],
        explanation: "Arguments and results go in a-registers, ra holds the return address, sp marks the stack top, t-registers are caller-saved and s-registers are callee-saved.",
      } },
      { type: "text", md: `### Functions that call functions

A call overwrites \`ra\`. So a function that calls another must **save its own ra** first, on the stack, and restore it before returning. The stack grows **downwards**, toward lower addresses: subtracting from \`sp\` makes room, adding gives it back.` },
      { type: "code", language: "text", caption: "int square_plus_one(int x) { return square(x) + 1; }", code: `square_plus_one:
    addi sp, sp, -16    # prologue: make room on the stack
    sw   ra, 12(sp)     # save our return address
    jal  ra, square     # a0 = square(a0); this overwrites ra
    addi a0, a0, 1      # a0 = square(x) + 1
    lw   ra, 12(sp)     # epilogue: restore our return address
    addi sp, sp, 16     # give the stack space back
    ret` },
      { type: "callout", tone: "info", title: "Why 16 bytes?", md: "The RISC-V convention keeps sp a multiple of 16, so the frame is rounded up even though only 4 bytes are used here." },
      { type: "exercise", exercise: {
        id: "ll-asm-mcq-ra", kind: "mcq",
        prompt: "What would happen if square_plus_one skipped saving and restoring ra?",
        options: ["Nothing: ret always knows where to go", "Its ret would jump back into square_plus_one, to the instruction after the jal, and loop forever", "square would return the wrong value", "The stack would overflow immediately"], answer: 1,
        hints: ["What does jal ra, square put into ra?"],
        explanation: "jal overwrites ra with the address of the addi after it. Without restoring the original ra, ret jumps back there instead of to the real caller, and the function runs its tail again and again.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ll-asm-cp-order", kind: "order",
          prompt: "Put the parts of a non-leaf function in order.",
          items: ["Subtract from sp to make a stack frame", "Store ra in the frame", "Call the other function with jal", "Load ra back from the frame", "Add to sp to free the frame", "ret"],
          hints: ["The prologue and epilogue mirror each other."],
          explanation: "Prologue: grow the stack, save ra. Body: make the call. Epilogue: restore ra, shrink the stack, return.",
        },
        { id: "ll-asm-cp-saved", kind: "mcq",
          prompt: "A function keeps a value in t0 and then calls another function. It needs that value afterwards. What should it do?",
          options: ["Nothing: the callee will preserve t0", "Save t0 on the stack before the call, or keep the value in an s-register instead", "Put the value in ra", "Put the value in a0"], answer: 1,
          hints: ["t-registers are caller-saved."],
          explanation: "The callee is allowed to overwrite t0, so the caller must save it, or use an s-register (which it then saves and restores itself, since it's a callee too).",
        },
        { id: "ll-asm-cp-stack", kind: "fill",
          prompt: "sp holds 0x7FF0 at the start of square_plus_one.",
          template: "After `addi sp, sp, -16`, sp = ___, and ra is saved at address ___.",
          blanks: [["0x7FE0", "0x7fe0", "7FE0", "7fe0"], ["0x7FEC", "0x7fec", "7FEC", "7fec"]],
          hints: ["16 in hex is 0x10.", "12(sp) is sp + 12, and 12 is 0xC."],
          explanation: "0x7FF0 − 0x10 = 0x7FE0. ra goes at 12(sp) = 0x7FE0 + 0xC = 0x7FEC.",
        },
      ] },
    ],
  },
];

/** Tutor walkthroughs for the exercises above: how to approach each one, never the answer. */
export const ceWalkthroughs: Record<string, Walkthrough> = {
  /* Karnaugh maps */
  "dl-km-order-gray": {
    approach: ["Start at 00.", "At each step, flip exactly one bit to reach a label you haven't used yet.", "Check that the last label also differs from 00 in one bit, so the map can wrap around."],
    traps: ["Counting in ordinary binary (00, 01, 10, 11): going from 01 to 10 flips two bits."],
  },
  "dl-km-mcq-size": {
    approach: ["Recall why groups work: each doubling lets exactly one variable drop out.", "So list the sizes you get by doubling from 1."],
    traps: ["Thinking any even number works because it 'pairs up'."],
  },
  "dl-km-fill-3var": {
    approach: ["Write each minterm number as three bits, A first.", "Put the four 1s on a 3-variable map and see what shape they make.", "Look down each bit position: which variable keeps the same value in all four?"],
    traps: ["Keeping a variable that changes inside the group.", "Writing the answer as a sum of four terms instead of one group."],
  },
  "dl-km-mcq-dontcare": {
    approach: ["Place the 1s and the Xs on the map.", "Ask whether treating some Xs as 1s would let you draw a bigger group.", "Read off the variables that stay fixed in that group."],
    traps: ["Treating don't-cares as 0s and stopping at a correct but larger answer.", "Thinking every X has to be covered."],
    afterwards: "Don't-cares are free: they only ever make the circuit smaller or leave it the same.",
  },
  "dl-km-circuit": {
    approach: ["Write the four minterms in binary and place them on the map.", "Find two groups of 2 and read a product term from each.", "Build each product with an AND gate (adding a NOT where a variable is primed), then OR the two together."],
    traps: ["Building all four minterms separately: it works but uses far more gates.", "Forgetting the NOT gate for a primed variable."],
    afterwards: "Fewer, larger groups mean fewer and smaller gates: the K-map is directly a way of saving hardware.",
  },
  "dl-km-cp-corners": {
    approach: ["Write each minterm as four bits, ABCD.", "Find where each sits on a 4-variable map: rows are AB, columns are CD, both in Gray order.", "Remember the map wraps around both ways. Then see which bits stay fixed."],
    traps: ["Missing that the corners are adjacent, and giving two or four separate terms."],
  },
  "dl-km-cp-eight": {
    approach: ["Split the minterms by their top two bits (AB) to see which rows they fill.", "Check whether those rows are adjacent, counting the wrap-around.", "A group of 8 leaves one variable: find the one that never changes."],
    traps: ["Treating the two rows as separate groups of 4."],
  },
  "dl-km-cp-bd": {
    approach: ["Write the four minterms in binary.", "Compare each bit position across all four.", "Keep only the variables that never change, plain or primed as their value says."],
    traps: ["Keeping A or C, which take both values."],
  },

  /* Instruction sets */
  "ca-isa-match-modes": {
    approach: ["For each instruction, ask where the highlighted value physically is.", "Inside the instruction bits? In a register? In memory at a computed address? Or an offset from where this instruction sits?"],
    traps: ["Mixing up the base register (sp) with the memory word it helps locate."],
  },
  "ca-isa-fill-addr": {
    approach: ["The address is the register's value plus the number in front of the brackets.", "Convert the offset to hex before adding."],
    traps: ["Adding 12 as if it were 0x12.", "Thinking the instruction reads from the address 12 itself."],
  },
  "ca-isa-order-inc": {
    approach: ["Remember the one rule of a load/store machine: arithmetic only works on registers.", "So the value has to come into a register, change, and go back."],
  },
  "ca-isa-cp-x0": {
    approach: ["Recall what x0 always contains.", "Work out the first instruction, write down x5, then use it in the second."],
    traps: ["Thinking addi reads x0's 'previous' value, which is always the same anyway."],
  },
  "ca-isa-cp-risc": {
    approach: ["Think about what makes instructions easy to decode and pipeline.", "Go through the options one by one: is it a 'keep each instruction simple' idea, or a 'do more in one instruction' idea?"],
    traps: ["Picking memory operands for arithmetic, which is the opposite of load/store."],
  },
  "ca-isa-cp-isa": {
    approach: ["Separate what software can see (the ISA) from how the chip is built inside (the microarchitecture).", "Ask which of those two the deeper pipeline and bigger caches belong to."],
  },

  /* Pipelining */
  "ca-pipe-order": {
    approach: ["Follow one instruction's life: it must be fetched, understood, carried out, may touch memory, and finally its result is saved."],
  },
  "ca-pipe-fill-cycles": {
    approach: ["Draw the first instruction going through every stage: how many cycles?", "After it, how often does another instruction finish?", "Add the two parts."],
    traps: ["Multiplying stages by instructions, which is the unpipelined time.", "Forgetting that the first instruction has to fill the pipeline."],
  },
  "ca-pipe-match": {
    approach: ["Ask what each hazard waits on: a value, a decision about which instruction is next, or a piece of hardware."],
  },
  "ca-pipe-mcq-loaduse": {
    approach: ["Mark the stage where a load's data first exists.", "Mark the stage where the add needs it.", "Count how many cycles apart those are, if the add follows straight on."],
    traps: ["Assuming forwarding removes every data hazard.", "Assuming the add must wait for write back, which ignores forwarding."],
    afterwards: "That's why compilers try to schedule an unrelated instruction straight after a load.",
  },
  "ca-pipe-cp-speedup": {
    approach: ["Unpipelined: every instruction takes the full time, one after another.", "Pipelined: use k + (n − 1) cycles, then multiply by the clock period."],
    traps: ["Using 5 ns per stage in the pipelined case: the pipeline clock is 1 ns."],
    afterwards: "As n grows, the speedup gets closer to the number of stages, but never quite reaches it.",
  },
  "ca-pipe-cp-fwd": {
    approach: ["For each option, ask when the needed value or decision becomes available.", "Forwarding only helps if the value already exists in time for the next instruction's execute stage."],
  },
  "ca-pipe-cp-reduce": {
    approach: ["For each option, ask: does this avoid waiting, or does it just change the clock?", "Think about what a wrong branch guess costs in a longer pipeline."],
    traps: ["Assuming 'more stages' always means faster: the clock gets quicker but each mistake costs more cycles."],
  },

  /* C fundamentals */
  "ll-c-fill-output": {
    approach: ["Work out the integer division first: C drops the fraction.", "For the unsigned char, the largest value is 255. Find what's left after wrapping past it."],
    traps: ["Printing 3.5: both operands are ints, so the result is an int.", "Expecting 260: one byte can't hold it."],
  },
  "ll-c-order-build": {
    approach: ["Ask what each tool takes in and what it produces.", "Text with #include → plain C → assembly → object code → executable."],
  },
  "ll-c-mcq-sizeof": {
    approach: ["Count the characters in the string literal.", "Remember what C quietly adds to the end of every string literal."],
    traps: ["Confusing sizeof with strlen."],
  },
  "ll-c-cp-div": {
    approach: ["Do the division on paper and drop the fraction, rounding toward zero.", "Use a = (a / b) * b + a % b to find the remainder."],
    traps: ["Rounding toward negative infinity, as Python's // does."],
  },
  "ll-c-cp-ub": {
    approach: ["List the valid indices of a 10-element array.", "Then recall whether C checks indices when the program runs."],
    traps: ["Expecting an exception, as in Python or Java."],
  },
  "ll-c-cp-printf": {
    approach: ["Each specifier letter is a hint: d, c, s, x.", "Match the letter to the kind of value it would stand for."],
  },

  /* Pointers */
  "ll-ptr-fill-arith": {
    approach: ["Pointer arithmetic moves in elements, so multiply by the element size first.", "Convert the byte count to hex and add it to the address."],
    traps: ["Adding 3 bytes instead of 3 ints."],
  },
  "ll-ptr-mcq-swap": {
    approach: ["Remember that C copies arguments into the function.", "Which signature gives the function a way to reach the caller's own variables?"],
  },
  "ll-ptr-mcq-local": {
    approach: ["Ask where count is stored.", "Then ask what happens to that storage when make_counter returns."],
    traps: ["Thinking it's fine because it often seems to work in a quick test."],
  },
  "ll-ptr-cp-deref": {
    approach: ["Replace every *p with x, since p points to x.", "Then trace the lines in order, updating x as you go."],
    traps: ["Thinking *p is a separate copy of x."],
  },
  "ll-ptr-cp-bugs": {
    approach: ["For each option, ask: does it touch memory that's no longer ours, release something twice, or lose track of memory?", "One option is explicitly defined by the C standard to do nothing."],
  },
  "ll-ptr-cp-match": {
    approach: ["Ask how long each one lives: one function call, until free, or the whole program."],
  },

  /* Assembly */
  "ll-asm-fill-add3": {
    approach: ["Trace the two adds, writing a0 down after each one."],
  },
  "ll-asm-match-regs": {
    approach: ["Use the letters: a for argument, t for temporary, s for saved.", "ra and sp are named after what they hold."],
  },
  "ll-asm-mcq-ra": {
    approach: ["Write down what ra holds before and after the jal.", "Then follow where ret would jump to."],
    traps: ["Thinking ret somehow remembers the original caller."],
    afterwards: "This is why every non-leaf function saves ra: the call instruction itself overwrites it.",
  },
  "ll-asm-cp-order": {
    approach: ["The prologue sets up, the body does the work, the epilogue undoes the prologue in reverse.", "You can't save ra into a stack frame that doesn't exist yet."],
  },
  "ll-asm-cp-saved": {
    approach: ["Recall who is responsible for t-registers across a call: the caller or the callee.", "Then pick the option that keeps the value safe."],
    traps: ["Assuming every register survives a call."],
  },
  "ll-asm-cp-stack": {
    approach: ["Convert 16 to hex and subtract it from sp.", "The save address is the new sp plus the offset in front of the brackets."],
    traps: ["Adding instead of subtracting: the stack grows down.", "Using the old sp for the save address."],
  },
};
