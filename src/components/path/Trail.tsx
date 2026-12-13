"use client";
import Link from "next/link";
import { CompanionMini } from "@/components/companion/Companion";
import { ButtonLink, Card, Icon, cx, type IconName } from "@/components/ui";
import { BRAND } from "@/config/brand";
import { DISCIPLINES, subjectLessons } from "@/content";
import type { DisciplineId } from "@/content/types";
import { chooseTrail, updateProfile } from "@/lib/actions";
import { planTrail, type Stop, type Unit } from "@/lib/path";
import type { Profile } from "@/lib/state-types";
import { useAppState } from "@/lib/store";

const KIND_ICON: Record<Stop["kind"], IconName> = { learn: "book", practice: "pencil", checkpoint: "flag", review: "reset" };
const KIND_LABEL: Record<Stop["kind"], string> = { learn: "Learn", practice: "Practise", checkpoint: "Checkpoint", review: "Review" };
/** The trail winds: each stop sits a little left or right of the last. */
const SWAY = [0, 34, 56, 34, 0, -34, -56, -34];
export const LEVELS: { id: NonNullable<Profile["experience"]>; label: string; desc: string }[] = [
  { id: "none", label: "Brand new", desc: "I haven't programmed before." },
  { id: "some", label: "A little", desc: "I've written small programs or followed tutorials." },
  { id: "comfortable", label: "Comfortable", desc: "I program regularly and know the basics well." },
  { id: "advanced", label: "Advanced", desc: "I've studied computing before and want the harder parts." },
];

function strengthLabel(x: number) { return x > 0.66 ? "Fresh" : x > 0.33 ? "Fading" : "Needs review"; }

export function TrailView() {
  const s = useAppState();
  const plan = planTrail(s);
  const field = DISCIPLINES.find((d) => d.id === s.profile.primaryField);

  if (!field) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <h1 className="h-page">Pick a major to build your trail</h1>
        <MajorPicker value={null} />
      </Card>
    );
  }

  const ring = Math.min(1, plan.today.done / plan.today.goal);
  return (
    <div className="fade-in mx-auto max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label">{field.name} · {LEVELS.find((l) => l.id === s.profile.experience)?.label ?? "Brand new"}</p>
          <h1 className="h-page mt-1">Your trail</h1>
          <p className="mt-1 max-w-prose text-sm text-muted">Planned automatically from your answers and your progress. Follow it stop by stop, or tap any stop: nothing is locked.</p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-2.5 shadow-[var(--shadow-card)]" aria-label={`Today: ${plan.today.done} of ${plan.today.goal} stops`}>
          <svg viewBox="0 0 36 36" className="h-11 w-11 -rotate-90" aria-hidden>
            <circle cx="18" cy="18" r="15" fill="none" stroke="var(--surface-3)" strokeWidth="4" />
            {ring > 0 && <circle cx="18" cy="18" r="15" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${ring * 94.2} 94.2`} />}
          </svg>
          <div><p className="text-xs text-subtle">Today</p><p className="font-display text-lg leading-tight">{plan.today.done}<span className="text-sm text-muted"> / {plan.today.goal} stops</span></p></div>
        </div>
      </header>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
        <details className="rounded-xl border border-border bg-surface px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">Why this order?</summary>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">{plan.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          <p className="mt-3 text-xs text-subtle">The planner is a set of plain rules inside {BRAND.name} (prerequisites, your answers, what you have solved), not an AI model. It re-plans every time your progress changes.</p>
        </details>
        <details className="rounded-xl border border-border bg-surface px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium">Change major or level</summary>
          <MajorPicker value={field.id} />
          <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Level">
            {LEVELS.map((l) => (
              <button key={l.id} type="button" role="radio" aria-checked={s.profile.experience === l.id} onClick={() => updateProfile({ experience: l.id })}
                className={cx("rounded-full border px-3 py-1.5 text-xs", s.profile.experience === l.id ? "border-accent bg-accent-soft text-accent-text" : "border-border text-muted hover:text-fg")}>{l.label}</button>
            ))}
          </div>
        </details>
      </div>

      {plan.review && (
        <Card className="mt-5 flex flex-wrap items-center justify-between gap-3 border-secondary/40">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-secondary/15 text-secondary"><Icon name="reset" /></span>
            <div><p className="font-medium">Some skills are fading</p><p className="text-sm text-muted">{plan.review.detail}. A quick review keeps them fresh.</p></div>
          </div>
          <ButtonLink href={plan.review.href} variant="primary">Start review</ButtonLink>
        </Card>
      )}

      {plan.fork.length > 0 && (
        <Card className="mt-5 border-accent/40">
          <p className="label">Fork in the trail</p>
          <h2 className="h-section mt-1">Where next?</h2>
          <p className="mt-1 text-sm text-muted">All of these are open to you now. Pick the one you fancy — the others stay on the trail.</p>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
            {plan.fork.map((u) => {
              const unlocks = plan.units.filter((x) => x.subject.prerequisites.includes(u.subject.id)).map((x) => x.subject.title);
              return (
                <button key={u.subject.id} type="button" onClick={() => chooseTrail(u.subject.id)}
                  className="rounded-xl border border-border bg-surface-2 p-4 text-left transition-colors hover:border-accent">
                  <p className="font-medium">{u.subject.title}</p>
                  <p className="mt-1 line-clamp-3 text-xs text-muted">{u.subject.description}</p>
                  <p className="mt-2 text-xs text-subtle">{subjectLessons(u.subject).length} lesson{subjectLessons(u.subject).length === 1 ? "" : "s"}{unlocks.length ? ` · leads to ${unlocks.slice(0, 2).join(", ")}` : ""}</p>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <ol className="mt-6 space-y-8">
        {plan.sections.map((sec) => {
          const groups: (Unit | Unit[])[] = [];
          for (const u of sec.units) {
            const last = groups.at(-1);
            if (u.status === "unwritten" && Array.isArray(last)) last.push(u);
            else if (u.status === "unwritten") groups.push([u]);
            else groups.push(u);
          }
          return (
            <li key={sec.level}>
              <h2 className="label flex items-center gap-3 before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">{sec.title}</h2>
              <div className="mt-4 space-y-6">
                {groups.map((g) => Array.isArray(g)
                  ? <Signposts key={g[0].subject.id} units={g} />
                  : <UnitBlock key={g.subject.id} unit={g} currentId={plan.current?.id ?? null} />)}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function MajorPicker({ value }: { value: DisciplineId | null }) {
  return (
    <select value={value ?? ""} onChange={(e) => e.target.value && updateProfile({ primaryField: e.target.value as DisciplineId })} aria-label="Major"
      className="mt-3 h-10 w-full rounded-lg border border-border bg-surface-2 px-2 text-sm">
      {!value && <option value="">Choose…</option>}
      {DISCIPLINES.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
    </select>
  );
}

function Signposts({ units }: { units: Unit[] }) {
  return (
    <div className="rounded-xl border border-dashed border-border-strong px-4 py-3">
      <p className="text-xs text-subtle">Further along, being written — the outlines are open to read:</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {units.map((u) => (
          <li key={u.subject.id}><Link href={`/subjects/${u.subject.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-xs text-muted hover:text-fg"><Icon name="note" className="h-3.5 w-3.5" />{u.subject.title}</Link></li>
        ))}
      </ul>
    </div>
  );
}

