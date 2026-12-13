import { create } from "zustand";
import { immer } from "zustand/middleware/immer";

export interface MetronomeCursor {
  currentBeat: number;
  currentBar: number;
}

export interface MetronomeEngineData extends MetronomeCursor {
  isPlaying: boolean;
  audioReady: boolean;
  audioError: string;
  practiceSecondsRemaining: number | null;
}

export interface MetronomeEngineActions {
  setIsPlaying: (isPlaying: boolean) => void;
  setCurrentBeat: (currentBeat: number) => void;
  setCurrentBar: (currentBar: number) => void;
  setCursor: (cursor: MetronomeCursor) => void;
  setAudioReady: (audioReady: boolean) => void;
  setAudioError: (audioError: string) => void;
  setPracticeSecondsRemaining: (
    practiceSecondsRemaining: number | null,
  ) => void;
  resetCursorState: () => void;
  resetPlaybackState: () => void;
}

export type MetronomeEngineState = MetronomeEngineData & MetronomeEngineActions;

export type MetronomePlaybackStatus = Omit<
  MetronomeEngineData,
  keyof MetronomeCursor
>;

const INITIAL_ENGINE_STATE: MetronomeEngineData = {
  isPlaying: false,
  currentBeat: 1,
  currentBar: 1,
  audioReady: false,
  audioError: "",
  practiceSecondsRemaining: null,
};

export const useMetronomeEngineStore = create<MetronomeEngineState>()(
  immer((set) => ({
    ...INITIAL_ENGINE_STATE,
    setIsPlaying: (isPlaying) => set({ isPlaying }),
    setCurrentBeat: (currentBeat) => set({ currentBeat }),
    setCurrentBar: (currentBar) => set({ currentBar }),
    setCursor: ({ currentBeat, currentBar }) =>
      set({ currentBeat, currentBar }),
    setAudioReady: (audioReady) => set({ audioReady }),
    setAudioError: (audioError) => set({ audioError }),
    setPracticeSecondsRemaining: (practiceSecondsRemaining) =>
      set({ practiceSecondsRemaining }),
    resetCursorState: () =>
      set({
        currentBeat: INITIAL_ENGINE_STATE.currentBeat,
        currentBar: INITIAL_ENGINE_STATE.currentBar,
      }),
    resetPlaybackState: () =>
      set({
        isPlaying: INITIAL_ENGINE_STATE.isPlaying,
        currentBeat: INITIAL_ENGINE_STATE.currentBeat,
        currentBar: INITIAL_ENGINE_STATE.currentBar,
        practiceSecondsRemaining: INITIAL_ENGINE_STATE.practiceSecondsRemaining,
      }),
  })),
);

export const selectMetronomeEngineState = (
  state: MetronomeEngineState,
): MetronomeEngineData => ({
  isPlaying: state.isPlaying,
  currentBeat: state.currentBeat,
  currentBar: state.currentBar,
  audioReady: state.audioReady,
  audioError: state.audioError,
  practiceSecondsRemaining: state.practiceSecondsRemaining,
});
export const selectMetronomeEnginePlaybackState = (
  state: MetronomeEngineState,
): MetronomePlaybackStatus => ({
  isPlaying: state.isPlaying,
  audioReady: state.audioReady,
  audioError: state.audioError,
  practiceSecondsRemaining: state.practiceSecondsRemaining,
});
export const selectMetronomeEngineCursorState = (
  state: MetronomeEngineState,
): MetronomeCursor => ({
  currentBeat: state.currentBeat,
  currentBar: state.currentBar,
});

export const selectMetronomeEngineActions = (
  state: MetronomeEngineState,
): MetronomeEngineActions => ({
  setIsPlaying: state.setIsPlaying,
  setCurrentBeat: state.setCurrentBeat,
  setCurrentBar: state.setCurrentBar,
  setCursor: state.setCursor,
  setAudioReady: state.setAudioReady,
  setAudioError: state.setAudioError,
  setPracticeSecondsRemaining: state.setPracticeSecondsRemaining,
  resetCursorState: state.resetCursorState,
  resetPlaybackState: state.resetPlaybackState,
});

export const selectMetronomeIsPlaying = (state: MetronomeEngineState) =>
  state.isPlaying;
export const selectMetronomeCurrentBeat = (state: MetronomeEngineState) =>
  state.currentBeat;
export const selectMetronomeCurrentBar = (state: MetronomeEngineState) =>
  state.currentBar;
export const selectMetronomeAudioReady = (state: MetronomeEngineState) =>
  state.audioReady;
export const selectMetronomeAudioError = (state: MetronomeEngineState) =>
  state.audioError;
export const selectMetronomePracticeSecondsRemaining = (
  state: MetronomeEngineState,
) => state.practiceSecondsRemaining;
