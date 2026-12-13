"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { companionBus, type CompanionEvent } from "@/lib/events";
import { playSound, unlockAudio } from "@/lib/sound";
import type { Prefs } from "@/lib/state-types";
import { DEFAULT_VIEW, useHatDay, type CatView, type Pose } from "./CatSvg";
import type { CatDef } from "./cats";
import { PERSONALITIES, pick, type Actor } from "./personalities";
import { pointInDrawing, touchZone, type TouchZone } from "./touch";

const SESSION_START = typeof window !== "undefined" ? Date.now() : 0;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const CANCEL = Symbol("cancelled");

/** Allowed pose transitions: a sleeping cat never jumps straight to standing. */
const ROUTES: Record<Pose, Partial<Record<Pose, Pose[]>>> = {
  sit: { lie: ["lie"], curl: ["lie", "curl"], stretch: ["stretch"], walk: ["walk"], sprawl: ["lie", "sprawl"], crouch: ["crouch"] },
  lie: { sit: ["sit"], curl: ["curl"], stretch: ["sit", "stretch"], walk: ["sit", "walk"], sprawl: ["sprawl"], crouch: ["sit", "crouch"] },
  curl: { lie: ["lie"], sit: ["lie", "sit"], stretch: ["lie", "sit", "stretch"], walk: ["lie", "sit", "walk"], sprawl: ["lie", "sprawl"], crouch: ["lie", "sit", "crouch"] },
  stretch: { sit: ["sit"], lie: ["sit", "lie"], curl: ["sit", "lie", "curl"], walk: ["sit", "walk"], sprawl: ["sit", "lie", "sprawl"], crouch: ["sit", "crouch"] },
  walk: { sit: ["sit"], lie: ["sit", "lie"], curl: ["sit", "lie", "curl"], stretch: ["sit", "stretch"], sprawl: ["sit", "lie", "sprawl"], crouch: ["crouch"] },
  sprawl: { lie: ["lie"], sit: ["lie", "sit"], curl: ["lie", "curl"], stretch: ["lie", "sit", "stretch"], walk: ["lie", "sit", "walk"], crouch: ["lie", "sit", "crouch"] },
  crouch: { sit: ["sit"], lie: ["sit", "lie"], curl: ["sit", "lie", "curl"], stretch: ["sit", "stretch"], walk: ["walk"], sprawl: ["sit", "lie", "sprawl"] },
};

/** Fields that belong to one activity and are cleared when the cat changes pose. */
const TRANSIENT: Partial<CatView> = { pawUp: false, pawTap: false, groom: false, knead: false, wiggle: false, tilt: 0, look: 0, lookY: 0, tail: "idle", turn: null, peer: false, shy: false, rock: false, melt: false, trot: false, chase: false, prop: null };

export function restingView(cat: CatDef, pose: Pose = cat.homePose): CatView {
  return { ...DEFAULT_VIEW, pose, eyes: pose === "curl" ? "closed" : cat.restingEyes, ears: cat.restingEars };
}

export type BehaviorState = {
  view: CatView;
  x: number;
  facing: 1 | -1;
  walking: boolean;
  walkMs: number;
  sleeping: boolean;
  interact: (zone?: TouchZone) => void;
  /** Pointer and keyboard handlers for the element wrapping the cat: tap the head, body or tail, or press and hold to stroke. */
  touch: {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerLeave: () => void;
    onPointerCancel: () => void;
    onClick: (e: React.MouseEvent<HTMLElement>) => void;
    onContextMenu: (e: React.MouseEvent) => void;
    /** Lets the cat know where it is on screen, so it can look toward your pointer. */
    ref: (el: HTMLElement | null) => void;
  };
  /** True while the cat is being stroked. */
  stroking: boolean;
  /** How fast the legs are going (1 = an ordinary walk). */
  gait: number;
  /** Start a behaviour now, cancelling whatever the cat was doing. */
  run: (fn: (a: Actor) => Promise<void>) => void;
};

