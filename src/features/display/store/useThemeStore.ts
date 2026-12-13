import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import { createGlobalStorage } from "@shared/lib/storage/scopedStorage";

export type ThemePreference = "auto" | "light" | "dark";
export type EffectiveTheme = "light" | "dark";

export interface ThemeState {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  resetTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "auto",
      setTheme: (theme) => set({ theme }),
      resetTheme: () => set({ theme: "auto" }),
    }),
    {
      name: STORAGE_KEYS.THEME,
      // Global (unscoped), not per-window — theme is a display preference
      // the user expects to be consistent everywhere, same as saved
      // routines/custom tunings, unlike theory/instrument/metronome state.
      storage: createJSONStorage(() => createGlobalStorage()),
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
);

export const selectTheme = (state: ThemeState) => state.theme;
export const selectSetTheme = (state: ThemeState) => state.setTheme;
