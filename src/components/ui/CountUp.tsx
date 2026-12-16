"use client";
import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";
import { motionOK } from "@/lib/motion";

/**
 * A number whose digits roll to the new value when it changes, so you see what
 * you just earned. `from` makes it roll in from that value on first show.
 * With reduced motion it simply shows the value.
 */
export function CountUp({ value, from, ms = 700, prefix = "" }: { value: number; from?: number; ms?: number; prefix?: string }) {
  const [shown, setShown] = useState(from ?? value);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(id);
  }, [value]);
  return (
    <NumberFlow value={shown} prefix={prefix} animated={motionOK()} willChange
      transformTiming={{ duration: ms, easing: "cubic-bezier(.2,.9,.3,1)" }} spinTiming={{ duration: ms, easing: "cubic-bezier(.2,.9,.3,1)" }}
      className="tabular-nums" format={{ useGrouping: true }} />
  );
}
