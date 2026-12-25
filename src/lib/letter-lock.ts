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
export const SEALED_LETTER: Sealed = {"iv":"uJhygtvvTZIys6zo","data":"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"};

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
