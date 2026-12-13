import { foundationWalkthroughs2 } from "./lessons/foundations-2";
import { dsaWalkthroughs2 } from "./lessons/dsa-2";
import { systemsWalkthroughs } from "./lessons/systems";
import { securitySeWalkthroughs } from "./lessons/security-se";
import { dataAiWalkthroughs } from "./lessons/data-ai";
import { ceWalkthroughs } from "./lessons/ce";
import { ceWalkthroughs2 } from "./lessons/ce-2";
import { ceWalkthroughs3 } from "./lessons/ce-3";
import { ceWalkthroughs4 } from "./lessons/ce-4";
import { ceWalkthroughs5 } from "./lessons/ce-5";
import { ceWalkthroughs6 } from "./lessons/ce-6";
import { ceWalkthroughs7 } from "./lessons/ce-7";
import { ceWalkthroughs8 } from "./lessons/ce-8";
import { moreSeWalkthroughs } from "./lessons/more-se";
import { moreAiWalkthroughs } from "./lessons/more-ai";
import { moreDataWalkthroughs } from "./lessons/more-data";
import { moreSecWalkthroughs } from "./lessons/more-sec";

/**
 * Hand-written walkthroughs for every exercise, used by the built-in tutor when a
 * learner asks "what is this asking?" or "how do I start?".
 *
 * - `approach`: how to think about it, step by step. Never the answer itself.
 * - `traps`: mistakes learners commonly make on this exercise.
 * - `afterwards`: a deeper point, shown only once the exercise is solved.
 *
 * A content test checks that every exercise has one and that none of them
 * quotes the reference solution.
 */
export type Walkthrough = { approach: string[]; traps?: string[]; afterwards?: string };

