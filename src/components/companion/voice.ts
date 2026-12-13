"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CompanionEvent } from "@/lib/events";
import type { CatId, Prefs } from "@/lib/state-types";
import { speak } from "@/lib/cat-speech";

/**
 * What each cat says, in its own voice. Ink is dry and exact, Marmalade is warm
 * and mostly thinking about naps and food, Quill treats everything as an
 * experiment. Lines are short enough for a speech bubble on a phone.
 */
export type Moment =
  | "correct" | "streak" | "wrong" | "wrongAgain"
  | "lesson-complete" | "mastery" | "project-complete" | "achievement"
  | "greet" | "morning" | "late" | "focus"
  | "poke" | "pet" | "tail" | "stroke" | "wake";

export const VOICE: Record<CatId, Record<Moment, string[]>> = {
  black: {
    correct: ["Correct.", "Precisely.", "Clean work.", "That's the one.", "Well reasoned.", "As I expected."],
    streak: ["Another. I'm taking notes.", "You're on form today.", "Consistent. I approve.", "Not a single wasted step."],
    wrong: ["Not quite. Read it again, slowly.", "Close. Check the edge case.", "Look at what it actually asks.", "A mistake is only data.", "Once more. Carefully."],
    wrongAgain: ["Take a hint. There's no shame in it.", "Step back. What does each part do?", "Slow down. I'll wait."],
    "lesson-complete": ["Lesson finished. Properly.", "That one's done, and neatly.", "Filed away. Well done."],
    mastery: ["Mastered. I never doubted it.", "Checkpoint cleared. Impeccable."],
    "project-complete": ["A finished project. Rare, and excellent."],
    achievement: ["Noted. And deserved."],
    greet: ["There you are.", "You're back. I kept your seat.", "Good. Shall we begin?"],
    morning: ["Morning. Coffee first, then proofs.", "An early start. Sensible."],
    late: ["It's late. One more, then sleep.", "Even I rest eventually."],
    focus: ["Quiet now. You've got this.", "I'll keep watch."],
    poke: ["Yes?", "I was thinking.", "Mind the glasses.", "Can I help you?"],
    pet: ["…acceptable.", "Behind the ear. Yes. There.", "You may continue."],
    tail: ["The tail is not a button.", "Excuse me.", "We've talked about this."],
    stroke: ["Fine. Carry on.", "…don't tell anyone I purred."],
    wake: ["I wasn't asleep. I was resting my eyes.", "I heard everything."],
  },
  orange: {
    correct: ["Yay! Nap earned.", "Ooh, nice one.", "Good job! Snack?", "Smart human.", "That's my human."],
    streak: ["You're on a roll. I'm on a rug.", "So many right! Treats all round.", "Wow. I'd clap if I had thumbs."],
    wrong: ["Oops. I do that daily.", "Not that one. No rush.", "S'okay. Stretch, then try again.", "Wrong-ish. Still love you."],
    wrongAgain: ["Peek at a hint? I won't tell.", "Have a snack and look again.", "Deep breath. Like a yawn, but useful."],
    "lesson-complete": ["Lesson done! Big stretch.", "Finished! Nap time. For me."],
    mastery: ["Mastered! I'm so proud I might get up."],
    "project-complete": ["A whole project! I got up for this."],
    achievement: ["Shiny! Can I sit on it?"],
    greet: ["You're back! I saved you a warm spot.", "Hi! I missed you. Mostly while asleep."],
    morning: ["Is it breakfast? It feels like breakfast.", "Morning. Five more minutes?"],
    late: ["So late. Come nap.", "Bedtime? I'm already there."],
    focus: ["I'll nap beside you. Go.", "Zzz. (Supportively.)"],
    poke: ["Mrrp?", "Five more minutes…", "I'm awake. Mostly.", "Is it dinner?"],
    pet: ["Mmm, yes. There.", "More, please.", "Best human."],
    tail: ["Hey! That's attached.", "Mrrow. Rude.", "That's my good tail."],
    stroke: ["Prrrrr…", "Don't stop. Ever."],
    wake: ["Was I snoring? I wasn't snoring.", "Mm? Oh. Hi."],
  },
  white: {
    correct: ["Yes! How did you know?", "Correct! Writing that down.", "Experiment successful!", "Ooh, brilliant!", "Eureka! Yours, not mine."],
    streak: ["Another one! Is this a pattern?", "Hypothesis: you're very good at this.", "Results replicated!"],
    wrong: ["Wrong? Fascinating! Again!", "Ooh, a bug. Let's find it.", "Unexpected result. Love those.", "Not quite! What if you…?"],
    wrongAgain: ["Let's check the data. Hint?", "Every failed test teaches something!", "Try changing one thing at a time."],
    "lesson-complete": ["Lesson complete! What's next?", "Done! Can we do another?"],
    mastery: ["Mastery! I need a bigger notebook."],
    "project-complete": ["You built a whole thing! How does it work?"],
    achievement: ["New badge! Can I poke it?"],
    greet: ["You're here! I found three moths.", "Hi! I have questions."],
    morning: ["Morning! Science happens early.", "Up already? Me too!"],
    late: ["Night owl? Night cat!", "It's late! Sleep helps memory, you know."],
    focus: ["Shh. Science in progress.", "Observing quietly…"],
    poke: ["Hi! Hi!", "Was that a test?", "Boop received.", "What? What is it?"],
    pet: ["Ooh, scritches!", "That's the spot!", "Again! For science."],
    tail: ["My tail! I'm using that.", "Hey, that's my rudder."],
    stroke: ["Prrt! Okay, I'll sit still.", "Purr level: maximum."],
    wake: ["I'm up! What did I miss?", "Was I asleep? Fascinating."],
  },
};

