"use client";
import { useCallback, useEffect, useRef, useState, useLayoutEffect } from "react";
import { EXERCISE_INDEX } from "@/content";
import { recordHint } from "@/lib/actions";
import { companionBus } from "@/lib/events";
import { playSound, unlockAudio } from "@/lib/sound";
import { speak } from "@/lib/cat-speech";
import type { CatId } from "@/lib/state-types";
import { getState, useAppState } from "@/lib/store";
import { CatSvg, DEFAULT_VIEW, type CatView } from "./CatSvg";
import { CAT_BY_ID, catName } from "./cats";
import { momentFor, pickLine } from "./voice";
import { useAnimationAllowed } from "./Companion";

/**
 * A companion that roams the whole screen. It walks and leaps between perches
 * in the page — words of the question (`[data-perch-text]`), answer cards and
 * buttons (`[data-perch]`) — and sits on top of them.
 *
 * If you've been stuck on an exercise for a while it helps: in practice it
 * snuggles up against a right answer (`[data-cat-answer]`, recorded as a
 * hint); otherwise, and always in checkpoints, it paws the hint button
 * (`[data-cat-hint]`), which shows the exercise's next written hint.
 */

const W = 104; // drawn width in px
const H = W * 0.85;
const FOOT = H * 0.055; // the drawing's feet sit slightly above its bottom edge
const HINT_AFTER_MS = 30_000;
const HINT_AFTER_WRONG_MS = 7_000;
const CANCEL = Symbol("cancel");

type Anchor =
  | { kind: "el"; el: Element; fx: number }
  | { kind: "beside"; el: Element }
  | { kind: "range"; range: Range }
  | { kind: "screen"; fx: number; fy: number };

function anchorPoint(a: Anchor): { x: number; y: number } | null {
  if (a.kind === "screen") return { x: window.innerWidth * a.fx, y: window.innerHeight * a.fy };
  if (a.kind === "beside") {
    // Sit on the floor just right of an element, leaning against it, so nothing above it is covered.
    const r = a.el.isConnected ? a.el.getBoundingClientRect() : null;
    if (!r || r.width === 0) return null;
    return { x: Math.min(r.right + W * 0.42, window.innerWidth - W / 2 - 4), y: r.bottom - 2 };
  }
  // A word whose text was removed (the page changed) collapses onto whatever replaced it: treat it as gone.
  if (a.kind === "range" && (a.range.collapsed || !a.range.startContainer.isConnected)) return null;
  const r = a.kind === "el" ? (a.el.isConnected ? a.el.getBoundingClientRect() : null) : a.range.getClientRects()[0] ?? null;
  if (!r || (r.width === 0 && r.height === 0)) return null;
  // On a word, sit a little above the line so the word underneath stays readable.
  return { x: a.kind === "el" ? r.left + r.width * a.fx : r.left + r.width / 2, y: a.kind === "range" ? r.top - 6 : r.top };
}

const visible = (p: { x: number; y: number }) => p.y > H + 56 && p.y < window.innerHeight - 8 && p.x > W / 2 && p.x < window.innerWidth - W / 2;

const READABLE = "h1, h2, h3, p, label, button, input, textarea, [data-perch], [data-perch-text]";
/**
 * Is there room for the cat at `p` without sitting on top of something to read?
 * On a phone a heading often sits right above the line the cat would perch on.
 */
function roomAbove(p: { x: number; y: number }, own: Element | null): boolean {
  const l = p.x - W * 0.3, r = p.x + W * 0.3, t = p.y - H * 0.88, b = p.y - 4;
  for (const el of document.querySelectorAll(READABLE)) {
    if (own && (el === own || el.contains(own) || own.contains(el))) continue;
    if (el.closest("[data-roaming-cat]")) continue;
    const q = el.getBoundingClientRect();
    if (q.width === 0 || q.height === 0) continue;
    if (q.left < r && q.right > l && q.top < b && q.bottom > t) return false;
  }
  return true;
}

