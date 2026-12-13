import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import { createGlobalStorage } from "@shared/lib/storage/scopedStorage";
import type { Routine } from "@features/training/model/routine";

export interface TrainingRoutineState {
  routines: Routine[];
  isHydrated: boolean;
  setHydrated: (value?: boolean) => void;
  upsertRoutine: (routine: Routine | null | undefined) => void;
  renameRoutine: (id: string, name: string) => void;
  removeRoutine: (id: string) => void;
  resetTrainingRoutines: () => void;
}

function readPersistedRoutines(persisted: unknown): Routine[] {
  if (!persisted || typeof persisted !== "object") return [];
  const { routines } = persisted as { routines?: unknown };
  return Array.isArray(routines) ? (routines as Routine[]) : [];
}

// Uses global (unscoped) storage, not per-window-scoped storage — "My
// Routines" is curated user data that should look identical in every tab,
// same as the custom tuning packs in useInstrumentWorkflowStore.
export const useTrainingRoutineStore = create<TrainingRoutineState>()(
  persist(
    immer((set) => ({
      routines: [],
      isHydrated: false,

      setHydrated: (value = true) => set({ isHydrated: Boolean(value) }),

      upsertRoutine: (routine) =>
        set((state) => {
          if (!routine || typeof routine !== "object") return;
          if (!Array.isArray(state.routines)) state.routines = [];

          const index = state.routines.findIndex((r) => r.id === routine.id);
          if (index >= 0) {
            state.routines[index] = routine;
          } else {
            state.routines.push(routine);
          }
        }),

      renameRoutine: (id, name) =>
        set((state) => {
          const target = state.routines?.find((r) => r.id === id);
          if (!target) return;
          target.name = typeof name === "string" ? name : "";
          target.updatedAt = Date.now();
        }),

      removeRoutine: (id) =>
        set((state) => {
          if (!Array.isArray(state.routines)) return;
          state.routines = state.routines.filter((r) => r.id !== id);
        }),

      resetTrainingRoutines: () => set({ routines: [] }),
    })),
    {
      name: STORAGE_KEYS.TRAINING_ROUTINES,
      version: 1,
      storage: createJSONStorage(() => createGlobalStorage()),
      partialize: (state) => ({ routines: state.routines }),
      merge: (persisted, current) => ({
        ...current,
        routines: readPersistedRoutines(persisted),
      }),
      onRehydrateStorage: () => (state, error) => {
        if (error) return;
        state?.setHydrated?.(true);
      },
    },
  ),
);

export const selectTrainingRoutinesList = (state: TrainingRoutineState) =>
  state.routines;
export const selectTrainingRoutinesIsHydrated = (state: TrainingRoutineState) =>
  state.isHydrated;
export const selectTrainingRoutinesActions = (state: TrainingRoutineState) => ({
  upsertRoutine: state.upsertRoutine,
  renameRoutine: state.renameRoutine,
  removeRoutine: state.removeRoutine,
  resetTrainingRoutines: state.resetTrainingRoutines,
});
