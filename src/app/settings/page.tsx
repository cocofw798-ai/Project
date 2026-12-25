"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/config/brand";
import { DISCIPLINES } from "@/content";
import type { DisciplineId } from "@/content/types";
import { INTERFACE_LANGUAGES } from "@/i18n";
import { renameCat, selectCat, updateCompanionPrefs, updatePrefs, updateProfile, updateSound } from "@/lib/actions";
import { playSound, unlockAudio, type SoundKind } from "@/lib/sound";
import { speak } from "@/lib/cat-speech";
import { backupSecret } from "@/lib/letter-lock";
import { boardAccount } from "@/lib/board";
import { offlinePages, offlineSavedAt, saveForOffline, type OfflineProgress, type OfflineResult } from "@/lib/offline";
import { askToKeepData, lastBackupAt, markBackedUp, restoreBackup, storageSafety, type StorageSafety } from "@/lib/persist";
import type { CatId, Pace, PathType, Profile } from "@/lib/state-types";
import { clearAllData, getState, useAppState, useHydrated } from "@/lib/store";
import { THEMES, contrastRatio, getTheme, isHexColor } from "@/lib/theme";
import { CatPreview } from "@/components/companion/Companion";
import { useBirthday } from "@/components/birthday/useBirthday";
import { useSeason } from "@/components/festive/useFestive";
import { CAT_BY_ID, CATS, catName } from "@/components/companion/cats";
import { VOICE_SAMPLE } from "@/components/companion/voice";
import { Button, Card, PageHeader, ProgressBar, Toggle, cx, Segmented } from "@/components/ui";
import { InstallApp } from "@/components/shell/InstallApp";
import { birthdayBus, toast } from "@/lib/events";
import { disableNotifications, enableNotifications, notifyConfig, notifySupported, setNotifyHour, testNotification } from "@/lib/notify";

const SECTIONS = [["appearance", "Appearance"], ["companion", "Companion"], ["sound", "Sound"], ["learning", "Learning"], ["profile", "Profile"], ["app", "App"], ["data", "Your data"]] as const;

function Seg<T extends string>(p: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return <Segmented {...p} />;
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 py-3 sm:grid-cols-[14rem_minmax(0,1fr)] sm:items-center">
      <div><p className="text-sm font-medium">{label}</p>{hint && <p className="text-xs text-subtle">{hint}</p>}</div>
      <div>{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const s = useAppState();
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Settings" title="Settings">Changes save automatically.</PageHeader>
      <nav aria-label="Settings sections" className="mb-6 flex flex-wrap gap-1.5">
        {SECTIONS.map(([id, l]) => <a key={id} href={`#${id}`} className="shrink-0 rounded-full bg-surface-2 px-3 py-1 text-sm text-muted hover:text-fg">{l}</a>)}
      </nav>
      <div className="space-y-6">
        <Appearance />
        <Companion />
        <Sound />
        <Card><h2 id="learning" className="h-section scroll-mt-20">Learning</h2>
          <div className="divide-y divide-border">
            <Toggle id="streak-show" label="Show streaks" description="Hide them entirely if they make studying feel like a chore." checked={s.prefs.streaks.show} onChange={(v) => updatePrefs({ streaks: { ...s.prefs.streaks, show: v } })} />
            <Toggle id="streak-relaxed" label="Relaxed streaks" description="A single missed day doesn’t reset your streak." checked={s.prefs.streaks.relaxed} onChange={(v) => updatePrefs({ streaks: { ...s.prefs.streaks, relaxed: v } })} />
            <Toggle id="focus" label="Focus mode" description="Hides navigation and sends your companion to sleep. Also available on every lesson." checked={s.prefs.focusMode} onChange={(v) => updatePrefs({ focusMode: v })} />
          </div>
        </Card>
        <ProfileSection />
        <Card>
          <h2 id="app" className="h-section scroll-mt-20">Install as an app</h2>
          <p className="mb-3 mt-1 text-sm text-muted">{BRAND.name} can be installed on your phone, tablet or computer. It opens in its own window, and pages you’ve opened keep working without a connection.</p>
          <InstallApp />
          <p className="mt-3 text-sm"><Link href="/get-app" className="font-medium text-accent-text hover:underline">Get the Android app</Link> <span className="text-muted">· a real app with its own icon</span></p>
        </Card>
        <OfflineSection />
        <DataSection />
      </div>
    </div>
  );
}

