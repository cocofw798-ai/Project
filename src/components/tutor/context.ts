"use client";
import { useEffect } from "react";
import type { RunResult } from "@/lib/execution/types";
import type { TutorContext } from "@/server/ai/types";

/** What the learner is currently looking at; pages register it so the tutor gets relevant context. */
let current: TutorContext = {};
const lastOutput = new Map<string, string>();
const lastRun = new Map<string, { code: string; result: RunResult }>();

export function getTutorContext() { return current; }
export function useTutorContext(ctx: TutorContext) {
  const key = JSON.stringify(ctx);
  useEffect(() => {
    current = JSON.parse(key);
    return () => { current = {}; };
  }, [key]);
}
export function setLastOutput(key: string, text: string) { lastOutput.set(key, text.slice(0, 6000)); }
export function getLastOutput(key: string) { return lastOutput.get(key); }
/** The latest real run of an editor, with the exact code that ran (for the built-in tutor). */
export function setLastRun(key: string, code: string, result: RunResult) { lastRun.set(key, { code, result }); }
export function getLastRun(key: string) { return lastRun.get(key); }
