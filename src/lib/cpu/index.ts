/**
 * Models for the computer architecture lab: a tiny teaching CPU (with its own
 * small assembly language), number-format helpers and a direct-mapped cache.
 * Everything is pure: each step returns a new state plus a plain-English trace.
 */

/* ---------------- 8-bit numbers ---------------- */

/** Wrap any integer into 8-bit two's complement (−128…127). */
export function wrap8(n: number): number {
  const u = ((Math.trunc(n) % 256) + 256) % 256;
  return u >= 128 ? u - 256 : u;
}

/** The 8 bits of a value in two's complement, most significant first. */
export function bits8(n: number): string {
  return (((wrap8(n) % 256) + 256) % 256).toString(2).padStart(8, "0");
}

export function hex8(n: number): string {
  return (((wrap8(n) % 256) + 256) % 256).toString(16).toUpperCase().padStart(2, "0");
}

/** Read a bit pattern as unsigned and as two's complement. */
export function fromBits(bits: string): { unsigned: number; signed: number } {
  const unsigned = parseInt(bits, 2);
  const signed = bits[0] === "1" ? unsigned - 2 ** bits.length : unsigned;
  return { unsigned, signed };
}

/* ---------------- The teaching CPU ---------------- */

export const REGISTERS = 4;
export const MEMORY = 16;
export const MAX_CYCLES = 2000;

export type Operand = { kind: "reg"; r: number } | { kind: "imm"; v: number } | { kind: "mem"; a: number } | { kind: "label"; name: string; target: number };
export type Instruction = { op: Op; args: Operand[]; line: number; text: string };
export type Op = "SET" | "LOAD" | "STORE" | "ADD" | "SUB" | "MOV" | "JMP" | "JZ" | "JNZ" | "JNEG" | "OUT" | "HALT";

export const OPS: Record<Op, { args: ("reg" | "regimm" | "mem" | "label" | "imm")[]; help: string }> = {
  SET: { args: ["reg", "imm"], help: "SET R1, 5 — put the number 5 into R1" },
  LOAD: { args: ["reg", "mem"], help: "LOAD R1, [3] — copy memory cell 3 into R1" },
  STORE: { args: ["reg", "mem"], help: "STORE R1, [3] — copy R1 into memory cell 3" },
  MOV: { args: ["reg", "reg"], help: "MOV R1, R2 — copy R2 into R1" },
  ADD: { args: ["reg", "reg", "regimm"], help: "ADD R1, R2, R3 (or a number) — R1 ← R2 + R3" },
  SUB: { args: ["reg", "reg", "regimm"], help: "SUB R1, R2, 1 — R1 ← R2 − 1" },
  JMP: { args: ["label"], help: "JMP loop — continue at the label loop" },
  JZ: { args: ["reg", "label"], help: "JZ R1, done — jump if R1 is zero" },
  JNZ: { args: ["reg", "label"], help: "JNZ R1, loop — jump if R1 is not zero" },
  JNEG: { args: ["reg", "label"], help: "JNEG R1, below — jump if R1 is negative" },
  OUT: { args: ["reg"], help: "OUT R1 — print R1" },
  HALT: { args: [], help: "HALT — stop" },
};

export type AssembleResult = { program: Instruction[]; errors: { line: number; message: string }[] };