function Appearance() {
  const s = useAppState();
  const p = s.prefs;
  const season = useSeason();
  const festive = p.festive ?? { decorations: true, snow: true };
  const [accent, setAccent] = useState(p.customAccent ?? getTheme(p.theme).dark.accent);
  const bgDark = getTheme(p.theme).dark.bg, bgLight = getTheme(p.theme).light.bg;
  const cr = isHexColor(accent) ? Math.min(contrastRatio(accent, bgDark), contrastRatio(accent, bgLight)) : 0;
  return (
    <Card>
      <h2 id="appearance" className="h-section scroll-mt-20">Appearance</h2>
      <div className="divide-y divide-border">
        <Row label="Colour mode"><Seg label="Colour mode" value={p.mode} onChange={(mode) => updatePrefs({ mode })} options={[{ id: "dark", label: "Dark" }, { id: "light", label: "Light" }, { id: "system", label: "System" }]} /></Row>
        <Row label="Theme">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Theme">
            {THEMES.map((t) => (
              <button key={t.id} role="radio" aria-checked={p.theme === t.id} onClick={() => updatePrefs({ theme: t.id, customAccent: null })}
                className={cx("flex items-center gap-2 rounded-lg border p-2 text-left text-sm", p.theme === t.id ? "border-accent" : "border-border hover:border-border-strong")}>
                <span className="flex h-6 w-10 overflow-hidden rounded" aria-hidden><span className="flex-1" style={{ background: t.dark.bg }} /><span className="flex-1" style={{ background: t.dark.accent }} /><span className="flex-1" style={{ background: t.light.accent }} /></span>
                {t.label}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Custom accent" hint="Overrides the theme’s accent colour.">
          <div className="flex flex-wrap items-center gap-2">
            <input type="color" value={isHexColor(accent) ? accent : "#888888"} onChange={(e) => setAccent(e.target.value)} aria-label="Accent colour" className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent" />
            <input value={accent} onChange={(e) => setAccent(e.target.value)} aria-label="Accent hex value" className="h-9 w-28 rounded-lg border border-border bg-surface-2 px-2 font-mono text-sm" />
            <Button disabled={!isHexColor(accent)} onClick={() => updatePrefs({ customAccent: accent })}>Apply</Button>
            {p.customAccent && <Button variant="ghost" onClick={() => { updatePrefs({ customAccent: null }); setAccent(getTheme(p.theme).dark.accent); }}>Use theme accent</Button>}
            {isHexColor(accent) && (p.customAccent || accent !== getTheme(p.theme).dark.accent) && <span className={cx("text-xs", cr >= 3 ? "text-subtle" : "text-warning")}>Contrast vs background {cr.toFixed(1)}:1{cr < 3 && " — may be hard to see"}</span>}
          </div>
        </Row>
        <Row label="Text size">
          <div className="flex items-center gap-3">
            <input type="range" min={0.9} max={1.3} step={0.05} value={p.textScale} onChange={(e) => updatePrefs({ textScale: Number(e.target.value) })} className="w-48 accent-[var(--accent)]" aria-label="Text size" />
            <span className="text-sm text-muted">{Math.round(p.textScale * 100)}%</span>
          </div>
        </Row>
        <Row label="Reduce motion" hint="System follows your operating system setting.">
          <Seg label="Reduce motion" value={p.reducedMotion} onChange={(reducedMotion) => updatePrefs({ reducedMotion })} options={[{ id: "system", label: "System" }, { id: "on", label: "On" }, { id: "off", label: "Off" }]} />
        </Row>
        {season && (
          <div>
            <Toggle id="festive-look" label="Festive look" description="Christmas colours, a costume for each cat, fairy lights, holly, jingle bells and a tree in the play room, through 6 January." checked={festive.decorations} onChange={(v) => updatePrefs({ festive: { ...festive, decorations: v } })} />
            {festive.decorations && <Toggle id="festive-snow" label="Falling snow" description="Snow drifts behind the page. Never drawn when motion is reduced." checked={festive.snow} onChange={(v) => updatePrefs({ festive: { ...festive, snow: v } })} />}
          </div>
        )}
        <Row label="Interface language" hint="More languages can be added to the translation files.">
          <select value={p.interfaceLanguage} onChange={(e) => updatePrefs({ interfaceLanguage: e.target.value as "en" })} className="h-9 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm" aria-label="Interface language">
            {INTERFACE_LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </Row>
      </div>
    </Card>
  );
}

function Companion() {
  const s = useAppState();
  const { preview, letter, keepsakes, christmas } = useBirthday();
  const c = s.prefs.companion;
  const [names, setNames] = useState(s.companion.names);
  return (
    <Card>
      <h2 id="companion" className="h-section scroll-mt-20">Companion</h2>
      <p className="mt-1 text-sm text-muted">Switch or rename any time. Your progress belongs to you, not the cat.</p>
      {christmas && (
        <button type="button" onClick={() => birthdayBus.emit("christmas")} className="mt-3 flex w-full items-center gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 text-left text-sm hover:border-border-strong">
          <span aria-hidden className="text-lg">🎄</span>
          <span><span className="block font-medium">Your Christmas letter</span><span className="text-xs text-muted">Open it any time</span></span>
        </button>
      )}
      {letter && keepsakes && (s.birthday.openedAt || preview) && (
        <div className="mt-1">
          <button type="button" onClick={() => birthdayBus.emit("letter")} className="mt-2 flex w-full items-center gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 text-left text-sm hover:border-border-strong">
            <span aria-hidden className="text-lg">💌</span>
            <span><span className="block font-medium">Your birthday letter</span><span className="text-xs text-muted">Read it again, and make another wish</span></span>
          </button>
          {!!letter.reasons?.length && (
            <button type="button" onClick={() => birthdayBus.emit("reasons")} className="mt-2 flex w-full items-center gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 text-left text-sm hover:border-border-strong">
              <span aria-hidden className="text-lg">💗</span>
              <span><span className="block font-medium">Why I love you</span><span className="text-xs text-muted">Open it any time</span></span>
            </button>
          )}
          <button type="button" onClick={() => birthdayBus.emit("coupon")} className="mt-2 flex w-full items-center gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3 text-left text-sm hover:border-border-strong">
            <span aria-hidden className="text-lg">🎟️</span>
            <span><span className="block font-medium">You pick tonight</span><span className="text-xs text-muted">Never expires, use it as often as you like</span></span>
          </button>
        </div>
      )}
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Choose your companion">
        {CATS.map((cat) => {
          const sel = s.companion.catId === cat.id;
          return (
            <div key={cat.id} className={cx("rounded-xl border p-3", sel ? "border-accent bg-accent-softer" : "border-border")}>
              <button role="radio" aria-checked={sel} onClick={() => { selectCat(cat.id); speak(cat.id, VOICE_SAMPLE[cat.id], s.prefs); }} className="block w-full text-left">
                <span className="flex justify-center"><CatPreview catId={cat.id} size={120} /></span>
                <span className="mt-1 block font-medium">{catName(cat.id, s.companion.names)}</span>
                <span className="block text-xs text-muted">{cat.label} · {cat.traits.join(", ")}</span>
                <span className="mt-1 block text-xs italic">&ldquo;{VOICE_SAMPLE[cat.id]}&rdquo;</span>
              </button>
              <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); renameCat(cat.id, names[cat.id] || cat.defaultName); toast({ title: "Renamed", body: names[cat.id] || cat.defaultName }); }}>
                <input value={names[cat.id]} maxLength={30} onChange={(e) => setNames({ ...names, [cat.id]: e.target.value })} aria-label={`Name for ${cat.label}`} className="h-8 min-w-0 flex-1 rounded-md border border-border bg-surface px-2 text-sm" />
                <Button type="submit" className="h-8 px-2.5 text-xs" disabled={(names[cat.id] || cat.defaultName) === s.companion.names[cat.id as CatId]}>Save</Button>
              </form>
            </div>
          );
        })}
      </div>
      <div className="mt-4 divide-y divide-border">
        <Toggle id="cat-visible" label="Show companion" description="Hiding it changes nothing about your progress." checked={c.visible} onChange={(v) => updateCompanionPrefs({ visible: v })} />
        <Toggle id="cat-animate" label="Animate companion" description="When off, the cat stays still in a calm pose." checked={c.animate} onChange={(v) => updateCompanionPrefs({ animate: v })} />
        <Toggle id="cat-wander" label="Let it wander" description="Walk around its space on the dashboard. It never covers buttons or text." checked={c.wander} onChange={(v) => updateCompanionPrefs({ wander: v })} />
        <Toggle id="cat-talk" label="Speech bubbles" description="Short lines in its own voice when you answer, finish a lesson or tap it." checked={c.talk} onChange={(v) => updateCompanionPrefs({ talk: v })} />
      </div>
      <CatMessages />
    </Card>
  );
}

const HOURS = Array.from({ length: 24 }, (_, h) => ({ h, label: new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: "numeric" }) }));

