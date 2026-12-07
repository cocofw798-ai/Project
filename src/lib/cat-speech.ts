"use client";
import type { CatId, Prefs } from "./state-types";
import { VOICE_CLIPS } from "@/components/companion/voice-clips";

/**
 * Each cat's speech-bubble lines, spoken aloud. The clips were recorded once
 * (ElevenLabs, one voice per cat) and live in /public/voices/<cat>/<id>.mp3,
 * where the id is a hash of the line's text: change a line and its old clip
 * simply stops matching, so the bubble shows without sound until it's re-recorded.
 *
 * Only one cat talks at a time: a new line cuts off the one before, except within
 * half a second, when the first line wins.
 */
export function lineId(text: string): string {
  let h = 0x811c9dc5; // FNV-1a, 32-bit
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

export function hasClip(cat: CatId, text: string): boolean {
  return VOICE_CLIPS[cat].includes(lineId(text));
}

export function speechAllowed(prefs: Prefs): boolean {
  const s = prefs.sound;
  return s.master && s.voice !== false && !prefs.focusMode;
}

let current: HTMLAudioElement | null = null;
let startedAt = 0;

/** Says the line out loud if there's a recording of it and sound allows. Returns whether it started. */
export function speak(cat: CatId, text: string, prefs: Prefs): boolean {
  if (typeof window === "undefined" || !speechAllowed(prefs) || !hasClip(cat, text)) return false;
  // The same moment can reach two cats at once (the sidebar cat and the one roaming the page): the first one speaks.
  if (current && !current.paused && Date.now() - startedAt < 500) return false;
  current?.pause();
  startedAt = Date.now();
  const a = new Audio(`/voices/${cat}/${lineId(text)}.mp3`);
  a.volume = Math.max(0, Math.min(1, prefs.sound.volume * 1.5));
  current = a;
  // Browsers refuse sound before the first tap or key press; the bubble still shows.
  a.play().catch(() => { if (current === a) current = null; });
  return true;
}

export function hush() {
  current?.pause();
  current = null;
}
