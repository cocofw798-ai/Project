/**
 * End-to-end checks against a running Pawprint server (default http://localhost:3100).
 *   npm run build && npx next start -p 3100   # in another terminal
 *   npm run e2e                                # BASE_URL=... to override
 *
 * Uses the Playwright library directly (no test runner) so it works with the
 * browser preinstalled in CI images. Screenshots go to $SHOTS (default ./e2e-shots).
 */
import { createRequire } from "node:module";
// Resolved with require() so a globally installed Playwright (NODE_PATH) also works.
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const SHOTS = process.env.SHOTS || "e2e-shots";
mkdirSync(SHOTS, { recursive: true });

let failures = 0;
const results = [];
let shotNo = 0;
async function step(name, fn) {
  const t = Date.now();
  let line;
  try { await fn(); line = `✓ ${name} (${Date.now() - t} ms)`; }
  catch (e) { failures++; try { await page.screenshot({ path: `${SHOTS}/fail-${++shotNo}.png` }); } catch { /* page may be closed */ } line = `✗ ${name}\n    ${String(e.message || e).split("\n").slice(0, 6).join("\n    ")}`; }
  results.push(line);
  console.log(line);
}
function assert(c, msg) { if (!c) throw new Error(msg); }

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
ctx.setDefaultTimeout(Number(process.env.E2E_TIMEOUT || 20000));
const page = await ctx.newPage();
const consoleErrors = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push(String(e)));

await step("redirects a new visitor to onboarding", async () => {
  await page.goto(BASE + "/");
  await page.waitForURL("**/onboarding", { timeout: 15000 });
  await page.getByRole("heading", { name: /Study computing properly/ }).waitFor();
  await page.screenshot({ path: `${SHOTS}/01-welcome.png` });
});

await step("onboarding: full-screen name, companion, its name, major, level, placement, then a planned trail", async () => {
  assert(await page.getByPlaceholder("Your first name").inputValue() === "", "nobody else's name is filled in");
  assert(await page.getByRole("button", { name: "Get started" }).isDisabled(), "a name is needed first");
  await page.getByPlaceholder("Your first name").fill("Sam");
  await page.getByRole("button", { name: "Get started" }).click();
  await page.getByRole("heading", { name: /Nice to meet you, Sam/ }).waitFor();
  await page.getByRole("radio", { name: /white cat/i }).first().click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("heading", { name: /What will you call/ }).waitFor();
  await page.locator("#catname").fill("Pip");
  await page.locator(".roam-bubble", { hasText: "Pip? I like it." }).waitFor({ timeout: 5000 });
  await page.waitForTimeout(1800); // let the cat finish walking on
  await page.screenshot({ path: `${SHOTS}/01b-onboarding-name-cat.png` });
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: /Computer Engineering/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  assert(await page.getByRole("button", { name: "Plan my trail" }).isDisabled(), "a level must be chosen first");
  await page.getByRole("radio", { name: /Brand new/ }).click();
  await page.getByRole("button", { name: "Plan my trail" }).click();
  await page.getByRole("button", { name: "Yes, quiz me" }).click();
  // Six placement questions, one per screen; answer the first and skip the rest.
  await page.getByText("Placement · 1 of 6").waitFor();
  await page.getByRole("radio", { name: "5", exact: true }).click();
  for (let i = 2; i <= 6; i++) { await page.getByText(`Placement · ${i} of 6`).waitFor(); await page.getByRole("button", { name: /not sure/ }).click(); }
  await page.getByRole("heading", { name: /Sam, here's your trail/ }).waitFor();
  await page.getByText("start here").waitFor();
  await page.screenshot({ path: `${SHOTS}/02-onboarding-done.png` });
  await page.getByRole("button", { name: /Start my trail/ }).click();
  await page.waitForURL(BASE + "/path");
  await page.getByText(/You are here/).waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/03-trail.png` });
  await page.goto(BASE + "/");
  await page.getByText(/Good (morning|afternoon|evening)|Working late|Merry Christmas|Happy Christmas Eve|Happy New Year/).first().waitFor();
  await page.getByText(/Next on your trail/).waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/03-dashboard.png` });
});

await step("a trail stop runs one exercise at a time, with skip and a summary", async () => {
  await page.goto(BASE + "/path/dl-gates--practice");
  await page.getByText(/^1 \/ \d+$/).waitFor();
  const total = Number((await page.getByText(/^1 \/ \d+$/).textContent()).split("/")[1]);
  assert(await page.getByRole("button", { name: /Continue|Finish/ }).isDisabled(), "continue waits for a correct answer");
  // Skipping sends an exercise to the back once; skipping everything twice ends the session.
  for (let i = 0; i < total * 2; i++) {
    const btn = page.getByRole("button", { name: /^Skip/ });
    if (!(await btn.isVisible())) break;
    await btn.click();
  }
  await page.getByRole("heading", { name: /Good effort|Stop complete/ }).waitFor();
  await page.getByRole("link", { name: "Back to the trail" }).waitFor();
});

await step("curriculum board shows the approximation notice and course suggestions", async () => {
  // University details moved out of onboarding; they're set in Settings and on the board.
  await page.goto(BASE + "/settings");
  await page.getByLabel("Learning path").selectOption("university");
  await page.goto(BASE + "/curriculum");
  await page.getByText("Approximation.").waitFor();
  await page.getByLabel("Course name").fill("Digital Systems");
  await page.getByLabel("Course name").press("Enter");
  await page.getByRole("button", { name: "Digital Logic" }).first().waitFor();
  await page.screenshot({ path: `${SHOTS}/04-curriculum.png`, fullPage: false });
});

