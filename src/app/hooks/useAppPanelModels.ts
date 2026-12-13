import { useMemo } from "react";
import type { useInstrumentDomain } from "@features/instrument";
import type { usePracticeMetronomeDomain } from "@features/practice";
import type { useTheoryDomain } from "@features/theory";
import type { DisplaySetters } from "@features/display/store/useDisplayPrefsStore";
import type { Resets } from "@shared/hooks/useResets";
import { buildDisplayControlModel } from "@features/display";
import { buildTheoryControlModel } from "@features/theory";
import { buildRawShareState } from "@features/share";
import {
  type DisplayPrefs,
  CHORD_DEFAULT,
  ROOT_DEFAULT,
  SCALE_DEFAULT,
} from "@shared/config/appDefaults";

type TheoryDomain = ReturnType<typeof useTheoryDomain>;
type InstrumentDomain = ReturnType<typeof useInstrumentDomain>;
type PracticeDomain = ReturnType<typeof usePracticeMetronomeDomain>;

export interface AppPanelModelsInput {
  theoryDomain: TheoryDomain;
  practiceDomain: PracticeDomain;
  instrumentDomain: InstrumentDomain;
  resetInstrumentFactory: Resets["resetInstrumentFactory"];
  resetMusicalState: Resets["resetMusicalState"];
  displayPrefs: DisplayPrefs;
  displaySetters: DisplaySetters;
}

export function useAppPanelModels({
  theoryDomain,
  practiceDomain,
  instrumentDomain,
  resetInstrumentFactory,
  resetMusicalState,
  displayPrefs,
  displaySetters,
}: AppPanelModelsInput) {
  const { buildInstrumentPanel, buildInstrumentControlModelWithReset } =
    instrumentDomain;
  const {
    system: theorySystem,
    scale: theoryScale,
    chord: theoryChord,
  } = theoryDomain;
  const { randomize, practiceActions, practicePanel, metronomeControlModel } =
    practiceDomain;

  const { systemId, root, setRoot } = theorySystem;
  const { scale, setScale, scaleOptions, intervals, defaultScale } =
    theoryScale;
  const { randomizeMode, setRandomizeMode } = randomize;
  const { randomizeScaleNow } = practiceActions;

  const instrumentPanel = useMemo(
    () => buildInstrumentPanel(resetInstrumentFactory),
    [buildInstrumentPanel, resetInstrumentFactory],
  );

  const instrumentControlModel = useMemo(
    () => buildInstrumentControlModelWithReset(resetInstrumentFactory),
    [buildInstrumentControlModelWithReset, resetInstrumentFactory],
  );

  const theoryControlModel = useMemo(
    () =>
      buildTheoryControlModel({
        // the theory domain's groups carry every field the model reads
        system: theorySystem,
        scale: { root, setRoot, scale, setScale, scaleOptions, intervals },
        chord: theoryChord,
        randomize: {
          randomizeMode,
          setRandomizeMode,
          onRandomize: randomizeScaleNow,
        },
        capo: {
          capoFret: instrumentDomain.capo?.capoFret,
        },
        defaults: {
          root: ROOT_DEFAULT,
          scale: defaultScale ?? SCALE_DEFAULT,
          chordRoot: ROOT_DEFAULT,
          chordType: CHORD_DEFAULT,
        },
      }),
    [
      theorySystem,
      theoryChord,
      root,
      setRoot,
      scale,
      setScale,
      scaleOptions,
      intervals,
      defaultScale,
      randomizeMode,
      setRandomizeMode,
      randomizeScaleNow,
      instrumentDomain.capo?.capoFret,
    ],
  );

  const theoryPanel = useMemo(
    () => ({
      controlModel: theoryControlModel,
      reset: { resetMusicalState },
    }),
    [theoryControlModel, resetMusicalState],
  );

  const displayControlModel = useMemo(
    () =>
      buildDisplayControlModel({
        displayPrefs,
        displaySetters,
        degreeCount: theoryControlModel.meta.fretboardIntervals.length,
      }),
    [
      displayPrefs,
      displaySetters,
      theoryControlModel.meta.fretboardIntervals.length,
    ],
  );

  const shareState = useMemo(
    () =>
      buildRawShareState({
        systemId,
        strings: instrumentDomain.instrumentState?.strings,
        frets: instrumentDomain.instrumentState?.frets,
        tuning: instrumentDomain.instrumentState?.tuning,
        stringMeta: instrumentDomain.instrumentState?.stringMeta,
        boardMeta: instrumentDomain.instrumentState?.boardMeta,
        neckFilterMode: instrumentDomain.instrumentState?.neckFilterMode,
        selectedPreset: instrumentDomain.presets?.selectedPreset,
        customTunings: instrumentDomain.customTunings?.customTunings,
      }),
    [
      systemId,
      instrumentDomain.instrumentState?.strings,
      instrumentDomain.instrumentState?.frets,
      instrumentDomain.instrumentState?.tuning,
      instrumentDomain.instrumentState?.stringMeta,
      instrumentDomain.instrumentState?.boardMeta,
      instrumentDomain.instrumentState?.neckFilterMode,
      instrumentDomain.presets?.selectedPreset,
      instrumentDomain.customTunings?.customTunings,
    ],
  );

  return {
    instrumentPanel,
    instrumentControlModel,
    theoryPanel,
    practicePanel,
    metronomeControlModel,
    displayControlModel,
    shareState,
  };
}
