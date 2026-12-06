import type { Lesson } from "../types";

export const dsaLessons: Lesson[] = [
  {
    id: "ds-stacks-queues", subjectId: "data-structures", moduleId: "stacks-and-queues", version: 1,
    title: "Stacks and queues", minutes: 30,
    summary: "Last-in-first-out and first-in-first-out: two simple disciplines that appear everywhere from function calls to schedulers.",
    concepts: ["abstract data type", "stack", "LIFO", "queue", "FIFO", "deque", "amortised O(1)"],
    blocks: [
      { type: "text", md: `An **abstract data type** (ADT) is defined by its *operations* and their behaviour, not by how it is stored. Stacks and queues are ADTs that restrict *which* item you may remove next — and that restriction is exactly what makes them useful.

### Stack — last in, first out (LIFO)

- \`push(x)\` puts x on top
- \`pop()\` removes and returns the top item
- \`peek()\` returns the top item without removing it

Think of a stack of plates. The function **call stack** from the previous subject is a stack: the most recent call is the first to return. Undo histories and bracket matching also use stacks.

### Queue — first in, first out (FIFO)

- \`enqueue(x)\` adds x at the back
- \`dequeue()\` removes and returns the front item

Queues model waiting lines: print jobs, network packets, tasks waiting for a CPU, and the frontier in breadth-first search.` },
      { type: "interactive", widget: "stack-queue", caption: "Push, pop, enqueue and dequeue. Watch which end each operation uses." },
      { type: "text", md: `### Implementing them in Python

A Python \`list\` makes a good stack: \`append\` and \`pop()\` work at the end of the list in **amortised $O(1)$** time.

A list is a *poor* queue: \`list.pop(0)\` removes the first element and must shift every remaining element one place left, which is $O(n)$. Use \`collections.deque\`, which supports $O(1)$ \`append\` and \`popleft\`.` },
      { type: "code", language: "python", runnable: true, code: `from collections import deque

stack = []
stack.append(1); stack.append(2); stack.append(3)
print("stack pop:", stack.pop())      # 3 — last in, first out

queue = deque()
queue.append(1); queue.append(2); queue.append(3)
print("queue popleft:", queue.popleft())  # 1 — first in, first out` },
      { type: "exercise", exercise: {
        id: "ds-sq-mcq-sequence", kind: "mcq",
        prompt: "Starting with an empty **stack**: push 1, push 2, push 3, pop, push 4, pop, pop. Which value does the **last** pop return?",
        options: ["1", "2", "3", "4"], answer: 1,
        hints: ["Draw the stack after each operation. The top is the most recently pushed item still present.", "After push 1, 2, 3 and one pop, the stack is [1, 2]. Continue from there."],
        explanation: "[1] → [1,2] → [1,2,3] → pop 3 → [1,2] → push 4 → [1,2,4] → pop 4 → [1,2] → pop **2**.",
      } },
      { type: "exercise", exercise: {
        id: "ds-sq-match", kind: "match",
        prompt: "Match each situation to the structure that models it best.",
        pairs: [["Undo in a text editor", "Stack"], ["Customers waiting at a single till", "Queue"], ["Matching nested brackets", "Stack"], ["Breadth-first search frontier", "Queue"]],
        hints: ["Ask: should the most recent item come out first, or the oldest?"],
        explanation: "Undo and bracket matching need the most recent item first (stack). Waiting lines and BFS process the oldest item first (queue).",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ds-sq-cp-balanced", kind: "code", language: "python",
          prompt: "Write `is_balanced(s)` that returns `True` if every bracket in `s` — `()`, `[]`, `{}` — is closed by the matching bracket in the correct order, and `False` otherwise. Other characters are ignored.",
          starter: `def is_balanced(s):
    pass
`,
          tests: [
            { name: "nested", expr: "is_balanced('([]{})')", expected: "True" },
            { name: "wrong order", expr: "is_balanced('([)]')", expected: "False" },
            { name: "with text", expr: "is_balanced('f(a[i]) { return x; }')", expected: "True", hidden: true },
            { name: "unclosed", expr: "is_balanced('((')", expected: "False", hidden: true },
            { name: "close with empty stack", expr: "is_balanced(')(')", expected: "False", hidden: true },
            { name: "empty", expr: "is_balanced('')", expected: "True", hidden: true },
          ],
          hints: [
            "Which bracket must a closing bracket match: the oldest unmatched opener or the most recent one?",
            "Push every opening bracket. On a closing bracket, the top of the stack must be its partner.",
            "Two failure cases are easy to miss: a closing bracket when the stack is empty, and openers left on the stack at the end.",
          ],
          solution: `def is_balanced(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack
`,
          explanation: "A closing bracket must match the most recently opened unmatched bracket — a LIFO relationship, so a stack is the natural structure. The string is balanced only if the stack is empty at the end.",
        },
        { id: "ds-sq-cp-cost", kind: "mcq",
          prompt: "Why is `list.pop(0)` a poor way to dequeue from a long Python list?",
          options: ["It removes the wrong element", "It must shift all remaining elements, costing O(n)", "Lists cannot hold more than 1000 items", "It is not allowed on lists"], answer: 1,
          hints: ["Lists store elements contiguously. What must happen to the others when the first is removed?"],
          explanation: "Removing index 0 leaves a gap at the front; every other element moves one position left, so the cost grows linearly with the list length. `deque.popleft()` is O(1).",
        },
      ] },
    ],
  },
  {
    id: "ds-bst", subjectId: "data-structures", moduleId: "trees-and-binary-search-trees", version: 1,
    title: "Binary search trees", minutes: 40,
    summary: "The BST invariant, searching and inserting in O(h), in-order traversal, and why balance matters.",
    concepts: ["tree", "node", "root", "leaf", "height", "BST invariant", "in-order traversal", "balanced tree"],
    blocks: [
      { type: "text", md: `A **tree** is a hierarchy of **nodes**. One node is the **root**; every other node has exactly one **parent**. Nodes without children are **leaves**. The **height** of a tree is the number of edges on the longest path from the root down to a leaf.

In a **binary tree** each node has at most two children, *left* and *right*. A **binary search tree** (BST) adds an ordering rule, the **BST invariant**:

> For every node, all values in its **left** subtree are smaller, and all values in its **right** subtree are larger.

That single rule turns the tree into a search structure: at each node you know which half can contain your value, so you discard the other.` },
      { type: "interactive", widget: "bst", caption: "Insert values and search for them. Try inserting 10, 20, 30, 40, 50 in that order and watch the height." },
      { type: "text", md: `### Search and insert

To **search** for x, start at the root: if x equals the node's value you are done; if x is smaller go left, otherwise go right; if you fall off the tree, x is absent. **Insert** follows the same path and attaches a new leaf where the search fell off.

Both visit at most one node per level, so they cost $O(h)$ where $h$ is the height.

- If the tree is **balanced**, $h \\approx \\log_2 n$, so operations are $O(\\log n)$.
- If values arrive **already sorted**, each new value becomes the right child of the previous one. The tree degenerates into a chain with $h = n - 1$, and operations become $O(n)$ — no better than a list.

Self-balancing trees (AVL, red–black) restructure themselves to keep $h = O(\\log n)$.

### In-order traversal

Visiting **left subtree, then the node, then right subtree** recursively is an **in-order traversal**. By the BST invariant it visits values in ascending order.` },
      { type: "code", language: "python", runnable: true, code: `class Node:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None

def inorder(node):
    if node is None:
        return []
    return inorder(node.left) + [node.value] + inorder(node.right)

root = Node(50)
root.left, root.right = Node(30), Node(70)
root.left.left, root.left.right = Node(20), Node(40)
print(inorder(root))   # [20, 30, 40, 50, 70]` },
      { type: "exercise", exercise: {
        id: "ds-bst-order-inorder", kind: "order",
        prompt: "Values 50, 30, 70, 20, 40, 60, 80 are inserted into an empty BST. Put the values in the order an **in-order traversal** visits them.",
        items: ["20", "30", "40", "50", "60", "70", "80"],
        hints: ["In-order visits left subtree, node, right subtree.", "In a valid BST that order is always ascending."],
        explanation: "In-order traversal of any BST lists its values in sorted order: 20, 30, 40, 50, 60, 70, 80.",
      } },
      { type: "exercise", exercise: {
        id: "ds-bst-mcq-height", kind: "mcq",
        prompt: "The values 1, 2, 3, 4, 5, 6, 7 are inserted, in that order, into an empty BST. What is the height of the resulting tree (in edges)?",
        options: ["2", "3", "6", "7"], answer: 2,
        hints: ["Where does 2 go relative to 1? Where does 3 go relative to 2?", "Every new value is larger than everything already present, so it always goes right."],
        explanation: "Each value becomes the right child of the previous one, forming a chain of 7 nodes. A chain of n nodes has n − 1 = 6 edges. A balanced tree of 7 nodes would have height 2.",
      } },
      { type: "exercise", exercise: {
        id: "ds-bst-code-insert", kind: "code", language: "python",
        prompt: "Complete `insert(root, value)` so it inserts `value` into the BST rooted at `root` and **returns the root** (which is a new node if `root` is `None`). Ignore duplicates. `build` and `inorder` are provided.",
        starter: `class Node:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None

def insert(root, value):
    # return the root of the tree after insertion
    pass

# --- provided helpers (do not change) ---
def build(values):
    root = None
    for v in values:
        root = insert(root, v)
    return root

def inorder(node):
    return [] if node is None else inorder(node.left) + [node.value] + inorder(node.right)
`,
        tests: [
          { name: "sorted output", expr: "inorder(build([5, 3, 8, 1, 4]))", expected: "[1, 3, 4, 5, 8]" },
          { name: "root stays first value", expr: "build([5, 3, 8]).value", expected: "5" },
          { name: "smaller goes left", expr: "build([5, 3, 8]).left.value", expected: "3", hidden: true },
          { name: "duplicates ignored", expr: "inorder(build([2, 2, 1, 2]))", expected: "[1, 2]", hidden: true },
          { name: "empty", expr: "inorder(build([]))", expected: "[]", hidden: true },
        ],
        hints: [
          "Base case: inserting into an empty tree creates a new node — return it.",
          "Otherwise compare with root.value and insert into the left or right subtree.",
          "Assign the result back: `root.left = insert(root.left, value)`, then `return root`.",
        ],
        solution: `class Node:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None

def insert(root, value):
    if root is None:
        return Node(value)
    if value < root.value:
        root.left = insert(root.left, value)
    elif value > root.value:
        root.right = insert(root.right, value)
    return root

# --- provided helpers (do not change) ---
def build(values):
    root = None
    for v in values:
        root = insert(root, v)
    return root

def inorder(node):
    return [] if node is None else inorder(node.left) + [node.value] + inorder(node.right)
`,
        explanation: "Recursion follows the search path; the base case creates the new leaf and the assignments on the way back reconnect it to its parent.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ds-bst-cp-contains", kind: "code", language: "python",
          prompt: "Write `contains(root, x)` returning `True` if x is in the BST, using the invariant so that you visit **at most one node per level** (do not traverse the whole tree). A `build` helper and `Node` are provided.",
          starter: `class Node:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None

def _insert(root, v):
    if root is None: return Node(v)
    if v < root.value: root.left = _insert(root.left, v)
    elif v > root.value: root.right = _insert(root.right, v)
    return root

def build(values):
    root = None
    for v in values: root = _insert(root, v)
    return root

def contains(root, x):
    pass
`,
          tests: [
            { name: "present", expr: "contains(build([8, 3, 10, 1, 6]), 6)", expected: "True" },
            { name: "absent", expr: "contains(build([8, 3, 10, 1, 6]), 7)", expected: "False" },
            { name: "empty tree", expr: "contains(None, 1)", expected: "False", hidden: true },
            { name: "root", expr: "contains(build([4]), 4)", expected: "True", hidden: true },
          ],
          hints: [
            "Empty subtree means the value is absent.",
            "If x is smaller than the node's value, it can only be in the left subtree.",
            "Loop: `while node: if x == node.value: return True; node = node.left if x < node.value else node.right`.",
          ],
          solution: `class Node:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None

def _insert(root, v):
    if root is None: return Node(v)
    if v < root.value: root.left = _insert(root.left, v)
    elif v > root.value: root.right = _insert(root.right, v)
    return root

def build(values):
    root = None
    for v in values: root = _insert(root, v)
    return root

def contains(root, x):
    node = root
    while node is not None:
        if x == node.value:
            return True
        node = node.left if x < node.value else node.right
    return False
`,
          explanation: "Each comparison discards one subtree, so the search walks a single root-to-leaf path: O(h).",
        },
        { id: "ds-bst-cp-why", kind: "mcq",
          prompt: "Why can a BST perform worse than O(log n) for search?",
          options: ["Hashing collisions", "Its height can grow to n − 1 when insertions are unbalanced (e.g. sorted input)", "In-order traversal is slow", "Comparisons are O(n)"], answer: 1,
          hints: ["Search cost is proportional to which property of the tree?"],
          explanation: "Search costs O(h). The height is only logarithmic when the tree is balanced; sorted insertions produce a chain of height n − 1.",
        },
      ] },
    ],
  },
  {
    id: "alg-big-o", subjectId: "algorithms", moduleId: "analysing-algorithms", version: 1,
    title: "Big-O notation and growth rates", minutes: 35,
    summary: "Measuring algorithms by how their cost grows with input size, and the formal meaning of O, Ω and Θ.",
    concepts: ["running time", "growth rate", "Big-O", "Big-Omega", "Big-Theta", "worst case"],
    blocks: [
      { type: "text", md: `Timing a program in seconds depends on the machine, the language and the input. Algorithm analysis instead asks: **as the input size $n$ grows, how does the number of basic operations grow?**

Consider summing a list of $n$ numbers: one initialisation, then $n$ additions — roughly $n + 1$ steps. Comparing every pair of elements takes about $n(n-1)/2$ steps. For large $n$ the second grows *much* faster, whatever the hardware.

### Formal definition

We say $f(n) = O(g(n))$ ("$f$ is big-O of $g$") if there exist constants $c > 0$ and $n_0$ such that

$$f(n) \\le c \\cdot g(n) \\quad \\text{for all } n \\ge n_0$$

In words: beyond some input size, $f$ is bounded above by a constant multiple of $g$. Two consequences make Big-O convenient:

- **Constant factors are dropped**: $5n = O(n)$ (choose $c = 5$).
- **Lower-order terms are dropped**: $3n^2 + 100n + 5 = O(n^2)$, since for $n \\ge 1$ it is at most $108 n^2$.

$O$ is an *upper* bound. $\\Omega$ (Omega) is the matching *lower* bound, and $\\Theta$ (Theta) means both: $f = \\Theta(g)$ when $f$ grows *exactly* like $g$ up to constants.` },
      { type: "interactive", widget: "big-o-chart", caption: "Compare how common growth rates scale. Increase n and notice how quickly n² and 2ⁿ leave the others behind." },
      { type: "text", md: `### Reading complexity from code

- A single loop over $n$ items doing constant work per item: $O(n)$.
- Two nested loops each over $n$ items: $O(n^2)$.
- A loop that halves the remaining problem each time: $O(\\log n)$.
- Consecutive phases **add**: $O(n) + O(n^2) = O(n^2)$ — the larger term dominates.
- Nested phases **multiply**: a loop of $n$ iterations, each doing $O(\\log n)$ work, is $O(n \\log n)$.` },
      { type: "code", language: "python", code: `def has_duplicate(items):          # n = len(items)
    for i in range(len(items)):          # n iterations
        for j in range(i + 1, len(items)):   # n-1, n-2, ..., 0 iterations
            if items[i] == items[j]:
                return True
    return False
# total comparisons in the worst case: (n-1) + (n-2) + ... + 0 = n(n-1)/2  →  O(n²)` },
      { type: "exercise", exercise: {
        id: "alg-bo-mcq-poly", kind: "mcq",
        prompt: "What is the tightest Big-O bound for $f(n) = 3n^2 + 100n + 5$?",
        options: ["O(1)", "O(n)", "O(n²)", "O(n³)"], answer: 2,
        feedback: { 3: "O(n³) is a valid upper bound, but not the tightest one." },
        hints: ["Which term dominates as n becomes very large?", "Drop constant factors and lower-order terms."],
        explanation: "The $n^2$ term dominates; constants and lower-order terms are dropped, giving $O(n^2)$. $O(n^3)$ is true but not tight.",
      } },
      { type: "exercise", exercise: {
        id: "alg-bo-fill-double", kind: "fill",
        prompt: "An algorithm runs in Θ(n²) time and takes 2 seconds on an input of size n. Roughly how long on an input of size 2n?",
        template: "About ___ seconds.",
        blanks: [["8", "8.0"]],
        hints: ["Replace n with 2n in n².", "(2n)² = 4n². Multiply the original time by that factor."],
        explanation: "$(2n)^2 = 4n^2$, so doubling the input multiplies the time by about 4: 2 s × 4 = 8 s.",
      } },
      { type: "exercise", exercise: {
        id: "alg-bo-match", kind: "match",
        prompt: "Match each code pattern to its time complexity.",
        pairs: [
          ["A single loop over n items with constant work inside", "O(n)"],
          ["Two nested loops, each over n items", "O(n²)"],
          ["while n > 1: n = n // 2", "O(log n)"],
          ["Accessing list[i] by index", "O(1)"],
        ],
        hints: ["Count how many times the innermost statement runs as a function of n."],
        explanation: "Single pass → linear; nested passes → quadratic; halving → logarithmic; direct indexing → constant.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "alg-bo-cp-triangle", kind: "mcq",
          prompt: "What is the time complexity of this code?\n\n`for i in range(n):`\n`    for j in range(i, n):`\n`        total += 1`",
          options: ["O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"], answer: 2,
          hints: ["The inner loop runs n − i times. Sum this for i = 0 … n−1.", "n + (n−1) + … + 1 = n(n+1)/2."],
          explanation: "The inner body runs $n + (n-1) + \\dots + 1 = n(n+1)/2$ times, which is $\\Theta(n^2)$ — the triangular shape halves the work but does not change the growth rate.",
        },
        { id: "alg-bo-cp-sequential", kind: "mcq",
          prompt: "A function sorts a list in O(n log n) and then scans it once in O(n). What is its overall complexity?",
          options: ["O(n)", "O(n log n)", "O(n² log n)", "O(n + log n)"], answer: 1,
          hints: ["Consecutive phases add. Which term dominates?"],
          explanation: "$O(n \\log n) + O(n) = O(n \\log n)$ because $n \\log n$ grows faster than $n$.",
        },
      ] },
    ],
  },
  {
    id: "alg-binary-search", subjectId: "algorithms", moduleId: "searching", version: 1,
    title: "Binary search", minutes: 30,
    summary: "Searching a sorted array by repeatedly halving the range: the algorithm, its invariant and why it takes O(log n) steps.",
    concepts: ["linear search", "binary search", "sorted precondition", "loop invariant", "logarithmic time", "lower bound"],
    blocks: [
      { type: "text", md: `**Linear search** checks elements one by one: $O(n)$ in the worst case. If the array is **sorted**, we can do dramatically better.

**Binary search** keeps a range \`[lo, hi]\` that must contain the target if it is present. It compares the target with the middle element:

- equal → found;
- target smaller → the target can only be in the left half, so set \`hi = mid - 1\`;
- target larger → set \`lo = mid + 1\`.

The range halves every step. After $k$ steps at most $n / 2^k$ candidates remain, so the search ends after about $\\log_2 n$ steps: a million elements need only about 20 comparisons.

The statement "if the target is present, it lies in \`a[lo..hi]\`" is the algorithm's **loop invariant** — true before every iteration. Reasoning about the invariant is how you convince yourself the code is correct, including the off-by-one details.` },
      { type: "interactive", widget: "binary-search", caption: "Step through binary search. The shaded region is the range that can still contain the target." },
      { type: "code", language: "python", runnable: true, code: `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:                 # range a[lo..hi] is non-empty
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1            # target can only be to the right
        else:
            hi = mid - 1            # target can only be to the left
    return -1

print(binary_search([2, 5, 8, 12, 16, 23, 38, 56, 72, 91], 23))` },
      { type: "exercise", exercise: {
        id: "alg-bs-mcq-precondition", kind: "mcq",
        prompt: "Binary search on the **unsorted** array [9, 2, 7, 4, 1] for the value 7 starts by examining index 2 (value 7) and succeeds. Is binary search a correct algorithm for unsorted arrays?",
        options: ["Yes, it found 7", "No — discarding half the range is only justified when the array is sorted", "Yes, if the array has an odd length", "Only for small arrays"], answer: 1,
        hints: ["One lucky input does not make an algorithm correct.", "Search for 4 instead and trace what happens."],
        explanation: "Correctness must hold for all valid inputs. Searching for 4: mid=2 (7), 4 < 7 so it searches the left half [9, 2] and misses 4. Halving relies on the sorted order.",
      } },
      { type: "exercise", exercise: {
        id: "alg-bs-mcq-count", kind: "mcq",
        prompt: "What is the maximum number of elements binary search must compare against the target in a sorted array of 1024 elements?",
        options: ["10", "11", "512", "1024"], answer: 1,
        hints: ["Each comparison at least halves the remaining range.", "1024 → 512 → … → 1 is 10 halvings; the last remaining element still needs one comparison."],
        explanation: "The worst case is $\\lfloor \\log_2 n \\rfloor + 1$ comparisons: $\\log_2 1024 = 10$, plus one for the final single element = 11.",
      } },
      { type: "exercise", exercise: {
        id: "alg-bs-code", kind: "code", language: "python",
        prompt: "Implement `binary_search(a, target)` returning the index of `target` in the sorted list `a`, or `-1` if absent. Do not use `index` or `in`.",
        starter: `def binary_search(a, target):
    pass
`,
        tests: [
          { name: "found in middle", expr: "binary_search([1, 3, 5, 7, 9], 5)", expected: "2" },
          { name: "absent", expr: "binary_search([1, 3, 5, 7, 9], 4)", expected: "-1" },
          { name: "first element", expr: "binary_search([1, 3, 5, 7, 9], 1)", expected: "0", hidden: true },
          { name: "last element", expr: "binary_search([1, 3, 5, 7, 9], 9)", expected: "4", hidden: true },
          { name: "empty list", expr: "binary_search([], 3)", expected: "-1", hidden: true },
          { name: "large", expr: "binary_search(list(range(0, 2000000, 2)), 1999998)", expected: "999999", hidden: true },
        ],
        hints: [
          "Keep two indices lo and hi describing the range that may still contain the target.",
          "Loop while lo <= hi. Compute mid = (lo + hi) // 2.",
          "If a[mid] < target, the answer is right of mid: lo = mid + 1. If greater: hi = mid - 1.",
        ],
        solution: `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`,
        explanation: "The invariant is that the target, if present, lies in a[lo..hi]. Each step shrinks that range by at least half; when it becomes empty the target is absent.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "alg-bs-cp-lower", kind: "code", language: "python",
          prompt: "Write `first_at_least(a, x)`: given a sorted list `a`, return the **smallest index i such that a[i] >= x**, or `len(a)` if no such element exists. It must run in O(log n) and handle duplicates.",
          starter: `def first_at_least(a, x):
    pass
`,
          tests: [
            { name: "exact match", expr: "first_at_least([1, 3, 5, 7], 5)", expected: "2" },
            { name: "between values", expr: "first_at_least([1, 3, 5, 7], 4)", expected: "2" },
            { name: "duplicates", expr: "first_at_least([2, 4, 4, 4, 9], 4)", expected: "1", hidden: true },
            { name: "past the end", expr: "first_at_least([1, 2, 3], 10)", expected: "3", hidden: true },
            { name: "before start", expr: "first_at_least([5, 6], 1)", expected: "0", hidden: true },
            { name: "empty", expr: "first_at_least([], 1)", expected: "0", hidden: true },
          ],
          hints: [
            "Use a half-open range [lo, hi) with lo = 0 and hi = len(a). The answer always lies in [lo, hi].",
            "If a[mid] < x, the answer is strictly right of mid. Otherwise mid itself might be the answer — keep it in range.",
            "`if a[mid] < x: lo = mid + 1` else `hi = mid`; loop while lo < hi; return lo.",
          ],
          solution: `def first_at_least(a, x):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] < x:
            lo = mid + 1
        else:
            hi = mid
    return lo
`,
          explanation: "This is the 'lower bound' variant. The invariant is that every index < lo holds a value < x and every index ≥ hi holds a value ≥ x; the loop ends when they meet.",
        },
      ] },
    ],
  },
  {
    id: "alg-sorting", subjectId: "algorithms", moduleId: "sorting", version: 1,
    title: "Insertion sort and merge sort", minutes: 45,
    summary: "Two contrasting sorting algorithms: incremental insertion and divide-and-conquer merging — their invariants, costs and stability.",
    concepts: ["sorting", "insertion sort", "merge sort", "divide and conquer", "stability", "in-place", "O(n log n)"],
    blocks: [
      { type: "text", md: `### Insertion sort

Insertion sort grows a **sorted prefix**. Initially the prefix is just the first element. On each pass it takes the next element and shifts larger prefix elements one place right until the gap is where the element belongs.

**Invariant:** after pass $i$, the first $i + 1$ elements are sorted (relative to each other).

- Worst case (reverse-sorted input): pass $i$ shifts $i$ elements, $1 + 2 + \\dots + (n-1) = \\Theta(n^2)$.
- Best case (already sorted): each pass does one comparison, $\\Theta(n)$. It is excellent for *nearly* sorted data.
- It sorts **in place** (O(1) extra memory) and is **stable** — equal elements keep their original relative order.

### Merge sort

Merge sort is **divide and conquer**: split the list in half, sort each half recursively, then **merge** the two sorted halves by repeatedly taking the smaller front element.

Merging two lists of total length $m$ takes $\\Theta(m)$. The recursion has $\\log_2 n$ levels and each level merges $n$ elements in total, so merge sort is $\\Theta(n \\log n)$ in **every** case. It needs $O(n)$ extra memory for merging and is stable if ties take from the left half first.` },
      { type: "interactive", widget: "sorting", caption: "Step through insertion sort and merge sort on the same input and compare the number of comparisons." },
      { type: "exercise", exercise: {
        id: "alg-sort-mcq-trace", kind: "mcq",
        prompt: "Insertion sort is applied to [4, 2, 3, 1]. What does the list look like after the **second** pass (i.e. after the first three elements have been processed)?",
        options: ["[2, 4, 3, 1]", "[2, 3, 4, 1]", "[1, 2, 3, 4]", "[2, 3, 1, 4]"], answer: 1,
        hints: ["Pass 1 inserts 2 into [4]. Pass 2 inserts 3 into the sorted prefix.", "After pass 1: [2, 4, 3, 1]. Where does 3 belong among [2, 4]?"],
        explanation: "Pass 1 inserts 2 before 4 → [2, 4, 3, 1]. Pass 2 inserts 3 between 2 and 4 → [2, 3, 4, 1]. The last element is untouched until pass 3.",
      } },
      { type: "exercise", exercise: {
        id: "alg-sort-code-merge", kind: "code", language: "python",
        prompt: "Write `merge(a, b)` that takes two **sorted** lists and returns a single sorted list containing all their elements, in O(len(a) + len(b)) time. Do not call `sorted` or `sort`.",
        starter: `def merge(a, b):
    pass
`,
        tests: [
          { name: "interleaved", expr: "merge([1, 4, 9], [2, 3, 10])", expected: "[1, 2, 3, 4, 9, 10]" },
          { name: "one empty", expr: "merge([], [1, 2])", expected: "[1, 2]" },
          { name: "duplicates", expr: "merge([1, 2, 2], [2, 3])", expected: "[1, 2, 2, 2, 3]", hidden: true },
          { name: "all of a first", expr: "merge([1, 2], [5, 6, 7])", expected: "[1, 2, 5, 6, 7]", hidden: true },
        ],
        hints: [
          "Keep an index into each list. At every step, the next output element is the smaller of the two front elements.",
          "Loop while both indices are in range, appending the smaller element and advancing that index.",
          "When one list runs out, append whatever remains of the other: `result.extend(a[i:])`.",
        ],
        solution: `def merge(a, b):
    i = j = 0
    result = []
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            result.append(a[i]); i += 1
        else:
            result.append(b[j]); j += 1
    result.extend(a[i:])
    result.extend(b[j:])
    return result
`,
        explanation: "Each comparison outputs one element, so merging is linear. Using `<=` takes ties from the left list first, which is what makes merge sort stable.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "alg-sort-cp-insertion", kind: "code", language: "python",
          prompt: "Implement `insertion_sort(a)` that returns a **new** sorted list (leave `a` unchanged) using the insertion sort algorithm — no `sorted` or `sort`.",
          starter: `def insertion_sort(a):
    result = list(a)
    # sort result in place using insertion sort
    return result
`,
          tests: [
            { name: "small", expr: "insertion_sort([4, 2, 3, 1])", expected: "[1, 2, 3, 4]" },
            { name: "original unchanged", expr: "(lambda x: (insertion_sort(x), x))([3, 1, 2])[1]", expected: "[3, 1, 2]" },
            { name: "already sorted", expr: "insertion_sort([1, 2, 3])", expected: "[1, 2, 3]", hidden: true },
            { name: "negatives and duplicates", expr: "insertion_sort([0, -2, 5, -2, 3])", expected: "[-2, -2, 0, 3, 5]", hidden: true },
            { name: "empty", expr: "insertion_sort([])", expected: "[]", hidden: true },
          ],
          hints: [
            "For i from 1 to len-1, remember key = result[i] and find where it belongs in result[0..i-1].",
            "Shift elements greater than key one position right, moving j leftwards.",
            "`while j >= 0 and result[j] > key: result[j + 1] = result[j]; j -= 1` then `result[j + 1] = key`.",
          ],
          solution: `def insertion_sort(a):
    result = list(a)
    for i in range(1, len(result)):
        key = result[i]
        j = i - 1
        while j >= 0 and result[j] > key:
            result[j + 1] = result[j]
            j -= 1
        result[j + 1] = key
    return result
`,
          explanation: "Each pass extends the sorted prefix by one element; using a strict `>` keeps equal elements in order, so the sort is stable.",
        },
        { id: "alg-sort-cp-choice", kind: "mcq",
          prompt: "You need to sort a list of 100,000 records that is already sorted except for a handful of out-of-place elements near the end. Which algorithm is likely faster here?",
          options: ["Merge sort, because it is O(n log n)", "Insertion sort, because on nearly-sorted input it does close to n comparisons", "They are identical", "Neither can sort this"], answer: 1,
          hints: ["What is insertion sort's best case, and how close is this input to it?"],
          explanation: "Insertion sort's cost is proportional to n plus the number of inversions. With few inversions it runs in near-linear time, beating merge sort's Θ(n log n). Worst-case bounds are not the whole story.",
        },
      ] },
    ],
  },
];
