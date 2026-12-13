import { EXERCISE_INDEX, LESSON_BY_ID, LESSONS, SUBJECT_BY_ID } from "@/content";
import { GLOSSARY, type GlossaryEntry } from "@/content/glossary";
import { WALKTHROUGHS } from "@/content/walkthroughs";
import type { CodeLanguage, Exercise } from "@/content/types";
import type { RunResult } from "@/lib/execution/types";
import { analyseTests, explainError, isStarter, parseError, staticChecks, type Finding } from "./code";
import { exercisesOf, findConcepts, lessonHref, lookupConcept, retrieve } from "./knowledge";

/**
 * Pawprint's built-in tutor. It runs entirely in the browser and needs no
 * account, key or download. It is not a language model: it answers from the
 * course's own lessons and glossary, and from analysing the learner's code,
 * error and test results. When nothing fits, it says so instead of guessing.
 */

export type TutorAction = "hint" | "explain" | "debug" | "example" | "quiz" | "simplify" | "ask";

export type TutorMemory = {
  /** Tutor hints given per exercise (on top of any revealed in the exercise itself). */
  hintLevel: Record<string, number>;
  /** Glossary term last discussed, for "simpler" / "example" follow-ups. */
  topic?: string;
  quiz?: QuizQuestion;
  asked: string[];
};

export const emptyMemory = (): TutorMemory => ({ hintLevel: {}, asked: [] });

export type QuizQuestion = {
  id: string;
  prompt: string;
  options?: string[];
  /** index into options, or the accepted text answers */
  answer: number | string[];
  explanation: string;
  source?: Source;
};

export type Source = { label: string; href: string };
export type FollowUp = { label: string; action: TutorAction; text: string };

export type TutorInput = {
  action: TutorAction;
  message: string;
  context: {
    lessonId?: string;
    exerciseId?: string;
    projectId?: string;
    page?: string;
    /** Current code in the editor for the focused exercise. */
    code?: string;
    /** The latest real run of that exercise, and the code it ran. */
    run?: { result: RunResult; code: string };
    attempts?: number;
    hintsUsed?: number;
    solved?: boolean;
    experience?: string | null;
    /** Exercises the learner has solved (for revision quizzes). */
    solvedIds?: string[];
  };
  memory: TutorMemory;
};

export type TutorReply = {
  md: string;
  sources: Source[];
  followUps: FollowUp[];
  memory: TutorMemory;
  /** Side effect for the caller: record that a hint at this level was shown. */
  hint?: { exerciseId: string; level: number };
  /** What kind of answer this was — shown to the learner so they know where it came from. */
  basis: "lesson" | "code" | "hints" | "quiz" | "none";
};

const FU = {
  hint: { label: "Another hint", action: "hint", text: "Can I have another hint?" },
  debug: { label: "Why is my code failing?", action: "debug", text: "Why is my code failing?" },
  simpler: { label: "Explain more simply", action: "simplify", text: "Can you explain that more simply?" },
  example: { label: "Show an example", action: "example", text: "Can you show me an example?" },
  quiz: { label: "Quiz me", action: "quiz", text: "Quiz me on this." },
  next: { label: "Next question", action: "quiz", text: "Another question, please." },
  explainEx: { label: "What is this exercise asking?", action: "explain", text: "What is this exercise asking me to do?" },
} satisfies Record<string, FollowUp>;

