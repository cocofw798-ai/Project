import { beforeEach, describe, expect, it } from "vitest";
import { defaultState } from "@/lib/defaults";
import { getState, replaceState } from "@/lib/store";
import { finishPhaseIfDue, focusToday, formatClock, pauseTimer, resumeTimer, setLengths, startFocus, stopTimer, timeLeft } from "@/lib/timer";
import { treatsLeft, STARTER_TREATS } from "@/lib/toys";

const T0 = Date.parse("2026-12-07T10:00:00");
const MIN = 60_000;

describe("study timer", () => {
  beforeEach(() => replaceState(defaultState()));

  it("formats the clock, rounding up to the next second", () => {
    expect(formatClock(25 * MIN)).toBe("25:00");
    expect(formatClock(61_000)).toBe("1:01");
    expect(formatClock(400)).toBe("0:01");
    expect(formatClock(0)).toBe("0:00");
  });

  it("runs a focus block, then a break, then stops", () => {
    setLengths(25, 5);
    startFocus(T0);
    expect(getState().timer.phase).toBe("focus");
    expect(timeLeft(getState().timer, T0 + 10 * MIN)).toBe(15 * MIN);
    expect(finishPhaseIfDue(T0 + 24 * MIN)).toBeNull();

    expect(finishPhaseIfDue(T0 + 25 * MIN)).toBe("focus");
    const t = getState().timer;
    expect(t.phase).toBe("break");
    expect(t.done).toBe(1);
    expect(t.minutes).toBe(25);
    expect(focusToday(getState(), new Date(T0))).toBe(1);
    expect(timeLeft(t, T0 + 26 * MIN)).toBe(4 * MIN);

    expect(finishPhaseIfDue(T0 + 30 * MIN)).toBe("break");
    expect(getState().timer.phase).toBe("idle");
  });

  it("pausing freezes the time left", () => {
    startFocus(T0);
    pauseTimer(T0 + 5 * MIN);
    expect(timeLeft(getState().timer, T0 + 60 * MIN)).toBe(20 * MIN);
    expect(finishPhaseIfDue(T0 + 60 * MIN)).toBeNull();
    resumeTimer(T0 + 60 * MIN);
    expect(finishPhaseIfDue(T0 + 79 * MIN)).toBeNull();
    expect(finishPhaseIfDue(T0 + 80 * MIN)).toBe("focus");
  });

  it("a block that ended long ago is counted without an old break", () => {
    startFocus(T0);
    expect(finishPhaseIfDue(T0 + 3 * 60 * MIN)).toBe("focus");
    expect(getState().timer.phase).toBe("idle");
    expect(getState().timer.done).toBe(1);
  });

  it("ending early counts nothing", () => {
    startFocus(T0);
    stopTimer();
    expect(getState().timer).toMatchObject({ phase: "idle", done: 0, minutes: 0 });
  });

  it("each finished block earns a treat", () => {
    startFocus(T0);
    finishPhaseIfDue(T0 + 25 * MIN);
    expect(treatsLeft(getState())).toBe(STARTER_TREATS + 1);
  });
});
