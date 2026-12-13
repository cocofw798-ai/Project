import { HEAD_POS, HEAD_RADIUS, tailJoints, type Pose } from "./CatSvg";
import type { CatDef } from "./cats";

export type TouchZone = "head" | "body" | "tail";

/** Which part of the cat a point (in drawing coordinates) lands on. */
export function touchZone(cat: CatDef, pose: Pose, x: number, y: number): TouchZone {
  const [hx, hy, sc] = HEAD_POS[cat.build][pose];
  const r = HEAD_RADIUS[cat.build] * sc;
  // The head's centre sits a little above its origin because of the ears.
  if ((x - hx) ** 2 + (y - (hy - 4 * sc)) ** 2 <= r * r) return "head";
  // Near any part of the tail (a generous reach, since tails are thin and fingers aren't).
  const joints = tailJoints(cat, pose);
  for (let i = 1; i < joints.length; i++) {
    if (distToSegment(x, y, joints[i - 1], joints[i]) <= 7) return "tail";
  }
  return "body";
}

/** Map a pointer position onto the cat drawing, accounting for mirroring when it walks left. */
export function pointInDrawing(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) return null;
  const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return { x: pt.x, y: pt.y };
}

function distToSegment(px: number, py: number, [ax, ay]: [number, number], [bx, by]: [number, number]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
