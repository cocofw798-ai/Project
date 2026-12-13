import { describe, expect, it } from "vitest";
import { THEMES, themeBootScript, themeVars } from "@/lib/theme";

function runBoot(prefs: Record<string, unknown>) {
  const vars: Record<string, string> = {};
  const root = { dataset: {} as Record<string, string>, style: { setProperty: (k: string, v: string) => { vars[k] = v; }, fontSize: "" } };
  const g = globalThis as Record<string, unknown>;
  const saved = { document: g.document, localStorage: g.localStorage, matchMedia: g.matchMedia };
  g.document = { documentElement: root, querySelector: () => null };
  g.localStorage = { getItem: () => JSON.stringify({ prefs }) };
  g.matchMedia = () => ({ matches: true });
  try { new Function(themeBootScript("k"))(); } finally { Object.assign(g, saved); }
  return vars;
}

describe("light mode", () => {
  it("graph paper keeps its own paper colour", () => {
    const v = themeVars("inkwell", "light");
    expect(v["--bg"]).toBe("#f3f7f6");
    expect(v["--surface"]).toBe("#ffffff");
  });

  it("is white, with quieter surfaces tinted by the accent instead of grey", () => {
    for (const t of THEMES.filter((t) => t.id !== "inkwell")) {
      const v = themeVars(t.id, "light");
      expect(v["--bg"]).toBe("#ffffff");
      expect(v["--surface"]).toBe("#ffffff");
      expect(v["--surface-2"]).not.toBe(t.light.surface2);
    }
    const red = themeVars("ocean", "light", "#cc0000");
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(red["--border-strong"].slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g); expect(g).toBe(b);
  });

  it("the pre-paint script gives the same colours as the app", () => {
    for (const [theme, mode, customAccent] of [["inkwell", "light", null], ["sakura", "light", "#1a7f37"], ["ocean", "dark", null]] as const) {
      // With the festive look switched off, so the month doesn't matter.
      const boot = runBoot({ theme, mode, customAccent, festive: { decorations: false, snow: false } });
      const app = themeVars(theme, mode, customAccent);
      for (const k of ["--bg", "--surface", "--surface-2", "--surface-3", "--border", "--border-strong", "--accent"]) expect(boot[k], `${theme} ${mode} ${k}`).toBe(app[k]);
    }
  });
});

describe("Christmas colours", () => {
  it("are worn from the first paint in December, over any theme", () => {
    const realDate = Date;
    const dec = new realDate("2026-12-13T12:00:00");
    (globalThis as Record<string, unknown>).Date = class extends realDate { constructor(...a: []) { super(...(a.length ? a : [dec.getTime()]) as []); } };
    try {
      for (const mode of ["light", "dark"] as const) {
        const boot = runBoot({ theme: "sakura", mode, customAccent: "#123456" });
        const app = themeVars("christmas", mode, null);
        for (const k of ["--bg", "--surface", "--surface-2", "--border", "--accent"]) expect(boot[k], `${mode} ${k}`).toBe(app[k]);
      }
    } finally { (globalThis as Record<string, unknown>).Date = realDate; }
  });
});
