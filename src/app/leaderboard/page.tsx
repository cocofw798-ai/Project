"use client";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { CatPreview } from "@/components/companion/Companion";
import { CAT_BY_ID } from "@/components/companion/cats";
import { Button, Card, PageHeader, cx } from "@/components/ui";
import {
  boardAccountSnapshot, fetchBoard, joinBoard, leaveBoard, renameOnBoard, subscribeBoard, syncBoard,
  type BoardPlayer, type BoardResult,
} from "@/lib/board";
import { formatStudy, lessonsFinished, totalStudySeconds, weekStudySeconds } from "@/lib/study-time";
import { useAppState, useHydrated } from "@/lib/store";

type Period = "week" | "all";
type Sort = "time" | "lessons";

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cx("h-9 rounded-md px-3 text-sm", value === o.id ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg")}>{o.label}</button>
      ))}
    </div>
  );
}

const noAccount = () => null;

export default function LeaderboardPage() {
  const s = useAppState();
  const hydrated = useHydrated();
  const me = useSyncExternalStore(subscribeBoard, boardAccountSnapshot, noAccount);
  const [board, setBoard] = useState<BoardResult | null>(null);
  const [period, setPeriod] = useState<Period>("week");
  const [sort, setSort] = useState<Sort>("time");

  const load = useCallback(async () => {
    await syncBoard({ force: true });
    setBoard(await fetchBoard());
  }, []);
  useEffect(() => {
    let live = true;
    void (async () => { await syncBoard({ force: true }); const b = await fetchBoard(); if (live) setBoard(b); })();
    return () => { live = false; };
  }, []);

  const players = board?.ok ? board.players : [];
  const time = (p: BoardPlayer) => (period === "week" ? p.weekSeconds : p.seconds);
  const lessons = (p: BoardPlayer) => (period === "week" ? p.weekLessons : p.lessons);
  const primary = sort === "time" ? time : lessons;
  const secondary = sort === "time" ? lessons : time;
  const ranked = [...players].sort((a, b) => primary(b) - primary(a) || secondary(b) - secondary(a) || a.name.localeCompare(b.name));
  const myRank = me ? ranked.findIndex((p) => p.id === me.id) + 1 : 0;

  return (
    <div className="fade-in mx-auto max-w-2xl">
      <PageHeader title="Leaderboard">Who&apos;s studied most. A new week starts every Monday.</PageHeader>

      {hydrated && !me && <JoinCard onJoined={load} studied={totalStudySeconds(s)} lessons={lessonsFinished(s)} />}

      {me && myRank > 0 && (
        <p className="mb-3" data-my-rank={myRank}>
          You&apos;re <strong className="font-display text-2xl">#{myRank}</strong> {period === "week" ? "this week" : "of all time"}
          {sort === "time" ? `, with ${formatStudy(period === "week" ? weekStudySeconds(s) : totalStudySeconds(s))} studied.` : "."}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Seg label="Period" value={period} onChange={setPeriod} options={[{ id: "week", label: "This week" }, { id: "all", label: "All time" }]} />
        <Seg label="Rank by" value={sort} onChange={setSort} options={[{ id: "time", label: "Study time" }, { id: "lessons", label: "Lessons" }]} />
        {board?.ok && <Button variant="ghost" className="h-9" onClick={() => { setBoard(null); void load(); }}>Refresh</Button>}
      </div>

      {!board ? (
        <p className="py-8 text-center text-muted" aria-live="polite">Loading the leaderboard…</p>
      ) : !board.ok ? (
        <Card><p className="text-sm" role="alert">{board.error}</p><Button className="mt-3" onClick={() => { setBoard(null); void load(); }}>Try again</Button></Card>
      ) : ranked.length === 0 ? (
        <Card><p className="text-muted">Nobody&apos;s on the leaderboard yet. Join and you&apos;re first.</p></Card>
      ) : (
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-2" aria-label={`Leaderboard, ${period === "week" ? "this week" : "all time"}, by ${sort === "time" ? "study time" : "lessons"}`}>
          {ranked.map((p, i) => {
            const mine = me?.id === p.id;
            const idle = primary(p) === 0;
            const cat = (p.cat in CAT_BY_ID ? p.cat : "orange") as keyof typeof CAT_BY_ID;
            return (
              <li key={p.id} data-player={p.name} className={cx("flex min-w-0 items-center gap-3 rounded-2xl border px-3 py-2", mine ? "border-accent bg-accent-soft" : "border-border bg-surface", idle && !mine && "opacity-60")}>
                <span className={cx("w-8 shrink-0 text-center font-display", i < 3 && !idle ? "text-2xl" : "text-lg text-muted")} aria-label={`Rank ${i + 1}`}>{i + 1}</span>
                <span className="shrink-0" aria-hidden><CatPreview catId={cat} size={44} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}{mine && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-fg">you</span>}</span>
                  <span className="block text-xs text-muted">{sort === "time" ? `${lessons(p)} lesson${lessons(p) === 1 ? "" : "s"}` : `${formatStudy(time(p))} studied`}</span>
                </span>
                <span className="shrink-0 text-right font-display text-xl tabular-nums">{sort === "time" ? formatStudy(time(p)) : lessons(p)}</span>
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-6 text-sm text-muted">
        Study time counts while a lesson, practice, lab or project is open and you&apos;re working through it, plus finished{" "}
        <Link href="/focus" className="underline underline-offset-4">focus blocks</Link>. Time with the app in the background doesn&apos;t count.
      </p>
      {me && <YourEntry name={me.name} onChanged={() => { setBoard(null); void load(); }} />}
    </div>
  );
}

function JoinCard({ onJoined, studied, lessons }: { onJoined: () => void; studied: number; lessons: number }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setError(null);
    const r = await joinBoard(name.trim());
    setBusy(false);
    if (!r.ok) setError(r.error); else onJoined();
  };
  return (
    <Card className="mb-6">
      <h2 className="h-section">Join the leaderboard</h2>
      <p className="mt-1 text-sm text-muted">Pick a name everyone will see. Only that name, your cat, the lessons you&apos;ve finished and your study time are shared. Everything else stays on this phone. You can leave any time.</p>
      <p className="mt-2 text-sm">You&apos;d start with {formatStudy(studied)} studied and {lessons} lesson{lessons === 1 ? "" : "s"}.</p>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!busy) void submit(); }}>
        <label htmlFor="board-name" className="sr-only">Leaderboard name</label>
        <input id="board-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" placeholder="Your name on the board"
          className="h-11 min-w-0 flex-1 rounded-lg border border-border-strong bg-surface px-3 focus:border-accent focus:outline-none" />
        <Button type="submit" variant="primary" className="h-11" disabled={busy || name.trim().length < 3}>{busy ? "Joining…" : "Join"}</Button>
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </Card>
  );
}

function YourEntry({ name, onChanged }: { name: string; onChanged: () => void }) {
  const [mode, setMode] = useState<"idle" | "rename" | "leave">("idle");
  const [next, setNext] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rename = async () => {
    setBusy(true); setError(null);
    const r = await renameOnBoard(next.trim());
    setBusy(false);
    if (!r.ok) setError(r.error); else { setMode("idle"); onChanged(); }
  };
  const leave = async () => {
    setBusy(true); setError(null);
    const ok = await leaveBoard();
    setBusy(false);
    if (!ok) setError("Couldn't leave right now. Check your connection and try again."); else { setMode("idle"); onChanged(); }
  };
  return (
    <div className="mt-6 text-sm text-muted">
      {mode === "idle" && (
        <p>On the board as <strong className="text-fg">{name}</strong>.{" "}
          <button type="button" className="underline underline-offset-4 hover:text-fg" onClick={() => { setNext(name); setMode("rename"); }}>Change name</button>{" · "}
          <button type="button" className="underline underline-offset-4 hover:text-fg" onClick={() => setMode("leave")}>Leave the leaderboard</button>
        </p>
      )}
      {mode === "rename" && (
        <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (!busy) void rename(); }}>
          <label htmlFor="board-rename" className="sr-only">New name</label>
          <input id="board-rename" value={next} onChange={(e) => setNext(e.target.value)} maxLength={20} className="h-10 min-w-0 flex-1 rounded-lg border border-border-strong bg-surface px-3 text-fg focus:border-accent focus:outline-none" />
          <Button type="submit" disabled={busy || next.trim().length < 3}>Save</Button>
          <Button variant="ghost" onClick={() => setMode("idle")}>Cancel</Button>
        </form>
      )}
      {mode === "leave" && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="w-full">Leave the leaderboard? Your entry is deleted from it. Your progress on this phone stays.</p>
          <Button variant="danger" disabled={busy} onClick={() => void leave()}>Leave</Button>
          <Button variant="ghost" onClick={() => setMode("idle")}>Stay</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
    </div>
  );
}
