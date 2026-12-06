"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { EXERCISE_INDEX } from "@/content";
import { tutorBus, type TutorRequest } from "@/lib/events";
import { getState, useAppState } from "@/lib/store";
import type { TutorAction, TutorResponse, TutorStatus, TutorTurn } from "@/server/ai/types";
import { Markdown } from "@/components/lesson/Markdown";
import { Button, Icon, Spinner, cx } from "@/components/ui";
import { getLastOutput, getTutorContext } from "./context";

const QUICK: { action: TutorAction; label: string; text: string }[] = [
  { action: "hint", label: "Give me a hint", text: "Can I have a hint for what I'm working on? Please don't give away the answer." },
  { action: "explain", label: "Explain this", text: "Can you explain the main idea of what I'm studying right now?" },
  { action: "simplify", label: "Explain more simply", text: "Can you explain this more simply, with an analogy?" },
  { action: "example", label: "Another example", text: "Can you show me a different example of this idea?" },
  { action: "debug", label: "Why is my code failing?", text: "My code isn't working. Can you help me understand why, without just fixing it for me?" },
  { action: "quiz", label: "Quiz me", text: "Quiz me on this topic with a couple of short questions." },
];

function draftFor(id?: string) {
  if (!id) return undefined;
  try { return localStorage.getItem("pawprint.draft." + id) ?? undefined; } catch { return undefined; }
}

