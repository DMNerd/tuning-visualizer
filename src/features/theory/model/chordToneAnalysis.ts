import type { TFunction } from "i18next";
import i18n from "@shared/i18n";
import type { NameForPc } from "@features/theory/hooks/useSystemNoteNames";

export interface ChordTone {
  pc: number;
  noteName: string;
  degree: number | null;
  inScale: boolean;
}

export interface ChordTonesInput {
  chordTonePcs?: ReadonlySet<number> | null;
  chordRootPc?: number | null;
  rootIx?: number | null;
  divisions: number;
  nameForPc?: NameForPc | null;
  degreeForPc: (pc: number) => number | null;
  scaleSet: ReadonlySet<number>;
}

export interface ChordSummary {
  kind: "info";
  text: string;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function buildChordTones({
  chordTonePcs,
  chordRootPc,
  rootIx,
  divisions,
  nameForPc,
  degreeForPc,
  scaleSet,
}: ChordTonesInput): ChordTone[] {
  if (!chordTonePcs || chordTonePcs.size === 0) return [];
  if (!divisions) return [];

  const anchorRaw = isFiniteNumber(chordRootPc)
    ? chordRootPc
    : isFiniteNumber(rootIx)
      ? rootIx
      : 0;
  const anchor = ((anchorRaw % divisions) + divisions) % divisions;

  const pcs = Array.from(chordTonePcs, (value) => {
    const wrapped = ((value % divisions) + divisions) % divisions;
    return wrapped;
  });

  pcs.sort((a, b) => {
    const da = (a - anchor + divisions) % divisions;
    const db = (b - anchor + divisions) % divisions;
    return da - db;
  });

  return pcs.map((pc) => {
    const noteName = nameForPc?.(pc) ?? String(pc);
    const degree = degreeForPc(pc);
    const inScale = scaleSet.has(pc);
    return { pc, noteName, degree, inScale };
  });
}

export function buildChordSummary({
  showChord,
  chordTones,
  scaleSet,
  t = i18n.t,
}: {
  showChord: boolean;
  chordTones: readonly ChordTone[];
  scaleSet: ReadonlySet<number>;
  t?: TFunction;
}): ChordSummary | null {
  if (!showChord) return null;
  if (!chordTones.length) return null;
  // Per-tone degrees/"outside" are on the chips and the in-scale count is in
  // the chord-fit badge, so only the no-scale case needs a line of its own.
  if (scaleSet.size > 0) return null;
  return {
    kind: "info",
    text: t("theory.summarySelectScale"),
  };
}
