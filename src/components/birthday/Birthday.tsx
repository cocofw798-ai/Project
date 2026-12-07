"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CatSvg, DEFAULT_VIEW, type CatView } from "@/components/companion/CatSvg";
import { CAT_BY_ID, catName } from "@/components/companion/cats";
import { useAnimationAllowed } from "@/components/companion/Companion";
import { Icon, cx } from "@/components/ui";
import { markLetterOpened } from "@/lib/actions";
import type { Letter as LetterText } from "@/lib/letter-lock";
import { useBirthday } from "./useBirthday";
import { birthdayBus, companionBus } from "@/lib/events";
import { playSound, unlockAudio } from "@/lib/sound";
import { useAppState, useHydrated } from "@/lib/store";

const DISMISSED = "pawprint.birthdayLater";

/**
 * On the birthday, the cat turns up with an envelope in its mouth. Tapping it
 * opens the letter. "Later" leaves the envelope with the cat on the dashboard.
 */
export function BirthdayHost() {
  const s = useAppState();
  const hydrated = useHydrated();
  const { preview, waiting, letter } = useBirthday();
  const [view, setView] = useState<"closed" | "invite" | "letter">("closed");
  const asked = useRef(false);

  // Offer it once per visit, as soon as there is a cat to bring it.
  useEffect(() => {
    if (asked.current || !hydrated || !s.profile.onboarded || !waiting) return;
    asked.current = true;
    let later = false;
    try { later = sessionStorage.getItem(DISMISSED) === "1"; } catch { /* private mode */ }
    if (!later) {
      const t = window.setTimeout(() => setView("invite"), 600);
      return () => window.clearTimeout(t);
    }
  }, [hydrated, s.profile.onboarded, waiting]);

  useEffect(() => birthdayBus.on(() => setView("letter")), []);

  // Opening it (not merely seeing it) is what counts.
  useEffect(() => {
    if (view === "letter" && !preview) markLetterOpened();
  }, [view, preview]);

  const close = useCallback(() => {
    if (view === "invite") { try { sessionStorage.setItem(DISMISSED, "1"); } catch { /* private mode */ } }
    // After the letter, the companion on the page carries on celebrating.
    if (view === "letter") window.setTimeout(() => companionBus.emit("celebrate"), 450);
    setView("closed");
  }, [view]);

  // Escape closes; the page behind doesn't scroll.
  useEffect(() => {
    if (view === "closed") return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [view, close]);

  if (view === "closed" || !letter) return null;
  return (
    <div className="birthday-backdrop fixed inset-0 z-[70] overflow-y-auto" role="dialog" aria-modal="true" aria-label={view === "invite" ? "A birthday surprise" : "Your birthday letter"}>
      <button type="button" onClick={close} className="fixed right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-surface-2" aria-label={view === "invite" ? "Later" : "Close the letter"}>
        <Icon name="x" />
      </button>
      {view === "invite" ? <Invite name={letter.name} onOpen={() => setView("letter")} onLater={close} /> : <Letter letter={letter} onClose={close} />}
    </div>
  );
}

/** The cat sits up, envelope in mouth, and waits. */
function Invite({ name: herName, onOpen, onLater }: { name: string; onOpen: () => void; onLater: () => void }) {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const view = useBlinkingView({ ears: "forward", tail: "up", pupils: "round", turn: 0 });
  const open = () => {
    unlockAudio();
    playSound("unlock", s.prefs);
    onOpen();
  };
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm text-muted">8 December</p>
      <h1 className="h-page mt-2">{name} has something for you, {herName}.</h1>
      <button type="button" onClick={open} className="birthday-cat mt-8 rounded-2xl focus-visible:outline-offset-8" aria-label={`Open the envelope ${name} is holding`}>
        <CatSvg cat={cat} view={view} size={230} label={`${name}, holding an envelope in its mouth`} extras={{ envelope: true, hat: true }} />
      </button>
      <p className="birthday-hint mt-6 text-base font-medium text-accent-text">Tap the envelope</p>
      <button type="button" onClick={onLater} className="mt-10 text-sm text-subtle hover:text-fg">Later: {name} will keep it safe</button>
    </div>
  );
}