function UnitBlock({ unit, currentId }: { unit: Unit; currentId: string | null }) {
  const done = unit.stops.filter((x) => x.done).length;
  const testOut = unit.status === "familiar" ? unit.stops.find((x) => x.kind === "checkpoint" && !x.done) : null;
  return (
    <section aria-label={unit.subject.title} className={cx(unit.status === "familiar" && "opacity-90")}>
      <div className={cx("flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3",
        unit.status === "done" ? "bg-success-soft" : unit.status === "familiar" ? "border border-dashed border-border-strong bg-surface" : "bg-accent-soft")}>
        <div className="min-w-0">
          <h3 className="font-display text-lg leading-tight">{unit.subject.title}</h3>
          <p className="mt-0.5 text-xs text-muted">
            {done}/{unit.stops.length} stops
            {unit.strength !== null && <> · <span title="How recently you've got these right">{strengthLabel(unit.strength)}</span></>}
            {unit.status === "familiar" && " · looks familiar"}
          </p>
          {unit.note && <p className="mt-1 text-xs text-subtle">{unit.note}</p>}
          {unit.needs.length > 0 && unit.status !== "done" && <p className="mt-1 text-xs text-subtle">Builds on {unit.needs.map((n) => n.title).join(" and ")}, which you haven&apos;t finished. You can still start.</p>}
        </div>
        {unit.strength !== null && (
          <div className="flex items-center gap-2" aria-label={`Strength: ${strengthLabel(unit.strength)}`}>
            {[0.2, 0.5, 0.8].map((t) => <span key={t} className={cx("h-2.5 w-2.5 rounded-full", unit.strength! >= t ? "bg-success" : "bg-surface-3")} />)}
          </div>
        )}
        {testOut && <ButtonLink href={testOut.href}>Test out</ButtonLink>}
      </div>

      {unit.status === "familiar" ? (
        <details className="mt-2 px-1 text-sm">
          <summary className="cursor-pointer text-muted">Show all {unit.stops.length} stops</summary>
          <Stops unit={unit} currentId={currentId} />
        </details>
      ) : <Stops unit={unit} currentId={currentId} />}
    </section>
  );
}

