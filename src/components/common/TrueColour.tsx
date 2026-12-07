"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { browserRecoloursSvg, createPainter } from "@/lib/svgPaint";

/**
 * In browsers that recolour drawings (see src/lib/svgPaint.ts), keeps a canvas painted
 * with the SVG's current look, every frame, and hides the SVG once the first
 * frame is up. Everywhere else it does nothing. If painting ever fails, the
 * SVG simply stays visible.
 */
function useCanvasMirror(svgRef: RefObject<SVGSVGElement | null>, canvasRef: RefObject<HTMLCanvasElement | null>, w: number, h: number, padX: number, padY: number, live: boolean) {
  const [needed, setNeeded] = useState(false);
  useEffect(() => {
    let live = true;
    browserRecoloursSvg().then((v) => { if (live) setNeeded(v); });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const svg = svgRef.current, canvas = canvasRef.current;
    if (!needed || !svg || !canvas) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    // Whole device pixels, so the canvas grid lines up with the drawing's.
    canvas.width = Math.ceil((w + 2 * padX) * dpr);
    canvas.height = Math.ceil((h + 2 * padY) * dpr);
    canvas.style.width = `${canvas.width / dpr}px`;
    canvas.style.height = `${canvas.height / dpr}px`;
    const painter = createPainter(svg, canvas, padX, padY, dpr);
    if (!painter) return;
    let raf = 0, last = -1e9, onScreen = true, shown = false, cost = 0;
    // Still drawings repaint only for a moment after something changes (a theme switch, a class).
    let until = performance.now() + 800;
    const frame = (t: number) => {
      if (!live && t > until) { raf = 0; return; }
      raf = requestAnimationFrame(frame);
      // Up to 60 paints a second; 30 on a phone where painting is slow; none off screen.
      if (!onScreen || t - last < (cost > 5 ? 30 : 15)) return;
      last = t;
      try {
        const start = performance.now();
        painter.paint();
        cost = cost * 0.9 + (performance.now() - start) * 0.1;
        if (!shown) { shown = true; svg.style.opacity = "0"; }
      } catch {
        cancelAnimationFrame(raf);
        svg.style.opacity = "";
        canvas.style.display = "none";
      }
    };
    const wake = () => { until = performance.now() + 800; if (!raf) raf = requestAnimationFrame(frame); };
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }, { rootMargin: "120px" });
    io.observe(canvas);
    const mo = live ? null : new MutationObserver(wake);
    mo?.observe(svg, { subtree: true, attributes: true, childList: true });
    mo?.observe(document.documentElement, { attributes: true });
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); io.disconnect(); mo?.disconnect(); painter.dispose(); svg.style.opacity = ""; };
  }, [needed, svgRef, canvasRef, w, h, padX, padY, live]);
  return needed;
}

/**
 * True colours for an inline SVG, even in phone browsers that recolour
 * drawings. Put `svgRef` on the <svg>, wrap it in an element with
 * `relative inline-block` (or block) and render `canvas` right after the svg.
 * `pad` is how far past the svg's box the canvas reaches, as a share of its size.
 * `live` repaints every frame (for drawings with CSS animation inside them);
 * otherwise it repaints only after the drawing or the page theme changes.
 */
export function useTrueColour(w: number, h: number, pad = 0, live = false) {
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padX = Math.round(w * pad), padY = Math.round(h * pad);
  const mirrored = useCanvasMirror(svgRef, canvasRef, w, h, padX, padY, live);
  const canvas = mirrored ? <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute" style={{ left: -padX, top: -padY }} /> : null;
  return { svgRef, canvas };
}
