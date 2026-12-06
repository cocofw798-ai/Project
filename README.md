# Pawprint

A computing education platform covering six disciplines: Computer Science, Computer Engineering, Software Engineering, Artificial Intelligence, Cybersecurity and Data Science. Mathematics is taught inside these disciplines (discrete maths, probability, linear algebra and so on), not as a separate department. Learners study with one of three original SVG cat companions. The companion is separate from the optional AI tutor.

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

To use the AI tutor, copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY` (see [Configuration](#configuration)). Every other feature works without configuration.

## What is complete

| Area | Status |
|---|---|
| **Onboarding** | 9 steps: welcome, field, path, university details (university path only), goals, prior knowledge and a short diagnostic, companion, preferences, done |
| **Curriculum** | 6 disciplines and 53 subjects, each with prerequisites and modules. Prerequisites are advisory and never block access. |
| **University mode** | Builds an *approximation* of a degree. It is labelled as one and every part is editable. Course names you enter can be mapped to subjects, using text-similarity suggestions that you confirm. You can upload a syllabus (.txt/.md, up to 200 KB, stored locally) and get verbatim title matches. No institution's real course list is invented. |
| **Independent mode** | Recommendations come from prerequisites and actual completion. Any subject can be tested out of through its checkpoint. |
| **Curriculum board** | Filters (this term, in progress, completed, not started, recommended, saved), search, term planning, pin, hide and add subjects |
| **Lessons** | 14 full interactive lessons across 9 subjects. Each has prose with KaTeX maths, runnable code, interactive widgets, exercises and a checkpoint. The other subjects have outlines only (modules and concepts) and are marked "outline". |
| **Exercise types** | Multiple choice, multi-select, fill-in, ordering, matching, predict-the-output, coding (tests that are visible or hidden) and circuit building. Hints come in layers. Solutions are revealed only after an attempt. |
| **Completion vs mastery** | Tracked separately. Completing a lesson means finishing it. Mastering it means solving its checkpoint without revealing solutions. |
| **Code execution** | Real execution in the browser. Python runs in Pyodide (WebAssembly) and JavaScript in a Web Worker. Both run off the main thread, with a time limit (8 s for Python, 4 s for JS) and network access blocked. Nothing runs on the app server. |
| **Labs** | Data structures (stack/queue, linked list, BST, heap, hash table), Algorithms (5 sorts with step-through and side-by-side compare, linear vs binary search, BFS/DFS on a graph), Digital logic (gates, truth tables, circuit sandbox, D flip-flop timing) |
| **AI tutor** | Runs on the server through a provider abstraction (Anthropic). The API key is read from the environment and only on the server. Requests are rate-limited per IP. The tutor sees the lesson, the exercise and the learner's code and output. Without a key it shows a clear "not configured" state and never produces mock replies. |
| **Gamification** | XP ledger, levels, gentle streaks (an optional relaxed mode allows one missed day), and achievements tied to real actions |
| **Projects** | 4 guided projects with milestones that are checked by tests, a reflection, and a portfolio on the Progress page |
| **Personalisation** | 7 themes, a custom accent colour (with a contrast warning), light/dark/system mode, text size, reduced motion, focus mode |
| **Companions** | Three cats: a black cat with green eyes and glasses, a lazy orange cat with blue eyes, and a white cat in a lab coat. Each can be renamed. They idle, blink, groom, sleep and react to events. The system reduced-motion setting is respected. Synthesised sounds are optional, quiet and off by default. |
| **Other** | Global search with synonyms, saved items, notes per lesson and subject, JSON export/import, and delete-all-data |
| **Accessibility** | Semantic landmarks, keyboard operation (Ctrl/⌘+Enter runs code), visible focus, ARIA live regions, colour plus a symbol in visualisations, and no horizontal overflow at 390 px |
| **i18n** | All UI strings are in `src/i18n` (`en.ts`). English is the only language so far. |

## What is incomplete or planned

- **Labs not built yet** (marked as such in the app): computer architecture and CPU, operating systems, networking, and a practical security sandbox. The security sandbox would need isolated, intentionally vulnerable server-side environments, which do not exist here. Security lessons cover concepts and safe, local exercises only.
- **Lesson coverage:** 44 of the 53 subjects have outlines and no lessons yet.
- **Accounts and sync:** state is kept only in the browser's localStorage. `db/schema.sql` is a Postgres design for accounts and sync. It is **not connected** to anything.
- **Server-side code runner** for languages other than Python and JS (C, Java and so on) has not been built. It would need a separate isolated execution service, never the app server.
- **Syllabus parsing** handles plain text and Markdown only. PDF and DOCX are not supported.
- **Translations** beyond English.
- **The tutor rate limiter** is in memory and per process. A multi-instance deployment needs a shared store such as Redis.

## Configuration

All configuration is server-side. Never prefix these with `NEXT_PUBLIC_`.

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | For the AI tutor | An API key from the Claude Console. **A Claude Pro/Max subscription does not give API access.** |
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
                       # content integrity, progress/mastery rules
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
- onboarding
- the curriculum approximation label
- all coding reference solutions pass and every starter fails
- network is blocked in both sandboxes
- a lesson with hints and code tests
- the infinite-loop timeout and recovery
- labs
- the XOR circuit
- the tutor's not-configured state
- theme and companion settings persisting
- search
- a mobile layout
- a clean browser console

## Project layout

```
src/app/            routes (App Router): dashboard, onboarding, curriculum, explore, subjects,
                    lessons, coding, labs, projects, progress, saved, search, settings, api/tutor
src/content/        disciplines, subjects, lessons, projects, diagnostic (typed, versioned)
src/components/     ui, shell, companion (SVG cats), lesson, code, widgets, labs, logic, tutor
src/lib/            store, progress rules, actions, search, execution, logic/algo/ds engines
src/server/ai/      tutor provider abstraction, Anthropic provider, prompt, rate limiting
public/workers/     sandboxed Python and JavaScript workers
db/schema.sql       planned Postgres schema (not wired)
tests/              unit (vitest) and e2e (Playwright) suites
```
