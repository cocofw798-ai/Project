"use client";
import { useMemo, useRef, useState } from "react";
import type { Exercise as ExerciseT } from "@/content/types";
import { recordAttempt, recordHint, recordReveal, recordSubmission } from "@/lib/actions";
import { tutorBus } from "@/lib/events";
import { checkCircuit, checkFill, checkMatch, checkMcq, checkMulti, checkOrder, checkPredict, seededShuffle, type CheckResult } from "@/lib/exercise-check";
import { evaluateCircuit, type Circuit } from "@/lib/logic";
import { useAppState } from "@/lib/store";
import { glow, nudge } from "@/lib/motion";
import { CodeEditor } from "@/components/code/CodeEditor";
import { CircuitBuilder } from "@/components/logic/CircuitBuilder";
import { Button, Icon, cx } from "@/components/ui";
import { Inline, Markdown } from "./Markdown";

const KIND_LABEL: Record<ExerciseT["kind"], string> = {
  mcq: "Multiple choice", multi: "Select all that apply", fill: "Fill in the blanks", order: "Put in order",
  match: "Match", predict: "Predict the output", code: "Coding exercise", circuit: "Circuit design",
};

/**
 * One exercise with checking, layered hints, an optional solution reveal and
 * explanation. Progress is recorded through actions; nothing is marked
 * correct unless the answer actually checks out.
 */
