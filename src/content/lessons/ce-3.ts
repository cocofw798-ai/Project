import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Computer Engineering, part three: serial buses, memory technologies, and FPGAs and timing. */
export const ceLessons3: Lesson[] = [
  /* ---------------- Embedded systems: communication buses ---------------- */
  {
    id: "es-buses", subjectId: "embedded-systems", moduleId: "communication-buses", version: 1,
    title: "Serial buses: UART, SPI and I²C", minutes: 40,
    summary: "How a microcontroller talks to sensors, displays and other chips: the UART frame and baud rate, SPI's clock and chip selects, and I²C's two shared wires with addresses.",
    concepts: ["UART", "baud rate", "start bit", "SPI", "chip select", "I2C", "pull-up resistor", "full duplex"],
    blocks: [
      { type: "text", md: `Chips on a board mostly talk **serially**: one bit after another down a few wires, which saves pins. Three buses do almost all of the work.

### UART

A **UART** (universal asynchronous receiver/transmitter) links exactly two devices with two data wires, crossed over: each side's TX goes to the other's RX.

It's **asynchronous**: there's no clock wire. Instead both sides agree on a **baud rate** (bits per second) in advance, such as 9600 or 115200. Each byte travels in a **frame**:

1. The line idles **high** (1).
2. A **start bit** (0) marks the beginning.
3. The data bits follow, usually 8, **least significant bit first**.
4. An optional parity bit.
5. One or more **stop bits** (1) end the frame.

The common setting **8N1** means 8 data bits, no parity, 1 stop bit: 10 bits on the wire for every byte. So 9600 baud carries 960 bytes per second.

### SPI

**SPI** (serial peripheral interface) is **synchronous**: the controller drives a clock, SCLK, and data moves one bit per clock tick.

- **MOSI** (or COPI): controller out, peripheral in.
- **MISO** (or CIPO): peripheral out, controller in.
- **CS** (chip select, active low): one per peripheral; pulling a CS low picks which device is listening.

Data goes both ways at once (**full duplex**), and with clocks of tens of MHz SPI is fast. The cost is pins: every extra peripheral needs another CS line. There are no addresses and no acknowledgements.

### I²C

**I²C** (inter-integrated circuit) uses just **two wires shared by every device**: SDA (data) and SCL (clock). Each device has an **address**, usually 7 bits, sent at the start of each transfer, and the receiver answers every byte with an **acknowledge** bit.

Devices never drive the lines high. They can only pull them low (open-drain), and **pull-up resistors** bring the lines back to 1. That's what lets many devices share the wires without short-circuiting each other. I²C is slower (100 kHz or 400 kHz is typical) and **half duplex**, but two pins can serve a dozen sensors.` },
      { type: "exercise", exercise: {
        id: "es-bus-match", kind: "match",
        prompt: "Match each bus to the feature that best describes it.",
        pairs: [["UART", "No clock wire: both sides agree on a baud rate"], ["SPI", "One chip-select line per peripheral"], ["I²C", "Two shared wires and a 7-bit address per device"]],
        hints: ["Which bus is asynchronous? Which picks devices by wire, and which by address?"],
        explanation: "UART is asynchronous and point-to-point. SPI selects a device with its own CS wire. I²C shares two wires and selects devices by address.",
      } },
      { type: "exercise", exercise: {
        id: "es-bus-fill-baud", kind: "fill",
        prompt: "A UART runs at 115200 baud with 8N1 framing.",
        template: "Each byte takes ___ bits on the wire, so it can send ___ bytes per second.",
        blanks: [["10"], ["11520", "11,520", "11 520"]],
        hints: ["8N1: 1 start bit, 8 data bits, no parity, 1 stop bit.", "Divide the baud rate by the bits per byte."],
        explanation: "1 + 8 + 1 = 10 bits per byte, and 115200 / 10 = 11,520 bytes per second.",
      } },
      { type: "exercise", exercise: {
        id: "es-bus-order-frame", kind: "order",
        prompt: "Put the parts of a UART frame in the order they appear on the wire.",
        items: ["Line idle (high)", "Start bit (low)", "Data bits, least significant first", "Parity bit (if used)", "Stop bit (high)"],
        hints: ["The receiver needs a falling edge to know a frame has begun."],
        explanation: "The idle-high line drops for the start bit, then come the data bits LSB first, optional parity, and the stop bit returns it high.",
      } },
      { type: "exercise", exercise: {
        id: "es-bus-mcq-pullup", kind: "mcq",
        prompt: "Why does an I²C bus need pull-up resistors?",
        options: ["To limit the bus speed", "Devices can only pull the lines low, so something must pull them back high", "To supply power to the sensors", "To filter out noise on the clock line"], answer: 1,
        hints: ["How do I²C devices drive the lines: high, low, or both?"],
        explanation: "I²C outputs are open-drain: they either pull the line to 0 or let go. The pull-up resistors make a released line read 1, which is also why two devices can never fight each other.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "es-bus-cp-lsb", kind: "fill",
          prompt: "A UART sends the byte 0x41 (the letter 'A'). Write the 8 data bits in the order they go out on the wire.",
          template: "___",
          blanks: [["10000010", "1000 0010"]],
          hints: ["0x41 = 0100 0001 in binary.", "UART sends the least significant bit first, so reverse it."],
          explanation: "0x41 is 0100 0001. Sent LSB first, that's 1, 0, 0, 0, 0, 0, 1, 0.",
        },
        { id: "es-bus-cp-wires", kind: "fill",
          prompt: "A microcontroller talks to 3 SPI peripherals, each with its own chip select. Don't count ground.",
          template: "It needs ___ signal wires.",
          blanks: [["6"]],
          hints: ["SCLK, MOSI and MISO are shared by all three.", "Each peripheral adds one CS line."],
          explanation: "3 shared lines (SCLK, MOSI, MISO) plus 3 chip selects = 6.",
        },
        { id: "es-bus-cp-choose", kind: "mcq",
          prompt: "A small board must read a temperature sensor, a humidity sensor and a real-time clock, and only has two spare pins. Which bus fits?",
          options: ["UART", "SPI", "I²C", "None: it needs at least six pins"], answer: 2,
          hints: ["Which bus puts many devices on the same two wires?"],
          explanation: "I²C puts all three devices on SDA and SCL, picking each by its address. SPI would need at least 6 pins, and UART links only two devices.",
        },
      ] },
    ],
  },

  /* ---------------- Memory systems: technologies ---------------- */
  {
    id: "ms-memory-tech", subjectId: "memory-systems", moduleId: "memory-technologies", version: 1,
    title: "SRAM, DRAM and flash", minutes: 40,
    summary: "How each kind of memory stores a bit and why that decides its speed, cost and use; volatile versus non-volatile; and building a memory of the size you need from smaller chips.",
    concepts: ["SRAM", "DRAM", "refresh", "flash memory", "volatile memory", "address lines", "memory capacity", "chip select"],
    blocks: [
      { type: "text", md: `Every kind of memory is a trade-off between **speed**, **density** (bits per chip, so cost per bit) and whether it keeps data without power.

### SRAM

**Static RAM** stores each bit in a small latch of about **6 transistors**. It holds its value as long as there's power, needs no maintenance and is very fast. Six transistors per bit make it big and expensive, so it's used where speed matters most: **CPU caches** and registers.

### DRAM

**Dynamic RAM** stores each bit as charge on a tiny **capacitor**, behind **1 transistor**. That makes it far denser and cheaper, which is why **main memory** is DRAM. But the charge leaks away, so every row must be read and rewritten (**refreshed**) every few tens of milliseconds, typically every 64 ms. Reading a cell also drains it, so it has to be written back. DRAM is slower than SRAM.

### Flash and ROM

SRAM and DRAM are **volatile**: they lose everything when the power goes. **Non-volatile** memory keeps it. **Flash** stores charge trapped on a floating gate. It's read fast, but it must be **erased in large blocks** before rewriting, and each block survives only a limited number of erase cycles. Flash holds firmware, phone storage and SSDs. **ROM** is written once, at manufacture.

### Sizing a memory

A memory with $n$ address lines has $2^n$ locations. Its capacity is:

$$\\text{capacity} = 2^{n} \\times \\text{word width}$$

16 address lines and 8-bit words give $2^{16} \\times 8$ bits = 65,536 bytes = 64 KiB.

To build a bigger memory from smaller chips, put several side by side. The low address lines go to every chip; the extra high address lines go to a **decoder** that drives exactly one chip's **chip select**. For example, a 64K × 8 memory from 8K × 8 chips:

- each chip needs 13 address lines ($2^{13}$ = 8K);
- the whole memory needs 16 ($2^{16}$ = 64K);
- so the top 3 lines feed a 3-to-8 decoder that selects one of the 8 chips.` },
      { type: "exercise", exercise: {
        id: "ms-mt-match", kind: "match",
        prompt: "Match each memory to where it's typically used.",
        pairs: [["SRAM", "CPU caches"], ["DRAM", "Main memory"], ["Flash", "SSDs and firmware storage"]],
        hints: ["Fastest and most expensive per bit, densest volatile memory, and the one that survives power off."],
        explanation: "SRAM is fast but bulky (caches), DRAM is dense and cheap (main memory), flash keeps data without power (storage).",
      } },
      { type: "exercise", exercise: {
        id: "ms-mt-mcq-refresh", kind: "mcq",
        prompt: "Why does DRAM need to be refreshed?",
        options: ["Its transistors wear out", "The charge on each capacitor slowly leaks away", "To clear out old data between programs", "Because it's non-volatile"], answer: 1,
        hints: ["How does a DRAM cell store a 1?"],
        explanation: "A DRAM bit is charge on a capacitor, and it leaks. Reading and rewriting every row in time keeps the bits from fading to 0.",
      } },
      { type: "exercise", exercise: {
        id: "ms-mt-fill-capacity", kind: "fill",
        prompt: "A memory chip has 20 address lines and 8-bit words.",
        template: "It holds 2^___ locations, which is ___ MiB.",
        blanks: [["20"], ["1"]],
        hints: ["Each address line doubles the number of locations.", "2²⁰ bytes is how many MiB?"],
        explanation: "2²⁰ locations × 1 byte = 1,048,576 bytes = 1 MiB.",
      } },
      { type: "exercise", exercise: {
        id: "ms-mt-multi-volatile", kind: "multi",
        prompt: "Which of these lose their contents when the power is switched off? Select all that apply.",
        options: ["SRAM", "DRAM", "Flash", "ROM"],
        answers: [0, 1],
        hints: ["Which ones store bits in something that needs power to hold?"],
        explanation: "SRAM and DRAM are volatile. Flash and ROM are non-volatile, which is why they hold firmware and files.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ms-mt-cp-chips", kind: "fill",
          prompt: "You build a 64K × 8 memory from 8K × 8 chips.",
          template: "You need ___ chips, each with ___ address lines, and a ___-to-8 decoder for the chip selects.",
          blanks: [["8"], ["13"], ["3"]],
          hints: ["64K ÷ 8K.", "8K = 2¹³.", "How many address bits pick one of 8 chips?"],
          explanation: "64K / 8K = 8 chips. Each needs 13 address lines for 8K locations. The remaining 3 of the 16 address lines go to a 3-to-8 decoder.",
        },
        { id: "ms-mt-cp-width", kind: "fill",
          prompt: "A chip is organised as 4K × 16 (4,096 words of 16 bits).",
          template: "It has ___ address lines and stores ___ KiB.",
          blanks: [["12"], ["8"]],
          hints: ["4K = 2¹².", "Each 16-bit word is 2 bytes."],
          explanation: "2¹² = 4,096, so 12 address lines. 4,096 × 2 bytes = 8,192 bytes = 8 KiB.",
        },
        { id: "ms-mt-cp-why", kind: "mcq",
          prompt: "Why isn't main memory made of SRAM, given that it's faster?",
          options: ["SRAM loses data when the power goes off and DRAM doesn't", "SRAM needs about six transistors per bit, so it's far less dense and far more expensive", "SRAM must be refreshed constantly", "SRAM can only be written once"], answer: 1,
          hints: ["Compare how many components each kind needs to store one bit."],
          explanation: "Six transistors per bit against one transistor and one capacitor: gigabytes of SRAM would be huge and costly. Both are volatile, and it's DRAM that needs refreshing.",
        },
      ] },
    ],
  },

  /* ---------------- HDL and FPGAs: architecture and timing ---------------- */
  {
    id: "hdl-fpga-timing", subjectId: "hdl-fpga", moduleId: "fpga-architecture-and-synthesis", version: 1,
    title: "FPGAs and timing", minutes: 40,
    summary: "What's inside an FPGA, how a design gets from Verilog onto the chip, and how setup time, hold time and the critical path set the fastest clock a design can run at.",
    concepts: ["FPGA", "lookup table", "place and route", "bitstream", "critical path", "setup time", "hold time", "clock-to-Q delay", "maximum clock frequency"],
    blocks: [
      { type: "text", md: `An **FPGA** (field-programmable gate array) is a chip full of small logic blocks and programmable wiring. Loading a configuration turns it into whatever circuit you described, and you can reload it as often as you like.

### Inside an FPGA

- **Lookup tables** (LUTs): a $k$-input LUT is a tiny memory of $2^k$ bits holding a truth table, so it can implement **any** function of $k$ inputs. Modern FPGAs mostly use 6-input LUTs (64 bits each).
- **Flip-flops**, next to each LUT, for registers and state.
- **Programmable routing** connecting everything.
- Hard blocks: **block RAM**, **DSP slices** (fast multipliers) and clock managers.

### From Verilog to a running circuit

1. Write the design in an HDL.
2. **Simulate** it with a testbench.
3. **Synthesise**: turn the HDL into LUTs and flip-flops.
4. **Place and route**: choose where each piece sits on the chip and wire them up.
5. Generate a **bitstream** and load it onto the FPGA.

### Timing

Between two flip-flops sits a cloud of combinational logic. On each clock edge the first flip-flop's output changes, the signal ripples through the logic, and it must arrive at the second flip-flop **before** its next edge.

- **Clock-to-Q delay** $t_{cq}$: how long after the edge a flip-flop's output changes.
- **Setup time** $t_{su}$: how long the input must be stable **before** the edge.
- **Hold time** $t_{h}$: how long the input must stay stable **after** the edge.

The **critical path** is the slowest path between two flip-flops. It sets the minimum clock period:

$$T_{\\min} = t_{cq} + t_{\\text{logic}} + t_{su} \\qquad f_{\\max} = \\frac{1}{T_{\\min}}$$

For example, with $t_{cq}$ = 1 ns, 6 ns of logic and $t_{su}$ = 1 ns, $T_{\\min}$ = 8 ns, so $f_{\\max}$ = 125 MHz.

If a path is too slow, a **setup violation**, you can lower the clock frequency, simplify the logic, or **pipeline** it: put a register in the middle so each half has a whole clock cycle.

A **hold violation** is the opposite: a path so fast that new data arrives before the flip-flop has finished capturing the old. Since it happens just after the **same** edge, slowing the clock **doesn't** fix it; the tools add delay to the path instead.` },
      { type: "exercise", exercise: {
        id: "hdl-ft-fill-lut", kind: "fill",
        prompt: "A lookup table stores one output bit for every combination of its inputs.",
        template: "A 4-input LUT stores ___ bits, and a 6-input LUT stores ___ bits.",
        blanks: [["16"], ["64"]],
        hints: ["k inputs have 2^k combinations."],
        explanation: "2⁴ = 16 and 2⁶ = 64. Storing the whole truth table is why a LUT can implement any function of its inputs.",
      } },
      { type: "exercise", exercise: {
        id: "hdl-ft-order-flow", kind: "order",
        prompt: "Put the FPGA design flow in order.",
        items: ["Write the design in Verilog", "Simulate it with a testbench", "Synthesise it into LUTs and flip-flops", "Place and route", "Generate the bitstream and program the FPGA"],
        hints: ["You can't place parts on the chip until you know what parts you need."],
        explanation: "Describe, check in simulation, synthesise, place and route, then generate and load the bitstream.",
      } },
      { type: "exercise", exercise: {
        id: "hdl-ft-fill-fmax", kind: "fill",
        prompt: "A path has clock-to-Q delay 0.5 ns, 3.5 ns of logic and setup time 1 ns.",
        template: "The minimum clock period is ___ ns, so the maximum frequency is ___ MHz.",
        blanks: [["5", "5.0"], ["200"]],
        hints: ["Add the three delays.", "f = 1 / T; 1 / 1 ns = 1000 MHz."],
        explanation: "0.5 + 3.5 + 1 = 5 ns, and 1 / 5 ns = 200 MHz.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "hdl-ft-cp-pipeline", kind: "fill",
          prompt: "A path has t_cq = 1 ns, 8 ns of logic and t_su = 1 ns. You add a register in the middle, splitting the logic into two 4 ns halves.",
          template: "f_max goes from ___ MHz to about ___ MHz (to the nearest whole number).",
          blanks: [["100"], ["167", "166.7", "166.67"]],
          hints: ["Before: 1 + 8 + 1.", "After: each stage is 1 + 4 + 1, and the clock must suit the slowest stage."],
          explanation: "Before, T = 10 ns (100 MHz). After, each stage needs 6 ns, so f_max = 1 / 6 ns ≈ 167 MHz. The register's own t_cq and t_su are why it isn't double.",
        },
        { id: "hdl-ft-cp-hold", kind: "mcq",
          prompt: "Static timing analysis reports a hold violation. Will lowering the clock frequency fix it?",
          options: ["Yes: a slower clock gives every path more time", "No: hold is about the same edge, so it doesn't depend on the clock period", "Only if the frequency is halved", "Yes, but only for setup and hold together"], answer: 1,
          hints: ["A hold check compares data arriving just after an edge with that same edge."],
          explanation: "A hold violation means data changes too soon after the edge that captured it. The clock period doesn't enter into it, so the fix is to add delay to that short path.",
        },
        { id: "hdl-ft-cp-lut", kind: "mcq",
          prompt: "How many 4-input LUTs does a function of exactly 4 inputs need, however complicated it is?",
          options: ["One", "One per AND gate in the expression", "Four", "It depends on how many minterms it has"], answer: 0,
          hints: ["What does a 4-input LUT actually store?"],
          explanation: "A 4-input LUT stores the whole 16-row truth table, so any function of 4 inputs fits in one. Simplifying it by hand doesn't change the LUT count.",
        },
      ] },
    ],
  },
];

