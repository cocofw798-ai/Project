/**
 * Algorithm tracers. Each function runs the real algorithm on a copy of the
 * input and records a frame at every meaningful step, so visualisations replay
 * exactly what the algorithm did (comparison counts are genuine, not estimated).
 */

export type SortFrame = {
  array: number[];
  /** Indices being compared in this step. */
  compare?: [number, number];
  /** Indices written/swapped in this step. */
  write?: number[];
  /** Indices known to be in final position. */
  sorted: number[];
  /** Highlighted active range [lo, hi] (merge/quick). */
  range?: [number, number];
  pivot?: number;
  note: string;
  comparisons: number;
  writes: number;
};

export type SortAlgorithm = "bubble" | "selection" | "insertion" | "merge" | "quick";
export const SORTS: { id: SortAlgorithm; name: string; complexity: string; stable: boolean }[] = [
  { id: "bubble", name: "Bubble sort", complexity: "O(n²)", stable: true },
  { id: "selection", name: "Selection sort", complexity: "O(n²)", stable: false },
  { id: "insertion", name: "Insertion sort", complexity: "O(n²), O(n) if nearly sorted", stable: true },
  { id: "merge", name: "Merge sort", complexity: "O(n log n)", stable: true },
  { id: "quick", name: "Quicksort (Lomuto)", complexity: "O(n log n) average, O(n²) worst", stable: false },
];

function recorder(input: number[]) {
  const a = [...input];
  const frames: SortFrame[] = [];
  const sorted = new Set<number>();
  let comparisons = 0;
  let writes = 0;
  const push = (f: Omit<SortFrame, "array" | "sorted" | "comparisons" | "writes">) =>
    frames.push({ ...f, array: [...a], sorted: [...sorted], comparisons, writes });
  return {
    a, frames, sorted, push,
    less(i: number, j: number, x = a[i], y = a[j]) { comparisons++; return x < y; },
    cmp() { comparisons++; },
    write() { writes++; },
  };
}

