import { describe, expect, it } from "vitest";
import { defaultState } from "@/lib/defaults";
import { LETTER, envelopeWaiting, hatDay, isBirthday } from "@/lib/birthday";

describe("birthday", () => {
  it("is 8 December on the phone's own clock, every year", () => {
    expect(isBirthday(new Date(2026, 11, 8, 0, 1))).toBe(true);
    expect(isBirthday(new Date(2026, 11, 8, 23, 59))).toBe(true);
    expect(isBirthday(new Date(2026, 11, 7, 23, 59))).toBe(false);
    expect(isBirthday(new Date(2027, 11, 8, 12))).toBe(true);
    expect(hatDay(new Date(2026, 11, 9))).toBe(false);
    expect(hatDay(new Date(2026, 5, 1), true)).toBe(true);
  });

  it("the envelope waits from the birthday until it is opened, for two weeks at most", () => {
    const s = defaultState();
    expect(envelopeWaiting(s, new Date(2026, 11, 7, 23))).toBe(false);
    expect(envelopeWaiting(s, new Date(2026, 11, 8, 7))).toBe(true);
    expect(envelopeWaiting(s, new Date(2026, 11, 12))).toBe(true);
    expect(envelopeWaiting(s, new Date(2026, 11, 23))).toBe(false);
    s.birthday.openedAt = new Date(2026, 11, 8, 9).toISOString();
    expect(envelopeWaiting(s, new Date(2026, 11, 8, 10))).toBe(false);
    expect(envelopeWaiting(s, new Date(2026, 11, 8, 10), true)).toBe(true);
  });

  it("the letter is all there", () => {
    expect(LETTER.greeting).toContain("Friend");
    expect(LETTER.paragraphs.join(" ")).toContain("John Pork and Timmy Cheese");
    expect(LETTER.closing).toBe("[closing removed]");
  });
});
