import { useCallback, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useDisplayState } from "@features/display";
import {
  downloadPNG,
  downloadSVG,
  printFretboard,
  useExportCustomTuningDomain,
} from "@features/export";
import { useInstrumentDomain } from "@features/instrument";
import { usePracticeMetronomeDomain } from "@features/practice";
import { useOpenerLink, useUrlShareHydration } from "@features/share";
import { useTheoryDomain } from "@features/theory";
import { useRoutinePlayback } from "@features/training";
import { PanelHeader } from "@shared/ui";
import { confirm } from "@shared/ui/confirm";
import { useDialogStore } from "@shared/store/useDialogStore";
import { TUNINGS } from "@domain/theory/tuning";
import { PRESET_TUNING_META } from "@domain/presets/presets";
import { DEFAULT_TUNINGS, PRESET_TUNINGS } from "@domain/presets/presetState";
import {
  DISPLAY_DEFAULTS,
  getFactoryFrets,
  METRONOME_DEFAULTS,
  ROOT_DEFAULT,
  SCALE_DEFAULT,
  SYSTEM_DEFAULT,
} from "@shared/config/appDefaults";

import AppLayout from "@app/shell/AppLayout";
import { AppModals, AppPanels } from "@app/shell/AppPanels";
import ContextBreadcrumb from "@app/shell/ContextBreadcrumb";
import StageShell from "@app/shell/StageShell";
import ToolRail from "@app/shell/ToolRail";
import PhoneTopBar from "@app/shell/PhoneTopBar";
import TransportBar, { TransportPill } from "@app/shell/TransportBar";
import { TOOL_LABEL_KEYS, useShellStore } from "@app/shell/useShellStore";
import { usePhoneLayout } from "@app/shell/usePhoneLayout";
import CommandPaletteContainer from "@app/shell/palette/CommandPaletteContainer";
import PaletteButton from "@app/shell/palette/PaletteButton";
import ToastProvider from "@app/providers/ToastProvider";
import { useAppOrchestration } from "@app/hooks/useAppOrchestration";
import { useAppPanelModels } from "@app/hooks/useAppPanelModels";

