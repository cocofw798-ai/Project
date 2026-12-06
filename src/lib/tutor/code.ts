import type { CodeLanguage, CodeTest } from "@/content/types";
import type { RunResult, TestResult } from "@/lib/execution/types";

/**
 * Code analysis for the built-in tutor. Everything here is deterministic: it
 * reads the learner's code, the real error from the sandbox and the real test
 * results, and explains what it can actually see. When it cannot tell, it says so.
 */

export type Finding = {
  /** Short headline, e.g. "`total` is used before it is defined". */
  title: string;
  /** Markdown explanation. */
  body: string;
  line?: number;
  /** Lower = more likely to be the real cause. */
  priority: number;
};

const code = (s: string) => "`" + s.replace(/`/g, "ˋ") + "`";

export function lineAt(src: string, n?: number | null) {
  if (!n) return undefined;
  return src.split("\n")[n - 1];
}

function levenshtein(a: string, b: string) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** Identifiers defined in the code (variables, functions, parameters, loop vars). */
export function definedNames(src: string, lang: CodeLanguage): string[] {
  const names = new Set<string>();
  const add = (s?: string) => s && s.split(",").map((x) => x.trim().replace(/[=:].*$/, "").replace(/^\*+/, "").trim()).filter((x) => /^[A-Za-z_$][\w$]*$/.test(x)).forEach((x) => names.add(x));
  if (lang === "python") {
    for (const m of src.matchAll(/^\s*def\s+(\w+)\s*\(([^)]*)\)/gm)) { add(m[1]); add(m[2]); }
    for (const m of src.matchAll(/^\s*class\s+(\w+)/gm)) add(m[1]);
    for (const m of src.matchAll(/^\s*([\w\s,]+?)\s*(?:[+\-*/%]|\/\/)?=(?!=)/gm)) add(m[1]);
    for (const m of src.matchAll(/\bfor\s+([\w\s,]+?)\s+in\b/g)) add(m[1]);
    for (const m of src.matchAll(/^\s*(?:from\s+\S+\s+)?import\s+(.+)$/gm)) m[1].split(",").forEach((p) => add(p.trim().split(/\s+as\s+/).pop()));
  } else {
    for (const m of src.matchAll(/\bfunction\s+([\w$]+)\s*\(([^)]*)\)/g)) { add(m[1]); add(m[2]); }
    for (const m of src.matchAll(/\b(?:const|let|var)\s+([\w$]+)/g)) add(m[1]);
    for (const m of src.matchAll(/\b(?:const|let|var)\s*[{[]([^}\]]+)[}\]]/g)) add(m[1]);
    for (const m of src.matchAll(/\(([\w$\s,]*)\)\s*=>/g)) add(m[1]);
    for (const m of src.matchAll(/\b([\w$]+)\s*=>/g)) add(m[1]);
    for (const m of src.matchAll(/\bclass\s+([\w$]+)/g)) add(m[1]);
  }
  return [...names];
}

function closest(name: string, pool: string[]) {
  let best: string | undefined, bestD = Infinity;
  for (const p of pool) {
    if (p === name) continue;
    const d = levenshtein(name.toLowerCase(), p.toLowerCase());
    const limit = name.length <= 4 ? 1 : name.length <= 8 ? 2 : 3;
    if (d <= limit && d < bestD) { best = p; bestD = d; }
  }
  return best;
}

