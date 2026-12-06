// Copies the Pyodide runtime into public/pyodide so Python runs fully client-side
// from the app's own origin (no third-party CDN at runtime).
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const src = dirname(require.resolve("pyodide/package.json"));
const dest = join(process.cwd(), "public", "pyodide");
const files = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
mkdirSync(dest, { recursive: true });
for (const f of files) {
  if (!existsSync(join(src, f))) { console.error(`pyodide: missing ${f}`); process.exit(1); }
  cpSync(join(src, f), join(dest, f));
}
console.log(`pyodide: copied ${files.length} files to public/pyodide`);
