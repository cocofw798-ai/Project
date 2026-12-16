"use client";
import Link from "next/link";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { LESSON_BY_ID, SUBJECT_BY_ID, PROJECT_BY_ID } from "@/content";
import { toggleSaved } from "@/lib/actions";
import { useAppState } from "@/lib/store";
import { Card, EmptyState, PageHeader, Tag } from "@/components/ui";

function noteTitle(key: string) {
  const [kind, id] = key.split(":");
  if (kind === "lesson") return { title: LESSON_BY_ID[id]?.title ?? id, href: `/lessons/${id}` };
  if (kind === "subject") return { title: SUBJECT_BY_ID[id]?.title ?? id, href: `/subjects/${id}` };
  if (kind === "project") return { title: PROJECT_BY_ID[id]?.title ?? id, href: `/projects/${id}` };
  return { title: key, href: "#" };
}

export default function SavedPage() {
  const s = useAppState();
  const [savedList] = useAutoAnimate<HTMLUListElement>();
  const [notesList] = useAutoAnimate<HTMLUListElement>();
  const notes = Object.entries(s.notes).sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt));
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Saved" title="Saved items and notes" />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="h-sub">Saved</h2>
          {s.saved.length ? (
            <ul ref={savedList} className="mt-3 divide-y divide-border">
              {s.saved.map((x) => (
                <li key={`${x.kind}:${x.id}`} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={x.href} className="min-w-0 hover:underline"><span className="block truncate">{x.title}</span></Link>
                  <span className="flex shrink-0 items-center gap-2"><Tag className="capitalize">{x.kind}</Tag><button className="text-xs text-subtle hover:text-danger" onClick={() => toggleSaved(x)} aria-label={`Remove ${x.title} from saved`}>Remove</button></span>
                </li>
              ))}
            </ul>
          ) : <div className="mt-3"><EmptyState title="Nothing saved yet">Use the Save button on lessons, subjects and projects.</EmptyState></div>}
        </Card>
        <Card>
          <h2 className="h-sub">Notes</h2>
          {notes.length ? (
            <ul ref={notesList} className="mt-3 space-y-3">
              {notes.map(([k, n]) => { const t = noteTitle(k); return (
                <li key={k} className="rounded-lg border border-border bg-surface-2 p-3">
                  <Link href={t.href} className="text-sm font-medium hover:underline">{t.title}</Link>
                  <p className="mt-1 line-clamp-4 text-sm whitespace-pre-wrap text-muted">{n.text}</p>
                  <p className="mt-1 text-xs text-subtle">Edited {new Date(n.updatedAt).toLocaleString()}</p>
                </li>
              ); })}
            </ul>
          ) : <div className="mt-3"><EmptyState title="No notes yet">Lessons and subjects have a notes box in their sidebar.</EmptyState></div>}
        </Card>
      </div>
    </div>
  );
}
