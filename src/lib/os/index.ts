/**
 * Models for the operating systems lab: CPU scheduling, page replacement and a
 * two-thread race condition. Pure functions, unit-tested.
 */

/* ---------------- CPU scheduling ---------------- */

export type Proc = { id: string; arrival: number; burst: number; priority: number };
export type Algorithm = "fcfs" | "sjf" | "srtf" | "rr" | "priority";
export type Segment = { id: string | null; start: number; end: number }; // id null = CPU idle
export type ProcResult = { id: string; arrival: number; burst: number; start: number; finish: number; waiting: number; turnaround: number; response: number };
export type Schedule = { segments: Segment[]; results: ProcResult[]; avgWaiting: number; avgTurnaround: number; avgResponse: number; contextSwitches: number; makespan: number };

export const ALGORITHMS: { id: Algorithm; title: string; about: string }[] = [
  { id: "fcfs", title: "First-come, first-served", about: "Run jobs in arrival order, each to completion." },
  { id: "sjf", title: "Shortest job first", about: "When the CPU is free, run the waiting job with the shortest burst. No preemption." },
  { id: "srtf", title: "Shortest remaining time", about: "Preemptive SJF: a new arrival with less work left takes the CPU." },
  { id: "rr", title: "Round robin", about: "Each job runs for one time quantum, then goes to the back of the queue." },
  { id: "priority", title: "Priority", about: "Lowest priority number runs first (no preemption). Low-priority jobs can starve." },
];

/** Simulate a scheduler one time unit at a time. Ties break by arrival, then by list order. */
export function schedule(procs: Proc[], algo: Algorithm, quantum = 2): Schedule {
  const list = procs.filter((p) => p.burst > 0).map((p, order) => ({ ...p, order, left: p.burst, start: -1, finish: -1 }));
  const segments: Segment[] = [];
  const push = (id: string | null, t: number) => {
    const last = segments[segments.length - 1];
    if (last && last.id === id && last.end === t) last.end = t + 1;
    else segments.push({ id, start: t, end: t + 1 });
  };
  const queue: typeof list = []; // ready queue for RR, in arrival order
  let current: (typeof list)[number] | null = null;
  let slice = 0;
  let t = 0;
  const done = () => list.every((p) => p.left === 0);
  const byKey = (k: (p: (typeof list)[number]) => number) => (a: (typeof list)[number], b: (typeof list)[number]) => k(a) - k(b) || a.arrival - b.arrival || a.order - b.order;
  let guard = 0;
  while (!done() && guard++ < 100_000) {
    // Arrivals join the ready queue first (RR puts them ahead of the preempted job).
    for (const p of list) if (p.arrival === t && p.left > 0) queue.push(p);
    const ready = list.filter((p) => p.arrival <= t && p.left > 0);
    if (algo === "rr") {
      if (current && (current.left === 0 || slice >= quantum)) {
        if (current.left > 0) queue.push(current);
        current = null;
      }
      if (!current) {
        const i = queue.findIndex((p) => p.left > 0);
        current = i >= 0 ? queue.splice(i, 1)[0] : null;
        slice = 0;
      }
    } else if (algo === "srtf") {
      const best = [...ready].sort(byKey((p) => p.left))[0] ?? null;
      if (!current || current.left === 0 || (best && best.left < current.left)) current = best;
    } else if (!current || current.left === 0) {
      const key = algo === "fcfs" ? (p: (typeof list)[number]) => p.arrival : algo === "sjf" ? (p: (typeof list)[number]) => p.burst : (p: (typeof list)[number]) => p.priority;
      current = [...ready].sort(byKey(key))[0] ?? null;
    }
    if (current) {
      if (current.start < 0) current.start = t;
      current.left--;
      slice++;
      push(current.id, t);
      if (current.left === 0) current.finish = t + 1;
    } else push(null, t);
    t++;
  }
  const results: ProcResult[] = list.map((p) => ({
    id: p.id, arrival: p.arrival, burst: p.burst, start: p.start, finish: p.finish,
    turnaround: p.finish - p.arrival, waiting: p.finish - p.arrival - p.burst, response: p.start - p.arrival,
  }));
  const avg = (f: (r: ProcResult) => number) => (results.length ? results.reduce((s, r) => s + f(r), 0) / results.length : 0);
  const busy = segments.filter((s) => s.id !== null);
  let contextSwitches = 0;
  for (let i = 1; i < busy.length; i++) if (busy[i].id !== busy[i - 1].id) contextSwitches++;
  return { segments, results, avgWaiting: avg((r) => r.waiting), avgTurnaround: avg((r) => r.turnaround), avgResponse: avg((r) => r.response), contextSwitches, makespan: t };
}

