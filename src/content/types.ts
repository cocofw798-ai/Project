/**
 * Curriculum content model. Content is plain typed data, kept separate from
 * presentation, so subjects/lessons/exercises can be added without touching UI.
 *
 * Hierarchy: Discipline → Level (year) → Subject → Module → Lesson → Blocks
 * (explanations, examples, interactive demos, exercises, checkpoints).
 */
export type DisciplineId = "cs" | "ce" | "se" | "ai" | "cyber" | "ds";
export type CodeLanguage = "python" | "javascript";

export type Discipline = {
  id: DisciplineId;
  name: string;
  short: string;
  description: string;
  /** Ordered levels; subjects listed per level form the generic recommended path. */
  levels: { level: number; title: string; subjectIds: string[] }[];
};

export type Subject = {
  id: string;
  title: string;
  description: string;
  disciplines: DisciplineId[];
  level: number;
  prerequisites: string[];
  /** Why the prerequisites matter, shown to learners. */
  prerequisiteNote?: string;
  estimatedHours?: number;
  modules: Module[];
  labs?: LabId[];
  tags?: string[];
};

export type Module = {
  id: string;
  title: string;
  summary: string;
  /** Lesson ids. Empty = module outlined but lessons not yet written (shown honestly). */
  lessons: string[];
  topics?: string[];
};

export type LabId = "data-structures" | "algorithms" | "logic";

export type Lesson = {
  id: string;
  subjectId: string;
  moduleId: string;
  title: string;
  summary: string;
  minutes: number;
  concepts: string[];
  /** Bumped when content changes materially; progress records the version studied. */
  version: number;
  blocks: Block[];
};

export type Block =
  | { type: "text"; md: string }
  | { type: "code"; language: CodeLanguage | "text"; code: string; caption?: string; runnable?: boolean }
  | { type: "callout"; tone: "info" | "key" | "warn"; title?: string; md: string }
  | { type: "interactive"; widget: WidgetId; props?: Record<string, unknown>; caption?: string }
  | { type: "exercise"; exercise: Exercise }
  | { type: "checkpoint"; title?: string; md?: string; exercises: Exercise[] };

export type WidgetId = "stack-queue" | "bst" | "binary-search" | "sorting" | "logic-gates" | "big-o-chart" | "truth-table";

type ExerciseBase = {
  id: string;
  prompt: string;
  /** Layered hints: concept reminder → specific pointer → concrete direction → next step. */
  hints: string[];
  /** Shown after a correct answer (or on request after an attempt). */
  explanation: string;
};

export type Exercise =
  | (ExerciseBase & { kind: "mcq"; options: string[]; answer: number; feedback?: Record<number, string> })
  | (ExerciseBase & { kind: "multi"; options: string[]; answers: number[] })
  | (ExerciseBase & { kind: "fill"; /** text with ___ markers */ template: string; blanks: string[][]; caseSensitive?: boolean })
  | (ExerciseBase & { kind: "order"; items: string[] /* correct order */ })
  | (ExerciseBase & { kind: "match"; pairs: [string, string][] })
  | (ExerciseBase & { kind: "predict"; language: CodeLanguage; code: string; answer: string })
  | (ExerciseBase & {
      kind: "code";
      language: CodeLanguage;
      starter: string;
      tests: CodeTest[];
      solution?: string;
    })
  | (ExerciseBase & {
      kind: "circuit";
      inputs: string[];
      /** Expected output for each input row, rows enumerated in binary order (A is MSB). */
      expected: number[];
      allowedGates?: string[];
    });

export type CodeTest = {
  name: string;
  /** Expression evaluated after the learner's code, e.g. `add(2, 3)` */
  expr?: string;
  /** Expected value as a literal in the exercise language, e.g. `5` or `[1, 2]` */
  expected?: string;
  /** Alternatively, compare everything printed to stdout (trimmed). */
  stdout?: string;
  hidden?: boolean;
};

export type Project = {
  id: string;
  title: string;
  discipline: DisciplineId;
  summary: string;
  skills: string[];
  subjectIds: string[];
  milestones: { id: string; title: string; brief: string; exercise: Exercise & { kind: "code" } }[];
  reflection: string;
};
