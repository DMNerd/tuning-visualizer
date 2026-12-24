import { useCallback, useMemo } from "react";
import {
  buildInstrumentControlModel,
  type InstrumentPanelHandlers,
  type InstrumentPanelPresets,
  type InstrumentPanelState,
  type NoteNaming,
} from "@features/instrument/model/controlModel";
import { PANEL_CONTRACTS } from "@shared/lib/panelContracts";
import { useCustomTuningPacks } from "@features/instrument/hooks/useCustomTuningPacks";
import {
  getInstrumentCapoSlice,
  useInstrumentConfig,
  useInstrumentFretsSlice,
} from "@features/instrument/hooks/useInstrumentConfig";
import { useMergedPresets } from "@features/instrument/hooks/useMergedPresets";
import {
  buildPresetCatalog,
  type PresetsBySystem,
} from "@features/instrument/model/presetCatalog";
import {
  resolveFactoryDefault,
  type DefaultTuningTable,
} from "@features/instrument/model/defaultTunings";
import { STR_FACTORY } from "@shared/config/appDefaults";
import {
  useTuningIO,
  type TuningSystemsMap,
} from "@features/instrument/hooks/useTuningIO";
import { buildInstrumentDomainReturn } from "@shared/lib/domainReturnBuilders";

export type InstrumentDomainInput = {
  system: { divisions: number };
  sysNames: readonly string[];
  systemId: string;
  setSystemId: (systemId: string) => void;
  tunings: TuningSystemsMap;
  factory?: (edo: number) => number;
  presetMeta: PresetsBySystem | null | undefined;
  defaultTunings: DefaultTuningTable | null | undefined;
  presetTunings: PresetsBySystem | null | undefined;
  noteNaming?: NoteNaming;
};

export type InstrumentDomain = ReturnType<typeof useInstrumentDomain>;