/** One message a day on the phone, in the cat's own voice. */
function CatMessages() {
  return useHydrated() ? <CatMessagesInner /> : null;
}

function CatMessagesInner() {
  const s = useAppState();
  const [cfg, setCfg] = useState(() => { const c = notifyConfig(); return { on: c.on, hour: c.hour }; });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const name = catName(s.companion.catId, s.companion.names);
  if (!notifySupported()) return <p className="mt-4 text-sm text-muted">Messages from {name} need the installed app or a browser that supports notifications.</p>;
  const toggle = async (v: boolean) => {
    setBusy(true); setNote(null);
    if (v) {
      const err = await enableNotifications(getState(), cfg.hour);
      if (err) setNote(err); else { setCfg({ ...cfg, on: true }); setNote(`${name} will message you once a day.`); }
    } else { await disableNotifications(); setCfg({ ...cfg, on: false }); }
    setBusy(false);
  };
  return (
    <div className="mt-1">
      <Toggle id="cat-notify" label={`Messages from ${name}`} description={`Once a day, a note on your phone in ${name}'s own words. A different one when your streak needs saving, or when you've been away a while.`} checked={cfg.on} onChange={(v) => { if (!busy) void toggle(v); }} />
      {cfg.on && (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <label htmlFor="notify-hour" className="text-sm text-muted">Around</label>
          <select id="notify-hour" value={cfg.hour} onChange={(e) => { const hour = Number(e.target.value); setCfg({ ...cfg, hour }); void setNotifyHour(getState(), hour); }} className="h-9 rounded-full border border-border bg-surface-2 px-3 text-sm">
            {HOURS.map(({ h, label }) => <option key={h} value={h}>{label}</option>)}
          </select>
          <Button onClick={async () => { setNote(null); const err = await testNotification(); setNote(err ?? "Sent. Check your notifications."); }}>Send one now</Button>
        </div>
      )}
      {note && <p className="mt-2 text-sm text-muted" aria-live="polite">{note}</p>}
    </div>
  );
}

