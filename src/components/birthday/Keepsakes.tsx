"use client";
import { useState, useSyncExternalStore } from "react";
import { CatSvg, DEFAULT_VIEW } from "@/components/companion/CatSvg";
import { CAT_BY_ID, catName } from "@/components/companion/cats";
import { useAnimationAllowed } from "@/components/companion/Companion";
import { cx } from "@/components/ui";
import { redeemCoupon } from "@/lib/actions";
import { reasonOfTheDay, subscribeClock } from "@/lib/birthday";
import { birthdayBus, toast } from "@/lib/events";
import { playSound } from "@/lib/sound";
import { useAppState } from "@/lib/store";

/**
 * "Why I love you": a note she can open any time from her birthday on. The lines
 * come from the sealed letter, so they exist only on her device.
 */
export function ReasonsNote({ reasons, onClose }: { reasons: string[]; onClose: () => void }) {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const animate = useAnimationAllowed();
  const [pick, setPick] = useState<number | null>(null);
  // The last two lines are the ending, not reasons to pick from.
  const body = reasons.slice(0, -2);
  const ending = reasons.slice(-2);
  const another = () => {
    let i = Math.floor(Math.random() * body.length);
    if (i === pick && body.length > 1) i = (i + 1) % body.length;
    setPick(i);
    playSound("chirp", s.prefs);
  };
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col items-center px-4 pb-12 pt-14">
      <article className="birthday-letter relative w-full rounded-2xl px-6 pb-8 pt-9 sm:px-10">
        <h1 className="birthday-letter-title">Why I love you</h1>
        <ul className="mt-5 space-y-2">
          {body.map((r, i) => (
            <li key={i} className={cx("reasons-line flex gap-2.5", animate && "is-animated")} style={animate ? { animationDelay: `${Math.min(i * 70, 2400) + 600}ms` } : undefined}>
              <span aria-hidden className="reasons-heart">♥</span><span>{r}</span>
            </li>
          ))}
        </ul>
        <div className={cx("reasons-line mt-7 space-y-1", animate && "is-animated")} style={animate ? { animationDelay: `${Math.min(body.length * 70, 2400) + 1000}ms` } : undefined}>
          {ending.map((r, i) => <p key={i} className={i === ending.length - 1 ? "birthday-letter-closing" : "text-lg font-semibold"}>{r}</p>)}
        </div>
      </article>
      <div className="mt-8 flex flex-col items-center">
        {pick !== null && <p className="reasons-bubble mb-3 max-w-xs rounded-2xl px-4 py-2.5 text-center text-sm" aria-live="polite" key={pick}>{body[pick]}</p>}
        <CatSvg cat={cat} view={{ ...DEFAULT_VIEW, ears: "forward", tail: "up", pupils: "round", turn: 0, mouth: pick !== null ? "open" : "normal" }} size={96} label={name} extras={{ hat: true }} />
        <button type="button" onClick={another} className="mt-3 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium hover:border-border-strong">
          {pick === null ? `${name}, pick one for me` : "Another one"}
        </button>
        <button type="button" onClick={onClose} className="mt-2 rounded-lg px-4 py-2 text-sm text-muted hover:text-fg">Close</button>
      </div>
    </div>
  );
}

const CHOICES = [
  { id: "Movie night", emoji: "🎬" },
  { id: "Game night", emoji: "🎮" },
  { id: "Video call", emoji: "📞" },
];

/**
 * A coupon that never runs out: she picks what tonight is, then sends it.
 * Every use is remembered on her device, so she can see how often she's used it.
 */