const exercises = JSON.parse(await (await import("node:fs/promises")).readFile(new URL("./exercises.json", import.meta.url), "utf8"));
await step(`runs ${exercises.length} reference solutions in the sandboxed workers`, async () => {
  const report = await page.evaluate(async (exs) => {
    const spawn = (lang) => new Promise((resolve, reject) => {
      const w = lang === "python" ? new Worker("/workers/python-worker.mjs", { type: "module" }) : new Worker("/workers/js-worker.js");
      w.onmessage = (e) => { if (e.data.type === "ready") resolve(w); if (e.data.type === "fatal") reject(new Error(e.data.error)); };
      w.onerror = (e) => reject(new Error(e.message));
    });
    const workers = { python: await spawn("python"), javascript: await spawn("javascript") };
    let seq = 0;
    const run = (lang, code, tests) => new Promise((resolve) => {
      const id = ++seq; const w = workers[lang];
      const t = setTimeout(() => resolve({ timeout: true, tests: [] }), 20000);
      const h = (e) => { if (e.data.id === id) { clearTimeout(t); w.removeEventListener("message", h); resolve(e.data); } };
      w.addEventListener("message", h);
      w.postMessage({ id, code, tests: tests.map((x) => ({ name: x.name, expr: x.expr, expected: x.expected, hidden: !!x.hidden })) });
    });
    const out = [];
    for (const ex of exs) {
      const sol = await run(ex.language, ex.solution, ex.tests);
      const start = await run(ex.language, ex.starter, ex.tests);
      out.push({ id: ex.id, solOk: !sol.error && sol.tests.length === ex.tests.length && sol.tests.every((t) => t.passed), solErr: sol.error || sol.tests.filter((t) => !t.passed).map((t) => `${t.name}: ${t.error || `${t.actual} != ${t.expected}`}`).join("; "), starterPasses: !start.error && start.tests.length > 0 && start.tests.every((t) => t.passed) });
    }
    return out;
  }, exercises);
  const bad = report.filter((r) => !r.solOk || r.starterPasses);
  assert(!bad.length, bad.map((b) => `${b.id}: ${!b.solOk ? `solution fails (${b.solErr})` : "starter already passes"}`).join("\n"));
});

await step("network is blocked inside the code sandbox", async () => {
  const r = await page.evaluate(async () => {
    const w = new Worker("/workers/js-worker.js");
    await new Promise((res) => (w.onmessage = (e) => e.data.type === "ready" && res()));
    const code = "const P = Object.getPrototypeOf(self); console.log(typeof fetch, typeof XMLHttpRequest, typeof WebSocket, typeof (P && P.fetch), typeof self.indexedDB);";
    return await new Promise((res) => { w.onmessage = (e) => res(e.data); w.postMessage({ id: 1, code, tests: [] }); });
  });
  assert(r.stdout.trim() === "undefined undefined undefined undefined undefined", `JS worker exposes network APIs: ${r.stdout} ${r.error ?? ""}`);
  const py = await page.evaluate(async () => {
    const w = new Worker("/workers/python-worker.mjs", { type: "module" });
    await new Promise((res) => (w.onmessage = (e) => e.data.type === "ready" && res()));
    return await new Promise((res) => { w.onmessage = (e) => res(e.data); w.postMessage({ id: 1, code: "import js\nprint(hasattr(js, 'fetch') and js.fetch is not None)", tests: [] }); });
  });
  assert(/^False/.test(py.stdout.trim()) || /fetch/.test(py.error ?? ""), `Python worker exposes fetch: ${py.stdout} ${py.error ?? ""}`);
});

await step("lesson: answer MCQ, run Python in the editor, see hidden-test feedback", async () => {
  await page.goto(BASE + "/lessons/pf-variables");
  await page.getByRole("heading", { level: 1 }).waitFor();
  const mcq = page.locator("section", { has: page.locator("#ex-pf-var-mcq-div") });
  await mcq.getByRole("radio").nth(0).check();
  await mcq.getByRole("button", { name: "Check answer" }).click();
  await mcq.getByRole("status").waitFor();
  await mcq.getByRole("button", { name: /^Hint/ }).click();
  await mcq.getByText("Hint 1.").waitFor();

  const code = page.locator("section", { has: page.locator("#ex-pf-var-code-temp") });
  const editor = code.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("def celsius_to_fahrenheit(c):\nreturn c * 9 / 5 + 32\n");
  await code.getByRole("button", { name: "Run tests" }).click();
  await code.getByText(/All 4 tests passed/).waitFor({ timeout: 60000 });
  await code.screenshot({ path: `${SHOTS}/05-code-exercise.png` });
});

await step("infinite loop is stopped by the time limit", async () => {
  await page.goto(BASE + "/coding");
  const editor = page.locator(".cm-content").first();
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("while True:\npass\n");
  await page.getByRole("button", { name: /^Run$/ }).click();
  await page.getByText("Stopped: time limit reached").waitFor({ timeout: 40000 });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("print(sum(range(10)))\n");
  await page.keyboard.press("ControlOrMeta+Enter");
  await page.locator("pre", { hasText: /^45\s*$/ }).waitFor({ timeout: 60000 });
});