export function traceSort(algo: SortAlgorithm, input: number[]): SortFrame[] {
  const r = recorder(input);
  const { a, push, sorted } = r;
  const n = a.length;
  push({ note: n ? "Starting array." : "The array is empty, so it is already sorted." });
  if (n < 2) { for (let k = 0; k < n; k++) sorted.add(k); push({ note: "Nothing to sort." }); return r.frames; }

  if (algo === "bubble") {
    for (let end = n - 1; end > 0; end--) {
      let swapped = false;
      for (let i = 0; i < end; i++) {
        const gt = r.less(i + 1, i);
        push({ compare: [i, i + 1], note: `Compare ${a[i]} and ${a[i + 1]}.` });
        if (gt) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; r.write(); r.write(); swapped = true; push({ write: [i, i + 1], note: `Swap: ${a[i + 1]} moves right.` }); }
      }
      sorted.add(end);
      if (!swapped) { for (let k = 0; k < end; k++) sorted.add(k); push({ note: "No swaps in this pass, so the array is sorted." }); break; }
    }
    sorted.add(0);
  } else if (algo === "selection") {
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        const lt = r.less(j, min);
        push({ compare: [min, j], note: `Is ${a[j]} smaller than the current minimum ${a[min]}?` });
        if (lt) min = j;
      }
      if (min !== i) { [a[i], a[min]] = [a[min], a[i]]; r.write(); r.write(); }
      sorted.add(i);
      push({ write: min !== i ? [i, min] : [i], note: `Place the minimum ${a[i]} at position ${i}.` });
    }
    sorted.add(n - 1);
  } else if (algo === "insertion") {
    sorted.add(0);
    for (let i = 1; i < n; i++) {
      const key = a[i];
      let j = i - 1;
      push({ write: [i], note: `Insert ${key} into the sorted prefix.` });
      while (j >= 0) {
        const gt = r.less(0, 0, key, a[j]);
        push({ compare: [j, j + 1], note: `Is ${key} smaller than ${a[j]}?` });
        if (!gt) break;
        a[j + 1] = a[j]; r.write();
        j--;
        push({ write: [j + 1, j + 2], note: "Shift the larger value right." });
      }
      a[j + 1] = key; r.write();
      for (let k = 0; k <= i; k++) sorted.add(k);
      push({ write: [j + 1], note: `${key} is now in place within the prefix.` });
    }
    // prefix-sorted is not "final" in the strict sense until the end; mark all at the end.
  } else if (algo === "merge") {
    const merge = (lo: number, mid: number, hi: number) => {
      const left = a.slice(lo, mid + 1), right = a.slice(mid + 1, hi + 1);
      let i = 0, j = 0, k = lo;
      while (i < left.length && j < right.length) {
        const takeRight = r.less(0, 0, right[j], left[i]);
        push({ range: [lo, hi], compare: [lo + i, mid + 1 + j], note: `Merge: compare ${left[i]} and ${right[j]}.` });
        a[k] = takeRight ? right[j++] : left[i++]; r.write();
        push({ range: [lo, hi], write: [k], note: `Write ${a[k]} to position ${k}.` });
        k++;
      }
      while (i < left.length) { a[k] = left[i++]; r.write(); push({ range: [lo, hi], write: [k], note: `Copy remaining ${a[k]}.` }); k++; }
      while (j < right.length) { a[k] = right[j++]; r.write(); push({ range: [lo, hi], write: [k], note: `Copy remaining ${a[k]}.` }); k++; }
    };
    const sort = (lo: number, hi: number) => {
      if (lo >= hi) return;
      const mid = Math.floor((lo + hi) / 2);
      push({ range: [lo, hi], note: `Split [${lo}..${hi}] into [${lo}..${mid}] and [${mid + 1}..${hi}].` });
      sort(lo, mid); sort(mid + 1, hi); merge(lo, mid, hi);
    };
    sort(0, n - 1);
  } else if (algo === "quick") {
    const part = (lo: number, hi: number) => {
      const pivot = a[hi];
      let i = lo;
      push({ range: [lo, hi], pivot: hi, note: `Partition [${lo}..${hi}] around pivot ${pivot}.` });
      for (let j = lo; j < hi; j++) {
        const lt = r.less(0, 0, a[j], pivot);
        push({ range: [lo, hi], pivot: hi, compare: [j, hi], note: `Is ${a[j]} < ${pivot}?` });
        if (lt) {
          if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; r.write(); r.write(); push({ range: [lo, hi], pivot: hi, write: [i, j], note: `Move ${a[i]} into the “smaller” region.` }); }
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]]; r.write(); r.write();
      sorted.add(i);
      push({ range: [lo, hi], write: [i, hi], note: `Pivot ${a[i]} lands in its final position ${i}.` });
      return i;
    };
    const sort = (lo: number, hi: number) => {
      if (lo > hi) return;
      if (lo === hi) { sorted.add(lo); return; }
      const p = part(lo, hi);
      sort(lo, p - 1); sort(p + 1, hi);
    };
    sort(0, n - 1);
  }
  for (let k = 0; k < n; k++) sorted.add(k);
  push({ note: `Sorted with ${countComparisons(r.frames)} comparisons.` });
  return r.frames;
}

function countComparisons(frames: SortFrame[]) { return frames.length ? frames[frames.length - 1].comparisons : 0; }

/* ---------------- Searching ---------------- */

export type SearchFrame = { lo: number; hi: number; mid?: number; found?: number; note: string; comparisons: number };

export function traceBinarySearch(sortedArr: number[], target: number): SearchFrame[] {
  const frames: SearchFrame[] = [];
  let lo = 0, hi = sortedArr.length - 1, c = 0;
  frames.push({ lo, hi, note: `Search for ${target}. The whole array is the candidate range.`, comparisons: 0 });
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    c++;
    if (sortedArr[mid] === target) { frames.push({ lo, hi, mid, found: mid, note: `a[${mid}] = ${target}. Found after ${c} comparison${c === 1 ? "" : "s"}.`, comparisons: c }); return frames; }
    if (sortedArr[mid] < target) { frames.push({ lo, hi, mid, note: `a[${mid}] = ${sortedArr[mid]} < ${target}, so discard the left half.`, comparisons: c }); lo = mid + 1; }
    else { frames.push({ lo, hi, mid, note: `a[${mid}] = ${sortedArr[mid]} > ${target}, so discard the right half.`, comparisons: c }); hi = mid - 1; }
  }
  frames.push({ lo, hi, note: `The range is empty: ${target} is not in the array (${c} comparisons).`, comparisons: c });
  return frames;
}