export const SCHED_PRESETS: { id: string; title: string; about: string; procs: Proc[] }[] = [
  { id: "convoy", title: "Convoy", about: "Three jobs arrive together, the long one first in the queue. FCFS makes the short jobs wait behind it; switch to shortest job first and compare the average wait.", procs: [{ id: "P1", arrival: 0, burst: 24, priority: 2 }, { id: "P2", arrival: 0, burst: 3, priority: 1 }, { id: "P3", arrival: 0, burst: 3, priority: 3 }] },
  { id: "mixed", title: "Mixed arrivals", about: "Jobs arriving over time. Try round robin with different quanta.", procs: [{ id: "P1", arrival: 0, burst: 5, priority: 3 }, { id: "P2", arrival: 1, burst: 3, priority: 1 }, { id: "P3", arrival: 2, burst: 8, priority: 4 }, { id: "P4", arrival: 3, burst: 6, priority: 2 }] },
  { id: "starve", title: "Starvation", about: "A low-priority job keeps being overtaken by new high-priority ones.", procs: [{ id: "Low", arrival: 0, burst: 4, priority: 9 }, { id: "A", arrival: 0, burst: 3, priority: 1 }, { id: "B", arrival: 2, burst: 3, priority: 1 }, { id: "C", arrival: 5, burst: 3, priority: 1 }, { id: "D", arrival: 8, burst: 3, priority: 1 }] },
];

/* ---------------- Page replacement ---------------- */

export type PagePolicy = "fifo" | "lru" | "opt";
export type PageStep = { page: number; frames: (number | null)[]; hit: boolean; evicted: number | null; slot: number };

export function pageReplacement(refs: number[], frameCount: number, policy: PagePolicy): { steps: PageStep[]; faults: number } {
  const frames: (number | null)[] = Array(frameCount).fill(null);
  const loadedAt: number[] = Array(frameCount).fill(-1);
  const usedAt: number[] = Array(frameCount).fill(-1);
  const steps: PageStep[] = [];
  let faults = 0;
  refs.forEach((page, t) => {
    const at = frames.indexOf(page);
    if (at >= 0) {
      usedAt[at] = t;
      steps.push({ page, frames: [...frames], hit: true, evicted: null, slot: at });
      return;
    }
    faults++;
    let slot = frames.indexOf(null);
    if (slot < 0) {
      if (policy === "fifo") slot = loadedAt.indexOf(Math.min(...loadedAt));
      else if (policy === "lru") slot = usedAt.indexOf(Math.min(...usedAt));
      else {
        // Optimal: evict the page used furthest in the future (or never again).
        const nextUse = frames.map((f) => { const n = refs.indexOf(f as number, t + 1); return n < 0 ? Infinity : n; });
        slot = nextUse.indexOf(Math.max(...nextUse));
      }
    }
    const evicted = frames[slot];
    frames[slot] = page;
    loadedAt[slot] = t;
    usedAt[slot] = t;
    steps.push({ page, frames: [...frames], hit: false, evicted, slot });
  });
  return { steps, faults };
}

/* ---------------- Race condition ---------------- */

export type ThreadStep = "read" | "add" | "write";
export type RaceThread = { pc: number; local: number | null; loops: number };
export type RaceState = { shared: number; threads: [RaceThread, RaceThread]; log: string[]; loops: number };

export function raceStart(loops = 2): RaceState {
  return { shared: 0, threads: [{ pc: 0, local: null, loops: 0 }, { pc: 0, local: null, loops: 0 }], log: [], loops };
}

export const RACE_STEPS: ThreadStep[] = ["read", "add", "write"];

export function raceFinished(s: RaceState, i: 0 | 1) { return s.threads[i].loops >= s.loops; }

/** Run one step (read, add or write) of `count = count + 1` on thread i. */
export function raceStep(s: RaceState, i: 0 | 1): RaceState {
  if (raceFinished(s, i)) return s;
  const threads = s.threads.map((t) => ({ ...t })) as [RaceThread, RaceThread];
  const th = threads[i];
  const name = i === 0 ? "Thread A" : "Thread B";
  let shared = s.shared, line: string;
  const step = RACE_STEPS[th.pc];
  if (step === "read") { th.local = shared; line = `${name} reads count = ${shared} into its register.`; }
  else if (step === "add") { th.local = (th.local ?? 0) + 1; line = `${name} adds 1 in its register: ${th.local}.`; }
  else { shared = th.local ?? 0; line = `${name} writes ${shared} back to count.`; }
  th.pc = (th.pc + 1) % 3;
  if (th.pc === 0) { th.loops++; th.local = null; }
  return { ...s, shared, threads, log: [...s.log, line] };
}
