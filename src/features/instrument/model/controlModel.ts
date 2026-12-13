import type { DisplayPrefs } from "@shared/config/appDefaults";
import type { ValueOrUpdater } from "@shared/lib/applyValueOrUpdaterOnDraft";
import type { NeckFilterModeId } from "@domain/presets/neckFilterModes";
import type { PresetMetaMap } from "@features/instrument/hooks/usePresetBuilder";
import type { SetPresetOptions } from "@features/instrument/hooks/useMergedPresets";
import type { TuningSystemsMap } from "@features/instrument/hooks/useTuningIO";
import type { PresetCatalogEntry } from "@features/instrument/model/presetCatalog";

export type NoteNaming = DisplayPrefs["noteNaming"];

export type InstrumentPanelState = {
  strings: number;
  frets: number;
  tuning: string[];
  systemId: string;
  systemDivisions: number;
  sysNames: readonly string[];
  tunings: TuningSystemsMap;
  noteNaming: NoteNaming;
  neckFilterMode: NeckFilterModeId;
};

export type InstrumentPanelPresets = {
  mergedPresetNames: string[];
  customPresetNames: string[];
  mergedPresetMetaMap: PresetMetaMap;
  selectedPreset: string;
  setPreset: (name: string, options?: SetPresetOptions) => void;
  presetCatalog: PresetCatalogEntry[];
  selectPresetEntry: (entry: PresetCatalogEntry) => void;
};

export type InstrumentPanelHandlers = {
  setFretsUI: (frets: number) => void;
  setSystemId: (systemId: string) => void;
  setTuning: (valueOrUpdater: ValueOrUpdater<string[]>) => void;
  handleStringsChange: (nextCount: number) => void;
  handleSaveDefault: () => void;
  setNeckFilterMode: (mode: NeckFilterModeId) => void;
  openCreate: () => void;
  openEditSelected: () => void;
  openLibrary: () => void;
};

export type InstrumentPanelReset = {
  resetInstrumentFactory: (divisions?: number) => void;
};

export type InstrumentControlState = {
  strings: number;
  frets: number;
  tuning: string[];
  systemId: string;
  selectedPreset: string;
  neckFilterMode: NeckFilterModeId;
};

export type InstrumentControlActions = {
  setFrets: (frets: number) => void;
  setSystemId: (systemId: string) => void;
  setTuning: (valueOrUpdater: ValueOrUpdater<string[]>) => void;
  handleStringsChange: (nextCount: number) => void;
  selectPresetEntry: (entry: PresetCatalogEntry) => void;
  handleSaveDefault: () => void;
  setNeckFilterMode: (mode: NeckFilterModeId) => void;
  handleResetFactoryDefault: (divisions?: number) => void;
  onCreateCustomPack: () => void;
  onEditCustomPack: () => void;
  onOpenLibrary: () => void;
};

export type InstrumentControlMeta = {
  systems: TuningSystemsMap;
  sysNames: readonly string[];
  noteNaming: NoteNaming;
  customPresetNames: string[];
  presetCatalog: PresetCatalogEntry[];
};

export type InstrumentControlModel = {
  state: InstrumentControlState;
  actions: InstrumentControlActions;
  meta: InstrumentControlMeta;
};

export function buildInstrumentControlModel({
  instrument,
  presets,
  handlers,
  reset,
}: {
  instrument: InstrumentPanelState;
  presets: InstrumentPanelPresets;
  handlers: InstrumentPanelHandlers;
  reset: InstrumentPanelReset;
}): InstrumentControlModel {
  return {
    state: {
      strings: instrument.strings,
      frets: instrument.frets,
      tuning: instrument.tuning,
      systemId: instrument.systemId,
      selectedPreset: presets.selectedPreset,
      neckFilterMode: instrument.neckFilterMode,
    },
    actions: {
      setFrets: handlers.setFretsUI,
      setSystemId: handlers.setSystemId,
      setTuning: handlers.setTuning,
      handleStringsChange: handlers.handleStringsChange,
      selectPresetEntry: presets.selectPresetEntry,
      handleSaveDefault: handlers.handleSaveDefault,
      setNeckFilterMode: handlers.setNeckFilterMode,
      handleResetFactoryDefault: reset.resetInstrumentFactory,
      onCreateCustomPack: handlers.openCreate,
      onEditCustomPack: handlers.openEditSelected,
      onOpenLibrary: handlers.openLibrary,
    },
    meta: {
      systems: instrument.tunings,
      sysNames: instrument.sysNames,
      noteNaming: instrument.noteNaming,
      customPresetNames: presets.customPresetNames,
      presetCatalog: presets.presetCatalog,
    },
  };
}