export function TutorPanel() {
  const s = useAppState();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<TutorStatus | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusEx, setFocusEx] = useState<string | undefined>();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const loadStatus = useCallback(() => {
    setStatusError(false);
    fetch("/api/tutor", { cache: "no-store" }).then((r) => r.json()).then(setStatus).catch(() => setStatusError(true));
  }, []);

  const statusRef = useRef(status);
  useEffect(() => { statusRef.current = status; }, [status]);
  const openPanel = useCallback(() => { setOpen(true); if (!statusRef.current) loadStatus(); }, [loadStatus]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [turns, busy]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const send = useCallback(async (action: TutorAction, text: string, exerciseId?: string) => {
    if (!text.trim() || busy) return;
    const ctxBase = getTutorContext();
    const exId = exerciseId ?? ctxBase.exerciseId;
    const st = getState();
    const rec = exId ? st.exercises[exId] : undefined;
    const isCode = exId && EXERCISE_INDEX[exId]?.exercise.kind === "code";
    const context = {
      ...ctxBase,
      exerciseId: exId,
      lessonId: ctxBase.lessonId ?? (exId ? EXERCISE_INDEX[exId]?.lessonId : undefined),
      projectId: ctxBase.projectId ?? (exId ? EXERCISE_INDEX[exId]?.projectId : undefined),
      code: isCode ? draftFor(exId) : ctxBase.code,
      output: isCode && exId ? getLastOutput(exId) : ctxBase.output,
      hintsUsed: rec?.hintsUsed ?? 0, attempts: rec?.attempts ?? 0,
      experience: st.profile.experience, field: st.profile.primaryField,
    };
    const history = turns;
    setTurns((t) => [...t, { role: "user", content: text }]);
    setInput("");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/tutor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, message: text, history, context }) });
      const data = (await res.json()) as TutorResponse;
      if (data.ok) setTurns((t) => [...t, { role: "assistant", content: data.reply }]);
      else {
        setError(data.error + (data.retryAfter ? ` (try again in about ${Math.ceil(data.retryAfter / 60)} min)` : ""));
        if (data.code === "not_configured") setStatus({ configured: false, provider: null, model: null });
        setTurns((t) => t.slice(0, -1));
        setInput(text);
      }
    } catch {
      setError("Couldn’t reach the server. Check your connection and try again.");
      setTurns((t) => t.slice(0, -1));
      setInput(text);
    } finally { setBusy(false); }
  }, [busy, turns]);

  // Requests from exercises ("Ask the tutor", "Explain my error")
  const pending = useRef<TutorRequest | null>(null);
  useEffect(() => tutorBus.on((req) => {
    openPanel();
    setFocusEx(req.exerciseId);
    const q = QUICK.find((x) => x.action === req.action);
    pending.current = req;
    setInput(req.text ?? q?.text ?? "");
    setTimeout(() => inputRef.current?.focus(), 50);
  }), [openPanel]);

  if (!s.profile.onboarded) return null;

  const configured = status?.configured;
  return (
    <>
      {!open && !s.prefs.focusMode && (
        <button onClick={openPanel} className="fixed bottom-20 right-4 z-30 flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2.5 text-sm font-medium shadow-lg hover:border-border-strong lg:bottom-6" aria-label="Open AI tutor">
          <Icon name="chat" className="h-4 w-4 text-accent-text" />Tutor
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/30 lg:pointer-events-none lg:bg-transparent" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <aside role="dialog" aria-modal="false" aria-label="AI tutor" className="fade-in pointer-events-auto flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl">
            <header className="flex items-center justify-between border-b border-border px-4 py-3">
              <div>
                <h2 className="font-display text-lg">Tutor</h2>
                <p className="text-xs text-subtle">
                  {status === null ? (statusError ? "Status unavailable" : "Checking…") : configured ? `AI · ${status.provider} (${status.model})` : "Not configured"}
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Close tutor"><Icon name="x" /></button>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {statusError && (
                <div className="rounded-lg border border-border p-3 text-sm text-muted">Couldn’t check the tutor’s status. <button className="text-accent-text underline" onClick={loadStatus}>Retry</button></div>
              )}
              {status && !configured && (
                <div className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm">
                  <p className="font-medium text-warning">The AI tutor isn’t available on this server.</p>
                  <p className="mt-2 text-fg/90">It needs an Anthropic API key configured by whoever runs this Pawprint instance (the <code>ANTHROPIC_API_KEY</code> environment variable on the server). A Claude Pro or Max subscription doesn’t provide API access.</p>
                  <p className="mt-2 text-fg/90">Everything else works without it: every exercise has built-in layered hints, solutions and explanations, and your code runs for real in the browser.</p>
                </div>
              )}
              {configured && turns.length === 0 && (
                <div className="text-sm text-muted">
                  <p>Ask about the lesson, an exercise or your code. The tutor sees the page you’re on{focusEx ? " and the exercise you picked" : ""}, guides you with hints first, and won’t just hand over answers.</p>
                  <p className="mt-2 text-xs text-subtle">Responses are generated by an AI model and can be wrong; check important details. Conversations are not saved.</p>
                </div>
              )}
              {turns.map((t, i) => (
                <div key={i} className={cx("rounded-xl px-3.5 py-2.5 text-sm", t.role === "user" ? "ml-8 bg-accent-soft" : "mr-4 border border-border bg-surface-2")}>
                  {t.role === "assistant" ? <Markdown md={t.content} className="prose-lesson text-sm [&_pre]:text-xs" /> : <p className="whitespace-pre-wrap">{t.content}</p>}
                </div>
              ))}
              {busy && <div className="flex items-center gap-2 text-sm text-muted"><Spinner label="Thinking" /> Thinking…</div>}
              {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
            </div>

            {configured && (
              <div className="border-t border-border p-3">
                <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                  {QUICK.map((q) => (
                    <button key={q.action} disabled={busy} onClick={() => send(q.action, q.text, focusEx)} className="shrink-0 rounded-full border border-border px-2.5 py-1 text-xs text-muted hover:border-border-strong hover:text-fg disabled:opacity-50">{q.label}</button>
                  ))}
                </div>
                <form onSubmit={(e) => { e.preventDefault(); const req = pending.current; pending.current = null; send(req?.action ?? "ask", input, focusEx); }} className="flex gap-2">
                  <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} rows={2} maxLength={4000}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                    placeholder="Ask a question…" aria-label="Message the tutor"
                    className="min-h-[2.75rem] flex-1 resize-none rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:border-accent focus:outline-none" />
                  <Button type="submit" variant="primary" disabled={busy || !input.trim()} className="self-end">Send</Button>
                </form>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
