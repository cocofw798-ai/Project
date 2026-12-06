import type { Pose } from "./CatSvg";
import type { CatDef } from "./cats";

export type TouchZone = "head" | "body" | "tail";

type Box = [x0: number, y0: number, x1: number, y1: number];
/** Head centre and radius in the cat's 200×170 drawing, per pose. */
const HEAD: Record<Pose, [number, number, number]> = {
  sit: [100, 62, 34], lie: [86, 106, 32], curl: [82, 132, 28], sprawl: [62, 114, 30], stretch: [150, 116, 30], walk: [148, 86, 30],
};
const TAIL: Record<Exclude<Pose, "sit">, Box> = {
  lie: [140, 138, 186, 166], curl: [56, 152, 154, 172], sprawl: [148, 94, 194, 140], stretch: [26, 50, 62, 112], walk: [18, 48, 64, 140],
};
const SIT_TAIL: Record<CatDef["sitTail"], Box> = { wrap: [58, 148, 100, 172], floor: [128, 146, 192, 168], up: [126, 74, 166, 150] };

/** Which part of the cat a point (in drawing coordinates) lands on. */
export function touchZone(cat: CatDef, pose: Pose, x: number, y: number): TouchZone {
  const [hx, hy, hr] = HEAD[pose];
  if ((x - hx) ** 2 + (y - hy) ** 2 <= hr * hr) return "head";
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
