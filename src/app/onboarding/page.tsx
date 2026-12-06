"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CatPreview } from "@/components/companion/Companion";
import { CATS } from "@/components/companion/cats";
import { Logo } from "@/components/shell/Logo";
import { Button, Icon, cx } from "@/components/ui";
import { BRAND } from "@/config/brand";
import { DISCIPLINES, DISCIPLINE_BY_ID, SUBJECT_BY_ID } from "@/content";
import { DIAGNOSTIC } from "@/content/diagnostic";
import type { CodeLanguage, DisciplineId } from "@/content/types";
import { completeOnboarding } from "@/lib/actions";
import type { CatId, Pace, PathType, Profile } from "@/lib/state-types";
import { THEMES, type ColorMode, type ThemeId } from "@/lib/theme";

const GOALS = [
  "Follow my university curriculum", "Improve my programming ability", "Understand computer science fundamentals",
  "Prepare for examinations", "Learn a new computing discipline", "Build practical projects", "Develop professional skills",
];
const PATHS: { id: PathType; label: string; desc: string }[] = [
  { id: "university", label: "Enrolled at university", desc: "Shape the board around your degree and courses." },
  { id: "independent", label: "Studying independently", desc: "Follow a structured path at your own pace." },
  { id: "pre-university", label: "Preparing for university", desc: "Build foundations before your degree starts." },
  { id: "alongside", label: "Alongside another programme", desc: "Supplement a bootcamp, school or job." },
];
const EXPERIENCE = [
  { id: "none", label: "New to programming" }, { id: "some", label: "Written small programs" },
  { id: "comfortable", label: "Comfortable programmer" }, { id: "advanced", label: "Experienced / advanced student" },
] as const;

type Step = "welcome" | "field" | "path" | "university" | "goals" | "knowledge" | "companion" | "prefs" | "done";

