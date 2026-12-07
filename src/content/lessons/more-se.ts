import type { Lesson } from "../types";
import type { Walkthrough } from "../walkthroughs";

/** Programming languages and software engineering: scope and closures, design principles, methods, architecture and release pipelines. */
export const moreSeLessons: Lesson[] = [
  /* ---------------- Programming languages: scope and closures ---------------- */
  {
    id: "pl-scope", subjectId: "programming-languages", moduleId: "scope-binding-and-closures", version: 1,
    title: "Scope, binding and closures", minutes: 40,
    summary: "How a language decides what a name refers to: bindings and environments, lexical versus dynamic scope, shadowing, Python's LEGB rule, closures that outlive their scope, and the late-binding trap in loops.",
    concepts: ["binding", "scope", "lexical scope", "dynamic scope", "environment", "shadowing", "closure", "late binding"],
    blocks: [
      { type: "text", md: `Every time you write a name like \`total\`, the language has to answer: **which** \`total\`? The rules for that answer shape how every program behaves.

### Bindings, scope and environments

- A **binding** associates a name with something: a value, a variable's storage, a function.
- The **scope** of a binding is the part of the program where that name refers to it.
- An **environment** is the set of bindings in force at some point while the program runs. Each function call creates a new frame of bindings, linked to the frame where the function was **defined**.

### Lexical versus dynamic scope

\`\`\`text
x = "global"

def show():
    return x

def caller():
    x = "caller's"
    return show()

print(caller())
\`\`\`

- With **lexical (static) scope**, \`show\` sees the \`x\` from where it was *written*: the global. Output: \`global\`. Python, JavaScript, C, Java, Rust and almost every modern language work this way.
- With **dynamic scope**, \`show\` would see the \`x\` of whoever *called* it, the most recent binding on the call stack: \`caller's\`. Early Lisps worked like this, and so do \`local\` variables in Bash.

Lexical scope wins because you can understand a function by reading it, without knowing every place it might be called from.

### Shadowing and Python's LEGB rule

An inner binding with the same name **shadows** the outer one inside its scope. Python looks a name up in four places, in order: **L**ocal, **E**nclosing functions, **G**lobal (the module), **B**uilt-in. Shadow a built-in and it's gone in that scope: after \`list = [1, 2]\`, calling \`list("ab")\` fails.

A subtle Python rule: if a function **assigns** to a name anywhere in its body, that name is local throughout the function.

\`\`\`text
count = 0
def bump():
    count = count + 1    # UnboundLocalError: count is local here, and not yet set
\`\`\`

Declaring \`global count\` (or \`nonlocal count\` for an enclosing function's variable) tells Python to rebind the outer name instead.

### Closures

When a function is created inside another, it keeps a reference to the environment it was made in. The function plus that environment is a **closure**, and it can outlive the call that created it:

\`\`\`text
def make_counter():
    n = 0
    def tick():
        nonlocal n
        n += 1
        return n
    return tick

a = make_counter()
a(); a()      # 1, 2
b = make_counter()
b()           # 1: b has its own n
\`\`\`

Each call to \`make_counter\` creates a fresh \`n\`, so every counter is independent. Because the frame must survive after \`make_counter\` returns, languages with closures keep such environments on the heap, not the stack.

### The late-binding trap

A closure captures the **variable**, not its value at that moment:

\`\`\`text
fs = [lambda: i for i in range(3)]
[f() for f in fs]       # [2, 2, 2], not [0, 1, 2]
\`\`\`

All three lambdas share the one \`i\`, which is 2 when they finally run. Fix it by binding the current value at creation time, for example with a default argument: \`lambda i=i: i\`, or by building each function in its own call (a factory function), which gives each one its own environment.` },
      { type: "exercise", exercise: {
        id: "pl-sc-mcq-dynamic", kind: "mcq",
        prompt: "In the lesson's first example, what would print(caller()) output if the language used dynamic scope?",
        options: ["global", "caller's", "An error: x is undefined", "None"], answer: 1,
        hints: ["With dynamic scope, a free name is looked up in the most recent call that bound it."],
        explanation: "Under dynamic scope, show finds the x bound by caller, the function that called it. Lexical scope would give 'global'.",
      } },
      { type: "exercise", exercise: {
        id: "pl-sc-fill-late", kind: "fill",
        prompt: "fs = [lambda: i * 10 for i in range(4)], then [f() for f in fs].",
        template: "The result is [___, ___, ___, ___]",
        blanks: [["30"], ["30"], ["30"], ["30"]],
        hints: ["Each lambda looks up i when it's called, not when it was made.", "What is i when the loop has finished?"],
        explanation: "All four lambdas share the same i, which ends at 3, so each returns 30.",
      } },
      { type: "exercise", exercise: {
        id: "pl-sc-mcq-unbound", kind: "mcq",
        prompt: "total = 5 at module level. Inside def add(x): the only line is total = total + x. Calling add(1) raises UnboundLocalError. Why?",
        options: ["total isn't defined anywhere", "Because the function assigns to total, total is local to the whole function, and it's read before it's set", "Python doesn't allow globals in functions", "x hasn't been declared"], answer: 1,
        hints: ["Python decides whether a name is local by looking at the whole function body."],
        explanation: "Any assignment makes the name local for the entire function. The right-hand side reads that local before it has a value. 'global total' fixes it.",
      } },
      { type: "exercise", exercise: {
        id: "pl-sc-code-counter", kind: "code", language: "python",
        prompt: "Write `make_counter(start=0)` that returns a function. Each call to the returned function adds 1 to its own count and returns it. Separate counters must not share a count.",
        starter: `def make_counter(start=0):
    pass
`,
        tests: [
          { name: "counts up", expr: "(lambda c: [c(), c(), c()])(make_counter())", expected: "[1, 2, 3]" },
          { name: "independent", expr: "(lambda a, b: [a(), a(), b()])(make_counter(), make_counter())", expected: "[1, 2, 1]" },
          { name: "custom start", expr: "(lambda c: [c(), c()])(make_counter(10))", expected: "[11, 12]", hidden: true },
        ],
        hints: ["Keep the count in a variable of make_counter.", "The inner function must rebind that variable, so declare it nonlocal."],
        solution: `def make_counter(start=0):
    n = start
    def tick():
        nonlocal n
        n += 1
        return n
    return tick
`,
        explanation: "Each call to make_counter creates a new environment holding n; the returned function closes over it, so counters stay independent.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pl-sc-cp-multipliers", kind: "code", language: "python",
          prompt: "Write `make_multipliers(n)` returning a list of n functions where the k-th function (counting from 0) multiplies its argument by k. Watch out for late binding.",
          starter: `def make_multipliers(n):
    pass
`,
          tests: [
            { name: "three", expr: "[f(10) for f in make_multipliers(3)]", expected: "[0, 10, 20]" },
            { name: "none", expr: "make_multipliers(0)", expected: "[]" },
            { name: "five", expr: "[f(2) for f in make_multipliers(5)]", expected: "[0, 2, 4, 6, 8]", hidden: true },
          ],
          hints: ["A plain lambda x: k * x in a loop would see only the last k.", "Bind the current k when each function is created, for example as a default argument."],
          solution: `def make_multipliers(n):
    return [lambda x, k=k: k * x for k in range(n)]
`,
          explanation: "The default k=k is evaluated when each lambda is created, so each keeps its own value instead of sharing the loop variable.",
        },
        { id: "pl-sc-cp-shadow", kind: "fill",
          prompt: "x = 1, then def f(): x = 2; def g(): return x; return g(). Finally print(f(), x).",
          template: "It prints ___ and ___",
          blanks: [["2"], ["1"]],
          hints: ["g finds x in its enclosing function first.", "Did anything rebind the global x?"],
          explanation: "g looks in its enclosing scope and finds f's x = 2. f's x shadows the global only inside f, so the global x is still 1.",
        },
        { id: "pl-sc-cp-heap", kind: "mcq",
          prompt: "Why do languages with closures often keep some function frames on the heap rather than the stack?",
          options: ["The heap is faster", "A closure may need its defining environment after the defining call has returned, so that environment can't be popped with the stack", "Stacks can't hold integers", "To make recursion impossible"], answer: 1,
          hints: ["Think about make_counter's n after make_counter has returned."],
          explanation: "The returned function still uses n, so the frame holding n must outlive the call. Stack frames vanish on return.",
        },
      ] },
    ],
  },

  /* ---------------- Software design: principles ---------------- */
  {
    id: "sd-principles", subjectId: "software-design", moduleId: "design-principles", version: 1,
    title: "Design principles: cohesion, coupling and SOLID", minutes: 40,
    summary: "What makes code easy to change: high cohesion, low coupling, information hiding, the five SOLID principles with examples, and composition over inheritance.",
    concepts: ["cohesion", "coupling", "information hiding", "SOLID", "single responsibility principle", "open–closed principle", "Liskov substitution principle", "dependency inversion", "composition over inheritance"],
    blocks: [
      { type: "text", md: `Code is read and changed far more often than it's written. Good design is mostly about making the next change cheap and safe.

### Cohesion and coupling

- **Cohesion** is how strongly the parts *inside* a module belong together. An \`Invoice\` class that computes totals, taxes and due dates is cohesive. One that also sends emails and resizes images is not.
- **Coupling** is how much modules *depend on each other's details*. If changing how \`Order\` stores its items forces changes in five other files, they're tightly coupled.

Aim for **high cohesion, low coupling**: each module does one job well and talks to others through small, stable interfaces.

### Information hiding

David Parnas (1972): hide each design decision that's likely to change behind an interface. Callers use \`cart.total()\`, not \`cart._items\` directly; then you can change the list to a dictionary without touching them.

### SOLID

Five object-oriented principles collected by Robert C. Martin:

- **S, single responsibility**: a class should have one reason to change. A \`Report\` that both computes figures and formats PDF output changes whenever either the maths or the layout changes; split it.
- **O, open–closed**: open for extension, closed for modification. Adding a new shape shouldn't mean editing a growing \`if shape == "circle" ... elif ...\` chain; each shape should provide its own \`area()\`, and new shapes are new classes.
- **L, Liskov substitution**: a subclass must work anywhere its parent is expected. The classic failure: \`Square\` inheriting from \`Rectangle\`. Code that sets width 4 and height 5 and expects area 20 breaks when given a Square that keeps its sides equal.
- **I, interface segregation**: don't force clients to depend on methods they don't use. A printer driver shouldn't have to implement \`fax()\`.
- **D, dependency inversion**: high-level policy shouldn't depend on low-level details; both should depend on abstractions. \`OrderService\` should depend on a \`PaymentGateway\` interface, not on \`StripeClient\` directly, so it can be tested with a fake and switched to another provider.

### Composition over inheritance

Inheritance is the tightest coupling there is: a subclass depends on its parent's internals. Often it's better to **have** a part than to **be** a kind of thing. A \`Car\` that has an \`Engine\` can swap a petrol engine for an electric one at run time; a \`PetrolCar\` subclass can't.

### Other rules of thumb

- **DRY** (don't repeat yourself): every piece of knowledge should live in one place. But two pieces of code that merely *look* alike may change for different reasons; merging them couples them.
- **YAGNI** (you aren't gonna need it): don't build for imagined future needs.
- **Code smells** that hint at design trouble: very long functions, classes with dozens of fields, the same change needed in many places ("shotgun surgery"), and methods more interested in another class's data than their own ("feature envy").` },
      { type: "exercise", exercise: {
        id: "sd-pr-match-solid", kind: "match",
        prompt: "Match each SOLID principle to its meaning.",
        pairs: [["Single responsibility", "A class should have only one reason to change"], ["Open–closed", "Add behaviour by adding code, not by editing existing code"], ["Liskov substitution", "A subclass must work anywhere its parent is expected"], ["Dependency inversion", "Depend on abstractions, not concrete details"]],
        hints: ["One of them is named after a person and is about subclasses."],
        explanation: "S is one reason to change, O is extend without modifying, L is safe substitution, D is depending on interfaces.",
      } },
      { type: "exercise", exercise: {
        id: "sd-pr-mcq-lsp", kind: "mcq",
        prompt: "Square inherits from Rectangle and overrides set_width to set both sides. A function sets width 4, height 5 and asserts the area is 20. With a Square it fails. Which principle is broken?",
        options: ["Single responsibility", "Open–closed", "Liskov substitution", "Interface segregation"], answer: 2,
        hints: ["The code works for the parent but not the subclass."],
        explanation: "A Square can't be used wherever a Rectangle is expected without breaking assumptions, which is a Liskov violation. A square is a rectangle mathematically, but not behaviourally here.",
      } },
      { type: "exercise", exercise: {
        id: "sd-pr-multi-coupling", kind: "multi",
        prompt: "Which are signs of tight coupling? Choose all that apply.",
        options: ["Changing one class's private field breaks code in other files", "A class reads another class's internal list directly", "Two modules talk through a small, documented interface", "A test needs a real database and network just to check a tax calculation", "Each module can be replaced with a fake in tests"],
        answers: [0, 1, 3],
        hints: ["Tight coupling means knowing and depending on someone else's details."],
        explanation: "Reaching into internals and dragging in heavy dependencies are coupling. Small interfaces and swappable modules are the cure.",
      } },
      { type: "exercise", exercise: {
        id: "sd-pr-mcq-srp", kind: "mcq",
        prompt: "A UserManager class validates passwords, writes users to the database, sends welcome emails and builds the HTML for the profile page. What's the best first improvement?",
        options: ["Make all its methods static", "Split it into classes with one responsibility each, such as validation, storage, email and presentation", "Add more comments", "Merge it with the other classes so everything is in one place"], answer: 1,
        hints: ["How many different reasons could this class need to change?"],
        explanation: "It has at least four reasons to change. Splitting by responsibility makes each part smaller, testable and changeable on its own.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "sd-pr-cp-dip", kind: "mcq",
          prompt: "OrderService creates a StripeClient inside its constructor and calls it directly. Why is that a problem, and what's the fix?",
          options: ["It's fine: concrete classes are always clearer", "OrderService is tied to one provider and can't be tested without it; pass in an object implementing a PaymentGateway interface instead", "StripeClient should inherit from OrderService", "Make StripeClient a global variable"], answer: 1,
          hints: ["Which principle is about depending on abstractions?"],
          explanation: "Dependency inversion: depend on an interface and inject the implementation. Tests can pass a fake gateway, and switching providers doesn't touch OrderService.",
        },
        { id: "sd-pr-cp-ocp", kind: "mcq",
          prompt: "area(shape) is a long if/elif chain on shape.kind. Every new shape means editing it. Which design follows the open–closed principle?",
          options: ["Add another elif", "Give each shape class its own area() method, so a new shape is just a new class", "Store all areas in a global dictionary of constants", "Ban new shapes"], answer: 1,
          hints: ["Where should the knowledge about each shape live?"],
          explanation: "With polymorphism, adding a shape adds code without modifying existing, tested code.",
        },
        { id: "sd-pr-cp-composition", kind: "multi",
          prompt: "Why prefer composition (a Car has an Engine) over inheritance (PetrolCar is a Car)? Choose all that apply.",
          options: ["Parts can be swapped at run time", "It avoids coupling to a parent class's internals", "Behaviours can be combined without a class for every combination", "It makes code run faster", "It's required by Python"],
          answers: [0, 1, 2],
          hints: ["Think about a car that's both electric and self-driving."],
          explanation: "Composition keeps parts independent and combinable. It has nothing to do with speed or language rules.",
        },
      ] },
    ],
  },

  /* ---------------- Requirements and methods ---------------- */
  {
    id: "rm-methods", subjectId: "requirements-methods", moduleId: "development-methodologies", version: 1,
    title: "Requirements, user stories, Scrum and Kanban", minutes: 40,
    summary: "Working out what to build and organising the work: functional and non-functional requirements, user stories and acceptance criteria, waterfall versus iterative methods, Scrum's roles and events, Kanban's WIP limits and Little's law.",
    concepts: ["functional requirement", "non-functional requirement", "user story", "acceptance criteria", "waterfall model", "Scrum", "sprint", "Kanban", "WIP limit"],
    blocks: [
      { type: "text", md: `Most failed software projects don't fail because the code was bad. They fail because the team built the wrong thing, or couldn't adjust when they learned what the right thing was.

### Requirements

- A **functional requirement** says what the system must *do*: "a student can export their notes as a PDF".
- A **non-functional requirement** says how *well* it must do it, or under what constraints: performance ("search answers within 200 ms"), availability, security, accessibility, usability, privacy.

Good requirements are testable. "The app should be fast" can't be checked; "95% of page loads finish within 1 second on a 4G phone" can.

### User stories

Agile teams often write requirements as **user stories**:

> As a **student**, I want **to bookmark a lesson** so that **I can come back to it before my exam**.

Who, what, and why. Each story gets **acceptance criteria**, often in Given/When/Then form:

> **Given** I'm reading a lesson, **when** I tap the bookmark icon, **then** the lesson appears in my Saved list.

Good stories follow **INVEST**: Independent, Negotiable, Valuable, Estimable, Small and Testable. To decide what goes first, teams use **MoSCoW**: Must have, Should have, Could have, Won't have (this time).

### Waterfall versus iterative

The **waterfall** model runs phases in sequence: requirements, design, implementation, testing, deployment. It suits projects where requirements are stable and changes are very expensive (a bridge, some safety-critical systems), but feedback arrives late: users see the product only at the end.

**Iterative and incremental** methods build the product in small slices, each one working and shown to users, so the team learns and adjusts. The 2001 **Agile Manifesto** values "responding to change over following a plan".

### Scrum

Work happens in **sprints**: fixed time-boxes, usually 1 to 4 weeks, each producing a usable **increment**.

- **Roles**: the **product owner** orders the product backlog by value; the **Scrum master** coaches the team and removes obstacles; the **developers** (everyone building it) decide how to do the work.
- **Events**: **sprint planning** chooses a goal and items from the product backlog; a 15-minute **daily scrum** checks progress; the **sprint review** shows the increment to stakeholders; the **retrospective** asks how the team could work better.
- **Artifacts**: the **product backlog** (everything that might be built), the **sprint backlog** (this sprint's plan) and the **increment**.

### Kanban

Kanban has no sprints. Work items move across a board (To do → In progress → Review → Done) continuously, and each column has a **WIP limit** (work in progress): at most, say, 3 items in Review. When a column is full, people help finish what's there rather than starting more. It makes bottlenecks visible and reduces half-finished work.

**Little's law** links the numbers: average **lead time** = average **WIP** ÷ average **throughput**. With 12 items in progress and 3 finished per day, each item takes about 4 days from start to finish. Halve the WIP at the same throughput and lead time halves too.` },
      { type: "exercise", exercise: {
        id: "rm-me-multi-nfr", kind: "multi",
        prompt: "Which of these are non-functional requirements? Choose all that apply.",
        options: ["The app must load a lesson in under 1 second on a 4G phone", "A student can reset their password by email", "All data must be encrypted at rest", "Screen readers must be able to read every exercise", "A teacher can export grades as CSV"],
        answers: [0, 2, 3],
        hints: ["Is it something the system does, or a quality or constraint on how it does things?"],
        explanation: "Speed, encryption and accessibility are qualities and constraints. Resetting a password and exporting grades are features: functional requirements.",
      } },
      { type: "exercise", exercise: {
        id: "rm-me-order-scrum", kind: "order",
        prompt: "Put the Scrum events of one sprint in order.",
        items: ["Sprint planning", "Daily scrums while the work is done", "Sprint review", "Sprint retrospective"],
        hints: ["The review looks at the product; the retrospective looks at how the team worked."],
        explanation: "Plan the sprint, inspect progress daily, show the increment at the review, then improve the process at the retrospective.",
      } },
      { type: "exercise", exercise: {
        id: "rm-me-match-roles", kind: "match",
        prompt: "Match each Scrum role or artifact to its description.",
        pairs: [["Product owner", "Orders the backlog to maximise value"], ["Scrum master", "Coaches the team and removes obstacles"], ["Product backlog", "An ordered list of everything that might be built"], ["Increment", "The usable product produced by a sprint"]],
        hints: ["Two are people; two are things."],
        explanation: "The product owner decides what's most valuable, the Scrum master helps the process, the backlog holds possible work, and the increment is what's delivered.",
      } },
      { type: "exercise", exercise: {
        id: "rm-me-fill-little", kind: "fill",
        prompt: "A Kanban team has 20 items in progress on average and finishes 4 items a day.",
        template: "The average lead time is ___ days. If WIP is limited to 8 at the same throughput, it becomes ___ days.",
        blanks: [["5", "five"], ["2", "two"]],
        hints: ["Lead time = WIP ÷ throughput."],
        explanation: "20 ÷ 4 = 5 days. 8 ÷ 4 = 2 days: limiting WIP makes each item finish sooner.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "rm-me-cp-story", kind: "mcq",
          prompt: "Which is the best-written user story?",
          options: ["Implement a bookmarks table in the database", "As a student, I want to bookmark a lesson so that I can revisit it before my exam", "Bookmarks should be good", "The system shall have bookmarks"], answer: 1,
          hints: ["A story names who wants it, what they want and why."],
          explanation: "It names the user, the goal and the reason. The others are a technical task, a vague wish and a requirement with no user or purpose.",
        },
        { id: "rm-me-cp-testable", kind: "mcq",
          prompt: "Which requirement is testable?",
          options: ["The app should be fast", "Search results appear within 300 ms for 95% of queries", "The interface should be intuitive", "The system should be secure"], answer: 1,
          hints: ["Could you write a test that passes or fails?"],
          explanation: "Only the second gives a measurable target. The others need to be made specific before anyone can check them.",
        },
        { id: "rm-me-cp-waterfall", kind: "mcq",
          prompt: "When does a waterfall approach make the most sense?",
          options: ["A start-up exploring what customers want", "A project with stable, well-understood requirements where late changes are extremely costly", "A mobile game updated every week", "Any project with more than five developers"], answer: 1,
          hints: ["Waterfall's weakness is late feedback. When does that matter least?"],
          explanation: "When requirements truly won't change and rework is very expensive, careful up-front planning pays off. Where learning matters, iterative methods win.",
        },
      ] },
    ],
  },

  /* ---------------- Software architecture ---------------- */
  {
    id: "arch-styles", subjectId: "software-architecture", moduleId: "architectural-styles", version: 1,
    title: "Architectural styles and quality trade-offs", minutes: 40,
    summary: "The big shapes of software systems: layers, client–server, pipes and filters, event-driven publish–subscribe, monoliths and microservices, and how availability, latency and coupling decide between them.",
    concepts: ["software architecture", "layered architecture", "client–server", "pipes and filters", "publish–subscribe", "monolith", "microservices", "availability", "Conway's law"],
    blocks: [
      { type: "text", md: `**Software architecture** is the set of decisions that are expensive to change later: how a system is split into parts, how those parts talk, and where data lives. Most systems combine a few well-known **styles**.

### Layered

Each layer uses only the one below it: **presentation** (UI) → **business logic** → **data access** → database. Easy to understand, and each layer can change behind its interface. The risk is "pass-through" layers that add nothing, and changes that cut through every layer anyway. Network stacks are layered too.

### Client–server

Clients send requests; a server holds shared data and logic and answers them. The web is built this way. The server is the single point of truth, and a single point of failure unless it's replicated.

### Pipes and filters

Data flows through a chain of independent **filters**, each transforming its input and passing the output on through a **pipe**. Unix shells (\`cat log | grep ERROR | sort | uniq -c\`), compilers and data pipelines work like this. Filters are easy to reuse and rearrange; it fits poorly with interactive work.

### Event-driven and publish–subscribe

Components **publish** events ("order placed") to a message broker without knowing who listens; others **subscribe** to the events they care about. Adding a new reaction (send a receipt, update analytics) means adding a subscriber, not editing the publisher. The costs: the flow of control is harder to follow, and events may arrive late, twice or out of order.

### Monolith versus microservices

- A **monolith** is one deployable application. Simple to build, test and run, with fast in-process calls. As it grows, teams step on each other and everything is deployed together.
- **Microservices** split the system into small services, each owning its data and deployed independently, talking over the network. Teams can work and release independently and scale hot spots separately. The price is distributed-systems problems everywhere: network failures, latency, data spread across services, and far more to monitor.

Many successful systems start as a well-structured monolith and split out services only where there's a clear reason.

### Quality attributes and trade-offs

Architecture is chosen for **quality attributes**: performance, scalability, availability, security, modifiability, cost. They pull against each other. Caching improves latency but risks stale data; more replicas improve availability but make consistency harder.

**Availability** is the fraction of time a system works:

| Availability | Downtime per year |
|---|---|
| 99% | about 3.65 days |
| 99.9% | about 8.8 hours |
| 99.99% | about 53 minutes |

Parts **in series** (all needed) multiply: two services at 99.9% give 0.999 × 0.999 ≈ 99.8%. Redundant parts **in parallel** (any one is enough) help: two independent 99% servers give 1 − 0.01² = 99.99%.

### Conway's law

"Organisations design systems that mirror their own communication structure" (Melvin Conway, 1967). Three teams building a compiler tend to produce a three-pass compiler. Teams that want a particular architecture often organise themselves to match it.` },
      { type: "exercise", exercise: {
        id: "arch-st-match-style", kind: "match",
        prompt: "Match each example to its architectural style.",
        pairs: [["cat log | grep ERROR | sort", "Pipes and filters"], ["A browser fetching pages from a web server", "Client–server"], ["An 'order placed' event triggers receipts and analytics", "Publish–subscribe"], ["UI calls business logic, which calls data access", "Layered"]],
        hints: ["Look at how data or requests move in each example."],
        explanation: "Shell pipelines chain filters; browsers are clients of servers; events go to subscribers; layers only call downwards.",
      } },
      { type: "exercise", exercise: {
        id: "arch-st-fill-series", kind: "fill",
        prompt: "A request needs three services, each with 99.9% availability, all of them working.",
        template: "Overall availability ≈ ___%",
        blanks: [["99.7", "99.70"]],
        hints: ["Multiply 0.999 by itself three times."],
        explanation: "0.999³ ≈ 0.997, so about 99.7%: every service you depend on in series lowers availability.",
      } },
      { type: "exercise", exercise: {
        id: "arch-st-fill-downtime", kind: "fill",
        prompt: "A year has about 8,760 hours.",
        template: "99.9% availability allows about ___ hours of downtime a year.",
        blanks: [["8.76", "8.8", "9"]],
        hints: ["0.1% of 8,760."],
        explanation: "8,760 × 0.001 = 8.76 hours.",
      } },
      { type: "exercise", exercise: {
        id: "arch-st-mcq-monolith", kind: "mcq",
        prompt: "A team of four is building a new study app with uncertain features. Which architecture fits best to start?",
        options: ["Twenty microservices, one per feature", "A well-structured monolith with clear internal modules", "Pipes and filters", "One service per developer"], answer: 1,
        hints: ["What do microservices cost, and does a team of four need what they offer?"],
        explanation: "Microservices pay off with many teams and clear boundaries. A small team still learning the domain moves faster with a modular monolith, splitting later if needed.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "arch-st-cp-parallel", kind: "fill",
          prompt: "Two independent servers each have 99% availability. The system works if either one does.",
          template: "Overall availability = ___%",
          blanks: [["99.99"]],
          hints: ["The system fails only if both fail: 0.01 × 0.01."],
          explanation: "1 − 0.01² = 0.9999 = 99.99%. Redundancy in parallel multiplies the failure chances, not the success chances.",
        },
        { id: "arch-st-cp-events", kind: "multi",
          prompt: "What are real costs of an event-driven, publish–subscribe design? Choose all that apply.",
          options: ["It's harder to follow what happens after an event", "Events can be delivered late, twice or out of order", "Publishers must know every subscriber", "Adding a new reaction requires editing the publisher"],
          answers: [0, 1],
          hints: ["Two of the options describe the opposite of how pub–sub works."],
          explanation: "Decoupling makes flows harder to trace and delivery less predictable. Not knowing the subscribers, and adding them without touching publishers, are its benefits.",
        },
        { id: "arch-st-cp-conway", kind: "mcq",
          prompt: "A company has separate frontend, backend and database teams who rarely talk. According to Conway's law, what system are they likely to build?",
          options: ["A single tightly integrated module", "Three layers with narrow interfaces between them, matching the teams", "A peer-to-peer network", "Microservices split by business feature"], answer: 1,
          hints: ["The system mirrors the communication structure."],
          explanation: "Each team owns a layer, and the interfaces between layers mirror the limited communication between teams.",
        },
      ] },
    ],
  },

  /* ---------------- Deployment: CI/CD ---------------- */
  {
    id: "dep-ci-cd", subjectId: "deployment-maintenance", moduleId: "build-and-release-pipelines", version: 1,
    title: "Continuous integration, delivery and safe releases", minutes: 40,
    summary: "How teams ship changes many times a day without breaking things: continuous integration, pipeline stages, building once and promoting artifacts, semantic versioning, and release strategies such as blue–green, canary and feature flags.",
    concepts: ["continuous integration", "continuous delivery", "build pipeline", "build artifact", "semantic versioning", "blue–green deployment", "canary release", "feature flag", "rollback"],
    blocks: [
      { type: "text", md: `Releasing software used to be a rare, stressful event. Modern teams release many times a day, and it's safer, because each change is small and every step is automated.

### Continuous integration

**Continuous integration** (CI) means everyone merges their work into the main branch often, at least daily, and every merge triggers an automated **build and test**. Integration problems show up within minutes, while the change is small and fresh in mind, instead of weeks later in a painful "merge week". The rule that makes it work: if the main build breaks, fixing it comes before anything else.

### The pipeline

A **build pipeline** runs every change through stages, fastest and cheapest first, so most problems fail early:

1. **Build**: compile, install dependencies.
2. **Unit tests** and **static analysis** (linting, type checking, security scanning).
3. **Package** a **build artifact**: a container image, a binary, an app bundle, with a version.
4. **Integration and end-to-end tests** against a staging environment.
5. **Deploy to production**, then check it's healthy.

**Build once, deploy many**: the exact artifact that passed the tests is the one promoted to production. Rebuilding for production would mean shipping something never tested.

### Delivery versus deployment

- **Continuous delivery**: every change that passes the pipeline *could* go to production at the push of a button.
- **Continuous deployment**: every change that passes *does* go to production automatically.

### Semantic versioning

A version **MAJOR.MINOR.PATCH** tells users what changed:

- **PATCH** (1.4.2 → 1.4.3): bug fixes only, nothing else changes.
- **MINOR** (1.4.2 → 1.5.0): new features that don't break existing users.
- **MAJOR** (1.4.2 → 2.0.0): breaking changes.

Bumping a number resets the ones to its right to 0.

### Releasing safely

Tests can't catch everything, so releases are designed to limit damage:

- **Rolling update**: replace servers a few at a time.
- **Blue–green deployment**: run the new version (green) beside the old (blue), then switch traffic over in one step. Switching back is just as quick.
- **Canary release**: send a small share of traffic, say 5%, to the new version and watch error rates and latency before going further. The name comes from canaries that warned miners of gas.
- **Feature flags**: ship code switched off, then turn features on for some users (or off again) without deploying. Deployment and release become separate decisions.

Whatever the strategy, have a fast, rehearsed **rollback**, and make database changes backwards-compatible so the old version can still run against the new schema.

**Infrastructure as code** (Terraform, Kubernetes manifests) keeps servers and configuration in version control too, so environments can be rebuilt and reviewed like code.` },
      { type: "exercise", exercise: {
        id: "dep-ci-order-pipeline", kind: "order",
        prompt: "Put these pipeline stages in a sensible order.",
        items: ["Build and install dependencies", "Run unit tests and linting", "Package a versioned artifact", "Run end-to-end tests in staging", "Deploy the same artifact to production"],
        hints: ["Fast, cheap checks come first; production comes last."],
        explanation: "Cheap checks fail fast; the artifact is built once and the same one goes through staging to production.",
      } },
      { type: "exercise", exercise: {
        id: "dep-ci-fill-semver", kind: "fill",
        prompt: "A library is at version 2.7.3.",
        template: "A bug fix makes it ___. A new backwards-compatible feature makes it ___. Removing a public function makes it ___.",
        blanks: [["2.7.4"], ["2.8.0"], ["3.0.0"]],
        hints: ["Bumping one number resets everything to its right to 0."],
        explanation: "Fixes bump PATCH, compatible features bump MINOR (resetting PATCH), breaking changes bump MAJOR (resetting both).",
      } },
      { type: "exercise", exercise: {
        id: "dep-ci-match-release", kind: "match",
        prompt: "Match each release strategy to how it works.",
        pairs: [["Blue–green", "Run old and new side by side, then switch all traffic at once"], ["Canary", "Send a small share of traffic to the new version first and watch"], ["Rolling update", "Replace servers a few at a time"], ["Feature flag", "Ship code switched off and turn it on without deploying"]],
        hints: ["Which one doesn't involve deploying anything to turn on?"],
        explanation: "Blue–green flips traffic, canary samples it, rolling replaces gradually, and flags separate release from deployment.",
      } },
      { type: "exercise", exercise: {
        id: "dep-ci-mcq-delivery", kind: "mcq",
        prompt: "What's the difference between continuous delivery and continuous deployment?",
        options: ["There isn't one", "In delivery, every passing change is ready to release at the push of a button; in deployment, every passing change goes live automatically", "Delivery is for mobile apps, deployment for websites", "Deployment skips the tests"], answer: 1,
        hints: ["Who decides when a passing change goes live?"],
        explanation: "Both run the full pipeline. Delivery keeps a human decision before production; deployment removes it.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "dep-ci-cp-bump", kind: "code", language: "python",
          prompt: "Write `bump(version, change)` where `version` is a string like `'1.4.2'` and `change` is `'major'`, `'minor'` or `'patch'`. Return the new version string following semantic versioning.",
          starter: `def bump(version, change):
    pass
`,
          tests: [
            { name: "patch", expr: "bump('1.4.2', 'patch')", expected: "'1.4.3'" },
            { name: "minor resets patch", expr: "bump('1.4.2', 'minor')", expected: "'1.5.0'" },
            { name: "major resets both", expr: "bump('1.4.2', 'major')", expected: "'2.0.0'" },
            { name: "two digits", expr: "bump('0.9.19', 'patch')", expected: "'0.9.20'", hidden: true },
            { name: "minor past nine", expr: "bump('3.9.4', 'minor')", expected: "'3.10.0'", hidden: true },
          ],
          hints: ["Split on '.' and convert the parts to integers.", "Increase the right part and set the parts to its right to 0.", "Join them back with '.'."],
          solution: `def bump(version, change):
    major, minor, patch = (int(p) for p in version.split("."))
    if change == "major":
        major, minor, patch = major + 1, 0, 0
    elif change == "minor":
        minor, patch = minor + 1, 0
    else:
        patch += 1
    return f"{major}.{minor}.{patch}"
`,
          explanation: "Treat the parts as numbers, not characters, so 9 becomes 10 rather than wrapping, and reset everything to the right of the bumped part.",
        },
        { id: "dep-ci-cp-build-once", kind: "mcq",
          prompt: "Why should the artifact deployed to production be the exact one that passed the tests, rather than a fresh build?",
          options: ["Fresh builds are slower", "A rebuild could differ (new dependency versions, different settings), so production would run something never tested", "Production servers can't compile code", "It saves disk space"], answer: 1,
          hints: ["Are two builds of the same commit guaranteed to be identical?"],
          explanation: "Promoting one tested artifact guarantees that what was tested is what ships.",
        },
        { id: "dep-ci-cp-canary", kind: "mcq",
          prompt: "A canary release at 5% shows error rates three times higher than the old version. What should happen?",
          options: ["Increase to 50% to get more data", "Stop the rollout and roll the canary back, then investigate", "Ignore it: 5% of users don't matter", "Deploy to everyone and fix it later"], answer: 1,
          hints: ["What is the canary for?"],
          explanation: "The canary's job is to catch problems while they affect few users. A clear regression means roll back and investigate.",
        },
      ] },
    ],
  },
];

