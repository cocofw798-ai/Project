"use client";
import { useState } from "react";
import { recordLabUse } from "@/lib/actions";
import { hashDelete, hashGet, hashNew, hashSet, hashString, heapPop, heapPush, listFind, listInsertAt, listRemoveAt, loadFactor, type HashTable, type HeapStep } from "@/lib/ds";
import { Button, cx } from "@/components/ui";
import { BstWidget } from "@/components/widgets/Bst";
import { StackQueueWidget } from "@/components/widgets/StackQueue";

const num = (s: string) => (s.trim() !== "" && Number.isInteger(Number(s)) && Math.abs(Number(s)) < 1000 ? Number(s) : null);
const inputCls = "h-8 w-20 rounded-lg border border-border bg-surface-2 px-2 font-mono text-sm";

export function DataStructuresLab({ tab }: { tab: number }) {
  if (tab === 0) return <StackQueueWidget bare />;
  if (tab === 1) return <LinkedListLab />;
  if (tab === 2) return <BstWidget bare />;
  if (tab === 3) return <HeapLab />;
  return <HashLab />;
}

function LinkedListLab() {
  const [list, setList] = useState([4, 8, 15]);
  const [visited, setVisited] = useState<number[]>([]);
  const [val, setVal] = useState("16");
  const [pos, setPos] = useState("1");
  const [note, setNote] = useState("Each node stores a value and a pointer to the next node. Reaching position i means following i pointers from the head.");
  const apply = (r: { list: number[]; visited: number[]; note: string }) => { setList(r.list); setVisited(r.visited); setNote(r.note); recordLabUse("ds:list"); };
  const v = num(val), p = num(pos);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-1.5">value <input className={inputCls} value={val} onChange={(e) => setVal(e.target.value)} aria-label="Value" /></label>
        <label className="flex items-center gap-1.5">position <input className={inputCls} value={pos} onChange={(e) => setPos(e.target.value)} aria-label="Position" /></label>
        <Button className="h-8 text-xs" disabled={v === null || p === null || list.length >= 9} onClick={() => apply(listInsertAt(list, p!, v!))}>Insert at</Button>
        <Button className="h-8 text-xs" disabled={p === null} onClick={() => apply(listRemoveAt(list, p!))}>Remove at</Button>
        <Button className="h-8 text-xs" disabled={v === null} onClick={() => apply(listFind(list, v!))}>Find value</Button>
      </div>
      <div className="flex flex-wrap items-center gap-1 font-mono text-sm" role="img" aria-label={`Linked list: head → ${list.join(" → ")} → null`}>
        <span className="text-xs text-subtle">head →</span>
        {list.map((x, i) => (
          <span key={i} className="flex items-center gap-1">
            <span className={cx("pop-in flex overflow-hidden rounded-md border", visited.includes(i) ? "border-accent" : "border-border-strong")}>
              <span className={cx("px-2.5 py-1.5", visited.includes(i) && "bg-accent-soft")}>{x}</span>
              <span className="border-l border-border bg-surface-2 px-1.5 py-1.5 text-subtle">•</span>
            </span>
            <span className="text-subtle">→</span>
          </span>
        ))}
        <span className="text-xs text-subtle">null</span>
      </div>
      <p className="mt-3 text-sm" aria-live="polite">{note}</p>
      <p className="mt-1 text-xs text-muted">Nodes visited: {visited.length}. Compare: an array reaches any index in O(1) but inserting at the front shifts every element.</p>
    </div>
  );
}