function Sound() {
  const s = useAppState();
  const snd = s.prefs.sound;
  const hydrated = useHydrated();
  const canVibrate = hydrated && "vibrate" in navigator;
  const test = (k: SoundKind) => { unlockAudio(); playSound(k, { ...s.prefs, focusMode: false, sound: { ...snd, master: true, meow: true, purr: true, effects: true } }, { pitch: CAT_BY_ID[s.companion.catId].voice }); };
  return (
    <Card>
      <h2 id="sound" className="h-section scroll-mt-20">Sound</h2>
      <p className="mt-1 text-sm text-muted">Your cat’s meows and spoken lines, and a gentle note when you answer. Nothing plays until you first tap or type, and everything is muted in focus mode.</p>
      <div className="mt-2 divide-y divide-border">
        <Toggle id="snd-master" label="Sounds" checked={snd.master} onChange={(v) => { unlockAudio(); updateSound({ master: v, chosen: true }); }} />
        <Toggle id="snd-meow" label="Meows, trills and chirps" description="When you greet, wake or play with your companion." checked={snd.meow} onChange={(v) => updateSound({ meow: v })} />
        <Toggle id="snd-voice" label="Cats speak out loud" description="Your cat says its speech-bubble lines in its own voice." checked={snd.voice !== false} onChange={(v) => updateSound({ voice: v })} />
        <Toggle id="snd-purr" label="Purring and snoring" checked={snd.purr} onChange={(v) => updateSound({ purr: v })} />
        {canVibrate && <Toggle id="snd-vibrate" label="Vibrate on answers" description="A short buzz for a right answer, a double one for a wrong answer." checked={snd.vibrate !== false} onChange={(v) => { updateSound({ vibrate: v }); if (v) navigator.vibrate?.([14]); }} />}
        <Toggle id="snd-fx" label="Answer sounds" description="A soft note for right and wrong answers, and a short tune when you finish something." checked={snd.effects} onChange={(v) => updateSound({ effects: v })} />
        <Row label="Volume">
          <div className="flex flex-wrap items-center gap-3">
            <input type="range" min={0} max={1} step={0.05} value={snd.volume} onChange={(e) => updateSound({ volume: Number(e.target.value) })} className="w-40 accent-[var(--accent)]" aria-label="Volume" />
            {([["meow", "Meow"], ["trill", "Trill"], ["purr", "Purr"], ["correct", "Right answer"], ["wrong", "Wrong answer"]] as const).map(([k, label]) => (
              <Button key={k} variant="ghost" className="h-8 text-xs" onClick={() => test(k)}>{label}</Button>
            ))}
            <Button variant="ghost" className="h-8 text-xs" onClick={() => speak(s.companion.catId, VOICE_SAMPLE[s.companion.catId], { ...s.prefs, focusMode: false, sound: { ...snd, master: true, voice: true } })}>Voice</Button>
          </div>
        </Row>
      </div>
    </Card>
  );
}

