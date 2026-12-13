import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** More Computer Engineering: virtual memory, concurrency, interrupts and timers, and Verilog. */
export const ceLessons2: Lesson[] = [
  /* ---------------- Operating systems: virtual memory ---------------- */
  {
    id: "os-virtual-memory", subjectId: "operating-systems", moduleId: "memory-management-and-virtual-memory", version: 1,
    title: "Paging and virtual memory", minutes: 45,
    summary: "How every process gets its own address space: pages and frames, translating addresses through a page table, the TLB, page faults and page replacement.",
    concepts: ["virtual memory", "virtual address", "physical address", "page", "page frame", "page table", "page offset", "TLB", "page fault", "effective access time", "LRU", "page replacement"],
    blocks: [
      { type: "text", md: `Every process behaves as if it has the whole memory to itself, starting at address 0. That's an illusion kept up by **virtual memory**: programs use **virtual addresses**, and hardware translates each one to a **physical address** in RAM on every single access.

This gives each process its own private space, so one program can't scribble over another's memory, and it lets the OS keep only the parts in use in RAM.

### Pages and frames

Virtual memory is split into fixed-size **pages**, and physical memory into **frames** of the same size, typically 4 KiB. A page can be placed in any free frame.

An address splits into two parts:

- the **virtual page number** (VPN): which page;
- the **offset**: which byte inside the page. It is copied across unchanged.

A page of $2^k$ bytes needs $k$ offset bits. With 4 KiB = $2^{12}$ byte pages and 32-bit addresses, the low 12 bits are the offset and the top 20 are the VPN.

### The page table

Each process has a **page table** that maps VPNs to frame numbers. To translate:

1. Split the virtual address into VPN and offset.
2. Look up the VPN in the page table to get the frame number.
3. Physical address = frame number followed by the same offset.

In hex with 4 KiB pages, the offset is exactly the last **3 hex digits** (12 bits), which makes examples easy:

| Step | Value |
|---|---|
| Virtual address | 0x00403A7C |
| Split it | VPN 0x00403, offset 0xA7C |
| Page table lookup | VPN 0x00403 → frame 0x1F2 |
| Physical address | 0x1F2 then 0xA7C = 0x1F2A7C |

Each page table entry also holds a **valid bit** and permission bits (read, write, execute).` },
      { type: "exercise", exercise: {
        id: "os-vm-fill-split", kind: "fill",
        prompt: "A system uses 32-bit virtual addresses and 4 KiB pages. Split the virtual address 0x12345678.",
        template: "VPN = ___ and offset = ___",
        blanks: [["0x12345", "12345", "0x012345"], ["0x678", "678"]],
        hints: ["4 KiB = 2¹² bytes, so the offset is 12 bits.", "12 bits is exactly 3 hex digits, taken from the right."],
        explanation: "The last three hex digits, 0x678, are the offset. The remaining 0x12345 is the virtual page number.",
      } },
      { type: "exercise", exercise: {
        id: "os-vm-fill-translate", kind: "fill",
        prompt: "With 4 KiB pages, the page table maps VPN 0x00042 to frame 0x0B3. Translate the virtual address 0x00042F10.",
        template: "Physical address = ___",
        blanks: [["0xB3F10", "0x0B3F10", "B3F10", "0B3F10", "0x000B3F10"]],
        hints: ["Split off the offset: the last 3 hex digits.", "Keep the offset; swap the page number for the frame number."],
        explanation: "Offset 0xF10 stays as it is. VPN 0x00042 becomes frame 0x0B3, so the physical address is 0x0B3F10.",
      } },
      { type: "text", md: `### The TLB

A page table lives in memory, so every access would need **two** memory reads: one for the page table entry and one for the data. To avoid that, the CPU keeps a small, fast cache of recent translations: the **translation lookaside buffer** (TLB).

On a TLB hit the translation is almost free. On a miss the CPU walks the page table and stores the result in the TLB. Because programs have good locality, hit rates are usually well above 95%.

The **effective access time** (EAT) with TLB lookup time $t$, memory access time $m$ and hit rate $h$ is:

$$\\text{EAT} = h\\,(t + m) + (1 - h)\\,(t + 2m)$$

For example, with $t$ = 1 ns, $m$ = 100 ns and $h$ = 0.9: EAT = 0.9 × 101 + 0.1 × 201 = 90.9 + 20.1 = 111 ns.

### Page faults

If the page table entry is **not valid**, because the page isn't in RAM right now, the access causes a **page fault**. The OS takes over: it finds the page on disk, loads it into a free frame (evicting another page if memory is full), updates the page table and restarts the instruction. Loading pages only when they're first touched is called **demand paging**.

### Choosing a page to evict

When memory is full, the **page replacement** policy picks a victim:

- **FIFO**: evict the page that was loaded earliest.
- **LRU** (least recently used): evict the page not used for the longest time.
- **Optimal**: evict the page that won't be needed for the longest time. It needs to know the future, so it's only a yardstick.

To trace one by hand, list the frames after each reference and mark each fault.` },
      { type: "exercise", exercise: {
        id: "os-vm-fill-eat", kind: "fill",
        prompt: "TLB lookup takes 2 ns, a memory access takes 50 ns and the TLB hit rate is 80%.",
        template: "EAT = ___ ns",
        blanks: [["62", "62.0"]],
        hints: ["A hit costs t + m = 52 ns; a miss costs t + 2m = 102 ns.", "Weight each by how often it happens: 0.8 and 0.2."],
        explanation: "0.8 × 52 + 0.2 × 102 = 41.6 + 20.4 = 62 ns.",
      } },
      { type: "exercise", exercise: {
        id: "os-vm-order-fault", kind: "order",
        prompt: "Put the steps of handling a page fault in order.",
        items: ["The access finds an invalid page table entry and traps to the OS", "The OS picks a free frame, evicting a page if needed", "The OS reads the page from disk into the frame", "The OS updates the page table entry and marks it valid", "The faulting instruction is restarted"],
        hints: ["The OS can't update the table until the page is actually in memory."],
        explanation: "Trap, find a frame, load the page, update the table, retry. The program never knows it happened, apart from the delay.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "os-vm-cp-lru", kind: "fill",
          prompt: "A process has 3 frames, all empty at first. It references pages in this order:\n\n1, 2, 3, 1, 4, 2, 5, 1",
          template: "LRU causes ___ page faults, and FIFO causes ___.",
          blanks: [["7"], ["6"]],
          hints: ["The first three references always fault, filling the frames.", "For LRU, after each reference note which page was used least recently. For FIFO, note which was loaded first.", "The reference to 1 at position 4 is a hit in both."],
          explanation: "LRU evicts 2, 3, 1, 4 in turn: faults on 1, 2, 3, 4, 2, 5, 1, so 7. FIFO evicts 1, 2, 3 in turn and gets a hit on the second 2: faults on 1, 2, 3, 4, 5, 1, so 6. LRU usually does better than FIFO, but not on every reference string.",
        },
        { id: "os-vm-cp-bits", kind: "fill",
          prompt: "A system has 32-bit virtual addresses and 16 KiB pages.",
          template: "The offset is ___ bits, the VPN is ___ bits, and a flat page table has 2^___ entries.",
          blanks: [["14"], ["18"], ["18"]],
          hints: ["16 KiB = 2¹⁴ bytes.", "The VPN takes the remaining bits, and there is one entry per possible VPN."],
          explanation: "16 KiB = 2¹⁴, so the offset is 14 bits and the VPN 32 − 14 = 18 bits. One entry per page gives 2¹⁸ = 262,144 entries.",
        },
        { id: "os-vm-cp-tlb", kind: "mcq",
          prompt: "What does the TLB store?",
          options: ["Recently used data from memory", "Recent virtual-to-physical page translations", "Pages that have been swapped out to disk", "The page table of every process"], answer: 1,
          hints: ["It's there to avoid an extra memory read on every access. Which read?"],
          explanation: "The TLB caches page table entries: VPN → frame. The data cache is a separate cache for the data itself.",
        },
      ] },
    ],
  },

  /* ---------------- Operating systems: concurrency ---------------- */
  {
    id: "os-concurrency", subjectId: "operating-systems", moduleId: "concurrency-and-synchronisation", version: 1,
    title: "Race conditions, locks and deadlock", minutes: 40,
    summary: "Why threads sharing data go wrong, how mutexes and semaphores protect critical sections, the producer–consumer pattern, and the four conditions for deadlock.",
    concepts: ["race condition", "critical section", "mutex", "semaphore", "producer-consumer", "deadlock", "circular wait", "lock ordering"],
    blocks: [
      { type: "text", md: `Threads in one process share memory, which makes them fast to communicate and easy to get wrong.

### A race condition

\`count++\` looks like one step, but the CPU does three: **load** count into a register, **add** 1, **store** it back. If two threads run it at the same time, their steps can interleave:

| Thread A | Thread B | count in memory |
|---|---|---|
| load (0) | | 0 |
| | load (0) | 0 |
| add → 1 | | 0 |
| | add → 1 | 0 |
| store 1 | | 1 |
| | store 1 | 1 |

Two increments, but count ends at 1: an update was **lost**. When the result depends on the timing of threads, that's a **race condition**. Races are hard to find because most runs give the right answer.

### Critical sections and mutexes

Code that touches shared data is a **critical section**, and only one thread may be inside it at a time. A **mutex** (mutual exclusion lock) enforces that:

\`\`\`
lock(&m);
count++;        /* critical section */
unlock(&m);
\`\`\`

A thread that calls \`lock\` while another holds the mutex waits until it's released.

### Semaphores

A **semaphore** is a counter with two atomic operations:

- **wait** (also called P or down): if the value is above 0, decrement it and continue; otherwise block until it is.
- **signal** (V or up): increment the value, waking one waiting thread if there is one.

A semaphore that starts at 1 works like a mutex. One that starts at $N$ lets up to $N$ threads in at once, which is useful for a pool of $N$ resources.

### Producer and consumer

A producer puts items into a buffer of $N$ slots and a consumer takes them out. Three semaphores coordinate them:

- \`empty\`, starting at $N$: free slots. The producer waits on it before adding.
- \`full\`, starting at 0: filled slots. The consumer waits on it before removing.
- \`mutex\`, starting at 1: protects the buffer itself.

The producer does wait(empty), wait(mutex), add item, signal(mutex), signal(full). The consumer does the mirror image.` },
      { type: "exercise", exercise: {
        id: "os-conc-multi-values", kind: "multi",
        prompt: "count starts at 0. Two threads each run `count++` once, with no lock. Which final values are possible? Select all that apply.",
        options: ["0", "1", "2", "3"],
        answers: [1, 2],
        hints: ["If the threads don't overlap at all, what happens?", "If both load before either stores, what happens?"],
        explanation: "Run one after the other, count is 2. If both load 0 before either stores, both store 1. It can't be 0 (someone stores at least 1) or 3 (only two increments happen).",
      } },
      { type: "exercise", exercise: {
        id: "os-conc-fill-sem", kind: "fill",
        prompt: "A producer and a consumer share a buffer with 5 slots.",
        template: "empty starts at ___, full starts at ___ and mutex starts at ___.",
        blanks: [["5"], ["0"], ["1"]],
        hints: ["At the start, how many slots are free and how many hold an item?", "A semaphore used as a mutex lets exactly one thread in."],
        explanation: "All 5 slots start free (empty = 5), none are filled (full = 0), and the buffer lock starts unlocked (mutex = 1).",
      } },
      { type: "text", md: `### Deadlock

Locks bring a new danger. Thread A holds lock 1 and waits for lock 2; thread B holds lock 2 and waits for lock 1. Neither can ever continue: a **deadlock**.

Deadlock needs **all four** of these conditions at once (the Coffman conditions):

1. **Mutual exclusion**: a resource can be held by only one thread.
2. **Hold and wait**: a thread holds one resource while waiting for another.
3. **No preemption**: a resource can't be taken away; it's only released voluntarily.
4. **Circular wait**: there's a cycle of threads, each waiting for a resource held by the next.

Break any one and deadlock can't happen. The most practical fix is **lock ordering**: number all locks and always acquire them in increasing order. Then a cycle is impossible, which removes circular wait.` },
      { type: "exercise", exercise: {
        id: "os-conc-match-coffman", kind: "match",
        prompt: "Match each deadlock condition to its description.",
        pairs: [["Mutual exclusion", "Only one thread can use the resource at a time"], ["Hold and wait", "A thread keeps what it has while asking for more"], ["No preemption", "Resources can't be forcibly taken away"], ["Circular wait", "Each thread in a loop waits for the next one's resource"]],
        hints: ["Read each name literally."],
        explanation: "All four must hold for deadlock. Lock ordering breaks circular wait; requesting everything at once breaks hold and wait.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "os-conc-cp-order", kind: "mcq",
          prompt: "Thread A locks m1 then m2. Thread B locks m2 then m1. What is the simplest change that makes deadlock impossible?",
          options: ["Make both threads lock m1 then m2", "Add a third mutex", "Make the critical sections shorter", "Give thread A a higher priority"], answer: 0,
          hints: ["Which of the four conditions does the current code satisfy that a fixed order would break?"],
          explanation: "If every thread takes locks in the same order, no cycle of waiting can form, so circular wait is impossible. Shorter sections or priorities only make deadlock rarer.",
        },
        { id: "os-conc-cp-sem", kind: "fill",
          prompt: "A semaphore starts at 3. Five threads each call wait() on it, then one of the running threads calls signal().",
          template: "___ threads are still blocked, and the semaphore's value is ___.",
          blanks: [["1"], ["0"]],
          hints: ["The first three waits succeed and bring the value to 0.", "A signal with threads waiting wakes one of them instead of leaving the value raised."],
          explanation: "Three threads get in (value 3 → 0) and two block. The signal wakes one of them, so one is still blocked and the value stays 0.",
        },
        { id: "os-conc-cp-race", kind: "mcq",
          prompt: "Why might a program with a race condition pass its tests every time?",
          options: ["Races only happen on single-core CPUs", "The bad interleaving is rare, so it may not occur during a test run", "Compilers remove race conditions", "Tests run with locks automatically"], answer: 1,
          hints: ["A race depends on timing."],
          explanation: "The harmful ordering needs the threads to switch at exactly the wrong moment. It can be rare on a test machine and common under real load.",
        },
      ] },
    ],
  },

  /* ---------------- Embedded systems: interrupts and timers ---------------- */
  {
    id: "es-interrupts-timers", subjectId: "embedded-systems", moduleId: "interrupts-and-timers", version: 1,
    title: "Interrupts, polling and timers", minutes: 40,
    summary: "How a microcontroller reacts to events: polling versus interrupts, what happens when an interrupt fires, writing safe ISRs, and setting up a hardware timer with a prescaler.",
    concepts: ["interrupt", "polling", "interrupt service routine", "interrupt vector table", "volatile", "hardware timer", "prescaler", "PWM", "duty cycle"],
    blocks: [
      { type: "text", md: `A microcontroller often waits for things: a button press, a byte arriving on a serial line, a sensor reading. There are two ways to notice them.

### Polling

The program keeps checking a status flag in a loop:

\`\`\`
while (1) {
    if (button_pressed()) handle_press();
    /* other work */
}
\`\`\`

Polling is simple and predictable, but it wastes time checking when nothing has happened, and it can miss a short event if the loop is busy elsewhere.

### Interrupts

With an **interrupt**, the hardware tells the CPU when the event happens. The CPU:

1. finishes the instruction it's running,
2. saves its context (at least the program counter and status register),
3. looks up the handler's address in the **interrupt vector table**,
4. runs the **interrupt service routine** (ISR),
5. restores the context and carries on where it left off.

The main program doesn't need to check anything; the CPU can even sleep until an interrupt wakes it, which saves a lot of power.

### Writing a good ISR

- **Keep it short.** While it runs, other interrupts may be delayed. Set a flag or copy a value, and do the slow work in the main loop.
- **Clear the interrupt flag** if the hardware doesn't do it automatically, or the ISR will fire again immediately.
- **Don't wait or print** inside an ISR: no delays, no busy loops.
- Mark variables shared between an ISR and the main code \`volatile\`, so the compiler re-reads them from memory each time instead of keeping a stale copy in a register.

\`\`\`
volatile uint8_t pressed = 0;

void button_isr(void) {   /* runs on the button's interrupt */
    pressed = 1;
    clear_button_flag();
}

int main(void) {
    while (1) {
        if (pressed) { pressed = 0; toggle_led(); }
    }
}
\`\`\`` },
      { type: "exercise", exercise: {
        id: "es-int-order", kind: "order",
        prompt: "Put the steps of handling an interrupt in order.",
        items: ["A peripheral raises an interrupt request", "The CPU finishes its current instruction", "The CPU saves its context", "The CPU jumps to the ISR through the vector table", "The ISR runs and clears the flag", "The context is restored and the program continues"],
        hints: ["The CPU never abandons an instruction halfway through.", "It has to save where it was before jumping anywhere."],
        explanation: "Request, finish the instruction, save context, jump via the vector table, run the ISR, restore and resume.",
      } },
      { type: "exercise", exercise: {
        id: "es-int-mcq-volatile", kind: "mcq",
        prompt: "In the example above, what could go wrong if `pressed` were not declared `volatile`?",
        options: ["The ISR would never run", "The compiler might keep pressed in a register in main's loop and never see the ISR's change", "pressed would be reset to 0 on every interrupt", "Nothing: volatile only matters for floating-point numbers"], answer: 1,
        hints: ["From the compiler's point of view, nothing inside main's loop ever sets pressed to 1."],
        explanation: "The compiler can't see that an ISR changes pressed, so it may read it once and loop on that cached value forever. volatile forces a fresh read every time.",
      } },
      { type: "text", md: `### Hardware timers

A **timer** is a counter that goes up by one on each tick of a clock. A **prescaler** divides the CPU clock first, so the counter ticks more slowly:

$$f_{\\text{timer}} = \\frac{f_{\\text{clk}}}{\\text{prescaler}} \\qquad \\text{ticks} = f_{\\text{timer}} \\times \\text{time}$$

With a 16 MHz clock and a prescaler of 64, the timer ticks at 250 kHz: once every 4 µs. One millisecond is 250 ticks.

A timer can raise an interrupt when it **overflows** (an 8-bit timer after 256 ticks, a 16-bit one after 65,536), or when it reaches a **compare value** you set. Set the compare value for 1 ms and you get a reliable 1 ms interrupt to drive a clock, a scheduler or a blinking LED, with no busy waiting.

### PWM

**Pulse-width modulation** switches an output on and off quickly with a fixed period. The **duty cycle** is the fraction of each period it spends on. A 25% duty cycle on an LED makes it look about a quarter as bright; on a motor it sets the speed. Timers generate PWM in hardware, with no CPU time at all.` },
      { type: "exercise", exercise: {
        id: "es-int-fill-ticks", kind: "fill",
        prompt: "A microcontroller runs at 16 MHz and its timer uses a prescaler of 256.",
        template: "The timer ticks at ___ Hz, so 10 ms is ___ ticks.",
        blanks: [["62500", "62,500", "62 500"], ["625"]],
        hints: ["16,000,000 ÷ 256.", "Multiply the tick rate by 0.01 s."],
        explanation: "16,000,000 / 256 = 62,500 Hz. In 10 ms that's 62,500 × 0.01 = 625 ticks.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "es-int-cp-overflow", kind: "fill",
          prompt: "A 16-bit timer runs at 8 MHz with a prescaler of 8. It counts from 0 and overflows after 65,536 ticks.",
          template: "One tick is ___ µs, and the timer overflows every ___ ms (to 1 decimal place).",
          blanks: [["1"], ["65.5", "65.54"]],
          hints: ["8 MHz ÷ 8 = 1 MHz.", "65,536 ticks of 1 µs each."],
          explanation: "The timer ticks at 1 MHz, so each tick is 1 µs, and 65,536 µs ≈ 65.5 ms.",
        },
        { id: "es-int-cp-isr", kind: "multi",
          prompt: "Which of these belong in a well-written ISR? Select all that apply.",
          options: ["Setting a volatile flag for the main loop", "Clearing the interrupt flag", "Calling delay(500) to debounce a button", "Printing a message over the serial port", "Copying a received byte into a buffer"],
          answers: [0, 1, 4],
          hints: ["Anything slow holds up every other interrupt."],
          explanation: "Set a flag, clear the interrupt, copy data quickly. Delays and printing are slow and belong in the main loop.",
        },
        { id: "es-int-cp-pwm", kind: "fill",
          prompt: "A PWM signal has a period of 20 ms and stays high for 5 ms of each period.",
          template: "Its duty cycle is ___ % and its frequency is ___ Hz.",
          blanks: [["25"], ["50"]],
          hints: ["Duty cycle = time high ÷ period.", "Frequency = 1 ÷ period."],
          explanation: "5 / 20 = 25%. A 20 ms period repeats 1 / 0.02 = 50 times a second.",
        },
      ] },
    ],
  },

  /* ---------------- HDL: Verilog ---------------- */
  {
    id: "hdl-verilog", subjectId: "hdl-fpga", moduleId: "hdl-fundamentals", version: 1,
    title: "Verilog: describing hardware", minutes: 40,
    summary: "Modules and ports, continuous assignment, combinational and clocked always blocks, blocking versus non-blocking assignment, and the latches you get by accident.",
    concepts: ["Verilog", "hardware description language", "Verilog module", "continuous assignment", "always block", "non-blocking assignment", "blocking assignment", "inferred latch", "testbench", "synthesis"],
    blocks: [
      { type: "text", md: `A **hardware description language** (HDL) such as Verilog looks like code, but it describes a **circuit**. Every statement becomes hardware, and all that hardware works **at the same time**: there is no "next line" in a circuit.

The same description can be **simulated** (to test it) and **synthesised** (turned into real gates on an FPGA or chip).

### Modules

A design is built from **modules**, each with named input and output ports, like a chip with pins. Here is a 2-to-1 multiplexer:

\`\`\`
module mux2 (input a, input b, input sel, output y);
  assign y = sel ? b : a;
endmodule
\`\`\`

\`assign\` is a **continuous assignment**: y is permanently wired to that expression and changes whenever a, b or sel change. It describes combinational logic.

Multi-bit signals give a range: \`wire [7:0] data;\` is an 8-bit bus, with bit 7 the most significant. Constants give their width and base: \`4'b1010\` is a 4-bit binary 10, and \`8'hFF\` is 8-bit hex FF.

### always blocks

For anything more involved, use an \`always\` block.

**Combinational logic**: \`always @(*)\` re-evaluates whenever any input changes. Signals assigned inside are declared \`reg\` (despite the name, this doesn't have to mean a register).

\`\`\`
always @(*) begin
  case (sel)
    2'b00: y = a;
    2'b01: y = b;
    2'b10: y = c;
    default: y = d;
  endcase
end
\`\`\`

**Sequential logic**: \`always @(posedge clk)\` runs only on the clock's rising edge, so it describes flip-flops. A 4-bit counter with synchronous reset:

\`\`\`
module counter4 (input clk, input reset, output reg [3:0] q);
  always @(posedge clk) begin
    if (reset) q <= 4'b0000;
    else       q <= q + 1;
  end
endmodule
\`\`\`

A 4-bit value wraps around after 15, back to 0.` },
      { type: "exercise", exercise: {
        id: "hdl-v-mcq-assign", kind: "mcq",
        prompt: "What hardware does `assign y = sel ? b : a;` describe?",
        options: ["A D flip-flop", "A 2-to-1 multiplexer", "An AND gate", "A latch"], answer: 1,
        hints: ["sel chooses which input appears on y."],
        explanation: "When sel is 1, y = b; when sel is 0, y = a. That's a 2-to-1 mux, and it's purely combinational.",
      } },
      { type: "exercise", exercise: {
        id: "hdl-v-fill-counter", kind: "fill",
        prompt: "counter4 is reset, then reset goes low and 18 rising clock edges arrive.",
        template: "q = ___ in decimal, which is 4'b___",
        blanks: [["2"], ["0010"]],
        hints: ["A 4-bit counter goes 0 to 15 and then wraps to 0.", "18 mod 16."],
        explanation: "After 16 edges it's back at 0; two more make it 2, which is 0010 in binary.",
      } },
      { type: "text", md: `### Blocking and non-blocking assignment

Verilog has two assignment operators, and mixing them up is the classic beginner bug.

- **Non-blocking** \`<=\`: every right-hand side is evaluated first, using the old values, and then all the left-hand sides update together. That's exactly how flip-flops behave on a clock edge. **Use \`<=\` in clocked always blocks.**
- **Blocking** \`=\`: assignments happen in order, like ordinary code. **Use \`=\` in combinational always blocks.**

\`\`\`
always @(posedge clk) begin
  a <= b;
  b <= a;     /* swaps a and b, like two flip-flops wired across */
end
\`\`\`

Written with \`=\`, the first line would overwrite a before the second line read it, so both would end up equal to the old b.

### Accidental latches

In a combinational always block, every output must get a value on **every** path. If one case is missing, the output has to remember its old value, and the synthesiser builds a **latch** to do it. That's almost never what you wanted. Give every \`if\` an \`else\` and every \`case\` a \`default\`, or set a default value at the top of the block.

### Testbenches

A **testbench** is a module with no ports that creates the design, drives its inputs and checks its outputs in simulation. It can use things that aren't hardware, such as delays (\`#10\`) and \`$display\`. These can't be synthesised.` },
      { type: "exercise", exercise: {
        id: "hdl-v-mcq-swap", kind: "mcq",
        prompt: "Before a rising clock edge, a = 3 and b = 7. This runs on the edge:\n\n```\nalways @(posedge clk) begin\n  a <= b;\n  b <= a;\nend\n```\n\nWhat are a and b afterwards?",
        options: ["a = 7, b = 3", "a = 7, b = 7", "a = 3, b = 3", "a = 3, b = 7"], answer: 0,
        hints: ["With <=, every right-hand side uses the value from before the edge."],
        explanation: "Both right-hand sides read the old values (b = 7, a = 3), then both update together: a = 7, b = 3. The registers swap.",
      } },
      { type: "exercise", exercise: {
        id: "hdl-v-match", kind: "match",
        prompt: "Match each piece of Verilog to the hardware it describes.",
        pairs: [["assign y = a & b;", "Combinational logic, continuously driven"], ["always @(posedge clk) q <= d;", "A D flip-flop"], ["always @(*) with a case that has no default", "Possibly an unwanted latch"], ["A module with no ports that uses #10 delays", "A testbench, for simulation only"]],
        hints: ["Clock edge means flip-flops. Missing paths in combinational logic mean memory you didn't ask for."],
        explanation: "assign is combinational; a posedge block makes flip-flops; a missing default makes a latch; delays and no ports mean a testbench.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "hdl-v-cp-literals", kind: "fill",
          prompt: "Read these Verilog values and declarations.",
          template: "4'b1010 is ___ in decimal, 8'hFF is ___ in decimal, and wire [15:0] bus has ___ bits.",
          blanks: [["10"], ["255"], ["16"]],
          hints: ["The number before the ' is the width; the letter is the base.", "[15:0] counts from 15 down to 0, inclusive."],
          explanation: "1010₂ = 10, FF₁₆ = 255, and bits 15 down to 0 make 16 bits.",
        },
        { id: "hdl-v-cp-latch", kind: "mcq",
          prompt: "This combinational block synthesises with a warning about a latch. Why?\n\n```\nalways @(*) begin\n  if (enable) y = a;\nend\n```",
          options: ["always @(*) can't contain an if", "When enable is 0, y isn't assigned, so it must hold its old value", "y should be declared as a wire", "It should use <= instead of ="], answer: 1,
          hints: ["What value does y take when enable is 0?"],
          explanation: "With no else, y keeps its previous value when enable is 0, and holding a value needs memory: a latch. Add else y = 0; (or whatever y should be).",
        },
        { id: "hdl-v-cp-ops", kind: "mcq",
          prompt: "Which assignment operator should you use inside `always @(posedge clk)`?",
          options: ["= (blocking)", "<= (non-blocking)", "assign", "Either: they always behave the same"], answer: 1,
          hints: ["Flip-flops all sample their inputs at the same instant."],
          explanation: "Non-blocking assignment updates every register together from the old values, which matches how flip-flops behave on a clock edge.",
        },
      ] },
    ],
  },
];

