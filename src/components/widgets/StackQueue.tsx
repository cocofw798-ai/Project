"use client";
import { useState } from "react";
import { recordLabUse } from "@/lib/actions";
import { Button, cx } from "@/components/ui";
import { WidgetFrame } from "./player";

export function StackQueueWidget({ caption, bare = false }: { caption?: string; bare?: boolean }) {
  const [stack, setStack] = useState<number[]>([3, 7]);
  const [queue, setQueue] = useState<number[]>([3, 7]);
  const [next, setNext] = useState(12);
  const [log, setLog] = useState("Push adds to the top of the stack; enqueue adds to the back of the queue.");
  const val = () => { const v = next; setNext((n) => (n * 7 + 5) % 50 + 1); return v; };

  const body = (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
      <div>
        <p className="mb-2 text-sm font-medium">Stack <span className="text-xs font-normal text-subtle">(LIFO)</span></p>
        <div className="flex h-48 flex-col-reverse items-center gap-1 rounded-lg border border-dashed border-border p-2" role="list" aria-label={`Stack, bottom to top: ${stack.join(", ") || "empty"}`}>
          {stack.map((v, i) => (
            <div key={`${i}-${v}`} role="listitem" className={cx("pop-in grid h-8 w-24 place-items-center rounded-md font-mono text-sm", i === stack.length - 1 ? "bg-accent text-accent-fg" : "bg-surface-3")}>
              {v}{i === stack.length - 1 && <span className="ml-1.5 text-[0.6rem] opacity-80">top</span>}
            </div>
          ))}
          {!stack.length && <span className="my-auto text-xs text-subtle">empty</span>}
        </div>
        <div className="mt-2 flex gap-2">
          <Button className="h-8 flex-1 text-xs" disabled={stack.length >= 5} onClick={() => { const v = val(); setStack((s) => [...s, v]); setLog(`push(${v}): placed on top.`); recordLabUse("ds:stack"); }}>push</Button>
          <Button className="h-8 flex-1 text-xs" onClick={() => { if (!stack.length) { setLog("pop() on an empty stack: an error (stack underflow)."); return; } setLog(`pop() → ${stack.at(-1)}: the most recent item leaves first.`); setStack((s) => s.slice(0, -1)); recordLabUse("ds:stack"); }}>pop</Button>
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Queue <span className="text-xs font-normal text-subtle">(FIFO)</span></p>
        <div className="flex h-48 items-center gap-1 overflow-x-auto rounded-lg border border-dashed border-border p-2" role="list" aria-label={`Queue, front to back: ${queue.join(", ") || "empty"}`}>
          {queue.map((v, i) => (
            <div key={`${i}-${v}`} role="listitem" className={cx("pop-in flex h-10 w-12 shrink-0 flex-col items-center justify-center rounded-md font-mono text-sm", i === 0 ? "bg-secondary text-bg" : "bg-surface-3")}>
              {v}<span className="text-[0.55rem] opacity-80">{i === 0 ? "front" : i === queue.length - 1 ? "back" : ""}</span>
            </div>
          ))}
          {!queue.length && <span className="mx-auto text-xs text-subtle">empty</span>}
        </div>
        <div className="mt-2 flex gap-2">
          <Button className="h-8 flex-1 text-xs" disabled={queue.length >= 6} onClick={() => { const v = val(); setQueue((q) => [...q, v]); setLog(`enqueue(${v}): joins the back.`); recordLabUse("ds:queue"); }}>enqueue</Button>
          <Button className="h-8 flex-1 text-xs" onClick={() => { if (!queue.length) { setLog("dequeue() on an empty queue: nothing to remove."); return; } setLog(`dequeue() → ${queue[0]}: the oldest item leaves first.`); setQueue((q) => q.slice(1)); recordLabUse("ds:queue"); }}>dequeue</Button>
        </div>
      </div>
      <p className="text-sm sm:col-span-2" aria-live="polite">{log}</p>
    </div>
  );
  return bare ? body : <WidgetFrame title="Stack and queue" caption={caption}>{body}</WidgetFrame>;
}
