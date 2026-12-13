# Pawprint

A computing education platform covering six disciplines: Computer Science, Computer Engineering, Software Engineering, Artificial Intelligence, Cybersecurity and Data Science. Mathematics is taught inside these disciplines (discrete maths, probability, linear algebra and so on), not as a separate department. Learners study with one of three original SVG cat companions. The companion is separate from the tutor.

The status of every feature is given honestly below. If something is listed as planned, it is not in the app.

## Quick start

```bash
npm install            # also copies Pyodide into public/pyodide
npm run dev            # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

Everything works without configuration, including the built-in tutor. A host can optionally add a cloud AI tutor by setting `ANTHROPIC_API_KEY` on the server (see [Configuration](#configuration)); learners never need a key or account.

## What is complete

| Area | Status |
|---|---|
| **Onboarding** | Full screen, one question per screen: your name, a companion, a name for it (with suggestions; the cat walks on and reacts once it has one), your major (or one you want to learn) and your level, with an optional 6-question placement check. It ends on a preview of your planned trail. *Coming from another phone? Restore your saved copy* skips setup by restoring a backup. University details, pace and appearance live in Settings and on the curriculum board. |
| **Question sessions** | Each trail stop runs one exercise at a time, full screen, with a progress bar, Skip and Continue. Your cat roams the screen: it walks and leaps between words of the question and the answer options, sits on them, and can be petted. If you've been stuck for a while (30 s, or 7 s after a wrong answer) it gives a hint: on a practice multiple-choice question it snuggles up against the right option; elsewhere, and always in checkpoints, it opens the exercise's next written hint instead. These are fixed rules, not AI. Hints it gives count towards the exercise's hint ladder. |
| **Learning trail** (`/path`) | A winding path of short stops planned from your answers and progress: **Learn** (read the lesson), **Practise** (its exercises, one at a time), **Checkpoint** (mastery, no worked solutions) and **Review** (solved exercises come back as they fade: after 2, 5, 12, 30, then 60 days, each time you get them right again; a wrong answer you never put right, or one solved only by revealing the solution, comes back the next day, ahead of the rest). Prerequisites come first; after you finish a subject you choose where the trail goes at a fork. Comfortable learners and right placement answers mark subjects *familiar*, with a "Test out" button. Subjects without written lessons show as signposts, not stops. A daily goal comes from your pace. The planner is plain rules (`src/lib/path.ts`), not an AI model, and "Why this order?" shows its reasons. |
| **Curriculum** | 6 disciplines and 54 subjects, each with prerequisites and modules. Prerequisites are advisory and never block access. |
| **University mode** | Builds an *approximation* of a degree. It is labelled as one and every part is editable. Course names you enter can be mapped to subjects, using text-similarity suggestions that you confirm. You can upload a syllabus (.txt/.md, up to 200 KB, stored locally) and get verbatim title matches. No institution's real course list is invented. |
| **Independent mode** | Recommendations come from prerequisites and actual completion. Any subject can be tested out of through its checkpoint. |
| **Curriculum board** | Filters (this term, in progress, completed, not started, recommended, saved), search, term planning, pin, hide and add subjects |
| **Lessons** | 116 full interactive lessons covering all 54 subjects, with 688 exercises (70 of them coding exercises with hidden tests). Topics run from programming fundamentals, discrete maths and data structures through architecture (instruction sets, the single-cycle datapath, pipelining, caches and cache design, virtual-memory hardware), digital logic (Karnaugh maps included), circuits (op-amps, RC circuits, diodes and CMOS), C, pointers and RISC-V assembly, operating systems (virtual memory, concurrency and file systems included), microcontrollers, interrupts and timers, real-time scheduling, UART/SPI/I²C buses, device drivers, firmware and boot, SRAM, DRAM and flash, Verilog and testbenches, FPGA timing, parallel computing and GPUs, networks (DNS, HTTP and routing included), graphs and Dijkstra's algorithm, finite automata, P vs NP, compilers, memory safety, distributed clocks, databases, cryptography, authentication, web security, Git, testing, linear algebra, statistics and machine learning, plus scope and closures, design principles, development methods, architectural styles, CI/CD, gradients, A* search, neural networks, text representation, convolution, Markov decision processes, fairness, data cleaning, charts, time series, ETL pipelines, firewalls and segmentation, CVE/CWE/CVSS, incident response, forensic evidence handling and STRIDE threat modelling. Each has prose with KaTeX maths, runnable code, interactive widgets, exercises and a checkpoint. |
| **Exercise types** | Multiple choice, multi-select, fill-in, ordering, matching, predict-the-output, coding (tests that are visible or hidden) and circuit building. Hints come in layers. Solutions are revealed only after an attempt. |
| **Completion vs mastery** | Tracked separately. Completing a lesson means finishing it. Mastering it means solving its checkpoint without revealing solutions. |
| **Code execution** | Real execution in the browser. Python runs in Pyodide (WebAssembly) and JavaScript in a Web Worker. Both run off the main thread, with a time limit (8 s for Python, 4 s for JS) and network access blocked. Nothing runs on the app server. |
| **Labs** | Data structures (stack/queue, linked list, BST, heap, hash table), Algorithms (5 sorts with step-through and side-by-side compare, linear vs binary search, BFS/DFS on a graph), Digital logic (gates, truth tables, circuit sandbox, D flip-flop timing), Computer architecture (a small 8-bit CPU you program in a 12-instruction assembly language and step through fetch, decode and execute; two's complement bits; a direct-mapped cache with hit rate and AMAT), Operating systems (FCFS, SJF, SRTF, round robin and priority scheduling on your own workload with a Gantt chart; FIFO, LRU and optimal page replacement, including Bélády's anomaly; a race condition you cause by hand, then fix with a lock), Networking (subnets bit by bit, encapsulation through four layers, a TCP sequence diagram where you drop segments and watch the timeout and retransmission). These are simplified teaching models, not full emulators. |
| **Built-in tutor** | Runs entirely in the browser, with no key, account or network. It is not a language model and does not claim to be one. It answers from a hand-written glossary (899 terms with plain definitions, analogies and examples) and from the lesson text itself (BM25 search, with a link to the lesson it quotes). When an exercise is open it reads the learner's code and the **real** results of their last run: it explains Python and JavaScript errors with the line, suggests misspelt names, compares expected and actual values to name the likely mistake (returned `None`, off by one, text vs number, wrong order…), and spots common slips statically (printing instead of returning, `return` inside a loop, loops that never end). Hints follow the exercise's own hint ladder and count towards it. Every exercise also has a hand-written walkthrough (how to approach it and common mistakes, never the answer), plus a deeper note shown once it is solved. Quizzes use glossary definitions and only exercises the learner already solved. It won't hand over a solution before an attempt, and when a question is outside the course it says so. Every reply is labelled with what it is based on. |
| **Cloud AI tutor (optional)** | If the host sets `ANTHROPIC_API_KEY`, a "Cloud AI" switch appears in the tutor. Calls go through the server only; the key never reaches the browser. Requests are rate-limited per IP. |
| **Gamification** | XP ledger, levels, gentle streaks (an optional relaxed mode allows one missed day), and achievements tied to real actions |
| **Projects** | 4 guided projects with milestones that are checked by tests, a reflection, and a portfolio on the Progress page |
| **Personalisation** | 9 themes, a custom accent colour (with a contrast warning), light/dark/system mode, text size, reduced motion, focus mode |
| **Companions** | Three original cats drawn as real cats: bodies in profile, small heads with big wide-set ears, almond eyes whose slit pupils widen when interested, whisker pads, jointed legs that walk in a four-beat gait, and a seven-joint tail that sways, flicks, thumps, quivers when held up and lashes when annoyed (`src/components/companion/CatSvg.tsx`). Behaviour follows real cat body language (`personalities.ts`). They dress the part: **Ink** wears round wire glasses (and pushes them back up its nose), **Marmalade** is a very large, very round tabby whose belly swings when it walks, and **Quill** wears a lab coat with pens in the pocket. **Ink** (black, slim) is watchful and composed: sits with its tail wrapped over its paws, follows things with its eyes, slow-blinks when you get something right, and washes after a mistake as if nothing happened (displacement grooming). **Marmalade** (orange tabby, big) is relaxed: heads for the patch of sun on the dashboard floor to flop in it, loafs, flops belly-up, kneads, swats at dust motes, thumps its tail and naps more the longer you study; it acknowledges a correct answer with an ear and a tail thump, and only gets up for a big moment. **Quill** (white, odd-eyed) is young and curious: stalks moths, chatters at them, crouches, wiggles and pounces, tilts its head and carries its tail high. Heads really turn: a cat can look straight at you, turn three-quarters, or look off in profile to either side, and a walking cat can glance back over its shoulder. Idle life is varied: each cat gives you long looks and then politely looks away, scans the room, follows birds past the window, stares at nothing and startles, sneezes, shakes its head, nods off sitting up and jerks awake, leaves the tip of its tongue out (a "blep"), meows silently at you, leans in to inspect you, and follows your pointer with its head (Quill pounces on it if it comes close). Coming back to the tab after a while, the cat notices you. Tapping the head, body or tail gets a different reaction in character (head bonks, an ear flick, a lashing tail), and pressing and holding strokes the cat (Ink purrs and slow-blinks, Marmalade melts belly-up and kneads the air, Quill enjoys it until its ears go back). In focus mode Ink loafs, Marmalade sleeps and Quill sits watching. Keyboard users get the body reaction with Enter or Space. Reduced motion is respected. Some phone browsers' dark modes (Samsung Internet's, for one) recolour drawings on their own, which turned Ink grey and Quill beige; the app checks for this on load by drawing two pixels and reading them back, and where it happens the cats are painted shape by shape onto a canvas, which those browsers leave alone (`src/lib/svgPaint.ts`). `/colour-test` shows what a browser does to each way of drawing. |
| **Play room** | `/play`: a room with a window, a rug and your cat, and a toy box that fills up as you study (`src/lib/toys.ts`). Toys unlock by finished trail stops: treats from the start, then a feather wand (2 stops), a ball of yarn (5), a laser pointer (10), a cardboard box (16) and a catnip mouse (24). A toast announces each new toy, the dashboard shows what is next, and the end of every stop says what it earned. Treats come one per finished stop or focus block; dropped on the floor, the cat walks over and eats them, and a cat that has eaten a lot turns its nose up. Each cat plays in character (`src/components/companion/play.ts`): Ink stalks and pounces precisely, Marmalade tires of the laser fast and watches from the floor, Quill never stops. The laser can go up the wall (the cat leaps and chatters), the feather makes a cat stalk when it is low and slow and jump when it is high, the yarn can be flicked and gets batted back, the box gets climbed into (tap it and the cat ducks and peeks out), and catnip sends a cat rolling and zooming, then wears off for a few minutes. You can also call the cat over or slow-blink at it, and it blinks back. On a phone the toys you have sit in a strip right under the room. |
| **Birthday letter** | A private, one-off surprise (`src/lib/birthday.ts`, `src/lib/letter-lock.ts`, `src/components/birthday/`). The letter is in the code only encrypted (AES-GCM); the secret is in one personal link, `/?for=<secret>`, and not in this repository. Opening that link checks the secret, remembers it on that device and removes it from the address bar. Only on that device, from midnight on 8 December 2026 Toronto time (whatever time zone the phone is set to), the companion holds an envelope in its mouth and every cat wears a party hat; tapping the envelope opens the letter with confetti, and the cat jumps for joy. After the letter comes a cake: she blows the candles out into the phone's microphone (only loudness is measured, on the phone, and the microphone is released once they're out) or taps each flame, and the cat cheers. Afterwards it carries on celebrating on the page behind. From then on, forever and on her device only, the dashboard and Settings open three keepsakes: the letter, a note of reasons (sealed with the letter, so its lines are encrypted too) where the cat can pick one at random, and a "you pick tonight" coupon that never expires and has no limit: she chooses movie night, game night, a video call or anything else, it's stamped, and "Send it" shares it (or copies it). In the Play room a wrapped present waits; unwrapping it brings out an every-flavour cake that becomes a toy: tap the floor to give the cat a slice (it never comes out of the treat jar). It can be read again from Settings, under Companion, and on the day from the dashboard. `?birthday=preview` works only on that device. To re-seal a letter: `LETTER_KEY=<secret> node scripts/seal-letter.mjs letter.json`. |
| **Focus timer** | `/focus`: a focus block, then a short break (15 + 3, 25 + 5 or 45 + 10 minutes), with a ring that fills around your cat (`src/lib/timer.ts`). The cat settles down through the block (Ink loafs, Marmalade sleeps, Quill keeps watch), here and on the dashboard, and gets up for the break with an invitation to play. The time shows in the top bar on every page and in the tab title; it runs on the clock, so it keeps going between pages and catches up honestly after a tab has been closed. Each finished block earns a treat and counts as a study day. Pause, resume and ending early (which counts nothing) are there too. |
| **Spoken voices** | Each cat says its speech-bubble lines out loud in its own recorded voice: Ink is dry and British, Marmalade relaxed and sleepy, Quill bright and quirky. The 131 lines were recorded once with ElevenLabs and cut into one small clip per line in `public/voices/<cat>/<id>.mp3`, where the id is a hash of the line's text (`src/lib/cat-speech.ts`), so an edited line stays silent until it is recorded again; a unit test lists any line without a clip. Clips download the first time they play and are kept for offline use. Only one cat talks at a time, nothing plays in focus mode, and *Cats speak out loud* in Settings turns it off. |
| **Sound** | Meows, purrs and answer notes are synthesised in the browser, nothing downloaded (`src/lib/sound.ts`). Each cat has its own voice: meows shaped by a moving mouth (vowel formants and a rising, falling pitch), trills, chirps, chattering at moths, a 25 Hz purr that runs on the in- and out-breath, and snores. Answers get a soft pentatonic note (a low, gentle one when wrong, never a buzzer) and finishing something plays a short tune. On by default at a low volume, playable only after your first tap or key press, muted in focus mode, and each group can be switched off in Settings. |
| **Installable app** | A web app manifest and service worker make it installable on phones, tablets and computers (Settings → Install as an app shows the browser's install button where one is offered, or instructions for Safari on iOS). It opens in its own window. Pages you've opened, the build assets and the Python runtime are cached, so they keep working offline; pages never opened show an offline notice. Settings → *Study offline* saves every lesson, lab and trail stop in one go (about 15 MB; `src/lib/offline.ts`, the `save-offline` message in `public/sw.js`). Progress stays in the browser either way. |
| **Leaderboard** | `/leaderboard` (in the menu, and from Progress): who has studied most this week (weeks start on Monday, Toronto time) and of all time, ranked by study time or by lessons finished. Joining is optional: you pick a unique name (3–20 letters, numbers, dots or underscores), and only that name, your cat, your lessons finished and your study time are sent. Your entry is tied to a random token kept on the phone and in backups, so there is no password; you can rename or leave (which deletes the entry). The server stores one Postgres table (`src/server/board/`), checks every number, and won't let study time grow faster than the clock. Needs `DATABASE_URL`; without it the page says the leaderboard isn't set up. |
| **Festive look** | From 1 December to 6 January (Toronto time), for everyone (`src/lib/season.ts`, `src/components/festive/`): fairy lights twinkle along the top bar, every cat wears a Santa hat, holly sits on the logo, snow falls behind the page (in the gaps between cards, never over text, and not at all with motion reduced), and the play room gets a tree with a present and snow outside the window. The dashboard counts the sleeps until Christmas and greets you on Christmas Eve, Christmas Day, New Year's Eve and New Year's Day. Settings, under Appearance, turns the look or just the snow off. The birthday's party hats and bunting win on that day. `?festive=preview` shows it in any month (`?festive=off` to stop). |
| **Study time** | Counted on the phone (`src/lib/study-time.ts`): time with a lesson, practice stop, lab, project or subject open while you've touched, scrolled or typed in the last two minutes, plus finished focus blocks (counted once, even if the app was open during them). Time with the app in the background never counts. Shown on Progress and the leaderboard. |
| **Your data** | Progress lives in the browser. The installed app asks the browser to keep it permanently (persistent storage), and Settings → Your data shows whether this device will keep it and when you last saved a copy (`src/lib/persist.ts`). A copy (JSON export) carries everything to a new phone, including a personal link's secret, so a restore brings the birthday letter with it. |
| **Vibration** | A short tap for a right answer and a double buzz for a wrong one, on phones that vibrate; off in focus mode, and *Vibrate on answers* in Settings turns it off. |
| **Other** | Global search with synonyms, saved items, notes per lesson and subject, JSON export/import, and delete-all-data |
| **Accessibility** | Semantic landmarks, keyboard operation (Ctrl/⌘+Enter runs code), visible focus, ARIA live regions, colour plus a symbol in visualisations, and no horizontal overflow at 390 px |
| **i18n** | All UI strings are in `src/i18n` (`en.ts`). English is the only language so far. |

Default look: the **Inkwell** theme. Cool graphite paper, ink-blue for anything you can press, and marmalade kept for progress, XP and celebration; at night it turns to ink and lamplight. One typeface throughout, [Recursive](https://www.recursive.design/): its casual axis for headings, its linear axis for reading and its monospace axis for code. On the dashboard the cat sits in a patch of sunlight from a window. Motion answers what you do: a right answer's check draws itself and the exercise glows, a wrong one gets a small sideways nudge, earned XP rises from the counter as it counts up, and a finished stop counts up its results. All of it switches off with reduced motion. Earlier themes, including Sunroom, are still in Settings; anyone still on Sunroom from before is moved to Inkwell once.

## What is incomplete or planned

- **Lab not built yet** (marked as such in the app): a practical security sandbox. It would need isolated, intentionally vulnerable server-side environments, which do not exist here. Security lessons cover concepts and safe, local exercises only.
- **Lesson coverage:** every subject has at least one lesson, but most cover some of their modules, not all; 31 subjects have a single lesson so far.
- **Offline:** pages you have opened, or saved with *Study offline*, load offline; the tutor and anything that needs the network don't.
- **Accounts and sync:** progress is kept only in the browser's localStorage; the only thing on the server is the optional leaderboard. `db/schema.sql` is a Postgres design for full accounts and sync. It is **not connected** to anything.
- **Server-side code runner** for languages other than Python and JS (C, Java and so on) has not been built. It would need a separate isolated execution service, never the app server.
- **Syllabus parsing** handles plain text and Markdown only. PDF and DOCX are not supported.
- **Translations** beyond English.
- **The tutor rate limiter** is in memory and per process. A multi-instance deployment needs a shared store such as Redis.

## Configuration

All configuration is server-side. Never prefix these with `NEXT_PUBLIC_`.

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | No — only for the optional cloud tutor | An API key from the Claude Console. **A Claude Pro/Max subscription does not give API access.** |
| `DATABASE_URL` | No — only for the leaderboard | A Postgres connection string. The table is created on first use. |
| `ANTHROPIC_MODEL` | No | Overrides the tutor model. Default: `claude-opus-5-5`. |
| `TUTOR_RATE_PER_MINUTE` | No | Per-IP requests per minute. Default: 8. |
| `TUTOR_RATE_PER_DAY` | No | Per-IP requests per day. Default: 150. |

`GET /api/tutor` returns `{configured, provider, model}`. `POST /api/tutor` returns `503 not_configured` when no key is set.

## Security model

- **User code never runs on the server.** It runs in dedicated Web Workers in the learner's own browser.
- Each worker deletes or overrides network and storage APIs along the whole global prototype chain. This covers `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `indexedDB`, `caches`, `BroadcastChannel`, nested workers and `navigator`.
- The worker scripts are also served with a restrictive CSP (`default-src 'none'`), which acts as a second layer of protection.
- The time limit terminates the worker and starts a fresh one.
- API keys are read only in `src/server/**`, which is marked `server-only`. The client receives only configured/not-configured status.
- Tutor input is validated, length-capped and rate-limited. Model refusals and API errors appear as honest errors.
- All pages get security headers: `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` and `Permissions-Policy`.
- Example data uses no real personal information.

