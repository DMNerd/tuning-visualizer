import { memo, useMemo } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";
import { FiPause, FiSquare } from "react-icons/fi";

import {
  selectMetronomePrefs,
  useMetronomePlaybackStatus,
  useMetronomePrefsStore,
  useMetronomeTickCursor,
} from "@features/practice";
import { formatRemainingTime } from "@features/practice/model/formatRemainingTime";
import type {
  MetronomeControlActions,
  MetronomeControlMeta,
} from "@features/practice/model/controlModel";
import type { MetronomeTimeSig } from "@features/practice/model/metronomeTiming";
import {
  nameForRootPc,
  selectRoutinePlaybackState,
  useRoutineBuilderStore,
  useRoutinePlaybackStore,
  type RoutinePlaybackControls,
} from "@features/training";
import type { DisplayPrefs } from "@shared/config/appDefaults";
import {
  smallStageButton,
  stageButton,
  stepperButton,
  focusVisibleRing,
} from "@app/shell/stageStyles";

export interface TransportBarProps {
  actions: Pick<
    MetronomeControlActions,
    "toggleMetronome" | "bpmUp" | "bpmDown" | "tapTempo" | "setTimeSig"
  >;
  timeSignatures: MetronomeControlMeta["timeSignatures"];
  routinePlayback: Pick<RoutinePlaybackControls, "pause" | "resume" | "stop">;
  accidental: DisplayPrefs["accidental"];
  noteNaming: DisplayPrefs["noteNaming"];
}

const divider = "h-7 w-px shrink-0 bg-line-soft";

function PlayIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M7 4l13 8-13 8z" />
    </svg>
  );
}

function parseBeats(timeSig: string) {
  const beats = Number.parseInt(timeSig.split("/")[0], 10);
  return Number.isFinite(beats) && beats > 0 ? beats : 4;
}

function BeatDots({
  timeSig,
  isPlaying,
}: {
  timeSig: string;
  isPlaying: boolean;
}) {
  const { t } = useTranslation();
  const { currentBeat } = useMetronomeTickCursor();
  const beats = parseBeats(timeSig);
  return (
    <div
      role="img"
      aria-label={t("transport.beat", { beat: currentBeat, beats })}
      className="flex shrink-0 gap-1.5"
    >
      {Array.from({ length: beats }, (_, ix) => (
        <span
          key={ix}
          className={clsx(
            "size-3 rounded-full transition-colors duration-100",
            isPlaying && ix + 1 === currentBeat ? "bg-root" : "bg-input-line",
          )}
        />
      ))}
    </div>
  );
}

function RoutineStatus({
  routinePlayback,
  accidental,
  noteNaming,
}: Pick<TransportBarProps, "routinePlayback" | "accidental" | "noteNaming">) {
  const { t } = useTranslation();
  const { activeRoutine, stepIndex, elapsedBeats } = useRoutinePlaybackStore(
    useShallow(selectRoutinePlaybackState),
  );

  const secondsLeft = useMemo(() => {
    if (!activeRoutine) return 0;
    const seconds = activeRoutine.steps
      .slice(stepIndex)
      .reduce((total, step, ix) => {
        const beats =
          ix === 0 ? Math.max(step.beats - elapsedBeats, 0) : step.beats;
        return total + (step.bpm > 0 ? (beats * 60) / step.bpm : 0);
      }, 0);
    return Math.ceil(seconds);
  }, [activeRoutine, stepIndex, elapsedBeats]);

  if (!activeRoutine) return null;
  const step = activeRoutine.steps[stepIndex];
  if (!step) return null;
  const next = activeRoutine.steps[stepIndex + 1];
  const blockName = (block: typeof step) =>
    `${nameForRootPc(activeRoutine.startBlock.systemId, block.rootPc, accidental, noteNaming)} ${block.scaleLabel || t("training.noScale")}`;

  const barsLeft = Math.max(
    1,
    Math.ceil(
      Math.max(step.beats - elapsedBeats, 0) / parseBeats(step.timeSig),
    ),
  );

  return (
    <>
      <span className={divider} />
      <div
        className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5"
        aria-live="polite"
      >
        <span className="truncate text-body text-fg">
          <b>{t("transport.routine")}</b>{" "}
          {activeRoutine.name || t("training.untitled")}
          {" · "}
          {t("transport.block", {
            current: stepIndex + 1,
            total: activeRoutine.steps.length,
          })}
        </span>
        <span className="truncate text-sm text-muted">
          {next
            ? t("transport.nextIn", {
                block: blockName(next),
                count: barsLeft,
              })
            : t("transport.lastBlock")}
        </span>
      </div>
      <span className="shrink-0 font-mono text-body text-muted">
        {t("transport.timeLeft", { time: formatRemainingTime(secondsLeft) })}
      </span>
      <button
        type="button"
        className={stageButton}
        onClick={routinePlayback.stop}
      >
        <FiSquare className="size-3.5" aria-hidden="true" />
        {t("training.stop")}
      </button>
    </>
  );
}

