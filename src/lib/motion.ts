"use client";
/**
 * Motion that answers something the learner did. Everything here checks the
 * reduced-motion setting (the app's own, then the system's) and does nothing
 * when motion is off.
 */
export function motionOK(): boolean {
  if (typeof window === "undefined") return false;
  const pref = document.documentElement.dataset.reducedMotion;
  if (pref === "on") return false;
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A small sideways nudge: "not quite", without drama. */
export function nudge(el: Element | null) {
  if (!el || !motionOK()) return;
  el.animate(
    [{ transform: "translateX(0)" }, { transform: "translateX(-5px)" }, { transform: "translateX(4px)" }, { transform: "translateX(-2px)" }, { transform: "translateX(0)" }],
    { duration: 360, easing: "ease-out" },
  );
}

/** A ring of colour that swells out from an element and fades: "that's right". */
export function glow(el: Element | null, color = "var(--success)") {
  if (!el || !motionOK()) return;
  el.animate(
    [{ boxShadow: `0 0 0 0 color-mix(in oklab, ${color} 45%, transparent)` }, { boxShadow: `0 0 0 10px color-mix(in oklab, ${color} 0%, transparent)` }],
    { duration: 700, easing: "cubic-bezier(.2,.7,.3,1)" },
  );
}
