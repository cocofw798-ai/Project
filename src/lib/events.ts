"use client";
/** Tiny typed event buses: companion reactions and toast notifications. */
export type CompanionEvent = "correct" | "wrong" | "lesson-complete" | "mastery" | "project-complete" | "achievement" | "greet" | "focus" | "celebrate";

type Handler<T> = (v: T) => void;
function bus<T>() {
  const hs = new Set<Handler<T>>();
  return {
    emit: (v: T) => hs.forEach((h) => h(v)),
    on: (h: Handler<T>) => { hs.add(h); return () => { hs.delete(h); }; },
  };
}

export const companionBus = bus<CompanionEvent>();
/** Things she keeps from her birthday and Christmas, each opened full-screen. */
export type Keepsake = "letter" | "wish" | "reasons" | "coupon" | "christmas";
/** Open a keepsake (the letter if none is named). */
export const birthdayBus = bus<Keepsake | void>();

export type Toast = { id: number; title: string; body?: string; tone?: "success" | "info" | "warn" | "play"; action?: { label: string; href: string } };
export const toastBus = bus<Toast>();
let toastId = 0;
export function toast(t: Omit<Toast, "id">) { toastBus.emit({ ...t, id: ++toastId }); }

/** Opens the AI tutor panel with a prepared request about the current context. */
export type TutorRequest = { action: "hint" | "explain" | "debug" | "example" | "quiz" | "simplify" | "ask"; exerciseId?: string; text?: string; code?: string; output?: string };
export const tutorBus = bus<TutorRequest>();