export const WALKTHROUGHS: Record<string, Walkthrough> = {
  /* ---------------- Values, variables and types ---------------- */
  "pf-var-predict-1": {
    approach: ["Make a small table with one column per variable.", "Go line by line. For each assignment, work out the right-hand side **using the current values**, then update only the variable on the left.", "When you reach `print`, read the values from your table."],
    traps: ["Thinking `b = a` links the two names forever. It copies the *current value* across; changing `a` later doesn't change `b`."],
    afterwards: "This is why tracing tables work: each assignment changes exactly one row of the table.",
  },
  "pf-var-mcq-div": {
    approach: ["Recall the two division operators in Python 3 and what each one *always* gives back.", "Ask: does it matter whether the numbers divide exactly?"],
    traps: ["Carrying over the rule from older languages (or Python 2) where dividing two integers gave an integer."],
  },
  "pf-var-fill-divmod": {
    approach: ["For `//`, ask how many *whole* times 5 fits into 17.", "For `%`, take that many fives away from 17 and see what's left."],
    traps: ["Rounding instead of rounding down — `//` always rounds towards negative infinity."],
    afterwards: "`divmod(17, 5)` gives both at once. For any b, `a == (a // b) * b + a % b`.",
  },
  "pf-var-code-temp": {
    approach: ["The formula is given: F = C × 9/5 + 32. Your function receives C as its parameter.", "Translate the formula into one Python expression using the parameter name.", "Send the result back with `return` so the tests can check it."],
    traps: ["Using `print` instead of `return` — the tests then see `None`.", "Spelling the function name differently from `celsius_to_fahrenheit`; the tests call it by that exact name.", "Hard-coding a number for C instead of using the parameter."],
    afterwards: "Notice that -40 is the same in both scales: solve C = C × 9/5 + 32 and you get C = −40.",
  },
  "pf-var-cp-type": {
    approach: ["Identify the type of each side of the `+`.", "Ask whether Python will convert one to the other automatically."],
    traps: ["Assuming Python guesses what you meant, like some other languages do."],
  },
  "pf-var-cp-hms": {
    approach: ["How many seconds in an hour? Whole hours come from integer division by that.", "What's left over after taking the hours out? `%` gives you that remainder.", "Split the remainder the same way into minutes and seconds.", "Return all three together as a tuple, in the order (hours, minutes, seconds)."],
    traps: ["Using `/`, which gives floats like 1.0169 instead of whole hours.", "Working out minutes from the *total* rather than from what's left after removing hours — 3661 seconds would then give 61 minutes.", "Returning a list `[h, m, s]` instead of a tuple `(h, m, s)`."],
    afterwards: "The pattern \"`//` for how many, `%` for what's left\" works for any unit conversion: pence to pounds, days to weeks, bytes to kilobytes.",
  },

  /* ---------------- Conditionals and loops ---------------- */
  "pf-ctl-predict-range": {
    approach: ["Write out the numbers `range(start, stop, step)` produces: start at `start`, add `step` each time, stop **before** reaching `stop`.", "Then follow what the loop body does with each one."],
    traps: ["Including the stop value. `range` never reaches it."],
  },
  "pf-ctl-order-evens": {
    approach: ["Every loop needs three things: a starting value, a condition to keep going, and a step that moves towards stopping.", "Decide what has to happen *before* the loop, what's the loop line, and what's inside it.", "Inside the loop, think about whether to print first or move on first, and what each order does to the first number printed."],
    traps: ["Updating the counter before printing, which skips 0.", "Leaving the update out of the loop body, which loops forever."],
  },
  "pf-ctl-code-vowels": {
    approach: ["You need a running count that starts at zero — an accumulator.", "Look at each character of the text in turn with a `for` loop.", "For each one, decide whether it's a vowel. Handle upper and lower case without writing ten comparisons.", "After the loop, return the count."],
    traps: ["Returning inside the loop, so only the first character is checked.", "Forgetting upper-case vowels: `'A'` isn't in `\"aeiou\"`.", "Forgetting that empty text should give 0 — it will, if the count starts at 0 and the loop simply doesn't run."],
    afterwards: "A one-line version is `sum(ch in \"aeiouAEIOU\" for ch in text)`, because `True` counts as 1. The loop version makes the idea clearer.",
  },
  "pf-ctl-cp-fizz": {
    approach: ["Start with an empty list and loop over 1 to n **inclusive** — check what `range` needs for that.", "For each number decide which of four things to add. Think about which check must come first.", "Add strings, not numbers — the number case needs converting.", "Return the list after the loop."],
    traps: ["Checking for 3 before checking for both 3 and 5, so 15 becomes \"Fizz\".", "`range(1, n)` stops at n − 1.", "Appending the int `4` instead of the string `\"4\"`.", "Printing each item instead of building and returning a list."],
    afterwards: "Order matters in an `if`/`elif` chain: put the most specific condition first. Testing `i % 15 == 0` works because 15 is the smallest number divisible by both 3 and 5.",
  },
  "pf-ctl-cp-while": {
    approach: ["Trace it: write down n before the loop, then after each pass.", "Count the passes, and stop when the condition `n > 1` is false."],
    traps: ["Counting the final check that fails as a pass."],
  },

  /* ---------------- Functions and recursion ---------------- */
  "pf-fn-predict-none": {
    approach: ["Follow the call: what does the function body do when it runs?", "Then ask what the function **gives back** to the line that called it. Is there a `return`?"],
    traps: ["Thinking that printing inside a function is the same as returning a value."],
    afterwards: "Every Python function returns something. If there's no `return`, it returns `None`.",
  },
  "pf-fn-mcq-trace": {
    approach: ["Write out the chain of calls, one per line, from `factorial(3)` down to the base case.", "At the deepest point none of them has returned yet, so count every line."],
    traps: ["Forgetting to count the base-case call itself."],
  },
  "pf-fn-code-digits": {
    approach: ["Find the **base case**: for which numbers do you already know the digit sum without any work?", "Find the **recursive case**: how do you split a number into its last digit and \"the rest\"? (Think `%` and `//` with 10.)", "The digit sum of n is the last digit plus the digit sum of the rest — and \"the rest\" is a smaller number, so the recursion heads towards the base case.", "Make sure every path ends in a `return`."],
    traps: ["Printing in the base case instead of returning.", "Forgetting `return` before the recursive call, so the result is computed and thrown away.", "A base case that 0 never reaches, or using `/` (which gives floats that never get small enough to stop)."],
    afterwards: "The same \"peel off the last digit\" pattern counts digits, reverses numbers and checks palindromes.",
  },
  "pf-fn-cp-power": {
    approach: ["Base case: what is any number to the power 0?", "Recursive case: write baseᵉˣᵖ in terms of base^(exp − 1).", "Check that each call gets closer to the base case."],
    traps: ["A base case of `exp == 1` only: then `power(5, 0)` recurses forever.", "Using `**` or `pow`, which the exercise forbids."],
    afterwards: "This version makes exp calls. \"Fast power\" squares instead: base^(2k) = (base^k)², which needs only about log₂(exp) calls.",
  },
  "pf-fn-cp-mcq": {
    approach: ["Starting from 5, does each call move towards 0 or away from it?", "If the base case is never reached, what happens to the call stack?"],
  },

  /* ---------------- Stacks and queues ---------------- */
  "ds-sq-mcq-sequence": {
    approach: ["Draw the stack as a list, top on the right.", "Apply each operation in order, writing the stack after each one. `pop` takes from the top."],
    traps: ["Popping from the bottom, as if it were a queue."],
  },
  "ds-sq-match": {
    approach: ["For each situation ask: which item should be dealt with next — the **newest** or the **oldest**?", "Newest first → stack. Oldest first → queue."],
  },
  "ds-sq-cp-balanced": {
    approach: ["Walk through the string one character at a time.", "When you see an opening bracket, remember it — on a stack, because the most recent opener must be closed first.", "When you see a closing bracket, check it matches the most recent opener. What if there isn't one?", "Ignore every other character.", "At the end, the string is balanced only if nothing is left waiting to be closed."],
    traps: ["Just counting brackets: `([)]` has equal counts but is wrong.", "Popping from an empty stack on input like `)(`, which raises an error.", "Forgetting the final check, so `((` passes.", "A dictionary mapping each closer to its opener makes the matching check one comparison."],
    afterwards: "Compilers and editors use this exact technique to match brackets and tags.",
  },
  "ds-sq-cp-cost": {
    approach: ["Picture how a Python list is stored: items side by side in memory.", "When the first item is removed, what has to happen to all the others?"],
  },

  /* ---------------- Binary search trees ---------------- */
  "ds-bst-order-inorder": {
    approach: ["You can draw the tree — or use a shortcut: what order does in-order traversal always give for a BST?"],
  },
  "ds-bst-mcq-height": {
    approach: ["Insert the values one at a time. Where does each new value go relative to the previous one?", "Draw the shape that results, then count the edges on the longest path from the root."],
    traps: ["Counting nodes instead of edges."],
  },
  "ds-bst-code-insert": {
    approach: ["Base case: inserting into an empty tree (`root is None`) — what's the new tree?", "Otherwise compare `value` with `root.value` to choose a side.", "Insert into that side's subtree recursively, and **store the result back** on `root.left` or `root.right`.", "Duplicates: if it's equal, do nothing.", "Every path returns `root` (or the new node)."],
    traps: ["Calling `insert(root.left, value)` without assigning the result back, so the new node is lost.", "Forgetting to return `root` at the end — the caller then gets `None`.", "Creating a new node when the value already exists."],
    afterwards: "The \"assign the recursive result back\" pattern also handles deletion and balancing, where a subtree's root can change.",
  },
  "ds-bst-cp-contains": {
    approach: ["Start at the root. If it's `None`, the value isn't there.", "If the current value matches, you've found it.", "Otherwise the BST rule tells you which **one** side could possibly hold x — go only that way.", "You can write this as recursion or as a `while` loop that moves a `node` variable down."],
    traps: ["Searching both subtrees: correct, but O(n) instead of O(height), which the exercise rules out.", "Getting the direction backwards (smaller values are on the left)."],
    afterwards: "This is binary search on a tree. It's O(log n) only when the tree is balanced.",
  },
  "ds-bst-cp-why": {
    approach: ["The cost of a search is the number of levels it walks down.", "Ask what shape the tree takes in the worst case, for example if values arrive already sorted."],
  },

  /* ---------------- Big-O ---------------- */
  "alg-bo-mcq-poly": {
    approach: ["As n gets very large, which term of the formula dominates?", "Drop constants and the smaller terms. \"Tightest\" means the smallest bound that's still true."],
  },
  "alg-bo-fill-double": {
    approach: ["Replace n with 2n in n² and simplify.", "That tells you by what factor the time grows. Apply it to 2 seconds."],
    traps: ["Doubling the time as if it were linear."],
  },
  "alg-bo-match": {
    approach: ["For each pattern ask: if n doubles, what happens to the number of steps? Nothing, doubles, quadruples, or goes up by one?"],
  },
  "alg-bo-cp-triangle": {
    approach: ["Count how many times the inner line runs when i = 0, 1, 2, … n − 1.", "Add them up — it's a well-known sum — and keep the dominant term."],
    traps: ["Deciding it must be faster than n² because the inner loop gets shorter. It is about half of n², and constants are dropped."],
  },
  "alg-bo-cp-sequential": {
    approach: ["Steps that run one after the other add up.", "Add the two costs, then keep only the term that dominates."],
    traps: ["Multiplying the costs, which is the rule for *nested* work, not sequential."],
  },

  /* ---------------- Binary search ---------------- */
  "alg-bs-mcq-precondition": {
    approach: ["An algorithm is correct only if it works for **every** valid input, not just the one shown.", "Try searching the same unsorted array for a different value, such as 4, and follow the halving."],
  },
  "alg-bs-mcq-count": {
    approach: ["Each comparison halves the remaining range. How many halvings take 1024 down to 1?", "Then remember that you still have to compare against that last element."],
    traps: ["Stopping at log₂ 1024 and forgetting the final comparison."],
  },
  "alg-bs-code": {
    approach: ["Keep two indices, `lo` and `hi`, for the part of the list where the target could still be. Start with the whole list.", "While that range isn't empty: look at the middle element.", "If it's the target, return its index. If it's too small, the target can only be to its right — move `lo`. If it's too big, move `hi`.", "If the range becomes empty, the target isn't there: return −1."],
    traps: ["`while lo < hi` with an inclusive `hi` misses the last remaining element.", "Setting `lo = mid` (instead of `mid + 1`) can loop forever.", "Using `in` or `.index`, which the exercise forbids and which are O(n).", "Forgetting the empty list: `hi` starts at −1 and the loop shouldn't run at all."],
    afterwards: "The final test uses a million elements: binary search needs about 20 comparisons where a linear scan needs up to a million.",
  },
  "alg-bs-cp-lower": {
    approach: ["The answer can be any index from 0 to `len(a)`, so search a **half-open** range: `lo = 0`, `hi = len(a)`.", "Look at the middle. If `a[mid] < x`, the answer is definitely to the right of mid.", "Otherwise mid *might* be the answer, so keep it in the range — don't skip past it.", "When `lo` and `hi` meet, that's the answer."],
    traps: ["Returning as soon as you find an element equal to x — with duplicates it may not be the *first* one.", "Using `hi = mid - 1` in the \"otherwise\" case, which can throw away the answer.", "Using `<=` in the loop condition with a half-open range, which can loop forever."],
    afterwards: "This is Python's `bisect.bisect_left`. Once you have it, \"is x present?\", \"how many copies of x?\" and \"insert x in order\" are all one-liners.",
  },

  /* ---------------- Sorting ---------------- */
  "alg-sort-mcq-trace": {
    approach: ["Insertion sort takes the next element and slides it left into the already-sorted part.", "Do pass 1 (the second element), then pass 2 (the third element), writing the list after each."],
    traps: ["Doing too many passes — the question asks after the **second** pass."],
  },
  "alg-sort-code-merge": {
    approach: ["Keep one position in each list, both starting at 0, and an empty result list.", "While both lists still have items: compare the two current items, append the smaller one, and move on in that list only.", "When one list runs out, everything left in the other one is already sorted — add it all.", "Return the result."],
    traps: ["Stopping when the first list runs out and forgetting what's left of the other.", "Calling `sorted` or `sort`, which the exercise forbids.", "Using `<` instead of `<=`: still sorted, but ties come from the right list first, which makes merge sort unstable."],
    afterwards: "Merge sort is just: split in half, sort each half recursively, then run this merge.",
  },
  "alg-sort-cp-insertion": {
    approach: ["Copy the input first so the original stays unchanged.", "Go through positions 1 to the end. Take the item there and call it the key.", "Shift every bigger item in the sorted part one place right, until you find where the key belongs.", "Put the key in the gap. Return the copy."],
    traps: ["Sorting `a` itself — a hidden test checks it's unchanged.", "Letting the inner index go below 0.", "Overwriting the key before saving it."],
    afterwards: "On nearly-sorted input the inner loop barely runs, which is why insertion sort is used inside fast real-world sorts for small or nearly-sorted pieces.",
  },
  "alg-sort-cp-choice": {
    approach: ["Think about how much work each algorithm does on this particular input, not just in the worst case.", "For insertion sort: how far does each element move if the list is almost in order?"],
  },

  /* ---------------- Logic gates ---------------- */
  "dl-g-fill-xor": {
    approach: ["XOR means \"exclusive or\": one or the other, **but not both**.", "Go through each row and ask: is exactly one input 1?"],
  },
  "dl-g-mcq-demorgan": {
    approach: ["De Morgan: to push a NOT through brackets, negate each part **and** swap AND with OR.", "Check your choice with a truth table if unsure."],
  },
  "dl-g-match": {
    approach: ["Write the four-row truth table for each gate and read off which rows give 1."],
  },
  "dl-g-circuit-xor": {
    approach: ["Read the formula as two terms joined by OR: \"A and not B\" or \"not A and B\".", "Build each term: you'll need a NOT for one input feeding an AND with the other.", "Join the two AND outputs with an OR and wire it to the output.", "Check every row of the truth table against the target."],
    traps: ["Wiring both ANDs to the same NOT.", "Leaving an input of a gate unconnected."],
    afterwards: "XOR is the sum bit of a half adder: adding two bits needs exactly this circuit plus an AND for the carry.",
  },
  "dl-g-cp-majority": {
    approach: ["List the rows where at least two inputs are 1.", "Notice the output is 1 whenever **some pair** of inputs are both 1. How many pairs can you make from A, B and C?", "Build an AND for each pair, then OR them together."],
    traps: ["Writing one AND term per row (sum of products) — it works, but is much bigger than needed."],
    afterwards: "AB + AC + BC is the carry-out of a full adder: when adding three bits, you carry exactly when at least two are 1.",
  },
  "dl-g-cp-nand": {
    approach: ["Write NAND's truth table, then look at only the rows where both inputs are equal. What does it do to that value?"],
  },

  /* ---------------- Propositional logic ---------------- */
  "dm-pl-mcq-impl": {
    approach: ["First find the truth values of p and q for n = 6.", "Then use the truth table for →. Which row are you in?"],
    traps: ["Thinking an implication with a false hypothesis is false or undefined."],
  },
  "dm-pl-fill-contra": {
    approach: ["The contrapositive swaps the two parts **and** negates both."],
    traps: ["Swapping without negating (the converse) or negating without swapping (the inverse)."],
  },
  "dm-pl-multi-taut": {
    approach: ["A tautology is true in **every** row. For each formula, look for one row that makes it false — if you find one, it's not a tautology.", "With one or two variables there are at most four rows to try."],
  },
  "dm-pl-cp-equiv": {
    approach: ["Write the truth table for p → q.", "Compare it with each option's column. Equivalent means identical in every row."],
  },
  "dm-pl-cp-negation": {
    approach: ["Write the statement as \"A and B\".", "Use De Morgan to negate it: negate each part and swap and/or."],
  },

  /* ---------------- Probability ---------------- */
  "ps-p-mcq-dice": {
    approach: ["Count all ordered outcomes for two dice.", "List the pairs that add up to 7 — order matters: (1,6) and (6,1) are different.", "Probability = favourable ÷ total."],
  },
  "ps-p-fill-union": {
    approach: ["Adding P(A) and P(B) counts the overlap twice. The addition rule takes it off once."],
  },
  "ps-p-code-bayes": {
    approach: ["Name the pieces: the prior P(H), the sensitivity P(E | H) and the false positive rate P(E | not H).", "Work out P(E), the chance of any positive at all, by adding the two ways to get one: true positives and false positives.", "The posterior is the true-positive part divided by that total.", "Return it — the tests round for you."],
    traps: ["Forgetting the false positives in the denominator.", "Using `prior` where you need `1 - prior` for the \"not H\" case.", "Returning the sensitivity: P(E | H) isn't P(H | E)."],
    afterwards: "The first test shows the base-rate effect: a 99%-sensitive test for a 1-in-100 condition is right only about 1 time in 6 when it says positive.",
  },
  "ps-p-cp-estimate": {
    approach: ["You only care about rows where `b` is true — filter to those first.", "If there are none, return `None` as the exercise says.", "Among those rows, count how many also have `a` true, and divide by how many rows you kept."],
    traps: ["Dividing by the total number of rows instead of the rows where b is true.", "Dividing by zero when no row has b true."],
    afterwards: "This is conditional probability as \"zoom in on B, then measure A inside it\" — the same thing P(A ∩ B) / P(B) says with formulas.",
  },
  "ps-p-cp-indep": {
    approach: ["Independence has a precise test: does P(A ∩ B) equal P(A) × P(B)?", "Multiply and compare."],
    traps: ["Confusing \"independent\" with \"don't overlap\"."],
  },

  /* ---------------- Linear regression ---------------- */
  "ml-lr-code-mse": {
    approach: ["For each pair (x, y): predict ŷ = w·x + b, then take the error ŷ − y.", "Square each error.", "Average them: add them all up and divide by how many there are.", "`zip(xs, ys)` lets you walk through both lists together."],
    traps: ["Dividing by the wrong count or forgetting to divide at all.", "Squaring the sum of errors instead of summing the squared errors."],
    afterwards: "Squaring makes every error positive and punishes big misses much more than small ones.",
  },
  "ml-lr-mcq-lr": {
    approach: ["Picture gradient descent as steps downhill. What happens if each step is far too big?"],
  },
  "ml-lr-cp-step": {
    approach: ["Compute every error eᵢ = w·xᵢ + b − yᵢ first.", "The gradient for w is the average of 2·eᵢ·xᵢ; for b it's the average of 2·eᵢ.", "Step **against** the gradient: subtract learning rate × gradient from each parameter.", "Return both new values as a tuple, computed from the **old** w and b."],
    traps: ["Updating w first and then using the new w to work out b's gradient.", "Adding the gradient instead of subtracting it, which climbs uphill.", "Forgetting the factor of 2 or the division by n."],
    afterwards: "Run this step in a loop and the loss goes down step by step. That loop is the training process of almost every neural network, at a much bigger scale.",
  },

  /* ---------------- Security ---------------- */
  "sec-p-match-cia": {
    approach: ["For each incident ask: was information **seen** by the wrong people, **changed** without permission, or made **unusable**?"],
  },
  "sec-p-code-sha": {
    approach: ["Python's `hashlib` module provides SHA-256.", "Hash functions take bytes, not text, so encode the string as UTF-8 first.", "Ask for the hexadecimal form of the digest and return it."],
    traps: ["Passing a `str` directly: `TypeError: Strings must be encoded before hashing`.", "Returning `.digest()` (raw bytes) instead of `.hexdigest()` (64 hex characters)."],
    afterwards: "Change one letter of the input and about half the output bits flip — that's the avalanche effect that makes hashes useful as fingerprints.",
  },
  "sec-p-cp-verify": {
    approach: ["Recompute what the system would have stored for this password: hash the salt followed by the password, the same way as before.", "Compare your result with `stored_hex` using `hmac.compare_digest`.", "Return the result of that comparison."],
    traps: ["Putting the password before the salt — the order must match how the hash was stored.", "Comparing with `==`; the exercise asks for constant-time comparison.", "Forgetting to encode before hashing."],
    afterwards: "Real systems use a deliberately slow hash such as bcrypt or Argon2 instead of a single SHA-256, so each guess costs an attacker real time.",
  },
  "sec-p-cp-salt": {
    approach: ["Think about two users who chose the same password. Without salt, what do their stored hashes look like?", "Then think about an attacker with a big precomputed list of hashes."],
  },

  /* ---------------- Testing ---------------- */
  "se-t-multi-boundary": {
    approach: ["Find the edges of the valid range.", "For each edge, the interesting values are the last valid one and the first invalid one."],
  },
  "se-t-code-leap": {
    approach: ["Read the rule carefully: it has three parts — divisible by 4, *except* by 100, *unless* by 400.", "Try the existing function on 1900 and 2000 in your head. Which one does it get wrong?", "Rewrite the condition so it follows all three parts. Brackets help you see which parts group together."],
    traps: ["Handling the 100 rule but not the 400 rule, so 2000 comes out wrong.", "Using `==` in JavaScript where `===` is safer."],
    afterwards: "The original passed its tests because none of them used a century year. Tests should come from the rules in the specification, not from the code.",
  },
  "se-t-cp-clamp": {
    approach: ["There are three cases: below the range, above it, or inside it.", "Decide what to return in each case. Values exactly equal to `lo` or `hi` are inside."],
    traps: ["Returning the wrong bound, e.g. `lo` when x is too big.", "Mixing up `Math.min` and `Math.max` if you use them: the inner one enforces one bound, the outer one the other."],
    afterwards: "The hidden tests check exactly the boundaries: x equal to lo and x equal to hi.",
  },
  "se-t-cp-regression": {
    approach: ["Ask: what stops this exact bug coming back next month after someone changes the code?"],
  },
  ...foundationWalkthroughs2,
  ...dsaWalkthroughs2,
  ...systemsWalkthroughs,
  ...securitySeWalkthroughs,
  ...dataAiWalkthroughs,
  ...ceWalkthroughs,
  ...ceWalkthroughs2,
  ...ceWalkthroughs3,
  ...ceWalkthroughs4,
  ...ceWalkthroughs5,
  ...ceWalkthroughs6,
  ...ceWalkthroughs7,
  ...ceWalkthroughs8,
  ...moreSecWalkthroughs,
  ...moreDataWalkthroughs,
  ...moreAiWalkthroughs,
  ...moreSeWalkthroughs,
};
