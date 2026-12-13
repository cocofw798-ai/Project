"use client";
import { useSyncExternalStore } from "react";
import { subscribeClock } from "@/lib/birthday";
import { festiveSeason, readFestivePreview } from "@/lib/season";
import { useAppState } from "@/lib/store";

const noop = () => () => {};

/** Is it the festive season (or a preview of it)? Re-checked as the clock moves. */
export function useSeason(): boolean {
  const preview = useSyncExternalStore(noop, readFestivePreview, () => false);
  const season = useSyncExternalStore(subscribeClock, () => festiveSeason(new Date()), () => false);
  return season || preview;
}

/** The festive look, as the learner has it set: decorations, and falling snow. */
export function useFestive() {
  const s = useAppState();
  const season = useSeason();
  const f = s.prefs.festive ?? { decorations: true, snow: true };
  const on = season && f.decorations;
  return { season, on, snow: on && f.snow };
}
