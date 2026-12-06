"use client";
import { useEffect, useRef, useState } from "react";
import { saveNote } from "@/lib/actions";
import { useAppState } from "@/lib/store";

/** A private, autosaving note attached to a lesson/subject/project. Stored with the rest of the learner's data. */
export function Notes({ noteKey, label = "Your notes" }: { noteKey: string; label?: string }) {
  const s = useAppState();
  const stored = s.notes[noteKey]?.text ?? "";
  const [text, setText] = useState(stored);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div>
      <label htmlFor={`note-${noteKey}`} className="flex items-center justify-between text-sm font-medium">
        {label}<span className="text-xs font-normal text-subtle" aria-live="polite">{saved ? (stored ? "Saved" : "") : "Saving…"}</span>
      </label>
      <textarea id={`note-${noteKey}`} value={text} rows={5} placeholder="Write down what clicked, questions to revisit, or a summary in your own words."
        onChange={(e) => { const v = e.target.value; setText(v); setSaved(false); clearTimeout(timer.current); timer.current = setTimeout(() => { saveNote(noteKey, v); setSaved(true); }, 600); }}
        className="mt-1.5 w-full resize-y rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:border-accent focus:outline-none" />
    </div>
  );
}
