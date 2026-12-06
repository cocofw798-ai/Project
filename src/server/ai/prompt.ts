import "server-only";
import { EXERCISE_INDEX, LESSON_BY_ID, PROJECT_BY_ID, SUBJECT_BY_ID } from "@/content";
import type { TutorAction, TutorContext } from "./types";

const ACTION_GUIDE: Record<TutorAction, string> = {
  hint: "Give ONE small, progressive hint toward the next step. Do not give the answer or full code.",
  explain: "Explain the concept clearly and concisely, building from what the learner already knows.",
  debug: "Help the learner find the bug: point to where to look and why, ask a guiding question, and only show a minimal fix if they have clearly tried already.",
  example: "Give a different, short worked example of the same idea (not the exercise's own answer).",
  quiz: "Ask the learner 2–3 short questions to check understanding. Do not include answers; wait for their reply.",
  simplify: "Re-explain in simpler terms with an everyday analogy, then connect it back to the precise definition.",
  ask: "Answer the learner's question.",
};

function clip(s: string | undefined, n: number) { return s ? (s.length > n ? s.slice(0, n) + "\n…[truncated]" : s) : ""; }

export function buildSystemPrompt(action: TutorAction, ctx: TutorContext): string {
  const parts: string[] = [
    `You are the study tutor inside Pawprint, a computing education platform (computer science, computer engineering, software engineering, AI, cybersecurity, data science).`,
    `Teach; do not do the learner's work for them. Prefer guiding questions and progressive hints. Give a full solution only when the learner explicitly asks for it after attempting the problem, and then explain each part.`,
    `Be accurate. If you are unsure, say so. Never claim to have run code; you cannot execute it. Explain errors in plain language.`,
    `Keep replies short (usually under 180 words). Use Markdown; inline maths as $...$. Code in fenced blocks.`,
    `For security topics, keep to defensive concepts and legal, isolated practice environments; do not give instructions for attacking real systems.`,
    `Current request type: ${ACTION_GUIDE[action]}`,
  ];
  if (ctx.experience) parts.push(`Learner's self-reported experience: ${ctx.experience}.`);
  const lesson = ctx.lessonId ? LESSON_BY_ID[ctx.lessonId] : undefined;
  if (lesson) parts.push(`Lesson: “${lesson.title}” in ${SUBJECT_BY_ID[lesson.subjectId]?.title ?? lesson.subjectId}. Summary: ${lesson.summary}. Concepts: ${lesson.concepts.join(", ")}.`);
  const project = ctx.projectId ? PROJECT_BY_ID[ctx.projectId] : undefined;
  if (project) parts.push(`Project: “${project.title}”. ${project.summary}`);
  const ex = ctx.exerciseId ? EXERCISE_INDEX[ctx.exerciseId]?.exercise : undefined;
  if (ex) {
    parts.push(`Exercise (${ex.kind}): ${clip(ex.prompt, 1500)}`);
    if (ex.kind === "code") {
      const visible = ex.tests.filter((t) => !t.hidden).map((t) => t.expr ? `${t.expr} → ${t.expected}` : `prints ${t.stdout}`);
      if (visible.length) parts.push(`Visible tests: ${visible.join("; ")}. Some tests are hidden; do not speculate about their exact values.`);
      if (ex.solution) parts.push(`Reference solution (for your understanding only — do not paste it unless the learner explicitly asks for the full solution after trying):\n${clip(ex.solution, 2000)}`);
    }
    parts.push(`Built-in hints the learner may already have seen: ${ex.hints.join(" | ")}`);
    parts.push(`The learner has used ${ctx.hintsUsed ?? 0} hint(s) and made ${ctx.attempts ?? 0} attempt(s).`);
  }
  if (ctx.page) parts.push(`Learner is on: ${clip(ctx.page, 200)}.`);
  if (ctx.code) parts.push(`Learner's current code:\n\`\`\`\n${clip(ctx.code, 6000)}\n\`\`\``);
  if (ctx.output) parts.push(`Latest run output / error:\n\`\`\`\n${clip(ctx.output, 3000)}\n\`\`\``);
  return parts.join("\n\n");
}
