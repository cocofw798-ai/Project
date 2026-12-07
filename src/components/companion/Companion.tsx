"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { markCompanionSeen, updateCompanionPrefs } from "@/lib/actions";
import { birthdayBus, companionBus } from "@/lib/events";
import { useBirthday } from "@/components/birthday/useBirthday";
import { useAppState } from "@/lib/store";
import { CatSvg } from "./CatSvg";
import { CAT_BY_ID, catName } from "./cats";
import { useCatBehavior } from "./useCatBehavior";

function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Animations run only if the learner allows them and the OS does not request reduced motion. */
export function useAnimationAllowed(): boolean {
  const s = useAppState();
  const osReduce = useSyncExternalStore(subscribeMotion, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => true);
  if (!s.prefs.companion.animate) return false;
  if (s.prefs.reducedMotion === "on") return false;
  if (s.prefs.reducedMotion === "off") return true;
  return !osReduce;
}

const CAT_W = 150;
const ENVELOPE = { envelope: true };

/** Dashboard companion: a small stage the cat can wander around without covering any controls. */
export function CompanionStage() {
  const s = useAppState();
  return <Stage key={s.companion.catId} />;
}

function Stage() {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const animate = useAnimationAllowed();
  const stageRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [s.prefs.companion.visible]);

  const b = useCatBehavior({ cat, animate, wander: s.prefs.companion.wander, stageWidth: width - CAT_W, prefs: s.prefs, focus: s.timer.phase === "focus" });
  const { waiting } = useBirthday();

  // Greet after a break (12h+), once per visit.
  const greeted = useRef(false);
  useEffect(() => {
    if (greeted.current) return;
    greeted.current = true;
    const last = s.companion.lastSeenAt ? Date.parse(s.companion.lastSeenAt) : 0;
    const t = setTimeout(() => {
      if (last && Date.now() - last > 12 * 3600 * 1000) companionBus.emit("greet");
      markCompanionSeen();
    }, 900);
    return () => clearTimeout(t);
  }, [s.companion.lastSeenAt]);

  if (!s.prefs.companion.visible) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted">
        <span>{name} is hidden.</span>
        <button className="font-medium text-accent-text hover:underline" onClick={() => updateCompanionPrefs({ visible: true })}>Show companion</button>
      </div>
    );
  }

  const left = Math.max(0, (width - CAT_W) * b.x);
  return (
    <div className="relative">
      <div ref={stageRef} className="cat-stage relative h-[150px] overflow-hidden rounded-xl">
        <Sunbeam />
        <button
          type="button"
          {...b.touch}
          aria-label={waiting ? `${name} is holding a letter for you. Press to open it.` : `${name}, your companion. ${b.sleeping ? "Sleeping. Press to wake." : "Press to interact."}`}
          onClickCapture={waiting ? (e) => { e.stopPropagation(); birthdayBus.emit(); } : undefined}
          className={`cat-stage-walker cat-touch absolute bottom-0 rounded-lg${b.stroking ? " is-stroking" : ""}`}
          style={{ left, width: CAT_W, transitionDuration: `${b.walking ? b.walkMs : 0}ms`, transform: b.facing === -1 ? "scaleX(-1)" : undefined }}
        >
          <CatSvg cat={cat} view={b.view} walking={b.walking} size={CAT_W} label={name} extras={waiting ? ENVELOPE : undefined} />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs text-subtle">
        <span className="min-w-0">
          <span className="font-medium text-muted">{name}</span> · {waiting ? <button type="button" onClick={() => birthdayBus.emit()} className="font-medium text-accent-text hover:underline">has a letter for you. Tap to open it</button> : b.stroking ? "purring…" : b.sleeping ? "asleep — tap to wake, or hold to stroke" : "tap the head, body or tail · hold to stroke"}
        </span>
        <Link href="/settings#companion" className="shrink-0 hover:text-fg hover:underline">Change companion</Link>
      </div>
    </div>
  );
}

/** Compact companion for lesson and lab pages: stays put, reacts to progress, keeps quiet company in focus mode. */
export function CompanionMini({ size = 120 }: { size?: number }) {
  const s = useAppState();
  if (!s.prefs.companion.visible) return null;
  return <Mini key={s.companion.catId} size={size} />;
}

function Mini({ size }: { size: number }) {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const animate = useAnimationAllowed();
  const b = useCatBehavior({ cat, animate, wander: false, stageWidth: 0, prefs: s.prefs, focus: s.prefs.focusMode || s.timer.phase === "focus" });
  return (
    <button type="button" {...b.touch} className={`cat-touch block rounded-lg${b.stroking ? " is-stroking" : ""}`} aria-label={`${name}, your companion. Tap the head, body or tail, or hold to stroke.`} title="Tap the head, body or tail · hold to stroke">
      <CatSvg cat={cat} view={b.view} size={size} label={name} />
    </button>
  );
}

/** Static preview used in pickers (still animates gently if allowed). */
export function CatPreview({ catId, size = 140, react = false }: { catId: keyof typeof CAT_BY_ID; size?: number; react?: boolean }) {
  const s = useAppState();
  const cat = CAT_BY_ID[catId];
  const animate = useAnimationAllowed();
  const b = useCatBehavior({ cat, animate, wander: false, stageWidth: 0, prefs: s.prefs, react });
  return (
    <span role="presentation" onClick={() => b.interact()} className="inline-block">
      <CatSvg cat={cat} view={b.view} size={size} />
    </span>
  );
}

/** Light from a high window, falling across the floor in four panes: where a cat would choose to sit. */
function Sunbeam() {
  const panes = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;
  // Floor patch corners (in a 600×150 box): a parallelogram skewed by the low sun.
  const pane = (c: number, r: number) => {
    const x0 = 262 + c * 76 + r * 14, y0 = 117 + r * 15;
    const pts = [[x0, y0], [x0 + 72, y0], [x0 + 72 + 12, y0 + 13], [x0 + 12, y0 + 13]];
    return pts.map((p) => p.join(",")).join(" ");
  };
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden>
      <rect x={0} y={111} width={600} height={39} className="cat-floor" />
      <line x1={0} y1={111} x2={600} y2={111} className="cat-skirting" />
      <defs>
        <linearGradient id="cat-beam-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--sun)", stopOpacity: 0 }} />
          <stop offset="1" style={{ stopColor: "var(--sun)", stopOpacity: "var(--sun-beam)" }} />
        </linearGradient>
      </defs>
      <polygon points="120,0 300,0 432,146 262,146" fill="url(#cat-beam-fade)" />
      {panes.map(([c, r]) => <polygon key={`${c}${r}`} points={pane(c, r)} className="cat-sunpatch" />)}
    </svg>
  );
}

