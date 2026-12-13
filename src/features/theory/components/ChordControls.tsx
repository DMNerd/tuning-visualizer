import { memo, useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  chordLabel,
  chordTypesFor,
  isMicrotonalChordType,
} from "@domain/theory/chords";
import { ascendingFrequencies } from "@domain/theory/playback";
import { playTones } from "@shared/lib/audio/tonePlayer";
import {
  arrayRefAndLengthEqual,
  keysIdentical,
  objectRefAndKeyEqual,
  setRefAndSizeEqual,
} from "@shared/lib/memo";
import { useScaleAndChord } from "@features/theory/hooks/useScaleAndChord";
import ChordTypePicker from "@features/theory/components/ChordTypePicker";
import {
  CapoChordField,
  ChordToneField,
} from "@features/theory/components/ChordToneFields";
import ToggleSwitch from "@shared/ui/ToggleSwitch";
import { InspectorField, InspectorSelect } from "@shared/ui/Inspector";
import { inspectorHintClass } from "@shared/ui/inspectorStyles";
import { buildCapoChordDisplay } from "@features/theory/model/chordCapoDisplay";
import {
  buildChordTones,
  buildChordSummary,
} from "@features/theory/model/chordToneAnalysis";
import type { NameForPc } from "@features/theory/hooks/useSystemNoteNames";
import type { ChordType } from "@domain/theory/chords";

type FlagSetter = (value: boolean) => void;

export type ChordControlsState = {
  root: string;
  type: ChordType;
  showChord: boolean;
  hideNonChord: boolean;
  chordCapoRelative?: boolean;
  chordIgnoresScale?: boolean;
};

export type ChordControlsActions = {
  onRootChange: (root: string) => void;
  onTypeChange: (type: ChordType) => void;
  setShowChord: FlagSetter;
  setHideNonChord: FlagSetter;
  setChordCapoRelative?: FlagSetter;
  setChordIgnoresScale?: FlagSetter;
};

export type ChordControlsMeta = {
  sysNames: string[];
  nameForPc?: NameForPc | null;
  system: { divisions: number; refFreq?: number; id?: string };
  rootIx?: number;
  intervals?: number[];
  chordTonePcs?: Set<number> | null;
  chordRootPc?: number | null;
  capoFret?: number;
  originalChordRoot?: string | null;
  transposedChordRoot?: string | null;
  isChordTransposed?: boolean;
};

export type ChordControlsProps = {
  state: ChordControlsState;
  actions: ChordControlsActions;
  meta: ChordControlsMeta;
};

