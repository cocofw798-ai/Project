import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Computer Engineering, part six: real-time systems, device drivers, firmware and boot, and parallel computing. */
export const ceLessons6: Lesson[] = [
  /* ---------------- Embedded systems: real-time ---------------- */
  {
    id: "es-rtos", subjectId: "embedded-systems", moduleId: "real-time-systems", version: 1,
    title: "Real-time systems: deadlines, RTOS scheduling and priority inversion", minutes: 45,
    summary: "When late is wrong: hard and soft deadlines, worst-case execution time, how an RTOS schedules tasks, rate-monotonic scheduling and its utilisation bound, and the priority inversion that nearly lost a Mars mission.",
    concepts: ["real-time system", "hard real-time", "deadline", "RTOS", "worst-case execution time", "rate-monotonic scheduling", "utilisation bound", "priority inversion", "priority inheritance", "jitter"],
    blocks: [
      { type: "text", md: `In a **real-time system**, an answer that arrives late is a wrong answer. "Real-time" doesn't mean fast; it means **predictable**: every job finishes before its **deadline**.

### Hard and soft

- **Hard real-time**: missing a deadline is a failure. An airbag that fires 200 ms late is useless; so is an engine controller that misses a spark.
- **Soft real-time**: lateness makes results worse but still useful. A dropped video frame is annoying, not dangerous.

### Thinking in worst cases

Average speed doesn't matter here. What matters is the **worst-case execution time** (WCET) of each task: the longest it could ever take, counting cache misses, interrupts and the slowest path through the code. Designers also watch **jitter**: how much the start or finish time of a periodic task wobbles from one period to the next.

### An RTOS

A **real-time operating system** (FreeRTOS, Zephyr, VxWorks) is small and simple. It runs **tasks**, each with a fixed priority, and uses **preemptive priority scheduling**: the highest-priority task that's ready always runs, immediately, even if that means interrupting a lower one. It offers mutexes, queues and timers with known, bounded costs.

### Rate-monotonic scheduling

Most real-time work is **periodic**: read a sensor every 10 ms, update a display every 50 ms. Give each task $i$ a run time $C_i$ (its WCET) and a period $T_i$ (also its deadline). **Rate-monotonic scheduling** (RMS) gives the **shortest period the highest priority**.

The **utilisation** is the share of the CPU the tasks need:

$$U = \\sum_i \\frac{C_i}{T_i}$$

If $U > 1$, no scheduler can meet every deadline. Liu and Layland proved RMS is guaranteed to meet every deadline when

$$U \\le n\\left(2^{1/n} - 1\\right)$$

for $n$ tasks: 1.0 for one task, 0.828 for two, 0.780 for three, falling towards 0.693 (ln 2) for many. Above the bound RMS *might* still work, but you have to check the actual schedule. (Dynamic **earliest-deadline-first** scheduling can reach 100%, at the cost of changing priorities at run time.)

Example: tasks with (C, T) of (1, 4), (2, 8) and (3, 12) ms have U = 0.25 + 0.25 + 0.25 = **0.75**, under the 0.780 bound for three tasks, so RMS meets every deadline.

### Priority inversion

Three tasks share a mutex: high (H), medium (M) and low (L) priority.

1. L locks the mutex.
2. H wakes up, needs the mutex, and blocks.
3. M wakes up. It doesn't need the mutex, but it outranks L, so it **preempts** L.
4. Now H is stuck behind M, a lower-priority task, for as long as M runs.

That's **priority inversion**. In 1997 it kept resetting the Mars Pathfinder lander until engineers diagnosed it from Earth. The fix is **priority inheritance**: while L holds a mutex that H wants, L temporarily runs at H's priority, so M can't get in the way. L finishes its critical section quickly, releases the mutex, and drops back.` },
      { type: "exercise", exercise: {
        id: "es-rt-fill-u", kind: "fill",
        prompt: "Three periodic tasks have (C, T) of (2, 10), (3, 15) and (5, 50) ms.",
        template: "U = ___",
        blanks: [["0.5", "0.50", "50%", ".5"]],
        hints: ["Add C / T for each task."],
        explanation: "2/10 + 3/15 + 5/50 = 0.2 + 0.2 + 0.1 = 0.5.",
      } },
      { type: "exercise", exercise: {
        id: "es-rt-match-terms", kind: "match",
        prompt: "Match each term to its meaning.",
        pairs: [["Hard real-time", "A missed deadline is a failure"], ["Soft real-time", "Late results are worse but still useful"], ["WCET", "The longest a task could ever take to run"], ["Jitter", "How much a periodic task's timing varies"]],
        hints: ["Two of these are kinds of system; two are measurements of tasks."],
        explanation: "Hard and soft describe how bad lateness is; WCET and jitter are the timings designers analyse.",
      } },
      { type: "exercise", exercise: {
        id: "es-rt-order-inversion", kind: "order",
        prompt: "Put the steps of a priority inversion in order.",
        items: ["Low-priority task L locks a mutex", "High-priority task H wakes and blocks waiting for the mutex", "Medium-priority task M wakes and preempts L", "H waits for M to finish, though M never needed the mutex"],
        hints: ["The trouble starts when the lowest task grabs the shared resource."],
        explanation: "L takes the lock, H blocks on it, M outranks L and runs, and so H is effectively waiting on M.",
      } },
      { type: "exercise", exercise: {
        id: "es-rt-mcq-rms", kind: "mcq",
        prompt: "Under rate-monotonic scheduling, tasks have periods of 10 ms, 25 ms and 50 ms. Which gets the highest priority?",
        options: ["The 10 ms task", "The 25 ms task", "The 50 ms task", "Whichever has the longest run time"], answer: 0,
        hints: ["'Rate' means how often the task runs."],
        explanation: "RMS ranks by rate: the task that runs most often (shortest period, 10 ms) gets the highest priority.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "es-rt-cp-bound", kind: "mcq",
          prompt: "Two tasks have (C, T) of (2, 5) and (4, 10) ms. Is RMS guaranteed to meet every deadline by the utilisation bound?",
          options: ["Yes: U = 0.8, under the two-task bound of about 0.83", "No: U = 0.8 is over the bound", "No: U = 1.2", "It can't be known without running it"], answer: 0,
          hints: ["Work out U, then compare with n(2^(1/n) − 1) for n = 2."],
          explanation: "U = 2/5 + 4/10 = 0.8, and the bound for two tasks is 2(√2 − 1) ≈ 0.828. 0.8 ≤ 0.828, so it's guaranteed.",
        },
        { id: "es-rt-cp-over", kind: "fill",
          prompt: "To the two tasks above (U = 0.8) you add a third with C = 1 ms, T = 4 ms.",
          template: "U becomes ___, so the answer to 'can any scheduler meet every deadline?' is ___.",
          blanks: [["1.05", "105%"], ["no", "No"]],
          hints: ["1/4 = 0.25.", "What does U above 1 mean about how much CPU time is needed?"],
          explanation: "0.8 + 0.25 = 1.05: the tasks need more than 100% of the CPU, so some deadline must be missed whatever the scheduler does.",
        },
        { id: "es-rt-cp-fix", kind: "mcq",
          prompt: "What does priority inheritance do?",
          options: ["Gives every task the same priority", "While a low task holds a mutex a higher task wants, the low task runs at the higher priority", "Makes the high-priority task skip the mutex", "Lets the medium task finish first on purpose"], answer: 1,
          hints: ["The goal is to stop M from getting between L and H."],
          explanation: "Boosting L to H's priority means M can't preempt it, so L releases the mutex quickly and H can run.",
        },
      ] },
    ],
  },

  /* ---------------- HW/SW integration: device drivers ---------------- */
  {
    id: "hw-device-drivers", subjectId: "hw-sw-integration", moduleId: "device-drivers", version: 1,
    title: "Device drivers: polling, interrupts and DMA", minutes: 40,
    summary: "How an operating system talks to hardware: what a driver is, why it runs in kernel mode, moving data by polling, interrupts and DMA, splitting interrupt work into halves, and ring buffers.",
    concepts: ["device driver", "kernel mode", "system call", "polling", "interrupt", "DMA", "ring buffer", "top half", "block device"],
    blocks: [
      { type: "text", md: `Thousands of different network cards, disks, GPUs and sensors all have their own registers and quirks. A **device driver** is the code that knows one device's details and presents it to the rest of the operating system through a standard interface: "read some bytes", "send this packet", "write this block". Drivers make up most of the Linux kernel's source code.

### Why drivers live in the kernel

A driver touches device registers and memory directly, so it runs in **kernel mode**, with full access to the machine. User programs run in **user mode** and can't touch hardware at all. To read a file or send a packet they make a **system call**, and the kernel passes the request on to the right driver.

The flip side: a bug in a driver can crash or compromise the whole system, which is why drivers are among the most carefully reviewed (and still most common) sources of crashes.

On Unix-like systems devices appear as files under \`/dev\`:

- **Character devices** (serial ports, keyboards) are streams of bytes.
- **Block devices** (SSDs, disks) are arrays of fixed-size blocks that can be read in any order.
- Network interfaces are handled by the networking stack instead.

### Three ways to move data

1. **Polling** (programmed I/O): the CPU keeps reading a status register until the device is ready, then copies each byte itself. Simple, and fine for very fast or very rare events, but the CPU is busy the whole time.
2. **Interrupts**: the device signals the CPU when it needs attention. The CPU does useful work in between. Still, the CPU moves every byte, and each interrupt costs about a microsecond of overhead.
3. **DMA** (direct memory access): the driver tells the device *where* in memory to put the data. The device's DMA engine copies it while the CPU does other things, then raises **one** interrupt when a whole buffer is done.

A 1 Gbit/s network card receives 125 million bytes a second. An interrupt per byte would need more than a whole CPU; DMA with an interrupt per batch of packets needs a tiny fraction of one.

### Splitting the interrupt handler

While an interrupt handler runs, other interrupts may be held off, and it can't sleep or wait. So drivers split the work:

- The **top half** (the interrupt handler proper) does only the urgent minimum: acknowledge the device, note what happened, grab data that would otherwise be lost, and schedule the rest.
- The **bottom half** (Linux softirqs, tasklets or work queues) does the slow part later, with interrupts enabled: processing packets, waking up waiting programs.

### Ring buffers

Drivers and devices usually share a **ring buffer** (circular buffer): an array of $N$ slots with a **head** (next slot to fill) and a **tail** (next slot to empty). Both wrap around:

- items in use = (head − tail) mod N
- empty when head = tail; full when (head + 1) mod N = tail (one slot is kept free to tell the two apart)

The producer only moves the head and the consumer only moves the tail, so a device and a driver can share it with very little locking. Network cards keep rings of DMA descriptors, each pointing at a packet buffer.` },
      { type: "exercise", exercise: {
        id: "hw-dd-match-io", kind: "match",
        prompt: "Match each technique to what it means.",
        pairs: [["Polling", "The CPU keeps checking a status register"], ["Interrupt", "The device signals the CPU when it needs attention"], ["DMA", "The device copies data to memory itself, then signals once"], ["System call", "How a user program asks the kernel to do I/O"]],
        hints: ["Three of these are ways to move data; one is how a program crosses into the kernel."],
        explanation: "Polling wastes CPU waiting; interrupts free it between events; DMA frees it from copying too; system calls are the doorway from user programs into the kernel.",
      } },
      { type: "exercise", exercise: {
        id: "hw-dd-fill-ring", kind: "fill",
        prompt: "A ring buffer has 8 slots. head = 6 (next slot to fill) and tail = 2 (next slot to empty).",
        template: "It holds ___ items. After 3 more items are added, head = ___.",
        blanks: [["4", "four"], ["1"]],
        hints: ["Items = (head − tail) mod N.", "Add 3 to the head and wrap around at 8."],
        explanation: "(6 − 2) mod 8 = 4 items. The head moves 6 → 7 → 0 → 1.",
      } },
      { type: "exercise", exercise: {
        id: "hw-dd-fill-rate", kind: "fill",
        prompt: "A 1 Gbit/s network card receives data at full speed. Suppose the CPU took one interrupt per byte, at 1 µs of overhead each.",
        template: "That would need ___ seconds of CPU time every second.",
        blanks: [["125"]],
        hints: ["1 Gbit/s is how many bytes per second?", "Multiply by 1 µs (0.000001 s)."],
        explanation: "10⁹ / 8 = 125,000,000 bytes per second × 1 µs = 125 s of work every second: impossible. That's why network cards use DMA.",
      } },
      { type: "exercise", exercise: {
        id: "hw-dd-mcq-top", kind: "mcq",
        prompt: "Why should an interrupt handler's top half be short?",
        options: ["Short code compiles faster", "While it runs, other interrupts may be held off and it can't sleep, so slow work there delays the whole system", "The hardware limits handlers to 100 instructions", "The bottom half runs first"], answer: 1,
        hints: ["What is the rest of the system doing while a top half runs?"],
        explanation: "Top halves run with interrupts (at least that line) masked and can't block. Doing only the urgent part and deferring the rest keeps the system responsive.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "hw-dd-cp-tophalf", kind: "multi",
          prompt: "Which jobs belong in an interrupt handler's top half? Choose all that apply.",
          options: ["Acknowledge the interrupt in the device", "Note which buffers the device has filled", "Schedule the bottom half", "Decompress a large received file", "Sleep until a lock becomes free"],
          answers: [0, 1, 2],
          hints: ["Keep only what's urgent and can't wait or block."],
          explanation: "Acknowledging, recording what happened and scheduling follow-up work are quick and urgent. Heavy processing belongs in the bottom half, and a top half must never sleep.",
        },
        { id: "hw-dd-cp-block", kind: "mcq",
          prompt: "Which of these is a block device?",
          options: ["A serial port", "A keyboard", "An SSD", "A mouse"], answer: 2,
          hints: ["Which one stores fixed-size chunks that can be read in any order?"],
          explanation: "An SSD is read and written in blocks at any position. The others produce streams of bytes: character devices.",
        },
        { id: "hw-dd-cp-kernel", kind: "mcq",
          prompt: "Why can a bug in a driver crash the whole computer, when a bug in an app usually only crashes the app?",
          options: ["Drivers are written in assembly", "Drivers run in kernel mode with full access to memory and hardware, without the protection user programs have", "Drivers run before the operating system starts", "Apps are tested more"], answer: 1,
          hints: ["What stops a buggy app from overwriting another program's memory?"],
          explanation: "User programs are fenced in by virtual memory and user mode. A driver runs inside the kernel, so a stray write can corrupt anything.",
        },
      ] },
    ],
  },

  /* ---------------- HW/SW integration: firmware and boot ---------------- */
  {
    id: "hw-firmware-boot", subjectId: "hw-sw-integration", moduleId: "firmware-and-boot", version: 1,
    title: "Firmware and boot: from reset to a running system", minutes: 40,
    summary: "What happens between power-on and main(): the reset vector, start-up code and memory sections, the PC boot chain from UEFI to the kernel, secure boot, safe firmware updates and watchdog timers.",
    concepts: ["firmware", "reset vector", "startup code", ".bss", "bootloader", "UEFI", "secure boot", "chain of trust", "watchdog timer", "A/B update"],
    blocks: [
      { type: "text", md: `**Firmware** is the software built into a device, stored in its flash: a microwave's whole program, a laptop's UEFI, an SSD's controller code.

### Reset

When power comes on (or the reset pin is pulled), the CPU starts at a fixed place: the **reset vector**. On an ARM Cortex-M, the first word of flash (address 0x0) holds the initial stack pointer and the next word (0x4) holds the address of the reset handler. Other CPUs simply start executing at a fixed address.

### Before main()

C code assumes things that aren't true at reset: that there's a stack, that global variables hold their starting values, that uninitialised globals are zero. **Start-up code** (usually a little assembly plus C provided by the toolchain) makes them true:

1. Set the stack pointer.
2. Copy the initial values of initialised globals (**.data**) from flash into RAM.
3. Fill the **.bss** section (globals that start at zero) with zeros.
4. Set up clocks and the memory system.
5. Call \`main()\`.

| Section | What's in it | Where it lives |
|---|---|---|
| .text | machine code | flash |
| .rodata | constants and string literals | flash |
| .data | globals with initial values, like \`int count = 5;\` | RAM, initial values copied from flash |
| .bss | globals that start at zero, like \`static int buf[256];\` | RAM, cleared at start-up |
| heap and stack | allocated at run time | RAM |

A **linker script** says where each section goes.

### Booting a PC

A PC boots in stages, each loading the next:

1. **Firmware**: the CPU starts in the motherboard's flash, running **UEFI** (older PCs: BIOS). It tests the hardware, sets up RAM and finds a boot device.
2. **Bootloader** (GRUB, Windows Boot Manager): loaded from the disk's EFI system partition. It picks an operating system and loads its kernel.
3. **Kernel**: sets up memory management, drivers and the scheduler, then starts the first user process.
4. **init** (systemd on most Linux systems), process ID 1, starts everything else.

### Secure boot

If an attacker can replace the bootloader, they control everything that runs after it, invisibly. **Secure boot** makes each stage check the **digital signature** of the next before running it. That forms a **chain of trust** anchored in something that can't be changed: keys in the firmware, or code in the chip's ROM. Break one link and the device refuses to boot the tampered stage.

### Updating firmware safely

A power cut halfway through a firmware update could leave a device with no working program at all ("bricked"). **A/B updates** keep two slots: the new image is written to the inactive slot while the old one keeps running, and the bootloader only switches once the new image is verified. If the new image fails to start properly, it falls back to the old slot.

### Watchdog timers

A **watchdog timer** counts down and resets the chip when it reaches zero. Healthy firmware "kicks" it (restarts the count) regularly. If the firmware hangs, the kicks stop and the watchdog resets the device: an automatic power cycle for things no one can reach, like a sensor on a mountain or a probe in space.` },
      { type: "exercise", exercise: {
        id: "hw-fb-order-pc", kind: "order",
        prompt: "Put the stages of booting a PC in order.",
        items: ["The CPU starts at the reset vector in the motherboard's flash", "UEFI tests the hardware, sets up RAM and finds a boot device", "UEFI loads the bootloader from the disk", "The bootloader loads the kernel into memory", "The kernel starts init, process ID 1"],
        hints: ["Each stage loads the next one; the first must be something that's there before any disk is read."],
        explanation: "Reset → firmware (UEFI) → bootloader → kernel → init.",
      } },
      { type: "exercise", exercise: {
        id: "hw-fb-match-sections", kind: "match",
        prompt: "Match each memory section to what it holds.",
        pairs: [[".text", "Machine code, kept in flash"], [".data", "Globals with initial values, copied from flash to RAM at start-up"], [".bss", "Globals that start at zero, simply cleared in RAM"], ["Stack", "Local variables and return addresses, growing at run time"]],
        hints: ["Which section needs its starting values stored somewhere that survives power-off?"],
        explanation: ".text stays in flash; .data's starting values come from flash; .bss only needs zeroing; the stack is built as functions run.",
      } },
      { type: "exercise", exercise: {
        id: "hw-fb-fill-section", kind: "fill",
        prompt: "In a C program for a microcontroller:",
        template: "int count = 5; goes in ___ and static int buf[256]; goes in ___",
        blanks: [[".data", "data"], [".bss", "bss"]],
        hints: ["Does the variable have a non-zero starting value that must be stored somewhere?"],
        explanation: "count has an initial value, so it's in .data (copied from flash). buf starts at zero, so it's in .bss and only needs clearing.",
      } },
      { type: "exercise", exercise: {
        id: "hw-fb-mcq-watchdog", kind: "mcq",
        prompt: "A weather station's firmware has a rare bug that makes it hang. It has a watchdog timer that the main loop kicks every 100 ms. What happens when it hangs?",
        options: ["Nothing until someone visits it", "The kicks stop, the watchdog reaches zero and resets the chip, and the firmware starts again", "The watchdog fixes the bug", "The chip turns itself off to save power"], answer: 1,
        hints: ["What does the watchdog do if nobody kicks it?"],
        explanation: "A hung loop stops kicking, the countdown expires, and the watchdog resets the device, which recovers on its own.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "hw-fb-cp-startup", kind: "multi",
          prompt: "Which jobs does start-up code do before calling main()? Choose all that apply.",
          options: ["Set the stack pointer", "Copy .data's initial values from flash to RAM", "Zero the .bss section", "Load the operating system from disk", "Start the task scheduler"],
          answers: [0, 1, 2],
          hints: ["What does C assume is already true when main() starts?"],
          explanation: "C needs a stack, initialised globals and zeroed globals. Loading an OS or starting a scheduler is a much later job, if it happens at all.",
        },
        { id: "hw-fb-cp-secure", kind: "mcq",
          prompt: "How does secure boot stop a tampered bootloader from running?",
          options: ["It encrypts the hard disk", "Each stage checks the digital signature of the next stage before running it, starting from keys that can't be changed", "It asks the user for a password", "It runs an antivirus scan first"], answer: 1,
          hints: ["Think of a chain where every link vouches for the next."],
          explanation: "The firmware only runs a bootloader signed by a trusted key; the bootloader only runs a signed kernel. A modified stage fails the signature check.",
        },
        { id: "hw-fb-cp-ab", kind: "mcq",
          prompt: "A device with A/B firmware slots loses power halfway through writing an update into slot B. It was running from slot A. What happens at the next power-on?",
          options: ["It's bricked and needs repair", "It boots the untouched image in slot A and can try the update again", "It boots the half-written slot B", "It erases both slots"], answer: 1,
          hints: ["Which slot was being written, and which was left alone?"],
          explanation: "The update only went into the inactive slot, and the bootloader never switched to it, so slot A still boots.",
        },
        { id: "hw-fb-cp-vector", kind: "fill",
          prompt: "On an ARM Cortex-M, the vector table starts at address 0.",
          template: "The initial stack pointer is at address 0x___ and the reset handler's address is at 0x___.",
          blanks: [["0", "00", "00000000", "0000"], ["4", "04", "00000004", "0004"]],
          hints: ["The first two words of the table. Each word is 4 bytes."],
          explanation: "Word 0 (address 0x0) is the initial stack pointer; word 1 (address 0x4) is the reset handler's address.",
        },
      ] },
    ],
  },

  /* ---------------- Parallel computing: models and speed-up ---------------- */
  {
    id: "pc-speedup", subjectId: "parallel-computing", moduleId: "parallel-models-and-speed-up", version: 1,
    title: "Speed-up, Amdahl's law and work–span", minutes: 40,
    summary: "How much faster can more processors make a program? Speed-up and efficiency, Amdahl's and Gustafson's laws, strong and weak scaling, work and span, and Flynn's taxonomy.",
    concepts: ["speedup", "parallel efficiency", "Amdahl's law", "Gustafson's law", "strong scaling", "work and span", "Flynn's taxonomy", "SIMD", "load balancing"],
    blocks: [
      { type: "text", md: `Clock speeds stopped climbing around 2005, so performance now comes from doing more things at once. But adding processors doesn't automatically make a program faster.

### Speed-up and efficiency

With $T_1$ the time on one processor and $T_p$ the time on $p$:

$$S = \\frac{T_1}{T_p} \\qquad E = \\frac{S}{p}$$

A job taking 120 s on one core and 20 s on 8 has speed-up 6 and efficiency 6/8 = 75%. Efficiency is lost to communication, synchronisation, and **load imbalance**: if one core gets more work than the others, everyone waits for it. Spreading work evenly is **load balancing**.

### Amdahl's law

Suppose a fraction $f$ of a program can run in parallel and the rest, $1 - f$, can't. On $p$ processors:

$$S(p) = \\frac{1}{(1 - f) + \\dfrac{f}{p}}$$

As $p$ grows, the parallel part shrinks towards nothing and the speed-up approaches $\\frac{1}{1 - f}$. With 90% parallel code, 10 cores give 1 / (0.1 + 0.09) ≈ 5.3, and **no number of cores** can beat 10. The serial part sets the limit.

### Gustafson's law

Amdahl keeps the problem the same size (**strong scaling**). In practice, bigger machines are used for bigger problems: a finer weather grid, a larger simulation (**weak scaling**). If $s$ is the serial fraction of the run on $p$ processors, the **scaled speed-up** is:

$$S(p) = s + (1 - s)\\,p$$

With 1% serial and 100 processors that's 0.01 + 0.99 × 100 = 99.01: nearly linear. Both laws are right; they answer different questions.

### Work and span

Draw a computation as a graph of tasks with dependencies.

- **Work** $T_1$: the total number of steps (the time on one processor).
- **Span** $T_\\infty$: the longest chain of dependent steps, the critical path (the time with unlimited processors).
- **Parallelism** = work / span: the most processors that can be kept usefully busy.

No schedule can beat $\\max(T_1/p,\\ T_\\infty)$, and a sensible greedy scheduler achieves at most $T_1/p + T_\\infty$.

Adding $n$ numbers in a loop has work $n - 1$ and span $n - 1$: no parallelism. Adding them in pairs, as a **tree**, has the same work but span $\\log_2 n$: for 1024 numbers, 10 rounds.

### Flynn's taxonomy

| | Single data | Multiple data |
|---|---|---|
| **Single instruction** | SISD: a classic single core | **SIMD**: one instruction on many values at once (vector units, GPUs) |
| **Multiple instruction** | MISD: rare | **MIMD**: independent cores running their own code (multicore CPUs, clusters) |` },
      { type: "exercise", exercise: {
        id: "pc-su-fill-se", kind: "fill",
        prompt: "A program takes 120 s on one core and 20 s on 8 cores.",
        template: "Speed-up = ___, efficiency = ___%",
        blanks: [["6"], ["75"]],
        hints: ["S = T₁ / Tₚ.", "E = S / p."],
        explanation: "120 / 20 = 6, and 6 / 8 = 0.75 = 75%.",
      } },
      { type: "exercise", exercise: {
        id: "pc-su-fill-amdahl", kind: "fill",
        prompt: "80% of a program can run in parallel.",
        template: "On 4 cores the speed-up is ___; the most it could ever reach is ___.",
        blanks: [["2.5"], ["5"]],
        hints: ["S = 1 / ((1 − f) + f / p).", "For the limit, let p grow without bound: f / p goes to 0."],
        explanation: "1 / (0.2 + 0.8 / 4) = 1 / 0.4 = 2.5. The limit is 1 / 0.2 = 5.",
      } },
      { type: "exercise", exercise: {
        id: "pc-su-match-flynn", kind: "match",
        prompt: "Match each term to its description.",
        pairs: [["SIMD", "One instruction applied to many values at once"], ["MIMD", "Independent cores each running their own instructions"], ["Strong scaling", "Fixed problem size, more processors"], ["Weak scaling", "Problem grows along with the processors"]],
        hints: ["Two are from Flynn's taxonomy; two describe how a speed-up experiment is set up."],
        explanation: "SIMD is vector and GPU style; MIMD is multicore and clusters. Strong scaling asks Amdahl's question; weak scaling asks Gustafson's.",
      } },
      { type: "exercise", exercise: {
        id: "pc-su-fill-tree", kind: "fill",
        prompt: "1024 numbers are added as a tree: pairs first, then pairs of sums, and so on.",
        template: "Work = ___ additions, span = ___ rounds",
        blanks: [["1023"], ["10"]],
        hints: ["Each addition combines two values into one. How many to get from 1024 values to 1?", "Each round halves the number of values."],
        explanation: "Every addition removes one value, so 1023 additions. Halving 1024 down to 1 takes log₂ 1024 = 10 rounds.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pc-su-cp-limit", kind: "fill",
          prompt: "95% of a program is parallel.",
          template: "With unlimited processors the speed-up can't exceed ___.",
          blanks: [["20"]],
          hints: ["The limit is 1 / (serial fraction)."],
          explanation: "1 / 0.05 = 20: the 5% serial part takes as long as it ever did.",
        },
        { id: "pc-su-cp-gustafson", kind: "fill",
          prompt: "A simulation on 100 processors spends 1% of its run time in serial code.",
          template: "Gustafson's scaled speed-up = ___",
          blanks: [["99.01", "99"]],
          hints: ["S = s + (1 − s) × p."],
          explanation: "0.01 + 0.99 × 100 = 99.01.",
        },
        { id: "pc-su-cp-bounds", kind: "fill",
          prompt: "A computation has work 1000 and span 10.",
          template: "On 4 processors it takes at least ___ steps; with unlimited processors, at least ___.",
          blanks: [["250"], ["10"]],
          hints: ["Tₚ ≥ max(T₁ / p, T∞)."],
          explanation: "With 4 processors, the work bound 1000 / 4 = 250 dominates. With unlimited processors, the critical path of 10 is the limit.",
        },
      ] },
    ],
  },

  /* ---------------- Parallel computing: shared memory ---------------- */
  {
    id: "pc-shared-memory", subjectId: "parallel-computing", moduleId: "shared-memory-programming", version: 1,
    title: "Shared-memory programming: coherence, false sharing and atomics", minutes: 40,
    summary: "Threads on a multicore chip sharing one memory: how caches stay coherent (MESI), why false sharing slows code down, data races, atomic operations, and reductions with OpenMP.",
    concepts: ["shared memory", "cache coherence", "MESI", "false sharing", "race condition", "atomic operation", "reduction", "OpenMP"],
    blocks: [
      { type: "text", md: `On a multicore chip, every core can load and store anywhere in the same memory: **shared memory**. Threads communicate just by reading and writing variables. That's convenient, and full of traps.

### Cache coherence

Each core has its own L1 and L2 caches, so two cores can hold copies of the same line. If one writes, the other's copy is stale. A **cache coherence** protocol keeps them in step. The classic one is **MESI**, where every cached line is in one of four states:

| State | Meaning |
|---|---|
| **M**odified | Only this cache has it, and it's been changed: memory is out of date |
| **E**xclusive | Only this cache has it, unchanged |
| **S**hared | Several caches may have clean copies |
| **I**nvalid | This copy can't be used |

To write a line, a core must first make every other copy **Invalid**. If another core then reads it, the modified data is passed along (and written back) and both copies become **Shared**. Coherence works on whole **cache lines**, usually 64 bytes, not single variables.

### False sharing

Eight threads each count events in their own slot of \`long counts[8]\`. They never touch each other's counters, yet the program crawls. All eight counters fit in **one** 64-byte line, so every increment invalidates the line in the seven other cores, and it bounces between them constantly. That's **false sharing**: no data is really shared, but a cache line is.

Fixes: pad each counter to its own 64-byte line, or better, have each thread count in a local variable and write the total once at the end.

### Data races

\`count++\` looks like one step but is three: load, add, store. Two threads can both load 41, both add 1, and both store 42: one increment is lost. A **race condition** (in C and C++, a *data race*: two threads touch the same location without synchronisation, at least one writing) gives wrong answers that change from run to run. Fixes:

- a **mutex** around the update;
- an **atomic operation**: hardware instructions such as atomic fetch-and-add or compare-and-swap that do the whole read-modify-write as one indivisible step;
- or not sharing at all.

Locks and atomics also stop the compiler and CPU from reordering memory accesses across them, which plain variables don't.

### Reductions

The fastest way to sum an array in parallel: each thread sums its own chunk into a **private** variable, and the partial sums are combined once at the end. That's a **reduction**, and **OpenMP**, a set of compiler directives for C, C++ and Fortran, does it in one line:

\`\`\`text
double sum = 0.0;
#pragma omp parallel for reduction(+:sum)
for (int i = 0; i < n; i++)
    sum += a[i];
\`\`\`

\`parallel for\` splits the loop iterations between threads; \`reduction(+:sum)\` gives each thread its own \`sum\` and adds them up at the end. No locks, no false sharing, no race.` },
      { type: "exercise", exercise: {
        id: "pc-sm-match-mesi", kind: "match",
        prompt: "Match each MESI state to its meaning.",
        pairs: [["Modified", "Only this cache has it, changed: memory is stale"], ["Exclusive", "Only this cache has it, unchanged"], ["Shared", "Several caches may hold clean copies"], ["Invalid", "This copy can't be used"]],
        hints: ["Two states mean 'only me'. What's the difference between them?"],
        explanation: "M and E are both sole copies, but M has been written. S copies are clean and may be in several caches. I is unusable.",
      } },
      { type: "exercise", exercise: {
        id: "pc-sm-mcq-false", kind: "mcq",
        prompt: "Eight threads each increment their own element of `long counts[8]` a million times. It runs slower than one thread. Why?",
        options: ["The threads are racing on the same counter", "All eight counters share one cache line, which keeps bouncing between cores", "long is too small for the counts", "The operating system runs only one thread at a time"], answer: 1,
        hints: ["How big is a cache line, and how big are eight longs?"],
        explanation: "8 × 8 bytes = 64 bytes: one cache line. Each write invalidates the line everywhere else, so cores spend their time fetching it back. That's false sharing.",
      } },
      { type: "exercise", exercise: {
        id: "pc-sm-fill-pad", kind: "fill",
        prompt: "Cache lines are 64 bytes and each counter is an 8-byte long.",
        template: "Unpadded, ___ counters share a line. To give each its own line, pad each to ___ bytes.",
        blanks: [["8", "eight"], ["64"]],
        hints: ["Divide the line size by the counter size."],
        explanation: "64 / 8 = 8 counters per line. Padding each to a full 64-byte line stops them sharing.",
      } },
      { type: "exercise", exercise: {
        id: "pc-sm-multi-race", kind: "multi",
        prompt: "Which of these are data races? Choose all that apply.",
        options: ["Two threads read the same variable, and nobody writes it", "One thread writes a variable while another reads it, with no lock", "Two threads both do count++ on a shared variable, with no lock", "Two threads both use an atomic fetch-and-add on a shared counter", "Each thread writes only its own local variable"],
        answers: [1, 2],
        hints: ["A race needs the same location, at least one write, and no synchronisation."],
        explanation: "Reads alone are safe, atomics are synchronised, and local variables aren't shared. A write with no synchronisation alongside another access is a race.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pc-sm-cp-lost", kind: "mcq",
          prompt: "Two threads each run `count++` 1,000,000 times on a shared int with no lock. The result is often less than 2,000,000. Why?",
          options: ["Integer overflow", "count++ is a separate load, add and store, so two threads can read the same old value and one update is lost", "The threads run one after the other", "The cache rounds the value"], answer: 1,
          hints: ["Write out the machine steps behind count++."],
          explanation: "If both threads load the same value before either stores, both store the same result and one increment disappears.",
        },
        { id: "pc-sm-cp-sum", kind: "mcq",
          prompt: "What's the fastest correct way to sum a large array with 8 threads?",
          options: ["Every thread adds into one shared sum, protected by a mutex", "Every thread does an atomic add into one shared sum for each element", "Each thread sums its part privately, and the 8 partial sums are added at the end", "Use one thread, since summing can't be parallelised"], answer: 2,
          hints: ["Which option has the least communication between threads?"],
          explanation: "A reduction keeps every thread working on private data and synchronises once. A lock or atomic per element makes threads queue on a single cache line.",
        },
        { id: "pc-sm-cp-mesi", kind: "fill",
          prompt: "Core 0 holds a line in the Modified state. Core 1 now reads the same line.",
          template: "Core 0's copy changes from Modified to ___.",
          blanks: [["Shared", "S", "shared"]],
          hints: ["After the read, how many caches hold a copy, and is it clean?"],
          explanation: "Core 0 supplies the data (and it's written back), and both caches now hold the same clean copy: Shared.",
        },
      ] },
    ],
  },

  /* ---------------- Parallel computing: GPUs ---------------- */
  {
    id: "pc-gpus", subjectId: "parallel-computing", moduleId: "data-parallelism-and-gpus", version: 1,
    title: "Data parallelism and GPUs: kernels, warps and coalescing", minutes: 45,
    summary: "Why GPUs have thousands of simple cores, the CUDA model of kernels, blocks and threads, warps running in lockstep, branch divergence, memory coalescing, and when moving work to a GPU pays off.",
    concepts: ["data parallelism", "GPU", "SIMT", "warp", "branch divergence", "CUDA kernel", "thread block", "memory coalescing", "host and device"],
    blocks: [
      { type: "text", md: `**Data parallelism** means doing the same operation on many pieces of data: brightening every pixel, multiplying every pair in two vectors, updating every particle. It's the kind of parallelism that scales to thousands of cores.

### CPU versus GPU

A CPU has a few big cores built for **latency**: deep caches, branch prediction, out-of-order execution, all to finish one thread quickly. A **GPU** spends its transistors on thousands of simple arithmetic lanes built for **throughput**. When one group of threads waits for memory, the GPU instantly switches to another that's ready, so memory latency is hidden by having plenty of other work.

### The CUDA model

You write a **kernel**: a function that runs once per thread. Threads are grouped into **thread blocks** (up to 1024 threads each), and blocks form a **grid**. Each thread works out which element is its own:

\`\`\`text
__global__ void add(const float *a, const float *b, float *c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;   // this thread's element
    if (i < n)                                        // the last block may overshoot
        c[i] = a[i] + b[i];
}

// launch enough blocks of 256 threads to cover n elements
add<<<(n + 255) / 256, 256>>>(a, b, c, n);
\`\`\`

Threads in one block can share fast on-chip **shared memory** and wait for each other with \`__syncthreads()\`. Blocks are independent, so the GPU can run them in any order, on however many cores it has.

### Warps and SIMT

The hardware runs threads in groups of 32 called **warps**. A warp issues **one instruction at a time for all 32 threads**: NVIDIA calls this **SIMT** (single instruction, multiple threads). A block of 200 threads still occupies 7 warps; the last is partly empty.

**Branch divergence**: if threads in one warp take different sides of an \`if\`, the warp runs **both** sides one after the other, with the threads on the "wrong" side switched off each time. Branches where a whole warp goes the same way cost nothing extra.

### Memory coalescing

Memory is fastest when the 32 threads of a warp read **neighbouring** addresses: thread $i$ reading \`a[i]\` combines into a few wide transactions (**coalescing**). If thread $i$ reads \`a[i * 32]\`, every thread needs its own transaction and bandwidth collapses.

### Host and device

The CPU (the **host**) and the GPU (the **device**) usually have separate memories. Data has to be copied across the PCIe bus, which is far slower than either memory. So a GPU pays off when there's a lot of arithmetic per byte copied, or when data stays on the GPU through many kernels. Adding two small arrays once is faster on the CPU.` },
      { type: "exercise", exercise: {
        id: "pc-gpu-fill-index", kind: "fill",
        prompt: "A kernel is launched with 256 threads per block. Consider the thread with blockIdx.x = 3 and threadIdx.x = 17.",
        template: "i = ___",
        blanks: [["785"]],
        hints: ["i = blockIdx.x × blockDim.x + threadIdx.x."],
        explanation: "3 × 256 + 17 = 768 + 17 = 785.",
      } },
      { type: "exercise", exercise: {
        id: "pc-gpu-fill-grid", kind: "fill",
        prompt: "A vector of n = 1,000,000 elements is processed with 256 threads per block, using (n + 255) / 256 blocks (integer division).",
        template: "That's ___ blocks, and ___ threads find i ≥ n and do nothing.",
        blanks: [["3907"], ["192"]],
        hints: ["1,000,000 / 256 = 3906.25: round up.", "Total threads launched minus n."],
        explanation: "3907 blocks × 256 = 1,000,192 threads, so 192 fall past the end and the bounds check skips them.",
      } },
      { type: "exercise", exercise: {
        id: "pc-gpu-mcq-diverge", kind: "mcq",
        prompt: "Inside a kernel: `if (threadIdx.x % 2 == 0) { A(); } else { B(); }`, where A and B take the same time. Roughly how does this run?",
        options: ["Both halves run at once, at full speed", "Each warp runs A with the odd threads idle, then B with the even threads idle: about half speed", "The GPU picks one branch for the whole warp", "It doesn't compile"], answer: 1,
        hints: ["In every warp, which threads go which way?"],
        explanation: "Every warp has threads on both sides, so it runs A then B, with half its lanes idle each time.",
      } },
      { type: "exercise", exercise: {
        id: "pc-gpu-match-terms", kind: "match",
        prompt: "Match each term to its meaning.",
        pairs: [["Warp", "32 threads that run in lockstep"], ["Thread block", "Threads that can share fast on-chip memory and synchronise"], ["Kernel", "A function launched on the GPU across many threads"], ["Coalescing", "Neighbouring threads' accesses combined into few memory transactions"]],
        hints: ["Which is the unit the hardware schedules, and which is the unit you choose when launching?"],
        explanation: "Warps are the hardware's unit of 32; blocks are your unit, sharing memory and barriers; a kernel is the code; coalescing is about memory accesses.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pc-gpu-cp-coalesce", kind: "mcq",
          prompt: "Which access pattern, with i the thread's global index, makes the best use of memory bandwidth?",
          options: ["x = a[i];", "x = a[i * 32];", "x = a[random(i)];", "x = a[n - 1]; for every thread, followed by a write to it"], answer: 0,
          hints: ["Which pattern has neighbouring threads touching neighbouring addresses?"],
          explanation: "a[i] lets a warp's 32 reads combine into a few wide transactions. Strided or random addresses need a transaction per thread.",
        },
        { id: "pc-gpu-cp-worth", kind: "mcq",
          prompt: "When is moving work to the GPU least likely to pay off?",
          options: ["Multiplying two large matrices", "Adding two arrays of 1000 floats once, with the data starting and ending on the CPU", "Training a neural network over many iterations with data kept on the GPU", "Rendering millions of pixels"], answer: 1,
          hints: ["Compare the cost of copying across the bus with the arithmetic done per byte."],
          explanation: "One addition per element can't cover the cost of copying the arrays there and back. The others do lots of arithmetic per byte or keep data on the GPU.",
        },
        { id: "pc-gpu-cp-warps", kind: "fill",
          prompt: "A thread block has 200 threads. Warps are 32 threads.",
          template: "The block occupies ___ warps.",
          blanks: [["7", "seven"]],
          hints: ["Divide and round up: a partly filled warp still counts."],
          explanation: "200 / 32 = 6.25, so 7 warps, the last with only 8 active threads. Block sizes are usually multiples of 32 for this reason.",
        },
      ] },
    ],
  },
];

