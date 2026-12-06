"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { companionBus, type CompanionEvent } from "@/lib/events";
import { playSound, unlockAudio, type SoundKind } from "@/lib/sound";
import type { Prefs } from "@/lib/state-types";
import { DEFAULT_VIEW, type CatView, type Pose } from "./CatSvg";
import type { Behavior, CatDef } from "./cats";

const SESSION_START = typeof window !== "undefined" ? Date.now() : 0;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Allowed pose transitions: a sleeping cat never jumps straight to standing. */
const ROUTES: Record<Pose, Partial<Record<Pose, Pose[]>>> = {
  sit: { lie: ["lie"], curl: ["lie", "curl"], stretch: ["stretch"], walk: ["walk"] },
  lie: { sit: ["sit"], curl: ["curl"], stretch: ["sit", "stretch"], walk: ["sit", "walk"] },
  curl: { lie: ["lie"], sit: ["lie", "sit"], stretch: ["lie", "sit", "stretch"], walk: ["lie", "sit", "walk"] },
  stretch: { sit: ["sit"], lie: ["sit", "lie"], curl: ["sit", "lie", "curl"], walk: ["sit", "walk"] },
  walk: { sit: ["sit"], lie: ["sit", "lie"], curl: ["sit", "lie", "curl"], stretch: ["sit", "stretch"] },
};

type Helpers = {
  set: (p: Partial<CatView>) => void;
  wait: (ms: number) => Promise<boolean>;
  goTo: (pose: Pose) => Promise<boolean>;
  sound: (k: SoundKind) => void;
};

export type BehaviorState = {
  view: CatView;
  x: number;
  facing: 1 | -1;
  walking: boolean;
  walkMs: number;
  sleeping: boolean;
  interact: () => void;
};

