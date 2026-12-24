import {
  memo,
  useLayoutEffect,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
} from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { useFretboardLayout } from "@features/fretboard/hooks/useFretboardLayout";
import { useSystemNoteNames } from "@features/theory/hooks/useSystemNoteNames";
import { useScaleAndChord } from "@features/theory/hooks/useScaleAndChord";
import { useInlays } from "@features/fretboard/hooks/useInlays";
import { useLabels } from "@features/fretboard/hooks/useLabels";
import { usePitchMapping } from "@features/fretboard/hooks/usePitchMapping";
import {
  MICRO_LABEL_STYLES,
  type BuildFretLabelOptions,
  type MicroLabelStyle,
} from "@shared/lib/fretLabels";
import type { DisplayPrefs } from "@shared/config/appDefaults";
import type { BoardMeta, StringMeta } from "@domain/meta/meta";
import type { TuningLookupResult } from "@domain/theory/tuning";
import {
  arrayRefAndLengthEqual,
  keysIdentical,
  objectRefAndKeyEqual,
  setRefAndSizeEqual,
} from "@shared/lib/memo";
import { createTextFit, type FittedLabel } from "@shared/lib/textFit";
import {
  maybePreventContextMenu,
  parseDatasetNumber,
  resolveClosestDatasetElement,
} from "@shared/lib/svgDelegation";
import {
  estimateMinimumDotSize,
  buildFitCacheKey,
  buildWidthCacheKey,
  type FitLabelFn,
  type MeasureWidthFn,
} from "@features/fretboard/model/labelFit";
import {
  normalizeHiddenFrets,
  isHiddenFret,
  buildRenderedFretIndices,
  resolveVisibleCapoFret,
  reconcileCapoState,
} from "@features/fretboard/model/renderFilters";
import {
  buildBetweenVisibleFretsX,
  buildFretMarkers,
  buildNoteGeometry,
  buildOpenPcByString,
  buildRenderedNotes,
} from "@features/fretboard/model/boardLayout";
import {
  NoteCircle,
  NoteLabel,
} from "@features/fretboard/components/FretboardNote";

const PANEL_CORNER_RADIUS = 14;
const INLAY_RADIUS = 6.5;
const NUT_VERTICAL_PADDING = 8;
const FRET_BUTTON_ASCENT = 15;
const FRET_BUTTON_HEIGHT = 26;
const APP_FONT_STACK =
  'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

export type FretboardSystem = TuningLookupResult["system"];

export type SelectNoteHandler = (
  pc: number,
  name: string,
  event: MouseEvent<SVGSVGElement>,
) => void;

export type FretboardProps = {
  strings: number;
  frets: number;
  tuning: string[];
  rootIx: number;
  intervals?: number[] | null;
  accidental: DisplayPrefs["accidental"];
  noteNaming?: DisplayPrefs["noteNaming"];
  microLabelStyle?: MicroLabelStyle | null;
  show: DisplayPrefs["show"];
  showOpen: boolean;
  showFretNums: boolean;
  dotSize: number;
  lefty: boolean;
  system: FretboardSystem;
  chordPCs?: Set<number> | null;
  chordRootPc?: number | null;
  openOnlyInMode: DisplayPrefs["openOnlyInMode"];
  colorByDegree: boolean;
  colorByShape?: boolean;
  hideNonChord: boolean;
  showAllNotes?: boolean;
  stringMeta?: StringMeta[] | null;
  boardMeta?: BoardMeta | null;
  onSelectNote?: SelectNoteHandler | null;
  capoFret?: number | null;
  onSetCapo?: (fret: number) => void;
  ref?: Ref<SVGSVGElement>;
};

// Double inlays sit in the gaps between strings, clear of the notes.
function resolveDoubleInlayOffset(strings: number, stringGap: number) {
  if (strings % 2 === 1) return stringGap / 2;
  return strings > 2 ? stringGap : stringGap / 4;
}

function getOrCompute<K, V>(cache: Map<K, V>, key: K, compute: () => V): V {
  if (cache.has(key)) return cache.get(key)!;
  const value = compute();
  cache.set(key, value);
  return value;
}

