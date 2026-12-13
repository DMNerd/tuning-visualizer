import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Fretboard } from "@features/fretboard";
import { findSystemByEdo, TUNINGS } from "@domain/theory/tuning";
import { normalizePresetMeta, type StringMeta } from "@domain/meta/meta";
import {
  applyNeckFilterModeToBoardMeta,
  type NeckFilterModeId,
} from "@domain/presets/neckFilterModes";
import { coerceAnyTuning } from "@features/instrument/hooks/usePresetBuilder";
import type { NoteNaming } from "@features/instrument/model/controlModel";
import type { EditorPack } from "@features/export/model/tuningPackNormalization";

const PREVIEW_SEMITONES = 12;
const NO_INTERVALS: number[] = [0];

export type TuningPackPreviewProps = {
  pack: EditorPack;
  neckFilterMode: NeckFilterModeId;
  noteNaming: NoteNaming;
};

// The first frets of the board as the app would draw this tuning.
export default function TuningPackPreview({
  pack,
  neckFilterMode,
  noteNaming,
}: TuningPackPreviewProps) {
  const { t } = useTranslation();
  const edo = pack.system.edo;
  const match = findSystemByEdo(TUNINGS, edo);
  const tuning = useMemo(() => coerceAnyTuning(pack) ?? [], [pack]);
  const meta = useMemo(
    () => normalizePresetMeta(pack.meta, { stringMetaFormat: "array" }),
    [pack.meta],
  );
  const stringMeta = Array.isArray(meta?.stringMeta)
    ? (meta.stringMeta as StringMeta[])
    : null;
  const boardMeta = useMemo(
    () =>
      applyNeckFilterModeToBoardMeta(meta?.board ?? null, {
        mode: neckFilterMode,
        edo,
        strings: tuning.length,
      }),
    [meta?.board, neckFilterMode, edo, tuning.length],
  );

  if (!match || tuning.length === 0) {
    return (
      <p className="m-0 grid h-[150px] place-items-center rounded-[8px] bg-board px-3 text-center text-body text-muted">
        {t("editor.previewUnavailable", { edo })}
      </p>
    );
  }

  const { divisions } = match.system;
  const frets = Math.round((PREVIEW_SEMITONES * divisions) / 12);

  return (
    <>
      <div className="grid h-[150px] place-items-center overflow-hidden rounded-[8px] bg-board p-1 [--fret-micro:var(--note-micro)] [&_svg]:block [&_svg]:h-full [&_svg]:w-full">
        <Fretboard
          strings={tuning.length}
          frets={frets}
          tuning={tuning}
          // A root outside 0..N-1 keeps every fretted note hidden, so only
          // the open strings are labelled.
          rootIx={-1}
          intervals={NO_INTERVALS}
          accidental="sharp"
          noteNaming={noteNaming}
          show="names"
          showOpen
          showFretNums
          dotSize={12}
          lefty={false}
          system={match.system}
          openOnlyInMode="none"
          colorByDegree={false}
          hideNonChord={false}
          stringMeta={stringMeta}
          boardMeta={boardMeta}
        />
      </div>
      {divisions > 12 ? (
        <span className="text-[11.5px] text-muted">
          {divisions === 24
            ? t("editor.previewQuarterTones")
            : t("editor.previewMicroFrets")}
        </span>
      ) : null}
    </>
  );
}
