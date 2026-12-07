import { describe, expect, it } from "vitest";
import { defaultState } from "@/lib/defaults";
import { LETTER, envelopeWaiting, hatDay, isBirthday, torontoDate } from "@/lib/birthday";

// Times are given in UTC; Toronto is UTC−5 in December.
const utc = (d: number, h: number, m = 0, mo = 11, y = 2026) => new Date(Date.UTC(y, mo, d, h, m));

describe("birthday", () => {
  it("goes by the date in Toronto, whatever the phone's time zone", () => {
    expect(torontoDate(utc(8, 4, 59))).toEqual({ year: 2026, month: 11, day: 7 }); // 23:59 on the 7th in Toronto
    expect(torontoDate(utc(8, 5, 0))).toEqual({ year: 2026, month: 11, day: 8 }); // midnight in Toronto
    expect(isBirthday(utc(8, 4, 59))).toBe(false);
    expect(isBirthday(utc(8, 5, 0))).toBe(true);
    expect(isBirthday(utc(9, 4, 59))).toBe(true); // 23:59 on the 8th in Toronto
    expect(isBirthday(utc(9, 5, 0))).toBe(false);
    expect(isBirthday(utc(8, 17, 0, 11, 2027))).toBe(true); // every year
    expect(hatDay(utc(10, 12))).toBe(false);
    expect(hatDay(utc(1, 12, 0, 5), true)).toBe(true);
  });

  it("the envelope arrives at midnight in Toronto and waits until opened, for two weeks at most", () => {
    const s = defaultState();
    expect(envelopeWaiting(s, utc(8, 4, 59))).toBe(false);
    expect(envelopeWaiting(s, utc(8, 5, 0))).toBe(true);
    expect(envelopeWaiting(s, utc(12, 12))).toBe(true);
    expect(envelopeWaiting(s, utc(23, 12))).toBe(false);
    s.birthday.openedAt = utc(8, 14).toISOString();
    expect(envelopeWaiting(s, utc(8, 15))).toBe(false);
    expect(envelopeWaiting(s, utc(8, 15), true)).toBe(true);
  });

  it("the letter is all there", () => {
    expect(LETTER.greeting).toContain("Friend");
    expect(LETTER.paragraphs.join(" ")).toContain("John Pork and Timmy Cheese");
    expect(LETTER.closing).toBe("[closing removed]");
  });
});
