"use client";
import { useSyncExternalStore } from "react";
import { christmasEnvelopeWaiting, christmasLetterOpen, envelopeWaiting, hatDay, keepsakesOpen, readPreviewFlag, subscribeClock } from "@/lib/birthday";
import { getLetter, subscribeLetter } from "@/lib/letter-lock";
import { useAppState } from "@/lib/store";

const noop = () => () => {};

/** Birthday mode, on her device only: the real date, or `?birthday=preview` there for testing. */
export function useBirthday() {
  const s = useAppState();
  // The letter, unlocked on her device only; null everywhere else (and until it's decrypted).
  const letter = useSyncExternalStore(subscribeLetter, getLetter, () => null);
  const preview = useSyncExternalStore(noop, readPreviewFlag, () => false);
  const hat = useSyncExternalStore(subscribeClock, () => hatDay(new Date(), preview), () => false) && !!letter;
  const waiting = useSyncExternalStore(subscribeClock, () => envelopeWaiting(s, new Date(), preview), () => false) && !!letter;
  const keepsakes = useSyncExternalStore(subscribeClock, () => keepsakesOpen(new Date(), preview), () => false) && !!letter;
  const christmas = useSyncExternalStore(subscribeClock, () => christmasLetterOpen(new Date()), () => false) && !!letter?.christmas;
  const christmasWaiting = useSyncExternalStore(subscribeClock, () => christmasEnvelopeWaiting(s, new Date()), () => false) && !!letter?.christmas;
  return { preview, hat, waiting, letter, keepsakes, christmas, christmasWaiting };
}

