"use client";
import { useState, useSyncExternalStore } from "react";
import { Card, cx } from "@/components/ui";
import { catName } from "@/components/companion/cats";
import type { CatId } from "@/lib/state-types";
import { companionBus } from "@/lib/events";
import { torontoDate } from "@/lib/birthday";
import { useAppState } from "@/lib/store";

/** One small computing fact a day, 1–24 December, each told by one of the cats. */
export const ADVENT: { cat: CatId; text: string }[] = [
  { cat: "black", text: "The first computer “bug” was a real moth, taped into the Harvard Mark II logbook in 1947. I would have caught it sooner." },
  { cat: "orange", text: "Eight bits make a byte. Four bits make a nibble. I am told neither is edible." },
  { cat: "white", text: "In two’s complement, −1 is every bit set: 11111111 in eight bits. It looks like a lot, but it’s minus one!" },
  { cat: "black", text: "A NAND gate on its own can build every other logic gate. Quietly, it does everything." },
  { cat: "white", text: "The Apollo Guidance Computer flew to the Moon with about 4 KB of working memory. Your phone has over a million times that!" },
  { cat: "orange", text: "Python is named after Monty Python, not the snake. Disappointing. I wanted a snake." },
  { cat: "black", text: "Ada Lovelace published what’s seen as the first algorithm for a machine in 1843, for computing Bernoulli numbers." },
  { cat: "white", text: "The first webcam watched a coffee pot at Cambridge, so people knew when it was full. Very important research." },
  { cat: "orange", text: "COCOA isn’t valid hexadecimal, because of the O. C0C0A is. It’s 789,514 in decimal. Still no actual cocoa." },
  { cat: "black", text: "Grace Hopper built one of the first compilers, A-0, in 1952. She also kept a nanosecond of wire on her desk." },
  { cat: "white", text: "That wire was about 30 cm long: as far as light travels in one nanosecond!" },
  { cat: "orange", text: "A 3 GHz processor ticks three billion times a second. I tick about twice a day, around mealtimes." },
  { cat: "black", text: "Binary search finds one item among a million sorted ones in at most 20 guesses. Halve, and halve again." },
  { cat: "white", text: "UTF-8 was sketched on a diner placemat in 1992 by Ken Thompson and Rob Pike. Now it carries almost every web page!" },
  { cat: "orange", text: "Ray Tomlinson sent the first email between two computers in 1971, and picked the @ sign. Nobody asked me." },
  { cat: "black", text: "Unix counts time in seconds from 1 January 1970. Signed 32-bit counters run out in January 2038. Plan accordingly." },
  { cat: "white", text: "A QR code can still be read with up to 30% of it damaged, thanks to error correction. Like a snowman missing a button!" },
  { cat: "orange", text: "Ethernet was invented at Xerox PARC in 1973. Its first cable was thick and yellow, like a very long noodle." },
  { cat: "black", text: "In networking, a packet’s time-to-live stops it wandering forever. I could use one for Marmalade." },
  { cat: "white", text: "Moore’s law: transistor counts on chips roughly doubled every two years, for decades. That’s a lot of tiny switches!" },
  { cat: "orange", text: "A cache keeps the things you use most close at hand. My cache is the treat drawer." },
  { cat: "black", text: "To understand recursion, see today’s door." },
  { cat: "white", text: "Git’s first version was usable within days in 2005. It’s been tracking everyone’s little mistakes ever since!" },
  { cat: "orange", text: "Why do programmers mix up Halloween and Christmas? Because Oct 31 = Dec 25. Octal 31 is decimal 25. Merry Christmas!" },
];

const KEY = "pawprint.advent";
const EVENT = "pawprint-advent";

function readOpened(): string {
  try { return localStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; }
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
}

/** Doors that can be opened today: up to the date in December, all of them from Christmas to 6 January. */
export function adventDoorsOpen(now = new Date(), preview = false): number {
  const d = torontoDate(now);
  if (d.month === 11) return Math.min(d.day, 24);
  if (d.month === 0 && d.day <= 6) return 24;
  return preview ? 24 : 0;
}

export function AdventCalendar() {
  const s = useAppState();
  const raw = useSyncExternalStore(subscribe, readOpened, () => "[]");
  const opened = new Set<number>(JSON.parse(raw) as number[]);
  // Rendered only while the festive look is on, so out of season this is the preview: every door.
  const available = adventDoorsOpen(new Date(), true);
  const [shown, setShown] = useState<number | null>(null);
  if (!available) return null;

  const open = (day: number) => {
    if (day > available) return;
    if (!opened.has(day)) {
      try { localStorage.setItem(KEY, JSON.stringify([...opened, day])); } catch { /* storage full or blocked */ }
      window.dispatchEvent(new Event(EVENT));
      companionBus.emit("celebrate");
    }
    setShown(day);
  };
  const fact = shown ? ADVENT[shown - 1] : null;
  const left = Array.from({ length: available }, (_, i) => i + 1).filter((d) => !opened.has(d)).length;

  return (
    <Card className="advent">
      <h2 className="h-sub">Advent calendar</h2>
      <p className="mt-0.5 text-xs text-subtle">{left ? `${left} door${left === 1 ? "" : "s"} to open` : available < 24 ? "All caught up. A new door opens tomorrow." : "Every door is open. Merry Christmas!"}</p>
      <ol className="mt-3 grid grid-cols-6 gap-1.5" aria-label="Doors">
        {ADVENT.map((_, i) => {
          const day = i + 1;
          const locked = day > available;
          const isOpen = opened.has(day);
          return (
            <li key={day}>
              <button type="button" disabled={locked} onClick={() => open(day)}
                aria-label={locked ? `Door ${day}, opens on ${day} December` : `Door ${day}${isOpen ? ", opened" : ""}`}
                aria-pressed={shown === day}
                className={cx("advent-door", isOpen && "is-open", !isOpen && !locked && "is-ready", day === available && available < 24 && "is-today", shown === day && "is-shown")}>
                <span className="advent-face" aria-hidden>{day}</span>
                <span className="advent-back" aria-hidden>{isOpen ? "★" : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {fact && (
        <figure key={shown} className="advent-fact mt-3 rounded-xl bg-surface-2 p-3" aria-live="polite">
          <blockquote className="text-sm">{fact.text}</blockquote>
          <figcaption className="mt-1.5 text-xs text-subtle">Door {shown}, from {catName(fact.cat, s.companion.names)}</figcaption>
        </figure>
      )}
    </Card>
  );
}