await step("labs render and step", async () => {
  await page.goto(BASE + "/labs/algorithms");
  await page.getByRole("button", { name: "Step", exact: true }).click();
  await page.getByRole("tab", { name: "Compare" }).click();
  await page.getByRole("button", { name: /Play/ }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/06-algorithms-compare.png` });
  await page.goto(BASE + "/labs/logic");
  await page.getByRole("tab", { name: "Circuit builder" }).click();
  await page.getByRole("table", { name: "Circuit truth table" }).waitFor();
});

await step("systems labs: the CPU runs a program, schedulers compare, TCP retransmits", async () => {
  await page.goto(BASE + "/labs/architecture");
  await page.getByRole("button", { name: "Run to end" }).click();
  await page.getByText("Halted after 6 instructions").waitFor();
  assert((await page.getByText(/^Output:/).innerText()).includes("12"), "7 + 5 should output 12");
  await page.getByRole("tab", { name: "Cache" }).click();
  await page.getByRole("button", { name: "First access" }).click();
  await page.getByText(/compulsory miss/).waitFor();
  await page.goto(BASE + "/labs/operating-systems");
  const avgWait = page.locator("dl > div", { hasText: "Average waiting" }).locator("dd");
  assert((await avgWait.innerText()) === "17", "FCFS convoy: average wait 17");
  await page.getByLabel("Scheduling algorithm").selectOption("sjf");
  await page.waitForFunction(() => [...document.querySelectorAll("dl > div")].some((d) => d.textContent?.startsWith("Average waiting") && d.querySelector("dd")?.textContent === "3"));
  await page.goto(BASE + "/labs/networking");
  await page.getByRole("tab", { name: "TCP" }).click();
  await page.getByRole("button", { name: /DATA seq=1001.*lose/ }).first().click();
  await page.getByText(/1 retransmission/).waitFor();
  await page.screenshot({ path: `${SHOTS}/13-tcp-lab.png` });
});

await step("circuit exercise accepts a correct XOR build", async () => {
  await page.goto(BASE + "/lessons/dl-gates");
  const sec = page.locator("section", { has: page.locator("#ex-dl-g-circuit-xor") });
  for (let i = 0; i < 5; i++) await sec.getByRole("button", { name: "+ Add gate" }).click();
  const wire = async (g, type, a, b) => {
    await sec.getByLabel(`Gate ${g} type`).selectOption(type);
    await sec.getByLabel(`Gate ${g} input 1`).selectOption(a);
    if (b) await sec.getByLabel(`Gate ${g} input 2`).selectOption(b);
  };
  await wire(1, "NOT", "in:0"); await wire(2, "NOT", "in:1");
  await wire(3, "AND", "in:0", "g:1"); await wire(4, "AND", "g:0", "in:1"); await wire(5, "OR", "g:2", "g:3");
  await sec.getByLabel("Circuit output").selectOption("g:4");
  await sec.getByRole("button", { name: "Check answer" }).click();
  await sec.getByText("Your circuit matches the truth table.").waitFor();
});

await step("built-in tutor: debugs real test results, gives hints, explains, quizzes", async () => {
  await page.goto(BASE + "/lessons/pf-functions");
  const sec = page.locator("section", { has: page.locator("#ex-pf-fn-code-digits") });
  const editor = sec.locator(".cm-content");
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  // A classic mistake: printing instead of returning.
  await page.keyboard.type("def sum_digits(n):\ntotal = 0\nfor d in str(n):\ntotal += int(d)\nprint(total)\n");
  await sec.getByRole("button", { name: "Run tests" }).click();
  await sec.getByText(/\/4 tests passed/).waitFor({ timeout: 60000 });
  await sec.getByRole("button", { name: "Explain my error" }).click();
  const panel = page.getByRole("dialog", { name: "Tutor" });
  await panel.getByText("Built-in · runs on your device").waitFor();
  await panel.getByText(/sum_digits\(472\)/).first().waitFor();
  await panel.getByText(/didn’t return anything on this path/).first().waitFor();
  await panel.getByText("From your code and its real test results").waitFor();

  await panel.getByRole("button", { name: "Another hint" }).click();
  await panel.getByText(/Hint 1 of \d/).waitFor();

  await panel.getByLabel("Message the tutor").fill("what is a base case?");
  await panel.getByRole("button", { name: "Send" }).click();
  await panel.getByText(/RecursionError/).last().waitFor();

  await panel.getByLabel("Message the tutor").fill("who won the 1966 world cup");
  await panel.getByRole("button", { name: "Send" }).click();
  await panel.getByText(/couldn’t find that in Pawprint’s lessons/).waitFor();

  await panel.getByRole("button", { name: "Quiz me" }).last().click();
  await panel.getByText("Reply with a letter.").last().waitFor();
  await panel.getByLabel("Message the tutor").fill("A");
  await panel.getByRole("button", { name: "Send" }).click();
  await panel.getByText(/^(✓ Correct|Not quite)/).last().waitFor();
  await page.screenshot({ path: `${SHOTS}/07-tutor.png` });
  await panel.getByRole("button", { name: "Close tutor" }).click();

  // The optional cloud endpoint still refuses honestly when nobody configured it.
  const status = await (await fetch(BASE + "/api/tutor")).json();
  const post = await fetch(BASE + "/api/tutor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "ask", message: "hi", history: [], context: {} }) });
  if (!status.configured) assert(post.status === 503, `expected 503 when unconfigured, got ${post.status}`);
});

await step("each cat behaves differently on the dashboard", async () => {
  // Marmalade rests lying down with half-closed eyes; Ink and Quill sit.
  const tails = {};
  for (const [i, id] of ["black", "orange", "white"].entries()) {
    await page.goto(BASE + "/settings");
    await page.getByRole("radiogroup", { name: "Choose your companion" }).getByRole("radio").nth(i).click();
    await page.waitForTimeout(700);
    await page.goto(BASE + "/");
    const svg = page.locator(`svg.cat--${id}`).first();
    await svg.waitFor();
    tails[id] = await svg.evaluate((el) => ["cat-tail-wrap", "cat-tail-floor", "cat-tail-up"].filter((c) => el.querySelector(`.cat-pose:not(.is-hidden) .${c}`)).join());
    const visiblePose = await svg.evaluate((el) => [...el.querySelectorAll(".cat-pose:not(.is-hidden)")].map((g) => [...g.classList].find((c) => c.startsWith("cat-pose-"))).join());
    if (id === "orange") assert(/lie|sprawl|curl/.test(visiblePose), `orange should start lying down, got ${visiblePose}`);
    else assert(visiblePose === "cat-pose-sit", `${id} should start sitting, got ${visiblePose}`);
    await page.screenshot({ path: `${SHOTS}/08-cat-${id}.png`, clip: { x: 240, y: 60, width: 700, height: 360 } });
  }
  // All three sit like the style-A drawing: tail wrapped round the front paws.
  assert(tails.black === "cat-tail-wrap" && tails.white === "cat-tail-wrap", `unexpected tails ${JSON.stringify(tails)}`);
});

await step("in browsers that recolour drawings, cats are painted on a canvas in their true colours", async () => {
  // Force the canvas path (phone dark modes that recolour SVG trigger it on their own).
  await page.evaluate(() => localStorage.setItem("pawprint.catCanvas", "1"));
  await page.goto(BASE + "/");
  const art = page.locator(".cat-art").filter({ has: page.locator("svg.cat--white") }).first();
  await art.locator("canvas").waitFor();
  await page.waitForTimeout(500);
  const r = await art.evaluate((el) => {
    const c = el.querySelector("canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let painted = 0, quillWhite = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 250) painted++;
      // Quill's fur is shaded now, so count anything near-white (an inverted drawing would be dark).
      if (d[i + 3] > 250 && d[i] >= 0xe6 && d[i + 1] >= 0xe0 && d[i + 2] >= 0xdc) quillWhite++;
    }
    return { svgOpacity: getComputedStyle(el.querySelector("svg")).opacity, painted, quillWhite };
  });
  assert(r.svgOpacity === "0", "the drawing hides once the canvas is painted");
  assert(r.painted > 2000 && r.quillWhite > 200, `canvas should hold Quill in true white, got ${JSON.stringify(r)}`);
  await page.screenshot({ path: `${SHOTS}/08-cat-canvas.png`, clip: { x: 240, y: 60, width: 700, height: 360 } });
  // Touch still lands on the (invisible) drawing. The cat may be mid-dash, so find it again each try.
  const cat = page.getByRole("button", { name: /your companion/ });
  for (let attempt = 0; ; attempt++) {
    const box = await cat.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
    await page.mouse.down();
    const ok = await page.getByText("purring…").waitFor({ timeout: 3000 }).then(() => true, () => false);
    await page.mouse.up();
    if (ok) break;
    assert(attempt < 2, "holding the cat strokes it");
    await page.waitForTimeout(800);
  }
  await page.evaluate(() => localStorage.removeItem("pawprint.catCanvas"));
  await page.goto(BASE + "/");
  await page.locator("svg.cat--white").first().waitFor();
  assert(await page.locator(".cat-art canvas").count() === 0, "browsers that draw SVG faithfully keep the plain drawing");
});

await step("cats can be tapped and stroked", async () => {
  // Quill (the last cat chosen above) is on the dashboard. Pressing and holding strokes it.
  const cat = page.getByRole("button", { name: /your companion/ });
  const box = await cat.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7);
  await page.mouse.down();
  await page.getByText("purring…").waitFor({ timeout: 3000 });
  await page.mouse.up();
  await page.getByText("tap the head, body or tail · hold to stroke").waitFor({ timeout: 3000 });
  // A quick tap on the head is a pet, not a stroke.
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.35);
  await page.waitForTimeout(300);
  assert(!(await page.getByText("purring…").isVisible()), "a tap should not start stroking");
});

await step("theme, light mode and companion switching persist", async () => {
  await page.goto(BASE + "/settings");
  await page.getByRole("radio", { name: /Ocean/ }).click();
  await page.getByRole("radiogroup", { name: "Colour mode" }).getByRole("radio", { name: "Light" }).click();
  await page.getByRole("radiogroup", { name: "Choose your companion" }).getByRole("radio").nth(1).click();
  await page.reload();
  const mode = await page.evaluate(() => document.documentElement.dataset.mode);
  assert(mode === "light", `mode after reload: ${mode}`);
  const checked = await page.getByRole("radiogroup", { name: "Choose your companion" }).getByRole("radio", { checked: true }).textContent();
  assert(/Marmalade/.test(checked ?? ""), `companion after reload: ${checked}`);
  await page.goto(BASE + "/");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/08-dashboard-light.png` });
});

