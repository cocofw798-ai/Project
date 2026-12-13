"use client";
import { useEffect, useRef } from "react";
import { motionOK } from "@/lib/motion";

/**
 * Gentle snow behind the page: it falls in the gaps between cards, never over
 * what you're reading, and never catches a tap. Stops when the app is in the
 * background, and isn't drawn at all with motion reduced.
 */
type Flake = { x: number; y: number; r: number; vy: number; drift: number; phase: number };

export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !motionOK()) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0, last = performance.now();
    let flakes: Flake[] = [];
    const make = (y?: number): Flake => ({ x: Math.random() * w, y: y ?? Math.random() * h, r: 0.8 + Math.random() * 2.2, vy: 14 + Math.random() * 26, drift: 6 + Math.random() * 14, phase: Math.random() * Math.PI * 2 });
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = Math.round(Math.min(90, Math.max(28, (w * h) / 16000)));
      flakes = Array.from({ length: want }, () => make());
    };
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const dark = document.documentElement.dataset.mode === "dark";
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = dark ? "rgba(255,255,255,0.75)" : "rgba(110,130,180,0.42)";
      ctx.beginPath();
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += dt * 0.9;
        const x = f.x + Math.sin(f.phase) * f.drift;
        if (f.y - f.r > h) Object.assign(f, make(-4));
        ctx.moveTo(x + f.r, f.y);
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      }
      ctx.fill();
      raf = requestAnimationFrame(frame);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (document.visibilityState === "visible") { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return <canvas ref={ref} className="festive-snow pointer-events-none fixed inset-0 -z-10 h-full w-full" aria-hidden />;
}
