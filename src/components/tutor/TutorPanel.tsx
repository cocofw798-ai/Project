"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { EXERCISE_INDEX, LESSON_BY_ID } from "@/content";
import { recordHint } from "@/lib/actions";
import { tutorBus } from "@/lib/events";
import { getState, useAppState } from "@/lib/store";
import { emptyMemory, respond, type FollowUp, type Source, type TutorAction, type TutorMemory, type TutorReply } from "@/lib/tutor/engine";
import type { TutorResponse, TutorStatus, TutorTurn } from "@/server/ai/types";
import { Markdown } from "@/components/lesson/Markdown";
import { Button, Icon, Spinner, cx } from "@/components/ui";
import { getLastOutput, getLastRun, getTutorContext } from "./context";

type Turn =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; engine: "builtin"; basis: TutorReply["basis"]; sources: Source[]; followUps: FollowUp[] }
  | { role: "assistant"; content: string; engine: "cloud"; label: string };

const STARTERS: FollowUp[] = [
  { label: "Explain this lesson", action: "explain", text: "Can you explain the main idea of what I'm studying?" },
  { label: "Quiz me", action: "quiz", text: "Quiz me on this." },
];
const EXERCISE_STARTERS: FollowUp[] = [
  { label: "What is this asking?", action: "explain", text: "What is this exercise asking me to do?" },
  { label: "Give me a hint", action: "hint", text: "Can I have a hint?" },
];
const CODE_STARTERS: FollowUp[] = [{ label: "Why is my code failing?", action: "debug", text: "Why is my code failing?" }];

const BASIS: Record<TutorReply["basis"], string | null> = {
  lesson: "From Pawprint’s lessons",
  code: "From your code and its real test results",
  hints: "From this exercise’s hints",
  quiz: "Practice question — not recorded as progress",
  none: null,
};

function draftFor(id?: string) {
  if (!id) return undefined;
  try { return localStorage.getItem("pawprint.draft." + id) ?? undefined; } catch { return undefined; }
}