const CONTROLS = "button, a[href], input, textarea, select, [role=radio], [role=button], [role=tab], [data-perch]";
/**
 * With nowhere good to perch (a short screen, a phone on its side), find a spot on the
 * screen that covers the fewest buttons and fields, so a tap meant for them never pets the cat.
 */
function controlBoxes(): DOMRect[] {
  return [...document.querySelectorAll(CONTROLS)].filter((e) => !e.closest("[data-roaming-cat]")).map((e) => e.getBoundingClientRect()).filter((q) => q.width > 0 && q.height > 0);
}
/** How much of the buttons and fields a cat sitting at screen fraction (fx, fy) would cover, in px². */
function coverAt(fx: number, fy: number, els = controlBoxes()): number {
  const x = window.innerWidth * fx, y = window.innerHeight * fy;
  const l = x - W / 2, r = x + W / 2, t = y - H, b = y;
  let covered = 0;
  for (const q of els) covered += Math.max(0, Math.min(r, q.right) - Math.max(l, q.left)) * Math.max(0, Math.min(b, q.bottom) - Math.max(t, q.top));
  return covered;
}
function quietSpot(): { kind: "screen"; fx: number; fy: number } {
  const els = controlBoxes();
  let best = { kind: "screen" as const, fx: 0.85, fy: 0.92 }, least = Infinity;
  for (const fy of [0.92, 0.6, 0.35]) for (const fx of [0.88, 0.12, 0.5]) {
    const covered = coverAt(fx, fy, els);
    if (covered < least) { least = covered; best = { kind: "screen", fx, fy }; }
    if (covered === 0) return best;
  }
  return best;
}

