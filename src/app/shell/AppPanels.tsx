import { InstrumentPanelContainer } from "@features/instrument";
import { ChordPanelContainer, ScalePanelContainer } from "@features/theory";
import { PracticePanelContainer } from "@features/practice";
import { DisplayControls } from "@features/display";
import {
  CustomTuningModalsContainer,
  ExportPanelContainer,
  ShareModalContainer,
} from "@features/export";
import type { ReactNode } from "react";
import HotkeysCheatsheet from "@shared/ui/HotkeysCheatsheet";
import { SafeSection } from "@shared/ui";
import type { ToolId } from "@app/shell/useShellStore";
import type { DisplayPrefs } from "@shared/config/appDefaults";
import type { InstrumentPanelContainerProps } from "@features/instrument/containers/InstrumentPanelContainer";
import type { TheoryPanelContainerProps } from "@features/theory/containers/TheoryPanelContainer";
import type { PracticePanelContainerProps } from "@features/practice/containers/PracticePanelContainer";
import type { DisplayControlModel } from "@features/display/model/controlModel";
import type { ExportPanelContainerProps } from "@features/export/containers/ExportPanelContainer";
import type { CustomTuningModalsContainerProps } from "@features/export/containers/CustomTuningModalsContainer";

export interface AppPanelsProps {
  activeTool: ToolId;
  instrumentPanel: Omit<InstrumentPanelContainerProps, "controlModel">;
  instrumentControlModel: InstrumentPanelContainerProps["controlModel"];
  theoryPanel: TheoryPanelContainerProps;
  practicePanel: Omit<
    PracticePanelContainerProps,
    "controlModel" | "routinePlayback" | "routineLiveDefaults"
  >;
  metronomeControlModel: PracticePanelContainerProps["controlModel"];
  displayPrefs: DisplayPrefs;
  resetDisplay: () => void;
  displayControlModel: DisplayControlModel;
  exportPanel: ExportPanelContainerProps;
  routinePlayback: PracticePanelContainerProps["routinePlayback"];
  routineLiveDefaults: PracticePanelContainerProps["routineLiveDefaults"];
  resetAll?: (options?: { confirm?: boolean }) => Promise<void>;
}

export interface AppModalsProps {
  modalPanel: CustomTuningModalsContainerProps;
  sharePanel: ExportPanelContainerProps;
}

function ToolPane({
  tool,
  activeTool,
  children,
}: {
  tool: ToolId;
  activeTool: ToolId;
  children: ReactNode;
}) {
  const active = tool === activeTool;
  return (
    <div hidden={!active} className={active ? "min-w-0" : "hidden"}>
      {children}
    </div>
  );
}

// Every panel stays mounted so drafts and local state survive tab switches.
export function AppPanels({
  activeTool,
  instrumentPanel,
  instrumentControlModel,
  theoryPanel,
  practicePanel,
  metronomeControlModel,
  displayPrefs,
  resetDisplay,
  displayControlModel,
  exportPanel,
  routinePlayback,
  routineLiveDefaults,
  resetAll,
}: AppPanelsProps) {
  return (
    <>
      <ToolPane tool="instrument" activeTool={activeTool}>
        <InstrumentPanelContainer
          {...instrumentPanel}
          controlModel={instrumentControlModel}
        />
      </ToolPane>
      <ToolPane tool="scale" activeTool={activeTool}>
        <ScalePanelContainer
          {...theoryPanel}
          accidental={displayControlModel.state.accidental}
          setAccidental={displayControlModel.actions.setAccidental}
        />
      </ToolPane>
      <ToolPane tool="chord" activeTool={activeTool}>
        <ChordPanelContainer {...theoryPanel} />
      </ToolPane>
      <ToolPane tool="practice" activeTool={activeTool}>
        <PracticePanelContainer
          {...practicePanel}
          controlModel={metronomeControlModel}
          routinePlayback={routinePlayback}
          routineLiveDefaults={routineLiveDefaults}
        />
      </ToolPane>
      <ToolPane tool="display" activeTool={activeTool}>
        <SafeSection
          resetKeys={[displayPrefs]}
          onReset={() => {
            resetDisplay();
          }}
        >
          <DisplayControls
            state={displayControlModel.state}
            actions={displayControlModel.actions}
            meta={displayControlModel.meta}
            onResetAll={
              resetAll ? () => void resetAll({ confirm: true }) : undefined
            }
          />
        </SafeSection>
      </ToolPane>
      <ToolPane tool="share" activeTool={activeTool}>
        <ExportPanelContainer {...exportPanel} />
      </ToolPane>
    </>
  );
}

export function AppModals({ modalPanel, sharePanel }: AppModalsProps) {
  return (
    <>
      <CustomTuningModalsContainer {...modalPanel} />
      <ShareModalContainer {...sharePanel} />
      <HotkeysCheatsheet />
    </>
  );
}
