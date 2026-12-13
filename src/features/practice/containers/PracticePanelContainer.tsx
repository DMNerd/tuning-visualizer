import { ErrorBoundary } from "react-error-boundary";
import { useTranslation } from "react-i18next";

import ErrorFallback from "@shared/ui/ErrorFallback";
import { InspectorDivider, InspectorPanel } from "@shared/ui/Inspector";
import MetronomeControls from "@features/practice/components/MetronomeControls";
import { TrainingRoutinesControls } from "@features/training";
import type { TrainingRoutinesControlsProps } from "@features/training/components/TrainingRoutinesControls";
import type { MetronomeControlModel } from "@features/practice/model/controlModel";
import type { MetronomePrefs } from "@shared/config/appDefaults";

export interface PracticePanelContainerProps {
  metronome: Pick<MetronomePrefs, "bpm" | "timeSig" | "subdivision"> & {
    isPlaying: boolean;
  };
  controlModel: MetronomeControlModel;
  reset: { resetPracticeCounters: () => void };
  routinePlayback?: TrainingRoutinesControlsProps["routinePlayback"];
  routineLiveDefaults?: TrainingRoutinesControlsProps["liveDefaults"];
}

export default function PracticePanelContainer({
  metronome,
  controlModel,
  reset,
  routinePlayback,
  routineLiveDefaults,
}: PracticePanelContainerProps) {
  const { t } = useTranslation();
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      resetKeys={[
        metronome.bpm,
        metronome.timeSig,
        metronome.subdivision,
        metronome.isPlaying,
      ]}
      onReset={reset.resetPracticeCounters}
    >
      <InspectorPanel id="metronome-controls" title={t("practice.title")}>
        <MetronomeControls
          state={controlModel.state}
          actions={controlModel.actions}
          meta={controlModel.meta}
        />
        <InspectorDivider />
        <TrainingRoutinesControls
          routinePlayback={routinePlayback}
          liveDefaults={routineLiveDefaults}
        />
      </InspectorPanel>
    </ErrorBoundary>
  );
}