function ProfileSection() {
  const s = useAppState();
  const p = s.profile;
  const [name, setName] = useState(p.name);
  const uni = p.university ?? { institution: "", degree: "", year: null, semester: "", courses: [] };
  const setUni = (patch: Partial<NonNullable<Profile["university"]>>) => updateProfile({ university: { ...uni, ...patch } });
  return (
    <Card>
      <h2 id="profile" className="h-section scroll-mt-20">Profile</h2>
      <div className="divide-y divide-border">
        <Row label="Name">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); updateProfile({ name: name.trim().slice(0, 40) }); toast({ title: "Saved" }); }}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} aria-label="Name" className="h-9 w-56 min-w-0 rounded-lg border border-border bg-surface-2 px-3 text-sm" />
            <Button type="submit" disabled={name.trim() === p.name}>Save</Button>
          </form>
        </Row>
        <Row label="Primary field" hint="Changing it rebuilds your board. Progress is never lost.">
          <select value={p.primaryField ?? ""} onChange={(e) => updateProfile({ primaryField: (e.target.value || null) as DisciplineId | null })} className="h-9 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm" aria-label="Primary field">
            <option value="">None</option>
            {DISCIPLINES.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Row>
        <Row label="Other interests">
          <div className="flex flex-wrap gap-1.5">
            {DISCIPLINES.filter((d) => d.id !== p.primaryField).map((d) => {
              const on = p.secondaryFields.includes(d.id);
              return <button key={d.id} aria-pressed={on} onClick={() => updateProfile({ secondaryFields: on ? p.secondaryFields.filter((x) => x !== d.id) : [...p.secondaryFields, d.id] })} className={cx("rounded-full border px-3 py-1 text-sm", on ? "border-accent bg-accent-soft text-accent-text" : "border-border text-muted")}>{d.short}</button>;
            })}
          </div>
        </Row>
        <Row label="Path">
          <select value={p.pathType ?? ""} onChange={(e) => updateProfile({ pathType: (e.target.value || null) as PathType | null })} className="h-9 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm" aria-label="Learning path">
            <option value="university">University</option><option value="independent">Independent</option><option value="pre-university">Preparing for university</option><option value="alongside">Alongside work</option>
          </select>
        </Row>
        {p.pathType === "university" && (
          <Row label="University details" hint="Used only to label your board.">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
              <input defaultValue={uni.institution} onBlur={(e) => setUni({ institution: e.target.value.slice(0, 80) })} placeholder="Institution" aria-label="Institution" className="h-9 rounded-lg border border-border bg-surface-2 px-3 text-sm" />
              <input defaultValue={uni.degree} onBlur={(e) => setUni({ degree: e.target.value.slice(0, 80) })} placeholder="Degree" aria-label="Degree" className="h-9 rounded-lg border border-border bg-surface-2 px-3 text-sm" />
              <input defaultValue={uni.year ?? ""} type="number" min={1} max={8} onBlur={(e) => setUni({ year: e.target.value ? Number(e.target.value) : null })} placeholder="Year" aria-label="Year of study" className="h-9 rounded-lg border border-border bg-surface-2 px-3 text-sm" />
              <input defaultValue={uni.semester} onBlur={(e) => setUni({ semester: e.target.value.slice(0, 30) })} placeholder="Semester / term" aria-label="Semester" className="h-9 rounded-lg border border-border bg-surface-2 px-3 text-sm" />
            </div>
          </Row>
        )}
        <Row label="Experience">
          <Seg label="Experience" value={p.experience ?? "none"} onChange={(experience) => updateProfile({ experience })} options={[{ id: "none", label: "New" }, { id: "some", label: "Some" }, { id: "comfortable", label: "Comfortable" }, { id: "advanced", label: "Advanced" }]} />
        </Row>
        <Row label="Preferred language"><Seg label="Preferred programming language" value={p.preferredLanguage} onChange={(preferredLanguage) => updateProfile({ preferredLanguage })} options={[{ id: "python", label: "Python" }, { id: "javascript", label: "JavaScript" }]} /></Row>
        <Row label="Pace"><Seg label="Pace" value={p.pace} onChange={(pace: Pace) => updateProfile({ pace })} options={[{ id: "relaxed", label: "Relaxed" }, { id: "steady", label: "Steady" }, { id: "intensive", label: "Intensive" }]} /></Row>
      </div>
    </Card>
  );
}

