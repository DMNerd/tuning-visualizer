import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import {
  CHORD_DEFAULT,
  ROOT_DEFAULT,
  SCALE_DEFAULT,
  SYSTEM_DEFAULT,
} from "@shared/config/appDefaults";
import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import {
  createScopedStorage,
  getLocalStorage,
} from "@shared/lib/storage/scopedStorage";
import {
  makeImmerSetters,
  type SetterFunction,
} from "@shared/lib/makeImmerSetters";
import { createLegacyKeyCleanup } from "@shared/lib/storage/legacyKeyCleanup";

export interface TheoryState {
  systemId: string;
  root: string;
  scale: string;
  isHydrated: boolean;
  chordRoot: string;
  chordType: string;
  showChord: boolean;
  hideNonChord: boolean;
  chordCapoRelative: boolean;
  chordIgnoresScale: boolean;
  chordFinderActive: boolean;
  pickedPcs: number[];
  songChords: string[];
  setSystemId: SetterFunction<TheoryState, "systemId">;
  setRoot: SetterFunction<TheoryState, "root">;
  setScale: SetterFunction<TheoryState, "scale">;
  setChordRoot: SetterFunction<TheoryState, "chordRoot">;
  setChordType: SetterFunction<TheoryState, "chordType">;
  setHydrated: (isHydrated?: boolean) => void;
  setShowChord: (value?: unknown) => void;
  setHideNonChord: (value?: unknown) => void;
  setChordCapoRelative: (value?: unknown) => void;
  setChordIgnoresScale: (value?: unknown) => void;
  setChordFinderActive: (value?: unknown) => void;
  togglePickedPc: (pc: number) => void;
  clearPickedPcs: () => void;
  setSongChords: (symbols: string[]) => void;
  resetTheory: () => void;
}

type TheoryFlagKey =
  | "showChord"
  | "hideNonChord"
  | "chordCapoRelative"
  | "chordIgnoresScale"
  | "chordFinderActive";

type PersistedTheory = Partial<
  Pick<TheoryState, "systemId" | "root" | "scale">
>;

