import { useCallback } from "react";
import type { ValueOrUpdater } from "@shared/lib/applyValueOrUpdaterOnDraft";

export type StringsChangeInput = {
  setStrings: (strings: number) => void;
  setTuning: (valueOrUpdater: ValueOrUpdater<string[]>) => void;
  defaultForCount: (count: number) => string[];
};

export function useStringsChange({
  setStrings,
  setTuning,
  defaultForCount,
}: StringsChangeInput): (nextCount: number) => void {
  const arraysEqual = (a: unknown, b: unknown) =>
    Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((v, i) => v === b[i]);

  return useCallback(
    (nextCount: number) => {
      setStrings(nextCount);

      setTuning((draft) => {
        if (!Array.isArray(draft)) {
          return defaultForCount(nextCount);
        }

        const prevLen = draft.length;
        const prevFactory = defaultForCount(prevLen);
        const wasFactory = arraysEqual(draft, prevFactory);

        if (wasFactory) {
          return defaultForCount(nextCount);
        }

        if (nextCount <= prevLen) {
          draft.length = nextCount;
          return;
        }

        const targetDefault = defaultForCount(nextCount);
        if (!Array.isArray(targetDefault)) {
          return;
        }

        for (let i = prevLen; i < nextCount; i++) {
          draft[i] = targetDefault[i];
        }
      });
    },
    [setStrings, setTuning, defaultForCount],
  );
}