export function useInstrumentDomain({
  system,
  sysNames,
  systemId,
  setSystemId,
  tunings,
  factory,
  presetMeta,
  defaultTunings,
  presetTunings,
  noteNaming = "english",
}: InstrumentDomainInput) {
  const instrument = useInstrumentConfig({
    system,
    systemId,
    factory,
    presetMeta,
    defaultTunings,
    presetTunings,
  });
  const capo = getInstrumentCapoSlice(instrument);
  const fretsSlice = useInstrumentFretsSlice(instrument);
  const instrumentState = instrument.state;
  const instrumentActions = instrument.actions;
  const instrumentDerived = instrument.derived;
  const instrumentPresets = instrument.presets;

  const customTunings = useTuningIO({
    systemId,
    strings: instrumentState.strings,
    TUNINGS: tunings,
  });

  const factoryTuning = useMemo(
    () => resolveFactoryDefault(defaultTunings, systemId, STR_FACTORY, null),
    [defaultTunings, systemId],
  );

  const presets = useMergedPresets({
    factoryTuning,
    presetMap: instrumentPresets.presetMap,
    presetMetaMap: instrumentPresets.presetMetaMap,
    customTunings: customTunings.customTunings,
    setTuning: instrumentActions.setTuning,
    setTuningAtomic: instrumentActions.setTuningAtomic,
    setStrings: instrumentActions.setStrings,
    setStringMeta: instrumentActions.setStringMeta,
    setBoardMeta: instrumentActions.setBoardMeta,
    currentEdo: system.divisions,
    currentStrings: instrumentState.strings,
    currentTuning: instrumentState.tuning,
    currentBoardMeta: instrumentState.boardMeta,
    tuningAtomicEpoch: instrumentState.tuningAtomicEpoch,
    systemId,
    strings: instrumentState.strings,
    savedExists: instrumentDerived.savedExists,
    neckFilterMode: instrumentState.neckFilterMode,
    setNeckFilterMode: instrumentActions.setNeckFilterMode,
  });

  const customPackEditor = useCustomTuningPacks({
    getCurrentTuningPack: customTunings.getCurrentTuningPack,
    saveCustomTuning: customTunings.saveCustomTuning,
    deleteCustomTuning: customTunings.deleteCustomTuning,
    tuning: instrumentState.tuning,
    stringMeta: instrumentState.stringMeta,
    boardMeta: instrumentState.boardMeta,
    customTunings: customTunings.customTunings,
    customPresetNames: presets.customPresetNames,
    selectedPreset: presets.selectedPreset,
    queuePresetByName: presets.queuePresetByName,
  });

  const { strings, frets, tuning } = instrumentState;
  const { divisions: systemDivisions } = system;
  const {
    setFretsUI,
    setTuning,
    handleStringsChange,
    handleSaveDefault,
    setNeckFilterMode,
  } = instrumentActions;
  const {
    mergedPresetNames,
    customPresetNames,
    mergedPresetMetaMap,
    selectedPreset,
    setPreset,
    selectPresetEntry,
  } = presets;

  const presetCatalog = useMemo(
    () =>
      buildPresetCatalog({
        systemId,
        edo: system.divisions,
        currentStrings: strings,
        currentPresetMap: presets.mergedPresetMap,
        currentPresetMetaMap: mergedPresetMetaMap,
        currentCustomNames: customPresetNames,
        presetTunings,
        presetMeta,
        customTunings: customTunings.customTunings,
      }),
    [
      systemId,
      system.divisions,
      strings,
      presets.mergedPresetMap,
      mergedPresetMetaMap,
      customPresetNames,
      presetTunings,
      presetMeta,
      customTunings.customTunings,
    ],
  );
  const {
    openCreate,
    openEditSelected,
    openManager: openLibrary,
  } = customPackEditor;

  const sharedPayload = useMemo(
    (): {
      instrument: InstrumentPanelState;
      presets: InstrumentPanelPresets;
      handlers: InstrumentPanelHandlers;
    } => ({
      instrument: {
        strings,
        frets,
        tuning,
        systemId,
        systemDivisions,
        sysNames,
        tunings,
        noteNaming,
        neckFilterMode: instrumentState.neckFilterMode,
      },
      presets: {
        mergedPresetNames,
        customPresetNames,
        mergedPresetMetaMap,
        selectedPreset,
        setPreset,
        presetCatalog,
        selectPresetEntry,
      },
      handlers: {
        setFretsUI,
        setSystemId,
        setTuning,
        handleStringsChange,
        handleSaveDefault,
        setNeckFilterMode,
        openCreate,
        openEditSelected,
        openLibrary,
      },
    }),
    [
      strings,
      frets,
      tuning,
      systemId,
      systemDivisions,
      sysNames,
      tunings,
      noteNaming,
      instrumentState.neckFilterMode,
      mergedPresetNames,
      customPresetNames,
      mergedPresetMetaMap,
      selectedPreset,
      setPreset,
      presetCatalog,
      selectPresetEntry,
      setFretsUI,
      setSystemId,
      setTuning,
      handleStringsChange,
      handleSaveDefault,
      setNeckFilterMode,
      openCreate,
      openEditSelected,
      openLibrary,
    ],
  );

  const buildInstrumentControlModelWithReset = useCallback(
    (resetInstrumentFactory: (divisions?: number) => void) =>
      buildInstrumentControlModel({
        instrument: sharedPayload.instrument,
        presets: sharedPayload.presets,
        handlers: sharedPayload.handlers,
        reset: { resetInstrumentFactory },
      }),
    [sharedPayload],
  );

  const buildInstrumentPanel = useCallback(
    (resetInstrumentFactory: (divisions?: number) => void) => ({
      contract: PANEL_CONTRACTS.instrument,
      state: sharedPayload.instrument,
      preset: sharedPayload.presets,
      handlers: sharedPayload.handlers,
      reset: { resetInstrumentFactory },
    }),
    [sharedPayload],
  );

  // Memoize construction, not passthrough references.

  const instrumentDomain = useMemo(
    () =>
      buildInstrumentDomainReturn({
        instrumentState,
        instrumentActions,
        instrumentDerived,
        fretsSlice,
        capo,
        presets,
        customTunings,
        customPackEditor,
        buildInstrumentPanel,
        buildInstrumentControlModelWithReset,
      }),
    [
      instrumentState,
      instrumentActions,
      instrumentDerived,
      fretsSlice,
      capo,
      presets,
      customTunings,
      customPackEditor,
      buildInstrumentPanel,
      buildInstrumentControlModelWithReset,
    ],
  );

  return instrumentDomain;
}
