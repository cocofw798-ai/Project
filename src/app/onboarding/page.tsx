"use client";
import { useBirthday } from "@/components/birthday/useBirthday";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CatPreview } from "@/components/companion/Companion";
import { RoamingCat } from "@/components/companion/RoamingCat";
import { CATS } from "@/components/companion/cats";
import { VOICE_SAMPLE } from "@/components/companion/voice";
import { LEVELS } from "@/components/path/Trail";
import { Logo } from "@/components/shell/Logo";
import { Button, Icon, cx } from "@/components/ui";
import { BRAND } from "@/config/brand";
import { DISCIPLINES, DISCIPLINE_BY_ID } from "@/content";
import { DIAGNOSTIC } from "@/content/diagnostic";
import type { DisciplineId } from "@/content/types";
import { completeOnboarding } from "@/lib/actions";
import { defaultState } from "@/lib/defaults";
import { planTrail } from "@/lib/path";
import { restoreBackup } from "@/lib/persist";
import type { CatId, Profile } from "@/lib/state-types";

/**
 * Onboarding, one full-screen question at a time:
 * your name → a companion → its name → your major → your level →
 * (an optional placement check, one question per screen) → your trail.
 */
type Step = "name" | "companion" | "catname" | "major" | "level" | "check" | `q${number}` | "plan";

function scoreDiagnostic(answers: Record<string, number>): Profile["diagnostic"] {
  if (!Object.keys(answers).length) return null;
  const byArea: Record<string, boolean> = {};
  let score = 0;
  for (const q of DIAGNOSTIC) {
    const ok = answers[q.id] === q.answer;
    if (ok) score++;
    byArea[q.area] = (byArea[q.area] ?? true) && ok;
  }
  return { score, total: DIAGNOSTIC.length, byArea };
}