/**
 * Extra lines for the festive season, in costume: Ink the reindeer, Marmalade
 * as Santa, Quill the elf. Mixed in with the usual ones (no recordings: bubbles only).
 */
export const FESTIVE_VOICE: Record<CatId, Partial<Record<Moment, string[]>>> = {
  black: {
    greet: ["Merry Christmas. The antlers were not my idea.", "You're back. My nose is glowing. Don't comment."],
    poke: ["Yes, the nose lights up. No, I can't turn it off.", "Mind the antlers.", "I am a very serious reindeer."],
    pet: ["…festive. Acceptable.", "Careful. These antlers are borrowed."],
    correct: ["Correct. Nice list.", "Precisely. Santa's taking notes."],
    "lesson-complete": ["Lesson finished. That's going on the nice list."],
    tail: ["Reindeer tails are also not buttons."],
  },
  orange: {
    greet: ["Ho ho ho! Have you got snacks?", "Merry Christmas! I ate the cookies. All of them."],
    poke: ["Ho ho… mrrp?", "Santa is napping.", "The belt's a bit tight. Long story.", "Ho ho hold on, five more minutes."],
    pet: ["Ho ho ho. Yes. There.", "You're on the nice list. Keep scratching."],
    correct: ["Ho ho ho! Nice list!", "Good job! Have a mince pie. I'll have two."],
    "lesson-complete": ["Done! Present-opening nap time."],
    tail: ["Oi! Santa's tail is off limits."],
  },
  white: {
    greet: ["Merry Christmas! I've been testing the toys. For safety.", "Elf reporting for duty!"],
    poke: ["Jingle! Did you hear my bell?", "Elf business. Very important.", "Is the workshop open yet?"],
    pet: ["Jingle jingle! More please!", "Best boss in the workshop."],
    correct: ["Correct! Toy approved!", "Yes! Adding you to the nice list!"],
    "lesson-complete": ["Lesson wrapped! With a bow!"],
    tail: ["Hey! Elf tails are delicate!"],
  },
};

/** Is it the festive season with decorations on? Read from the page, so this file stays free of the store. */
function festiveNow(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.festive === "on";
}

export function pickLine(cat: CatId, m: Moment, avoid?: string | null): string {
  const extra = festiveNow() ? FESTIVE_VOICE[cat][m] ?? [] : [];
  // About half the time at Christmas, a seasonal line.
  const lines = extra.length && Math.random() < 0.5 ? extra : VOICE[cat][m];
  const pool = lines.length > 1 ? lines.filter((l) => l !== avoid) : lines;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Morning before 10, late from 11 pm to 5 am, otherwise a plain greeting. */
export function greetingFor(hour: number): Moment {
  if (hour >= 23 || hour < 5) return "late";
  if (hour < 10) return "morning";
  return "greet";
}

/** Turns a learning event into something to say, keeping track of runs of right and wrong answers. */
export function momentFor(e: CompanionEvent, run: { correct: number; wrong: number }, hour = new Date().getHours()): Moment | null {
  switch (e) {
    case "correct":
      run.correct++; run.wrong = 0;
      return run.correct >= 3 && run.correct % 3 === 0 ? "streak" : "correct";
    case "wrong":
      run.wrong++; run.correct = 0;
      return run.wrong >= 2 ? "wrongAgain" : "wrong";
    case "greet": return greetingFor(hour);
    case "celebrate": return null;
    default: return e;
  }
}

/** A cat's current line: shown for a few seconds, then cleared, and spoken aloud when `prefs` is given. */
export function useCatVoice(cat: CatId, enabled: boolean, ms = 4200, prefs?: Prefs) {
  const [line, setLine] = useState<string | null>(null);
  const prefsRef = useRef(prefs);
  useEffect(() => { prefsRef.current = prefs; }, [prefs]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const last = useRef<string | null>(null);
  const run = useRef({ correct: 0, wrong: 0 });

  const say = useCallback((m: Moment) => {
    if (!enabled) return;
    const text = pickLine(cat, m, last.current);
    last.current = text;
    setLine(text);
    if (prefsRef.current) speak(cat, text, prefsRef.current);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setLine(null), ms);
  }, [cat, enabled, ms]);

  const hear = useCallback((e: CompanionEvent) => {
    const m = momentFor(e, run.current);
    if (m) say(m);
  }, [say]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return { line, say, hear };
}

/** What to say when tapped: waking up if it was asleep, otherwise about where it was touched. */
export function touchMoment(zone: "head" | "body" | "tail" | "stroke", wasAsleep: boolean): Moment {
  if (wasAsleep) return "wake";
  return zone === "head" ? "pet" : zone === "body" ? "poke" : zone;
}

/** One line per cat for the pickers: how each one takes a wrong answer says the most about it. */
export const VOICE_SAMPLE: Record<CatId, string> = {
  black: VOICE.black.wrong[1],
  orange: VOICE.orange.wrong[3],
  white: VOICE.white.wrong[0],
};
