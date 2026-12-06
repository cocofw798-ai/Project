"use client";
import { useEffect, useState } from "react";
import { toastBus, type Toast } from "@/lib/events";
import { Icon, cx } from "@/components/ui";

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => toastBus.on((t) => {
    setItems((xs) => [...xs.slice(-2), t]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== t.id)), 5200);
  }), []);
  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={cx("fade-in pointer-events-auto flex gap-3 rounded-xl border bg-surface p-3.5 shadow-lg", t.tone === "success" ? "border-success/40" : "border-border")}>
          <span className={cx("mt-0.5", t.tone === "success" ? "text-success" : "text-accent-text")}><Icon name={t.tone === "success" ? "trophy" : "sparkle"} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{t.title}</p>
            {t.body && <p className="text-xs text-muted mt-0.5">{t.body}</p>}
          </div>
          <button aria-label="Dismiss" className="text-subtle hover:text-fg" onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))}><Icon name="x" className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  );
}
