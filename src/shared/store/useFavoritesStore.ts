import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { migrateChordType } from "@domain/theory/chords";
import { migrateScaleFavoriteKey } from "@domain/theory/scales";
import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import { createGlobalStorage } from "@shared/lib/storage/scopedStorage";

export type FavoriteScope = "preset" | "scale" | "chord" | (string & {});
export type FavoritesByScope = Record<string, string[]>;

export interface FavoritesState {
  favorites: FavoritesByScope;
  toggleFavorite: (scope: string, key: string) => void;
  resetFavorites: () => void;
}

const EMPTY: string[] = [];

function sanitizeFavorites(value: unknown): FavoritesByScope {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter((entry): entry is [string, unknown[]] => Array.isArray(entry[1]))
      .map(([scope, keys]) => {
        const valid = keys.filter(
          (key): key is string => typeof key === "string",
        );
        // scale labels and chord types saved by older versions
        const migrate: ((key: string) => string) | null =
          scope === "scale"
            ? migrateScaleFavoriteKey
            : scope === "chord"
              ? migrateChordType
              : null;
        return [scope, migrate ? [...new Set(valid.map(migrate))] : valid];
      }),
  );
}

// Starred dropdown options, as option keys per picker scope ("preset",
// "scale", "chord"). Global (unscoped) storage like routines and custom
// tunings — favourites are curated user data that should match in every tab.
export const useFavoritesStore = create<FavoritesState>()(
  persist(
    immer((set) => ({
      favorites: {},

      toggleFavorite: (scope, key) =>
        set((state) => {
          if (typeof scope !== "string" || typeof key !== "string") return;
          const keys = state.favorites[scope] ?? [];
          state.favorites[scope] = keys.includes(key)
            ? keys.filter((k) => k !== key)
            : [...keys, key];
        }),

      resetFavorites: () => set({ favorites: {} }),
    })),
    {
      name: STORAGE_KEYS.FAVORITES,
      version: 1,
      storage: createJSONStorage(() => createGlobalStorage()),
      partialize: (state) => ({ favorites: state.favorites }),
      merge: (persisted, current) => ({
        ...current,
        favorites: sanitizeFavorites(
          persisted && typeof persisted === "object"
            ? (persisted as { favorites?: unknown }).favorites
            : undefined,
        ),
      }),
    },
  ),
);

export const selectFavoriteKeys =
  (scope: FavoriteScope) =>
  (state: FavoritesState): string[] =>
    state.favorites[scope] ?? EMPTY;
export const selectToggleFavorite = (state: FavoritesState) =>
  state.toggleFavorite;

// Undo of a removal: puts the scope's list back as it was if nothing changed
// it since, otherwise re-adds the key at the end.
export function restoreFavorite(
  scope: string,
  key: string,
  before: readonly string[],
  after: readonly string[] | undefined,
) {
  useFavoritesStore.setState((state) => {
    const current = state.favorites[scope];
    if (current === after) state.favorites[scope] = [...before];
    else if (!current?.includes(key))
      state.favorites[scope] = [...(current ?? []), key];
  });
}