function OfflineSection() {
  const hydrated = useHydrated();
  const [progress, setProgress] = useState<OfflineProgress | null>(null);
  const [result, setResult] = useState<OfflineResult | "unavailable" | null>(null);
  const [, setTick] = useState(0);
  const savedAt = hydrated ? offlineSavedAt() : null;
  const pages = hydrated ? offlinePages().length : 0;
  const busy = progress !== null && result === null;
  const save = async () => {
    setResult(null); setProgress({ done: 0, total: pages });
    const r = await saveForOffline(setProgress);
    setResult(r ?? "unavailable"); setProgress(null); setTick((n) => n + 1);
  };
  return (
    <Card>
      <h2 id="offline" className="h-section scroll-mt-20">Study offline</h2>
      <p className="mt-1 text-sm text-muted">Save every lesson, trail stop, subject and lab on this device, so you can study on the train or anywhere without a signal. It takes about 10 MB. Running code still needs a connection the first time.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={busy || !hydrated}>{busy ? "Saving…" : savedAt ? "Save again" : "Save lessons for offline"}</Button>
        <p className="min-w-0 flex-1 basis-48 text-xs text-muted" aria-live="polite">
          {busy && progress ? `${progress.done} of ${progress.total} pages saved` : result === "unavailable" ? "Offline saving isn’t available in this browser. Install the app first, or open it in Chrome." : result && result.failed ? `Saved ${result.saved} of ${result.total} pages. Try again with a better connection to get the rest.` : savedAt ? `Saved for offline on ${new Date(savedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}.` : "Not saved yet."}
        </p>
      </div>
      {busy && progress && <div className="mt-3"><ProgressBar value={progress.total ? progress.done / progress.total : 0} label="Saving pages for offline" /></div>}
    </Card>
  );
}