/** Turn assembly text into instructions. Labels end in a colon; comments start with ';'. */
export function assemble(source: string): AssembleResult {
  const errors: { line: number; message: string }[] = [];
  const lines = source.split("\n");
  const labels: Record<string, number> = {};
  const raw: { line: number; text: string; op: string; args: string[] }[] = [];
  lines.forEach((full, i) => {
    let text = full.replace(/;.*/, "").trim();
    const m = text.match(/^([A-Za-z_]\w*):\s*(.*)$/);
    if (m) {
      const name = m[1].toLowerCase();
      if (name in labels) errors.push({ line: i + 1, message: `The label “${m[1]}” is defined twice.` });
      labels[name] = raw.length;
      text = m[2].trim();
    }
    if (!text) return;
    const [op, ...rest] = text.split(/\s+/);
    const args = rest.join(" ").split(",").map((a) => a.trim()).filter(Boolean);
    raw.push({ line: i + 1, text, op: op.toUpperCase(), args });
  });
  const program: Instruction[] = [];
  for (const r of raw) {
    const spec = OPS[r.op as Op];
    if (!spec) { errors.push({ line: r.line, message: `“${r.op}” isn’t an instruction. Try one of: ${Object.keys(OPS).join(", ")}.` }); continue; }
    if (r.args.length !== spec.args.length) { errors.push({ line: r.line, message: `${r.op} takes ${spec.args.length} operand${spec.args.length === 1 ? "" : "s"}: ${spec.help}.` }); continue; }
    const args: Operand[] = [];
    let bad = false;
    r.args.forEach((a, k) => {
      const want = spec.args[k];
      const reg = a.match(/^R([0-9]+)$/i);
      const mem = a.match(/^\[\s*(-?\d+)\s*\]$/);
      const num = a.match(/^-?\d+$/);
      if ((want === "reg" || want === "regimm") && reg) {
        const n = Number(reg[1]);
        if (n >= REGISTERS) { errors.push({ line: r.line, message: `There are only R0–R${REGISTERS - 1}.` }); bad = true; return; }
        args.push({ kind: "reg", r: n });
      } else if ((want === "imm" || want === "regimm") && num) {
        args.push({ kind: "imm", v: wrap8(Number(a)) });
      } else if (want === "mem" && mem) {
        const addr = Number(mem[1]);
        if (addr < 0 || addr >= MEMORY) { errors.push({ line: r.line, message: `Memory cells are numbered 0–${MEMORY - 1}.` }); bad = true; return; }
        args.push({ kind: "mem", a: addr });
      } else if (want === "label" && /^[A-Za-z_]\w*$/.test(a)) {
        const target = labels[a.toLowerCase()];
        if (target === undefined) { errors.push({ line: r.line, message: `There’s no label called “${a}”.` }); bad = true; return; }
        args.push({ kind: "label", name: a, target });
      } else {
        const expected = { reg: "a register like R1", regimm: "a register or a number", imm: "a number", mem: "a memory cell like [3]", label: "a label name" }[want];
        errors.push({ line: r.line, message: `Operand ${k + 1} of ${r.op} should be ${expected}, not “${a}”.` });
        bad = true;
      }
    });
    if (!bad) program.push({ op: r.op as Op, args, line: r.line, text: r.text });
  }
  return { program, errors };
}

export type Phase = "fetch" | "decode" | "execute";
/** Which parts of the datapath were active in a step, for highlighting. */
export type Part = "pc" | "ir" | "control" | "regs" | "alu" | "memory" | "output";

export type CpuState = {
  pc: number;
  ir: number | null; // index of the fetched instruction
  phase: Phase;
  regs: number[];
  mem: number[];
  out: number[];
  overflow: boolean;
  halted: boolean;
  error: string | null;
  cycles: number; // completed instructions
  /** Register or memory cell changed by the last step, for highlighting. */
  changed: { reg?: number; mem?: number } | null;
  active: Part[];
  trace: string;
};

export function resetCpu(mem: number[] = Array(MEMORY).fill(0)): CpuState {
  return { pc: 0, ir: null, phase: "fetch", regs: Array(REGISTERS).fill(0), mem: mem.map(wrap8), out: [], overflow: false, halted: false, error: null, cycles: 0, changed: null, active: [], trace: "Ready. The first step fetches the instruction at address 0." };
}

const fmt = (o: Operand) => (o.kind === "reg" ? `R${o.r}` : o.kind === "imm" ? String(o.v) : o.kind === "mem" ? `[${o.a}]` : o.name);