function ChordControls({ state, actions, meta }: ChordControlsProps) {
  const { t } = useTranslation();
  const {
    root,
    type,
    showChord,
    hideNonChord,
    chordCapoRelative = false,
    chordIgnoresScale = false,
  } = state;
  const {
    onRootChange,
    onTypeChange,
    setShowChord,
    setHideNonChord,
    setChordCapoRelative,
    setChordIgnoresScale,
  } = actions;
  const {
    sysNames,
    nameForPc = null,
    system,
    rootIx,
    intervals,
    chordTonePcs,
    chordRootPc,
    capoFret = 0,
    originalChordRoot = root,
    transposedChordRoot = root,
    isChordTransposed = false,
  } = meta;

  const divisions = system?.divisions ?? 12;

  const chordTypes = useMemo(() => chordTypesFor(divisions), [divisions]);
  const chordLabels = useMemo(
    () =>
      Object.fromEntries(
        chordTypes.map((chordType) => [
          chordType,
          chordLabel(chordType, divisions),
        ]),
      ),
    [chordTypes, divisions],
  );

  const safeIntervals = Array.isArray(intervals) ? intervals : [];

  const { scaleSet, degreeForPc } = useScaleAndChord({
    system,
    rootIx: typeof rootIx === "number" ? rootIx : 0,
    intervals: safeIntervals,
    chordPCs: chordTonePcs,
    chordRootPc,
  });

  const chordTones = useMemo(
    () =>
      buildChordTones({
        chordTonePcs,
        chordRootPc,
        rootIx,
        divisions: system?.divisions,
        nameForPc,
        degreeForPc,
        scaleSet,
      }),
    [
      chordTonePcs,
      chordRootPc,
      degreeForPc,
      nameForPc,
      rootIx,
      scaleSet,
      system?.divisions,
    ],
  );

  const chordSummary = useMemo(
    () => buildChordSummary({ showChord, chordTones, scaleSet, t }),
    [chordTones, scaleSet, showChord, t],
  );

  const rootInputId = useId();
  const typeInputId = useId();
  const typeLabelId = useId();
  const capoRelativeId = useId();
  const ignoresScaleId = useId();
  const showChordId = useId();
  const chordOnlyId = useId();
  const chordTypeLabel = chordLabels[type] ?? chordLabel(type, divisions);

  const playTone = (pc: number) =>
    playTones(ascendingFrequencies([pc], divisions, system?.refFreq));
  const capoChordDisplay = buildCapoChordDisplay({
    chordCapoRelative,
    capoFret,
    isChordTransposed,
    originalChordRoot,
    transposedChordRoot,
    root,
    chordTypeLabel,
    t,
  });

  const pickRoot = (next: string) => {
    onRootChange(next);
    setShowChord(true);
  };
  const pickType = (next: ChordType) => {
    onTypeChange(next);
    setShowChord(true);
  };
  const chordOnly = showChord && hideNonChord;
  const hasMicrotonalTypes = chordTypes.some(isMicrotonalChordType);

  return (
    <>
      <ToggleSwitch
        id={showChordId}
        name="show-chord"
        checked={showChord}
        onChange={(e) => {
          setShowChord(e.target.checked);
          if (!e.target.checked) setHideNonChord(false);
        }}
      >
        {t("theory.showOverlay")}
      </ToggleSwitch>

      <InspectorField
        id="chord-controls"
        label={t("theory.chordOverlay")}
        htmlFor={typeInputId}
        labelId={typeLabelId}
      >
        <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-1.5">
          <InspectorSelect
            id={rootInputId}
            name="chord-root"
            value={root}
            aria-label={t("theory.chordRoot")}
            onChange={(e) => pickRoot(e.target.value)}
            centered
          >
            {sysNames.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </InspectorSelect>
          <ChordTypePicker
            id={typeInputId}
            chordTypes={chordTypes}
            labels={chordLabels}
            selectedType={type}
            onSelect={pickType}
            ariaLabelledBy={typeLabelId}
          />
        </div>
        {hasMicrotonalTypes ? (
          <span className={inspectorHintClass}>{t("theory.typesHint")}</span>
        ) : null}
      </InspectorField>

      <div className="flex min-w-0 flex-col">
        <ToggleSwitch
          id={chordOnlyId}
          name="chord-tones-only"
          checked={chordOnly}
          onChange={(e) => {
            if (e.target.checked) setShowChord(true);
            setHideNonChord(e.target.checked);
          }}
        >
          {t("theory.showChordTonesOnly")}
        </ToggleSwitch>
        <ToggleSwitch
          id={ignoresScaleId}
          name="chord-ignores-scale"
          checked={Boolean(chordIgnoresScale)}
          disabled={!chordOnly}
          onChange={(e) => setChordIgnoresScale?.(e.target.checked)}
        >
          <span title={t("theory.ignoresScaleHelp")}>
            {t("theory.ignoresScale")}
          </span>
        </ToggleSwitch>
        <ToggleSwitch
          id={capoRelativeId}
          name="chord-capo-relative"
          checked={Boolean(chordCapoRelative)}
          onChange={(e) => setChordCapoRelative?.(e.target.checked)}
        >
          {t("theory.capoRelative")}
        </ToggleSwitch>
        <span className={inspectorHintClass}>{capoChordDisplay.helpText}</span>
      </div>
      {chordCapoRelative ? <CapoChordField display={capoChordDisplay} /> : null}

      <ChordToneField
        chordTones={chordTones}
        chordSummary={chordSummary}
        showChord={showChord}
        onPlayTone={playTone}
      />
    </>
  );
}

const STATE_KEYS = [
  "root",
  "type",
  "showChord",
  "hideNonChord",
  "chordCapoRelative",
  "chordIgnoresScale",
];
const ACTION_KEYS = [
  "onRootChange",
  "onTypeChange",
  "setShowChord",
  "setHideNonChord",
  "setChordCapoRelative",
  "setChordIgnoresScale",
];
const META_IDENTITY_KEYS = [
  "sysNames",
  "nameForPc",
  "rootIx",
  "chordRootPc",
  "capoFret",
  "originalChordRoot",
  "transposedChordRoot",
  "isChordTransposed",
];

function areChordControlsPropsEqual(
  prev: ChordControlsProps,
  next: ChordControlsProps,
) {
  const prevMeta: Partial<ChordControlsMeta> = prev.meta ?? {};
  const nextMeta: Partial<ChordControlsMeta> = next.meta ?? {};
  return (
    keysIdentical(prev.state, next.state, STATE_KEYS) &&
    keysIdentical(prev.actions, next.actions, ACTION_KEYS) &&
    keysIdentical(prevMeta, nextMeta, META_IDENTITY_KEYS) &&
    objectRefAndKeyEqual(prevMeta.system, nextMeta.system, "id") &&
    objectRefAndKeyEqual(prevMeta.system, nextMeta.system, "divisions") &&
    arrayRefAndLengthEqual(prevMeta.intervals, nextMeta.intervals) &&
    setRefAndSizeEqual(prevMeta.chordTonePcs, nextMeta.chordTonePcs)
  );
}

// Comparator strategy: shallow/reference-first checks keep comparator cost low.
// Upstream should keep stable references for system/interval/chord set props.
const ChordControlsMemo = memo(ChordControls, areChordControlsPropsEqual);

export default ChordControlsMemo;
