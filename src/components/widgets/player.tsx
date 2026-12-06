"use client";
import { useEffect, useState } from "react";
import { Button, Icon } from "@/components/ui";

/** Step / play / pause / reset over a list of precomputed frames. */
export function useFramePlayer<T>(frames: T[], speedMs = 600) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(speedMs);
  const last = Math.max(0, frames.length - 1);
  const index = Math.min(i, last);
  const active = playing && index < last;
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setI((x) => Math.min(x + 1, last)), speed);
    return () => clearTimeout(t);
  }, [active, index, last, speed]);
  return {
    frame: frames[index], index, last, playing: active, speed,
    setSpeed,
    step: () => { setPlaying(false); setI((x) => Math.min(x + 1, last)); },
    back: () => { setPlaying(false); setI((x) => Math.max(x - 1, 0)); },
    toggle: () => { if (index >= last) { setI(0); setPlaying(true); } else setPlaying(!active); },
    reset: () => { setPlaying(false); setI(0); },
    seek: (n: number) => { setPlaying(false); setI(Math.max(0, Math.min(n, last))); },
  };
}

export function PlayerControls({ p, label }: { p: ReturnType<typeof useFramePlayer<unknown>>; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={p.back} disabled={p.index === 0} className="h-8 px-2.5 text-xs" aria-label="Step back"><Icon name="arrowLeft" className="h-3.5 w-3.5" /></Button>
      <Button onClick={p.toggle} variant="primary" className="h-8 px-3 text-xs">{p.playing ? <><Icon name="pause" className="h-3.5 w-3.5" />Pause</> : <><Icon name="play" className="h-3.5 w-3.5" />{p.index >= p.last && p.last > 0 ? "Replay" : "Play"}</>}</Button>
      <Button onClick={p.step} disabled={p.index >= p.last} className="h-8 px-2.5 text-xs"><Icon name="step" className="h-3.5 w-3.5" />Step</Button>
      <Button onClick={p.reset} variant="ghost" className="h-8 px-2.5 text-xs"><Icon name="reset" className="h-3.5 w-3.5" />Reset</Button>
      <label className="ml-auto flex items-center gap-2 text-xs text-muted">
        Speed
        <input type="range" min={100} max={1500} step={100} value={1600 - p.speed} onChange={(e) => p.setSpeed(1600 - Number(e.target.value))} className="w-24 accent-[var(--accent)]" aria-label="Playback speed" />
      </label>
      <span className="w-full text-xs text-subtle sm:w-auto">{label ?? "Step"} {p.index + 1} / {p.last + 1}</span>
    </div>
  );
}

export function WidgetFrame({ title, children, caption }: { title: string; children: React.ReactNode; caption?: string }) {
  return (
    <figure className="my-5 rounded-xl border border-border bg-surface p-4">
      <p className="label mb-3">Interactive · {title}</p>
      {children}
      {caption && <figcaption className="mt-3 text-xs text-muted">{caption}</figcaption>}
    </figure>
  );
}
