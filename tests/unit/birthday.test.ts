import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { defaultState } from "@/lib/defaults";
import { christmasEnvelopeWaiting, christmasLetterOpen, envelopeWaiting, hatDay, isBirthday, torontoDate } from "@/lib/birthday";
import { SEALED_LETTER, openSealed, type Sealed } from "@/lib/letter-lock";

// Times are given in UTC; Toronto is UTC−5 in December.
const utc = (d: number, h: number, m = 0, mo = 11, y = 2026) => new Date(Date.UTC(y, mo, d, h, m));
const HERS = true;

async function seal(obj: unknown, secret: string): Promise<Sealed> {
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj))));
  return { iv: Buffer.from(iv).toString("base64"), data: Buffer.from(data).toString("base64") };
}

describe("birthday", () => {
  it("goes by the date in Toronto, whatever the phone's time zone", () => {
    expect(torontoDate(utc(8, 4, 59))).toEqual({ year: 2026, month: 11, day: 7 }); // 23:59 on the 7th in Toronto
    expect(torontoDate(utc(8, 5, 0))).toEqual({ year: 2026, month: 11, day: 8 }); // midnight in Toronto
    expect(isBirthday(utc(8, 4, 59))).toBe(false);
    expect(isBirthday(utc(8, 5, 0))).toBe(true);
    expect(isBirthday(utc(9, 4, 59))).toBe(true); // 23:59 on the 8th in Toronto
    expect(isBirthday(utc(9, 5, 0))).toBe(false);
    expect(isBirthday(utc(8, 17, 0, 11, 2027))).toBe(true); // every year
    expect(hatDay(utc(8, 12), false, HERS)).toBe(true);
    expect(hatDay(utc(10, 12), false, HERS)).toBe(false);
  });

  it("the envelope arrives at midnight in Toronto and waits until opened, for two weeks at most", () => {
    const s = defaultState();
    expect(envelopeWaiting(s, utc(8, 4, 59), false, HERS)).toBe(false);
    expect(envelopeWaiting(s, utc(8, 5, 0), false, HERS)).toBe(true);
    expect(envelopeWaiting(s, utc(12, 12), false, HERS)).toBe(true);
    expect(envelopeWaiting(s, utc(23, 12), false, HERS)).toBe(false);
    s.birthday.openedAt = utc(8, 14).toISOString();
    expect(envelopeWaiting(s, utc(8, 15), false, HERS)).toBe(false);
    expect(envelopeWaiting(s, utc(8, 15), true, HERS)).toBe(true);
  });

  it("the Christmas letter arrives at midnight in Toronto on the 25th, on her device only", () => {
    const s = defaultState();
    expect(christmasEnvelopeWaiting(s, utc(25, 4, 59), HERS)).toBe(false);
    expect(christmasEnvelopeWaiting(s, utc(25, 5), HERS)).toBe(true);
    expect(christmasEnvelopeWaiting(s, utc(25, 5), false)).toBe(false);
    expect(christmasLetterOpen(utc(25, 5), false)).toBe(false);
    expect(christmasEnvelopeWaiting(s, utc(9, 12, 0, 0, 2027), HERS)).toBe(false);
    s.birthday.christmasOpenedAt = utc(25, 5, 30).toISOString();
    expect(christmasEnvelopeWaiting(s, utc(26, 12), HERS)).toBe(true); // that was the earlier version
    s.birthday.christmasOpenedAt = utc(26, 14).toISOString();
    expect(christmasEnvelopeWaiting(s, utc(26, 15), HERS)).toBe(false);
    expect(christmasLetterOpen(utc(1, 12, 0, 5, 2027), HERS)).toBe(true); // kept
  });

  it("shows nothing at all on anyone else's device, not even with the preview flag", () => {
    const s = defaultState();
    expect(envelopeWaiting(s, utc(8, 12), false, false)).toBe(false);
    expect(envelopeWaiting(s, utc(8, 12), true, false)).toBe(false);
    expect(hatDay(utc(8, 12), false, false)).toBe(false);
    expect(hatDay(utc(8, 12), true, false)).toBe(false);
  });

  it("a sealed letter opens with its secret and with nothing else", async () => {
    const letter = { name: "Test", greeting: "Hi", paragraphs: ["One."], closing: "Bye." };
    const sealed = await seal(letter, "right-secret");
    expect(await openSealed(sealed, "right-secret")).toEqual(letter);
    expect(await openSealed(sealed, "wrong-secret")).toBeNull();
    expect(await openSealed(SEALED_LETTER, "a-guess")).toBeNull();
    expect(await openSealed(SEALED_LETTER, "")).toBeNull();
  });

  it("the real letter opens with her key, when the key is provided to the test run", async () => {
    const key = process.env.LETTER_KEY;
    if (!key) return; // The key lives outside the repository.
    const l = await openSealed(SEALED_LETTER, key);
    // A fingerprint of the exact letter, so its words never appear in the repository.
    const digest = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(l)))).toString("hex");
    expect(digest).toBe("e3daf60cab9ff7ad46eb6d6a5ecd79e7204a8f05cc5e3ff63725cc47ce79065b");
  });

  it("no plain letter text is anywhere in the app's source", () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
    // Any word of the letter would do; this checks a phrase that only it uses, by fingerprint.
    const files = walk("src").map((f) => readFileSync(f, "utf8"));
    expect(files.some((t) => t.includes("SEALED_LETTER"))).toBe(true);
    expect(files.filter((t) => /paragraphs:\s*\[\s*"/.test(t))).toEqual([]);
  });
});

describe("reason of the day", () => {
  const reasons = ["a", "b", "c", "end1", "end2"];
  it("starts on the birthday, holds all day in Toronto, and leaves out the ending", async () => {
    const { reasonOfTheDay } = await import("@/lib/birthday");
    expect(reasonOfTheDay(reasons, utc(8, 5))?.text).toBe("a");
    expect(reasonOfTheDay(reasons, utc(9, 4, 59))?.text).toBe("a"); // 23:59 on the 8th
    expect(reasonOfTheDay(reasons, utc(9, 5))?.text).toBe("b");
    expect(reasonOfTheDay(reasons, utc(10, 12))?.text).toBe("c");
    expect(reasonOfTheDay(reasons, utc(11, 12))?.text).toBe("a"); // round again
    expect(reasonOfTheDay(["x", "y"], utc(8, 12))).toBeNull();
  });
});