interface LegacyTheoryPrefs {
  systemId: string;
  root: string;
  found: boolean;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

function hasValidPersistedTheory(persistedState: unknown): boolean {
  const record = asRecord(persistedState);
  return !!(
    record &&
    isNonEmptyString(record.systemId) &&
    isNonEmptyString(record.root)
  );
}

function readLegacyTheoryPrefs(): LegacyTheoryPrefs {
  const storage = getLocalStorage();
  if (!storage) {
    return { systemId: SYSTEM_DEFAULT, root: ROOT_DEFAULT, found: false };
  }

  const legacySystemId = storage.getItem(STORAGE_KEYS.SYSTEM_ID);
  const legacyRoot = storage.getItem(STORAGE_KEYS.ROOT);
  const found = legacySystemId !== null || legacyRoot !== null;

  return {
    systemId: isNonEmptyString(legacySystemId)
      ? legacySystemId
      : SYSTEM_DEFAULT,
    root: isNonEmptyString(legacyRoot) ? legacyRoot : ROOT_DEFAULT,
    found,
  };
}

const legacyTheoryKeyCleanup = createLegacyKeyCleanup([
  STORAGE_KEYS.SYSTEM_ID,
  STORAGE_KEYS.ROOT,
]);

// Precedence: fully valid persisted payload, then legacy key, then this
// field's persisted value if it is itself valid, then the default. Blank or
// non-string persisted values are never used.
function resolveTheoryField(
  key: "systemId" | "root",
  persisted: Record<string, unknown>,
  persistedValid: boolean,
  legacy: LegacyTheoryPrefs,
  fallback: string,
): string {
  const persistedValue = persisted[key];
  return (
    (persistedValid && isNonEmptyString(persistedValue)
      ? persistedValue
      : null) ||
    (legacy.found ? legacy[key] : null) ||
    (isNonEmptyString(persistedValue) ? persistedValue : null) ||
    fallback
  );
}

export const useTheoryStore = create<TheoryState>()(
  persist(
    immer((set) => {
      const setWithDraft = (updater: (draft: TheoryState) => void) =>
        set((state) => {
          updater(state);
        });
      const baseSetters = makeImmerSetters(setWithDraft, [
        "systemId",
        "root",
        "scale",
        "chordRoot",
        "chordType",
      ] as const);
      // Explicit boolean sets the flag; anything else toggles it.
      const setOrToggle = (key: TheoryFlagKey) => (value?: unknown) =>
        set((state) => {
          state[key] = typeof value === "boolean" ? value : !state[key];
        });
      const legacy = readLegacyTheoryPrefs();
      if (legacy.found) legacyTheoryKeyCleanup.mark();
      return {
        systemId: legacy.found ? legacy.systemId : SYSTEM_DEFAULT,
        root: legacy.found ? legacy.root : ROOT_DEFAULT,
        scale: SCALE_DEFAULT,
        isHydrated: false,
        chordRoot: ROOT_DEFAULT,
        chordType: CHORD_DEFAULT,
        showChord: false,
        hideNonChord: false,
        chordCapoRelative: false,
        chordIgnoresScale: false,
        // Chord finder ("What's this chord?") — session-only, not persisted.
        chordFinderActive: false,
        pickedPcs: [] as number[],
        // Chords of the song that a link opened — session-only, not persisted.
        songChords: [] as string[],
        ...baseSetters,
        setHydrated: (isHydrated = true) =>
          set((state) => {
            state.isHydrated = Boolean(isHydrated);
          }),
        setShowChord: setOrToggle("showChord"),
        setHideNonChord: setOrToggle("hideNonChord"),
        setChordCapoRelative: setOrToggle("chordCapoRelative"),
        setChordIgnoresScale: setOrToggle("chordIgnoresScale"),
        setChordFinderActive: setOrToggle("chordFinderActive"),
        togglePickedPc: (pc) =>
          set((state) => {
            const ix = state.pickedPcs.indexOf(pc);
            if (ix === -1) state.pickedPcs.push(pc);
            else state.pickedPcs.splice(ix, 1);
          }),
        clearPickedPcs: () =>
          set((state) => {
            if (state.pickedPcs.length) state.pickedPcs = [];
          }),
        setSongChords: (symbols) => set({ songChords: symbols }),
        resetTheory: () =>
          set({
            systemId: SYSTEM_DEFAULT,
            root: ROOT_DEFAULT,
            scale: SCALE_DEFAULT,
            chordRoot: ROOT_DEFAULT,
            chordType: CHORD_DEFAULT,
            showChord: false,
            hideNonChord: false,
            chordCapoRelative: false,
            chordIgnoresScale: false,
            chordFinderActive: false,
            pickedPcs: [],
            songChords: [],
          }),
      };
    }),
    {
      name: STORAGE_KEYS.THEORY_PREFS,
      version: 1,
      // Per-window-scoped, not global — matches useInstrumentCoreStore, so a
      // tuning system/root/scale change in one tab doesn't leak into others.
      storage: createJSONStorage(() => createScopedStorage()),
      migrate: (persistedState) => {
        if (hasValidPersistedTheory(persistedState)) {
          return persistedState;
        }

        const legacy = readLegacyTheoryPrefs();
        if (!legacy.found) {
          return persistedState;
        }

        legacyTheoryKeyCleanup.mark();

        return {
          ...asRecord(persistedState),
          systemId: legacy.systemId,
          root: legacy.root,
        };
      },
      partialize: (state): PersistedTheory => ({
        systemId: state.systemId,
        root: state.root,
        scale: state.scale,
      }),
      merge: (persisted, current) => {
        if (!persisted) {
          return current;
        }
        const persistedRecord = asRecord(persisted) ?? {};
        const legacy = readLegacyTheoryPrefs();
        if (legacy.found) legacyTheoryKeyCleanup.mark();
        const persistedValid = hasValidPersistedTheory(persisted);
        return {
          ...current,
          ...persistedRecord,
          systemId: resolveTheoryField(
            "systemId",
            persistedRecord,
            persistedValid,
            legacy,
            SYSTEM_DEFAULT,
          ),
          root: resolveTheoryField(
            "root",
            persistedRecord,
            persistedValid,
            legacy,
            ROOT_DEFAULT,
          ),
        };
      },
      onRehydrateStorage: () => (_state, error) => {
        _state?.setHydrated?.(true);
        if (error) return;
        legacyTheoryKeyCleanup.run();
      },
    },
  ),
);

export const selectTheoryState = (state: TheoryState) => ({
  systemId: state.systemId,
  root: state.root,
  scale: state.scale,
  chordRoot: state.chordRoot,
  chordType: state.chordType,
  showChord: state.showChord,
  hideNonChord: state.hideNonChord,
  chordCapoRelative: state.chordCapoRelative,
  chordIgnoresScale: state.chordIgnoresScale,
  chordFinderActive: state.chordFinderActive,
  pickedPcs: state.pickedPcs,
});

export const selectTheoryActions = (state: TheoryState) => ({
  setSystemId: state.setSystemId,
  setRoot: state.setRoot,
  setScale: state.setScale,
  setChordRoot: state.setChordRoot,
  setChordType: state.setChordType,
  setShowChord: state.setShowChord,
  setHideNonChord: state.setHideNonChord,
  setChordCapoRelative: state.setChordCapoRelative,
  setChordIgnoresScale: state.setChordIgnoresScale,
  setChordFinderActive: state.setChordFinderActive,
  togglePickedPc: state.togglePickedPc,
  clearPickedPcs: state.clearPickedPcs,
  setSongChords: state.setSongChords,
  resetTheory: state.resetTheory,
});

export const selectTheorySystemId = (state: TheoryState) => state.systemId;
export const selectTheoryRoot = (state: TheoryState) => state.root;
export const selectTheoryScale = (state: TheoryState) => state.scale;
export const selectTheoryChordRoot = (state: TheoryState) => state.chordRoot;
export const selectTheoryChordType = (state: TheoryState) => state.chordType;
export const selectTheoryShowChord = (state: TheoryState) => state.showChord;
export const selectTheoryHideNonChord = (state: TheoryState) =>
  state.hideNonChord;
export const selectTheoryChordCapoRelative = (state: TheoryState) =>
  state.chordCapoRelative;
export const selectTheoryChordIgnoresScale = (state: TheoryState) =>
  state.chordIgnoresScale;
export const selectTheoryChordFinderActive = (state: TheoryState) =>
  state.chordFinderActive;
export const selectTheoryPickedPcs = (state: TheoryState) => state.pickedPcs;
export const selectTheoryIsHydrated = (state: TheoryState) => state.isHydrated;
