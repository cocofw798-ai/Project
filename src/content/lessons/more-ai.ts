import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** AI subjects: optimisation, search, neural networks, NLP, vision, reinforcement learning and fairness. */
export const moreAiLessons: Lesson[] = [
  /* ---------------- Optimisation: derivatives and gradients ---------------- */
  {
    id: "opt-gradients", subjectId: "optimization", moduleId: "derivatives-and-gradients", version: 1,
    title: "Derivatives, gradients and how models learn", minutes: 45,
    summary: "The calculus behind training: derivatives as slopes, the power and chain rules, partial derivatives and the gradient vector, checking gradients numerically, and stochastic gradient descent.",
    concepts: ["derivative", "power rule", "chain rule", "partial derivative", "finite difference", "stochastic gradient descent", "local minimum"],
    blocks: [
      { type: "text", md: `Training a model means adjusting its parameters to make a loss smaller. To know which way to adjust them, we need to know how the loss **changes** when each parameter changes. That's what derivatives measure.

### The derivative

The **derivative** $f'(x)$ is the slope of $f$ at $x$: how much $f$ changes per unit change in $x$, for a tiny change.

$$f'(x) = \\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}$$

Positive means $f$ goes up as $x$ increases; negative means down; zero means a flat spot: a possible minimum or maximum.

### A few rules cover most of what ML needs

- **Power rule**: $\\frac{d}{dx} x^n = n x^{n-1}$. So $x^2 \\to 2x$, $x^3 \\to 3x^2$, a constant $\\to 0$.
- **Sums and constants**: differentiate term by term; constants multiply through. $\\frac{d}{dx}(3x^2 + 5x) = 6x + 5$.
- **Chain rule**: for a function of a function, multiply the derivatives: $\\frac{d}{dx} f(g(x)) = f'(g(x)) \\cdot g'(x)$.

The chain rule is the heart of neural-network training. For $(3x + 1)^2$: the outside is $u^2$ with derivative $2u$, the inside is $3x + 1$ with derivative 3, so the derivative is $2(3x + 1) \\cdot 3 = 6(3x + 1)$. Backpropagation is the chain rule applied layer by layer.

### Partial derivatives and the gradient

A loss depends on many parameters. A **partial derivative** $\\frac{\\partial f}{\\partial x}$ is the derivative with respect to one variable while the others are held fixed. For $f(x, y) = x^2 y + 3y$:

$$\\frac{\\partial f}{\\partial x} = 2xy \\qquad \\frac{\\partial f}{\\partial y} = x^2 + 3$$

Stack all the partial derivatives into a vector and you have the **gradient** $\\nabla f$. It points in the direction of **steepest increase**, so stepping the opposite way decreases $f$ fastest. That's gradient descent:

$$\\theta \\leftarrow \\theta - \\eta \\, \\nabla L(\\theta)$$

with learning rate $\\eta$.

### Checking gradients numerically

You can estimate any derivative without calculus using a **finite difference**. The central difference is accurate and simple:

$$f'(x) \\approx \\frac{f(x + h) - f(x - h)}{2h}$$

with a small $h$ such as $10^{-5}$. It needs two evaluations of $f$ per parameter, far too slow for training a model with millions of parameters, but perfect for **checking** that a hand-written gradient is correct.

### Minima, and stochastic gradient descent

Gradient descent stops where the gradient is zero. For a **convex** function (bowl-shaped, like mean squared error for linear regression) that's the global minimum. Neural-network losses aren't convex: there are many **local minima** and saddle points, and the one you reach depends on where you start. In practice, very large networks find good-enough minima anyway.

Computing the exact gradient over a whole dataset of millions of examples for every step is slow. **Stochastic gradient descent** (SGD) estimates it from a small random **mini-batch** (say 32 or 256 examples) each step. Each step is noisier but far cheaper, and the noise can even help escape poor local minima. Variants such as **momentum** and **Adam** smooth the steps and adapt the step size for each parameter.` },
      { type: "exercise", exercise: {
        id: "opt-gr-fill-power", kind: "fill",
        prompt: "f(x) = 4x³ − 2x + 7.",
        template: "f′(x) = ___x² − ___, so f′(1) = ___",
        blanks: [["12"], ["2"], ["10"]],
        hints: ["Power rule on each term; the constant 7 disappears."],
        explanation: "4 · 3x² = 12x², −2x → −2, 7 → 0. At x = 1: 12 − 2 = 10.",
      } },
      { type: "exercise", exercise: {
        id: "opt-gr-fill-chain", kind: "fill",
        prompt: "f(x) = (2x + 3)².",
        template: "f′(x) = ___(2x + 3), so f′(1) = ___",
        blanks: [["4"], ["20"]],
        hints: ["Outside: u² → 2u. Inside: 2x + 3 → 2. Multiply."],
        explanation: "2(2x + 3) · 2 = 4(2x + 3). At x = 1: 4 · 5 = 20.",
      } },
      { type: "exercise", exercise: {
        id: "opt-gr-fill-partial", kind: "fill",
        prompt: "f(x, y) = x²y + 3y, at the point (2, 1).",
        template: "∂f/∂x = ___ and ∂f/∂y = ___",
        blanks: [["4"], ["7"]],
        hints: ["∂f/∂x = 2xy; ∂f/∂y = x² + 3."],
        explanation: "2 · 2 · 1 = 4, and 2² + 3 = 7. The gradient at (2, 1) is (4, 7).",
      } },
      { type: "exercise", exercise: {
        id: "opt-gr-code-numgrad", kind: "code", language: "python",
        prompt: "Write `numerical_gradient(f, x, h=1e-5)`. `f` takes a list of numbers and returns a number; `x` is a list. Return a list with the central-difference estimate of each partial derivative: (f(x with x[i] + h) − f(x with x[i] − h)) / (2h).",
        starter: `def numerical_gradient(f, x, h=1e-5):
    pass
`,
        tests: [
          { name: "quadratic plus linear", expr: "[round(g, 4) for g in numerical_gradient(lambda v: v[0] ** 2 + 3 * v[1], [2.0, 5.0])]", expected: "[4.0, 3.0]" },
          { name: "product", expr: "[round(g, 4) for g in numerical_gradient(lambda v: v[0] * v[1], [3.0, -2.0])]", expected: "[-2.0, 3.0]" },
          { name: "x doesn't change", expr: "(lambda x: (numerical_gradient(lambda v: v[0] ** 2, x), x)[1])([1.5])", expected: "[1.5]", hidden: true },
          { name: "three variables", expr: "[round(g, 3) for g in numerical_gradient(lambda v: v[0] ** 2 * v[1] + v[2] ** 3, [2.0, 1.0, 1.0])]", expected: "[4.0, 4.0, 3.0]", hidden: true },
        ],
        hints: ["For each index i, make two copies of x: one with x[i] + h and one with x[i] − h.", "Don't modify the caller's list: use list(x) to copy."],
        solution: `def numerical_gradient(f, x, h=1e-5):
    grad = []
    for i in range(len(x)):
        up = list(x)
        down = list(x)
        up[i] += h
        down[i] -= h
        grad.append((f(up) - f(down)) / (2 * h))
    return grad
`,
        explanation: "Each partial derivative needs two evaluations with only one coordinate nudged. Copying keeps the input unchanged.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "opt-gr-cp-step", kind: "fill",
          prompt: "L(w) = (w − 3)². You're at w = 5 with learning rate 0.25 and take one gradient-descent step.",
          template: "L′(5) = ___, and the new w = ___",
          blanks: [["4"], ["4"]],
          hints: ["L′(w) = 2(w − 3).", "w ← w − 0.25 × L′(w)."],
          explanation: "L′(5) = 2 · 2 = 4. 5 − 0.25 × 4 = 4: one step closer to the minimum at 3.",
        },
        { id: "opt-gr-cp-direction", kind: "mcq",
          prompt: "Which way does the gradient point?",
          options: ["Towards the minimum", "In the direction of steepest increase of the function", "Always along the x-axis", "Perpendicular to the steepest direction"], answer: 1,
          hints: ["Gradient descent subtracts it."],
          explanation: "The gradient points uphill, steepest first. Descent moves the opposite way.",
        },
        { id: "opt-gr-cp-sgd", kind: "multi",
          prompt: "Why do we train large models with mini-batch SGD rather than the full-dataset gradient? Choose all that apply.",
          options: ["Each step is much cheaper to compute", "Many more steps can be taken in the same time", "Its noise can help escape poor regions", "It always reaches the global minimum", "It doesn't need a learning rate"],
          answers: [0, 1, 2],
          hints: ["Two options promise things no method can."],
          explanation: "Mini-batches make steps cheap and frequent, and the noise can help. Nothing guarantees a global minimum for non-convex losses, and SGD still needs a learning rate.",
        },
      ] },
    ],
  },

  /* ---------------- Search: A* ---------------- */
  {
    id: "sai-astar", subjectId: "search-ai", moduleId: "uninformed-and-informed-search", version: 1,
    title: "Search: from BFS to A*", minutes: 45,
    summary: "Solving problems by searching a state space: states, actions and goals, uninformed search (BFS, DFS, uniform-cost), heuristics, greedy best-first, and A* with admissible heuristics, on the 8-puzzle and route finding.",
    concepts: ["state space", "search frontier", "uniform-cost search", "heuristic", "greedy best-first search", "A* search", "admissible heuristic", "Manhattan distance"],
    blocks: [
      { type: "text", md: `Many AI problems are "find a sequence of actions that reaches a goal": solve a puzzle, plan a route, schedule a robot. They can all be cast as search.

### The state space

- **States**: every configuration the world can be in (a puzzle layout, a location on a map).
- **Actions** move between states, each with a **cost**.
- A **start** state and a **goal test**.

The states and actions form a graph, the **state space**, usually far too large to build in advance. The 8-puzzle (tiles 1 to 8 and a blank on a 3 × 3 board) has 181,440 reachable states; a Rubik's cube has about $4.3 \\times 10^{19}$. Search builds only the part it explores.

A search keeps a **frontier**: states discovered but not yet expanded. Each step takes one state from the frontier, checks whether it's the goal, and adds its neighbours. *Which* state it takes is the whole difference between algorithms.

### Uninformed search

These know nothing about where the goal is:

- **Breadth-first** (frontier is a queue): shortest path in number of steps; memory hungry.
- **Depth-first** (frontier is a stack): little memory; may wander deep and miss short solutions.
- **Uniform-cost search** (frontier is a priority queue by path cost $g(n)$): cheapest path when steps cost different amounts. It's Dijkstra's algorithm, stopped at the goal.

### Heuristics

A **heuristic** $h(n)$ estimates the cost from state $n$ to the goal. For route finding, the straight-line distance. For the 8-puzzle, the **Manhattan distance**: for each tile, the number of rows plus columns between where it is and where it belongs, added up over all tiles.

**Greedy best-first search** expands whichever state looks closest, smallest $h(n)$. It's often fast but can be fooled: it ignores how much it has already spent and may find long paths.

### A*

**A\\*** expands the state with the smallest

$$f(n) = g(n) + h(n)$$

the cost so far plus the estimated cost to go: the estimated total cost of the best path through $n$.

If $h$ is **admissible**, never **over**estimating the true remaining cost, A\\* is guaranteed to find an optimal path. Straight-line distance is admissible (no road is shorter than a straight line), and so is Manhattan distance for the 8-puzzle (each move shifts one tile one square).

Better heuristics, ones closer to the true cost while still admissible, make A\\* expand fewer states. $h = 0$ is admissible but turns A\\* into uniform-cost search; the perfect heuristic would walk straight to the goal. Designing good admissible heuristics, often by solving a simpler "relaxed" version of the problem, is the craft of informed search. GPS route planners and video-game pathfinding use A\\* and its descendants every day.` },
      { type: "exercise", exercise: {
        id: "sai-as-fill-f", kind: "fill",
        prompt: "A* has three states on its frontier: P with g = 4, h = 7; Q with g = 6, h = 3; R with g = 2, h = 10.",
        template: "f(P) = ___, f(Q) = ___, f(R) = ___, so A* expands ___ next.",
        blanks: [["11"], ["9"], ["12"], ["Q", "q"]],
        hints: ["f = g + h; take the smallest."],
        explanation: "11, 9 and 12. Q has the smallest estimated total, so it's expanded next, even though R has spent the least so far.",
      } },
      { type: "exercise", exercise: {
        id: "sai-as-match-algos", kind: "match",
        prompt: "Match each search algorithm to what it orders its frontier by.",
        pairs: [["Breadth-first search", "Order discovered (a queue)"], ["Uniform-cost search", "Path cost so far, g(n)"], ["Greedy best-first search", "Estimated cost to go, h(n)"], ["A* search", "g(n) + h(n)"]],
        hints: ["One uses no costs at all; the other three use g, h or both."],
        explanation: "BFS is first in, first out; uniform-cost uses g; greedy uses h; A* uses their sum.",
      } },
      { type: "exercise", exercise: {
        id: "sai-as-mcq-admissible", kind: "mcq",
        prompt: "For route finding on roads, which heuristic is admissible?",
        options: ["Twice the straight-line distance", "The straight-line distance to the destination", "The road distance of a random route to the destination", "The number of turns times 100 km"], answer: 1,
        hints: ["Admissible means it never overestimates the true remaining cost."],
        explanation: "No road route is shorter than the straight line, so it never overestimates. Doubling it, or using some actual route, can overestimate.",
      } },
      { type: "exercise", exercise: {
        id: "sai-as-code-manhattan", kind: "code", language: "python",
        prompt: "Write `manhattan(state)` for the 8-puzzle. `state` is a tuple of 9 numbers read row by row, with 0 for the blank. The goal is `(1, 2, 3, 4, 5, 6, 7, 8, 0)`. Return the sum over tiles 1 to 8 (not the blank) of the rows plus columns between each tile and its goal position.",
        starter: `def manhattan(state):
    pass
`,
        tests: [
          { name: "goal", expr: "manhattan((1, 2, 3, 4, 5, 6, 7, 8, 0))", expected: "0" },
          { name: "one move away", expr: "manhattan((1, 2, 3, 4, 5, 6, 7, 0, 8))", expected: "1" },
          { name: "swapped corners", expr: "manhattan((8, 2, 3, 4, 5, 6, 7, 1, 0))", expected: "6", hidden: true },
          { name: "blank ignored", expr: "manhattan((0, 1, 2, 3, 4, 5, 6, 7, 8))", expected: "12", hidden: true },
        ],
        hints: ["Index i is at row i // 3, column i % 3.", "Tile t belongs at index t − 1.", "Skip the 0."],
        solution: `def manhattan(state):
    total = 0
    for i, tile in enumerate(state):
        if tile == 0:
            continue
        goal = tile - 1
        total += abs(i // 3 - goal // 3) + abs(i % 3 - goal % 3)
    return total
`,
        explanation: "Each tile needs at least that many moves to get home, and each move shifts one tile one square, so the sum never overestimates: it's admissible.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "sai-as-cp-greedy", kind: "mcq",
          prompt: "Why can greedy best-first search return a longer path than A*?",
          options: ["It uses a stack", "It ignores the cost already spent, g(n), so it chases states that look close even when getting there was expensive", "Its heuristic must be zero", "It explores every state"], answer: 1,
          hints: ["Compare what each orders its frontier by."],
          explanation: "Greedy looks only at h(n). A* adds g(n), so an expensive route that looks close doesn't win.",
        },
        { id: "sai-as-cp-zero", kind: "mcq",
          prompt: "What does A* become if h(n) = 0 for every state?",
          options: ["Depth-first search", "Greedy best-first search", "Uniform-cost search (Dijkstra)", "It stops working"], answer: 2,
          hints: ["With h = 0, f(n) = g(n)."],
          explanation: "Ordering by g alone is uniform-cost search. h = 0 is admissible, so it's still optimal, just slower.",
        },
        { id: "sai-as-cp-fill", kind: "fill",
          prompt: "An 8-puzzle state is (1, 2, 3, 4, 0, 6, 7, 5, 8).",
          template: "Its Manhattan distance is ___, so any solution needs at least ___ moves.",
          blanks: [["2"], ["2"]],
          hints: ["Tile 5 is at index 7 and belongs at index 4; tile 8 is at index 8 and belongs at 7."],
          explanation: "Tile 5 is one row off (1), tile 8 one column off (1): total 2. An admissible heuristic is a lower bound on the moves needed.",
        },
      ] },
    ],
  },

  /* ---------------- Deep learning: neural network fundamentals ---------------- */
  {
    id: "nn-forward", subjectId: "deep-learning", moduleId: "neural-network-fundamentals", version: 1,
    title: "Neural networks: neurons, activations and the forward pass", minutes: 45,
    summary: "What a neural network actually computes: the artificial neuron, activation functions and why they must be non-linear, layers as matrix multiplication, counting parameters, softmax outputs and why XOR needs a hidden layer.",
    concepts: ["artificial neuron", "weights and bias", "activation function", "ReLU", "sigmoid function", "hidden layer", "forward pass", "softmax"],
    blocks: [
      { type: "text", md: `A neural network is a function built from many simple pieces. Each piece is easy to understand; the power comes from stacking thousands of them and tuning their numbers with gradient descent.

### One neuron

An **artificial neuron** takes inputs $x_1, \\dots, x_n$, multiplies each by a **weight**, adds a **bias**, and passes the result through an **activation function** $\\sigma$:

$$a = \\sigma(w_1 x_1 + w_2 x_2 + \\dots + w_n x_n + b) = \\sigma(\\mathbf{w} \\cdot \\mathbf{x} + b)$$

The weights say how much each input matters (and in which direction); the bias shifts the threshold. Training adjusts both.

### Activation functions

- **ReLU**: $\\max(0, z)$. Passes positives through, zeroes negatives. Cheap and the default in hidden layers.
- **Sigmoid**: $\\frac{1}{1 + e^{-z}}$, squashing any number into (0, 1). Used for yes/no probabilities.
- **tanh**: squashes into (−1, 1).

Why have one at all? Without it, every layer is a linear function, and **a stack of linear functions is still linear**: ten layers would be no more powerful than one. The non-linearity is what lets networks bend their decision boundaries.

### Layers and the forward pass

Neurons are arranged in **layers**. Each neuron in a layer takes every output of the previous layer (a *dense* or fully connected layer). Layers between input and output are **hidden layers**. A whole layer is one matrix multiplication:

$$\\mathbf{a}^{(l)} = \\sigma\\left(W^{(l)} \\mathbf{a}^{(l-1)} + \\mathbf{b}^{(l)}\\right)$$

where $W^{(l)}$ has one row of weights per neuron. Computing the output from the input, layer by layer, is the **forward pass**. That's why GPUs, built for matrix multiplication, train neural networks so well.

### Counting parameters

A dense layer from $n$ inputs to $m$ neurons has $n \\times m$ weights plus $m$ biases. A network for 28 × 28 handwritten digits (784 inputs) with a 128-neuron hidden layer and 10 outputs has

$$784 \\times 128 + 128 + 128 \\times 10 + 10 = 101{,}770$$

parameters. Large language models have hundreds of billions.

### Softmax outputs

For classifying into $k$ classes, the last layer has $k$ neurons and a **softmax**, turning raw scores $z_i$ into probabilities that sum to 1:

$$p_i = \\frac{e^{z_i}}{\\sum_j e^{z_j}}$$

Scores (2, 1, 0) become about (0.67, 0.24, 0.09).

### Why hidden layers matter: XOR

One neuron draws a single straight line (a hyperplane) to separate its inputs. AND and OR are linearly separable; **XOR** is not: no single line puts (0, 1) and (1, 0) on one side and (0, 0) and (1, 1) on the other. Minsky and Papert pointed this out in 1969, and it stalled neural-network research for years. A hidden layer fixes it: one hidden neuron can compute OR, another AND, and the output neuron fires for "OR but not AND", which is XOR. With enough hidden neurons, a network can approximate any continuous function (the universal approximation theorem); training it to do so is the hard part.` },
      { type: "exercise", exercise: {
        id: "nn-fw-fill-neuron", kind: "fill",
        prompt: "A ReLU neuron has weights (0.5, −1, 2) and bias −1. The input is (4, 3, 1).",
        template: "The weighted sum plus bias is ___, and the output is ___",
        blanks: [["0", "0.0"], ["0", "0.0"]],
        hints: ["0.5 × 4 + (−1) × 3 + 2 × 1, then add the bias.", "ReLU passes positives, zeroes negatives."],
        explanation: "2 − 3 + 2 − 1 = 0, and ReLU(0) = 0.",
      } },
      { type: "exercise", exercise: {
        id: "nn-fw-fill-params", kind: "fill",
        prompt: "A network has 100 inputs, one hidden layer of 50 neurons and 5 outputs, all dense.",
        template: "The hidden layer has ___ parameters and the output layer ___",
        blanks: [["5050", "5,050"], ["255"]],
        hints: ["n × m weights plus m biases per layer."],
        explanation: "100 × 50 + 50 = 5050, and 50 × 5 + 5 = 255: 5305 in total.",
      } },
      { type: "exercise", exercise: {
        id: "nn-fw-mcq-linear", kind: "mcq",
        prompt: "Someone builds a 10-layer network with no activation functions. What can it represent?",
        options: ["Anything a 10-layer network with ReLU can", "Only linear functions of its input, the same as a single layer", "Only XOR", "Nothing, because it won't run"], answer: 1,
        hints: ["What is a linear function of a linear function?"],
        explanation: "Composing linear maps gives another linear map, so the depth adds nothing. Non-linear activations are what make depth useful.",
      } },
      { type: "exercise", exercise: {
        id: "nn-fw-code-dense", kind: "code", language: "python",
        prompt: "Write `dense_relu(x, W, b)`: `x` is a list of inputs, `W` a list of weight rows (one per neuron) and `b` a list of biases. Return the list of ReLU outputs, one per neuron.",
        starter: `def dense_relu(x, W, b):
    pass
`,
        tests: [
          { name: "two neurons", expr: "dense_relu([1, 2], [[1, 1], [-1, 0]], [0, 0.5])", expected: "[3, 0]" },
          { name: "bias matters", expr: "dense_relu([0, 0], [[5, 5]], [2])", expected: "[2]" },
          { name: "three inputs", expr: "dense_relu([1, 0, -1], [[2, 3, 1], [0, 1, -4]], [0, -1])", expected: "[1, 3]", hidden: true },
        ],
        hints: ["For each row w and bias bi, compute the dot product with x plus bi.", "Apply max(0, z)."],
        solution: `def dense_relu(x, W, b):
    out = []
    for w, bias in zip(W, b):
        z = sum(wi * xi for wi, xi in zip(w, x)) + bias
        out.append(max(0, z))
    return out
`,
        explanation: "Each neuron is a dot product plus bias, then ReLU. Doing it for every row is the matrix–vector product of the layer.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "nn-fw-cp-xor", kind: "mcq",
          prompt: "Why can't a single neuron compute XOR of two inputs?",
          options: ["XOR needs more than two inputs", "A single neuron separates inputs with one straight line, and no line separates XOR's true cases from its false ones", "Neurons can only output 0", "XOR isn't a Boolean function"], answer: 1,
          hints: ["Plot the four input points and try to draw one line."],
          explanation: "(0,1) and (1,0) are diagonal from each other, as are (0,0) and (1,1). No single line splits them, so a hidden layer is needed.",
        },
        { id: "nn-fw-cp-softmax", kind: "multi",
          prompt: "Which are true of softmax outputs? Choose all that apply.",
          options: ["They're all between 0 and 1", "They add up to 1", "The largest score gets the largest probability", "Adding the same constant to every score changes the probabilities", "They're used for multi-class outputs"],
          answers: [0, 1, 2, 4],
          hints: ["e^(z + c) = e^c · e^z: what happens to the ratio?"],
          explanation: "Softmax gives a probability distribution that keeps the order of the scores. Shifting every score by c multiplies the top and bottom by e^c, which cancels.",
        },
        { id: "nn-fw-cp-mnist", kind: "fill",
          prompt: "A digit classifier has 784 inputs, a hidden layer of 128 and 10 outputs.",
          template: "It has ___ parameters in total.",
          blanks: [["101770", "101,770"]],
          hints: ["784 × 128 + 128, plus 128 × 10 + 10."],
          explanation: "100,352 + 128 + 1,280 + 10 = 101,770.",
        },
      ] },
    ],
  },

  /* ---------------- NLP: text representation ---------------- */
  {
    id: "nlp-text", subjectId: "nlp", moduleId: "text-representation", version: 1,
    title: "Representing text: tokens, bags of words, TF-IDF and embeddings", minutes: 40,
    summary: "How text becomes numbers a model can use: tokenisation (words and subwords), vocabularies, bag-of-words and n-grams, TF-IDF weighting, and word embeddings that place similar words close together.",
    concepts: ["tokenisation", "vocabulary", "subword tokenisation", "bag of words", "n-gram", "TF-IDF", "word embedding"],
    blocks: [
      { type: "text", md: `Models work on numbers. Before any language model, spam filter or search engine can use text, it has to turn it into vectors, and how it does that decides what the model can notice.

### Tokens

**Tokenisation** splits text into units called tokens. The simplest splits on spaces and punctuation: "The cat sat." → \`the\`, \`cat\`, \`sat\`, \`.\`, usually after lower-casing. The set of all known tokens is the **vocabulary**, and each token gets an integer ID.

Whole words have problems: the vocabulary gets huge, and an unseen word ("unbirthday") has no ID at all. Modern models use **subword tokenisation** such as byte-pair encoding (BPE): start from characters and repeatedly merge the most frequent adjacent pair. Common words become one token; rare words split into pieces, such as \`un\` + \`birth\` + \`day\`, so nothing is ever unknown. Large language models use vocabularies of about 50,000 to 200,000 subword tokens.

### Bag of words

The simplest document representation: a vector with one entry per vocabulary word, counting how often each appears. "the cat sat on the mat" → the: 2, cat: 1, sat: 1, on: 1, mat: 1, every other word 0. It's a **bag** because order is thrown away: "dog bites man" and "man bites dog" look identical.

**n-grams** keep a little order by counting sequences of $n$ tokens. The bigrams of "dog bites man" are "dog bites" and "bites man", which tell the two sentences apart, at the price of a much bigger vocabulary.

### TF-IDF

Raw counts let common words like "the" dominate. **TF-IDF** weights a word by how often it appears in this document (**term frequency**) times how rare it is across the collection (**inverse document frequency**):

$$\\text{tf-idf}(t, d) = \\text{tf}(t, d) \\times \\log \\frac{N}{\\text{df}(t)}$$

where $N$ is the number of documents and df(t) is how many contain $t$. A word in every document gets $\\log 1 = 0$; a word in 10 of 1000 documents gets $\\log_{10} 100 = 2$. TF-IDF with cosine similarity powered search engines for decades and still makes a strong baseline.

### Word embeddings

Bag-of-words vectors treat "happy" and "glad" as completely unrelated: they're different dimensions. **Word embeddings** (word2vec, 2013; GloVe) learn a dense vector of a few hundred numbers for each word, trained so that words used in similar contexts get similar vectors. "You shall know a word by the company it keeps" (J. R. Firth, 1957).

Similarity is measured with **cosine similarity**. The vectors even capture some relationships as directions: the famous example is

$$\\vec{\\text{king}} - \\vec{\\text{man}} + \\vec{\\text{woman}} \\approx \\vec{\\text{queen}}$$

Embeddings also absorb the biases in their training text, such as associating professions with genders, which is a real problem when they're used in hiring or search.

Static embeddings give "bank" one vector whether it's a river bank or a savings bank. **Contextual embeddings** from transformer models compute a different vector for each occurrence, depending on the surrounding words. That's a big part of why modern language models understand text so much better.` },
      { type: "exercise", exercise: {
        id: "nlp-tx-fill-bow", kind: "fill",
        prompt: "Lower-cased and split on spaces: 'the dog chased the cat and the cat ran'.",
        template: "Its bag of words has 'the': ___, 'cat': ___, and ___ distinct words.",
        blanks: [["3"], ["2"], ["6", "six"]],
        hints: ["Count each word; then count how many different words there are."],
        explanation: "the ×3, cat ×2, and dog, chased, and, ran once each: 6 distinct words.",
      } },
      { type: "exercise", exercise: {
        id: "nlp-tx-fill-tfidf", kind: "fill",
        prompt: "A collection has 1000 documents. 'transistor' appears 4 times in document d and in 10 documents overall. Use log base 10.",
        template: "idf = ___, and tf-idf = ___",
        blanks: [["2"], ["8"]],
        hints: ["idf = log₁₀(1000 / 10).", "Multiply by the term frequency."],
        explanation: "log₁₀ 100 = 2, and 4 × 2 = 8. A word in all 1000 documents would get idf 0.",
      } },
      { type: "exercise", exercise: {
        id: "nlp-tx-mcq-order", kind: "mcq",
        prompt: "Which representation can tell 'dog bites man' from 'man bites dog'?",
        options: ["Bag of words", "Bigram counts", "The set of distinct words", "Document length"], answer: 1,
        hints: ["Which one keeps any information about order?"],
        explanation: "Both sentences have the same words, so word counts match. Their bigrams differ: 'dog bites' versus 'man bites'.",
      } },
      { type: "exercise", exercise: {
        id: "nlp-tx-code-bigrams", kind: "code", language: "python",
        prompt: "Write `bigram_counts(text)`. Lower-case the text, split it on whitespace, and return a dictionary mapping each pair of adjacent words, as a tuple, to how many times it occurs.",
        starter: `def bigram_counts(text):
    pass
`,
        tests: [
          { name: "simple", expr: "bigram_counts('Dog bites man')", expected: "{('dog', 'bites'): 1, ('bites', 'man'): 1}" },
          { name: "repeats", expr: "bigram_counts('a b a b')", expected: "{('a', 'b'): 2, ('b', 'a'): 1}" },
          { name: "one word", expr: "bigram_counts('hello')", expected: "{}", hidden: true },
        ],
        hints: ["words = text.lower().split()", "Pair each word with the next: zip(words, words[1:])."],
        solution: `def bigram_counts(text):
    words = text.lower().split()
    counts = {}
    for pair in zip(words, words[1:]):
        counts[pair] = counts.get(pair, 0) + 1
    return counts
`,
        explanation: "zip of the list with itself shifted by one gives every adjacent pair; a dictionary counts them.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "nlp-tx-cp-subword", kind: "mcq",
          prompt: "Why do modern language models use subword tokens instead of whole words?",
          options: ["Subwords are always shorter to type", "Any word, even an unseen one, can be built from known pieces, while the vocabulary stays a manageable size", "Whole words can't be stored as integers", "Subwords remove the need for training"], answer: 1,
          hints: ["What happens to a word-level model when it sees a brand-new word?"],
          explanation: "Rare and new words split into known subword pieces, so there's no 'unknown' token, and common words still get a single token.",
        },
        { id: "nlp-tx-cp-idf", kind: "mcq",
          prompt: "A word appears in every document of a collection. What is its IDF?",
          options: ["Very high", "1", "0", "Undefined"], answer: 2,
          hints: ["log(N / N)."],
          explanation: "log(N/N) = log 1 = 0: a word in every document tells you nothing about which document is which.",
        },
        { id: "nlp-tx-cp-embed", kind: "multi",
          prompt: "Which are true of word embeddings? Choose all that apply.",
          options: ["Words used in similar contexts get similar vectors", "Similarity is usually measured with cosine similarity", "Static embeddings give 'bank' the same vector in every sentence", "They're free of the biases in their training text", "Each word is a vector with a single 1 and the rest 0s"],
          answers: [0, 1, 2],
          hints: ["Two options describe something else: one-hot vectors, and an unfortunately false hope."],
          explanation: "Embeddings are dense, learned from context and compared by cosine similarity; static ones have one vector per word. They do absorb training-data bias, and the one-hot description is the opposite of an embedding.",
        },
      ] },
    ],
  },

  /* ---------------- Computer vision: convolution ---------------- */
  {
    id: "cv-convolution", subjectId: "computer-vision", moduleId: "image-fundamentals", version: 1,
    title: "Images and convolution", minutes: 40,
    summary: "How computers see: images as arrays of pixels and channels, convolution with small kernels for blurring and edge detection, output sizes with stride and padding, pooling, and why convolutional networks share weights.",
    concepts: ["pixel", "colour channel", "convolution", "kernel", "edge detection", "stride", "padding", "pooling", "convolutional neural network"],
    blocks: [
      { type: "text", md: `To a computer, an image is a grid of numbers.

### Pixels and channels

A greyscale image is a 2-D array of **pixels**, each a brightness, usually 0 (black) to 255 (white). A colour image has three **channels**, red, green and blue, so a 1920 × 1080 photo is a 1080 × 1920 × 3 array: over six million numbers. Even a small change in lighting changes all of them, which is why recognising a cat from raw pixels is hard.

### Convolution

**Convolution** slides a small grid of weights, the **kernel** (or filter), over the image. At each position it multiplies the kernel by the patch of image under it, element by element, and adds up the results to give one output pixel.

A 3 × 3 kernel of all 1/9 replaces each pixel by the average of its neighbourhood: a **blur**. A kernel that subtracts left neighbours from right ones responds strongly where brightness changes from left to right, which is **edge detection**. The Sobel kernel for vertical edges is:

\`\`\`text
-1  0  +1
-2  0  +2
-1  0  +1
\`\`\`

On a flat region it gives 0; across a dark-to-bright edge it gives a large positive value.

(Strictly, mathematical convolution flips the kernel first; deep-learning libraries skip the flip and compute cross-correlation, but everyone still calls it convolution.)

### Output size: stride and padding

With an $n \\times n$ input, a $k \\times k$ kernel, **padding** $p$ (rows and columns of zeros added round the edge) and **stride** $s$ (how far the kernel moves each step), the output is

$$\\left\\lfloor \\frac{n + 2p - k}{s} \\right\\rfloor + 1$$

on each side. A 32 × 32 image with a 3 × 3 kernel, no padding and stride 1 gives 30 × 30. Padding 1 keeps it at 32 × 32 ("same" padding). Stride 2 roughly halves it.

### Pooling

**Pooling** shrinks a feature map by summarising each small window. **Max pooling** with 2 × 2 windows and stride 2 keeps the largest value of each window, halving width and height. It makes the network cheaper and a little tolerant of small shifts.

### Convolutional neural networks

A **convolutional neural network** (CNN) learns its kernels instead of having them designed by hand. Early layers end up detecting edges and colour blobs; middle layers, textures and parts like eyes and wheels; deep layers, whole objects.

Why convolution rather than ordinary dense layers? A dense layer from a 224 × 224 × 3 image to just 1000 neurons would need about 150 million weights. A convolutional layer **shares** one small kernel across every position, so 64 kernels of 3 × 3 × 3 need only 1,792 parameters, and a feature learned in one corner is recognised everywhere. In 2012, a CNN called AlexNet cut the error rate in the ImageNet competition from about 26% to 15%, starting the deep-learning boom.` },
      { type: "exercise", exercise: {
        id: "cv-cv-fill-size", kind: "fill",
        prompt: "Use output size = floor((n + 2p − k) / s) + 1.",
        template: "A 28 × 28 input with a 5 × 5 kernel, no padding, stride 1 gives ___ × ___. A 64 × 64 input with a 3 × 3 kernel, padding 1, stride 2 gives ___ × ___.",
        blanks: [["24"], ["24"], ["32"], ["32"]],
        hints: ["(28 − 5) / 1 + 1.", "(64 + 2 − 3) / 2 = 31.5, floored to 31, plus 1."],
        explanation: "28 − 5 + 1 = 24. floor(63 / 2) + 1 = 31 + 1 = 32.",
      } },
      { type: "exercise", exercise: {
        id: "cv-cv-fill-pixels", kind: "fill",
        prompt: "A colour image is 640 pixels wide and 480 high, with 3 channels of one byte each.",
        template: "It holds ___ numbers, about ___ KB.",
        blanks: [["921600", "921,600"], ["900", "921.6", "922"]],
        hints: ["640 × 480 × 3."],
        explanation: "640 × 480 = 307,200 pixels, times 3 channels = 921,600 bytes, about 900 KiB (921.6 kB).",
      } },
      { type: "exercise", exercise: {
        id: "cv-cv-mcq-kernel", kind: "mcq",
        prompt: "What does a 3 × 3 kernel with every weight 1/9 do to an image?",
        options: ["Detects vertical edges", "Blurs it, replacing each pixel with its neighbourhood average", "Sharpens it", "Inverts the colours"], answer: 1,
        hints: ["Multiply nine pixels by 1/9 each and add."],
        explanation: "That's the mean of the 3 × 3 neighbourhood: a box blur.",
      } },
      { type: "exercise", exercise: {
        id: "cv-cv-code-conv", kind: "code", language: "python",
        prompt: "Write `convolve(img, kernel)` for 2-D lists, with no padding and stride 1 (and no kernel flip). Return the output as a 2-D list.",
        starter: `def convolve(img, kernel):
    pass
`,
        tests: [
          { name: "edge", expr: "convolve([[0, 0, 9, 9], [0, 0, 9, 9], [0, 0, 9, 9]], [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]])", expected: "[[27, 27]]" },
          { name: "flat region", expr: "convolve([[5, 5, 5], [5, 5, 5], [5, 5, 5]], [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]])", expected: "[[0]]" },
          { name: "2x2 kernel", expr: "convolve([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 0], [0, 1]])", expected: "[[6, 8], [12, 14]]", hidden: true },
        ],
        hints: ["The output has len(img) − len(kernel) + 1 rows, and similarly for columns.", "For each output position (i, j), add img[i + a][j + b] × kernel[a][b] over the kernel."],
        solution: `def convolve(img, kernel):
    kh, kw = len(kernel), len(kernel[0])
    oh, ow = len(img) - kh + 1, len(img[0]) - kw + 1
    out = []
    for i in range(oh):
        row = []
        for j in range(ow):
            total = 0
            for a in range(kh):
                for b in range(kw):
                    total += img[i + a][j + b] * kernel[a][b]
            row.append(total)
        out.append(row)
    return out
`,
        explanation: "Four nested loops: two over output positions and two over the kernel. GPUs do exactly this, massively in parallel.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "cv-cv-cp-pool", kind: "fill",
          prompt: "Max pooling with 2 × 2 windows and stride 2 is applied to the 4 × 4 map with rows [1, 3, 2, 0], [4, 2, 1, 1], [0, 1, 5, 6], [2, 2, 7, 3].",
          template: "The output is [[___, ___], [___, ___]]",
          blanks: [["4"], ["2"], ["2"], ["7"]],
          hints: ["Split into four 2 × 2 blocks and take each maximum."],
          explanation: "Top-left {1, 3, 4, 2} → 4; top-right {2, 0, 1, 1} → 2; bottom-left {0, 1, 2, 2} → 2; bottom-right {5, 6, 7, 3} → 7.",
        },
        { id: "cv-cv-cp-share", kind: "mcq",
          prompt: "Why do CNNs use convolutional layers instead of dense layers on images?",
          options: ["Dense layers can't use ReLU", "Sharing small kernels across positions needs far fewer parameters, and a feature learned in one place is detected everywhere", "Convolution is the only operation GPUs support", "Images can't be flattened into vectors"], answer: 1,
          hints: ["Compare parameter counts for a 224 × 224 × 3 input."],
          explanation: "Weight sharing slashes parameters and builds in the idea that a cat's ear is an ear wherever it appears.",
        },
        { id: "cv-cv-cp-params", kind: "fill",
          prompt: "A convolutional layer has 32 kernels of size 3 × 3 over a 3-channel input, each kernel with one bias.",
          template: "It has ___ parameters.",
          blanks: [["896"]],
          hints: ["Each kernel has 3 × 3 × 3 weights plus 1 bias."],
          explanation: "(27 + 1) × 32 = 896, whatever the image size.",
        },
      ] },
    ],
  },

  /* ---------------- Reinforcement learning: MDPs and Q-learning ---------------- */
  {
    id: "rl-mdp", subjectId: "reinforcement-learning", moduleId: "markov-decision-processes", version: 1,
    title: "Reinforcement learning: MDPs, returns and Q-learning", minutes: 45,
    summary: "Learning from rewards rather than labels: agents and environments, Markov decision processes, discounted returns, policies and value functions, the Bellman equation, Q-learning, and the exploration–exploitation trade-off.",
    concepts: ["reinforcement learning", "Markov decision process", "reward", "policy", "discount factor", "value function", "Bellman equation", "Q-learning", "exploration and exploitation"],
    blocks: [
      { type: "text", md: `In supervised learning, every example comes with the right answer. In **reinforcement learning** (RL), nobody tells the learner what to do. An **agent** acts in an **environment**, receives **rewards**, and must work out which actions lead to the most reward over time. It's how AlphaGo learned to beat world champions at Go, how robots learn to walk, and part of how chat models are tuned with human feedback.

### The loop

At each step the agent sees a **state** $s$, chooses an **action** $a$, and the environment returns a **reward** $r$ and a new state $s'$. A **policy** $\\pi(s)$ is the agent's rule for choosing actions. The goal is a policy that collects as much reward as possible.

### Markov decision processes

The standard model is a **Markov decision process** (MDP): states, actions, transition probabilities $P(s' \\mid s, a)$, rewards $R(s, a)$ and a discount factor $\\gamma$. "Markov" means the next state depends only on the current state and action, not the history: the state contains everything that matters.

### Returns and discounting

The agent maximises the **return**: total future reward, with later rewards counted for less:

$$G_t = r_{t+1} + \\gamma r_{t+2} + \\gamma^2 r_{t+3} + \\dots$$

The **discount factor** $\\gamma$ (between 0 and 1) sets how far-sighted the agent is. With $\\gamma = 0.9$, rewards of 1, 0 and 10 over three steps are worth $1 + 0 + 0.81 \\times 10 = 9.1$ now. $\\gamma$ near 0 is short-sighted; near 1, patient. It also keeps the sum finite in endless tasks.

### Value functions and Bellman

The **value** $V^\\pi(s)$ is the expected return starting from $s$ and following policy $\\pi$. The **action value** $Q(s, a)$ is the expected return from taking action $a$ in $s$ and acting well afterwards. If we knew the optimal $Q^*$, acting optimally would be easy: in each state, pick the action with the highest $Q$.

The **Bellman equation** says the value of an action is its immediate reward plus the discounted value of where you end up:

$$Q^*(s, a) = \\mathbb{E}\\left[ r + \\gamma \\max_{a'} Q^*(s', a') \\right]$$

### Q-learning

**Q-learning** learns $Q$ from experience without knowing the environment's probabilities. After each step $(s, a, r, s')$:

$$Q(s, a) \\leftarrow Q(s, a) + \\alpha \\left[ r + \\gamma \\max_{a'} Q(s', a') - Q(s, a) \\right]$$

The bracket is the **temporal-difference error**: how much better or worse things went than predicted. $\\alpha$ is the learning rate. Repeated enough, with every action tried often enough, $Q$ converges to the optimum. Deep Q-networks (DQN, 2015) replaced the table with a neural network and learned to play dozens of Atari games from the screen pixels.

### Exploration versus exploitation

An agent that always takes the best-known action (**exploiting**) may never discover a better one. One that always tries random actions (**exploring**) never benefits from what it knows. The simplest balance is **ε-greedy**: with probability ε (say 0.1), act randomly; otherwise take the best-known action. ε is often lowered as learning goes on.

### Rewards are hard to design

An agent optimises exactly the reward it's given, not what you meant. A famous boat-racing agent learned to circle forever collecting bonus targets instead of finishing the race, because that scored more points. Designing rewards that capture what you actually want is one of the central problems of RL and of AI safety.` },
      { type: "exercise", exercise: {
        id: "rl-md-fill-return", kind: "fill",
        prompt: "An agent receives rewards 2, 0, 0, 10 over its next four steps, with γ = 0.5.",
        template: "The discounted return is ___",
        blanks: [["3.25"]],
        hints: ["2 + 0.5 × 0 + 0.25 × 0 + 0.125 × 10."],
        explanation: "2 + 0 + 0 + 1.25 = 3.25. With γ = 0.5, a reward three steps away is worth only an eighth.",
      } },
      { type: "exercise", exercise: {
        id: "rl-md-fill-q", kind: "fill",
        prompt: "Q(s, a) = 2. The agent takes a, gets r = 1 and lands in s′, where the best Q value is 4. α = 0.5, γ = 0.9.",
        template: "The TD error is ___, and the new Q(s, a) = ___",
        blanks: [["2.6"], ["3.3"]],
        hints: ["TD error = r + γ · max Q(s′, ·) − Q(s, a) = 1 + 3.6 − 2.", "New Q = old Q + α × TD error."],
        explanation: "1 + 3.6 − 2 = 2.6, and 2 + 0.5 × 2.6 = 3.3.",
      } },
      { type: "exercise", exercise: {
        id: "rl-md-match-terms", kind: "match",
        prompt: "Match each term to its meaning.",
        pairs: [["Policy", "The agent's rule for choosing an action in each state"], ["Reward", "The immediate signal received after an action"], ["Discount factor", "How much less future rewards count than immediate ones"], ["Q(s, a)", "Expected return from taking an action in a state and acting well afterwards"]],
        hints: ["One is a rule, one a single number per step, one a parameter and one an estimate."],
        explanation: "The policy decides, the reward scores one step, γ weighs the future, and Q estimates long-run value.",
      } },
      { type: "exercise", exercise: {
        id: "rl-md-code-return", kind: "code", language: "python",
        prompt: "Write `discounted_return(rewards, gamma)` returning r₀ + γ·r₁ + γ²·r₂ + … for the list of rewards.",
        starter: `def discounted_return(rewards, gamma):
    pass
`,
        tests: [
          { name: "lesson example", expr: "round(discounted_return([1, 0, 10], 0.9), 6)", expected: "9.1" },
          { name: "no discount", expr: "discounted_return([1, 2, 3], 1)", expected: "6" },
          { name: "empty", expr: "discounted_return([], 0.9)", expected: "0", hidden: true },
          { name: "short-sighted", expr: "discounted_return([5, 100, 100], 0)", expected: "5", hidden: true },
        ],
        hints: ["Keep a running weight starting at 1, multiplied by gamma each step.", "Or work backwards: G = r + gamma × G."],
        solution: `def discounted_return(rewards, gamma):
    total = 0
    for r in reversed(rewards):
        total = r + gamma * total
    return total
`,
        explanation: "Working backwards, each step's return is its reward plus γ times the return after it, the same recursion as the Bellman equation.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "rl-md-cp-explore", kind: "mcq",
          prompt: "An agent always picks the action with the highest current Q value. What's the risk?",
          options: ["It learns too fast", "It may never try actions that are actually better, because their early estimates were low", "Q values become negative", "It can't take any actions"], answer: 1,
          hints: ["How would it discover that an untried action is good?"],
          explanation: "Pure exploitation locks in early guesses. ε-greedy and similar strategies keep some exploration going.",
        },
        { id: "rl-md-cp-gamma", kind: "mcq",
          prompt: "What happens with γ = 0?",
          options: ["The agent values only the immediate reward", "The agent values all future rewards equally", "Learning becomes impossible", "Rewards are ignored"], answer: 0,
          hints: ["γ⁰ = 1, and every higher power of 0 is 0."],
          explanation: "Only r_{t+1} counts, so the agent is completely short-sighted.",
        },
        { id: "rl-md-cp-markov", kind: "mcq",
          prompt: "What does the Markov property say?",
          options: ["Rewards are always positive", "The next state depends only on the current state and action, not on the earlier history", "Every state is visited equally often", "The policy never changes"], answer: 1,
          hints: ["What must the state contain?"],
          explanation: "The current state summarises everything relevant, so history adds nothing. That's what lets values be defined per state.",
        },
      ] },
    ],
  },

  /* ---------------- Responsible AI: bias and fairness ---------------- */
  {
    id: "rai-fairness", subjectId: "responsible-ai", moduleId: "bias-and-fairness", version: 1,
    title: "Bias and fairness in machine learning", minutes: 40,
    summary: "How models end up unfair, where bias comes from (history, sampling, measurement, proxies and feedback loops), real cases, ways to measure fairness and why they conflict, and what can be done.",
    concepts: ["algorithmic bias", "historical bias", "representation bias", "proxy variable", "demographic parity", "equal opportunity", "disparate impact", "feedback loop"],
    blocks: [
      { type: "text", md: `A model learns patterns from data. If the data reflects an unfair world, or captures it unevenly, the model learns that too, and then applies it at scale, quickly and with an air of objectivity. That's **algorithmic bias**.

### Real cases

- **Recruiting**: Amazon built a model to rank CVs, trained on ten years of past hiring, mostly of men. It learned to penalise CVs containing the word "women's" (as in "women's chess club"), and the project was dropped in 2018.
- **Face analysis**: the 2018 *Gender Shades* study found commercial gender classifiers had error rates under 1% for lighter-skinned men and up to about 35% for darker-skinned women.
- **Risk scores**: in 2016 ProPublica reported that the COMPAS reoffending score wrongly flagged Black defendants who did not reoffend as high-risk about twice as often as white defendants, while the company argued the scores were equally *calibrated* for both groups. Both were true at once, as we'll see.

### Where bias comes from

- **Historical bias**: the data is accurate, but the world it records was unfair (past hiring decisions).
- **Representation bias**: some groups are under-represented in the training data, so the model works worse for them (face datasets with few darker-skinned faces).
- **Measurement bias**: the label is a poor stand-in for what you care about. Using "was arrested" as the label for "committed a crime" bakes in where police patrol.
- **Proxy variables**: removing a protected attribute doesn't remove it from the model if other features predict it: postcode, first name, school, even shopping patterns.
- **Feedback loops**: a model's decisions shape its future data. Predictive policing sends officers where arrests were recorded, which records more arrests there.

### Measuring fairness

Several definitions, each reasonable:

- **Demographic parity**: each group gets positive decisions at the same rate.
- **Equal opportunity**: among people who truly qualify, each group is approved at the same rate (equal true positive rates).
- **Equalised odds**: equal true positive *and* false positive rates.
- **Calibration**: a score of 70% means a 70% chance, whatever the group.

A common screening test is **disparate impact**: divide one group's selection rate by the other's. US employment guidance (the "four-fifths rule") treats a ratio below 0.8 as a warning sign. Selection rates of 30% and 50% give 0.6.

### The criteria conflict

When groups have different underlying base rates, it's mathematically impossible for a (non-perfect) model to be calibrated *and* have equal false positive and false negative rates across groups (Kleinberg et al.; Chouldechova, 2016). That's exactly the COMPAS dispute. Choosing a fairness criterion is therefore a **values decision** about which errors matter most and to whom, not a purely technical one.

### What helps

- Ask first whether a model should be making this decision at all.
- Collect representative data, and check data quality per group.
- **Evaluate per group**: overall accuracy can hide terrible accuracy for a minority.
- Look for proxies; test what happens when only a protected attribute changes.
- Mitigate: reweight or resample data, add fairness constraints in training, or adjust thresholds per group, with the trade-offs made explicit.
- Document models (model cards, datasheets), monitor them after release, and give affected people a way to contest decisions.` },
      { type: "exercise", exercise: {
        id: "rai-fa-match-source", kind: "match",
        prompt: "Match each situation to the kind of bias.",
        pairs: [["Training on ten years of decisions by a biased hiring panel", "Historical bias"], ["A face dataset with very few older people", "Representation bias"], ["Using 'arrested' as the label for 'committed a crime'", "Measurement bias"], ["Postcode lets the model infer ethnicity", "Proxy variable"]],
        hints: ["Is the problem the world, who's in the data, the label, or a stand-in feature?"],
        explanation: "Past unfairness is historical; missing groups is representation; a skewed label is measurement; postcode standing in for ethnicity is a proxy.",
      } },
      { type: "exercise", exercise: {
        id: "rai-fa-fill-di", kind: "fill",
        prompt: "A loan model approves 120 of 400 applicants in group A and 150 of 250 in group B.",
        template: "Approval rates are ___% and ___%. The disparate impact ratio is ___, so the four-fifths rule ___ flag it.",
        blanks: [["30"], ["60"], ["0.5", ".5", "0.50"], ["does", "would", "will"]],
        hints: ["Rate = approved / applicants.", "Ratio = lower rate / higher rate; flagged below 0.8."],
        explanation: "120/400 = 30%, 150/250 = 60%, and 0.3 / 0.6 = 0.5, well below 0.8.",
      } },
      { type: "exercise", exercise: {
        id: "rai-fa-mcq-remove", kind: "mcq",
        prompt: "A team removes the 'gender' column from their data and declares the model fair. What's wrong with that?",
        options: ["Nothing: without the column the model can't discriminate", "Other features may act as proxies for gender, and the model's outcomes still need checking per group", "Removing columns always lowers accuracy too much", "Gender must always be used"], answer: 1,
        hints: ["Can other columns predict gender?"],
        explanation: "Names, hobbies and job histories can all encode gender. Fairness has to be measured in the outcomes, not assumed from the inputs.",
      } },
      { type: "exercise", exercise: {
        id: "rai-fa-code-rates", kind: "code", language: "python",
        prompt: "Write `selection_rates(decisions, groups)`. `decisions` is a list of 0/1 outcomes and `groups` a same-length list of group labels. Return a dictionary mapping each group to the fraction of its members with decision 1.",
        starter: `def selection_rates(decisions, groups):
    pass
`,
        tests: [
          { name: "two groups", expr: "selection_rates([1, 0, 1, 1, 0, 0], ['a', 'a', 'a', 'b', 'b', 'b'])", expected: "{'a': 2 / 3, 'b': 1 / 3}" },
          { name: "all selected", expr: "selection_rates([1, 1], ['x', 'x'])", expected: "{'x': 1.0}" },
          { name: "interleaved", expr: "selection_rates([0, 1, 1, 0, 1], ['p', 'q', 'p', 'q', 'q'])", expected: "{'p': 0.5, 'q': 2 / 3}", hidden: true },
        ],
        hints: ["Count members and positives per group in two dictionaries.", "Divide at the end."],
        solution: `def selection_rates(decisions, groups):
    total, chosen = {}, {}
    for d, g in zip(decisions, groups):
        total[g] = total.get(g, 0) + 1
        chosen[g] = chosen.get(g, 0) + d
    return {g: chosen[g] / total[g] for g in total}
`,
        explanation: "Per-group rates are the starting point for demographic parity and disparate impact checks.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "rai-fa-cp-overall", kind: "mcq",
          prompt: "A skin-condition classifier is 95% accurate overall, but only 5% of its test images are of darker skin. What should you check?",
          options: ["Nothing: 95% is excellent", "Accuracy separately for each skin tone, since overall accuracy can hide poor performance on a small group", "Only the training loss", "Whether the images are in colour"], answer: 1,
          hints: ["How much could a 5% group's errors move the overall number?"],
          explanation: "Even 50% accuracy on that group barely dents the overall figure. Per-group evaluation is essential.",
        },
        { id: "rai-fa-cp-conflict", kind: "mcq",
          prompt: "Why couldn't the COMPAS dispute be settled simply by 'making the model fair'?",
          options: ["The data was secret", "With different base rates, calibration and equal error rates across groups can't all hold at once, so people disagreed about which fairness mattered", "Fairness can't be measured", "The model was perfectly accurate"], answer: 1,
          hints: ["Think about the impossibility result."],
          explanation: "Each side used a reasonable definition. When they conflict, choosing between them is a values decision.",
        },
        { id: "rai-fa-cp-loop", kind: "mcq",
          prompt: "A predictive-policing model sends more patrols to neighbourhoods with more recorded arrests, and then more arrests are recorded there. What is this?",
          options: ["Representation bias", "A feedback loop: the model's decisions shape the data it's later trained on", "Calibration", "Demographic parity"], answer: 1,
          hints: ["Where does the next round of training data come from?"],
          explanation: "The model's own outputs create the evidence that seems to confirm it, regardless of underlying crime rates.",
        },
      ] },
    ],
  },
];

