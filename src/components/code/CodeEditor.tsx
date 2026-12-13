"use client";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { oneDark } from "@codemirror/theme-one-dark";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CodeLanguage, CodeTest } from "@/content/types";
import { recordCodeRun } from "@/lib/actions";
import { getProvider, type RunResult } from "@/lib/execution";
import { useAppState } from "@/lib/store";
import { Button, Icon, Spinner, cx } from "@/components/ui";
import { setLastOutput, setLastRun } from "@/components/tutor/context";

const DRAFT_PREFIX = "pawprint.draft.";

function readDraft(key?: string) {
  if (!key || typeof localStorage === "undefined") return null;
  try { return localStorage.getItem(DRAFT_PREFIX + key); } catch { return null; }
}
function writeDraft(key: string | undefined, code: string) {
  if (!key) return;
  try { localStorage.setItem(DRAFT_PREFIX + key, code); } catch { /* storage full or blocked: drafts are best-effort */ }
}
export function clearDraft(key: string) { try { localStorage.removeItem(DRAFT_PREFIX + key); } catch { /* ignore */ } }

function useRuntimeStatus(lang: CodeLanguage) {
  const p = getProvider(lang);
  return useSyncExternalStore((cb) => p.onStatus(cb), () => p.status(), () => "idle" as const);
}

export type CodeEditorProps = {
  language: CodeLanguage;
  initial: string;
  /** When set, the editor runs these tests and reports results (hidden tests show pass/fail only). */
  tests?: CodeTest[];
  /** Persist the learner's draft under this key. */
  draftKey?: string;
  minHeight?: string;
  onResult?: (r: RunResult, code: string) => void;
  /** Extra controls to show beside Run. */
  extra?: React.ReactNode;
  label?: string;
};

export function CodeEditor({ language, initial, tests, draftKey, minHeight = "180px", onResult, extra, label = "Code editor" }: CodeEditorProps) {
  const s = useAppState();
  const [code, setCode] = useState(() => readDraft(draftKey) ?? initial);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const status = useRuntimeStatus(language);
  const codeRef = useRef(code);

  const dark = s.prefs.mode !== "light";
  useEffect(() => { if (language === "python") getProvider("python").warmUp().catch(() => {}); }, [language]);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    const src = codeRef.current;
    const r = await getProvider(language).run(src, tests ?? []);
    setResult(r);
    setRunning(false);
    if (r.status !== "unavailable") recordCodeRun(language, r.status === "ok");
    if (draftKey) setLastRun(draftKey, src, r);
    if (draftKey) setLastOutput(draftKey, [r.stdout, r.stderr, r.error ?? "", r.status === "timeout" ? "Stopped: time limit reached" : "", ...r.tests.filter((t) => !t.passed && !t.hidden).map((t) => `FAILED ${t.name}: ${t.error ?? `expected ${t.expected}, got ${t.actual}`}`)].filter(Boolean).join("\n"));
    onResult?.(r, src);
  }, [language, tests, onResult, running, draftKey]);



  const extensions = useMemo(() => [
    language === "python" ? python() : javascript(),
    // Screen readers announce the editor by name.
    EditorView.contentAttributes.of({ "aria-label": label }),
  ], [language, label]);

  const onChange = (v: string) => { codeRef.current = v; setCode(v); writeDraft(draftKey, v); };
  const reset = () => { codeRef.current = initial; setCode(initial); writeDraft(draftKey, initial); setResult(null); };

  const passed = result?.tests.filter((t) => t.passed).length ?? 0;
  const total = result?.tests.length ?? 0;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className="flex items-center gap-2 text-xs text-muted">
          <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[0.7rem] text-fg">{language === "python" ? "Python" : "JavaScript"}</span>
          {status === "loading" && <span className="flex items-center gap-1.5"><Spinner label="Loading runtime" /> {language === "python" ? "Loading Python runtime…" : "Starting…"}</span>}
          {status === "failed" && <span className="text-danger">Runtime failed to load</span>}
        </span>
        <div className="flex items-center gap-2">
          {extra}
          <Button variant="ghost" onClick={reset} className="h-8 px-2.5 text-xs" title="Restore the starting code"><Icon name="reset" className="h-3.5 w-3.5" />Reset</Button>
          <Button variant="primary" onClick={run} disabled={running} className="h-8 px-3 text-xs" title="Run (Ctrl/⌘ + Enter)">
            {running ? <Spinner label="Running" /> : <Icon name="play" className="h-3.5 w-3.5" />}{tests?.length ? "Run tests" : "Run"}
          </Button>
        </div>
      </div>
      {/* Ctrl/⌘+Enter runs; captured before CodeMirror would insert a newline. */}
      <div className="text-[0.85rem]" aria-label={label}
        onKeyDownCapture={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); void run(); } }}>
        <CodeMirror
          value={code}
          onChange={onChange}
          extensions={extensions}
          theme={dark ? oneDark : "light"}
          minHeight={minHeight}
          basicSetup={{ foldGutter: false, highlightActiveLineGutter: true, autocompletion: true }}
          aria-label={label}
        />
      </div>
      {result && <RunOutput result={result} passed={passed} total={total} />}
    </div>
  );
}

export function RunOutput({ result, passed, total }: { result: RunResult; passed: number; total: number }) {
  const out = [result.stdout, result.stderr].filter(Boolean).join("");
  return (
    <div className="border-t border-border bg-surface" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2 text-xs text-subtle">
        <span>
          {result.status === "timeout" ? <span className="font-medium text-warning">Stopped: time limit reached</span>
            : result.status === "unavailable" ? <span className="font-medium text-danger">Runtime unavailable</span>
            : result.error ? <span className="font-medium text-danger">Error</span>
            : <span className="font-medium text-success">Finished</span>}
          {" · "}{result.engine}{result.status !== "unavailable" && ` · ${Math.round(result.durationMs)} ms`}
        </span>
        {total > 0 && <span className={cx("font-medium", passed === total ? "text-success" : "text-warning")}>{passed}/{total} tests passed</span>}
      </div>
      {(out || result.error) && (
        <pre className="max-h-64 overflow-auto px-3 py-2 font-mono text-[0.8rem] leading-relaxed whitespace-pre-wrap">
          {out}{result.error && <span className="text-danger">{out && !out.endsWith("\n") ? "\n" : ""}{result.error}</span>}
        </pre>
      )}
      {!out && !result.error && total === 0 && <p className="px-3 py-2 text-xs text-subtle">No output. Use <code className="font-mono">{"print()"}</code> / <code className="font-mono">console.log()</code> to show values.</p>}
      {total > 0 && (
        <ul className="space-y-1 px-3 pb-3 pt-1 text-xs">
          {result.tests.map((t, i) => (
            <li key={i} className="flex gap-2">
              <span className={t.passed ? "text-success" : "text-danger"} aria-hidden>{t.passed ? "✓" : "✗"}</span>
              <span className="min-w-0">
                <span className="font-medium">{t.hidden ? `Hidden test ${i + 1}` : t.name}</span>
                <span className="sr-only">{t.passed ? " passed" : " failed"}</span>
                {!t.passed && !t.hidden && (
                  <span className="block font-mono text-subtle">
                    {t.error ? t.error : <>expected <span className="text-fg">{t.expected}</span>, got <span className="text-fg">{t.actual}</span></>}
                  </span>
                )}
                {!t.passed && t.hidden && <span className="block text-subtle">This checks a case not shown above. Think about edge cases (empty input, negatives, duplicates).</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