/** Tutor walkthroughs for the exercises above: how to approach each one, never the answer. */
export const ceWalkthroughs3: Record<string, Walkthrough> = {
  /* Serial buses */
  "es-bus-match": {
    approach: ["For each bus, ask: is there a clock wire? How is one device picked out of several?"],
  },
  "es-bus-fill-baud": {
    approach: ["Count the bits in one 8N1 frame: start, data, parity (none), stop.", "Divide the baud rate by that number."],
    traps: ["Dividing by 8 and forgetting the start and stop bits."],
  },
  "es-bus-order-frame": {
    approach: ["Think about what the receiver needs: a quiet line, then a clear sign that a byte is starting, then the byte, then a return to quiet."],
  },
  "es-bus-mcq-pullup": {
    approach: ["Recall how an I²C device drives a line. Can it push it high?", "If nobody pulls a line low, what decides its value?"],
  },
  "es-bus-cp-lsb": {
    approach: ["Convert 0x41 to 8 binary digits.", "Remember which end a UART sends first, and write the bits in that order."],
    traps: ["Sending the most significant bit first."],
  },
  "es-bus-cp-wires": {
    approach: ["List the lines every SPI device shares.", "Then add the lines each extra device needs."],
  },
  "es-bus-cp-choose": {
    approach: ["Count how many pins each bus would need for three devices."],
  },

  /* Memory technologies */
  "ms-mt-match": {
    approach: ["Order the three by speed and by cost per bit, and note which keeps data without power.", "Then think where each property matters most."],
  },
  "ms-mt-mcq-refresh": {
    approach: ["Recall what physically holds a DRAM bit, and what happens to it over time."],
  },
  "ms-mt-fill-capacity": {
    approach: ["The number of locations is 2 raised to the number of address lines.", "Multiply by the word size in bytes and convert to MiB (2²⁰ bytes)."],
  },
  "ms-mt-multi-volatile": {
    approach: ["For each, ask what stores the bit: a powered latch, leaking charge, or trapped charge or fixed wiring."],
  },
  "ms-mt-cp-chips": {
    approach: ["Divide the total size by the chip size.", "Find the address lines one chip needs from its number of locations.", "The leftover address lines choose the chip: how many are left?"],
  },
  "ms-mt-cp-width": {
    approach: ["Write the number of words as a power of two.", "Multiply words by bytes per word, then convert to KiB."],
    traps: ["Treating each word as 1 byte."],
  },
  "ms-mt-cp-why": {
    approach: ["Compare how many components each technology needs per bit, and what that means for a chip holding gigabytes."],
  },

  /* FPGAs and timing */
  "hdl-ft-fill-lut": {
    approach: ["A LUT stores one bit per row of the truth table.", "How many rows does a truth table with k inputs have?"],
  },
  "hdl-ft-order-flow": {
    approach: ["Start from the idea and end with a configured chip.", "Each step needs the previous one's output."],
  },
  "hdl-ft-fill-fmax": {
    approach: ["The signal must leave the first flip-flop, cross the logic and settle before the next edge: add the three times.", "Invert the period to get the frequency."],
    traps: ["Leaving out clock-to-Q or setup."],
  },
  "hdl-ft-cp-pipeline": {
    approach: ["Work out the period before: one flip-flop to the next through all the logic.", "After: each stage has its own clock-to-Q and setup, with half the logic. The slowest stage sets the clock."],
    traps: ["Simply doubling the frequency."],
    afterwards: "This is exactly why CPUs are pipelined: shorter stages, faster clock, at the cost of a little register overhead per stage.",
  },
  "hdl-ft-cp-hold": {
    approach: ["Ask which clock edge a hold check compares the data against.", "Does the time until the next edge come into it?"],
  },
  "hdl-ft-cp-lut": {
    approach: ["Remember what a LUT holds, and how big that is for 4 inputs."],
  },
};