export function Exercise({ exercise: ex, index, mastery = false, onSolved }: { exercise: ExerciseT; index?: number; mastery?: boolean; onSolved?: () => void }) {
  const s = useAppState();
  const rec = s.exercises[ex.id];
  const [result, setResult] = useState<CheckResult | null>(null);
  const [localHints, setHints] = useState(0);
  // Hints opened here or given by the tutor are the same hints, so show them together.
  const hints = Math.min(ex.hints.length, Math.max(localHints, rec?.hintsUsed ?? 0));
  const [revealed, setRevealed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [practice, setPractice] = useState(0); // bump to reset local inputs for practice
  const solvedBefore = !!rec?.correct;

  const box = useRef<HTMLElement>(null);
  const [tries, setTries] = useState(0);
  const submit = (r: CheckResult) => {
    setResult(r);
    setAttempted(true);
    setTries((n) => n + 1);
    if (r.message === "Choose an answer first." || r.message === "Match every item first.") return;
    recordAttempt(ex.id, r.correct);
    if (r.correct) { glow(box.current); onSolved?.(); }
    else nudge(box.current);
  };
  const showHint = () => { const n = Math.min(hints + 1, ex.hints.length); setHints(n); recordHint(ex.id, n); };
  const reveal = () => { setRevealed(true); recordReveal(ex.id); };

  return (
    <section ref={box} aria-labelledby={`ex-${ex.id}`} className={cx("rounded-xl border bg-surface p-4 sm:p-5", mastery ? "border-secondary/40" : "border-border")}>
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p id={`ex-${ex.id}`} className="label">
          {index !== undefined && `Exercise ${index} · `}{KIND_LABEL[ex.kind]}
        </p>
        {solvedBefore && (
          <span className="flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
            <Icon name="check" className="h-3.5 w-3.5" />Solved{rec?.revealed ? " (with solution)" : ""}
          </span>
        )}
      </header>
      <div data-perch-text><Markdown md={ex.prompt} /></div>

      <div className="mt-4" key={practice}>
        <Body ex={ex} onSubmit={submit} result={result} />
      </div>

      {result && (
        <div key={tries} role="status" className={cx(result.correct ? "feedback-in" : "feedback-in feedback-no", "mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-sm", result.correct ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
          {result.correct && (
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="check-draw" /></svg>
          )}
          <span><Inline text={result.message} /></span>
        </div>
      )}

      {/* Hints */}
      {hints > 0 && (
        <ol className="mt-3 space-y-2">
          {ex.hints.slice(0, hints).map((h, i) => (
            <li key={i} className="flex gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm">
              <Icon name="lightbulb" className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" />
              <span><span className="font-medium">Hint {i + 1}. </span><Inline text={h} /></span>
            </li>
          ))}
        </ol>
      )}

      {(result?.correct || revealed) && (
        <div className="mt-3 rounded-lg border border-border bg-surface-2 px-3 py-2.5 text-sm">
          <p className="mb-1 font-medium">{result?.correct ? "Why this works" : "Solution"}</p>
          {!result?.correct && <SolutionView ex={ex} />}
          <Markdown md={ex.explanation} className="prose-lesson text-sm" />
        </div>
      )}

      <footer className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {hints < ex.hints.length && !result?.correct && (
          <Button variant="ghost" onClick={showHint} data-cat-hint className="h-8 px-2.5 text-xs"><Icon name="lightbulb" className="h-3.5 w-3.5" />{hints === 0 ? "Hint" : "Another hint"} <span className="text-subtle">({hints}/{ex.hints.length})</span></Button>
        )}
        {!result?.correct && !revealed && (attempted || hints >= ex.hints.length) && (
          <Button variant="ghost" onClick={reveal} className="h-8 px-2.5 text-xs" title="Seeing the solution still lets you complete the lesson, but not earn mastery for this exercise">Show solution</Button>
        )}
        <Button variant="ghost" onClick={() => tutorBus.emit({ action: "hint", exerciseId: ex.id })} className="h-8 px-2.5 text-xs"><Icon name="chat" className="h-3.5 w-3.5" />Ask the tutor</Button>
        {(result || revealed) && (
          <Button variant="ghost" onClick={() => { setResult(null); setRevealed(false); setPractice((p) => p + 1); }} className="ml-auto h-8 px-2.5 text-xs"><Icon name="reset" className="h-3.5 w-3.5" />Try again</Button>
        )}
      </footer>
      {mastery && revealed && !rec?.correct && <p className="mt-2 text-xs text-subtle">Solutions you reveal don’t count toward mastery. Come back later and solve it without the solution to master this lesson.</p>}
    </section>
  );
}

function SolutionView({ ex }: { ex: ExerciseT }) {
  switch (ex.kind) {
    case "mcq": return <p className="mb-2">Answer: <Inline text={ex.options[ex.answer]} /></p>;
    case "multi": return <ul className="mb-2 list-disc pl-5">{ex.answers.map((a) => <li key={a}><Inline text={ex.options[a]} /></li>)}</ul>;
    case "fill": return <p className="mb-2">{ex.blanks.map((b) => b[0]).join(" · ")}</p>;
    case "order": return <ol className="mb-2 list-decimal pl-5">{ex.items.map((i) => <li key={i}><Inline text={i} /></li>)}</ol>;
    case "match": return <ul className="mb-2 space-y-0.5">{ex.pairs.map(([l, r]) => <li key={l}><Inline text={l} /> → <strong>{r}</strong></li>)}</ul>;
    case "predict": return <pre className="mb-2 rounded bg-surface-3 px-2 py-1 font-mono text-xs whitespace-pre-wrap">{ex.answer}</pre>;
    case "code": return ex.solution ? <pre className="mb-2 overflow-x-auto rounded bg-surface-3 px-3 py-2 font-mono text-xs">{ex.solution}</pre> : <p className="mb-2 text-muted">No reference solution is stored for this exercise.</p>;
    case "circuit": return <p className="mb-2">Target outputs (rows in binary order): <span className="font-mono">{ex.expected.join(" ")}</span></p>;
  }
}

function CheckButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return <Button variant="primary" onClick={onClick} disabled={disabled} data-perch className="mt-3 h-9 px-4 text-sm">Check answer</Button>;
}

function Body({ ex, onSubmit, result }: { ex: ExerciseT; onSubmit: (r: CheckResult) => void; result: CheckResult | null }) {
  switch (ex.kind) {
    case "mcq": return <Mcq ex={ex} onSubmit={onSubmit} result={result} />;
    case "multi": return <Multi ex={ex} onSubmit={onSubmit} result={result} />;
    case "fill": return <Fill ex={ex} onSubmit={onSubmit} result={result} />;
    case "order": return <Order ex={ex} onSubmit={onSubmit} result={result} />;
    case "match": return <Match ex={ex} onSubmit={onSubmit} result={result} />;
    case "predict": return <Predict ex={ex} onSubmit={onSubmit} />;
    case "code": return <CodeEx ex={ex} onSubmit={onSubmit} />;
    case "circuit": return <CircuitEx ex={ex} onSubmit={onSubmit} />;
  }
}

type P<K extends ExerciseT["kind"]> = { ex: Extract<ExerciseT, { kind: K }>; onSubmit: (r: CheckResult) => void; result?: CheckResult | null };

function Mcq({ ex, onSubmit, result }: P<"mcq">) {
  const [chosen, setChosen] = useState<number | null>(null);
  return (
    <fieldset>
      <legend className="sr-only">Choose one answer</legend>
      <div className="space-y-2">
        {ex.options.map((o, i) => (
          <label key={i} data-perch data-cat-answer={i === ex.answer ? "" : undefined} className={cx("ex-option flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors",
            chosen === i ? "border-accent bg-accent-softer" : "border-border hover:border-border-strong",
            result && chosen === i && (result.correct ? "border-success" : "border-warning"))}>
            <input type="radio" name={ex.id} checked={chosen === i} onChange={() => setChosen(i)} className="mt-0.5 accent-[var(--accent)]" />
            <span><Inline text={o} /></span>
          </label>
        ))}
      </div>
      <CheckButton onClick={() => onSubmit(checkMcq(ex, chosen))} disabled={chosen === null} />
    </fieldset>
  );
}

function Multi({ ex, onSubmit, result }: P<"multi">) {
  const [chosen, setChosen] = useState<number[]>([]);
  const toggle = (i: number) => setChosen((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]));
  return (
    <fieldset>
      <legend className="sr-only">Select all correct answers</legend>
      <div className="space-y-2">
        {ex.options.map((o, i) => (
          <label key={i} data-perch data-cat-answer={ex.answers.includes(i) ? "" : undefined} className={cx("ex-option flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm",
            chosen.includes(i) ? "border-accent bg-accent-softer" : "border-border hover:border-border-strong",
            result?.parts && !result.parts[i] && "border-warning")}>
            <input type="checkbox" checked={chosen.includes(i)} onChange={() => toggle(i)} className="mt-0.5 accent-[var(--accent)]" />
            <span><Inline text={o} /></span>
          </label>
        ))}
      </div>
      <CheckButton onClick={() => onSubmit(checkMulti(ex, chosen))} disabled={!chosen.length} />
    </fieldset>
  );
}

function Fill({ ex, onSubmit, result }: P<"fill">) {
  const parts = ex.template.split("___");
  const [vals, setVals] = useState<string[]>(() => ex.blanks.map(() => ""));
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(checkFill(ex, vals)); }}>
      <div className="rounded-lg bg-surface-2 p-3 font-mono text-sm leading-9 whitespace-pre-wrap">
        {parts.map((p, i) => (
          <span key={i}>
            {p}
            {i < parts.length - 1 && (
              <input aria-label={`Blank ${i + 1}`} value={vals[i]} onChange={(e) => setVals((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
                autoCapitalize="off" autoCorrect="off" spellCheck={false}
                className={cx("mx-1 inline-block h-8 w-28 rounded-md border bg-surface px-2 align-middle font-mono text-sm",
                  result?.parts ? (result.parts[i] ? "border-success" : "border-warning") : "border-border-strong")} />
            )}
          </span>
        ))}
      </div>
      <Button type="submit" variant="primary" className="mt-3 h-9 px-4 text-sm" disabled={vals.some((v) => !v.trim())}>Check answer</Button>
    </form>
  );
}

function Order({ ex, onSubmit, result }: P<"order">) {
  const [items, setItems] = useState(() => seededShuffle(ex.items, ex.id));
  const move = (i: number, d: -1 | 1) => setItems((a) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return a; [b[i], b[j]] = [b[j], b[i]]; return b; });
  return (
    <div>
      <ol className="space-y-2">
        {items.map((it, i) => (
          <li key={it} data-perch className={cx("flex items-center gap-2 rounded-lg border bg-surface-2 px-3 py-2 text-sm", result?.parts ? (result.parts[i] ? "border-success" : "border-warning") : "border-border")}>
            <span className="w-5 text-xs text-subtle">{i + 1}.</span>
            <span className="flex-1"><Inline text={it} /></span>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface-3 disabled:opacity-30" aria-label={`Move “${it}” up`}>↑</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface-3 disabled:opacity-30" aria-label={`Move “${it}” down`}>↓</button>
          </li>
        ))}
      </ol>
      <CheckButton onClick={() => onSubmit(checkOrder(ex, items))} />
    </div>
  );
}