/** The letter, out of its envelope. */
function Letter({ letter, onClose }: { letter: LetterText; onClose: () => void }) {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const animate = useAnimationAllowed();
  const view = useHappyView();
  useEffect(() => {
    const t = window.setTimeout(() => playSound("trill", s.prefs), 900);
    return () => window.clearTimeout(t);
    // Once, when the letter opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col items-center px-4 pb-12 pt-14">
      {animate && <Confetti />}
      <OpenEnvelope />
      <article className="birthday-letter relative -mt-10 w-full rounded-2xl px-6 pb-8 pt-9 sm:px-10">
        <h1 className="birthday-letter-title">{letter.greeting}</h1>
        <div className="mt-5 space-y-4">
          {letter.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <p className="birthday-letter-closing mt-7">{letter.closing}</p>
      </article>
      <div className="mt-8 flex flex-col items-center">
        <div className={cx("birthday-happy relative", animate && "is-bouncing")}>
          {animate && <Hearts />}
          <CatSvg cat={cat} view={view} size={140} label={`${name}, jumping for joy`} extras={{ hat: true }} />
        </div>
        <button type="button" onClick={onClose} className="mt-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">Close</button>
        <p className="mt-3 max-w-xs text-center text-xs text-subtle">You can read it again from Settings, under Companion.</p>
      </div>
    </div>
  );
}

/**
 * Jumping for joy: the body bounces (CSS), and the cat chirps open-mouthed at
 * the top of each jump, in time with the bounce. Every few jumps it pauses to purr.
 */
function useHappyView(): CatView {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setBeat((b) => b + 1), 350);
    return () => window.clearInterval(id);
  }, []);
  const phase = beat % 16; // 7 jumps (two beats each), then a short purr
  const resting = phase >= 14;
  return {
    ...DEFAULT_VIEW,
    ears: "forward", tail: "up", pupils: "round", turn: 0,
    eyes: resting ? "half" : "open",
    mouth: !resting && phase % 2 === 0 ? "open" : "normal",
    purr: resting,
  };
}

/** Little hearts drifting up from a happy cat. */
function Hearts() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 20 18" width={14 + (i % 3) * 4} className="birthday-heart" style={{ left: `${12 + i * 19}%`, animationDelay: `${i * 0.55}s` }}>
          <path d="M10 17 C3 12 0 8.5 0 5 C0 2 2.3 0 5 0 C7 0 8.8 1.2 10 3 C11.2 1.2 13 0 15 0 C17.7 0 20 2 20 5 C20 8.5 17 12 10 17 Z" fill={i % 2 ? "#f0628f" : "#d8384f"} />
        </svg>
      ))}
    </div>
  );
}

/** A still pose that blinks now and then (slowly, when content). */
function useBlinkingView(base: Partial<CatView>, slow = false): CatView {
  const [eyes, setEyes] = useState<CatView["eyes"] | null>(null);
  useEffect(() => {
    let t = 0;
    const loop = () => {
      t = window.setTimeout(() => {
        setEyes(slow ? "closed" : "blink");
        t = window.setTimeout(() => { setEyes(null); loop(); }, slow ? 900 : 160);
      }, 2400 + Math.random() * 2600);
    };
    loop();
    return () => window.clearTimeout(t);
  }, [slow]);
  return { ...DEFAULT_VIEW, ...base, ...(eyes ? { eyes } : {}) };
}

/** The envelope, flap open, that the letter came out of. */
function OpenEnvelope() {
  return (
    <svg viewBox="0 0 160 110" width={150} height={103} className="birthday-envelope relative z-0" aria-hidden>
      <path className="birthday-flap" d="M 8 40 L 80 -14 L 152 40 Z" fill="#f4e7cf" stroke="#b89d72" strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M 8 40 L 152 40 L 152 104 L 8 104 Z" fill="#fbf4e6" stroke="#b89d72" strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M 8 104 L 66 66 M 152 104 L 94 66" stroke="#b89d72" strokeWidth={1.2} opacity={0.7} />
      <path d="M 8 40 L 80 86 L 152 40" fill="none" stroke="#b89d72" strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M 80 92 C 72 86 70 80 74 78 C 77 76.6 79 78 80 80 C 81 78 83 76.6 86 78 C 90 80 88 86 80 92 Z" fill="#d8384f" />
    </svg>
  );
}

const COLOURS = ["#f0628f", "#ffd166", "#5bc0eb", "#9bc53d", "#c77dff", "#ff8c42"];

/** A single burst of paper confetti. */
function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 70 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.9,
      dur: 2.6 + Math.random() * 2.2,
      drift: (Math.random() - 0.5) * 160,
      spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540),
      w: 6 + Math.random() * 5,
      h: 9 + Math.random() * 7,
      colour: COLOURS[i % COLOURS.length],
      round: Math.random() < 0.25,
    })),
  );
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setDone(true), 6000);
    return () => window.clearTimeout(t);
  }, []);
  if (done) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <span key={i} className="confetti-piece" style={{
          left: `${p.left}%`, width: p.w, height: p.round ? p.w : p.h, background: p.colour, borderRadius: p.round ? "50%" : 2,
          animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`,
          ["--drift" as string]: `${p.drift}px`, ["--spin" as string]: `${p.spin}deg`,
        }} />
      ))}
    </div>
  );
}
