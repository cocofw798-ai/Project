/**
 * Central branding. "Pawprint" is a provisional name: change it here and the
 * whole application (titles, headers, storage keys excluded) follows.
 */
export const BRAND = {
  name: "Pawprint",
  tagline: "Computing, studied properly. With a cat.",
  description:
    "An interactive computing education platform: structured curricula, real code execution, laboratories and a small animated companion.",
  /** Storage namespace. Kept separate from the display name so a rename does not wipe saved progress. */
  storageKey: "pawprint.state",
} as const;
