/** Shared tutor request/response shapes (used by the route and the client panel). */
export type TutorAction = "hint" | "explain" | "debug" | "example" | "quiz" | "simplify" | "ask";

export type TutorTurn = { role: "user" | "assistant"; content: string };

export type TutorContext = {
  lessonId?: string;
  exerciseId?: string;
  projectId?: string;
  /** Learner's current code and the latest run output, if any. */
  code?: string;
  output?: string;
  hintsUsed?: number;
  attempts?: number;
  experience?: string | null;
  field?: string | null;
  /** Free text about what the learner is looking at (e.g. a lab). */
  page?: string;
};

export type TutorRequestBody = { action: TutorAction; message: string; history: TutorTurn[]; context: TutorContext };

export type TutorStatus = { configured: boolean; provider: string | null; model: string | null };

export type TutorResponse =
  | { ok: true; reply: string; provider: string; model: string }
  | { ok: false; error: string; code: "not_configured" | "rate_limited" | "invalid" | "provider_error" | "refused"; retryAfter?: number };
