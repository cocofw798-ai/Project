import type { CodeLanguage } from "@/content/types";
import { WorkerProvider } from "./worker-provider";

export * from "./types";

let python: WorkerProvider | null = null;
let javascript: WorkerProvider | null = null;

export const LANGUAGES: { id: CodeLanguage; label: string; engine: string; note: string }[] = [
  { id: "python", label: "Python 3", engine: "Pyodide (CPython → WebAssembly)", note: "Runs in an isolated Web Worker in your browser. The first run downloads the runtime (~10 MB)." },
  { id: "javascript", label: "JavaScript", engine: "Browser JS engine (Web Worker)", note: "Runs in an isolated Web Worker with no page, storage or network access." },
];

/** Planned languages need a separate, isolated server-side runner; they are not simulated. */
export const PLANNED_LANGUAGES = ["C", "C++", "Java", "SQL", "TypeScript", "Rust", "Verilog"];

export function getProvider(lang: CodeLanguage): WorkerProvider {
  if (lang === "python") return (python ??= new WorkerProvider("python", "Pyodide", "/workers/python-worker.mjs", true, 8000));
  return (javascript ??= new WorkerProvider("javascript", "Browser JS (Web Worker)", "/workers/js-worker.js", false, 4000));
}
