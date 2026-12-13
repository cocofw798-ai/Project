/**
 * Paints a live SVG drawing onto a canvas, shape by shape.
 *
 * Why: some phone browsers (Samsung Internet's dark mode, for one) recolour
 * SVG drawings and images on their own, pushing a black cat to mid grey and a
 * white one to beige, and they ignore every request not to. Canvas pixels are
 * the one thing they leave alone. So the SVG stays in the page, invisible, as
 * the source of truth: its CSS animations and transitions keep running, touch
 * still lands on it, and every frame its current state is copied here.
 *
 * Handles what the cats use: path, circle, ellipse, rect and line, nested
 * groups with opacity (composited as a layer, as SVG does), clip paths, and
 * linear and radial gradients drawn in user space (gradientUnits="userSpaceOnUse").
 *
 * Speed: colours, outlines and shapes are read once and re-read only when a
 * part of the drawing changes (a MutationObserver says which). Each frame
 * asks only the parts that can move or fade (groups, and shapes with a class
 * or their own transform) for their opacity and position.
 */

const SKIP = new Set(["defs", "clipPath", "title", "desc", "style", "linearGradient", "radialGradient", "mask", "filter", "pattern", "metadata"]);
const SHAPES = new Set(["path", "circle", "ellipse", "rect", "line"]);

type Paint = string | CanvasGradient;
type Stroke = { color: Paint; width: number; opacity: number; cap: CanvasLineCap; join: CanvasLineJoin; miter: number };
type Node = {
  el: SVGGraphicsElement;
  group: boolean;
  /** Opacity, visibility or position can change without the DOM changing (CSS animations, transitions). */
  live: boolean;
  /** Has its own transform, so it can't borrow its parent's position. */
  ownCtm: boolean;
  shown: boolean;
  opacity: number;
  geom: Path2D | null;
  fill: { color: Paint; opacity: number; rule: CanvasFillRule } | null;
  stroke: Stroke | null;
  clip: Path2D | null;
  children: Node[];
};

const num = (v: string, fallback = 1) => { const n = parseFloat(v); return Number.isFinite(n) ? n : fallback; };
const isPaint = (v: string) => v !== "none" && !v.startsWith("url(") && v !== "transparent" && v !== "rgba(0, 0, 0, 0)";

/** The shape's outline in its own user space. */
function geometry(el: Element): Path2D | null {
  const p = new Path2D();
  switch (el.tagName) {
    case "path": {
      const d = el.getAttribute("d");
      return d ? new Path2D(d) : null;
    }
    case "circle": {
      const c = el as SVGCircleElement;
      p.arc(c.cx.baseVal.value, c.cy.baseVal.value, c.r.baseVal.value, 0, Math.PI * 2);
      return p;
    }
    case "ellipse": {
      const e = el as SVGEllipseElement;
      p.ellipse(e.cx.baseVal.value, e.cy.baseVal.value, e.rx.baseVal.value, e.ry.baseVal.value, 0, 0, Math.PI * 2);
      return p;
    }
    case "rect": {
      const r = el as SVGRectElement;
      const rx = r.rx.baseVal.value || r.ry.baseVal.value;
      if (rx) p.roundRect(r.x.baseVal.value, r.y.baseVal.value, r.width.baseVal.value, r.height.baseVal.value, rx);
      else p.rect(r.x.baseVal.value, r.y.baseVal.value, r.width.baseVal.value, r.height.baseVal.value);
      return p;
    }
    case "line": {
      const l = el as SVGLineElement;
      p.moveTo(l.x1.baseVal.value, l.y1.baseVal.value);
      p.lineTo(l.x2.baseVal.value, l.y2.baseVal.value);
      return p;
    }
    default:
      return null;
  }
}

let verdict: Promise<boolean> | null = null;

/**
 * Does this browser recolour SVG on its own? Draws a two-pixel SVG (Ink's fur
 * and Quill's white) into a canvas and reads the pixels back: a browser that
 * recolours drawings changes them on the way. Checked once per page load.
 * `localStorage["pawprint.catCanvas"] = "1"` forces the canvas (for testing).
 */
export function browserRecoloursSvg(): Promise<boolean> {
  verdict ??= new Promise<boolean>((resolve) => {
    try {
      if (localStorage.getItem("pawprint.catCanvas") === "1") return resolve(true);
    } catch { /* storage blocked: just measure */ }
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 2; c.height = 1;
        const x = c.getContext("2d", { willReadFrequently: true });
        if (!x) return resolve(false);
        x.drawImage(img, 0, 0, 2, 1);
        const d = x.getImageData(0, 0, 2, 1).data;
        const off = (i: number, [r, g, b]: number[]) => Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b) > 24;
        resolve(off(0, [0x2a, 0x27, 0x30]) || off(4, [0xf6, 0xf2, 0xea]));
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="1" shape-rendering="crispEdges"><rect width="1" height="1" fill="#2a2730"/><rect x="1" width="1" height="1" fill="#f6f2ea"/></svg>');
  });
  return verdict;
}