// Play/pause/resume for the metronome, or the routine while one runs.
function usePlayControl(
  toggleMetronome: () => void,
  routinePlayback: Pick<RoutinePlaybackControls, "pause" | "resume">,
) {
  const { t } = useTranslation();
  const { isPlaying } = useMetronomePlaybackStatus();
  const { isRoutinePlaying, isPaused } = useRoutinePlaybackStore(
    useShallow((state) => ({
      isRoutinePlaying: Boolean(state.activeRoutine),
      isPaused: state.isPaused,
    })),
  );
  const label = isRoutinePlaying
    ? isPaused
      ? t("training.resume")
      : t("training.pause")
    : isPlaying
      ? t("transport.stop")
      : t("transport.start");
  const onPlay = isRoutinePlaying
    ? isPaused
      ? routinePlayback.resume
      : routinePlayback.pause
    : toggleMetronome;
  const showPause = isRoutinePlaying ? !isPaused : isPlaying;
  return { label, onPlay, showPause, isRoutinePlaying };
}

function PlayStateIcon({
  showPause,
  isRoutinePlaying,
  className,
}: {
  showPause: boolean;
  isRoutinePlaying: boolean;
  className: string;
}) {
  if (!showPause) return <PlayIcon className={className} />;
  return isRoutinePlaying ? (
    <FiPause className={className} aria-hidden="true" />
  ) : (
    <FiSquare className={clsx(className, "fill-current")} aria-hidden="true" />
  );
}

export interface TransportPillProps {
  toggleMetronome: () => void;
  routinePlayback: Pick<RoutinePlaybackControls, "pause" | "resume">;
}

// Phone: play button with the tempo, in the compact top bar.
export const TransportPill = memo(function TransportPill({
  toggleMetronome,
  routinePlayback,
}: TransportPillProps) {
  const { t } = useTranslation();
  const { label, onPlay, showPause, isRoutinePlaying } = usePlayControl(
    toggleMetronome,
    routinePlayback,
  );
  const { audioError } = useMetronomePlaybackStatus();
  const bpm = useMetronomePrefsStore(
    (state) => selectMetronomePrefs(state).bpm,
  );
  const audioErrorText = audioError
    ? t("stageHud.audioError", { error: audioError })
    : undefined;

  return (
    <button
      type="button"
      aria-label={label}
      aria-description={audioErrorText}
      title={audioErrorText ?? `${label} · ${bpm} ${t("practice.bpm")}`}
      onClick={onPlay}
      className={clsx(
        "relative flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl border-0 bg-root px-3 font-sans text-[12px] font-bold text-on-root transition-[filter] duration-200 before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] hover:brightness-110",
        audioError && "outline-2 outline-offset-2 outline-danger",
        focusVisibleRing,
      )}
    >
      <PlayStateIcon
        showPause={showPause}
        isRoutinePlaying={isRoutinePlaying}
        className="size-3"
      />
      <span className="tabular-nums">{bpm}</span>
    </button>
  );
});

