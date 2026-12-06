import type { CodeLanguage, CodeTest } from "@/content/types";

export type TestResult = { name: string; passed: boolean; hidden: boolean; actual?: string; expected?: string; error?: string };

export type RunResult = {
  status: "ok" | "error" | "timeout" | "unavailable";
  stdout: string;
  stderr: string;
  /** Uncaught error from the learner's code (traceback / message). */
  error: string | null;
  tests: TestResult[];
  durationMs: number;
  /** Which engine actually executed the code. Never fabricated. */
  engine: string;
};

/**
 * Any execution backend (browser sandbox today, a remote isolated runner for
 * C/Java/SQL later) implements this. The UI only depends on this interface.
 */
export interface ExecutionProvider {
  language: CodeLanguage;
  engine: string;
  run(code: string, tests?: CodeTest[], opts?: { timeoutMs?: number }): Promise<RunResult>;
  warmUp?(): Promise<void>;
  status(): "idle" | "loading" | "ready" | "failed";
}
