import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** More data structures and algorithms: linked lists, hash tables, heaps, graph search, DP and greedy. */
export const dsaLessons2: Lesson[] = [
  {
    id: "ds-linked-lists", subjectId: "data-structures", moduleId: "linked-lists", version: 1,
    title: "Linked lists", minutes: 35,
    summary: "Nodes and pointers: how linked lists work, what they're fast and slow at compared with arrays, and how to reverse one in place.",
    concepts: ["linked list", "node", "pointer", "head node", "traversal", "array vs linked list"],
    blocks: [
      { type: "text", md: `A **linked list** is a chain of **nodes**. Each node holds a value and a reference (**pointer**) to the next node; the last node points to nothing (\`None\`). The list itself only remembers its first node, the **head**.

\`\`\`
head → [3 | •] → [8 | •] → [5 | None]
\`\`\`

| Operation | Array (Python list) | Singly linked list |
|---|---|---|
| Read the i-th item | $O(1)$ | $O(n)$: walk from the head |
| Insert or delete at the front | $O(n)$: shift everything | $O(1)$: change one pointer |
| Insert after a node you already hold | $O(n)$ | $O(1)$ |
| Memory | one contiguous block | one node per item, plus pointers |

Linked lists shine when you insert and delete in the middle a lot and rarely need random access. They are also the building block of stacks, queues and hash-table buckets.

**Traversal** is the basic loop: start at the head and follow \`next\` until you reach \`None\`.

\`\`\`python
node = head
while node is not None:
    print(node.value)
    node = node.next
\`\`\`` },
      { type: "exercise", exercise: {
        id: "ds-ll-mcq-access", kind: "mcq",
        prompt: "Why does reading the 1000th item take longer in a linked list than in an array?",
        options: ["Linked lists store items in sorted order", "You have to follow 999 pointers from the head to get there", "Linked lists compress their data", "Arrays cache every item in the CPU"], answer: 1,
        hints: ["How does a linked list find any node except the head?"],
        explanation: "An array computes the address of item i directly. A linked list only knows the head, so it walks node by node: O(n).",
      } },
      { type: "exercise", exercise: {
        id: "ds-ll-order-insert", kind: "order",
        prompt: "To insert a new node `n` straight after node `a` (whose next node is `b`), put the steps in a safe order.",
        items: ["Create the new node n", "Set n.next to a.next (so n points to b)", "Set a.next to n"],
        hints: ["If you change a.next first, how will you find b afterwards?"],
        explanation: "Link the new node to the rest of the list first, then link it in. In the other order you lose the reference to b.",
      } },
      { type: "exercise", exercise: {
        id: "ds-ll-code-reverse", kind: "code", language: "python",
        prompt: "Write `reverse(head)` that reverses a singly linked list **in place** and returns the new head. `Node`, `from_list` and `to_list` are provided for testing.",
        starter: `class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def from_list(xs):
    head = None
    for x in reversed(xs):
        head = Node(x, head)
    return head

def to_list(head):
    out = []
    while head is not None:
        out.append(head.value)
        head = head.next
    return out

def reverse(head):
    pass
`,
        tests: [
          { name: "three nodes", expr: "to_list(reverse(from_list([1, 2, 3])))", expected: "[3, 2, 1]" },
          { name: "one node", expr: "to_list(reverse(from_list([7])))", expected: "[7]" },
          { name: "empty", expr: "to_list(reverse(None))", expected: "[]", hidden: true },
          { name: "longer", expr: "to_list(reverse(from_list(list(range(6)))))", expected: "[5, 4, 3, 2, 1, 0]", hidden: true },
        ],
        hints: ["Walk the list once, turning each node's arrow round to point backwards.", "You need three references: the previous node, the current one, and the next one (saved before you change anything).", "When the current node becomes None, the previous node is the new head."],
        solution: `class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def from_list(xs):
    head = None
    for x in reversed(xs):
        head = Node(x, head)
    return head

def to_list(head):
    out = []
    while head is not None:
        out.append(head.value)
        head = head.next
    return out

def reverse(head):
    prev = None
    cur = head
    while cur is not None:
        nxt = cur.next
        cur.next = prev
        prev = cur
        cur = nxt
    return prev
`,
        explanation: "One pass and O(1) extra memory: save `next`, flip the pointer, and move both `prev` and `cur` one step forward.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ds-ll-cp-choose", kind: "mcq",
          prompt: "A music app's play queue constantly inserts and removes songs right next to the song currently playing, but never jumps to \"song number 500\". Which structure suits it best?",
          options: ["An array", "A doubly linked list with a reference to the current node", "A hash table", "A sorted array"], answer: 1,
          hints: ["What is fast in a linked list when you're already holding the right node?"],
          explanation: "Holding the current node makes inserting or removing its neighbours O(1), and the app never needs random access.",
        },
        { id: "ds-ll-cp-predict", kind: "predict", language: "python",
          prompt: "What does this print?",
          code: `class Node:
    def __init__(self, v, nxt=None):
        self.v, self.next = v, nxt

head = Node(1, Node(2, Node(3)))
head.next = head.next.next
n, total = head, 0
while n:
    total += n.v
    n = n.next
print(total)`,
          answer: "4",
          hints: ["Which node does line 5 skip over?", "Add up the values you can still reach from the head."],
          explanation: "Setting `head.next` to the third node unlinks the node holding 2. The remaining values are 1 and 3.",
        },
      ] },
    ],
  },
  {
    id: "ds-hash-tables", subjectId: "data-structures", moduleId: "hash-tables", version: 1,
    title: "Hash tables", minutes: 35,
    summary: "How dictionaries and sets get O(1) average lookups: hash functions, buckets, collisions, load factor and resizing.",
    concepts: ["hash function", "bucket", "collision", "chaining", "open addressing", "load factor", "rehashing"],
    blocks: [
      { type: "text", md: `A **hash table** stores key–value pairs in an array of **buckets**. A **hash function** turns a key into a number, and \`hash(key) % capacity\` picks the bucket. To look a key up, you hash it and go straight to its bucket instead of searching everything.

A good hash function is **deterministic** (the same key always gives the same hash), **fast**, and **spreads keys evenly** across buckets.

### Collisions

Different keys can land in the same bucket: that's a **collision**, and with more possible keys than buckets they're unavoidable.

- **Separate chaining**: each bucket holds a small list of the pairs that hashed there.
- **Open addressing**: on a collision, probe for another free slot (say the next one along).

### Load factor and resizing

The **load factor** is $\\alpha = n / \\text{capacity}$. As it grows, chains get longer and lookups slow down, so the table **resizes**: it allocates a bigger array (often double) and **rehashes** every pair into it. A single resize costs $O(n)$, but it happens rarely enough that inserts are still $O(1)$ on average.

| Operation | Average | Worst case (every key collides) |
|---|---|---|
| Insert, lookup, delete | $O(1)$ | $O(n)$ |

This is why dictionary keys must be immutable: if a key changed after insertion, its hash would change and the table would look in the wrong bucket.` },
      { type: "exercise", exercise: {
        id: "ds-ht-fill-bucket", kind: "fill",
        prompt: "A table has 8 buckets and uses bucket = key % 8 for integer keys.",
        template: "Key 21 goes in bucket ___ and key 13 goes in bucket ___, so they ___ (collide / don't collide).",
        blanks: [["5"], ["5"], ["collide"]],
        hints: ["21 = 2 × 8 + 5.", "Compute 13 % 8 the same way."],
        explanation: "Both leave remainder 5, so they collide and must share bucket 5 (chaining) or one must probe elsewhere.",
      } },
      { type: "exercise", exercise: {
        id: "ds-ht-mcq-load", kind: "mcq",
        prompt: "A chained hash table holds 600 items in 200 buckets. What is its load factor, and what's a sensible next step?",
        options: ["0.33, so do nothing", "3, so resize to more buckets and rehash", "600, so delete items", "3, so switch to a linked list"], answer: 1,
        hints: ["Load factor = items / buckets.", "Long chains make lookups slow."],
        explanation: "α = 600 / 200 = 3: about three items per chain. Tables usually resize long before this (Python's dict keeps α below about 2/3).",
      } },
      { type: "exercise", exercise: {
        id: "ds-ht-multi-good", kind: "multi",
        prompt: "Which are properties of a good hash function for a hash table?",
        options: ["Equal keys always produce equal hashes", "It spreads typical keys evenly across buckets", "It's fast to compute", "It never produces collisions"], answers: [0, 1, 2],
        hints: ["Is avoiding every collision possible when there are more keys than buckets?"],
        explanation: "Determinism, an even spread and speed matter. A perfect, collision-free hash is impossible in general, which is why tables handle collisions.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ds-ht-cp-worst", kind: "mcq",
          prompt: "An attacker sends thousands of keys that all hash to the same bucket. What happens to lookups in a chained hash table?",
          options: ["Still O(1)", "They degrade to O(n), because every lookup scans one long chain", "The table rejects the keys", "They become O(log n)"], answer: 1,
          hints: ["Where do all the keys end up?"],
          explanation: "All keys share one chain, so a lookup is a linear scan. This \"hash flooding\" attack is why languages randomise their string hashes.",
        },
        { id: "ds-ht-cp-match", kind: "match",
          prompt: "Match each term to its meaning.",
          pairs: [["Collision", "Two keys map to the same bucket"], ["Chaining", "Each bucket keeps a list of its pairs"], ["Open addressing", "Probe for another free slot in the array"], ["Rehashing", "Moving every pair into a bigger array"]],
          hints: ["Two collision strategies, one problem, one remedy for crowding."],
          explanation: "Collisions are handled by chaining or open addressing; rehashing into a bigger array keeps the load factor low.",
        },
      ] },
    ],
  },
  {
    id: "ds-heaps", subjectId: "data-structures", moduleId: "heaps-and-priority-queues", version: 1,
    title: "Heaps and priority queues", minutes: 35,
    summary: "Always get the smallest (or most urgent) item fast: the heap property, storing a tree in an array, and O(log n) push and pop.",
    concepts: ["priority queue", "binary heap", "heap property", "sift up", "sift down", "heapq"],
    blocks: [
      { type: "text", md: `A **priority queue** hands back the most urgent item first, not the oldest. Typical uses are task schedulers, event simulations and Dijkstra's shortest-path algorithm.

The usual implementation is a **binary heap**: a complete binary tree (every level full except possibly the last, which fills from the left) that satisfies the **heap property**. In a **min-heap**, every parent is ≤ its children, so the minimum is always at the root.

### A tree stored in an array

Because the tree is complete, it packs into an array with no gaps. For the node at index $i$:

- its children are at $2i + 1$ and $2i + 2$
- its parent is at $\\lfloor (i - 1) / 2 \\rfloor$

\`[1, 3, 2, 7, 4]\` is a min-heap: 1 ≤ 3 and 1 ≤ 2; 3 ≤ 7 and 3 ≤ 4.

### Operations

- **push**: add at the end, then **sift up**, swapping with the parent while smaller. $O(\\log n)$
- **pop**: take the root, move the last item to the root, then **sift down**, swapping with the smaller child while larger. $O(\\log n)$
- **peek** at the minimum: $O(1)$

Python's \`heapq\` module works on plain lists: \`heapq.heappush(h, x)\`, \`heapq.heappop(h)\`.` },
      { type: "exercise", exercise: {
        id: "ds-heap-fill-index", kind: "fill",
        prompt: "In the array form of a binary heap (indexes from 0):",
        template: "The children of index 4 are at ___ and ___, and the parent of index 4 is at ___.",
        blanks: [["9"], ["10"], ["1"]],
        hints: ["Children: 2i + 1 and 2i + 2.", "Parent: ⌊(i − 1) / 2⌋."],
        explanation: "2·4 + 1 = 9 and 2·4 + 2 = 10; ⌊3 / 2⌋ = 1.",
      } },
      { type: "exercise", exercise: {
        id: "ds-heap-mcq-push", kind: "mcq",
        prompt: "Push 0 onto the min-heap [1, 3, 2, 7, 4]. What does the array look like after sifting up?",
        options: ["[0, 1, 2, 7, 4, 3]", "[0, 3, 1, 7, 4, 2]", "[1, 3, 2, 7, 4, 0]", "[0, 1, 3, 2, 7, 4]"], answer: 1,
        hints: ["0 starts at index 5. Its parent is index 2.", "Swap while 0 is smaller than its parent, then check the new parent."],
        explanation: "0 goes to index 5 and swaps with its parent 2 (index 2), then with the root 1 (index 0): [0, 3, 1, 7, 4, 2].",
      } },
      { type: "exercise", exercise: {
        id: "ds-heap-code-check", kind: "code", language: "python",
        prompt: "Write `is_min_heap(a)` that returns `True` if the list `a` satisfies the min-heap property (every parent ≤ its children), else `False`.",
        starter: `def is_min_heap(a):
    pass
`,
        tests: [
          { name: "valid", expr: "is_min_heap([1, 3, 2, 7, 4])", expected: "True" },
          { name: "invalid", expr: "is_min_heap([1, 3, 2, 0])", expected: "False" },
          { name: "empty and single", expr: "[is_min_heap([]), is_min_heap([5])]", expected: "[True, True]", hidden: true },
          { name: "right child", expr: "is_min_heap([2, 3, 1])", expected: "False", hidden: true },
        ],
        hints: ["Check every index that has at least one child.", "For index i, compare a[i] with a[2i+1] and a[2i+2] when those indexes exist.", "Return False as soon as one comparison fails."],
        solution: `def is_min_heap(a):
    n = len(a)
    for i in range(n):
        for c in (2 * i + 1, 2 * i + 2):
            if c < n and a[i] > a[c]:
                return False
    return True
`,
        explanation: "Checking each parent against its children is O(n). Equivalently you could check every child against its parent.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ds-heap-cp-pop", kind: "mcq",
          prompt: "Pop the minimum from the min-heap [1, 3, 2, 7, 4]. What's left after sifting down?",
          options: ["[2, 3, 4, 7]", "[3, 2, 7, 4]", "[2, 3, 7, 4]", "[4, 3, 2, 7]"], answer: 0,
          hints: ["Remove the root and move the last item (4) to the root.", "Swap 4 with its *smaller* child, and repeat while needed."],
          explanation: "4 moves to the root, giving [4, 3, 2, 7]. Its smaller child is 2 (index 2), so swap: [2, 3, 4, 7]. Index 2 has no children, so stop.",
        },
        { id: "ds-heap-cp-complexity", kind: "match",
          prompt: "Match each binary-heap operation to its cost.",
          pairs: [["Peek at the minimum", "O(1)"], ["Push", "O(log n)"], ["Pop the minimum", "O(log n)"], ["Search for an arbitrary value", "O(n)"]],
          hints: ["Sifting walks one path between the root and a leaf.", "Is the heap ordered enough to help find an arbitrary value?"],
          explanation: "The minimum sits at the root. Push and pop walk one root-to-leaf path of height log n. A heap isn't sorted, so finding an arbitrary value means scanning.",
        },
      ] },
    ],
  },
  {
    id: "alg-graph-search", subjectId: "algorithms", moduleId: "graph-algorithms", version: 1,
    title: "Graph search: BFS and DFS", minutes: 40,
    summary: "Explore graphs systematically: adjacency lists, breadth-first search for shortest hops, depth-first search, and the visited set.",
    concepts: ["adjacency list", "breadth-first search", "depth-first search", "visited set", "queue", "shortest path (unweighted)"],
    blocks: [
      { type: "text", md: `Programs usually store a graph as an **adjacency list**: a dictionary from each vertex to the list of its neighbours.

\`\`\`python
graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}
\`\`\`

This takes space proportional to $V + E$, unlike an adjacency matrix, which always takes $V^2$.

### Breadth-first search (BFS)

BFS explores in **rings**: first the start, then everything one edge away, then two, and so on. It uses a **queue**. In an *unweighted* graph, the first time BFS reaches a vertex it has found a **shortest path** to it (fewest edges).

\`\`\`python
from collections import deque
def bfs_order(graph, start):
    seen, order, q = {start}, [], deque([start])
    while q:
        v = q.popleft()
        order.append(v)
        for w in graph[v]:
            if w not in seen:
                seen.add(w)
                q.append(w)
    return order
\`\`\`

### Depth-first search (DFS)

DFS goes as **deep** as it can before backtracking. It uses a **stack** (or recursion). DFS is the basis of cycle detection, topological sorting and maze solving.

Both mark vertices as **visited**; without that, any cycle would trap them in a loop forever. Both run in $O(V + E)$.` },
      { type: "exercise", exercise: {
        id: "alg-gs-mcq-ds", kind: "match",
        prompt: "Match each search to the data structure that drives it.",
        pairs: [["Breadth-first search", "Queue (first in, first out)"], ["Depth-first search", "Stack or recursion (last in, first out)"], ["Remembering where you've been", "A set of visited vertices"]],
        hints: ["Which one explores nearest-first?"],
        explanation: "A queue serves vertices in the order they were discovered (rings outward). A stack goes back to the newest one (deep first).",
      } },
      { type: "exercise", exercise: {
        id: "alg-gs-predict-bfs", kind: "predict", language: "python",
        prompt: "What does this BFS print?",
        code: `from collections import deque
g = {1: [2, 3], 2: [4], 3: [4, 5], 4: [6], 5: [6], 6: []}
seen, q, order = {1}, deque([1]), []
while q:
    v = q.popleft()
    order.append(v)
    for w in g[v]:
        if w not in seen:
            seen.add(w)
            q.append(w)
print(order)`,
        answer: "[1, 2, 3, 4, 5, 6]",
        hints: ["Write the queue down after each step.", "A vertex enters the queue the first time it's seen, and never again."],
        explanation: "Ring 0: 1. Ring 1: 2, 3. Ring 2: 4 (from 2), 5 (from 3; 4 already seen). Ring 3: 6.",
      } },
      { type: "exercise", exercise: {
        id: "alg-gs-code-dist", kind: "code", language: "python",
        prompt: "Write `bfs_distance(graph, start, goal)` returning the number of edges on a shortest path from `start` to `goal` in an unweighted directed graph given as an adjacency list, or `-1` if `goal` is unreachable.",
        starter: `from collections import deque

def bfs_distance(graph, start, goal):
    pass
`,
        tests: [
          { name: "two hops", expr: "bfs_distance({'A': ['B', 'C'], 'B': ['D'], 'C': ['D'], 'D': []}, 'A', 'D')", expected: "2" },
          { name: "same vertex", expr: "bfs_distance({'A': []}, 'A', 'A')", expected: "0" },
          { name: "unreachable", expr: "bfs_distance({'A': ['B'], 'B': [], 'C': []}, 'A', 'C')", expected: "-1", hidden: true },
          { name: "shortcut", expr: "bfs_distance({1: [2, 5], 2: [3], 3: [4], 4: [], 5: [4]}, 1, 4)", expected: "2", hidden: true },
          { name: "cycle", expr: "bfs_distance({1: [2], 2: [1, 3], 3: []}, 1, 3)", expected: "2", hidden: true },
        ],
        hints: ["Run BFS, but store each vertex's distance instead of just whether it was seen.", "A dictionary works well: the start has distance 0, and a newly discovered neighbour gets the current vertex's distance + 1.", "Return as soon as you take the goal off the queue, or -1 when the queue empties."],
        solution: `from collections import deque

def bfs_distance(graph, start, goal):
    dist = {start: 0}
    q = deque([start])
    while q:
        v = q.popleft()
        if v == goal:
            return dist[v]
        for w in graph.get(v, []):
            if w not in dist:
                dist[w] = dist[v] + 1
                q.append(w)
    return -1
`,
        explanation: "The `dist` dictionary doubles as the visited set. Because BFS explores in rings, the first distance recorded for a vertex is the shortest.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "alg-gs-cp-which", kind: "mcq",
          prompt: "You need the fewest number of flights between two airports (every flight counts the same). Which algorithm fits?",
          options: ["DFS", "BFS", "Binary search", "Sorting the airports"], answer: 1,
          hints: ["\"Fewest\" in an unweighted graph is shortest by number of edges."],
          explanation: "BFS finds shortest paths in unweighted graphs. DFS finds *a* path, not necessarily the shortest. (With prices as weights you'd use Dijkstra's algorithm.)",
        },
        { id: "alg-gs-cp-visited", kind: "mcq",
          prompt: "What goes wrong if you run DFS on a graph containing a cycle without keeping a visited set?",
          options: ["Nothing", "It may loop forever, revisiting the same vertices", "It becomes BFS", "It finds shortest paths"], answer: 1,
          hints: ["Follow the edges around a cycle A → B → A → …"],
          explanation: "Without remembering visited vertices, the search keeps going round the cycle.",
        },
      ] },
    ],
  },
  {
    id: "alg-dp", subjectId: "algorithms", moduleId: "dynamic-programming", version: 1,
    title: "Dynamic programming", minutes: 40,
    summary: "Turn exponential recursion into fast algorithms by solving each subproblem once: memoisation, tabulation and recurrences.",
    concepts: ["dynamic programming", "overlapping subproblems", "optimal substructure", "memoisation", "tabulation", "recurrence"],
    blocks: [
      { type: "text", md: `Naive recursive Fibonacci recomputes the same values again and again: \`fib(5)\` calls \`fib(3)\` twice and \`fib(2)\` three times, and the number of calls grows exponentially. **Dynamic programming (DP)** applies when a problem has

1. **overlapping subproblems**: the same smaller problems recur, and
2. **optimal substructure**: the answer is built from the answers to smaller problems.

Then you solve each subproblem **once** and reuse it.

**Memoisation (top-down):** keep the recursion, but cache results.

\`\`\`python
from functools import cache
@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
\`\`\`

**Tabulation (bottom-up):** fill a table from the smallest cases upwards.

\`\`\`python
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
\`\`\`

Both take $O(n)$ instead of roughly $O(1.6^n)$.

### Designing a DP

1. Define the subproblem in words: "*ways(i)* = the number of ways to reach step *i*".
2. Write the **recurrence**: how *ways(i)* follows from smaller ones.
3. Settle the **base cases**.
4. Pick an evaluation order (or memoise) and read off the answer.` },
      { type: "exercise", exercise: {
        id: "alg-dp-multi-when", kind: "multi",
        prompt: "Which problems are natural fits for dynamic programming?",
        options: ["Counting paths through a grid moving only right or down", "Finding the minimum of an unsorted list", "Fewest coins to make an amount with coins {1, 3, 4}", "Longest common subsequence of two strings"], answers: [0, 2, 3],
        hints: ["Do smaller versions of the problem repeat inside it?", "A single scan has no overlapping subproblems."],
        explanation: "Grid paths, coin change and LCS all reuse answers to smaller subproblems. A minimum is one linear scan.",
      } },
      { type: "exercise", exercise: {
        id: "alg-dp-fill-recur", kind: "fill",
        prompt: "You climb stairs taking 1 or 2 steps at a time. Let ways(n) be the number of distinct ways to reach step n.",
        template: "ways(n) = ways(___) + ways(___), with ways(0) = 1 and ways(1) = 1",
        blanks: [["n - 1", "n-1", "n − 1"], ["n - 2", "n-2", "n − 2"]],
        hints: ["Think about your *last* move onto step n.", "It was either a 1-step or a 2-step."],
        explanation: "Every route to step n ends with a 1-step from n − 1 or a 2-step from n − 2, and those two sets of routes don't overlap.",
      } },
      { type: "exercise", exercise: {
        id: "alg-dp-code-ways", kind: "code", language: "python",
        prompt: "Write `ways(n)` returning the number of ways to climb `n` stairs taking 1 or 2 steps at a time. It must be fast for `n = 80`.",
        starter: `def ways(n):
    pass
`,
        tests: [
          { name: "small", expr: "[ways(1), ways(2), ways(3), ways(4)]", expected: "[1, 2, 3, 5]" },
          { name: "zero", expr: "ways(0)", expected: "1" },
          { name: "big (needs DP)", expr: "ways(80)", expected: "37889062373143906", hidden: true },
        ],
        hints: ["Plain recursion is exponential, far too slow for n = 80.", "Build up from the base cases with a loop, keeping only the last two values.", "ways(0) = ways(1) = 1."],
        solution: `def ways(n):
    a, b = 1, 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b if n > 0 else 1
`,
        explanation: "This is the Fibonacci recurrence shifted by one. Keeping only the last two values gives O(n) time and O(1) memory.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "alg-dp-cp-coins", kind: "mcq",
          prompt: "Coins {1, 3, 4}. Let best(a) be the fewest coins that make amount a, with best(0) = 0. What is best(6)?",
          options: ["3 (4 + 1 + 1)", "2 (3 + 3)", "6", "1"], answer: 1,
          hints: ["best(a) = 1 + min(best(a − c)) over coins c ≤ a.", "Work up from best(1) to best(6)."],
          explanation: "best: 0,1,2,1,1,2 for amounts 0–5; best(6) = 1 + min(best(5), best(3), best(2)) = 1 + 1 = 2. The greedy pick of 4 first gives 3 coins, so greedy fails here.",
        },
        { id: "alg-dp-cp-match", kind: "match",
          prompt: "Match each term to its meaning.",
          pairs: [["Memoisation", "Cache the results of recursive calls"], ["Tabulation", "Fill a table from the base cases upward"], ["Overlapping subproblems", "The same smaller problems recur"], ["Optimal substructure", "An optimal answer is built from optimal sub-answers"]],
          hints: ["Two are techniques; two are conditions for DP to apply."],
          explanation: "Memoisation and tabulation are two ways to implement DP; the other two are what make DP possible.",
        },
      ] },
    ],
  },
  {
    id: "alg-greedy", subjectId: "algorithms", moduleId: "greedy-algorithms", version: 1,
    title: "Greedy algorithms", minutes: 35,
    summary: "Make the best-looking choice at each step, and learn when that's provably right (interval scheduling) and when it isn't (some coin systems).",
    concepts: ["greedy algorithm", "greedy choice property", "interval scheduling", "exchange argument", "counterexample"],
    blocks: [
      { type: "text", md: `A **greedy algorithm** builds a solution step by step, always taking the choice that looks best right now and never reconsidering. Greedy algorithms are simple and fast, but only correct for problems with the **greedy choice property**: some optimal solution starts with the greedy choice.

### Interval scheduling: greedy works

Given meetings with start and end times, choose as many non-overlapping meetings as possible. Sort by **end time**, then take each meeting that starts after the last chosen one ends.

Why it's right (an **exchange argument**): the meeting that ends first leaves the most room for the rest. Take any optimal schedule and swap its first meeting for the earliest-ending one; it's still valid and just as large.

Choosing by *start time* or by *shortest duration* both fail on some inputs. Try to find counterexamples.

### Coin change: greedy sometimes fails

With coins {1, 5, 10, 25}, repeatedly taking the largest coin that fits gives the fewest coins. With {1, 3, 4} and amount 6, greedy takes 4 + 1 + 1 (three coins), but 3 + 3 uses two. Use dynamic programming when greedy can't be proved correct.

**Testing tip:** to check a greedy idea, hunt for a small counterexample, ideally with a brute-force search over tiny inputs.` },
      { type: "exercise", exercise: {
        id: "alg-greedy-mcq-rule", kind: "mcq",
        prompt: "For interval scheduling (maximise the number of non-overlapping meetings), which greedy rule is always optimal?",
        options: ["Earliest start time first", "Shortest meeting first", "Earliest end time first", "Fewest conflicts first"], answer: 2,
        hints: ["Which choice leaves the most time free for the remaining meetings?"],
        explanation: "Earliest end time is provably optimal. Earliest start fails on one long early meeting; shortest-first fails when a short meeting overlaps two compatible ones.",
      } },
      { type: "exercise", exercise: {
        id: "alg-greedy-fill-coins", kind: "fill",
        prompt: "Coins {1, 6, 10}, amount 12.",
        template: "Greedy uses ___ coins, but the best possible is ___ coins.",
        blanks: [["3"], ["2"]],
        hints: ["Greedy takes 10 first. What's left?", "Can you make 12 with two coins?"],
        explanation: "Greedy: 10 + 1 + 1 = 3 coins. Optimal: 6 + 6 = 2 coins.",
      } },
      { type: "exercise", exercise: {
        id: "alg-greedy-code-meet", kind: "code", language: "python",
        prompt: "Write `max_meetings(intervals)` that returns the largest number of non-overlapping meetings. Each interval is `(start, end)`; a meeting may start exactly when the previous one ends.",
        starter: `def max_meetings(intervals):
    pass
`,
        tests: [
          { name: "classic", expr: "max_meetings([(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)])", expected: "3" },
          { name: "touching", expr: "max_meetings([(1, 2), (2, 3), (3, 4)])", expected: "3" },
          { name: "empty", expr: "max_meetings([])", expected: "0", hidden: true },
          { name: "one long trap", expr: "max_meetings([(0, 10), (1, 2), (3, 4), (5, 6)])", expected: "3", hidden: true },
        ],
        hints: ["Sort the meetings by their end time.", "Remember when the last chosen meeting ends; start with minus infinity.", "Take a meeting if its start is at or after that time."],
        solution: `def max_meetings(intervals):
    count = 0
    free_at = float("-inf")
    for start, end in sorted(intervals, key=lambda m: m[1]):
        if start >= free_at:
            count += 1
            free_at = end
    return count
`,
        explanation: "Sorting costs O(n log n) and the scan is O(n). The exchange argument shows the earliest-ending meeting is always a safe choice.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "alg-greedy-cp-counter", kind: "mcq",
          prompt: "Which input shows that \"shortest meeting first\" is NOT optimal for interval scheduling?",
          options: ["(1,3), (4,6), (7,9)", "(0,5), (4,7), (6,11)", "(0,2), (2,4), (4,6)", "(0,10), (1,2)"], answer: 1,
          hints: ["Shortest-first picks (4,7), which has length 3. What does that block?", "How many meetings can you fit by choosing differently?"],
          explanation: "Shortest-first takes (4,7), which overlaps both others, so it ends with 1 meeting. (0,5) and (6,11) don't overlap, giving 2.",
        },
        { id: "alg-greedy-cp-vs", kind: "match",
          prompt: "Match each situation to the better approach.",
          pairs: [["Coins {1, 5, 10, 25}", "Greedy is optimal"], ["Coins {1, 3, 4}", "Dynamic programming"], ["Maximum non-overlapping meetings", "Greedy by earliest end"], ["Fewest edges between two vertices", "Breadth-first search"]],
          hints: ["Has greedy been proved right for each case, or broken?"],
          explanation: "Greedy is proved optimal for standard coins and for interval scheduling; {1, 3, 4} has a counterexample, so use DP; BFS handles shortest unweighted paths.",
        },
      ] },
    ],
  },
];

