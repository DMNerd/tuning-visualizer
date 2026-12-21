import clsx from "clsx";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { FOCUS_RING } from "@shared/ui/buttonStyles";
import {
  inspectorCardClass,
  inspectorHelpClass,
  inspectorLabelClass,
} from "@shared/ui/inspectorStyles";
import type { CapoChordDisplay } from "@features/theory/model/chordCapoDisplay";
import type {
  ChordSummary,
  ChordTone,
} from "@features/theory/model/chordToneAnalysis";

// "Shape → Sounds" readout for capo-relative chords.
export function CapoChordField({ display }: { display: CapoChordDisplay }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2" aria-label={display.ariaLabel}>
      <span className={inspectorLabelClass}>{t("theory.capoChord")}</span>
      {display.hasActiveTransposition ? (
        <div className="flex w-fit flex-wrap items-baseline gap-x-2 gap-y-1 rounded-[10px] bg-raised px-3 py-2.5 text-[13px]">
          <span className="inline-flex items-baseline gap-1">
            <small className="text-[11px] text-muted">
              {t("theory.capoShape")}
            </small>
            <strong className="font-mono">{display.shapeChordLabel}</strong>
          </span>
          <span className="text-muted" aria-hidden="true">
            {"→"}
          </span>
          <span className="inline-flex items-baseline gap-1">
            <small className="text-[11px] text-muted">
              {t("theory.capoSounds")}
            </small>
            <strong className="font-mono text-note-text">
              {display.soundingChordLabel}
            </strong>
          </span>
          <small className="text-[11px] text-muted">
            {t("theory.capoFret", { fret: display.safeCapoFret })}
          </small>
        </div>
      ) : (
        <p className={inspectorHelpClass}>{display.summaryText}</p>
      )}
    </div>
  );
}

function toneAriaLabel(t: TFunction, tone: ChordTone, showChord: boolean) {
  if (!showChord) return `${tone.noteName}`;
  return tone.inScale
    ? t("theory.toneDegreeAria", {
        note: tone.noteName,
        degree: tone.degree ?? t("theory.unknownDegree"),
      })
    : t("theory.toneOutsideAria", { note: tone.noteName });
}

// "Chord tones in scale" box: fit count, then one mono chip per tone (click
// to play).
export function ChordToneField({
  chordTones,
  chordSummary,
  showChord,
  onPlayTone,
}: {
  chordTones: readonly ChordTone[];
  chordSummary?: ChordSummary | null;
  showChord: boolean;
  onPlayTone?: (pc: number) => void;
}) {
  const { t } = useTranslation();
  if (chordTones.length === 0 && !chordSummary?.text) return null;
  const inScale = chordTones.filter((tone) => tone.inScale).length;
  const fits = inScale === chordTones.length;
  return (
    <div className={clsx(inspectorCardClass, "gap-1.5")}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12px] text-muted">
          {t("theory.chordTonesInScale")}
        </span>
        {showChord && chordTones.length > 0 ? (
          <span
            className={clsx(
              "text-[11px]",
              fits ? "text-success-text" : "text-warn-text",
            )}
          >
            {t("theory.fitCount", { inScale, total: chordTones.length })}
          </span>
        ) : null}
      </div>
      {chordTones.length > 0 ? (
        <ul
          className="m-0 flex list-none flex-wrap gap-1.5 p-0"
          aria-label={t("theory.chordTones")}
        >
          {chordTones.map((tone) => (
            <li key={tone.pc}>
              <button
                type="button"
                className={clsx(
                  "min-h-11 cursor-pointer rounded-[6px] border-0 px-2 py-1 font-mono text-[12px] tablet:min-h-0",
                  FOCUS_RING,
                  !showChord
                    ? "bg-chip text-fg"
                    : tone.inScale
                      ? "bg-accent-tint text-note-text"
                      : "bg-warn-tint text-warn-text",
                )}
                aria-label={toneAriaLabel(t, tone, showChord)}
                title={t("theory.clickToPlay")}
                onClick={() => onPlayTone?.(tone.pc)}
              >
                {tone.noteName}
                {showChord
                  ? ` · ${
                      tone.inScale
                        ? t("theory.toneDegree", { degree: tone.degree ?? "–" })
                        : t("theory.toneOutside")
                    }`
                  : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {chordSummary?.text ? (
        <p className={inspectorHelpClass}>{chordSummary.text}</p>
      ) : null}
    </div>
  );
}
