import { describe, expect, it } from "vitest";
import { ADVENT, adventDoorsOpen } from "@/components/festive/Advent";

// Noon UTC keeps every date on the same day in Toronto.
const at = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d, 17));

describe("advent calendar", () => {
  it("has one door for each day from 1 to 24 December", () => {
    expect(ADVENT).toHaveLength(24);
    for (const d of ADVENT) expect(d.text.length).toBeGreaterThan(20);
  });
  it("opens doors up to today's date in December", () => {
    expect(adventDoorsOpen(at(2026, 11, 1))).toBe(1);
    expect(adventDoorsOpen(at(2026, 11, 13))).toBe(13);
    expect(adventDoorsOpen(at(2026, 11, 25))).toBe(24);
  });
  it("keeps every door open until 6 January, then closes", () => {
    expect(adventDoorsOpen(at(2027, 0, 6))).toBe(24);
    expect(adventDoorsOpen(at(2027, 0, 7))).toBe(0);
    expect(adventDoorsOpen(at(2027, 5, 1))).toBe(0);
    expect(adventDoorsOpen(at(2027, 5, 1), true)).toBe(24);
  });
});
