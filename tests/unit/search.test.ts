import { describe, expect, it } from "vitest";
import { search, suggestSubjects } from "@/lib/search";

describe("search", () => {
  it("finds lessons and subjects by title and concept", () => {
    expect(search("binary search").slice(0, 3).some((h) => h.id === "alg-binary-search")).toBe(true);
    expect(search("stack").some((h) => h.kind === "lesson" && h.id === "ds-stacks-queues")).toBe(true);
    expect(search("")).toEqual([]);
  });
  it("suggests subjects for common course names", () => {
    expect(suggestSubjects("Digital Systems")[0]?.subject.id).toBe("digital-logic");
    expect(suggestSubjects("Discrete Mathematics")[0]?.subject.id).toBe("discrete-math");
    expect(suggestSubjects("Underwater basket weaving")).toEqual([]);
  });
});
