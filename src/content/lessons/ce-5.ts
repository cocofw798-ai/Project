import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Computer Engineering, part five: RC circuits, transistors and CMOS, testbenches, virtual-memory hardware, and microcontrollers. */
export const ceLessons5: Lesson[] = [
  /* ---------------- Electric circuits: capacitors and RC ---------------- */
  {
    id: "ec-rc-circuits", subjectId: "electric-circuits", moduleId: "capacitors-and-rc-circuits", version: 1,
    title: "Capacitors and RC circuits", minutes: 40,
    summary: "What a capacitor stores, why its voltage can't jump, charging and discharging through a resistor, the time constant, simple RC filters, and why every logic gate has a delay.",
    concepts: ["capacitor", "capacitance", "time constant", "RC circuit", "low-pass filter", "cutoff frequency", "decoupling capacitor", "switch debouncing"],
    blocks: [
      { type: "text", md: `A **capacitor** is two conductors separated by an insulator. Push current into it and charge builds up on its plates, along with a voltage across it.

### Charge, capacitance and current

$$Q = C \\times V$$

$C$ is the **capacitance**, in farads (F). One farad is huge; real parts are in microfarads (µF, $10^{-6}$), nanofarads (nF, $10^{-9}$) and picofarads (pF, $10^{-12}$).

The current is the rate the charge changes:

$$I = C \\frac{dV}{dt}$$

So a capacitor's voltage **can't change instantly**: that would need infinite current. That one fact explains almost everything capacitors do in circuits.

### Charging through a resistor

Connect a resistor $R$ and an empty capacitor $C$ in series to a supply $V_s$. At first the capacitor has no voltage, so the whole supply sits across the resistor and the current is at its biggest. As the capacitor charges, the current falls, and the voltage creeps up more and more slowly:

$$V_C(t) = V_s\\left(1 - e^{-t/RC}\\right)$$

The product $\\tau = RC$ is the **time constant**, in seconds:

| Time | Charged to |
|---|---|
| $1\\tau$ | 63% |
| $2\\tau$ | 86% |
| $3\\tau$ | 95% |
| $5\\tau$ | over 99%: treated as full |

10 kΩ and 100 µF give $\\tau$ = 10,000 × 0.0001 = **1 s**.

Discharging is the mirror image: $V_C(t) = V_0\\, e^{-t/RC}$, so after one time constant 37% is left.

### Combining capacitors

Capacitors combine the **opposite** way to resistors:

- **In parallel** they add: $C = C_1 + C_2$ (more plate area).
- **In series**: $\\frac{1}{C} = \\frac{1}{C_1} + \\frac{1}{C_2}$, so the total is smaller than either.

### RC filters

Take the output across the capacitor. A slow signal has time to charge it and gets through; a fast one doesn't, and is smoothed away. That's a **low-pass filter**. Its **cutoff frequency**, where the output has dropped to about 71%, is:

$$f_c = \\frac{1}{2\\pi RC}$$

Swap the two parts and take the output across the resistor, and you get a **high-pass filter**, which blocks slow changes and passes fast ones.

### Why a computer engineer cares

- **Every logic gate has a delay.** A gate's input is a small capacitance, and the transistors driving it act like a resistance. Switching means charging or emptying that capacitance through that resistance: an RC delay. Long wires add more.
- **Decoupling capacitors** (often 100 nF) sit right next to every chip's power pins and supply the sudden bursts of current when millions of transistors switch at once.
- **Switch debouncing**: a pressed button bounces for a few milliseconds. An RC filter smooths the bounces into one clean change (or the software waits it out).
- **Power-on reset**: an RC delay holds a chip in reset for a moment while the supply settles.` },
      { type: "exercise", exercise: {
        id: "ec-rc-fill-tau", kind: "fill",
        prompt: "A 4.7 kΩ resistor charges a 10 µF capacitor.",
        template: "τ = ___ ms",
        blanks: [["47", "47.0"]],
        hints: ["τ = R × C, with R in ohms and C in farads.", "Convert the answer from seconds to milliseconds."],
        explanation: "4700 × 0.00001 = 0.047 s = 47 ms.",
      } },
      { type: "exercise", exercise: {
        id: "ec-rc-mcq-3tau", kind: "mcq",
        prompt: "An empty capacitor charges through a resistor from a 5 V supply. Roughly how full is it after 3 time constants?",
        options: ["63%", "86%", "95%", "100%"], answer: 2,
        hints: ["The fraction still to go after t is e^(−t/τ)."],
        explanation: "e^(−3) ≈ 0.05, so 5% is still to go and it's about 95% charged (about 4.75 V).",
      } },
      { type: "exercise", exercise: {
        id: "ec-rc-fill-cutoff", kind: "fill",
        prompt: "An RC low-pass filter uses R = 1 kΩ and C = 1 µF.",
        template: "f_c ≈ ___ Hz (to the nearest hertz)",
        blanks: [["159"]],
        hints: ["f_c = 1 / (2πRC).", "RC = 1000 × 0.000001 = 0.001 s."],
        explanation: "1 / (2π × 0.001) = 1 / 0.00628 ≈ 159 Hz.",
      } },
      { type: "exercise", exercise: {
        id: "ec-rc-match-uses", kind: "match",
        prompt: "Match each idea to what it does.",
        pairs: [["Decoupling capacitor", "Supplies quick bursts of current right beside a chip's power pins"], ["RC low-pass filter", "Passes slow signals and smooths out fast changes"], ["Time constant τ", "The time to get 63% of the way to the final voltage"], ["Debouncing", "Turns a bouncing switch into one clean change"]],
        hints: ["Two of these are parts of a board; one is a number; one is a problem being solved."],
        explanation: "A decoupling capacitor is a tiny local reservoir; a low-pass filter smooths; τ = RC measures speed; debouncing hides switch bounce.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ec-rc-cp-discharge", kind: "fill",
          prompt: "A capacitor charged to 5 V discharges through a resistor. τ = 2 ms.",
          template: "After 2 ms it's at about ___ V (2 decimal places).",
          blanks: [["1.84", "1.8"]],
          hints: ["2 ms is exactly one time constant.", "V = V₀ × e^(−1), and e^(−1) ≈ 0.368."],
          explanation: "One time constant leaves 36.8%: 5 × 0.368 ≈ 1.84 V.",
        },
        { id: "ec-rc-cp-combine", kind: "fill",
          prompt: "You have a 10 µF and a 22 µF capacitor.",
          template: "In parallel: ___ µF. In series: ___ µF (2 decimal places).",
          blanks: [["32"], ["6.88", "6.875", "6.87"]],
          hints: ["Capacitors in parallel simply add.", "In series, use product over sum: C₁C₂ / (C₁ + C₂)."],
          explanation: "Parallel: 10 + 22 = 32 µF. Series: (10 × 22) / 32 = 220 / 32 ≈ 6.88 µF, smaller than either.",
        },
        { id: "ec-rc-cp-gate", kind: "mcq",
          prompt: "Why can't a logic gate's output switch from 0 to 1 instantly?",
          options: ["The clock hasn't ticked yet", "It has to charge the capacitance of the wires and gate inputs it drives, through its transistors' resistance", "Electrons travel slowly through copper", "Binary values need time to be decoded"], answer: 1,
          hints: ["What does a capacitor's voltage do when you try to change it suddenly?"],
          explanation: "Every gate drives a load capacitance through the resistance of its transistors. That's an RC circuit, so the output rises over a time set by RC. More fan-out or longer wires mean more capacitance and a slower gate.",
        },
      ] },
    ],
  },

  /* ---------------- Electric circuits: diodes, transistors and CMOS ---------------- */
  {
    id: "ec-transistors", subjectId: "electric-circuits", moduleId: "diodes-and-transistors", version: 1,
    title: "Diodes, transistors and CMOS gates", minutes: 45,
    summary: "Diodes and LEDs, the MOSFET as a voltage-controlled switch, how NMOS and PMOS transistors combine into CMOS inverters and NAND gates, and where a chip's power goes.",
    concepts: ["diode", "forward voltage", "flyback diode", "MOSFET", "NMOS", "PMOS", "CMOS", "pull-down network", "dynamic power"],
    blocks: [
      { type: "text", md: `Every logic gate you've drawn is built from **transistors** acting as switches. Here's how.

### Diodes

A **diode** lets current flow one way only, from anode to cathode. Conducting, a silicon diode drops about **0.7 V**, its **forward voltage**. Backwards, it blocks.

- **LEDs** are diodes that glow. Their forward voltage depends on the colour: about 2 V for red, about 3 V for blue or white. They need a series resistor to limit the current:
$$R = \\frac{V_s - V_f}{I}$$
5 V, a 2 V LED and 10 mA give $R$ = 3 / 0.01 = **300 Ω**.
- **Rectifiers** turn AC into DC.
- A **flyback diode** sits across a relay or motor coil. A coil fights any sudden change in its current, so when the transistor switches it off the coil produces a big voltage spike. The diode gives that current somewhere safe to go.

### The MOSFET

A **MOSFET** has three terminals: **gate**, **source** and **drain**. The voltage on the gate decides whether current can flow between source and drain. The gate is insulated, so it draws almost no steady current: to the circuit driving it, it looks like a small capacitor.

- **NMOS**: turns **on** when the gate is high (above the source by more than the threshold voltage, often about 0.4 V in modern chips). Good at pulling an output **down** to 0 V.
- **PMOS**: the opposite. It turns **on** when the gate is **low**. Good at pulling an output **up** to the supply.

### CMOS: using both

**CMOS** (complementary MOS) pairs them. Every gate has a **pull-up network** of PMOS transistors to the supply and a **pull-down network** of NMOS transistors to ground. For any input, exactly one network conducts.

**The inverter**: one PMOS from the supply to the output, one NMOS from the output to ground, both gates tied to the input.

- Input 1: NMOS on, PMOS off → output pulled to 0.
- Input 0: PMOS on, NMOS off → output pulled to 1.

**The NAND gate** uses four transistors:

- Pull-down: two NMOS **in series**. The output only reaches ground if A **and** B are both 1.
- Pull-up: two PMOS **in parallel**. Either input being 0 pulls the output up.

The pull-up network is always the **dual** of the pull-down: series becomes parallel and parallel becomes series. NOR has its NMOS in parallel and its PMOS in series.

CMOS gates naturally **invert**, which is why NAND and NOR are the cheap gates. An AND gate is a NAND plus an inverter: 6 transistors.

### Where the power goes

Because only one network conducts at a time, a CMOS gate that isn't switching draws almost nothing, apart from small leakage. The power goes into **switching**, charging and emptying capacitance:

$$P_{dynamic} = \\alpha\\, C\\, V^2 f$$

$\\alpha$ is the fraction of the capacitance switching each cycle, $C$ the capacitance, $V$ the supply voltage and $f$ the clock frequency. The $V^2$ is why chips moved from 5 V down to about 1 V, and why phones lower the voltage along with the clock when they're idle.` },
      { type: "exercise", exercise: {
        id: "ec-tr-fill-led", kind: "fill",
        prompt: "An LED with a forward voltage of 2.1 V runs from a 3.3 V pin at 6 mA.",
        template: "The series resistor should be ___ Ω.",
        blanks: [["200"]],
        hints: ["The resistor takes whatever voltage the LED doesn't.", "R = (V_s − V_f) / I, with I in amps."],
        explanation: "(3.3 − 2.1) / 0.006 = 1.2 / 0.006 = 200 Ω.",
      } },
      { type: "exercise", exercise: {
        id: "ec-tr-mcq-nmos", kind: "mcq",
        prompt: "When does an NMOS transistor conduct between drain and source?",
        options: ["When its gate is low", "When its gate is high enough above its source", "Whenever current flows into its gate", "Only when its drain is at 0 V"], answer: 1,
        hints: ["NMOS is the one that's good at pulling outputs down to ground. What turns it on?"],
        explanation: "An NMOS turns on when the gate-to-source voltage exceeds its threshold, so a high gate switches it on. Almost no current flows into the gate itself.",
      } },
      { type: "exercise", exercise: {
        id: "ec-tr-match-networks", kind: "match",
        prompt: "Match each part of a CMOS gate to how its transistors are connected.",
        pairs: [["NAND pull-down", "Two NMOS in series"], ["NAND pull-up", "Two PMOS in parallel"], ["NOR pull-down", "Two NMOS in parallel"], ["NOR pull-up", "Two PMOS in series"]],
        hints: ["NAND's output goes to 0 only when both inputs are 1. Which connection needs both switches on?", "The pull-up is the dual of the pull-down."],
        explanation: "Series means 'both must be on' and parallel means 'either may be on'. NAND pulls down only if both inputs are 1 (series NMOS) and up if either is 0 (parallel PMOS); NOR is the reverse.",
      } },
      { type: "exercise", exercise: {
        id: "ec-tr-multi-static", kind: "multi",
        prompt: "Why does a CMOS gate that isn't switching use almost no power? Choose all that apply.",
        options: ["For any steady input, only one of the pull-up and pull-down networks conducts", "There's no path from the supply to ground except tiny leakage", "The MOSFET gates draw almost no steady current", "The clock is stopped inside each gate"],
        answers: [0, 1, 2],
        hints: ["Think about which transistors are on for a steady 0 and for a steady 1."],
        explanation: "With one network off, there's no direct path from the supply to ground, and the insulated gates draw almost nothing. Gates have no clock of their own; power is spent when outputs switch.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ec-tr-cp-and", kind: "fill",
          prompt: "A 2-input AND gate is built in standard CMOS.",
          template: "It uses ___ transistors.",
          blanks: [["6", "six"]],
          hints: ["CMOS naturally makes inverting gates. Build AND from NAND and something else."],
          explanation: "A NAND (4 transistors) followed by an inverter (2): 6 in total.",
        },
        { id: "ec-tr-cp-power", kind: "fill",
          prompt: "A chip's supply voltage drops from 1.2 V to 0.9 V. Everything else stays the same.",
          template: "Its dynamic power becomes ___% of what it was.",
          blanks: [["56.25", "56.3", "56"]],
          hints: ["Dynamic power is proportional to V².", "Square the ratio 0.9 / 1.2."],
          explanation: "(0.9 / 1.2)² = 0.75² = 0.5625, so 56.25%: a 25% voltage cut saves almost half the power.",
        },
        { id: "ec-tr-cp-flyback", kind: "mcq",
          prompt: "A transistor switches a relay coil. Why is a diode wired backwards across the coil?",
          options: ["To make the relay switch faster", "To give the coil's current a path when the transistor turns off, so no voltage spike destroys the transistor", "To stop the relay from using power when it's on", "To turn the relay's AC into DC"], answer: 1,
          hints: ["What does a coil do when its current is cut suddenly?"],
          explanation: "A coil resists sudden changes in current. Cut it off and it produces a large voltage spike; the flyback diode lets the current circulate and die away safely.",
        },
      ] },
    ],
  },

  /* ---------------- HDL: simulation and testbenches ---------------- */
  {
    id: "hdl-testbenches", subjectId: "hdl-fpga", moduleId: "simulation-and-testbenches", version: 1,
    title: "Simulation and self-checking testbenches", minutes: 40,
    summary: "How hardware is tested before it's built: simulation time and delays, generating a clock, driving inputs, exhaustive and self-checking testbenches, and reading waveforms.",
    concepts: ["simulation", "testbench", "design under test", "timescale", "initial block", "self-checking testbench", "exhaustive testing", "waveform"],
    blocks: [
      { type: "text", md: `A bug in software costs a recompile. A bug in a chip can cost a new set of masks and months. So hardware is **simulated** long before it's built, and the code that drives a simulation is a **testbench**.

### The parts of a testbench

A testbench is a Verilog module with **no ports**. Inside it:

- the **design under test** (DUT) is instantiated;
- \`reg\` variables drive its inputs and \`wire\`s receive its outputs;
- \`initial\` blocks run **once**, from time 0, and set the inputs step by step;
- **delays** like \`#10\` wait 10 time units. The unit is set by the timescale directive at the top of the file (in the example below, 1 ns units with 1 ps precision).

None of this is hardware. It only means something to a simulator, which is why testbenches can't be synthesised.

### A clock

\`\`\`text
reg clk = 0;
always #5 clk = ~clk;   // flips every 5 ns: a 10 ns period, 100 MHz
\`\`\`

### Self-checking, not eyeballing

Printing outputs and reading them works for five test vectors, not five thousand. A **self-checking testbench** knows the right answer and compares it itself. For a small combinational block you can even test **every** input (exhaustive testing):

\`\`\`text
\`timescale 1ns/1ps
module adder4_tb;
  reg  [3:0] a, b;
  wire [4:0] sum;
  integer i, j, errors = 0;

  adder4 dut (.a(a), .b(b), .sum(sum));

  initial begin
    for (i = 0; i < 16; i = i + 1)
      for (j = 0; j < 16; j = j + 1) begin
        a = i; b = j;
        #1;                          // let the logic settle
        if (sum !== i + j) begin
          $display("FAIL: %0d + %0d gave %0d", a, b, sum);
          errors = errors + 1;
        end
      end
    if (errors == 0) $display("PASS: all 256 cases");
    $finish;
  end
endmodule
\`\`\`

Notice \`!==\`. Verilog signals can be **X** (unknown) or **Z** (not driven). With \`!=\`, comparing against X gives X, which an \`if\` treats as false, so a broken output would quietly pass. \`!==\` compares X and Z exactly, so an X counts as a failure.

Exhaustive testing grows as $2^n$: two 8-bit inputs are already 65,536 cases, and a 32-bit adder has far too many. Then testbenches use chosen edge cases (0, maximum, carries everywhere) plus many random inputs checked against a **reference model**.

### Sequential designs

For anything with a clock:

1. Start the clock and hold **reset** for a few cycles, then release it.
2. Change inputs **away** from the active clock edge (for example on the falling edge), so the design never samples a value that's changing at the same instant.
3. After each edge, compare the outputs with what the reference expects.

### Waveforms

\`$dumpfile("tb.vcd"); $dumpvars;\` records every signal over time. A waveform viewer such as GTKWave then draws them as traces, which is often the fastest way to see *when* something went wrong.` },
      { type: "exercise", exercise: {
        id: "hdl-tb-fill-clock", kind: "fill",
        prompt: "A testbench's time unit is 1 ns, and it contains `always #4 clk = ~clk;`.",
        template: "The clock period is ___ ns, a frequency of ___ MHz.",
        blanks: [["8"], ["125"]],
        hints: ["The clock flips every 4 ns. A full period has two flips.", "Frequency = 1 / period; 1 / 1 ns = 1000 MHz."],
        explanation: "Two flips of 4 ns make an 8 ns period, and 1000 / 8 = 125 MHz.",
      } },
      { type: "exercise", exercise: {
        id: "hdl-tb-fill-exhaustive", kind: "fill",
        prompt: "An 8-bit adder takes two 8-bit inputs (and no carry in).",
        template: "An exhaustive test needs ___ test cases.",
        blanks: [["65536", "65,536", "65 536"]],
        hints: ["Count the input bits in total.", "n input bits have 2ⁿ combinations."],
        explanation: "16 input bits give 2¹⁶ = 65,536 combinations.",
      } },
      { type: "exercise", exercise: {
        id: "hdl-tb-mcq-x", kind: "mcq",
        prompt: "A testbench checks `if (sum != expected) errors = errors + 1;`. The adder has a bug and `sum` comes out as X. What happens?",
        options: ["The error is counted", "The comparison gives X, the if treats it as false, and the bug slips through", "The simulator stops with an error", "X is treated as 0, so it depends on the expected value"], answer: 1,
        hints: ["What is the result of comparing anything with an unknown value using !=?"],
        explanation: "!= with an X operand gives X, which an if treats as false, so nothing is counted. !== compares X literally and catches it.",
      } },
      { type: "exercise", exercise: {
        id: "hdl-tb-order-seq", kind: "order",
        prompt: "Put the steps of a self-checking testbench for a clocked design in order.",
        items: ["Start the clock", "Hold reset for a few cycles, then release it", "Change an input away from the active clock edge", "Let the active clock edge happen", "Compare the outputs with the reference and count mismatches", "Print a summary and call $finish"],
        hints: ["Nothing can be clocked without a clock, and nothing is meaningful before reset."],
        explanation: "Clock first, then reset, then for each test: set inputs safely between edges, let the edge happen, check. Finish with a summary.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "hdl-tb-cp-multi", kind: "multi",
          prompt: "Which of these only make sense in a testbench and can't be synthesised? Choose all that apply.",
          options: ["#10", "$display(\"done\")", "always @(posedge clk) q <= d;", "$finish", "assign y = a ^ b;"],
          answers: [0, 1, 3],
          hints: ["Which ones describe gates or flip-flops, and which describe what a simulator should do?"],
          explanation: "Delays, printing and stopping the simulation have no hardware meaning. The posedge block is a flip-flop and the assign is an XOR gate: both are real hardware.",
        },
        { id: "hdl-tb-cp-time", kind: "fill",
          prompt: "A combinational block has 16 input bits. The testbench applies one input combination every 10 ns and tests them all.",
          template: "The test takes ___ µs of simulated time.",
          blanks: [["655.36", "655.4", "655"]],
          hints: ["How many combinations are there?", "Multiply by 10 ns, then convert to microseconds (1 µs = 1000 ns)."],
          explanation: "2¹⁶ = 65,536 cases × 10 ns = 655,360 ns = 655.36 µs.",
        },
        { id: "hdl-tb-cp-why", kind: "mcq",
          prompt: "A 32-bit adder can't be tested exhaustively. What's the best plan?",
          options: ["Test a handful of values by eye in the waveform viewer", "Test edge cases (0, the maximum, long carry chains) plus many random inputs, all checked against a reference model", "Only test that it compiles", "Test every input anyway, overnight"], answer: 1,
          hints: ["How many cases would an exhaustive test of two 32-bit inputs need?"],
          explanation: "2⁶⁴ cases would take longer than the age of the universe. Chosen corner cases plus lots of random, automatically checked cases give strong confidence in reasonable time.",
        },
      ] },
    ],
  },

  /* ---------------- Memory systems: virtual memory hardware ---------------- */
  {
    id: "ms-vm-hardware", subjectId: "memory-systems", moduleId: "virtual-memory-hardware", version: 1,
    title: "Virtual memory hardware: MMUs and multi-level page tables", minutes: 40,
    summary: "The hardware that translates every address: the MMU and its page-table walker, why page tables have several levels, what a page table entry holds, TLB reach and huge pages.",
    concepts: ["MMU", "multi-level page table", "page table walk", "page table", "TLB", "TLB reach", "huge page", "ASID"],
    blocks: [
      { type: "text", md: `The operating system decides *what* each page maps to. The hardware does the translating, on every single load, store and instruction fetch. That hardware is the **memory management unit** (MMU).

### Why one big table doesn't work

With 32-bit addresses and 4 KiB pages, a single-level page table needs $2^{20}$ entries (one per virtual page). At 4 bytes each that's **4 MiB per process**, even for a program using a few pages. With 64-bit addresses a flat table is impossible.

### Multi-level page tables

Split the virtual page number into pieces and make a **tree** of tables. A classic 32-bit two-level scheme:

| Bits | 10 | 10 | 12 |
|---|---|---|---|
| Field | index into the root table | index into a second-level table | page offset |

The root table has 1024 entries and fits one 4 KiB page. Each entry points to a second-level table, **or is marked invalid**. A second-level table only exists for regions the program really uses. A small program needs the root plus one or two second-level tables: a few KiB instead of 4 MiB.

64-bit systems use more levels. RISC-V **Sv39** splits a 39-bit virtual address into three 9-bit indexes and a 12-bit offset. Each table has $2^9$ = 512 entries of 8 bytes: exactly one 4 KiB page. x86-64 and ARM use four levels (some five).

### What a page table entry holds

- The **physical page number** it maps to.
- **Valid**: the mapping can be used. If not, the access raises a **page fault**.
- **Read / write / execute** permissions, and a **user** bit (may user-mode code touch it?). Breaking these also raises a fault: that's how the OS catches null pointers and implements copy-on-write.
- **Accessed**: set by hardware on any use. The OS clears and checks it to pick pages to evict.
- **Dirty**: set on a write, so the OS knows the page must be saved before it's reused.

### The page table walk

On a **TLB** miss, a hardware **page table walker** in the MMU (on x86, ARM and RISC-V) reads one entry per level, starting from the root whose address is in a special register (\`satp\` on RISC-V, \`CR3\` on x86). With four levels that's four extra memory reads, though those entries are usually in the cache. The OS only gets involved if the walk finds an invalid entry or a permission problem.

### TLB reach and huge pages

**TLB reach** is how much memory the TLB can map at once:

$$\\text{reach} = \\text{entries} \\times \\text{page size}$$

64 entries of 4 KiB reach only 256 KiB, smaller than many programs' working sets. **Huge pages** (2 MiB or 1 GiB) stop the walk early at a higher level, so one TLB entry covers far more memory: 64 × 2 MiB = 128 MiB.

### Context switches

Every process has its own page tables, so a TLB full of one process's translations is wrong for the next. Either the TLB is **flushed** on every switch, or each entry is tagged with an **ASID** (address space ID) so entries from several processes can live side by side.` },
      { type: "exercise", exercise: {
        id: "ms-vm-fill-flat", kind: "fill",
        prompt: "32-bit virtual addresses, 4 KiB pages, 4-byte page table entries, one flat table.",
        template: "The table takes ___ MiB per process.",
        blanks: [["4"]],
        hints: ["How many bits are left for the virtual page number after the 12-bit offset?", "Entries × 4 bytes, then convert to MiB (2²⁰ bytes)."],
        explanation: "32 − 12 = 20 bits, so 2²⁰ entries × 4 bytes = 4 MiB.",
      } },
      { type: "exercise", exercise: {
        id: "ms-vm-fill-twolevel", kind: "fill",
        prompt: "A two-level 10 / 10 / 12 page table with 4 KiB tables. A process uses only addresses inside one aligned 4 MiB region.",
        template: "Its page tables take ___ KiB in total.",
        blanks: [["8"]],
        hints: ["One second-level table maps 1024 pages × 4 KiB. How much is that?", "Count the root table too."],
        explanation: "One second-level table covers 1024 × 4 KiB = 4 MiB, so the root plus one second-level table is enough: 4 + 4 = 8 KiB, instead of 4 MiB.",
      } },
      { type: "exercise", exercise: {
        id: "ms-vm-fill-reach", kind: "fill",
        prompt: "A TLB has 64 entries.",
        template: "With 4 KiB pages its reach is ___ KiB; with 2 MiB pages it's ___ MiB.",
        blanks: [["256"], ["128"]],
        hints: ["Reach = entries × page size."],
        explanation: "64 × 4 KiB = 256 KiB, and 64 × 2 MiB = 128 MiB: huge pages multiply the reach by 512.",
      } },
      { type: "exercise", exercise: {
        id: "ms-vm-match-bits", kind: "match",
        prompt: "Match each page table entry bit to what it tells the hardware or the OS.",
        pairs: [["Valid", "The mapping can be used; if not, the access faults"], ["Dirty", "The page has been written since it was loaded"], ["Accessed", "The page has been used recently"], ["User", "Code running in user mode may touch the page"]],
        hints: ["Two of these are set by the hardware as the program runs; two are set by the OS."],
        explanation: "The OS sets Valid and User (and the permissions). The hardware sets Accessed on any use and Dirty on a write, so the OS can pick victims and know what must be written back.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ms-vm-cp-sv39", kind: "fill",
          prompt: "RISC-V Sv39 uses 39-bit virtual addresses, 4 KiB pages and 512-entry tables.",
          template: "The offset is ___ bits, and each level's index is ___ bits, over ___ levels.",
          blanks: [["12"], ["9"], ["3", "three"]],
          hints: ["Offset bits come from the page size.", "A 512-entry table needs how many index bits? How many such indexes fit in what's left?"],
          explanation: "4 KiB pages need 12 offset bits, 512 entries need 9 index bits, and 39 − 12 = 27 = 3 × 9, so three levels.",
        },
        { id: "ms-vm-cp-walker", kind: "mcq",
          prompt: "On x86 or RISC-V, a load misses in the TLB but its page is in memory and allowed. What happens?",
          options: ["The OS's page fault handler finds the translation", "The MMU's hardware page-table walker reads the entries, refills the TLB, and the load carries on; the OS isn't involved", "The program crashes", "The page is loaded from disk"], answer: 1,
          hints: ["When does the OS have to step in?"],
          explanation: "A TLB miss on a valid page is handled entirely in hardware by the walker. The OS only runs if the walk hits an invalid entry or a permission problem: a page fault.",
        },
        { id: "ms-vm-cp-eat", kind: "fill",
          prompt: "Memory accesses take 100 ns. The TLB hits 98% of the time (assume a TLB lookup takes no time). On a miss, a two-level walk needs two extra memory accesses (no caching).",
          template: "The average access time is ___ ns.",
          blanks: [["104"]],
          hints: ["A hit costs one access; a miss costs the two walk accesses plus the access itself.", "Weight each by how often it happens."],
          explanation: "0.98 × 100 + 0.02 × 300 = 98 + 6 = 104 ns.",
        },
      ] },
    ],
  },

  /* ---------------- Embedded systems: microcontroller architecture ---------------- */
  {
    id: "es-mcu", subjectId: "embedded-systems", moduleId: "microcontroller-architecture", version: 1,
    title: "Inside a microcontroller: GPIO and memory-mapped registers", minutes: 40,
    summary: "What's on a microcontroller chip, how software controls hardware through memory-mapped registers, setting and clearing bits safely, and reading buttons with pull-up resistors.",
    concepts: ["microcontroller", "Harvard architecture", "memory-mapped I/O", "GPIO", "bit mask", "read-modify-write", "volatile", "pull-up resistor"],
    blocks: [
      { type: "text", md: `A **microcontroller** (MCU) is a whole small computer on one chip: a CPU core, **flash** for the program, **SRAM** for variables and the stack, and **peripherals** such as GPIO pins, timers, UART/SPI/I²C, and an ADC. An Arduino Uno's ATmega328P has 32 KB of flash and 2 KB of SRAM at 16 MHz; an ARM Cortex-M part might have 1 MB of flash at 100+ MHz. No operating system is required.

Many MCUs use a **Harvard architecture**: separate buses for instructions (from flash) and data (from SRAM), so an instruction can be fetched while the previous one reads data.

### Memory-mapped I/O

There are no special I/O instructions. Each peripheral's control registers sit at fixed **addresses**, and the CPU uses ordinary loads and stores on them. Writing to one address might drive a pin high; reading another tells you what's on the pins. In C:

\`\`\`text
#define GPIOA_OUT (*(volatile uint32_t *)0x40020014)

GPIOA_OUT = 0x01;   // drive pin 0 high, all other pins of port A low
\`\`\`

\`volatile\` is essential: it tells the compiler that every read and write really matters. Without it, the compiler might drop a "useless" second write, or read the input register once and reuse a stale value forever.

The addresses come from the chip's **datasheet** and reference manual, the books every embedded engineer lives in.

### GPIO

A **general-purpose I/O** port usually has registers for:

- **direction**: each bit sets one pin to input or output;
- **output**: the level driven on output pins;
- **input**: the level read on each pin;
- **pull-up / pull-down** enables.

### Bit manipulation

A register controls 8, 16 or 32 pins at once, so you change one bit with a **mask** and leave the rest alone:

| Goal | Code |
|---|---|
| Set bit n | \`reg \\|= (1u << n);\` |
| Clear bit n | \`reg &= ~(1u << n);\` |
| Toggle bit n | \`reg ^= (1u << n);\` |
| Read bit n | \`(reg >> n) & 1u\` |

### The read-modify-write trap

\`reg |= mask\` is really three steps: **read** the register, **modify** the value, **write** it back. If an interrupt runs between the read and the write and changes another bit of the same register, the write puts back the old value and the interrupt's change is lost. Fixes: turn interrupts off around the update, or use the set/clear registers many MCUs provide (writing a 1 to a "set" register sets just that pin, in one write).

### Buttons and pull-ups

An input pin that's connected to nothing **floats**: it reads randomly. A button is usually wired from the pin to ground, with a **pull-up resistor** (often built in) holding the pin at 1 when the button is open. Pressed, the pin reads **0**, so buttons are usually **active low**.` },
      { type: "exercise", exercise: {
        id: "es-mcu-fill-bits", kind: "fill",
        prompt: "An 8-bit register PORTB holds 0x0F.",
        template: "After PORTB |= (1 << 6); it holds 0x___. Then after PORTB &= ~(1 << 1); it holds 0x___.",
        blanks: [["4F", "4f"], ["4D", "4d"]],
        hints: ["1 << 6 is 0100 0000, which is 0x40.", "~(1 << 1) is 1111 1101: it clears only bit 1."],
        explanation: "0x0F | 0x40 = 0x4F. Then clearing bit 1 (worth 2) gives 0x4F − 0x02 = 0x4D.",
      } },
      { type: "exercise", exercise: {
        id: "es-mcu-mcq-volatile", kind: "mcq",
        prompt: "A loop reads a GPIO input register through a pointer that isn't marked `volatile`. With optimisation on, the loop never sees a button press. Why?",
        options: ["GPIO registers can't be read from C", "The compiler assumed the value can't change by itself, read it once and reused it", "The pull-up resistor is missing", "The loop runs too fast for the hardware"], answer: 1,
        hints: ["What does the compiler know about a memory location that nothing in the program writes to?"],
        explanation: "As far as the compiler can see, nothing changes that location, so it's allowed to read it once. volatile tells it the value can change outside the program, so every read must really happen.",
      } },
      { type: "exercise", exercise: {
        id: "es-mcu-mcq-button", kind: "mcq",
        prompt: "A button connects a pin to ground, and the pin's internal pull-up is enabled. What does the pin read while the button is held down?",
        options: ["1", "0", "It floats and reads randomly", "It alternates between 0 and 1"], answer: 1,
        hints: ["Pressed, the button connects the pin straight to ground. The pull-up is only a weak resistor."],
        explanation: "The closed button connects the pin to ground, which beats the weak pull-up, so it reads 0. Released, the pull-up holds it at 1: active low.",
      } },
      { type: "exercise", exercise: {
        id: "es-mcu-match-parts", kind: "match",
        prompt: "Match each part of a microcontroller to its job.",
        pairs: [["Flash", "Holds the program, even without power"], ["SRAM", "Holds variables and the stack while running"], ["GPIO", "Pins the program can drive high or low, or read"], ["ADC", "Turns an analog voltage into a number"]],
        hints: ["Which memory keeps its contents when the power goes?"],
        explanation: "Flash is non-volatile program storage; SRAM is fast working memory; GPIO pins are digital in and out; the ADC measures voltages.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "es-mcu-cp-toggle", kind: "fill",
          prompt: "A register holds 0xA5.",
          template: "After reg ^= 0x0F; it holds 0x___.",
          blanks: [["AA", "aa"]],
          hints: ["XOR with 1 flips a bit; XOR with 0 leaves it.", "0xA5 is 1010 0101, and 0x0F flips the low four bits."],
          explanation: "The high nibble stays A; the low nibble 0101 flips to 1010, which is A. So 0xAA.",
        },
        { id: "es-mcu-cp-read", kind: "fill",
          prompt: "An input register reads 0x2C.",
          template: "(0x2C >> 3) & 1 = ___",
          blanks: [["1"]],
          hints: ["Write 0x2C in binary: 0010 1100.", "Bit 3 is the fourth bit from the right, counting from bit 0."],
          explanation: "0010 1100: bits 2, 3 and 5 are set, so bit 3 is 1.",
        },
        { id: "es-mcu-cp-rmw", kind: "mcq",
          prompt: "The main loop runs `PORTA |= 0x01;` while a timer interrupt sometimes runs `PORTA |= 0x80;`. Occasionally pin 7 doesn't go high. What's happening?",
          options: ["The interrupt runs too slowly", "The interrupt ran between the main loop's read and its write back, so the main loop wrote back the old value of bit 7", "Bit 7 can't be used as an output", "The OR operator doesn't work on registers"], answer: 1,
          hints: ["Break `PORTA |= 0x01` into the separate steps the CPU really does."],
          explanation: "The main loop read PORTA, was interrupted, the ISR set bit 7, then the main loop wrote back its stale copy with bit 0 set and bit 7 clear. Use atomic set/clear registers or turn interrupts off around the update.",
        },
      ] },
    ],
  },
];