await step("each cat speaks its lines in its own recorded voice, and the voice can be switched off", async () => {
  await page.goto(BASE + "/settings");
  const clips = [];
  const onReq = (r) => { if (r.url().includes("/voices/")) clips.push(r.url()); };
  page.on("request", onReq);
  try {
    // Picking a cat plays its sample line (Quill is the third cat).
    const picker = page.getByRole("radiogroup", { name: "Choose your companion" }).getByRole("radio");
    const heard = page.waitForResponse((r) => r.url().includes("/voices/white/"), { timeout: 5000 });
    await picker.nth(2).click();
    const res = await heard;
    assert([200, 206].includes(res.status()) && /audio\/mpeg/.test(res.headers()["content-type"] ?? ""), `clip answered ${res.status()} ${res.headers()["content-type"]}`);
    // With spoken voices off, picking a cat stays silent.
    const sw = page.getByRole("switch", { name: "Cats speak out loud" });
    await sw.click();
    const before = clips.length;
    await picker.nth(1).click();
    await page.waitForTimeout(800);
    assert(clips.length === before, `a clip was fetched with voices off: ${clips.slice(before).join(", ")}`);
    await sw.click();
    await picker.nth(1).click(); // back to Marmalade, as the steps after this expect
    await page.waitForTimeout(300);
  } finally {
    page.off("request", onReq);
  }
});

await step("search finds lessons", async () => {
  await page.goto(BASE + "/search?q=binary%20search");
  await page.getByRole("link", { name: /Binary search/ }).first().waitFor();
});

await step("play room: treats get eaten, locked toys show how far away they are", async () => {
  await page.goto(BASE + "/play");
  await page.getByRole("heading", { name: /Play with/ }).waitFor();
  const laser = page.locator('[data-toy="laser"]');
  const stops = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("pawprint.state")); return s.path.reviews.length; });
  if (stops < 10) {
    assert(await laser.isDisabled(), "the laser should be locked this early");
    await page.getByText("Unlocks at 10 stops").waitFor();
  }
  await page.locator('[data-toy="treats"]').click();
  await page.getByRole("button", { name: "Drop a treat" }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("pawprint.state")).play.treatsEaten > 0, null, { timeout: 15000 });
  await page.screenshot({ path: `${SHOTS}/11-play-treats.png` });
  await page.getByRole("button", { name: "Put it away" }).click();
});