## Testing

```bash
npm test               # unit tests (vitest): logic, algorithms, data structures, search,
                       # content integrity, progress/mastery rules,
                       # the built-in tutor, every cat behaviour script,
                       # toy unlocks and treats, the study timer
npm run lint
npm run typecheck
```

The end-to-end suite runs every reference solution in the real sandboxes and drives the main user flows in Chromium:

```bash
npm run e2e:export                 # writes tests/e2e/exercises.json from content
npm run build && npx next start -p 3100 &
npm run e2e                        # BASE_URL defaults to http://localhost:3100
```

The e2e suite checks:
- full-screen onboarding (name, companion, naming it, major, level, placement) ending on a planned trail
- a trail stop: one exercise at a time, skipping, and the summary
- the curriculum approximation label
- all coding reference solutions pass and every starter fails
- network is blocked in both sandboxes
- a lesson with hints and code tests
- the infinite-loop timeout and recovery
- labs, including the CPU, scheduler and TCP labs
- the XOR circuit
- the built-in tutor debugging a real failing run, giving hints, explaining a concept, admitting what it doesn't know, and running a quiz; the cloud endpoint returning 503 when unconfigured
- each cat starting in its own pose and tail style
- the play room: locked toys showing how far away they are, and a dropped treat getting eaten
- the focus timer: a block ending, the break starting, the toast, and the treat being counted
- theme and companion settings persisting
- search
- a mobile layout, and no sideways scrolling on twelve main pages at phone width
- a clean browser console