/** Names the tests call, e.g. `add` from `add(2, 3)` or `Stack` from `Stack().push(1)`. */
export function calledNames(tests: CodeTest[]): string[] {
  const out = new Set<string>();
  for (const t of tests) {
    const m = /^\s*(?:new\s+)?([A-Za-z_$][\w$]*)\s*\(/.exec(t.expr);
    if (m) out.add(m[1]);
  }
  return [...out];
}

/* ---------------- Error parsing ---------------- */

export type ParsedError = { type: string; message: string; line?: number; lineText?: string; inTest: boolean; raw: string };

export function parseError(raw: string, lang: CodeLanguage, src = ""): ParsedError {
  const text = raw.trim();
  if (lang === "python") {
    const lines = text.split("\n");
    const last = [...lines].reverse().find((l) => /^\w+(Error|Exception|Warning|Interrupt)\b|^\w+:/.test(l.trim())) ?? lines[lines.length - 1] ?? "";
    const mm = /^(\w+)(?::\s*(.*))?$/.exec(last.trim());
    const type = mm?.[1] ?? "Error";
    const message = mm?.[2] ?? "";
    let line: number | undefined, inTest = false, lineText: string | undefined;
    // Our traceback format: "  your code, line N, in f" ; syntax errors: 'File "<your code>", line N'
    const frames = [...text.matchAll(/(your code|test expression|File "<your code>"|File "<test>")[^\n]*?line (\d+)/g)];
    const lastFrame = frames[frames.length - 1];
    const lastUser = [...frames].reverse().find((f) => /your code/.test(f[1]));
    if (lastUser) line = Number(lastUser[2]);
    if (lastFrame && /test/.test(lastFrame[1]) && !lastUser) inTest = true;
    if (line) lineText = lineAt(src, line)?.trim();
    return { type, message, line, lineText, inTest, raw: text };
  }
  const mm = /^(\w*Error|Error)\s*:\s*([\s\S]*?)(?:\s*\(around line (\d+)\))?$/.exec(text.split("\n")[0]);
  const type = mm?.[1] ?? "Error";
  const message = mm?.[2] ?? text;
  const line = mm?.[3] ? Number(mm[3]) : undefined;
  return { type, message, line, lineText: line ? lineAt(src, line)?.trim() : undefined, inTest: false, raw: text };
}

/* ---------------- Error explanations ---------------- */

export function explainError(e: ParsedError, src: string, lang: CodeLanguage, tests: CodeTest[] = []): Finding {
  const where = e.line ? ` on line ${e.line}` : "";
  const quote = e.lineText ? `\n\n${code(e.lineText)}` : "";
  const names = definedNames(src, lang);
  const f = (title: string, body: string, priority = 1): Finding => ({ title, body: body + quote, line: e.line, priority });

  if (lang === "python") {
    switch (e.type) {
      case "NameError": {
        const name = /'([^']+)'/.exec(e.message)?.[1] ?? "";
        const guess = closest(name, [...names, ...calledNames(tests)]);
        if (e.inTest && calledNames(tests).includes(name))
          return f(`The tests call ${code(name)}, but your code never defines it`, `The tests run ${code(name + "(...)")} after your code, so your code needs a function with exactly that name.${guess ? ` You defined ${code(guess)} — check the spelling.` : ""}`);
        if (guess) return f(`${code(name)} isn’t defined — did you mean ${code(guess)}?`, `Python looked for a name ${code(name)}${where} and found nothing. You do have ${code(guess)}, which is very close. Names must match exactly, including capital letters.`);
        if (/^[a-z]+$/i.test(name) && /input|print|len|range|str|int/.test(name) === false && src.includes(name) && !names.includes(name))
          return f(`${code(name)} is used before anything is assigned to it`, `Python reads top to bottom. ${code(name)}${where} hasn’t been given a value yet at that point — or it was only assigned inside a different function (variables inside a function are local to it). If you meant the text "${name}", it needs quotes: ${code(`"${name}"`)}.`);
        return f(`${code(name)} isn’t defined`, `Python doesn’t know the name ${code(name)}${where}. Check the spelling, check that it is assigned *before* this line runs, and remember that variables created inside a function don’t exist outside it.`);
      }
      case "UnboundLocalError": {
        const name = /'([^']+)'/.exec(e.message)?.[1] ?? "the variable";
        return f(`${code(name)} is assigned inside the function, so Python treats it as local`, `Because ${code(name)} is assigned somewhere inside this function, Python treats every use of it in the function as local — and${where} it is read before that assignment happens. Pass the value in as a parameter, or give it a starting value at the top of the function.`);
      }
      case "TypeError": {
        const m = e.message;
        if (/unsupported operand type\(s\) for [^:]+: 'str' and 'int'|can only concatenate str \(not "int"\)|'int' and 'str'/.test(m))
          return f("Mixing text and numbers", `You’re combining a string and a number${where}. Python won’t guess which you mean: convert one side first — ${code("str(n)")} to join as text, or ${code("int(s)")} / ${code("float(s)")} to do arithmetic.`);
        if (/'NoneType' object is not (subscriptable|iterable)|unsupported operand type\(s\) for [^:]+: 'NoneType'|'NoneType' object/.test(m))
          return f("Something is `None` where you expected a value", `A value${where} is ${code("None")}. The usual cause: a function that ${code("print")}s its result, or forgets ${code("return")}, gives back ${code("None")}. Check that every path through the function that produced this value ends in a ${code("return")}. Note that list methods like ${code(".sort()")} and ${code(".append()")} also return ${code("None")}.`);
        const args = /(\w+)\(\) takes (\d+) positional arguments? but (\d+) (?:were|was) given/.exec(m);
        if (args) return f(`${code(args[1] + "()")} got the wrong number of arguments`, `${code(args[1])} is defined with ${args[2]} parameter${args[2] === "1" ? "" : "s"} but was called with ${args[3]}${where}. ${Number(args[3]) === Number(args[2]) + 1 ? "If this is a method inside a class, its first parameter must be `self`." : "Compare the `def` line with the call."}`);
        const miss = /(\w+)\(\) missing (\d+) required positional arguments?: (.+)/.exec(m);
        if (miss) return f(`${code(miss[1] + "()")} was called without ${miss[3]}`, `The call${where} doesn’t pass every argument the function needs.`);
        if (/object is not callable/.test(m)) {
          const t = /'(\w+)' object is not callable/.exec(m)?.[1];
          return f("Calling something that isn’t a function", `Parentheses after a name mean “call it”, but${where} the name refers to ${t ? `a ${code(t)}` : "a value"}, not a function. A common cause is reusing a function’s name as a variable (for example ${code("sum = 0")} and later ${code("sum(xs)")}).`);
        }
        if (/'(\w+)' object is not subscriptable/.test(m)) {
          const t = /'(\w+)' object/.exec(m)?.[1];
          return f(`You used ${code("[ ]")} on a ${t}`, `Square brackets index into lists, strings and dicts, but${where} the value is ${code(t ?? "")}, which can’t be indexed.`);
        }
        if (/'(\w+)' object is not iterable/.test(m)) {
          const t = /'(\w+)' object/.exec(m)?.[1];
          return f(`Looping over a ${t}`, `A ${code("for")} loop needs a sequence (list, string, range…), but${where} it got ${code(t ?? "")}. To loop a number of times, use ${code("range(n)")}.`);
        }
        if (/list indices must be integers/.test(m)) return f("List index isn’t a whole number", `List positions must be ints${where}. If you computed the index with ${code("/")}, use ${code("//")} instead — ${code("/")} always gives a float.`);
        return f(`TypeError${where}`, `An operation got a value of the wrong type: “${m}”. Print the values involved (and ${code("type(x)")}) just before this line to see what they really are.`);
      }
      case "IndexError":
        return f("Index out of range", `${where ? `Line ${e.line}` : "Your code"} reads a position that doesn’t exist. A list of length n has indexes 0 to n − 1, so ${code("xs[len(xs)]")} is always out of range. Check loop bounds (${code("range(len(xs))")}, not ${code("range(len(xs) + 1)")}), ${code("i + 1")} lookups at the last element, and empty lists.`);
      case "KeyError":
        return f(`Key ${e.message} isn’t in the dictionary`, `${where ? `Line ${e.line}` : "Your code"} looks up a key that was never added. Use ${code("key in d")} to check first, or ${code("d.get(key, default)")} to fall back to a default.`);
      case "AttributeError": {
        const m = e.message;
        const t = /'(\w+)' object has no attribute '(\w+)'/.exec(m);
        if (t?.[1] === "NoneType") return f(`Calling ${code("." + t[2])} on ${code("None")}`, `The value before ${code("." + t[2])}${where} is ${code("None")} — often a function that didn’t ${code("return")}, or a node pointer (${code("node.left")}) that is empty. Check for ${code("None")} before using it.`);
        const hint: Record<string, string> = { push: "Python lists use `.append(x)`.", add: "Lists use `.append(x)`; sets use `.add(x)`.", length: "Use `len(x)`.", size: "Use `len(x)`.", lower: "", contains: "Use `x in collection`.", foreach: "Use a `for` loop." };
        return f(t ? `A ${code(t[1])} has no ${code(t[2])}` : "Unknown attribute", `${t ? (hint[t[2].toLowerCase()] || `Check the spelling of ${code(t[2])} and what type the value really is.`) : m}`);
      }
      case "ZeroDivisionError":
        return f("Division by zero", `${where ? `Line ${e.line}` : "Your code"} divides by something that is 0. Which input makes it zero — an empty list (${code("len(xs) == 0")})? Handle that case before dividing.`);
      case "ValueError":
        if (/invalid literal for int\(\)/.test(e.message)) return f("Text that isn’t a whole number", `${code("int(...)")}${where} received text that doesn’t look like an integer (${e.message.split(":").slice(1).join(":").trim()}). Strip spaces, or use ${code("float")} for decimals.`);
        if (/not enough values to unpack|too many values to unpack/.test(e.message)) return f("Unpacking the wrong number of values", `${where ? `Line ${e.line}` : "A line"} assigns to several names at once (${code("a, b = ...")}) but the right side has a different number of items: “${e.message}”.`);
        return f(`ValueError${where}`, `A function got a value of the right type but an unacceptable value: “${e.message}”.`);
      case "RecursionError":
        return f("The recursion never stops", `Your function kept calling itself until Python gave up (about 1000 calls deep). Check two things: is there a **base case** that returns without recursing, and does every recursive call move *towards* it (for example ${code("n - 1")}, not ${code("n")})?`);
      case "IndentationError":
      case "TabError":
        return f("Indentation problem", `Python uses indentation to know which lines belong to an ${code("if")}, loop or function.${where ? ` On line ${e.line}` : ""} ${/expected an indented block/.test(e.message) ? "a block is expected after a line ending in `:` but the next line isn’t indented." : /unexpected indent/.test(e.message) ? "a line is indented when nothing above it opens a block." : /unindent/.test(e.message) ? "a line is outdented to a level that doesn’t match any block above it." : e.message} Use 4 spaces per level and don’t mix tabs and spaces.`);
      case "SyntaxError": {
        const lt = e.lineText ?? "";
        if (/^(def|if|elif|else|for|while|class|try|except|with)\b/.test(lt) && !/:\s*(#.*)?$/.test(lt)) return f("Missing colon", `${code(lt.split(/\s/)[0])} lines must end with ${code(":")}${where}.`);
        if (/^(if|elif|while)\b[^=!<>]*[^=!<>]=[^=]/.test(lt)) return f("`=` where `==` was meant", `Inside a condition${where}, ${code("=")} assigns; to compare, use ${code("==")}.`);
        if (/was never closed|unexpected EOF|EOF while parsing/.test(e.message)) return f("A bracket or quote is never closed", `Something opened${where} — ${code("(")}, ${code("[")}, ${code("{")} or a quote — has no matching close. The error often points at the line *after* the real problem.`);
        if (/unterminated string/.test(e.message)) return f("A string is missing its closing quote", `Every string needs matching quotes${where}.`);
        if (/invalid syntax\. Perhaps you forgot a comma/.test(e.message)) return f("Missing comma", `Python found two values side by side${where} with nothing between them — probably a missing ${code(",")}.`);
        return f(`Syntax error${where}`, `Python couldn’t read this line: “${e.message}”. Look for missing ${code(":")}, unbalanced brackets or quotes, or a typo in a keyword. The real mistake is sometimes on the line just above.`);
      }
      case "ModuleNotFoundError":
      case "ImportError":
        return f("That module isn’t available here", `The sandbox includes Python’s standard library but has no internet access, so packages can’t be installed. For these exercises nothing outside the standard library is needed.`);
      case "EOFError":
      case "OSError":
        if (/input|EOF|stdin/i.test(e.message + e.type)) return f("`input()` doesn’t work here", `There’s no keyboard input in the sandbox. Exercises pass values to your function as arguments instead — use the parameters.`);
        break;
      case "AssertionError":
        return f("An assertion failed", `An ${code("assert")}${where} was False. Print the values it compares just before it to see which side is wrong.`);
    }
    return f(`${e.type}${where}`, e.message ? `Python reported: “${e.message}”.` : "Python reported an error.");
  }

  // JavaScript
  const m = e.message;
  if (e.type === "ReferenceError") {
    const name = /^([\w$]+) is not defined/.exec(m)?.[1];
    if (/before initialization/.test(m)) return f("Used before it was declared", `A ${code("let")}/${code("const")} variable is used${where} before its declaration line runs. Move the declaration earlier.`);
    const guess = name ? closest(name, [...names, ...calledNames(tests)]) : undefined;
    if (name && calledNames(tests).includes(name)) return f(`The tests call ${code(name)}, but your code doesn’t define it`, `Define a function called exactly ${code(name)}.${guess ? ` You have ${code(guess)} — check the spelling.` : ""}`);
    return f(`${code(name ?? "a name")} is not defined${guess ? ` — did you mean ${code(guess)}?` : ""}`, `JavaScript can’t find ${code(name ?? "this name")}${where}. Check spelling and capitals, and that it was declared with ${code("let")}, ${code("const")} or ${code("function")} in a scope that can see it.`);
  }
  if (e.type === "TypeError") {
    if (/Cannot read propert(y|ies) of (undefined|null)/.test(m)) {
      const prop = /reading '([^']+)'/.exec(m)?.[1];
      return f(`Reading ${prop ? code("." + prop) : "a property"} of ${/null/.test(m) ? "null" : "undefined"}`, `The value before ${prop ? code("." + prop) : "the dot"}${where} doesn’t exist. Common causes: an array index past the end (${code("arr[arr.length]")}), a function that doesn’t ${code("return")}, or an object key that was never set.`);
    }
    const nf = /([\w$.[\]]+) is not a function/.exec(m);
    if (nf) {
      const hint = /\.push$/.test(nf[1]) ? "" : /\.append$/.test(nf[1]) ? " Arrays use `.push(x)` in JavaScript." : /\.len(gth)?$/.test(nf[1]) ? " `.length` is a property, not a method — no parentheses." : "";
      return f(`${code(nf[1])} is not a function`, `You called ${code(nf[1] + "()")}${where}, but that value isn’t a function.${hint || " Check the spelling and what the value actually holds."}`);
    }
    if (/Assignment to constant variable/.test(m)) return f("Reassigning a `const`", `A ${code("const")} can’t be given a new value${where}. Use ${code("let")} for variables that change.`);
    return f(`TypeError${where}`, `“${m}”. Log the values involved with ${code("console.log")} just before this line.`);
  }
  if (e.type === "RangeError" && /call stack/.test(m)) return f("The recursion never stops", `The function called itself until the stack ran out. Make sure there is a base case and that each call moves towards it.`);
  if (e.type === "SyntaxError") return f("Syntax error", `JavaScript couldn’t parse your code: “${m}”. Check for unbalanced ${code("{ }")}, ${code("( )")} or quotes, and missing commas in arrays and objects.`);
  return f(`${e.type}${where}`, `JavaScript reported: “${m}”.`);
}

