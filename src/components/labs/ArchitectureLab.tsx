"use client";
import { useMemo, useState } from "react";
import { recordLabUse } from "@/lib/actions";
import {
  CACHE_PRESETS, CPU_EXAMPLES, MEMORY, OPS, REGISTERS, assemble, bits8, fromBits, hex8, resetCpu, runToEnd, simulateCache,
  stepInstruction, stepPhase, wrap8, type CpuState, type Part,
} from "@/lib/cpu";
import { Button, cx } from "@/components/ui";

const field = "h-8 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm";

export function ArchitectureLab({ tab }: { tab: number }) {
  if (tab === 0) return <CpuSimulator />;
  if (tab === 1) return <NumberFormats />;
  return <CacheSimulator />;
}

/* ---------------- CPU ---------------- */

function CpuSimulator() {
  const [exId, setExId] = useState(CPU_EXAMPLES[0].id);
  const ex = CPU_EXAMPLES.find((e) => e.id === exId)!;
  const [source, setSource] = useState(ex.source);
  const [mem0, setMem0] = useState<number[]>(ex.mem);
  const { program, errors } = useMemo(() => assemble(source), [source]);
  const [s, setS] = useState<CpuState>(() => resetCpu(ex.mem));
  const [history, setHistory] = useState<string[]>([]);

  const load = (id: string) => {
    const e = CPU_EXAMPLES.find((x) => x.id === id)!;
    setExId(id); setSource(e.source); setMem0(e.mem); setS(resetCpu(e.mem)); setHistory([]);
  };
  const reset = (mem = mem0) => { setS(resetCpu(mem)); setHistory([]); };
  const apply = (next: CpuState, many = false) => {
    recordLabUse("arch:cpu");
    setHistory((h) => (many ? [...h, `… ran to the end (${next.cycles} instructions).`] : [...h, next.trace]).slice(-40));
    setS(next);
  };
  const running = s.cycles > 0 || s.phase !== "fetch" || s.halted;
  const currentLine = s.ir !== null ? program[s.ir]?.line : null;
  const nextLine = !s.halted && s.phase === "fetch" ? program[s.pc]?.line : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Example program" value={exId} onChange={(e) => load(e.target.value)} className={field}>
          {CPU_EXAMPLES.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
        <span className="text-xs text-muted">{ex.about}</span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <label htmlFor="cpu-src" className="mb-1 block text-sm font-medium">Program</label>
          <div className="flex overflow-hidden rounded-lg border border-border bg-surface-2 font-mono text-[13px] leading-6">
            <div aria-hidden className="select-none border-r border-border px-2 text-right text-subtle">
              {source.split("\n").map((_, i) => (
                <div key={i} className={cx(currentLine === i + 1 && "font-semibold text-accent-text", nextLine === i + 1 && "text-secondary")}>{currentLine === i + 1 ? "▶" : nextLine === i + 1 ? "›" : ""}{i + 1}</div>
              ))}
            </div>
            <textarea id="cpu-src" value={source} spellCheck={false} wrap="off" rows={Math.max(8, source.split("\n").length)}
              onChange={(e) => { setSource(e.target.value); reset(); }}
              className="w-full min-w-0 resize-y bg-transparent px-2 outline-none" />
          </div>
          {errors.length > 0 ? (
            <ul role="alert" className="mt-2 space-y-1 text-xs text-warning">{errors.map((e, i) => <li key={i}>Line {e.line}: {e.message}</li>)}</ul>
          ) : (
            <p className="mt-2 text-xs text-muted">▶ marks the instruction in the IR; › marks where the PC points next.</p>
          )}
          <details className="mt-2 text-xs text-muted">
            <summary className="cursor-pointer">Instruction set ({Object.keys(OPS).length} instructions)</summary>
            <ul className="mt-1 space-y-0.5 font-mono">{Object.values(OPS).map((o) => <li key={o.help}>{o.help}</li>)}</ul>
            <p className="mt-1">Registers R0–R{REGISTERS - 1} and memory cells [0]–[{MEMORY - 1}] each hold one 8-bit value (−128 to 127). The program is kept separately from these data cells to keep things readable; in a real von Neumann machine both share one memory.</p>
          </details>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" className="h-9" disabled={!!errors.length || s.halted || !!s.error} onClick={() => apply(stepPhase(s, program))}>
              Step: {s.phase === "fetch" ? "Fetch" : s.phase === "decode" ? "Decode" : "Execute"}
            </Button>
            <Button className="h-9" disabled={!!errors.length || s.halted || !!s.error} onClick={() => apply(stepInstruction(s, program))}>Whole instruction</Button>
            <Button className="h-9" disabled={!!errors.length || s.halted || !!s.error} onClick={() => apply(runToEnd(s, program), true)}>Run to end</Button>
            <Button className="h-9" disabled={!running} onClick={() => reset()}>Reset</Button>
          </div>
          <PhaseBar phase={s.phase} halted={s.halted} />
          <div className="overflow-x-auto"><Datapath s={s} irText={s.ir !== null ? program[s.ir]?.text ?? "" : ""} /></div>
          <p aria-live="polite" className={cx("min-h-[3em] rounded-lg p-3 text-sm", s.error ? "bg-warning-soft text-warning" : "bg-surface-2")}>{s.error ?? s.trace}</p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[auto_1fr]">
        <div>
          <p className="mb-1 text-sm font-medium">Registers</p>
          <table className="font-mono text-xs">
            <tbody>
              {s.regs.map((v, i) => (
                <tr key={i} className={cx(s.changed?.reg === i && "bg-accent-soft")}>
                  <th scope="row" className="pr-3 text-left font-semibold">R{i}</th>
                  <td className="w-12 pr-3 text-right">{v}</td>
                  <td className="pr-2 text-subtle">{bits8(v)}</td>
                  <td className="text-subtle">0x{hex8(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={cx("mt-1 text-xs", s.overflow ? "font-medium text-warning" : "text-subtle")}>Overflow flag: {s.overflow ? "set" : "clear"}</p>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Data memory <span className="font-normal text-subtle">(edit cells before running)</span></p>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {s.mem.map((v, i) => (
              <label key={i} className={cx("rounded-md border p-1 text-center", s.changed?.mem === i ? "border-accent bg-accent-soft" : "border-border bg-surface-2")}>
                <span className="block text-[10px] text-subtle">[{i}]</span>
                <input type="number" value={v} aria-label={`Memory cell ${i}`}
                  onChange={(e) => { const m = [...s.mem]; m[i] = wrap8(Number(e.target.value) || 0); setMem0(m); setS({ ...resetCpu(m) }); setHistory([]); }}
                  className="w-full bg-transparent text-center font-mono text-xs outline-none" />
              </label>
            ))}
          </div>
          <p className="mt-2 text-sm">Output: <span className="font-mono">{s.out.length ? s.out.join(", ") : "—"}</span>{s.halted && <span className="ml-2 text-xs text-success">Halted after {s.cycles} instruction{s.cycles === 1 ? "" : "s"}</span>}</p>
        </div>
      </div>

      {history.length > 0 && (
        <details className="text-xs text-muted">
          <summary className="cursor-pointer">Trace ({history.length} steps)</summary>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">{history.map((h, i) => <li key={i}>{h}</li>)}</ol>
        </details>
      )}
    </div>
  );
}

function PhaseBar({ phase, halted }: { phase: CpuState["phase"]; halted: boolean }) {
  // The phase shown is the one the next step will perform.
  return (
    <ol className="flex flex-wrap items-center gap-1 text-xs" aria-label="Instruction cycle">
      {(["fetch", "decode", "execute"] as const).map((p, i) => (
        <li key={p} className="flex items-center gap-1">
          {i > 0 && <span aria-hidden className="text-subtle">→</span>}
          <span className={cx("rounded-full px-2.5 py-1 capitalize", !halted && phase === p ? "bg-accent text-accent-contrast" : "bg-surface-2 text-muted")}>{p}</span>
        </li>
      ))}
      <li className="ml-2 text-subtle">{halted ? "halted" : "next step"}</li>
    </ol>
  );
}

function Datapath({ s, irText }: { s: CpuState; irText: string }) {
  const on = (p: Part) => s.active.includes(p);
  const box = (p: Part, x: number, y: number, w: number, h: number, title: string, value: string) => (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={on(p) ? "var(--accent-soft)" : "var(--surface-2)"} stroke={on(p) ? "var(--accent)" : "var(--border-strong)"} strokeWidth={on(p) ? 2 : 1} />
      <text x={x + 8} y={y + 16} fontSize={11} fontWeight={600} fill="var(--text)">{title}</text>
      <text x={x + 8} y={y + 33} fontSize={11} fill="var(--text-muted)" fontFamily="var(--font-mono, monospace)">{value}</text>
    </g>
  );
  const wire = (d: string, active: boolean, arrow = false) => <path d={d} fill="none" stroke={active ? "var(--accent)" : "var(--border-strong)"} strokeWidth={active ? 2.5 : 1.5} markerEnd={arrow ? (active ? "url(#arrow-on)" : "url(#arrow)") : undefined} />;
  // Everything except the register↔ALU link talks over one shared bus.
  const onBus: Part[] = ["pc", "ir", "control", "regs", "memory"];
  const busy = onBus.filter(on).length >= 2;
  const stub = (p: Part, x: number, top: boolean) => wire(top ? `M${x},54 L${x},95` : `M${x},95 L${x},130`, busy && on(p));
  return (
    <svg viewBox="0 0 440 200" className="w-full min-w-[420px] max-w-xl" role="img" aria-label={`Datapath. Active parts: ${s.active.join(", ") || "none"}. PC ${s.pc}.`}>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--border-strong)" /></marker>
        <marker id="arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" /></marker>
      </defs>
      {wire("M55,95 L370,95", busy)}
      <text x={300} y={90} fontSize={10} fill="var(--text-muted)">bus</text>
      {stub("pc", 55, true)}{stub("ir", 205, true)}{stub("control", 375, true)}
      {stub("regs", 80, false)}{stub("memory", 370, false)}
      {wire("M150,150 L178,150", on("alu"), true)}
      {wire("M180,170 L152,170", on("alu") && on("regs"), true)}
      {box("pc", 10, 10, 90, 44, "PC", String(s.pc))}
      {box("ir", 120, 10, 170, 44, "IR", irText || "—")}
      {box("control", 310, 10, 120, 44, "Control unit", s.phase)}
      {box("regs", 10, 130, 140, 60, "Registers", s.regs.map((v, i) => `R${i}=${v}`).slice(0, 2).join(" ") + "…")}
      {box("alu", 180, 130, 100, 60, "ALU", "+  −  compare")}
      {box("memory", 310, 130, 120, 60, "Memory", "program + data")}
      {on("output") && <text x={95} y={118} fontSize={11} fontWeight={600} fill="var(--accent-text)">→ output {s.out.at(-1)}</text>}
    </svg>
  );
}

/* ---------------- Number formats ---------------- */

function NumberFormats() {
  const [bits, setBits] = useState("00000101");
  const { unsigned, signed } = fromBits(bits);
  const flip = (i: number) => { recordLabUse("arch:numbers"); setBits((b) => b.slice(0, i) + (b[i] === "1" ? "0" : "1") + b.slice(i + 1)); };
  const setFrom = (n: number) => setBits(bits8(n));
  const negate = () => setFrom(-signed);
  const inverted = bits.split("").map((b) => (b === "1" ? "0" : "1")).join("");
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Click bits to flip them. The same 8 bits mean different numbers depending on whether you read them as unsigned or as two’s complement.</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Bits, most significant first">
        {bits.split("").map((b, i) => (
          <button key={i} onClick={() => flip(i)} aria-label={`Bit worth ${i === 0 ? "−128 (or 128 unsigned)" : 2 ** (7 - i)}: ${b}. Flip.`}
            className={cx("flex h-14 w-10 flex-col items-center justify-center rounded-lg border font-mono", b === "1" ? "border-accent bg-accent text-accent-contrast" : "border-border bg-surface-2")}>
            <span className="text-lg font-semibold">{b}</span>
            <span className={cx("text-[9px]", b === "1" ? "opacity-80" : "text-subtle")}>{i === 0 ? "−128" : 2 ** (7 - i)}</span>
          </button>
        ))}
      </div>
      <dl className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-4">
        {[["Unsigned", String(unsigned)], ["Two's complement", String(signed)], ["Hexadecimal", `0x${hex8(signed)}`], ["Nibbles", `${bits.slice(0, 4)} ${bits.slice(4)}`]].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-surface-2 p-3"><dt className="text-xs text-muted">{k}</dt><dd className="font-mono text-lg">{v}</dd></div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2">Type a number (−128 to 255)
          <input type="number" min={-128} max={255} className={cx(field, "w-24 font-mono")} aria-label="Number"
            onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= -128 && v <= 255) setFrom(v); }} />
        </label>
        <Button className="h-8 text-xs" onClick={negate}>Negate (invert + 1)</Button>
        <Button className="h-8 text-xs" onClick={() => setFrom(signed + 1)}>Add 1</Button>
      </div>
      <p className="text-xs text-muted">To negate: invert every bit ({bits} → {inverted}), then add 1 → {bits8(-signed)}{signed === -128 ? " (−128 has no positive partner in 8 bits, so it negates to itself)" : ""}.</p>
    </div>
  );
}

/* ---------------- Cache ---------------- */

function CacheSimulator() {
  const [presetId, setPresetId] = useState(CACHE_PRESETS[0].id);
  const [text, setText] = useState(CACHE_PRESETS[0].addresses.join(" "));
  const [lines, setLines] = useState(4);
  const [blockSize, setBlockSize] = useState(1);
  const [upto, setUpto] = useState<number | null>(0);
  const addresses = text.split(/[\s,]+/).filter(Boolean).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < 1024);
  const shown = upto === null ? addresses : addresses.slice(0, upto);
  const cfg = { lines, blockSize, hitTime: 1, missPenalty: 100 };
  const r = simulateCache(shown, cfg);
  const preset = CACHE_PRESETS.find((p) => p.id === presetId);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select aria-label="Access pattern" value={presetId} onChange={(e) => { const p = CACHE_PRESETS.find((x) => x.id === e.target.value)!; setPresetId(p.id); setText(p.addresses.join(" ")); setUpto(0); }} className={field}>
          {CACHE_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <label className="flex items-center gap-1.5">Lines
          <select value={lines} onChange={(e) => { setLines(Number(e.target.value)); recordLabUse("arch:cache"); }} className={field}>{[2, 4, 8].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        <label className="flex items-center gap-1.5">Block size (words)
          <select value={blockSize} onChange={(e) => { setBlockSize(Number(e.target.value)); recordLabUse("arch:cache"); }} className={field}>{[1, 2, 4].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
      </div>
      {preset && <p className="text-xs text-muted">{preset.about}</p>}
      <label className="block text-sm">Addresses accessed, in order
        <input value={text} onChange={(e) => { setText(e.target.value); setPresetId("custom"); setUpto(null); }} className={cx(field, "mt-1 w-full font-mono")} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Button className="h-8 text-xs" disabled={upto === 0} onClick={() => setUpto(0)}>Start over</Button>
        <Button variant="primary" className="h-8 text-xs" disabled={upto === null || upto >= addresses.length} onClick={() => { recordLabUse("arch:cache"); setUpto((u) => (u ?? 0) + 1); }}>{upto === 0 ? "First access" : "Next access"}</Button>
        <Button className="h-8 text-xs" disabled={upto === null || upto >= addresses.length} onClick={() => setUpto(null)}>Show all</Button>
        <span className="text-xs text-muted">Direct-mapped: block = address ÷ {blockSize}, line = block mod {lines}, tag = block ÷ {lines}.</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[auto_1fr]">
        <table className="font-mono text-xs">
          <caption className="mb-1 text-left font-sans text-sm font-medium">Cache</caption>
          <thead><tr className="text-subtle"><th className="pr-3 text-left">Line</th><th className="pr-3 text-left">Valid</th><th className="pr-3 text-left">Tag</th><th className="text-left">Holds addresses</th></tr></thead>
          <tbody>
            {r.lines.map((l, i) => {
              const last = r.accesses.at(-1);
              return (
                <tr key={i} className={cx(last?.index === i && (last.hit ? "bg-success-soft" : "bg-warning-soft"))}>
                  <td className="pr-3">{i}</td><td className="pr-3">{l.valid ? 1 : 0}</td><td className="pr-3">{l.valid ? l.tag : "—"}</td>
                  <td>{!l.valid ? "empty" : blockSize === 1 ? l.block : `${l.block * blockSize}–${l.block * blockSize + blockSize - 1}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div>
          <p className="mb-1 text-sm font-medium">Accesses</p>
          <ol className="flex flex-wrap gap-1" aria-label="Access results">
            {r.accesses.map((a, i) => (
              <li key={i} title={`address ${a.address} → line ${a.index}, tag ${a.tag}${a.evicted !== null ? `, evicts block ${a.evicted}` : ""}`}
                className={cx("rounded px-1.5 py-0.5 font-mono text-xs", a.hit ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
                {a.address} {a.hit ? "✓ hit" : "✗ miss"}
              </li>
            ))}
            {addresses.slice(shown.length).map((a, i) => <li key={`p${i}`} className="rounded border border-dashed border-border px-1.5 py-0.5 font-mono text-xs text-subtle">{a}</li>)}
          </ol>
          <p className="mt-3 text-sm">
            {shown.length === 0 ? "Press First access to send the first address to the cache. It starts empty." : <>{r.hits} hit{r.hits === 1 ? "" : "s"}, {r.misses} miss{r.misses === 1 ? "" : "es"}
            {shown.length > 0 && <> · hit rate {Math.round((r.hits / shown.length) * 100)}% · AMAT = 1 + {(r.misses / shown.length).toFixed(2)} × 100 = <strong>{r.amat.toFixed(1)} ns</strong></>}</>}
          </p>
          {r.accesses.at(-1) && upto !== null && (() => {
            const a = r.accesses.at(-1)!;
            return <p className="mt-1 text-xs text-muted">Address {a.address} is in block {a.block}, which maps to line {a.index} with tag {a.tag}. {a.hit ? "That line already holds it: a hit." : a.evicted !== null ? `The line held block ${a.evicted}, which is evicted: a conflict miss.` : "The line was empty: a compulsory miss."}</p>;
          })()}
        </div>
      </div>
    </div>
  );
}
