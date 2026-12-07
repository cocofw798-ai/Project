// Encrypts a private letter so the site's code only holds ciphertext.
// Usage: LETTER_KEY=<secret> node scripts/seal-letter.mjs <letter.json>
// The JSON and the key must never be committed. Prints the sealed object to paste into src/lib/letter-lock.ts.
import { readFileSync } from "node:fs";

const secret = process.env.LETTER_KEY;
const file = process.argv[2];
if (!secret || !file) { console.error("LETTER_KEY=<secret> node scripts/seal-letter.mjs <letter.json>"); process.exit(1); }
const plain = new TextEncoder().encode(JSON.stringify(JSON.parse(readFileSync(file, "utf8"))));
const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
const iv = crypto.getRandomValues(new Uint8Array(12));
const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
const b64 = (u) => Buffer.from(u).toString("base64");
console.log(JSON.stringify({ iv: b64(iv), data: b64(data) }));
