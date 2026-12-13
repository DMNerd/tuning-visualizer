import { useCallback, useEffect } from "react";
import { useLatest, useMountedState } from "@shared/hooks/stateHooks";
import { useShallow } from "zustand/react/shallow";
import { slug } from "@features/export";
import i18n from "@shared/i18n";
import { withToastPromise } from "@shared/lib/toast";
import { isReadonlyArray } from "@shared/lib/isReadonlyArray";
import { toast } from "react-hot-toast";
import { showUndoToast } from "@shared/ui/undoToast";
import type { BoardMeta, StringMeta } from "@domain/meta/meta";
import {
  useInstrumentWorkflowStore,
  selectInstrumentWorkflowActions,
  selectWorkflowEditorState,
  selectWorkflowManagerOpen,
  selectWorkflowPendingPresetName,
  type CustomTuningPack,
} from "@features/instrument/store/useInstrumentWorkflowStore";
import { resolvePackKey } from "@features/instrument/model/packNaming";
import type {
  SaveCustomTuningOptions,
  TuningIO,
} from "@features/instrument/hooks/useTuningIO";

export type CustomTuningPacksInput = {
  getCurrentTuningPack: TuningIO["getCurrentTuningPack"];
  saveCustomTuning: TuningIO["saveCustomTuning"];
  deleteCustomTuning: TuningIO["deleteCustomTuning"];
  tuning: string[];
  stringMeta: StringMeta[] | null;
  boardMeta: BoardMeta | null;
  customTunings: readonly CustomTuningPack[];
  customPresetNames: readonly string[];
  selectedPreset: string;
  queuePresetByName: (name: string | null) => void;
};

export type CustomPackEditor = ReturnType<typeof useCustomTuningPacks>;

