"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { search } from "@/lib/search";
import { PageHeader, Spinner, Tag } from "@/components/ui";

function SearchForm({ initial, onSearch }: { initial: string; onSearch: (v: string) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); onSearch(value); }} className="mb-6 flex gap-2">
      <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="Search subjects, lessons, concepts, projects…" aria-label="Search" className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-surface-2 px-4 focus:border-accent focus:outline-none" />
    </form>
  );
}

function SearchInner() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") ?? "";
  const hits = search(q);
  return (
    <>
      <SearchForm key={q} initial={q} onSearch={(v) => router.replace(`/search?q=${encodeURIComponent(v)}`)} />
      {q && <p className="mb-3 text-sm text-muted" aria-live="polite">{hits.length} result{hits.length === 1 ? "" : "s"} for “{q}”</p>}
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
        {hits.map((h) => (
          <li key={`${h.kind}:${h.id}`}>
            <Link href={h.href} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
              <span className="min-w-0"><span className="block font-medium">{h.title}</span><span className="text-xs text-subtle">{h.context}</span></span>
              <Tag className="shrink-0 capitalize">{h.kind}</Tag>
            </Link>
          </li>
        ))}
        {q && !hits.length && <li className="px-4 py-6 text-sm text-muted">Nothing found. Try a broader term such as “sorting”, “logic” or “probability”.</li>}
        {!q && <li className="px-4 py-6 text-sm text-muted">Type to search across every subject, module, lesson, concept and project.</li>}
      </ul>
    </>
  );
}

export default function SearchPage() {
  return (
    <div className="fade-in mx-auto max-w-3xl">
      <PageHeader eyebrow="Search" title="Search" />
      <Suspense fallback={<Spinner />}><SearchInner /></Suspense>
    </div>
  );
}