function DataSection() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [safety, setSafety] = useState<StorageSafety | null>(null);
  const hydrated = useHydrated();
  const [, setBackupTick] = useState(0);
  const backedUp = hydrated ? lastBackupAt() : null;
  useEffect(() => { void storageSafety().then(setSafety); }, []);
  const exportData = () => {
    // A secret this device holds travels with the backup, so a new phone gets everything back.
    const secret = backupSecret();
    const board = boardAccount();
    const blob = new Blob([JSON.stringify({ ...getState(), ...(secret ? { letterKey: secret } : {}), ...(board ? { board } : {}) }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `pawprint-data-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    markBackedUp(); setBackupTick((n) => n + 1);
  };
  const importData = async (f?: File) => {
    setImportError(null);
    if (!f) return;
    try {
      await restoreBackup(f);
      toast({ title: "Data imported", tone: "success" });
    } catch (e) { setImportError((e as Error).message || "Couldn’t read that file."); }
    if (fileRef.current) fileRef.current.value = "";
  };
  return (
    <Card>
      <h2 id="data" className="h-section scroll-mt-20">Your data</h2>
      <p className="mt-1 text-sm text-muted">{BRAND.name} keeps your progress only in this browser, with no account. Clearing the browser’s site data removes it, so save a copy below if you switch phones. Nothing leaves this device except tutor messages, when the tutor is on, and your name and study totals if you join the leaderboard.</p>
      <div className="mt-3 rounded-lg bg-surface-2 p-3 text-sm" data-storage-safety={safety ?? "checking"}>
        {safety === "persistent" && <p><span aria-hidden className="mr-1.5 text-success">●</span>This device keeps your progress until you delete it.</p>}
        {safety === "best-effort" && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 flex-1 basis-56"><span aria-hidden className="mr-1.5 text-warning">●</span>Your browser may clear your progress if the phone runs low on space.</p>
            <Button variant="ghost" className="h-8 text-xs" onClick={async () => setSafety(await askToKeepData())}>Ask to keep it</Button>
          </div>
        )}
        {safety === "unsupported" && <p>This browser decides itself how long to keep your progress, so keep a copy.</p>}
        {safety === null && <p className="text-muted">Checking how this device stores your progress…</p>}
        <p className="mt-1 text-xs text-muted">{backedUp ? `Last copy saved ${new Date(backedUp).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}.` : "No copy saved yet."}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={exportData}>Export my data (JSON)</Button>
        <input ref={fileRef} id="import" type="file" accept="application/json,.json" className="sr-only" onChange={(e) => importData(e.target.files?.[0])} />
        <label htmlFor="import" className="inline-flex h-10 cursor-pointer items-center rounded-lg border border-border bg-surface-2 px-4 text-sm font-medium hover:border-border-strong">Import from file</label>
      </div>
      {importError && <p role="alert" className="mt-2 text-sm text-warning">{importError}</p>}
      <div className="mt-6 rounded-lg border border-danger/40 p-4">
        <p className="font-medium text-danger">Delete everything</p>
        <p className="mt-1 text-sm text-muted">Removes your profile, progress, notes and settings from this browser. This can’t be undone. Type <strong>delete</strong> to confirm.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Type delete to confirm" className="h-9 w-32 rounded-lg border border-border bg-surface-2 px-3 text-sm" />
          <Button variant="danger" disabled={confirm.trim().toLowerCase() !== "delete"} onClick={() => {
            clearAllData();
            try { Object.keys(localStorage).filter((k) => k.startsWith("pawprint.")).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
            router.replace("/onboarding");
          }}>Delete all data</Button>
        </div>
      </div>
    </Card>
  );
}
