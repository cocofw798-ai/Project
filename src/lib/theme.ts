/**
 * Design tokens and theme presets. Every colour used by components resolves to
 * one of these CSS variables (see globals.css for the Tailwind mapping), so a
 * theme switch never requires touching component code.
 */
export type ThemeId = "inkwell" | "sunroom" | "midnight" | "ocean" | "sakura" | "emerald" | "crimson" | "arctic" | "solar";
export type ColorMode = "dark" | "light" | "system";

type Palette = {
  bg: string; surface: string; surface2: string; surface3: string;
  border: string; borderStrong: string;
  text: string; muted: string; subtle: string;
  accent: string; secondary: string;
};

export type ThemePreset = { id: ThemeId; label: string; dark: Palette; light: Palette };

const lightBase = { text: "#1c1a22", muted: "#585466", subtle: "#625d70", surface: "#ffffff" };

export const THEMES: ThemePreset[] = [
  {
    // The default: graph paper. Navy ink for text and outlines, blue pen for
    // anything you can press, marmalade for progress. At night, a navy notebook.
    id: "inkwell", label: "Graph paper",
    dark: { bg: "#141b26", surface: "#1b2433", surface2: "#212c3d", surface3: "#2a3649", border: "#2e3b50", borderStrong: "#4a5a74", text: "#e8eef6", muted: "#a9b5c6", subtle: "#94a1b4", accent: "#8fb2ff", secondary: "#f2a65a" },
    light: { bg: "#f3f7f6", surface: "#ffffff", surface2: "#eef4f2", surface3: "#e1ebe8", border: "#c9d7d4", borderStrong: "#8aa3a0", text: "#1d2b3a", muted: "#4a5868", subtle: "#56636f", accent: "#2a64d6", secondary: "#b55f0c" },
  },
  {
    id: "sunroom", label: "Sunroom",
    dark: { bg: "#1c1715", surface: "#241e1b", surface2: "#2d2622", surface3: "#3a302b", border: "#3b322d", borderStrong: "#57493f", text: "#f5ece4", muted: "#c4b4a6", subtle: "#a8998f", accent: "#f08a6c", secondary: "#6cc7b8" },
    light: { bg: "#fbf6ef", surface: "#ffffff", surface2: "#f6eee4", surface3: "#efe3d5", border: "#eadccb", borderStrong: "#d9c4ad", text: "#2b2320", muted: "#6b5d55", subtle: "#6f6259", accent: "#c4502f", secondary: "#2a7f74" },
  },
  {
    id: "midnight", label: "Midnight Violet",
    dark: { bg: "#0f0d15", surface: "#16131e", surface2: "#1e1a29", surface3: "#282236", border: "#2c263b", borderStrong: "#433a59", text: "#ece8f5", muted: "#a9a1bd", subtle: "#918aa4", accent: "#a78bfa", secondary: "#5fd4dc" },
    light: { ...lightBase, bg: "#f6f4fa", surface2: "#efebf7", surface3: "#e4dff0", border: "#e0daec", borderStrong: "#c6bcda", accent: "#6d4fd6", secondary: "#0b7f87" },
  },
  {
    id: "ocean", label: "Ocean",
    dark: { bg: "#0b1117", surface: "#101921", surface2: "#16222d", surface3: "#1e2d3a", border: "#20303d", borderStrong: "#344a5c", text: "#e6eef4", muted: "#9fb2c1", subtle: "#8396a4", accent: "#5aa9e6", secondary: "#6ad8b0" },
    light: { ...lightBase, bg: "#f3f7fa", surface2: "#eaf1f6", surface3: "#dde8f0", border: "#d9e4ec", borderStrong: "#b8cad8", accent: "#1d68a8", secondary: "#0d7d60" },
  },
  {
    id: "sakura", label: "Sakura",
    dark: { bg: "#141014", surface: "#1b151b", surface2: "#241c24", surface3: "#2f252e", border: "#342a33", borderStrong: "#4c3c4a", text: "#f4e9ef", muted: "#c0a9b6", subtle: "#9f8c98", accent: "#f29bc0", secondary: "#94c9ee" },
    light: { ...lightBase, bg: "#fbf5f7", surface2: "#f6ecf0", surface3: "#efdfe6", border: "#ecdde3", borderStrong: "#d6bfc9", accent: "#b23d72", secondary: "#2a74a3" },
  },
  {
    id: "emerald", label: "Emerald",
    dark: { bg: "#0b110f", surface: "#111915", surface2: "#17221d", surface3: "#1f2d26", border: "#21302a", borderStrong: "#34493f", text: "#e5f1eb", muted: "#9fb8ab", subtle: "#81988c", accent: "#5bd09a", secondary: "#8fb4f5" },
    light: { ...lightBase, bg: "#f3f8f5", surface2: "#e9f2ed", surface3: "#dceae2", border: "#d8e6de", borderStrong: "#b5cbbf", accent: "#0f7a52", secondary: "#3563c9" },
  },
  {
    id: "crimson", label: "Crimson",
    dark: { bg: "#130e0f", surface: "#1a1415", surface2: "#231b1c", surface3: "#2e2425", border: "#33282a", borderStrong: "#4b3a3c", text: "#f3e8e8", muted: "#bfa8a9", subtle: "#9f8b8c", accent: "#ee7a80", secondary: "#f0c27a" },
    light: { ...lightBase, bg: "#faf5f5", surface2: "#f5ecec", surface3: "#ede0e0", border: "#eadcdc", borderStrong: "#d4bdbd", accent: "#a82430", secondary: "#93600a" },
  },
  {
    id: "arctic", label: "Arctic",
    dark: { bg: "#0e1216", surface: "#141a20", surface2: "#1a222a", surface3: "#232d37", border: "#26303a", borderStrong: "#3a4754", text: "#e8eef3", muted: "#a3b0bc", subtle: "#8b96a1", accent: "#9cc9fb", secondary: "#c3b4fb" },
    light: { ...lightBase, bg: "#f5f8fa", surface2: "#ecf1f5", surface3: "#e0e8ef", border: "#dce4eb", borderStrong: "#bccad6", accent: "#22609f", secondary: "#6247c2" },
  },
  {
    id: "solar", label: "Solar",
    dark: { bg: "#12100b", surface: "#19160f", surface2: "#221e15", surface3: "#2d281c", border: "#332d20", borderStrong: "#4b4230", text: "#f3eddf", muted: "#bfb49c", subtle: "#9a9180", accent: "#f0b54a", secondary: "#79cfc4" },
    light: { ...lightBase, bg: "#fbf8f0", surface2: "#f5f0e3", surface3: "#ece4d1", border: "#e9e0cc", borderStrong: "#d2c5a6", accent: "#8c5f00", secondary: "#0d7269" },
  },
];