function Choice({ selected, onClick, children, className }: { selected: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onClick} data-perch
      className={cx("rounded-2xl border-2 p-4 text-left transition-[border,background,box-shadow] sm:p-5", selected ? "border-accent bg-accent-soft shadow-[0_3px_0_var(--accent)]" : "border-border bg-surface hover:border-border-strong", className)}>
      {children}
    </button>
  );
}

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("name");
  // On her device the name is already filled in; anywhere else it starts empty.
  const { letter } = useBirthday();
  const [typedName, setName] = useState<string | null>(null);
  const name = typedName ?? letter?.name ?? "";
  const [cat, setCat] = useState<CatId>("black");
  const [catNameInput, setCatNameInput] = useState("");
  const [major, setMajor] = useState<DisciplineId | null>(null);
  const [experience, setExperience] = useState<Profile["experience"]>(null);
  const [takeCheck, setTakeCheck] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const steps: Step[] = ["name", "companion", "catname", "major", "level", "check", ...(takeCheck ? DIAGNOSTIC.map((_, i) => `q${i}` as Step) : []), "plan"];
  const idx = steps.indexOf(step);
  const go = (to: Step) => { setStep(to); window.scrollTo(0, 0); };
  const next = () => go(steps[Math.min(idx + 1, steps.length - 1)]);
  const back = () => go(steps[Math.max(idx - 1, 0)]);
  const you = name.trim();
  const catInfo = CATS.find((c) => c.id === cat)!;
  const catName = catNameInput.trim() || catInfo.defaultName;
  const qIndex = step.startsWith("q") ? Number(step.slice(1)) : -1;
  const question = qIndex >= 0 ? DIAGNOSTIC[qIndex] : null;

  const canNext = step === "name" ? !!you : step === "major" ? !!major : step === "level" ? !!experience : true;

  const profile = (): Partial<Profile> => ({
    name: you.slice(0, 40), primaryField: major, secondaryFields: [], pathType: "independent", goals: [], experience,
    diagnostic: scoreDiagnostic(answers), preferredLanguage: "python", pace: "steady", university: null,
  });
  const preview = step === "plan" && major ? (() => { const s = defaultState(); s.profile = { ...s.profile, ...profile() }; return planTrail(s); })() : null;

  const [restoreError, setRestoreError] = useState<string | null>(null);
  async function restore(f?: File) {
    if (!f) return;
    setRestoreError(null);
    try { await restoreBackup(f); router.replace("/"); }
    catch (e) { setRestoreError((e as Error).message || "Couldn’t read that file."); }
  }

  function finish() {
    completeOnboarding(profile(), { catId: cat, name: catNameInput }, {});
    router.replace("/path");
  }

  const field = major ? DISCIPLINE_BY_ID[major] : null;
  const bigInput = "h-16 w-full rounded-2xl border-2 border-border-strong bg-surface px-5 text-2xl focus:border-accent focus:outline-none";

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-30 bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-5 py-4">
          <Logo />
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label="Setup progress" aria-valuenow={idx + 1} aria-valuemin={1} aria-valuemax={steps.length}>
            <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-3xl flex-1 grid-cols-[minmax(0,1fr)] place-items-center px-5 pb-36 pt-6">
        <div key={step} className="fade-in w-full min-w-0">
          {step === "name" && (
            <section className="text-center">
              <div className="welcome-cats flex items-end justify-center gap-1 sm:gap-4" aria-hidden>
                {CATS.map((c) => <CatPreview key={c.id} catId={c.id} size={110} />)}
              </div>
              <h1 className="font-display mt-6 text-4xl leading-tight sm:text-5xl">Study computing properly — with a little company.</h1>
              <p className="mx-auto mt-3 max-w-xl text-muted">{BRAND.name} plans a trail of short stops through the major you choose: real lessons, code that actually runs, and a cat who keeps you company. First things first:</p>
              <form className="mx-auto mt-8 max-w-md text-left" onSubmit={(e) => { e.preventDefault(); if (canNext) next(); }}>
                <label htmlFor="name" className="text-lg font-medium">What&apos;s your name?</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={cx(bigInput, "mt-2")} placeholder="Your first name" maxLength={40} autoComplete="given-name" autoFocus />
              </form>
              <p className="mx-auto mt-6 max-w-md text-xs text-subtle">Everything you do stays on this phone or computer: no account, no sign-up (unless you choose to join the leaderboard). You can save a copy or wipe it any time in Settings.</p>
              <div className="mx-auto mt-4 max-w-md text-sm">
                <input id="restore" type="file" accept="application/json,.json" className="sr-only" onChange={(e) => restore(e.target.files?.[0])} />
                <label htmlFor="restore" className="cursor-pointer text-muted underline decoration-border-strong underline-offset-4 hover:text-fg">Coming from another phone? Restore your saved copy</label>
                {restoreError && <p role="alert" className="mt-2 text-danger">{restoreError}</p>}
              </div>
            </section>
          )}

          {step === "companion" && (
            <section>
              <h1 className="font-display text-4xl leading-tight sm:text-5xl">Nice to meet you, {you}. Pick a study buddy.</h1>
              <p className="mt-3 text-muted">They follow you around the app, sit on your questions, and nudge you when you&apos;re stuck. Every cat suits every subject.</p>
              <div role="radiogroup" aria-label="Companion" className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
                {CATS.map((c) => (
                  <Choice key={c.id} selected={cat === c.id} onClick={() => setCat(c.id)} className="flex flex-col items-center text-center">
                    <CatPreview catId={c.id} size={140} />
                    <p className="mt-2 text-lg font-medium">{c.label}</p>
                    <p className="mt-1 text-sm text-muted">{c.blurb}</p>
                    <p className="mt-2 text-sm italic text-fg">&ldquo;{VOICE_SAMPLE[c.id]}&rdquo;</p>
                  </Choice>
                ))}
              </div>
            </section>
          )}

          {step === "catname" && (
            <section>
              <h1 className="font-display text-4xl leading-tight sm:text-5xl" data-perch-text>What will you call your new friend?</h1>
              <p className="mt-3 text-muted">Pick anything you like. You can rename them later.</p>
              <form className="mt-8 max-w-md" onSubmit={(e) => { e.preventDefault(); next(); }}>
                <label htmlFor="catname" className="sr-only">Companion&apos;s name</label>
                <input id="catname" className={bigInput} placeholder={catInfo.defaultName} value={catNameInput} onChange={(e) => setCatNameInput(e.target.value)} maxLength={30} autoFocus data-perch />
                <div className="mt-3 flex flex-wrap gap-2">
                  {[catInfo.defaultName, "Biscuit", "Byte", "Pixel", "Mochi"].filter((n, i, a) => a.indexOf(n) === i).map((n) => (
                    <button key={n} type="button" onClick={() => setCatNameInput(n)} className="rounded-full border border-border px-3 py-1.5 text-sm text-muted hover:border-accent hover:text-fg">{n}</button>
                  ))}
                </div>
              </form>
            </section>
          )}

          {step === "major" && (
            <section>
              <h1 className="font-display text-4xl leading-tight sm:text-5xl" data-perch-text>What&apos;s your major?</h1>
              <p className="mt-3 text-muted">Or the one you&apos;d like to learn. Your trail follows it, and you can change it any time.</p>
              <div role="radiogroup" aria-label="Major" className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
                {DISCIPLINES.map((d) => (
                  <Choice key={d.id} selected={major === d.id} onClick={() => setMajor(d.id)}>
                    <p className="text-lg font-medium">{d.name}</p>
                    <p className="mt-1 text-sm text-muted">{d.description}</p>
                  </Choice>
                ))}
              </div>
            </section>
          )}

          {step === "level" && (
            <section>
              <h1 className="font-display text-4xl leading-tight sm:text-5xl" data-perch-text>How much do you already know?</h1>
              <p className="mt-3 text-muted">This decides where your trail starts. Nothing is ever locked.</p>
              <div role="radiogroup" aria-label="Level" className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
                {LEVELS.map((e) => (
                  <Choice key={e.id} selected={experience === e.id} onClick={() => setExperience(e.id)}>
                    <span className="block text-lg font-medium">{e.label}</span>
                    <span className="mt-1 block text-sm text-muted">{e.desc}</span>
                  </Choice>
                ))}
              </div>
            </section>
          )}

          {step === "check" && (
            <section className="text-center">
              <h1 className="font-display text-4xl leading-tight sm:text-5xl" data-perch-text>Want a quick placement check?</h1>
              <p className="mx-auto mt-3 max-w-lg text-muted">Six short questions, one at a time. Anything you get right is marked familiar on your trail, so you can test out of it. It&apos;s not a grade.</p>
              <div className="mx-auto mt-8 grid max-w-md gap-3">
                <Button variant="primary" className="h-14 text-base" onClick={() => { setTakeCheck(true); setAnswers({}); go("q0"); }} data-perch>Yes, quiz me</Button>
                <Button className="h-14 text-base" onClick={() => { setTakeCheck(false); setAnswers({}); go("plan"); }}>No thanks, plan my trail</Button>
              </div>
            </section>
          )}

          {question && (
            <section>
              <p className="label">Placement · {qIndex + 1} of {DIAGNOSTIC.length}</p>
              <h1 className="font-display mt-2 text-3xl leading-snug sm:text-4xl" data-perch-text>{question.prompt.split("`").map((part, i) => i % 2 ? <code key={i} className="rounded bg-surface-3 px-1.5 font-mono text-[0.8em]">{part}</code> : part)}</h1>
              <div role="radiogroup" aria-label="Answer" className="mt-8 grid gap-3">
                {question.options.map((o, oi) => (
                  <Choice key={oi} selected={answers[question.id] === oi} onClick={() => { setAnswers((a) => ({ ...a, [question.id]: oi })); setTimeout(next, 250); }}>
                    <span className="text-lg">{o}</span>
                  </Choice>
                ))}
                <button type="button" onClick={() => { setAnswers((a) => { const { [question.id]: _, ...rest } = a; void _; return rest; }); next(); }} className="mt-1 text-sm text-muted hover:text-fg">I&apos;m not sure — skip</button>
              </div>
            </section>
          )}

          {step === "plan" && field && preview && (
            <section>
              <h1 className="font-display text-4xl leading-tight sm:text-5xl" data-perch-text>{you}, here&apos;s your trail.</h1>
              <p className="mt-3 text-muted">Planned from your answers{takeCheck ? ` and your placement check (${DIAGNOSTIC.filter((q) => answers[q.id] === q.answer).length} of ${DIAGNOSTIC.length} right)` : ""}. {catName} will meet you at the first stop.</p>
              <div className="mt-8 rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
                <p className="label">{field.name}</p>
                <ol className="mt-3 space-y-2">
                  {preview.units.filter((u) => u.stops.length).slice(0, 5).map((u, i) => (
                    <li key={u.subject.id} data-perch className="flex items-center gap-3">
                      <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-medium", u.subject.id === preview.currentUnit?.subject.id ? "bg-accent text-accent-fg" : "bg-surface-3 text-muted")}>{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{u.subject.title}</span>
                      <span className="shrink-0 text-xs text-subtle">{u.status === "familiar" ? "familiar · test out" : u.subject.id === preview.currentUnit?.subject.id ? "start here" : `${u.stops.length} stops`}</span>
                    </li>
                  ))}
                </ol>
                <ul className="mt-4 list-disc space-y-1 border-t border-border pt-3 pl-5 text-xs text-muted">
                  {preview.reasons.slice(1, 4).map((r) => <li key={r}>{r}</li>)}
                </ul>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* From the moment it has a name, your companion roams the screen with you. */}
      {idx >= steps.indexOf("catname") && <RoamingCat catId={cat} displayName={catName} say={step === "catname" && catNameInput.trim() ? `${catNameInput.trim()}? I like it.` : step === "plan" ? "Let's go!" : null} />}

      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-4" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
          {idx > 0 ? <Button variant="ghost" onClick={back}><Icon name="arrowLeft" className="h-4 w-4" /> Back</Button> : <span />}
          {step === "plan" ? <Button variant="primary" className="h-12 px-6 text-base" onClick={finish}>Start my trail <Icon name="arrowRight" className="h-4 w-4" /></Button>
            : step === "check" || question ? <span />
            : <Button variant="primary" className="h-12 px-6 text-base" onClick={next} disabled={!canNext}>{step === "name" ? "Get started" : step === "level" ? "Plan my trail" : "Continue"} <Icon name="arrowRight" className="h-4 w-4" /></Button>}
        </div>
      </footer>
    </div>
  );
}
