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
  const [view, setView] = useState<"closed" | "invite" | "letter" | "wish">("closed");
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
    if (view === "letter" || view === "wish") window.setTimeout(() => companionBus.emit("celebrate"), 450);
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
    <div className="birthday-backdrop fixed inset-0 z-[70] overflow-y-auto" role="dialog" aria-modal="true" aria-label={view === "invite" ? "A birthday surprise" : view === "wish" ? "Make a wish" : "Your birthday letter"}>
      <button type="button" onClick={close} className="fixed right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full text-muted hover:bg-surface-2" aria-label={view === "invite" ? "Later" : view === "wish" ? "Close" : "Close the letter"}>
        <Icon name="x" />
      </button>
      {view === "invite" ? <Invite name={letter.name} onOpen={() => setView("letter")} onLater={close} />
        : view === "wish" ? <Wish name={letter.name} onClose={close} />
        : <Letter letter={letter} onClose={close} onWish={() => setView("wish")} />}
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
function Letter({ letter, onClose, onWish }: { letter: LetterText; onClose: () => void; onWish: () => void }) {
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
        <button type="button" onClick={onWish} className="mt-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">Make a wish 🎂</button>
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

/* ---------------- Make a wish ---------------- */

const CANDLES = [70, 90, 110, 130, 150]; // x of each candle in the cake's 220-wide drawing
const CAKE_W = 280;

/**
 * A cake with candles. She blows into the phone (if she lets the page use the
 * microphone) or taps each flame. Once they're all out, the cat cheers.
 * Nothing is recorded or sent: the microphone is only measured for loudness, on the phone.
 */
function Wish({ name: herName, onClose }: { name: string; onClose: () => void }) {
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
      <div className="relative mt-8" style={{ width: CAKE_W }}>
        <Cake lit={lit} animate={animate} />
        {CANDLES.map((x, i) => lit[i] && (
          <button key={i} type="button" onClick={() => blowOut(i)} aria-label={`Blow out candle ${i + 1}`}
            className="wish-candle absolute top-0 h-[34%] -translate-x-1/2 rounded-md"
            style={{ left: `${(x / 220) * 100}%`, width: (CAKE_W / 220) * 19 }} />
        ))}
      </div>
      {done ? (
        <div className="mt-6 flex flex-col items-center">
          <div className={cx("birthday-happy relative", animate && "is-bouncing")}>
            {animate && <Hearts />}
            <CatSvg cat={cat} view={happy} size={120} label={`${catLabel}, cheering`} extras={{ hat: true }} />
          </div>
          <button type="button" onClick={onClose} className="mt-4 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">Close</button>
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

/** A two-tier cake: candles flicker while lit and trail smoke once blown out. */
function Cake({ lit, animate }: { lit: boolean[]; animate: boolean }) {
  return (
    <svg viewBox="0 0 220 200" width={CAKE_W} height={(CAKE_W / 220) * 200} aria-hidden>
      <ellipse cx="110" cy="186" rx="98" ry="10" fill="#e6dccd" />
      <ellipse cx="110" cy="183" rx="92" ry="8" fill="#f6f0e6" />
      {/* bottom tier */}
      <rect x="28" y="116" width="164" height="66" rx="10" fill="#f7d9c4" />
      <path d="M28 128 Q28 116 40 116 L180 116 Q192 116 192 128 L192 134 Q186 144 180 134 Q174 150 166 134 Q158 142 150 134 Q142 152 134 134 Q126 142 118 134 Q110 148 102 134 Q94 142 86 134 Q78 152 70 134 Q62 142 54 134 Q46 146 40 134 Q34 142 28 134 Z" fill="#f48fb1" />
      {/* top tier */}
      <rect x="52" y="72" width="116" height="46" rx="9" fill="#fbe7d6" />
      <path d="M52 82 Q52 72 62 72 L158 72 Q168 72 168 82 L168 88 Q162 98 156 88 Q150 102 142 88 Q134 96 126 88 Q118 104 110 88 Q102 96 94 88 Q86 102 78 88 Q70 96 64 88 Q58 98 52 88 Z" fill="#f06292" />
      {/* sprinkles */}
      {[[44, 160, "#ffd166", 20], [70, 168, "#5bc0eb", -30], [98, 158, "#9bc53d", 50], [126, 170, "#c77dff", 10], [152, 160, "#ff8c42", -40], [176, 168, "#5bc0eb", 30],
        [68, 108, "#ffd166", -20], [92, 104, "#5bc0eb", 40], [118, 110, "#9bc53d", -10], [146, 106, "#c77dff", 25]].map(([x, y, c, r], i) => (
        <rect key={i} x={x as number} y={y as number} width="7" height="2.6" rx="1.3" fill={c as string} transform={`rotate(${r} ${(x as number) + 3.5} ${(y as number) + 1.3})`} />
      ))}
      {/* candles */}
      {CANDLES.map((x, i) => (
        <g key={i}>
          <rect x={x - 3.5} y="44" width="7" height="30" rx="2" fill={["#5bc0eb", "#ffd166", "#f0628f", "#9bc53d", "#c77dff"][i]} />
          <path d={`M${x - 3.5} 52 L${x + 3.5} 48 M${x - 3.5} 60 L${x + 3.5} 56 M${x - 3.5} 68 L${x + 3.5} 64`} stroke="#fff" strokeWidth="1.6" opacity="0.7" />
          <line x1={x} y1="44" x2={x} y2="39" stroke="#3b2a20" strokeWidth="1.4" strokeLinecap="round" />
          {lit[i] ? (
            <g className={animate ? "wish-flame" : undefined} style={{ transformOrigin: `${x}px 40px`, animationDelay: `${i * -0.17}s` }}>
              <ellipse cx={x} cy="30" rx="9" ry="12" fill="#ffd166" opacity="0.25" />
              <path d={`M${x} 18 C${x + 6} 26 ${x + 6} 34 ${x} 39 C${x - 6} 34 ${x - 6} 26 ${x} 18 Z`} fill="#ffb627" />
              <path d={`M${x} 26 C${x + 3} 30 ${x + 3} 35 ${x} 38 C${x - 3} 35 ${x - 3} 30 ${x} 26 Z`} fill="#fff4c2" />
            </g>
          ) : animate && (
            <path className="wish-smoke" d={`M${x} 38 C${x - 5} 32 ${x + 5} 26 ${x} 20 C${x - 5} 14 ${x + 4} 8 ${x} 2`} fill="none" stroke="#b9b2aa" strokeWidth="2" strokeLinecap="round" />
          )}
        </g>
      ))}
    </svg>
  );
}
