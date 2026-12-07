"use client";
/* eslint-disable @next/next/no-img-element -- data-URI test swatches */
import { useEffect, useRef, useState } from "react";
import { CatSvg, DEFAULT_VIEW } from "@/components/companion/CatSvg";
import { CAT_BY_ID } from "@/components/companion/cats";

/* A diagnostic page: draws the same colours in many different ways so a
   screenshot from a phone shows which ways its browser leaves alone. */

const COLOURS = ["#2a2730", "#f6f2ea", "#e0913f", "#000000", "#808080"];

function hexToRgb(h: string) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const hex = (r: number[]) => "#" + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const toLin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const fromLin = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
/** Same hue and chroma, lightness flipped (L* → 100 − L*). */
function flipLightness(h: string) {
  const [r, g, b] = hexToRgb(h).map(toLin);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const L = 116 * f(Y) - 16, A = 500 * (f(X) - f(Y)), B = 200 * (f(Y) - f(Z));
  const L2 = 100 - L, fy = (L2 + 16) / 116, fx = fy + A / 500, fz = fy - B / 200;
  const inv = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const X2 = inv(fx) * 0.95047, Y2 = inv(fy), Z2 = inv(fz) * 1.08883;
  return hex([3.2406 * X2 - 1.5372 * Y2 - 0.4986 * Z2, -0.9689 * X2 + 1.8758 * Y2 + 0.0415 * Z2, 0.0557 * X2 - 0.204 * Y2 + 1.057 * Z2].map(fromLin));
}
const invertRgb = (h: string) => hex(hexToRgb(h).map((v) => 255 - v));

const W = 40, H = 26;
const svgUri = (c: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${c}"/></svg>`)}`;

function pngUri(c: string) {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d")!; x.fillStyle = c; x.fillRect(0, 0, W, H);
  return cv.toDataURL("image/png");
}

function CanvasSwatch({ c }: { c: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const x = ref.current?.getContext("2d"); if (x) { x.fillStyle = c; x.fillRect(0, 0, W, H); } }, [c]);
  return <canvas ref={ref} width={W} height={H} style={{ width: W, height: H }} />;
}

type Row = [label: string, draw: (c: string, png: string) => React.ReactNode];

const ROWS: Row[] = [
  ["A svg fill", (c) => <svg width={W} height={H}><rect width={W} height={H} fill={c} /></svg>],
  ["B svg style", (c) => <svg width={W} height={H}><rect width={W} height={H} style={{ fill: c }} /></svg>],
  ["C div", (c) => <div style={{ width: W, height: H, background: c }} />],
  ["D gradient", (c) => <div style={{ width: W, height: H, backgroundImage: `linear-gradient(${c},${c})` }} />],
  ["E css url svg", (c) => <div style={{ width: W, height: H, backgroundImage: `url("${svgUri(c)}")` }} />],
  ["F img svg", (c) => <img alt="" width={W} height={H} src={svgUri(c)} />],
  ["G img png", (_c, png) => png ? <img alt="" width={W} height={H} src={png} /> : null],
  ["H canvas", (c) => <CanvasSwatch c={c} />],
  ["I svg image", (_c, png) => png ? <svg width={W} height={H}><image href={png} width={W} height={H} /></svg> : null],
  ["J svg pattern", (c) => <svg width={W} height={H}><defs><pattern id={`p${c.slice(1)}`} width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill={c} /></pattern></defs><rect width={W} height={H} fill={`url(#p${c.slice(1)})`} /></svg>],
  ["K svg L-flip", (c) => <svg width={W} height={H}><rect width={W} height={H} fill={flipLightness(c)} /></svg>],
  ["L div L-flip", (c) => <div style={{ width: W, height: H, background: flipLightness(c) }} />],
  ["M svg inv+filter", (c) => <svg width={W} height={H} style={{ filter: "invert(1)" }}><rect width={W} height={H} fill={invertRgb(c)} /></svg>],
  ["N text block", (c) => <span style={{ color: c, fontSize: 30, lineHeight: `${H}px`, display: "block", width: W, height: H, overflow: "hidden" }}>{"██"}</span>],
  ["O svg currentColor", (c) => <svg width={W} height={H} style={{ color: c }}><rect width={W} height={H} fill="currentColor" /></svg>],
  ["P scheme light", (c) => <svg width={W} height={H} style={{ colorScheme: "only light", forcedColorAdjust: "none" }}><rect width={W} height={H} fill={c} /></svg>],
  ["Q svg opacity", (c) => <svg width={W} height={H}><rect width={W} height={H} fill={c} fillOpacity={0.99} /></svg>],
];

function catImg(el: SVGSVGElement | null) {
  if (!el) return "";
  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // Page CSS does not reach an <img>, so bake in what decides visibility.
  const src = [el, ...el.querySelectorAll("*")], dst = [clone, ...clone.querySelectorAll("*")];
  src.forEach((s, i) => {
    const cs = getComputedStyle(s), d = dst[i] as SVGElement;
    d.style.opacity = cs.opacity; d.style.display = cs.display; d.style.visibility = cs.visibility;
    if (cs.transform !== "none") { d.style.transform = cs.transform; d.style.transformOrigin = cs.transformOrigin; d.style.transformBox = cs.transformBox; }
  });
  return `data:image/svg+xml,${encodeURIComponent(clone.outerHTML)}`;
}

export default function ColourTest() {
  const [pngs, setPngs] = useState<string[]>([]);
  const [info, setInfo] = useState("");
  const [catUri, setCatUri] = useState("");
  const [catPng, setCatPng] = useState("");
  const catBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs the DOM canvas, client only
    setPngs(COLOURS.map(pngUri));
    const root = document.documentElement;
    setInfo([
      navigator.userAgent,
      `prefers dark: ${matchMedia("(prefers-color-scheme: dark)").matches} · app mode: ${root.dataset.mode} · root scheme: ${getComputedStyle(root).colorScheme} · meta: ${document.querySelector('meta[name="color-scheme"]')?.getAttribute("content")} · dpr ${devicePixelRatio}`,
    ].join("\n"));
    const svg = catBox.current?.querySelector("svg") ?? null;
    const uri = catImg(svg);
    setCatUri(uri);
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas"); cv.width = 240; cv.height = 204;
      cv.getContext("2d")!.drawImage(img, 0, 0, 240, 204);
      setCatPng(cv.toDataURL("image/png"));
    };
    img.src = uri;
  }, []);

  return (
    <div className="mx-auto max-w-md p-3 text-xs">
      <p className="mb-2 font-semibold">Colour test — please screenshot this whole screen</p>
      <div className="grid gap-1" style={{ gridTemplateColumns: `7.5rem repeat(${COLOURS.length}, ${W}px)` }}>
        {ROWS.map(([label, draw]) => (
          <div key={label} className="contents">
            <span className="self-center">{label}</span>
            {COLOURS.map((c, i) => <div key={c} style={{ width: W, height: H }}>{draw(c, pngs[i])}</div>)}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-end gap-1">
        <div ref={catBox} style={{ width: 100 }}><CatSvg cat={CAT_BY_ID.black} view={DEFAULT_VIEW} size={100} /></div>
        {catUri && <img alt="" src={catUri} width={100} />}
        {catPng && <img alt="" src={catPng} width={100} />}
      </div>
      <p className="mt-1 text-subtle">cat: drawn · svg image · png image</p>
      <pre className="mt-2 whitespace-pre-wrap break-all text-[10px] text-subtle">{info}</pre>
    </div>
  );
}
