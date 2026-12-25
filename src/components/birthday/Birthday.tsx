"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CatSvg, COSTUME, DEFAULT_VIEW, type CatView } from "@/components/companion/CatSvg";
import { CAT_BY_ID, catName } from "@/components/companion/cats";
import { useAnimationAllowed } from "@/components/companion/Companion";
import { Icon, cx } from "@/components/ui";
import { markChristmasLetterOpened, markLetterOpened } from "@/lib/actions";
import type { LetterText } from "@/lib/letter-lock";
import { useBirthday } from "./useBirthday";
import { birthdayBus, companionBus, type Keepsake } from "@/lib/events";
import { Coupon, ReasonsNote } from "./Keepsakes";
import { CANDLES, Cake } from "./CakeArt";
import { playSound, unlockAudio } from "@/lib/sound";
import { useAppState, useHydrated } from "@/lib/store";

const DISMISSED = "pawprint.birthdayLater";
const CHRISTMAS_DISMISSED = "pawprint.christmasLater";
const LABELS = { invite: "A birthday surprise", letter: "Your birthday letter", wish: "Make a wish", reasons: "Why I love you", coupon: "Your coupon", "christmas-invite": "A Christmas surprise", christmas: "Your Christmas letter" } as const;

/**
 * On the birthday, and again on Christmas Day, the cat turns up with an envelope
 * in its mouth. Tapping it opens the letter. "Later" leaves the envelope with the cat on the dashboard.
 */
export function BirthdayHost() {
  const s = useAppState();
  const hydrated = useHydrated();
  const { preview, waiting, letter, christmasWaiting } = useBirthday();
  const [view, setView] = useState<"closed" | "invite" | "christmas-invite" | Keepsake>("closed");
  const asked = useRef(false);

  // Offer it once per visit, as soon as there is a cat to bring it.
  useEffect(() => {
    if (asked.current || !hydrated || !s.profile.onboarded || !(waiting || christmasWaiting)) return;
    asked.current = true;
    let later = false;
    try { later = sessionStorage.getItem(waiting ? DISMISSED : CHRISTMAS_DISMISSED) === "1"; } catch { /* private mode */ }
    if (!later) {
      const t = window.setTimeout(() => setView(waiting ? "invite" : "christmas-invite"), 600);
      return () => window.clearTimeout(t);
    }
  }, [hydrated, s.profile.onboarded, waiting, christmasWaiting]);

  useEffect(() => birthdayBus.on((k) => setView(k || "letter")), []);

  // Opening it (not merely seeing it) is what counts.
  useEffect(() => {
    if (view === "letter" && !preview) markLetterOpened();
    if (view === "christmas") markChristmasLetterOpened();
  }, [view, preview]);

  const close = useCallback(() => {
    const invite = view === "invite" || view === "christmas-invite";
    if (invite) { try { sessionStorage.setItem(view === "invite" ? DISMISSED : CHRISTMAS_DISMISSED, "1"); } catch { /* private mode */ } }
    // After the letter, the companion on the page carries on celebrating.
    if (!invite) window.setTimeout(() => companionBus.emit("celebrate"), 450);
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

  // Each screen starts at its top: the button to the next one sits at the end of a long page.
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { scroller.current?.scrollTo(0, 0); }, [view]);

  if (view === "closed" || !letter) return null;
  return (
    <div ref={scroller} className="birthday-backdrop fixed inset-0 z-[70] overflow-y-auto" role="dialog" aria-modal="true" aria-label={LABELS[view]}>
      <button type="button" onClick={close} className="fixed right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-surface-2" aria-label={view === "invite" || view === "christmas-invite" ? "Later" : "Close"}>
        <Icon name="x" />
      </button>
      {view === "invite" ? <Invite name={letter.name} onOpen={() => setView("letter")} onLater={close} />
        : view === "christmas-invite" ? <Invite christmas name={letter.name} onOpen={() => setView("christmas")} onLater={close} />
        : view === "christmas" ? (letter.christmas ? <Letter christmas letter={letter.christmas} onClose={close} /> : null)
        : view === "wish" ? <Wish name={letter.name} onClose={close} onOpen={setView} hasReasons={!!letter.reasons?.length} />
        : view === "reasons" ? <ReasonsNote reasons={letter.reasons ?? []} onClose={close} />
        : view === "coupon" ? <Coupon onClose={close} />
        : <Letter letter={letter} onClose={close} onWish={() => setView("wish")} />}
    </div>
  );
}

/** The cat sits up, envelope in mouth, and waits. */
function Invite({ name: herName, onOpen, onLater, christmas = false }: { christmas?: boolean; name: string; onOpen: () => void; onLater: () => void }) {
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
      <p className="text-sm text-muted">{christmas ? "25 December" : "8 December"}</p>
      <h1 className="h-page mt-2">{name} has something for you, {herName}.</h1>
      <button type="button" onClick={open} className="birthday-cat mt-8 rounded-2xl focus-visible:outline-offset-8" aria-label={`Open the envelope ${name} is holding`}>
        <CatSvg cat={cat} view={view} size={230} label={`${name}, holding an envelope in its mouth`} extras={{ envelope: true, ...(christmas ? { costume: COSTUME[cat.id] } : { hat: true }) }} />
      </button>
      <p className="birthday-hint mt-6 text-base font-medium text-accent-text">Tap the envelope</p>
      <button type="button" onClick={onLater} className="mt-10 text-sm text-subtle hover:text-fg">Later: {name} will keep it safe</button>
    </div>
  );
}

