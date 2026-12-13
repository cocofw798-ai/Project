import { describe, expect, it } from "vitest";
import { DISCIPLINES, EXERCISE_INDEX, LESSONS, PROJECTS, SUBJECTS, SUBJECT_BY_ID, lessonExercises } from "@/content";
import { DIAGNOSTIC, DIAGNOSTIC_AREA_SUBJECT } from "@/content/diagnostic";
import { evaluateCircuit } from "@/lib/logic";

describe("content integrity", () => {
  it("has unique ids", () => {
    const uniq = (xs: string[]) => new Set(xs).size === xs.length;
    expect(uniq(SUBJECTS.map((s) => s.id))).toBe(true);
    expect(uniq(LESSONS.map((l) => l.id))).toBe(true);
    const exIds = [...LESSONS.flatMap((l) => lessonExercises(l).map((e) => e.exercise.id)), ...PROJECTS.flatMap((p) => p.milestones.map((m) => m.exercise.id))];
    expect(uniq(exIds)).toBe(true);
    expect(Object.keys(EXERCISE_INDEX).length).toBe(exIds.length);
  });

  it("references only existing subjects and lessons", () => {
    for (const d of DISCIPLINES) for (const lv of d.levels) for (const id of lv.subjectIds) expect(SUBJECT_BY_ID[id], `${d.id} → ${id}`).toBeDefined();
    for (const s of SUBJECTS) for (const p of s.prerequisites) expect(SUBJECT_BY_ID[p], `${s.id} prereq ${p}`).toBeDefined();
    for (const l of LESSONS) {
      const s = SUBJECT_BY_ID[l.subjectId];
      expect(s, l.id).toBeDefined();
      const mod = s.modules.find((m) => m.id === l.moduleId);
      expect(mod, `${l.id} module ${l.moduleId}`).toBeDefined();
      expect(mod!.lessons).toContain(l.id);
    }
    const lessonIds = new Set(LESSONS.map((l) => l.id));
    for (const s of SUBJECTS) for (const m of s.modules) for (const id of m.lessons) expect(lessonIds.has(id), `${s.id}/${m.id} → ${id}`).toBe(true);
    for (const p of PROJECTS) for (const id of p.subjectIds) expect(SUBJECT_BY_ID[id]).toBeDefined();
    for (const subj of Object.values(DIAGNOSTIC_AREA_SUBJECT)) expect(SUBJECT_BY_ID[subj]).toBeDefined();
  });

  it("has no prerequisite cycles", () => {
    const state = new Map<string, number>();
    const visit = (id: string, path: string[]): void => {
      if (state.get(id) === 2) return;
      if (state.get(id) === 1) throw new Error(`cycle: ${[...path, id].join(" → ")}`);
      state.set(id, 1);
      for (const p of SUBJECT_BY_ID[id].prerequisites) visit(p, [...path, id]);
      state.set(id, 2);
    };
    expect(() => SUBJECTS.forEach((s) => visit(s.id, []))).not.toThrow();
  });

  it("every lesson has practice and a mastery checkpoint", () => {
    for (const l of LESSONS) {
      const ex = lessonExercises(l);
      expect(ex.some((e) => !e.mastery), l.id).toBe(true);
      expect(ex.some((e) => e.mastery), l.id).toBe(true);
    }
  });

  it("exercises are well-formed", () => {
    for (const { exercise: e } of Object.values(EXERCISE_INDEX)) {
      expect(e.prompt.length, e.id).toBeGreaterThan(5);
      expect(e.explanation.length, e.id).toBeGreaterThan(5);
      switch (e.kind) {
        case "mcq": expect(e.answer).toBeLessThan(e.options.length); break;
        case "multi": expect(e.answers.every((a) => a < e.options.length) && e.answers.length > 0).toBe(true); break;
        case "fill": expect(e.template.split("___").length - 1, e.id).toBe(e.blanks.length); break;
        case "order": expect(new Set(e.items).size).toBe(e.items.length); break;
        case "code": expect(e.tests.length, e.id).toBeGreaterThan(0); expect(e.tests.some((t) => !t.hidden), e.id).toBe(true); break;
        case "circuit": expect(e.expected.length).toBe(2 ** e.inputs.length); break;
      }
    }
  });

  it("circuit exercise targets are achievable with the allowed gates", () => {
    const xor = EXERCISE_INDEX["dl-g-circuit-xor"].exercise;
    if (xor.kind !== "circuit") throw new Error();
    const r = evaluateCircuit({ inputs: xor.inputs, gates: [{ type: "NOT", a: "in:0", b: null }, { type: "NOT", a: "in:1", b: null }, { type: "AND", a: "in:0", b: "g:1" }, { type: "AND", a: "g:0", b: "in:1" }, { type: "OR", a: "g:2", b: "g:3" }], output: "g:4" });
    expect(r.ok && r.outputs).toEqual(xor.expected);
    const maj = EXERCISE_INDEX["dl-g-cp-majority"].exercise;
    if (maj.kind !== "circuit") throw new Error();
    const m = evaluateCircuit({ inputs: maj.inputs, gates: [{ type: "AND", a: "in:0", b: "in:1" }, { type: "AND", a: "in:0", b: "in:2" }, { type: "AND", a: "in:1", b: "in:2" }, { type: "OR", a: "g:0", b: "g:1" }, { type: "OR", a: "g:3", b: "g:2" }], output: "g:4" });
    expect(m.ok && m.outputs).toEqual(maj.expected);
    // K-map lesson: F = A'C + AB.
    const km = EXERCISE_INDEX["dl-km-circuit"].exercise;
    if (km.kind !== "circuit") throw new Error();
    const k = evaluateCircuit({ inputs: km.inputs, gates: [{ type: "NOT", a: "in:0", b: null }, { type: "AND", a: "g:0", b: "in:2" }, { type: "AND", a: "in:0", b: "in:1" }, { type: "OR", a: "g:1", b: "g:2" }], output: "g:3" });
    expect(k.ok && k.outputs).toEqual(km.expected);
  });

  it("diagnostic questions are valid", () => {
    for (const q of DIAGNOSTIC) expect(q.answer).toBeLessThan(q.options.length);
  });
});
