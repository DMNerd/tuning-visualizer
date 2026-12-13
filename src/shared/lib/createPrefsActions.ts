import {
  makeImmerSetters,
  type SetterMapFromKeys,
} from "@shared/lib/makeImmerSetters";
import {
  applyValueOrUpdaterOnDraft,
  type ValueOrUpdater,
} from "@shared/lib/applyValueOrUpdaterOnDraft";

export type PrefsSetters<
  Prefs,
  Keys extends ReadonlyArray<keyof Prefs & string>,
> = SetterMapFromKeys<Prefs, Keys>;

export type PrefsState<
  Prefs,
  Keys extends ReadonlyArray<keyof Prefs & string>,
> = {
  prefs: Prefs;
  isHydrated: boolean;
  setPrefs: (update: ValueOrUpdater<Prefs>) => void;
  setHydrated: (isHydrated?: boolean) => void;
  setters: PrefsSetters<Prefs, Keys>;
  hydrateWithDefaults: (nextDefaults: Prefs | null | undefined) => void;
};

type PrefsSetState<Prefs> = (
  partial:
    | { prefs: Prefs }
    | { isHydrated: boolean }
    | ((state: { prefs: Prefs }) => void),
) => void;

// Shared state + actions for persisted `prefs` stores (display, metronome):
// a `prefs` object with per-key setters, a rehydrate lifecycle flag, and
// defaults backfill. Spread into the store's immer initializer.
export function createPrefsActions<
  Prefs,
  const Keys extends ReadonlyArray<keyof Prefs & string>,
>(
  set: PrefsSetState<Prefs>,
  get: () => { prefs: Prefs },
  defaults: Prefs,
  setterKeys: Keys,
): PrefsState<Prefs, Keys> {
  const setPrefs = (update: ValueOrUpdater<Prefs>) => {
    set((state) => {
      applyValueOrUpdaterOnDraft(state, "prefs", update);
    });
  };

  return {
    prefs: defaults,
    // Generic persist-rehydrate lifecycle flag for app bootstrap/UI timing.
    // Not consumed by URL-share hydration flow.
    isHydrated: false,
    setPrefs,
    setHydrated: (isHydrated = true) =>
      set({ isHydrated: Boolean(isHydrated) }),
    setters: makeImmerSetters<Prefs, Keys>(
      (updater) => setPrefs(updater),
      setterKeys,
    ),
    hydrateWithDefaults: (nextDefaults) => {
      if (!nextDefaults) return;
      const { prefs } = get();
      set({ prefs: { ...nextDefaults, ...prefs } });
    },
  };
}
