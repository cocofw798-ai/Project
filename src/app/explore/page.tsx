"use client";
import Link from "next/link";
import { DISCIPLINES, LESSONS, SUBJECTS, subjectsForDiscipline } from "@/content";
import { useAppState } from "@/lib/store";
import { PageHeader, Tag } from "@/components/ui";

export default function ExplorePage() {
  const s = useAppState();
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Explore" title="All disciplines">
        {SUBJECTS.length} subjects across six disciplines, with {LESSONS.length} interactive lessons written so far. Mathematics lives inside the subjects that use it.
      </PageHeader>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {DISCIPLINES.map((d) => {
          const subs = subjectsForDiscipline(d.id);
          const lessons = LESSONS.filter((l) => subs.some((x) => x.id === l.subjectId)).length;
          const mine = s.profile.primaryField === d.id;
          return (
            <li key={d.id}>
              <Link href={`/explore/${d.id}`} className="block h-full rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="grid h-10 min-w-10 place-items-center rounded-lg px-2 bg-accent-soft font-display text-sm font-semibold text-accent-text">{d.short}</span>
                  {mine && <Tag className="border-accent/40 text-accent-text">Your field</Tag>}
                </div>
                <h2 className="h-sub mt-3">{d.name}</h2>
                <p className="mt-1 text-sm text-muted">{d.description}</p>
                <p className="mt-3 text-xs text-subtle">{subs.length} subjects · {lessons} lessons · {d.levels.length} levels</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