## Deployment

The app is deployed on [Ample](https://ample.computer) at **https://pawprint.ample.run** as a single Node 22 web server (`npm ci`, `npm run build`, `npm run start`). Progress lives in each visitor's browser. The leaderboard uses a small managed Postgres database on Ample (`pawprint-board`), bound to the app with `ample deploy --database DATABASE_URL=pawprint-board`. No API key is set, so the tutor runs its built-in rules; to turn on the cloud tutor, set `ANTHROPIC_API_KEY` as an encrypted environment variable on the deploy.

The same e2e suite runs against the live site:

```bash
BASE_URL=https://pawprint.ample.run npm run e2e    # add NODE_USE_ENV_PROXY=1 behind an HTTPS proxy
```

## Preview page

`npm run preview:build` bundles the real cats and the real built-in tutor into one static page at `preview/dist/` (add `SHOTS=<folder>` to include the e2e screenshots). It's for showing work in progress without running the server. Running code is not included.

## Project layout

```
src/app/            routes (App Router): dashboard, onboarding, path (trail + stop sessions), play, focus, curriculum, explore,
                    subjects, lessons, coding, labs, projects, progress, saved, search, settings, api/tutor
src/content/        disciplines, subjects, lessons, projects, diagnostic (typed, versioned)
src/components/     ui, shell, companion (SVG cats, personalities, toy play), play (toy art), lesson, code, widgets, labs, logic, tutor
src/lib/tutor/      built-in tutor: knowledge search, code diagnosis, reply engine
src/lib/            store, progress rules, trail planner (path.ts), toys and treats, study timer, actions, search,
                    execution, logic/algo/ds engines, true-colour canvas painter (svgPaint.ts)
src/server/ai/      optional cloud tutor provider abstraction, Anthropic provider, prompt, rate limiting
public/workers/     sandboxed Python and JavaScript workers
db/schema.sql       planned Postgres schema (not wired)
tests/              unit (vitest) and e2e (Playwright) suites
```

## Android app

`android/` builds Pawprint as a Trusted Web Activity: a small Android app that opens the live site full screen, using the phone's browser engine (so progress is shared with the browser). `public/.well-known/assetlinks.json` names the app's signing key, which lets it hide the URL bar and open `pawprint.ample.run` links. The built APK is served at `/pawprint.apk`, and `/get-app` explains how to install it, with "Add to Home screen" as the fallback.

To build, you need the Android SDK (platform 36) and the original signing key. Put the key's details in `android/signing.properties` (gitignored: `storeFile`, `storePassword`, `keyAlias`, `keyPassword`), then run `gradle assembleRelease` in `android/` and copy `app/build/outputs/apk/release/app-release.apk` to `public/pawprint.apk`. Raise `versionCode` for each update. An update must be signed with the same key, or Android refuses to install it over the old app.
