import { HEAD_POS, HEAD_RADIUS, type Pose } from "./CatSvg";
import type { CatDef } from "./cats";

export type TouchZone = "head" | "body" | "tail";

type Box = [x0: number, y0: number, x1: number, y1: number];
/** Where each tail lies in the cat's 200×170 drawing, per pose. */
const TAIL: Record<Exclude<Pose, "sit">, Box> = {
  lie: [148, 140, 186, 168], curl: [58, 156, 160, 172], sprawl: [154, 98, 196, 142], stretch: [28, 48, 60, 104], walk: [14, 52, 62, 142],
};
const SIT_TAIL: Record<CatDef["sitTail"], Box> = { wrap: [60, 159, 134, 172], floor: [134, 146, 194, 166], up: [126, 78, 164, 152] };

/** Which part of the cat a point (in drawing coordinates) lands on. */
export function touchZone(cat: CatDef, pose: Pose, x: number, y: number): TouchZone {
  const [hx, hy, sc] = HEAD_POS[cat.build][pose];
  const r = HEAD_RADIUS[cat.build] * sc;
  // The head's centre sits a little above its origin because of the ears.
  if ((x - hx) ** 2 + (y - (hy - 4 * sc)) ** 2 <= r * r) return "head";
  const [x0, y0, x1, y1] = pose === "sit" ? SIT_TAIL[cat.sitTail] : TAIL[pose];
  if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return "tail";
  return "body";
}

/** Map a pointer position onto the cat drawing, accounting for mirroring when it walks left. */
export function pointInDrawing(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return { x: pt.x, y: pt.y };
}
