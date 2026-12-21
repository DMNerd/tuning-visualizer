import { useMemo } from "react";
import clsx from "clsx";
import { ErrorBoundary } from "react-error-boundary";
import { useTranslation } from "react-i18next";
import { FiRotateCcw } from "react-icons/fi";

import ErrorFallback from "@shared/ui/ErrorFallback";
import { InspectorDivider, InspectorPanel } from "@shared/ui/Inspector";
import {
  inspectorButtonClass,
  inspectorIconButtonClass,
  inspectorKeyHintClass,
} from "@shared/ui/inspectorStyles";
import SegmentedRadioGroup from "@shared/ui/SegmentedRadioGroup";
import ScaleControls from "@features/theory/components/ScaleControls";
import ScaleExtras from "@features/theory/components/ScaleExtras";
import ChordControls from "@features/theory/components/ChordControls";
import ChordFinder from "@features/theory/components/ChordFinder";
import { RANDOMIZE_MODES } from "@features/theory/hooks/useRandomScale";
import { mod } from "@shared/lib/math";
import { CHORD_DEFAULT, ROOT_DEFAULT } from "@shared/config/appDefaults";
import type { TheoryControlModel } from "@features/theory/model/controlModel";
import type { ChordType } from "@domain/theory/chords";
import type { NoteAccidental } from "@features/theory/hooks/useSystemNoteNames";

export type TheoryPanelContainerProps = {
  controlModel: TheoryControlModel;
  reset: { resetMusicalState: () => void };
};

export type ScalePanelProps = TheoryPanelContainerProps & {
  accidental?: NoteAccidental;
  setAccidental?: (accidental: NoteAccidental) => void;
};

// Scale tab: root, scale, random picks, then modes and chords of the scale.
export function ScalePanelContainer({
  controlModel,
  reset,
  accidental,
  setAccidental,
}: ScalePanelProps) {
  const { t } = useTranslation();
  const { state, actions, meta } = controlModel;
  const divisions = meta.system?.divisions ?? 12;
  const scaleOptions = meta.scaleOptions;

  // Loads a chord of the scale into the chord controls. Its root is a
  // sounding pitch; a capo-relative chord root is a shape root.
  const showChord = (rootPc: number, type: ChordType) => {
    actions.onRootChange(
      meta.nameForPc(mod(rootPc - (meta.chordRootOffset ?? 0), divisions)),
    );
    actions.onTypeChange(type);
    actions.setShowChord(true);
  };

  const defaultScale = useMemo(() => {
    const wanted = state.defaultScale;
    if (wanted && scaleOptions.some((option) => option.label === wanted)) {
      return wanted;
    }
    return scaleOptions[0]?.label ?? "";
  }, [state.defaultScale, scaleOptions]);
  const resetScale = () => {
    actions.setRoot(state.defaultRoot ?? "C");
    if (defaultScale) actions.setScale(defaultScale);
  };

  return (
    <InspectorPanel
      id="theory-panel"
      title={t("theory.scaleTitle")}
      actions={
        <div className="flex gap-1.5">
          <button
            type="button"
            className={inspectorButtonClass}
            title={t("theory.randomTitle")}
            aria-keyshortcuts="R"
            onClick={actions.onRandomize}
          >
            {t("theory.random")}
            <span
              className={clsx(inspectorKeyHintClass, "max-tablet:hidden")}
              aria-hidden="true"
            >
              {"R"}
            </span>
          </button>
          <button
            type="button"
            className={inspectorIconButtonClass}
            aria-label={t("theory.resetScaleAria")}
            title={t("theory.resetScaleAria")}
            onClick={resetScale}
          >
            <FiRotateCcw aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      }
    >
      <ErrorBoundary
        FallbackComponent={ErrorFallback}
        resetKeys={[state.root, state.scale]}
        onReset={reset.resetMusicalState}
      >
        <ScaleControls
          state={{ root: state.root, scale: state.scale, accidental }}
          actions={{
            setRoot: actions.setRoot,
            setScale: actions.setScale,
            setAccidental,
          }}
          meta={{
            sysNames: meta.sysNames,
            scaleOptions,
            divisions,
          }}
        />
        <SegmentedRadioGroup
          label={t("theory.randomPicks")}
          name="scale-randomize-mode"
          value={state.randomizeMode ?? RANDOMIZE_MODES.Both}
          onChange={actions.setRandomizeMode}
          options={[
            { value: RANDOMIZE_MODES.Both, label: t("theory.randomizeBoth") },
            {
              value: RANDOMIZE_MODES.ScaleOnly,
              label: t("theory.randomizeScaleOnly"),
            },
            {
              value: RANDOMIZE_MODES.KeyOnly,
              label: t("theory.randomizeKeyOnly"),
            },
          ]}
        />
        <InspectorDivider />
        <ScaleExtras
          setRoot={actions.setRoot}
          setScale={actions.setScale}
          showChord={showChord}
          scaleChords={meta.scaleChords}
          scaleModes={meta.scaleModes}
          nameForPc={meta.nameForPc}
          divisions={divisions}
          refFreq={meta.refFreq}
        />
      </ErrorBoundary>
    </InspectorPanel>
  );
}

