import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import { createScopedStorage } from "@shared/lib/storage/scopedStorage";
import {
  DISPLAY_DEFAULTS,
  type DisplayPrefs,
} from "@shared/config/appDefaults";
import {
  createPrefsActions,
  type PrefsSetters,
  type PrefsState,
} from "@shared/lib/createPrefsActions";

const SETTER_KEYS = [
  "show",
  "showOpen",
  "showFretNums",
  "dotSize",
  "accidental",
  "noteNaming",
  "microLabelStyle",
  "openOnlyInMode",
  "colorByDegree",
  "colorByShape",
  "lefty",
] as const;

export type DisplaySetters = PrefsSetters<DisplayPrefs, typeof SETTER_KEYS>;

export type DisplayPrefsState = PrefsState<DisplayPrefs, typeof SETTER_KEYS> & {
  resetPrefs: () => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

// One-time upgrade for prefs persisted before openOnlyInScale/openOnlyInChord
// were unified into a single openOnlyInMode field — only runs when loading
// old localStorage data that predates the enum, never on fresh writes.
function migrateOpenOnlyPrefs(prefs: unknown): Partial<DisplayPrefs> {
  if (!isRecord(prefs)) return {};
  if ("openOnlyInMode" in prefs) return prefs;
  if (!("openOnlyInScale" in prefs) && !("openOnlyInChord" in prefs)) {
    return prefs;
  }
  const { openOnlyInScale, openOnlyInChord, ...rest } = prefs;
  return {
    ...(rest as Partial<DisplayPrefs>),
    openOnlyInMode: openOnlyInChord
      ? "chord"
      : openOnlyInScale
        ? "scale"
        : "none",
  };
}

export const useDisplayPrefsStore = create<DisplayPrefsState>()(
  persist(
    immer((set, get) => ({
      ...createPrefsActions(set, get, DISPLAY_DEFAULTS, SETTER_KEYS),
      resetPrefs: () => set({ prefs: DISPLAY_DEFAULTS }),
    })),
    {
      name: STORAGE_KEYS.DISPLAY_PREFS,
      // Per-window-scoped, not global — matches useInstrumentCoreStore, so
      // display prefs can differ per tab instead of leaking across them.
      storage: createJSONStorage(() => createScopedStorage()),
      partialize: (state) => ({ prefs: state.prefs }),
      merge: (persisted, current) => ({
        ...current,
        ...(isRecord(persisted) ? persisted : {}),
        prefs: {
          ...DISPLAY_DEFAULTS,
          ...migrateOpenOnlyPrefs(
            (isRecord(persisted) && persisted.prefs) || {},
          ),
        },
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated?.(true);
      },
    },
  ),
);

export const selectDisplayPrefs = (state: DisplayPrefsState) => state.prefs;
export const selectDisplaySetPrefs = (state: DisplayPrefsState) =>
  state.setPrefs;
export const selectDisplayResetPrefs = (state: DisplayPrefsState) =>
  state.resetPrefs;
export const selectDisplaySetters = (state: DisplayPrefsState) => state.setters;
export const selectDisplayHydrateWithDefaults = (state: DisplayPrefsState) =>
  state.hydrateWithDefaults;
export const selectDisplayIsHydrated = (state: DisplayPrefsState) =>
  state.isHydrated;