/**
 * The Christmas colours: holly red, pine green and frost by day; a pine-dark
 * winter night with candle-red and gold after dark. Worn over whichever theme
 * is chosen while the festive look is on (1 December to 6 January).
 */
export const CHRISTMAS: { dark: Palette; light: Palette } = {
  light: { bg: "#f3f7f6", surface: "#ffffff", surface2: "#eef4f2", surface3: "#e1ebe8", border: "#c9d7d4", borderStrong: "#8aa3a0", text: "#1d2b3a", muted: "#4a5868", subtle: "#56636f", accent: "#b51f30", secondary: "#1d7a4c" },
  dark: { bg: "#0b1511", surface: "#111f19", surface2: "#172a21", surface3: "#20382c", border: "#21392d", borderStrong: "#365646", text: "#eef6f1", muted: "#a8c2b5", subtle: "#88a396", accent: "#ff7077", secondary: "#f2c14e" },
};

export function getTheme(id: string): ThemePreset {
  if (id === "christmas") return { id: "inkwell", label: "Christmas", ...CHRISTMAS };
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** Relative luminance (WCAG) of a #rrggbb colour. */
export function luminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Pick black or white text for a filled accent button. */
export function readableOn(hex: string): string {
  return contrastRatio(hex, "#16131c") >= contrastRatio(hex, "#ffffff") ? "#16131c" : "#ffffff";
}

export function isHexColor(v: unknown): v is string {
  return typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
}

/** Mix two #rrggbb colours; t is the share of a (0..1). */
export function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * t + ((pb >> s) & 255) * (1 - t));
  return "#" + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}

