import type { CodeLanguage, DisciplineId } from "@/content/types";
import type { ColorMode, ThemeId } from "@/lib/theme";

export type CatId = "black" | "orange" | "white";
export type PathType = "university" | "independent" | "pre-university" | "alongside";
export type Pace = "relaxed" | "steady" | "intensive";

export type Profile = {
  onboarded: boolean;
  name: string;
  primaryField: DisciplineId | null;
  secondaryFields: DisciplineId[];
  pathType: PathType | null;
  university: {
    institution: string;
    degree: string;
    year: number | null;
    semester: string;
    courses: string[];
    syllabusText?: string;
    syllabusFileName?: string;
  } | null;
  goals: string[];
  experience: "none" | "some" | "comfortable" | "advanced" | null;
  diagnostic: { score: number; total: number; byArea: Record<string, boolean> } | null;
  preferredLanguage: CodeLanguage;
  pace: Pace;
  createdAt: string;
};

export type Prefs = {
  /** Which version of the default look this learner has seen (for one-time migrations). */
  lookVersion?: number;
  theme: ThemeId;
  mode: ColorMode;
  customAccent: string | null;
  textScale: number;
  reducedMotion: "system" | "on" | "off";
  interfaceLanguage: "en";
  sound: { master: boolean; meow: boolean; purr: boolean; effects: boolean; volume: number; /** The cats say their lines out loud. */ voice?: boolean; /** A short buzz on right and wrong answers (phones that support it). */ vibrate?: boolean; /** True once the learner has switched sound on or off themselves. */ chosen?: boolean };
  companion: { visible: boolean; animate: boolean; wander: boolean; /** Short lines in a speech bubble. */ talk: boolean };
  streaks: { show: boolean; relaxed: boolean };
  focusMode: boolean;
  /** The December look: lights, hats and a tree; and gently falling snow. */
  festive?: { decorations: boolean; snow: boolean };
};

export type ExerciseRecord = {
  attempts: number;
  correct: boolean;
  /** true if the learner revealed the worked solution before solving */
  revealed: boolean;
  hintsUsed: number;
  firstCorrectAt?: string;
  /** last time it was answered correctly (drives review timing) */
  lastCorrectAt?: string;
  lastAttemptAt?: string;
  /** solved again after an earlier wrong attempt in a previous session */
  practiced?: number;
};

export type LessonRecord = {
  startedAt: string;
  lastVisitedAt: string;
  completedAt?: string;
  masteredAt?: string;
  version: number;
};

export type XpEvent = { id: string; at: string; amount: number; reason: string; ref?: string };
export type ActivityEntry = { at: string; kind: "lesson" | "exercise" | "code" | "lab" | "project" | "mastery" | "achievement"; label: string; href?: string };
export type Submission = { at: string; language: CodeLanguage; code: string; passed: number; total: number };
export type SavedItem = { kind: "subject" | "lesson" | "exercise" | "concept" | "project"; id: string; title: string; href: string; savedAt: string };

export type AppState = {
  schema: 1;
  profile: Profile;
  prefs: Prefs;
  companion: { catId: CatId; names: Record<CatId, string>; lastSeenAt: string | null };
  lessons: Record<string, LessonRecord>;
  exercises: Record<string, ExerciseRecord>;
  submissions: Record<string, Submission[]>;
  lastLessonId: string | null;
  xp: XpEvent[];
  activity: ActivityEntry[];
  studyDays: string[];
  achievements: Record<string, string>;
  saved: SavedItem[];
  pinnedSubjects: string[];
  curriculum: { added: string[]; hidden: string[]; semester: Record<string, string>; courseMap: Record<string, string | null> };
  notes: Record<string, { text: string; updatedAt: string }>;
  projects: Record<string, { startedAt: string; milestones: Record<string, string>; completedAt?: string; reflection?: string }>;
  labUsage: Record<string, number>;
  codeRuns: { python: number; javascript: number; okPython: number; okJavascript: number };
  /** The learning trail: subjects chosen at forks (front = most recent) and finished review sessions. */
  path: { prefer: string[]; reviews: string[]; /** Every review session ever finished (reviews keeps only the last 200). */ reviewsTotal?: number };
  /** Playing with the companion: treats eaten, toys already announced, play counts. */
  play: { treatsEaten: number; announced: string[]; plays: Record<string, number>; lastTreats: string[] };
  /** The study timer: a focus block, then a break. Times are wall-clock, so it keeps going across pages. */
  timer: FocusTimer;
  /**
   * Time spent studying, in seconds per day (YYYY-MM-DD, local): active time on lessons, practice,
   * labs and projects, plus finished focus blocks. `before` is focus time from before this was kept.
   * `block` is what was already counted during the focus block in progress, so it isn't counted twice.
   */
  study: { days: Record<string, number>; before: number; block: { n: number; seconds: number } | null };
  /** The birthday letter: when it was first opened; each time the "you pick tonight" coupon was used. */
  birthday: { openedAt: string | null; couponUses: { at: string; choice: string }[]; presentOpenedAt: string | null; christmasOpenedAt: string | null };
};

export type FocusTimer = {
  phase: "idle" | "focus" | "break";
  /** When the current phase ends (ISO), or null while paused or idle. */
  endsAt: string | null;
  /** Milliseconds left when paused. */
  pausedLeft: number | null;
  focusMin: number;
  breakMin: number;
  /** Focus blocks finished, ever, and minutes spent in them. */
  done: number;
  minutes: number;
  /** Focus blocks finished per day (YYYY-MM-DD). */
  days: Record<string, number>;
};