/** Tutor walkthroughs for the exercises above: how to approach each one, never the answer. */
export const ceWalkthroughs2: Record<string, Walkthrough> = {
  /* Virtual memory */
  "os-vm-fill-split": {
    approach: ["Work out how many bits the offset needs: page size = 2^k bytes means k bits.", "Turn that into hex digits (4 bits each) and split the address from the right."],
    traps: ["Splitting from the left.", "Treating 4 KiB as 4000 bytes."],
  },
  "os-vm-fill-translate": {
    approach: ["Split off the offset (the last 3 hex digits for 4 KiB pages).", "Look up the page number in the table and put the frame number in front of the same offset."],
    traps: ["Changing the offset: it's copied across unchanged."],
  },
  "os-vm-fill-eat": {
    approach: ["Work out the cost of a hit (TLB plus one memory access) and of a miss (TLB plus two).", "Weight each by its probability and add."],
    traps: ["Forgetting the TLB lookup time on a miss.", "Counting only one memory access on a miss."],
  },
  "os-vm-order-fault": {
    approach: ["Start from the moment the hardware notices the problem.", "The page has to be in memory before the table can say it is, and the table has to be right before the instruction can succeed."],
  },
  "os-vm-cp-lru": {
    approach: ["Make a table with one column per reference and one row per frame.", "For each reference: hit or fault? On a fault with full frames, pick the victim by the policy.", "Do the whole string once for LRU and once for FIFO, counting faults."],
    traps: ["For LRU, using the time a page was loaded rather than last used.", "Forgetting that the first three references always fault."],
    afterwards: "LRU usually beats FIFO, but not on every string, which is why real systems measure rather than assume.",
  },
  "os-vm-cp-bits": {
    approach: ["Write the page size as a power of two to get the offset bits.", "The VPN gets the rest of the address bits.", "A flat page table needs one entry for every possible VPN."],
  },
  "os-vm-cp-tlb": {
    approach: ["Remember why the TLB exists: to skip the extra memory read on every access.", "Which read is that?"],
    traps: ["Confusing the TLB with the data cache."],
  },

  /* Concurrency */
  "os-conc-multi-values": {
    approach: ["Split count++ into load, add, store for each thread.", "Try the case where one thread finishes before the other starts.", "Then try the case where both load before either stores."],
    traps: ["Assuming count++ is a single, indivisible step."],
  },
  "os-conc-fill-sem": {
    approach: ["Think about the buffer at the very start: how many slots are free, and how many hold items?", "Then think about what value lets exactly one thread into a critical section."],
  },
  "os-conc-match-coffman": {
    approach: ["Read each condition's name literally and look for the description that says the same thing."],
  },
  "os-conc-cp-order": {
    approach: ["Draw who holds what and who waits for what. Where is the cycle?", "Which change makes that cycle impossible, rather than just less likely?"],
    traps: ["Picking a change that makes deadlock rarer but still possible."],
  },
  "os-conc-cp-sem": {
    approach: ["Trace the value: each successful wait takes 1 away; a wait at 0 blocks.", "Then work out what a signal does when someone is already waiting."],
    traps: ["Letting the value go negative in this model.", "Raising the value to 1 when a waiting thread is woken."],
  },
  "os-conc-cp-race": {
    approach: ["Remember what a race depends on, and how often the harmful timing actually happens."],
  },

  /* Interrupts and timers */
  "es-int-order": {
    approach: ["Start with the device, end with the interrupted program carrying on.", "The CPU must save where it was before it jumps anywhere."],
  },
  "es-int-mcq-volatile": {
    approach: ["Look at main's loop from the compiler's point of view: is there any code there that sets pressed to 1?", "So what might an optimising compiler decide it's allowed to do?"],
  },
  "es-int-fill-ticks": {
    approach: ["Divide the clock by the prescaler to get the tick rate.", "Multiply by the time in seconds to get the number of ticks."],
    traps: ["Using 10 instead of 0.01 for 10 ms."],
  },
  "es-int-cp-overflow": {
    approach: ["Find the tick rate, then the length of one tick.", "Multiply by the number of ticks before overflow and convert to milliseconds."],
  },
  "es-int-cp-isr": {
    approach: ["For each option ask: is it quick, and does it have to happen right now?"],
    traps: ["Debouncing with a delay inside the ISR."],
  },
  "es-int-cp-pwm": {
    approach: ["Duty cycle is time on divided by the period.", "Frequency is one divided by the period in seconds."],
  },

  /* Verilog */
  "hdl-v-mcq-assign": {
    approach: ["Read the ?: as an if/else: which input reaches y in each case?"],
  },
  "hdl-v-fill-counter": {
    approach: ["How many values can 4 bits hold before wrapping?", "Find the remainder of the number of edges after dividing by that, then write it in 4-bit binary."],
  },
  "hdl-v-mcq-swap": {
    approach: ["With <=, first read every right-hand side using the values from before the edge.", "Then update all the left-hand sides at once."],
    traps: ["Reading it top to bottom like ordinary code, as if it used =."],
  },
  "hdl-v-match": {
    approach: ["Spot the clue in each: assign, posedge, a missing default, or delays with no ports."],
  },
  "hdl-v-cp-literals": {
    approach: ["The number before the apostrophe is the width; the letter after it is the base.", "For [15:0], count the bits from 15 down to 0, including both ends."],
  },
  "hdl-v-cp-latch": {
    approach: ["Ask what y should be when enable is 0. Does the code say?", "If it doesn't, the hardware has to remember something. What remembers?"],
  },
  "hdl-v-cp-ops": {
    approach: ["Think about how a row of flip-flops behaves at a clock edge: do they update one after another, or together?"],
  },
};
