import { useId, useState } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import ToggleSwitch from "@shared/ui/ToggleSwitch";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  inspectorButtonClass,
  inspectorHintClass,
  inspectorLabelClass,
} from "@shared/ui/inspectorStyles";
import {
  formatChordName,
  formatChordSymbol,
  type ChordMatch,
} from "@domain/theory/chordIdentify";
import type { ChordType } from "@domain/theory/chords";
import type { ScaleMatch } from "@domain/theory/scaleIdentify";
import { mod } from "@shared/lib/math";
import { intervalLabel } from "@domain/theory/tonalAdapter";
import type { NameForPc } from "@features/theory/hooks/useSystemNoteNames";

export type ChordFinderState = {
  chordFinderActive?: boolean;
  pickedPcs?: number[];
};

export type ChordFinderActions = {
  setChordFinderActive: (active: boolean) => void;
  togglePickedPc: (pc: number) => void;
  clearPickedPcs: () => void;
  onRootChange: (root: string) => void;
  onTypeChange: (type: ChordType) => void;
  setShowChord: (show: boolean) => void;
  setRoot?: (root: string) => void;
  setScale?: (scale: string) => void;
};

export type ChordFinderMeta = {
  nameForPc?: NameForPc;
  divisions?: number;
  matches?: ChordMatch[];
  scaleMatches?: ScaleMatch[];
  chordRootOffset?: number;
};

export type ChordFinderProps = {
  state: ChordFinderState;
  actions: ChordFinderActions;
  meta: ChordFinderMeta;
};

const MAX_ALTERNATIVES = 5;
const SCALES_SHOWN = 6;
const resultRowClass = clsx(
  "flex min-h-11 w-full min-w-0 items-center justify-between gap-3 border-0 border-b border-line-soft bg-transparent px-3 text-left font-[inherit] text-[12.5px] text-fg last:border-b-0 tablet:min-h-9",
);
const resultButtonClass = clsx(
  resultRowClass,
  "cursor-pointer transition-colors hover:bg-fg/5 focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus",
);
const resultMetaClass = "shrink-0 text-[11px] text-muted";

function MatchRow({
  match,
  nameForPc,
  onShow,
}: {
  match: ChordMatch;
  nameForPc: NameForPc;
  onShow: (match: ChordMatch, appType: ChordType) => void;
}) {
  const { appType } = match;
  const { t } = useTranslation();
  const symbol = formatChordSymbol(match, nameForPc);
  const name = formatChordName(match, nameForPc);
  const label = <span className="min-w-0 truncate">{symbol}</span>;
  if (!appType) {
    return (
      <li className={resultRowClass} title={name}>
        {label}
        <span className={resultMetaClass}>{t("theory.resultChord")}</span>
      </li>
    );
  }
  return (
    <li className="flex">
      <button
        type="button"
        className={resultButtonClass}
        onClick={() => onShow(match, appType)}
        aria-label={t("theory.showMatchAria", { chord: `${symbol} (${name})` })}
        title={name}
      >
        {label}
        <span className={resultMetaClass} aria-hidden="true">
          {t("theory.resultChordShow")}
        </span>
      </button>
    </li>
  );
}

function ScaleMatchRow({
  match,
  nameForPc,
  onShow,
}: {
  match: ScaleMatch;
  nameForPc: NameForPc;
  onShow: (match: ScaleMatch) => void;
}) {
  const { t } = useTranslation();
  const scale = `${nameForPc(match.rootPc)} ${match.label}`;
  const detail = match.exact
    ? t("theory.scaleMatchExact")
    : t("theory.scaleMatchAdds", {
        notes: match.extraPcs.map(nameForPc).join(", "),
      });
  return (
    <li className="flex">
      <button
        type="button"
        className={resultButtonClass}
        onClick={() => onShow(match)}
        aria-label={`${t("theory.showScaleMatchAria", { scale })}, ${detail}`}
        title={detail}
      >
        <span className="min-w-0 truncate">{scale}</span>
        <span className={resultMetaClass} aria-hidden="true">
          {t("theory.resultScaleUse")}
        </span>
      </button>
    </li>
  );
}

