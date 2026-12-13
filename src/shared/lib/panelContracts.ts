import type { RefObject } from "react";

// Shared panel contracts for App container boundaries (grouped props).

export interface InstrumentPanelContract {
  state: object;
  preset: object;
  handlers: object;
  reset: object;
}

export interface TheoryPanelContract {
  system: object;
  scale: object;
  chord: object;
  randomize: object;
  reset: object;
}

export interface PracticePanelContract {
  metronome: object;
  controls: object;
  reset: object;
}

export interface ExportPanelContract {
  fileBase: string;
  boardRef: RefObject<HTMLElement | null>;
  exporters: object;
  packActions: object;
}

export interface CustomTuningModalsContract {
  modal: object;
  customTunings: unknown[];
  systems: object;
  themeMode: string;
  handlers: object;
}

export const PANEL_CONTRACTS = Object.freeze({
  instrument: "InstrumentPanelContract",
  theory: "TheoryPanelContract",
  practice: "PracticePanelContract",
  export: "ExportPanelContract",
  customTuningModals: "CustomTuningModalsContract",
} as const);

export type PanelContractName =
  (typeof PANEL_CONTRACTS)[keyof typeof PANEL_CONTRACTS];
