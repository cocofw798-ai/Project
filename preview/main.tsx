/**
 * A standalone preview of Pawprint's companions and built-in tutor.
 *
 * It bundles the real components and engine (not copies), so what you see here
 * is what the app does. Build with `npm run preview:build`; output goes to
 * preview/dist/. Running code is not included: that needs the app's sandboxed
 * Python and JavaScript workers.
 */
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { CatSvg } from "@/components/companion/CatSvg";
import { CATS, type CatDef } from "@/components/companion/cats";
import { useCatBehavior } from "@/components/companion/useCatBehavior";
import { Markdown } from "@/components/lesson/Markdown";
import { LESSONS, LESSON_BY_ID, lessonExercises } from "@/content";
import { GLOSSARY } from "@/content/glossary";
import { WALKTHROUGHS } from "@/content/walkthroughs";
import { defaultState } from "@/lib/defaults";
import { companionBus, type CompanionEvent } from "@/lib/events";
import type { Prefs } from "@/lib/state-types";
import { emptyMemory, respond, type FollowUp, type TutorAction, type TutorMemory, type TutorReply } from "@/lib/tutor/engine";

const CAT_W = 150;
const BASIS: Record<TutorReply["basis"], string> = {
  lesson: "From Pawprint’s lessons", code: "From your code and its real test results", hints: "From this exercise’s hints",
  quiz: "Practice question — not recorded as progress", none: "",
};

/* ------------------------------ Cats ------------------------------ */