export const ceWalkthroughs5: Record<string, Walkthrough> = {
  /* RC circuits */
  "ec-rc-fill-tau": { approach: ["Multiply R in ohms by C in farads to get seconds.", "Convert to milliseconds."], traps: ["Leaving µF as 10 instead of 0.00001 F."] },
  "ec-rc-mcq-3tau": { approach: ["Work out e^(−3): that's the fraction still to go.", "Subtract from 1."] },
  "ec-rc-fill-cutoff": { approach: ["Find RC in seconds first.", "Then divide 1 by 2π times that."] },
  "ec-rc-match-uses": { approach: ["Sort them: which is a component on a board, which is a filter, which is a measurement, which is a problem being fixed?"] },
  "ec-rc-cp-discharge": { approach: ["Check how many time constants have passed.", "Multiply the starting voltage by e raised to minus that number."] },
  "ec-rc-cp-combine": { approach: ["Remember capacitors combine the opposite way to resistors.", "For two in series, product over sum is quickest."], traps: ["Adding them for the series case."] },
  "ec-rc-cp-gate": { approach: ["Picture the gate's output wire and everything connected to it. What has to happen to its voltage, and what resists that?"] },

  /* Transistors and CMOS */
  "ec-tr-fill-led": { approach: ["Find the voltage the resistor must drop.", "Divide by the current in amps."] },
  "ec-tr-mcq-nmos": { approach: ["Recall which way an NMOS is good at pulling its output, and what gate level turns it on."] },
  "ec-tr-match-networks": { approach: ["For NAND, ask when the output must be 0: that's the pull-down.", "Series is 'all on', parallel is 'any on'. Then use duality for the pull-up."] },
  "ec-tr-multi-static": { approach: ["For a steady input, check which network conducts.", "Ask whether any current flows into an insulated gate."] },
  "ec-tr-cp-and": { approach: ["Build AND out of the gates CMOS makes naturally, and count transistors in each."] },
  "ec-tr-cp-power": { approach: ["Only V changes, and power depends on its square.", "Square the ratio of new to old voltage."], traps: ["Using the plain ratio, 75%."] },
  "ec-tr-cp-flyback": { approach: ["Think about what a coil does when its current is stopped suddenly, and what that voltage does to the transistor."] },

  /* Testbenches */
  "hdl-tb-fill-clock": { approach: ["A period is two half-periods.", "Turn nanoseconds into a frequency."] },
  "hdl-tb-fill-exhaustive": { approach: ["Add up the input bits.", "Raise 2 to that power."] },
  "hdl-tb-mcq-x": { approach: ["Work out what a comparison with an unknown gives, and how an if treats that."] },
  "hdl-tb-order-seq": { approach: ["Start with what everything else depends on.", "Then think about one test cycle, and finally the end."] },
  "hdl-tb-cp-multi": { approach: ["For each line, ask: could a synthesiser turn this into gates or flip-flops?"] },
  "hdl-tb-cp-time": { approach: ["Count the combinations, multiply by the time per combination.", "Convert nanoseconds to microseconds."] },
  "hdl-tb-cp-why": { approach: ["Estimate how many cases an exhaustive test would need, then pick the plan that still finds bugs in reasonable time."] },

  /* VM hardware */
  "ms-vm-fill-flat": { approach: ["Subtract the offset bits to get the page-number bits.", "Count entries, multiply by the entry size, convert to MiB."] },
  "ms-vm-fill-twolevel": { approach: ["Work out how much memory one second-level table maps.", "Count which tables must exist for the region, including the root."] },
  "ms-vm-fill-reach": { approach: ["Multiply the entry count by the page size, once for each page size."] },
  "ms-vm-match-bits": { approach: ["Ask who sets each bit (hardware as the program runs, or the OS) and what it's used for."] },
  "ms-vm-cp-sv39": { approach: ["Offset bits from the page size, index bits from the table size.", "Divide what's left by the index width."] },
  "ms-vm-cp-walker": { approach: ["Separate a TLB miss from a page fault: which needs the OS?"] },
  "ms-vm-cp-eat": { approach: ["Write the cost of a hit and the cost of a miss in memory accesses.", "Take the weighted average."], traps: ["Forgetting the data access itself on a miss."] },

  /* Microcontrollers */
  "es-mcu-fill-bits": { approach: ["Write each value in binary.", "Do the OR, then the AND with the inverted mask, one bit at a time."] },
  "es-mcu-mcq-volatile": { approach: ["Think about what an optimising compiler may assume about memory nothing in the program writes to."] },
  "es-mcu-mcq-button": { approach: ["Picture the pressed button: what is the pin directly connected to, and how strong is the pull-up by comparison?"] },
  "es-mcu-match-parts": { approach: ["Separate the memories from the peripherals, then ask which memory keeps its contents without power."] },
  "es-mcu-cp-toggle": { approach: ["Write both values in binary and XOR bit by bit."] },
  "es-mcu-cp-read": { approach: ["Convert to binary, then find bit 3 counting from 0 on the right."] },
  "es-mcu-cp-rmw": { approach: ["Write out the three steps behind |=, then slot the interrupt in between two of them."] },
};
