import {
  getEffectiveCapoPitchOffset,
  transposeCapoRelativeChordRootPc,
  transposePitchClassSet,
} from "@domain/theory/capoChords";
import { identifyChord } from "@domain/theory/chordIdentify";
import { identifyScales } from "@domain/theory/scaleIdentify";

// the finder shows a few scales and the rest on request
const MAX_SCALE_MATCHES = 24;
import { chordsInScale, modesOfScale } from "@domain/theory/scaleHarmony";
import type { ScaleDef } from "@domain/theory/scales";
import type { RandomizeMode } from "@features/theory/hooks/useRandomScale";
import type { NameForPc } from "@features/theory/hooks/useSystemNoteNames";

type StringSetter = (value: string) => void;
type FlagSetter = (value?: unknown) => void;

export interface TheoryControlSystemInput {
  system: { divisions: number; refFreq?: number; id?: string };
  sysNames: string[];
  rootIx?: number;
  nameForPc: NameForPc;
}

export interface TheoryControlScaleInput {
  root: string;
  setRoot: StringSetter;
  scale: string;
  setScale: StringSetter;
  scaleOptions?: ScaleDef[];
  intervals?: number[];
}

export interface TheoryControlChordInput {
  chordRoot: string;
  setChordRoot: StringSetter;
  chordType: string;
  setChordType: StringSetter;
  chordRootIx?: number;
  showChord: boolean;
  setShowChord: FlagSetter;
  hideNonChord: boolean;
  setHideNonChord: FlagSetter;
  chordCapoRelative?: boolean;
  setChordCapoRelative: FlagSetter;
  chordIgnoresScale?: boolean;
  setChordIgnoresScale: FlagSetter;
  chordFinderActive?: boolean;
  setChordFinderActive: FlagSetter;
  pickedPcs?: number[];
  togglePickedPc: (pc: number) => void;
  clearPickedPcs: () => void;
  chordTonePcs?: Set<number> | null;
  chordOverlayPcs?: Set<number> | null;
}

export interface TheoryControlRandomizeInput {
  randomizeMode?: RandomizeMode;
  setRandomizeMode: (mode: RandomizeMode) => void;
  onRandomize: () => void;
}

export interface TheoryControlDefaults {
  root?: string;
  scale?: string;
  chordRoot?: string;
  chordType?: string;
}

export interface TheoryControlModelInput {
  system: TheoryControlSystemInput;
  scale: TheoryControlScaleInput;
  chord: TheoryControlChordInput;
  randomize: TheoryControlRandomizeInput;
  defaults?: TheoryControlDefaults;
  capo?: { capoFret?: number };
}