await step("play room: hot chocolate is out from the start, and Quill knows better", async () => {
  await page.goto(BASE + "/settings");
  await page.getByRole("radiogroup", { name: "Choose your companion" }).getByRole("radio").nth(2).click();
  await page.waitForTimeout(600);
  await page.goto(BASE + "/play");
  await page.getByRole("heading", { name: /Play with/ }).waitFor();
  const mug = page.locator('[data-toy="cocoa"]:visible, [data-chip="cocoa"]:visible').first();
  assert(!(await mug.isDisabled()), "hot chocolate needs no stops");
  await mug.click();
  await page.locator('[data-el="cocoa"]').waitFor();
  await page.locator('[data-el="say"]', { hasText: "chocolate kills us" }).waitFor({ timeout: 15000 });
  await page.screenshot({ path: `${SHOTS}/11-play-cocoa.png` });
  await page.getByRole("button", { name: "Put it away" }).click();
  await page.goto(BASE + "/settings");
  await page.getByRole("radiogroup", { name: "Choose your companion" }).getByRole("radio").nth(0).click();
  await page.waitForTimeout(600);
});

await step("play room: floor items, and Ink has views on cucumbers", async () => {
  await page.goto(BASE + "/play");
  await page.getByRole("heading", { name: /Play with/ }).waitFor();
  assert(await page.locator('[data-toy="cucumber"]').count() === 1 && await page.locator('[data-toy="laptop"]').count() === 1, "new items are in the toy box");
  await page.locator('[data-toy="cucumber"]').click();
  await page.locator('[data-el="item"]').waitFor();
  await page.locator('[data-el="say"]', { hasText: "surprised" }).waitFor({ timeout: 20000 });
  await page.screenshot({ path: `${SHOTS}/11-play-cucumber.png` });
  await page.getByRole("button", { name: "Put it away" }).click();
});

await step("focus timer: the block ends, the break starts, a treat is earned", async () => {
  await page.goto(BASE + "/focus");
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.getByRole("link", { name: /^Focus: .* left/ }).waitFor();
  assert(/Focus/.test(await page.title()), "the tab title should show the time");
  await page.screenshot({ path: `${SHOTS}/12-focus-running.png` });
  // Bring the end of the block forward instead of waiting 25 minutes (after the app's own debounced save).
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("pawprint.state"));
    s.timer.endsAt = new Date(Date.now() + 1000).toISOString();
    localStorage.setItem("pawprint.state", JSON.stringify(s));
  });
  await page.reload();
  await page.getByText(/Focus done: 25 minutes/).waitFor({ timeout: 8000 });
  await page.getByRole("link", { name: /^Break: .* left/ }).waitFor();
  const t = await page.evaluate(() => JSON.parse(localStorage.getItem("pawprint.state")).timer);
  assert(t.done === 1 && t.phase === "break", `timer after the block: ${JSON.stringify(t)}`);
  await page.getByRole("button", { name: "Skip the break" }).waitFor();
  await page.screenshot({ path: `${SHOTS}/13-focus-break.png` });
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("pawprint.state")); s.timer.phase = "idle"; s.timer.endsAt = null; localStorage.setItem("pawprint.state", JSON.stringify(s)); });
});

await step("birthday: nothing shows on anyone else's device, not even with the preview flag", async () => {
  await page.goto(BASE + "/?birthday=preview");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await page.waitForTimeout(1500);
  assert(await page.getByRole("dialog", { name: /birthday/i }).count() === 0, "no birthday invite without her link");
  await page.goto(BASE + "/?for=not-the-key&birthday=preview");
  await page.waitForTimeout(1500);
  assert(await page.getByRole("dialog", { name: /birthday/i }).count() === 0, "a wrong key unlocks nothing");
  assert(!page.url().includes("for="), "the key is taken out of the address bar");
  assert(await page.evaluate(() => localStorage.getItem("pawprint.letterKey")) === null, "a wrong key is not remembered");
  assert(await page.getByRole("button", { name: /You pick tonight|Why I love you/ }).count() === 0, "no keepsakes on the dashboard");
  assert(await page.locator(".daily-reason, .bunting").count() === 0, "no daily reason or bunting for anyone else");
  await page.goto(BASE + "/play?birthday=preview");
  await page.getByRole("heading", { name: /Play with/ }).waitFor();
  await page.waitForTimeout(800);
  assert(await page.getByRole("button", { name: /birthday present/i }).count() === 0, "no present in anyone else's play room");
  assert(await page.locator('[data-toy="cake"], [data-chip="cake"]').count() === 0, "no cake toy for anyone else");
  await page.goto(BASE + "/?birthday=off");
});