export const moreAiWalkthroughs: Record<string, Walkthrough> = {
  "opt-gr-fill-power": { approach: ["Apply the power rule to each term separately.", "Substitute x = 1."] },
  "opt-gr-fill-chain": { approach: ["Differentiate the outside, keeping the inside as it is.", "Multiply by the derivative of the inside."] },
  "opt-gr-fill-partial": { approach: ["Treat y as a constant for ∂/∂x, and x as a constant for ∂/∂y.", "Substitute the point."] },
  "opt-gr-code-numgrad": { approach: ["Loop over the coordinates.", "Build copies nudged up and down in one coordinate.", "Apply the central-difference formula."], traps: ["Changing x in place so later coordinates use a nudged point."] },
  "opt-gr-cp-step": { approach: ["Differentiate L, evaluate at 5, then apply the update rule."] },
  "opt-gr-cp-direction": { approach: ["Recall why descent subtracts the gradient."] },
  "opt-gr-cp-sgd": { approach: ["Separate real advantages from guarantees no method can give."] },

  "sai-as-fill-f": { approach: ["Add g and h for each state.", "Pick the smallest total."] },
  "sai-as-match-algos": { approach: ["Ask what each algorithm uses: order, g, h or both."] },
  "sai-as-mcq-admissible": { approach: ["Check whether each option could ever exceed the true road distance."] },
  "sai-as-code-manhattan": { approach: ["Loop over positions with enumerate.", "Skip the blank.", "Add row distance plus column distance to the tile's goal index."], traps: ["Counting the blank.", "Mixing up the tile number and its goal index."] },
  "sai-as-cp-greedy": { approach: ["Compare what each algorithm ignores."] },
  "sai-as-cp-zero": { approach: ["Substitute h = 0 into f and recognise the ordering."] },
  "sai-as-cp-fill": { approach: ["Find each misplaced tile and how far it is from home."] },

  "nn-fw-fill-neuron": { approach: ["Multiply inputs by weights, add them, add the bias.", "Apply ReLU."] },
  "nn-fw-fill-params": { approach: ["Weights are inputs × neurons; add one bias per neuron.", "Do it for each layer."] },
  "nn-fw-mcq-linear": { approach: ["Think about composing linear functions."] },
  "nn-fw-code-dense": { approach: ["Pair each weight row with its bias.", "Dot product with x, add the bias, apply max(0, ·)."] },
  "nn-fw-cp-xor": { approach: ["Plot the four XOR points and try to separate them with one line."] },
  "nn-fw-cp-softmax": { approach: ["Check each property against the softmax formula."] },
  "nn-fw-cp-mnist": { approach: ["Count weights and biases for each layer and add them."] },

  "nlp-tx-fill-bow": { approach: ["Count each word's occurrences.", "Count the distinct words."] },
  "nlp-tx-fill-tfidf": { approach: ["Divide N by the document frequency and take log base 10.", "Multiply by the term frequency."] },
  "nlp-tx-mcq-order": { approach: ["Ask which option keeps any word-order information."] },
  "nlp-tx-code-bigrams": { approach: ["Lower-case and split.", "Pair each word with the next.", "Count the pairs in a dictionary."], traps: ["Forgetting to lower-case.", "Using lists as keys instead of tuples."] },
  "nlp-tx-cp-subword": { approach: ["Think about an unseen word under each scheme."] },
  "nlp-tx-cp-idf": { approach: ["Plug df = N into the formula."] },
  "nlp-tx-cp-embed": { approach: ["Check each statement against how embeddings are learned and used."] },

  "cv-cv-fill-size": { approach: ["Substitute into the formula for each case, flooring before adding 1."] },
  "cv-cv-fill-pixels": { approach: ["Multiply width, height and channels."] },
  "cv-cv-mcq-kernel": { approach: ["Work out what multiplying nine neighbours by 1/9 and adding gives."] },
  "cv-cv-code-conv": { approach: ["Compute the output size.", "For each output cell, sum the products of the kernel and the patch under it."], traps: ["Off-by-one output sizes.", "Swapping rows and columns."] },
  "cv-cv-cp-pool": { approach: ["Split the map into 2 × 2 blocks and take each block's maximum."] },
  "cv-cv-cp-share": { approach: ["Compare the parameter counts and what weight sharing implies."] },
  "cv-cv-cp-params": { approach: ["Weights per kernel are height × width × channels; add a bias; multiply by the number of kernels."] },

  "rl-md-fill-return": { approach: ["Multiply each reward by γ to the power of its step, then add."] },
  "rl-md-fill-q": { approach: ["Compute the target r + γ · max Q(s′, ·).", "Subtract the old Q for the TD error, then add α times it."] },
  "rl-md-match-terms": { approach: ["Separate the rule, the immediate signal, the parameter and the estimate."] },
  "rl-md-code-return": { approach: ["Accumulate from the last reward backwards, multiplying by γ each step."], traps: ["Applying γ to the first reward."] },
  "rl-md-cp-explore": { approach: ["Ask how the agent would ever learn about an action it never takes."] },
  "rl-md-cp-gamma": { approach: ["Substitute γ = 0 into the return."] },
  "rl-md-cp-markov": { approach: ["Recall what the state must capture."] },

  "rai-fa-match-source": { approach: ["Locate the problem: the world, the sample, the label or a stand-in feature."] },
  "rai-fa-fill-di": { approach: ["Compute each approval rate.", "Divide the lower by the higher and compare with 0.8."] },
  "rai-fa-mcq-remove": { approach: ["Ask whether other columns could reveal the removed one."] },
  "rai-fa-code-rates": { approach: ["Count members and positive decisions per group.", "Divide per group."], traps: ["Dividing by the total number of people instead of each group's size."] },
  "rai-fa-cp-overall": { approach: ["Estimate how much a small group's errors move the overall figure."] },
  "rai-fa-cp-conflict": { approach: ["Recall what can't all hold when base rates differ."] },
  "rai-fa-cp-loop": { approach: ["Trace where the model's future training data comes from."] },
};
