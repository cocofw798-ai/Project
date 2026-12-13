"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CatSvg } from "@/components/companion/CatSvg";
import { CAT_BY_ID, catName } from "@/components/companion/cats";
import { useAnimationAllowed } from "@/components/companion/Companion";
import { blinkBack, call, emptyToys, peekaboo, settle, toyScript, toyWantsCat, type PlayCtx, type ToyState } from "@/components/companion/play";
import type { Actor } from "@/components/companion/personalities";
import { useCatBehavior, type PlayDriver } from "@/components/companion/useCatBehavior";
import { BoxBackArt, BoxFrontArt, CocoaArt, FeatherArt, LaserDotArt, MouseArt, ToyIcon, TreatArt, YarnArt } from "@/components/play/ToyArt";
import { Button, Card, PageHeader, ProgressBar, cx } from "@/components/ui";
import { eatTreat, openPresent, recordPlay } from "@/lib/actions";
import { playSound, unlockAudio } from "@/lib/sound";
import { useAppState } from "@/lib/store";
import { CAKE_TOY, TOYS, TOY_BY_ID, isItem, nextToy, stopsFinished, treatsLeft, type ToyId } from "@/lib/toys";
import { ITEM_SIZE, ItemArt } from "@/components/play/ItemArt";
import { Confetti } from "@/components/birthday/Birthday";
import { Cake, CakeSlice, PresentArt } from "@/components/birthday/CakeArt";
import { useBirthday } from "@/components/birthday/useBirthday";
import { useFestive } from "@/components/festive/useFestive";
import { Tree, WindowSnow } from "@/components/festive/Tree";

/** Pixels from the bottom of the room to the floor line where paws and toys rest. */
const FLOOR = 20;
const FEATHER = 30; // feather width; it is 1.5× as tall
const BALL = 30;
const TREAT = 22;
const SLICE = 30;
const PRESENT = 76;
const MOUSE = 34;
const MUG = 40;
const DOT = 22;
/** Catnip works again a few minutes after it wore off (kept for the visit). */
const NIP_REST_MS = 3 * 60_000;
let nipAt = 0;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

type Shown = {
  treats: number[]; box: { x: number; placed: boolean; catIn: boolean }; mouse: boolean; cocoa: { x: number; placed: boolean; level: number; pour: number };
  item: { placed: boolean; level: number; tipped: boolean; bump: number; drop: number };
};
let pours = 0;
let drops = 0;
const snapshot = (t: ToyState): Shown => ({
  treats: t.treats.map((x) => x.id), box: { ...t.box }, mouse: t.mouse.placed, cocoa: { x: t.cocoa.x, placed: t.cocoa.placed, level: t.cocoa.level, pour: pours },
  item: { placed: t.item.placed, level: t.item.level, tipped: t.item.tipped, bump: t.item.bump, drop: drops },
});
/** Half the width of a floor item, to keep it inside the room. */
const itemHalf = (id: ToyId | null) => (isItem(id) ? ITEM_SIZE[id][0] / 2 : 20);

export default function PlayPage() {
  const s = useAppState();
  return <Playground key={s.companion.catId} />;
}