await step("festive look: Christmas colours, costumes, lights, snow and a tree, and it can be switched off", async () => {
  // The preview flag shows the December look in any month.
  await page.goto(BASE + "/?festive=preview");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await page.waitForTimeout(800);
  assert(await page.locator(".fairy-bulb").count() > 0, "fairy lights hang from the top bar");
  assert(await page.locator(".cat-antlers, .cat-santa-hat, .cat-elf-hat").count() > 0, "the cat is dressed up for Christmas");
  assert(await page.evaluate(() => document.documentElement.dataset.festive) === "on", "the whole app wears Christmas colours");
  assert(await page.locator("canvas.festive-snow").count() === 1, "snow falls behind the page");
  const door = page.locator(".advent-door:not(:disabled)").first();
  await door.scrollIntoViewIfNeeded();
  await door.click();
  await page.locator(".advent-fact").waitFor();
  assert(await page.locator(".advent-door.is-open").count() >= 1, "an advent door opens and stays open");
  assert((await page.locator(".advent-fact").innerText()).includes("Door "), "and a cat tells a fact behind it");
  await page.goto(BASE + "/play");
  await page.getByRole("heading", { name: /Play with/ }).waitFor();
  assert(await page.locator(".tree-star").count() === 1, "a tree stands in the play room");
  await page.goto(BASE + "/settings#appearance");
  await page.locator("#festive-snow").click();
  await page.waitForTimeout(200);
  assert(await page.locator("canvas.festive-snow").count() === 0, "snow can be turned off on its own");
  await page.locator("#festive-look").click();
  await page.waitForTimeout(200);
  assert(await page.locator(".fairy-bulb, .cat-santa-hat, .cat-antlers, .cat-elf-hat").count() === 0, "the whole look can be turned off");
  assert(await page.evaluate(() => document.documentElement.dataset.festive) === undefined, "and the usual colours come back");
  await page.locator("#festive-look").click();
  await page.waitForTimeout(200);
  await page.locator("#festive-snow").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(BASE + "/");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await page.waitForTimeout(500);
  // Never set up (still the default 300px canvas) and so never drawn on.
  assert(await page.evaluate(() => document.querySelector("canvas.festive-snow")?.width ?? 300) === 300, "no snow falls with motion reduced");
  await page.emulateMedia({ reducedMotion: null });
  await page.goto(BASE + "/?festive=off");
});

// Her own letter can only be checked with her key, which lives outside the repository.
if (process.env.LETTER_KEY) await step("birthday: with her link, the cat brings an envelope, the letter opens, and the cat celebrates", async () => {
  await page.goto(BASE + `/?for=${encodeURIComponent(process.env.LETTER_KEY)}&birthday=preview`);
  // No words from the letter (or her name) are quoted here: the repository is public.
  await page.getByRole("heading", { name: /has something for you, \S/ }).waitFor();
  await page.getByRole("button", { name: /Open the envelope/ }).click({ force: true });
  await page.locator(".birthday-letter-title").waitFor();
  assert(await page.getByRole("dialog").locator("p").count() >= 4, "the whole letter is shown");
  await page.screenshot({ path: `${SHOTS}/14-birthday-letter.png` });
  assert(await page.locator(".birthday-happy.is-bouncing").count() === 1, "the cat jumps for joy");
  // Then the cake: tap every flame out and the cat cheers.
  await page.getByRole("button", { name: /Make a wish/ }).click();
  await page.getByRole("heading", { name: /Make a wish/ }).waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/14b-birthday-cake.png` });
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: /Blow out candle/ }).first().click();
  await page.getByRole("heading", { name: "Wish made." }).waitFor();
  assert(await page.locator(".birthday-happy.is-bouncing").count() === 1, "the cat cheers once the candles are out");
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/14c-birthday-wish-made.png` });
  // There's more in the envelope: the note, then the coupon.
  await page.getByRole("dialog").getByRole("button", { name: /Why I love you/ }).click();
  await page.getByRole("heading", { name: "Why I love you" }).waitFor();
  assert(await page.locator(".reasons-line").count() >= 20, "every reason is in the note");
  await page.getByRole("button", { name: /pick one for me/ }).click();
  await page.locator(".reasons-bubble").waitFor();
  await page.waitForTimeout(3500);
  await page.screenshot({ path: `${SHOTS}/14d-reasons.png` });
  await page.getByRole("button", { name: "Close", exact: true }).first().click();
  // On the dashboard: bunting, and the cat brings today's reason.
  assert(await page.locator(".bunting").count() === 1, "bunting across the top on the day");
  await page.locator(".daily-reason blockquote").waitFor();
  assert((await page.locator(".daily-reason blockquote").innerText()).trim().length > 0, "today's reason is shown");
  // From the dashboard, any time: the coupon.
  await page.getByRole("button", { name: /You pick tonight/ }).click();
  await page.getByRole("heading", { name: "You pick tonight" }).waitFor();
  await page.getByRole("radio", { name: /Game night/ }).click();
  await page.getByRole("button", { name: "Use my coupon" }).click();
  await page.locator(".coupon-stamp", { hasText: "Game night" }).waitFor();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("pawprint.state")).birthday.couponUses?.length === 1, null, { timeout: 5000 }); // the use is remembered
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/14e-coupon.png` });
  await page.getByRole("button", { name: "Close", exact: true }).first().click();
  // The present in the play room: unwrap it, and give the cat a slice.
  await page.goto(BASE + "/play");
  await page.getByRole("button", { name: /^Later:/ }).click(); // preview brings the envelope back on every visit
  await page.getByRole("button", { name: /birthday present/i }).click();
  await page.locator('[data-toy="cake"][aria-pressed="true"]').waitFor({ timeout: 8000 });
  await page.getByRole("button", { name: /Give .* a slice/ }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOTS}/14f-play-cake.png` });
  await page.waitForFunction(() => !!JSON.parse(localStorage.getItem("pawprint.state")).birthday.presentOpenedAt, null, { timeout: 5000 }); // stays unwrapped
  await page.goto(BASE + "/");
  const opened = await page.evaluate(() => JSON.parse(localStorage.getItem("pawprint.state")).birthday.openedAt);
  assert(opened === null, "a preview must not mark the letter as read");
  // A backup made on her phone carries the key: restored on a new phone, the surprise comes with it.
  await page.goto(BASE + "/settings");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Export my data/ }).click()]);
  const backup = JSON.parse(await (await import("node:fs")).promises.readFile(await dl.path(), "utf8"));
  assert(typeof backup.letterKey === "string" && backup.letterKey.length > 0, "her backup holds the key");
  const fresh = await browser.newContext();
  const np = await fresh.newPage();
  await np.goto(BASE + "/");
  await np.waitForURL("**/onboarding");
  await np.locator("#restore").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
  await np.waitForFunction(() => !!localStorage.getItem("pawprint.letterKey"), null, { timeout: 8000 });
  assert(await np.evaluate(() => JSON.parse(localStorage.getItem("pawprint.state")).profile.onboarded), "the restore skips setup");
  await np.goto(BASE + "/?birthday=preview");
  await np.getByRole("heading", { name: /has something for you, \S/ }).waitFor();
  await fresh.close();
  await page.goto(BASE + "/?birthday=off");
  // Leave this browser as anyone else's again.
  await page.evaluate(() => localStorage.removeItem("pawprint.letterKey"));
});