export function Coupon({ onClose }: { onClose: () => void }) {
  const s = useAppState();
  const uses = s.birthday.couponUses ?? [];
  const [choice, setChoice] = useState<string>("Movie night");
  const [other, setOther] = useState("");
  const [used, setUsed] = useState<{ choice: string; at: Date } | null>(null);
  const picked = choice === "other" ? other.trim() : choice;
  const emoji = CHOICES.find((c) => c.id === (used?.choice ?? picked))?.emoji ?? "✨";

  const use = () => {
    if (!picked) return;
    redeemCoupon(picked);
    setUsed({ choice: picked, at: new Date() });
    playSound("success", s.prefs);
  };
  const message = used ? `🎟️ I'm using my "You pick tonight" coupon: ${used.choice.toLowerCase()} ${emoji}. It never expires, so you can't say no.` : "";
  const send = async () => {
    try {
      if (navigator.share) { await navigator.share({ text: message }); return; }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try { await navigator.clipboard.writeText(message); toast({ title: "Copied", body: "Paste it into your chat.", tone: "success" }); }
    catch { toast({ title: "Couldn't copy", body: "Take a screenshot of the coupon instead.", tone: "warn" }); }
  };

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col items-center justify-center px-5 py-16">
      <div className={cx("coupon relative w-full rounded-2xl px-6 py-7 text-center", used && "is-used")}>
        <p className="text-sm font-medium text-[#8a5a2b]">A coupon for you</p>
        <h1 className="coupon-title mt-1">You pick tonight</h1>
        <p className="mx-auto mt-2 max-w-xs text-[#5b4636]">Movie night, game night, or whatever you feel like. You choose, I&apos;m in.</p>
        <div className="coupon-rule my-5" aria-hidden />
        <p className="text-sm font-semibold text-[#5b4636]">Never expires</p>
        <p className="text-sm text-[#7a6352]">Use it as often as you like</p>
        {used && (
          <div className="coupon-stamp" role="status">
            <span className="block text-xs font-semibold">Tonight</span>
            <span className="block text-lg font-bold leading-tight">{used.choice} {emoji}</span>
          </div>
        )}
      </div>

      {used ? (
        <div className="mt-6 flex w-full flex-col items-center gap-2 text-center">
          <p className="text-muted">Sorted: {used.choice.toLowerCase()} it is. Send it so they know.</p>
          <button type="button" onClick={send} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-fg hover:brightness-110">Send it 💌</button>
          <button type="button" onClick={() => setUsed(null)} className="rounded-lg px-4 py-2 text-sm text-muted hover:text-fg">Pick something else</button>
        </div>
      ) : (
        <div className="mt-6 w-full">
          <p className="mb-2 text-center text-sm font-medium">What&apos;s it for tonight?</p>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="What's it for tonight?">
            {[...CHOICES, { id: "other", emoji: "✨" }].map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={choice === c.id} onClick={() => setChoice(c.id)}
                className={cx("rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors", choice === c.id ? "border-accent bg-accent-soft" : "border-border bg-surface hover:border-border-strong")}>
                <span aria-hidden className="mr-1.5">{c.emoji}</span>{c.id === "other" ? "Something else" : c.id}
              </button>
            ))}
          </div>
          {choice === "other" && (
            <input value={other} onChange={(e) => setOther(e.target.value)} maxLength={60} placeholder="Whatever you feel like" aria-label="What would you like to do?"
              className="mt-2 h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm" autoFocus />
          )}
          <button type="button" onClick={use} disabled={!picked} className="mt-4 w-full rounded-lg bg-accent px-5 py-3 text-sm font-medium text-accent-fg hover:brightness-110 disabled:opacity-50">Use my coupon</button>
          {uses.length > 0 && <p className="mt-3 text-center text-xs text-subtle">Used {uses.length} {uses.length === 1 ? "time" : "times"} so far. Still good, forever.</p>}
        </div>
      )}
      <button type="button" onClick={onClose} className="mt-6 text-sm text-subtle hover:text-fg">Close</button>
    </div>
  );
}

/**
 * Today's reason: from her birthday on, the cat brings one line of the note each day
 * (Toronto days), a different one tomorrow. Shown on the dashboard, on her device only.
 */
export function DailyReason({ reasons }: { reasons: string[] }) {
  const s = useAppState();
  const cat = CAT_BY_ID[s.companion.catId];
  const name = catName(cat.id, s.companion.names);
  const index = useSyncExternalStore(subscribeClock, () => reasonOfTheDay(reasons)?.index ?? -1, () => -1);
  if (index < 0) return null;
  return (
    <figure className="daily-reason relative mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl px-3 py-3 sm:px-4">
      <CatSvg cat={cat} view={{ ...DEFAULT_VIEW, ears: "forward", tail: "up", pupils: "round", turn: 0 }} size={56} label={name} />
      <div className="min-w-0">
        <figcaption className="text-xs text-[#7a5a48]">{name} brought you today&apos;s reason</figcaption>
        <blockquote className="mt-0.5 font-display text-lg leading-snug text-[#3b2b24]">{reasons[index]}</blockquote>
        <button type="button" onClick={() => birthdayBus.emit("reasons")} className="mt-1 text-xs text-[#8a4a3a] underline decoration-dotted underline-offset-2 hover:decoration-solid">Read all of them</button>
      </div>
    </figure>
  );
}
