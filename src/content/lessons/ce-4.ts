import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Computer Engineering, part four: cache design in depth, the single-cycle datapath, and analog basics with op-amps. */
export const ceLessons4: Lesson[] = [
  /* ---------------- Memory systems: cache design ---------------- */
  {
    id: "ms-cache-design", subjectId: "memory-systems", moduleId: "cache-design", version: 1,
    title: "Cache design: mapping, replacement and writes", minutes: 45,
    summary: "Where a block may live in a cache, how an address splits into tag, index and offset, which line to evict, what happens on a write, and the average access time of a two-level cache.",
    concepts: ["direct-mapped cache", "set-associative cache", "fully associative cache", "cache tag", "cache index", "block offset", "conflict miss", "LRU", "write-through", "write-back", "dirty bit", "write-allocate", "multilevel cache"],
    blocks: [
      { type: "text", md: `A cache holds copies of memory in fixed-size **blocks** (also called lines), often 64 bytes. Designing one means answering four questions: where can a block go, how do we find it, what do we throw out, and what happens on a write?

### Where can a block go?

- **Direct-mapped**: each block has exactly **one** place it can go. Simple and fast, but two busy blocks that map to the same place keep evicting each other.
- **Fully associative**: a block can go **anywhere**. No clashes, but every lookup must compare against every line, which is slow and power-hungry for big caches.
- **N-way set-associative**: the cache is split into **sets** of N lines. A block maps to one set and can sit in any of its N lines. Real L1 caches are usually 4- to 12-way.

Direct-mapped is just 1-way set-associative, and fully associative is one set holding every line.

### Splitting the address

The cache reads three fields out of every address:

| Field | Bits | Job |
|---|---|---|
| **Tag** | what's left | identifies which block is stored in a line |
| **Index** | $\\log_2(\\text{sets})$ | picks the set |
| **Offset** | $\\log_2(\\text{block size})$ | picks the byte inside the block |

$$\\text{sets} = \\frac{\\text{cache size}}{\\text{block size} \\times \\text{ways}}$$

Example: 32-bit addresses, a 16 KiB, 4-way cache with 64-byte blocks. There are 16384 / 64 = 256 lines, so 256 / 4 = **64 sets**. Offset = 6 bits ($2^6$ = 64), index = 6 bits ($2^6$ = 64), tag = 32 − 6 − 6 = **20 bits**.

A lookup uses the index to choose a set, compares the tag against every **valid** line in that set at once, and on a match uses the offset to pick out the bytes.

### Why misses happen: the three Cs

- **Compulsory**: the first touch of a block. Nothing can avoid it (except prefetching).
- **Capacity**: the program's working set is bigger than the cache.
- **Conflict**: there was room in the cache, but too many busy blocks mapped to the same set. More associativity removes these.

### What to evict

When a set is full, the **replacement policy** picks a victim. **LRU** (least recently used) evicts the line untouched the longest; a 2-way set needs only one bit to track it. Highly associative caches use cheaper approximations, or even random choice.

### Writes

- **Write-through**: every store updates the cache *and* the next level. Memory is always current, but traffic is heavy, so a write buffer absorbs it.
- **Write-back**: a store updates only the cache and sets the line's **dirty bit**. The block is written to the next level only when it's evicted. Repeated writes to one line cost one write-back.

On a write **miss**:

- **Write-allocate** loads the block into the cache, then writes it (usual with write-back).
- **No-write-allocate** sends the store straight to the next level (usual with write-through).

### Two levels

An L1 miss goes to L2, and an L2 miss goes to memory:

$$\\text{AMAT} = t_{L1} + m_{L1} \\times (t_{L2} + m_{L2} \\times t_{\\text{mem}})$$

Here $m_{L2}$ is L2's **local** miss rate: the share of L1 misses that also miss in L2. With a 1 ns L1, a 5% L1 miss rate, a 10 ns L2, a 20% local L2 miss rate and 100 ns memory: AMAT = 1 + 0.05 × (10 + 0.2 × 100) = 1 + 0.05 × 30 = **2.5 ns**.` },
      { type: "exercise", exercise: {
        id: "ms-cd-fill-split", kind: "fill",
        prompt: "A direct-mapped cache holds 32 KiB in 64-byte blocks. Addresses are 32 bits.",
        template: "Offset: ___ bits. Index: ___ bits. Tag: ___ bits.",
        blanks: [["6"], ["9"], ["17"]],
        hints: ["Offset bits come from the block size.", "Direct-mapped means one line per set, so sets = lines = cache size / block size.", "The tag is whatever is left of the 32 bits."],
        explanation: "64-byte blocks need 6 offset bits. 32768 / 64 = 512 lines, and with one line per set that's 512 sets, so 9 index bits. 32 − 6 − 9 = 17 tag bits.",
      } },
      { type: "exercise", exercise: {
        id: "ms-cd-mcq-conflict", kind: "mcq",
        prompt: "A loop reads `a[i]` and then `b[i]`. In a direct-mapped cache, the two arrays happen to map to the same index for every i, so every access misses even though the cache is mostly empty. What kind of miss is this, and what would fix it best?",
        options: ["Compulsory misses: prefetch the arrays", "Capacity misses: buy a bigger cache", "Conflict misses: a 2-way set-associative cache", "Coherence misses: use write-through"], answer: 2,
        hints: ["The cache has plenty of free room. So is the problem size, or where the blocks are allowed to go?"],
        explanation: "The blocks collide in one place while the rest of the cache sits empty: conflict misses. With 2 ways, a[i]'s block and b[i]'s block can share the set.",
      } },
      { type: "exercise", exercise: {
        id: "ms-cd-match-write", kind: "match",
        prompt: "Match each term to what it does.",
        pairs: [["Write-through", "Every store also goes to the next level"], ["Write-back", "Stores stay in the cache until the line is evicted"], ["Dirty bit", "Marks a line that's newer than the copy in memory"], ["Write-allocate", "On a write miss, the block is fetched into the cache first"]],
        hints: ["Two of these are about when memory gets updated; one is about write misses; one is a single bit per line."],
        explanation: "Write-through updates both levels on every store. Write-back delays memory until eviction, which is why it needs a dirty bit to know which lines must be written out. Write-allocate decides what a write miss does.",
      } },
      { type: "exercise", exercise: {
        id: "ms-cd-order-lookup", kind: "order",
        prompt: "Put the steps of a set-associative cache lookup in order.",
        items: ["Split the address into tag, index and offset", "Use the index to choose a set", "Compare the tag with every valid line in that set", "On a hit, use the offset to pick the bytes from the block"],
        hints: ["You can't choose a set before you know the index."],
        explanation: "The address is split first; the index selects one set; all its lines' tags are compared in parallel; on a hit the offset selects the bytes.",
      } },
      { type: "exercise", exercise: {
        id: "ms-cd-fill-lru", kind: "fill",
        prompt: "In a 2-way set with LRU replacement, starting empty, the program touches blocks A, B, A, C, B, all of which map to this set.",
        template: "That's ___ hit(s), and at the end the set holds C and ___.",
        blanks: [["1", "one"], ["B"]],
        hints: ["Go one access at a time and write down both lines and which was used least recently.", "When C arrives, which of A and B was used longer ago?"],
        explanation: "A misses, B misses, A hits (now B is least recent). C misses and evicts B. B misses and evicts A, which is now least recent. One hit, and the set ends with C and B.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ms-cd-cp-sets", kind: "fill",
          prompt: "A 64 KiB, 4-way set-associative cache uses 32-byte blocks and 32-bit addresses.",
          template: "It has ___ sets, and each tag is ___ bits.",
          blanks: [["512"], ["18"]],
          hints: ["Lines = cache size / block size. Sets = lines / ways.", "Offset bits from the block size, index bits from the number of sets; the tag is the rest."],
          explanation: "65536 / 32 = 2048 lines, / 4 ways = 512 sets. Offset 5 bits, index 9 bits, so the tag is 32 − 5 − 9 = 18 bits.",
        },
        { id: "ms-cd-cp-amat", kind: "fill",
          prompt: "L1: 1 ns hit time, 4% miss rate. L2: 12 ns hit time, 25% local miss rate. Main memory: 80 ns.",
          template: "AMAT = ___ ns",
          blanks: [["2.28"]],
          hints: ["Work from the inside out: what does an L1 miss cost on average?", "An L1 miss costs the L2 time, plus the L2 miss rate times memory."],
          explanation: "An L1 miss costs 12 + 0.25 × 80 = 32 ns on average. AMAT = 1 + 0.04 × 32 = 2.28 ns.",
        },
        { id: "ms-cd-cp-wb", kind: "multi",
          prompt: "Which are true of a write-back cache? Choose all that apply.",
          options: ["Each line needs a dirty bit", "Every store is sent to main memory straight away", "Evicting a dirty line costs a write to the next level", "Ten stores to the same line can cost a single memory write", "Main memory always holds the latest value"],
          answers: [0, 2, 3],
          hints: ["In write-back, when does memory find out about a store?"],
          explanation: "Write-back keeps stores in the cache, marks the line dirty, and writes it out once, on eviction. Until then memory is out of date, which is the price for far less traffic.",
        },
      ] },
    ],
  },

  /* ---------------- Computer architecture: the datapath and control ---------------- */
  {
    id: "ca-datapath-control", subjectId: "computer-architecture", moduleId: "the-datapath-and-fetch-decode-execute", version: 1,
    title: "The single-cycle datapath and its control signals", minutes: 40,
    summary: "The hardware an instruction actually flows through: the register file, ALU, memories and multiplexers, the control signals that steer them for each instruction, and why the slowest instruction sets the clock.",
    concepts: ["datapath", "register file", "multiplexer", "sign extension", "control unit", "control signal", "single-cycle processor", "critical path"],
    blocks: [
      { type: "text", md: `The fetch–decode–execute cycle describes *what* a processor does. The **datapath** is the hardware it does it with. Here's a simple RISC-V processor where every instruction finishes in one clock cycle: a **single-cycle processor**.

### The parts

- **PC**: the program counter, a register holding the current instruction's address.
- **Instruction memory**: reads the instruction at the PC.
- **Register file**: 32 registers with **two read ports** (for rs1 and rs2) and **one write port** (for rd). Reads happen any time; the write happens at the clock edge if **RegWrite** is 1.
- **Immediate generator**: pulls the constant out of the instruction and **sign-extends** it to 32 bits, copying its top bit leftwards so −4 stays −4.
- **ALU**: adds, subtracts, compares, ANDs. Its **Zero** output says whether the result is 0, which is how \`beq\` checks equality.
- **Data memory**: read by loads, written by stores.
- **Multiplexers** choose between two sources wherever a part's input depends on the instruction.

### Three multiplexers

| Mux | Chooses between | Steered by |
|---|---|---|
| ALU's second input | register rs2, or the immediate | **ALUSrc** |
| Value written to rd | ALU result, or data loaded from memory | **MemtoReg** |
| Next PC | PC + 4, or the branch target | **Branch** AND **Zero** |

### Control

The **control unit** reads the opcode and sets the **control signals**:

| Signal | \`add\` | \`lw\` | \`sw\` | \`beq\` |
|---|---|---|---|---|
| RegWrite | 1 | 1 | 0 | 0 |
| ALUSrc | 0 | 1 | 1 | 0 |
| MemRead | 0 | 1 | 0 | 0 |
| MemWrite | 0 | 0 | 1 | 0 |
| MemtoReg | 0 | 1 | X | X |
| Branch | 0 | 0 | 0 | 1 |

X means "don't care": \`sw\` and \`beq\` write no register, so it doesn't matter what MemtoReg picks. A separate **ALU control** turns the instruction's function bits into the exact ALU operation (add for \`lw\` and \`sw\` to form the address, subtract for \`beq\`).

### How fast can it go?

Every instruction gets one cycle, so the clock must fit the **slowest** one. For \`lw\`, the signal goes through every part in turn:

instruction memory → register read → ALU → data memory → register write

With 200 ps for each memory, 100 ps to read registers, 150 ps for the ALU and 50 ps of register setup, \`lw\` needs 200 + 100 + 150 + 200 + 50 = **700 ps**. An \`add\` would be done in 500 ps but still waits the full 700. That wasted time on the **critical path** is why real processors are pipelined: cut the path into stages and clock each stage.` },
      { type: "exercise", exercise: {
        id: "ca-dp-match-signals", kind: "match",
        prompt: "Match each control signal to what it does when it's 1.",
        pairs: [["RegWrite", "Writes a result into the register file"], ["ALUSrc", "Feeds the immediate, not rs2, into the ALU"], ["MemtoReg", "Writes back the loaded data, not the ALU result"], ["MemWrite", "Stores a value into data memory"]],
        hints: ["Read each name as a phrase: Reg-Write, ALU-Source, Memory-to-Register, Memory-Write."],
        explanation: "The names say what they steer: RegWrite enables the register write port, ALUSrc picks the ALU's second operand, MemtoReg picks what's written back, and MemWrite enables a store.",
      } },
      { type: "exercise", exercise: {
        id: "ca-dp-order-lw", kind: "order",
        prompt: "Put the steps of `lw t0, 8(s1)` through the single-cycle datapath in order.",
        items: ["Read the instruction at the PC from instruction memory", "Read s1 from the register file and sign-extend the 8", "The ALU adds them to form the address", "Data memory reads the word at that address", "The word is written into t0"],
        hints: ["Follow the signal left to right: where does each part get its input from?"],
        explanation: "Fetch, then read the base register and the offset, add them in the ALU, read memory at the sum, and write the result back to the destination register.",
      } },
      { type: "exercise", exercise: {
        id: "ca-dp-fill-sw", kind: "fill",
        prompt: "Set the control signals for `sw t0, 4(s1)` (store t0 at address s1 + 4). Use 0 or 1.",
        template: "RegWrite = ___, ALUSrc = ___, MemWrite = ___",
        blanks: [["0"], ["1"], ["1"]],
        hints: ["Does a store change any register?", "Is the ALU adding two registers, or a register and a constant?"],
        explanation: "A store writes memory, not a register, so RegWrite = 0 and MemWrite = 1. The address is s1 plus the immediate 4, so ALUSrc = 1.",
      } },
      { type: "exercise", exercise: {
        id: "ca-dp-mcq-signext", kind: "mcq",
        prompt: "The 12-bit offset in `lw t0, -4(sp)` is widened to 32 bits by copying its top bit into all the new bits. Why not fill them with zeros?",
        options: ["Zeros would make the instruction slower", "Copying the sign bit keeps negative offsets negative", "The ALU only accepts odd numbers", "Zeros would change the opcode"], answer: 1,
        hints: ["What is −4 in 12-bit two's complement, and what would it become with 20 zeros in front?"],
        explanation: "−4 is 1111 1111 1100 in 12 bits. Filling with ones keeps it −4 in 32 bits; filling with zeros would turn it into 4092 and load from the wrong address.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ca-dp-cp-period", kind: "fill",
          prompt: "Instruction memory and data memory take 250 ps each, reading the register file 150 ps, the ALU 200 ps, and register setup 50 ps. Ignore the multiplexers.",
          template: "The single-cycle clock period must be at least ___ ps.",
          blanks: [["900"]],
          hints: ["The clock must fit the slowest instruction. Which instruction uses every part?", "Add up the delays along a load's path."],
          explanation: "A load passes through every part: 250 + 150 + 200 + 250 + 50 = 900 ps, and every instruction must wait that long.",
        },
        { id: "ca-dp-cp-beq", kind: "mcq",
          prompt: "For `beq t0, t1, loop`, what makes the PC jump to `loop`?",
          options: ["RegWrite = 1", "Branch = 1 and the ALU's Zero output = 1", "MemRead = 1 and t0 = t1", "ALUSrc = 1"], answer: 1,
          hints: ["How does the ALU tell that two registers are equal?"],
          explanation: "The ALU subtracts t1 from t0. If they're equal the result is 0 and Zero = 1; with Branch = 1 from the control unit, the PC multiplexer takes the branch target.",
        },
        { id: "ca-dp-cp-regwrite", kind: "multi",
          prompt: "For which instructions is RegWrite = 1? Choose all that apply.",
          options: ["add", "lw", "sw", "beq", "addi"],
          answers: [0, 1, 4],
          hints: ["Which instructions name a destination register rd?"],
          explanation: "add, lw and addi all write a result into rd. sw writes memory and beq only changes the PC, so neither writes a register.",
        },
      ] },
    ],
  },

  /* ---------------- Electric circuits: analog basics and op-amps ---------------- */
  {
    id: "ec-opamps", subjectId: "electric-circuits", moduleId: "resistive-circuits-and-op-amps", version: 1,
    title: "Analog basics and op-amps", minutes: 45,
    summary: "Ohm's law, Kirchhoff's laws and the voltage divider, then the op-amp: its two golden rules with feedback, the inverting and non-inverting amplifiers, the voltage follower, saturation, and comparators.",
    concepts: ["Ohm's law", "Kirchhoff's current law", "Kirchhoff's voltage law", "voltage divider", "operational amplifier", "negative feedback", "virtual short", "inverting amplifier", "non-inverting amplifier", "voltage follower", "saturation", "comparator"],
    blocks: [
      { type: "text", md: `Digital logic treats a wire as 0 or 1, but underneath it's a voltage. Sensors, power supplies and the edges of every chip are analog, so a computer engineer needs a few circuit tools.

### Ohm's law

**Voltage** (V, in volts) pushes **current** (I, in amps) through a **resistance** (R, in ohms):

$$V = I \\times R$$

5 V across a 1 kΩ resistor drives 5 / 1000 = 0.005 A = **5 mA**.

### Kirchhoff's laws

- **Current law (KCL)**: the current flowing into a node equals the current flowing out. Charge doesn't pile up.
- **Voltage law (KVL)**: the voltages around any closed loop add up to zero. Every volt the supply gives is used up somewhere.

### The voltage divider

Two resistors in series across $V_{in}$ split it. The same current flows through both, so:

$$V_{out} = V_{in} \\times \\frac{R_2}{R_1 + R_2}$$

where $V_{out}$ is measured across $R_2$ (the one connected to ground). 9 V with $R_1$ = 2 kΩ and $R_2$ = 1 kΩ gives 9 × 1/3 = **3 V**. Dividers bring a 5 V signal down to a 3.3 V microcontroller pin, and turn a light- or temperature-dependent resistor into a voltage an ADC can read.

### The op-amp

An **operational amplifier** has two inputs, non-inverting (+) and inverting (−), and one output:

$$V_{out} = A\\,(V_+ - V_-)$$

$A$ is enormous, around 100,000. On its own that's useless as an amplifier: a millivolt difference already demands 100 V. So op-amps are almost always used with **negative feedback**, a path from the output back to the − input. With feedback, an ideal op-amp obeys two rules:

1. **No current flows into either input.**
2. **The output does whatever it takes to make $V_+ = V_-$.** This is the **virtual short**.

### Three classic circuits

**Inverting amplifier.** + is grounded, the input goes through $R_{in}$ to −, and $R_f$ runs from the output back to −. By rule 2, − sits at 0 V (a "virtual ground"), so a current $V_{in}/R_{in}$ flows in. By rule 1, all of it must continue through $R_f$:

$$V_{out} = -\\frac{R_f}{R_{in}}\\,V_{in}$$

**Non-inverting amplifier.** The input goes straight to +. $R_f$ runs from the output to −, and $R_g$ from − to ground, making a divider:

$$V_{out} = \\left(1 + \\frac{R_f}{R_g}\\right) V_{in}$$

**Voltage follower.** The output is wired straight to −, and the input to +. The gain is exactly 1, but the op-amp can supply current while drawing none from the input, so it **buffers** a weak source, such as a divider that would sag under a load.

### Limits: saturation

The output can't go beyond the supply voltages (the "rails"). Ask a ±12 V op-amp for +20 V and it **saturates** just under +12 V, and the formulas stop holding.

### The comparator

Without feedback, the huge gain is the point: the output slams to the top rail if $V_+ > V_-$ and to the bottom rail otherwise. That's a **comparator**, the bridge from analog to digital: compare a sensor voltage with a threshold and get a clean 1 or 0. Flash ADCs are a row of comparators.` },
      { type: "exercise", exercise: {
        id: "ec-oa-fill-ohm", kind: "fill",
        prompt: "An LED circuit puts 3.3 V across a 220 Ω resistor.",
        template: "The current is ___ mA.",
        blanks: [["15", "15.0"]],
        hints: ["Rearrange V = IR for I.", "Your answer comes out in amps: multiply by 1000 for milliamps."],
        explanation: "I = V / R = 3.3 / 220 = 0.015 A = 15 mA.",
      } },
      { type: "exercise", exercise: {
        id: "ec-oa-fill-divider", kind: "fill",
        prompt: "A 5 V supply feeds R1 = 10 kΩ in series with R2 = 15 kΩ to ground. The output is taken across R2.",
        template: "V_out = ___ V",
        blanks: [["3", "3.0"]],
        hints: ["Which fraction of the total resistance is R2?"],
        explanation: "V_out = 5 × 15 / (10 + 15) = 5 × 0.6 = 3 V.",
      } },
      { type: "exercise", exercise: {
        id: "ec-oa-match-circuits", kind: "match",
        prompt: "Match each op-amp circuit to how its output behaves.",
        pairs: [["Inverting amplifier", "Gain of −Rf / Rin"], ["Non-inverting amplifier", "Gain of 1 + Rf / Rg"], ["Voltage follower", "Gain of exactly 1, used as a buffer"], ["Comparator", "No feedback: the output swings to a rail"]],
        hints: ["Which one flips the sign? Which one has no feedback resistor at all?"],
        explanation: "The inverting amplifier flips the sign, the non-inverting one can never have a gain below 1, the follower is the non-inverting circuit with Rf = 0, and the comparator has no feedback.",
      } },
      { type: "exercise", exercise: {
        id: "ec-oa-mcq-vground", kind: "mcq",
        prompt: "In an inverting amplifier, + is grounded and there is negative feedback. What is the voltage at the − input?",
        options: ["Equal to V_in", "About 0 V", "Equal to V_out", "The positive supply"], answer: 1,
        hints: ["Use the second golden rule."],
        explanation: "With feedback, the output adjusts until V− equals V+. V+ is grounded, so V− sits at about 0 V: a virtual ground.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ec-oa-cp-inv", kind: "fill",
          prompt: "An inverting amplifier has R_in = 2 kΩ and R_f = 10 kΩ. The input is 0.5 V.",
          template: "V_out = ___ V",
          blanks: [["-2.5", "−2.5", "-2.50"]],
          hints: ["The gain is −R_f / R_in.", "Don't drop the sign."],
          explanation: "Gain = −10 / 2 = −5, so V_out = −5 × 0.5 = −2.5 V.",
        },
        { id: "ec-oa-cp-noninv", kind: "fill",
          prompt: "You need a non-inverting amplifier with a gain of 11, and R_g is 1 kΩ.",
          template: "R_f = ___ kΩ",
          blanks: [["10"]],
          hints: ["Set 1 + R_f / R_g equal to 11 and solve."],
          explanation: "1 + R_f / 1 kΩ = 11, so R_f / 1 kΩ = 10 and R_f = 10 kΩ.",
        },
        { id: "ec-oa-cp-sat", kind: "mcq",
          prompt: "A non-inverting amplifier with a gain of 10 runs from a ±12 V supply. The input is 2 V. What is the output?",
          options: ["20 V", "Just under +12 V: it saturates at the rail", "0 V", "−20 V"], answer: 1,
          hints: ["Work out what the formula asks for, then compare it with the supply."],
          explanation: "The formula wants 20 V, but the output can't go beyond its +12 V rail, so it saturates just under it.",
        },
        { id: "ec-oa-cp-rules", kind: "multi",
          prompt: "For an ideal op-amp with negative feedback, which are true? Choose all that apply.",
          options: ["No current flows into either input", "The output adjusts until the two inputs are at the same voltage", "The output current is always zero", "The gain is set by the resistors, not by the op-amp's own gain"],
          answers: [0, 1, 3],
          hints: ["The golden rules are about the inputs. What about the output?"],
          explanation: "The inputs draw no current and are held at the same voltage, and the resistors set the gain. The output can and does supply current: that's what makes a follower a useful buffer.",
        },
      ] },
    ],
  },
];