const askAbout = (term: string): FollowUp => ({ label: `Explain ${term}`, action: "explain", text: `What is ${term}?` });
const code = (s: string) => "`" + s.replace(/`/g, "ˋ") + "`";

function lessonSource(lessonId?: string): Source[] {
  const l = lessonId ? LESSON_BY_ID[lessonId] : undefined;
  return l ? [{ label: l.title, href: lessonHref(l.id) }] : [];
}

function exerciseOf(id?: string) { return id ? EXERCISE_INDEX[id] : undefined; }


function plainPrompt(p: string) { return p.replace(/\s+/g, " ").trim(); }

/* ---------------- Concept explanations ---------------- */

function conceptReply(g: GlossaryEntry, mem: TutorMemory, opts: { simple?: boolean; withExample?: boolean; beginner?: boolean } = {}): TutorReply {
  const parts: string[] = [];
  if (opts.simple) {
    parts.push(g.analogy ? `**${g.term}**, in everyday terms: ${g.analogy}` : `**${g.term}**: ${g.plain}`);
    if (g.analogy) parts.push(`More precisely: ${g.plain}`);
  } else {
    parts.push(`**${g.term}**: ${g.plain}`);
    if (g.analogy && (opts.beginner || !g.example)) parts.push(`*Think of it like this:* ${g.analogy}`);
  }
  if ((opts.withExample || !opts.simple) && g.example) parts.push(g.example);
  const rel = (g.related ?? []).filter((r) => r !== g.term).slice(0, 3);
  if (rel.length) parts.push(`Related: ${rel.map((r) => `**${r}**`).join(", ")}.`);
  const followUps: FollowUp[] = [];
  if (!opts.simple && g.analogy) followUps.push(FU.simpler);
  if (!opts.withExample && opts.simple && g.example) followUps.push(FU.example);
  if (rel[0]) followUps.push(askAbout(rel[0]));
  followUps.push(FU.quiz);
  return { md: parts.join("\n\n"), sources: lessonSource(g.lessonId), followUps, memory: { ...mem, topic: g.term }, basis: "lesson" };
}

function compareReply(a: GlossaryEntry, b: GlossaryEntry, mem: TutorMemory): TutorReply {
  const md = [
    `**${a.term}** vs **${b.term}**`,
    `- **${a.term}**: ${a.plain}`,
    `- **${b.term}**: ${b.plain}`,
    a.analogy && b.analogy ? `In everyday terms: ${a.analogy.replace(/\.$/, "")} — whereas ${b.analogy.charAt(0).toLowerCase()}${b.analogy.slice(1)}` : "",
  ].filter(Boolean).join("\n\n");
  const sources = [...lessonSource(a.lessonId), ...(b.lessonId !== a.lessonId ? lessonSource(b.lessonId) : [])];
  return { md, sources, followUps: [FU.quiz], memory: { ...mem, topic: a.term }, basis: "lesson" };
}

function retrievalReply(query: string, ctx: TutorInput["context"], mem: TutorMemory): TutorReply | null {
  const hits = retrieve(query, { limit: 3, boostLesson: ctx.lessonId });
  const top = hits[0];
  if (!top || top.score < 2.2 || top.matched < Math.min(2, Math.max(1, Math.ceil(query.split(/\s+/).length / 4)))) return null;
  if (top.passage.kind === "glossary") {
    const g = lookupConcept(top.passage.id.slice("glossary:".length), ctx.lessonId);
    if (g) return conceptReply(g, mem, {});
  }
  const text = trimPassage(top.passage.text);
  const md = [`From **${top.passage.label}**:`, text].join("\n\n");
  const sources: Source[] = [{ label: top.passage.label, href: lessonHref(top.passage.lessonId) }];
  for (const h of hits.slice(1)) if (h.score > top.score * 0.6 && h.passage.lessonId !== top.passage.lessonId) sources.push({ label: h.passage.label, href: lessonHref(h.passage.lessonId) });
  const concept = findConcepts(text)[0]?.entry;
  return { md, sources, followUps: concept ? [askAbout(concept.term), FU.quiz] : [FU.quiz], memory: { ...mem, topic: concept?.term ?? mem.topic }, basis: "lesson" };
}

function trimPassage(t: string, max = 900) {
  if (t.length <= max) return t;
  // cut at a paragraph or sentence boundary, never inside a code fence
  const fence = t.indexOf("```");
  const limit = fence >= 0 && fence < max ? fence : max;
  const cut = t.lastIndexOf("\n\n", limit) > 200 ? t.lastIndexOf("\n\n", limit) : t.lastIndexOf(". ", limit) + 1;
  return t.slice(0, cut > 100 ? cut : limit).trim() + " …";
}

/* ---------------- Exercise help ---------------- */

function hintReply(input: TutorInput): TutorReply {
  const { context: ctx, memory: mem } = input;
  const entry = exerciseOf(ctx.exerciseId);
  if (!entry) {
    return {
      md: "Hints belong to a specific exercise. Press **Ask the tutor** under the exercise you’re working on and I’ll take it from there — or ask me about any idea from the lesson.",
      sources: [], followUps: ctx.lessonId ? [{ label: "Explain this lesson", action: "explain", text: "Can you explain the main idea of this lesson?" }] : [], memory: mem, basis: "none",
    };
  }
  const ex = entry.exercise;
  if (ctx.solved) {
    return { md: `You’ve already solved this one. If you want to understand it more deeply:\n\n${ex.explanation}`, sources: lessonSource(entry.lessonId), followUps: [FU.quiz], memory: mem, basis: "hints" };
  }
  const given = Math.max(mem.hintLevel[ex.id] ?? 0, ctx.hintsUsed ?? 0);
  const parts: string[] = [];
  let level = given;
  if (given < ex.hints.length) {
    level = given + 1;
    parts.push(`**Hint ${level} of ${ex.hints.length}.** ${ex.hints[level - 1]}`);
  } else {
    parts.push(`That was the last hint I have for this exercise (${ex.hints.length} of ${ex.hints.length}).`);
    const traps = WALKTHROUGHS[ex.id]?.traps;
    if (traps?.length) parts.push(`**Mistakes people often make here:**\n${traps.map((t) => `- ${t}`).join("\n")}`);
  }
  // For code, add one concrete observation about *their* code, if there is a clear one.
  if (ex.kind === "code" && ctx.code && !isStarter(ctx.code, ex.starter)) {
    const f = staticChecks(ctx.code, ex.language, ex.tests, ex.prompt).find((x) => x.priority === 0);
    if (f) parts.push(`I also noticed something in your code: **${f.title}.** ${f.body}`);
  }
  if (level === ex.hints.length || given >= ex.hints.length) {
    parts.push(ex.kind === "code"
      ? "If you’re still stuck, run the tests and ask **Why is my code failing?** — I’ll look at the actual result. You can also use **Show solution** under the exercise; you’ll still complete the lesson, but that exercise won’t count towards mastery."
      : "If you’re still stuck, make your best attempt — after one try the **Show solution** button appears with a full explanation. Revealing it still completes the lesson, but doesn’t count towards mastery.");
  }
  const followUps: FollowUp[] = [];
  if (level < ex.hints.length) followUps.push(FU.hint);
  if (ex.kind === "code") followUps.push(FU.debug);
  followUps.push(FU.explainEx);
  return {
    md: parts.join("\n\n"), sources: [], followUps,
    memory: { ...mem, hintLevel: { ...mem.hintLevel, [ex.id]: level } },
    hint: level > given ? { exerciseId: ex.id, level } : undefined, basis: "hints",
  };
}

function explainExercise(input: TutorInput): TutorReply {
  const { context: ctx, memory: mem } = input;
  const entry = exerciseOf(ctx.exerciseId)!;
  const ex = entry.exercise;
  const parts: string[] = [];
  const kindText: Record<Exercise["kind"], string> = {
    mcq: "pick the one correct option", multi: "select **every** option that is correct (there can be more than one)", fill: "fill in each blank",
    order: "put the steps in the right order", match: "match each item on the left with one on the right", predict: "work out exactly what the code prints, without running it",
    code: "write code that makes the tests pass", circuit: "build a circuit whose output matches the target column of the truth table",
  };
  parts.push(`**What it’s asking:** ${plainPrompt(ex.prompt).replace(/\s*\$\$[\s\S]*?\$\$\s*/g, " ")}`);
  parts.push(`**Your job:** ${kindText[ex.kind]}.`);
  if (ex.kind === "code") {
    const visible = ex.tests.filter((t) => !t.hidden);
    if (visible.length) parts.push(`**What the tests check:**\n${visible.map((t) => `- ${code(t.expr)} should give ${code(t.expected)}`).join("\n")}${ex.tests.length > visible.length ? `\n- plus ${ex.tests.length - visible.length} hidden test${ex.tests.length - visible.length === 1 ? "" : "s"} for edge cases` : ""}`);
    parts.push(`Your code is run first, then each test expression is evaluated and compared with the expected value. ${ex.language === "python" ? "So the function must **return** its result — printing isn’t enough." : "So the function must **return** its result — `console.log` isn’t enough."}`);
  }
  if (ex.kind === "predict") parts.push("Trace it line by line: keep a small table of each variable’s value and update it as each line runs.");
  if (ex.kind === "circuit") parts.push(`Inputs: ${ex.inputs.join(", ")}. Look at which rows of the target column are 1 — that tells you which gate (or combination) you need.`);
  const walk = WALKTHROUGHS[ex.id];
  if (walk) {
    parts.push(`**How to approach it:**\n${walk.approach.map((s, i) => `${i + 1}. ${s}`).join("\n")}`);
    if (walk.traps?.length) parts.push(`**Watch out for:**\n${walk.traps.map((t) => `- ${t}`).join("\n")}`);
    if (ctx.solved && walk.afterwards) parts.push(`**Now that you’ve solved it:** ${walk.afterwards}`);
  }
  // Only ideas this lesson teaches: "a non-negative integer" in a recursion exercise isn't about integers.
  const concepts = findConcepts(`${ex.prompt} ${ex.hints[0] ?? ""}`).filter((c) => c.entry.lessonId === entry.lessonId).slice(0, 2);
  if (concepts.length) parts.push(`**Ideas involved:** ${concepts.map((c) => `**${c.entry.term}** — ${c.entry.plain}`).join("\n\n")}`);
  return { md: parts.join("\n\n"), sources: lessonSource(entry.lessonId), followUps: [FU.hint, ...(ex.kind === "code" ? [FU.debug] : [])], memory: { ...mem, topic: concepts[0]?.entry.term ?? mem.topic }, basis: "lesson" };
}

function debugReply(input: TutorInput): TutorReply {
  const { context: ctx, memory: mem, message } = input;
  const entry = exerciseOf(ctx.exerciseId);
  const ex = entry?.exercise;

  // A pasted error message works anywhere.
  if ((!ex || ex.kind !== "code") && looksLikeError(message)) return pastedErrorReply(message, mem);

  if (!ex || ex.kind !== "code") {
    return {
      md: "I can debug code from a coding exercise: press **Explain my error** or **Ask the tutor** on the exercise, and I’ll read your code, the error and the test results. You can also paste an error message here and I’ll explain it.",
      sources: [], followUps: [], memory: mem, basis: "none",
    };
  }
  const lang = ex.language;
  const src = ctx.code ?? ex.starter;
  const findings: string[] = [];

  if (isStarter(src, ex.starter)) {
    return {
      md: `You haven’t changed the starter code yet, so there’s nothing to debug. A first step:\n\n${ex.hints[0] ?? "Read the prompt and write the function signature the tests call."}`,
      sources: [], followUps: [FU.explainEx, FU.hint], memory: mem, basis: "hints",
    };
  }

  const run = ctx.run;
  const stale = run && run.code.trim() !== src.trim();
  const stat = staticChecks(src, lang, ex.tests, ex.prompt);

  if (!run) {
    const lines = ["You haven’t run this version yet. Press **Run tests** (or Ctrl/⌘ + Enter) — then I can see the real error and test results."];
    if (stat.length) lines.push("Meanwhile, here’s what I can see just by reading it:", ...stat.slice(0, 2).map(fmtFinding));
    return { md: lines.join("\n\n"), sources: [], followUps: [FU.debug], memory: mem, basis: "code" };
  }
  const r = run.result;
  const ranSrc = run.code;
  if (stale) findings.push("*You’ve edited the code since the last run — this is about the version you last ran.*");

  if (r.status === "unavailable") {
    return { md: `The code runner couldn’t start (${r.error ?? "unknown reason"}), so I don’t have results to look at. Reload the page and try again.`, sources: [], followUps: [], memory: mem, basis: "none" };
  }
  if (r.status === "timeout") {
    const loops = staticChecks(ranSrc, lang, ex.tests, ex.prompt).filter((f) => /loop|never end|recursion|no way out/i.test(f.title));
    findings.push(`**It ran out of time** (stopped after ${Math.round(r.durationMs / 1000)} s). That almost always means a loop that never ends or recursion that never reaches its base case.`);
    if (loops.length) findings.push(...loops.slice(0, 2).map(fmtFinding));
    else findings.push(lang === "python"
      ? "I can’t see an obvious culprit. For each `while` loop, ask: *which line changes the variable in the condition, and does it always move towards making the condition false?* For recursion: does every call get closer to the base case?"
      : "I can’t see an obvious culprit. For each loop, check which line updates the loop variable, and that it moves towards ending the loop.");
  } else if (r.error) {
    const pe = parseError(r.error, lang, ranSrc);
    findings.push(fmtFinding(explainError(pe, ranSrc, lang, ex.tests)));
  } else {
    const failed = analyseTests(r, ex.tests, lang);
    if (!failed.length) {
      return { md: `All ${r.tests.length} tests passed on your last run — nothing to fix.${stat.some((f) => f.priority <= 1) ? `\n\nOne thing worth tidying, though: ${fmtFinding(stat.find((f) => f.priority <= 1)!)}` : ""}`, sources: [], followUps: [FU.quiz], memory: mem, basis: "code" };
    }
    const visible = failed.filter((f) => !f.test.hidden);
    const hidden = failed.filter((f) => f.test.hidden);
    const passed = r.tests.length - failed.length;
    findings.push(`**${passed} of ${r.tests.length} tests pass.**`);
    const shown = visible.slice(0, 3);
    // When several tests fail for the same reason, say the reason once.
    const whyCounts = new Map<string, number>();
    for (const f of shown) if (f.why) whyCounts.set(f.why, (whyCounts.get(f.why) ?? 0) + 1);
    const shared = [...whyCounts].find(([, n]) => n > 1)?.[0];
    const errCounts = new Map<string, number>();
    for (const f of shown) if (f.test.error) { const t = explainError(parseError(f.test.error, lang, ranSrc), ranSrc, lang, ex.tests).title; errCounts.set(t, (errCounts.get(t) ?? 0) + 1); }
    const sharedErr = [...errCounts].find(([, n]) => n > 1)?.[0];
    const list: string[] = [];
    for (const f of shown) {
      const call = f.expr ? `${code(f.expr)} ` : "";
      if (f.test.error) {
        const ef = explainError(parseError(f.test.error, lang, ranSrc), ranSrc, lang, ex.tests);
        list.push(ef.title === sharedErr ? `- **${f.test.name}**: ${call}raised an error.` : `- **${f.test.name}**: ${call}raised an error. ${ef.title}. ${ef.body}`);
      } else {
        list.push(`- **${f.test.name}**: ${call}should give ${code(f.test.expected ?? "?")}, but gave ${code(f.test.actual ?? "?")}.${f.why && f.why !== shared ? ` ${f.why}` : ""}`);
      }
    }
    findings.push(list.join("\n"));
    if (shared) findings.push(`**The common cause:** ${shared}`);
    if (sharedErr) {
      const f0 = shown.find((f) => f.test.error)!;
      findings.push(`**The common cause:** ${fmtFinding(explainError(parseError(f0.test.error!, lang, ranSrc), ranSrc, lang, ex.tests))}`);
    }
    if (hidden.length) findings.push(`${visible.length ? "Also, " : ""}${hidden.length} hidden test${hidden.length === 1 ? "" : "s"} fail${hidden.length === 1 ? "s" : ""}. Hidden tests check edge cases — try your function on an empty input, a single item, zero or a negative number, and the largest value.`);
    // Patterns shared across failures are the most useful thing to point out.
    const whys = visible.map((f) => f.why).filter(Boolean);
    if (!whys.length) {
      const s0 = stat.find((f) => f.priority <= 1);
      if (s0) findings.push(`Something in your code that may explain it: ${fmtFinding(s0)}`);
      else findings.push(`To find the difference, call it yourself and print the result: ${code(lang === "python" ? `print(${visible[0]?.expr ?? "your_function(...)"})` : `console.log(${visible[0]?.expr ?? "yourFunction(...)"})`)} — then trace through your code with that input.`);
    }
  }
  return { md: findings.join("\n\n"), sources: [], followUps: [FU.hint, FU.explainEx], memory: mem, basis: "code" };
}

function fmtFinding(f: Finding) { return `**${f.title}.** ${f.body}`; }

function looksLikeError(s: string) {
  return /\b\w+(Error|Exception)\b\s*:|Traceback \(most recent call last\)|is not defined|is not a function|Cannot read propert/.test(s);
}

function pastedErrorReply(message: string, mem: TutorMemory): TutorReply {
  const lang: CodeLanguage = /Traceback|NameError|IndentationError|AttributeError|ZeroDivisionError|KeyError|IndexError|RecursionError|ValueError|ModuleNotFound|line \d+, in/.test(message) ? "python" : /ReferenceError|is not a function|Cannot read propert|RangeError/.test(message) ? "javascript" : "python";
  const errText = message.slice(message.search(/Traceback|\w+(Error|Exception)\b/));
  const pe = parseError(errText, lang);
  const f = explainError(pe, "", lang);
  return { md: `${fmtFinding(f)}\n\n*I only have the message, not your code — for a more specific answer, use **Explain my error** on the exercise.*`, sources: [], followUps: [], memory: mem, basis: "code" };
}

/* ---------------- Quiz ---------------- */

function letter(i: number) { return String.fromCharCode(65 + i); }

function seededShuffle<T>(xs: T[], seed: number) {
  const a = [...xs];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function hashStr(s: string) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

function quizPool(ctx: TutorInput["context"]): { lessonIds: string[] } {
  const entry = exerciseOf(ctx.exerciseId);
  const lessonId = ctx.lessonId ?? entry?.lessonId;
  if (lessonId) {
    const l = LESSON_BY_ID[lessonId];
    const siblings = LESSONS.filter((x) => x.subjectId === l?.subjectId).map((x) => x.id);
    return { lessonIds: [lessonId, ...siblings.filter((x) => x !== lessonId)] };
  }
  return { lessonIds: LESSONS.map((l) => l.id) };
}

function buildQuestions(ctx: TutorInput["context"], mem: TutorMemory, topic?: string): QuizQuestion[] {
  const { lessonIds } = quizPool(ctx);
  const solved = new Set(ctx.solvedIds ?? []);
  const qs: QuizQuestion[] = [];
  for (const lid of lessonIds) {
    const l = LESSON_BY_ID[lid];
    if (!l) continue;
    // Revision from exercises the learner has already solved (no spoilers for unsolved ones).
    for (const ex of exercisesOf(l.blocks)) {
      if (!solved.has(ex.id)) continue;
      if (ex.kind === "mcq") qs.push({ id: `ex:${ex.id}`, prompt: ex.prompt, options: ex.options, answer: ex.answer, explanation: ex.explanation, source: { label: l.title, href: lessonHref(l.id) } });
      if (ex.kind === "predict") qs.push({ id: `ex:${ex.id}`, prompt: `${ex.prompt}\n\n\`\`\`${ex.language}\n${ex.code}\n\`\`\``, answer: [ex.answer], explanation: ex.explanation, source: { label: l.title, href: lessonHref(l.id) } });
    }
    // Definition questions from the glossary.
    const terms = GLOSSARY.filter((g) => g.lessonId === lid);
    for (const g of terms) {
      const others = seededShuffle(terms.filter((t) => t !== g), hashStr(g.term)).slice(0, 3);
      if (others.length < 2) continue;
      const opts = seededShuffle([g, ...others], hashStr(g.term + "o"));
      qs.push({ id: `g:${g.term}`, prompt: `Which term matches this description?\n\n> ${g.plain.replace(new RegExp(escapeRe(g.term), "gi"), "____")}`, options: opts.map((o) => o.term), answer: opts.indexOf(g), explanation: `**${g.term}**${g.analogy ? ` — ${g.analogy}` : "."}`, source: { label: LESSON_BY_ID[lid].title, href: lessonHref(lid) } });
    }
  }
  const fresh = qs.filter((q) => !mem.asked.includes(q.id));
  const pool = fresh.length ? fresh : qs;
  if (topic) {
    const t = pool.filter((q) => q.id === `g:${topic}`);
    if (t.length) return t;
  }
  return pool;
}

function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function quizReply(input: TutorInput): TutorReply {
  const { context: ctx, memory: mem } = input;
  const pool = buildQuestions(ctx, mem);
  if (!pool.length) return { md: "I don’t have quiz questions for this yet — the quiz uses lesson glossaries and exercises you’ve already solved. Open a lesson and try again.", sources: [], followUps: [], memory: mem, basis: "none" };
  // Mix: prefer the current lesson's questions; rotate through them.
  const q = pool[(mem.asked.length * 7) % pool.length];
  const md = [q.prompt, q.options ? q.options.map((o, i) => `**${letter(i)}.** ${o}`).join("\n\n") : "", q.options ? "*Reply with a letter.*" : "*Type exactly what it prints.*"].filter(Boolean).join("\n\n");
  return { md, sources: q.source ? [q.source] : [], followUps: [], memory: { ...mem, quiz: q, asked: [...mem.asked, q.id].slice(-60) }, basis: "quiz" };
}

function looksLikeAnswer(msg: string, q: QuizQuestion) {
  const t = msg.trim();
  if (q.options) return /^\(?[a-z]\)?[.)]?$/i.test(t) || /^[1-9]$/.test(t) || q.options.some((o) => o.toLowerCase() === t.toLowerCase());
  return t.length > 0 && t.length < 120 && !/\?$/.test(t) && !/^(hint|help|skip|stop|explain|why|what)\b/i.test(t);
}

function gradeQuiz(input: TutorInput): TutorReply {
  const { message, memory: mem } = input;
  const q = mem.quiz!;
  const t = message.trim();
  let correct: boolean;
  let chosen = "";
  if (q.options) {
    const idx = /^[1-9]$/.test(t) ? Number(t) - 1 : /^\(?([a-z])\)?[.)]?$/i.test(t) ? t.replace(/[^a-z]/gi, "").toUpperCase().charCodeAt(0) - 65 : q.options.findIndex((o) => o.toLowerCase() === t.toLowerCase());
    correct = idx === q.answer;
    chosen = q.options[idx] ?? t;
  } else {
    const norm = (s: string) => s.trim().replace(/\s+/g, " ").replace(/^['"]|['"]$/g, "");
    correct = (q.answer as string[]).some((a) => norm(a) === norm(t) || norm(a).replace(/\n/g, " ") === norm(t));
    chosen = t;
  }
  const right = q.options ? `**${letter(q.answer as number)}. ${q.options[q.answer as number]}**` : code((q.answer as string[])[0]);
  const md = correct ? `✓ Correct${q.options ? ` — ${chosen}` : ""}.\n\n${q.explanation}` : `Not quite${chosen && q.options ? ` — you picked “${chosen}”` : ""}. The answer is ${right}.\n\n${q.explanation}`;
  return { md, sources: q.source ? [q.source] : [], followUps: [FU.next], memory: { ...mem, quiz: undefined }, basis: "quiz" };
}

/* ---------------- Intent routing ---------------- */

const RE = {
  greet: /^(hi|hello|hey|hiya|yo|good (morning|afternoon|evening))\b[!. ]*$/i,
  thanks: /^(thanks|thank you|thx|ty|cheers|great|ok(ay)?|cool|got it)\b[!. ]*$/i,
  who: /\b(who|what) are you\b|\bare you (an? )?(ai|bot|chatgpt|claude|human|real)\b|how do you work/i,
  hint: /\b(hint|stuck|clue|nudge|where (do|should) i start|how (do|should) i (start|begin)|help me( with)?( this)?$)/i,
  solution: /\b(answer|solution|solve it for me|just tell me|give me the code|write (it|the code) for me)\b/i,
  debug: /\b(error|bug|broken|fail(s|ing|ed)?|wrong|doesn'?t work|not working|crash|traceback|exception|why (does|is) my|fix)\b/i,
  simpler: /\b(simpler|simply|eli5|plain english|don'?t (get|understand)|confus|lost|too hard|in simple)\b/i,
  example: /\b(example|show me|demonstrat|sample)\b/i,
  quiz: /\b(quiz|test me|question me|practice question|ask me)\b/i,
  compare: /\b(difference between|differ(ence)?|vs\.?|versus|compared? (to|with)|or)\b/i,
  define: /^(?:so\s+)?(?:what(?:'s| is| are| does)|define|explain|meaning of|tell me about|describe)\s+(?:an?\s+|the\s+)?(.+?)(?:\s+(?:mean|means|do|is|work|works))?\s*\??$/i,
  exerciseAsk: /\b(this (exercise|question|task|problem)|what (am i|is it|does it want|do i need)|what('s| is) (being )?asked)\b/i,
  approach: /\b(how (do|should|would|can) i (start|begin|approach|tackle|think about)|where (do|should) i (start|begin)|walk me through|approach)\b/i,
};

function intro(mem: TutorMemory): TutorReply {
  return {
    md: "I’m Pawprint’s built-in tutor. I run inside the app — no account or key needed — and I work from the course itself:\n\n- **Hints** for the exercise you’re on, one step at a time\n- **Debugging**: I read your code, the real error and the test results\n- **Explanations** of any concept in the lessons, with analogies and examples\n- **Quizzes** to check what you remember\n\nI’m not a general chatbot: I don’t generate free text, so I can’t answer questions outside Pawprint’s lessons. When I don’t know, I’ll say so.",
    sources: [], followUps: [FU.quiz], memory: mem, basis: "none",
  };
}

function lessonOverview(lessonId: string, mem: TutorMemory, beginner: boolean): TutorReply {
  const l = LESSON_BY_ID[lessonId];
  const entries = l.concepts.map((c) => lookupConcept(c, l.id)).filter((x): x is GlossaryEntry => !!x);
  const keyCallout = l.blocks.find((b) => b.type === "callout" && b.tone === "key");
  const parts = [`**${l.title}** (${SUBJECT_BY_ID[l.subjectId]?.title}): ${l.summary}`];
  if (keyCallout && keyCallout.type === "callout") parts.push(`**The key idea:** ${keyCallout.md}`);
  parts.push(`**Main concepts:**\n${entries.slice(0, 5).map((g) => `- **${g.term}**: ${beginner && g.analogy ? g.analogy : g.plain}`).join("\n")}`);
  if (entries.length > 5) parts.push(`Also covered: ${entries.slice(5).map((g) => g.term).join(", ")}. Ask about any of them.`);
  return { md: parts.join("\n\n"), sources: lessonSource(l.id), followUps: [FU.quiz, ...(entries[0] ? [askAbout(entries[0].term)] : [])], memory: { ...mem, topic: entries[0]?.term ?? mem.topic }, basis: "lesson" };
}

function currentTopic(input: TutorInput): GlossaryEntry | undefined {
  const { message, memory: mem, context: ctx } = input;
  const inMsg = findConcepts(message)[0]?.entry;
  if (inMsg) return inMsg;
  if (mem.topic) return lookupConcept(mem.topic, ctx.lessonId);
  const ex = exerciseOf(ctx.exerciseId)?.exercise;
  if (ex) { const c = findConcepts(`${ex.prompt} ${ex.hints[0] ?? ""}`)[0]?.entry; if (c) return c; }
  const lid = ctx.lessonId ?? exerciseOf(ctx.exerciseId)?.lessonId;
  if (lid) { const l = LESSON_BY_ID[lid]; for (const c of l.concepts) { const g = lookupConcept(c, lid); if (g) return g; } }
  return undefined;
}

function notFound(query: string, mem: TutorMemory): TutorReply {
  const q = query.trim().slice(0, 80);
  return {
    md: `I couldn’t find that in Pawprint’s lessons, and I’d rather not guess. I only know what’s in the course.\n\nYou could try rephrasing with a key term (for example “what is recursion?”), or [search the course for “${q.replace(/[[\]()]/g, "")}”](/search?q=${encodeURIComponent(q)}).`,
    sources: [], followUps: [FU.quiz], memory: mem, basis: "none",
  };
}

export function respond(input: TutorInput): TutorReply {
  const { action, message, memory: mem, context: ctx } = input;
  const msg = message.trim();
  const beginner = ctx.experience === "none" || ctx.experience === "some";
  const hasExercise = !!exerciseOf(ctx.exerciseId);

  if (mem.quiz && action === "ask" && looksLikeAnswer(msg, mem.quiz)) return gradeQuiz(input);
  const m: TutorInput = { ...input, memory: action === "ask" ? mem : { ...mem, quiz: undefined } };

  switch (action) {
    case "hint": return hintReply(m);
    case "debug": return debugReply(m);
    case "quiz": return quizReply(m);
    case "simplify": {
      const g = currentTopic(m);
      return g ? conceptReply(g, mem, { simple: true }) : notFound(msg, mem);
    }
    case "example": {
      const g = currentTopic(m);
      if (g?.example) return conceptReply(g, mem, { simple: true, withExample: true });
      return { md: g ? `I don’t have a separate worked example for **${g.term}** — the lesson’s own examples are the best place to look.` : "Tell me which idea you’d like an example of — for instance “example of recursion”.", sources: g ? lessonSource(g.lessonId) : [], followUps: [], memory: mem, basis: "none" };
    }
    case "explain": {
      const named = findConcepts(msg)[0]?.entry ?? (RE.define.exec(msg)?.[1] ? lookupConcept(RE.define.exec(msg)![1], ctx.lessonId) : undefined);
      if (named) return conceptReply(named, mem, { beginner });
      if (hasExercise) return explainExercise(m);
      const lid = ctx.lessonId;
      if (lid && LESSON_BY_ID[lid]) return lessonOverview(lid, mem, beginner);
      return retrievalReply(msg, ctx, mem) ?? intro(mem);
    }
  }

  // Free text
  if (!msg) return intro(mem);
  if (RE.greet.test(msg)) return { ...intro(mem), md: "Hi! " + intro(mem).md };
  if (RE.thanks.test(msg)) return { md: "Any time. Ask whenever you’re stuck.", sources: [], followUps: [], memory: mem, basis: "none" };
  if (RE.who.test(msg)) return intro(mem);
  if (looksLikeError(msg) && msg.length > 12) return hasExercise && ctx.run ? debugReply(m) : pastedErrorReply(msg, mem);
  if (/^(another|next|more)( one| hint| question)?[.!?]*$/i.test(msg)) return mem.asked.length && !/hint/i.test(msg) ? quizReply(m) : hintReply(m);
  if (RE.quiz.test(msg)) return quizReply(m);
  if (hasExercise && RE.solution.test(msg)) {
    const entry = exerciseOf(ctx.exerciseId)!;
    if (ctx.solved) return { md: "You’ve solved this one already — the full explanation is shown under the exercise.", sources: [], followUps: [], memory: mem, basis: "none" };
    if (!ctx.attempts) return { ...hintReply(m), md: `I won’t hand over the answer before you’ve had a go — you learn much more from trying. Here’s a start:\n\n${hintReply(m).md}` };
    return { md: `You can reveal the worked solution with **Show solution** under the exercise. You’ll still complete the lesson, but that exercise won’t count towards mastery.\n\nWant to try one more nudge first?`, sources: lessonSource(entry.lessonId), followUps: [FU.hint, ...(entry.exercise.kind === "code" ? [FU.debug] : [])], memory: mem, basis: "none" };
  }
  if (hasExercise && RE.approach.test(msg)) return explainExercise(m);
  if (RE.hint.test(msg) && hasExercise) return hintReply(m);
  if (RE.debug.test(msg) && hasExercise && exerciseOf(ctx.exerciseId)!.exercise.kind === "code") return debugReply(m);
  if (RE.simpler.test(msg)) { const g = currentTopic(m); if (g) return conceptReply(g, mem, { simple: true }); }
  if (RE.example.test(msg)) { const g = currentTopic(m); if (g?.example) return conceptReply(g, mem, { simple: true, withExample: true }); }
  if (hasExercise && RE.exerciseAsk.test(msg)) return explainExercise(m);

  const mentions = findConcepts(msg);
  // "difference between a list and a tuple": an explicit comparison counts everyday words like "list" too.
  const pair = /\b(difference between|differ|vs\.?|versus|compared? (to|with))\b/i.test(msg) ? findConcepts(msg, { allowWeak: true }) : mentions;
  if (pair.length >= 2 && RE.compare.test(msg)) return compareReply(pair[0].entry, pair[1].entry, mem);
  const def = RE.define.exec(msg);
  if (def) {
    const g = lookupConcept(def[1], ctx.lessonId);
    if (g) return conceptReply(g, mem, { beginner });
  }
  if (mentions.length === 1 && msg.split(/\s+/).length <= 8) return conceptReply(mentions[0].entry, mem, { beginner });
  const bare = lookupConcept(msg, ctx.lessonId);
  if (bare) return conceptReply(bare, mem, { beginner });

  const retrieved = retrievalReply(msg, ctx, mem);
  if (retrieved) return retrieved;
  if (mentions.length) return conceptReply(mentions[0].entry, mem, { beginner });
  return notFound(msg, mem);
}

