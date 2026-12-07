"use client";
import { useSyncExternalStore } from "react";
import { envelopeWaiting, hatDay, readPreviewFlag } from "@/lib/birthday";
import { useAppState } from "@/lib/store";

const noop = () => () => {};
/** Rechecks the date once a minute, so the day turning over is noticed. */
function subscribeMinute(cb: () => void) {
  const id = window.setInterval(cb, 60_000);
  return () => window.clearInterval(id);
}

/** Birthday mode in this tab: `?birthday=preview` (testing) or the real date. */
export function useBirthday() {
  const s = useAppState();
  const preview = useSyncExternalStore(noop, readPreviewFlag, () => false);
  const hat = useSyncExternalStore(subscribeMinute, () => hatDay(new Date(), preview), () => false);
  const waiting = useSyncExternalStore(subscribeMinute, () => envelopeWaiting(s, new Date(), preview), () => false);
  return { preview, hat, waiting };
}

