import { ErrorBoundary } from "react-error-boundary";

import ErrorFallback from "@shared/ui/ErrorFallback";
import InstrumentControls from "@features/instrument/components/InstrumentControls";
import type {
  InstrumentControlModel,
  InstrumentPanelReset,
  InstrumentPanelState,
} from "@features/instrument/model/controlModel";

export type InstrumentPanelContainerProps = {
  state: Pick<
    InstrumentPanelState,
    "strings" | "frets" | "systemId" | "systemDivisions"
  >;
  controlModel: InstrumentControlModel;
  reset: InstrumentPanelReset;
};

export default function InstrumentPanelContainer({
  state,
  controlModel,
  reset,
}: InstrumentPanelContainerProps) {
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      resetKeys={[state.strings, state.frets, state.systemId]}
      onReset={() => {
        reset.resetInstrumentFactory(state.systemDivisions);
      }}
    >
      <InstrumentControls
        state={controlModel.state}
        actions={controlModel.actions}
        meta={controlModel.meta}
      />
    </ErrorBoundary>
  );
}
