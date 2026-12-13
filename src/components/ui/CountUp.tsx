"use client";
import { useEffect, useRef, useState } from "react";
import { motionOK } from "@/lib/motion";

/**
 * A number that counts to its new value when it changes, so you see what you
 * just earned. With reduced motion it simply shows the value.
 */
export function CountUp({ value, from, ms = 700, prefix = "" }: { value: number; from?: number; ms?: number; prefix?: string }) {
  const [shown, setShown] = useState(from ?? value);
  const last = useRef(from ?? value);
  useEffect(() => {
    const start = last.current;
    last.current = value;
    if (start === value) return;
    const dur = motionOK() ? ms : 0;
    const t0 = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1;
      const eased = 1 - (1 - k) ** 3;
      setShown(Math.round(start + (value - start) * eased));
      if (k < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value, ms]);
  return <span className="tabular-nums">{prefix}{shown}</span>;
}
