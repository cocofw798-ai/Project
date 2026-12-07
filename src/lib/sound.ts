"use client";
import type { Prefs } from "./state-types";

/**
 * All sounds are synthesised with the Web Audio API — soft, short and quiet.
 * Nothing plays unless the learner has enabled sound, and the AudioContext is
 * only created after a user gesture (browser autoplay rules).
 */
export type SoundKind = "meow" | "purr" | "snore" | "chime" | "paw" | "success" | "trill" | "chirp" | "chatter";

let ctx: AudioContext | null = null;
let unlocked = false;

export function unlockAudio() {
  if (typeof window === "undefined") return;
  unlocked = true;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
  } catch { /* audio unavailable */ }
}

function allowed(kind: SoundKind, prefs: Prefs): boolean {
  const s = prefs.sound;
  if (!s.master || prefs.focusMode) return false;
  if (kind === "meow" || kind === "trill" || kind === "chirp" || kind === "chatter") return s.meow;
  if (kind === "purr" || kind === "snore") return s.purr;
  return s.effects;
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function playSound(kind: SoundKind, prefs: Prefs, opts: { pitch?: number } = {}) {
  if (!unlocked || !allowed(kind, prefs) || !ctx) return;
  const c = ctx;
  if (c.state === "suspended") void c.resume();
  const t = c.currentTime + 0.01;
  const master = c.createGain();
  master.gain.value = Math.max(0, Math.min(1, prefs.sound.volume)) * 0.22;
  master.connect(c.destination);

  if (kind === "meow") {
    const base = opts.pitch ?? 560;
    const osc = c.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(base * 0.85, t);
    osc.frequency.linearRampToValueAtTime(base * 1.35, t + 0.18);
    osc.frequency.linearRampToValueAtTime(base * 0.9, t + 0.55);
    const vib = c.createOscillator(); vib.frequency.value = 6;
    const vibGain = c.createGain(); vibGain.gain.value = base * 0.02;
    vib.connect(vibGain).connect(osc.frequency);
    const f1 = c.createBiquadFilter(); f1.type = "bandpass"; f1.Q.value = 4;
    f1.frequency.setValueAtTime(900, t); f1.frequency.linearRampToValueAtTime(1600, t + 0.2); f1.frequency.linearRampToValueAtTime(1000, t + 0.55);
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.9, t + 0.06);
    env.gain.setValueAtTime(0.9, t + 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(f1).connect(env).connect(master);
    osc.start(t); vib.start(t); osc.stop(t + 0.62); vib.stop(t + 0.62);
    return;
  }
  if (kind === "purr" || kind === "snore") {
    const dur = kind === "purr" ? 1.6 : 1.3;
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, dur);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = kind === "purr" ? 260 : 520;
    const am = c.createGain(); am.gain.value = 0.5;
    const lfo = c.createOscillator(); lfo.frequency.value = kind === "purr" ? 26 : 3;
    const lfoGain = c.createGain(); lfoGain.gain.value = 0.5;
    lfo.connect(lfoGain).connect(am.gain);
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(kind === "purr" ? 0.9 : 0.4, t + (kind === "purr" ? 0.25 : 0.6));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp).connect(am).connect(env).connect(master);
    src.start(t); lfo.start(t); src.stop(t + dur); lfo.stop(t + dur);
    return;
  }
  if (kind === "paw") {
    const osc = c.createOscillator(); osc.type = "sine";
    osc.frequency.setValueAtTime(320, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    const env = c.createGain(); env.gain.setValueAtTime(0.5, t); env.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    osc.connect(env).connect(master); osc.start(t); osc.stop(t + 0.12);
    return;
  }
  // chime / success: two soft sine notes
  const notes = kind === "success" ? [659.25, 987.77] : [523.25, 783.99];
  notes.forEach((f, i) => {
    const osc = c.createOscillator(); osc.type = "sine"; osc.frequency.value = f;
    const env = c.createGain();
    const s = t + i * 0.12;
    env.gain.setValueAtTime(0.0001, s);
    env.gain.exponentialRampToValueAtTime(0.6, s + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, s + 0.7);
    osc.connect(env).connect(master); osc.start(s); osc.stop(s + 0.75);
  });
}
