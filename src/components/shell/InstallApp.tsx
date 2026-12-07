"use client";
import { useEffect, useState } from "react";
import { BRAND } from "@/config/brand";
import { Button } from "@/components/ui";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** Browser-provided install flow. Only offers what the current browser actually supports. */
export function InstallApp({ buttonOnly = false }: { /** Show only the one-tap install button, when the browser offers one. */ buttonOnly?: boolean } = {}) {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "other" | null>(null);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as InstallEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    queueMicrotask(() => { setInstalled(standalone); setPlatform(ios ? "ios" : "other"); });
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (buttonOnly && (installed || !deferred)) return null;
  if (installed) return <p className="text-sm text-muted">You’re using the installed app. It opens in its own window and works offline for pages you’ve visited.</p>;
  if (deferred) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={async () => { await deferred.prompt(); const { outcome } = await deferred.userChoice; if (outcome === "accepted") setInstalled(true); setDeferred(null); }}>Install {BRAND.name}</Button>
        <span className="text-sm text-muted">Adds it to your home screen or app list, in its own window.</span>
      </div>
    );
  }
  if (platform === "ios") return <p className="text-sm text-muted">On iPhone or iPad: open this site in Safari, tap the Share button, then <strong>Add to Home Screen</strong>.</p>;
  return <p className="text-sm text-muted">Use your browser’s menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>. (Your browser hasn’t offered a one-tap install here, which is usual if it’s already installed or the browser doesn’t support it.)</p>;
}
