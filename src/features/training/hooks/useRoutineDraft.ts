import { useCallback, useState } from "react";
import {
  createEmptyRoutine,
  createEmptyScaleBlock,
  type Routine,
  type RoutineScaleBlock,
  type RoutineStartBlock,
} from "@features/training/model/routine";

export type RoutineDraftPatch = Partial<Omit<Routine, "id" | "createdAt">>;
export type RoutineStartBlockDefaults = Partial<
  Pick<RoutineStartBlock, "systemId" | "strings" | "presetName">
>;
export type ScaleBlockMoveDirection = "up" | "down";

function touch(patch: RoutineDraftPatch) {
  return { ...patch, updatedAt: Date.now() };
}

export function useRoutineDraft(
  initialRoutine?: Routine | null,
  liveStartBlockDefaults?: RoutineStartBlockDefaults | null,
) {
  const [draft, setDraft] = useState<Routine>(
    () =>
      initialRoutine ??
      createEmptyRoutine(
        liveStartBlockDefaults?.systemId,
        liveStartBlockDefaults?.strings,
        liveStartBlockDefaults?.presetName,
      ),
  );

  // patchFn receives the current draft and returns either a partial patch to
  // merge (with updatedAt bumped) or a falsy value to signal "no change".
  const patchDraft = useCallback(
    (patchFn: (draft: Routine) => RoutineDraftPatch | null) => {
      setDraft((d) => {
        const patch = patchFn(d);
        return patch ? { ...d, ...touch(patch) } : d;
      });
    },
    [],
  );

  const loadDraft = useCallback((routine?: Routine | null) => {
    setDraft(routine ?? createEmptyRoutine());
  }, []);

  const resetDraft = useCallback(
    (systemId?: string, strings?: number, presetName?: string) => {
      setDraft(createEmptyRoutine(systemId, strings, presetName));
    },
    [],
  );

  const renameDraft = useCallback(
    (name: string) => patchDraft(() => ({ name })),
    [patchDraft],
  );

  const setStartBlock = useCallback(
    (patch: Partial<RoutineStartBlock>) =>
      patchDraft((d) => ({ startBlock: { ...d.startBlock, ...patch } })),
    [patchDraft],
  );

  const addScaleBlock = useCallback(
    () => patchDraft((d) => ({ steps: [...d.steps, createEmptyScaleBlock()] })),
    [patchDraft],
  );

  const updateScaleBlock = useCallback(
    (id: string, patch: Partial<Omit<RoutineScaleBlock, "id">>) =>
      patchDraft((d) => ({
        steps: d.steps.map((step) =>
          step.id === id ? { ...step, ...patch } : step,
        ),
      })),
    [patchDraft],
  );

  const removeScaleBlock = useCallback(
    (id: string) =>
      patchDraft((d) => ({ steps: d.steps.filter((step) => step.id !== id) })),
    [patchDraft],
  );

  const moveScaleBlock = useCallback(
    (id: string, direction: ScaleBlockMoveDirection) =>
      patchDraft((d) => {
        const index = d.steps.findIndex((step) => step.id === id);
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (index < 0 || targetIndex < 0 || targetIndex >= d.steps.length) {
          return null;
        }
        const steps = [...d.steps];
        [steps[index], steps[targetIndex]] = [steps[targetIndex], steps[index]];
        return { steps };
      }),
    [patchDraft],
  );

  // Drag and drop: move a block straight to another position.
  const moveScaleBlockTo = useCallback(
    (id: string, targetIndex: number) =>
      patchDraft((d) => {
        const index = d.steps.findIndex((step) => step.id === id);
        if (index < 0 || index === targetIndex) return null;
        if (targetIndex < 0 || targetIndex >= d.steps.length) return null;
        const steps = [...d.steps];
        const [moved] = steps.splice(index, 1);
        steps.splice(targetIndex, 0, moved);
        return { steps };
      }),
    [patchDraft],
  );

  return {
    draft,
    loadDraft,
    resetDraft,
    renameDraft,
    setStartBlock,
    addScaleBlock,
    updateScaleBlock,
    removeScaleBlock,
    moveScaleBlock,
    moveScaleBlockTo,
  };
}
