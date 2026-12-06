"use client";
import { useSyncExternalStore } from "react";
import { defaultState, migrate } from "./defaults";
import { localAdapter, type StorageAdapter } from "./storage";
import type { AppState } from "./state-types";

const SERVER_STATE = defaultState();
let state: AppState = SERVER_STATE;
let hydrated = false;
let adapter: StorageAdapter = localAdapter;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function emit() { listeners.forEach((l) => l()); }

export function hydrateStore(custom?: StorageAdapter) {
  if (hydrated) return;
  if (custom) adapter = custom;
  state = migrate(adapter.load());
  hydrated = true;
  emit();
  // Keep tabs in sync.
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key && e.key.includes("pawprint")) { state = migrate(adapter.load()); emit(); }
    });
  }
}

export function getState(): AppState { return state; }
export function isHydrated() { return hydrated; }

/** Apply a mutation to a structured clone of the state and persist (debounced). */
export function update(mutator: (draft: AppState) => void) {
  const draft = structuredClone(state);
  mutator(draft);
  state = draft;
  emit();
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => adapter.save(state), 150);
}

export function replaceState(next: AppState) {
  state = next;
  adapter.save(state);
  emit();
}

export function clearAllData() {
  adapter.clear();
  state = defaultState();
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}

export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => hydrated, () => false);
}
