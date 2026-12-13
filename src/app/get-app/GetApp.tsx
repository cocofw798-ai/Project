"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { InstallApp } from "@/components/shell/InstallApp";

const APK = "/pawprint.apk";
const APK_SIZE = "3.7 MB";

/**
 * Install page for the Android app, with "Add to Home screen" as the fallback.
 * Works before onboarding, so the link can be sent to someone new.
 */
export function GetApp() {
  const [where, setWhere] = useState<"app" | "android" | "other" | null>(null);
  useEffect(() => {
    const inApp = document.referrer.startsWith("android-app://run.ample.pawprint") || matchMedia("(display-mode: standalone)").matches;
    queueMicrotask(() => setWhere(inApp ? "app" : /android/i.test(navigator.userAgent) ? "android" : "other"));
  }, []);

  return (
    <main className="fade-in mx-auto max-w-lg px-5 py-10 sm:py-16">
      <Link href="/" className="inline-flex items-center gap-2 font-display text-lg">
        <Image src="/icons/icon-192.png" alt="" width={36} height={36} unoptimized className="rounded-xl" />
        Pawprint
      </Link>
      <h1 className="h-page mt-8">Pawprint for Android</h1>
      <p className="mt-3 text-muted">Its own icon on your home screen, full screen with no browser bar, and the same progress you already have.</p>

      {where === "app" ? (
        <p className="mt-6 rounded-xl border border-border bg-surface px-4 py-3 text-sm">You’re already in the app. <Link href="/path" className="font-medium text-accent-text hover:underline">Continue your trail</Link></p>
      ) : (
        <>
          <a href={APK} download="Pawprint.apk" className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-base font-medium text-accent-fg shadow-sm hover:opacity-95 sm:w-auto sm:inline-flex">
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden><path d="M10 3v10m0 0-4-4m4 4 4-4M4 16h12" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span className="whitespace-nowrap">Download for Android</span>
          </a>
          <p className="mt-2 text-xs text-subtle">Version 1.0 · {APK_SIZE}</p>
          {where === "other" && <p className="mt-2 text-sm text-subtle">This file is for Android phones. Open this page on the phone to download it there.</p>}

          <h2 className="mt-10 font-display text-xl">Installing it</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
            <li>Tap <strong>Download for Android</strong>. If the browser warns that the file could be harmful, tap <strong>Download anyway</strong>. It’s only Pawprint.</li>
            <li>Open the downloaded file from the notification, or from <strong>My Files › Downloads</strong>.</li>
            <li>If the phone asks, allow your browser (or My Files) to <strong>install unknown apps</strong>, go back, then tap <strong>Install</strong>.</li>
            <li>If Play Protect says it doesn’t recognise the developer, tap <strong>More details › Install anyway</strong>. The app isn’t from the Play Store, so it says this for any app installed this way.</li>
          </ol>
        </>
      )}

      <h2 className="mt-10 font-display text-xl">Didn’t work? Add it to your home screen</h2>
      <p className="mt-2 text-sm text-muted">This gives you nearly the same thing, with no download.</p>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
        <li>Open <strong>pawprint.ample.run</strong> in Chrome or Samsung Internet.</li>
        <li>Tap the menu (<strong>⋮</strong> in Chrome, <strong>≡</strong> in Samsung Internet).</li>
        <li>Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>, then <strong>Add</strong>.</li>
      </ol>
      <div className="mt-4"><InstallApp buttonOnly /></div>

      <p className="mt-10 text-xs text-subtle">Your progress is saved in the phone’s browser. The app runs in that same browser, so nothing you’ve done is lost. If you study in more than one browser, use Settings › Export my data to move your progress.</p>
    </main>
  );
}
