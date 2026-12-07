import { describe, expect, it } from "vitest";
import { CPU_EXAMPLES, assemble, bits8, fromBits, hex8, resetCpu, runToEnd, simulateCache, stepInstruction, stepPhase, wrap8 } from "@/lib/cpu";
import { pageReplacement, raceStart, raceStep, schedule, type Proc } from "@/lib/os";
import { encapsulationSteps, sameSubnet, subnet, tcpConversation } from "@/lib/net";

describe("8-bit numbers", () => {
  it("wraps, prints bits and hex, and reads two's complement", () => {
    expect([wrap8(127), wrap8(128), wrap8(-129), wrap8(255)]).toEqual([127, -128, 127, -1]);
    expect(bits8(-6)).toBe("11111010");
    expect(hex8(-1)).toBe("FF");
    expect(fromBits("11111010")).toEqual({ unsigned: 250, signed: -6 });
  });
});

describe("teaching CPU", () => {
  const run = (id: string) => {
    const ex = CPU_EXAMPLES.find((e) => e.id === id)!;
    const { program, errors } = assemble(ex.source);
    expect(errors).toEqual([]);
    return runToEnd(resetCpu(ex.mem), program);
  };
  it("runs every example to HALT", () => {
    expect(run("add").mem[2]).toBe(12);
    expect(run("countdown").out).toEqual([3, 2, 1]);
    expect(run("multiply").out).toEqual([24]);
    const o = run("overflow");
    expect(o.halted).toBe(true);
    expect(o.out.at(-1)).toBeLessThan(0);
    expect(o.out.at(-2)).toBe(125);
  });
  it("goes fetch → decode → execute and moves the PC during fetch", () => {
    const { program } = assemble("SET R1, 4\nHALT");
    let s = resetCpu();
    s = stepPhase(s, program);
    expect([s.phase, s.pc, s.ir]).toEqual(["decode", 1, 0]);
    s = stepPhase(s, program);
    expect(s.phase).toBe("execute");
    s = stepPhase(s, program);
    expect([s.phase, s.regs[1], s.cycles]).toEqual(["fetch", 4, 1]);
    expect(stepInstruction(s, program).halted).toBe(true);
  });
  it("explains assembly mistakes with line numbers", () => {
    const { errors } = assemble("LOAD R1, 3\nFOO\nJMP nowhere\nSET R9, 1");
    expect(errors.map((e) => e.line)).toEqual([1, 2, 3, 4]);
    expect(errors[1].message).toMatch(/isn’t an instruction/);
  });
  it("stops runaway loops", () => {
    const { program } = assemble("top: JMP top");
    expect(runToEnd(resetCpu(), program).error).toMatch(/never ends/);
  });
});

describe("direct-mapped cache", () => {
  it("shows spatial locality with bigger blocks and conflict misses", () => {
    const seq = Array.from({ length: 16 }, (_, i) => i);
    expect(simulateCache(seq, { lines: 4, blockSize: 1, hitTime: 1, missPenalty: 100 }).hits).toBe(0);
    expect(simulateCache(seq, { lines: 4, blockSize: 4, hitTime: 1, missPenalty: 100 }).hits).toBe(12);
    const c = simulateCache([0, 16, 0, 16], { lines: 4, blockSize: 1, hitTime: 1, missPenalty: 100 });
    expect(c.hits).toBe(0);
    expect(c.accesses[2].evicted).toBe(16);
    expect(simulateCache([0, 0, 0, 0], { lines: 4, blockSize: 1, hitTime: 2, missPenalty: 80 }).amat).toBeCloseTo(22);
  });
});

describe("CPU scheduling", () => {
  const convoy: Proc[] = [{ id: "P1", arrival: 0, burst: 24, priority: 1 }, { id: "P2", arrival: 0, burst: 3, priority: 1 }, { id: "P3", arrival: 0, burst: 3, priority: 1 }];
  it("matches the textbook FCFS and SJF waiting times", () => {
    expect(schedule(convoy, "fcfs").avgWaiting).toBe(17);
    expect(schedule(convoy, "sjf").avgWaiting).toBe(3);
  });
  it("round robin slices by the quantum", () => {
    const s = schedule([{ id: "P1", arrival: 0, burst: 10, priority: 1 }, { id: "P2", arrival: 0, burst: 4, priority: 1 }], "rr", 4);
    expect(s.segments.map((x) => [x.id, x.start, x.end])).toEqual([["P1", 0, 4], ["P2", 4, 8], ["P1", 8, 14]]);
    expect(s.results.find((r) => r.id === "P2")!.finish).toBe(8);
  });
  it("SRTF preempts for a shorter arrival and shows idle time", () => {
    const s = schedule([{ id: "A", arrival: 0, burst: 8, priority: 1 }, { id: "B", arrival: 1, burst: 2, priority: 1 }], "srtf");
    expect(s.segments.map((x) => x.id)).toEqual(["A", "B", "A"]);
    const idle = schedule([{ id: "A", arrival: 2, burst: 1, priority: 1 }], "fcfs");
    expect(idle.segments[0]).toEqual({ id: null, start: 0, end: 2 });
  });
});

