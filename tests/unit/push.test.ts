import { describe, expect, it } from "vitest";
import { CAT_NOTES, pickNote } from "@/lib/cat-notes";
import { cleanInfo, cleanSub, dueNote, localNow, type SubInfo } from "@/server/push/logic";

describe("cat notes", () => {
  for (const [cat, kinds] of Object.entries(CAT_NOTES)) {
    it(`${cat} has at least 20 daily messages, all different`, () => {
      expect(kinds.daily.length).toBeGreaterThanOrEqual(20);
      const all = [...kinds.daily, ...kinds.streak, ...kinds.comeback];
      expect(new Set(all).size).toBe(all.length);
      for (const m of all) expect(m.length).toBeLessThan(180);
    });
  }
  it("picks by seed and wraps", () => {
    expect(pickNote("black", "daily", 0)).toBe(CAT_NOTES.black.daily[0]);
    expect(pickNote("black", "daily", CAT_NOTES.black.daily.length)).toBe(CAT_NOTES.black.daily[0]);
  });
});

const base: SubInfo = { cat: "orange", name: "", hour: 18, tz: "America/Toronto", streak: 0, lastStudy: "", lastOpen: "2026-12-16" };
const at = (iso: string) => new Date(iso);

describe("push logic", () => {
  it("reads local time in a zone", () => {
    expect(localNow("America/Toronto", at("2026-12-16T23:30:00Z"))).toEqual({ date: "2026-12-16", hour: 18 });
  });
  it("waits for the chosen hour and sends once a day", () => {
    expect(dueNote(base, "", 0, at("2026-12-16T22:00:00Z"))).toBeNull();
    const n = dueNote(base, "", 0, at("2026-12-16T23:30:00Z"));
    expect(n?.kind).toBe("daily");
    expect(n?.title).toBe("Marmalade");
    expect(dueNote(base, "2026-12-16", 0, at("2026-12-16T23:30:00Z"))).toBeNull();
  });
  it("chooses streak and comeback messages", () => {
    const now = at("2026-12-16T23:30:00Z");
    expect(dueNote({ ...base, streak: 4, lastStudy: "2026-12-15" }, "", 0, now)?.kind).toBe("streak");
    expect(dueNote({ ...base, streak: 4, lastStudy: "2026-12-16" }, "", 0, now)?.kind).toBe("daily");
    expect(dueNote({ ...base, lastOpen: "2026-12-10" }, "", 0, now)?.kind).toBe("comeback");
    expect(dueNote({ ...base, name: "Biscuit" }, "", 0, now)?.title).toBe("Biscuit");
  });
  it("cleans what phones send", () => {
    expect(cleanSub({ endpoint: "http://x", keys: { p256dh: "a", auth: "b" } })).toBeNull();
    expect(cleanSub({ endpoint: "https://push.example/x", keys: { p256dh: "a", auth: "b" } })?.endpoint).toBe("https://push.example/x");
    const i = cleanInfo({ cat: "dog", hour: 40, tz: "Mars/Base", streak: -2, lastOpen: "nope" });
    expect(i).toMatchObject({ cat: "black", hour: 18, tz: "America/Toronto", streak: 0, lastOpen: "" });
  });
});