/** Every word of the perchable text, as ranges. */
function wordRanges(root: ParentNode): Range[] {
  const out: Range[] = [];
  for (const host of root.querySelectorAll("[data-perch-text]")) {
    // Only words on the first line: there the cat sits in the space above the text instead of on the line before.
    const firstLine = host.getBoundingClientRect().top + 12;
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent ?? "";
      for (const m of text.matchAll(/[A-Za-z][\w'’-]{2,}/g)) {
        const r = document.createRange();
        r.setStart(n, m.index!);
        r.setEnd(n, m.index! + m[0].length);
        const top = r.getClientRects()[0]?.top;
        if (top !== undefined && top <= firstLine) out.push(r);
      }
    }
  }
  return out;
}

export function RoamingCat({ catId, displayName, exerciseId = null, checkpoint = false, say = null }: {
  catId?: CatId;
  /** Overrides the stored name (onboarding, before anything is saved). */
  displayName?: string;
  /** The exercise on screen, if any: enables hints. */
  exerciseId?: string | null;
  /** In checkpoints the cat never points at an answer. */
  checkpoint?: boolean;
  /** Something for the cat to say right now (e.g. its new name). */
  say?: string | null;
}) {
  const s = useAppState();
  const id = catId ?? s.companion.catId;
  const cat = CAT_BY_ID[id];
  const name = displayName || catName(id, s.companion.names);
  const animate = useAnimationAllowed();
  const [view, setView] = useState<CatView>({ ...DEFAULT_VIEW, pose: cat.homePose === "lie" ? "lie" : "sit", eyes: cat.restingEyes });
  const [facing, setFacing] = useState<1 | -1>(1);
  const [walking, setWalking] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const box = useRef<HTMLButtonElement>(null);
  const pos = useRef({ x: -W, y: 0 });
  const anchor = useRef<Anchor | null>(null);
  const moving = useRef(false);
  const token = useRef(0);
  const prefs = useRef(s.prefs);
  const ex = useRef({ id: exerciseId, checkpoint, shownAt: 0, wrong: 0, helped: 0 });
  const snuggled = useRef<Element | null>(null);
  useEffect(() => { prefs.current = s.prefs; }, [s.prefs]);

  const bubbleRef = useRef<HTMLSpanElement>(null);
  /** Slide the speech bubble sideways so it never runs off the edge of the screen. */
  const keepBubbleOnScreen = useCallback(() => {
    const b = bubbleRef.current;
    if (!b) return;
    const bw = b.offsetWidth, x = pos.current.x, margin = 8;
    const centre = Math.min(Math.max(x, bw / 2 + margin), window.innerWidth - bw / 2 - margin);
    b.style.translate = `${centre - x - bw / 2}px 0`;
  }, []);
  useLayoutEffect(() => keepBubbleOnScreen(), [bubble, keepBubbleOnScreen]);
  const place = useCallback((x: number, y: number) => {
    pos.current = { x, y };
    if (box.current) box.current.style.transform = `translate(${x - W / 2}px, ${y - H + FOOT}px)`;
    keepBubbleOnScreen();
  }, [keepBubbleOnScreen]);

  const patch = useCallback((p: Partial<CatView>) => setView((v) => ({ ...v, ...p })), []);

  // Scripted activities; starting a new one cancels the old.
  const run = useCallback((fn: (step: { wait: (ms: number) => Promise<void>; ok: () => boolean }) => Promise<void>) => {
    const t = ++token.current;
    const ok = () => t === token.current;
    const wait = (ms: number) => new Promise<void>((res, rej) => setTimeout(() => (ok() ? res() : rej(CANCEL)), ms));
    fn({ wait, ok }).catch((e) => { if (e !== CANCEL) throw e; });
    return t;
  }, []);

  /** Walk (same height) or leap (different height) to an anchor, then settle there. */
  const travel = useCallback(async (to: Anchor, step: { wait: (ms: number) => Promise<void>; ok: () => boolean }) => {
    const target = anchorPoint(to);
    if (!target) return false;
    const from = { ...pos.current };
    const dx = target.x - from.x, dy = target.y - from.y;
    const dist = Math.hypot(dx, dy);
    anchor.current = null;
    if (!animate || dist < 4) { place(target.x, target.y); anchor.current = to; return true; }
    setFacing(dx < 0 ? -1 : 1);
    const leap = Math.abs(dy) > 24;
    const speed = id === "orange" ? 150 : id === "white" ? 260 : 220;
    const ms = leap ? Math.min(900, 380 + dist * 0.6) : Math.max(300, (dist / speed) * 1000);
    if (leap) { patch({ pose: "stretch", ears: "forward", eyes: "wide", tail: "up" }); await step.wait(260); }
    patch({ pose: "walk", ears: "forward", eyes: "open", tail: "idle", turn: null, look: 0, mouth: "normal" });
    setWalking(!leap);
    moving.current = true;
    const top = Math.min(from.y, target.y) - (leap ? Math.min(140, 50 + Math.abs(dx) * 0.15) : 0);
    const t0 = performance.now();
    await new Promise<void>((res, rej) => {
      const frame = (now: number) => {
        if (!step.ok()) { moving.current = false; return rej(CANCEL); }
        const k = Math.min(1, (now - t0) / ms);
        const live = anchorPoint(to) ?? target; // follow the target if the page scrolls mid-flight
        const x = from.x + (live.x - from.x) * k;
        let y = from.y + (live.y - from.y) * k;
        if (leap) {
          // A parabola through the start, the apex and the landing.
          const a = from.y, c = live.y, h = top;
          y = (1 - k) * (1 - k) * a + 2 * (1 - k) * k * (2 * h - (a + c) / 2) + k * k * c;
        }
        place(x, y);
        if (k < 1) requestAnimationFrame(frame); else res();
      };
      requestAnimationFrame(frame);
    });
    moving.current = false;
    setWalking(false);
    anchor.current = to;
    patch({ pose: "sit", hop: false });
    if (leap) { patch({ hop: true }); await step.wait(320); patch({ hop: false }); }
    return true;
  }, [animate, id, patch, place]);

  const say_ = useCallback((text: string, ms = 2600) => {
    setBubble(text);
    setAnnounce(text);
    setTimeout(() => setBubble((b) => (b === text ? null : b)), ms);
  }, []);

  const unsnuggle = useCallback(() => {
    snuggled.current?.classList.remove("cat-snuggle");
    snuggled.current = null;
  }, []);

  /** Choose somewhere interesting to sit. */
  const pickPerch = useCallback((): Anchor | null => {
    const root = document;
    const words = wordRanges(root).filter((r) => {
      const p = anchorPoint({ kind: "range", range: r });
      const host = r.startContainer.parentElement?.closest("[data-perch-text]") ?? null;
      return p && visible(p) && roomAbove(p, host);
    });
    const cards = [...root.querySelectorAll("[data-perch]")].filter((e) => { const p = anchorPoint({ kind: "el", el: e, fx: 0.5 }); return p && visible(p) && roomAbove(p, e); });
    const roll = Math.random();
    if (words.length && (roll < 0.55 || !cards.length)) return { kind: "range", range: words[Math.floor(Math.random() * words.length)] };
    if (cards.length) return { kind: "el", el: cards[Math.floor(Math.random() * cards.length)], fx: 0.55 + Math.random() * 0.4 };
    return quietSpot();
  }, []);

  const wander = useCallback(() => {
    unsnuggle();
    run(async (step) => {
      for (;;) {
        const perch = pickPerch();
        if (perch) await travel(perch, step);
        // Settle in: Marmalade lies down, the others sit and look about.
        const lazy = id === "orange";
        patch(lazy ? { pose: "lie", eyes: "half", ears: "droop" } : { pose: "sit", eyes: "open", ears: id === "white" ? "forward" : "neutral" });
        const stay = (lazy ? 14 : id === "white" ? 7 : 10) * 1000 * (0.7 + Math.random() * 0.6);
        const t0 = Date.now();
        while (Date.now() - t0 < stay) {
          await step.wait(1800 + Math.random() * 1800);
          const r = Math.random();
          const away = (Math.random() < 0.5 ? -1 : 1) as -1 | 1;
          if (r < 0.2) { patch({ eyes: "blink" }); await step.wait(160); patch({ eyes: lazy ? "half" : "open" }); }
          // Looks up at you working, holds it a moment, then looks politely away.
          else if (r < 0.4) {
            patch({ turn: 0, look: 0, ears: "forward", pupils: "round" }); await step.wait(1400 + Math.random() * 1000);
            patch({ eyes: "half" }); await step.wait(500); patch({ eyes: lazy ? "half" : "open" });
            patch({ turn: away * (Math.random() < 0.5 ? 1 : 0.5), look: away, pupils: "slit", ears: "neutral" }); await step.wait(1600);
            patch({ turn: null, look: 0 });
          }
          else if (r < 0.52) { patch({ turn: away * 0.5, look: away }); await step.wait(900 + Math.random() * 900); patch({ turn: null, look: 0 }); }
          else if (r < 0.6 && !lazy) { patch({ mouth: "lick", pawUp: true }); await step.wait(900); patch({ mouth: "normal", pawUp: false }); }
          else if (r < 0.66 && lazy) { patch({ mouth: "blep" }); await step.wait(2500); patch({ mouth: "normal" }); }
          else if (r < 0.74) { patch({ tail: "flick" }); await step.wait(700); patch({ tail: "idle" }); }
        }
        if (!animate) return;
      }
    });
  }, [animate, id, patch, pickPerch, run, travel, unsnuggle]);

  /** Help with the exercise on screen. */
  const help = useCallback(() => {
    const e = ex.current;
    if (!e.id) return;
    const exercise = EXERCISE_INDEX[e.id]?.exercise;
    run(async (step) => {
      const answers = !e.checkpoint && exercise && (exercise.kind === "mcq" || exercise.kind === "multi")
        ? [...document.querySelectorAll("[data-cat-answer]")].filter((el) => !(el.querySelector("input") as HTMLInputElement | null)?.checked)
        : [];
      if (answers.length) {
        const el = answers[0];
        await travel({ kind: "beside", el }, step);
        unsnuggle();
        el.classList.add("cat-snuggle");
        snuggled.current = el;
        // Counted as one more hint used, so the record stays honest.
        recordHint(e.id!, Math.min(exercise!.hints.length, (getState().exercises[e.id!]?.hintsUsed ?? 0) + 1));
        say_(`${name} snuggles up to an answer…`, 3400);
        playSound("purr", prefs.current, { pitch: cat.voice });
        // Rubs its head against the answer, purring.
        for (let i = 0; i < 4; i++) {
          patch({ tilt: 9, purr: true, eyes: "half", nod: i + 1 });
          await step.wait(420);
          patch({ tilt: -3 });
          await step.wait(420);
        }
        patch({ tilt: 0, purr: false, eyes: "open" });
        return;
      }
      const hint = document.querySelector("[data-cat-hint]") as HTMLButtonElement | null;
      if (hint) {
        await travel({ kind: "el", el: hint, fx: 0.5 }, step);
        say_(e.checkpoint ? "No answers in a checkpoint — but here's a hint." : "Stuck? Here's a hint.");
        patch({ pawTap: true, ears: "forward" });
        await step.wait(500);
        hint.click();
        playSound("paw", prefs.current);
        patch({ pawTap: false });
        return;
      }
      patch({ tilt: 12, ears: "forward", pupils: "round" });
      await step.wait(1500);
      patch({ tilt: 0, pupils: "slit" });
    });
  }, [cat.voice, name, patch, run, say_, travel, unsnuggle]);

  // Enter, then roam.
  useEffect(() => {
    place(-W, window.innerHeight * 0.85);
    const t = setTimeout(wander, 400);
    const tk = token;
    return () => { clearTimeout(t); tk.current++; };
  }, [wander, place]);

  // Keep the cat on its perch when the page scrolls, resizes or reflows.
  useEffect(() => {
    const sync = () => {
      if (moving.current || !anchor.current) return;
      const a = anchor.current;
      // Sitting on the open screen and the page changed under it: don't block a button.
      if (a.kind === "screen" && coverAt(a.fx, a.fy) > 0) { const q = quietSpot(); if (q.fx !== a.fx || q.fy !== a.fy) { anchor.current = null; wander(); return; } }
      const p = anchorPoint(a);
      if (p) place(p.x, p.y);
      else if (anchor.current.kind !== "beside") { anchor.current = null; wander(); } // its perch is gone: find another
    };
    window.addEventListener("scroll", sync, true);
    window.addEventListener("resize", sync);
    const iv = setInterval(sync, 300);
    return () => { window.removeEventListener("scroll", sync, true); window.removeEventListener("resize", sync); clearInterval(iv); };
  }, [place, wander]);

  // A new exercise: hop onto its words; start the hint clock.
  useEffect(() => {
    ex.current = { id: exerciseId, checkpoint, shownAt: Date.now(), wrong: 0, helped: 0 };
    unsnuggle();
    if (exerciseId) wander();
    if (!exerciseId) return;
    const iv = setInterval(() => {
      const e = ex.current;
      if (!e.id) return; // solved
      const stuck = Date.now() - e.shownAt;
      const due = e.wrong >= 2 ? HINT_AFTER_WRONG_MS : HINT_AFTER_MS;
      if (stuck > due * (e.helped + 1)) { e.helped++; help(); }
    }, 1000);
    return () => clearInterval(iv);
  }, [exerciseId, checkpoint, help, unsnuggle, wander]);

  // React to answers, each cat in its own way, with a line in its own voice.
  const runs = useRef({ correct: 0, wrong: 0 });
  useEffect(() => companionBus.on((ev) => {
    if (ev !== "correct" && ev !== "wrong") return;
    const moment = momentFor(ev, runs.current);
    if (moment && prefs.current.companion.talk) { const line = pickLine(id, moment); say_(line, 2800); speak(id, line, prefs.current); }
    if (ev === "correct") {
      ex.current.id = null; // solved: no more hints
      unsnuggle();
      run(async (step) => {
        if (id === "black") {
          // Ink doesn't bounce. A slow blink and a small nod say everything.
          patch({ tail: "up", ears: "forward", pupils: "slit", look: 0, lookY: 0 });
          playSound("trill", prefs.current, { pitch: cat.voice });
          await step.wait(300);
          patch({ eyes: "half" }); await step.wait(400);
          patch({ eyes: "closed", nod: Date.now() }); await step.wait(800);
          patch({ eyes: "open" }); await step.wait(600);
        } else if (id === "orange") {
          // Marmalade purrs and leans into it; a long run of right answers earns an actual hop.
          patch({ purr: true, eyes: "half", tilt: 6, tail: "up", ears: "neutral" });
          playSound("purr", prefs.current, { pitch: cat.voice });
          if (moment === "streak") { patch({ hop: true }); await step.wait(600); patch({ hop: false }); }
          await step.wait(1400);
          patch({ purr: false, tilt: 0, eyes: cat.restingEyes });
        } else {
          // Quill can't keep still: two quick hops, eyes wide.
          patch({ ears: "forward", pupils: "round", tail: "up" });
          playSound("trill", prefs.current, { pitch: cat.voice });
          for (let i = 0; i < 2; i++) {
            patch({ hop: true }); await step.wait(380);
            patch({ hop: false }); await step.wait(140);
          }
          patch({ pupils: "slit" });
          await step.wait(500);
        }
        patch({ tail: "idle" });
      });
    } else {
      ex.current.wrong++;
      ex.current.shownAt = Date.now();
      run(async (step) => {
        if (id === "orange") {
          // Marmalade's ears droop and it yawns, unbothered.
          patch({ ears: "droop", eyes: "half", tail: "idle" });
          await step.wait(600);
          patch({ mouth: "yawn", eyes: "closed" }); await step.wait(1200);
          patch({ mouth: "normal", eyes: cat.restingEyes, ears: cat.restingEars });
          await step.wait(900);
        } else if (id === "white") {
          // Quill tilts its head at the puzzle, ears up: interesting, not upsetting.
          patch({ tilt: -10, ears: "forward", pupils: "round", tail: "flick" });
          await step.wait(1200);
          patch({ tilt: 8 }); await step.wait(700);
          patch({ tilt: 0, pupils: "slit", tail: "idle" });
          await step.wait(600);
        } else {
          // Ink: an ear flicks back, it looks away, then washes as if nothing happened.
          patch({ ears: "back", look: 1, turn: 1, tail: "flick" });
          await step.wait(800);
          patch({ look: 0, turn: null, groom: true, ears: "neutral" });
          await step.wait(1300);
          patch({ groom: false, tail: "idle" });
          await step.wait(800);
        }
        wander();
      });
    }
  }), [cat.voice, cat.restingEars, cat.restingEyes, id, patch, run, say_, unsnuggle, wander]);

  // The cat repeats its new name back to you.
  // Debounced, so typing a name doesn't make the cat chatter on every key.
  useEffect(() => { if (say) { const t = setTimeout(() => say_(say), 700); return () => clearTimeout(t); } }, [say, say_]);

  useEffect(() => () => unsnuggle(), [unsnuggle]);

  const pet = () => {
    unlockAudio();
    run(async (step) => {
      patch({ purr: true, eyes: "half", tilt: 6, nod: Date.now() });
      playSound(Math.random() < 0.5 ? "trill" : "purr", prefs.current, { pitch: cat.voice });
      await step.wait(1500);
      patch({ purr: false, tilt: 0, eyes: "open" });
      await step.wait(1200);
      wander();
    });
  };

  if (!s.prefs.companion.visible) return null;
  return (
    <div data-roaming-cat className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden={false}>
      <p className="sr-only" aria-live="polite">{announce}</p>
      <button ref={box} type="button" onClick={pet} aria-label={`${name}, your companion. Tap to pet.`}
        className="roam-cat pointer-events-auto absolute left-0 top-0 rounded-full" style={{ width: W, height: H }}>
        {bubble && <span ref={bubbleRef} className="roam-bubble pop-in">{bubble}</span>}
        <span className="block" style={{ transform: facing < 0 ? "scaleX(-1)" : undefined }}>
          <CatSvg cat={cat} view={view} walking={walking} size={W} label={name} />
        </span>
      </button>
    </div>
  );
}
