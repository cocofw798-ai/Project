import type { Lesson } from "../types";

export const moreLessons: Lesson[] = [
  {
    id: "ps-probability", subjectId: "probability-statistics", moduleId: "probability-fundamentals", version: 1,
    title: "Probability, conditioning and Bayes' theorem", minutes: 40,
    summary: "Sample spaces and events, the addition rule, conditional probability, independence, and why a positive test can still mean 'probably not'.",
    concepts: ["sample space", "event", "addition rule", "conditional probability", "independence", "Bayes' theorem", "base rate"],
    blocks: [
      { type: "text", md: `A **sample space** $S$ is the set of all possible outcomes of an experiment; an **event** is a subset of it. Rolling one die: $S = \\{1,2,3,4,5,6\\}$, and "even" is the event $\\{2,4,6\\}$. When all outcomes are equally likely,

$$P(A) = \\frac{|A|}{|S|}$$

Every probability satisfies $0 \\le P(A) \\le 1$, with $P(S) = 1$, and $P(\\text{not } A) = 1 - P(A)$.

### The addition rule

For two events, $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$. We subtract the overlap because outcomes in both $A$ and $B$ were counted twice. If $A$ and $B$ cannot happen together (**mutually exclusive**), the overlap is zero.

### Conditional probability

$P(A \\mid B)$ — "the probability of A given B" — restricts attention to outcomes where $B$ happened:

$$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}, \\quad P(B) > 0$$

Events are **independent** when knowing one tells you nothing about the other: $P(A \\mid B) = P(A)$, equivalently $P(A \\cap B) = P(A)P(B)$.` },
      { type: "exercise", exercise: {
        id: "ps-p-mcq-dice", kind: "mcq",
        prompt: "Two fair six-sided dice are rolled. What is the probability that their sum is 7?",
        options: ["1/12", "1/6", "7/36", "1/2"], answer: 1,
        hints: ["How many equally likely ordered outcomes are there for two dice?", "List the pairs that sum to 7: (1,6), (2,5), …"],
        explanation: "There are 36 ordered outcomes; six of them sum to 7: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1). So P = 6/36 = 1/6.",
      } },
      { type: "exercise", exercise: {
        id: "ps-p-fill-union", kind: "fill",
        prompt: "P(A) = 0.5, P(B) = 0.4 and P(A ∩ B) = 0.2.",
        template: "P(A ∪ B) = ___",
        blanks: [["0.7", ".7", "7/10"]],
        hints: ["Use the addition rule and subtract the overlap."],
        explanation: "0.5 + 0.4 − 0.2 = 0.7.",
      } },
      { type: "text", md: `### Bayes' theorem

Rearranging the definition of conditional probability in two ways gives **Bayes' theorem**:

$$P(H \\mid E) = \\frac{P(E \\mid H)\\,P(H)}{P(E)}$$

It updates belief in a hypothesis $H$ after seeing evidence $E$. The denominator is often expanded by the law of total probability: $P(E) = P(E \\mid H)P(H) + P(E \\mid \\neg H)P(\\neg H)$.

**Worked example.** A condition affects 1% of people. A test detects it 99% of the time (sensitivity), but also gives a positive result for 5% of healthy people (false-positive rate). You test positive. How likely is it that you have the condition?

- $P(H) = 0.01$, $P(E \\mid H) = 0.99$, $P(E \\mid \\neg H) = 0.05$
- $P(E) = 0.99 \\times 0.01 + 0.05 \\times 0.99 = 0.0099 + 0.0495 = 0.0594$
- $P(H \\mid E) = 0.0099 / 0.0594 \\approx 0.167$

Only about **17%**. Because the condition is rare, false positives from the large healthy population outnumber true positives. Ignoring the prior $P(H)$ is called the **base-rate fallacy**, and it matters for every classifier you will build in machine learning.` },
      { type: "exercise", exercise: {
        id: "ps-p-code-bayes", kind: "code", language: "python",
        prompt: "Write `posterior(prior, sensitivity, false_positive_rate)` that returns $P(H \\mid E)$ for a positive test result, using Bayes' theorem and the law of total probability.",
        starter: `def posterior(prior, sensitivity, false_positive_rate):
    pass
`,
        tests: [
          { name: "worked example", expr: "round(posterior(0.01, 0.99, 0.05), 4)", expected: "0.1667" },
          { name: "perfect test", expr: "posterior(0.2, 1.0, 0.0)", expected: "1.0" },
          { name: "uninformative test", expr: "round(posterior(0.3, 0.5, 0.5), 6)", expected: "0.3", hidden: true },
          { name: "common condition", expr: "round(posterior(0.5, 0.9, 0.1), 6)", expected: "0.9", hidden: true },
        ],
        hints: [
          "Compute the overall probability of a positive result first: P(E).",
          "P(E) = sensitivity × prior + false_positive_rate × (1 − prior).",
          "Return sensitivity × prior / P(E).",
        ],
        solution: `def posterior(prior, sensitivity, false_positive_rate):
    p_e = sensitivity * prior + false_positive_rate * (1 - prior)
    return sensitivity * prior / p_e
`,
        explanation: "The numerator is the probability of a true positive; the denominator is the probability of any positive. Their ratio is the share of positives that are true.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ps-p-cp-estimate", kind: "code", language: "python",
          prompt: "Given a list of observations `rows`, each a pair `(a, b)` of booleans, write `p_a_given_b(rows)` that estimates $P(A \\mid B)$ as the fraction of rows with `b` true in which `a` is also true. Return `None` if no row has `b` true.",
          starter: `def p_a_given_b(rows):
    pass
`,
          tests: [
            { name: "half", expr: "p_a_given_b([(True, True), (False, True), (True, False)])", expected: "0.5" },
            { name: "no B", expr: "p_a_given_b([(True, False)])", expected: "None" },
            { name: "all", expr: "p_a_given_b([(True, True), (True, True)])", expected: "1.0", hidden: true },
            { name: "thirds", expr: "round(p_a_given_b([(True, True), (False, True), (False, True), (True, False)]), 4)", expected: "0.3333", hidden: true },
          ],
          hints: [
            "Conditioning on B means you only look at rows where b is True.",
            "Count rows where b is True, and among those, rows where a is True too.",
            "Guard against dividing by zero when no row has b True.",
          ],
          solution: `def p_a_given_b(rows):
    b_rows = [a for a, b in rows if b]
    if not b_rows:
        return None
    return sum(b_rows) / len(b_rows)
`,
          explanation: "This is the empirical version of $P(A \\cap B)/P(B)$: the total row count cancels, leaving count(A and B) / count(B).",
        },
        { id: "ps-p-cp-indep", kind: "mcq",
          prompt: "P(A) = 0.3, P(B) = 0.5 and P(A ∩ B) = 0.15. Are A and B independent?",
          options: ["Yes, because P(A ∩ B) = P(A)P(B)", "No, because they overlap", "No, because P(A) ≠ P(B)", "It cannot be determined"], answer: 0,
          feedback: { 1: "Independent events usually *do* overlap; mutually exclusive events are the ones that cannot." },
          hints: ["Compare P(A ∩ B) with P(A) × P(B)."],
          explanation: "0.3 × 0.5 = 0.15 = P(A ∩ B), which is exactly the independence condition.",
        },
      ] },
    ],
  },
  {
    id: "ml-linear-regression", subjectId: "machine-learning", moduleId: "linear-regression-and-gradient-descent", version: 1,
    title: "Linear regression and gradient descent", minutes: 45,
    summary: "Fitting a line to data by minimising mean squared error, derived and implemented step by step.",
    concepts: ["model", "parameters", "loss function", "mean squared error", "gradient", "learning rate", "gradient descent"],
    blocks: [
      { type: "text", md: `**Supervised learning** fits a function to examples $(x_i, y_i)$ so it can predict $y$ for new $x$. The simplest model is a straight line:

$$\\hat{y} = w x + b$$

$w$ (weight, the slope) and $b$ (bias, the intercept) are the model's **parameters**. Learning means choosing them well — so we need a precise measure of "well".

### The loss function

A **loss function** scores a choice of parameters; lower is better. For regression the standard choice is **mean squared error**:

$$L(w, b) = \\frac{1}{n} \\sum_{i=1}^{n} (\\hat{y}_i - y_i)^2 = \\frac{1}{n} \\sum_{i=1}^{n} (w x_i + b - y_i)^2$$

Each term is the squared **residual** — how far the prediction is from the truth. Squaring makes all errors positive, penalises large errors more than small ones, and gives a smooth function we can differentiate.` },
      { type: "exercise", exercise: {
        id: "ml-lr-code-mse", kind: "code", language: "python",
        prompt: "Write `mse(w, b, xs, ys)` that returns the mean squared error of the line $\\hat{y} = wx + b$ on the data. Use plain Python (no libraries).",
        starter: `def mse(w, b, xs, ys):
    pass
`,
        tests: [
          { name: "perfect fit", expr: "mse(2, 1, [0, 1, 2], [1, 3, 5])", expected: "0.0" },
          { name: "constant error", expr: "mse(0, 0, [1, 2], [1, 1])", expected: "1.0" },
          { name: "mixed residuals", expr: "mse(1, 0, [1, 2, 3], [2, 2, 2])", expected: "0.6666666666666666", hidden: true },
        ],
        hints: [
          "Loop over pairs with `zip(xs, ys)`, compute the prediction, square the difference.",
          "Sum the squared errors, then divide by the number of points.",
          "`sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs)`",
        ],
        solution: `def mse(w, b, xs, ys):
    return sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs)
`,
        explanation: "The formula maps directly to a generator expression: residual, square, average.",
      } },
      { type: "text", md: `### Gradient descent

The **gradient** of $L$ is the vector of partial derivatives $\\left(\\frac{\\partial L}{\\partial w}, \\frac{\\partial L}{\\partial b}\\right)$. It points in the direction in which $L$ increases fastest, so stepping *against* it decreases the loss. Applying the chain rule to the MSE:

$$\\frac{\\partial L}{\\partial w} = \\frac{2}{n} \\sum_{i} (\\hat{y}_i - y_i)\\, x_i \\qquad \\frac{\\partial L}{\\partial b} = \\frac{2}{n} \\sum_{i} (\\hat{y}_i - y_i)$$

(The derivative of $(wx + b - y)^2$ with respect to $w$ is $2(wx + b - y) \\cdot x$; with respect to $b$ the inner derivative is 1.)

**Gradient descent** repeats the update

$$w \\leftarrow w - \\alpha \\frac{\\partial L}{\\partial w}, \\qquad b \\leftarrow b - \\alpha \\frac{\\partial L}{\\partial b}$$

where $\\alpha$ is the **learning rate**. Too small and training crawls; too large and each step overshoots the minimum, so the loss can grow and diverge. For linear regression the MSE is *convex* (bowl-shaped), so with a suitable learning rate gradient descent approaches the single global minimum.` },
      { type: "code", language: "python", runnable: true, caption: "Gradient descent on a tiny dataset generated from y = 2x + 1.", code: `xs = [0, 1, 2, 3, 4]
ys = [1, 3, 5, 7, 9]
w, b, lr = 0.0, 0.0, 0.05

for step in range(501):
    n = len(xs)
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    dw = 2 / n * sum(e * x for e, x in zip(errors, xs))
    db = 2 / n * sum(errors)
    w, b = w - lr * dw, b - lr * db
    if step % 100 == 0:
        loss = sum(e * e for e in errors) / n
        print(f"step {step:3d}  loss {loss:8.4f}  w {w:.3f}  b {b:.3f}")` },
      { type: "exercise", exercise: {
        id: "ml-lr-mcq-lr", kind: "mcq",
        prompt: "During training the loss *increases* every step and soon becomes enormous. What is the most likely cause?",
        options: ["The learning rate is too small", "The learning rate is too large", "The data is perfectly linear", "There are too few parameters"], answer: 1,
        hints: ["Picture a ball rolling in a bowl. What happens if each step jumps further than the distance to the bottom?"],
        explanation: "With a too-large learning rate each update overshoots the minimum by more than it started away, so the loss grows and the parameters diverge. Reduce α.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "ml-lr-cp-step", kind: "code", language: "python",
          prompt: "Write `gradient_step(w, b, xs, ys, lr)` that performs **one** gradient-descent update for MSE and returns the new `(w, b)` as a tuple.",
          starter: `def gradient_step(w, b, xs, ys, lr):
    pass
`,
          tests: [
            { name: "from zero", expr: "tuple(round(v, 6) for v in gradient_step(0, 0, [1, 2], [2, 4], 0.1))", expected: "(1.0, 0.6)" },
            { name: "already optimal", expr: "gradient_step(2, 1, [0, 1, 2], [1, 3, 5], 0.1)", expected: "(2.0, 1.0)" },
            { name: "converges", expr: "(lambda f: (lambda r: (round(r[0], 2), round(r[1], 2)))(f()))(lambda: __import__('functools').reduce(lambda p, _: gradient_step(p[0], p[1], [0, 1, 2, 3], [1, 3, 5, 7], 0.05), range(2000), (0.0, 0.0)))", expected: "(2.0, 1.0)", hidden: true },
          ],
          hints: [
            "Compute the errors (prediction − truth) for every point first.",
            "dw = 2/n · Σ error·x and db = 2/n · Σ error.",
            "Return `(w - lr * dw, b - lr * db)`.",
          ],
          solution: `def gradient_step(w, b, xs, ys, lr):
    n = len(xs)
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    dw = 2 / n * sum(e * x for e, x in zip(errors, xs))
    db = 2 / n * sum(errors)
    return (w - lr * dw, b - lr * db)
`,
          explanation: "At (0, 0) with xs=[1,2], ys=[2,4]: errors are −2, −4, so dw = (2/2)(−2·1 − 4·2) = −10 and db = −6. With lr 0.1 the new parameters are (1.0, 0.6). At the optimum the errors are all zero, so the step changes nothing.",
        },
      ] },
    ],
  },
  {
    id: "sec-principles", subjectId: "security-principles", moduleId: "foundations-of-security", version: 1,
    title: "Security goals, threats and hashing", minutes: 35,
    summary: "The CIA triad, the vocabulary of threats and controls, and how cryptographic hashes protect integrity and stored passwords.",
    concepts: ["confidentiality", "integrity", "availability", "threat", "vulnerability", "risk", "control", "hash function", "salt"],
    blocks: [
      { type: "callout", tone: "info", title: "Scope", md: "Everything practical in Pawprint's security material runs on your own machine or in deliberately vulnerable, isolated training environments. Never test techniques against systems you do not own or have explicit written permission to assess." },
      { type: "text", md: `### The CIA triad

Security goals are usually expressed as three properties:

- **Confidentiality** — information is disclosed only to those authorised to see it. (Breached by: a leaked database of customer records.)
- **Integrity** — information and systems are not modified in unauthorised or undetected ways. (Breached by: an altered bank transfer amount.)
- **Availability** — authorised users can use the system when they need it. (Breached by: a service overwhelmed so legitimate users cannot connect.)

### Vocabulary

- A **vulnerability** is a weakness — a bug, misconfiguration or flawed process.
- A **threat** is a potential cause of harm that could exploit a vulnerability.
- **Risk** combines how likely harm is with how severe its impact would be.
- A **control** (or countermeasure) reduces risk: encryption, access control, backups, training, monitoring.

Good design layers controls (**defence in depth**) and grants each component only the access it needs (**least privilege**).` },
      { type: "exercise", exercise: {
        id: "sec-p-match-cia", kind: "match",
        prompt: "Match each incident to the security property it primarily violates.",
        pairs: [
          ["Exam questions are read by a student before the exam", "Confidentiality"],
          ["A grade in the records system is silently changed", "Integrity"],
          ["The course website is down during enrolment", "Availability"],
          ["A software update is replaced with a tampered version", "Integrity"],
        ],
        hints: ["Ask: was something *seen*, *changed*, or *made unusable*?"],
        explanation: "Disclosure violates confidentiality; unauthorised modification (of a grade or of software) violates integrity; denial of use violates availability.",
      } },
      { type: "text", md: `### Cryptographic hash functions

A **cryptographic hash function** such as SHA-256 maps input of any length to a fixed-length digest (256 bits for SHA-256) and is designed so that:

- it is **deterministic** — the same input always gives the same digest;
- it is **pre-image resistant** — given a digest, it is infeasible to find an input that produces it;
- it is **collision resistant** — it is infeasible to find two different inputs with the same digest;
- a tiny change in input changes the digest unpredictably (the *avalanche effect*).

Hashes support **integrity**: publish the digest of a file, and anyone can recompute it to detect modification (as long as the published digest itself is trustworthy).

### Storing passwords

Systems should never store passwords in plain text. They store a hash, then hash the attempted password at login and compare. Two refinements are essential:

1. A random, per-user **salt** is combined with the password before hashing. Identical passwords then produce different digests, and precomputed tables of common password hashes become useless.
2. Production systems use deliberately **slow, memory-hard** password-hashing functions (bcrypt, scrypt, Argon2). General-purpose hashes like SHA-256 are designed to be *fast*, which helps attackers guess billions of passwords per second.

The exercises below use SHA-256 to learn the mechanics only.` },
      { type: "code", language: "python", runnable: true, code: `import hashlib
print(hashlib.sha256(b"pawprint").hexdigest())
print(hashlib.sha256(b"pawprinT").hexdigest())   # one letter changed` },
      { type: "exercise", exercise: {
        id: "sec-p-code-sha", kind: "code", language: "python",
        prompt: "Write `sha256_hex(text)` returning the hexadecimal SHA-256 digest of the UTF-8 encoding of the string `text`.",
        starter: `import hashlib

def sha256_hex(text):
    pass
`,
        tests: [
          { name: "known digest of 'abc'", expr: "sha256_hex('abc')", expected: "'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'" },
          { name: "length", expr: "len(sha256_hex('anything at all'))", expected: "64" },
          { name: "unicode input", expr: "sha256_hex('ñ') == hashlib.sha256('ñ'.encode('utf-8')).hexdigest()", expected: "True", hidden: true },
        ],
        hints: [
          "Hash functions operate on bytes, not strings.",
          "`text.encode('utf-8')` turns a str into bytes.",
          "`hashlib.sha256(data).hexdigest()` returns the digest as hex text.",
        ],
        solution: `import hashlib

def sha256_hex(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()
`,
        explanation: "Strings must be encoded to bytes before hashing; hexdigest renders the 32-byte digest as 64 hex characters.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "sec-p-cp-verify", kind: "code", language: "python",
          prompt: "A (teaching) system stores `sha256(salt + password)` as hex. Write `verify(password, salt, stored_hex)` that returns `True` if the password is correct. Compare digests with `hmac.compare_digest` rather than `==`.",
          starter: `import hashlib, hmac

def verify(password, salt, stored_hex):
    pass
`,
          tests: [
            { name: "correct password", expr: "verify('correct horse', 'x9Q', hashlib.sha256(('x9Q' + 'correct horse').encode()).hexdigest())", expected: "True" },
            { name: "wrong password", expr: "verify('wrong', 'x9Q', hashlib.sha256(('x9Q' + 'correct horse').encode()).hexdigest())", expected: "False" },
            { name: "salt matters", expr: "verify('pw', 'a', hashlib.sha256(('b' + 'pw').encode()).hexdigest())", expected: "False", hidden: true },
          ],
          hints: [
            "Recompute the digest for the attempted password exactly as it was computed when stored.",
            "Concatenate salt then password, encode to bytes, hash, hexdigest.",
            "`return hmac.compare_digest(computed, stored_hex)`",
          ],
          solution: `import hashlib, hmac

def verify(password, salt, stored_hex):
    computed = hashlib.sha256((salt + password).encode("utf-8")).hexdigest()
    return hmac.compare_digest(computed, stored_hex)
`,
          explanation: "Verification recomputes the salted digest and compares. `compare_digest` takes time independent of where the strings first differ, avoiding a timing side channel. Real systems would use Argon2/bcrypt/scrypt instead of a single SHA-256.",
        },
        { id: "sec-p-cp-salt", kind: "mcq",
          prompt: "What is the main purpose of a per-user salt in password storage?",
          options: ["To make the hash shorter", "To make identical passwords hash differently and defeat precomputed tables", "To encrypt the password so it can be recovered", "To make login faster"], answer: 1,
          hints: ["Think about two users who both chose the password 'summer2024'."],
          explanation: "With unique salts, equal passwords produce different digests, so attackers cannot reuse precomputed hash tables or spot shared passwords. Salts are not secret and do not make hashing reversible.",
        },
      ] },
    ],
  },
  {
    id: "se-testing", subjectId: "software-testing", moduleId: "unit-testing-fundamentals", version: 1,
    title: "Unit tests and choosing test cases", minutes: 35,
    summary: "What a unit test is, the arrange–act–assert pattern, and how to pick inputs — typical, boundary and invalid — that actually find bugs. In JavaScript.",
    concepts: ["unit test", "assertion", "arrange-act-assert", "test case", "boundary value", "regression"],
    blocks: [
      { type: "text", md: `A **unit test** runs a small piece of code — usually one function — with a chosen input and checks the result with an **assertion**. A failing assertion is evidence of a bug (in the code *or* in the test's expectation).

Most tests follow **arrange – act – assert**: set up the inputs, call the code, check the outcome. Tests are valuable because they are *repeatable*: once written, they catch **regressions** — old bugs returning after later changes.

### Choosing test cases

Testing every input is impossible, so we choose inputs that are most likely to reveal mistakes:

- **Typical** values from each category of behaviour (equivalence partitions).
- **Boundary** values at the edges between categories — off-by-one errors live here.
- **Special** values: empty inputs, zero, negative numbers, very large inputs.
- **Invalid** inputs, if the specification says how they should be handled.` },
      { type: "code", language: "javascript", runnable: true, caption: "A minimal assertion helper and three tests.", code: `function assertEqual(actual, expected, name) {
  const ok = actual === expected;
  console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : \` (expected \${expected}, got \${actual})\`));
}

function isAdult(age) {
  return age > 18;           // specification: adults are 18 or older
}

assertEqual(isAdult(30), true, "typical adult");
assertEqual(isAdult(5), false, "typical child");
assertEqual(isAdult(18), true, "boundary: exactly 18");` },
      { type: "callout", tone: "key", title: "Boundaries find bugs", md: "The two typical tests pass, yet the function is wrong. Only the boundary test at exactly 18 exposes that `>` should be `>=`." },
      { type: "exercise", exercise: {
        id: "se-t-multi-boundary", kind: "multi",
        prompt: "A form accepts ages from 18 to 65 inclusive. Which inputs are **boundary values** worth testing? Select all that apply.",
        options: ["17", "18", "40", "65", "66"], answers: [0, 1, 3, 4],
        hints: ["Boundaries sit on both sides of each edge of the valid range."],
        explanation: "Test both sides of each boundary: 17/18 at the lower edge and 65/66 at the upper edge. 40 is a typical value, useful but not a boundary.",
      } },
      { type: "exercise", exercise: {
        id: "se-t-code-leap", kind: "code", language: "javascript",
        prompt: "This `isLeapYear` passes the obvious tests but is wrong. In the Gregorian calendar a year is a leap year if it is divisible by 4, **except** years divisible by 100, **unless** they are also divisible by 400. Fix the function.",
        starter: `function isLeapYear(year) {
  return year % 4 === 0;
}
`,
        tests: [
          { name: "2024 is a leap year", expr: "isLeapYear(2024)", expected: "true" },
          { name: "2023 is not", expr: "isLeapYear(2023)", expected: "false" },
          { name: "1900 is not (century)", expr: "isLeapYear(1900)", expected: "false", hidden: true },
          { name: "2000 is (divisible by 400)", expr: "isLeapYear(2000)", expected: "true", hidden: true },
          { name: "2100 is not", expr: "isLeapYear(2100)", expected: "false", hidden: true },
        ],
        hints: [
          "Which years does the current code get wrong? Try a century year such as 1900.",
          "There are three rules; check the most specific one (divisible by 400) first, then 100, then 4.",
          "`return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;`",
        ],
        solution: `function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
`,
        explanation: "The century rules are exactly the special cases the original tests never exercised — a reminder to derive tests from the specification's rules, not from the code.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "se-t-cp-clamp", kind: "code", language: "javascript",
          prompt: "Write `clamp(x, lo, hi)` returning `lo` if x < lo, `hi` if x > hi, and x otherwise. Hidden tests check the boundaries.",
          starter: `function clamp(x, lo, hi) {
}
`,
          tests: [
            { name: "inside", expr: "clamp(5, 0, 10)", expected: "5" },
            { name: "below", expr: "clamp(-3, 0, 10)", expected: "0" },
            { name: "above", expr: "clamp(42, 0, 10)", expected: "10" },
            { name: "on lower boundary", expr: "clamp(0, 0, 10)", expected: "0", hidden: true },
            { name: "on upper boundary", expr: "clamp(10, 0, 10)", expected: "10", hidden: true },
            { name: "decimals", expr: "clamp(2.5, 1, 2)", expected: "2", hidden: true },
          ],
          hints: [
            "Handle the two out-of-range cases first, then return x.",
            "`Math.min` and `Math.max` can express this in one line.",
            "`return Math.min(hi, Math.max(lo, x));`",
          ],
          solution: `function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}
`,
          explanation: "Clamping first raises x to at least lo, then lowers it to at most hi.",
        },
        { id: "se-t-cp-regression", kind: "mcq",
          prompt: "You fix a bug reported by a user. What should you do with a test reproducing that bug?",
          options: ["Delete it once the fix works", "Keep it in the suite so the bug cannot silently return", "Only run it manually before releases", "Nothing — tests are for new features"], answer: 1,
          hints: ["What is a regression?"],
          explanation: "A test that reproduces a past bug becomes a regression test: it fails if a later change reintroduces the bug.",
        },
      ] },
    ],
  },
];