export function useCatBehavior(opts: { cat: CatDef; animate: boolean; wander: boolean; stageWidth: number; prefs: Prefs; react?: boolean; initial?: Pose }): BehaviorState {
  const { cat, animate, wander, stageWidth, prefs, react = true, initial = "sit" } = opts;
  const [view, setView] = useState<CatView>({ ...DEFAULT_VIEW, pose: initial });
  const [x, setX] = useState(0.5);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [walking, setWalking] = useState(false);
  const [walkMs, setWalkMs] = useState(0);

  const viewRef = useRef(view);
  viewRef.current = view;
  const xRef = useRef(x);
  xRef.current = x;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const runId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);

  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
    return id;
  };

  const runSeq = useCallback((fn: (h: Helpers) => Promise<void>) => {
    const token = ++runId.current;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    const ok = () => alive.current && token === runId.current;
    const h: Helpers = {
      set: (p) => { if (ok()) setView((v) => ({ ...v, ...p })); },
      wait: (ms) => new Promise((res) => later(() => res(ok()), ms)),
      goTo: async (target) => {
        const from = viewRef.current.pose;
        if (from === target) return ok();
        for (const step of ROUTES[from][target] ?? [target]) {
          if (!ok()) return false;
          setView((v) => ({ ...v, pose: step, eyes: step === "curl" ? "closed" : v.eyes === "closed" ? "half" : v.eyes, mouth: "normal", pawUp: false, tilt: 0 }));
          if (!(await h.wait(620))) return false;
        }
        return ok();
      },
      sound: (k) => playSound(k, prefsRef.current, { pitch: cat.voice }),
    };
    void fn(h).finally(() => { if (ok()) scheduleIdle(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat.voice]);

  /* ---------------- Behaviours ---------------- */

  const behaviors: Record<Behavior, (h: Helpers) => Promise<void>> = {
    sitStill: async (h) => { await h.wait(rand(1500, 3000)); },
    look: async (h) => {
      h.set({ look: -1 }); if (!(await h.wait(rand(900, 1500)))) return;
      h.set({ look: 1 }); if (!(await h.wait(rand(900, 1500)))) return;
      h.set({ look: 0 });
    },
    tailFlick: async (h) => { h.set({ tailFlick: true }); if (!(await h.wait(1900))) return; h.set({ tailFlick: false }); },
    stretch: async (h) => {
      if (!(await h.goTo("sit"))) return;
      if (!(await h.goTo("stretch"))) return;
      h.set({ eyes: "half" });
      if (!(await h.wait(rand(1800, 2600)))) return;
      h.set({ eyes: "open" });
      await h.goTo("sit");
    },
    yawn: async (h) => {
      h.set({ mouth: "yawn", eyes: "closed", tilt: -6 });
      if (!(await h.wait(1300))) return;
      h.set({ mouth: "normal", eyes: "half", tilt: 0 });
      if (!(await h.wait(700))) return;
      h.set({ eyes: "open" });
    },
    lickPaw: async (h) => {
      if (!(await h.goTo("sit"))) return;
      for (let i = 0; i < 2; i++) {
        h.set({ pawUp: true, mouth: "lick", eyes: "half" }); if (!(await h.wait(900))) return;
        h.set({ mouth: "normal" }); if (!(await h.wait(400))) return;
      }
      h.set({ pawUp: false, eyes: "open", mouth: "normal" });
    },
    adjustGlasses: async (h) => {
      if (!(await h.goTo("sit"))) return;
      h.set({ pawUp: true }); if (!(await h.wait(450))) return;
      h.set({ glassesUp: true }); if (!(await h.wait(350))) return;
      h.set({ glassesUp: false }); if (!(await h.wait(300))) return;
      h.set({ pawUp: false });
    },
    inspect: async (h) => {
      h.set({ tilt: 12, look: 1, effect: "question" }); if (!(await h.wait(1600))) return;
      h.set({ tilt: -6, look: -1 }); if (!(await h.wait(1100))) return;
      h.set({ tilt: 0, look: 0, effect: null });
    },
    lie: async (h) => {
      if (!(await h.goTo("lie"))) return;
      await h.wait(rand(6000, 12000));
    },
    sleep: async (h) => {
      if (!(await h.goTo("curl"))) return;
      h.set({ eyes: "closed" });
      const rounds = Math.round(rand(5, 10));
      for (let i = 0; i < rounds; i++) {
        if (!(await h.wait(rand(5000, 7000)))) return;
        if (i % 2 === 1) h.sound("snore");
      }
      await wake(h);
    },
    walk: async (h) => {
      if (!wander || stageWidth < 260) { await behaviors.look(h); return; }
      if (!(await h.goTo("sit"))) return;
      if (!(await h.goTo("walk"))) return;
      let target = rand(0.08, 0.92);
      if (Math.abs(target - xRef.current) < 0.25) target = xRef.current > 0.5 ? rand(0.08, 0.35) : rand(0.65, 0.92);
      const dist = Math.abs(target - xRef.current) * stageWidth;
      const ms = Math.max(800, (dist / 46) * 1000);
      setFacing(target > xRef.current ? 1 : -1);
      setWalkMs(ms);
      setWalking(true);
      setX(target);
      const done = await h.wait(ms);
      setWalking(false);
      if (!done) return;
      await h.goTo("sit");
    },
  };

  async function wake(h: Helpers) {
    h.set({ eyes: "half" });
    if (!(await h.wait(700))) return false;
    if (!(await h.goTo("lie"))) return false;
    h.set({ eyes: "open" });
    if (!(await h.wait(500))) return false;
    if (!(await h.goTo("sit"))) return false;
    h.set({ mouth: "yawn", eyes: "closed" });
    if (!(await h.wait(900))) return false;
    h.set({ mouth: "normal", eyes: "open" });
    return true;
  }

  function pickBehavior(): Behavior {
    const pose = viewRef.current.pose;
    const minutes = (Date.now() - SESSION_START) / 60000;
    const sleepy = minutes > 25 ? 3 : 1;
    let pool: Partial<Record<Behavior, number>>;
    if (pose === "lie") pool = { look: 2, tailFlick: 1, sleep: 2 * sleepy, sitStill: 1, yawn: 1, stretch: 1 };
    else pool = { ...cat.weights, sleep: (cat.weights.sleep ?? 1) * sleepy, yawn: (cat.weights.yawn ?? 1) * (minutes > 25 ? 2 : 1) };
    if (!wander || stageWidth < 260) delete pool.walk;
    const entries = Object.entries(pool).filter(([, w]) => (w ?? 0) > 0) as [Behavior, number][];
    const total = entries.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * total;
    for (const [b, w] of entries) { r -= w; if (r <= 0) return b; }
    return "sitStill";
  }

  function scheduleIdle() {
    if (!alive.current || !animate) return;
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      const b = pickBehavior();
      runSeq(behaviors[b]);
    }, rand(2500, 6500));
  }

  /* ---------------- Blinking (independent of behaviours) ---------------- */
  useEffect(() => {
    if (!animate) return;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      id = setTimeout(() => {
        if (viewRef.current.eyes === "open") {
          setView((v) => (v.eyes === "open" ? { ...v, eyes: "blink" } : v));
          setTimeout(() => setView((v) => (v.eyes === "blink" ? { ...v, eyes: "open" } : v)), 140);
        }
        tick();
      }, rand(2400, 6000));
    };
    tick();
    return () => clearTimeout(id);
  }, [animate]);

  /* ---------------- Lifecycle ---------------- */
  useEffect(() => {
    alive.current = true;
    const ts = timers.current;
    if (animate) scheduleIdle();
    return () => {
      alive.current = false;
      runId.current++;
      if (idleTimer.current) clearTimeout(idleTimer.current);
      ts.forEach(clearTimeout);
      ts.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate, cat.id]);

  /* ---------------- Reactions to learning events ---------------- */
  const reactTo = useCallback((e: CompanionEvent) => {
    if (!animate) {
      if (e === "mastery" || e === "project-complete" || e === "achievement") playSound("success", prefsRef.current);
      return;
    }
    if (e === "wrong") {
      if (cat.id === "white") runSeq(async (h) => { h.set({ tilt: 10 }); if (await h.wait(900)) h.set({ tilt: 0 }); });
      return;
    }
    if (e === "focus") { runSeq(behaviors.sleep); return; }
    const big = e === "mastery" || e === "project-complete" || e === "achievement" || e === "lesson-complete";
    runSeq(async (h) => {
      if (viewRef.current.pose === "curl" || viewRef.current.pose === "lie") { if (!(await h.goTo("sit"))) return; }
      else if (viewRef.current.pose !== "sit") { if (!(await h.goTo("sit"))) return; }
      h.set({ eyes: "happy", hop: true, effect: big ? "hearts" : "sparkle", mouth: e === "greet" ? "open" : "normal" });
      if (big) h.sound("success");
      if (e === "correct" || e === "greet" || big) h.sound("meow");
      if (!(await h.wait(big ? 1300 : 1100))) return;
      h.set({ hop: false, eyes: "open", mouth: "normal" });
      if (!(await h.wait(500))) return;
      h.set({ effect: null });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate, cat.id, runSeq]);

  useEffect(() => {
    if (!react) return;
    return companionBus.on(reactTo);
  }, [react, reactTo]);

  /* ---------------- Direct interaction ---------------- */
  const interact = useCallback(() => {
    unlockAudio();
    const p = prefsRef.current;
    if (!animate) { playSound("meow", p, { pitch: cat.voice }); return; }
    const pose = viewRef.current.pose;
    if (pose === "curl") { runSeq(async (h) => { await wake(h); }); return; }
    const special: Behavior = cat.id === "black" ? "adjustGlasses" : cat.id === "orange" ? "lickPaw" : "inspect";
    const options = [
      async (h: Helpers) => { h.set({ purr: true, eyes: "half" }); h.sound("purr"); if (!(await h.wait(1500))) return; h.set({ purr: false, eyes: "open" }); },
      async (h: Helpers) => { h.set({ mouth: "open", effect: "note" }); h.sound("meow"); if (!(await h.wait(700))) return; h.set({ mouth: "normal" }); if (await h.wait(700)) h.set({ effect: null }); },
      async (h: Helpers) => { h.set({ look: 0, eyes: "happy", hop: true }); h.sound("paw"); if (!(await h.wait(1100))) return; h.set({ eyes: "open", hop: false }); },
      behaviors[special],
      behaviors.stretch,
    ];
    runSeq(options[Math.floor(Math.random() * options.length)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate, cat.id, cat.voice, runSeq]);

  // With animation off the cat simply sits calmly; no state change needed.
  const shown = animate ? view : { ...DEFAULT_VIEW, pose: initial === "curl" ? "curl" as const : "sit" as const, eyes: initial === "curl" ? "closed" as const : DEFAULT_VIEW.eyes };
  return { view: shown, x, facing, walking: animate && walking, walkMs, sleeping: shown.pose === "curl" && shown.eyes === "closed", interact };
}
