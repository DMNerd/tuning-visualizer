import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import { STORAGE_KEYS } from "@shared/lib/storage/storageKeys";
import {
  createGlobalStorage,
  readLegacyJSON,
} from "@shared/lib/storage/scopedStorage";
import {
  makeImmerSetters,
  type SetterFunction,
} from "@shared/lib/makeImmerSetters";
import {
  applyValueOrUpdaterOnDraft,
  type ValueOrUpdater,
} from "@shared/lib/applyValueOrUpdaterOnDraft";
import { isPlainObject } from "@shared/lib/object";
import type { TuningPack } from "@features/export/model/schema";

export type CustomTuningPack = TuningPack;

export type PackEditorMode = "create" | "edit";

export type PackEditorState = {
  mode: PackEditorMode;
  initialPack?: CustomTuningPack;
  originalName?: string | null;
};

type WorkflowSettableState = {
  selectedPreset: string;
  queuedPresetName: string | null;
  editorState: PackEditorState | null;
  isManagerOpen: boolean;
  pendingPresetName: string | null;
};

export type InstrumentWorkflowData = WorkflowSettableState & {
  customTunings: CustomTuningPack[];
  _rehydrateRevision: number;
};

const WORKFLOW_SETTER_NAMES = {
  selectedPreset: "setSelectedPreset",
  queuedPresetName: "setQueuedPresetName",
  editorState: "setEditorState",
  isManagerOpen: "setManagerOpen",
  pendingPresetName: "setPendingPresetName",
} as const;

type WorkflowSetters = {
  [
    K in keyof typeof WORKFLOW_SETTER_NAMES as (typeof WORKFLOW_SETTER_NAMES)[K]
  ]: SetterFunction<WorkflowSettableState, K>;
};

export type InstrumentWorkflowActions = WorkflowSetters & {
  setCustomTunings: (
    valueOrUpdater: ValueOrUpdater<CustomTuningPack[]>,
  ) => void;
  updateCustomTunings: (
    draftUpdater: ValueOrUpdater<CustomTuningPack[]>,
  ) => void;
  touchWorkflowState: () => void;
  resetWorkflow: () => void;
};

export type InstrumentWorkflowState = InstrumentWorkflowData &
  InstrumentWorkflowActions;

type WorkflowPersistedState = { customTunings: CustomTuningPack[] };

// Stored packs are unvalidated; useTuningIO upgrades legacy shapes on load.
function isStoredPackArray(value: unknown): value is CustomTuningPack[] {
  return Array.isArray(value);
}

function readLegacyCustomTunings(): CustomTuningPack[] | null {
  const parsed = readLegacyJSON(STORAGE_KEYS.CUSTOM_TUNINGS);
  return isStoredPackArray(parsed) ? parsed : null;
}

let didHydrateLegacyWorkflowPayload = false;

export const useInstrumentWorkflowStore = create<InstrumentWorkflowState>()(
  persist(
    immer((set) => {
      const setWithDraft = (updater: (draft: WorkflowSettableState) => void) =>
        set((state) => {
          updater(state);
        });
      const baseSetters = makeImmerSetters<
        WorkflowSettableState,
        typeof WORKFLOW_SETTER_NAMES
      >(setWithDraft, WORKFLOW_SETTER_NAMES);
      return {
        customTunings: [],
        _rehydrateRevision: 0,
        selectedPreset: "Factory default",
        queuedPresetName: null,
        editorState: null,
        isManagerOpen: false,
        pendingPresetName: null,

        setCustomTunings: (valueOrUpdater) =>
          set((state) => {
            applyValueOrUpdaterOnDraft(state, "customTunings", valueOrUpdater);
          }),
        updateCustomTunings: (draftUpdater) =>
          set((state) => {
            applyValueOrUpdaterOnDraft(state, "customTunings", draftUpdater);
          }),
        touchWorkflowState: () =>
          set((state) => {
            state._rehydrateRevision += 1;
          }),
        resetWorkflow: () =>
          set({
            customTunings: [],
            selectedPreset: "Factory default",
            queuedPresetName: null,
            editorState: null,
            isManagerOpen: false,
            pendingPresetName: null,
          }),
        ...baseSetters,
      };
    }),
    {
      name: STORAGE_KEYS.CUSTOM_TUNINGS,
      version: 1,
      storage: createJSONStorage(() => createGlobalStorage()),
      migrate: (persistedState) => {
        if (Array.isArray(persistedState)) {
          didHydrateLegacyWorkflowPayload = true;
          return { customTunings: persistedState };
        }
        return persistedState;
      },
      partialize: (state): WorkflowPersistedState => ({
        customTunings: state.customTunings,
      }),
      merge: (persisted, current) => {
        const legacyTunings = readLegacyCustomTunings();
        if (!persisted && Array.isArray(legacyTunings)) {
          didHydrateLegacyWorkflowPayload = true;
        }
        return {
          ...current,
          customTunings: isStoredPackArray(persisted)
            ? persisted
            : isPlainObject(persisted) &&
                isStoredPackArray(persisted.customTunings)
              ? persisted.customTunings
              : legacyTunings || [],
        };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error || !state || !didHydrateLegacyWorkflowPayload) return;
        didHydrateLegacyWorkflowPayload = false;
        state.touchWorkflowState();
      },
    },
  ),
);

export const selectInstrumentWorkflowState = (
  state: InstrumentWorkflowState,
) => ({
  customTunings: state.customTunings,
  selectedPreset: state.selectedPreset,
  queuedPresetName: state.queuedPresetName,
  editorState: state.editorState,
  isManagerOpen: state.isManagerOpen,
  pendingPresetName: state.pendingPresetName,
});

export const selectInstrumentWorkflowActions = (
  state: InstrumentWorkflowState,
) => ({
  setCustomTunings: state.setCustomTunings,
  updateCustomTunings: state.updateCustomTunings,
  setSelectedPreset: state.setSelectedPreset,
  setQueuedPresetName: state.setQueuedPresetName,
  setEditorState: state.setEditorState,
  setManagerOpen: state.setManagerOpen,
  setPendingPresetName: state.setPendingPresetName,
  resetWorkflow: state.resetWorkflow,
});

export const selectWorkflowCustomTunings = (state: InstrumentWorkflowState) =>
  state.customTunings;
export const selectWorkflowSelectedPreset = (state: InstrumentWorkflowState) =>
  state.selectedPreset;
export const selectWorkflowQueuedPresetName = (
  state: InstrumentWorkflowState,
) => state.queuedPresetName;
export const selectWorkflowEditorState = (state: InstrumentWorkflowState) =>
  state.editorState;
export const selectWorkflowManagerOpen = (state: InstrumentWorkflowState) =>
  state.isManagerOpen;
export const selectWorkflowPendingPresetName = (
  state: InstrumentWorkflowState,
) => state.pendingPresetName;
