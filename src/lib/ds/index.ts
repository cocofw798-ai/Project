/**
 * Immutable, pure data-structure models used by the labs and widgets. Every
 * operation returns a new structure plus a human-readable trace, so the UI
 * can explain what happened and tests can check the real behaviour.
 */

/* ---------------- Binary search tree ---------------- */

export type BstNode = { v: number; l: BstNode | null; r: BstNode | null };

export function bstInsert(root: BstNode | null, v: number): { root: BstNode; path: number[]; inserted: boolean } {
  const path: number[] = [];
  const go = (n: BstNode | null): BstNode => {
    if (!n) return { v, l: null, r: null };
    path.push(n.v);
    if (v < n.v) return { ...n, l: go(n.l) };
    if (v > n.v) return { ...n, r: go(n.r) };
    return n;
  };
  const before = bstSize(root);
  const next = go(root);
  return { root: next, path, inserted: bstSize(next) > before };
}

export function bstSearch(root: BstNode | null, v: number): { path: number[]; found: boolean } {
  const path: number[] = [];
  let n = root;
  while (n) {
    path.push(n.v);
    if (v === n.v) return { path, found: true };
    n = v < n.v ? n.l : n.r;
  }
  return { path, found: false };
}

/** Delete using the in-order successor for nodes with two children. */
export function bstDelete(root: BstNode | null, v: number): BstNode | null {
  if (!root) return null;
  if (v < root.v) return { ...root, l: bstDelete(root.l, v) };
  if (v > root.v) return { ...root, r: bstDelete(root.r, v) };
  if (!root.l) return root.r;
  if (!root.r) return root.l;
  let s = root.r;
  while (s.l) s = s.l;
  return { v: s.v, l: root.l, r: bstDelete(root.r, s.v) };
}

export function bstHeight(n: BstNode | null): number { return n ? 1 + Math.max(bstHeight(n.l), bstHeight(n.r)) : 0; }
export function bstSize(n: BstNode | null): number { return n ? 1 + bstSize(n.l) + bstSize(n.r) : 0; }
export function bstInorder(n: BstNode | null, out: number[] = []): number[] { if (n) { bstInorder(n.l, out); out.push(n.v); bstInorder(n.r, out); } return out; }
export function bstPreorder(n: BstNode | null, out: number[] = []): number[] { if (n) { out.push(n.v); bstPreorder(n.l, out); bstPreorder(n.r, out); } return out; }
export function bstPostorder(n: BstNode | null, out: number[] = []): number[] { if (n) { bstPostorder(n.l, out); bstPostorder(n.r, out); out.push(n.v); } return out; }

/** Layout for drawing: x by in-order rank, y by depth. */
export function bstLayout(root: BstNode | null): { v: number; x: number; y: number; parent?: { x: number; y: number } }[] {
  const out: { v: number; x: number; y: number; parent?: { x: number; y: number } }[] = [];
  let rank = 0;
  const walk = (n: BstNode | null, depth: number, parent?: { x: number; y: number }) => {
    if (!n) return;
    const self = { v: n.v, x: 0, y: depth, parent };
    walk(n.l, depth + 1, self);
    self.x = rank++;
    out.push(self);
    walk(n.r, depth + 1, self);
  };
  walk(root, 0);
  return out;
}

/* ---------------- Binary min-heap ---------------- */

export type HeapStep = { heap: number[]; highlight: number[]; note: string };

export function heapPush(heap: number[], v: number): HeapStep[] {
  const h = [...heap, v];
  const steps: HeapStep[] = [{ heap: [...h], highlight: [h.length - 1], note: `Append ${v} at the next free position (index ${h.length - 1}).` }];
  let i = h.length - 1;
  while (i > 0) {
    const p = Math.floor((i - 1) / 2);
    if (h[p] <= h[i]) { steps.push({ heap: [...h], highlight: [i, p], note: `Parent ${h[p]} ≤ ${h[i]}: heap property holds.` }); break; }
    [h[p], h[i]] = [h[i], h[p]];
    steps.push({ heap: [...h], highlight: [p, i], note: `Sift up: swap ${h[p]} with its parent.` });
    i = p;
  }
  return steps;
}