function Stops({ unit, currentId }: { unit: Unit; currentId: string | null }) {
  return (
    <ol className="mt-3">
      {unit.stops.map((stop, i) => <StopRow key={stop.id} stop={stop} i={i} current={stop.id === currentId} first={i === 0} />)}
    </ol>
  );
}

function StopRow({ stop, i, current, first }: { stop: Stop; i: number; current: boolean; first: boolean }) {
  const x = SWAY[i % SWAY.length];
  const prevX = SWAY[(i + SWAY.length - 1) % SWAY.length];
  return (
    <li className="relative" style={{ ["--i" as string]: Math.min(i, 10) }}>
      {!first && (
        // Paw prints between stops, walking from the last stop to this one.
        <div className="trail-track relative h-9" aria-hidden>
          {[0.3, 0.75].map((t, k) => (
            <span key={t} className={cx("trail-paw absolute", k > 0 && "is-second", stop.done ? "text-accent" : "text-border-strong")}
              style={{ left: `calc(50% - 7px + var(--sway) * ${prevX + (x - prevX) * t + (k ? 7 : -7)}px)`, top: `${t * 100 - 20}%`, transform: `rotate(${(x - prevX) / 3 + (k ? 12 : -12)}deg)` }}>
              <Icon name="paw" className="h-3.5 w-3.5" />
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center">
        <div className="trail-track relative h-16 shrink-0">
          <Link href={stop.href} aria-label={`${KIND_LABEL[stop.kind]}: ${stop.title}${stop.done ? " (done)" : current ? " (you are here)" : ""}`}
            className={cx("trail-stop absolute top-0 grid h-16 w-16 place-items-center rounded-full border-2 transition-transform hover:scale-105",
              stop.done ? "border-accent bg-accent text-accent-fg" : current ? "is-current border-accent bg-surface text-accent-text" : "border-border-strong bg-surface text-muted")}
            style={{ left: `calc(50% - 32px + var(--sway) * ${x}px)` }}>
            <Icon name={stop.done ? "check" : KIND_ICON[stop.kind]} className="h-6 w-6" />
          </Link>
        </div>
        <div className={cx("min-w-0 flex-1", current && "flex items-center gap-2")}>
          {current ? (
            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-accent/50 bg-surface p-3 shadow-[var(--shadow-card)]">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-accent-text">You are here · {KIND_LABEL[stop.kind]}</p>
                <p className="truncate font-medium">{stop.title}</p>
                <p className="text-xs text-muted">{stop.detail}</p>
                <ButtonLink href={stop.href} variant="primary" className="mt-2">Start</ButtonLink>
              </div>
              <div className="hidden shrink-0 sm:block"><CompanionMini size={96} /></div>
            </div>
          ) : (
            <Link href={stop.href} className="block min-w-0 rounded-lg px-1 py-1 hover:bg-surface-2">
              <p className="text-xs text-subtle">{KIND_LABEL[stop.kind]}</p>
              <p className={cx("truncate text-sm", stop.done ? "text-muted" : "font-medium")}>{stop.title}</p>
              <p className="text-xs text-subtle">{stop.detail}</p>
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

export function NextStopCard() {
  const s = useAppState();
  const plan = planTrail(s);
  const stop = plan.review ?? plan.current;
  if (!s.profile.primaryField) return null;
  return (
    // The one solid, inked panel on the dashboard: the thing to do next.
    <section className="next-card relative rounded-[18px] bg-accent p-5 text-accent-fg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium opacity-75">Next on your trail <span className="opacity-80">— {plan.today.done >= plan.today.goal ? `${plan.today.done} stops today, goal met` : `${plan.today.done} of ${plan.today.goal} stops today`}</span></p>
          {stop ? (
            <>
              <h2 className="h-section mt-1">{stop.title}</h2>
              <p className="mt-1 text-sm opacity-75">{KIND_LABEL[stop.kind]} · {stop.detail}{plan.currentUnit && stop.kind !== "review" ? ` · ${plan.currentUnit.subject.title}` : ""}</p>
            </>
          ) : plan.fork.length ? (
            <h2 className="h-section mt-1">A fork in the trail: choose where to go next</h2>
          ) : (
            <h2 className="h-section mt-1">You&apos;ve walked every written stop. New lessons will appear here.</h2>
          )}
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/path" variant="onAccent">See trail</ButtonLink>
          {stop && <ButtonLink href={stop.href} variant="inverse">Start</ButtonLink>}
        </div>
      </div>
    </section>
  );
}