function Choice({ selected, onClick, children, className, role = "radio" }: { selected: boolean; onClick: () => void; children: React.ReactNode; className?: string; role?: "radio" | "checkbox" }) {
  return (
    <button type="button" role={role} aria-checked={selected} onClick={onClick}
      className={cx("rounded-xl border p-4 text-left transition-colors", selected ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-strong", className)}>
      {children}
    </button>
  );
}

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("welcome");
  const [name, setName] = useState("");
  const [primary, setPrimary] = useState<DisciplineId | null>(null);
  const [secondary, setSecondary] = useState<DisciplineId[]>([]);
  const [path, setPath] = useState<PathType | null>(null);
  const [uni, setUni] = useState({ institution: "", degree: "", year: "", semester: "", courses: "" });
  const [goals, setGoals] = useState<string[]>([]);
  const [experience, setExperience] = useState<Profile["experience"]>(null);
  const [diagOpen, setDiagOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [cat, setCat] = useState<CatId>("black");
  const [catNameInput, setCatNameInput] = useState("");
  const [lang, setLang] = useState<CodeLanguage>("python");
  const [theme, setTheme] = useState<ThemeId>("sunroom");
  const [mode, setMode] = useState<ColorMode>("light");
  const [sound, setSound] = useState(false);
  const [animations, setAnimations] = useState(true);
  const [pace, setPace] = useState<Pace>("steady");

  const steps: Step[] = ["welcome", "field", "path", ...(path === "university" ? (["university"] as Step[]) : []), "goals", "knowledge", "companion", "prefs", "done"];
  const idx = steps.indexOf(step);
  const next = () => setStep(steps[Math.min(idx + 1, steps.length - 1)]);
  const back = () => setStep(steps[Math.max(idx - 1, 0)]);

  const canNext: Record<Step, boolean> = {
    welcome: true, field: !!primary, path: !!path, university: !!uni.institution.trim() && !!uni.degree.trim(),
    goals: goals.length > 0, knowledge: !!experience, companion: true, prefs: true, done: true,
  };

  function finish() {
    const diagnostic = Object.keys(answers).length
      ? (() => {
          const byArea: Record<string, boolean> = {};
          let score = 0;
          for (const q of DIAGNOSTIC) {
            const ok = answers[q.id] === q.answer;
            if (ok) score++;
            byArea[q.area] = (byArea[q.area] ?? true) && ok;
          }
          return { score, total: DIAGNOSTIC.length, byArea };
        })()
      : null;
    completeOnboarding(
      {
        name: name.trim().slice(0, 40), primaryField: primary, secondaryFields: secondary, pathType: path, goals, experience, diagnostic, preferredLanguage: lang, pace,
        university: path === "university" ? {
          institution: uni.institution.trim(), degree: uni.degree.trim(), year: Number(uni.year) || null, semester: uni.semester.trim(),
          courses: uni.courses.split("\n").map((c) => c.trim()).filter(Boolean).slice(0, 40),
        } : null,
      },
      { catId: cat, name: catNameInput },
      { theme, mode, sound: { master: sound, meow: true, purr: true, effects: true, volume: 0.5 }, companion: { visible: true, animate: animations, wander: true } },
    );
    router.replace("/");
  }

  const input = "h-10 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm focus:border-accent focus:outline-none";
  const field = primary ? DISCIPLINE_BY_ID[primary] : null;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 pt-6">
        <Logo />
        {step !== "welcome" && <span className="text-xs text-subtle">Step {idx} of {steps.length - 1}</span>}
      </header>
      {step !== "welcome" && (
        <div className="mx-auto mt-4 max-w-3xl px-5">
          <div className="h-1 overflow-hidden rounded-full bg-surface-3"><div className="h-full bg-accent transition-[width]" style={{ width: `${(idx / (steps.length - 1)) * 100}%` }} /></div>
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
                {BRAND.name} is a structured, interactive place to learn Computer Science, Computer Engineering, Software Engineering, AI, Cybersecurity and Data Science: real lessons, code that actually runs, laboratories you can experiment in, and a cat who keeps you company.
              </p>
              <div className="mx-auto mt-6 max-w-sm text-left">
                <label htmlFor="name" className="text-sm font-medium">What should we call you? <span className="text-subtle">(optional)</span></label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={cx(input, "mt-1.5")} placeholder="Your first name" maxLength={40} />
              </div>
              <div className="mx-auto mt-5 max-w-md rounded-lg border border-border bg-surface px-4 py-3 text-left text-xs text-muted">
                <strong className="text-fg">Guest mode.</strong> Accounts are not configured in this build, so your progress is saved in this browser only. You can export or delete it at any time from Settings.
              </div>
            </section>
          )}

          {step === "field" && (
            <section>
              <h1 className="h-page">What do you want to study?</h1>
              <p className="mt-2 text-muted">Choose a primary discipline. You can add secondary interests and explore everything else freely.</p>
              <div role="radiogroup" aria-label="Primary discipline" className="mt-6 grid gap-3 sm:grid-cols-2">
                {DISCIPLINES.map((d) => (
                  <Choice key={d.id} selected={primary === d.id} onClick={() => { setPrimary(d.id); setSecondary((s) => s.filter((x) => x !== d.id)); }}>
                    <p className="font-medium">{d.name}</p>
                    <p className="mt-1 text-sm text-muted">{d.description}</p>
                  </Choice>
                ))}
              </div>
              {primary && (
                <div className="mt-6">
                  <p className="text-sm font-medium">Secondary interests <span className="text-subtle">(optional)</span></p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {DISCIPLINES.filter((d) => d.id !== primary).map((d) => {
                      const on = secondary.includes(d.id);
                      return <button key={d.id} type="button" role="checkbox" aria-checked={on} onClick={() => setSecondary((s) => on ? s.filter((x) => x !== d.id) : [...s, d.id])}
                        className={cx("rounded-full border px-3 py-1.5 text-sm", on ? "border-accent bg-accent-soft text-accent-text" : "border-border text-muted hover:text-fg")}>{d.name}</button>;
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {step === "path" && (
            <section>
              <h1 className="h-page">How are you learning?</h1>
              <div role="radiogroup" className="mt-6 grid gap-3 sm:grid-cols-2">
                {PATHS.map((p) => <Choice key={p.id} selected={path === p.id} onClick={() => setPath(p.id)}><p className="font-medium">{p.label}</p><p className="mt-1 text-sm text-muted">{p.desc}</p></Choice>)}
              </div>
            </section>
          )}

          {step === "university" && (
            <section>
              <h1 className="h-page">Your university programme</h1>
              <p className="mt-2 text-muted">Curricula differ between universities. {BRAND.name} does not have verified course data for your institution, so your board starts from a generic {field?.name} path that you can edit, and the courses you list are matched to subjects for you to confirm.</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><label className="text-sm font-medium" htmlFor="inst">Institution</label><input id="inst" className={cx(input, "mt-1.5")} value={uni.institution} onChange={(e) => setUni({ ...uni, institution: e.target.value })} maxLength={100} /></div>
                <div className="sm:col-span-2"><label className="text-sm font-medium" htmlFor="deg">Degree programme</label><input id="deg" className={cx(input, "mt-1.5")} placeholder="e.g. BEng Computer Engineering" value={uni.degree} onChange={(e) => setUni({ ...uni, degree: e.target.value })} maxLength={100} /></div>
                <div><label className="text-sm font-medium" htmlFor="yr">Current academic year</label>
                  <select id="yr" className={cx(input, "mt-1.5")} value={uni.year} onChange={(e) => setUni({ ...uni, year: e.target.value })}>
                    <option value="">Select…</option>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>Year {y}</option>)}
                  </select></div>
                <div><label className="text-sm font-medium" htmlFor="sem">Semester / term <span className="text-subtle">(optional)</span></label><input id="sem" className={cx(input, "mt-1.5")} placeholder="e.g. Autumn" value={uni.semester} onChange={(e) => setUni({ ...uni, semester: e.target.value })} maxLength={40} /></div>
                <div className="sm:col-span-2"><label className="text-sm font-medium" htmlFor="courses">Courses this year <span className="text-subtle">(optional, one per line)</span></label>
                  <textarea id="courses" rows={4} className="mt-1.5 w-full rounded-lg border border-border bg-surface-2 p-3 text-sm focus:border-accent focus:outline-none" placeholder={"Digital Systems\nProgramming 1\nDiscrete Mathematics"} value={uni.courses} onChange={(e) => setUni({ ...uni, courses: e.target.value })} />
                  <p className="mt-1 text-xs text-subtle">You can also upload a syllabus text file later on the curriculum board.</p></div>
              </div>
            </section>
          )}

          {step === "goals" && (
            <section>
              <h1 className="h-page">What are your goals?</h1>
              <p className="mt-2 text-muted">Choose as many as apply.</p>
              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {GOALS.map((g) => { const on = goals.includes(g); return (
                  <Choice key={g} role="checkbox" selected={on} onClick={() => setGoals((xs) => on ? xs.filter((x) => x !== g) : [...xs, g])} className="flex items-center gap-3 py-3">
                    <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded border", on ? "border-accent bg-accent text-accent-fg" : "border-border-strong")}>{on && <Icon name="check" className="h-3.5 w-3.5" />}</span>
                    <span className="text-sm">{g}</span>
                  </Choice>
                ); })}
              </div>
            </section>
          )}

          {step === "knowledge" && (
            <section>
              <h1 className="h-page">Where are you starting from?</h1>
              <p className="mt-2 text-muted">This only shapes recommendations. Nothing is locked, and there are no wrong answers.</p>
              <div role="radiogroup" className="mt-6 grid gap-2 sm:grid-cols-2">
                {EXPERIENCE.map((e) => <Choice key={e.id} selected={experience === e.id} onClick={() => setExperience(e.id)} className="py-3"><span className="text-sm font-medium">{e.label}</span></Choice>)}
              </div>
              <div className="mt-8 rounded-xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="font-medium">Optional quick check</p><p className="text-sm text-muted">Six short questions to help suggest a starting point. Skip it if you prefer.</p></div>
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

          {step === "companion" && (
            <section>
              <h1 className="h-page">Choose a companion</h1>
              <p className="mt-2 text-muted">A small friend for your study space. Companions are purely personal — every cat suits every subject — and you can switch or rename yours at any time without losing anything.</p>
              <div role="radiogroup" className="mt-6 grid gap-3 sm:grid-cols-3">
                {CATS.map((c) => (
                  <Choice key={c.id} selected={cat === c.id} onClick={() => setCat(c.id)} className="flex flex-col items-center text-center">
                    <CatPreview catId={c.id} size={130} />
                    <p className="mt-2 font-medium">{c.label}</p>
                    <p className="mt-1 text-xs text-muted">{c.blurb}</p>
                  </Choice>
                ))}
              </div>
              <div className="mx-auto mt-6 max-w-sm">
                <label className="text-sm font-medium" htmlFor="catname">Name your companion <span className="text-subtle">(optional)</span></label>
                <input id="catname" className={cx(input, "mt-1.5")} placeholder={CATS.find((c) => c.id === cat)!.defaultName} value={catNameInput} onChange={(e) => setCatNameInput(e.target.value)} maxLength={30} />
              </div>
            </section>
          )}

          {step === "prefs" && (
            <section>
              <h1 className="h-page">A few preferences</h1>
              <p className="mt-2 text-muted">All of these can be changed later in Settings.</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <fieldset><legend className="text-sm font-medium">Preferred programming language</legend>
                  <div className="mt-2 flex gap-2">{(["python", "javascript"] as const).map((l) => <Choice key={l} selected={lang === l} onClick={() => setLang(l)} className="flex-1 py-2.5 text-sm text-center">{l === "python" ? "Python" : "JavaScript"}</Choice>)}</div>
                </fieldset>
                <fieldset><legend className="text-sm font-medium">Learning pace</legend>
                  <div className="mt-2 flex gap-2">{(["relaxed", "steady", "intensive"] as const).map((p) => <Choice key={p} selected={pace === p} onClick={() => setPace(p)} className="flex-1 py-2.5 text-center text-sm capitalize">{p}</Choice>)}</div>
                </fieldset>
                <fieldset><legend className="text-sm font-medium">Appearance</legend>
                  <div className="mt-2 flex gap-2">{(["dark", "light", "system"] as const).map((m) => <Choice key={m} selected={mode === m} onClick={() => setMode(m)} className="flex-1 py-2.5 text-center text-sm capitalize">{m}</Choice>)}</div>
                  <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Theme">
                    {THEMES.map((t) => (
                      <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} aria-label={t.label} title={t.label} onClick={() => setTheme(t.id)}
                        className={cx("h-8 w-8 rounded-full border-2", theme === t.id ? "border-fg" : "border-transparent")} style={{ background: `linear-gradient(135deg, ${t[mode === "dark" ? "dark" : "light"].bg} 50%, ${t[mode === "dark" ? "dark" : "light"].accent} 50%)` }} />
                    ))}
                  </div>
                </fieldset>
                <fieldset><legend className="text-sm font-medium">Companion</legend>
                  <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" /> Enable soft cat sounds</label>
                  <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={animations} onChange={(e) => setAnimations(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" /> Animate my companion</label>
                  <p className="mt-1.5 text-xs text-subtle">Sounds are off by default and stay quiet enough for a library.</p>
                </fieldset>
              </div>
            </section>
          )}

          {step === "done" && field && (
            <section>
              <h1 className="h-page">Your study space is ready</h1>
              <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto]">
                <div className="space-y-3 rounded-xl border border-border bg-surface p-5 text-sm">
                  <p><span className="text-subtle">Discipline:</span> {field.name}{secondary.length ? ` (+ ${secondary.map((d) => DISCIPLINE_BY_ID[d].short).join(", ")})` : ""}</p>
                  <p><span className="text-subtle">Path:</span> {PATHS.find((p) => p.id === path)?.label}{path === "university" && uni.institution ? ` — ${uni.degree}, ${uni.institution}` : ""}</p>
                  <p><span className="text-subtle">Starting with:</span> {field.levels[0].subjectIds.map((id) => SUBJECT_BY_ID[id].title).join(", ")}</p>
                  {Object.keys(answers).length > 0 && <p><span className="text-subtle">Quick check:</span> {DIAGNOSTIC.filter((q) => answers[q.id] === q.answer).length} of {DIAGNOSTIC.length} correct — recommendations will take this into account.</p>}
                  {path === "university" && <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">Your board is a generic {field.name} path, not your university&apos;s official curriculum. Edit it on the curriculum board and confirm how your courses map to subjects.</p>}
                </div>
                <div className="flex justify-center"><CatPreview catId={cat} size={150} /></div>
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="fixed inset-x-0 bottom-0 border-t border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-4">
          {idx > 0 ? <Button variant="ghost" onClick={back}><Icon name="arrowLeft" className="h-4 w-4" /> Back</Button> : <span />}
          <div className="flex gap-2">
            {(step === "knowledge" && !experience) && <Button variant="ghost" onClick={next}>Skip</Button>}
            {step === "done"
              ? <Button variant="primary" onClick={finish}>Go to my dashboard <Icon name="arrowRight" className="h-4 w-4" /></Button>
              : <Button variant="primary" onClick={next} disabled={!canNext[step]}>{step === "welcome" ? "Get started" : "Continue"} <Icon name="arrowRight" className="h-4 w-4" /></Button>}
          </div>
        </div>
      </footer>
    </div>
  );
}
