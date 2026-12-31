import { memo, useMemo } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";

import { buildChordPCsFromPc } from "@domain/theory/chords";
import { getEffectiveCapoPitchOffset } from "@domain/theory/capoChords";
import { chordFrequencies } from "@domain/theory/playback";
import { resolveSongChords } from "@features/share";
import { useTheoryStore } from "@features/theory/store/useTheoryStore";
import { playTones } from "@shared/lib/audio/tonePlayer";
import { mod } from "@shared/lib/math";
import type { TheoryControlModel } from "@features/theory/model/controlModel";
import { focusVisibleRing } from "@app/shell/stageStyles";

export interface SongChordsRowProps {
  controlModel: TheoryControlModel;
  capoFret: number;
}

// The chords of the song that a link opened. They are the shapes that are
// played, so with a capo they sound higher than their names say.
function SongChordsRow({ controlModel, capoFret }: SongChordsRowProps) {
  const { t } = useTranslation();
  const symbols = useTheoryStore((state) => state.songChords);
  const { state, actions, meta } = controlModel;
  const { nameForPc, refFreq } = meta;
  const divisions = meta.system?.divisions ?? 12;

  const chords = useMemo(
    () => resolveSongChords(symbols, { divisions, nameForPc }),
    [symbols, divisions, nameForPc],
  );
  if (chords.length === 0) return null;

  const select = ({ pc, root, type }: (typeof chords)[number]) => {
    actions.setChordCapoRelative(true);
    actions.onRootChange(root);
    actions.onTypeChange(type);
    actions.setShowChord(true);
    const sounding = mod(
      pc + getEffectiveCapoPitchOffset(capoFret, divisions),
      divisions,
    );
    playTones(
      chordFrequencies(
        sounding,
        buildChordPCsFromPc(sounding, type, divisions),
        divisions,
        refFreq,
      ),
      { together: true },
    );
  };

  return (
    <section
      aria-label={t("stage.songChords")}
      className="flex shrink-0 items-center gap-2 print:hidden"
    >
      <span className="shrink-0 text-body text-muted max-tablet:sr-only">
        {t(capoFret > 0 ? "stage.songChordsCapo" : "stage.songChords")}
      </span>
      <ul className="m-0 flex min-w-0 list-none gap-1.5 overflow-x-auto p-1 tablet:flex-wrap">
        {chords.map((chord) => {
          const active =
            Boolean(state.showChord) &&
            state.chordRoot === chord.root &&
            state.chordType === chord.type;
          return (
            <li key={chord.symbol} className="shrink-0">
              <button
                type="button"
                aria-pressed={active}
                aria-label={t("theory.showChordAria", { chord: chord.symbol })}
                onClick={() => select(chord)}
                className={clsx(
                  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-control border px-2.5 font-sans text-control font-semibold transition-colors duration-200 tablet:min-h-8",
                  focusVisibleRing,
                  active
                    ? "border-accent-tint-line bg-accent-tint text-note-text"
                    : "border-control-line bg-transparent text-fg hover:bg-raised",
                )}
              >
                {chord.symbol}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default memo(SongChordsRow);