function TransportBar({
  actions,
  timeSignatures,
  routinePlayback,
  accidental,
  noteNaming,
}: TransportBarProps) {
  const { t } = useTranslation();
  const { isPlaying, audioReady, audioError, practiceSecondsRemaining } =
    useMetronomePlaybackStatus();
  const { bpm, timeSig, countInEnabled, timedPracticeEnabled } =
    useMetronomePrefsStore(
      useShallow((state) => {
        const prefs = selectMetronomePrefs(state);
        return {
          bpm: prefs.bpm,
          timeSig: prefs.timeSig,
          countInEnabled: prefs.countInEnabled,
          timedPracticeEnabled: prefs.timedPracticeEnabled,
        };
      }),
    );
  const openBuilder = useRoutineBuilderStore((state) => state.open);
  const {
    label: playLabel,
    onPlay,
    showPause,
    isRoutinePlaying,
  } = usePlayControl(actions.toggleMetronome, routinePlayback);

  return (
    <div
      role="group"
      aria-label={t("transport.label")}
      className="flex flex-wrap items-center gap-3.5 px-4 py-2.5"
    >
      <button
        type="button"
        aria-label={playLabel}
        title={playLabel}
        onClick={onPlay}
        className={clsx(
          "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-root p-0 text-on-root transition-[filter] duration-200 hover:brightness-110",
          focusVisibleRing,
        )}
      >
        <PlayStateIcon
          showPause={showPause}
          isRoutinePlaying={isRoutinePlaying}
          className="size-4"
        />
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          className={stepperButton}
          aria-label={t("practice.bpmDown")}
          disabled={isRoutinePlaying}
          onClick={actions.bpmDown}
        >
          −
        </button>
        <output
          aria-label={t("practice.bpmValue")}
          className="min-w-[70px] text-center font-mono text-base font-bold text-fg"
        >
          {bpm}{" "}
          <span className="text-[11px] text-muted">{t("practice.bpm")}</span>
        </output>
        <button
          type="button"
          className={stepperButton}
          aria-label={t("practice.bpmUp")}
          disabled={isRoutinePlaying}
          onClick={actions.bpmUp}
        >
          +
        </button>
      </div>

      <button
        type="button"
        className={smallStageButton}
        aria-label={t("practice.tapTempo")}
        title={t("practice.tapTempo")}
        onClick={actions.tapTempo}
      >
        {t("transport.tap")}
      </button>

      <select
        aria-label={t("practice.timeSignature")}
        value={timeSig}
        disabled={isRoutinePlaying}
        onChange={(event) =>
          actions.setTimeSig(event.target.value as MetronomeTimeSig)
        }
        className={clsx(
          "tv-select--bare min-h-[30px] shrink-0 cursor-pointer appearance-none rounded-sm border-0 bg-transparent p-0 font-mono text-control text-muted hover:text-fg disabled:cursor-not-allowed",
          focusVisibleRing,
        )}
      >
        {timeSignatures.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <BeatDots timeSig={timeSig} isPlaying={isPlaying} />

      {countInEnabled && (
        <span className="shrink-0 rounded-full border border-control-line px-2 py-0.5 text-sm text-muted">
          {t("practice.countIn")}
        </span>
      )}
      {(isPlaying || audioError) && (
        <span
          className={clsx(
            "flex shrink-0 items-center gap-1.5 text-sm",
            audioError ? "text-fg" : "text-muted",
          )}
        >
          <span
            aria-hidden="true"
            className={clsx(
              "size-2 rounded-full",
              audioError
                ? "bg-root"
                : audioReady
                  ? "bg-note"
                  : "bg-[color-mix(in_oklab,var(--fg)_30%,transparent)]",
            )}
          />
          {audioError
            ? t("stageHud.audioError", { error: audioError })
            : audioReady
              ? t("stageHud.audioReady")
              : t("stageHud.audioIdle")}
        </span>
      )}

      {timedPracticeEnabled && Number.isFinite(practiceSecondsRemaining) && (
        <span className="shrink-0 font-mono text-body text-muted">
          {t("transport.timeLeft", {
            time: formatRemainingTime(practiceSecondsRemaining),
          })}
        </span>
      )}

      <RoutineStatus
        routinePlayback={routinePlayback}
        accidental={accidental}
        noteNaming={noteNaming}
      />

      <button
        type="button"
        className={clsx(stageButton, !isRoutinePlaying && "ml-auto")}
        onClick={openBuilder}
      >
        {t("transport.routines")}
      </button>
    </div>
  );
}

export default memo(TransportBar);
