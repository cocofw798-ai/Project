"use client";
import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { companionBus, type CompanionEvent } from "@/lib/events";

/** Paper confetti from both lower corners, in the season's colours. */
function shower() {
  const festive = document.documentElement.dataset.festive === "on";
  const css = getComputedStyle(document.documentElement);
  const accent = css.getPropertyValue("--accent").trim() || "#2a64d6";
  const colors = festive ? [accent, "#1d7a4c", "#f2c14e", "#ffffff", "#9fd3ff"] : [accent, "#f2c14e", "#ff8fab", "#7cc6fe", "#ffffff"];
  const base = { particleCount: 70, spread: 62, startVelocity: 52, ticks: 220, gravity: 1.05, scalar: 0.95, colors, zIndex: 60, disableForReducedMotion: true };
  confetti({ ...base, angle: 62, origin: { x: 0, y: 0.95 } });
  confetti({ ...base, angle: 118, origin: { x: 1, y: 0.95 } });
  window.setTimeout(() => confetti({ ...base, particleCount: 40, spread: 100, startVelocity: 34, origin: { x: 0.5, y: 0.35 }, shapes: festive ? ["star", "circle"] : ["square", "circle"] }), 180);
}

/**
 * A short burst of stars (and snowflakes in the festive season) when something
 * worth celebrating happens: a small puff for a right answer, a full shower for
 * a finished lesson, mastery, a project or an achievement. Purely decorative.
 */
type Piece = { id: number; x: number; y: number; dx: number; dy: number; rot: number; delay: number; size: number; glyph: string; hue: string };
type Burst = { id: number; big: boolean; pieces: Piece[] };

const BIG: CompanionEvent[] = ["lesson-complete", "mastery", "project-complete", "achievement"];
let nextId = 0;

function reduced() {
  if (typeof window === "undefined") return true;
  return document.documentElement.dataset.reducedMotion === "on" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function makeBurst(big: boolean): Burst {
  const festive = document.documentElement.dataset.festive === "on";
  const glyphs = festive ? ["❄", "★", "✦", "❄", "★"] : ["★", "✦", "♥", "★", "✦"];
  const hues = festive ? ["var(--accent)", "var(--secondary, #1d7a4c)", "#f2c14e", "#9fd3ff", "var(--accent)"] : ["var(--accent)", "#f2c14e", "#ff8fab", "#7cc6fe"];
  const n = big ? 34 : 9;
  const pieces: Piece[] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
    const dist = big ? 120 + Math.random() * 200 : 40 + Math.random() * 60;
    pieces.push({
      id: i,
      x: big ? 50 : 50 + (Math.random() - 0.5) * 10,
      y: big ? 42 : 62,
      dx: Math.cos(a) * dist,
      dy: Math.sin(a) * dist * 0.8 - (big ? 60 : 30),
      rot: (Math.random() - 0.5) * 540,
      delay: Math.random() * (big ? 180 : 60),
      size: big ? 14 + Math.random() * 16 : 10 + Math.random() * 8,
      glyph: glyphs[i % glyphs.length],
      hue: hues[i % hues.length],
    });
  }
  return { id: ++nextId, big, pieces };
}

export function Celebrate() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  useEffect(() => companionBus.on((e) => {
    const big = BIG.includes(e) || e === "celebrate";
    if (!big && e !== "correct") return;
    if (reduced()) return;
    if (big) shower();
    const b = makeBurst(big);
    setBursts((bs) => [...bs.slice(-2), b]);
    window.setTimeout(() => setBursts((bs) => bs.filter((x) => x.id !== b.id)), big ? 2200 : 1100);
  }), []);
  if (!bursts.length) return null;
  return (
    <div className="celebrate" aria-hidden="true">
      {bursts.map((b) => (
        <div key={b.id} className={b.big ? "celebrate-burst is-big" : "celebrate-burst"}>
          {b.big && <span className="celebrate-ring" />}
          {b.pieces.map((p) => (
            <span key={p.id} className="celebrate-piece" style={{
              left: `${p.x}%`, top: `${p.y}%`, fontSize: p.size, color: p.hue,
              animationDelay: `${p.delay}ms`,
              ["--dx" as string]: `${p.dx}px`, ["--dy" as string]: `${p.dy}px`, ["--rot" as string]: `${p.rot}deg`,
            }}>{p.glyph}</span>
          ))}
        </div>
      ))}
    </div>
  );
}
