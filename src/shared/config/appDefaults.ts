import { clamp } from "@shared/lib/math";
import type { MicroLabelStyle } from "@shared/lib/fretLabels";

/* =========================
   Instrument bounds & factories
========================= */

export const STR_MIN = 4;
export const STR_MAX = 8;

export const FRETS_MIN = 12;
export const FRETS_MAX = 30;

export const STR_FACTORY = 6;
export const FRETS_FACTORY = 24;

export function getFactoryFrets(edo: number): number {
  if (!Number.isFinite(edo) || edo <= 0) return FRETS_FACTORY;
  if (edo === 12) return FRETS_FACTORY;
  if (edo === 24) return FRETS_MIN;
  const scaled = Math.round((FRETS_FACTORY * 12) / edo);
  return clamp(scaled, FRETS_MIN, FRETS_MAX);
}

/* =========================
   App-wide defaults
========================= */
export type SystemId = `${number}-TET`;
export const SCALE_DEFAULT = "Major";
export const CHORD_DEFAULT = "M";
export const SYSTEM_DEFAULT: SystemId = "12-TET";
export const ROOT_DEFAULT = "C";
export const CAPO_DEFAULT = 0;

export const DOT_SIZE_MIN = 8;
export const DOT_SIZE_MAX = 24;
export const DOT_SIZE_DEFAULT = 14;

export const DISPLAY_DEFAULTS = {
  show: "names" as
    | "names"
    | "degrees"
    | "intervals"
    | "edoSteps"
    | "fret"
    | "off",
  showOpen: true,
  showFretNums: true,
  dotSize: 14,
  lefty: false,
  // Restricts which open strings render when showOpen is true: "none" (no
  // restriction), "scale" (only opens in the current scale), or "chord"
  // (only opens in the active chord overlay).
  openOnlyInMode: "none" as "none" | "scale" | "chord",
  colorByDegree: false,
  colorByShape: false,
  accidental: "sharp" as "sharp" | "flat" | "both",
  noteNaming: "english" as "english" | "german",
  microLabelStyle: "letters" as MicroLabelStyle,
};

export const METRONOME_DEFAULTS = {
  bpm: 80,
  timeSig: "4/4" as "2/4" | "3/4" | "4/4" | "5/4" | "6/8" | "7/8",
  subdivision: "Quarter" as "Quarter" | "Eighth" | "Triplet" | "Sixteenth",
  countInEnabled: false,
  autoAdvanceEnabled: false,
  barsPerScale: 4,
  announceCountInBeforeChange: false,
  timedPracticeEnabled: false,
  practiceDurationMinutes: 10,
};

export type DisplayPrefs = typeof DISPLAY_DEFAULTS;
export type MetronomePrefs = typeof METRONOME_DEFAULTS;
