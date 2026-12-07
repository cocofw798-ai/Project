"use client";
import Link from "next/link";
import { DISCIPLINE_BY_ID, PROJECTS } from "@/content";
import { PLANNED_PROJECTS } from "@/content/projects";
import { projectProgress } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { PageHeader, ProgressBar, Tag } from "@/components/ui";

export default function ProjectsPage() {
  const s = useAppState();
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Projects" title="Build something real">Multi-step projects with milestones checked by real tests. Finished projects go into your portfolio.</PageHeader>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
        {PROJECTS.map((p) => {
          const pp = projectProgress(s, p.id);
          return (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`} className="block h-full rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong">
                <div className="flex items-center justify-between gap-2">
                  <Tag>{DISCIPLINE_BY_ID[p.discipline].name}</Tag>
                  <span className="text-xs text-subtle">{pp.completed ? "Completed" : pp.started ? "In progress" : `${p.milestones.length} milestones`}</span>
                </div>
                <h2 className="h-sub mt-3">{p.title}</h2>
                <p className="mt-1 text-sm text-muted">{p.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{p.skills.map((k) => <Tag key={k}>{k}</Tag>)}</div>
                {pp.started && <ProgressBar value={pp.done / pp.total} className="mt-4" label={`${p.title} progress`} />}
              </Link>
            </li>
          );
        })}
      </ul>
      <h2 className="h-section mt-10">Coming later</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {PLANNED_PROJECTS.map((p) => <li key={p.title} className="rounded-full border border-dashed border-border px-3 py-1 text-sm text-muted">{p.title} · {DISCIPLINE_BY_ID[p.discipline].short}</li>)}
      </ul>
    </div>
  );
}
