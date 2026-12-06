import { describe, expect, it } from "vitest";
import { SAMPLE_GRAPH, SORTS, randomArray, traceBinarySearch, traceLinearSearch, traceSort, traceTraversal } from "@/lib/algo";
import { bstDelete, bstHeight, bstInorder, bstInsert, bstSearch, hashGet, hashNew, hashSet, heapPop, heapPush, isMinHeap, listFind, listInsertAt, type BstNode } from "@/lib/ds";

describe("sorting tracers", () => {
  const inputs = [[5, 2, 9, 1, 5, 6], [1, 2, 3, 4], [4, 3, 2, 1], [7], [], randomArray(15, 50, 42)];
  for (const { id } of SORTS) {
    it(`${id} sorts correctly`, () => {
      for (const input of inputs) {
        const frames = traceSort(id, input);
        expect(frames.at(-1)!.array).toEqual([...input].sort((a, b) => a - b));
        expect(frames.at(-1)!.sorted.length).toBe(input.length);
      }
    });
  }
  it("insertion sort is linear on sorted input, bubble stops early", () => {
    expect(traceSort("insertion", [1, 2, 3, 4, 5, 6]).at(-1)!.comparisons).toBe(5);
    expect(traceSort("bubble", [1, 2, 3, 4, 5, 6]).at(-1)!.comparisons).toBe(5);
    expect(traceSort("selection", [1, 2, 3, 4, 5, 6]).at(-1)!.comparisons).toBe(15);
  });
});

describe("search tracers", () => {
  const a = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91];
  it("binary search finds and misses with log comparisons", () => {
    const f = traceBinarySearch(a, 23);
    expect(f.at(-1)!.found).toBe(5);
    expect(f.at(-1)!.comparisons).toBeLessThanOrEqual(4);
    expect(traceBinarySearch(a, 7).at(-1)!.found).toBeUndefined();
  });
  it("linear search counts every comparison", () => {
    expect(traceLinearSearch(a, 91).at(-1)!.comparisons).toBe(10);
  });
});

describe("graph traversal", () => {
  it("BFS and DFS visit every node in the documented order", () => {
    expect(traceTraversal(SAMPLE_GRAPH, "A", "bfs").at(-1)!.order).toEqual(["A", "B", "C", "G", "D", "E", "F"]);
    expect(traceTraversal(SAMPLE_GRAPH, "A", "dfs").at(-1)!.order).toEqual(["A", "B", "D", "C", "E", "F", "G"]);
  });
});

describe("data structures", () => {
  it("BST insert/search/delete keep ordering", () => {
    let root: BstNode | null = null;
    for (const v of [50, 30, 70, 20, 40, 60, 80]) root = bstInsert(root, v).root;
    expect(bstInorder(root)).toEqual([20, 30, 40, 50, 60, 70, 80]);
    expect(bstHeight(root)).toBe(3);
    expect(bstSearch(root, 60)).toEqual({ path: [50, 70, 60], found: true });
    expect(bstInsert(root, 40).inserted).toBe(false);
    root = bstDelete(root, 50);
    expect(bstInorder(root)).toEqual([20, 30, 40, 60, 70, 80]);
    expect(root!.v).toBe(60);
  });
  it("degenerate BST from sorted inserts has height n", () => {
    let root: BstNode | null = null;
    for (const v of [10, 20, 30, 40, 50]) root = bstInsert(root, v).root;
    expect(bstHeight(root)).toBe(5);
  });
  it("heap push/pop maintain the heap property and return minima in order", () => {
    let h: number[] = [];
    for (const v of [5, 3, 8, 1, 9, 2]) { h = heapPush(h, v).at(-1)!.heap; expect(isMinHeap(h)).toBe(true); }
    const out: number[] = [];
    while (h.length) { const r = heapPop(h); out.push(r.value!); h = r.steps.at(-1)!.heap; expect(isMinHeap(h)).toBe(true); }
    expect(out).toEqual([1, 2, 3, 5, 8, 9]);
  });
  it("hash table stores, replaces and finds", () => {
    let t = hashNew(5);
    t = hashSet(t, "ada", "1").table;
    const r = hashSet(t, "ada", "2");
    expect(r.replaced).toBe(true);
    t = r.table;
    expect(hashGet(t, "ada").value).toBe("2");
    expect(hashGet(t, "bob").value).toBeUndefined();
  });
  it("linked list traversal counts", () => {
    expect(listInsertAt([1, 2, 3], 0, 9).list).toEqual([9, 1, 2, 3]);
    expect(listFind([4, 5, 6], 6).visited).toEqual([0, 1, 2]);
  });
});
