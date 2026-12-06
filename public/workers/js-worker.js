// JavaScript sandbox: learner code runs in a dedicated Web Worker (no DOM, no
// access to the page, cookies or localStorage). Network APIs are removed and the
// page terminates the worker if a run exceeds its time limit.
"use strict";
// Remove network and storage APIs from the global object AND its prototype chain
// (fetch lives on WorkerGlobalScope.prototype, so shadowing it on `self` is not enough).
const SANDBOX_BLOCKED = ["fetch", "XMLHttpRequest", "WebSocket", "WebSocketStream", "WebTransport", "EventSource", "importScripts",
  "indexedDB", "caches", "BroadcastChannel", "Worker", "SharedWorker", "Request", "navigator"];
function lockDownGlobals() {
  for (const name of SANDBOX_BLOCKED) {
    for (let o = self; o; o = Object.getPrototypeOf(o)) {
      if (!Object.prototype.hasOwnProperty.call(o, name)) continue;
      try { delete o[name]; } catch { /* non-configurable */ }
      if (Object.prototype.hasOwnProperty.call(o, name)) {
        try { Object.defineProperty(o, name, { value: undefined, writable: false, configurable: false }); } catch { /* ignore */ }
      }
    }
  }
}
lockDownGlobals();

function show(v) {
  if (typeof v === "string") return v;
  if (typeof v === "function") return "[Function " + (v.name || "anonymous") + "]";
  if (v === undefined) return "undefined";
  try {
    const seen = new WeakSet();
    return JSON.stringify(v, function (_k, val) {
      if (typeof val === "object" && val !== null) { if (seen.has(val)) return "[Circular]"; seen.add(val); }
      if (typeof val === "function") return "[Function]";
      if (val === undefined) return "undefined";
      return val;
    });
  } catch { return String(v); }
}

function short(s) { return s.length > 300 ? s.slice(0, 297) + "..." : s; }

function deepEqual(a, b) {
  if (typeof a === "number" && typeof b === "number") {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every(function (x, i) { return deepEqual(x, b[i]); });
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(function (k) { return deepEqual(a[k], b[k]); });
  }
  return a === b;
}

function formatError(err) {
  if (!err) return "Unknown error";
  const name = err.name || "Error";
  const stack = String(err.stack || "");
  const m = /<anonymous>:(\d+):(\d+)/.exec(stack) || /eval.*?:(\d+):(\d+)/.exec(stack);
  // The learner's code starts on line 3 of the generated function body.
  const line = m ? Math.max(1, Number(m[1]) - 2) : null;
  return name + ": " + err.message + (line && name !== "SyntaxError" ? " (around line " + line + ")" : "");
}

self.onmessage = function (e) {
  const id = e.data.id, code = e.data.code, tests = e.data.tests || [];
  const out = [];
  const logger = function () { out.push(Array.prototype.map.call(arguments, show).join(" ")); };
  const fakeConsole = { log: logger, info: logger, warn: logger, error: logger, debug: logger };
  const started = performance.now();
  const testFns = tests.map(function (t) { return "(function(){ return [" + t.expr + "\n, " + t.expected + "\n]; })"; });
  let error = null;
  let results = [];
  try {
    const body = '"use strict";\n' + code + "\n;return [" + testFns.join(",\n") + "];";
    const fn = new Function("console", body);
    const thunks = fn(fakeConsole);
    results = tests.map(function (t, i) {
      const r = { name: t.name, passed: false, hidden: !!t.hidden };
      try {
        const pair = thunks[i]();
        r.passed = deepEqual(pair[0], pair[1]);
        r.actual = short(show(pair[0]));
        r.expected = short(show(pair[1]));
        if (typeof pair[0] === "string") r.actual = short(JSON.stringify(pair[0]));
        if (typeof pair[1] === "string") r.expected = short(JSON.stringify(pair[1]));
      } catch (err) {
        r.error = formatError(err);
      }
      return r;
    });
  } catch (err) {
    error = formatError(err);
  }
  self.postMessage({ type: "result", id: id, stdout: out.length ? out.join("\n") + "\n" : "", stderr: "", error: error, tests: results, durationMs: Math.round(performance.now() - started) });
};
self.postMessage({ type: "ready" });