function HeapLab() {
  const [heap, setHeap] = useState<number[]>([3, 9, 5, 14, 10, 8]);
  const [steps, setSteps] = useState<HeapStep[]>([]);
  const [at, setAt] = useState(0);
  const [val, setVal] = useState("4");
  const [popped, setPopped] = useState<number | null>(null);
  const shown = steps.length ? steps[at] : { heap, highlight: [] as number[], note: "A min-heap: every parent is ≤ its children. Stored as an array; children of i are 2i+1 and 2i+2." };
  const run = (s: HeapStep[], finalHeap: number[]) => { setSteps(s); setAt(0); setHeap(finalHeap); recordLabUse("ds:heap"); };
  const v = num(val);
  const levels: number[][] = [];
  shown.heap.forEach((x, i) => { const d = Math.floor(Math.log2(i + 1)); (levels[d] ??= []).push(i); });
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <input className={inputCls} value={val} onChange={(e) => setVal(e.target.value)} aria-label="Value" />
        <Button className="h-8 text-xs" disabled={v === null || heap.length >= 15} onClick={() => { const s = heapPush(heap, v!); run(s, s.at(-1)!.heap); setPopped(null); }}>Push</Button>
        <Button className="h-8 text-xs" disabled={!heap.length} onClick={() => { const r = heapPop(heap); run(r.steps, r.steps.at(-1)?.heap ?? []); setPopped(r.value); }}>Pop min</Button>
        {steps.length > 1 && <>
          <Button variant="ghost" className="h-8 text-xs" disabled={at === 0} onClick={() => setAt(at - 1)}>← Step</Button>
          <Button variant="ghost" className="h-8 text-xs" disabled={at >= steps.length - 1} onClick={() => setAt(at + 1)}>Step →</Button>
          <span className="text-xs text-subtle">{at + 1}/{steps.length}</span>
        </>}
      </div>
      <div className="space-y-2" role="img" aria-label={`Heap as a tree, array ${shown.heap.join(", ")}`}>
        {levels.map((lv, d) => (
          <div key={d} className="flex justify-around">
            {lv.map((i) => <span key={i} className={cx("grid h-9 w-9 place-items-center rounded-full border font-mono text-sm", shown.highlight.includes(i) ? "border-accent bg-accent text-accent-fg" : "border-border-strong bg-surface-2")}>{shown.heap[i]}</span>)}
          </div>
        ))}
        {!shown.heap.length && <p className="text-sm text-subtle">Empty heap.</p>}
      </div>
      <p className="mt-3 font-mono text-xs text-muted">array: [{shown.heap.join(", ")}]</p>
      <p className="mt-2 text-sm" aria-live="polite">{popped !== null && at === steps.length - 1 ? `Popped ${popped}. ` : ""}{shown.note}</p>
    </div>
  );
}

function HashLab() {
  const [t, setT] = useState<HashTable>(() => ["ada", "alan", "grace", "linus"].reduce((acc, k, i) => hashSet(acc, k, String(1815 + i * 40)).table, hashNew(7)));
  const [key, setKey] = useState("barbara");
  const [value, setValue] = useState("1939");
  const [hl, setHl] = useState<number | null>(null);
  const [note, setNote] = useState("Keys are hashed to a bucket index. Colliding keys share a bucket in a chain (separate chaining).");
  const k = key.trim().toLowerCase().slice(0, 16);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <input className="h-8 w-28 rounded-lg border border-border bg-surface-2 px-2 font-mono text-sm" value={key} onChange={(e) => setKey(e.target.value)} aria-label="Key" />
        <input className={inputCls} value={value} onChange={(e) => setValue(e.target.value)} aria-label="Value" />
        <Button className="h-8 text-xs" disabled={!k} onClick={() => { const r = hashSet(t, k, value.slice(0, 12)); setT(r.table); setHl(r.bucket); setNote(`hash("${k}") mod ${t.buckets.length} = ${r.bucket}. ${r.replaced ? "Key existed: value replaced." : r.collision ? "Collision: appended to the chain." : "Empty bucket: stored directly."}`); recordLabUse("ds:hash"); }}>Set</Button>
        <Button className="h-8 text-xs" disabled={!k} onClick={() => { const r = hashGet(t, k); setHl(r.bucket); setNote(`Bucket ${r.bucket}: ${r.value !== undefined ? `found "${r.value}"` : "not found"} after checking ${r.probes} entr${r.probes === 1 ? "y" : "ies"}.`); recordLabUse("ds:hash"); }}>Get</Button>
        <Button className="h-8 text-xs" disabled={!k} onClick={() => { setT(hashDelete(t, k)); setHl(hashString(k, t.buckets.length)); setNote(`Deleted "${k}" if present.`); }}>Delete</Button>
      </div>
      <ol className="space-y-1.5" aria-label="Buckets">
        {t.buckets.map((b, i) => (
          <li key={i} className={cx("flex items-center gap-2 rounded-lg border px-2 py-1.5 font-mono text-xs", hl === i ? "border-accent bg-accent-softer" : "border-border")}>
            <span className="w-6 text-subtle">{i}</span>
            {b.length ? b.map(([kk, vv]) => <span key={kk} className="rounded bg-surface-3 px-2 py-0.5">{kk}: {vv}</span>) : <span className="text-subtle">—</span>}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm" aria-live="polite">{note}</p>
      <p className="mt-1 text-xs text-muted">Load factor: {loadFactor(t).toFixed(2)}. Real hash tables resize when this grows past a threshold (often 0.75) to keep chains short.</p>
    </div>
  );
}
