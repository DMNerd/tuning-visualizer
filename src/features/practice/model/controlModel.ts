import {
  METRONOME_BPM_MAX,
  METRONOME_BPM_MIN,
} from "@features/practice/model/metronomeTiming";

import type {
  MetronomeSubdivision,
  MetronomeTimeSig,
} from "@features/practice/model/metronomeTiming";
import type { MetronomeSetters } from "@features/practice/store/useMetronomePrefsStore";
import type { PracticeActions } from "@features/practice/hooks/usePracticeActions";

const METRONOME_TIME_SIGNATURES: MetronomeTimeSig[] = [
  "2/4",
  "3/4",
  "4/4",
  "5/4",
  "6/8",
  "7/8",
];
const METRONOME_SUBDIVISIONS: MetronomeSubdivision[] = [
  "Quarter",
  "Eighth",
  "Triplet",
  "Sixteenth",
];

export interface MetronomeControlState {
  isPlaying: boolean;
  bpm: number;
  timeSig: MetronomeTimeSig;
  subdivision: MetronomeSubdivision;
  countInEnabled: boolean;
  autoAdvanceEnabled: boolean;
  barsPerScale: number;
  announceCountInBeforeChange: boolean;
  barsRemaining: number;
  timedPracticeEnabled: boolean;
  practiceDurationMinutes: number;
  practiceSecondsRemaining: number;
  isRoutinePlaying: boolean;
}

export type MetronomeControlActions = MetronomeSetters &
  Pick<
    PracticeActions,
    "toggleMetronome" | "bpmUp" | "bpmDown" | "tapTempo" | "randomizeScaleNow"
  >;

export interface MetronomeControlMeta {
  bpmMin: number;
  bpmMax: number;
  barsPerScaleMin: number;
  barsPerScaleMax: number;
  practiceDurationMin: number;
  practiceDurationMax: number;
  timeSignatures: readonly string[];
  subdivisions: readonly string[];
}

export interface MetronomeControlModel {
  state: MetronomeControlState;
  actions: MetronomeControlActions;
  meta: MetronomeControlMeta;
}

export interface MetronomeControlModelInput {
  metronome: {
    isPlaying: boolean;
    bpm: number;
    timeSig: MetronomeTimeSig;
    subdivision: MetronomeSubdivision;
    countInEnabled: boolean;
    autoAdvanceEnabled: boolean;
    safeBarsPerScale: number;
    announceCountInBeforeChange: boolean;
    barsRemaining: number;
    timedPracticeEnabled: boolean;
    safePracticeDurationMinutes: number;
    secondsRemaining: number;
    isRoutinePlaying: boolean;
  };
  controls: MetronomeControlActions;
}

export function buildMetronomeControlModel({
  metronome,
  controls,
}: MetronomeControlModelInput): MetronomeControlModel {
  return {
    state: {
      isPlaying: metronome.isPlaying,
      bpm: metronome.bpm,
      timeSig: metronome.timeSig,
      subdivision: metronome.subdivision,
      countInEnabled: metronome.countInEnabled,
      autoAdvanceEnabled: metronome.autoAdvanceEnabled,
      barsPerScale: metronome.safeBarsPerScale,
      announceCountInBeforeChange: metronome.announceCountInBeforeChange,
      barsRemaining: metronome.barsRemaining,
      timedPracticeEnabled: metronome.timedPracticeEnabled,
      practiceDurationMinutes: metronome.safePracticeDurationMinutes,
      practiceSecondsRemaining: metronome.secondsRemaining,
      isRoutinePlaying: metronome.isRoutinePlaying,
    },
    actions: {
      setBpm: controls.setBpm,
      setTimeSig: controls.setTimeSig,
      setSubdivision: controls.setSubdivision,
      setCountInEnabled: controls.setCountInEnabled,
      setAutoAdvanceEnabled: controls.setAutoAdvanceEnabled,
      setBarsPerScale: controls.setBarsPerScale,
      setAnnounceCountInBeforeChange: controls.setAnnounceCountInBeforeChange,
      setTimedPracticeEnabled: controls.setTimedPracticeEnabled,
      setPracticeDurationMinutes: controls.setPracticeDurationMinutes,
      toggleMetronome: controls.toggleMetronome,
      bpmUp: controls.bpmUp,
      bpmDown: controls.bpmDown,
      tapTempo: controls.tapTempo,
      randomizeScaleNow: controls.randomizeScaleNow,
    },
    meta: {
      bpmMin: METRONOME_BPM_MIN,
      bpmMax: METRONOME_BPM_MAX,
      barsPerScaleMin: 1,
      barsPerScaleMax: 64,
      practiceDurationMin: 1,
      practiceDurationMax: 180,
      timeSignatures: METRONOME_TIME_SIGNATURES,
      subdivisions: METRONOME_SUBDIVISIONS,
    },
  };
}