export const dsaWalkthroughs2: Record<string, Walkthrough> = {
  "ds-ll-mcq-access": { approach: ["Ask how each structure finds item i.", "An array can compute where item i is; a linked list can't."] },
  "ds-ll-order-insert": { approach: ["Draw the nodes and arrows, then change one arrow at a time.", "Never drop your only reference to the rest of the list."], traps: ["Overwriting a.next before saving where it pointed."] },
  "ds-ll-code-reverse": { approach: ["Draw three nodes and turn each arrow round in turn.", "Before you change a node's next, save where it pointed.", "Think about what is the new head when the walk finishes."], traps: ["Losing the rest of the list by changing next before saving it.", "Returning the old head, which is now the tail."], afterwards: "The same three-reference pattern (previous, current, next) appears in many in-place list algorithms." },
  "ds-ll-cp-choose": { approach: ["List the operations the app performs most.", "Pick the structure where those are O(1)."] },
  "ds-ll-cp-predict": { approach: ["Redraw the chain after the reassignment.", "Then walk it, adding values."] },
  "ds-ht-fill-bucket": { approach: ["Divide each key by 8 and keep the remainder."], traps: ["Using the quotient instead of the remainder."] },
  "ds-ht-mcq-load": { approach: ["Compute items divided by buckets.", "Think about what that number means for chain length."] },
  "ds-ht-multi-good": { approach: ["Consider what would break if each property were missing.", "Ask whether a collision-free hash is even possible when there are more keys than buckets."] },
  "ds-ht-cp-worst": { approach: ["Picture where every key lands.", "How long does finding one key in that bucket take?"] },
  "ds-ht-cp-match": { approach: ["Separate the problem (collisions), the two fixes, and the remedy for crowding."] },
  "ds-heap-fill-index": { approach: ["Apply the child and parent formulas with i = 4."], traps: ["Using the 1-based formulas (2i, 2i + 1)."] },
  "ds-heap-mcq-push": { approach: ["Place the new value at the end of the array.", "Compare it with its parent and swap while it's smaller; repeat."], traps: ["Sorting the whole array. A heap only fixes one path."] },
  "ds-heap-code-check": { approach: ["Visit each index that has children.", "Compare the parent with each child that exists.", "One violation is enough to answer False."], traps: ["Going past the end of the list when looking for children.", "Only checking the left child."] },
  "ds-heap-cp-pop": { approach: ["Remove the root, put the last element in its place.", "Swap it with its smaller child while it's bigger than that child."], traps: ["Swapping with the larger child."] },
  "ds-heap-cp-complexity": { approach: ["Where is the minimum kept?", "How long is the path from the root to a leaf?"] },
  "alg-gs-mcq-ds": { approach: ["Which order does each search take vertices out in: oldest first or newest first?"] },
  "alg-gs-predict-bfs": { approach: ["Keep a written queue and a seen set.", "Add neighbours only on first sight."], traps: ["Adding 4 twice."] },
  "alg-gs-code-dist": { approach: ["Start with BFS from the start vertex.", "Record a distance for each vertex the first time you discover it.", "Decide what to return when the goal is found, and when the queue runs out."], traps: ["Marking vertices as visited only when popped, which lets them be queued twice.", "Forgetting the start-equals-goal case."] },
  "alg-gs-cp-which": { approach: ["Every flight costs the same, so this is shortest by number of edges."] },
  "alg-gs-cp-visited": { approach: ["Trace DFS around a two-vertex cycle by hand."] },
  "alg-dp-multi-when": { approach: ["For each problem, try to describe it in terms of smaller versions of itself.", "Check whether those smaller versions would repeat."] },
  "alg-dp-fill-recur": { approach: ["Focus on the last move onto step n."], traps: ["Writing ways(n) = ways(n − 1) + 1."] },
  "alg-dp-code-ways": { approach: ["Write the recurrence and base cases first.", "Compute from small n upward, keeping only what the next step needs."], traps: ["Plain recursion without caching, which times out.", "Off-by-one errors in the loop range: test n = 0, 1, 2."] },
  "alg-dp-cp-coins": { approach: ["Fill in best(0) up to best(6) one at a time.", "At each amount, try every coin that fits."], traps: ["Trusting the greedy choice of 4 first."] },
  "alg-dp-cp-match": { approach: ["Separate the two techniques from the two properties."] },
  "alg-greedy-mcq-rule": { approach: ["For each rule, try to build a small counterexample.", "Which rule leaves the most room afterwards?"] },
  "alg-greedy-fill-coins": { approach: ["Run greedy: largest coin that fits, repeatedly.", "Then search for a better combination by hand."] },
  "alg-greedy-code-meet": { approach: ["Sort by the time each meeting ends.", "Track when you're next free, and take each meeting that fits."], traps: ["Sorting by start time.", "Using > instead of >= for touching meetings."] },
  "alg-greedy-cp-counter": { approach: ["For each option, run shortest-first and compare with the best you can do by hand."] },
  "alg-greedy-cp-vs": { approach: ["Recall where greedy was proved correct and where it was broken in this lesson."] },
};
