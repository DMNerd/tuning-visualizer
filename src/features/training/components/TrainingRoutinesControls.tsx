import { useCallback, useState } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  inspectorActionClass,
  inspectorCardClass,
  inspectorLabelClass,
} from "@shared/ui/inspectorStyles";
import {
  selectActiveRoutine,
  useRoutinePlaybackStore,
} from "@features/training/store/useRoutinePlaybackStore";
import { useTrainingRoutineStore } from "@features/training/store/useTrainingRoutineStore";
import {
  formatDuration,
  routineSeconds,
} from "@features/training/model/routineDuration";
import RoutineBuilderModal from "@features/training/components/RoutineBuilderModal";
import { useRoutineBuilderStore } from "@features/training/store/useRoutineBuilderStore";
import { useTrainingRoutineUrlHydration } from "@features/training/hooks/useTrainingRoutineUrlHydration";
import type { RoutinePlaybackControls } from "@features/training/hooks/useRoutinePlayback";
import type {
  Routine,
  RoutineLiveDefaults,
} from "@features/training/model/routine";

export interface TrainingRoutinesControlsProps {
  routinePlayback?: Partial<
    Pick<RoutinePlaybackControls, "play" | "stop">
  > | null;
  liveDefaults?: RoutineLiveDefaults | null;
}

// The running routine, or what's saved; playback lives in the transport.
function RoutineSummary() {
  const { t } = useTranslation();
  const activeRoutine = useRoutinePlaybackStore(selectActiveRoutine);
  const stepIndex = useRoutinePlaybackStore((state) => state.stepIndex);
  const savedCount = useTrainingRoutineStore((state) => state.routines.length);

  return (
    <div className={clsx(inspectorCardClass, "gap-1")} aria-live="polite">
      {activeRoutine ? (
        <>
          <span className="text-[12.5px] text-fg">
            <b>{activeRoutine.name || t("training.untitled")}</b>
            {` · ${t("training.blockCount", { count: activeRoutine.steps.length })} · ${t("training.approx", { time: formatDuration(routineSeconds(activeRoutine)) })}`}
          </span>
          <span className="text-[11.5px] text-muted">
            {t("training.playingBlock", {
              current: stepIndex + 1,
              total: activeRoutine.steps.length,
            })}
          </span>
        </>
      ) : (
        <>
          <span className="text-[12.5px] text-fg">
            <b>{t("training.noneRunning")}</b>
            {` · ${t("training.savedCount", { count: savedCount })}`}
          </span>
          <span className="text-[11.5px] text-muted">
            {t("training.idleHint")}
          </span>
        </>
      )}
    </div>
  );
}

export default function TrainingRoutinesControls({
  routinePlayback,
  liveDefaults,
}: TrainingRoutinesControlsProps) {
  const { t } = useTranslation();
  const isBuilderOpen = useRoutineBuilderStore((state) => state.isOpen);
  const openBuilder = useRoutineBuilderStore((state) => state.open);
  const closeBuilder = useRoutineBuilderStore((state) => state.close);
  const [importedRoutine, setImportedRoutine] = useState<Routine | null>(null);

  const onRoutineImported = useCallback(
    (routine: Routine) => {
      setImportedRoutine(routine);
      openBuilder();
    },
    [openBuilder],
  );

  useTrainingRoutineUrlHydration({ onRoutineImported });

  return (
    <div
      id="training-routines-controls"
      className="flex min-w-0 flex-col gap-2"
    >
      <span className={inspectorLabelClass}>{t("training.sectionTitle")}</span>
      <RoutineSummary />
      <button
        type="button"
        className={inspectorActionClass()}
        onClick={openBuilder}
        aria-haspopup="dialog"
      >
        {t("training.openBuilder")}
      </button>
      <RoutineBuilderModal
        isOpen={isBuilderOpen}
        onClose={closeBuilder}
        initialRoutine={importedRoutine}
        onConsumedInitialRoutine={() => setImportedRoutine(null)}
        routinePlayback={routinePlayback}
        liveDefaults={liveDefaults}
      />
    </div>
  );
}
