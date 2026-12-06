import type { CodeLanguage, CodeTest } from "@/content/types";
import type { ExecutionProvider, RunResult } from "./types";

type Pending = { resolve: (r: RunResult) => void; timer: ReturnType<typeof setTimeout> };

/**
 * Runs code in a dedicated Web Worker. On timeout the worker is terminated
 * (the only reliable way to stop an infinite loop) and a fresh one is created
 * for the next run.
 */
export class WorkerProvider implements ExecutionProvider {
  private worker: Worker | null = null;
  private readyPromise: Promise<void> | null = null;
  private state: "idle" | "loading" | "ready" | "failed" = "idle";
  private pending = new Map<number, Pending>();
  private seq = 0;
  private listeners = new Set<() => void>();

  constructor(public language: CodeLanguage, public engine: string, private url: string, private moduleWorker: boolean, private defaultTimeout: number) {}

  status() { return this.state; }
  onStatus(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private setState(s: typeof this.state) { this.state = s; this.listeners.forEach((l) => l()); }

  private spawn(): Promise<void> {
    if (typeof Worker === "undefined") {
      this.setState("failed");
      return Promise.reject(new Error("Web Workers are not available in this browser."));
    }
    this.setState("loading");
    const w = new Worker(this.url, this.moduleWorker ? { type: "module" } : undefined);
    this.worker = w;
    this.readyPromise = new Promise<void>((resolve, reject) => {
      w.onmessage = (e: MessageEvent) => {
        const msg = e.data;
        if (msg.type === "ready") { this.setState("ready"); resolve(); return; }
        if (msg.type === "fatal") { this.setState("failed"); reject(new Error(msg.error)); return; }
        if (msg.type === "result") {
          const p = this.pending.get(msg.id);
          if (!p) return;
          clearTimeout(p.timer);
          this.pending.delete(msg.id);
          p.resolve({
            status: msg.error ? "error" : "ok", stdout: msg.stdout ?? "", stderr: msg.stderr ?? "", error: msg.error ?? null,
            tests: msg.tests ?? [], durationMs: msg.durationMs ?? 0, engine: this.engine,
          });
        }
      };
      w.onerror = (e) => { this.setState("failed"); reject(new Error(e.message || "The code runtime failed to start.")); };
    });
    return this.readyPromise;
  }

  async warmUp() {
    if (!this.readyPromise || this.state === "failed") await this.spawn();
    else await this.readyPromise;
  }

  async run(code: string, tests: CodeTest[] = [], opts?: { timeoutMs?: number }): Promise<RunResult> {
    try {
      await this.warmUp();
    } catch (err) {
      return { status: "unavailable", stdout: "", stderr: "", error: `The ${this.language} runtime could not be loaded: ${(err as Error).message}`, tests: [], durationMs: 0, engine: this.engine };
    }
    const id = ++this.seq;
    const timeoutMs = opts?.timeoutMs ?? this.defaultTimeout;
    const payloadTests = tests.filter((t) => t.expr !== undefined).map((t) => ({ name: t.name, expr: t.expr, expected: t.expected, hidden: !!t.hidden }));
    return new Promise<RunResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.worker?.terminate();
        this.worker = null;
        this.readyPromise = null;
        this.setState("idle");
        resolve({ status: "timeout", stdout: "", stderr: "", error: `Stopped after ${timeoutMs / 1000}s. Check for an infinite loop or unbounded recursion.`, tests: [], durationMs: timeoutMs, engine: this.engine });
      }, timeoutMs);
      this.pending.set(id, { resolve, timer });
      this.worker!.postMessage({ id, code, tests: payloadTests });
    });
  }
}