export function useCustomTuningPacks({
  getCurrentTuningPack,
  saveCustomTuning,
  deleteCustomTuning,
  tuning,
  stringMeta,
  boardMeta,
  customTunings,
  customPresetNames,
  selectedPreset,
  queuePresetByName,
}: CustomTuningPacksInput) {
  const editorState = useInstrumentWorkflowStore(selectWorkflowEditorState);
  const isManagerOpen = useInstrumentWorkflowStore(selectWorkflowManagerOpen);
  const pendingPresetName = useInstrumentWorkflowStore(
    selectWorkflowPendingPresetName,
  );
  const { setEditorState, setManagerOpen, setPendingPresetName } =
    useInstrumentWorkflowStore(useShallow(selectInstrumentWorkflowActions));

  const getCurrentTuningPackRef = useLatest(getCurrentTuningPack);
  const saveCustomTuningRef = useLatest(saveCustomTuning);
  const deleteCustomTuningRef = useLatest(deleteCustomTuning);
  const queuePresetByNameRef = useLatest(queuePresetByName);

  const isMounted = useMountedState();

  const openCreate = useCallback(() => {
    if (typeof getCurrentTuningPackRef.current !== "function") return;
    const pack = getCurrentTuningPackRef.current(tuning, stringMeta, boardMeta);
    setEditorState({
      mode: "create",
      initialPack: pack,
      originalName: null,
    });
  }, [boardMeta, stringMeta, tuning, getCurrentTuningPackRef, setEditorState]);

  const openEditSelected = useCallback(() => {
    if (!selectedPreset) return;
    if (!Array.isArray(customPresetNames)) return;
    if (!customPresetNames.includes(selectedPreset)) return;

    const existing = isReadonlyArray<CustomTuningPack>(customTunings)
      ? customTunings.find((pack) => pack?.name === selectedPreset)
      : null;
    if (!existing) return;

    setEditorState({
      mode: "edit",
      initialPack: existing,
      originalName: existing.name,
    });
  }, [selectedPreset, customPresetNames, customTunings, setEditorState]);

  const openManager = useCallback(() => {
    setManagerOpen(true);
  }, [setManagerOpen]);

  const closeManager = useCallback(() => {
    setManagerOpen(false);
  }, [setManagerOpen]);

  const editFromManager = useCallback(
    (pack: CustomTuningPack | null | undefined) => {
      if (!pack) return;
      const name = typeof pack?.name === "string" ? pack.name : null;
      setEditorState({
        mode: "edit",
        initialPack: pack,
        originalName: name,
      });
      setManagerOpen(false);
    },
    [setEditorState, setManagerOpen],
  );

  const deletePack = useCallback(
    (target: unknown) => {
      if (typeof deleteCustomTuningRef.current !== "function") return false;
      if (typeof target === "string" && !target.trim()) return false;
      if (!target) return false;

      const key = slug(resolvePackKey(target));
      const before = useInstrumentWorkflowStore.getState().customTunings;
      try {
        deleteCustomTuningRef.current(target);
      } catch {
        toast.error(i18n.t("packs.removeError"), {
          id: `delete-custom-${key}`,
        });
        return false;
      }
      const after = useInstrumentWorkflowStore.getState().customTunings;
      if (isMounted()) {
        queuePresetByNameRef.current?.(null);
        setPendingPresetName(null);
      }

      const removed = before.filter((pack) => !after.includes(pack));
      showUndoToast(
        i18n.t("packs.removeSuccess"),
        () =>
          useInstrumentWorkflowStore.getState().updateCustomTunings((current) =>
            // Untouched since the delete: put the list back as it was.
            current === after
              ? before
              : [
                  ...current,
                  ...removed.filter((pack) => !current.includes(pack)),
                ],
          ),
        `delete-custom-${key}`,
      );
      return true;
    },
    [
      deleteCustomTuningRef,
      isMounted,
      queuePresetByNameRef,
      setPendingPresetName,
    ],
  );

  const cancelEditor = useCallback(() => {
    setEditorState(null);
  }, [setEditorState]);

  const submitEditor = useCallback(
    async (pack: CustomTuningPack, options: SaveCustomTuningOptions = {}) => {
      const replaceName =
        options?.replaceName ?? editorState?.originalName ?? undefined;
      const mode = editorState?.mode === "edit" ? "edit" : "create";

      const saved = await withToastPromise(
        () => saveCustomTuningRef.current(pack, { replaceName }),
        {
          loading:
            mode === "edit"
              ? i18n.t("packs.updateLoading")
              : i18n.t("packs.saveLoading"),
          success:
            mode === "edit"
              ? i18n.t("packs.updateSuccess")
              : i18n.t("packs.createSuccess"),
          error: i18n.t("packs.saveError"),
        },
        "save-custom-pack",
      );

      if (!isMounted()) return saved;

      const nextName = saved?.name ?? pack?.name ?? null;
      queuePresetByNameRef.current?.(nextName);
      setPendingPresetName(nextName);
      setEditorState(null);
      return saved;
    },
    [
      editorState,
      isMounted,
      saveCustomTuningRef,
      queuePresetByNameRef,
      setEditorState,
      setPendingPresetName,
    ],
  );

  useEffect(() => {
    if (!pendingPresetName) return;
    if (pendingPresetName === selectedPreset) {
      setPendingPresetName(null);
      return;
    }
    if (!Array.isArray(customPresetNames)) return;
    if (!customPresetNames.includes(pendingPresetName)) return;

    queuePresetByNameRef.current?.(pendingPresetName);
    setPendingPresetName(null);
  }, [
    customPresetNames,
    pendingPresetName,
    selectedPreset,
    queuePresetByNameRef,
    setPendingPresetName,
  ]);

  return {
    editorState,
    isManagerOpen,
    openCreate,
    openEditSelected,
    openManager,
    closeManager,
    editFromManager,
    deletePack,
    submitEditor,
    cancelEditor,
    pendingPresetName,
    setPendingPresetName,
  };
}
