import { useMemo, useCallback } from "react";

export interface ScaleAndChordInput {
  system: { divisions: number };
  rootIx: number;
  intervals: readonly number[];
  chordPCs?: Set<number> | null;
  chordRootPc?: number | null;
}

export interface ScaleAndChord {
  scaleSet: Set<number>;
  degreeForPc: (pc: number) => number | null;
  chordPCs: Set<number> | null | undefined;
  chordRootPc: number | null | undefined;
}

// Scale membership and degree lookup; chord info is passed through.
export function useScaleAndChord({
  system,
  rootIx,
  intervals,
  chordPCs,
  chordRootPc,
}: ScaleAndChordInput): ScaleAndChord {
  const degreeMap = useMemo(() => {
    const map = new Map<number, number>();
    intervals.forEach((interval, ix) => {
      map.set(interval, ix + 1);
    });
    return map;
  }, [intervals]);

  const scaleSet = useMemo(() => {
    const N = system.divisions;
    return new Set(intervals.map((v) => (v + rootIx) % N));
  }, [system, intervals, rootIx]);

  const degreeForPc = useCallback(
    (pc: number) => {
      const N = system.divisions;
      const rel = (pc - rootIx + N) % N;
      return degreeMap.get(rel) ?? null;
    },
    [system, rootIx, degreeMap],
  );

  return useMemo(
    () => ({ scaleSet, degreeForPc, chordPCs, chordRootPc }),
    [scaleSet, degreeForPc, chordPCs, chordRootPc],
  );
}
