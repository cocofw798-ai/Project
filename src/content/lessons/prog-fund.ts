import type { Lesson } from "../types";

export const progFundLessons: Lesson[] = [
  {
    id: "pf-variables", subjectId: "prog-fund", moduleId: "values-variables-and-types", version: 1,
    title: "Values, variables and types", minutes: 25,
    summary: "What a variable actually is, why every value has a type, and how Python evaluates expressions.",
    concepts: ["value", "variable", "assignment", "type", "expression", "integer division", "modulo"],
    blocks: [
      { type: "text", md: `Every program manipulates **values**: numbers, pieces of text, true/false answers. A **variable** is a *name* that refers to a value so you can use it later.

In Python, the statement \`x = 7\` does two things, in this order:

1. It **evaluates** the right-hand side to get a value (here, the integer \`7\`).
2. It **binds** the name \`x\` to that value.

This order matters. The right-hand side is always computed first, using the values names have *at that moment*.` },
      { type: "code", language: "python", runnable: true, caption: "Assignment evaluates first, then binds the name.", code: `x = 7
y = x + 3     # y is bound to the value 10, computed now
x = 10        # rebinding x does not change y
print(x, y)` },
      { type: "callout", tone: "key", title: "Assignment is not equality", md: `In mathematics, $y = x + 3$ is a permanent relationship. In Python, \`y = x + 3\` is an *instruction* executed once: compute \`x + 3\`, then make \`y\` refer to the result. Later changes to \`x\` do not affect \`y\`.` },
      { type: "text", md: `### Types

Every value has a **type**, which determines which operations make sense on it. The four basic types you will use constantly are:

- \`int\` — whole numbers such as \`42\` or \`-3\`
- \`float\` — numbers with a fractional part, such as \`3.5\` (stored approximately, in binary)
- \`str\` — text, such as \`"hello"\`
- \`bool\` — exactly two values, \`True\` and \`False\`

The *same operator* can mean different things for different types. \`+\` adds numbers but **concatenates** strings: \`3 + 4\` is \`7\`, while \`"3" + "4"\` is \`"34"\`. Mixing them, as in \`"3" + 4\`, raises a \`TypeError\`, because Python refuses to guess whether you meant addition or concatenation. You convert explicitly with \`int("3")\` or \`str(4)\`.` },
      { type: "code", language: "python", runnable: true, code: `print(type(42), type(3.5), type("hi"), type(True))
print(3 + 4, "3" + "4")
print(int("3") + 4)` },
      { type: "exercise", exercise: {
        id: "pf-var-predict-1", kind: "predict", language: "python",
        prompt: "What does this program print? Type the exact output.",
        code: `a = 5
b = a
a = a * 2
print(a, b)`,
        answer: "10 5",
        hints: [
          "Recall: the right-hand side is evaluated using the values names have at that moment.",
          "After `b = a`, b refers to the value 5. Does the next line change b?",
          "`a = a * 2` computes 5 * 2 and rebinds only a.",
        ],
        explanation: "`b = a` binds b to the value 5. `a = a * 2` evaluates 5 × 2 = 10 and rebinds **only** a. So the output is `10 5`.",
      } },
      { type: "text", md: `### Three kinds of division

Python has three related operators:

- \`/\` is true division and always produces a \`float\`: \`7 / 2\` is \`3.5\`, and even \`6 / 2\` is \`3.0\`.
- \`//\` is **floor division**: it divides and rounds *down* to a whole number. \`7 // 2\` is \`3\`.
- \`%\` is **modulo**: the remainder after floor division. \`7 % 2\` is \`1\`.

They are linked by an identity that always holds for integers: $a = (a \\,//\\, b) \\times b + (a \\,\\%\\, b)$. Floor division and modulo are how programs split quantities into units — for example seconds into minutes and seconds.` },
      { type: "exercise", exercise: {
        id: "pf-var-mcq-div", kind: "mcq",
        prompt: "In Python 3, what is the type of the value produced by `7 / 2`?",
        options: ["int", "float", "str", "It raises an error"], answer: 1,
        feedback: { 0: "That would be true of `7 // 2` (floor division), not `/`.", 3: "Dividing two ints is perfectly valid; think about what the result looks like." },
        hints: ["`/` is true division.", "True division keeps the fractional part: 7 / 2 = 3.5."],
        explanation: "`/` always produces a float in Python 3, so `7 / 2` is `3.5`, a float. Use `//` for floor division.",
      } },
      { type: "exercise", exercise: {
        id: "pf-var-fill-divmod", kind: "fill",
        prompt: "Fill in the values.",
        template: "17 // 5 evaluates to ___ and 17 % 5 evaluates to ___.",
        blanks: [["3"], ["2"]],
        hints: ["How many whole times does 5 fit into 17?", "5 fits 3 times (15). What is left over?"],
        explanation: "5 fits into 17 three whole times (3 × 5 = 15), so `17 // 5` is 3, and the remainder `17 % 5` is 17 − 15 = 2.",
      } },
      { type: "exercise", exercise: {
        id: "pf-var-code-temp", kind: "code", language: "python",
        prompt: "Write a function `celsius_to_fahrenheit(c)` that converts a temperature in degrees Celsius to Fahrenheit using $F = C \\times 9/5 + 32$. It should **return** the result (not print it).",
        starter: `def celsius_to_fahrenheit(c):
    # your code here
    pass
`,
        tests: [
          { name: "freezing point", expr: "celsius_to_fahrenheit(0)", expected: "32" },
          { name: "boiling point", expr: "celsius_to_fahrenheit(100)", expected: "212" },
          { name: "where scales meet", expr: "celsius_to_fahrenheit(-40)", expected: "-40", hidden: true },
          { name: "body temperature", expr: "celsius_to_fahrenheit(37)", expected: "98.6", hidden: true },
        ],
        hints: [
          "A function hands a value back to its caller with `return`.",
          "Translate the formula directly: multiply c by 9, divide by 5, add 32.",
          "`return c * 9 / 5 + 32`",
        ],
        solution: `def celsius_to_fahrenheit(c):
    return c * 9 / 5 + 32
`,
        explanation: "The formula translates directly into an expression. Returning (rather than printing) lets other code use the result.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", md: "Show that you can apply types and integer arithmetic in a new situation.", exercises: [
        { id: "pf-var-cp-type", kind: "mcq",
          prompt: "What happens when Python evaluates `\"3\" + 4`?",
          options: ["It produces 7", "It produces \"34\"", "It raises a TypeError", "It produces \"7\""], answer: 2,
          hints: ["What are the types of the two operands?", "`+` means something different for str and int. Does Python pick one for you?"],
          explanation: "One operand is a str and the other an int. Python does not implicitly convert between them for `+`, so it raises `TypeError: can only concatenate str (not \"int\") to str`.",
        },
        { id: "pf-var-cp-hms", kind: "code", language: "python",
          prompt: "Write `seconds_to_hms(total)` that converts a non-negative number of seconds into a tuple `(hours, minutes, seconds)`. For example `seconds_to_hms(3661)` returns `(1, 1, 1)`.",
          starter: `def seconds_to_hms(total):
    # return a tuple (hours, minutes, seconds)
    pass
`,
          tests: [
            { name: "one of each", expr: "seconds_to_hms(3661)", expected: "(1, 1, 1)" },
            { name: "under a minute", expr: "seconds_to_hms(59)", expected: "(0, 0, 59)" },
            { name: "zero", expr: "seconds_to_hms(0)", expected: "(0, 0, 0)", hidden: true },
            { name: "almost a day", expr: "seconds_to_hms(86399)", expected: "(23, 59, 59)", hidden: true },
          ],
          hints: [
            "Floor division splits a quantity into whole units; modulo gives the remainder.",
            "There are 3600 seconds in an hour. `total // 3600` gives whole hours.",
            "After removing hours, `total % 3600` seconds remain. Split those into minutes with `// 60` and `% 60`.",
          ],
          solution: `def seconds_to_hms(total):
    hours = total // 3600
    rest = total % 3600
    return (hours, rest // 60, rest % 60)
`,
          explanation: "Floor division extracts whole units and modulo keeps the remainder for the next, smaller unit.",
        },
      ] },
    ],
  },
  {
    id: "pf-control", subjectId: "prog-fund", moduleId: "control-flow", version: 1,
    title: "Conditionals and loops", minutes: 30,
    summary: "Making programs choose between paths and repeat work — and predicting exactly what they will do.",
    concepts: ["boolean expression", "if/elif/else", "while loop", "for loop", "range", "accumulator"],
    blocks: [
      { type: "text", md: `So far programs ran top to bottom, once. **Control flow** lets a program *choose* which statements run and *repeat* statements.

### Conditionals

An \`if\` statement runs its indented block only when a **Boolean expression** is \`True\`. Comparison operators (\`==\`, \`!=\`, \`<\`, \`<=\`, \`>\`, \`>=\`) produce Booleans, and \`and\`, \`or\`, \`not\` combine them.

With \`if / elif / else\`, Python checks the conditions **in order** and runs the **first** block whose condition is true — then skips the rest. Order therefore matters.` },
      { type: "code", language: "python", runnable: true, code: `def grade(score):
    if score >= 70:
        return "first"
    elif score >= 60:
        return "upper second"
    elif score >= 50:
        return "lower second"
    else:
        return "below"

print(grade(75), grade(62), grade(40))` },
      { type: "callout", tone: "warn", title: "A classic ordering bug", md: `If the conditions were written \`score >= 50\` first, a score of 75 would be classified as "lower second", because 75 ≥ 50 is checked first and is true. When conditions overlap, put the most specific one first.` },
      { type: "text", md: `### Loops

A \`while\` loop repeats as long as its condition is true. A \`for\` loop runs once for each item of a sequence. \`range(start, stop, step)\` produces integers from \`start\` up to **but not including** \`stop\`.

A very common pattern is the **accumulator**: a variable initialised before the loop and updated on each iteration.` },
      { type: "code", language: "python", runnable: true, code: `total = 0                 # accumulator
for n in range(1, 6):     # 1, 2, 3, 4, 5  (6 is excluded)
    total = total + n
print(total)` },
      { type: "exercise", exercise: {
        id: "pf-ctl-predict-range", kind: "predict", language: "python",
        prompt: "What does this print?",
        code: `count = 0
for i in range(2, 10, 3):
    count += i
print(count)`,
        answer: "15",
        hints: ["List the values range(2, 10, 3) produces. Start at 2, add 3 each time, stop before 10.", "The values are 2, 5 and 8. Add them up."],
        explanation: "`range(2, 10, 3)` yields 2, 5, 8 (11 would be ≥ 10). Their sum is 15.",
      } },
      { type: "exercise", exercise: {
        id: "pf-ctl-order-evens", kind: "order",
        prompt: "Arrange these lines into a program that prints the even numbers from 0 to 8 inclusive, one per line.",
        items: ["n = 0", "while n <= 8:", "    print(n)", "    n = n + 2"],
        hints: ["The variable must exist before the loop condition can test it.", "Inside the loop, print first, then move on to the next even number."],
        explanation: "Initialise `n`, test it in the `while` condition, print it, then advance by 2. Advancing before printing would skip 0.",
      } },
      { type: "exercise", exercise: {
        id: "pf-ctl-code-vowels", kind: "code", language: "python",
        prompt: "Write `count_vowels(text)` that returns how many vowels (a, e, i, o, u — upper or lower case) appear in `text`.",
        starter: `def count_vowels(text):
    pass
`,
        tests: [
          { name: "simple word", expr: "count_vowels('banana')", expected: "3" },
          { name: "no vowels", expr: "count_vowels('rhythm')", expected: "0" },
          { name: "mixed case", expr: "count_vowels('AEIOU and sometimes Y')", expected: "10", hidden: true },
          { name: "empty string", expr: "count_vowels('')", expected: "0", hidden: true },
        ],
        hints: [
          "Use an accumulator that starts at 0 and a for loop over the characters of the string.",
          "`ch in 'aeiou'` tests membership. What about upper-case letters?",
          "Convert each character with `.lower()` before testing it.",
        ],
        solution: `def count_vowels(text):
    count = 0
    for ch in text:
        if ch.lower() in "aeiou":
            count += 1
    return count
`,
        explanation: "An accumulator plus a membership test. Lower-casing each character handles both cases with one comparison.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pf-ctl-cp-fizz", kind: "code", language: "python",
          prompt: "Write `fizzbuzz(n)` that returns a **list** of strings for the numbers 1 to n: `\"Fizz\"` for multiples of 3, `\"Buzz\"` for multiples of 5, `\"FizzBuzz\"` for multiples of both, and the number as a string otherwise.",
          starter: `def fizzbuzz(n):
    result = []
    # ...
    return result
`,
          tests: [
            { name: "first five", expr: "fizzbuzz(5)", expected: "['1', '2', 'Fizz', '4', 'Buzz']" },
            { name: "includes 15", expr: "fizzbuzz(15)[-1]", expected: "'FizzBuzz'" },
            { name: "length", expr: "len(fizzbuzz(30))", expected: "30", hidden: true },
            { name: "zero", expr: "fizzbuzz(0)", expected: "[]", hidden: true },
          ],
          hints: [
            "Loop over `range(1, n + 1)` and append one string per number.",
            "Divisibility: `i % 3 == 0` means i is a multiple of 3.",
            "Check the most specific case — divisible by both 3 and 5 — first.",
          ],
          solution: `def fizzbuzz(n):
    result = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            result.append("FizzBuzz")
        elif i % 3 == 0:
            result.append("Fizz")
        elif i % 5 == 0:
            result.append("Buzz")
        else:
            result.append(str(i))
    return result
`,
          explanation: "The FizzBuzz case must be tested first; otherwise multiples of 15 would be caught by the `% 3` branch.",
        },
        { id: "pf-ctl-cp-while", kind: "mcq",
          prompt: "How many times does the body of this loop run?\n\n`n = 20`\n`while n > 1:`\n`    n = n // 2`",
          options: ["3", "4", "5", "It never stops"], answer: 1,
          hints: ["Trace n: start at 20 and halve (rounding down) each time.", "20 → 10 → 5 → 2 → 1. Count the steps."],
          explanation: "n goes 20 → 10 → 5 → 2 → 1. That is 4 iterations; when n is 1 the condition `n > 1` is false.",
        },
      ] },
    ],
  },
  {
    id: "pf-functions", subjectId: "prog-fund", moduleId: "functions-and-recursion", version: 1,
    title: "Functions and recursion", minutes: 35,
    summary: "Decomposing problems into functions, how calls use the call stack, and functions that call themselves.",
    concepts: ["function", "parameter", "return value", "scope", "call stack", "recursion", "base case"],
    blocks: [
      { type: "text", md: `A **function** packages a computation behind a name. Its **parameters** are local variables that receive the **arguments** passed in the call, and \`return\` sends a value back to the caller.

\`print\` and \`return\` are different: \`print\` shows text to a person; \`return\` gives a value to the *program*. A function that reaches its end without \`return\` returns the special value \`None\`.

### The call stack

When a function is called, Python creates a **frame** holding that call's local variables and remembers where to resume. Frames are kept on the **call stack**: a call pushes a frame; a return pops it. This is why two calls to the same function do not interfere with each other's local variables.` },
      { type: "text", md: `### Recursion

A function is **recursive** when it calls itself on a *smaller* instance of the same problem. Every correct recursive function has:

1. A **base case** that is answered directly, without recursion.
2. A **recursive case** that reduces the problem and makes progress *towards* the base case.

Factorial is the classic example: $n! = n \\times (n-1)!$ with $0! = 1$.` },
      { type: "code", language: "python", runnable: true, code: `def factorial(n):
    if n == 0:               # base case
        return 1
    return n * factorial(n - 1)   # recursive case: smaller problem

print(factorial(5))
# factorial(5) = 5 * factorial(4)
#              = 5 * 4 * factorial(3) ... = 5 * 4 * 3 * 2 * 1 * 1 = 120` },
      { type: "callout", tone: "warn", title: "Missing base case", md: `Without a base case — or if the recursive call does not get closer to it — the calls never stop. Each call adds a frame to the call stack until Python raises \`RecursionError: maximum recursion depth exceeded\`.` },
      { type: "exercise", exercise: {
        id: "pf-fn-predict-none", kind: "predict", language: "python",
        prompt: "What does this program print?",
        code: `def double(x):
    print(x * 2)

result = double(4)
print(result)`,
        answer: "8\nNone",
        hints: ["Two print calls run. The first is inside the function.", "`double` never uses `return`. What does a function return then?"],
        explanation: "Calling `double(4)` prints 8. The function has no `return`, so it returns `None`, which the second print shows. Output: `8` then `None`.",
      } },
      { type: "exercise", exercise: {
        id: "pf-fn-mcq-trace", kind: "mcq",
        prompt: "When `factorial(3)` from the example is running its deepest call, how many `factorial` frames are on the call stack?",
        options: ["1", "3", "4", "Infinitely many"], answer: 2,
        hints: ["List the calls: factorial(3) calls factorial(2), which calls ...", "The calls are for n = 3, 2, 1 and 0. None has returned yet at the deepest point."],
        explanation: "factorial(3) → factorial(2) → factorial(1) → factorial(0). At the base case all four frames are on the stack; they then return one by one.",
      } },
      { type: "exercise", exercise: {
        id: "pf-fn-code-digits", kind: "code", language: "python",
        prompt: "Write a **recursive** function `sum_digits(n)` that returns the sum of the decimal digits of a non-negative integer n. For example `sum_digits(472)` is 13.",
        starter: `def sum_digits(n):
    pass
`,
        tests: [
          { name: "three digits", expr: "sum_digits(472)", expected: "13" },
          { name: "single digit", expr: "sum_digits(7)", expected: "7" },
          { name: "zero", expr: "sum_digits(0)", expected: "0", hidden: true },
          { name: "large number", expr: "sum_digits(9999999999)", expected: "90", hidden: true },
        ],
        hints: [
          "Identify the base case: for which values of n is the answer immediate?",
          "`n % 10` gives the last digit and `n // 10` removes it.",
          "Return the last digit plus the digit sum of the rest: `n % 10 + sum_digits(n // 10)`.",
        ],
        solution: `def sum_digits(n):
    if n < 10:
        return n
    return n % 10 + sum_digits(n // 10)
`,
        explanation: "Single-digit numbers are the base case. Otherwise peel off the last digit with `% 10` and recurse on the shorter number `n // 10`, which gets closer to the base case.",
      } },
      { type: "checkpoint", title: "Mastery checkpoint", exercises: [
        { id: "pf-fn-cp-power", kind: "code", language: "python",
          prompt: "Write a recursive `power(base, exp)` that computes $\\text{base}^{\\text{exp}}$ for integer `exp >= 0` **without** using `**` or `pow`.",
          starter: `def power(base, exp):
    pass
`,
          tests: [
            { name: "2^10", expr: "power(2, 10)", expected: "1024" },
            { name: "exponent zero", expr: "power(5, 0)", expected: "1" },
            { name: "3^4", expr: "power(3, 4)", expected: "81", hidden: true },
            { name: "base one", expr: "power(1, 50)", expected: "1", hidden: true },
          ],
          hints: [
            "What is any number to the power 0?",
            "$b^{e} = b \\times b^{e-1}$.",
            "Base case `exp == 0` returns 1; otherwise return `base * power(base, exp - 1)`.",
          ],
          solution: `def power(base, exp):
    if exp == 0:
        return 1
    return base * power(base, exp - 1)
`,
          explanation: "The identity $b^e = b \\times b^{e-1}$ reduces the exponent by one each call, reaching the base case $b^0 = 1$.",
        },
        { id: "pf-fn-cp-mcq", kind: "mcq",
          prompt: "A recursive function's recursive call uses `f(n + 1)` and its base case is `n == 0`. Called with `f(5)`, what happens?",
          options: ["It returns normally", "It raises RecursionError", "It returns None immediately", "It loops forever without error"], answer: 1,
          hints: ["Does n + 1 move n towards 0?", "Each call adds a frame. Python limits how deep the stack may grow."],
          explanation: "n moves away from the base case (5, 6, 7, …), so the recursion never terminates; Python stops it with `RecursionError` when the stack limit is exceeded.",
        },
      ] },
    ],
  },
];
