import { describe, expect, it } from "vitest";
import { countdownLine, festiveSeason, seasonalGreeting, sleepsUntilChristmas } from "@/lib/season";

// Noon in Toronto (UTC-5 in winter) on a date, so the phone's own time zone doesn't matter.
const at = (y: number, m: number, d: number, hourUtc = 17) => new Date(Date.UTC(y, m - 1, d, hourUtc));

describe("festive season", () => {
  it("runs from 1 December to 6 January, in Toronto", () => {
    expect(festiveSeason(at(2026, 11, 30))).toBe(false);
    expect(festiveSeason(at(2026, 12, 1))).toBe(true);
    expect(festiveSeason(at(2027, 1, 6))).toBe(true);
    expect(festiveSeason(at(2027, 1, 7))).toBe(false);
    // 1 December at 03:00 UTC is still 30 November in Toronto.
    expect(festiveSeason(new Date(Date.UTC(2026, 11, 1, 3)))).toBe(false);
  });

  it("counts sleeps until Christmas", () => {
    expect(sleepsUntilChristmas(at(2026, 12, 13))).toBe(12);
    expect(sleepsUntilChristmas(at(2026, 12, 24))).toBe(1);
    expect(sleepsUntilChristmas(at(2026, 12, 25))).toBe(0);
    expect(sleepsUntilChristmas(at(2026, 12, 26))).toBeNull();
    expect(sleepsUntilChristmas(at(2027, 1, 2))).toBeNull();
    expect(countdownLine(at(2026, 12, 13))).toBe("12 sleeps until Christmas");
    expect(countdownLine(at(2026, 12, 24))).toBe("One more sleep until Christmas");
    expect(countdownLine(at(2026, 12, 25))).toBeNull();
  });

  it("greets on the special days only", () => {
    expect(seasonalGreeting(at(2026, 12, 13))).toBeNull();
    expect(seasonalGreeting(at(2026, 12, 24))).toBe("Happy Christmas Eve");
    expect(seasonalGreeting(at(2026, 12, 25))).toBe("Merry Christmas");
    expect(seasonalGreeting(at(2027, 1, 1))).toBe("Happy New Year");
  });
});