export function TutorPanel() {
  const s = useAppState();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [memory, setMemory] = useState<TutorMemory>(emptyMemory);
  const [focusEx, setFocusEx] = useState<string | undefined>();
  // Optional cloud model, only if whoever hosts this instance configured one.
  const [cloud, setCloud] = useState<TutorStatus | null>(null);
  const [useCloud, setUseCloud] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const memRef = useRef(memory);
  const turnsRef = useRef(turns);
  useEffect(() => { memRef.current = memory; turnsRef.current = turns; }, [memory, turns]);
  const checked = useRef(false);

  const openPanel = useCallback(() => {
    setOpen(true);
    if (!checked.current) {
      checked.current = true;
      fetch("/api/tutor", { cache: "no-store" }).then((r) => r.json()).then((st: TutorStatus) => setCloud(st.configured ? st : null)).catch(() => {});
    }
  }, []);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [turns, busy]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const buildContext = useCallback((exerciseId?: string) => {
    const base = getTutorContext();
    const exId = exerciseId ?? base.exerciseId;
    const st = getState();
    const entry = exId ? EXERCISE_INDEX[exId] : undefined;
    const rec = exId ? st.exercises[exId] : undefined;
    const isCode = entry?.exercise.kind === "code";
    return {
      lessonId: base.lessonId ?? entry?.lessonId,
      projectId: base.projectId ?? entry?.projectId,
      page: base.page,
      exerciseId: exId,
      code: isCode ? draftFor(exId) ?? (entry.exercise.kind === "code" ? entry.exercise.starter : undefined) : base.code,
      run: isCode && exId ? getLastRun(exId) : undefined,
      output: isCode && exId ? getLastOutput(exId) : base.output,
      attempts: rec?.attempts ?? 0,
      hintsUsed: rec?.hintsUsed ?? 0,
      solved: !!rec?.correct,
      experience: st.profile.experience,
      field: st.profile.primaryField,
      solvedIds: Object.entries(st.exercises).filter(([, r]) => r.correct).map(([id]) => id),
    };
  }, []);

  const sendBuiltin = useCallback((action: TutorAction, text: string, exerciseId?: string) => {
    const reply = respond({ action, message: text, context: buildContext(exerciseId), memory: memRef.current });
    if (reply.hint) recordHint(reply.hint.exerciseId, reply.hint.level);
    memRef.current = reply.memory;
    setMemory(reply.memory);
    setTurns((t) => [...t, { role: "user", content: text }, { role: "assistant", engine: "builtin", content: reply.md, basis: reply.basis, sources: reply.sources, followUps: reply.followUps }]);
  }, [buildContext]);

  const sendCloud = useCallback(async (action: TutorAction, text: string, exerciseId?: string) => {
    const ctx = buildContext(exerciseId);
    const history: TutorTurn[] = turnsRef.current.filter((t) => t.role === "user" || t.engine === "cloud").map((t) => ({ role: t.role, content: t.content }));
    setTurns((t) => [...t, { role: "user", content: text }]);
    setBusy(true);
    setError(null);
    try {
      const { run: _run, solvedIds: _s, solved: _so, ...context } = ctx;
      void _run; void _s; void _so;
      const res = await fetch("/api/tutor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, message: text, history, context }) });
      const data = (await res.json()) as TutorResponse;
      if (data.ok) setTurns((t) => [...t, { role: "assistant", engine: "cloud", content: data.reply, label: `${data.provider} · ${data.model}` }]);
      else { setError(data.error); setTurns((t) => t.slice(0, -1)); setInput(text); }
    } catch {
      setError("Couldn’t reach the server. The built-in tutor still works offline.");
      setTurns((t) => t.slice(0, -1));
      setInput(text);
    } finally { setBusy(false); }
  }, [buildContext]);

  const send = useCallback((action: TutorAction, text: string, exerciseId?: string) => {
    if (!text.trim() || busy) return;
    setInput("");
    if (useCloud && cloud) void sendCloud(action, text, exerciseId);
    else sendBuiltin(action, text, exerciseId);
  }, [busy, useCloud, cloud, sendCloud, sendBuiltin]);

  // Requests from exercises: "Explain my error" answers straight away; "Ask the tutor" focuses the exercise.
  useEffect(() => tutorBus.on((req) => {
    openPanel();
    setFocusEx(req.exerciseId);
    if (req.action === "debug") sendBuiltin("debug", req.text ?? "Why is my code failing?", req.exerciseId);
    else setTimeout(() => inputRef.current?.focus(), 50);
  }), [openPanel, sendBuiltin]);

  if (!s.profile.onboarded) return null;

  const ctxNow = getTutorContext();
  const focusEntry = focusEx ? EXERCISE_INDEX[focusEx] : undefined;
  const lessonId = ctxNow.lessonId ?? focusEntry?.lessonId;
  const starters = [
    ...(focusEntry ? EXERCISE_STARTERS : []),
    ...(focusEntry?.exercise.kind === "code" ? CODE_STARTERS : []),
    ...(lessonId && !focusEntry ? STARTERS.slice(0, 1) : []),
    STARTERS[1],
  ];
  const lastTurn = turns[turns.length - 1];
  const chips = lastTurn && lastTurn.role === "assistant" && lastTurn.engine === "builtin" && lastTurn.followUps.length ? lastTurn.followUps : starters;

  return (
    <>
      {!open && !s.prefs.focusMode && (
        <button onClick={openPanel} className="fixed bottom-6 right-4 z-30 hidden items-center lg:flex gap-2 rounded-full border border-border bg-surface px-4 py-2.5 text-sm font-medium shadow-lg hover:border-border-strong" aria-label="Open tutor">
          <Icon name="chat" className="h-4 w-4 text-accent-text" />Tutor
        </button>
      )}
      {open && (
        <div className="backdrop-in fixed inset-0 z-40 flex justify-end bg-black/30 lg:pointer-events-none lg:bg-transparent" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <aside role="dialog" aria-modal="false" aria-label="Tutor" className="panel-in pointer-events-auto flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl">
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <h2 className="font-display text-lg">Tutor</h2>
                <p className="text-xs text-subtle">{useCloud && cloud ? `Cloud AI · ${cloud.provider} (${cloud.model})` : "Built-in · runs on your device · no account needed"}</p>
              </div>
              <div className="flex items-center gap-1">
                {turns.length > 0 && <button onClick={() => { setTurns([]); setMemory(emptyMemory()); setError(null); }} className="rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-surface-2">Clear</button>}
                <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Close tutor"><Icon name="x" /></button>
              </div>
            </header>

            {cloud && (
              <div className="flex items-center gap-1 border-b border-border px-4 py-2 text-xs" role="radiogroup" aria-label="Tutor engine">
                {([["Built-in", false], ["Cloud AI", true]] as const).map(([label, v]) => (
                  <button key={label} role="radio" aria-checked={useCloud === v} onClick={() => setUseCloud(v)} className={cx("rounded-full px-2.5 py-1", useCloud === v ? "bg-accent-soft font-medium text-accent-text" : "text-muted hover:text-fg")}>{label}</button>
                ))}
                {useCloud && <span className="ml-auto text-subtle">AI answers can be wrong</span>}
              </div>
            )}

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
              {focusEntry && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs">
                  <span className="min-w-0 truncate text-muted">Looking at: <span className="text-fg">{focusEntry.lessonId ? LESSON_BY_ID[focusEntry.lessonId]?.title : "Project milestone"}</span> · {focusEntry.exercise.kind === "code" ? "coding exercise" : "exercise"}</span>
                  <button className="shrink-0 text-subtle hover:text-fg" onClick={() => setFocusEx(undefined)} aria-label="Stop focusing this exercise"><Icon name="x" className="h-3.5 w-3.5" /></button>
                </div>
              )}
              {turns.length === 0 && (
                <div className="space-y-2 text-sm text-muted">
                  <p>I can give step-by-step hints, find out why your code fails, explain any idea from the lessons and quiz you.</p>
                  <p className="text-xs text-subtle">I work from Pawprint’s own lessons and from running your code, so I don’t need an internet connection or an account. I’m not a chatbot — if something isn’t in the course, I’ll tell you rather than guess.</p>
                </div>
              )}
              {turns.map((t, i) => (
                <div key={i} className={cx("rounded-xl px-3.5 py-2.5 text-sm", t.role === "user" ? "ml-8 bg-accent-soft" : "mr-2 border border-border bg-surface-2")}>
                  {t.role === "user" ? <p className="whitespace-pre-wrap">{t.content}</p> : (
                    <>
                      <Markdown md={t.content} className="prose-lesson text-sm [&_pre]:text-xs [&_p]:my-2 [&_table]:text-xs" />
                      {t.engine === "builtin" ? (
                        (BASIS[t.basis] || t.sources.length > 0) && (
                          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 border-t border-border pt-2 text-[11px] text-subtle">
                            {BASIS[t.basis] && <span>{BASIS[t.basis]}</span>}
                            {t.sources.map((src) => <Link key={src.href + src.label} href={src.href} className="text-accent-text hover:underline">· {src.label}</Link>)}
                          </p>
                        )
                      ) : <p className="mt-2 border-t border-border pt-2 text-[11px] text-subtle">Generated by {t.label}</p>}
                    </>
                  )}
                </div>
              ))}
              {busy && <div className="flex items-center gap-2 text-sm text-muted"><Spinner label="Waiting for the cloud model" /> Waiting for the cloud model…</div>}
              {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            </div>

            <div className="border-t border-border p-3">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {chips.map((q) => (
                  <button key={q.label} disabled={busy} onClick={() => send(q.action, q.text, focusEx)} className="rounded-full border border-border px-2.5 py-1 text-xs text-muted hover:border-border-strong hover:text-fg disabled:opacity-50">{q.label}</button>
                ))}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send("ask", input, focusEx); }} className="flex gap-2">
                <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={4000}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                  placeholder={memory.quiz ? "Your answer…" : "Ask about a concept, or paste an error…"} aria-label="Message the tutor"
                  className="min-h-[2.75rem] flex-1 resize-none rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                <Button type="submit" variant="primary" disabled={busy || !input.trim()} className="self-end">Send</Button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
