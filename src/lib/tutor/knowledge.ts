import { LESSONS, LESSON_BY_ID, SUBJECT_BY_ID } from "@/content";
import { GLOSSARY, GLOSSARY_FORMS, type GlossaryEntry } from "@/content/glossary";
import type { Exercise } from "@/content/types";

/**
 * Retrieval over Pawprint's own lesson content: lessons are cut into passages
 * (paragraph groups, callouts, exercise explanations, glossary entries) and
 * ranked with BM25. Everything the built-in tutor says about a topic comes from
 * here, with a link back to the source.
 */

const STOP = new Set(("a an the and or but if then else of to in on at by for with from into onto as is are was were be been being it its this that these those " +
  "i me my you your we our they them their he she his her do does did doing done have has had can could would should will shall may might must " +
  "what whats which who whom whose when where why how there here than so such too very just also only not no yes about over under again more most " +
  "some any each every all both few many much own same other another up down out off am im ive dont doesnt didnt cant isnt arent wasnt " +
  "please explain tell show give mean means meaning define definition know understand get got make let lets use used using one two thing things like really").split(" "));

export function stem(w: string): string {
  if (w.length <= 4) return w;
  for (const suf of ["ations", "ation", "ingly", "ings", "ing", "edly", "ies", "ied", "ers", "er", "ed", "es", "ly", "s"]) {
    if (w.endsWith(suf) && w.length - suf.length >= 3) {
      const base = w.slice(0, -suf.length);
      return suf === "ies" || suf === "ied" ? base + "y" : base;
    }
  }
  return w;
}

