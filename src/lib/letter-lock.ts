/**
 * The birthday letter is private. The site's code holds it only encrypted
 * (AES-GCM, key = SHA-256 of a secret). The secret is in one personal link,
 * /?for=<secret>, and nowhere in this repository. Opening that link on a device
 * checks the secret by decrypting the letter, and only then remembers it on
 * that device. Every birthday feature (envelope, hats, greeting, name, preview)
 * is shown only on a device that holds a valid secret.
 */

/** The words of one letter. */
export type LetterText = { greeting: string; paragraphs: string[]; closing: string };
/** `reasons` is a separate note she can open any time after the birthday; `christmas` is a second letter, for Christmas Day. */
export type Letter = LetterText & { name: string; reasons?: string[]; christmas?: LetterText };
export type Sealed = { iv: string; data: string };

/** Produced by scripts/seal-letter.mjs. */
export const SEALED_LETTER: Sealed = {"iv":"jd90gTPOv3COJpM9","data":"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"};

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