/** The letter, out of its envelope. */
function Letter({ letter, onClose, onWish, christmas = false }: { letter: LetterText; onClose: () => void; onWish?: () => void; christmas?: boolean }) {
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
      {animate && <Confetti colours={christmas ? CHRISTMAS_COLOURS : COLOURS} />}
      <OpenEnvelope />
      <article className="birthday-letter relative -mt-10 w-full rounded-2xl px-6 pb-8 pt-9 sm:px-10">
        <h1 className="birthday-letter-title">{letter.greeting}</h1>
        <div className="mt-5 space-y-4">
          {letter.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <p className="birthday-letter-closing mt-7 whitespace-pre-line">{letter.closing}</p>
      </article>
      <div className="mt-8 flex flex-col items-center">
        <div className={cx("birthday-happy relative", animate && "is-bouncing")}>
          {animate && <Hearts />}
          <CatSvg cat={cat} view={view} size={140} label={`${name}, jumping for joy`} extras={christmas ? { costume: COSTUME[cat.id] } : { hat: true }} />
        </div>
        {onWish && <button type="button" onClick={onWish} className="mt-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">Make a wish 🎂</button>}
        <button type="button" onClick={onClose} className="mt-2 rounded-lg px-4 py-2 text-sm text-muted hover:text-fg">Close</button>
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
const CHRISTMAS_COLOURS = ["#c8102e", "#1d7a4c", "#f2c14e", "#ffffff"];

/** A single burst of paper confetti. */
export function Confetti({ colours = COLOURS }: { colours?: string[] }) {
  const [pieces] = useState(() =>
    Array.from({ length: 70 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.9,
      dur: 2.6 + Math.random() * 2.2,
      drift: (Math.random() - 0.5) * 160,
      spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540),
      w: 6 + Math.random() * 5,
      h: 9 + Math.random() * 7,
      colour: colours[i % colours.length],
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

/* ---------------- Make a wish ---------------- */

const CAKE_W = 280;

/**
 * A cake with candles. She blows into the phone (if she lets the page use the
 * microphone) or taps each flame. Once they're all out, the cat cheers.
 * Nothing is recorded or sent: the microphone is only measured for loudness, on the phone.
 */
function Wish({ name: herName, onClose, onOpen, hasReasons }: { name: string; onClose: () => void; onOpen: (k: Keepsake) => void; hasReasons: boolean }) {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const catLabel = catName(cat.id, s.companion.names);
  const animate = useAnimationAllowed();
  const [lit, setLit] = useState<boolean[]>(() => CANDLES.map(() => true));
  const done = lit.every((l) => !l);
  const happy = useHappyView();
  const waiting = useBlinkingView({ ears: "forward", tail: "up", pupils: "round", turn: 0 });
  const mic = useBlowDetector(!done);

  const blowOut = useCallback((i?: number) => {
    setLit((cur) => {
      const on = cur.map((l, k) => (l ? k : -1)).filter((k) => k >= 0);
      if (!on.length) return cur;
      const k = i !== undefined && cur[i] ? i : on[Math.floor(Math.random() * on.length)];
      return cur.map((l, j) => (j === k ? false : l));
    });
    playSound("whoosh", s.prefs);
  }, [s.prefs]);

  // Each puff the microphone hears puts out one candle.
  useEffect(() => mic.onPuff(() => blowOut()), [mic, blowOut]);

  useEffect(() => {
    if (!done) return;
    playSound("success", s.prefs);
    const t = window.setTimeout(() => playSound("trill", s.prefs), 700);
    return () => window.clearTimeout(t);
    // When the last candle goes out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      {done && animate && <Confetti />}
      <h1 className="h-page">{done ? "Wish made." : `Make a wish, ${herName}`}</h1>
      <p className="mt-2 text-muted" aria-live="polite">
        {done ? `${catLabel} promises not to tell anyone what it was.`
          : mic.state === "listening" ? "Now blow on your phone, like it's a real cake."
          : "Close your eyes, make a wish, then blow out the candles."}
      </p>
      {/* Bigger on a laptop, smaller on a phone turned sideways. */}
      <div className="relative mt-8" style={{ width: `clamp(180px, min(84vw, 46vh), 400px)` }}>
        <Cake width={CAKE_W} lit={lit} animate={animate} fluid />
        {CANDLES.map((x, i) => lit[i] && (
          <button key={i} type="button" onClick={() => blowOut(i)} aria-label={`Blow out candle ${i + 1}`}
            className="wish-candle absolute top-0 h-[34%] -translate-x-1/2 rounded-md"
            style={{ left: `${(x / 220) * 100}%`, width: `${(19 / 220) * 100}%` }} />
        ))}
      </div>
      <p className="mt-3 text-sm font-medium">Chocolate, strawberry, vanilla and everything else</p>
      <p className="text-sm text-muted">(sorry I couldn&apos;t choose)</p>
      {done ? (
        <div className="mt-6 flex flex-col items-center">
          <div className={cx("birthday-happy relative", animate && "is-bouncing")}>
            {animate && <Hearts />}
            <CatSvg cat={cat} view={happy} size={120} label={`${catLabel}, cheering`} extras={{ hat: true }} />
          </div>
          <p className="mt-5 text-sm font-medium">There&apos;s more in the envelope</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {hasReasons && <button type="button" onClick={() => onOpen("reasons")} className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">Why I love you 💗</button>}
            <button type="button" onClick={() => onOpen("coupon")} className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">A coupon 🎟️</button>
          </div>
          <button type="button" onClick={onClose} className="mt-2 rounded-lg px-4 py-2 text-sm text-muted hover:text-fg">Close</button>
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center gap-3">
          <CatSvg cat={cat} view={waiting} size={90} label={`${catLabel}, watching the candles`} extras={{ hat: true }} />
          {mic.supported && mic.state !== "listening" && (
            <button type="button" onClick={mic.start} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">
              Blow them out for real 🎤
            </button>
          )}
          <p className="max-w-xs text-xs text-subtle">
            {mic.state === "denied" ? "No microphone? That's fine: tap each flame instead."
              : mic.state === "listening" ? "Or tap each flame."
              : mic.supported ? "It only listens for the puff, on your phone, and stops once they're out. Or just tap each flame."
              : "Tap each flame to blow it out."}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Listens for blowing: a burst of loud, noisy sound. Fires onPuff about every
 * fifth of a second while it lasts. Nothing leaves the phone, and the
 * microphone is released as soon as it's no longer needed.
 */
function useBlowDetector(active: boolean) {
  const [state, setState] = useState<"idle" | "listening" | "denied">("idle");
  const [supported] = useState(() => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia);
  const listeners = useRef(new Set<() => void>());
  const stopRef = useRef<() => void>(() => {});

  const start = useCallback(async () => {
    unlockAudio();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      let raf = 0, loudSince = 0, lastPuff = 0, quiet = 0;
      const tick = (t: number) => {
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        // Track the room's own level so a noisy room doesn't blow them out by itself.
        if (rms < 0.05) quiet = quiet * 0.95 + rms * 0.05;
        if (rms > Math.max(0.08, quiet * 4)) {
          if (!loudSince) loudSince = t;
          if (t - loudSince > 120 && t - lastPuff > 200) { lastPuff = t; listeners.current.forEach((f) => f()); }
        } else loudSince = 0;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      stopRef.current = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((tr) => tr.stop()); void ctx.close(); stopRef.current = () => {}; };
      setState("listening");
    } catch {
      setState("denied");
    }
  }, []);

  // Let go of the microphone when the candles are out or the cake is closed.
  useEffect(() => { if (!active) stopRef.current(); }, [active]);
  useEffect(() => () => stopRef.current(), []);

  const onPuff = useCallback((f: () => void) => { listeners.current.add(f); return () => { listeners.current.delete(f); }; }, []);
  return { supported, state, start, onPuff };
}
