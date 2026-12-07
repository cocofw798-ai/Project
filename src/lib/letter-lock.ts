/**
 * The birthday letter is private. The site's code holds it only encrypted
 * (AES-GCM, key = SHA-256 of a secret). The secret is in one personal link,
 * /?for=<secret>, and nowhere in this repository. Opening that link on a device
 * checks the secret by decrypting the letter, and only then remembers it on
 * that device. Every birthday feature (envelope, hats, greeting, name, preview)
 * is shown only on a device that holds a valid secret.
 */

export type Letter = { name: string; greeting: string; paragraphs: string[]; closing: string };
export type Sealed = { iv: string; data: string };

/** Produced by scripts/seal-letter.mjs. */
export const SEALED_LETTER: Sealed = {"iv":"1wCIAX9yKHM1KT4X","data":"FGYLp4/h6nbbCuB4NDD+kutgeRQuAGkkbc+Nq1Tmqhvqf4Nnn1I0q7G/DXIK97db0NPtzzlylXgph2h+K5kj9b/rRvYE04N9r1SIewq4LiJ8oxbeO98z3Cl75tdnZrBB8xFzo6HPQNjojkltVjNiYq1pSRED0GLI6UdK6AptFxRwdO9paVuexQsp/TFIW4CKju5JPq4DeVbtNR3GKfluJJgZd4QKU5uFJw4vDUFADpfqFUpcqjcHqIW1O5L1H6J8t+9knIZtWqqh2JE3iABt8BRRXTqmyi5bn3+QegqiRfzkUpsWpbsp9n3lLFjbel3e3QVBJss29FKlGwvy4OyPUHhD4N25vIQDHL7dNiE8ENz55WyDuw1BMhElEc+Kbe6US+bZ718dm51lVk5vuuXiaQSkLvgAmbfLl27NzgmMSoyKFfcrs4MvZGsR7jpIEyCwVMLUaDPG2lCAn9jBzFxY0GCFyS6pMP3Wucbv6eVSztUup8GFyRgjGWhTZMzcr2/w3PDlWs8RA2fwNKmzEWcDxuT0BcdQIn9DwaZhKoxdS/6WWkTqZLEmeofDf6wGaWKXWSrMtF/gdJCPmqS2LViad4gZ2oLRfvtnhDxVeYfL+TSchJFwjZuoySdl2wfvpUjMpMfrJUnQR2LWMGfsYqbrTzmaxNNA9D4Kf1pNugVPaBHZaSn4JfLOZkfXuIkElOkb/IepiG8+Cj7ohy00KWEfN9H9KywsqAOVbfEfQYU1rjMLjzbRnnvm0K2LmFPK/9T3DHU8/q40oJO669Johj/WSjsYlsldXD/LgVidhZx25a+WLBoRC/E2m7rh3FYDOcCrPTsLwpyAgdkefU2XbWLJ5ZhkI/ZFlvx7RheaK+B077wPQ/qb8FjQcv1GLChQWypZRbgCIPwfEhDPkdzSGd9+cU9o7xKTdJ31BaJkswMcfHiFUwYK+DMOqT7dS2JqDoEcW/OCKBXaMz4jdw8y0/hVOmQ6kV8j9fx9HsTWNN9Q5zCFglhNHNkKuhyokGJKsrxZf07IPxnktzlAHdk+aR0JXNvB3JvGxGC12IiL6F0kQfygbNX9ZcLZtYeeF4+0+fkCsE7uu2Tgy+q+g4tcHvyM7hOuX1/LY+4Y+YxN2lO4zbmF3yP+6eCykAFuvcTcKzTK5fcI0sfCvc4U97AyeM7X9x/UvUdKpjY4CUfLUhc9ZKG17mYBhyBQELjXJ0YTSB/Gg6j2sZYJvo4nCe5CZbRnxqrD0A=="};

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
