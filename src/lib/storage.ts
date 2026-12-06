import { BRAND } from "@/config/brand";
import type { AppState } from "./state-types";

/**
 * Persistence boundary. Guest mode uses localStorage; a server-backed adapter
 * (e.g. Supabase/Postgres, see db/schema.sql) can implement the same interface.
 */
export interface StorageAdapter {
  load(): unknown;
  save(state: AppState): void;
  clear(): void;
}

export const localAdapter: StorageAdapter = {
  load() {
    try {
      const raw = window.localStorage.getItem(BRAND.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      window.localStorage.setItem(BRAND.storageKey, JSON.stringify(state));
    } catch {
      /* storage full or disabled: progress stays in memory for this session */
    }
  },
  clear() {
    try { window.localStorage.removeItem(BRAND.storageKey); } catch { /* ignore */ }
  },
};
