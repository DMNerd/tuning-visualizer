import { useCallback, useMemo, useRef } from "react";
import { clampBpm } from "@features/practice/model/metronomeTiming";
import type { MetronomeSetters } from "@features/practice/store/useMetronomePrefsStore";

export interface UsePracticeActionsParams {
  isPlaying: boolean;
  startMetronome?: () => void | Promise<void>;
  stopMetronome?: () => void;
  setBpm?: MetronomeSetters["setBpm"];
  randomizeNow?: () => void;
  randomizeFromHotkey?: () => void;
}

export interface PracticeActions {
  toggleMetronome: () => void;
  bpmUp: () => void;
  bpmDown: () => void;
  tapTempo: () => void;
  randomizeScaleNow: () => void;
  randomizeScaleFromHotkey: () => void;
  resetTapTempo: () => void;
}

export function usePracticeActions({
  isPlaying,
  startMetronome,
  stopMetronome,
  setBpm,
  randomizeNow,
  randomizeFromHotkey,
}: UsePracticeActionsParams): PracticeActions {
  const tapTempoTimesRef = useRef<number[]>([]);

  const toggleMetronome = useCallback(() => {
    if (isPlaying) stopMetronome?.();
    else void startMetronome?.();
  }, [isPlaying, startMetronome, stopMetronome]);

  const bpmUp = useCallback(() => {
    setBpm?.((prev) => clampBpm((Number(prev) || 80) + 1));
  }, [setBpm]);

  const bpmDown = useCallback(() => {
    setBpm?.((prev) => clampBpm((Number(prev) || 80) - 1));
  }, [setBpm]);

  const tapTempo = useCallback(() => {
    const now = Date.now();
    const nextTimes = [...tapTempoTimesRef.current, now].slice(-5);
    tapTempoTimesRef.current = nextTimes;
    if (nextTimes.length < 2) return;

    const intervals: number[] = [];
    for (let i = 1; i < nextTimes.length; i += 1) {
      const interval = nextTimes[i] - nextTimes[i - 1];
      if (interval > 0) intervals.push(interval);
    }
    if (!intervals.length) return;

    const averageMs =
      intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
    setBpm?.(clampBpm(60000 / averageMs));
  }, [setBpm]);

  const randomizeScaleNow = useCallback(() => {
    randomizeNow?.();
  }, [randomizeNow]);

  const randomizeScaleFromHotkey = useCallback(() => {
    randomizeFromHotkey?.();
  }, [randomizeFromHotkey]);

  const resetTapTempo = useCallback(() => {
    tapTempoTimesRef.current = [];
  }, []);

  return useMemo(
    () => ({
      toggleMetronome,
      bpmUp,
      bpmDown,
      tapTempo,
      randomizeScaleNow,
      randomizeScaleFromHotkey,
      resetTapTempo,
    }),
    [
      toggleMetronome,
      bpmUp,
      bpmDown,
      tapTempo,
      randomizeScaleNow,
      randomizeScaleFromHotkey,
      resetTapTempo,
    ],
  );
}