/**
 * Light mode is white paper tinted by the chosen colour, never grey: the page and
 * cards are white, and every quieter surface and rule is a wash of the accent.
 * The same numbers are inlined in themeBootScript; keep the two in step.
 */
export function lightSurfaces(accent: string) {
  return {
    bg: "#ffffff", surface: "#ffffff",
    surface2: mixHex(accent, "#ffffff", 0.07),
    surface3: mixHex(accent, "#ffffff", 0.13),
    border: mixHex(accent, "#ffffff", 0.18),
    borderStrong: mixHex(accent, "#ffffff", 0.34),
  };
}

/** Variables written to <html style>. Pure so it can also run in the pre-hydration script. */
export function themeVars(themeId: string, mode: "dark" | "light", customAccent?: string | null): Record<string, string> {
  const p = getTheme(themeId)[mode];
  const accent = isHexColor(customAccent) ? customAccent : p.accent;
  const sf = mode === "light" && themeId !== "christmas" && themeId !== "inkwell" ? lightSurfaces(accent) : p;
  return {
    "--bg": sf.bg, "--surface": sf.surface, "--surface-2": sf.surface2, "--surface-3": sf.surface3,
    "--border": sf.border, "--border-strong": sf.borderStrong,
    "--text": p.text, "--text-muted": p.muted, "--text-subtle": p.subtle,
    "--accent": accent, "--secondary": p.secondary,
    "--accent-contrast": readableOn(accent),
  };
}

/**
 * Inline script run before React hydrates so the saved theme paints on the
 * first frame (no flash of the default theme). Kept dependency-free.
 */
export function themeBootScript(storageKey: string): string {
  const presets = JSON.stringify(Object.fromEntries(THEMES.map((t) => [t.id, { dark: t.dark, light: t.light }])));
  return `(function(){try{
var P=${presets};var C=${JSON.stringify(CHRISTMAS)};var s=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||"null");
var pr=(s&&s.prefs)||{};var id=P[pr.theme]?pr.theme:"inkwell";var m=pr.mode||"light";
if(m==="system"){m=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";}
var dt=new Date(),xm=(dt.getMonth()===11||(dt.getMonth()===0&&dt.getDate()<=6))&&!(pr.festive&&pr.festive.decorations===false);
var p=xm?C[m]:P[id][m];var a=!xm&&/^#[0-9a-f]{6}$/i.test(pr.customAccent||"")?pr.customAccent:p.accent;
if(xm)document.documentElement.dataset.festive="on";
if(m==="light"&&!xm&&id!=="inkwell"){var X=function(t){var x=parseInt(a.slice(1),16);return"#"+[16,8,0].map(function(s){var v=Math.round((x>>s&255)*t+255*(1-t));return(v<16?"0":"")+v.toString(16)}).join("")};p={bg:"#ffffff",surface:"#ffffff",surface2:X(.07),surface3:X(.13),border:X(.18),borderStrong:X(.34),text:p.text,muted:p.muted,subtle:p.subtle,secondary:p.secondary};}
var r=document.documentElement;r.dataset.mode=m;r.dataset.theme=id;
var cs=document.querySelector('meta[name="color-scheme"]');if(cs)cs.setAttribute("content","only "+m);
var map={"--bg":p.bg,"--surface":p.surface,"--surface-2":p.surface2,"--surface-3":p.surface3,"--border":p.border,"--border-strong":p.borderStrong,"--text":p.text,"--text-muted":p.muted,"--text-subtle":p.subtle,"--accent":a,"--secondary":p.secondary};
for(var k in map)r.style.setProperty(k,map[k]);
var n=parseInt(a.slice(1),16),L=[n>>16&255,n>>8&255,n&255].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});
var lum=.2126*L[0]+.7152*L[1]+.0722*L[2];r.style.setProperty("--accent-contrast",lum>.18?"#16131c":"#ffffff");
if(pr.textScale)r.style.fontSize=(16*pr.textScale)+"px";
if(pr.reducedMotion==="on")r.dataset.reducedMotion="on";
}catch(e){}})();`;
}
