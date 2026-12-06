"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DISCIPLINE_BY_ID, PROJECT_BY_ID, SUBJECT_BY_ID } from "@/content";
import { completeMilestone, saveReflection, startProject } from "@/lib/actions";
import { projectProgress } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { SaveButton } from "@/components/common/SaveButton";
import { Exercise } from "@/components/lesson/Exercise";
import { Markdown } from "@/components/lesson/Markdown";
import { useTutorContext } from "@/components/tutor/context";
import { Button, Card, Icon, ProgressBar, Tag, cx } from "@/components/ui";

export function ProjectView({ id }: { id: string }) {
  const s = useAppState();
  const p = PROJECT_BY_ID[id];
  const rec = s.projects[id];
  const pp = projectProgress(s, id);
  useTutorContext({ projectId: id, page: `Project: ${p.title}` });

  return (
    <div className="fade-in mx-auto max-w-4xl">
      <nav aria-label="Breadcrumb" className="mb-2 text-xs text-subtle"><Link href="/projects" className="hover:underline">Projects</Link> / {p.title}</nav>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Tag>{DISCIPLINE_BY_ID[p.discipline].name}</Tag>
          <h1 className="h-page mt-2">{p.title}</h1>
          <p className="mt-2 max-w-2xl text-muted">{p.summary}</p>
        </div>
        <SaveButton item={{ kind: "project", id, title: p.title, href: `/projects/${id}` }} />
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">{p.skills.map((k) => <Tag key={k}>{k}</Tag>)}</div>
      <p className="mt-3 text-xs text-subtle">Builds on: {p.subjectIds.map((sid) => SUBJECT_BY_ID[sid]).filter(Boolean).map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link href={`/subjects/${x.id}`} className="hover:underline">{x.title}</Link></span>)}</p>

      {!rec ? (
        <Card className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">{p.milestones.length} milestones. Each is checked by tests that run your code.</p>
          <Button variant="primary" onClick={() => startProject(id)}>Start project</Button>
        </Card>
      ) : (
        <div className="mt-6">
          <ProgressBar value={pp.done / pp.total} label="Milestones completed" />
          <p className="mt-1 text-xs text-muted">{pp.done}/{pp.total} milestones{pp.completed && " · Project complete"}</p>
          <ol className="mt-6 space-y-6">
            {p.milestones.map((m, i) => {
              const done = !!rec.milestones[m.id];
              return (
                <li key={m.id}>
                  <div className="mb-2 flex items-center gap-2">
                    <span className={cx("grid h-7 w-7 place-items-center rounded-full text-xs font-semibold", done ? "bg-success text-bg" : "bg-surface-3 text-muted")}>{done ? <Icon name="check" className="h-4 w-4" /> : i + 1}</span>
                    <h2 className="h-sub">{m.title}</h2>
                  </div>
                  <Markdown md={m.brief} />
                  <div className="mt-3"><Exercise exercise={m.exercise} onSolved={() => completeMilestone(id, m.id)} /></div>
                </li>
              );
            })}
          </ol>
          <Card className="mt-8">
            <h2 className="h-sub">Reflection</h2>
            <Markdown md={p.reflection} className="prose-lesson mt-1 text-sm text-muted" />
            <Reflection id={id} initial={rec.reflection ?? ""} />
            {pp.completed && <p className="mt-3 text-sm text-success">This project appears in your portfolio on the Progress page.</p>}
          </Card>
        </div>
      )}
    </div>
  );
}

function Reflection({ id, initial }: { id: string; initial: string }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(true);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <div className="mt-3">
      <label htmlFor="reflection" className="sr-only">Your reflection</label>
      <textarea id="reflection" rows={5} value={text} maxLength={5000}
        onChange={(e) => { const v = e.target.value; setText(v); setSaved(false); clearTimeout(t.current); t.current = setTimeout(() => { saveReflection(id, v); setSaved(true); }, 600); }}
        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm focus:border-accent focus:outline-none" placeholder="What did you build? What was hard? What would you change?" />
      <p className="text-xs text-subtle" aria-live="polite">{saved ? (text ? "Saved" : "") : "Saving…"}</p>
    </div>
  );
}
