import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { chordFrequencies } from "@domain/theory/playback";
import { buildChordPCsFromPc } from "@domain/theory/chords";
import { playTones } from "@shared/lib/audio/tonePlayer";
import { InspectorDisclosure } from "@shared/ui/Inspector";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  inspectorChipClass,
  inspectorHintClass,
} from "@shared/ui/inspectorStyles";
import type { NameForPc } from "@features/theory/hooks/useSystemNoteNames";
import type { ChordType } from "@domain/theory/chords";
import type { DegreeChords, ScaleMode } from "@domain/theory/scaleHarmony";

export type ScaleExtrasProps = {
  setRoot: (root: string) => void;
  setScale: (scale: string) => void;
  showChord?: (rootPc: number, type: ChordType) => void;
  scaleChords?: DegreeChords[];
  scaleModes?: ScaleMode[];
  nameForPc?: NameForPc;
  divisions?: number;
  refFreq?: number;
};

const chipList = "m-0 flex list-none flex-wrap gap-1.5 p-0";

// "Modes of this scale" and "Chords in this scale".
export default function ScaleExtras({
  setRoot,
  setScale,
  showChord,
  scaleChords = [],
  scaleModes = [],
  nameForPc = (pc: number) => String(pc),
  divisions = 12,
  refFreq = 440,
}: ScaleExtrasProps) {
  const { t } = useTranslation();

  // loading a chord of the scale also plays it
  const loadChord = (rootPc: number, type: ChordType) => {
    showChord?.(rootPc, type);
    playTones(
      chordFrequencies(
        rootPc,
        buildChordPCsFromPc(rootPc, type, divisions),
        divisions,
        refFreq,
      ),
      { together: true },
    );
  };
  const chordSymbol = (rootPc: number, type: ChordType) =>
    `${nameForPc(rootPc)}${type === "M" ? "" : type}`;
  // each degree's main chord (with its numeral), then the others
  const mainChords = scaleChords.flatMap(({ degree, numeral, rootPc, types }) =>
    types.length > 0 ? [{ degree, numeral, rootPc, type: types[0] }] : [],
  );
  const otherChords = scaleChords.flatMap(({ degree, rootPc, types }) =>
    types.slice(1).map((type) => ({ degree, rootPc, type })),
  );

  return (
    <>
      {scaleModes.length > 0 ? (
        <InspectorDisclosure title={t("theory.modes")}>
          <ul className={chipList}>
            {scaleModes.map(({ rootPc, label }) => {
              const mode = `${nameForPc(rootPc)} ${label}`;
              return (
                <li key={`${rootPc}-${label}`}>
                  <button
                    type="button"
                    className={inspectorChipClass}
                    onClick={() => {
                      setRoot(nameForPc(rootPc));
                      setScale(label);
                    }}
                    aria-label={t("theory.showModeAria", { scale: mode })}
                  >
                    {mode}
                  </button>
                </li>
              );
            })}
          </ul>
        </InspectorDisclosure>
      ) : null}

      {mainChords.length > 0 ? (
        <InspectorDisclosure title={t("theory.scaleChordsTitle")}>
          <span className={inspectorHintClass}>
            {t("theory.scaleChordsHint")}
          </span>
          <ul
            className="m-0 grid list-none grid-cols-7 gap-1 p-0"
            aria-label={t("theory.scaleChords")}
          >
            {mainChords.map(({ degree, numeral, rootPc, type }) => {
              const symbol = chordSymbol(rootPc, type);
              return (
                <li key={degree} className="min-w-0">
                  <button
                    type="button"
                    className={clsx(
                      "flex min-h-11 w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-px rounded-[8px] border border-control-line bg-raised px-0.5 py-[5px] font-[inherit] text-[12px] leading-tight font-semibold text-fg transition-colors hover:border-input-line tablet:min-h-0",
                      FOCUS_RING,
                    )}
                    onClick={() => loadChord(rootPc, type)}
                    aria-label={t("theory.showChordAria", { chord: symbol })}
                    title={symbol}
                  >
                    <span className="max-w-full truncate">{symbol}</span>
                    {numeral ? (
                      <span
                        className="max-w-full truncate text-[10px] font-medium text-muted"
                        aria-hidden="true"
                      >
                        {numeral}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {otherChords.length > 0 ? (
            <>
              <span className={inspectorHintClass}>
                {t("theory.scaleChordsOther")}
              </span>
              <ul
                className={chipList}
                aria-label={t("theory.scaleChordsOther")}
              >
                {otherChords.map(({ degree, rootPc, type }) => {
                  const symbol = chordSymbol(rootPc, type);
                  return (
                    <li key={`${degree}-${type}`}>
                      <button
                        type="button"
                        className={inspectorChipClass}
                        onClick={() => loadChord(rootPc, type)}
                        aria-label={t("theory.showChordAria", {
                          chord: symbol,
                        })}
                      >
                        {symbol}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}
        </InspectorDisclosure>
      ) : null}
    </>
  );
}
