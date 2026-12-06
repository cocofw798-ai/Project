/**
 * Writes every code exercise (lessons + project milestones) with its reference
 * solution and tests to tests/e2e/exercises.json, for the end-to-end check that
 * runs each solution through the real browser sandboxes.
 *   npm run e2e:export
 */
import { writeFileSync } from "node:fs";
import { EXERCISE_INDEX } from "../src/content";

const missing: string[] = [];
const out = Object.values(EXERCISE_INDEX)
  .map((e) => e.exercise)
  .filter((e) => e.kind === "code")
  .map((e) => {
    if (e.kind !== "code") throw new Error();
    if (!e.solution) { missing.push(e.id); return null; }
    return { id: e.id, language: e.language, starter: e.starter, solution: e.solution, tests: e.tests };
  })
  .filter(Boolean);
if (missing.length) { console.error(`missing reference solutions: ${missing.join(", ")}`); process.exit(1); }
writeFileSync(new URL("../tests/e2e/exercises.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(`exported ${out.length} code exercises`);
