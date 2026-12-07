// Builds preview/dist/index.html: the real cats and tutor bundled into one page,
// plus any screenshots found in $SHOTS (written by `npm run e2e`).
// Usage: SHOTS=/path/to/e2e-shots npm run preview:build
import { build } from "esbuild";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const out = join(here, "dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// Screens worth showing, in order, from the e2e run.
const SHOTS = [
  ["01b-onboarding-name-cat.png", "Onboarding, one question per screen: naming your cat"],
  ["02-onboarding-done.png", "End of onboarding: your planned trail"],
  ["03-trail.png", "The learning trail"],
  ["03-dashboard.png", "Dashboard with your companion"],
  ["04-curriculum.png", "Curriculum board"],
  ["11-question-cat.png", "Full-screen question: your cat walks and jumps on the words"],
  ["12-question-snuggle.png", "Stuck for a while? The cat snuggles up to the right answer"],
  ["05-code-exercise.png", "A coding exercise with real tests"],
  ["07-tutor.png", "Built-in tutor explaining a failing test"],
  ["06-algorithms-compare.png", "Algorithm lab"],
  ["13-tcp-lab.png", "Networking lab: drop a TCP segment and watch it time out and be resent"],
  ["08-dashboard-light.png", "Light mode"],
  ["09-mobile-dashboard.png", "Phone: dashboard", true],
  ["10-mobile-lesson.png", "Phone: a lesson", true],
];
const shotsDir = process.env.SHOTS;
const shots = [];
if (shotsDir) for (const [f, title, mobile] of SHOTS) {
  if (!existsSync(join(shotsDir, f))) continue;
  copyFileSync(join(shotsDir, f), join(out, f));
  shots.push({ file: f, title, mobile: !!mobile });
}

const res = await build({
  entryPoints: [join(here, "main.tsx")],
  bundle: true, minify: true, write: false, format: "iife", target: "es2020",
  tsconfig: join(root, "tsconfig.json"), jsx: "automatic",
  define: {
    "process.env.NODE_ENV": '"production"',
    __SHOTS__: JSON.stringify(shots),
    __BUILT__: JSON.stringify(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })),
  },
  logLevel: "warning", logOverride: { "unsupported-directive": "silent" },
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

// The app's own theme variables and companion animations, so the cats look exactly as in the app.
const css = readFileSync(join(root, "src/app/globals.css"), "utf8");
const vars = css.slice(css.indexOf(":root {"), css.indexOf("@theme inline"));
const companion = css.slice(css.indexOf("/* ---------- Companion animations"), css.indexOf("/* UI transitions */"));
const touch = css.slice(css.indexOf("/* Touching the cat"));
const page = readFileSync(join(here, "page.css"), "utf8");

writeFileSync(join(out, "index.html"), `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pawprint preview</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css">
<style>
${vars}
${companion}
${touch}
${page}
</style></head>
<body><div id="root"><p style="padding:24px">Loading the cats…</p></div>
<script>${js}</script></body></html>`);
console.log(`preview/dist/index.html (${Math.round(js.length / 1024)} KB script, ${shots.length} screenshots)`);
