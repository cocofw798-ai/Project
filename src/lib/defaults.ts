import type { AppState } from "./state-types";

export function defaultState(): AppState {
  return {
    schema: 1,
    profile: {
      onboarded: false, name: "", primaryField: null, secondaryFields: [], pathType: null, university: null,
      goals: [], experience: null, diagnostic: null, preferredLanguage: "python", pace: "steady",
      createdAt: new Date(0).toISOString(),
    },
    prefs: {
      lookVersion: 2, theme: "inkwell", mode: "light", customAccent: null, textScale: 1, reducedMotion: "system", interfaceLanguage: "en",
      sound: { master: true, meow: true, purr: true, effects: true, voice: true, vibrate: true, volume: 0.45 },
      companion: { visible: true, animate: true, wander: true, talk: true },
      streaks: { show: true, relaxed: true },
      focusMode: false,
      festive: { decorations: true, snow: true },
    },
    companion: { catId: "black", names: { black: "", orange: "", white: "" }, lastSeenAt: null },
    lessons: {}, exercises: {}, submissions: {}, lastLessonId: null,
    xp: [], activity: [], studyDays: [], achievements: {}, saved: [], pinnedSubjects: [],
    curriculum: { added: [], hidden: [], semester: {}, courseMap: {} },
    notes: {}, projects: {}, labUsage: {},
    codeRuns: { python: 0, javascript: 0, okPython: 0, okJavascript: 0 },
    path: { prefer: [], reviews: [] },
    play: { treatsEaten: 0, announced: [], plays: {}, lastTreats: [] },
    timer: { phase: "idle", endsAt: null, pausedLeft: null, focusMin: 25, breakMin: 5, done: 0, minutes: 0, days: {} },
    birthday: { openedAt: null, couponUses: [], presentOpenedAt: null, christmasOpenedAt: null },
    study: { days: {}, before: 0, block: null },
  };
}

/** Deep-merge saved data over defaults so new fields added in later versions get sane values. */
export function migrate(raw: unknown): AppState {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Partial<AppState>;
  return {
    ...base,
    ...r,
    schema: 1,
    profile: { ...base.profile, ...(r.profile ?? {}) },
    prefs: {
      ...base.prefs, ...(r.prefs ?? {}),
      // The default look changed in version 2: anyone still on the old default moves to the new one, once.
      ...(r.prefs && (r.prefs.lookVersion ?? 1) < 2 ? { lookVersion: 2, theme: r.prefs.theme === "sunroom" ? "inkwell" : r.prefs.theme } : {}),
      // Sound used to be off by default; anyone who never chose gets the new default.
      sound: { ...base.prefs.sound, ...(r.prefs?.sound ?? {}), ...(r.prefs?.sound?.chosen ? {} : { master: base.prefs.sound.master }) },
      companion: { ...base.prefs.companion, ...(r.prefs?.companion ?? {}) },
      streaks: { ...base.prefs.streaks, ...(r.prefs?.streaks ?? {}) },
    },
    companion: { ...base.companion, ...(r.companion ?? {}), names: { ...base.companion.names, ...(r.companion?.names ?? {}) } },
    curriculum: { ...base.curriculum, ...(r.curriculum ?? {}) },
    codeRuns: { ...base.codeRuns, ...(r.codeRuns ?? {}) },
    path: { ...base.path, ...(r.path ?? {}) },
    play: { ...base.play, ...(r.play ?? {}) },
    timer: { ...base.timer, ...(r.timer ?? {}) },
    birthday: { ...base.birthday, ...(r.birthday ?? {}) },
    // Study time started being kept later: focus minutes from before then still count.
    study: r.study ? { ...base.study, ...r.study } : { ...base.study, before: (r.timer?.minutes ?? 0) * 60 },
  };
}
