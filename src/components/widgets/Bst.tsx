"use client";
import { useState } from "react";
import { recordLabUse } from "@/lib/actions";
import { bstDelete, bstHeight, bstInorder, bstInsert, bstPostorder, bstPreorder, bstSearch, bstSize, type BstNode } from "@/lib/ds";
import { Button } from "@/components/ui";
import { WidgetFrame } from "./player";
import { TreeView } from "./TreeView";

function build(vals: number[]) { let r: BstNode | null = null; for (const v of vals) r = bstInsert(r, v).root; return r; }

export function BstWidget({ caption, bare = false }: { caption?: string; bare?: boolean }) {
  const [root, setRoot] = useState<BstNode | null>(() => build([50, 30, 70, 20, 40, 60]));
  const [value, setValue] = useState("45");
  const [hl, setHl] = useState<number[]>([]);
  const [found, setFound] = useState<number | null>(null);
  const [log, setLog] = useState("Smaller values go left, larger values go right.");
  const v = Number(value);
  const valid = value.trim() !== "" && Number.isInteger(v) && Math.abs(v) < 1000;

  const body = (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input aria-label="Value" value={value} onChange={(e) => setValue(e.target.value)} inputMode="numeric" className="h-8 w-20 rounded-lg border border-border bg-surface-2 px-2 font-mono text-sm" />
        <Button className="h-8 text-xs" disabled={!valid || bstSize(root) >= 15} onClick={() => {
          const r = bstInsert(root, v); setRoot(r.root); setHl(r.path); setFound(r.inserted ? v : null);
          setLog(r.inserted ? `Inserted ${v} after visiting ${r.path.length ? r.path.join(" → ") : "nothing (empty tree)"}.` : `${v} is already in the tree; BSTs here store each value once.`);
          recordLabUse("ds:bst");
        }}>Insert</Button>
        <Button className="h-8 text-xs" disabled={!valid} onClick={() => { const r = bstSearch(root, v); setHl(r.path); setFound(r.found ? v : null); setLog(`${r.found ? "Found" : "Did not find"} ${v} after ${r.path.length} comparison${r.path.length === 1 ? "" : "s"}: ${r.path.join(" → ") || "—"}.`); recordLabUse("ds:bst"); }}>Search</Button>
        <Button className="h-8 text-xs" disabled={!valid} onClick={() => { const had = bstSearch(root, v).found; setRoot(bstDelete(root, v)); setHl([]); setFound(null); setLog(had ? `Deleted ${v}. A node with two children is replaced by its in-order successor.` : `${v} is not in the tree.`); }}>Delete</Button>
        <Button variant="ghost" className="h-8 text-xs" onClick={() => { setRoot(null); setHl([]); setFound(null); setLog("Cleared. Try inserting values in sorted order and watch the height."); }}>Clear</Button>
      </div>
      <TreeView root={root} highlight={hl} found={found} />
      <p className="mt-2 text-sm" aria-live="polite">{log}</p>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted sm:grid-cols-4">
        <div><dt className="inline">Nodes: </dt><dd className="inline font-mono text-fg">{bstSize(root)}</dd></div>
        <div><dt className="inline">Height: </dt><dd className="inline font-mono text-fg">{bstHeight(root)}</dd></div>
        <div className="col-span-2"><dt className="inline">Best possible height: </dt><dd className="inline font-mono text-fg">{bstSize(root) ? Math.ceil(Math.log2(bstSize(root) + 1)) : 0}</dd></div>
      </dl>
      <div className="mt-2 space-y-0.5 font-mono text-xs text-muted">
        <p>in-order:   {bstInorder(root).join(" ") || "—"}</p>
        <p>pre-order:  {bstPreorder(root).join(" ") || "—"}</p>
        <p>post-order: {bstPostorder(root).join(" ") || "—"}</p>
      </div>
    </div>
  );
  return bare ? body : <WidgetFrame title="Binary search tree" caption={caption}>{body}</WidgetFrame>;
}