await step("mobile layout: bottom navigation and lesson", async () => {
  const m = await browser.newContext({ ...devices["iPhone 13"] });
  await m.addInitScript((state) => localStorage.setItem("pawprint.state", state), await page.evaluate(() => localStorage.getItem("pawprint.state")));
  const mp = await m.newPage();
  mp.on("pageerror", (e) => consoleErrors.push(String(e)));
  await mp.goto(BASE + "/");
  await mp.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Play" }).waitFor();
  await mp.screenshot({ path: `${SHOTS}/09-mobile-dashboard.png` });
  await mp.goto(BASE + "/lessons/ds-stacks-queues");
  await mp.getByRole("button", { name: "push" }).click();
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert(!overflow, "page overflows horizontally on mobile");
  await mp.screenshot({ path: `${SHOTS}/10-mobile-lesson.png` });
  for (const route of ["/", "/path", "/curriculum", "/explore", "/coding", "/labs/architecture", "/labs/operating-systems", "/labs/networking", "/progress", "/projects", "/settings", "/play", "/focus"]) {
    await mp.goto(BASE + route);
    await mp.waitForTimeout(400);
    const width = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(width <= 1, `${route} overflows horizontally on mobile by ${width}px`);
  }
  await m.close();
});

await step("a long history doesn't make the phone layout wider than the screen", async () => {
  // Long activity labels and pinned subjects are cut short with an ellipsis; they must never widen the page.
  const raw = JSON.parse(await page.evaluate(() => localStorage.getItem("pawprint.state")));
  const long = "Solved: Write a function that computes the discounted return of a reward sequence with a given discount factor";
  raw.activity = Array.from({ length: 7 }, (_, i) => ({ at: new Date(Date.now() - i * 60000).toISOString(), kind: "exercise", label: `${long} (${i})`, href: "/lessons/rl-mdp" }));
  raw.pinnedSubjects = ["embedded-systems", "hdl-fpga", "electric-circuits"];
  for (const device of ["Galaxy S9+", "iPhone SE"]) {
    const m = await browser.newContext({ ...devices[device] });
    await m.addInitScript((state) => localStorage.setItem("pawprint.state", state), JSON.stringify(raw));
    const mp = await m.newPage();
    for (const route of ["/", "/progress", "/path", "/saved"]) {
      await mp.goto(BASE + route);
      await mp.waitForTimeout(500);
      const width = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert(width <= 1, `${route} on ${device} overflows horizontally by ${width}px`);
    }
    if (device === "Galaxy S9+") await mp.screenshot({ path: `${SHOTS}/11-mobile-long-history.png`, fullPage: true });
    await m.close();
  }
});

await step("large phone text (Android font size at 150%) still fits the screen", async () => {
  // A phone's system font size scales every rem. Anything that can't shrink pushes the page wider,
  // and the browser then zooms the whole app out. Measure against the device's real width (320).
  const raw = await page.evaluate(() => localStorage.getItem("pawprint.state"));
  const m = await browser.newContext({ ...devices["Galaxy S9+"] });
  await m.addInitScript((state) => localStorage.setItem("pawprint.state", state), raw);
  const mp = await m.newPage();
  const routes = ["/", "/path", "/play", "/progress", "/curriculum", "/settings", "/focus", "/search", "/labs/operating-systems", "/labs/architecture", "/labs/networking", "/labs/algorithms", "/lessons/tm-stride"];
  for (const route of routes) {
    await mp.goto(BASE + route);
    await mp.waitForTimeout(400);
    const width = await mp.evaluate(async () => {
      document.documentElement.style.fontSize = "24px";
      await new Promise((r) => setTimeout(r, 300));
      const culprits = [...document.body.querySelectorAll("*")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.right > 321 && r.width > 0 && getComputedStyle(el).position !== "fixed" && ![...el.children].some((k) => k.getBoundingClientRect().right > 321);
      }).slice(0, 3).map((el) => `<${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 60)}"> "${(el.textContent || "").trim().slice(0, 30)}"`);
      return { sw: document.documentElement.scrollWidth, culprits };
    });
    assert(width.sw <= 321, `${route} with large text is ${width.sw}px wide on a 320px screen: ${width.culprits.join("; ")}`);
  }
  await m.close();
});

await step("lessons saved for offline open with no connection, even ones never visited", async () => {
  const raw = await page.evaluate(() => localStorage.getItem("pawprint.state"));
  const m = await browser.newContext({ ...devices["Galaxy S9+"] });
  await m.addInitScript((state) => localStorage.setItem("pawprint.state", state), raw);
  const mp = await m.newPage();
  await mp.goto(BASE + "/settings");
  await mp.evaluate(() => navigator.serviceWorker.ready);
  await mp.reload(); // now controlled by the service worker
  await mp.getByRole("button", { name: /Save lessons for offline/ }).click();
  await mp.getByText(/Saved for offline on/).waitFor({ timeout: 120000 });
  await m.setOffline(true);
  try {
    const lesson = "es-mcu"; // never opened in this context
    await mp.goto(BASE + `/lessons/${lesson}`);
    await mp.getByRole("heading", { level: 1, name: /microcontroller/i }).waitFor({ timeout: 8000 });
    await mp.goto(BASE + "/path/dl-gates--practice");
    await mp.getByText(/^1 \/ \d+$/).waitFor({ timeout: 8000 });
    // Tapping through to another page works offline too.
    await mp.goto(BASE + "/subjects/embedded-systems");
    await mp.locator('a[href^="/lessons/"]').first().click();
    await mp.waitForURL(/\/lessons\//, { timeout: 8000 });
    await mp.locator("h1").first().waitFor({ timeout: 8000 });
    assert(!(await mp.getByText("You're offline").count()), "the offline fallback page showed instead of the lesson");
  } finally {
    await m.close();
  }
});

await step("study time counts while you work on a lesson, and not when you walk away", async () => {
  await page.goto(BASE + "/lessons/es-mcu");
  await page.getByRole("heading", { level: 1 }).waitFor();
  const before = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("pawprint.state")).study.days).reduce((a, b) => a + b, 0));
  for (let i = 0; i < 9; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(2000); }
  await page.waitForFunction((b) => Object.values(JSON.parse(localStorage.getItem("pawprint.state")).study.days).reduce((a, x) => a + x, 0) > b, before, { timeout: 15000 });
});