export const ceWalkthroughs6: Record<string, Walkthrough> = {
  /* Real-time */
  "es-rt-fill-u": { approach: ["Divide each task's run time by its period.", "Add the fractions."] },
  "es-rt-match-terms": { approach: ["Separate the kinds of system from the measurements of a task."] },
  "es-rt-order-inversion": { approach: ["Start with who takes the shared resource first, then who blocks on it, then who sneaks in between."] },
  "es-rt-mcq-rms": { approach: ["Recall what 'rate' refers to in rate-monotonic, and which way the ranking goes."] },
  "es-rt-cp-bound": { approach: ["Compute U.", "Compute n(2^(1/n) − 1) for two tasks and compare."] },
  "es-rt-cp-over": { approach: ["Add the new task's C / T to the existing total.", "Ask what a total over 1 means."] },
  "es-rt-cp-fix": { approach: ["Think about which task is blocking the high one and what would stop the medium task interrupting it."] },

  /* Drivers */
  "hw-dd-match-io": { approach: ["Three answers describe how data moves; find the one that describes how a program enters the kernel."] },
  "hw-dd-fill-ring": { approach: ["Use (head − tail) mod N for the count.", "Step the head forward and wrap at N."], traps: ["Forgetting to wrap round to 0."] },
  "hw-dd-fill-rate": { approach: ["Convert bits per second to bytes per second.", "Multiply by the cost of one interrupt."] },
  "hw-dd-mcq-top": { approach: ["Picture what else can and can't happen while an interrupt handler is running."] },
  "hw-dd-cp-tophalf": { approach: ["For each job ask: is it urgent, and is it quick and non-blocking?"] },
  "hw-dd-cp-block": { approach: ["Ask which device stores fixed-size chunks you can read in any order."] },
  "hw-dd-cp-kernel": { approach: ["Compare what protects an ordinary program with what a driver runs as."] },

  /* Firmware and boot */
  "hw-fb-order-pc": { approach: ["The first stage must already be on the motherboard; each later stage is loaded by the one before."] },
  "hw-fb-match-sections": { approach: ["Ask for each section: is it code, data with starting values, zero-filled data, or built at run time?"] },
  "hw-fb-fill-section": { approach: ["Does the variable need a non-zero starting value stored in flash?"] },
  "hw-fb-mcq-watchdog": { approach: ["Follow the countdown when the regular kicks stop."] },
  "hw-fb-cp-startup": { approach: ["List what C code takes for granted when main() begins, and pick the options that make those true."] },
  "hw-fb-cp-secure": { approach: ["Think about what each stage checks before handing over control."] },
  "hw-fb-cp-ab": { approach: ["Which slot was being written, and which one does the bootloader still point to?"] },
  "hw-fb-cp-vector": { approach: ["The table is a list of 4-byte words starting at 0: find the first two."] },

  /* Speed-up */
  "pc-su-fill-se": { approach: ["Divide the one-core time by the 8-core time.", "Divide that by the core count."] },
  "pc-su-fill-amdahl": { approach: ["Plug f and p into Amdahl's formula.", "For the limit, drop the f / p term."] },
  "pc-su-match-flynn": { approach: ["Two answers describe hardware; two describe how an experiment changes the problem size."] },
  "pc-su-fill-tree": { approach: ["Each addition merges two values into one: count merges from 1024 down to 1.", "Count how many halvings get from 1024 to 1."] },
  "pc-su-cp-limit": { approach: ["The limit is 1 divided by the serial fraction."] },
  "pc-su-cp-gustafson": { approach: ["Use s + (1 − s) × p with s as a fraction."] },
  "pc-su-cp-bounds": { approach: ["Compute both T₁ / p and T∞, and take the larger for each case."] },

  /* Shared memory */
  "pc-sm-match-mesi": { approach: ["Ask two questions per state: is this the only copy, and has it been changed?"] },
  "pc-sm-mcq-false": { approach: ["Work out how many bytes the eight counters take, and compare with a cache line."] },
  "pc-sm-fill-pad": { approach: ["Divide the line size by the counter size, then pick a size that fills a whole line."] },
  "pc-sm-multi-race": { approach: ["Check each option for the three ingredients: same location, a write, no synchronisation."] },
  "pc-sm-cp-lost": { approach: ["Break count++ into machine steps and interleave two threads."] },
  "pc-sm-cp-sum": { approach: ["Count how often threads must coordinate in each option."] },
  "pc-sm-cp-mesi": { approach: ["After the read, count the copies and ask whether they match memory."] },

  /* GPUs */
  "pc-gpu-fill-index": { approach: ["Multiply the block index by the block size, then add the thread index."] },
  "pc-gpu-fill-grid": { approach: ["Divide n by 256 and round up for the blocks.", "Multiply back and subtract n."] },
  "pc-gpu-mcq-diverge": { approach: ["Look at the 32 threads of one warp: which branch does each take?"] },
  "pc-gpu-match-terms": { approach: ["Separate the hardware's grouping from the one you choose at launch, then the code from the memory behaviour."] },
  "pc-gpu-cp-coalesce": { approach: ["For each option, picture the addresses the 32 threads of one warp touch."] },
  "pc-gpu-cp-worth": { approach: ["Compare the bytes that must cross the bus with the arithmetic done on them."] },
  "pc-gpu-cp-warps": { approach: ["Divide by 32 and round up."] },
};
