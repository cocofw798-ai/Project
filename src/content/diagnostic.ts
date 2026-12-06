/** Short, optional starting-point diagnostic. It informs recommendations; it is not a grade. */
export const DIAGNOSTIC = [
  { id: "d-prog", area: "programming", prompt: "After `x = 3` then `x = x + 2`, what is x?", options: ["3", "5", "x + 2", "An error"], answer: 1 },
  { id: "d-loop", area: "programming", prompt: "How many numbers does `range(0, 10, 2)` produce?", options: ["4", "5", "6", "10"], answer: 1 },
  { id: "d-ds", area: "data-structures", prompt: "Which structure removes the most recently added item first?", options: ["Queue", "Stack", "Heap", "Hash table"], answer: 1 },
  { id: "d-alg", area: "algorithms", prompt: "Roughly how many steps does binary search need for 1,000,000 sorted items?", options: ["About 20", "About 1,000", "About 500,000", "About 1,000,000"], answer: 0 },
  { id: "d-logic", area: "logic", prompt: "A AND (NOT A) is always…", options: ["1", "0", "A", "Depends on A"], answer: 1 },
  { id: "d-prob", area: "maths", prompt: "A fair coin is flipped twice. P(two heads) = ?", options: ["1/2", "1/3", "1/4", "1/8"], answer: 2 },
] as const;

/** Map diagnostic areas to subjects a correct answer suggests you are already comfortable with. */
export const DIAGNOSTIC_AREA_SUBJECT: Record<string, string> = {
  programming: "prog-fund", "data-structures": "data-structures", algorithms: "algorithms", logic: "digital-logic", maths: "probability-statistics",
};
