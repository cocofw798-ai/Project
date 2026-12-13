"use client";
import type { Prefs } from "./state-types";

/**
 * Every sound is synthesised with the Web Audio API: nothing is downloaded.
 *
 * Cat sounds are built the way a cat makes them: a voiced source shaped by a
 * moving mouth. A meow is "m-i-a-ow": the mouth opens (formants rise) and
 * closes again while the pitch rises and falls. A trill is the same voice with
 * the mouth closed and a rolled flutter. A purr is a 25 Hz pulse that runs on
 * both the in-breath and the out-breath.
 *
 * Answer sounds are short, soft and tuned to a pentatonic scale so they never
 * clash. A wrong answer gets a low, gentle note, never a buzzer.
 *
 * The AudioContext is only created after a user gesture (browser autoplay
 * rules), and nothing plays in focus mode.
 */
export type SoundKind =
  | "meow" | "trill" | "chirp" | "chatter" | "purr" | "snore" | "paw" | "sneeze" | "shake"
  | "correct" | "wrong" | "complete" | "tap"
  /** Play: a treat being eaten, something tossed, a toy unlocked. */
  | "crunch" | "whoosh" | "unlock"
  /** Play-room items: a rubber duck, a spill, keys being typed on, a robot vacuum's hum. */
  | "squeak" | "splash" | "keys" | "hum"
  /** Older names, kept so saved settings and callers keep working. */
  | "chime" | "success";

const CAT: SoundKind[] = ["meow", "trill", "chirp", "chatter", "sneeze"];

let ctx: AudioContext | null = null;
/** Sleigh bells on the happy sounds, while the festive look is on. */
let festiveSound = false;
export function setFestiveSound(on: boolean) { festiveSound = on; }
let unlocked = false;

export function unlockAudio() {
  if (typeof window === "undefined") return;
  unlocked = true;
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
  } catch { /* audio unavailable */ }
}

export function soundAllowed(kind: SoundKind, prefs: Prefs): boolean {
  const s = prefs.sound;
  if (!s.master || prefs.focusMode) return false;
  if (CAT.includes(kind)) return s.meow;
  if (kind === "purr" || kind === "snore") return s.purr;
  return s.effects;
}