function Match({ ex, onSubmit, result }: P<"match">) {
  const rights = useMemo(() => seededShuffle([...new Set(ex.pairs.map(([, r]) => r))], ex.id + ":r"), [ex]);
  const [chosen, setChosen] = useState<(string | null)[]>(() => ex.pairs.map(() => null));
  return (
    <div>
      <ul className="space-y-2">
        {ex.pairs.map(([left], i) => (
          <li key={i} data-perch className={cx("grid min-w-0 grid-cols-1 items-center gap-2 rounded-lg border bg-surface-2 px-3 py-2 text-sm sm:grid-cols-[1fr_14rem]", result?.parts ? (result.parts[i] ? "border-success" : "border-warning") : "border-border")}>
            <span><Inline text={left} /></span>
            <select aria-label={`Match for: ${left}`} value={chosen[i] ?? ""} onChange={(e) => setChosen((c) => c.map((x, j) => (j === i ? e.target.value || null : x)))}
              className="h-9 w-full min-w-0 rounded-lg border border-border bg-surface px-2 text-sm">
              <option value="">Choose…</option>
              {rights.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </li>
        ))}
      </ul>
      <CheckButton onClick={() => onSubmit(checkMatch(ex, chosen))} disabled={chosen.some((c) => !c)} />
    </div>
  );
}

function Predict({ ex, onSubmit }: P<"predict">) {
  const [answer, setAnswer] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(checkPredict(ex, answer)); }}>
      <pre className="overflow-x-auto rounded-lg bg-surface-2 px-3 py-2.5 font-mono text-sm"><code>{ex.code}</code></pre>
      <label className="mt-3 block text-sm font-medium" htmlFor={`pred-${ex.id}`}>What does it print? <span className="font-normal text-subtle">(one line per printed line)</span></label>
      <textarea id={`pred-${ex.id}`} value={answer} onChange={(e) => setAnswer(e.target.value)} rows={Math.max(2, ex.answer.split("\n").length)}
        spellCheck={false} className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm focus:border-accent focus:outline-none" />
      <Button type="submit" variant="primary" className="mt-2 h-9 px-4 text-sm" disabled={!answer.trim()}>Check answer</Button>
    </form>
  );
}