describe("page replacement", () => {
  const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2];
  it("gives the classic fault counts", () => {
    expect(pageReplacement(refs, 3, "fifo").faults).toBe(10);
    expect(pageReplacement(refs, 3, "lru").faults).toBe(9);
    expect(pageReplacement(refs, 3, "opt").faults).toBe(7);
  });
  it("shows Bélády's anomaly for FIFO", () => {
    const b = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    expect(pageReplacement(b, 3, "fifo").faults).toBe(9);
    expect(pageReplacement(b, 4, "fifo").faults).toBe(10);
  });
});

describe("race condition", () => {
  it("loses an update when both threads read before either writes", () => {
    let s = raceStart(1);
    s = raceStep(s, 0); s = raceStep(s, 1); // both read 0
    s = raceStep(s, 0); s = raceStep(s, 0); // A adds and writes 1
    s = raceStep(s, 1); s = raceStep(s, 1); // B adds and writes 1
    expect(s.shared).toBe(1);
    let ok = raceStart(1);
    for (let i = 0; i < 3; i++) ok = raceStep(ok, 0);
    for (let i = 0; i < 3; i++) ok = raceStep(ok, 1);
    expect(ok.shared).toBe(2);
  });
});

describe("networking", () => {
  it("computes subnets", () => {
    const s = subnet("192.168.5.77", 26)!;
    expect([s.network, s.broadcast, s.firstHost, s.lastHost, s.usableHosts, s.mask]).toEqual(["192.168.5.64", "192.168.5.127", "192.168.5.65", "192.168.5.126", 62, "255.255.255.192"]);
    expect(s.isPrivate).toBe(true);
    expect(subnet("8.8.8.8", 0)!.usableHosts).toBe(2 ** 32 - 2);
    expect(subnet("10.0.0.1", 32)!.usableHosts).toBe(1);
    expect(subnet("300.1.1.1", 24)).toBeNull();
    expect(sameSubnet("10.4.7.25", "10.4.7.200", 24)).toBe(true);
    expect(sameSubnet("10.4.7.25", "10.4.8.25", 24)).toBe(false);
    expect(subnet("172.32.0.1", 16)!.isPrivate).toBe(false);
  });
  it("wraps and unwraps headers in order", () => {
    const steps = encapsulationSteps();
    expect(steps.map((s) => s.headers.length)).toEqual([0, 1, 2, 3, 3, 2, 1, 0, 0]);
  });
  it("retransmits lost segments after a timeout", () => {
    const clean = tcpConversation({ segments: 2, bytesPerSegment: 100, rtt: 2, timeout: 5, lose: [] });
    expect(clean.retransmissions).toBe(0);
    const dataIndex = clean.events.findIndex((e) => e.label.startsWith("DATA"));
    const lossy = tcpConversation({ segments: 2, bytesPerSegment: 100, rtt: 2, timeout: 5, lose: [clean.events[dataIndex].key] });
    expect(lossy.retransmissions).toBe(1);
    expect(lossy.finishedAt).toBe(clean.finishedAt + 5);
    const ackLost = tcpConversation({ segments: 1, bytesPerSegment: 100, rtt: 2, timeout: 5, lose: [clean.events[dataIndex + 1].key] });
    expect(ackLost.events.some((e) => /duplicate/.test(e.note))).toBe(true);
    // Losing a later segment too keeps pointing at the same message, whatever happens before it.
    const lastData = clean.events.filter((e) => e.label.startsWith("DATA")).at(-1)!;
    const both = tcpConversation({ segments: 2, bytesPerSegment: 100, rtt: 2, timeout: 5, lose: [clean.events[dataIndex].key, lastData.key] });
    expect(both.events.filter((e) => e.lost).map((e) => e.label)).toEqual([clean.events[dataIndex].label, lastData.label]);
  });
});