export type Painter = {
  /** Repaint the canvas from the SVG's current state. */
  paint(): void;
  /** Stop watching the SVG for changes. */
  dispose(): void;
};

/**
 * `padX`/`padY` are how far (in CSS pixels) the canvas reaches past the SVG's
 * box on the left and top, so overflowing parts (a raised tail, a hop) still show.
 */
export function createPainter(svg: SVGSVGElement, canvas: HTMLCanvasElement, padX: number, padY: number, dpr: number): Painter | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const layers: CanvasRenderingContext2D[] = [];
  const nodes = new WeakMap<Element, Node>();
  let root: Node[] = [];
  let dirtyAll = true;
  const dirty = new Set<Element>();

  function clipFor(clip: string): Path2D | null {
    const id = /url\(["']?#([^"')]+)["']?\)/.exec(clip)?.[1];
    const cp = id ? svg.querySelector(`[id="${CSS.escape(id)}"]`) : null;
    if (!cp) return null;
    const region = new Path2D();
    for (const child of cp.children) {
      const g = geometry(child);
      if (g) region.addPath(g);
    }
    return region;
  }

  /** A colour, or a gradient referenced as url(#id). Gradients must use userSpaceOnUse. */
  function paintFor(v: string): Paint | null {
    if (!v.startsWith("url(")) return isPaint(v) ? v : null;
    const id = /url\(["']?#([^"')]+)["']?\)/.exec(v)?.[1];
    const g = id ? svg.querySelector(`[id="${CSS.escape(id)}"]`) : null;
    if (!g || (g.tagName !== "linearGradient" && g.tagName !== "radialGradient")) return null;
    const stops = [...g.querySelectorAll("stop")].map((s) => {
      const cs = getComputedStyle(s);
      const o = s.getAttribute("offset") ?? "0";
      const off = Math.max(0, Math.min(1, o.endsWith("%") ? num(o, 0) / 100 : num(o, 0)));
      const m = /rgba?\(([^)]+)\)/.exec(cs.stopColor);
      const [r, gg, b, a = 1] = m ? m[1].split(",").map((x) => parseFloat(x)) : [0, 0, 0, 1];
      return [off, `rgba(${r}, ${gg}, ${b}, ${a * num(cs.stopOpacity)})`] as const;
    });
    if (!stops.length) return null;
    if (g.getAttribute("gradientUnits") !== "userSpaceOnUse") return stops[Math.floor(stops.length / 2)][1];
    const at = (k: string, d: number) => num(g.getAttribute(k) ?? "", d);
    let grad: CanvasGradient;
    if (g.tagName === "linearGradient") grad = ctx!.createLinearGradient(at("x1", 0), at("y1", 0), at("x2", 1), at("y2", 0));
    else {
      const cx = at("cx", 0.5), cy = at("cy", 0.5);
      grad = ctx!.createRadialGradient(at("fx", cx), at("fy", cy), 0, cx, cy, at("r", 0.5));
    }
    for (const [o, c] of stops) grad.addColorStop(o, c);
    return grad;
  }

  function build(el: Element): Node | null {
    if (SKIP.has(el.tagName)) return null;
    const group = el.tagName === "g";
    if (!group && !SHAPES.has(el.tagName)) return null;
    const cs = getComputedStyle(el);
    const ownCtm = group || el.hasAttribute("transform") || el.hasAttribute("class") || el.hasAttribute("style");
    const node: Node = {
      el: el as SVGGraphicsElement, group, ownCtm,
      live: ownCtm,
      shown: cs.display !== "none" && cs.visibility !== "hidden",
      opacity: num(cs.opacity),
      geom: group ? null : geometry(el),
      fill: null, stroke: null,
      clip: cs.clipPath && cs.clipPath !== "none" ? clipFor(cs.clipPath) : null,
      children: [],
    };
    if (group) {
      for (const c of el.children) { const n = build(c); if (n) node.children.push(n); }
    } else {
      const fill = el.tagName === "line" ? null : paintFor(cs.fill);
      if (fill) node.fill = { color: fill, opacity: num(cs.fillOpacity), rule: cs.fillRule === "evenodd" ? "evenodd" : "nonzero" };
      const w = num(cs.strokeWidth, 1);
      const stroke = w > 0 ? paintFor(cs.stroke) : null;
      if (stroke) {
        const join = cs.strokeLinejoin === "arcs" || cs.strokeLinejoin === "miter-clip" ? "miter" : cs.strokeLinejoin;
        node.stroke = { color: stroke, width: w, opacity: num(cs.strokeOpacity), cap: cs.strokeLinecap as CanvasLineCap, join: join as CanvasLineJoin, miter: num(cs.strokeMiterlimit, 4) };
      }
    }
    nodes.set(el, node);
    return node;
  }

  function buildChildren(parent: Element) {
    const out: Node[] = [];
    for (const c of parent.children) { const n = build(c); if (n) out.push(n); }
    return out;
  }

  /** Re-read whatever changed since the last frame. */
  function refresh() {
    if (dirtyAll) {
      root = buildChildren(svg);
      dirtyAll = false;
      dirty.clear();
      return;
    }
    for (const el of dirty) {
      // Re-read the changed element and everything under it (fills inherit).
      const old = nodes.get(el);
      const parentEl = el.parentElement;
      const fresh = build(el);
      const siblings = parentEl === (svg as Element) ? root : parentEl ? nodes.get(parentEl)?.children : undefined;
      if (!siblings) { dirtyAll = true; break; }
      const i = old ? siblings.indexOf(old) : -1;
      if (i >= 0 && fresh) siblings[i] = fresh;
      else { dirtyAll = true; break; } // added or removed: rebuild the lot
    }
    dirty.clear();
    if (dirtyAll) refresh();
  }

  const mo = new MutationObserver((records) => {
    for (const r of records) {
      const t = r.target as Element;
      if (r.type === "childList" || t.closest("clipPath, defs")) { dirtyAll = true; return; }
      dirty.add(t);
    }
  });
  mo.observe(svg, { subtree: true, childList: true, attributes: true });
  // A theme change can recolour fills that use CSS variables.
  const themeMo = new MutationObserver(() => { dirtyAll = true; });
  themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "data-theme", "style", "class"] });

  function layer(depth: number) {
    let l = layers[depth];
    if (!l || l.canvas.width !== canvas.width || l.canvas.height !== canvas.height) {
      const c = document.createElement("canvas");
      c.width = canvas.width; c.height = canvas.height;
      l = c.getContext("2d")!;
      layers[depth] = l;
    }
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalAlpha = 1;
    l.clearRect(0, 0, l.canvas.width, l.canvas.height);
    return l;
  }

  function place(c: CanvasRenderingContext2D, m: DOMMatrix | null) {
    c.setTransform(dpr, 0, 0, dpr, dpr * padX, dpr * padY);
    if (m) c.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  }

  function walk(c: CanvasRenderingContext2D, list: Node[], parentM: DOMMatrix | null, depth: number) {
    for (const n of list) {
      let op = n.opacity;
      if (n.live) {
        const cs = getComputedStyle(n.el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        op = num(cs.opacity);
      } else if (!n.shown) continue;
      if (op <= 0.002) continue;
      const m = n.ownCtm ? n.el.getCTM() : parentM;

      if (n.clip) { c.save(); place(c, m); c.clip(n.clip); }
      if (n.group) {
        // A see-through group fades as one picture, not part by part.
        if (op < 0.999) {
          const l = layer(depth + 1);
          if (n.clip) { l.save(); place(l, m); l.clip(n.clip); }
          walk(l, n.children, m, depth + 1);
          if (n.clip) l.restore();
          c.save();
          c.setTransform(1, 0, 0, 1, 0, 0);
          c.globalAlpha = op;
          c.drawImage(l.canvas, 0, 0);
          c.restore();
        } else {
          walk(c, n.children, m, depth + 1);
        }
      } else if (n.geom) {
        place(c, m);
        if (n.fill) {
          c.globalAlpha = op * n.fill.opacity;
          c.fillStyle = n.fill.color;
          c.fill(n.geom, n.fill.rule);
        }
        const s = n.stroke;
        if (s) {
          c.globalAlpha = op * s.opacity;
          c.strokeStyle = s.color;
          c.lineWidth = s.width;
          c.lineCap = s.cap;
          c.lineJoin = s.join;
          c.miterLimit = s.miter;
          c.stroke(n.geom);
        }
      }
      if (n.clip) c.restore();
    }
  }

  return {
    paint() {
      refresh();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // The drawing's own scale (viewBox to pixels), for top-level shapes with no transform.
      const vb = svg.viewBox.baseVal, w = svg.width.baseVal.value, h = svg.height.baseVal.value;
      const sx = vb && vb.width ? w / vb.width : 1, sy = vb && vb.height ? h / vb.height : 1;
      walk(ctx, root, new DOMMatrix([sx, 0, 0, sy, -(vb?.x ?? 0) * sx, -(vb?.y ?? 0) * sy]), 0);
    },
    dispose() {
      mo.disconnect();
      themeMo.disconnect();
    },
  };
}
