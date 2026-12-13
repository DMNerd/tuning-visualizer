import { useMemo } from "react";
import { uniq } from "@shared/lib/object";

export interface Inlays {
  inlaySingles: number[];
  inlayDoubles: number[];
}

/**
 * Computes center-inlay fret numbers for an N-TET board referenced to 12-TET.
 */
export function useInlays({
  frets,
  divisions,
}: {
  frets: number;
  divisions: number;
}): Inlays {
  return useMemo(() => {
    const N = divisions;
    const maxSemi = Math.floor((frets * 12) / N);

    const singleBases = [3, 5, 7, 9, 15, 17, 19, 21];
    const singleSemis: number[] = [];
    for (let k = 0; k <= Math.ceil(maxSemi / 12); k++) {
      for (const b of singleBases) {
        const s = b + 12 * k;
        if (s <= maxSemi) singleSemis.push(s);
      }
    }

    const doubleSemis: number[] = [];
    for (let s = 12; s <= maxSemi; s += 12) doubleSemis.push(s);

    const semiToWire = (semi: number) => Math.round((semi * N) / 12);

    const inlaySingles = uniq(singleSemis.map(semiToWire)).filter(
      (f) => f >= 1 && f <= frets,
    );
    const inlayDoubles = uniq(doubleSemis.map(semiToWire)).filter(
      (f) => f >= 1 && f <= frets,
    );

    return { inlaySingles, inlayDoubles };
  }, [frets, divisions]);
}