export function heapPop(heap: number[]): { value: number | null; steps: HeapStep[] } {
  if (!heap.length) return { value: null, steps: [] };
  const h = [...heap];
  const top = h[0];
  const last = h.pop()!;
  const steps: HeapStep[] = [];
  if (!h.length) return { value: top, steps: [{ heap: [], highlight: [], note: `Remove ${top}; the heap is now empty.` }] };
  h[0] = last;
  steps.push({ heap: [...h], highlight: [0], note: `Remove the minimum ${top}; move the last element ${last} to the root.` });
  let i = 0;
  for (;;) {
    const l = 2 * i + 1, r = 2 * i + 2;
    let m = i;
    if (l < h.length && h[l] < h[m]) m = l;
    if (r < h.length && h[r] < h[m]) m = r;
    if (m === i) { steps.push({ heap: [...h], highlight: [i], note: "Both children are larger or absent: heap property restored." }); break; }
    [h[m], h[i]] = [h[i], h[m]];
    steps.push({ heap: [...h], highlight: [i, m], note: `Sift down: swap with smaller child ${h[i]}.` });
    i = m;
  }
  return { value: top, steps };
}

export function isMinHeap(h: number[]): boolean {
  return h.every((v, i) => i === 0 || h[Math.floor((i - 1) / 2)] <= v);
}

/* ---------------- Hash table (separate chaining) ---------------- */

/** A simple, explainable string hash: polynomial rolling hash mod bucket count. */
export function hashString(key: string, buckets: number): number {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % buckets;
  return h;
}

export type HashTable = { buckets: [string, string][][] };
export function hashNew(n = 7): HashTable { return { buckets: Array.from({ length: n }, () => []) }; }

export function hashSet(t: HashTable, key: string, value: string): { table: HashTable; bucket: number; replaced: boolean; collision: boolean } {
  const b = hashString(key, t.buckets.length);
  const buckets = t.buckets.map((x) => [...x]);
  const idx = buckets[b].findIndex(([k]) => k === key);
  const collision = idx === -1 && buckets[b].length > 0;
  if (idx >= 0) buckets[b][idx] = [key, value]; else buckets[b].push([key, value]);
  return { table: { buckets }, bucket: b, replaced: idx >= 0, collision };
}

export function hashGet(t: HashTable, key: string): { bucket: number; value: string | undefined; probes: number } {
  const b = hashString(key, t.buckets.length);
  const chain = t.buckets[b];
  for (let i = 0; i < chain.length; i++) if (chain[i][0] === key) return { bucket: b, value: chain[i][1], probes: i + 1 };
  return { bucket: b, value: undefined, probes: chain.length };
}

export function hashDelete(t: HashTable, key: string): HashTable {
  const b = hashString(key, t.buckets.length);
  return { buckets: t.buckets.map((x, i) => (i === b ? x.filter(([k]) => k !== key) : x)) };
}

export function loadFactor(t: HashTable) { return t.buckets.reduce((a, b) => a + b.length, 0) / t.buckets.length; }

/* ---------------- Singly linked list ---------------- */

export type ListOp = { list: number[]; visited: number[]; note: string };

export function listInsertAt(list: number[], index: number, v: number): ListOp {
  const i = Math.max(0, Math.min(index, list.length));
  const next = [...list.slice(0, i), v, ...list.slice(i)];
  const visited = Array.from({ length: i }, (_, k) => k);
  return { list: next, visited, note: i === 0 ? `Insert ${v} at the head: O(1), no traversal.` : `Walk ${i} node${i === 1 ? "" : "s"} to reach position ${i}, then relink: O(n) to find, O(1) to link.` };
}

export function listRemoveAt(list: number[], index: number): ListOp {
  if (index < 0 || index >= list.length) return { list, visited: [], note: "No node at that position." };
  const visited = Array.from({ length: index }, (_, k) => k);
  return { list: list.filter((_, k) => k !== index), visited, note: index === 0 ? "Remove the head: O(1)." : `Walk to node ${index - 1} and bypass node ${index}.` };
}

export function listFind(list: number[], v: number): ListOp {
  const i = list.indexOf(v);
  const visited = Array.from({ length: i === -1 ? list.length : i + 1 }, (_, k) => k);
  return { list, visited, note: i === -1 ? `${v} not found after visiting all ${list.length} nodes.` : `Found ${v} at position ${i} after visiting ${i + 1} node${i ? "s" : ""}.` };
}
