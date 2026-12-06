// Python sandbox: Pyodide (CPython compiled to WebAssembly) inside a dedicated
// Web Worker. Learner code never runs on the server. The page terminates this
// worker on timeout, and network APIs are removed once the runtime has loaded.
import { loadPyodide } from "/pyodide/pyodide.mjs";

const HARNESS = String.raw`
import json, math, sys, traceback

def __pp_equal(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return math.isclose(a, b, rel_tol=1e-9, abs_tol=1e-9)
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return type(a) is type(b) and len(a) == len(b) and all(__pp_equal(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(__pp_equal(a[k], b[k]) for k in a)
    return a == b

def __pp_format_error(e):
    if isinstance(e, SyntaxError):
        return "".join(traceback.format_exception_only(type(e), e)).strip()
    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename in ("<your code>", "<test>")]
    lines = ["Traceback (most recent call last):"]
    for f in frames:
        where = "your code" if f.filename == "<your code>" else "test expression"
        lines.append(f'  {where}, line {f.lineno}, in {f.name}')
        if f.line:
            lines.append("    " + f.line.strip())
    lines.append(f"{type(e).__name__}: {e}")
    return "\n".join(lines)

def __pp_short(v):
    r = repr(v)
    return r if len(r) <= 300 else r[:297] + "..."

def __pp_run(code, tests_json):
    tests = json.loads(tests_json)
    ns = {"__name__": "__main__"}
    out = {"ok": True, "error": None, "tests": []}
    try:
        exec(compile(code, "<your code>", "exec"), ns)
    except BaseException as e:
        out["ok"] = False
        out["error"] = __pp_format_error(e)
        return json.dumps(out)
    for t in tests:
        res = {"name": t["name"], "passed": False, "hidden": t.get("hidden", False)}
        if "expr" in t:
            try:
                actual = eval(compile(t["expr"], "<test>", "eval"), ns)
                expected = eval(t["expected"], {})
                res["passed"] = __pp_equal(actual, expected)
                res["actual"] = __pp_short(actual)
                res["expected"] = __pp_short(expected)
            except BaseException as e:
                res["error"] = __pp_format_error(e)
        out["tests"].append(res)
    return json.dumps(out)
`;

let pyodide;
let stdout = [];
let stderr = [];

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

const ready = (async () => {
  pyodide = await loadPyodide({ indexURL: "/pyodide/" });
  pyodide.setStdout({ batched: (s) => stdout.push(s) });
  pyodide.setStderr({ batched: (s) => stderr.push(s) });
  pyodide.setStdin({ error: true });
  pyodide.runPython(HARNESS);
  // Lock down after the runtime has loaded: learner code (including `import js`) gets no network access.
  lockDownGlobals();
  postMessage({ type: "ready" });
})().catch((err) => postMessage({ type: "fatal", error: String(err && err.message || err) }));

self.onmessage = async (e) => {
  const { id, code, tests } = e.data;
  try {
    await ready;
  } catch {
    return;
  }
  stdout = [];
  stderr = [];
  const started = performance.now();
  try {
    pyodide.globals.set("__pp_code", code);
    pyodide.globals.set("__pp_tests", JSON.stringify(tests || []));
    const raw = pyodide.runPython("__pp_run(__pp_code, __pp_tests)");
    const result = JSON.parse(raw);
    postMessage({
      type: "result", id,
      stdout: stdout.join("\n") + (stdout.length ? "\n" : ""),
      stderr: stderr.join("\n"),
      error: result.error,
      tests: result.tests,
      durationMs: Math.round(performance.now() - started),
    });
  } catch (err) {
    postMessage({ type: "result", id, stdout: stdout.join("\n"), stderr: stderr.join("\n"), error: String(err && err.message || err), tests: [], durationMs: Math.round(performance.now() - started) });
  }
};