export const moreSeWalkthroughs: Record<string, Walkthrough> = {
  "pl-sc-mcq-dynamic": { approach: ["Under dynamic scope, find the most recent active call that bound x."] },
  "pl-sc-fill-late": { approach: ["Ask when each lambda reads i, and what i is at that moment."] },
  "pl-sc-mcq-unbound": { approach: ["Check whether the function assigns to total anywhere, and what that means for reads of total."] },
  "pl-sc-code-counter": { approach: ["Store the count in the outer function.", "Declare it nonlocal in the inner function so it can be updated.", "Return the inner function."], traps: ["Keeping the count in a global, so counters share it."] },
  "pl-sc-cp-multipliers": { approach: ["Build one function per k.", "Make sure each function keeps the k it was created with."], traps: ["A plain loop variable captured by every lambda."] },
  "pl-sc-cp-shadow": { approach: ["Resolve x inside g by looking outwards one scope at a time.", "Then check whether the global was ever rebound."] },
  "pl-sc-cp-heap": { approach: ["Think about what make_counter's returned function still needs after make_counter returns."] },

  "sd-pr-match-solid": { approach: ["Match each letter's keyword: responsibility, open, substitution, inversion."] },
  "sd-pr-mcq-lsp": { approach: ["Ask which principle is about using a subclass in place of its parent."] },
  "sd-pr-multi-coupling": { approach: ["For each option, ask whether one part depends on another's details."] },
  "sd-pr-mcq-srp": { approach: ["Count the separate reasons this class might need to change."] },
  "sd-pr-cp-dip": { approach: ["Think about how you'd test OrderService, and what would need to change to switch providers."] },
  "sd-pr-cp-ocp": { approach: ["Find the option where a new shape needs no edits to existing code."] },
  "sd-pr-cp-composition": { approach: ["Picture building cars with every combination of engine and driving system both ways."] },

  "rm-me-multi-nfr": { approach: ["Sort each into 'a feature the system has' or 'a quality or constraint'."] },
  "rm-me-order-scrum": { approach: ["Planning starts the sprint; separate looking at the product from looking at the process."] },
  "rm-me-match-roles": { approach: ["Separate the people from the things, then match by purpose."] },
  "rm-me-fill-little": { approach: ["Divide WIP by throughput for each case."] },
  "rm-me-cp-story": { approach: ["Look for who, what and why."] },
  "rm-me-cp-testable": { approach: ["Ask of each: could a test pass or fail against it?"] },
  "rm-me-cp-waterfall": { approach: ["Consider when late feedback costs least."] },

  "arch-st-match-style": { approach: ["Trace how data or requests flow in each example."] },
  "arch-st-fill-series": { approach: ["Multiply the availabilities of parts that are all needed."] },
  "arch-st-fill-downtime": { approach: ["Take the unavailable fraction of the hours in a year."] },
  "arch-st-mcq-monolith": { approach: ["Weigh what microservices cost against what a small team gains."] },
  "arch-st-cp-parallel": { approach: ["Compute the chance that both fail, then subtract from 1."] },
  "arch-st-cp-events": { approach: ["Separate real drawbacks from claims that describe the opposite of pub–sub."] },
  "arch-st-cp-conway": { approach: ["Map the teams onto parts of the system."] },

  "dep-ci-order-pipeline": { approach: ["Order from fastest and cheapest to slowest and riskiest."] },
  "dep-ci-fill-semver": { approach: ["Decide which part each change bumps, then reset the parts to its right."] },
  "dep-ci-match-release": { approach: ["Ask for each strategy how traffic reaches the new version."] },
  "dep-ci-mcq-delivery": { approach: ["Find who or what decides when a passing change goes live."] },
  "dep-ci-cp-bump": { approach: ["Split and convert to integers.", "Bump the requested part and zero the parts to its right.", "Join back into a string."], traps: ["Comparing or incrementing parts as strings.", "Forgetting to reset the lower parts."] },
  "dep-ci-cp-build-once": { approach: ["Ask whether two builds of the same commit must be identical."] },
  "dep-ci-cp-canary": { approach: ["Recall what a canary is meant to catch, and when."] },
};
