import { describe, expect, it } from "vitest";
import { E } from "@/components/companion/CatSvg";
import { CATS } from "@/components/companion/cats";

const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const brightness = ([r, g, b]: number[]) => 0.299 * r + 0.587 * g + 0.114 * b;

/**
 * Phone browsers with a forced "dark mode for websites" lighten dark colours in
 * drawings (that turned Ink grey). Cat colours are stored as light stand-ins
 * and decoded by a filter, so they must all be light, and must decode exactly.
 */
describe("cat colours survive forced dark mode", () => {
  const all = CATS.flatMap((c) => Object.values(c.palette).filter((v): v is string => typeof v === "string"));
  all.push("#000000", "#ffffff", "#4a1f28", "#d6b46a");

  it("every stored colour is light enough that a browser leaves it alone", () => {
    // The phone kept #9ea9ff (brightness ~175) and changed darker colours.
    for (const c of all) expect(brightness(rgb(E(c))), c).toBeGreaterThan(185);
  });

  it("decoding gives back the original colour to within a couple of steps", () => {
    const A = 0.76;
    for (const c of all) {
      const back = rgb(E(c)).map((v) => (v / 255 - A) / (1 - A) * 255);
      rgb(c).forEach((v, i) => expect(Math.abs(back[i] - v), c).toBeLessThanOrEqual(2.2));
    }
  });
});
