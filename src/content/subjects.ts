import type { Module, Subject } from "./types";

const slug = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
/** Module helper: id derived from the title, lessons default to none (outlined only). */
const m = (title: string, summary: string, lessons: string[] = [], topics?: string[]): Module => ({ id: slug(title), title, summary, lessons, topics });

export const SUBJECTS: Subject[] = [
  // ---------------- Shared foundations ----------------
  {
    id: "prog-fund", title: "Programming Fundamentals", level: 1, disciplines: ["cs", "ce", "se", "ai", "cyber", "ds"], prerequisites: [],
    description: "How programs represent data and make decisions: values, types, control flow, functions and recursion, practised in Python.",
    estimatedHours: 40,
    modules: [
      m("Values, variables and types", "What a variable really is, how types constrain operations, and how expressions are evaluated.", ["pf-variables"]),
      m("Control flow", "Conditionals and loops: making programs decide and repeat, and reasoning about what they will do.", ["pf-control"]),
      m("Functions and recursion", "Decomposing problems into functions, the call stack, and functions that call themselves.", ["pf-functions"]),
      m("Working with collections", "Lists, dictionaries, sets and tuples; iteration patterns; mutability and aliasing.", ["pf-lists", "pf-dicts"], ["lists", "dictionaries", "mutability"]),
      m("Errors and debugging", "Reading tracebacks, exceptions, assertions and a systematic approach to finding bugs.", ["pf-errors"], ["exceptions", "debugging"]),
    ],
  },
  {
    id: "discrete-math", title: "Discrete Mathematics", level: 1, disciplines: ["cs", "ce", "ai", "cyber"], prerequisites: [],
    description: "The mathematics of computing: logic, sets, functions, proof, counting and graphs — the language used to reason about programs and algorithms.",
    estimatedHours: 60,
    modules: [
      m("Propositional logic", "Propositions, connectives, truth tables, implication and logical equivalence.", ["dm-propositional"]),
      m("Sets, relations and functions", "Set operations, Cartesian products, relations and the properties of functions.", ["dm-sets"], ["sets", "relations", "functions"]),
      m("Proof techniques", "Direct proof, contradiction, contrapositive and mathematical induction.", ["dm-proofs"], ["induction", "contradiction"]),
      m("Combinatorics", "Counting principles, permutations, combinations and the pigeonhole principle.", ["dm-counting"], ["permutations", "combinations"]),
      m("Graph theory", "Graphs, paths, connectivity, trees and their use in modelling networks.", ["dm-graphs"], ["graphs", "trees"]),
    ],
  },
  {
    id: "data-structures", title: "Data Structures", level: 2, disciplines: ["cs", "ce", "se", "ai", "ds"], prerequisites: ["prog-fund"],
    prerequisiteNote: "You implement each structure in code, so you need functions, loops and lists from Programming Fundamentals.",
    description: "How to organise data so the operations you need are fast: stacks, queues, linked lists, trees, heaps, hash tables and graphs.",
    estimatedHours: 50, labs: ["data-structures"],
    modules: [
      m("Stacks and queues", "Two disciplined ways of storing items — last-in-first-out and first-in-first-out — and where each appears.", ["ds-stacks-queues"]),
      m("Linked lists", "Nodes and pointers, insertion and deletion without shifting, and the trade-offs versus arrays.", ["ds-linked-lists"], ["singly linked", "doubly linked"]),
      m("Trees and binary search trees", "Hierarchical data, the binary search tree invariant, traversals and the cost of imbalance.", ["ds-bst"]),
      m("Heaps and priority queues", "The heap property, sift-up/sift-down and O(log n) access to the minimum.", ["ds-heaps"], ["binary heap"]),
      m("Hash tables", "Hash functions, collisions, chaining versus open addressing, and load factor.", ["ds-hash-tables"], ["hashing"]),
      m("Graphs", "Adjacency lists and matrices, and choosing a representation.", ["ds-graphs"], ["adjacency list"]),
    ],
  },
  {
    id: "algorithms", title: "Algorithms", level: 2, disciplines: ["cs", "se", "ai", "ds"], prerequisites: ["data-structures", "discrete-math"],
    prerequisiteNote: "Algorithm analysis uses logic and counting from Discrete Mathematics, and most algorithms operate on the structures from Data Structures.",
    description: "Designing, tracing and analysing algorithms: asymptotic notation, searching, sorting, graph algorithms and dynamic programming.",
    estimatedHours: 60, labs: ["algorithms"],
    modules: [
      m("Analysing algorithms", "Counting operations, growth rates and Big-O, Big-Ω and Big-Θ notation.", ["alg-big-o"]),
      m("Searching", "Linear search, binary search and the power of halving.", ["alg-binary-search"]),
      m("Sorting", "Insertion sort, merge sort and quicksort: correctness, cost and stability.", ["alg-sorting"]),
      m("Graph algorithms", "Breadth-first and depth-first search, shortest paths and spanning trees.", ["alg-graph-search", "alg-dijkstra"], ["BFS", "DFS", "Dijkstra"]),
      m("Dynamic programming", "Overlapping subproblems, memoisation and tabulation.", ["alg-dp"], ["memoisation"]),
      m("Greedy algorithms", "When locally optimal choices give a global optimum, and how to prove it.", ["alg-greedy"]),
    ],
  },
  {
    id: "computational-complexity", title: "Computational Complexity", level: 3, disciplines: ["cs"], prerequisites: ["algorithms", "theory-computation"],
    description: "Classifying problems by the resources they need: P, NP, reductions, NP-completeness and beyond.",
    modules: [
      m("Complexity classes", "Time and space complexity classes and their relationships.", ["cc-p-np"]),
      m("Reductions and NP-completeness", "Polynomial-time reductions, Cook–Levin and classic NP-complete problems."),
      m("Coping with hardness", "Approximation, parameterised and randomised approaches."),
    ],
  },
  {
    id: "theory-computation", title: "Theory of Computation", level: 3, disciplines: ["cs"], prerequisites: ["discrete-math"],
    description: "Automata, formal languages and the limits of computation.",
    modules: [
      m("Finite automata", "DFAs, NFAs and their equivalence.", ["toc-dfa"]),
      m("Regular languages and expressions", "Regular expressions, closure properties and the pumping lemma."),
      m("Context-free grammars", "Grammars, parse trees and pushdown automata."),
      m("Turing machines and decidability", "Turing machines, the Church–Turing thesis and the halting problem."),
    ],
  },
  {
    id: "programming-languages", title: "Programming Language Theory", level: 3, disciplines: ["cs", "se"], prerequisites: ["prog-fund", "discrete-math"],
    description: "Syntax, semantics, type systems, scoping and evaluation strategies across programming paradigms.",
    modules: [
      m("Syntax and semantics", "Grammars, abstract syntax trees and operational semantics."),
      m("Type systems", "Static and dynamic typing, type inference and soundness."),
      m("Scope, binding and closures", "Lexical scope, environments and first-class functions.", ["pl-scope"]),
    ],
  },
  {
    id: "compilers", title: "Compilers", level: 4, disciplines: ["cs"], prerequisites: ["programming-languages", "theory-computation", "computer-architecture"],
    description: "How source code becomes machine code: lexing, parsing, semantic analysis, intermediate representations, optimisation and code generation.",
    modules: [
      m("Lexical analysis", "Tokens, regular expressions and finite automata in practice.", ["comp-lexing"]),
      m("Parsing", "Top-down and bottom-up parsing."),
      m("Semantic analysis", "Symbol tables and type checking."),
      m("Code generation and optimisation", "IRs, register allocation and classic optimisations."),
    ],
  },
  {
    id: "operating-systems", title: "Operating Systems", level: 2, disciplines: ["cs", "ce", "cyber"], prerequisites: ["computer-architecture", "prog-fund"],
    labs: ["operating-systems"],
    description: "How an OS shares a machine between programs: processes, scheduling, memory, virtual memory, concurrency and file systems.",
    modules: [
      m("Processes and threads", "Process state, context switches and threads.", ["os-processes"]),
      m("CPU scheduling", "FCFS, SJF, round robin and priority scheduling.", ["os-scheduling"]),
      m("Memory management and virtual memory", "Allocation, paging, page tables and TLBs.", ["os-virtual-memory"]),
      m("Concurrency and synchronisation", "Race conditions, locks, semaphores and deadlock.", ["os-concurrency"]),
      m("File systems", "Files, directories, inodes and journaling.", ["os-file-systems"]),
    ],
  },
  {
    id: "computer-architecture", title: "Computer Organisation and Architecture", level: 2, disciplines: ["cs", "ce"], prerequisites: ["digital-logic"],
    labs: ["architecture"],
    prerequisiteNote: "Registers, ALUs and control units are built from the gates and flip-flops studied in Digital Logic.",
    description: "How a processor executes instructions: data representation, instruction sets, the datapath, pipelining and the memory hierarchy.",
    modules: [
      m("Data representation", "Binary, two's complement, floating point and character encodings.", ["ca-data-representation"]),
      m("Instruction set architecture", "Instructions, addressing modes and assembly language.", ["ca-isa"]),
      m("The datapath and fetch–decode–execute", "Registers, ALU, control unit and the instruction cycle.", ["ca-fetch-execute", "ca-datapath-control"]),
      m("Pipelining", "Pipeline stages, hazards and forwarding.", ["ca-pipelining"]),
      m("Memory hierarchy and caches", "Locality, cache organisation and performance.", ["ca-caches"]),
    ],
  },
  {
    id: "database-systems", title: "Database Systems", level: 2, disciplines: ["cs", "se", "ds"], prerequisites: ["prog-fund"],
    description: "Storing and querying data reliably: the relational model, SQL, normalisation, transactions and indexing.",
    modules: [
      m("The relational model", "Relations, keys and relational algebra.", ["db-relational"]),
      m("SQL", "Queries, joins, aggregation and subqueries.", ["db-sql"]),
      m("Database design and normalisation", "Entity–relationship modelling and normal forms."),
      m("Transactions and concurrency", "ACID properties and isolation levels."),
      m("Indexing and query processing", "B-trees, hash indexes and query plans."),
    ],
  },
  {
    id: "computer-networks", title: "Computer Networks", level: 2, disciplines: ["cs", "ce", "cyber"], prerequisites: ["prog-fund"],
    labs: ["networking"],
    description: "How data moves between machines: layered models, addressing, transport protocols, DNS, HTTP and routing.",
    modules: [
      m("Layered network models", "The OSI and TCP/IP models and encapsulation.", ["net-layers"]),
      m("IP addressing and subnetting", "IPv4/IPv6 addresses, CIDR and subnet masks.", ["net-ip"]),
      m("Transport: TCP and UDP", "Ports, connections, reliability and congestion control.", ["net-transport"]),
      m("Application protocols: DNS and HTTP", "Name resolution and the request–response cycle.", ["net-dns-http"]),
      m("Routing", "Forwarding tables and routing algorithms.", ["net-routing"]),
    ],
  },
  {
    id: "distributed-systems", title: "Distributed Systems", level: 4, disciplines: ["cs", "se"], prerequisites: ["operating-systems", "computer-networks"],
    description: "Systems of cooperating machines: communication, consistency, consensus, replication and fault tolerance.",
    modules: [
      m("Communication and RPC", "Message passing, remote procedure calls and failure models."),
      m("Time, ordering and consistency", "Logical clocks and consistency models.", ["dist-clocks"]),
      m("Consensus and replication", "Leader election, Paxos/Raft concepts and replication."),
    ],
  },
  {
    id: "parallel-computing", title: "Parallel Computing", level: 4, disciplines: ["cs", "ce"], prerequisites: ["computer-architecture", "algorithms"],
    description: "Speeding up computation with many processing units: parallel models, Amdahl's law, shared memory and GPUs.",
    modules: [
      m("Parallel models and speed-up", "Work, span and Amdahl's law.", ["pc-speedup"]),
      m("Shared-memory programming", "Threads, synchronisation and data races.", ["pc-shared-memory"]),
      m("Data parallelism and GPUs", "SIMD and GPU execution models.", ["pc-gpus"]),
    ],
  },

  // ---------------- Computer Engineering ----------------
  {
    id: "digital-logic", title: "Digital Logic", level: 1, disciplines: ["ce", "cs"], prerequisites: [],
    description: "The building blocks of hardware: Boolean algebra, logic gates, combinational and sequential circuits, and finite-state machines.",
    estimatedHours: 45, labs: ["logic"],
    modules: [
      m("Boolean algebra and logic gates", "Logical operators, gates, truth tables and Boolean expressions.", ["dl-gates"]),
      m("Combinational circuits", "Adders, multiplexers, decoders and simplification with Karnaugh maps.", ["dl-combinational", "dl-kmaps"], ["adders", "multiplexers", "K-maps"]),
      m("Sequential circuits", "Latches, flip-flops, registers and counters.", ["dl-sequential"], ["flip-flops", "registers"]),
      m("Finite-state machines", "Designing controllers as Moore and Mealy machines.", ["dl-fsm"]),
    ],
  },
  {
    id: "electric-circuits", title: "Electric Circuits", level: 1, disciplines: ["ce"], prerequisites: [],
    description: "The analog side of hardware: voltage, current and resistance, circuit laws, op-amps, and the capacitors and transistors that digital gates are built from.",
    estimatedHours: 45,
    modules: [
      m("Resistive circuits and op-amps", "Ohm's and Kirchhoff's laws, voltage dividers, and amplifiers and comparators built from op-amps.", ["ec-opamps"]),
      m("Capacitors and RC circuits", "Charging, time constants and simple filters.", ["ec-rc-circuits"]),
      m("Diodes and transistors", "From p–n junctions to the MOSFET switch inside every logic gate.", ["ec-transistors"]),
    ],
  },
  {
    id: "low-level-programming", title: "Low-Level Programming", level: 2, disciplines: ["ce", "cyber", "cs"], prerequisites: ["prog-fund", "computer-architecture"],
    description: "Programming close to the machine in C and assembly: memory, pointers, the stack and calling conventions.",
    modules: [
      m("C fundamentals", "Types, memory layout and compilation.", ["ll-c-fundamentals"]),
      m("Pointers and memory", "Addresses, pointer arithmetic, the heap and the stack.", ["ll-pointers"]),
      m("Assembly and calling conventions", "Reading assembly and how function calls work.", ["ll-assembly"]),
    ],
  },
  {
    id: "embedded-systems", title: "Microprocessors and Embedded Systems", level: 3, disciplines: ["ce"], prerequisites: ["computer-architecture", "low-level-programming"],
    description: "Programming microcontrollers: I/O, interrupts, timers, buses and real-time constraints.",
    modules: [
      m("Microcontroller architecture", "Memory maps, registers and peripherals.", ["es-mcu"]),
      m("Interrupts and timers", "Interrupt handling and periodic tasks.", ["es-interrupts-timers"]),
      m("Communication buses", "UART, SPI and I²C.", ["es-buses"]),
      m("Real-time systems", "Deadlines and scheduling for embedded software.", ["es-rtos"]),
    ],
  },
  {
    id: "hdl-fpga", title: "Hardware Description Languages and FPGAs", level: 3, disciplines: ["ce"], prerequisites: ["digital-logic"],
    description: "Describing hardware in Verilog/VHDL, simulation, synthesis and FPGA implementation concepts.",
    modules: [
      m("HDL fundamentals", "Modules, signals and behavioural versus structural description.", ["hdl-verilog"]),
      m("Simulation and testbenches", "Verifying designs before synthesis.", ["hdl-testbenches"]),
      m("FPGA architecture and synthesis", "LUTs, routing and timing.", ["hdl-fpga-timing"]),
    ],
  },
  {
    id: "memory-systems", title: "Memory Systems", level: 3, disciplines: ["ce"], prerequisites: ["computer-architecture"],
    description: "SRAM, DRAM, cache design, virtual memory hardware and memory performance.",
    modules: [
      m("Memory technologies", "SRAM and DRAM cells and organisation.", ["ms-memory-tech"]),
      m("Cache design", "Associativity, replacement and write policies.", ["ms-cache-design"]),
      m("Virtual memory hardware", "MMUs and TLBs.", ["ms-vm-hardware"]),
    ],
  },
  {
    id: "hw-sw-integration", title: "Hardware–Software Integration", level: 4, disciplines: ["ce"], prerequisites: ["embedded-systems", "operating-systems"],
    description: "Device drivers, firmware, boot processes and co-design of hardware and software.",
    modules: [
      m("Device drivers", "How operating systems talk to hardware.", ["hw-device-drivers"]),
      m("Firmware and boot", "From reset vector to running operating system.", ["hw-firmware-boot"]),
    ],
  },

  // ---------------- Software Engineering ----------------
  {
    id: "oop", title: "Object-Oriented Programming", level: 2, disciplines: ["se", "cs"], prerequisites: ["prog-fund"],
    description: "Modelling programs as interacting objects: classes, encapsulation, inheritance, polymorphism and interfaces.",
    modules: [
      m("Classes and objects", "State, behaviour and identity.", ["oop-classes"]),
      m("Encapsulation", "Hiding representation behind interfaces."),
      m("Inheritance and polymorphism", "Subtyping, overriding and dynamic dispatch."),
      m("Composition and interfaces", "Preferring composition and programming to interfaces."),
    ],
  },
  {
    id: "functional-programming", title: "Functional Programming", level: 2, disciplines: ["se", "cs"], prerequisites: ["prog-fund"],
    description: "Programming with pure functions, immutability, higher-order functions and recursion.",
    modules: [
      m("Pure functions and immutability", "Referential transparency and avoiding side effects."),
      m("Higher-order functions", "map, filter, reduce and function composition.", ["fp-higher-order"]),
      m("Algebraic data types and pattern matching", "Modelling data precisely."),
    ],
  },
  {
    id: "version-control", title: "Version Control", level: 1, disciplines: ["se"], prerequisites: [],
    description: "Tracking and collaborating on code with Git: commits, branches, merging and pull requests.",
    modules: [
      m("Git fundamentals", "Repositories, the staging area and commits.", ["vc-git"]),
      m("Branching and merging", "Branches, merges, rebases and conflicts.", ["vc-branching"]),
      m("Collaboration workflows", "Remotes, pull requests and code review."),
    ],
  },
  {
    id: "software-testing", title: "Software Testing and Debugging", level: 2, disciplines: ["se"], prerequisites: ["prog-fund"],
    description: "Evidence that software works: unit tests, edge cases, test design, debugging strategy and test automation.",
    modules: [
      m("Unit testing fundamentals", "What a test is, assertions, and choosing test cases including edge cases.", ["se-testing"]),
      m("Test design techniques", "Equivalence partitioning, boundary values and coverage.", ["se-test-design"]),
      m("Debugging systematically", "Reproduce, isolate, hypothesise, verify."),
      m("Test automation and CI", "Running tests on every change."),
    ],
  },
  {
    id: "software-design", title: "Software Design and Design Patterns", level: 2, disciplines: ["se"], prerequisites: ["oop"],
    description: "Principles for maintainable code — cohesion, coupling, SOLID — and recurring design patterns.",
    modules: [
      m("Design principles", "Cohesion, coupling, abstraction and SOLID.", ["sd-principles"]),
      m("Creational and structural patterns", "Factory, builder, adapter, decorator."),
      m("Behavioural patterns", "Strategy, observer, command."),
    ],
  },
  {
    id: "requirements-methods", title: "Requirements and Development Methods", level: 2, disciplines: ["se"], prerequisites: [],
    description: "Understanding what to build and how teams build it: requirements engineering, agile and plan-driven methods.",
    modules: [
      m("Requirements engineering", "Elicitation, specification and validation of requirements."),
      m("Development methodologies", "Waterfall, iterative, Scrum and Kanban.", ["rm-methods"]),
    ],
  },
  {
    id: "software-architecture", title: "Software Architecture", level: 3, disciplines: ["se"], prerequisites: ["software-design", "database-systems"],
    description: "Structuring systems: layered, client–server, event-driven and service-oriented architectures, and quality attributes.",
    modules: [
      m("Architectural styles", "Layers, pipes and filters, events, services.", ["arch-styles"]),
      m("Quality attributes and trade-offs", "Performance, scalability, availability, maintainability."),
      m("APIs and distributed applications", "Designing interfaces between components."),
    ],
  },
  {
    id: "secure-programming", title: "Secure Programming", level: 3, disciplines: ["se", "cyber"], prerequisites: ["security-principles", "prog-fund"],
    description: "Writing software that resists misuse: input validation, injection, memory safety and secure defaults.",
    modules: [
      m("Input validation and injection", "Why untrusted input must never become code or queries."),
      m("Memory safety", "Buffer overflows and how languages prevent them.", ["sp-memory-safety"]),
      m("Secure defaults and secrets", "Least privilege and handling credentials."),
    ],
  },
  {
    id: "deployment-maintenance", title: "Deployment and Maintenance", level: 3, disciplines: ["se"], prerequisites: ["version-control", "software-testing"],
    description: "Shipping and operating software: builds, CI/CD, containers, monitoring and maintenance.",
    modules: [
      m("Build and release pipelines", "Continuous integration and delivery.", ["dep-ci-cd"]),
      m("Operating software", "Monitoring, logging and incident handling."),
    ],
  },

  // ---------------- Artificial Intelligence / Data Science ----------------
  {
    id: "probability-statistics", title: "Probability and Statistics", level: 1, disciplines: ["ai", "ds"], prerequisites: [],
    description: "Reasoning under uncertainty: probability rules, conditional probability, Bayes' theorem, distributions and statistical inference.",
    estimatedHours: 50,
    modules: [
      m("Probability fundamentals", "Sample spaces, events, conditional probability, independence and Bayes' theorem.", ["ps-probability"]),
      m("Random variables and distributions", "Discrete and continuous distributions, expectation and variance.", ["ps-distributions"]),
      m("Descriptive statistics", "Summaries of data: centre, spread and shape.", ["ps-descriptive"]),
      m("Statistical inference", "Sampling, estimation, confidence intervals and hypothesis tests."),
    ],
  },
  {
    id: "linear-algebra-ml", title: "Linear Algebra for Machine Learning", level: 1, disciplines: ["ai", "ds"], prerequisites: [],
    description: "Vectors, matrices and the operations machine learning is built on: dot products, matrix multiplication, projections and eigenvectors.",
    modules: [
      m("Vectors and dot products", "Geometric and algebraic views of vectors.", ["la-vectors"]),
      m("Matrices and linear transformations", "Matrix multiplication as composition of transformations.", ["la-matrices"]),
      m("Eigenvectors and decompositions", "Eigendecomposition, SVD and PCA."),
    ],
  },
  {
    id: "optimization", title: "Calculus and Optimisation for ML", level: 2, disciplines: ["ai"], prerequisites: ["linear-algebra-ml"],
    description: "Derivatives, gradients and the optimisation algorithms used to train models.",
    modules: [
      m("Derivatives and gradients", "Rates of change, partial derivatives and the chain rule.", ["opt-gradients"]),
      m("Gradient descent", "Minimising loss functions step by step."),
      m("Convexity and constraints", "When optimisation is easy and when it is not."),
    ],
  },
  {
    id: "search-ai", title: "Search and Knowledge Representation", level: 2, disciplines: ["ai"], prerequisites: ["algorithms"],
    description: "Classical AI: state-space search, heuristics, adversarial search, logic-based knowledge representation and planning.",
    modules: [
      m("Uninformed and informed search", "BFS, DFS, uniform-cost and A* search.", ["sai-astar"]),
      m("Adversarial search", "Minimax and alpha–beta pruning."),
      m("Knowledge representation and reasoning", "Propositional and first-order logic for AI."),
    ],
  },
  {
    id: "machine-learning", title: "Machine Learning", level: 2, disciplines: ["ai", "ds"], prerequisites: ["prog-fund", "linear-algebra-ml", "probability-statistics"],
    prerequisiteNote: "Models are written as vectors and matrices, trained with derivatives, and evaluated with probability — so these foundations come first.",
    description: "Learning from data: supervised learning (regression, classification), unsupervised learning (clustering), and model evaluation.",
    estimatedHours: 60,
    modules: [
      m("Linear regression and gradient descent", "Fitting a line, the mean squared error loss, and training by gradient descent.", ["ml-linear-regression"]),
      m("Classification", "Logistic regression, decision boundaries, k-nearest neighbours and decision trees.", ["ml-classification"]),
      m("Unsupervised learning", "k-means clustering and dimensionality reduction.", ["ml-unsupervised"]),
      m("Model evaluation and validation", "Train/test splits, cross-validation, overfitting and metrics.", ["ml-evaluation"]),
    ],
  },
  {
    id: "deep-learning", title: "Neural Networks and Deep Learning", level: 3, disciplines: ["ai"], prerequisites: ["machine-learning", "optimization"],
    description: "Neural networks from the perceptron to deep architectures: backpropagation, convolutional and recurrent networks, transformers.",
    modules: [
      m("Neural network fundamentals", "Neurons, activations and forward propagation.", ["nn-forward"]),
      m("Backpropagation", "Computing gradients with the chain rule."),
      m("Architectures", "CNNs, RNNs and attention."),
    ],
  },
  {
    id: "nlp", title: "Natural Language Processing", level: 4, disciplines: ["ai"], prerequisites: ["deep-learning"],
    description: "Representing and modelling text: tokenisation, embeddings, sequence models and language models.",
    modules: [m("Text representation", "Tokens, n-grams and embeddings.", ["nlp-text"]), m("Language models", "From n-grams to transformers.")],
  },
  {
    id: "computer-vision", title: "Computer Vision", level: 4, disciplines: ["ai"], prerequisites: ["deep-learning"],
    description: "Understanding images: filtering, features, convolutional networks, detection and segmentation.",
    modules: [m("Image fundamentals", "Pixels, filters and convolution.", ["cv-convolution"]), m("Recognition", "CNN-based classification and detection.")],
  },
  {
    id: "reinforcement-learning", title: "Reinforcement Learning", level: 4, disciplines: ["ai"], prerequisites: ["machine-learning", "probability-statistics"],
    description: "Learning by interaction: Markov decision processes, value functions, Q-learning and policy gradients.",
    modules: [m("Markov decision processes", "States, actions, rewards and policies.", ["rl-mdp"]), m("Value-based methods", "Dynamic programming and Q-learning.")],
  },
  {
    id: "responsible-ai", title: "Responsible AI", level: 3, disciplines: ["ai", "ds"], prerequisites: ["machine-learning"],
    description: "Fairness, transparency, privacy and accountability in the design and deployment of AI systems.",
    modules: [m("Bias and fairness", "Sources of bias and fairness criteria.", ["rai-fairness"]), m("Transparency and accountability", "Explainability and governance.")],
  },
  {
    id: "python-data", title: "Python for Data Science", level: 1, disciplines: ["ds"], prerequisites: ["prog-fund"],
    description: "Using Python to load, transform and summarise data: comprehensions, files, and the ideas behind NumPy and pandas.",
    modules: [
      m("Data in plain Python", "Lists of records, dictionaries, comprehensions and aggregation.", ["py-data"]),
      m("Arrays and vectorisation", "The ideas behind NumPy."),
      m("Tabular data", "DataFrames, indexing and grouping."),
    ],
  },
  {
    id: "data-wrangling", title: "Data Collection and Cleaning", level: 2, disciplines: ["ds"], prerequisites: ["python-data"],
    description: "Getting data into an analysable state: sources, formats, missing values, outliers and tidy data.",
    modules: [m("Data sources and formats", "CSV, JSON, APIs and databases."), m("Cleaning", "Missing values, types, duplicates and outliers.", ["dw-cleaning"])],
  },
  {
    id: "data-visualization", title: "Data Visualisation and Exploratory Analysis", level: 2, disciplines: ["ds"], prerequisites: ["python-data", "probability-statistics"],
    description: "Exploring data visually and numerically to form and check hypotheses.",
    modules: [m("Choosing a chart", "Matching chart forms to questions.", ["dv-charts"]), m("Exploratory data analysis", "Distributions, relationships and anomalies.")],
  },
  {
    id: "time-series", title: "Time-Series Analysis", level: 3, disciplines: ["ds"], prerequisites: ["machine-learning"],
    description: "Trend, seasonality, autocorrelation and forecasting.",
    modules: [m("Components of a time series", "Trend, seasonality and noise.", ["ts-basics"]), m("Forecasting", "Baselines, smoothing and ARIMA concepts.")],
  },
  {
    id: "data-engineering", title: "Data Engineering Fundamentals", level: 3, disciplines: ["ds", "se"], prerequisites: ["database-systems", "data-wrangling"],
    description: "Pipelines that move and transform data reliably: ETL, batch and streaming, and data quality.",
    modules: [m("Pipelines and ETL", "Extract, transform, load.", ["de-etl"]), m("Data quality", "Validation and monitoring.")],
  },

  // ---------------- Cybersecurity ----------------
  {
    id: "security-principles", title: "Security Principles", level: 1, disciplines: ["cyber", "se"], prerequisites: [],
    description: "The core ideas of information security: the CIA triad, threats and controls, least privilege, defence in depth and hashing.",
    estimatedHours: 30,
    modules: [
      m("Foundations of security", "Confidentiality, integrity, availability; threats, vulnerabilities and controls; hashing for integrity and passwords.", ["sec-principles"]),
      m("Security design principles", "Least privilege, defence in depth, fail-safe defaults and complete mediation."),
      m("Risk assessment", "Assets, likelihood, impact and treating risk."),
    ],
  },
  {
    id: "cryptography", title: "Cryptography Fundamentals", level: 2, disciplines: ["cyber", "cs"], prerequisites: ["discrete-math", "security-principles"],
    description: "Symmetric and public-key encryption, hash functions, MACs, digital signatures and key exchange — what they guarantee and what they do not.",
    modules: [
      m("Symmetric encryption", "Block ciphers, modes and keys.", ["cr-symmetric"]),
      m("Hashes and MACs", "Integrity and authenticity.", ["cr-hashes"]),
      m("Public-key cryptography", "RSA and Diffie–Hellman concepts, signatures."),
    ],
  },
  {
    id: "auth", title: "Authentication and Authorisation", level: 2, disciplines: ["cyber", "se"], prerequisites: ["security-principles"],
    description: "Proving identity and controlling access: password storage, multi-factor authentication, sessions, tokens and access-control models.",
    modules: [
      m("Authentication", "Passwords, salting, MFA and sessions.", ["au-passwords"]),
      m("Access control", "DAC, MAC, RBAC and least privilege.", ["au-access"]),
    ],
  },
  {
    id: "network-security", title: "Network Security", level: 3, disciplines: ["cyber"], prerequisites: ["computer-networks", "cryptography"],
    description: "Protecting networks: firewalls, segmentation, TLS, VPNs and intrusion detection.",
    modules: [m("Securing protocols", "TLS and VPNs."), m("Network defences", "Firewalls, segmentation and IDS.", ["ns-defences"])],
  },
  {
    id: "web-security", title: "Web Security", level: 3, disciplines: ["cyber", "se"], prerequisites: ["secure-programming", "computer-networks"],
    description: "Common web vulnerability classes and their defences, studied in deliberately vulnerable, isolated training environments.",
    modules: [m("Injection and XSS", "Causes and defences.", ["ws-injection"]), m("Session and access-control flaws", "Causes and defences.")],
  },
  {
    id: "vulnerability-analysis", title: "Vulnerability Analysis", level: 3, disciplines: ["cyber"], prerequisites: ["secure-programming", "operating-systems"],
    description: "Finding and classifying weaknesses responsibly in lab environments: CVEs, scanning concepts and code review.",
    modules: [m("Vulnerability classes", "CWE categories and severity.", ["va-classes"]), m("Responsible disclosure", "Ethics and process.")],
  },
  {
    id: "defensive-security", title: "Defensive Security and Incident Response", level: 3, disciplines: ["cyber"], prerequisites: ["network-security"],
    description: "Monitoring, detection and the incident response lifecycle.",
    modules: [m("Monitoring and detection", "Logs, alerts and SIEM concepts."), m("Incident response", "Preparation, containment, eradication and recovery.", ["ir-response"])],
  },
  {
    id: "digital-forensics", title: "Digital Forensics", level: 4, disciplines: ["cyber"], prerequisites: ["operating-systems", "defensive-security"],
    description: "Acquiring and analysing digital evidence soundly.",
    modules: [m("Evidence handling", "Chain of custody and imaging.", ["df-evidence"]), m("Analysis", "File systems and timelines.")],
  },
  {
    id: "security-architecture", title: "Security Architecture and Threat Modelling", level: 4, disciplines: ["cyber"], prerequisites: ["network-security", "auth"],
    description: "Designing secure systems: threat modelling (e.g. STRIDE), trust boundaries and risk-driven architecture.",
    modules: [m("Threat modelling", "Data-flow diagrams and STRIDE.", ["tm-stride"]), m("Secure architecture", "Trust boundaries and zero trust.")],
  },
];

export const SUBJECT_BY_ID: Record<string, Subject> = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));
