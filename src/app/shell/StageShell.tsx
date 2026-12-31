import { useCallback, type RefObject } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";

import ScaleTonesRow from "@app/shell/ScaleTonesRow";
import SongChordsRow from "@app/shell/SongChordsRow";
import StageToolbar from "@app/shell/StageToolbar";
import { Fretboard } from "@features/fretboard";
import { SafeSection } from "@shared/ui";
import type { DisplayPrefs } from "@shared/config/appDefaults";
import type { BoardMeta } from "@domain/meta/meta";
import type { useInstrumentDomain } from "@features/instrument";
import type { useTheoryDomain } from "@features/theory";
import type { TheoryPanelContainerProps } from "@features/theory/containers/TheoryPanelContainer";
import type { SelectNoteHandler } from "@features/fretboard/components/Fretboard";

type InstrumentDomain = ReturnType<typeof useInstrumentDomain>;

export interface StageShellProps {
  boardRef: RefObject<SVGSVGElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  isFs: boolean;
  toggleFs: () => void;
  displayPrefs: DisplayPrefs;
  setShow: (mode: DisplayPrefs["show"]) => void;
  theoryDomain: ReturnType<typeof useTheoryDomain>;
  theoryPanel: TheoryPanelContainerProps;
  chordSymbol: string | null;
  instrumentState: InstrumentDomain["instrumentState"];
  drawFrets: number;
  boardMeta: BoardMeta | null;
  capo: InstrumentDomain["capo"];
  onResetCapo: () => void;
}

export default function StageShell({
  boardRef,
  stageRef,
  isFs,
  toggleFs,
  displayPrefs,
  setShow,
  theoryDomain,
  theoryPanel,
  chordSymbol,
  instrumentState,
  drawFrets,
  boardMeta,
  capo,
  onResetCapo,
}: StageShellProps) {
  const { t } = useTranslation();
  const { strings, tuning } = instrumentState;
  const { capoFret, toggleCapoAt, effectiveStringMeta } = capo;
  const { handleSelectNote: handleTheorySelectNote } = theoryDomain.handlers;
  const {
    show,
    showOpen,
    showFretNums,
    dotSize,
    lefty,
    openOnlyInMode,
    colorByDegree,
    colorByShape,
    accidental,
    microLabelStyle,
    noteNaming,
  } = displayPrefs;
  const { controlModel } = theoryPanel;
  const { meta } = controlModel;

  const handleSelectNote = useCallback<SelectNoteHandler>(
    (pc, providedName, event) => {
      handleTheorySelectNote(pc, providedName, event, {
        capoFret,
      });
    },
    [capoFret, handleTheorySelectNote],
  );

  return (
    <div
      ref={stageRef}
      className={clsx(
        "flex min-h-full w-full flex-col gap-2.5 bg-bg max-tablet:landscape:h-full tablet:h-full tablet:gap-3",
        isFs ? "justify-center" : "justify-start",
      )}
    >
      <StageToolbar
        show={show}
        setShow={setShow}
        capoFret={capoFret}
        onRemoveCapo={onResetCapo}
        drawFrets={drawFrets}
        chordFinderActive={controlModel.state.chordFinderActive}
        isFs={isFs}
        onToggleFs={toggleFs}
      />
      <SongChordsRow controlModel={controlModel} capoFret={capoFret} />
      <section
        aria-label={t("stage.board")}
        className={clsx(
          "tv-stage__surface relative w-full rounded-[10px] bg-board p-1 max-tablet:[--panel:var(--board)] max-tablet:landscape:flex max-tablet:landscape:min-h-0 max-tablet:landscape:flex-1 tablet:rounded-[14px] tablet:border tablet:border-line-soft tablet:bg-panel tablet:p-3",
          isFs
            ? "flex min-h-0 flex-1"
            : "tablet:flex tablet:min-h-[200px] tablet:flex-col",
        )}
        onDoubleClick={() => toggleFs()}
      >
        <div
          className={clsx(
            "relative w-full max-tablet:landscape:h-auto max-tablet:landscape:min-h-0 max-tablet:landscape:flex-1",
            isFs
              ? "grid min-h-0 flex-1 place-items-center"
              : "tv-stage__board grid place-items-center tablet:flex tablet:min-h-0 tablet:flex-col",
            lefty && "is-lefty",
          )}
        >
          <SafeSection onReset={onResetCapo} section="board">
            <Fretboard
              ref={boardRef}
              strings={strings}
              frets={drawFrets}
              tuning={tuning}
              rootIx={meta.fretboardRootIx}
              intervals={meta.fretboardIntervals}
              accidental={accidental}
              noteNaming={noteNaming}
              microLabelStyle={microLabelStyle}
              show={show}
              showOpen={showOpen}
              showFretNums={showFretNums}
              dotSize={dotSize}
              lefty={lefty}
              system={theoryDomain.system.system}
              chordPCs={meta.fretboardChordPcs}
              chordRootPc={meta.fretboardChordRootPc}
              showAllNotes={meta.fretboardShowAllNotes}
              openOnlyInMode={openOnlyInMode}
              colorByDegree={colorByDegree}
              colorByShape={colorByShape}
              hideNonChord={meta.fretboardHideNonChord}
              stringMeta={effectiveStringMeta}
              boardMeta={boardMeta}
              onSelectNote={handleSelectNote}
              capoFret={capoFret}
              onSetCapo={toggleCapoAt}
            />
          </SafeSection>
        </div>
      </section>
      {/* Phone landscape gives the board the height; the Scale tool lists the tones. */}
      <div className="shrink-0 max-tablet:landscape:hidden">
        <ScaleTonesRow controlModel={controlModel} chordSymbol={chordSymbol} />
      </div>
    </div>
  );
}
