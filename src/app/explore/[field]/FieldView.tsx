"use client";
import Link from "next/link";
import { DISCIPLINE_BY_ID, SUBJECT_BY_ID, subjectsForDiscipline } from "@/content";
import type { DisciplineId } from "@/content/types";
import { addSubjectToBoard, updateProfile } from "@/lib/actions";
import { boardSubjects, subjectStats } from "@/lib/progress";
import { useAppState } from "@/lib/store";
import { Button, PageHeader, StatusBadge, Tag } from "@/components/ui";

export function FieldView({ field }: { field: string }) {
  const s = useAppState();
  const d = DISCIPLINE_BY_ID[field as DisciplineId];
  const onBoard = new Set(boardSubjects(s).flatMap((l) => l.subjects.map((x) => x.id)));
  const inPath = new Set(d.levels.flatMap((l) => l.subjectIds));
  const electives = subjectsForDiscipline(d.id).filter((x) => !inPath.has(x.id));
  const isPrimary = s.profile.primaryField === d.id;
  const isSecondary = s.profile.secondaryFields.includes(d.id);

  return (
    <div className="fade-in">
      <PageHeader eyebrow="Explore" title={d.name} actions={!isPrimary && (
        <Button onClick={() => updateProfile({ secondaryFields: isSecondary ? s.profile.secondaryFields.filter((x) => x !== d.id) : [...s.profile.secondaryFields, d.id] })}>
          {isSecondary ? "Remove from interests" : "Add as an interest"}
        </Button>
      )}>{d.description}</PageHeader>
      <p className="mb-6 text-xs text-subtle">This is Pawprint’s recommended path for {d.name}. It is a learning structure, not any university’s official curriculum.</p>
      <div className="space-y-8">
        {d.levels.map((lv) => (
          <section key={lv.level}>
            <h2 className="h-sub mb-3">{lv.title}</h2>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {lv.subjectIds.map((id) => SUBJECT_BY_ID[id]).filter(Boolean).map((sub) => {
                const st = subjectStats(s, sub);
                return (
                  <li key={sub.id} className="flex flex-col rounded-xl border border-border bg-surface p-4">
                    <Link href={`/subjects/${sub.id}`} className="font-medium hover:underline">{sub.title}</Link>
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{sub.description}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={st.status} />
                      <Tag>{st.total ? `${st.total} lesson${st.total === 1 ? "" : "s"}` : "Outline"}</Tag>
                      {!onBoard.has(sub.id) && <button onClick={() => addSubjectToBoard(sub.id)} className="ml-auto text-xs text-accent-text hover:underline">+ Add to board</button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {electives.length > 0 && (
          <section>
            <h2 className="h-sub mb-3">Related subjects from other paths</h2>
            <div className="flex flex-wrap gap-2">{electives.map((e) => <Link key={e.id} href={`/subjects/${e.id}`} className="rounded-full border border-border px-3 py-1 text-sm hover:border-border-strong">{e.title}</Link>)}</div>
          </section>
        )}
      </div>
    </div>
  );
}
