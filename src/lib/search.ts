import { DISCIPLINES, LESSONS, PROJECTS, SUBJECTS, SUBJECT_BY_ID } from "@/content";

export type SearchHit = { kind: "subject" | "lesson" | "module" | "concept" | "project" | "discipline"; id: string; title: string; context: string; href: string; score: number };

const STOP = new Set(["and", "of", "the", "to", "in", "a", "an", "for", "with", "i", "ii", "iii", "1", "2", "3", "intro", "introduction", "on", "&"]);
const SYN: Record<string, string[]> = {
  programming: ["coding", "programs"], maths: ["math", "mathematics"], math: ["maths", "mathematics"], mathematics: ["math", "maths"],
  stats: ["statistics"], statistics: ["stats"], ml: ["machine", "learning"], ai: ["artificial", "intelligence"],
  os: ["operating", "systems"], db: ["database"], databases: ["database"], networking: ["networks"], network: ["networks"],
  digital: ["logic"], dsa: ["data", "structures", "algorithms"], security: ["cybersecurity"], oop: ["object", "oriented"],
};

export function tokens(s: string): string[] {
  return s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((t) => t && !STOP.has(t));
}

function expand(ts: string[]) { return [...new Set(ts.flatMap((t) => [t, ...(SYN[t] ?? [])]))]; }

/** Token-overlap score with prefix matching; title matches weigh more than body matches. */
function score(q: string[], title: string, body: string) {
  if (!q.length) return 0;
  const tt = tokens(title), bt = tokens(body);
  let s = 0;
  for (const w of q) {
    if (tt.includes(w)) s += 3;
    else if (tt.some((t) => t.startsWith(w) && w.length >= 3)) s += 2;
    else if (bt.includes(w)) s += 1;
    else if (bt.some((t) => t.startsWith(w) && w.length >= 3)) s += 0.5;
  }
  return s / q.length;
}

export function search(query: string, limit = 40): SearchHit[] {
  const q = expand(tokens(query));
  if (!q.length) return [];
  const hits: SearchHit[] = [];
  for (const d of DISCIPLINES) hits.push({ kind: "discipline", id: d.id, title: d.name, context: "Discipline", href: `/explore/${d.id}`, score: score(q, d.name, d.description) });
  for (const s of SUBJECTS) {
    hits.push({ kind: "subject", id: s.id, title: s.title, context: `Subject · Level ${s.level}`, href: `/subjects/${s.id}`, score: score(q, s.title, `${s.description} ${(s.tags ?? []).join(" ")}`) * 1.15 });
    for (const m of s.modules) hits.push({ kind: "module", id: `${s.id}/${m.id}`, title: m.title, context: `Module in ${s.title}`, href: `/subjects/${s.id}`, score: score(q, m.title, `${m.summary} ${(m.topics ?? []).join(" ")}`) * 0.9 });
  }
  for (const l of LESSONS) {
    hits.push({ kind: "lesson", id: l.id, title: l.title, context: `Lesson in ${SUBJECT_BY_ID[l.subjectId]?.title}`, href: `/lessons/${l.id}`, score: score(q, l.title, `${l.summary} ${l.concepts.join(" ")}`) * 1.1 });
    for (const c of l.concepts) hits.push({ kind: "concept", id: `${l.id}:${c}`, title: c, context: `Concept · ${l.title}`, href: `/lessons/${l.id}`, score: score(q, c, "") * 0.95 });
  }
  for (const p of PROJECTS) hits.push({ kind: "project", id: p.id, title: p.title, context: "Project", href: `/projects/${p.id}`, score: score(q, p.title, `${p.summary} ${p.skills.join(" ")}`) });
  return hits.filter((h) => h.score >= 0.5).sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * Suggest which Pawprint subjects a university course name might correspond to.
 * This is text similarity only, so the UI must present results as suggestions
 * for the learner to confirm, never as facts about their course.
 */
export function suggestSubjects(courseName: string, limit = 3) {
  const q = expand(tokens(courseName));
  return SUBJECTS.map((s) => ({ subject: s, score: score(q, s.title, `${s.description} ${s.modules.map((m) => m.title).join(" ")} ${(s.tags ?? []).join(" ")}`) }))
    .filter((x) => x.score >= 0.6).sort((a, b) => b.score - a.score).slice(0, limit);
}
