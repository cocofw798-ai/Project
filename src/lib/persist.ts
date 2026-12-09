"use client";
import { migrate } from "./defaults";
import { setBoardAccount } from "./board";
import { restoreSecret } from "./letter-lock";
import { replaceState } from "./store";
/**
 * Progress lives in this browser's storage. Browsers may clear a site's storage
 * when the phone runs low on space, unless the site is marked persistent.
 * Chrome grants that without a prompt for installed apps (and sites you use a
 * lot), so the installed app asks quietly on start; elsewhere Settings offers it.
 */
export type StorageSafety = "persistent" | "best-effort" | "unsupported";

export async function storageSafety(): Promise<StorageSafety> {
  try {
    if (!navigator.storage?.persisted) return "unsupported";
    return (await navigator.storage.persisted()) ? "persistent" : "best-effort";
  } catch { return "unsupported"; }
}

export async function askToKeepData(): Promise<StorageSafety> {
  try {
    if (!navigator.storage?.persist) return "unsupported";
    if (await navigator.storage.persisted()) return "persistent";
    return (await navigator.storage.persist()) ? "persistent" : "best-effort";
  } catch { return "unsupported"; }
}

/** True when running as the installed app (Android app, or added to the home screen). */
export function isInstalledApp(): boolean {
  try { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches; } catch { return false; }
}

const LAST_BACKUP = "pawprint.lastBackupAt";
export const lastBackupAt = (): string | null => { try { return localStorage.getItem(LAST_BACKUP); } catch { return null; } };
export const markBackedUp = () => { try { localStorage.setItem(LAST_BACKUP, new Date().toISOString()); } catch { /* private mode */ } };

/**
 * Restore a backup file made by Settings → Export. Replaces this device's progress;
 * a key carried in the backup comes back too. Throws with a message for the person.
 */
export async function restoreBackup(file: File): Promise<void> {
  if (file.size > 5_000_000) throw new Error("File is larger than 5 MB.");
  let raw: unknown;
  try { raw = JSON.parse(await file.text()); } catch { throw new Error("This doesn’t look like a Pawprint export."); }
  const r = raw as { schema?: unknown; profile?: unknown; letterKey?: unknown } | null;
  if (!r || typeof r !== "object" || r.schema !== 1 || !r.profile) throw new Error("This doesn’t look like a Pawprint export.");
  const { letterKey, board, ...data } = r as typeof r & { board?: unknown };
  replaceState(migrate(data));
  if (typeof letterKey === "string") await restoreSecret(letterKey);
  // The leaderboard entry comes back too, so the new phone carries on with the same name.
  const b = board as { id?: unknown; token?: unknown; name?: unknown } | undefined;
  if (b && typeof b.id === "string" && typeof b.token === "string" && typeof b.name === "string") setBoardAccount({ id: b.id, token: b.token, name: b.name });
}
