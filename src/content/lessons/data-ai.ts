import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Data and AI: vectors and matrices, statistics, classification, evaluation, clustering and data in plain Python. */
export const dataAiLessons: Lesson[] = [
  /* ---------------- Linear algebra ---------------- */
  {
    id: "la-vectors", subjectId: "linear-algebra-ml", moduleId: "vectors-and-dot-products", version: 1,
    title: "Vectors, length and the dot product", minutes: 35,
    summary: "Vectors as lists of numbers and as arrows; adding and scaling them; length; the dot product and what it says about the angle between vectors.",
    concepts: ["vector", "vector addition", "scalar multiplication", "norm", "dot product", "orthogonal", "cosine similarity"],
    blocks: [
      { type: "text", md: `A **vector** is an ordered list of numbers, such as $\\mathbf{v} = (3, 4)$. You can picture it as an arrow from the origin, or as a data point. In machine learning, a house might be the vector (floor area, bedrooms, age).

- **Addition** works component by component: $(1, 2) + (3, 5) = (4, 7)$.
- **Scaling** multiplies every component: $2 \\cdot (3, 4) = (6, 8)$.
- The **length** (norm) is $\\|\\mathbf{v}\\| = \\sqrt{v_1^2 + v_2^2 + \\dots}$, so $\\|(3,4)\\| = 5$.

### The dot product

$$\\mathbf{a} \\cdot \\mathbf{b} = a_1 b_1 + a_2 b_2 + \\dots + a_n b_n$$

For example, $(1, 2, 3) \\cdot (4, 5, 6) = 4 + 10 + 18 = 32$. It's only defined for vectors of the same length. Geometrically,

$$\\mathbf{a} \\cdot \\mathbf{b} = \\|\\mathbf{a}\\|\\,\\|\\mathbf{b}\\| \\cos\\theta$$

so its sign tells you about the angle between the vectors:

- **positive**: they point roughly the same way
- **zero**: they're at right angles (**orthogonal**)
- **negative**: they point roughly opposite ways

Dividing by both lengths gives **cosine similarity**, from −1 to 1, which search engines and recommendation systems use to ask “how alike are these two items?”. A linear model's prediction, $w_1 x_1 + w_2 x_2 + \\dots$, is also a dot product: weights · features.` },
      { type: "exercise", exercise: {
        id: "la-vec-fill-ops", kind: "fill",
        prompt: "Let a = (2, −1) and b = (3, 4).",
        template: "a + b = (___, ___)    ‖b‖ = ___    a · b = ___",
        blanks: [["5"], ["3"], ["5", "5.0"], ["2"]],
        hints: ["Add component by component.", "‖b‖ = √(9 + 16).", "a · b = 2·3 + (−1)·4."],
        explanation: "(5, 3); √25 = 5; 6 − 4 = 2.",
      } },
      { type: "exercise", exercise: {
        id: "la-vec-mcq-orth", kind: "mcq",
        prompt: "Which pair of vectors is orthogonal?",
        options: ["(1, 2) and (2, 1)", "(1, 2) and (−2, 1)", "(1, 2) and (2, 4)", "(1, 2) and (−1, −2)"], answer: 1,
        hints: ["Orthogonal means the dot product is 0."],
        explanation: "1·(−2) + 2·1 = 0. The others give 4, 10 and −5.",
      } },
      { type: "exercise", exercise: {
        id: "la-vec-code-dot", kind: "code", language: "python",
        prompt: "Write `dot(a, b)` returning the dot product of two equal-length lists of numbers.",
        starter: `def dot(a, b):
    pass
`,
        tests: [
          { name: "example", expr: "dot([1, 2, 3], [4, 5, 6])", expected: "32" },
          { name: "orthogonal", expr: "dot([1, 0], [0, 1])", expected: "0" },
          { name: "negatives and floats", expr: "dot([1.5, -2], [2, 3])", expected: "-3.0", hidden: true },
          { name: "empty", expr: "dot([], [])", expected: "0", hidden: true },
        ],
        hints: ["zip(a, b) pairs up the components.", "Multiply each pair and add the products up."],
        solution: `def dot(a, b):
    return sum(x * y for x, y in zip(a, b))
`,
        explanation: "Pair components with zip, multiply, and sum. (zip silently stops at the shorter list, so real code would check the lengths match first.)",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "la-vec-cp-sign", kind: "match",
          prompt: "Match each dot product to what it says about the two vectors.",
          pairs: [["a · b > 0", "They point roughly the same way"], ["a · b = 0", "They're at right angles"], ["a · b < 0", "They point roughly opposite ways"]],
          hints: ["a · b = ‖a‖‖b‖cos θ, and the lengths are positive."],
          explanation: "The sign of the dot product is the sign of cos θ.",
        },
        { id: "la-vec-cp-model", kind: "fill",
          prompt: "A linear model has weights w = (0.5, 2) and bias 1. For the input x = (4, 3):",
          template: "w · x = ___, so the prediction w · x + 1 = ___",
          blanks: [["8", "8.0"], ["9", "9.0"]],
          hints: ["0.5·4 + 2·3."],
          explanation: "2 + 6 = 8, plus the bias gives 9.",
        },
      ] },
    ],
  },
  {
    id: "la-matrices", subjectId: "linear-algebra-ml", moduleId: "matrices-and-linear-transformations", version: 1,
    title: "Matrices as transformations", minutes: 35,
    summary: "Matrix–vector multiplication as a set of dot products, matrices that scale, rotate and reflect, and multiplying matrices to chain transformations.",
    concepts: ["matrix", "matrix–vector product", "linear transformation", "identity matrix", "matrix multiplication", "shape"],
    blocks: [
      { type: "text", md: `A **matrix** is a rectangle of numbers with $m$ rows and $n$ columns (an $m \\times n$ matrix). Multiplying a matrix by a vector gives one **dot product per row**:

$$\\begin{pmatrix} 2 & 0 \\\\ 1 & 3 \\end{pmatrix} \\begin{pmatrix} 4 \\\\ 5 \\end{pmatrix} = \\begin{pmatrix} 2\\cdot 4 + 0 \\cdot 5 \\\\ 1 \\cdot 4 + 3 \\cdot 5 \\end{pmatrix} = \\begin{pmatrix} 8 \\\\ 19 \\end{pmatrix}$$

An $m \\times n$ matrix needs a vector of length $n$ and produces one of length $m$.

### Matrices transform space

Every matrix is a **linear transformation**: it moves every point, keeping the origin fixed and straight lines straight.

| Matrix | Effect |
|---|---|
| $\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}$ | **identity**: changes nothing |
| $\\begin{pmatrix} 2 & 0 \\\\ 0 & 2 \\end{pmatrix}$ | scales everything by 2 |
| $\\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}$ | rotates 90° anticlockwise |
| $\\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}$ | reflects in the x-axis |

The **columns** of a matrix show where the basis vectors (1, 0) and (0, 1) end up, which is a quick way to read what a matrix does.

### Chaining

Multiplying matrices composes transformations: $AB\\mathbf{v}$ applies $B$ first, then $A$. Order matters ($AB \\neq BA$ in general). Shapes must fit: $(m \\times n)(n \\times p)$ gives $m \\times p$. A neural-network layer is essentially a matrix–vector product followed by a simple non-linear function.` },
      { type: "exercise", exercise: {
        id: "la-mat-fill-mv", kind: "fill",
        prompt: "Compute the product of the matrix with rows (1, 2) and (3, 4) and the vector (5, 6).",
        template: "Result = (___, ___)",
        blanks: [["17"], ["39"]],
        hints: ["Each output is a row dotted with the vector.", "Row 1: 1·5 + 2·6."],
        explanation: "5 + 12 = 17 and 15 + 24 = 39.",
      } },
      { type: "exercise", exercise: {
        id: "la-mat-match-effect", kind: "match",
        prompt: "Match each matrix (written as its rows) to its effect.",
        pairs: [["[[1, 0], [0, 1]]", "Leaves every vector unchanged"], ["[[3, 0], [0, 3]]", "Scales by 3"], ["[[0, -1], [1, 0]]", "Rotates 90° anticlockwise"], ["[[-1, 0], [0, 1]]", "Reflects in the y-axis"]],
        hints: ["Apply each matrix to (1, 0) and (0, 1) and see where they go."],
        explanation: "Look at the columns: they're the images of the basis vectors.",
      } },
      { type: "exercise", exercise: {
        id: "la-mat-code-mv", kind: "code", language: "python",
        prompt: "Write `mat_vec(M, v)` that multiplies a matrix (a list of rows) by a vector (a list) and returns the resulting list.",
        starter: `def mat_vec(M, v):
    pass
`,
        tests: [
          { name: "2×2", expr: "mat_vec([[2, 0], [1, 3]], [4, 5])", expected: "[8, 19]" },
          { name: "identity", expr: "mat_vec([[1, 0], [0, 1]], [7, -2])", expected: "[7, -2]" },
          { name: "non-square", expr: "mat_vec([[1, 2, 3]], [1, 1, 1])", expected: "[6]", hidden: true },
          { name: "rotation", expr: "mat_vec([[0, -1], [1, 0]], [1, 0])", expected: "[0, 1]", hidden: true },
        ],
        hints: ["The output has one entry per row of M.", "Each entry is that row dotted with v."],
        solution: `def mat_vec(M, v):
    return [sum(m * x for m, x in zip(row, v)) for row in M]
`,
        explanation: "A matrix–vector product is just a dot product of every row with the vector.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "la-mat-cp-shape", kind: "mcq",
          prompt: "A is 3 × 2 and B is 2 × 4. What is the shape of AB, and is BA defined?",
          options: ["3 × 4; BA is not defined", "2 × 2; BA is 4 × 3", "3 × 4; BA is 4 × 3", "AB is not defined"], answer: 0,
          hints: ["(m × n)(n × p) = m × p, and the inner sizes must match.", "For BA, the inner sizes are 4 and 3."],
          explanation: "AB is 3 × 4. BA would need B's 4 columns to match A's 3 rows, so it's undefined.",
        },
        { id: "la-mat-cp-order", kind: "mcq",
          prompt: "R rotates by 90° and S scales the x-direction by 2. To rotate first and then scale, which product do you apply to v?",
          options: ["RSv", "SRv", "Either: they're always equal", "R + S applied to v"], answer: 1,
          hints: ["In ABv, the matrix next to v acts first."],
          explanation: "SRv = S(Rv): R acts first, then S. In general SR ≠ RS.",
        },
      ] },
    ],
  },

  /* ---------------- Probability and statistics ---------------- */
  {
    id: "ps-descriptive", subjectId: "probability-statistics", moduleId: "descriptive-statistics", version: 1,
    title: "Mean, median, spread and outliers", minutes: 35,
    summary: "Summarising data: the mean, median and mode, range, variance and standard deviation, and why outliers affect some summaries more than others.",
    concepts: ["mean", "median", "mode", "range", "variance", "standard deviation", "outlier", "skew"],
    blocks: [
      { type: "text", md: `**Descriptive statistics** summarise a dataset in a few numbers.

### Centre

- **Mean**: the sum divided by the count. For 2, 3, 5, 10 it's 20 / 4 = 5.
- **Median**: the middle value once sorted. With an even count, it's the mean of the two middle values: for 2, 3, 5, 10 that's (3 + 5) / 2 = 4.
- **Mode**: the most common value.

The mean uses every value, so a single **outlier** drags it: add a salary of £1,000,000 to nine salaries of about £30,000 and the mean jumps above £120,000, while the median barely moves. That's why reports quote median income and median house prices. When the data is **skewed** (a long tail on one side), the mean and median differ noticeably.

### Spread

- **Range**: maximum minus minimum. It's sensitive to outliers.
- **Variance**: the average squared distance from the mean: $\\sigma^2 = \\frac{1}{n}\\sum (x_i - \\bar{x})^2$.
- **Standard deviation**: $\\sigma = \\sqrt{\\text{variance}}$, which is in the same units as the data.

For 2, 4, 4, 4, 5, 5, 7, 9 the mean is 5, the squared distances add up to 32, the variance is 32 / 8 = 4, and the standard deviation is 2. (Estimating from a *sample* usually divides by $n - 1$ instead of $n$; you'll meet that in statistical inference.)` },
      { type: "exercise", exercise: {
        id: "ps-desc-fill-centre", kind: "fill",
        prompt: "For the data 4, 1, 7, 1, 2:",
        template: "mean = ___   median = ___   mode = ___   range = ___",
        blanks: [["3", "3.0"], ["2"], ["1"], ["6"]],
        hints: ["Sort it first: 1, 1, 2, 4, 7.", "The sum is 15."],
        explanation: "Mean 15/5 = 3; median is the middle of 1, 1, 2, 4, 7, which is 2; mode 1; range 7 − 1 = 6.",
      } },
      { type: "exercise", exercise: {
        id: "ps-desc-mcq-outlier", kind: "mcq",
        prompt: "House prices in a street are mostly around £250,000, and one mansion sold for £4,000,000. Which summary best represents a typical house?",
        options: ["The mean", "The median", "The range", "The maximum"], answer: 1,
        hints: ["Which summary barely notices one extreme value?"],
        explanation: "The median is resistant to outliers; the mean is pulled up by the mansion.",
      } },
      { type: "exercise", exercise: {
        id: "ps-desc-code-median", kind: "code", language: "python",
        prompt: "Write `median(xs)` returning the median of a non-empty list of numbers. Don't modify the input list, and don't use the `statistics` module.",
        starter: `def median(xs):
    pass
`,
        tests: [
          { name: "odd count", expr: "median([3, 1, 2])", expected: "2" },
          { name: "even count", expr: "median([2, 3, 5, 10])", expected: "4" },
          { name: "single", expr: "median([7])", expected: "7", hidden: true },
          { name: "unsorted even", expr: "median([10, 1, 4, 3])", expected: "3.5", hidden: true },
          { name: "input unchanged", expr: "(lambda xs: (median(xs), xs))([3, 1, 2])", expected: "(2, [3, 1, 2])", hidden: true },
        ],
        hints: ["sorted(xs) returns a new sorted list and leaves xs alone.", "Use len // 2 to find the middle index.", "For an even count, average the two middle values."],
        solution: `def median(xs):
    s = sorted(xs)
    n = len(s)
    mid = n // 2
    if n % 2 == 1:
        return s[mid]
    return (s[mid - 1] + s[mid]) / 2
`,
        explanation: "Sort a copy, then take the middle element, or the mean of the two middle elements when the count is even.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ps-desc-cp-sd", kind: "fill",
          prompt: "For the data 1, 3, 5 (mean 3), using the population formula (divide by n):",
          template: "variance = ___ (as a fraction or decimal)",
          blanks: [["8/3", "2.67", "2.666", "2.667", "2.6667"]],
          hints: ["The squared distances from 3 are 4, 0 and 4.", "Divide their sum by 3."],
          explanation: "(4 + 0 + 4) / 3 = 8/3 ≈ 2.67.",
        },
        { id: "ps-desc-cp-match", kind: "match",
          prompt: "Match each summary to its description.",
          pairs: [["Median", "The middle value, resistant to outliers"], ["Mean", "Uses every value, pulled by outliers"], ["Standard deviation", "Typical distance from the mean, in the data's units"], ["Mode", "The most frequent value"]],
          hints: ["Which one is measured in the same units as the data and describes spread?"],
          explanation: "Median and mean describe the centre in different ways; the standard deviation describes spread; the mode is the most common value.",
        },
      ] },
    ],
  },
  {
    id: "ps-distributions", subjectId: "probability-statistics", moduleId: "random-variables-and-distributions", version: 1,
    title: "Random variables, expected value and the normal distribution", minutes: 35,
    summary: "Random variables and their distributions, expected value, the binomial distribution for counting successes, and the normal distribution's 68–95–99.7 rule.",
    concepts: ["random variable", "probability distribution", "expected value", "binomial distribution", "normal distribution", "68–95–99.7 rule"],
    blocks: [
      { type: "text", md: `A **random variable** is a number decided by chance: the score on a die, the number of heads in 10 flips, tomorrow's temperature. Its **distribution** says how likely each value is.

### Expected value

The **expected value** is the probability-weighted average: $E[X] = \\sum x \\cdot P(X = x)$. For a fair die: $(1 + 2 + 3 + 4 + 5 + 6)/6 = 3.5$. It's the long-run average, even if (like 3.5) it can never actually come up.

A game costs £1; you win £5 with probability 0.1, otherwise nothing. Your expected winnings are $0.1 \\times 5 = £0.50$, so you expect to lose £0.50 per game in the long run.

### Binomial distribution

Repeat $n$ independent trials, each succeeding with probability $p$, and count the successes:

$$P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}, \\qquad E[X] = np$$

For 3 fair coin flips, $P(\\text{exactly 2 heads}) = \\binom{3}{2}(0.5)^3 = 3/8$.

### Normal distribution

Heights, measurement errors and many averages follow the bell-shaped **normal distribution**, described by its mean $\\mu$ and standard deviation $\\sigma$. About **68%** of values fall within $1\\sigma$ of the mean, **95%** within $2\\sigma$, and **99.7%** within $3\\sigma$. If exam scores have $\\mu = 60$ and $\\sigma = 10$, about 95% of students score between 40 and 80.` },
      { type: "exercise", exercise: {
        id: "ps-dist-fill-ev", kind: "fill",
        prompt: "A spinner lands on 0 with probability 0.5, on 2 with probability 0.3 and on 10 with probability 0.2.",
        template: "E[X] = ___",
        blanks: [["2.6"]],
        hints: ["Multiply each value by its probability and add."],
        explanation: "0·0.5 + 2·0.3 + 10·0.2 = 0 + 0.6 + 2 = 2.6.",
      } },
      { type: "exercise", exercise: {
        id: "ps-dist-mcq-binom", kind: "mcq",
        prompt: "A fair coin is flipped 4 times. What is P(exactly 2 heads)?",
        options: ["1/4", "3/8", "1/2", "6/4"], answer: 1,
        hints: ["There are C(4, 2) ways to place 2 heads among 4 flips.", "Each sequence has probability (1/2)⁴ = 1/16."],
        explanation: "C(4,2) = 6 sequences, each with probability 1/16: 6/16 = 3/8.",
      } },
      { type: "exercise", exercise: {
        id: "ps-dist-mcq-normal", kind: "mcq",
        prompt: "Adult heights in a population are roughly normal with mean 170 cm and standard deviation 8 cm. Roughly what percentage are between 154 cm and 186 cm?",
        options: ["68%", "95%", "99.7%", "50%"], answer: 1,
        hints: ["How many standard deviations from the mean are 154 and 186?"],
        explanation: "They're 2σ either side of the mean, so about 95%.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ps-dist-cp-np", kind: "fill",
          prompt: "A website's sign-up rate is 4% per visitor, independently. Out of 500 visitors:",
          template: "Expected sign-ups = ___",
          blanks: [["20", "20.0"]],
          hints: ["For a binomial count, E[X] = np."],
          explanation: "500 × 0.04 = 20.",
        },
        { id: "ps-dist-cp-game", kind: "mcq",
          prompt: "A raffle ticket costs £2. There's a 1 in 100 chance of winning £150. What is the expected profit per ticket?",
          options: ["−£0.50", "+£1.50", "−£2.00", "+£148"], answer: 0,
          hints: ["Expected winnings = 150 × 0.01.", "Subtract the cost of the ticket."],
          explanation: "£1.50 expected winnings minus the £2 ticket gives −£0.50.",
        },
      ] },
    ],
  },

  /* ---------------- Machine learning ---------------- */
  {
    id: "ml-classification", subjectId: "machine-learning", moduleId: "classification", version: 1,
    title: "Classification and the confusion matrix", minutes: 40,
    summary: "Predicting categories: k-nearest neighbours and logistic regression in outline, then judging a classifier with the confusion matrix, precision and recall.",
    concepts: ["classification", "label", "k-nearest neighbours", "logistic regression", "decision threshold", "confusion matrix", "precision", "recall", "accuracy"],
    blocks: [
      { type: "text", md: `**Classification** predicts a category: spam or not, which digit an image shows, whether a tumour is malignant. A model learns from examples with known **labels**.

### Two simple classifiers

- **k-nearest neighbours (k-NN)**: to classify a new point, find the $k$ closest training points and take a majority vote. There's no training step, but predicting can be slow on big datasets.
- **Logistic regression**: compute a weighted sum of the features, squash it into a probability between 0 and 1, and predict *positive* if it's above a **threshold** (often 0.5). Moving the threshold trades one kind of mistake for the other.

### The confusion matrix

For a yes/no classifier, count four outcomes:

| | Predicted positive | Predicted negative |
|---|---|---|
| **Actually positive** | true positive (TP) | false negative (FN) |
| **Actually negative** | false positive (FP) | true negative (TN) |

- **Accuracy** = (TP + TN) / everything. It can mislead: if 1% of emails are spam, a model that always says “not spam” is 99% accurate and useless.
- **Precision** = TP / (TP + FP): of the items flagged, how many were really positive?
- **Recall** = TP / (TP + FN): of the real positives, how many did we catch?

Which matters more depends on the cost of each mistake. A cancer screen wants high **recall** (don't miss cases); a spam filter wants high **precision** (don't bin real email).` },
      { type: "exercise", exercise: {
        id: "ml-cls-fill-metrics", kind: "fill",
        prompt: "A classifier has TP = 40, FP = 10, FN = 20, TN = 930.",
        template: "precision = ___   recall = ___   accuracy = ___",
        blanks: [["0.8", "0.80", "80%"], ["2/3", "0.67", "0.667", "0.6667", "67%"], ["0.97", "97%"]],
        hints: ["Precision = 40 / (40 + 10).", "Recall = 40 / (40 + 20).", "Accuracy = (40 + 930) / 1000."],
        explanation: "40/50 = 0.8; 40/60 ≈ 0.67; 970/1000 = 0.97.",
      } },
      { type: "exercise", exercise: {
        id: "ml-cls-mcq-knn", kind: "mcq",
        prompt: "With k = 3, a new point's three nearest neighbours are labelled cat, dog, cat. What does k-NN predict?",
        options: ["Dog", "Cat", "It can't decide", "The label of the single nearest point, whatever it is"], answer: 1,
        hints: ["Take a majority vote."],
        explanation: "Two of the three neighbours say cat.",
      } },
      { type: "exercise", exercise: {
        id: "ml-cls-code-pr", kind: "code", language: "python",
        prompt: "Write `precision_recall(tp, fp, fn)` returning a tuple `(precision, recall)`. If a denominator is 0, use 0.0 for that value.",
        starter: `def precision_recall(tp, fp, fn):
    pass
`,
        tests: [
          { name: "example", expr: "precision_recall(40, 10, 20)", expected: "(0.8, 40 / 60)" },
          { name: "perfect", expr: "precision_recall(5, 0, 0)", expected: "(1.0, 1.0)" },
          { name: "nothing flagged", expr: "precision_recall(0, 0, 7)", expected: "(0.0, 0.0)", hidden: true },
          { name: "no positives at all", expr: "precision_recall(0, 3, 0)", expected: "(0.0, 0.0)", hidden: true },
        ],
        hints: ["Precision's denominator is everything flagged positive; recall's is every real positive.", "Check each denominator before dividing."],
        solution: `def precision_recall(tp, fp, fn):
    flagged = tp + fp
    actual = tp + fn
    precision = tp / flagged if flagged else 0.0
    recall = tp / actual if actual else 0.0
    return (precision, recall)
`,
        explanation: "Each metric divides TP by a different total; guarding the zero case avoids a ZeroDivisionError when nothing was flagged or nothing was positive.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ml-cls-cp-accuracy", kind: "mcq",
          prompt: "Fraud is 0.5% of transactions. A model labels every transaction “not fraud”. What are its accuracy and recall?",
          options: ["99.5% accuracy, 0% recall", "0.5% accuracy, 100% recall", "50% accuracy, 50% recall", "100% accuracy, 0% recall"], answer: 0,
          hints: ["It's right about every legitimate transaction.", "How many frauds does it catch?"],
          explanation: "It's right 99.5% of the time and catches no fraud at all, which is why accuracy alone misleads on imbalanced data.",
        },
        { id: "ml-cls-cp-tradeoff", kind: "match",
          prompt: "Match each application to the metric it should prioritise.",
          pairs: [["Screening for a serious disease", "Recall: don't miss real cases"], ["Spam filter for a work inbox", "Precision: don't bin real email"]],
          hints: ["Which mistake is more costly in each case?"],
          explanation: "Missed disease is worse than a follow-up test; losing a real email is worse than seeing some spam.",
        },
      ] },
    ],
  },
  {
    id: "ml-evaluation", subjectId: "machine-learning", moduleId: "model-evaluation-and-validation", version: 1,
    title: "Overfitting, test sets and cross-validation", minutes: 35,
    summary: "Why a model must be judged on data it hasn't seen: training, validation and test sets, overfitting and underfitting, k-fold cross-validation and data leakage.",
    concepts: ["generalisation", "training set", "validation set", "test set", "overfitting", "underfitting", "cross-validation", "data leakage"],
    blocks: [
      { type: "text", md: `The goal of a model isn't to do well on the data it learned from; it's to **generalise** to new data.

### Splitting the data

- **Training set**: the model learns from this.
- **Validation set**: used to choose between models and settings (such as k in k-NN).
- **Test set**: used **once**, at the end, to estimate real-world performance. If you keep tuning against the test set, it stops being a fair test.

### Overfitting and underfitting

- **Underfitting**: the model is too simple to capture the pattern, so it does badly on training *and* test data.
- **Overfitting**: the model memorises the training data, noise included, so training performance is excellent but test performance is much worse.

| | Training error | Test error |
|---|---|---|
| Underfitting | high | high |
| Good fit | low | low (a bit higher than training) |
| Overfitting | very low | high |

More data, simpler models and **regularisation** (penalising complexity) all reduce overfitting.

### Cross-validation

With limited data, **k-fold cross-validation** splits the training data into $k$ folds, trains $k$ times (each time holding out a different fold for validation) and averages the scores. Every example is used for validation exactly once, so the estimate is more reliable than a single split.

### Data leakage

**Leakage** is when information from outside the training data sneaks in, for example normalising using the whole dataset's mean before splitting, or a feature that's only known after the outcome. Results look great in evaluation and then fail in production.` },
      { type: "exercise", exercise: {
        id: "ml-eval-match-fit", kind: "match",
        prompt: "Match each set of results to its diagnosis.",
        pairs: [["Train accuracy 99%, test accuracy 62%", "Overfitting"], ["Train accuracy 60%, test accuracy 58%", "Underfitting"], ["Train accuracy 91%, test accuracy 89%", "Generalising well"]],
        hints: ["Compare the gap between train and test, and how high they both are."],
        explanation: "A big gap means memorising; both low means too simple; both high and close means a good fit.",
      } },
      { type: "exercise", exercise: {
        id: "ml-eval-mcq-test", kind: "mcq",
        prompt: "Why shouldn't you try 50 model settings and pick the one with the best **test** score?",
        options: ["It's too slow", "The test set has then been used for choosing, so its score is optimistically biased", "Test sets can only be used with linear models", "It causes underfitting"], answer: 1,
        hints: ["What is the test set supposed to estimate?"],
        explanation: "Selecting on the test set fits it indirectly. Use a validation set or cross-validation to choose, and keep the test set for one final check.",
      } },
      { type: "exercise", exercise: {
        id: "ml-eval-fill-kfold", kind: "fill",
        prompt: "You run 5-fold cross-validation on 1,000 training examples.",
        template: "The model is trained ___ times, each time on ___ examples, and validated on ___.",
        blanks: [["5", "five"], ["800"], ["200"]],
        hints: ["Each fold has 1000 / 5 examples.", "One fold is held out each time."],
        explanation: "Five runs; each trains on four folds (800) and validates on the remaining one (200).",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ml-eval-cp-leak", kind: "multi",
          prompt: "Which of these are data leakage?",
          options: ["Scaling features using the mean of the whole dataset, then splitting", "A “refund_issued” feature when predicting whether an order will be returned", "Using cross-validation on the training set", "Keeping the test set untouched until the end"], answers: [0, 1],
          hints: ["Does the model get information it wouldn't have at prediction time?"],
          explanation: "Whole-dataset statistics leak test information into training, and a refund is only known after the return. The other two are good practice.",
        },
        { id: "ml-eval-cp-fix", kind: "multi",
          prompt: "A model is overfitting. Which changes are likely to help?",
          options: ["Collect more training data", "Add regularisation", "Use a simpler model", "Train for longer on the same data"], answers: [0, 1, 2],
          hints: ["Overfitting means the model is too flexible for the data it has."],
          explanation: "More data, regularisation and simpler models all reduce memorisation. Training longer usually makes overfitting worse.",
        },
      ] },
    ],
  },
  {
    id: "ml-unsupervised", subjectId: "machine-learning", moduleId: "unsupervised-learning", version: 1,
    title: "Clustering with k-means", minutes: 30,
    summary: "Learning without labels: the k-means algorithm step by step, choosing k, and what clustering can and can't tell you.",
    concepts: ["unsupervised learning", "clustering", "k-means", "centroid", "assignment step", "update step", "elbow method"],
    blocks: [
      { type: "text", md: `In **unsupervised learning** there are no labels. The model looks for structure on its own, such as groups of similar customers, songs or documents. Finding groups is called **clustering**.

### k-means

1. Choose $k$ and place $k$ **centroids** (for example, at $k$ random data points).
2. **Assign**: put each point in the cluster of its nearest centroid.
3. **Update**: move each centroid to the mean of the points assigned to it.
4. Repeat steps 2–3 until the assignments stop changing.

Example in one dimension: points 1, 2, 3, 10, 11, 12 with $k = 2$ and starting centroids 1 and 2. Assign: {1} to 1 and {2, 3, 10, 11, 12} to 2. Update: centroids 1 and 7.6. Assign: {1, 2, 3} and {10, 11, 12}. Update: centroids 2 and 11. Assigning again changes nothing, so it's done.

### Things to know

- k-means always converges, but possibly to a poor answer that depends on the starting centroids, so it's usually run several times.
- **You choose $k$.** A common heuristic is the **elbow method**: plot the total within-cluster distance against $k$ and look for where adding clusters stops helping much.
- Scale your features first: otherwise a feature measured in thousands swamps one measured in units.
- It finds round-ish clusters of similar size; it struggles with long, curved or very unequal clusters.
- Clusters are a hypothesis, not a truth. A person still has to decide whether they mean anything.` },
      { type: "exercise", exercise: {
        id: "ml-km-order", kind: "order",
        prompt: "Put the steps of k-means in order.",
        items: ["Choose k and initial centroids", "Assign each point to its nearest centroid", "Move each centroid to the mean of its points", "Repeat until assignments stop changing"],
        hints: ["You need centroids before you can assign points to them."],
        explanation: "Initialise → assign → update → repeat.",
      } },
      { type: "exercise", exercise: {
        id: "ml-km-fill-update", kind: "fill",
        prompt: "A cluster contains the 2-D points (1, 2), (3, 4) and (5, 0).",
        template: "Its new centroid is (___, ___).",
        blanks: [["3", "3.0"], ["2", "2.0"]],
        hints: ["Average the x-coordinates, then the y-coordinates."],
        explanation: "x: (1 + 3 + 5)/3 = 3; y: (2 + 4 + 0)/3 = 2.",
      } },
      { type: "exercise", exercise: {
        id: "ml-km-mcq-scale", kind: "mcq",
        prompt: "You cluster customers by annual income (in pounds, 15,000–150,000) and number of visits (1–20) without scaling. What happens?",
        options: ["Nothing: k-means ignores units", "Income dominates the distances, so visits barely affect the clusters", "Visits dominate the distances", "k-means refuses to run"], answer: 1,
        hints: ["Distances add up squared differences in each feature."],
        explanation: "Income differences are thousands of times bigger, so they swamp visits. Standardise features first.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ml-km-cp-trace", kind: "fill",
          prompt: "1-D points 0, 2, 8, 10 with k = 2 and starting centroids 0 and 2. After the first assign-and-update step:",
          template: "The centroids are ___ and ___.",
          blanks: [["0", "0.0"], ["6.67", "20/3", "6.667", "6.6667"]],
          hints: ["Assign: 0 is nearest 0; 2, 8 and 10 are nearest 2.", "Update: the mean of {0} and the mean of {2, 8, 10}."],
          explanation: "Clusters {0} and {2, 8, 10} give centroids 0 and 20/3 ≈ 6.67. The next round moves 2 across, ending at 1 and 9.",
        },
        { id: "ml-km-cp-sup", kind: "match",
          prompt: "Match each task to the kind of learning.",
          pairs: [["Group news articles by topic with no labels", "Unsupervised (clustering)"], ["Predict house prices from past sales", "Supervised (regression)"], ["Detect spam from emails labelled spam/not spam", "Supervised (classification)"]],
          hints: ["Are there known answers to learn from?"],
          explanation: "Labels → supervised; no labels → unsupervised.",
        },
      ] },
    ],
  },

  /* ---------------- Python for data ---------------- */
  {
    id: "py-data", subjectId: "python-data", moduleId: "data-in-plain-python", version: 1,
    title: "Working with records in plain Python", minutes: 35,
    summary: "Tables as lists of dictionaries: filtering with comprehensions, computing column statistics, grouping and counting, and handling missing values.",
    concepts: ["record", "list of dictionaries", "comprehension", "filter", "aggregate", "grouping records", "missing value", "None"],
    blocks: [
      { type: "text", md: `Before reaching for libraries, it's worth knowing how to handle a small table in plain Python. A common shape is a **list of dictionaries**, one dictionary per row:

\`\`\`python
rows = [
    {"city": "Leeds", "temp": 14, "rain": 2.0},
    {"city": "Leeds", "temp": 16, "rain": None},
    {"city": "York",  "temp": 13, "rain": 5.5},
]
\`\`\`

**Filtering** with a comprehension:

\`\`\`python
warm = [r for r in rows if r["temp"] >= 14]
\`\`\`

**A column's values**, skipping missing ones:

\`\`\`python
rain = [r["rain"] for r in rows if r["rain"] is not None]
\`\`\`

**Grouping**: build a dictionary from each key to the rows (or totals) for it:

\`\`\`python
by_city = {}
for r in rows:
    by_city.setdefault(r["city"], []).append(r["temp"])
# {"Leeds": [14, 16], "York": [13]}
\`\`\`

### Missing values

Real data has gaps, often stored as \`None\`. Decide deliberately what to do: skip them (and say how many you skipped), or fill them in. Never let them silently become 0, because that distorts averages. Use \`is None\` to test for them; \`== 0\` and truthiness checks can't tell 0 from missing.

Libraries such as pandas do all of this faster on big tables, but they follow exactly these ideas: filter, select, group, aggregate.` },
      { type: "exercise", exercise: {
        id: "py-data-predict", kind: "predict", language: "python",
        prompt: "What does this print?",
        code: `rows = [{"n": 3}, {"n": 8}, {"n": 5}, {"n": 10}]
big = [r["n"] for r in rows if r["n"] > 4]
print(big, sum(big))`,
        answer: "[8, 5, 10] 23",
        hints: ["Keep rows whose n is more than 4, in order."],
        explanation: "8, 5 and 10 pass the filter, and they add up to 23.",
      } },
      { type: "exercise", exercise: {
        id: "py-data-mcq-missing", kind: "mcq",
        prompt: "A temperature column has values 10, None, 20. Why is replacing None with 0 before averaging a bad idea?",
        options: ["Python can't add 0", "The average becomes 10 instead of 15, inventing a freezing day that never happened", "0 is not a number", "It makes no difference"], answer: 1,
        hints: ["Compute both averages."],
        explanation: "Missing isn't zero. Skipping it gives 15; filling with 0 gives 10, a misleading result.",
      } },
      { type: "exercise", exercise: {
        id: "py-data-code-mean", kind: "code", language: "python",
        prompt: "Write `column_mean(rows, key)` returning the mean of `row[key]` over the rows, skipping rows where the value is `None` or the key is missing. Return `None` if there are no values.",
        starter: `def column_mean(rows, key):
    pass
`,
        tests: [
          { name: "simple", expr: "column_mean([{'t': 10}, {'t': 20}], 't')", expected: "15" },
          { name: "skips None", expr: "column_mean([{'t': 10}, {'t': None}, {'t': 20}], 't')", expected: "15" },
          { name: "missing key", expr: "column_mean([{'t': 4}, {'x': 1}], 't')", expected: "4", hidden: true },
          { name: "keeps zeros", expr: "column_mean([{'t': 0}, {'t': 6}], 't')", expected: "3", hidden: true },
          { name: "no values", expr: "column_mean([{'t': None}], 't')", expected: "None", hidden: true },
        ],
        hints: ["row.get(key) returns None when the key is missing.", "Collect the values that are not None, using `is not None` so zeros are kept.", "Check for an empty list before dividing."],
        solution: `def column_mean(rows, key):
    values = [r.get(key) for r in rows]
    values = [v for v in values if v is not None]
    if not values:
        return None
    return sum(values) / len(values)
`,
        explanation: "`.get` handles missing keys, `is not None` keeps genuine zeros, and returning None for an empty column avoids dividing by zero.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "py-data-cp-group", kind: "predict", language: "python",
          prompt: "What does this print?",
          code: `rows = [{"c": "a", "v": 1}, {"c": "b", "v": 5}, {"c": "a", "v": 3}]
totals = {}
for r in rows:
    totals[r["c"]] = totals.get(r["c"], 0) + r["v"]
print(totals)`,
          answer: "{'a': 4, 'b': 5}",
          hints: ["Keep a running total for each value of c.", "Dictionaries keep keys in insertion order."],
          explanation: "a gets 1 + 3 = 4 and b gets 5, and the keys appear in the order first seen.",
        },
        { id: "py-data-cp-truthy", kind: "mcq",
          prompt: "Which filter correctly keeps rows where `rain` was recorded, including days with 0 rain?",
          options: ["[r for r in rows if r['rain']]", "[r for r in rows if r['rain'] is not None]", "[r for r in rows if r['rain'] != 0]", "[r for r in rows if r['rain'] > 0]"], answer: 1,
          hints: ["0 is falsy in Python."],
          explanation: "Only `is not None` separates missing values from genuine zeros.",
        },
      ] },
    ],
  },
];

