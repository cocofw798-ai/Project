"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { DISCIPLINE_BY_ID, SUBJECTS, SUBJECT_BY_ID } from "@/content";
import type { Subject } from "@/content/types";
import { addSubjectToBoard, mapCourse, removeAddedSubject, setSemester, setSubjectHidden, togglePin, updateProfile } from "@/lib/actions";
import { boardSubjects, prerequisiteState, recommendations, subjectStats } from "@/lib/progress";
import { suggestSubjects, tokens } from "@/lib/search";
import { useAppState } from "@/lib/store";
import { Button, ButtonLink, Card, EmptyState, Icon, PageHeader, ProgressBar, StatusBadge, Tag, cx } from "@/components/ui";

type Filter = "all" | "current" | "in_progress" | "completed" | "not_started" | "recommended" | "saved";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" }, { id: "current", label: "This term" }, { id: "in_progress", label: "In progress" },
  { id: "completed", label: "Completed" }, { id: "not_started", label: "Not started" }, { id: "recommended", label: "Recommended" }, { id: "saved", label: "Saved & pinned" },
];
const TERMS = ["This term", "Next term", "Later", "Done"];

export default function CurriculumPage() {
  const s = useAppState();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const field = s.profile.primaryField ? DISCIPLINE_BY_ID[s.profile.primaryField] : null;
  const board = boardSubjects(s);
  const recIds = useMemo(() => new Set(recommendations(s, 8).map((r) => r.subject.id)), [s]);
  const savedIds = new Set([...s.saved.filter((x) => x.kind === "subject").map((x) => x.id), ...s.pinnedSubjects]);
  const qt = tokens(q);

  const visible = (sub: Subject) => {
    if (qt.length) {
      const hay = tokens(`${sub.title} ${sub.description} ${sub.modules.map((m) => m.title).join(" ")}`);
      if (!qt.every((t) => hay.some((h) => h.startsWith(t)))) return false;
    }
    const st = subjectStats(s, sub);
    switch (filter) {
      case "all": return true;
      case "current": return s.curriculum.semester[sub.id] === "This term";
      case "in_progress": return st.status === "in_progress";
      case "completed": return st.status === "practicing" || st.status === "mastered";
      case "not_started": return st.status === "not_started";
      case "recommended": return recIds.has(sub.id);
      case "saved": return savedIds.has(sub.id);
    }
  };

  const onBoard = new Set(board.flatMap((l) => l.subjects.map((x) => x.id)));
  const addable = SUBJECTS.filter((x) => !onBoard.has(x.id)).sort((a, b) => a.title.localeCompare(b.title));
  const hidden = s.curriculum.hidden.map((id) => SUBJECT_BY_ID[id]).filter(Boolean);
  const anyVisible = board.some((l) => l.subjects.some(visible));

  return (
    <div className="fade-in">
      <PageHeader eyebrow={field ? `${field.name} · ${s.profile.pathType === "university" ? "University path" : "Independent path"}` : "Curriculum"} title="My curriculum">
        Every subject is open: prerequisites are shown as guidance, never as locks.
      </PageHeader>

      {!field ? (
        <EmptyState title="No field chosen yet" action={<ButtonLink href="/settings#profile" variant="primary">Choose a field</ButtonLink>}>Pick a primary field in Settings to build your board.</EmptyState>
      ) : (
        <>
          {s.profile.pathType === "university" && <UniversityPanel />}

          <div className="sticky top-14 z-10 -mx-4 mb-5 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-0 flex-1 basis-52 sm:max-w-xs">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"><Icon name="search" className="h-4 w-4" /></span>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter subjects…" aria-label="Filter subjects" className="h-9 w-full rounded-lg border border-border bg-surface-2 pl-9 pr-3 text-sm focus:border-accent focus:outline-none" />
              </div>
              <div className="scroll-hint flex max-w-full gap-1.5 overflow-x-auto" role="tablist" aria-label="Status filter">
                {FILTERS.map((f) => (
                  <button key={f.id} role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
                    className={cx("h-8 shrink-0 rounded-full px-3 text-xs font-medium", filter === f.id ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted hover:text-fg")}>{f.label}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            {board.map((lv) => {
              const subs = lv.subjects.filter(visible);
              if (!subs.length) return null;
              return (
                <section key={lv.level} aria-labelledby={`lv-${lv.level}`}>
                  <h2 id={`lv-${lv.level}`} className="h-sub mb-3">{lv.title}</h2>
                  <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {subs.map((sub) => <li key={sub.id}><SubjectCard sub={sub} added={lv.level === 99} recommended={recIds.has(sub.id)} /></li>)}
                  </ul>
                </section>
              );
            })}
            {!anyVisible && <EmptyState title="Nothing matches">Try a different filter or search term.</EmptyState>}
          </div>

          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
            <Card>
              <h2 className="h-sub">Add a subject</h2>
              <p className="mt-1 text-sm text-muted">Bring in subjects from other disciplines or later years.</p>
              <AddSubject options={addable} />
            </Card>
            <Card>
              <h2 className="h-sub">Hidden subjects</h2>
              {hidden.length ? (
                <ul className="mt-2 space-y-1.5">{hidden.map((h) => <li key={h.id} className="flex items-center justify-between text-sm"><span>{h.title}</span><Button variant="ghost" className="h-7 px-2 text-xs" onClick={() => setSubjectHidden(h.id, false)}>Show</Button></li>)}</ul>
              ) : <p className="mt-1 text-sm text-muted">None. Hide subjects that don’t apply to you; your progress in them is kept.</p>}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function SubjectCard({ sub, added, recommended }: { sub: Subject; added: boolean; recommended: boolean }) {
  const s = useAppState();
  const st = subjectStats(s, sub);
  const pre = prerequisiteState(s, sub);
  const unmet = pre.filter((p) => !p.met);
  const pinned = s.pinnedSubjects.includes(sub.id);
  const term = s.curriculum.semester[sub.id] ?? "";
  return (
    <article className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/subjects/${sub.id}`} className="font-medium leading-snug hover:underline">{sub.title}</Link>
        <button onClick={() => togglePin(sub.id)} aria-pressed={pinned} aria-label={pinned ? `Unpin ${sub.title}` : `Pin ${sub.title}`} className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-md hover:bg-surface-2", pinned ? "text-accent-text" : "text-subtle")}>
          <Icon name="pin" className={cx("h-4 w-4", pinned && "fill-current")} />
        </button>
      </div>
      <p className="mt-1 line-clamp-2 text-xs text-muted">{sub.description}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={st.status} />
        {recommended && <Tag className="border-accent/40 text-accent-text">Recommended</Tag>}
        {st.total === 0 && <Tag>Outline</Tag>}
      </div>
      {st.total > 0 && <div className="mt-3"><ProgressBar value={st.completed / st.total} label={`${sub.title} progress`} /><p className="mt-1 text-[0.7rem] text-subtle">{st.completed}/{st.total} lessons</p></div>}
      {unmet.length > 0 && <p className="mt-2 text-[0.7rem] text-subtle">Helps to know first: {unmet.map((p) => p.subject.title).join(", ")}</p>}
      <div className="mt-auto flex items-center gap-2 pt-3">
        <select aria-label={`Term for ${sub.title}`} value={term} onChange={(e) => setSemester(sub.id, e.target.value)} className="h-7 rounded-md border border-border bg-surface-2 px-1.5 text-xs text-muted">
          <option value="">No term</option>
          {TERMS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <button onClick={() => (added ? removeAddedSubject(sub.id) : setSubjectHidden(sub.id, true))} className="ml-auto text-xs text-subtle hover:text-fg hover:underline">{added ? "Remove" : "Hide"}</button>
      </div>
    </article>
  );
}

function AddSubject({ options }: { options: Subject[] }) {
  const [id, setId] = useState("");
  return (
    <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (id) { addSubjectToBoard(id); setId(""); } }}>
      <select aria-label="Subject to add" value={id} onChange={(e) => setId(e.target.value)} className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface-2 px-2 text-sm">
        <option value="">Choose a subject…</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
      </select>
      <Button type="submit" disabled={!id}>Add</Button>
    </form>
  );
}

function UniversityPanel() {
  const s = useAppState();
  const u = s.profile.university;
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [newCourse, setNewCourse] = useState("");
  const courses = u?.courses ?? [];
  const syllabus = u?.syllabusText;
  const syllabusMatches = useMemo(() => {
    if (!syllabus) return [];
    const text = tokens(syllabus);
    const set = new Set(text);
    return SUBJECTS.filter((sub) => { const t = tokens(sub.title); return t.length > 0 && t.every((w) => set.has(w)); }).slice(0, 12);
  }, [syllabus]);

  const onFile = async (f: File | undefined) => {
    setFileError(null);
    if (!f) return;
    if (!/\.(txt|md|markdown)$/i.test(f.name)) { setFileError("Please upload a plain-text (.txt) or Markdown (.md) file. PDF parsing isn’t available yet: copy the text into a .txt file instead."); return; }
    if (f.size > 200_000) { setFileError("That file is larger than 200 KB."); return; }
    const text = await f.text();
    updateProfile({ university: { ...(u ?? { institution: "", degree: "", year: null, semester: "", courses: [] }), syllabusText: text, syllabusFileName: f.name } });
  };

  return (
    <Card className="mb-6 border-warning/40">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="h-sub">{u?.institution || "Your university"}{u?.degree ? ` · ${u.degree}` : ""}{u?.year ? ` · Year ${u.year}` : ""}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            <strong className="text-warning">Approximation.</strong> This board is Pawprint’s generic path for your field, not your university’s official curriculum. Map your actual courses below; suggestions come from matching course names and must be confirmed by you.
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <div>
          <p className="label">Your courses</p>
          {courses.length === 0 && <p className="mt-2 text-sm text-muted">No courses listed yet.</p>}
          <ul className="mt-2 space-y-2">
            {courses.map((c) => {
              const mapped = s.curriculum.courseMap[c];
              const sugg = suggestSubjects(c);
              return (
                <li key={c} className="rounded-lg border border-border bg-surface-2 p-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{c}</span>
                    <button className="text-xs text-subtle hover:text-danger" aria-label={`Remove course ${c}`} onClick={() => { updateProfile({ university: { ...u!, courses: courses.filter((x) => x !== c) } }); mapCourse(c, null); }}>Remove</button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <select aria-label={`Pawprint subject for ${c}`} value={mapped ?? ""} onChange={(e) => { const v = e.target.value || null; mapCourse(c, v); if (v) addSubjectToBoard(v); }}
                      className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2 text-xs">
                      <option value="">Not mapped</option>
                      {SUBJECTS.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                    </select>
                    {mapped ? <span className="text-xs text-success">✓ Confirmed by you</span> : sugg.length > 0 && (
                      <span className="flex flex-wrap items-center gap-1 text-xs text-subtle">Possible match:
                        {sugg.map((g) => <button key={g.subject.id} onClick={() => { mapCourse(c, g.subject.id); addSubjectToBoard(g.subject.id); }} className="rounded border border-border px-1.5 py-0.5 text-accent-text hover:border-accent">{g.subject.title}</button>)}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = newCourse.trim(); if (c && !courses.includes(c)) updateProfile({ university: { ...(u ?? { institution: "", degree: "", year: null, semester: "" }), courses: [...courses, c].slice(0, 40) } }); setNewCourse(""); }}>
            <input value={newCourse} onChange={(e) => setNewCourse(e.target.value)} placeholder="Add a course name" aria-label="Course name" maxLength={80} className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface-2 px-3 text-sm" />
            <Button type="submit" disabled={!newCourse.trim()}>Add</Button>
          </form>
        </div>

        <div>
          <p className="label">Syllabus</p>
          {u?.syllabusText ? (
            <div className="mt-2 text-sm">
              <p><span className="font-medium">{u.syllabusFileName}</span> <span className="text-subtle">· {u.syllabusText.length.toLocaleString()} characters, stored in this browser</span></p>
              {syllabusMatches.length > 0 ? (
                <div className="mt-2">
                  <p className="text-xs text-muted">Subject names that appear in your syllabus text (a simple text match, not an interpretation):</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {syllabusMatches.map((m) => <button key={m.id} onClick={() => addSubjectToBoard(m.id)} className="rounded-full border border-border px-2.5 py-1 text-xs hover:border-accent">+ {m.title}</button>)}
                  </div>
                </div>
              ) : <p className="mt-2 text-xs text-muted">No Pawprint subject names appear verbatim in the text. Map courses manually on the left.</p>}
              <details className="mt-2"><summary className="cursor-pointer text-xs text-subtle">View text</summary><pre className="mt-1 max-h-48 overflow-auto rounded bg-surface-2 p-2 text-xs whitespace-pre-wrap">{u.syllabusText}</pre></details>
              <button className="mt-2 text-xs text-subtle hover:text-danger" onClick={() => updateProfile({ university: { ...u, syllabusText: undefined, syllabusFileName: undefined } })}>Remove syllabus</button>
            </div>
          ) : (
            <div className="mt-2">
              <p className="text-sm text-muted">Upload a syllabus or module list as a .txt or .md file. It stays in your browser; nothing is sent to a server.</p>
              <input ref={fileRef} type="file" accept=".txt,.md,.markdown,text/plain,text/markdown" className="sr-only" id="syllabus" onChange={(e) => onFile(e.target.files?.[0])} />
              <label htmlFor="syllabus" className="mt-2 inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 text-sm hover:border-border-strong">Upload syllabus</label>
              {fileError && <p role="alert" className="mt-2 text-xs text-warning">{fileError}</p>}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