function ChordFinder({ state, actions, meta }: ChordFinderProps) {
  const { t } = useTranslation();
  const { chordFinderActive = false, pickedPcs = [] } = state;
  const {
    setChordFinderActive,
    togglePickedPc,
    clearPickedPcs,
    onRootChange,
    onTypeChange,
    setShowChord,
    setRoot,
    setScale,
  } = actions;
  const {
    nameForPc = (pc: number) => String(pc),
    divisions = 12,
    matches = [],
    scaleMatches = [],
    chordRootOffset = 0,
  } = meta;
  const toggleId = useId();
  const pickedLabelId = useId();
  const [showAllScales, setShowAllScales] = useState(false);

  const [best, ...alternatives] = matches;
  const shownScales = showAllScales
    ? scaleMatches
    : scaleMatches.slice(0, SCALES_SHOWN);

  const showMatch = (match: ChordMatch, appType: ChordType) => {
    // Matches are named from sounding pitches; a capo-relative chord root is
    // the shape root, so undo the capo offset before loading it.
    onRootChange(nameForPc(mod(match.rootPc - chordRootOffset, divisions)));
    onTypeChange(appType);
    setShowChord(true);
    setChordFinderActive(false);
  };

  const showScale = (match: ScaleMatch) => {
    setRoot?.(nameForPc(match.rootPc));
    setScale?.(match.label);
    setChordFinderActive(false);
  };

  // two notes: the interval from the first pick to the second
  const interval =
    pickedPcs.length === 2
      ? intervalLabel(mod(pickedPcs[1] - pickedPcs[0], divisions), divisions)
      : null;

  let status: string | null = null;
  if (pickedPcs.length === 1) {
    status = t("theory.finderOneMore");
  } else if (pickedPcs.length > 2 && !best) {
    status = scaleMatches.length
      ? t("theory.finderNoMatch")
      : t("theory.finderNoMatchAny");
  }

  const shownChords = best
    ? [best, ...alternatives.slice(0, MAX_ALTERNATIVES)]
    : [];
  const hasResults = shownChords.length > 0 || scaleMatches.length > 0;

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <span className={inspectorLabelClass}>{t("theory.finderTitle")}</span>
      <ToggleSwitch
        id={toggleId}
        name="chord-finder-active"
        checked={chordFinderActive}
        onChange={(e) => setChordFinderActive(e.target.checked)}
      >
        {t("theory.finderToggle")}
      </ToggleSwitch>
      {chordFinderActive && pickedPcs.length === 0 ? (
        <span className={inspectorHintClass}>
          {t("theory.finderHelpActive")}
        </span>
      ) : null}

      {pickedPcs.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={inspectorHintClass} id={pickedLabelId}>
            {t("theory.picked")}
          </span>
          <ul
            className="m-0 flex list-none flex-wrap gap-1.5 p-0"
            aria-labelledby={pickedLabelId}
          >
            {pickedPcs.map((pc, index) => {
              const role = [
                best?.degrees[pc],
                index === 0 && best && pc !== best.rootPc
                  ? t("theory.bass")
                  : "",
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <li key={pc}>
                  <button
                    type="button"
                    className={clsx(
                      "min-h-11 cursor-pointer rounded-[6px] border-0 bg-chip px-2 py-1 font-mono text-[12px] text-fg hover:line-through tablet:min-h-0",
                      FOCUS_RING,
                    )}
                    onClick={() => togglePickedPc(pc)}
                    aria-label={t("theory.removeNote", { note: nameForPc(pc) })}
                    title={
                      role
                        ? `${role} · ${t("theory.remove")}`
                        : t("theory.remove")
                    }
                  >
                    {nameForPc(pc)}
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className={clsx(
              "ml-auto inline-flex min-h-11 cursor-pointer items-center rounded-[6px] border border-control-line bg-transparent px-2 font-[inherit] text-[11.5px] text-muted transition-colors hover:text-fg tablet:min-h-[26px]",
              FOCUS_RING,
            )}
            onClick={clearPickedPcs}
            aria-label={t("theory.clearPicked")}
          >
            {t("theory.clear")}
          </button>
        </div>
      ) : null}

      <div aria-live="polite" className="flex min-w-0 flex-col gap-2.5">
        {interval ? (
          <span className={inspectorHintClass}>
            {t("theory.finderInterval", { interval })}
          </span>
        ) : null}
        {status ? <span className={inspectorHintClass}>{status}</span> : null}
        {hasResults ? (
          <ul
            className="m-0 flex list-none flex-col overflow-hidden rounded-[10px] border border-line-soft p-0"
            aria-label={t("theory.finderResults")}
          >
            {shownChords.map((match) => (
              <MatchRow
                key={`${match.rootPc}-${match.id}`}
                match={match}
                nameForPc={nameForPc}
                onShow={showMatch}
              />
            ))}
            {shownScales.map((match) => (
              <ScaleMatchRow
                key={`${match.rootPc}-${match.label}`}
                match={match}
                nameForPc={nameForPc}
                onShow={showScale}
              />
            ))}
          </ul>
        ) : null}
        {scaleMatches.length > SCALES_SHOWN ? (
          <button
            type="button"
            className={clsx(inspectorButtonClass, "self-start")}
            onClick={() => setShowAllScales((shown) => !shown)}
            aria-expanded={showAllScales}
          >
            {showAllScales
              ? t("theory.scaleMatchesFewer")
              : t("theory.scaleMatchesAll", { count: scaleMatches.length })}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default ChordFinder;