export const dataAiWalkthroughs: Record<string, Walkthrough> = {
  "la-vec-fill-ops": { approach: ["Add matching components.", "Square, add and square-root for the length.", "Multiply matching components and add for the dot product."], traps: ["Losing the minus sign on −1 × 4."] },
  "la-vec-mcq-orth": { approach: ["Compute each pair's dot product and look for zero."] },
  "la-vec-code-dot": { approach: ["Pair up matching components.", "Multiply each pair, then total the products."], traps: ["Adding the components instead of multiplying them."] },
  "la-vec-cp-sign": { approach: ["Relate the sign of the dot product to cos θ."] },
  "la-vec-cp-model": { approach: ["Compute the dot product of weights and features, then add the bias."] },
  "la-mat-fill-mv": { approach: ["Take each row in turn and dot it with the vector."] },
  "la-mat-match-effect": { approach: ["Apply each matrix to (1, 0) and (0, 1) and picture where they land."] },
  "la-mat-code-mv": { approach: ["Produce one output number per row.", "Each number is the row dotted with the vector."] },
  "la-mat-cp-shape": { approach: ["Write the shapes side by side and check that the inner numbers match."] },
  "la-mat-cp-order": { approach: ["Read a product right to left: the matrix nearest the vector acts first."] },
  "ps-desc-fill-centre": { approach: ["Sort the data first; most of the answers then fall out."] },
  "ps-desc-mcq-outlier": { approach: ["Ask which summary changes least when you add one extreme value."] },
  "ps-desc-code-median": { approach: ["Work on a sorted copy so the input is untouched.", "Find the middle position, and handle odd and even counts separately."], traps: ["Sorting the input list in place.", "Picking the wrong pair of middle elements for an even count."] },
  "ps-desc-cp-sd": { approach: ["Square each distance from the mean, add them, and divide by the count."] },
  "ps-desc-cp-match": { approach: ["Sort the four into centre measures, a spread measure and a frequency measure."] },
  "ps-dist-fill-ev": { approach: ["Multiply each outcome by its probability, then add."] },
  "ps-dist-mcq-binom": { approach: ["Count the arrangements, then multiply by the probability of one arrangement."] },
  "ps-dist-mcq-normal": { approach: ["Convert the bounds into numbers of standard deviations from the mean."] },
  "ps-dist-cp-np": { approach: ["Use the expected value of a binomial count."] },
  "ps-dist-cp-game": { approach: ["Find the expected winnings, then subtract what you paid."] },
  "ml-cls-fill-metrics": { approach: ["Write each formula down, then substitute the counts."] },
  "ml-cls-mcq-knn": { approach: ["Count the votes among the neighbours."] },
  "ml-cls-code-pr": { approach: ["Work out the two denominators.", "Divide only when a denominator is non-zero, otherwise use 0.0.", "Return the two values as a tuple."], traps: ["Swapping FP and FN between the formulas.", "Dividing by zero."] },
  "ml-cls-cp-accuracy": { approach: ["Count how many predictions are right, and how many frauds are caught."] },
  "ml-cls-cp-tradeoff": { approach: ["Decide which mistake costs more in each setting."] },
  "ml-eval-match-fit": { approach: ["Look at both the level of the scores and the gap between them."] },
  "ml-eval-mcq-test": { approach: ["Ask whether the test score is still an unbiased estimate after you've used it to choose."] },
  "ml-eval-fill-kfold": { approach: ["Split the examples into equal folds and hold one out each time."] },
  "ml-eval-cp-leak": { approach: ["For each option, ask whether the model sees anything it couldn't know when making a real prediction."] },
  "ml-eval-cp-fix": { approach: ["Ask whether each change makes the model less able to memorise."] },
  "ml-km-order": { approach: ["You need centroids before assigning, and assignments before updating."] },
  "ml-km-fill-update": { approach: ["Average each coordinate separately."] },
  "ml-km-mcq-scale": { approach: ["Compare the size of a typical difference in each feature."] },
  "ml-km-cp-trace": { approach: ["Assign every point to the nearer starting centroid.", "Then average each group."] },
  "ml-km-cp-sup": { approach: ["Check whether each task has known answers to learn from."] },
  "py-data-predict": { approach: ["Apply the filter row by row, keeping the order."] },
  "py-data-mcq-missing": { approach: ["Compute the average both ways and compare."] },
  "py-data-code-mean": { approach: ["Get each row's value safely, even when the key is absent.", "Keep only the values that are really present, zeros included.", "Handle the case where nothing is left."], traps: ["Using a truthiness test, which throws away zeros.", "Dividing by zero for an empty column."] },
  "py-data-cp-group": { approach: ["Track the dictionary after each row."] },
  "py-data-cp-truthy": { approach: ["Check which filter would wrongly drop a 0."] },
};
