/**
 * The birthday letter is private. The site's code holds it only encrypted
 * (AES-GCM, key = SHA-256 of a secret). The secret is in one personal link,
 * /?for=<secret>, and nowhere in this repository. Opening that link on a device
 * checks the secret by decrypting the letter, and only then remembers it on
 * that device. Every birthday feature (envelope, hats, greeting, name, preview)
 * is shown only on a device that holds a valid secret.
 */

/** `reasons` is a separate note she can open any time after the birthday. */
export type Letter = { name: string; greeting: string; paragraphs: string[]; closing: string; reasons?: string[] };
export type Sealed = { iv: string; data: string };

/** Produced by scripts/seal-letter.mjs. */
export const SEALED_LETTER: Sealed = {"iv":"EDcpBW97pvi4q/9e","data":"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"};

const KEY_STORAGE = "pawprint.letterKey";

// Read the link straight away, before any redirect (to onboarding, say) can drop the query string.
const initialSecret = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("for");

const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Decrypt a sealed letter with a secret. Null if the secret is wrong. */
export async function openSealed(sealed: Sealed, secret: string): Promise<Letter | null> {
  try {
    const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
    const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(sealed.iv) }, key, fromB64(sealed.data));
    const l = JSON.parse(new TextDecoder().decode(plain)) as Letter;
    return typeof l?.name === "string" && Array.isArray(l.paragraphs) ? l : null;
  } catch {
    return null;
  }
}

function storedSecret(): string | null {
  try { return localStorage.getItem(KEY_STORAGE); } catch { return null; }
}

/** Is this her device? (A secret is only stored after it has opened the letter.) */
export function isHerDevice(): boolean {
  return typeof window !== "undefined" && !!storedSecret();
}

let letter: Letter | null = null;
let started = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Check the personal link (if this visit came from it) and unlock the letter on her device. */
export function startLetterLock() {
  if (started || typeof window === "undefined") return;
  started = true;
  void (async () => {
    if (initialSecret) {
      const opened = await openSealed(SEALED_LETTER, initialSecret);
      if (opened) { try { localStorage.setItem(KEY_STORAGE, initialSecret); } catch { /* private mode */ } }
      // Take the secret out of the address bar either way.
      const url = new URL(window.location.href);
      if (url.searchParams.has("for")) { url.searchParams.delete("for"); history.replaceState(history.state, "", url.pathname + url.search + url.hash); }
    }
    const secret = storedSecret();
    letter = secret ? await openSealed(SEALED_LETTER, secret) : null;
    notify();
  })();
}

export function subscribeLetter(cb: () => void) {
  listeners.add(cb);
  startLetterLock();
  return () => { listeners.delete(cb); };
}
export const getLetter = () => letter;

/** For a backup file: the secret this device holds, if any. */
export function backupSecret(): string | null {
  return typeof window === "undefined" ? null : storedSecret();
}

/** Restoring a backup on a new phone: the secret is kept only if it really opens the letter. */
export async function restoreSecret(secret: string): Promise<boolean> {
  const opened = await openSealed(SEALED_LETTER, secret);
  if (!opened) return false;
  try { localStorage.setItem(KEY_STORAGE, secret); } catch { return false; }
  letter = opened;
  notify();
  return true;
}