export function terms(s: string): string[] {
  return s.toLowerCase().normalize("NFKD")
    .replace(/[`*_#>|$\\]/g, " ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/[\s-]+/)
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map(stem);
}

export type Passage = {
  id: string;
  lessonId: string;
  /** Short label shown with the citation, e.g. "Functions · Return values". */
  label: string;
  text: string;
  kind: "text" | "callout" | "explanation" | "glossary";
};

function stripMd(md: string) {
  return md.replace(/```[\s\S]*?```/g, " ").replace(/\$\$?([^$]+)\$\$?/g, "$1").replace(/[`*_>#]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

function exercisesOf(blocks: (typeof LESSONS)[number]["blocks"]): Exercise[] {
  return blocks.flatMap((b) => (b.type === "exercise" ? [b.exercise] : b.type === "checkpoint" ? b.exercises : []));
}

function buildPassages(): Passage[] {
  const out: Passage[] = [];
  for (const l of LESSONS) {
    let heading = l.title;
    let n = 0;
    for (const b of l.blocks) {
      if (b.type === "text") {
        // Split long text blocks at ### headings and blank lines, keeping paragraphs together under their heading.
        const parts = b.md.split(/\n(?=### )/);
        for (const part of parts) {
          const h = /^### (.+)$/m.exec(part);
          if (h) heading = h[1].trim();
          const paras = part.replace(/^### .+$/m, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
          // group into ~2 paragraph passages so each citation is focused
          for (let i = 0; i < paras.length; i += 2) {
            const text = paras.slice(i, i + 2).join("\n\n");
            if (stripMd(text).trim().length < 40) continue;
            out.push({ id: `${l.id}#${n++}`, lessonId: l.id, label: heading === l.title ? l.title : `${l.title} · ${heading}`, text, kind: "text" });
          }
        }
      } else if (b.type === "callout") {
        out.push({ id: `${l.id}#${n++}`, lessonId: l.id, label: `${l.title}${b.title ? ` · ${b.title}` : ""}`, text: (b.title ? `**${b.title}.** ` : "") + b.md, kind: "callout" });
      }
    }
    for (const ex of exercisesOf(l.blocks)) {
      if (ex.explanation.length > 60) out.push({ id: `${l.id}#ex-${ex.id}`, lessonId: l.id, label: `${l.title} · exercise explanation`, text: ex.explanation, kind: "explanation" });
    }
  }
  for (const g of GLOSSARY) {
    out.push({ id: `glossary:${g.term}`, lessonId: g.lessonId, label: `${LESSON_BY_ID[g.lessonId]?.title ?? "Glossary"} · ${g.term}`, text: `**${g.term}**: ${g.plain}`, kind: "glossary" });
  }
  return out;
}

type Index = { passages: Passage[]; tf: Map<string, number>[]; len: number[]; df: Map<string, number>; avg: number };
let index: Index | null = null;

function getIndex(): Index {
  if (index) return index;
  const passages = buildPassages();
  const df = new Map<string, number>();
  const tf: Map<string, number>[] = [];
  const len: number[] = [];
  for (const p of passages) {
    const ts = terms(`${p.label} ${stripMd(p.text)}`);
    const m = new Map<string, number>();
    for (const t of ts) m.set(t, (m.get(t) ?? 0) + 1);
    for (const t of m.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    tf.push(m);
    len.push(ts.length);
  }
  index = { passages, tf, len, df, avg: len.reduce((a, b) => a + b, 0) / Math.max(1, len.length) };
  return index;
}

export type Retrieved = { passage: Passage; score: number; matched: number };

/** BM25 ranking. `boostLesson` nudges passages from the lesson the learner is on. */
export function retrieve(query: string, opts: { limit?: number; boostLesson?: string; kinds?: Passage["kind"][] } = {}): Retrieved[] {
  const { limit = 3, boostLesson, kinds } = opts;
  const q = [...new Set(terms(query))];
  if (!q.length) return [];
  const ix = getIndex();
  const N = ix.passages.length;
  const k1 = 1.3, b = 0.72;
  const res: Retrieved[] = [];
  ix.passages.forEach((p, i) => {
    if (kinds && !kinds.includes(p.kind)) return;
    let s = 0, matched = 0;
    for (const t of q) {
      const f = ix.tf[i].get(t);
      if (!f) continue;
      matched++;
      const idf = Math.log(1 + (N - (ix.df.get(t) ?? 0) + 0.5) / ((ix.df.get(t) ?? 0) + 0.5));
      s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * ix.len[i] / ix.avg));
    }
    if (!s) return;
    // Prefer passages covering more of the question, and the current lesson.
    s *= 0.5 + matched / q.length;
    if (boostLesson && p.lessonId === boostLesson) s *= 1.35;
    res.push({ passage: p, score: s, matched });
  });
  res.sort((a, b2) => b2.score - a.score);
  // one passage per (lesson, kind) unless nothing else is left
  const seen = new Set<string>();
  const out: Retrieved[] = [];
  for (const r of res) {
    const key = r.passage.lessonId + r.passage.kind;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

/* ---------- Concept detection in free text ---------- */

/** Common English words that are also concept names: only matched when asked about directly. */
const WEAK = new Set(["incident", "incidents", "contain", "isolation", "forensic", "forensics", "imaging", "volatility", "severity", "patching", "spoof", "tamper", "tampered", "segmentation", "triage", "trend", "trends", "batch", "lag", "lags", "forecast", "forecasting", "streaming", "tidy", "warehouse", "seasonal", "smoothing", "bins", "duplicates", "wrangling", "lineage", "coerce", "watermark", "neuron", "neurons", "unit", "perceptron", "activation", "inference", "embedding", "embeddings", "vocab", "channels", "kernel", "padding", "strides", "proxy", "proxies", "policy", "policies", "π", "reward", "rewards", "exploration", "exploitation", "gamma", "fairness", "calibration", "calibrated", "frontier", "fringe", "heuristics", "admissible", "differentiate", "convolve", "h(n)", "∂", "a*", "selection rate", "selection rates", "momentum", "minibatch", "mini-batch", "word counts", "rgb", "idf", "term frequency", "tokenise", "tokenize", "unigram", "feature map", "feature maps", "goal test", "search problem", "binding", "bindings", "environment", "environments", "shadowing", "shadows", "shadowed", "architecture", "layers", "artifact", "artefact", "canary", "sprint", "sprints", "increment", "waterfall", "agile", "ci", "cd", "semver", "monolithic", "has-a", "is-a", "breaking change", "version number", "roll back", "rolling back", "stand-up", "standup", "retrospective", "lead time", "work in progress", "soa", "quality attribute", "quality attributes", "architectural style", "nonlocal", "lsp", "srp", "ocp", "dip", "user stories", "invest", "moscow", "conway", "client server", "automaton", "automata", "alphabet", "token", "tokens", "relaxation", "drift", "causality", "certificate", "front end", "back end", "parser", "parsing", "scanner", "lexer", "regex", "rust", "dep", "rop", "sat", "npc", "ast", "longest match", "reduce to", "reducing to", "delta function", "δ", "final state", "final states", "code generation", "directory", "directories", "folder", "folders", "router", "routers", "cookie", "cookies", "resolver", "stateless", "get", "post", "fd", "fds", "durability", "next hop", "next-hop", "link state", "link-state", "distance vector", "distance-vector", "padlock", "hostname", "host name", "subdomain", "ssl", "404", "200 ok", "dfs", "dag", "dags", "digraph", "deadline", "deadlines", "real-time", "reduction", "reductions", "warp", "warps", "wavefront", "wavefronts", "lockstep", "driver", "drivers", "firmware", "atomic", "atomics", "cas", "brick", "bricked", "coalescing", "speed up", "jitter", "watchdog", "efi", "pcie", "omp", "scalability", "cuda", "gpu", "gpus", "crt0", "bss", "work span", "zephyr", "sse", "avx", "boot process", "boot sequence", "vector instructions", "kernel launch", "work stealing", "simulation", "simulator", "waveform", "waveforms", "transistor", "transistors", "harvard", "von neumann", "tau", "τ", "farad", "farads", "led", "leds", "rectifier", "initial begin", "debounce", "write back", "write-back", "saturation", "saturates", "saturated", "rail", "rails", "ways", "single-cycle", "4-way", "2-way", "associativity", "golden rules", "local miss rate", "L1 cache", "L2 cache", "L3 cache", "datapaths", "refresh", "refreshing", "flash", "setup", "hold", "routing", "placement", "duplex", "baud", "non-volatile", "page", "pages", "lock", "locks", "timer", "timers", "blocking", "always @", "posedge", "free", "address", "addresses", "immediate", "bubble", "compile", "macro", "macros", "assembly", "ub", "abi", "and", "or", "not", "if", "else", "elif", "for", "given", "statement", "value", "type", "types", "return", "returning", "loop", "iteration", "event", "events",
  "model", "models", "control", "controls", "range", "bit", "bits", "sort", "root", "node", "nodes", "height", "depth", "stable", "boundary", "risk", "prior", "bias", "weight", "weights",
  "assert", "salt", "hash", "threat", "threats", "leaf", "leaves", "tree", "trees", "loss", "function", "functions", "def", "parameter", "parameters", "argument", "arguments",
  "equivalent", "universal", "balanced", "unbalanced", "precondition", "invariant", "conditional", "condition", "boolean", "implies", "in place", "in-place", "omega", "theta", "=", "%", "//",
  "push", "pop", "stacks", "queues", "hashing", "weakness", "alpha", "step size", "objective", "assign", "regression", "regressions",
  // Everyday words that are also glossary terms: only matched when asked about directly.
  "string", "strings", "text", "str", "int", "float", "list", "lists", "array", "index", "slice", "call", "calls", "calling", "invoke", "error", "errors", "crash", "comment", "comments",
  "#", "==", "+=", "comparison", "counter", "counting", "membership", "break", "continue", "top", "front", "peek", "pointer", "reference", "child", "children", "parent", "parents",
  "edge", "edges", "level", "levels", "chain", "traversal", "trace", "algorithm", "algorithms", "constant", "linear", "quadratic", "exponential", "mid", "lo", "hi", "interval", "swap",
  "merge", "merging", "exchange", "gate", "gates", "adder", "majority", "inverse", "chance", "outcome", "outcomes", "complement", "union", "intersection", "disjoint", "likelihood",
  "posterior", "recall", "feature", "features", "label", "labels", "target", "targets", "prediction", "predictions", "train", "training", "fit", "fitting", "learning", "slope",
  "intercept", "epoch", "converge", "diverge", "encode", "decode", "bytes", "fingerprint", "checksum", "login", "bug", "bugs", "fault", "defect", "debug", "tests", "spec",
  "requirements", "refactor", "clean up", "collision", "digest", "partitioning", "learning", "none", "null", "trace", "hangs", "never stops", "timeout", "overfit", "converges", "diverges", "fault",
  // Everyday words used as terms by the later lessons.
  "key", "keys", "set", "sets", "map", "filter", "filtering", "reduce", "fold", "state", "states", "path", "paths", "cycle", "cycles", "table", "tables", "row", "rows", "head",
  "role", "roles", "mode", "shape", "record", "records", "hit", "miss", "port", "ports", "branch", "branches", "commit", "commits", "class", "classes", "object", "objects", "self",
  "instance", "instances", "attribute", "attributes", "method", "methods", "degree", "graph", "graphs", "relation", "relations", "process", "processes", "thread", "threads",
  "transition", "transitions", "clock", "register", "registers", "cache", "frame", "frames", "packet", "packets", "header", "headers", "protocol", "session", "sessions",
  "permission", "permissions", "mean", "average", "median", "accuracy", "precision", "matrix", "vector", "vectors", "norm", "magnitude", "aggregate", "comprehension", "connected",
  "carry", "decoder", "binary", "byte", "overflow", "bucket", "buckets", "closure", "composition", "lambda", "column", "columns", "scalar", "identity", "threshold", "skew",
  "skewed", "variance", "outlier", "outliers", "scaling", "starve", "starving", "starvation", "handshake", "retransmit", "resend", "broadcast", "constructor", "init", "plain text",
  "escaping", "staging", "diff", "dimensions", "length", "elbow", "centroid", "leakage", "grouping", "group by", "subset", "union of", "mask", "netmask", "dictionary", "visited"]);

const UPPER_ONLY = new Set(["and", "or", "not", "nand", "nor", "xor"]);

export type ConceptMention = { entry: GlossaryEntry; form: string; at: number };

/** Concepts mentioned in a message, longest surface form first, no overlaps. */
export function findConcepts(text: string, opts: { allowWeak?: boolean } = {}): ConceptMention[] {
  const lower = " " + text.toLowerCase().replace(/[’']/g, "'").replace(/[?!.,;:()"]/g, " ").replace(/\s/g, " ") + " ";
  const taken: [number, number][] = [];
  const out: ConceptMention[] = [];
  for (const [form, entry] of GLOSSARY_FORMS) {
    if (!opts.allowWeak && WEAK.has(form)) continue;
    let from = 0;
    while (true) {
      const at = lower.indexOf(form, from);
      if (at < 0) break;
      from = at + 1;
      const before = lower[at - 1], after = lower[at + form.length];
      const wordy = /[\p{L}\p{N}]/u;
      if ((before && wordy.test(before)) || (after && wordy.test(after) && !(after === "s" && !wordy.test(lower[at + form.length + 1] ?? "")))) continue;
      if (UPPER_ONLY.has(form)) {
        const orig = text.slice(Math.max(0, at - 1), at - 1 + form.length);
        if (orig !== form.toUpperCase()) continue;
      }
      if (taken.some(([a, b]) => at < b && at + form.length > a)) continue;
      taken.push([at, at + form.length]);
      if (!out.some((m) => m.entry === entry)) out.push({ entry, form, at });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Pick the best glossary entry for a term, preferring the lesson the learner is on. */
export function lookupConcept(term: string, lessonId?: string): GlossaryEntry | undefined {
  const n = term.toLowerCase().replace(/[’']/g, "'").replace(/^(a|an|the)\s+/, "").replace(/[?.!]+$/, "").replace(/\s+/g, " ").trim();
  if (!n) return undefined;
  const exact = GLOSSARY_FORMS.filter(([f]) => f === n || f === n.replace(/s$/, "")).map(([, e]) => e);
  if (exact.length) return exact.find((e) => e.lessonId === lessonId) ?? exact[0];
  const found = findConcepts(term, { allowWeak: true });
  if (found.length === 1) return found[0].entry;
  return undefined;
}

export function lessonHref(lessonId: string) { return `/lessons/${lessonId}`; }
export function lessonTitle(lessonId: string) {
  const l = LESSON_BY_ID[lessonId];
  return l ? `${l.title} (${SUBJECT_BY_ID[l.subjectId]?.title ?? ""})` : lessonId;
}
export { exercisesOf };