export default function App() {
  const { t } = useTranslation();
  const activeTool = useShellStore((state) => state.activeTool);
  const setActiveTool = useShellStore((state) => state.setActiveTool);
  const toggleTool = useShellStore((state) => state.toggleTool);
  const inspectorOpen = useShellStore((state) => state.inspectorOpen);
  const setInspectorOpen = useShellStore((state) => state.setInspectorOpen);
  const closeInspector = useCallback(
    () => setInspectorOpen(false),
    [setInspectorOpen],
  );
  const isPhone = usePhoneLayout();
  const showDialog = useDialogStore((state) => state.showDialog);
  const boardRef = useRef<SVGSVGElement>(null);

  const {
    display: {
      prefs: displayPrefs,
      setPrefs: setDisplayPrefs,
      resetPrefs: resetDisplayPrefs,
      setters: displaySetters,
    },
    themeState,
    stage: stageState,
  } = useDisplayState(DISPLAY_DEFAULTS);
  const { value: theme, setTheme } = themeState;
  const { stageRef, isFs, toggleFs } = stageState;

  const theoryDomain = useTheoryDomain({
    tunings: TUNINGS,
    defaultSystemId: SYSTEM_DEFAULT,
    defaultRoot: ROOT_DEFAULT,
    accidental: displayPrefs.accidental,
    noteNaming: displayPrefs.noteNaming,
    defaultScale: SCALE_DEFAULT,
  });

  const instrumentDomain = useInstrumentDomain({
    system: theoryDomain.system.system,
    sysNames: theoryDomain.system.sysNames,
    systemId: theoryDomain.system.systemId,
    setSystemId: theoryDomain.system.setSystemId,
    tunings: TUNINGS,
    factory: getFactoryFrets,
    presetMeta: PRESET_TUNING_META,
    defaultTunings: DEFAULT_TUNINGS,
    presetTunings: PRESET_TUNINGS,
    noteNaming: displayPrefs.noteNaming,
  });
  const { instrumentState, instrumentDerived, capo } = instrumentDomain;
  const { tuning, stringMeta, boardMeta } = instrumentState;
  const { drawFrets } = instrumentDerived;

  const practiceDomain = usePracticeMetronomeDomain({
    metronomeDefaults: METRONOME_DEFAULTS,
    randomizeConfig: {
      sysNames: theoryDomain.system.sysNames,
      scaleOptions: theoryDomain.scale.scaleOptions,
      setRoot: theoryDomain.system.setRoot,
      setScale: theoryDomain.scale.setScale,
      selectedRoot: theoryDomain.system.root,
      selectedScale: theoryDomain.scale.scale,
    },
  });

  const routinePlayback = useRoutinePlayback({
    theoryDomain,
    instrumentDomain,
    startMetronome: practiceDomain.metronome.engine.start,
    stopMetronome: practiceDomain.metronome.engine.stop,
    subscribeBeat: practiceDomain.metronome.engine.subscribeBeat,
  });

  const isSettled = useUrlShareHydration({
    theoryDomain,
    instrumentDomain,
  });
  useOpenerLink({ theoryDomain, instrumentDomain, isSettled });

  // Lets a freshly opened routine builder seed its Start block from what's
  // actually loaded right now, and render root labels in the app's current
  // accidental/note-naming style, instead of always defaulting to the
  // factory tuning system in sharp/English spelling.
  const routineLiveDefaults = useMemo(
    () => ({
      systemId: theoryDomain.system.systemId,
      strings: instrumentState.strings,
      presetName: instrumentDomain.presets.selectedPreset,
      accidental: displayPrefs.accidental,
      noteNaming: displayPrefs.noteNaming,
    }),
    [
      theoryDomain.system.systemId,
      instrumentState.strings,
      instrumentDomain.presets.selectedPreset,
      displayPrefs.accidental,
      displayPrefs.noteNaming,
    ],
  );

  const orchestration = useAppOrchestration({
    displayPrefs,
    setDisplayPrefs,
    resetDisplayPrefs,
    setTheme,
    toggleFs,
    theorySystem: theoryDomain.system,
    theoryScale: theoryDomain.scale,
    theoryChord: theoryDomain.chord,
    instrumentActions: instrumentDomain.instrumentActions,
    instrumentPresets: instrumentDomain.presets,
    instrumentCapo: instrumentDomain.capo,
    instrumentFrets: instrumentDomain.fretsSlice,
    customPackEditor: instrumentDomain.customPackEditor,
    practiceActions: practiceDomain.practiceActions,
    practiceMetronome: practiceDomain.metronome,
    practiceReset: practiceDomain.reset,
    confirm,
  });
  const { resetInstrumentFactory, resetDisplay, resetAll, resetMusicalState } =
    orchestration.resets;

  const {
    instrumentPanel,
    instrumentControlModel,
    theoryPanel,
    practicePanel,
    metronomeControlModel,
    displayControlModel,
    shareState,
  } = useAppPanelModels({
    theoryDomain,
    practiceDomain,
    instrumentDomain,
    resetInstrumentFactory,
    resetMusicalState,
    displayPrefs,
    displaySetters,
  });

  const exportCustomDomain = useExportCustomTuningDomain({
    boardRef,
    shareState,
    tunings: TUNINGS,
    instrumentModel: instrumentControlModel,
    root: theoryDomain.system.root,
    scale: theoryDomain.scale.scale,
    accidental: displayPrefs.accidental,
    noteNaming: displayPrefs.noteNaming,
    strings: instrumentState.strings,
    systemId: theoryDomain.system.systemId,
    tuning,
    stringMeta,
    boardMeta,
    showChord: theoryDomain.chord.showChord,
    chordRoot:
      theoryPanel.controlModel.meta.transposedChordRoot ??
      theoryDomain.chord.chordRoot,
    chordType: theoryDomain.chord.chordType,
    customTunings: instrumentDomain.customTunings,
    customPackEditor: instrumentDomain.customPackEditor,
    exporters: { downloadPNG, downloadSVG, printFretboard },
  });

  const { chordType, showChord, setChordType, setShowChord } =
    theoryDomain.chord;
  const selectChordType = useCallback(
    (type: string) => {
      setChordType(type);
      setShowChord(true);
    },
    [setChordType, setShowChord],
  );
  const chordSymbol = showChord
    ? `${theoryPanel.controlModel.meta.transposedChordRoot ?? theoryDomain.chord.chordRoot}${chordType === "M" ? "" : chordType}`
    : null;

  const header = (
    <PanelHeader
      theme={theme}
      setTheme={setTheme}
      search={<PaletteButton />}
      actions={
        <button
          type="button"
          className="inline-flex h-[34px] shrink-0 cursor-pointer items-center justify-center rounded-control border-0 bg-root px-3.5 font-sans text-body font-semibold text-on-root transition-[filter] duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          aria-haspopup="dialog"
          onClick={() => showDialog("share")}
        >
          {t("shell.share")}
        </button>
      }
    >
      <ContextBreadcrumb
        strings={instrumentState.strings}
        presetName={instrumentDomain.presets.selectedPreset}
        systemId={theoryDomain.system.systemId}
        root={theoryDomain.system.root}
        scale={theoryDomain.scale.scale}
        chordSymbol={chordSymbol}
      />
    </PanelHeader>
  );
  const rail = (
    <ToolRail
      activeTool={activeTool}
      onSelect={isPhone ? toggleTool : setActiveTool}
      isPhone={isPhone}
      sheetOpen={inspectorOpen}
    />
  );
  const stage = useMemo(
    () => (
      <StageShell
        boardRef={boardRef}
        stageRef={stageRef}
        isFs={isFs}
        toggleFs={toggleFs}
        displayPrefs={displayPrefs}
        setShow={displaySetters.setShow}
        theoryDomain={theoryDomain}
        theoryPanel={theoryPanel}
        chordSymbol={chordSymbol}
        instrumentState={instrumentState}
        drawFrets={drawFrets}
        boardMeta={boardMeta}
        capo={capo}
        onResetCapo={orchestration.onResetCapo}
      />
    ),
    [
      boardRef,
      stageRef,
      isFs,
      toggleFs,
      displayPrefs,
      displaySetters.setShow,
      theoryDomain,
      theoryPanel,
      chordSymbol,
      instrumentState,
      drawFrets,
      boardMeta,
      capo,
      orchestration.onResetCapo,
    ],
  );

  const { actions: metronomeActions, meta: metronomeMeta } =
    metronomeControlModel;
  const phoneHeader = (
    <PhoneTopBar
      root={theoryDomain.system.root}
      scale={theoryDomain.scale.scale}
      presetName={instrumentDomain.presets.selectedPreset}
      systemId={theoryDomain.system.systemId}
      chordSymbol={chordSymbol}
      transport={
        <TransportPill
          toggleMetronome={metronomeActions.toggleMetronome}
          routinePlayback={routinePlayback}
        />
      }
    />
  );
  const transport = (
    <TransportBar
      actions={metronomeActions}
      timeSignatures={metronomeMeta.timeSignatures}
      routinePlayback={routinePlayback}
      accidental={displayPrefs.accidental}
      noteNaming={displayPrefs.noteNaming}
    />
  );

  const controls = useMemo(
    () => (
      <AppPanels
        activeTool={activeTool}
        instrumentPanel={instrumentPanel}
        instrumentControlModel={instrumentControlModel}
        theoryPanel={theoryPanel}
        practicePanel={practicePanel}
        metronomeControlModel={metronomeControlModel}
        displayPrefs={displayPrefs}
        resetDisplay={resetDisplay}
        displayControlModel={displayControlModel}
        resetAll={resetAll}
        exportPanel={exportCustomDomain.exportPanel}
        routinePlayback={routinePlayback}
        routineLiveDefaults={routineLiveDefaults}
      />
    ),
    [
      activeTool,
      instrumentPanel,
      instrumentControlModel,
      theoryPanel,
      practicePanel,
      metronomeControlModel,
      displayPrefs,
      resetDisplay,
      displayControlModel,
      resetAll,
      exportCustomDomain.exportPanel,
      routinePlayback,
      routineLiveDefaults,
    ],
  );

  const modals = (
    <>
      <AppModals
        modalPanel={exportCustomDomain.modalPanel}
        sharePanel={exportCustomDomain.exportPanel}
      />
      <CommandPaletteContainer
        scales={theoryDomain.scale.scaleOptions}
        currentScale={theoryDomain.scale.scale}
        onSelectScale={theoryDomain.scale.setScale}
        presetNames={instrumentDomain.presets.mergedPresetNames}
        customPresetNames={instrumentDomain.presets.customPresetNames}
        currentPreset={instrumentDomain.presets.selectedPreset}
        onSelectPreset={instrumentDomain.presets.setPreset}
        divisions={theoryDomain.system.system.divisions}
        chordRoot={
          theoryPanel.controlModel.meta.transposedChordRoot ??
          theoryDomain.chord.chordRoot
        }
        chordType={chordType}
        showChord={showChord}
        onSelectChordType={selectChordType}
      />
    </>
  );

  return (
    <AppLayout
      topBar={isPhone ? phoneHeader : header}
      rail={rail}
      stage={stage}
      inspector={controls}
      inspectorLabel={t(TOOL_LABEL_KEYS[activeTool])}
      isPhone={isPhone}
      inspectorOpen={inspectorOpen}
      onCloseInspector={closeInspector}
      transport={isPhone ? undefined : transport}
      modals={modals}
      toaster={<ToastProvider />}
    />
  );
}