function Fretboard({
  strings,
  frets,
  tuning,
  rootIx,
  intervals,
  accidental,
  noteNaming,
  microLabelStyle,
  show,
  showOpen,
  showFretNums,
  dotSize,
  lefty,
  system,
  chordPCs,
  chordRootPc,
  openOnlyInMode,
  colorByDegree,
  colorByShape,
  hideNonChord,
  showAllNotes = false,
  stringMeta,
  boardMeta,

  onSelectNote,
  capoFret,
  onSetCapo = () => {},
  ref,
}: FretboardProps) {
  const { t } = useTranslation();
  const svgRef = useRef<SVGSVGElement>(null);
  const textFit = useMemo(
    () => createTextFit({ fontFamily: APP_FONT_STACK }),
    [],
  );

  const { nameForPc } = useSystemNoteNames(system, accidental, noteNaming);
  // tunings are stored in English, whatever the display naming
  const { pcForName } = usePitchMapping(system, accidental, "english");
  const minimumDotSize = useMemo(
    () =>
      estimateMinimumDotSize({
        textFit,
        divisions: Math.max(1, system.divisions),
        nameForPc,
        accidental,
      }),
    [textFit, system.divisions, nameForPc, accidental],
  );
  const effectiveDotSize = Math.max(dotSize, minimumDotSize);

  const {
    width,
    height,
    nutW,
    padTop,
    padBottom,
    padLeft,
    boardEndX,
    fretXs,
    FRETNUM_TOP_GAP,
    FRETNUM_BOTTOM_GAP,
    wireX,
    betweenFretsX,
    yForString,
    startFretFor,
    stringStartX,
    openXForString,
    metaByIndex,
  } = useFretboardLayout({
    frets,
    strings,
    dotSize: effectiveDotSize,
    stringMeta,
  });

  useLayoutEffect(() => {
    if (!svgRef.current) return;
    svgRef.current.setAttribute("viewBox", `0 0 ${width} ${height}`);
    if (typeof ref === "function") ref(svgRef.current);
    else if (ref) ref.current = svgRef.current;
  }, [ref, width, height]);

  const displayX = (x: number) => (lefty ? width - x : x);

  const notePlacementMode =
    boardMeta?.notePlacement === "onFret" ? "onFret" : "between";
  const fretStyle = boardMeta?.fretStyle ?? "solid";
  const hiddenFrets = useMemo(
    () => normalizeHiddenFrets(boardMeta?.hiddenFrets),
    [boardMeta?.hiddenFrets],
  );

  const isFretHidden = useCallback(
    (fretIndex: number) => isHiddenFret(hiddenFrets, fretIndex),
    [hiddenFrets],
  );
  const visibleFrets = useMemo(
    () => buildRenderedFretIndices(frets, hiddenFrets),
    [frets, hiddenFrets],
  );
  const safeCapoFret = useMemo(
    () => resolveVisibleCapoFret(capoFret, visibleFrets),
    [capoFret, visibleFrets],
  );

  const betweenVisibleFretsXByFret = useMemo(
    () =>
      buildBetweenVisibleFretsX({
        frets,
        visibleFrets,
        betweenFretsX,
        wireX,
        capoFret: safeCapoFret,
        nutW,
      }),
    [frets, betweenFretsX, visibleFrets, wireX, safeCapoFret, nutW],
  );

  const betweenVisibleFretsX = useCallback(
    (fret: number) => betweenVisibleFretsXByFret[fret] ?? betweenFretsX(fret),
    [betweenVisibleFretsXByFret, betweenFretsX],
  );

  useEffect(() => {
    reconcileCapoState(capoFret, safeCapoFret, onSetCapo);
  }, [capoFret, safeCapoFret, onSetCapo]);

  const chromaticIntervals = useMemo(
    () => Array.from({ length: Math.max(1, system.divisions) }, (_, i) => i),
    [system.divisions],
  );
  const activeIntervals =
    Array.isArray(intervals) && intervals.length > 0
      ? intervals
      : chromaticIntervals;
  const showNoScaleMessage = activeIntervals.length === 0;

  const { scaleSet, degreeForPc } = useScaleAndChord({
    system,
    rootIx,
    intervals: activeIntervals,
    chordPCs,
    chordRootPc,
  });

  const { inlaySingles, inlayDoubles } = useInlays({
    frets,
    divisions: system.divisions,
  });

  const { labelFor } = useLabels({
    mode: show,
    system,
    rootIx,
    degreeForPc,
    nameForPc,
    accidental,
  });

  const microLabelOpts = useMemo(
    (): BuildFretLabelOptions => ({
      microStyle: microLabelStyle ?? MICRO_LABEL_STYLES.Letters,
      accidental: accidental === "flat" ? "flat" : "sharp",
    }),
    [microLabelStyle, accidental],
  );
  const typographyCacheScope = `${microLabelStyle}:${system.divisions}:${width}:${frets}:${strings}:${effectiveDotSize}:${notePlacementMode}`;
  const typographyCaches = useMemo(
    () => ({
      scope: typographyCacheScope,
      fitByConfig: new Map<string, FittedLabel | null>(),
      widthByTextStyle: new Map<string, number>(),
    }),
    [typographyCacheScope],
  );

  const fitLabelCached = useCallback<FitLabelFn>(
    (variants, maxWidth, options) => {
      const cacheKey = buildFitCacheKey({
        variants,
        maxWidth,
        minFontSize: options.sizeRange.min,
        maxFontSize: options.sizeRange.max,
        step: options.sizeRange.step,
        fontWeight: options.fontWeight,
        allowSingleCharFallback: options.allowSingleCharFallback,
      });
      return getOrCompute(
        typographyCaches.fitByConfig,
        cacheKey,
        () => textFit.fitLabel(variants, maxWidth, options) ?? null,
      );
    },
    [textFit, typographyCaches],
  );

  const measureWidthCached = useCallback<MeasureWidthFn>(
    (label, options) => {
      const cacheKey = buildWidthCacheKey({
        label,
        fontSize: options.fontSize,
        fontWeight: options.fontWeight,
      });
      return getOrCompute(typographyCaches.widthByTextStyle, cacheKey, () =>
        textFit.measureWidth(label, options),
      );
    },
    [textFit, typographyCaches],
  );
  const openPcByString = useMemo(
    () =>
      buildOpenPcByString({
        strings,
        tuning,
        startFretFor,
        divisions: system.divisions,
        pcForName,
      }),
    [strings, tuning, startFretFor, system.divisions, pcForName],
  );

  const noteGeometry = useMemo(
    () =>
      buildNoteGeometry({
        strings,
        frets,
        startFretFor,
        yForString,
        isFretHidden,
        openXForString,
        notePlacementMode,
        wireX,
        betweenVisibleFretsX,
      }),
    [
      strings,
      frets,
      startFretFor,
      yForString,
      isFretHidden,
      openXForString,
      notePlacementMode,
      wireX,
      betweenVisibleFretsX,
    ],
  );

  const renderedNotes = useMemo(
    () =>
      buildRenderedNotes({
        noteGeometry,
        openPcByString,
        divisions: system.divisions,
        strings,
        accidental,
        activeIntervals,
        scaleSet,
        rootIx,
        chordPCs,
        chordRootPc,
        display: {
          show,
          showOpen,
          hideNonChord,
          openOnlyInMode,
          showAllNotes,
          colorByDegree,
          colorByShape,
        },
        dotSize: effectiveDotSize,
        degreeForPc,
        labelFor,
        microLabelOpts,
        fitLabel: fitLabelCached,
        measureWidth: measureWidthCached,
      }),
    [
      activeIntervals,
      system.divisions,
      noteGeometry,
      openPcByString,
      scaleSet,
      chordPCs,
      chordRootPc,
      showOpen,
      openOnlyInMode,
      hideNonChord,
      showAllNotes,
      rootIx,
      effectiveDotSize,
      colorByDegree,
      colorByShape,
      degreeForPc,
      labelFor,
      show,
      microLabelOpts,
      accidental,
      strings,
      fitLabelCached,
      measureWidthCached,
    ],
  );

  const fretMarkers = useMemo(
    () =>
      buildFretMarkers({
        visibleFrets,
        divisions: system.divisions,
        microLabelOpts,
        betweenVisibleFretsX,
        padLeft,
        boardEndX,
        wireX,
        capoFret: safeCapoFret,
        fitLabel: fitLabelCached,
        measureWidth: measureWidthCached,
      }),
    [
      visibleFrets,
      system.divisions,
      microLabelOpts,
      betweenVisibleFretsX,
      padLeft,
      boardEndX,
      fitLabelCached,
      measureWidthCached,
      safeCapoFret,
      wireX,
    ],
  );

  const selectNoteFromEvent = useCallback(
    (
      event: MouseEvent<SVGSVGElement>,
      { preventContextMenu = false }: { preventContextMenu?: boolean } = {},
    ) => {
      if (!onSelectNote) return;
      const noteElement = resolveClosestDatasetElement(
        event.target,
        "[data-note-pc]",
      );
      const pc = parseDatasetNumber(noteElement, "notePc");
      if (pc == null) return;
      if (preventContextMenu) maybePreventContextMenu(event, true);
      onSelectNote(pc, nameForPc(pc), event);
    },
    [nameForPc, onSelectNote],
  );
  const handleDelegatedNoteClick = selectNoteFromEvent;
  const handleDelegatedNoteContextMenu = useCallback(
    (event: MouseEvent<SVGSVGElement>) =>
      selectNoteFromEvent(event, { preventContextMenu: true }),
    [selectNoteFromEvent],
  );

  const inlayCenterX = (f: number) =>
    padLeft + nutW + ((f === 1 ? 0 : fretXs[f - 2]) + fretXs[f - 1]) / 2;
  const inlayCenterY = padTop + (height - padTop - padBottom) / 2;
  const doubleInlayOffset = resolveDoubleInlayOffset(
    strings,
    yForString(1) - yForString(0),
  );

  return (
    <svg
      ref={svgRef}
      width="100%"
      style={{ "--board-w": `${width}px` } as CSSProperties}
      preserveAspectRatio="xMidYMid meet"
      onClick={handleDelegatedNoteClick}
      onContextMenu={handleDelegatedNoteContextMenu}
    >
      <g transform={lefty ? `scale(-1,1) translate(-${width},0)` : undefined}>
        <rect
          x="0"
          y="0"
          width={width}
          height={height}
          rx={PANEL_CORNER_RADIUS}
          fill="var(--panel)"
        />

        <rect
          className="tv-fretboard__nut"
          x={wireX(safeCapoFret)}
          y={padTop - NUT_VERTICAL_PADDING}
          width={nutW}
          height={height - padTop - padBottom + NUT_VERTICAL_PADDING * 2}
          rx="2"
        />

        {Array.from({ length: strings }).map((_, s) => {
          const y = yForString(s);
          const startX = stringStartX(s);
          const meta = metaByIndex.get(s);
          const hasGreyStub = !!meta?.greyBefore && startFretFor(s) > 0;

          return (
            <g
              // oxlint-disable-next-line react/no-array-index-key -- strings are identified by position
              key={`string-${s}`}
            >
              {hasGreyStub && (
                <line
                  x1={padLeft}
                  y1={y}
                  x2={startX}
                  y2={y}
                  className={clsx(
                    "tv-fretboard__string",
                    "tv-fretboard__string--ghost",
                  )}
                />
              )}
              <line
                x1={startX}
                y1={y}
                x2={boardEndX}
                y2={y}
                className="tv-fretboard__string"
              />
            </g>
          );
        })}

        {visibleFrets.map((f) => {
          const isOctave = f % system.divisions === 0;
          const isStandard = (f * 12) % system.divisions === 0;
          const isMicro = !isStandard;
          return (
            <line
              key={`fret-${f}`}
              x1={wireX(f)}
              y1={padTop}
              x2={wireX(f)}
              y2={height - padBottom}
              className={clsx("tv-fretboard__fret", {
                "tv-fretboard__fret--strong": isOctave,
                "tv-fretboard__fret--micro": isMicro,
                "tv-fretboard__fret--dotted": fretStyle === "dotted" && f > 0,
              })}
            />
          );
        })}

        {inlaySingles.map((f) => {
          if (isFretHidden(f)) return null;

          return (
            <circle
              key={`inlay-s-${f}`}
              className="tv-fretboard__inlay"
              cx={inlayCenterX(f)}
              cy={inlayCenterY}
              r={INLAY_RADIUS}
            />
          );
        })}

        {inlayDoubles.map((f) => {
          if (isFretHidden(f)) return null;

          const cx = inlayCenterX(f);
          const cy1 = inlayCenterY - doubleInlayOffset;
          const cy2 = inlayCenterY + doubleInlayOffset;
          return (
            <g key={`inlay-d-${f}`}>
              <circle
                className="tv-fretboard__inlay"
                cx={cx}
                cy={cy1}
                r={INLAY_RADIUS}
              />
              <circle
                className="tv-fretboard__inlay"
                cx={cx}
                cy={cy2}
                r={INLAY_RADIUS}
              />
            </g>
          );
        })}

        {renderedNotes.map((n) => (
          <NoteCircle key={`noteCirc-${n.key}`} note={n} />
        ))}
      </g>

      {renderedNotes.map((n) => (
        <NoteLabel key={`noteText-${n.key}`} note={n} x={displayX(n.cx)} />
      ))}

      {showFretNums &&
        fretMarkers.map(
          ({ fret: f, xForFretNum, maxWidth, labelNum, markerFontSize }) => {
            if (!labelNum) return null;
            const bottomY = height - padBottom + FRETNUM_BOTTOM_GAP;
            const topY = padTop - FRETNUM_TOP_GAP;
            const isStandard = (f * 12) % system.divisions === 0;

            const x = displayX(xForFretNum);
            const y = isStandard ? bottomY : topY;
            const isCapo = f === safeCapoFret;
            const label =
              f === 0
                ? t("stage.capoOff")
                : t(isCapo ? "stage.capoRemove" : "stage.capoPlace", {
                    fret: labelNum,
                  });

            return (
              <g
                key={`num-${f}`}
                className="tv-fretboard__capo-button"
                role="button"
                tabIndex={0}
                aria-label={label}
                aria-pressed={isCapo}
                onClick={() => onSetCapo(f)}
                onKeyDown={(e: KeyboardEvent<SVGGElement>) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSetCapo(f);
                  }
                }}
              >
                <rect
                  x={x - maxWidth / 2}
                  y={y - FRET_BUTTON_ASCENT}
                  width={maxWidth}
                  height={FRET_BUTTON_HEIGHT}
                  fill="none"
                  pointerEvents="all"
                />
                <text
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fontSize={markerFontSize}
                  className={clsx("tv-fretboard__marker", {
                    "tv-fretboard__marker--capo": isCapo,
                    "tv-fretboard__marker--micro": !isStandard,
                  })}
                >
                  {labelNum}
                </text>
              </g>
            );
          },
        )}

      {showNoScaleMessage && (
        <text
          className="tv-stage__empty"
          x="50%"
          y="50%"
          textAnchor="middle"
          dominantBaseline="middle"
        >
          {t("fretboard.noScale")}
        </text>
      )}
    </svg>
  );
}