/** Advance one phase of the fetch–decode–execute cycle. */
export function stepPhase(s: CpuState, program: Instruction[]): CpuState {
  if (s.halted || s.error) return s;
  const base = { ...s, changed: null };
  if (s.phase === "fetch") {
    if (s.pc >= program.length) return { ...base, halted: true, active: [], trace: `The PC (${s.pc}) points past the end of the program, so the CPU stops. (Real CPUs would carry on into whatever is in memory there; end programs with HALT.)` };
    if (s.cycles >= MAX_CYCLES) return { ...base, error: `Stopped after ${MAX_CYCLES} instructions. Is there a loop that never ends?`, active: [] };
    const ins = program[s.pc];
    return { ...base, ir: s.pc, pc: s.pc + 1, phase: "decode", active: ["pc", "ir", "memory"], trace: `Fetch: read the instruction at address ${s.pc} (“${ins.text}”) into the IR, and move the PC on to ${s.pc + 1}.` };
  }
  const ins = s.ir === null ? null : program[s.ir];
  if (!ins) return { ...base, error: "Nothing has been fetched.", active: [] };
  if (s.phase === "decode") {
    const spec = OPS[ins.op].help.split(" — ")[1];
    return { ...base, phase: "execute", active: ["ir", "control"], trace: `Decode: the control unit reads ${ins.op} ${ins.args.map(fmt).join(", ")}. Meaning: ${spec}.` };
  }
  // Execute
  const regs = [...s.regs], mem = [...s.mem], out = [...s.out];
  const val = (o: Operand) => (o.kind === "reg" ? regs[o.r] : o.kind === "imm" ? o.v : o.kind === "mem" ? mem[o.a] : 0);
  const next = { ...base, regs, mem, out, phase: "fetch" as Phase, cycles: s.cycles + 1 };
  const [a, b, c] = ins.args;
  switch (ins.op) {
    case "SET": regs[(a as { r: number }).r] = val(b); return { ...next, changed: { reg: (a as { r: number }).r }, active: ["control", "regs"], trace: `Execute: R${(a as { r: number }).r} ← ${val(b)}.` };
    case "MOV": regs[(a as { r: number }).r] = val(b); return { ...next, changed: { reg: (a as { r: number }).r }, active: ["regs"], trace: `Execute: copy ${fmt(b)} (${val(b)}) into R${(a as { r: number }).r}.` };
    case "LOAD": { const r = (a as { r: number }).r, addr = (b as { a: number }).a; regs[r] = mem[addr]; return { ...next, changed: { reg: r }, active: ["memory", "regs"], trace: `Execute: read memory cell ${addr} (${mem[addr]}) into R${r}.` }; }
    case "STORE": { const r = (a as { r: number }).r, addr = (b as { a: number }).a; mem[addr] = regs[r]; return { ...next, changed: { mem: addr }, active: ["regs", "memory"], trace: `Execute: write R${r} (${regs[r]}) into memory cell ${addr}.` }; }
    case "ADD": case "SUB": {
      const r = (a as { r: number }).r, x = val(b), y = val(c);
      const exact = ins.op === "ADD" ? x + y : x - y;
      const result = wrap8(exact);
      regs[r] = result;
      const overflow = result !== exact;
      return { ...next, overflow, changed: { reg: r }, active: ["regs", "alu"], trace: `Execute: the ALU computes ${x} ${ins.op === "ADD" ? "+" : "−"} ${y} = ${exact}${overflow ? `, which doesn’t fit in 8 bits, so it wraps to ${result} (overflow!)` : ""} → R${r}.` };
    }
    case "JMP": { const t = (a as { target: number }).target; return { ...next, pc: t, active: ["control", "pc"], trace: `Execute: jump. The PC is set to ${t} (label ${fmt(a)}), so that's the next instruction fetched.` }; }
    case "JZ": case "JNZ": case "JNEG": {
      const x = val(a), t = (b as { target: number }).target;
      const take = ins.op === "JZ" ? x === 0 : ins.op === "JNZ" ? x !== 0 : x < 0;
      const cond = ins.op === "JZ" ? "zero" : ins.op === "JNZ" ? "not zero" : "negative";
      return { ...next, pc: take ? t : s.pc, active: take ? ["regs", "control", "pc"] : ["regs", "control"], trace: take ? `Execute: ${fmt(a)} is ${x}, which is ${cond}, so the branch is taken: PC ← ${t}.` : `Execute: ${fmt(a)} is ${x}, not ${cond}, so the branch isn’t taken; the PC stays at ${s.pc}.` };
    }
    case "OUT": out.push(val(a)); return { ...next, active: ["regs", "output"], trace: `Execute: output ${fmt(a)} = ${val(a)}.` };
    case "HALT": return { ...next, halted: true, active: ["control"], trace: "Execute: HALT. The program has finished." };
  }
}