export function traceLinearSearch(arr: number[], target: number): SearchFrame[] {
  const frames: SearchFrame[] = [{ lo: 0, hi: arr.length - 1, note: `Search for ${target} from the left.`, comparisons: 0 }];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) { frames.push({ lo: i, hi: arr.length - 1, mid: i, found: i, note: `a[${i}] = ${target}. Found after ${i + 1} comparisons.`, comparisons: i + 1 }); return frames; }
    frames.push({ lo: i, hi: arr.length - 1, mid: i, note: `a[${i}] = ${arr[i]} ≠ ${target}.`, comparisons: i + 1 });
  }
  frames.push({ lo: arr.length, hi: arr.length - 1, note: `Not found after ${arr.length} comparisons.`, comparisons: arr.length });
  return frames;
}

/* ---------------- Graph traversal ---------------- */

export type Graph = { nodes: { id: string; x: number; y: number }[]; edges: [string, string][] };

export const SAMPLE_GRAPH: Graph = {
  nodes: [
    { id: "A", x: 60, y: 50 }, { id: "B", x: 180, y: 30 }, { id: "C", x: 170, y: 130 }, { id: "D", x: 300, y: 60 },
    { id: "E", x: 290, y: 170 }, { id: "F", x: 420, y: 110 }, { id: "G", x: 60, y: 170 },
  ],
  edges: [["A", "B"], ["A", "C"], ["A", "G"], ["B", "D"], ["C", "D"], ["C", "E"], ["D", "F"], ["E", "F"], ["G", "C"]],
};

export function adjacency(g: Graph): Record<string, string[]> {
  const adj: Record<string, string[]> = Object.fromEntries(g.nodes.map((n) => [n.id, []]));
  for (const [u, v] of g.edges) { adj[u].push(v); adj[v].push(u); }
  for (const k in adj) adj[k].sort();
  return adj;
}

export type TraversalFrame = { current: string | null; visited: string[]; frontier: string[]; order: string[]; note: string };

/** BFS uses a queue, DFS an explicit stack; neighbours are visited in alphabetical order. */
export function traceTraversal(g: Graph, start: string, kind: "bfs" | "dfs"): TraversalFrame[] {
  const adj = adjacency(g);
  const frames: TraversalFrame[] = [];
  const visited = new Set<string>();
  const order: string[] = [];
  const frontier: string[] = [start];
  const name = kind === "bfs" ? "queue" : "stack";
  frames.push({ current: null, visited: [], frontier: [...frontier], order: [], note: `Put ${start} in the ${name}.` });
  while (frontier.length) {
    const u = kind === "bfs" ? frontier.shift()! : frontier.pop()!;
    if (visited.has(u)) { frames.push({ current: u, visited: [...visited], frontier: [...frontier], order: [...order], note: `${u} was already visited; skip it.` }); continue; }
    visited.add(u); order.push(u);
    const next = (kind === "bfs" ? adj[u] : [...adj[u]].reverse()).filter((v) => !visited.has(v));
    frontier.push(...next);
    frames.push({ current: u, visited: [...visited], frontier: [...frontier], order: [...order], note: `Visit ${u}. ${next.length ? `Add ${next.join(", ")} to the ${name}.` : "No unvisited neighbours."}` });
  }
  frames.push({ current: null, visited: [...visited], frontier: [], order: [...order], note: `Done. Visit order: ${order.join(" → ")}.` });
  return frames;
}

export function randomArray(n: number, max = 99, seed = Date.now()): number[] {
  let s = seed % 2147483647 || 1;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: n }, () => 1 + Math.floor(rnd() * max));
}