function CatCard({ cat, prefs, focus }: { cat: CatDef; prefs: Prefs; focus: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const b = useCatBehavior({ cat, animate: true, wander: true, stageWidth: width - CAT_W, prefs, focus });
  const left = Math.max(0, (width - CAT_W) * b.x);
  return (
    <article className="cat-card">
      <header>
        <h3>{cat.defaultName}</h3>
        <p>{cat.blurb}</p>
      </header>
      <div ref={stage} className="stage">
        <div className="floor" aria-hidden />
        <button
          type="button"
          {...b.touch}
          aria-label={`${cat.defaultName}. Tap the head, body or tail, or press and hold to stroke.`}
          className={`cat-stage-walker cat-touch walker${b.stroking ? " is-stroking" : ""}`}
          style={{ left, width: CAT_W, transitionDuration: `${b.walking ? b.walkMs : 0}ms`, transform: b.facing === -1 ? "scaleX(-1)" : undefined }}
        >
          <CatSvg cat={cat} view={b.view} walking={b.walking} size={CAT_W} label={cat.defaultName} />
        </button>
      </div>
      <p className="status">{b.stroking ? "Purring…" : b.sleeping ? "Asleep. Tap to wake, or hold to stroke." : "Tap the head, body or tail · hold to stroke"}</p>
    </article>
  );
}

const EVENTS: [CompanionEvent, string][] = [["correct", "Correct answer"], ["wrong", "Wrong answer"], ["lesson-complete", "Lesson complete"], ["mastery", "Mastery!"]];

function Cats({ prefs, setPrefs }: { prefs: Prefs; setPrefs: (p: Prefs) => void }) {
  const [focus, setFocus] = useState(false);
  return (
    <section className="band" id="cats" aria-labelledby="cats-h">
      <div className="wrap">
        <h2 id="cats-h">The companions</h2>
        <p className="lede">Each cat runs its own personality script: different poses, blinks, ears, tail, walking speed, idle habits and reactions. Tap them, or press and hold to stroke. The buttons send the same events the app sends when you answer.</p>
        <div className="controls" role="group" aria-label="Send an event to the cats">
          {EVENTS.map(([e, label]) => <button key={e} className="chip" onClick={() => companionBus.emit(e)} disabled={focus && e !== "mastery"}>{label}</button>)}
          <button className={`chip${focus ? " on" : ""}`} aria-pressed={focus} onClick={() => setFocus((f) => !f)}>Focus mode</button>
          <button className={`chip${prefs.sound.master ? " on" : ""}`} aria-pressed={prefs.sound.master} onClick={() => setPrefs({ ...prefs, sound: { ...prefs.sound, master: !prefs.sound.master } })}>Sound</button>
        </div>
        <div className="cats">
          {CATS.map((c) => <CatCard key={c.id} cat={c} prefs={prefs} focus={focus} />)}
        </div>
        <p className="note">Cats wander when the stage is wide enough. In focus mode they keep quiet company and only react to mastery.</p>
      </div>
    </section>
  );
}

/* ------------------------------ Tutor ------------------------------ */

type Turn = { who: "you" | "tutor"; md: string; basis?: TutorReply["basis"]; sources?: TutorReply["sources"] };
const STARTERS: FollowUp[] = [
  { label: "What is recursion?", action: "ask", text: "What is recursion?" },
  { label: "List vs tuple", action: "ask", text: "What’s the difference between a list and a tuple?" },
  { label: "Paste an error", action: "ask", text: "TypeError: can only concatenate str (not \"int\") to str" },
  { label: "Quiz me", action: "quiz", text: "Quiz me on this." },
];

function Tutor() {
  const [lessonId, setLessonId] = useState("pf-functions");
  const [exerciseId, setExerciseId] = useState("");
  const [solved, setSolved] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([{ who: "tutor", md: "Hi — I’m the built-in tutor. I run on your device with no account or key. I answer from Pawprint’s own glossary and lessons, walk you through exercises, give hints and quiz you. Pick a lesson (and an exercise if you like), then ask away.", basis: "none" }]);
  const [mem, setMem] = useState<TutorMemory>(emptyMemory());
  const [follow, setFollow] = useState<FollowUp[]>(STARTERS);
  const [text, setText] = useState("");
  const [hintsUsed, setHintsUsed] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const lesson = LESSON_BY_ID[lessonId];
  const exercises = lessonExercises(lesson).map((x) => x.exercise);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [turns]);

  const send = (message: string, action: TutorAction = "ask") => {
    if (!message.trim() && action === "ask") return;
    const r = respond({ action, message, memory: mem, context: { lessonId, exerciseId: exerciseId || undefined, attempts: 1, hintsUsed, solved } });
    if (r.hint) setHintsUsed(r.hint.level);
    setMem(r.memory);
    setTurns((t) => [...t, { who: "you", md: message }, { who: "tutor", md: r.md, basis: r.basis, sources: r.sources }]);
    setFollow(r.followUps.length ? r.followUps : exerciseId ? [{ label: "How do I start?", action: "explain", text: "How do I start?" }, { label: "Hint", action: "hint", text: "Can I have a hint?" }] : STARTERS);
    setText("");
  };

  const chooseExercise = (id: string) => {
    setExerciseId(id); setHintsUsed(0); setSolved(false);
    setFollow(id ? [{ label: "How do I start?", action: "explain", text: "How do I start?" }, { label: "Hint", action: "hint", text: "Can I have a hint?" }, { label: "What is this asking?", action: "explain", text: "What is this exercise asking me to do?" }] : STARTERS);
  };

  return (
    <section className="band alt" id="tutor" aria-labelledby="tutor-h">
      <div className="wrap tutor-grid">
        <div>
          <h2 id="tutor-h">The built-in tutor</h2>
          <p className="lede">This is the real tutor engine, running in this page. It isn’t a chatbot: it answers from {GLOSSARY.length} hand-written glossary entries, the lesson text and a walkthrough for each of the {Object.keys(WALKTHROUGHS).length} exercises, and says so when something is outside the course.</p>
          <label className="field">Lesson
            <select value={lessonId} onChange={(e) => { setLessonId(e.target.value); chooseExercise(""); }}>
              {LESSONS.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </label>
          <label className="field">Exercise (optional)
            <select value={exerciseId} onChange={(e) => chooseExercise(e.target.value)}>
              <option value="">None — just ask about the lesson</option>
              {exercises.map((x, i) => <option key={x.id} value={x.id}>{i + 1}. {x.kind === "code" ? "Code: " : ""}{x.prompt.replace(/[`*$]/g, "").slice(0, 60)}…</option>)}
            </select>
          </label>
          {exerciseId && (
            <label className="check"><input type="checkbox" checked={solved} onChange={(e) => setSolved(e.target.checked)} /> Pretend I’ve already solved it (unlocks the “now that you’ve solved it” note)</label>
          )}
          <p className="note">Not in this preview: running your code and debugging the real test results. That needs the app’s sandboxed Python and JavaScript workers.</p>
        </div>
        <div className="chat">
          <div className="log" ref={log} aria-live="polite">
            {turns.map((t, i) => (
              <div key={i} className={`msg ${t.who}`}>
                {t.who === "tutor" ? <Markdown md={t.md} /> : <p>{t.md}</p>}
                {t.who === "tutor" && t.basis && BASIS[t.basis] && <p className="basis">{BASIS[t.basis]}{t.sources?.length ? ` · ${t.sources.map((s) => s.label).join(", ")}` : ""}</p>}
              </div>
            ))}
          </div>
          <div className="chips">
            {follow.map((f) => <button key={f.label} className="chip" onClick={() => send(f.text, f.action)}>{f.label}</button>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(text, mem.quiz ? "ask" : "ask"); }}>
            <input aria-label="Message the tutor" value={text} onChange={(e) => setText(e.target.value)} placeholder={mem.quiz ? "Your answer (A, B, C…)" : "Ask about a concept, or paste an error…"} />
            <button className="send" type="submit">Send</button>
          </form>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Screens ------------------------------ */

declare const __SHOTS__: { file: string; title: string; mobile?: boolean }[];

function Screens() {
  const strip = useRef<HTMLDivElement>(null);
  const go = (d: number) => strip.current?.scrollBy({ left: d * strip.current.clientWidth * 0.8, behavior: "smooth" });
  if (!__SHOTS__.length) return null;
  return (
    <section className="band" id="screens" aria-labelledby="screens-h">
      <div className="wrap">
        <div className="row">
          <h2 id="screens-h">The app, as it is now</h2>
          <div className="nav"><button className="chip" onClick={() => go(-1)} aria-label="Previous screen">←</button><button className="chip" onClick={() => go(1)} aria-label="Next screen">→</button></div>
        </div>
        <p className="lede">Screenshots taken by the end-to-end test run in a real browser, against a production build.</p>
        <div className="strip" ref={strip} tabIndex={0} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
          {__SHOTS__.map((s) => (
            <figure key={s.file} className={s.mobile ? "mobile" : ""}>
              {/* eslint-disable-next-line @next/next/no-img-element -- static preview page, not part of the Next app */}
              <img src={s.file} alt={s.title} loading="lazy" />
              <figcaption>{s.title}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Page ------------------------------ */

function App() {
  const [prefs, setPrefs] = useState<Prefs>(() => defaultState().prefs);
  return (
    <>
      <header className="band hero">
        <div className="wrap">
          <p className="kicker">Pawprint · work-in-progress preview</p>
          <h1>Meet the cats, and try the tutor</h1>
          <p className="lede">Everything below runs the app’s own code in your browser. Built {__BUILT__}.</p>
          <nav className="jump"><a href="#cats">Companions</a><a href="#tutor">Tutor</a>{__SHOTS__.length > 0 && <a href="#screens">Screens</a>}</nav>
        </div>
      </header>
      <Cats prefs={prefs} setPrefs={setPrefs} />
      <Tutor />
      <Screens />
    </>
  );
}
declare const __BUILT__: string;

createRoot(document.getElementById("root")!).render(<App />);