/* ---------------- Static checks ---------------- */

type Fn = { name: string; params: string[]; start: number; body: string[]; bodyStart: number };

function pythonFunctions(src: string): Fn[] {
  const lines = src.split("\n");
  const out: Fn[] = [];
  lines.forEach((l, i) => {
    const m = /^(\s*)def\s+(\w+)\s*\(([^)]*)\)/.exec(l);
    if (!m) return;
    const indent = m[1].length;
    const body: string[] = [];
    for (let j = i + 1; j < lines.length; j++) {
      const lj = lines[j];
      if (lj.trim() && (lj.length - lj.trimStart().length) <= indent) break;
      body.push(lj);
    }
    out.push({ name: m[2], params: m[3].split(",").map((p) => p.trim().replace(/[=:].*$/, "").trim()).filter(Boolean), start: i + 1, body, bodyStart: i + 2 });
  });
  return out;
}

const indentOf = (s: string) => s.length - s.trimStart().length;

export function staticChecks(src: string, lang: CodeLanguage, tests: CodeTest[], prompt = ""): Finding[] {
  const out: Finding[] = [];
  const lines = src.split("\n");
  const wantsReturn = /\breturns?\b/i.test(prompt) || tests.length > 0;
  const called = calledNames(tests);
  const names = definedNames(src, lang);

  for (const name of called) {
    if (!names.includes(name)) {
      const guess = closest(name, names);
      out.push({ priority: 0, title: `The tests call ${code(name)}, which your code doesn’t define`, body: guess ? `You defined ${code(guess)}. The tests use the exact name ${code(name)}, so the spelling (and capitals) must match.` : `Your code needs a ${lang === "python" ? code(`def ${name}(...)`) : code(`function ${name}(...)`)} — the tests call it by that exact name.` });
    }
  }

  if (lang === "python") {
    if (/\t/.test(src) && / {2,}\S/.test(src)) out.push({ priority: 2, title: "Tabs and spaces are mixed", body: "Python can reject code that indents some lines with tabs and others with spaces. Re-indent with 4 spaces." });
    if (/\binput\s*\(/.test(src)) out.push({ priority: 1, title: "`input()` won’t work here", body: "The sandbox has no keyboard input. The tests pass values in as function arguments, so use the parameters." });
    lines.forEach((l, i) => {
      if (/^\s*(if|elif|while)\b[^#]*[^=!<>]=[^=]/.test(l) && !/:=/.test(l)) out.push({ priority: 1, line: i + 1, title: `Line ${i + 1} uses ${code("=")} in a condition`, body: `${code("=")} assigns; to compare use ${code("==")}.\n\n${code(l.trim())}` });
      if (/^\s*(def|if|elif|else|for|while|class)\b/.test(l) && !/:\s*(#.*)?$/.test(l) && !/[([{,\\]\s*$/.test(l)) out.push({ priority: 0, line: i + 1, title: `Line ${i + 1} is missing a colon`, body: code(l.trim()) });
    });
    for (const fn of pythonFunctions(src)) {
      const bodyText = fn.body.join("\n");
      const hasReturnValue = /^\s*return\s+\S/m.test(bodyText);
      if (wantsReturn && called.includes(fn.name) && !hasReturnValue) {
        const prints = /\bprint\s*\(/.test(bodyText);
        out.push({ priority: 0, line: fn.start, title: `${code(fn.name)} never returns a value`, body: prints ? `It ${code("print")}s, but printing only shows text — the caller (and the tests) get ${code("None")}. Replace the ${code("print(...)")} with ${code("return ...")}.` : `Without a ${code("return")} statement a function gives back ${code("None")}. Add ${code("return")} with the result at the end.` });
      }
      // return inside a loop that exits on the first iteration
      fn.body.forEach((l, k) => {
        if (!/^\s*(for|while)\b/.test(l)) return;
        const li = indentOf(l);
        const inner = fn.body.slice(k + 1).filter((x) => x.trim()).filter((x, idx, arr) => arr.slice(0, idx + 1).every((y) => indentOf(y) > li));
        const firstLevel = inner.filter((x) => indentOf(x) === indentOf(inner[0] ?? ""));
        const ret = firstLevel.find((x) => /^\s*return\b/.test(x));
        if (ret && firstLevel.indexOf(ret) === firstLevel.length - 1 && !/^\s*(if|elif|else)\b/.test(firstLevel[0] ?? "")) {
          out.push({ priority: 1, line: fn.bodyStart + k, title: "`return` inside the loop ends it on the first pass", body: `The ${code("return")} is indented inside the ${code(l.trim().split(/\s/)[0])} loop, so the function returns during the very first iteration. If it should run after the whole loop, outdent it to line up with the ${code(l.trim().split(/\s/)[0])}.` });
        }
      });
      // parameter immediately overwritten
      for (const p of fn.params) {
        const first = fn.body.find((x) => x.trim() && !x.trim().startsWith("#"));
        if (first && new RegExp(`^\\s*${p}\\s*=(?!=)`).test(first) && !new RegExp(`=.*\\b${p}\\b`).test(first.split("=").slice(1).join("=")))
          out.push({ priority: 1, line: fn.bodyStart, title: `The parameter ${code(p)} is overwritten straight away`, body: `The first line of ${code(fn.name)} replaces the value the caller passed in, so every call behaves the same. Use the parameter instead of assigning to it.` });
      }
    }
    // while loops whose condition variables never change
    lines.forEach((l, i) => {
      const m = /^(\s*)while\s+(.+):\s*(#.*)?$/.exec(l);
      if (!m) return;
      if (/^True$/.test(m[2].trim())) {
        const body = collectBlock(lines, i);
        if (!/\b(break|return)\b/.test(body.join("\n"))) out.push({ priority: 0, line: i + 1, title: `${code("while True")} on line ${i + 1} has no way out`, body: "Nothing inside the loop runs `break` or `return`, so it can never stop." });
        return;
      }
      const vars = [...new Set((m[2].match(/[A-Za-z_]\w*/g) ?? []).filter((v) => !["and", "or", "not", "in", "is", "None", "True", "False", "len"].includes(v)))];
      const body = collectBlock(lines, i).join("\n");
      const changed = vars.some((v) => new RegExp(`\\b${v}\\s*([+\\-*/%]|//)?=(?!=)|\\b${v}\\s*\\.\\s*(append|pop|remove|insert|clear|extend|popleft|appendleft)\\b|\\bfor\\s+${v}\\b`).test(body));
      if (vars.length && !changed && !/\b(break|return)\b/.test(body))
        out.push({ priority: 0, line: i + 1, title: `The loop on line ${i + 1} may never end`, body: `Its condition depends on ${vars.map(code).join(", ")}, but nothing inside the loop changes ${vars.length > 1 ? "any of them" : "it"}. If the condition starts out true it stays true forever.\n\n${code(l.trim())}` });
    });
  } else {
    lines.forEach((l, i) => {
      if (/\b(if|while)\s*\([^)]*[^=!<>]=[^=>][^)]*\)/.test(l)) out.push({ priority: 1, line: i + 1, title: `Line ${i + 1} uses ${code("=")} in a condition`, body: `${code("=")} assigns; to compare use ${code("===")}.\n\n${code(l.trim())}` });
      if (/[^=!]==[^=]/.test(l) && !/===/.test(l)) out.push({ priority: 3, line: i + 1, title: `Line ${i + 1} uses ${code("==")}`, body: `Prefer ${code("===")}: ${code("==")} converts types first, so ${code("'1' == 1")} is true.` });
      const wm = /^\s*while\s*\((.+)\)\s*\{?\s*$/.exec(l);
      if (wm) {
        const vars = [...new Set((wm[1].match(/[A-Za-z_$][\w$]*/g) ?? []).filter((v) => !["true", "false", "null", "undefined", "length"].includes(v)))];
        const body = collectBraces(lines, i).join("\n");
        const changed = vars.some((v) => new RegExp(`\\b${v}\\s*([+\\-*/%]?=(?!=)|\\+\\+|--)|(\\+\\+|--)\\s*${v}\\b|\\b${v}\\s*\\.\\s*(push|pop|shift|unshift|splice)\\b`).test(body));
        if (/^true$/.test(wm[1].trim()) ? !/\b(break|return)\b/.test(body) : vars.length && !changed && !/\b(break|return)\b/.test(body))
          out.push({ priority: 0, line: i + 1, title: `The loop on line ${i + 1} may never end`, body: `Nothing inside the loop changes ${vars.map(code).join(", ") || "its condition"}.` });
      }
    });
    for (const name of called) {
      const fnBody = jsFunctionBody(src, name);
      if (fnBody !== null && !/\breturn\b/.test(fnBody) && !/=>\s*[^{]/.test(src.slice(src.indexOf(name))))
        out.push({ priority: 0, title: `${code(name)} never returns a value`, body: /console\.log/.test(fnBody) ? `It logs with ${code("console.log")}, but that only prints — the tests receive ${code("undefined")}. Use ${code("return")}.` : `Without ${code("return")}, a function gives back ${code("undefined")}.` });
    }
  }
  return dedupe(out).sort((a, b) => a.priority - b.priority);
}

function collectBlock(lines: string[], i: number) {
  const ind = indentOf(lines[i]);
  const out: string[] = [];
  for (let j = i + 1; j < lines.length; j++) {
    if (lines[j].trim() && indentOf(lines[j]) <= ind) break;
    out.push(lines[j]);
  }
  return out;
}
function collectBraces(lines: string[], i: number) {
  let depth = 0; const out: string[] = []; let started = false;
  for (let j = i; j < lines.length; j++) {
    for (const ch of lines[j]) { if (ch === "{") { depth++; started = true; } else if (ch === "}") depth--; }
    if (j > i) out.push(lines[j]);
    if (started && depth <= 0) break;
    if (!started && j > i) break;
  }
  return out;
}
function jsFunctionBody(src: string, name: string): string | null {
  const re = new RegExp(`(?:function\\s+${name}\\s*\\([^)]*\\)|${name}\\s*=\\s*(?:function\\s*)?\\([^)]*\\)\\s*(?:=>)?)\\s*\\{`);
  const m = re.exec(src);
  if (!m) return null;
  let depth = 0;
  for (let i = m.index + m[0].length - 1; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) return src.slice(m.index + m[0].length, i);
  }
  return src.slice(m.index + m[0].length);
}
function dedupe(fs: Finding[]) {
  const seen = new Set<string>();
  return fs.filter((f) => (seen.has(f.title) ? false : (seen.add(f.title), true)));
}

/* ---------------- Test result analysis ---------------- */

function asNumber(s?: string) {
  if (s === undefined) return null;
  const t = s.trim();
  return /^-?\d+(\.\d+)?(e-?\d+)?$/i.test(t) ? Number(t) : null;
}
function unquote(s: string) { const m = /^(['"`])([\s\S]*)\1$/.exec(s.trim()); return m ? m[2] : null; }
function asList(s: string) {
  const t = s.trim();
  if (!/^\[[\s\S]*\]$/.test(t)) return null;
  try { return JSON.parse(t.replace(/'/g, '"').replace(/\bTrue\b/g, "true").replace(/\bFalse\b/g, "false").replace(/\bNone\b/g, "null")) as unknown[]; } catch { return null; }
}

/** Why might `actual` differ from `expected`? Returns a sentence or null if no pattern fits. */
export function diagnoseMismatch(expected: string, actual: string, lang: CodeLanguage): string | null {
  const none = lang === "python" ? "None" : "undefined";
  if (actual.trim() === none || (lang === "javascript" && actual.trim() === "null" && expected.trim() !== "null"))
    return `Your function returned ${code(actual.trim())} — it didn’t ${code("return")} anything on this path (printing doesn’t count).`;
  const en = asNumber(expected), an = asNumber(actual);
  const eq = unquote(expected), aq = unquote(actual);
  if (en !== null && aq !== null && asNumber(aq) === en) return `You returned the **text** ${code(actual.trim())}, but a **number** was expected. Don’t wrap the result in ${code("str()")} or quotes.`;
  if (an !== null && eq !== null && asNumber(eq) === an) return `You returned a number, but **text** was expected (${code(expected.trim())}). Convert with ${code(lang === "python" ? "str()" : "String()")}.`;
  if (en !== null && an !== null) {
    if (Math.abs(en - an) === 1) return `Off by exactly one (${an} instead of ${en}). Check ${code("<")} vs ${code("<=")}, and whether your ${code(lang === "python" ? "range" : "loop")} includes the last value.`;
    if (Number.isInteger(en) && !Number.isInteger(an) && Math.floor(an) === en) return `Expected a whole number but got ${an}. If you divided, use integer division (${code(lang === "python" ? "//" : "Math.floor(a / b)")}).`;
    if (!Number.isInteger(en) && Number.isInteger(an) && Math.floor(en) === an) return `Expected ${en} but got ${an} — the fractional part was lost. ${lang === "python" ? `Use ${code("/")} rather than ${code("//")}.` : "Avoid rounding until the end."}`;
    if (an === -en && en !== 0) return "Right size, wrong sign — check the order of a subtraction.";
    if (Math.abs(en - an) < 1e-6 * Math.max(1, Math.abs(en))) return "The numbers differ only by floating-point rounding. Round the result as the exercise asks, or compare with a tolerance.";
    if (an === 0 && en !== 0) return "Got 0. Is the accumulator updated inside the loop, and is the loop actually running?";
    if (en !== 0 && an / en === 2) return "Exactly double the expected value — is something counted twice?";
    if (en !== 0 && an * 2 === en) return "Exactly half the expected value — is half of the items being skipped?";
  }
  if (eq !== null && aq !== null) {
    if (eq.toLowerCase() === aq.toLowerCase()) return "The letters match but the capitalisation doesn’t.";
    if (eq.trim() === aq.trim()) return "Same text, but with extra or missing spaces at the ends.";
    if (eq.replace(/\s+/g, "") === aq.replace(/\s+/g, "")) return "Same characters, but the spacing inside differs.";
    if (aq.split("").reverse().join("") === eq) return "Your string is reversed.";
  }
  const el = asList(expected), al = asList(actual);
  if (el && al) {
    const key = (x: unknown) => JSON.stringify(x);
    if (el.length === al.length && [...el].map(key).sort().join() === [...al].map(key).sort().join()) return "All the right items, but in the wrong order.";
    if (al.length === el.length - 1 && el.slice(0, -1).every((x, i) => key(x) === key(al[i]))) return "Missing the last item — the loop probably stops one step early.";
    if (al.length === el.length - 1 && el.slice(1).every((x, i) => key(x) === key(al[i]))) return "Missing the first item.";
    if (al.length === el.length + 1) return "One item too many — check the loop bounds and duplicates.";
    if (al.length === 0) return "You returned an empty list. Are items appended inside the loop, and does the condition ever match?";
  }
  if (/^(True|False|true|false)$/.test(expected.trim()) && /^(True|False|true|false)$/.test(actual.trim())) return "The condition gives the opposite answer for this input — check the comparison and any `not`.";
  return null;
}

export type TestFinding = { test: TestResult; expr?: string; why: string | null };

export function analyseTests(run: RunResult, tests: CodeTest[], lang: CodeLanguage): TestFinding[] {
  return run.tests.filter((t) => !t.passed).map((t) => {
    const spec = tests.find((x) => x.name === t.name);
    const why = t.error ? null : t.expected !== undefined && t.actual !== undefined ? diagnoseMismatch(t.expected, t.actual, lang) : null;
    return { test: t, expr: spec?.expr, why };
  });
}

export function isStarter(src: string, starter: string) {
  const n = (s: string) => s.replace(/#.*$|\/\/.*$/gm, "").replace(/\s+/g, "");
  return n(src) === n(starter);
}