export type TheoryControlModel = ReturnType<typeof buildTheoryControlModel>;

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export function buildTheoryControlModel({
  system,
  scale,
  chord,
  randomize,
  defaults,
  capo,
}: TheoryControlModelInput) {
  const divisions =
    Number(system?.system?.divisions) || system?.sysNames?.length || 12;
  const scaleIntervals = Array.isArray(scale?.intervals) ? scale.intervals : [];
  const safeRootIx = isFiniteNumber(system?.rootIx) ? system.rootIx : 0;

  const scaleTonePcs = scaleIntervals.map(
    (interval) =>
      (((safeRootIx + interval) % divisions) + divisions) % divisions,
  );
  const scaleToneLabels = scaleTonePcs.map((pc) =>
    typeof system?.nameForPc === "function" ? system.nameForPc(pc) : String(pc),
  );

  const capoFret = isFiniteNumber(capo?.capoFret) ? capo.capoFret : 0;
  const chordCapoRelative = Boolean(chord?.chordCapoRelative);
  const effectiveCapoPitchOffset = getEffectiveCapoPitchOffset(
    capoFret,
    divisions,
  );
  const transposeBy = chordCapoRelative ? effectiveCapoPitchOffset : 0;
  const chordRootIx = chord?.chordRootIx;
  const transposedChordRootPc = isFiniteNumber(chordRootIx)
    ? transposeCapoRelativeChordRootPc({
        pc: chordRootIx,
        capoFret,
        chordCapoRelative,
        divisions,
      })
    : chord?.chordRootIx;
  const transposedChordRoot =
    chordCapoRelative &&
    typeof system?.nameForPc === "function" &&
    transposedChordRootPc !== undefined
      ? system.nameForPc(transposedChordRootPc)
      : chord?.chordRoot;
  const chordTonePcs = transposePitchClassSet(
    chord?.chordTonePcs,
    transposeBy,
    divisions,
  );
  const chordOverlayPcs = transposePitchClassSet(
    chord?.chordOverlayPcs,
    transposeBy,
    divisions,
  );

  // "Independent of scale" (chord-tones-only mode): the fretboard treats the
  // chord itself as the scale, so the chord root takes the root color and
  // degree/interval labels, and no tone is marked as outside the scale.
  const chordFinderActive = Boolean(chord?.chordFinderActive);
  const pickedPcs = Array.isArray(chord?.pickedPcs) ? chord.pickedPcs : [];
  const chordFinderMatches = chordFinderActive
    ? identifyChord(pickedPcs, divisions)
    : [];
  const pickedPcSet = pickedPcs.length > 0 ? new Set(pickedPcs) : null;
  const scaleOptions = scale?.scaleOptions ?? [];
  const scaleFinderMatches = chordFinderActive
    ? identifyScales(pickedPcs, divisions, scaleOptions, MAX_SCALE_MATCHES)
    : [];

  // Chords and modes of the selected scale; the chromatic scale has neither
  const scaleDef = scaleOptions.find((option) => option.label === scale?.scale);
  const scaleHarmony = Boolean(scaleDef?.name);
  const scaleChords = scaleHarmony
    ? chordsInScale(safeRootIx, scaleIntervals, divisions)
    : [];
  const scaleModes = scaleHarmony
    ? modesOfScale(scaleDef, safeRootIx, divisions, scaleOptions)
    : [];

  const chordAsScale =
    !chordFinderActive &&
    Boolean(chord?.showChord) &&
    Boolean(chord?.hideNonChord) &&
    Boolean(chord?.chordIgnoresScale) &&
    isFiniteNumber(transposedChordRootPc) &&
    (chordTonePcs?.size ?? 0) > 0;
  const fretboardRootIx =
    chordAsScale && transposedChordRootPc !== undefined
      ? transposedChordRootPc
      : safeRootIx;
  const fretboardIntervals =
    chordAsScale && chordTonePcs && transposedChordRootPc !== undefined
      ? [...chordTonePcs]
          .map((pc) => (pc - transposedChordRootPc + divisions) % divisions)
          .sort((a, b) => a - b)
      : scaleIntervals;

  return {
    state: {
      root: scale?.root,
      scale: scale?.scale,
      intervals: scaleIntervals,
      randomizeMode: randomize?.randomizeMode,
      chordRoot: chord?.chordRoot,
      chordType: chord?.chordType,
      showChord: chord?.showChord,
      hideNonChord: chord?.hideNonChord,
      chordCapoRelative,
      chordIgnoresScale: Boolean(chord?.chordIgnoresScale),
      chordFinderActive,
      pickedPcs,
      defaultRoot: defaults?.root,
      defaultScale: defaults?.scale,
      defaultChordRoot: defaults?.chordRoot,
      defaultChordType: defaults?.chordType,
    },
    actions: {
      setRoot: scale?.setRoot,
      setScale: scale?.setScale,
      setRandomizeMode: randomize?.setRandomizeMode,
      onRandomize: randomize?.onRandomize,
      onRootChange: chord?.setChordRoot,
      onTypeChange: chord?.setChordType,
      setShowChord: chord?.setShowChord,
      setHideNonChord: chord?.setHideNonChord,
      setChordCapoRelative: chord?.setChordCapoRelative,
      setChordIgnoresScale: chord?.setChordIgnoresScale,
      setChordFinderActive: chord?.setChordFinderActive,
      togglePickedPc: chord?.togglePickedPc,
      clearPickedPcs: chord?.clearPickedPcs,
    },
    meta: {
      sysNames: system?.sysNames ?? [],
      scaleOptions,
      scaleTonePcs,
      scaleToneLabels,
      scaleChords,
      scaleModes,
      refFreq: Number(system?.system?.refFreq) || 440,
      chordTonePcs,
      chordOverlayPcs,
      system: system?.system,
      rootIx: safeRootIx,
      fretboardRootIx,
      fretboardIntervals,
      // While picking notes for the chord finder, the fretboard shows every
      // note (so out-of-scale ones can be picked) and outlines the picks as
      // a chord rooted on the best match.
      fretboardShowAllNotes: chordFinderActive,
      fretboardChordPcs: chordFinderActive ? pickedPcSet : chordOverlayPcs,
      fretboardChordRootPc: chordFinderActive
        ? (chordFinderMatches[0]?.rootPc ?? null)
        : transposedChordRootPc,
      fretboardHideNonChord: chordFinderActive
        ? false
        : Boolean(chord?.hideNonChord),
      chordFinderMatches,
      scaleFinderMatches,
      // Picked notes are sounding pitches; a capo-relative chord root is a
      // shape root, so applying a match must subtract this offset.
      chordRootOffset: transposeBy,
      nameForPc: system?.nameForPc,
      chordRootPc: transposedChordRootPc,
      capoFret,
      originalChordRoot: chord?.chordRoot,
      transposedChordRoot,
      isChordTransposed: chordCapoRelative && effectiveCapoPitchOffset !== 0,
    },
  };
}
