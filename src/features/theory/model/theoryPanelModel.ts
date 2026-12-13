import type { TFunction } from "i18next";
import i18n from "@shared/i18n";

export interface ChordFit {
  inScale: number;
  total: number;
  outside: number;
  text: string | null;
  kind: "success" | "warning";
}

export function buildChordFit(
  scaleTonePcs: readonly number[] = [],
  chordTonePcs: Set<number> | null = null,
  t: TFunction = i18n.t,
): ChordFit {
  const chordPcs = chordTonePcs instanceof Set ? [...chordTonePcs] : [];
  const total = chordPcs.length;
  if (total === 0) {
    return {
      inScale: 0,
      total: 0,
      outside: 0,
      text: null,
      kind: "success",
    };
  }

  const scaleToneSet = new Set(scaleTonePcs);
  const inScale = chordPcs.filter((pc) => scaleToneSet.has(pc)).length;
  const outside = Math.max(total - inScale, 0);

  return {
    inScale,
    total,
    outside,
    text: t("theory.chordFit", { inScale, total }),
    kind: outside > 0 ? "warning" : "success",
  };
}