// Props compared by identity; the rest below use cheaper structural checks
// (arrays/sets by ref+length, objects by the specific keys Fretboard reads).
const IDENTITY_PROPS: (keyof FretboardProps)[] = [
  "strings",
  "frets",
  "rootIx",
  "accidental",
  "noteNaming",
  "microLabelStyle",
  "show",
  "showOpen",
  "showFretNums",
  "dotSize",
  "lefty",
  "openOnlyInMode",
  "colorByDegree",
  "colorByShape",
  "hideNonChord",
  "showAllNotes",
  "capoFret",
  "chordRootPc",
  "onSelectNote",
  "onSetCapo",
  "ref",
];

function areFretboardPropsEqual(prev: FretboardProps, next: FretboardProps) {
  return (
    keysIdentical(prev, next, IDENTITY_PROPS) &&
    objectRefAndKeyEqual(prev.system, next.system, "id") &&
    objectRefAndKeyEqual(prev.system, next.system, "divisions") &&
    arrayRefAndLengthEqual(prev.intervals, next.intervals) &&
    arrayRefAndLengthEqual(prev.tuning, next.tuning) &&
    arrayRefAndLengthEqual(prev.stringMeta, next.stringMeta) &&
    objectRefAndKeyEqual(prev.boardMeta, next.boardMeta, "notePlacement") &&
    objectRefAndKeyEqual(prev.boardMeta, next.boardMeta, "fretStyle") &&
    arrayRefAndLengthEqual(
      prev.boardMeta?.hiddenFrets,
      next.boardMeta?.hiddenFrets,
    ) &&
    setRefAndSizeEqual(prev.chordPCs, next.chordPCs)
  );
}

const FretboardMemo = memo(Fretboard, areFretboardPropsEqual);

export default FretboardMemo;
