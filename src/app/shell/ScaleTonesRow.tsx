import { memo, useMemo } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { FiAlertTriangle } from "react-icons/fi";

import { ascendingFrequencies } from "@domain/theory/playback";
import { degreeNumeral } from "@domain/theory/tonalAdapter";
import { playTones } from "@shared/lib/audio/tonePlayer";
import { buildChordFit } from "@features/theory/model/theoryPanelModel";
import { buildChordTones } from "@features/theory/model/chordToneAnalysis";
import type { TheoryControlModel } from "@features/theory/model/controlModel";
import { focusVisibleRing } from "@app/shell/stageStyles";

const ROMAN_DEGREES: Record<string, number> = {
  I: 1,
  II: 2,
  III: 3,
  IV: 4,
  V: 5,
  VI: 6,
  VII: 7,
};

// Degree against the major scale, e.g. "♭3" or "↓3".
function degreeLabel(steps: number, divisions: number): string | null {
  const match = /^(.*?)(VII|VI|IV|V|III|II|I)$/.exec(
    degreeNumeral(steps, divisions),
  );
  return match ? `${match[1]}${ROMAN_DEGREES[match[2]]}` : null;
}

function CheckIcon() {
  return (
    <svg
      className="size-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      aria-hidden="true"
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

export interface ScaleTonesRowProps {
  controlModel: TheoryControlModel;
  chordSymbol: string | null;
}

function ScaleTonesRow({ controlModel, chordSymbol }: ScaleTonesRowProps) {
  const { t } = useTranslation();
  const { state, meta } = controlModel;
  const { scaleTonePcs, scaleToneLabels, chordTonePcs, nameForPc, refFreq } =
    meta;
  const divisions = meta.system?.divisions ?? 12;
  const showChord = Boolean(state.showChord) && chordSymbol !== null;

  const fit = useMemo(() => {
    if (!showChord || !chordTonePcs || chordTonePcs.size === 0) return null;
    const scaleSet = new Set(scaleTonePcs);
    const degreeForPc = (pc: number) => {
      const ix = scaleTonePcs.indexOf(pc);
      return ix < 0 ? null : ix + 1;
    };
    const tones = buildChordTones({
      chordTonePcs,
      chordRootPc: meta.chordRootPc,
      rootIx: meta.rootIx,
      divisions,
      nameForPc,
      degreeForPc,
      scaleSet,
    });
    return { ...buildChordFit(scaleTonePcs, chordTonePcs, t), tones };
  }, [
    showChord,
    chordTonePcs,
    scaleTonePcs,
    meta.chordRootPc,
    meta.rootIx,
    divisions,
    nameForPc,
    t,
  ]);

  const rootIx = meta.rootIx ?? 0;
  const degreeOf = (pc: number, fallback: number | null) =>
    degreeLabel(pc - rootIx, divisions) ?? (fallback ?? "").toString();

  const playTone = (pc: number) =>
    playTones(ascendingFrequencies([pc], divisions, refFreq));

  return (
    <section
      aria-label={t("theory.scaleTones")}
      className="flex flex-wrap items-center gap-2 rounded-card border border-line-soft bg-panel px-3.5 py-3 print:hidden"
    >
      <span className="mr-1.5 text-body text-muted">
        {state.scale ? `${state.root} ${state.scale}` : state.root}
      </span>
      <ul className="m-0 flex list-none flex-wrap gap-1 p-0 tablet:gap-2">
        {scaleToneLabels.map((label, ix) => {
          const pc = scaleTonePcs[ix];
          const isRoot = ix === 0;
          const inChord = showChord && Boolean(chordTonePcs?.has(pc));
          return (
            // oxlint-disable-next-line react/no-array-index-key -- tones are identified by scale degree
            <li key={`${pc}-${ix}`}>
              <button
                type="button"
                title={t("theory.clickToPlay")}
                aria-label={t("theory.toneDegreeAria", {
                  note: label,
                  degree: ix + 1,
                })}
                onClick={() => playTone(pc)}
                className={clsx(
                  "inline-flex min-h-11 cursor-pointer items-center rounded-control border-0 px-2 py-1.5 tablet:px-2.5 font-sans text-control transition-[filter] duration-200 hover:brightness-110 tablet:min-h-0",
                  focusVisibleRing,
                  isRoot
                    ? "bg-root text-on-root"
                    : inChord
                      ? "bg-note text-on-root"
                      : "bg-chip text-fg",
                )}
              >
                <span className="inline-flex items-baseline gap-1.5">
                  <b className="font-mono">{label}</b>
                  <span className="text-[11px] opacity-80">
                    {degreeOf(pc, ix + 1)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <span className="flex-1" />
      {fit && chordSymbol ? (
        <span
          className={clsx(
            "flex items-center gap-1.5 text-body",
            fit.kind === "success" ? "text-success-text" : "text-fg",
          )}
        >
          {fit.kind === "success" ? (
            <CheckIcon />
          ) : (
            <FiAlertTriangle
              className="size-3.5 shrink-0 text-[color-mix(in_oklab,var(--root)_70%,var(--fg))]"
              aria-hidden="true"
            />
          )}
          {fit.kind === "success"
            ? t("stage.chordFits", {
                chord: chordSymbol,
                degrees: fit.tones
                  .map((tone) => degreeOf(tone.pc, tone.degree))
                  .join(" · "),
              })
            : t("stage.chordOutside", {
                chord: chordSymbol,
                notes: fit.tones
                  .filter((tone) => !tone.inScale)
                  .map((tone) => tone.noteName)
                  .join(" · "),
              })}
        </span>
      ) : null}
    </section>
  );
}

export default memo(ScaleTonesRow);
