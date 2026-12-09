import { beforeEach, describe, expect, it } from "vitest";
import { defaultState, migrate } from "@/lib/defaults";
import { getState, replaceState } from "@/lib/store";
import { finishPhaseIfDue, setLengths, startFocus } from "@/lib/timer";
import { formatStudy, isStudyPage, tickStudy, totalStudySeconds, weekStart, weekStudySeconds } from "@/lib/study-time";
import { capStats, checkName, cleanStats, toPublic, weekStartToronto } from "@/server/board/logic";

const T0 = Date.parse("2026-12-09T10:00:00");
const MIN = 60_000;
const working = { path: "/lessons/es-mcu", activeAgoMs: 5_000, visible: true };

describe("study time", () => {
  beforeEach(() => replaceState(defaultState()));

  it("counts only study pages, while you're working, with the app on screen", () => {
    expect(isStudyPage("/lessons/es-mcu")).toBe(true);
    expect(isStudyPage("/path/dl-gates--practice")).toBe(true);
    expect(isStudyPage("/labs/networking")).toBe(true);
    expect(isStudyPage("/play")).toBe(false);
    expect(isStudyPage("/path")).toBe(false);
    expect(isStudyPage("/")).toBe(false);
    expect(tickStudy(15, working, new Date(T0))).toBe(15);
    expect(tickStudy(15, { ...working, path: "/play" }, new Date(T0))).toBe(0);
    expect(tickStudy(15, { ...working, activeAgoMs: 5 * MIN }, new Date(T0))).toBe(0); // walked away
    expect(tickStudy(15, { ...working, visible: false }, new Date(T0))).toBe(0);
    expect(tickStudy(3600, working, new Date(T0))).toBe(20); // the phone slept: the gap isn't counted
    expect(totalStudySeconds(getState())).toBe(35);
  });

  it("a focus block counts once, whether or not the app was open during it", () => {
    setLengths(25, 5);
    startFocus(T0);
    // Ten minutes on screen during the block (on any page, even idle) ...
    for (let i = 0; i < 40; i++) tickStudy(15, { path: "/play", activeAgoMs: 10 * MIN, visible: true }, new Date(T0));
    expect(totalStudySeconds(getState())).toBe(600);
    // ... then the block finishes: the rest is added, for 25 minutes in all.
    finishPhaseIfDue(T0 + 25 * MIN);
    expect(totalStudySeconds(getState())).toBe(25 * 60);
    expect(getState().study.block).toBeNull();
  });

  it("keeps focus minutes from before study time was tracked", () => {
    const old = defaultState() as Partial<ReturnType<typeof defaultState>>;
    delete old.study;
    old.timer = { ...defaultState().timer, minutes: 50 };
    expect(totalStudySeconds(migrate(old))).toBe(3000);
  });

  it("weeks start on Monday", () => {
    expect(weekStart(new Date("2026-12-09T10:00:00"))).toBe("2026-12-07"); // a Wednesday
    expect(weekStart(new Date("2026-12-07T00:10:00"))).toBe("2026-12-07"); // Monday itself
    expect(weekStart(new Date("2026-12-13T23:50:00"))).toBe("2026-12-07"); // Sunday
    const s = defaultState();
    s.study.days = { "2026-12-06": 100, "2026-12-07": 200, "2026-12-09": 50 };
    expect(weekStudySeconds(s, new Date("2026-12-09T12:00:00"))).toBe(250);
  });

  it("formats study time", () => {
    expect(formatStudy(0)).toBe("0m");
    expect(formatStudy(45 * 60)).toBe("45m");
    expect(formatStudy(125 * 60)).toBe("2h 05m");
  });
});

describe("leaderboard rules", () => {
  it("names: 3 to 20 letters, numbers, dots or underscores", () => {
    expect(checkName("pip_99")).toEqual({ ok: true, name: "pip_99" });
    expect(checkName("  ab_c.9  ")).toEqual({ ok: true, name: "ab_c.9" });
    expect(checkName("ab").ok).toBe(false);
    expect(checkName("x".repeat(21)).ok).toBe(false);
    expect(checkName("no spaces").ok).toBe(false);
    expect(checkName("<script>").ok).toBe(false);
    expect(checkName(42).ok).toBe(false);
  });

  it("cleans whatever a phone sends", () => {
    const s = cleanStats({ lessons: -3, seconds: 1e15, recent: { days: { "2026-12-09": 999999, "bad": 5, "2026-12-08": 60.7 }, lessons: "x" } });
    expect(s.lessons).toBe(0);
    expect(s.seconds).toBeLessThan(1e9);
    expect(s.recent.days).toEqual({ "2026-12-09": 86400, "2026-12-08": 60 });
    expect(s.recent.lessons).toEqual({});
    expect(cleanStats(null)).toEqual({ lessons: 0, seconds: 0, recent: { days: {}, lessons: {} } });
  });

  it("study time can't grow faster than the clock, and never goes down", () => {
    const prev = { lessons: 4, seconds: 1000, updated_at: new Date("2026-12-09T10:00:00Z") };
    const now = new Date("2026-12-09T10:10:00Z"); // ten minutes later
    expect(capStats(prev, { lessons: 5, seconds: 1500, recent: { days: {}, lessons: {} } }, now).seconds).toBe(1500);
    expect(capStats(prev, { lessons: 5, seconds: 999999, recent: { days: {}, lessons: {} } }, now).seconds).toBe(1000 + 600 + 300);
    expect(capStats(prev, { lessons: 0, seconds: 0, recent: { days: {}, lessons: {} } }, now)).toMatchObject({ lessons: 4, seconds: 1000 });
  });

  it("the week starts on Monday in Toronto, for everyone", () => {
    expect(weekStartToronto(new Date("2026-12-09T15:00:00Z"))).toBe("2026-12-07");
    // 02:00 UTC on Monday 14th is still Sunday evening in Toronto.
    expect(weekStartToronto(new Date("2026-12-14T02:00:00Z"))).toBe("2026-12-07");
    expect(weekStartToronto(new Date("2026-12-14T06:00:00Z"))).toBe("2026-12-14");
  });

  it("this week counts days from Monday, and never more than the total", () => {
    const row = { id: "a", name: "x", cat: "black", lessons: 3, seconds: 5000, updated_at: new Date(), recent: { days: { "2026-12-06": 4000, "2026-12-08": 600, "2026-12-09": 300 }, lessons: { "2026-12-05": 2, "2026-12-09": 1 } } };
    expect(toPublic(row, "2026-12-07")).toMatchObject({ weekSeconds: 900, weekLessons: 1, seconds: 5000, lessons: 3 });
    // Someone who hasn't opened the app since last week shows nothing this week.
    expect(toPublic(row, "2026-12-14")).toMatchObject({ weekSeconds: 0, weekLessons: 0 });
  });
});