// The leaderboard needs a database; skip (and say so) where the server has none.
const boardUp = await page.evaluate(async () => (await fetch("/api/board")).ok);
if (!boardUp) console.log("- leaderboard: skipped (no database on this server)");
if (boardUp) await step("leaderboard: two phones join, see each other ranked, names are unique, and leaving removes you", async () => {
  const tag = Math.random().toString(36).slice(2, 7);
  const names = { a: `e2e_a_${tag}`, b: `e2e_b_${tag}` };
  const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  const seeded = (seconds, lessons, cat) => JSON.stringify({ schema: 1, profile: { onboarded: true, name: "Test", primaryField: "ce", experience: "some" }, companion: { catId: cat, names: {} },
    study: { days: { [today]: seconds }, before: 0, block: null },
    lessons: Object.fromEntries(Array.from({ length: lessons }, (_, i) => [`l${i}`, { startedAt: new Date().toISOString(), lastVisitedAt: new Date().toISOString(), completedAt: new Date().toISOString(), version: 1 }])) });
  const phones = [];
  const phone = async (state) => {
    const c = await browser.newContext({ ...devices["Galaxy S9+"] });
    await c.addInitScript((s) => { if (!localStorage.getItem("pawprint.state")) localStorage.setItem("pawprint.state", s); }, state);
    const p = await c.newPage(); phones.push(p); return p;
  };
  const join = async (p, name) => {
    await p.goto(BASE + "/leaderboard");
    await p.getByRole("heading", { name: "Join the leaderboard" }).waitFor();
    await p.getByLabel("Leaderboard name").fill(name);
    await p.getByRole("button", { name: "Join", exact: true }).click();
  };
  try {
    const a = await phone(seeded(3600, 2, "black"));
    await join(a, names.a);
    await a.locator(`[data-player="${names.a}"]`, { hasText: "you" }).waitFor();
    assert((await a.locator(`[data-player="${names.a}"]`).innerText()).includes("1h 00m"), "an hour studied shows as 1h 00m");
    await a.screenshot({ path: `${SHOTS}/20-leaderboard.png` });

    const b = await phone(seeded(1800, 5, "white"));
    await join(b, names.b);
    await b.locator(`[data-player="${names.b}"]`, { hasText: "you" }).waitFor();
    // Ranked by study time this week: a (1h) above b (30m).
    const order = await b.locator("[data-player]").evaluateAll((els) => els.map((e) => e.getAttribute("data-player")));
    assert(order.indexOf(names.a) >= 0 && order.indexOf(names.a) < order.indexOf(names.b), "more study time ranks higher");
    // By lessons, b (5) goes above a (2).
    await b.getByRole("radio", { name: "Lessons" }).click();
    // Rows glide to their new places (a view transition), so the new order lands a moment later.
    await b.waitForFunction(([x, y]) => {
      const o = [...document.querySelectorAll("[data-player]")].map((e) => e.getAttribute("data-player"));
      return o.indexOf(y) >= 0 && o.indexOf(y) < o.indexOf(x);
    }, [names.a, names.b], { timeout: 5000 }).catch(() => {});
    const byLessons = await b.locator("[data-player]").evaluateAll((els) => els.map((e) => e.getAttribute("data-player")));
    assert(byLessons.indexOf(names.b) < byLessons.indexOf(names.a), "more lessons ranks higher when ranking by lessons");
    await b.getByRole("radio", { name: "All time" }).click();
    await b.locator(`[data-player="${names.a}"]`).waitFor();

    // A name can only be used once.
    const c = await phone(seeded(0, 0, "orange"));
    await join(c, names.a.toUpperCase());
    await c.getByRole("alert").filter({ hasText: /taken/ }).waitFor();

    // A backup carries the entry, so a new phone carries on with the same name.
    await a.goto(BASE + "/settings");
    const [dl] = await Promise.all([a.waitForEvent("download"), a.getByRole("button", { name: /Export my data/ }).click()]);
    const backup = JSON.parse(await (await import("node:fs")).promises.readFile(await dl.path(), "utf8"));
    assert(backup.board?.name === names.a && typeof backup.board.token === "string", "the backup holds the leaderboard entry");

    // Leaving deletes the entry.
    await b.goto(BASE + "/leaderboard");
    await b.getByRole("button", { name: "Leave the leaderboard" }).click();
    await b.getByRole("button", { name: "Leave", exact: true }).click();
    await b.getByRole("heading", { name: "Join the leaderboard" }).waitFor();
    await b.locator(`[data-player="${names.a}"]`).waitFor(); // the list has reloaded
    assert(await b.locator(`[data-player="${names.b}"]`).count() === 0, "gone from the board after leaving");
  } finally {
    // Never leave test players on the board.
    for (const p of phones) {
      await p.evaluate(async () => {
        const a = JSON.parse(localStorage.getItem("pawprint.board") ?? "null");
        if (a) await fetch("/api/board", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "leave", token: a.token }) });
      }).catch(() => {});
      await p.context().close();
    }
  }
});

await step("no uncaught errors in the browser console", async () => {
  const relevant = consoleErrors.filter((e) => !/Failed to load resource.*(503|404)/.test(e));
  assert(!relevant.length, relevant.slice(0, 5).join("\n"));
});

await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