let noise: AudioBuffer | null = null;
function noiseBuffer(c: AudioContext) {
  if (noise && noise.sampleRate === c.sampleRate) return noise;
  noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

type Env = { t: number; out: AudioNode; c: AudioContext };

/** A voiced cat sound: sawtooth source with breath, through two moving formants. */
function voice(e: Env, o: {
  dur: number;
  /** Pitch contour as [time fraction, multiple of base]. */
  pitch: [number, number][];
  base: number;
  /** Formant 1 and 2 contours as [time fraction, Hz]. */
  f1: [number, number][];
  f2: [number, number][];
  gain?: number;
  /** Amplitude flutter in Hz (the roll of a trill). */
  flutter?: number;
  breath?: number;
}) {
  const { c, t, out } = e;
  const end = t + o.dur;
  const src = c.createOscillator();
  src.type = "sawtooth";
  src.frequency.setValueAtTime(o.base * o.pitch[0][1], t);
  for (const [f, m] of o.pitch) src.frequency.linearRampToValueAtTime(o.base * m, t + f * o.dur);
  // A little natural wobble.
  const vib = c.createOscillator(); vib.frequency.value = 5.5;
  const vibG = c.createGain(); vibG.gain.value = o.base * 0.012;
  vib.connect(vibG).connect(src.frequency);

  const air = c.createBufferSource(); air.buffer = noiseBuffer(c);
  const airG = c.createGain(); airG.gain.value = o.breath ?? 0.08;

  const mix = c.createGain();
  src.connect(mix); air.connect(airG).connect(mix);

  const formant = (contour: [number, number][], q: number, g: number) => {
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q;
    bp.frequency.setValueAtTime(contour[0][1], t);
    for (const [f, hz] of contour) bp.frequency.linearRampToValueAtTime(hz, t + f * o.dur);
    const gn = c.createGain(); gn.gain.value = g;
    mix.connect(bp).connect(gn);
    return gn;
  };
  const env = c.createGain();
  formant(o.f1, 5, 1.4).connect(env);
  formant(o.f2, 9, 0.9).connect(env);

  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(o.gain ?? 1, t + Math.min(0.07, o.dur * 0.2));
  env.gain.setValueAtTime(o.gain ?? 1, t + o.dur * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, end);

  let last: AudioNode = env;
  if (o.flutter) {
    const am = c.createGain(); am.gain.value = 0.55;
    const lfo = c.createOscillator(); lfo.frequency.value = o.flutter;
    const lfoG = c.createGain(); lfoG.gain.value = 0.45;
    lfo.connect(lfoG).connect(am.gain);
    env.connect(am); last = am;
    lfo.start(t); lfo.stop(end);
  }
  last.connect(out);
  src.start(t); vib.start(t); air.start(t, Math.random());
  src.stop(end); vib.stop(end); air.stop(end);
}

/** A struck, wooden note (a soft marimba): a fundamental and a quickly fading overtone. */
function note(e: Env, f: number, at: number, o: { len?: number; gain?: number } = {}) {
  const { c, out } = e;
  const t = e.t + at;
  const len = o.len ?? 0.7;
  const g = o.gain ?? 0.55;
  for (const [mult, amp, decay] of [[1, 1, len], [4, 0.28, len * 0.18], [10, 0.06, len * 0.05]] as const) {
    const osc = c.createOscillator(); osc.type = "sine"; osc.frequency.value = f * mult;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(g * amp, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(env).connect(out);
    osc.start(t); osc.stop(t + decay + 0.02);
  }
}

/** A shake of little sleigh bells: bright, slightly out-of-tune metal pings, clustered in shakes. */
function sleighBells(e: Env, at: number, n: number, gain = 0.1) {
  const { c, out } = e;
  for (let i = 0; i < n; i++) {
    const t = e.t + at + Math.floor(i / 4) * 0.16 + (i % 4) * 0.022 + Math.random() * 0.015;
    const f = 2600 + Math.random() * 1500;
    for (const [mult, amp, decay] of [[1, 1, 0.22], [2.76, 0.5, 0.12], [5.4, 0.25, 0.06]] as const) {
      const osc = c.createOscillator(); osc.type = "sine"; osc.frequency.value = f * mult;
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(gain * amp, t + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      osc.connect(env).connect(out);
      osc.start(t); osc.stop(t + decay + 0.02);
    }
  }
}

/** A short filtered noise burst: a paw on the floor, a click. */
function burst(e: Env, at: number, o: { len: number; freq: number; type?: BiquadFilterType; gain?: number }) {
  const { c, out } = e;
  const t = e.t + at;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter(); f.type = o.type ?? "lowpass"; f.frequency.value = o.freq; f.Q.value = 1.2;
  const env = c.createGain();
  env.gain.setValueAtTime(o.gain ?? 0.6, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + o.len);
  src.connect(f).connect(env).connect(out);
  src.start(t, Math.random()); src.stop(t + o.len + 0.02);
}

/** Purring: a ~25 Hz pulse train, louder breathing out than in, through a low resonance. */
function purr(e: Env, base: number) {
  const { c, t, out } = e;
  const rate = 23 + (base - 470) / 40; // smaller cats purr a touch faster
  const phases: [start: number, len: number, level: number][] = [[0, 0.95, 1], [1.02, 0.7, 0.55], [1.78, 0.9, 0.9]];
  for (const [at, len, level] of phases) {
    const s = t + at;
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c);
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 340;
    const body = c.createBiquadFilter(); body.type = "peaking"; body.frequency.value = 130; body.gain.value = 9; body.Q.value = 1.5;
    // The pulse: a square-ish LFO smoothed by its own filter, gating the noise.
    const gate = c.createGain(); gate.gain.value = 0;
    const lfo = c.createOscillator(); lfo.type = "square"; lfo.frequency.value = rate;
    const smooth = c.createBiquadFilter(); smooth.type = "lowpass"; smooth.frequency.value = rate * 3;
    const depth = c.createGain(); depth.gain.value = 0.5;
    const offset = c.createConstantSource(); offset.offset.value = 0.5;
    lfo.connect(smooth).connect(depth).connect(gate.gain);
    offset.connect(gate.gain);
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, s);
    env.gain.exponentialRampToValueAtTime(1.6 * level, s + len * 0.3);
    env.gain.exponentialRampToValueAtTime(0.0001, s + len);
    src.connect(lp).connect(body).connect(gate).connect(env).connect(out);
    src.start(s, Math.random()); lfo.start(s); offset.start(s);
    src.stop(s + len); lfo.stop(s + len); offset.stop(s + len);
  }
}

function snore(e: Env) {
  const { c, t, out } = e;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c);
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 280; bp.Q.value = 2;
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(1.2, t + 0.7);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
  // A faint whistle on the way out.
  const wh = c.createOscillator(); wh.frequency.setValueAtTime(900, t + 1.5); wh.frequency.linearRampToValueAtTime(700, t + 2.1);
  const whG = c.createGain(); whG.gain.setValueAtTime(0.0001, t + 1.5); whG.gain.exponentialRampToValueAtTime(0.03, t + 1.7); whG.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
  src.connect(bp).connect(env).connect(out);
  wh.connect(whG).connect(out);
  src.start(t, Math.random()); src.stop(t + 1.55); wh.start(t + 1.5); wh.stop(t + 2.15);
}

