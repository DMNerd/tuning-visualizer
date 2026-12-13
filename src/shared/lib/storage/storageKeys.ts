export const STORAGE_KEYS = {
  STRINGS: "tv.strings",
  FRETS: "tv.frets",
  DISPLAY_PREFS: "tv.displayPrefs",
  METRONOME_PREFS: "tv.metronomePrefs",
  THEORY_PREFS: "tv.theoryPrefs",
  INSTRUMENT_CORE: "tv.instrumentCore",
  THEME: "tv.theme",
  USER_DEFAULT_TUNING: "tv.userDefaultTuning",
  CUSTOM_TUNINGS: "tv.customTunings",
  SYSTEM_ID: "tv.systemId",
  ROOT: "tv.root",
  TRAINING_ROUTINES: "tv.trainingRoutines",
  FAVORITES: "tv.favorites",
  SHELL: "tv.shell",
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