// Chord tab: overlay, capo naming, tone analysis and the chord finder.
export function ChordPanelContainer({
  controlModel,
  reset,
}: TheoryPanelContainerProps) {
  const { t } = useTranslation();
  const { state, actions, meta } = controlModel;

  const resetChord = () => {
    actions.onRootChange(state.defaultChordRoot ?? ROOT_DEFAULT);
    actions.onTypeChange(state.defaultChordType ?? CHORD_DEFAULT);
    actions.setShowChord(false);
    actions.setHideNonChord(false);
    actions.setChordCapoRelative(false);
    actions.setChordIgnoresScale(false);
  };

  return (
    <InspectorPanel
      id="chord-panel"
      title={t("theory.chordTitle")}
      actions={
        <button
          type="button"
          className={inspectorIconButtonClass}
          aria-label={t("theory.resetChordAria")}
          title={t("theory.resetChordAria")}
          onClick={resetChord}
        >
          <FiRotateCcw aria-hidden="true" className="size-3.5" />
        </button>
      }
    >
      <ErrorBoundary
        FallbackComponent={ErrorFallback}
        resetKeys={[
          state.chordRoot,
          state.chordType,
          state.showChord,
          state.hideNonChord,
          state.chordCapoRelative,
          state.chordIgnoresScale,
        ]}
        onReset={reset.resetMusicalState}
      >
        <ChordControls
          state={{
            root: state.chordRoot,
            type: state.chordType,
            showChord: state.showChord,
            hideNonChord: state.hideNonChord,
            chordCapoRelative: state.chordCapoRelative,
            chordIgnoresScale: state.chordIgnoresScale,
          }}
          actions={{
            onRootChange: actions.onRootChange,
            onTypeChange: actions.onTypeChange,
            setShowChord: actions.setShowChord,
            setHideNonChord: actions.setHideNonChord,
            setChordCapoRelative: actions.setChordCapoRelative,
            setChordIgnoresScale: actions.setChordIgnoresScale,
          }}
          meta={{
            sysNames: meta.sysNames,
            nameForPc: meta.nameForPc,
            system: meta.system,
            rootIx: meta.rootIx,
            intervals: state.intervals,
            chordTonePcs: meta.chordTonePcs,
            chordRootPc: meta.chordRootPc,
            capoFret: meta.capoFret,
            originalChordRoot: meta.originalChordRoot,
            transposedChordRoot: meta.transposedChordRoot,
            isChordTransposed: meta.isChordTransposed,
          }}
        />
      </ErrorBoundary>

      <InspectorDivider />

      <ErrorBoundary
        FallbackComponent={ErrorFallback}
        resetKeys={[state.chordFinderActive, state.pickedPcs]}
        onReset={actions.clearPickedPcs}
      >
        <ChordFinder
          state={{
            chordFinderActive: state.chordFinderActive,
            pickedPcs: state.pickedPcs,
          }}
          actions={{
            setChordFinderActive: actions.setChordFinderActive,
            togglePickedPc: actions.togglePickedPc,
            clearPickedPcs: actions.clearPickedPcs,
            onRootChange: actions.onRootChange,
            onTypeChange: actions.onTypeChange,
            setShowChord: actions.setShowChord,
            setRoot: actions.setRoot,
            setScale: actions.setScale,
          }}
          meta={{
            nameForPc: meta.nameForPc,
            divisions: meta.system?.divisions,
            matches: meta.chordFinderMatches,
            scaleMatches: meta.scaleFinderMatches,
            chordRootOffset: meta.chordRootOffset,
          }}
        />
      </ErrorBoundary>
    </InspectorPanel>
  );
}