/** Run whole instructions until the program halts, errors or hits the limit. */
export function runToEnd(s: CpuState, program: Instruction[], maxSteps = MAX_CYCLES * 3 + 3): CpuState {
  let cur = s;
  for (let i = 0; i < maxSteps && !cur.halted && !cur.error; i++) cur = stepPhase(cur, program);
  return cur;
}

/** Finish the current instruction (to the next fetch). */
export function stepInstruction(s: CpuState, program: Instruction[]): CpuState {
  let cur = stepPhase(s, program);
  while (cur.phase !== "fetch" && !cur.halted && !cur.error) cur = stepPhase(cur, program);
  return cur;
}

export const CPU_EXAMPLES: { id: string; title: string; about: string; source: string; mem: number[] }[] = [
  {
    id: "add", title: "Add two numbers", about: "Load two values from memory, add them in the ALU, store the result.",
    source: `; memory[0] + memory[1] -> memory[2]
LOAD R1, [0]
LOAD R2, [1]
ADD R3, R1, R2
STORE R3, [2]
OUT R3
HALT`,
    mem: [7, 5, ...Array(14).fill(0)],
  },
  {
    id: "countdown", title: "Count down (a loop)", about: "A branch sends the PC back to the top until the counter reaches zero.",
    source: `SET R1, 3
loop: OUT R1
SUB R1, R1, 1
JNZ R1, loop
HALT`,
    mem: Array(16).fill(0),
  },
  {
    id: "multiply", title: "Multiply by repeated addition", about: "There's no multiply instruction, so add memory[0] to a total memory[1] times.",
    source: `LOAD R1, [0]      ; the number
LOAD R2, [1]      ; how many times
SET R3, 0         ; running total
loop: JZ R2, done
ADD R3, R3, R1
SUB R2, R2, 1
JMP loop
done: STORE R3, [2]
OUT R3
HALT`,
    mem: [6, 4, ...Array(14).fill(0)],
  },
  {
    id: "overflow", title: "Overflow", about: "8-bit registers hold −128 to 127. Watch 127 + 1 wrap round.",
    source: `SET R1, 120
loop: ADD R1, R1, 5
OUT R1
JNEG R1, wrapped
JMP loop
wrapped: HALT`,
    mem: Array(16).fill(0),
  },
];

/* ---------------- Direct-mapped cache ---------------- */

export type CacheConfig = { lines: number; blockSize: number; hitTime: number; missPenalty: number };
export type CacheLine = { valid: boolean; tag: number; block: number };
export type CacheAccess = { address: number; block: number; index: number; tag: number; hit: boolean; evicted: number | null };

/** Simulate a sequence of memory accesses through a direct-mapped cache. */
export function simulateCache(addresses: number[], cfg: CacheConfig): { accesses: CacheAccess[]; lines: CacheLine[]; hits: number; misses: number; amat: number } {
  const lines: CacheLine[] = Array.from({ length: cfg.lines }, () => ({ valid: false, tag: 0, block: -1 }));
  const accesses: CacheAccess[] = [];
  let hits = 0;
  for (const address of addresses) {
    const block = Math.floor(address / cfg.blockSize);
    const index = block % cfg.lines;
    const tag = Math.floor(block / cfg.lines);
    const line = lines[index];
    const hit = line.valid && line.tag === tag;
    const evicted = !hit && line.valid ? line.block : null;
    if (hit) hits++;
    else lines[index] = { valid: true, tag, block };
    accesses.push({ address, block, index, tag, hit, evicted });
  }
  const misses = addresses.length - hits;
  const missRate = addresses.length ? misses / addresses.length : 0;
  return { accesses, lines, hits, misses, amat: cfg.hitTime + missRate * cfg.missPenalty };
}

export const CACHE_PRESETS: { id: string; title: string; about: string; addresses: number[] }[] = [
  { id: "array", title: "Walk through an array", about: "Addresses 0, 1, 2, … in order: spatial locality. Bigger blocks turn misses into hits.", addresses: Array.from({ length: 16 }, (_, i) => i) },
  { id: "loop", title: "A small loop, three times", about: "The same few addresses again and again: temporal locality. Only the first pass misses.", addresses: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3] },
  { id: "conflict", title: "Two addresses that collide", about: "Addresses that map to the same line keep evicting each other, even though the cache has room.", addresses: [0, 16, 0, 16, 0, 16, 0, 16] },
];
