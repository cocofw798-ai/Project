"use client";
import { useSyncExternalStore } from "react";
import { envelopeWaiting, hatDay, readPreviewFlag, subscribeClock } from "@/lib/birthday";
import { useAppState } from "@/lib/store";

const noop = () => () => {};

/** Birthday mode in this tab: `?birthday=preview` (testing) or the real date. */
export function useBirthday() {
  const s = useAppState();
  const preview = useSyncExternalStore(noop, readPreviewFlag, () => false);
  const hat = useSyncExternalStore(subscribeClock, () => hatDay(new Date(), preview), () => false);
  const waiting = useSyncExternalStore(subscribeClock, () => envelopeWaiting(s, new Date(), preview), () => false);
  return { preview, hat, waiting };
}

