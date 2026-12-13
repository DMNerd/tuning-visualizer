export type DomainHydration = { isHydrated: boolean };

export function buildTheoryDomainReturn<System, Scale, Chord, Handlers>({
  system,
  scale,
  chord,
  hydration = { isHydrated: false },
  handlers,
}: {
  system: System;
  scale: Scale;
  chord: Chord;
  hydration?: DomainHydration;
  handlers: Handlers;
}) {
  return { system, scale, chord, hydration, handlers };
}

export interface InstrumentDomainParts<
  State,
  Actions,
  Derived,
  FretsSlice,
  Capo,
  Presets,
  CustomTunings,
  CustomPackEditor,
  BuildPanel,
  BuildControlModel,
> {
  instrumentState: State;
  instrumentActions: Actions;
  instrumentDerived: Derived;
  fretsSlice: FretsSlice;
  capo: Capo;
  presets: Presets;
  customTunings: CustomTunings;
  customPackEditor: CustomPackEditor;
  buildInstrumentPanel: BuildPanel;
  buildInstrumentControlModelWithReset: BuildControlModel;
}

export function buildInstrumentDomainReturn<
  State,
  Actions,
  Derived,
  FretsSlice,
  Capo,
  Presets,
  CustomTunings,
  CustomPackEditor,
  BuildPanel,
  BuildControlModel,
>({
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
}: InstrumentDomainParts<
  State,
  Actions,
  Derived,
  FretsSlice,
  Capo,
  Presets,
  CustomTunings,
  CustomPackEditor,
  BuildPanel,
  BuildControlModel
>) {
  return {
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
  };
}

export function buildPracticeMetronomeDomainReturn<
  Randomize,
  Metronome,
  PracticeActions,
  Reset,
  PracticePanel,
  MetronomeControlModel,
>({
  randomize,
  metronome,
  practiceActions,
  reset,
  practicePanel,
  metronomeControlModel,
}: {
  randomize: Randomize;
  metronome: Metronome;
  practiceActions: PracticeActions;
  reset: Reset;
  practicePanel: PracticePanel;
  metronomeControlModel: MetronomeControlModel;
}) {
  return {
    randomize,
    metronome,
    practiceActions,
    reset,
    practicePanel,
    metronomeControlModel,
  };
}

export function buildExportCustomTuningDomainReturn<
  ExportPanel,
  ModalPanel,
  PackActions,
>({
  fileBase,
  exportPanel,
  modalPanel,
  packActions,
}: {
  fileBase: string;
  exportPanel: ExportPanel;
  modalPanel: ModalPanel;
  packActions: PackActions;
}) {
  return {
    fileBase,
    exportPanel,
    modalPanel,
    packActions,
  };
}