/** While a toy is out, the cat keeps coming back to it instead of its usual idle life. */
export type PlayDriver = { script(): ((a: Actor) => Promise<void>) | null };

export function useCatBehavior(opts: { cat: CatDef; animate: boolean; wander: boolean; stageWidth: number; prefs: Prefs; react?: boolean; initial?: Pose; focus?: boolean; play?: PlayDriver; /** Narrowest stage (px of travel) the cat will walk on. */ walkMin?: number; /** Told about each tap or stroke, and whether the cat was asleep. */ onTouch?: (zone: TouchZone | "stroke", wasAsleep: boolean) => void }): BehaviorState {
  const { cat, animate, wander, stageWidth, prefs, react = true, focus = false, walkMin = 260 } = opts;
  const initial = opts.initial ?? (focus ? cat.focusPose : cat.homePose);
  const persona = PERSONALITIES[cat.id];
  const [view, setView] = useState<CatView>(() => restingView(cat, initial));
  const [x, setX] = useState(0.5);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [walking, setWalking] = useState(false);
  const [walkMs, setWalkMs] = useState(0);
  const [gait, setGait] = useState(1);
  // On her birthday every cat is in a purring mood.
  const party = useHatDay();
  const partyRef = useRef(party);
  useEffect(() => { partyRef.current = party; }, [party]);
  const playRef = useRef<PlayDriver | undefined>(opts.play);
  const onTouchRef = useRef(opts.onTouch);
  useEffect(() => { onTouchRef.current = opts.onTouch; });
  /** Asleep right now (curled or sprawled with eyes shut). */
  const asleep = () => viewRef.current.eyes === "closed" && (viewRef.current.pose === "curl" || viewRef.current.pose === "sprawl");
  const playOpt = opts.play;
  useEffect(() => { playRef.current = playOpt; }, [playOpt]);

  const viewRef = useRef(view);
  const xRef = useRef(x);
  const prefsRef = useRef(prefs);
  const envRef = useRef({ wander, stageWidth, walkMin });
  useEffect(() => { viewRef.current = view; }, [view]);
  useEffect(() => { xRef.current = x; }, [x]);
  useEffect(() => { prefsRef.current = prefs; envRef.current = { wander, stageWidth, walkMin }; }, [prefs, wander, stageWidth, walkMin]);

  const runId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  const pokes = useRef<number[]>([]);
  const twitchN = useRef(0);
  const holding = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [stroking, setStroking] = useState(false);
  const el = useRef<HTMLElement | null>(null);
  const facingRef = useRef<1 | -1>(1);
  useEffect(() => { facingRef.current = facing; }, [facing]);
  const lastPointer = useRef<{ x: number; y: number; at: number } | null>(null);
  useEffect(() => {
    if (!animate) return;
    const move = (e: PointerEvent) => { lastPointer.current = { x: e.clientX, y: e.clientY, at: Date.now() }; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerdown", move); };
  }, [animate]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  }, []);

  // Keep the latest view in the ref synchronously too, so scripts read what they just set.
  const patch = useCallback((p: Partial<CatView>) => {
    setView((v) => { const n = { ...v, ...p }; viewRef.current = n; return n; });
  }, []);

  const scheduleRef = useRef<() => void>(() => {});

  const runSeq = useCallback((fn: (a: Actor) => Promise<void>) => {
    const token = ++runId.current;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    const ok = () => alive.current && token === runId.current;
    const guard = () => { if (!ok()) throw CANCEL; };
    const before = viewRef.current;
    // A new activity starts clean: nothing left over from an interrupted one.
    patch({ effect: null, hop: false, purr: false, pawTap: false, pawUp: false, groom: false, knead: false, wiggle: false, tail: "idle", lookY: 0, look: 0, tilt: 0, pupils: "slit", turn: null, peer: false, shy: false, blush: false, shadow: false, rock: false, melt: false, trot: false, chase: false, prop: null, stuffed: false });
    const pace = cat.id === "orange" ? 1.3 : cat.id === "white" ? 0.85 : 1;

    const a: Actor = {
      before,
      set: (p) => { guard(); patch(p); },
      wait: (ms) => new Promise((res, rej) => later(() => (ok() ? res() : rej(CANCEL)), ms)),
      snap: (pose) => { guard(); patch({ ...TRANSIENT, pose }); },
      goTo: async (target) => {
        guard();
        const from = viewRef.current.pose;
        if (from === target) return;
        for (const step of ROUTES[from][target] ?? [target]) {
          guard();
          const eyes = step === "curl" ? "closed" : viewRef.current.eyes === "closed" ? "half" : viewRef.current.eyes;
          patch({ ...TRANSIENT, pose: step, eyes, mouth: "normal" });
          await a.wait(620 * pace);
        }
      },
      sound: (k) => { if (ok()) playSound(k, prefsRef.current, { pitch: cat.voice }); },
      view: () => viewRef.current,
      x: () => xRef.current,
      facing: () => facingRef.current,
      face: (dir) => { guard(); facingRef.current = dir; setFacing(dir); },
      canWalk: envRef.current.wander && envRef.current.stageWidth >= envRef.current.walkMin,
      walk: async (to, o) => {
        const env = envRef.current;
        if (!env.wander || env.stageWidth < env.walkMin) return false;
        const speed = Math.max(0.5, o?.speed ?? 1);
        if (speed > 1) { if (viewRef.current.pose !== "walk") a.snap("walk"); }
        else { await a.goTo("sit"); await a.goTo("walk"); }
        const from = xRef.current;
        let target = to ?? rand(0.08, 0.92);
        if (to === undefined && Math.abs(target - from) < 0.25) target = from > 0.5 ? rand(0.08, 0.35) : rand(0.65, 0.92);
        const dest = o?.stopAt !== undefined ? from + (target - from) * o.stopAt : target;
        const ms = Math.max(speed > 1 ? 220 : 600, (Math.abs(dest - from) * env.stageWidth / (cat.walkSpeed * speed)) * 1000);
        const started = Date.now();
        if (Math.abs(dest - from) > 0.002) setFacing(dest > from ? 1 : -1);
        setGait(speed);
        setWalkMs(ms);
        setWalking(true);
        setX(dest); xRef.current = dest;
        try {
          await a.wait(ms);
        } catch (e) {
          // Interrupted mid-stride: stop where the cat actually is.
          const f = Math.min(1, (Date.now() - started) / ms);
          const here = from + (dest - from) * f;
          setWalkMs(0); setX(here); xRef.current = here;
          throw e;
        } finally {
          setWalking(false);
          setGait(1);
        }
        if (o?.stopAt === undefined) await a.goTo("sit");
        return true;
      },
      minutes: () => (Date.now() - SESSION_START) / 60000,
      twitch: (side) => { if (ok()) patch({ earTwitch: { side: side ?? (Math.random() < 0.5 ? "l" : "r"), n: ++twitchN.current } }); },
      rand,
      chance: (p) => Math.random() < p,
      pokes: () => pokes.current.length,
      held: () => holding.current,
      pointer: () => {
        const p = lastPointer.current, box = el.current?.getBoundingClientRect();
        if (!p || !box || !box.width || Date.now() - p.at > 4000) return null;
        // The head is in the upper middle of the drawing.
        const hx = box.left + box.width * 0.56, hy = box.top + box.height * 0.35;
        const reach = Math.max(160, box.width * 1.4);
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));
        return { dx: clamp(((p.x - hx) / reach) * facingRef.current), dy: clamp((p.y - hy) / reach), near: Math.hypot(p.x - hx, p.y - hy) < box.width * 0.7 };
      },
    };

    fn(a)
      .catch((e) => { if (e !== CANCEL) console.error(e); })
      .finally(() => { if (ok()) scheduleRef.current(); });
  }, [cat, later, patch]);

  const scheduleIdle = useCallback(() => {
    if (!alive.current || !animate) return;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    const playing = playRef.current?.script();
    idleTimer.current = setTimeout(() => {
      runSeq(async (a) => {
        // A toy that's out wins over the usual idle life.
        const toy = playRef.current?.script();
        if (toy) { await toy(a); return; }
        if (partyRef.current && !focus && Math.random() < 0.4) {
          // Birthday purr: sits up tall, tail high, eyes half shut.
          await a.goTo("sit");
          a.set({ purr: true, eyes: "half", tail: "up", ears: "forward", turn: 0 });
          a.sound("purr");
          await a.wait(rand(2600, 4200));
          a.set({ purr: false, eyes: "open", tail: "idle" });
          return;
        }
        const script = pick(persona.idle(a));
        if (script) await script(a);
        else await a.wait(2000);
      });
    }, playing ? 250 : rand(cat.idleGap[0], cat.idleGap[1]));
  }, [animate, cat.idleGap, persona, runSeq, playRef, focus]);
  useEffect(() => { scheduleRef.current = scheduleIdle; }, [scheduleIdle]);

  /* ---------------- Ambient: blinking and ear twitches, independent of behaviours ---------------- */
  useEffect(() => {
    if (!animate) return;
    let id: ReturnType<typeof setTimeout>;
    const blinkOnce = (after: () => void) => {
      const prev = viewRef.current.eyes;
      if (prev !== "open" && prev !== "half") return after();
      patch({ eyes: "blink" });
      setTimeout(() => { setView((v) => (v.eyes === "blink" ? { ...v, eyes: prev } : v)); after(); }, cat.blink.ms);
    };
    const tick = () => {
      id = setTimeout(() => {
        blinkOnce(() => {
          if (Math.random() < cat.blink.double) setTimeout(() => blinkOnce(() => {}), 160);
        });
        tick();
      }, rand(cat.blink.every[0], cat.blink.every[1]));
    };
    tick();
    return () => clearTimeout(id);
  }, [animate, cat.blink, patch]);

  useEffect(() => {
    if (!animate || !cat.earTwitch) return;
    const range = cat.earTwitch;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      id = setTimeout(() => {
        const v = viewRef.current;
        if (v.eyes !== "closed" && v.pose !== "curl") patch({ earTwitch: { side: Math.random() < 0.5 ? "l" : "r", n: ++twitchN.current } });
        tick();
      }, rand(range[0], range[1]));
    };
    tick();
    return () => clearTimeout(id);
  }, [animate, cat.earTwitch, patch]);

  /* ---------------- Lifecycle and focus mode ---------------- */
  const wasFocus = useRef(focus);
  useEffect(() => {
    alive.current = true;
    const ts = timers.current;
    const run = runId; // a counter that cancels running sequences, not a DOM ref
    if (animate) {
      if (focus) runSeq(persona.focus);
      else if (wasFocus.current) runSeq(async (a) => { a.set({ eyes: "half" }); await a.wait(500); await a.goTo(cat.homePose); a.set({ eyes: cat.restingEyes }); });
      else scheduleIdle();
    }
    wasFocus.current = focus;
    return () => {
      alive.current = false;
      run.current++;
      if (idleTimer.current) clearTimeout(idleTimer.current);
      ts.forEach(clearTimeout);
      ts.clear();
    };
  }, [animate, focus, cat.homePose, cat.restingEyes, persona, runSeq, scheduleIdle]);

  /* ---------------- Coming back to the tab: the cat notices you ---------------- */
  useEffect(() => {
    if (!animate || focus) return;
    let hiddenAt = 0;
    const onVis = () => {
      if (document.hidden) { hiddenAt = Date.now(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 15000) setTimeout(() => runSeq(persona.notice), 500);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [animate, focus, persona, runSeq]);

  /* ---------------- Reactions to learning events ---------------- */
  useEffect(() => {
    if (!react) return;
    return companionBus.on((e: CompanionEvent) => {
      if (!animate) return;
      if (e === "celebrate") {
        // Pure joy, whatever the cat's usual temperament: up on its feet, bouncing, tail high.
        runSeq(async (a) => {
          await a.goTo("sit");
          a.set({ ears: "forward", tail: "up", pupils: "round", eyes: "open", turn: 0 });
          a.sound("trill");
          for (let i = 0; i < 6; i++) {
            a.set({ hop: true, mouth: "open" });
            await a.wait(560);
            a.set({ hop: false, mouth: "normal" });
            await a.wait(140);
          }
          a.set({ purr: true, eyes: "half" });
          a.sound("purr");
          await a.wait(2400);
          a.set({ purr: false, eyes: "open", pupils: "slit", tail: "idle" });
        });
        return;
      }
      if (focus && e !== "mastery" && e !== "project-complete") return; // stays quiet while you focus
      runSeq(async (a) => {
        const script = persona.react(e, a);
        if (script) await script(a);
        // Without a reaction, carry on resting where it was.
        else { a.set({ eyes: a.before.eyes }); await a.wait(300); }
      });
    });
  }, [react, animate, focus, persona, runSeq]);

  /* ---------------- Direct interaction ---------------- */
  const interact = useCallback((zone: TouchZone = "body") => {
    unlockAudio();
    const now = Date.now();
    pokes.current = [...pokes.current.filter((t) => now - t < 8000), now];
    onTouchRef.current?.(zone, animate && asleep());
    if (!animate) { playSound(zone === "head" ? "purr" : "meow", prefsRef.current, { pitch: cat.voice }); return; }
    runSeq(async (a) => {
      const script = zone === "head" ? persona.pet(a) : zone === "tail" ? persona.tail(a) : persona.poke(a);
      await script(a);
    });
  }, [animate, cat.voice, persona, runSeq]);

  // Press and hold = stroking; a short press = a tap on whichever part was touched.
  const down = useRef<{ zone: TouchZone } | null>(null);
  const endHold = useCallback(() => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    holding.current = false;
    setStroking(false);
  }, []);
  const touch: BehaviorState["touch"] = {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      const svg = e.currentTarget.querySelector("svg");
      const p = svg ? pointInDrawing(svg, e.clientX, e.clientY) : null;
      const zone = p ? touchZone(cat, viewRef.current.pose, p.x, p.y) : "body";
      down.current = { zone };
      if (holdTimer.current) clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        holdTimer.current = null;
        down.current = null;
        holding.current = true;
        setStroking(true);
        onTouchRef.current?.("stroke", false);
        unlockAudio();
        if (!animate) { playSound("purr", prefsRef.current, { pitch: cat.voice }); return; }
        runSeq(persona.stroke);
      }, 450);
    },
    onPointerUp: () => {
      const d = down.current;
      down.current = null;
      if (d && holdTimer.current) interact(d.zone);
      endHold();
    },
    onPointerLeave: () => { down.current = null; endHold(); },
    onPointerCancel: () => { down.current = null; endHold(); },
    // Pointer taps are handled above; this is the keyboard (Enter / Space) path.
    onClick: (e) => { if (e.detail === 0) interact("body"); },
    onContextMenu: (e) => e.preventDefault(),
    ref: (node) => { el.current = node; },
  };

  // With animation off the cat holds its resting posture; no state change needed.
  const shown = animate ? view : restingView(cat, initial);
  const sleeping = shown.eyes === "closed" && (shown.pose === "curl" || shown.pose === "sprawl");
  return { view: shown, x, facing, walking: animate && walking, walkMs, sleeping, interact, touch, stroking, gait, run: runSeq };
}