function Playground() {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const animate = useAnimationAllowed();
  const done = stopsFinished(s);
  const jar = treatsLeft(s, done);
  // Her birthday present: on her device only, from the birthday on.
  const { keepsakes } = useBirthday();
  const festive = useFestive();
  const presentWaiting = keepsakes && !s.birthday.presentOpenedAt;
  const hasCake = keepsakes && !!s.birthday.presentOpenedAt;
  const [unwrapping, setUnwrapping] = useState(false);
  const cakeEaten = useRef<number[]>([]);

  /* ---------------- Room size ---------------- */
  const roomRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  useEffect(() => {
    const el = roomRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const catW = W && W < 520 ? 124 : 168;
  const roomH = Math.round(catW * 0.85 + 170);
  const geo = useRef({ W: 0, catW: 124, roomH: 300 });
  useEffect(() => { geo.current = { W, catW, roomH }; }, [W, catW, roomH]);

  /* ---------------- Toys ---------------- */
  const toys = useRef<ToyState>(emptyToys());
  const [kind, setKind] = useState<ToyId | null>(null);
  const [shown, setShown] = useState<Shown>(() => snapshot(emptyToys()));
  const bump = useCallback(() => setShown(snapshot(toys.current)), []);
  const [note, setNote] = useState("");
  /** What the cat says in a speech bubble (Quill has opinions about chocolate). */
  const [bubble, setBubble] = useState<{ text: string; n: number } | null>(null);
  useEffect(() => {
    if (!bubble) return;
    const t = window.setTimeout(() => setBubble(null), 4200);
    return () => window.clearTimeout(t);
  }, [bubble]);
  const [sink, setSinkState] = useState(0);
  const [auto, setAuto] = useState(false);
  const autoRef = useRef(false);
  useEffect(() => { autoRef.current = auto; }, [auto]);
  const sRef = useRef(s);
  useEffect(() => { sRef.current = s; }, [s]);

  const ctx = useMemo<PlayCtx>(() => ({
    catId: cat.id,
    name,
    roomW: () => geo.current.W,
    catW: () => geo.current.catW,
    toy: () => toys.current,
    eat: (id) => {
      const t = toys.current;
      if (!t.treats.some((x) => x.id === id)) return false;
      t.treats = t.treats.filter((x) => x.id !== id);
      // Cake is a present: it never comes out of the treat jar.
      if (t.kind === "cake") cakeEaten.current.push(Date.now()); else eatTreat();
      bump();
      return true;
    },
    full: () => toys.current.kind === "cake"
      ? cakeEaten.current.filter((at) => Date.now() - at < 20 * 60_000).length >= 4
      : sRef.current.play.lastTreats.filter((at) => Date.now() - Date.parse(at) < 20 * 60_000).length >= 4,
    putTreatsBack: () => { toys.current.treats = []; bump(); },
    bat: (dir, strength) => {
      const b = toys.current.ball;
      b.vx = dir * strength;
      b.vy = rand(80, 240);
    },
    pinFeather: (ms) => {
      const f = toys.current.feather;
      f.caught = true; f.y = 0;
      setTimeout(() => { f.caught = false; }, ms);
    },
    sink: (px) => setSinkState(px),
    setInBox: (v) => { toys.current.box.catIn = v; bump(); },
    nipReady: () => Date.now() - nipAt > NIP_REST_MS,
    usedNip: () => { nipAt = Date.now(); },
    nudgeMouse: (dx) => { const m = toys.current.mouse; m.x = clamp(m.x + dx, MOUSE / 2, geo.current.W - MOUSE / 2); m.vy = 140; m.y = 0.6; },
    say: (text) => setNote(text),
    speak: (text) => setBubble((b) => ({ text, n: (b?.n ?? 0) + 1 })),
    sip: (amount) => { const m = toys.current.cocoa; m.level = Math.max(0, m.level - amount); bump(); },
    cocoaSeen: () => { toys.current.cocoa.seen = true; },
    nudgeCocoa: (dx) => { const m = toys.current.cocoa; m.x = clamp(m.x + dx, MUG, geo.current.W - MUG); bump(); },
    itemSeen: () => { toys.current.item.seen = true; },
    moveItem: (dx) => { const it = toys.current.item; const h = itemHalf(it.id); it.x = clamp(it.x + dx, h, geo.current.W - h); },
    rollItem: (vx) => { toys.current.item.vx = vx; },
    useItem: (amount) => { const it = toys.current.item; it.level = Math.max(0, it.level - amount); bump(); },
    tipItem: () => { toys.current.item.tipped = true; bump(); },
    jiggleItem: () => { toys.current.item.bump++; bump(); },
    removeItem: () => { const it = toys.current.item; it.placed = false; it.vx = 0; bump(); },
    blockItem: (px) => { toys.current.item.block = px; },
  }), [cat.id, name, bump]);

  // One script per toy while it's out, so it remembers (how tired, how bored, catnip done).
  const mousePointer = useSyncExternalStore(subscribeHover, () => matchMedia("(hover: hover) and (pointer: fine)").matches, () => false);
  const playing = useRef(false);
  const runTicket = useRef(0);
  const cache = useRef<{ kind: ToyId; fn: (a: Actor) => Promise<void> } | null>(null);
  const currentScript = useCallback(() => {
    const k = toys.current.kind;
    if (!k) return null;
    if (cache.current?.kind !== k) {
      const inner = toyScript(k, ctx);
      // Each run takes a ticket, so an older run that is cancelled late can't mark a newer one as finished.
      cache.current = { kind: k, fn: async (a) => {
        const ticket = ++runTicket.current;
        playing.current = true;
        try { await inner(a); } finally { if (runTicket.current === ticket) playing.current = false; }
      } };
    }
    return cache.current.fn;
  }, [ctx]);
  const driver = useMemo<PlayDriver>(() => ({ script: () => (toyWantsCat(toys.current) ? currentScript() : null) }), [currentScript]);

  const b = useCatBehavior({ cat, animate, wander: true, stageWidth: W - catW, prefs: s.prefs, play: driver, walkMin: 100, react: false });
  const runRef = useRef(b.run);
  useEffect(() => { runRef.current = b.run; }, [b.run]);
  /** Something changed with the toy: get the cat's attention if it isn't already playing. */
  const kick = useCallback(() => {
    const fn = currentScript();
    if (fn && !playing.current && toyWantsCat(toys.current)) runRef.current(fn);
  }, [currentScript]);

  const catLeft = Math.max(0, (W - catW) * b.x);

  /* ---------------- Choosing and putting away toys ---------------- */
  const putAway = useCallback(() => {
    toys.current = emptyToys();
    cache.current = null;
    setAuto(false);
    setKind(null);
    setNote("");
    setBubble(null);
    setSinkState(0);
    bump();
    if (animate) runRef.current(settle);
  }, [animate, bump, setAuto]);

  const choose = (id: ToyId) => {
    unlockAudio();
    if (kind === id) { putAway(); return; }
    const t = emptyToys();
    t.kind = id;
    const g = geo.current;
    const catCenter = catLeft + catW / 2;
    const farSide = catCenter < g.W / 2 ? g.W * 0.78 : g.W * 0.22;
    t.feather = { x: farSide, y: 90, caught: false };
    t.ball = { x: farSide, y: 0, vx: 0, vy: 0 };
    if (id === "box") t.box = { x: clamp(farSide, catW * 0.6, g.W - catW * 0.6), placed: true, catIn: false };
    if (id === "cocoa") { t.cocoa = { x: clamp(farSide, MUG, g.W - MUG), placed: true, level: 1, seen: false }; pours++; }
    if (isItem(id)) { t.item = freshItem(id, farSide, catCenter); drops++; }
    toys.current = t;
    cache.current = null;
    setSinkState(0);
    setAuto(false);
    setKind(id);
    setNote("");
    bump();
    recordPlay(id);
    if (!animate) { setNote(`Animations are off, so ${name} watches from where it is.`); return; }
    if (id === "box") playSound("paw", s.prefs);
    if (id === "cocoa" || isItem(id)) playSound(id === "vacuum" ? "hum" : "tap", s.prefs);
    // Whatever the cat was doing with the last toy stops now.
    const fn = currentScript();
    runTicket.current++;
    playing.current = false;
    runRef.current(fn && toyWantsCat(t) ? fn : settle);
  };

  /** The present: the lid comes off, the cake rises out, and it's hers to share with the cat. */
  const unwrap = () => {
    if (unwrapping) return;
    unlockAudio();
    playSound("unlock", s.prefs);
    setUnwrapping(true);
    window.setTimeout(() => {
      openPresent();
      setUnwrapping(false);
      choose("cake");
      playSound("trill", s.prefs);
      setNote(`A birthday cake! Chocolate, strawberry, vanilla and everything else (sorry I couldn't choose). Tap the floor to give ${name} a slice.`);
    }, animate ? 1900 : 0);
  };

  /* ---------------- Actions on the floor ---------------- */
  const onFloor = kind === "cake" ? 0 : shown.treats.length;
  const canDrop = jar - onFloor > 0;
  const treatId = useRef(0);
  const dropTreat = (x: number) => {
    if (kind !== "cake" && !canDrop) { setNote(`No treats left in the jar. You earn one for every stop on your trail and every focus session you finish.`); return; }
    toys.current.treats.push({ id: ++treatId.current, x: clamp(x, TREAT, geo.current.W - TREAT), y: 70, vy: 0 });
    playSound("tap", s.prefs);
    bump();
  };
  const placeBox = (x: number) => {
    const bx = toys.current.box;
    bx.x = clamp(x, catW * 0.6, geo.current.W - catW * 0.6);
    bx.placed = true;
    playSound("paw", s.prefs);
    bump();
    kick();
  };
  /** A fresh mug of hot chocolate, wherever you tapped. */
  const pourCocoa = (x: number) => {
    toys.current.cocoa = { x: clamp(x, MUG, geo.current.W - MUG), placed: true, level: 1, seen: false };
    pours++;
    playSound("tap", s.prefs);
    bump();
    kick();
  };
  /** A floor item, freshly put down (or a new one: a full glass, a whole fish) wherever you tapped. */
  const freshItem = (id: ToyId | null, x: number, catCenter: number) => {
    const h = itemHalf(id);
    const px = clamp(x, h, geo.current.W - h);
    return { id: isItem(id) ? id : null, x: px, placed: true, seen: false, level: 1, tipped: false, bump: 0, vx: id === "vacuum" ? (px < catCenter ? 70 : -70) : 0, block: null };
  };
  const placeItem = (x: number) => {
    toys.current.item = freshItem(kind, x, catLeft + catW / 2);
    drops++;
    playSound(kind === "vacuum" ? "hum" : "tap", s.prefs);
    bump();
    kick();
  };
  const tossMouse = (x: number) => {
    const m = toys.current.mouse;
    m.x = clamp(x, MOUSE / 2, geo.current.W - MOUSE / 2); m.y = 90; m.vy = 120; m.placed = true;
    playSound("whoosh", s.prefs);
    bump();
  };
  const rollBall = (x: number) => {
    const ball = toys.current.ball;
    ball.vx = clamp((x - ball.x) * 3, -900, 900); ball.vy = 260;
    playSound("whoosh", s.prefs);
    kick();
  };
  /** The same actions for a keyboard or a quick tap on the button: somewhere sensible on the floor. */
  const actAnywhere = () => {
    const g = geo.current;
    const catCenter = catLeft + catW / 2;
    const x = catCenter < g.W / 2 ? rand(g.W * 0.6, g.W * 0.9) : rand(g.W * 0.1, g.W * 0.4);
    if (kind === "treats" || kind === "cake") dropTreat(x);
    else if (kind === "box") placeBox(x);
    else if (kind === "mouse") tossMouse(x);
    else if (kind === "yarn") rollBall(x);
    else if (kind === "cocoa") pourCocoa(x);
    else if (isItem(kind)) placeItem(x);
  };

  const local = (e: React.PointerEvent) => {
    const r = roomRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, h: r.bottom - FLOOR - e.clientY };
  };

  // Ball dragging and flicking.
  const drag = useRef<{ x: number; h: number; t: number; vx: number; vy: number } | null>(null);
  const onRoomDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest(".cat-touch, [data-box-front]")) return;
    unlockAudio();
    const { x, h } = local(e);
    if (kind === "treats" || kind === "cake") dropTreat(x);
    else if (kind === "box") placeBox(x);
    else if (kind === "mouse") tossMouse(x);
    else if (kind === "cocoa") pourCocoa(x);
    else if (isItem(kind)) placeItem(x);
    else if (kind === "yarn") {
      const ball = toys.current.ball;
      if (Math.abs(x - ball.x) < BALL && h - ball.y < BALL * 1.4) {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x, h, t: performance.now(), vx: 0, vy: 0 };
      } else rollBall(x);
    }
  };
  const onRoomMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || kind !== "yarn") return;
    const { x, h } = local(e);
    const now = performance.now(), dt = Math.max(0.008, (now - d.t) / 1000);
    d.vx = d.vx * 0.5 + ((x - d.x) / dt) * 0.5; d.vy = d.vy * 0.5 + ((h - d.h) / dt) * 0.5;
    d.x = x; d.h = h; d.t = now;
    const ball = toys.current.ball;
    ball.x = clamp(x, BALL / 2, geo.current.W - BALL / 2); ball.y = clamp(h - BALL / 2, 0, geo.current.roomH - FLOOR - BALL); ball.vx = 0; ball.vy = 0;
  };
  const onRoomUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || kind !== "yarn") return;
    const ball = toys.current.ball;
    ball.vx = clamp(d.vx, -1400, 1400); ball.vy = clamp(d.vy, -200, 900);
    if (Math.abs(d.vx) > 200) playSound("whoosh", s.prefs);
    kick();
  };

  // Laser and feather: the toy follows your finger (or the mouse, without pressing).
  const pressed = useRef(false);
  const aim = (e: React.PointerEvent) => {
    const { x, h } = local(e);
    const g = geo.current;
    const T = toys.current;
    if (T.kind === "laser") { T.dot.x = clamp(x, DOT / 2, g.W - DOT / 2); T.dot.y = clamp(h, 0, g.roomH - FLOOR - DOT); T.dot.on = true; }
    if (T.kind === "feather" && !T.feather.caught) { T.feather.x = clamp(x, FEATHER / 2, g.W - FEATHER / 2); T.feather.y = clamp(h - FEATHER * 0.75, 0, g.roomH - FLOOR - FEATHER * 2); }
    kick();
  };
  const onAimDown = (e: React.PointerEvent<HTMLDivElement>) => {
    unlockAudio();
    setAuto(false);
    pressed.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    aim(e);
  };
  const onAimMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pressed.current || e.pointerType === "mouse") { if (!autoRef.current) aim(e); }
  };
  const onAimUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pressed.current = false;
    if (e.pointerType !== "mouse" && toys.current.kind === "laser" && !autoRef.current) toys.current.dot.on = false;
  };
  const onAimLeave = () => {
    if (!pressed.current && toys.current.kind === "laser" && !autoRef.current) toys.current.dot.on = false;
  };

  /* ---------------- The physics and drawing loop ---------------- */
  useEffect(() => {
    if (!kind) return;
    let raf = 0, last = performance.now(), spin = 0, sway = 0, prevFx = toys.current.feather.x, itemX: number | null = null, itemSpin = 0;
    const find = (key: string) => roomRef.current?.querySelector<HTMLElement>(`[data-el="${key}"]`) ?? null;
    const place = (key: string, x: number, y: number, w: number, extra = "") => {
      const el = find(key);
      if (el) el.style.transform = `translate3d(${x - w / 2}px, ${-y}px, 0) ${extra}`;
    };
    const loop = (t: number) => {
      const dt = Math.min(0.034, (t - last) / 1000); last = t;
      const T = toys.current, g = geo.current;
      if (autoRef.current) {
        const k = t / 1000;
        if (T.kind === "laser") { T.dot.on = true; T.dot.x = clamp(g.W / 2 + Math.sin(k * 0.8) * g.W * 0.36 + Math.sin(k * 2.3) * g.W * 0.07, DOT, g.W - DOT); T.dot.y = Math.max(0, Math.sin(k * 0.31) * 110 - 40); }
        if (T.kind === "feather" && !T.feather.caught) { T.feather.x = clamp(g.W / 2 + Math.sin(k * 0.55) * g.W * 0.34, FEATHER, g.W - FEATHER); T.feather.y = Math.max(0, 60 + Math.sin(k * 1.4) * 60 + Math.sin(k * 3.1) * 12); }
      }
      // Yarn: gravity, a little bounce, rolling friction, walls.
      const ball = T.ball;
      if (T.kind === "yarn" && !drag.current) {
        ball.vy -= 1500 * dt; ball.y += ball.vy * dt;
        if (ball.y <= 0) { ball.y = 0; ball.vy = ball.vy < -140 ? -ball.vy * 0.38 : 0; }
        ball.x += ball.vx * dt;
        if (ball.y === 0) ball.vx *= Math.pow(0.3, dt);
        if (ball.x < BALL / 2) { ball.x = BALL / 2; ball.vx = Math.abs(ball.vx) * 0.6; }
        if (ball.x > g.W - BALL / 2) { ball.x = g.W - BALL / 2; ball.vx = -Math.abs(ball.vx) * 0.6; }
        if (Math.abs(ball.vx) < 5) ball.vx = 0;
        spin += (ball.vx * dt) / (BALL / 2) * 57.3;
      }
      // Treats and the mouse fall to the floor.
      let landed = false;
      for (const tr of T.treats) {
        if (tr.y <= 0) continue;
        tr.vy -= 1800 * dt; tr.y = Math.max(0, tr.y + tr.vy * dt);
        if (tr.y === 0) landed = true;
      }
      const m = T.mouse;
      if (m.placed && m.y > 0) {
        m.vy -= 1700 * dt; m.y = Math.max(0, m.y + m.vy * dt);
        if (m.y === 0) landed = true;
      }
      if (landed) { playSound("tap", sRef.current.prefs); kick(); }

      // Floor items: a batted bauble rolls and slows; the vacuum drives itself, turning at walls and at cats.
      const it = T.item;
      if (it.placed) {
        const h = itemHalf(it.id);
        if (it.id === "vacuum") {
          if (!it.vx) it.vx = 70;
          it.x += it.vx * dt;
          const blocked = it.block !== null && Math.abs(it.x - it.block) < h + 26 && Math.sign(it.block - it.x) === Math.sign(it.vx);
          if (blocked) { it.vx = -it.vx; it.bump++; playSound("tap", sRef.current.prefs); }
        } else if (it.vx) {
          it.x += it.vx * dt;
          it.vx *= Math.pow(0.22, dt);
          if (Math.abs(it.vx) < 8) it.vx = 0;
          itemSpin += (it.vx * dt) / Math.max(8, h) * 57.3;
        }
        if (it.x < h) { it.x = h; it.vx = Math.abs(it.vx) * (it.id === "vacuum" ? 1 : 0.6); }
        if (it.x > g.W - h) { it.x = g.W - h; it.vx = -Math.abs(it.vx) * (it.id === "vacuum" ? 1 : 0.6); }
        // Slides smoothly to wherever a paw pushed it.
        itemX = itemX === null ? it.x : itemX + (it.x - itemX) * Math.min(1, dt * (it.vx ? 30 : 9));
        const el = find("item");
        if (el) el.style.transform = `translate3d(${itemX - h}px, 0, 0)` + (it.id === "vacuum" && it.vx < 0 ? " scaleX(-1)" : "");
        const spinEl = find("item-spin");
        if (spinEl) spinEl.style.transform = it.id === "bauble" ? `rotate(${itemSpin}deg)` : "";
      } else itemX = null;

      // Draw.
      if (T.kind === "laser") {
        const el = find("dot");
        if (el) el.style.opacity = T.dot.on ? "1" : "0";
        place("dot", T.dot.x, T.dot.y - DOT / 2 + 4, DOT);
      }
      if (T.kind === "feather") {
        const f = T.feather;
        sway = sway * 0.85 + clamp((f.x - prevFx) * 2.5, -30, 30) * 0.15; prevFx = f.x;
        const fh = FEATHER * 1.5;
        place("feather", f.x, f.y, FEATHER, `rotate(${-sway}deg)`);
        const str = find("string");
        if (str) {
          const top = 0, bottom = g.roomH - FLOOR - f.y - fh + 3;
          str.style.transform = `translate3d(${f.x}px, ${top}px, 0)`;
          str.style.height = `${Math.max(0, bottom)}px`;
        }
      }
      if (T.kind === "yarn") place("ball", ball.x, ball.y, BALL, `rotate(${spin}deg)`);
      for (const tr of T.treats) place(`treat-${tr.id}`, tr.x, tr.y, TREAT);
      if (m.placed) place("mouse", m.x, m.y, MOUSE);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [kind, kick]);

  /* ---------------- Interactions without toys ---------------- */
  const doCall = () => { unlockAudio(); if (!animate) return; setNote(""); runRef.current((a) => call(a, ctx)); };
  const doBlink = () => { unlockAudio(); if (!animate) return; setNote(""); runRef.current((a) => blinkBack(a, ctx)); };
  const tapBox = () => { if (toys.current.box.catIn && animate) runRef.current((a) => peekaboo(a, ctx)); };

  const nt = nextToy(s, done);
  const boxW = catW * 0.95;
  const aiming = kind === "laser" || kind === "feather";

  return (
    <div className="fade-in">
      <PageHeader title={`Play with ${name}`}>
        New toys unlock as you finish stops on your trail. You have finished {done} {done === 1 ? "stop" : "stops"}{nt ? `; the ${nt.toy.name.toLowerCase()} is ${nt.remaining} away` : ", and every toy is yours"}.
      </PageHeader>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-3">
          <Card className="p-0">
            {/* The room */}
            <div ref={roomRef} className="cat-stage relative select-none overflow-hidden rounded-xl" style={{ height: roomH, touchAction: kind === "yarn" ? "none" : "manipulation" }}
              onPointerDown={onRoomDown} onPointerMove={onRoomMove} onPointerUp={onRoomUp} onPointerCancel={onRoomUp}>
              <Room festive={festive.on} treeH={Math.round(catW * 1.02)} />

              {shown.box.placed && (
                <div className="absolute left-0 z-[1]" style={{ bottom: FLOOR - 4, transform: `translateX(${shown.box.x - boxW / 2}px)`, transition: "transform 200ms ease" }}>
                  <div style={{ transform: `translateY(${-boxW * 0.32}px)` }}><BoxBackArt w={boxW} /></div>
                </div>
              )}

              {/* The cat */}
              <button type="button" {...b.touch} aria-label={`${name}. Tap the head, body or tail, or hold to stroke.`}
                className={cx("cat-stage-walker cat-touch absolute z-[2] rounded-lg", b.stroking && "is-stroking")}
                style={{ left: catLeft, bottom: FLOOR - catW * 0.07, width: catW, transitionDuration: `${b.walking ? b.walkMs : 0}ms`, transform: b.facing === -1 ? "scaleX(-1)" : undefined }}>
                <span className="block" style={{ transform: `translateY(${sink}px)`, transition: "transform 380ms cubic-bezier(.3,.7,.4,1)" }}>
                  <CatSvg cat={cat} view={b.view} walking={b.walking} size={catW} label={name} gait={b.gait} />
                </span>
              </button>

              {shown.box.placed && (
                <div data-box-front onPointerDown={tapBox} className="absolute left-0 z-[3] cursor-pointer" style={{ bottom: 0, transform: `translateX(${shown.box.x - boxW / 2}px)`, transition: "transform 200ms ease" }}
                  role="button" aria-label={shown.box.catIn ? `Tap the box: ${name} ducks and pops back up` : "The box"} tabIndex={shown.box.catIn ? 0 : -1}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapBox(); } }}>
                  <div style={{ paddingBottom: FLOOR - 6 }}><BoxFrontArt w={boxW} /></div>
                  <div className="absolute inset-x-0 bottom-0" style={{ height: FLOOR - 4, background: "var(--surface-2)" }} />
                </div>
              )}

              {/* Toys on the floor */}
              {kind === "cake" && <span className="pointer-events-none absolute z-[1]" style={{ left: 10, bottom: FLOOR - 6 }}><Cake width={catW * 0.62} animate={false} candles={false} /></span>}
              {shown.treats.map((id) => (
                <span key={id} data-el={`treat-${id}`} className="pointer-events-none absolute left-0 z-[4]" style={{ bottom: FLOOR - 3 }}>{kind === "cake" ? <CakeSlice size={SLICE} /> : <TreatArt size={TREAT} />}</span>
              ))}
              {(presentWaiting || unwrapping) && !kind && (
                <button type="button" onClick={unwrap} disabled={unwrapping} aria-label="A birthday present. Tap to unwrap it."
                  className={cx("present absolute z-[3] rounded-xl", !unwrapping && animate && "is-waiting")} style={{ right: "9%", bottom: FLOOR - 6 }}>
                  {unwrapping && <span className="present-cake pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ bottom: PRESENT * 0.42 }}><Cake width={PRESENT * 1.15} animate={false} candles={false} /></span>}
                  <PresentArt size={PRESENT} open={unwrapping} />
                  {!unwrapping && <span className="present-tag pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[0.7rem] font-semibold">For you</span>}
                </button>
              )}
              {unwrapping && animate && <Confetti />}
              {kind === "cocoa" && shown.cocoa.placed && (
                <span data-el="cocoa" className="pointer-events-none absolute left-0 z-[1]" style={{ bottom: FLOOR - 4, transform: `translateX(${shown.cocoa.x - MUG / 2}px)`, transition: "transform 380ms cubic-bezier(.3,.7,.4,1)" }}>
                  <span key={shown.cocoa.pour} className="cocoa-pour block"><CocoaArt size={MUG} level={shown.cocoa.level} /></span>
                </span>
              )}
              {isItem(kind) && shown.item.placed && (
                <span data-el="item" className="pointer-events-none absolute left-0 z-[1]" style={{ bottom: FLOOR - (kind === "blanket" ? 8 : 4) }}>
                  <span key={shown.item.drop} className="item-drop block">
                    <span data-el="item-spin" className="block" style={{ transformOrigin: "50% 60%" }}>
                      <span key={shown.item.bump} className={cx("block", shown.item.bump > 0 && `item-bump item-bump-${kind}`)}>
                        <ItemArt id={kind} level={shown.item.level} tipped={shown.item.tipped} />
                      </span>
                    </span>
                  </span>
                </span>
              )}
              {bubble && (
                <span key={bubble.n} data-el="say" className="play-say pop-in absolute z-[6]" role="status"
                  style={{ left: clamp(catLeft + catW / 2, 130, Math.max(130, W - 130)), bottom: FLOOR + catW * 0.86 + sink * -1 }}>
                  {bubble.text}
                </span>
              )}
              {shown.mouse && <span data-el="mouse" className="pointer-events-none absolute left-0 z-[4]" style={{ bottom: FLOOR - 4 }}><MouseArt size={MOUSE} /></span>}
              {kind === "yarn" && <span data-el="ball" className="pointer-events-none absolute left-0 z-[4]" style={{ bottom: FLOOR - 5 }}><YarnArt size={BALL} /></span>}
              {kind === "feather" && (
                <>
                  <span data-el="string" className="pointer-events-none absolute left-0 top-0 z-[4] w-px" style={{ background: "var(--text)", opacity: 0.45 }} />
                  <span data-el="feather" className="pointer-events-none absolute left-0 z-[4] origin-top" style={{ bottom: FLOOR - 3 }}><FeatherArt size={FEATHER} /></span>
                </>
              )}
              {kind === "laser" && <span data-el="dot" className="pointer-events-none absolute left-0 z-[4] opacity-0" style={{ bottom: FLOOR }}><LaserDotArt size={DOT} /></span>}

              {aiming && (
                <div className={cx("absolute inset-0 z-[5]", kind === "laser" ? "cursor-none" : "cursor-grab active:cursor-grabbing")} style={{ touchAction: "none" }}
                  onPointerDown={onAimDown} onPointerMove={onAimMove} onPointerUp={onAimUp} onPointerCancel={onAimUp} onPointerLeave={onAimLeave} aria-hidden />
              )}
            </div>

            {/* On a phone the shelf is far below: the toys you have sit right under the room. */}
            <div className="scroll-hint flex gap-1.5 overflow-x-auto border-t border-border px-3 py-2 lg:hidden" role="group" aria-label="Your toys">
              {[...(hasCake ? [CAKE_TOY] : []), ...TOYS.filter((toy) => done >= toy.unlockAt)].map((toy) => (
                <button key={toy.id} type="button" data-chip={toy.id} aria-pressed={kind === toy.id} onClick={() => choose(toy.id)}
                  className={cx("flex shrink-0 items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs font-medium transition-colors",
                    kind === toy.id ? "border-accent bg-accent-soft" : "border-border bg-surface")}>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-surface-2"><ToyIcon id={toy.id} size={22} /></span>
                  {toy.name}
                </button>
              ))}
              {nt && <span className="flex shrink-0 items-center px-2 text-xs text-subtle">{nt.toy.name} in {nt.remaining} {nt.remaining === 1 ? "stop" : "stops"}</span>}
            </div>

            {/* What to do, and what the cat is up to */}
            <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
              <p className="mr-auto min-w-0 flex-1 basis-56 text-sm text-muted" aria-live="polite">
                {note || (kind ? (mousePointer && TOY_BY_ID[kind].howToMouse) || TOY_BY_ID[kind].howTo
                  : presentWaiting ? `There's a present in the room for you. Tap it to unwrap it.`
                  : `Pick a toy below, or call ${name} over. Tap ${name}'s head, body or tail; hold to stroke.`)}
              </p>
              {(kind === "laser" || kind === "feather") && (
                <Button className="h-8 px-3 text-xs" aria-pressed={auto} onClick={() => setAuto((v) => !v)}>{auto ? "Stop" : "Move it for me"}</Button>
              )}
              {kind === "treats" && <Button className="h-8 px-3 text-xs" onClick={actAnywhere} disabled={!canDrop}>Drop a treat</Button>}
              {kind === "cake" && <Button className="h-8 px-3 text-xs" onClick={actAnywhere}>Give {name} a slice</Button>}
              {kind === "box" && <Button className="h-8 px-3 text-xs" onClick={actAnywhere}>Move the box</Button>}
              {kind === "mouse" && <Button className="h-8 px-3 text-xs" onClick={actAnywhere}>Toss the mouse</Button>}
              {kind === "cocoa" && <Button className="h-8 px-3 text-xs" onClick={actAnywhere}>Pour a fresh mug</Button>}
              {isItem(kind) && <Button className="h-8 px-3 text-xs" onClick={actAnywhere}>{["gingerbread", "fish", "glass", "milk", "snowball"].includes(kind) ? "Put down a fresh one" : "Put it somewhere else"}</Button>}
              {kind === "yarn" && <Button className="h-8 px-3 text-xs" onClick={actAnywhere}>Roll the ball</Button>}
              {kind && <Button variant="ghost" className="h-8 px-3 text-xs" onClick={putAway}>Put it away</Button>}
            </div>
          </Card>

          <div className="flex flex-wrap gap-2">
            <Button onClick={doCall} disabled={!animate}>Call {name} over</Button>
            <Button onClick={doBlink} disabled={!animate} title="Cats blink slowly at people they trust">Blink slowly at {name}</Button>
            <span className="ml-auto flex items-center gap-2 self-center text-sm text-muted">
              <TreatArt size={20} /> {jar - onFloor} {jar - onFloor === 1 ? "treat" : "treats"} in the jar
            </span>
          </div>
        </div>

        {/* The toy shelf */}
        <aside aria-label="Toys">
          <h2 className="h-sub mb-3">Toy box</h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(8rem,100%),1fr))] gap-2 lg:grid-cols-1">
            {[...(hasCake ? [CAKE_TOY] : []), ...TOYS].map((toy) => {
              const open = done >= toy.unlockAt;
              const fresh = open && (toy.unlockAt > 0 || toy.id === "cocoa" || isItem(toy.id)) && !s.play.plays[toy.id];
              const active = kind === toy.id;
              return (
                <li key={toy.id}>
                  <button type="button" data-toy={toy.id} disabled={!open} aria-pressed={active} onClick={() => choose(toy.id)}
                    className={cx("flex h-full w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                      active ? "border-accent bg-accent-soft" : open ? "border-border bg-surface hover:border-border-strong" : "border-dashed border-border bg-surface-2/60 opacity-80")}>
                    <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-surface-2", !open && "opacity-40 grayscale")}><ToyIcon id={toy.id} size={38} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-1.5 text-sm font-medium">
                        {toy.name}
                        {fresh && <span className="rounded-full bg-secondary-soft px-1.5 py-px text-[0.65rem] font-semibold text-secondary-text">New</span>}
                      </span>
                      {open
                        ? <span className="mt-0.5 block text-xs text-subtle">{active ? "Out now. Tap to put away." : toy.blurb}</span>
                        : <>
                            <span className="mt-0.5 block text-xs text-subtle">Unlocks at {toy.unlockAt} stops</span>
                            <ProgressBar value={done / toy.unlockAt} className="mt-1.5" label={`${toy.name}: ${done} of ${toy.unlockAt} stops`} />
                          </>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {nt && <Link href="/path" className="mt-3 block text-sm text-accent-text hover:underline">Continue your trail</Link>}
        </aside>
      </div>
    </div>
  );
}

function subscribeHover(cb: () => void) {
  const q = matchMedia("(hover: hover) and (pointer: fine)");
  q.addEventListener("change", cb);
  return () => q.removeEventListener("change", cb);
}

/** The room: a window on the wall, the skirting board and floor, a rug. In December, snow outside and a tree. */
function Room({ festive = false, treeH = 130 }: { festive?: boolean; treeH?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <svg className="absolute left-[6%] top-[9%]" width="112" height="90" viewBox="0 0 120 96">
        <rect x="1" y="1" width="118" height="94" rx="6" className="play-window-frame" />
        <rect x="8" y="8" width="104" height="80" rx="3" className="play-sky" />
        <path d="M17 66 q 9 -10 18 -1 q 7 -7 14 0 q 4 6 -4 6 h -26 q -6 0 -2 -5 z" className="play-cloud" />
        {festive && <WindowSnow />}
        <path d="M60 8 V88 M8 48 H112" className="play-window-bar" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 border-t border-border-strong bg-surface-2" style={{ height: FLOOR + 22 }} />
      <div className="play-rug absolute left-1/2 -translate-x-1/2 rounded-[50%]" style={{ bottom: FLOOR - 9, width: "58%", height: 22 }} />
      {festive && <div className="absolute right-[2%]" style={{ bottom: FLOOR - 7 }}><Tree height={treeH} /></div>}
    </div>
  );
}
