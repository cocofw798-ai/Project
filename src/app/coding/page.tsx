"use client";
import Link from "next/link";
import { useState } from "react";
import { codingExercises, LESSON_BY_ID } from "@/content";
import type { CodeLanguage } from "@/content/types";
import { LANGUAGES, PLANNED_LANGUAGES } from "@/lib/execution";
import { useAppState } from "@/lib/store";
import { CodeEditor } from "@/components/code/CodeEditor";
import { useTutorContext } from "@/components/tutor/context";
import { Card, Icon, PageHeader, Tag, cx } from "@/components/ui";

const STARTERS: Record<CodeLanguage, string> = {
  python: `# A scratchpad. Your code runs in an isolated Python runtime in this tab.\n\ndef greet(name):\n    return f"Hello, {name}!"\n\nfor who in ["Ada", "Alan", "Grace"]:\n    print(greet(who))\n`,
  javascript: `// A scratchpad. Your code runs in an isolated Web Worker with no network access.\n\nfunction greet(name) {\n  return \`Hello, \${name}!\`;\n}\n\nfor (const who of ["Ada", "Alan", "Grace"]) {\n  console.log(greet(who));\n}\n`,
};

export default function CodingPage() {
  const s = useAppState();
  const [lang, setLang] = useState<CodeLanguage>(s.profile.preferredLanguage ?? "python");
  const info = LANGUAGES.find((l) => l.id === lang)!;
  const exercises = codingExercises();
  useTutorContext({ page: "Coding Lab scratchpad" });

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Coding Lab" title="Write and run code">
        Real execution, in your browser, sandboxed. Nothing you run here touches the server.
      </PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Language">
            {LANGUAGES.map((l) => (
              <button key={l.id} role="radio" aria-checked={lang === l.id} onClick={() => setLang(l.id)}
                className={cx("h-9 rounded-lg px-3 text-sm font-medium", lang === l.id ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted hover:text-fg")}>{l.label}</button>
            ))}
            <span className="text-xs text-subtle">Planned (needs a server-side sandbox): {PLANNED_LANGUAGES.join(", ")}</span>
          </div>
          <CodeEditor key={lang} language={lang} initial={STARTERS[lang]} draftKey={`playground:${lang}`} minHeight="320px" label={`${info.label} scratchpad`} />
          <p className="mt-2 text-xs text-subtle">{info.engine}. {info.note} Time limit: {lang === "python" ? 8 : 4} s per run. Press Ctrl/⌘ + Enter to run.</p>
        </div>
        <aside>
          <Card className="p-4">
            <h2 className="h-sub">Coding exercises</h2>
            <p className="mt-1 text-xs text-muted">Each has visible and hidden tests that really run against your code.</p>
            <ul className="mt-3 space-y-2">
              {exercises.map(({ exercise, lessonId }) => {
                const rec = s.exercises[exercise.id];
                const l = LESSON_BY_ID[lessonId!];
                return (
                  <li key={exercise.id}>
                    <Link href={`/lessons/${lessonId}#ex-${exercise.id}`} className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-2">
                      <span className={cx("mt-0.5", rec?.correct ? "text-success" : "text-subtle")} aria-label={rec?.correct ? "Solved" : "Not solved"}>{rec?.correct ? <Icon name="check" className="h-4 w-4" /> : <Icon name="code" className="h-4 w-4" />}</span>
                      <span className="min-w-0">
                        <span className="line-clamp-2">{exercise.prompt.split(/(?<=[.?!:])\s/)[0].replace(/`|\*\*/g, "")}</span>
                        <span className="text-xs text-subtle">{l.title} · <Tag className="px-1 py-0 text-[0.6rem]">{exercise.kind === "code" ? exercise.language : ""}</Tag></span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