/** A small cat sneeze: a quick breath in, then a sharp "pff-tch". */
function sneeze(e: Env) {
  const { c, t, out } = e;
  const src = c.createBufferSource(); src.buffer = noiseBuffer(c);
  const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(1800, t + 0.2);
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.18, t + 0.16);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  src.connect(bp).connect(env).connect(out);
  src.start(t, Math.random()); src.stop(t + 0.26);
  burst(e, 0.3, { len: 0.03, freq: 700, gain: 1.4 });
  burst(e, 0.31, { len: 0.09, freq: 2600, type: "highpass", gain: 0.9 });
}

/** Ears flapping in a head shake: a few soft, quick flutters. */
function shake(e: Env) {
  for (let i = 0; i < 4; i++) burst(e, i * 0.065, { len: 0.05, freq: 900 - i * 120, gain: 0.7 - i * 0.12 });
}

// Pentatonic notes (Hz) used by the answer sounds.
const N = { G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };

export function playSound(kind: SoundKind, prefs: Prefs, opts: { pitch?: number } = {}) {
  if (!unlocked || !soundAllowed(kind, prefs) || !ctx) return;
  const c = ctx;
  if (c.state === "suspended") void c.resume();
  const master = c.createGain();
  master.gain.value = Math.max(0, Math.min(1, prefs.sound.volume)) * 0.3;
  const comp = c.createDynamicsCompressor();
  master.connect(comp).connect(c.destination);
  const e: Env = { c, t: c.currentTime + 0.01, out: master };
  const base = opts.pitch ?? 560;
  // Lower voices are bigger cats, with longer, rounder meows.
  const size = Math.max(0, Math.min(1, (660 - base) / 200));

  switch (kind) {
    case "meow": {
      const dur = 0.42 + size * 0.32 + Math.random() * 0.08;
      const lift = 1.25 + Math.random() * 0.2;
      voice(e, {
        dur, base,
        pitch: [[0, 0.82], [0.3, lift], [0.55, lift * 0.98], [1, 0.72]],
        f1: [[0, 300], [0.25, 650], [0.5, 950], [0.8, 700], [1, 420]],
        f2: [[0, 1700], [0.2, 2400], [0.5, 1700], [0.85, 1000], [1, 800]],
      });
      return;
    }
    case "trill":
      // "Mrrrp?": mouth closed, a rolled flutter, the pitch rising like a question.
      voice(e, { dur: 0.34 + size * 0.1, base, pitch: [[0, 0.78], [0.6, 1], [1, 1.18]], f1: [[0, 380], [1, 520]], f2: [[0, 1100], [1, 1500]], flutter: 28, breath: 0.12, gain: 1.8 });
      return;
    case "chirp":
      voice(e, { dur: 0.13, base: base * 1.15, pitch: [[0, 0.9], [1, 1.45]], f1: [[0, 500], [1, 900]], f2: [[0, 1800], [1, 2500]], gain: 1.5 });
      return;
    case "chatter":
      // The rapid jaw clicks a cat makes at a bird it can't reach.
      for (let i = 0; i < 9; i++) {
        const at = i * 0.07 + Math.random() * 0.01;
        voice({ ...e, t: e.t + at }, { dur: 0.045, base: base * 1.5, pitch: [[0, 1], [1, 1.1]], f1: [[0, 700], [1, 700]], f2: [[0, 2200], [1, 2200]], gain: 1, breath: 0.3 });
        burst(e, at + 0.03, { len: 0.02, freq: 3000, type: "highpass", gain: 0.25 });
      }
      return;
    case "purr": purr(e, base); return;
    case "snore": snore(e); return;
    case "sneeze": sneeze(e); return;
    case "shake": shake(e); return;
    case "paw": burst(e, 0, { len: 0.09, freq: 520, gain: 2.4 }); return;
    case "tap": burst(e, 0, { len: 0.025, freq: 2400, type: "bandpass", gain: 0.25 }); return;
    case "squeak": {
      // A rubber squeak: a quick bright rise and fall through a narrow filter.
      const { c, out } = e;
      const o = c.createOscillator(); o.type = "square";
      o.frequency.setValueAtTime(900, e.t); o.frequency.exponentialRampToValueAtTime(1900, e.t + 0.06); o.frequency.exponentialRampToValueAtTime(1300, e.t + 0.16);
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1600; f.Q.value = 3;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, e.t); g.gain.exponentialRampToValueAtTime(0.35, e.t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, e.t + 0.18);
      o.connect(f).connect(g).connect(out); o.start(e.t); o.stop(e.t + 0.2);
      return;
    }
    case "splash":
      for (let i = 0; i < 7; i++) burst(e, i * 0.035 + Math.random() * 0.03, { len: 0.06 + Math.random() * 0.05, freq: 700 + Math.random() * 1400, type: "bandpass", gain: 0.9 - i * 0.1 });
      return;
    case "keys":
      for (let i = 0; i < 6; i++) burst(e, i * 0.085 + Math.random() * 0.03, { len: 0.018, freq: 3200 + Math.random() * 1200, type: "bandpass", gain: 0.5 });
      return;
    case "hum": {
      const { c, out } = e;
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = 110;
      const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, e.t); g.gain.exponentialRampToValueAtTime(0.12, e.t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, e.t + 1.1);
      o.connect(f).connect(g).connect(out); o.start(e.t); o.stop(e.t + 1.15);
      return;
    }
    case "crunch":
      // Small dry crunches, a little uneven, like a cat working through a treat.
      for (let i = 0; i < 5; i++) burst(e, i * 0.13 + Math.random() * 0.04, { len: 0.035 + Math.random() * 0.03, freq: 1800 + Math.random() * 1600, type: "bandpass", gain: 0.9 });
      return;
    case "whoosh": {
      const { c, out } = e;
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c);
      const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.9;
      f.frequency.setValueAtTime(500, e.t); f.frequency.exponentialRampToValueAtTime(2200, e.t + 0.22);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, e.t); g.gain.exponentialRampToValueAtTime(0.5, e.t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, e.t + 0.3);
      src.connect(f).connect(g).connect(out);
      src.start(e.t, Math.random()); src.stop(e.t + 0.32);
      return;
    }
    case "unlock":
      [N.G4, N.C5, N.E5, N.G5, N.C6].forEach((f, i) => note(e, f, i * 0.07, { len: i === 4 ? 1.4 : 0.5, gain: 0.32 }));
      note(e, N.E5 * 2, 0.4, { len: 1.2, gain: 0.12 });
      if (festiveSound) sleighBells(e, 0.3, 12);
      return;
    case "correct":
    case "chime":
      note(e, N.E5, 0, { len: 0.5, gain: 0.45 });
      note(e, N.A5, 0.09, { len: 0.8, gain: 0.5 });
      if (festiveSound) sleighBells(e, 0.12, 4, 0.08);
      return;
    case "wrong":
      // One low, soft note that settles downward: noticed, not punished.
      note(e, N.D5 / 2, 0, { len: 0.5, gain: 0.35 });
      note(e, N.A4 / 2, 0.11, { len: 0.7, gain: 0.3 });
      return;
    case "complete":
    case "success":
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => note(e, f, i * 0.085, { len: i === 3 ? 1.2 : 0.6, gain: 0.42 }));
      note(e, N.G4, 0, { len: 1.2, gain: 0.25 });
      if (festiveSound) sleighBells(e, 0.2, 16);
      return;
  }
}