function CodeEx({ ex, onSubmit }: P<"code">) {
  const s = useAppState();
  const subs = s.submissions[ex.id] ?? [];
  return (
    <div>
      <CodeEditor
        language={ex.language}
        initial={ex.starter}
        tests={ex.tests}
        draftKey={ex.id}
        extra={<Button variant="ghost" className="h-8 px-2.5 text-xs" onClick={() => tutorBus.emit({ action: "debug", exerciseId: ex.id })}>Explain my error</Button>}
        onResult={(r, code) => {
          if (r.status === "unavailable") return;
          const passed = r.tests.filter((t) => t.passed).length;
          recordSubmission(ex.id, { language: ex.language, code, passed, total: r.tests.length });
          const all = r.tests.length > 0 && passed === r.tests.length && !r.error;
          onSubmit({
            correct: all,
            message: all ? `All ${passed} tests passed.`
              : r.status === "timeout" ? "Your code ran past the time limit. Look for a loop that never ends."
              : r.error && !r.tests.length ? "Your code raised an error before the tests could run. Read the message below the editor."
              : `${passed} of ${r.tests.length} tests passed.`,
          });
        }}
      />
      {subs.length > 0 && (
        <details className="mt-2 text-xs text-subtle">
          <summary className="cursor-pointer">Submission history ({subs.length})</summary>
          <ul className="mt-1 space-y-0.5">
            {subs.map((x, i) => <li key={i}>{new Date(x.at).toLocaleString()} · {x.passed}/{x.total} tests</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

function CircuitEx({ ex, onSubmit }: P<"circuit">) {
  const [c, setC] = useState<Circuit>({ inputs: ex.inputs, gates: [], output: null });
  const ev = evaluateCircuit(c);
  return (
    <div>
      <CircuitBuilder circuit={c} onChange={setC} allowed={ex.allowedGates} expected={ex.expected} />
      {ex.allowedGates && <p className="mt-2 text-xs text-subtle">Allowed gates: {ex.allowedGates.join(", ")}</p>}
      <CheckButton onClick={() => onSubmit(checkCircuit(ex, ev.ok ? ev.outputs : null))} />
    </div>
  );
}
