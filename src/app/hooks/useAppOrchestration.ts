import { useCallback } from "react";
import { toast } from "react-hot-toast";
import { useDialogStore } from "@shared/store/useDialogStore";
import { useShellStore } from "@app/shell/useShellStore";
import { LABEL_VALUES } from "@features/fretboard";
import { useAccidentalRespell } from "@features/theory";
import { useHotkeys } from "@shared/hooks/useHotkeys";
import { useResets, type Resets } from "@shared/hooks/useResets";
import type { confirm as confirmDialog } from "@shared/ui/confirm";
import type { useInstrumentDomain } from "@features/instrument";
import type { usePracticeMetronomeDomain } from "@features/practice";
import type { useTheoryDomain } from "@features/theory";
import type {
  DisplayStateApi,
  StageStateApi,
  ThemeStateApi,
} from "@features/display/hooks/useDisplayState";
import {
  type DisplayPrefs,
  CAPO_DEFAULT,
  FRETS_MAX,
  FRETS_MIN,
  STR_MAX,
  STR_MIN,
} from "@shared/config/appDefaults";

type TheoryDomain = ReturnType<typeof useTheoryDomain>;
type InstrumentDomain = ReturnType<typeof useInstrumentDomain>;
type PracticeDomain = ReturnType<typeof usePracticeMetronomeDomain>;

export interface AppOrchestrationInput {
  displayPrefs: DisplayPrefs;
  setDisplayPrefs: DisplayStateApi["setPrefs"];
  resetDisplayPrefs: DisplayStateApi["resetPrefs"];
  setTheme: ThemeStateApi["setTheme"];
  toggleFs: StageStateApi["toggleFs"];
  theorySystem: TheoryDomain["system"];
  theoryScale: TheoryDomain["scale"];
  theoryChord: TheoryDomain["chord"];
  instrumentActions: InstrumentDomain["instrumentActions"];
  instrumentPresets: InstrumentDomain["presets"];
  instrumentCapo: InstrumentDomain["capo"];
  instrumentFrets: InstrumentDomain["fretsSlice"];
  customPackEditor: InstrumentDomain["customPackEditor"];
  practiceActions: PracticeDomain["practiceActions"];
  practiceMetronome: PracticeDomain["metronome"];
  practiceReset: PracticeDomain["reset"];
  confirm: typeof confirmDialog;
}

export interface AppOrchestration {
  resets: Resets;
  onResetCapo: () => void;
}

export function useAppOrchestration({
  displayPrefs,
  setDisplayPrefs,
  resetDisplayPrefs,
  setTheme,
  toggleFs,
  theorySystem,
  theoryScale,
  theoryChord,
  instrumentActions,
  instrumentPresets,
  instrumentCapo,
  instrumentFrets,
  customPackEditor,
  practiceActions,
  practiceMetronome,
  practiceReset,
  confirm,
}: AppOrchestrationInput): AppOrchestration {
  const showDialog = useDialogStore((state) => state.showDialog);
  const showCheatsheet = useCallback(() => showDialog("hotkeys"), [showDialog]);
  const setPaletteOpen = useShellStore((state) => state.setPaletteOpen);
  const openPalette = useCallback(() => setPaletteOpen(true), [setPaletteOpen]);

  useAccidentalRespell({
    system: theorySystem.system,
    accidental: displayPrefs.accidental,
    noteNaming: displayPrefs.noteNaming,
    setRoot: theorySystem.setRoot,
    setTuning: instrumentActions.setTuning,
    setChordRoot: theoryChord.setChordRoot,
  });

  useHotkeys({
    toggleFs,
    setDisplayPrefs,
    setFrets: instrumentActions.setFretsUI,
    handleStringsChange: instrumentActions.handleStringsChange,
    setShowChord: theoryChord.setShowChord,
    setHideNonChord: theoryChord.setHideNonChord,
    onShowCheatsheet: showCheatsheet,
    onOpenPalette: openPalette,
    onRandomizeScale: practiceActions.randomizeScaleFromHotkey,
    onCreateCustomPack: customPackEditor.openCreate,
    practiceActions,
    strings: instrumentFrets.strings,
    frets: instrumentFrets.frets,
    LABEL_VALUES,
    minStrings: STR_MIN,
    maxStrings: STR_MAX,
    minFrets: FRETS_MIN,
    maxFrets: FRETS_MAX,
    enabled: !customPackEditor.editorState && !customPackEditor.isManagerOpen,
  });

  const resets = useResets({
    system: theorySystem.system,
    resetInstrumentPrefs: instrumentActions.resetInstrumentPrefs,
    selectFactoryPreset: instrumentPresets.selectFactoryPreset,
    setNeckFilterMode: instrumentActions.setNeckFilterMode,
    setCapoFret: instrumentCapo.setCapoFret,
    setStringMeta: instrumentActions.setStringMeta,
    setBoardMeta: instrumentActions.setBoardMeta,
    setDisplayPrefs,
    resetDisplayPrefs,
    setSystemId: theorySystem.setSystemId,
    setRoot: theorySystem.setRoot,
    setScale: theoryScale.setScale,
    setChordRoot: theoryChord.setChordRoot,
    setChordType: theoryChord.setChordType,
    setShowChord: theoryChord.setShowChord,
    setHideNonChord: theoryChord.setHideNonChord,
    setChordCapoRelative: theoryChord.setChordCapoRelative,
    resetTheory: theoryChord.resetTheory,
    setPreset: instrumentPresets.setPreset,
    setTheme,
    // Routine-aware: a raw engine stop here would leave an active training
    // routine's store/UI stuck if "Reset All" is used mid-routine.
    stopMetronome: practiceMetronome.stopMetronomeOrRoutine,
    resetMetronomePrefs: practiceReset.resetMetronomePrefs,
    resetPracticeCounters: practiceReset.resetPracticeCounters,
    toast,
    confirm,
  });

  const { setCapoFret } = instrumentCapo;
  const onResetCapo = useCallback(
    () => setCapoFret(CAPO_DEFAULT),
    [setCapoFret],
  );

  return {
    resets,
    onResetCapo,
  };
}
