"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CatPreview } from "@/components/companion/Companion";
import { CATS } from "@/components/companion/cats";
import { Logo } from "@/components/shell/Logo";
import { Button, Icon, cx } from "@/components/ui";
import { BRAND } from "@/config/brand";
import { DISCIPLINES, DISCIPLINE_BY_ID } from "@/content";
import { DIAGNOSTIC } from "@/content/diagnostic";
import type { DisciplineId } from "@/content/types";
import { LEVELS } from "@/components/path/Trail";
import { defaultState } from "@/lib/defaults";
import { planTrail } from "@/lib/path";
import { completeOnboarding } from "@/lib/actions";
import type { CatId, Profile } from "@/lib/state-types";

type Step = "welcome" | "companion" | "major" | "level" | "plan";
const STEPS: Step[] = ["welcome", "companion", "major", "level", "plan"];

function Choice({ selected, onClick, children, className, role = "radio" }: { selected: boolean; onClick: () => void; children: React.ReactNode; className?: string; role?: "radio" | "checkbox" }) {
  return (
    <button type="button" role={role} aria-checked={selected} onClick={onClick}
      className={cx("rounded-xl border p-4 text-left transition-colors", selected ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-strong", className)}>
      {children}
    </button>
  );
}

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

/**
 * Four questions, then a plan: your name, a companion (and its name), your
 * major (or one you'd like to learn) and your level. The trail is planned
 * from those answers; everything else has sensible defaults in Settings.
 */
export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("welcome");
  const [name, setName] = useState("");
  const [cat, setCat] = useState<CatId>("black");
  const [catNameInput, setCatNameInput] = useState("");
  const [major, setMajor] = useState<DisciplineId | null>(null);
  const [experience, setExperience] = useState<Profile["experience"]>(null);
  const [diagOpen, setDiagOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const idx = STEPS.indexOf(step);
  const next = () => setStep(STEPS[Math.min(idx + 1, STEPS.length - 1)]);
  const back = () => setStep(STEPS[Math.max(idx - 1, 0)]);
  const canNext: Record<Step, boolean> = { welcome: true, companion: true, major: !!major, level: !!experience, plan: true };
  const catInfo = CATS.find((c) => c.id === cat)!;
  const catName = catNameInput.trim() || catInfo.defaultName;
  const you = name.trim();

  const profile = (): Partial<Profile> => ({
    name: you.slice(0, 40), primaryField: major, secondaryFields: [], pathType: "independent", goals: [], experience,
    diagnostic: scoreDiagnostic(answers), preferredLanguage: "python", pace: "steady", university: null,
  });

  // A preview of the plan these answers produce (the same planner the trail uses).
  const preview = (() => {
    if (step !== "plan" || !major) return null;
    const s = defaultState();
    s.profile = { ...s.profile, ...profile() };
    return planTrail(s);
  })();

  function finish() {
    completeOnboarding(profile(), { catId: cat, name: catNameInput }, {});
    router.replace("/path");
  }

  const input = "h-10 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm focus:border-accent focus:outline-none";
  const field = major ? DISCIPLINE_BY_ID[major] : null;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 pt-6">
        <Logo />
        {step !== "welcome" && <span className="text-xs text-subtle">Step {idx} of {STEPS.length - 1}</span>}
      </header>
      {step !== "welcome" && (
        <div className="mx-auto mt-4 max-w-3xl px-5">
          <div className="h-1 overflow-hidden rounded-full bg-surface-3"><div className="h-full bg-accent transition-[width]" style={{ width: `${(idx / (STEPS.length - 1)) * 100}%` }} /></div>
        </div>
      )}

      <main className="mx-auto max-w-3xl px-5 pb-32 pt-8">
        <div key={step} className="fade-in">
          {step === "welcome" && (
            <section className="text-center">
              <div className="flex items-end justify-center gap-1 sm:gap-4">
                {CATS.map((c) => <CatPreview key={c.id} catId={c.id} size={120} />)}
              </div>
              <h1 className="h-page mt-6">Study computing properly — with a little company.</h1>
              <p className="mx-auto mt-3 max-w-xl text-muted">
                Tell us a little about you and {BRAND.name} plans a trail of short stops — read, practise, checkpoint, review — through the major you choose. Real lessons, code that actually runs, and a cat who keeps you company.
              </p>
              <div className="mx-auto mt-6 max-w-sm text-left">
                <label htmlFor="name" className="text-sm font-medium">First, what&apos;s your name?</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={cx(input, "mt-1.5")} placeholder="Your first name" maxLength={40} autoComplete="given-name" />
              </div>
              <div className="mx-auto mt-5 max-w-md rounded-lg border border-border bg-surface px-4 py-3 text-left text-xs text-muted">
                <strong className="text-fg">Guest mode.</strong> Accounts are not configured in this build, so your progress is saved in this browser only. You can export or delete it at any time from Settings.
              </div>
            </section>
          )}

          {step === "companion" && (
            <section>
              <h1 className="h-page">{you ? `Nice to meet you, ${you}. ` : ""}Pick a study buddy</h1>
              <p className="mt-2 text-muted">They sit with you on the trail and react as you go. Every cat suits every subject, and you can switch later without losing anything.</p>
              <div role="radiogroup" aria-label="Companion" className="mt-6 grid gap-3 sm:grid-cols-3">
                {CATS.map((c) => (
                  <Choice key={c.id} selected={cat === c.id} onClick={() => setCat(c.id)} className="flex flex-col items-center text-center">
                    <CatPreview catId={c.id} size={130} />
                    <p className="mt-2 font-medium">{c.label}</p>
                    <p className="mt-1 text-xs text-muted">{c.blurb}</p>
                  </Choice>
                ))}
              </div>
              <div className="mx-auto mt-6 max-w-sm">
                <label className="text-sm font-medium" htmlFor="catname">What will you call them?</label>
                <input id="catname" className={cx(input, "mt-1.5")} placeholder={catInfo.defaultName} value={catNameInput} onChange={(e) => setCatNameInput(e.target.value)} maxLength={30} />
              </div>
            </section>
          )}

          {step === "major" && (
            <section>
              <h1 className="h-page">What&apos;s your major?</h1>
              <p className="mt-2 text-muted">Or the one you&apos;d like to learn. Your trail follows it, and you can change it at any time.</p>
              <div role="radiogroup" aria-label="Major" className="mt-6 grid gap-3 sm:grid-cols-2">
                {DISCIPLINES.map((d) => (
                  <Choice key={d.id} selected={major === d.id} onClick={() => setMajor(d.id)}>
                    <p className="font-medium">{d.name}</p>
                    <p className="mt-1 text-sm text-muted">{d.description}</p>
                  </Choice>
                ))}
              </div>
            </section>
          )}

          {step === "level" && (
            <section>
              <h1 className="h-page">How much do you already know?</h1>
              <p className="mt-2 text-muted">This decides where your trail starts. Nothing is locked either way.</p>
              <div role="radiogroup" aria-label="Level" className="mt-6 grid gap-2 sm:grid-cols-2">
                {LEVELS.map((e) => (
                  <Choice key={e.id} selected={experience === e.id} onClick={() => setExperience(e.id)} className="py-3">
                    <span className="block text-sm font-medium">{e.label}</span>
                    <span className="mt-0.5 block text-xs text-muted">{e.desc}</span>
                  </Choice>
                ))}
              </div>
              <div className="mt-8 rounded-xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="font-medium">Optional placement check</p><p className="text-sm text-muted">Six quick questions. Anything you get right is marked familiar, so you can test out of it.</p></div>
                  <Button onClick={() => setDiagOpen((o) => !o)}>{diagOpen ? "Hide questions" : "Take the check"}</Button>
                </div>
                {diagOpen && (
                  <ol className="mt-5 space-y-5">
                    {DIAGNOSTIC.map((q, qi) => (
                      <li key={q.id}>
                        <p className="text-sm font-medium">{qi + 1}. {q.prompt}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {q.options.map((o, oi) => (
                            <button key={oi} type="button" role="radio" aria-checked={answers[q.id] === oi} onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                              className={cx("rounded-lg border px-3 py-1.5 text-sm", answers[q.id] === oi ? "border-accent bg-accent-soft" : "border-border hover:border-border-strong")}>{o}</button>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          )}

          {step === "plan" && field && preview && (
            <section>
              <h1 className="h-page">{you ? `${you}, here` : "Here"}&apos;s your trail</h1>
              <p className="mt-2 text-muted">Planned from your answers. {catName} will meet you at the first stop.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto]">
                <div className="rounded-xl border border-border bg-surface p-5">
                  <p className="label">{field.name}</p>
                  <ol className="mt-3 space-y-2">
                    {preview.units.filter((u) => u.stops.length).slice(0, 5).map((u, i) => (
                      <li key={u.subject.id} className="flex items-center gap-3 text-sm">
                        <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-medium", u.subject.id === preview.currentUnit?.subject.id ? "bg-accent text-accent-fg" : "bg-surface-3 text-muted")}>{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate">{u.subject.title}</span>
                        <span className="shrink-0 text-xs text-subtle">{u.status === "familiar" ? "familiar · test out" : u.subject.id === preview.currentUnit?.subject.id ? "start here" : `${u.stops.length} stops`}</span>
                      </li>
                    ))}
                  </ol>
                  <ul className="mt-4 list-disc space-y-1 border-t border-border pt-3 pl-5 text-xs text-muted">
                    {preview.reasons.slice(1, 4).map((r) => <li key={r}>{r}</li>)}
                  </ul>
                </div>
                <div className="flex flex-col items-center justify-center"><CatPreview catId={cat} size={150} /><p className="text-sm text-muted">{catName}</p></div>
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 border-t border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-4">
          {idx > 0 ? <Button variant="ghost" onClick={back}><Icon name="arrowLeft" className="h-4 w-4" /> Back</Button> : <span />}
          {step === "plan"
            ? <Button variant="primary" onClick={finish}>Start my trail <Icon name="arrowRight" className="h-4 w-4" /></Button>
            : <Button variant="primary" onClick={next} disabled={!canNext[step]}>{step === "welcome" ? "Get started" : step === "level" ? "Plan my trail" : "Continue"} <Icon name="arrowRight" className="h-4 w-4" /></Button>}
        </div>
      </footer>
    </div>
  );
}