export const ceWalkthroughs4: Record<string, Walkthrough> = {
  /* Cache design */
  "ms-cd-fill-split": {
    approach: ["Offset bits: log₂ of the block size.", "Count the lines (cache size / block size); in a direct-mapped cache each line is its own set, so index bits are log₂ of that.", "Subtract both from the address width for the tag."],
  },
  "ms-cd-mcq-conflict": {
    approach: ["Ask whether the cache is full or just badly used.", "Then ask which design change lets two blocks with the same index live side by side."],
  },
  "ms-cd-match-write": {
    approach: ["Sort the four into 'when does memory get updated' and 'what happens on a write miss'.", "Then work out which one is a single bit kept with each line."],
  },
  "ms-cd-order-lookup": {
    approach: ["Think of the address as a set of instructions to the cache: which part does it need first?"],
  },
  "ms-cd-fill-lru": {
    approach: ["Keep a two-slot table and a note of which slot was used least recently.", "On each access, check for a hit first; on a miss, replace the least recently used slot and update the note."],
    traps: ["Evicting whichever block arrived first (that's FIFO, not LRU)."],
  },
  "ms-cd-cp-sets": {
    approach: ["Find the number of lines, then divide by the number of ways.", "Turn the block size and the set count into bit counts, and subtract from the address width."],
    traps: ["Forgetting to divide by the ways, which gives a direct-mapped answer."],
  },
  "ms-cd-cp-amat": {
    approach: ["Find the average cost of an L1 miss first: the L2 time plus the L2 miss rate times memory.", "Then use the one-level formula with that as the miss penalty."],
    traps: ["Multiplying the two miss rates together and applying them to the L2 time as well."],
  },
  "ms-cd-cp-wb": {
    approach: ["Picture ten stores to the same line, and ask at which moment memory changes."],
  },

  /* Datapath and control */
  "ca-dp-match-signals": {
    approach: ["Split each signal name into its parts and say what it connects to what."],
  },
  "ca-dp-order-lw": {
    approach: ["Follow the signal from the PC to the register file: what does each part need before it can start?"],
  },
  "ca-dp-fill-sw": {
    approach: ["Ask three questions: does a register change, where does the ALU's second operand come from, and is memory written?"],
  },
  "ca-dp-mcq-signext": {
    approach: ["Write −4 in 12-bit two's complement.", "Widen it both ways and read each result back as a 32-bit number."],
  },
  "ca-dp-cp-period": {
    approach: ["Pick the instruction that uses every part of the datapath.", "Add the delays along its path; that is the shortest safe period."],
    traps: ["Using an add instruction's path, which skips data memory."],
  },
  "ca-dp-cp-beq": {
    approach: ["Recall how the ALU tells you two numbers are equal, and which control signal says 'this is a branch'."],
  },
  "ca-dp-cp-regwrite": {
    approach: ["For each instruction, ask whether it has a destination register that changes."],
  },

  /* Op-amps */
  "ec-oa-fill-ohm": {
    approach: ["Rearrange V = IR to find I.", "Convert amps to milliamps."],
  },
  "ec-oa-fill-divider": {
    approach: ["The output voltage is the input times R2's share of the total resistance."],
    traps: ["Using R1's share instead: the output is across R2."],
  },
  "ec-oa-match-circuits": {
    approach: ["Look for the one with no feedback, and the one that flips the sign.", "Of the other two, which has nothing in its feedback path?"],
  },
  "ec-oa-mcq-vground": {
    approach: ["Apply the virtual short: with feedback, what does the output force the − input to equal?"],
  },
  "ec-oa-cp-inv": {
    approach: ["Write the gain as −R_f / R_in, then multiply by the input."],
    traps: ["Dropping the minus sign."],
  },
  "ec-oa-cp-noninv": {
    approach: ["Set the gain formula equal to the target and solve for R_f."],
  },
  "ec-oa-cp-sat": {
    approach: ["Compute what the gain formula asks for.", "Compare that with what the supply allows."],
  },
  "ec-oa-cp-rules": {
    approach: ["The two golden rules say something about the inputs only. Check each option against them."],
  },
};
